// The one screen before the shop opens.
//
// Everything here is already chosen when the screen appears, and the open
// button is the biggest thing on it, so a player who wants to play simply
// presses it: the portal asks that a new player reach gameplay in at most one
// click, and a menu that must be filled in first would break that. The picks
// are for the player who wants them.
//
// The money at the bottom is the point of the screen. Every choice above it
// either takes cash out of your hand today or adds to what the shop costs
// every morning, and the two numbers move while you choose, so the trade is
// visible before anything is committed.

import { fillRound, text, textWidth } from './draw.js';
import { wrapTo } from './settlement.js';
import { drawCharacter, makeLook } from './character.js';
import { drawBackground, ready, drawSprite } from './atlas.js';
import { OWNER_CHOICES, LOGO_ART, ROOM_ART } from '../data/sprites.js';
import { SHOP_SIZE_IDS, SHOP_SIZES, shopSize, seatsOf } from '../data/shops.js';
import { SHOP_LOOKS, LOOK_IDS, shopRoom } from '../data/looks.js';
import { ORDER_MODES, PAY_MODES, STAFF } from '../data/operations.js';
import { WORLD_W, WORLD_H } from '../sim/layout.js';
import { say, nameOf, blurbOf, LANGS, LANG_LABELS } from '../i18n.js';

const INK = '#2b2b33';
const MUTED = '#8a8178';
const FAINT = '#c3b9ab';
const ACCENT = '#c0442f';

const LANG = { w: 104, h: 34, y: 24, gap: 8, right: 26 };
// Mirrored across from the languages. The room you pick is the one already
// painted behind this screen, so the choice shows itself as you make it.
const LOOK = { w: 104, h: 34, y: 24, gap: 8, left: 26 };
const OWNER = { w: 96, h: 104, gap: 12, y: 142 };
// Twenty-six pixels taller than it was, and the room inside it sits lower to
// match. The blurb under each name used to be squeezed to a size that fitted
// the column, and no writing may now come out under eleven real pixels in the
// smallest frame the portal serves, so it runs onto a second line instead and
// the card has to find the line somewhere. There is room below: the operating
// choices have moved down to make the room.
const SIZE = { w: 380, h: 198, gap: 22, y: 268 };
// The name of the game, as lettering. It sits between the two rows of pills
// at the top, which are far enough out to either side to leave it the middle.
const LOGO = { y: 18, h: 100 };
// The room drawn inside each shop card. One scale for all three, so the thirty
// pyeong room is visibly a bigger room than the ten, which is the whole reason
// the pictures are there.
const ROOM = { w: 124, cx: 300, cy: 108 };
const OPS = { w: 300, h: 92, gap: 24, y: 500 };
const PILL = { h: 30, gap: 6 };
export const OPEN_BUTTON = { x: WORLD_W / 2 - 170, y: 644, w: 340, h: 58 };

// The two ways in. A player who wants to cook presses the top one and is in
// the shop; the setup screen behind the second is for the player who wants to
// argue with the rent before paying it. Both are the same size, because one of
// them being a link and the other a button would make the choice for them.
const GATE = { w: 420, h: 86, gap: 18, y: 330 };
export const GATE_QUICK = { x: WORLD_W / 2 - GATE.w / 2, y: GATE.y, w: GATE.w, h: GATE.h };
export const GATE_CUSTOM = {
  x: WORLD_W / 2 - GATE.w / 2, y: GATE.y + GATE.h + GATE.gap, w: GATE.w, h: GATE.h,
};
// What the top button opens: the cheapest shop, run by hand, nobody hired.
export const QUICK_CHOICE = { size: 'small', staff: 0, order: 'inperson', pay: 'inperson' };
// Back out of the setup screen. Down beside the open button, not up in the
// corner, where it would sit on top of the look pills.
export const BACK_BUTTON = { x: 26, y: 648, w: 112, h: 46 };

const ownerLooks = OWNER_CHOICES.map((sprite, i) => makeLook(900 + i, { sprite }));

function row(count, w, gap) {
  const total = count * w + (count - 1) * gap;
  return (i) => WORLD_W / 2 - total / 2 + i * (w + gap);
}

const langX = (i) => WORLD_W - LANG.right - (LANGS.length - i) * (LANG.w + LANG.gap) + LANG.gap;
const ownerX = row(OWNER_CHOICES.length, OWNER.w, OWNER.gap);
const sizeX = row(SHOP_SIZE_IDS.length, SIZE.w, SIZE.gap);
// Two groups now that orders are only ever taken by hand, so they are centred
// rather than laid out for three and left hanging off to one side.
const OPS_COUNT = 2;
const opsX = row(OPS_COUNT, OPS.w, OPS.gap);

export function langRect(i) { return { x: langX(i), y: LANG.y, w: LANG.w, h: LANG.h }; }
export function lookRect(i) {
  return { x: LOOK.left + i * (LOOK.w + LOOK.gap), y: LOOK.y, w: LOOK.w, h: LOOK.h };
}
export function ownerRect(i) { return { x: ownerX(i), y: OWNER.y, w: OWNER.w, h: OWNER.h }; }
export function sizeRect(i) { return { x: sizeX(i), y: SIZE.y, w: SIZE.w, h: SIZE.h }; }

// --- what each operating choice costs -------------------------------------

export function staffOptions(choice) {
  const max = shopSize(choice.size).staffMax;
  return Array.from({ length: max + 1 }, (_, n) => n);
}

// Cash gone before the doors open, for a shop run this way.
export function upfrontOf(choice) {
  return choice.staff * STAFF.hireCost
    + (choice.pay === 'kiosk' ? PAY_MODES.kiosk.cost : 0);
}

export function inHandOf(choice) {
  return shopSize(choice.size).startingMoney - upfrontOf(choice);
}

export function fixedCostOf(choice) {
  return shopSize(choice.size).dailyRent
    + choice.staff * STAFF.dailyWage
    + (ORDER_MODES[choice.order]?.dailyUpkeep || 0)
    + (PAY_MODES[choice.pay]?.dailyUpkeep || 0);
}

// A choice you could not pay for is not offered, rather than offered and then
// refused: the screen only ever shows shops that can actually be opened.
export function canAfford(choice, change) {
  return inHandOf({ ...choice, ...change }) >= 0;
}

// Picking a smaller shop can leave a crew it cannot hold or a bill it cannot
// meet. Rather than refuse the shop, the shop wins and the running of it gives
// way, dearest decision first.
export function settle(choice) {
  const c = { ...choice };
  c.staff = Math.min(c.staff, shopSize(c.size).staffMax);
  if (inHandOf(c) < 0) c.pay = 'inperson';
  while (inHandOf(c) < 0 && c.staff > 0) c.staff -= 1;
  return c;
}

const opsGroups = (choice) => [
  {
    key: 'staff',
    label: say('start.crew'),
    options: staffOptions(choice).map((n) => ({
      value: n, label: n === 0 ? say('start.none') : String(n),
    })),
  },
  {
    key: 'pay',
    label: say('start.paying'),
    options: [
      { value: 'inperson', label: say('start.byHand') },
      { value: 'kiosk', label: say('start.byKiosk') },
    ],
  },
];

export function opsRect(g, i, count) {
  const inner = OPS.w - 28;
  const w = (inner - (count - 1) * PILL.gap) / count;
  return {
    x: opsX(g) + 14 + i * (w + PILL.gap),
    y: OPS.y + 46,
    w,
    h: PILL.h,
  };
}

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// What the press landed on on the first screen, or nothing.
export function hitGate(x, y) {
  if (inside(GATE_QUICK, x, y)) return { quick: true };
  if (inside(GATE_CUSTOM, x, y)) return { custom: true };
  for (let i = 0; i < LANGS.length; i++) {
    if (inside(langRect(i), x, y)) return { lang: LANGS[i] };
  }
  return null;
}

// What the press landed on, or nothing.
export function hitStart(x, y, choice) {
  if (inside(OPEN_BUTTON, x, y)) return { open: true };
  if (inside(BACK_BUTTON, x, y)) return { back: true };
  for (let i = 0; i < LOOK_IDS.length; i++) {
    if (inside(lookRect(i), x, y)) return { look: LOOK_IDS[i] };
  }
  for (let i = 0; i < LANGS.length; i++) {
    if (inside(langRect(i), x, y)) return { lang: LANGS[i] };
  }
  for (let i = 0; i < OWNER_CHOICES.length; i++) {
    if (inside(ownerRect(i), x, y)) return { owner: OWNER_CHOICES[i] };
  }
  for (let i = 0; i < SHOP_SIZE_IDS.length; i++) {
    if (inside(sizeRect(i), x, y)) return { size: SHOP_SIZE_IDS[i] };
  }
  if (choice) {
    const groups = opsGroups(choice);
    for (let g = 0; g < groups.length; g++) {
      const { key, options } = groups[g];
      for (let i = 0; i < options.length; i++) {
        if (!inside(opsRect(g, i, options.length), x, y)) continue;
        const change = { [key]: options[i].value };
        return canAfford(choice, change) ? change : { refused: true };
      }
    }
  }
  return null;
}

// --- drawing ---------------------------------------------------------------

function heading(ctx, str, y) {
  text(ctx, str, WORLD_W / 2, y, { size: 14, color: MUTED, align: 'center', weight: 800 });
}

// The largest size at or below `size` that fits `max` pixels, down to a floor
// where shrinking further would be worse than the overlap it avoids.
function fit(ctx, str, size, max, weight) {
  let n = size;
  while (n > 11 && textWidth(ctx, str, n, weight) > max) n -= 1;
  return n;
}

function chosenRing(ctx, r) {
  ctx.save();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.strokeRect(r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3);
  ctx.restore();
}

// The name is three parts of one line: a slogan, the shop's name, and which
// shop this one is. The slogan and the series both sit small beside the name
// rather than above and below it, because the screen below is full and the
// band left for the name is barely taller than the name itself.
const TITLE_BIG = 38;
const TITLE_SMALL = 19;
const TITLE_GAP = 13;

function drawTitle(ctx, lang) {
  const art = LOGO_ART[lang] || LOGO_ART.en;
  if (ready(art.sheet)
    && drawSprite(ctx, art.sheet, art.frame, WORLD_W / 2, LOGO.y + LOGO.h,
      LOGO.h / art.frame[3])) return;
  // Until the lettering has loaded, the name is set in type rather than
  // missing: a title that pops in late is better than a screen with no name.
  drawTitleText(ctx);
}

function drawTitleText(ctx) {
  const slogan = say('start.slogan');
  const name = say('start.title');
  const sub = say('start.sub');
  const wSlogan = textWidth(ctx, slogan, TITLE_SMALL, 800);
  const wName = textWidth(ctx, name, TITLE_BIG, 800);
  const wSub = textWidth(ctx, sub, TITLE_SMALL, 800);
  const total = wSlogan + wName + wSub + TITLE_GAP * 2;
  let x = WORLD_W / 2 - total / 2;
  text(ctx, slogan, x, 74, { size: TITLE_SMALL, color: MUTED, weight: 800 });
  x += wSlogan + TITLE_GAP;
  text(ctx, name, x, 78, { size: TITLE_BIG, color: ACCENT, weight: 800 });
  x += wName + TITLE_GAP;
  text(ctx, sub, x, 74, { size: TITLE_SMALL, color: MUTED, weight: 800 });
}

// The first screen: the name, and two ways in. Nothing to fill in, nothing
// to read before pressing, because the portal counts a new player who has to
// make seven decisions before cooking as a player who left.
export function drawGate(ctx, choice, time) {
  drawWash(ctx, choice);
  drawTitle(ctx, choice.lang);
  drawLangs(ctx, choice.lang);
  drawPitch(ctx);
  drawGateButton(ctx, GATE_QUICK, say('start.quick'), say('start.quickNote'), true, time);
  drawGateButton(ctx, GATE_CUSTOM, say('start.custom'), say('start.customNote'), false, time);
}

// Three lines saying what this is, between the name and the two ways in.
//
// The screen used to carry the name and two buttons and nothing else, on the
// reasoning that a player made to read before pressing is a player who left.
// That is right about forms and wrong about this: nothing in the shop is
// worked by a button — everything happens by standing next to it — and that
// is the one rule nobody has ever guessed. Somebody who presses Start without
// it spends their first day walking past customers wondering what to click.
// Three lines they can ignore cost a second; not knowing costs the day.
//
// In the band between the menu board and the top button, which was empty.
function drawPitch(ctx) {
  const lines = [say('start.what'), say('start.how'), say('start.why')];
  const max = GATE.w + 180;
  lines.forEach((line, i) => {
    text(ctx, line, WORLD_W / 2, 232 + i * 28, {
      size: fit(ctx, line, i === 1 ? 17 : 15, max, i === 1 ? 700 : 500),
      color: i === 1 ? INK : '#6f655a',
      weight: i === 1 ? 700 : 500,
      align: 'center',
    });
  });
}

function drawGateButton(ctx, b, title, note, primary, time) {
  const pulse = primary ? 1 + Math.sin(time * 4) * 0.015 : 1;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.scale(pulse, pulse);
  fillRound(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 16, primary ? ACCENT : '#f2e9da');
  if (!primary) {
    ctx.strokeStyle = '#ddd1bd';
    ctx.lineWidth = 2;
    ctx.strokeRect(-b.w / 2 + 1, -b.h / 2 + 1, b.w - 2, b.h - 2);
  }
  text(ctx, title, 0, -4, {
    size: fit(ctx, title, 24, b.w - 40, 800),
    color: primary ? '#fff' : INK, align: 'center', weight: 800,
  });
  text(ctx, note, 0, 24, {
    size: fit(ctx, note, 13, b.w - 32, 600),
    color: primary ? 'rgba(255,255,255,.82)' : MUTED, align: 'center', weight: 600,
  });
  ctx.restore();
}

function drawWash(ctx, choice) {
  if (!drawBackground(ctx, WORLD_W, WORLD_H, shopRoom(choice.look, choice.size))) {
    ctx.fillStyle = '#efe6d8';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }
  ctx.fillStyle = 'rgba(253,246,234,.88)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
}

export function drawStart(ctx, choice, time) {
  drawWash(ctx, choice);

  drawTitle(ctx, choice.lang);

  drawLangs(ctx, choice.lang);
  drawLooks(ctx, choice.look);
  heading(ctx, say('start.owner'), 132);
  drawOwners(ctx, choice.owner, time);
  heading(ctx, say('start.size'), 254);
  drawSizes(ctx, choice.size);
  heading(ctx, say('start.ops'), 486);
  drawOps(ctx, choice);
  drawPurse(ctx, choice);
  drawOpen(ctx, time);
  drawBack(ctx);
}

function drawBack(ctx) {
  const b = BACK_BUTTON;
  fillRound(ctx, b.x, b.y, b.w, b.h, 12, '#f2e9da');
  ctx.save();
  ctx.strokeStyle = '#ddd1bd';
  ctx.lineWidth = 2;
  ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
  ctx.restore();
  text(ctx, say('start.back'), b.x + b.w / 2, b.y + b.h / 2 + 6, {
    size: 16, color: MUTED, align: 'center', weight: 800,
  });
}

function drawLangs(ctx, lang) {
  for (let i = 0; i < LANGS.length; i++) {
    const r = langRect(i);
    const on = LANGS[i] === lang;
    fillRound(ctx, r.x, r.y, r.w, r.h, 17, on ? ACCENT : '#e7ddcd');
    text(ctx, LANG_LABELS[LANGS[i]], r.x + r.w / 2, r.y + r.h / 2 + 5, {
      size: 15, color: on ? '#fff' : MUTED, align: 'center', weight: 700,
    });
  }
}

function drawLooks(ctx, look) {
  for (let i = 0; i < LOOK_IDS.length; i++) {
    const r = lookRect(i);
    const on = LOOK_IDS[i] === look;
    fillRound(ctx, r.x, r.y, r.w, r.h, 17, on ? ACCENT : '#e7ddcd');
    text(ctx, nameOf(SHOP_LOOKS[LOOK_IDS[i]]), r.x + r.w / 2, r.y + r.h / 2 + 5, {
      size: 15, color: on ? '#fff' : MUTED, align: 'center', weight: 700,
    });
  }
}

function drawOwners(ctx, owner, time) {
  for (let i = 0; i < OWNER_CHOICES.length; i++) {
    const r = ownerRect(i);
    const on = OWNER_CHOICES[i] === owner;
    fillRound(ctx, r.x, r.y, r.w, r.h, 12, on ? '#fff' : '#f2e9da');
    if (on) chosenRing(ctx, r);
    // The one you picked is the only one breathing.
    drawCharacter(ctx, {
      x: r.x + r.w / 2, y: r.y + r.h - 12, look: ownerLooks[i],
      facing: 1, turn: 1, walkT: on ? time : 0, moving: false, carry: null, apron: true,
    });
  }
}

function drawSizes(ctx, size) {
  for (let i = 0; i < SHOP_SIZE_IDS.length; i++) {
    const s = SHOP_SIZES[SHOP_SIZE_IDS[i]];
    const r = sizeRect(i);
    const on = s.id === size;
    fillRound(ctx, r.x, r.y, r.w, r.h, 14, on ? '#fff' : '#f2e9da');
    if (on) chosenRing(ctx, r);

    // The numbers live in the left column; the room has the right.
    const col = ROOM.cx - ROOM.w / 2 - 14;

    const pyeong = say('start.pyeong', { n: s.pyeong });
    const wPyeong = textWidth(ctx, pyeong, 16, 800);
    // The floor area goes to the far edge of the card, not to the edge of the
    // left column: the room behind it begins lower down now, so the top of
    // the card is clear all the way across, and the name needs it. Shrinking
    // the name to make way stopped working when a floor went under the type -
    // 'Mid-Size Shop' came out over '20 pyeong' - and all three English names
    // were wider than the column allowed, the shortest of them by a pixel.
    const nameRoom = r.w - 36 - wPyeong - 12;
    text(ctx, nameOf(s), r.x + 18, r.y + 32, {
      size: fit(ctx, nameOf(s), 20, nameRoom, 800), color: INK, weight: 800,
    });
    text(ctx, pyeong, r.x + r.w - 18, r.y + 31, {
      size: 16, color: ACCENT, align: 'right', weight: 800,
    });
    // How many days the shop could stand still and still pay its rent.
    //
    // This line used to be given over to a warning whenever that number was
    // one or less, on the reasoning that a player who learns it on the
    // evening of day one has already spent their only day. The rents have
    // moved since: every shop on the screen is now one day or nought, so the
    // warning was on all three cards at once, saying the same sentence three
    // times and distinguishing nothing — and it was sitting on the three
    // blurbs, which are the only words on this screen that tell the shops
    // apart. The warning is not lost: the runway row below is drawn in the
    // accent colour whenever it applies, which is where somebody comparing
    // three cards is already looking.
    const runway = Math.floor(s.startingMoney / s.dailyRent);
    const tight = runway <= 1;
    const note = blurbOf(s);
    // Two lines, wrapped, rather than one line set small enough to fit: these
    // sentences are the only words on the screen that tell the three shops
    // apart, and the size that fitted them on one line is under the floor in
    // the smallest frame, where they simply ran out under the room.
    wrapTo(ctx, note, 13, col - 18, 400, 3).forEach((line, n) => {
      text(ctx, line, r.x + 18, r.y + 54 + n * 16, { size: 13, color: MUTED });
    });

    const stats = [
      [say('start.money'), s.startingMoney.toLocaleString()],
      [say('start.rent'), s.dailyRent.toLocaleString() + say('settle.perDay')],
      // One day is a day, not 1 days.
      [say('start.runway'),
        say(runway === 1 ? 'start.day1' : 'start.days', { n: runway }), tight],
      [say('start.seats'), String(seatsOf(s))],
      [say('start.staff'), String(s.staffMax)],
    ];
    stats.forEach(([label, value, warn], n) => {
      const y = r.y + 96 + n * 22;
      text(ctx, label, r.x + 18, y, { size: 13, color: warn ? ACCENT : MUTED });
      text(ctx, value, r.x + col, y, {
        size: 14, color: warn ? ACCENT : INK, align: 'right', weight: 700,
      });
    });

    const art = ROOM_ART[s.id];
    if (art) {
      drawSprite(ctx, art.sheet, art.frame, r.x + ROOM.cx, r.y + ROOM.cy,
        ROOM.w / ROOM_ART.large.frame[2], { anchor: 'center' });
    }
  }
}

function drawOps(ctx, choice) {
  const groups = opsGroups(choice);
  let anyLocked = false;
  groups.forEach((group, g) => {
    fillRound(ctx, opsX(g), OPS.y, OPS.w, OPS.h, 14, '#f2e9da');
    text(ctx, group.label, opsX(g) + 14, OPS.y + 28, { size: 13, color: MUTED, weight: 800 });

    group.options.forEach((opt, i) => {
      const r = opsRect(g, i, group.options.length);
      const on = choice[group.key] === opt.value;
      // Something you cannot pay for today is drawn as what it is.
      const ok = on || canAfford(choice, { [group.key]: opt.value });
      if (!ok) anyLocked = true;
      fillRound(ctx, r.x, r.y, r.w, r.h, 9,
        on ? ACCENT : ok ? '#fff' : 'rgba(255,255,255,.45)');
      text(ctx, opt.label, r.x + r.w / 2, r.y + r.h / 2 + 5, {
        size: 14, color: on ? '#fff' : ok ? INK : FAINT, align: 'center', weight: 700,
      });
    });
  });
  // Greying a choice out says it is shut, not why. Nobody should have to work
  // out that the money ran out, or think the machine is gone for good.
  if (anyLocked) {
    text(ctx, say('start.locked'), WORLD_W / 2, OPEN_BUTTON.y - 14, {
      size: 12, color: MUTED, align: 'center',
    });
  }
}

// The two numbers every choice above moves.
function drawPurse(ctx, choice) {
  // High enough that the line about greyed-out options, which only turns up
  // when money is short, has a line of its own underneath rather than sitting
  // on top of "a day, before you sell anything".
  const y = OPS.y + OPS.h + 24;
  const gap = 300;
  const pair = (cx, value, label, color) => {
    text(ctx, value.toLocaleString(), cx, y, {
      size: 30, color, align: 'right', weight: 800,
    });
    text(ctx, label, cx + 12, y, { size: 13, color: MUTED });
  };
  pair(WORLD_W / 2 - gap, inHandOf(choice), say('start.inHand'), INK);
  pair(WORLD_W / 2 + 108, fixedCostOf(choice), say('start.fixed'), ACCENT);
}

function drawOpen(ctx, time) {
  const b = OPEN_BUTTON;
  const pulse = 1 + Math.sin(time * 4) * 0.02;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.scale(pulse, pulse);
  fillRound(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 14, ACCENT);
  text(ctx, say('start.begin'), 0, 8, { size: 22, color: '#fff', align: 'center', weight: 800 });
  ctx.restore();
}
