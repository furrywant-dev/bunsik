// The shop itself: floor, kitchen line, tables, counters.
//
// Every piece is drawn from the art when the art has loaded and from shapes
// when it has not, so the shop is playable from the first frame and never
// half-drawn.

import { fillRound, circle, groundShadow, text, textWidth, meter } from './draw.js';
import {
  TABLES, BAR, TAKEAWAY, ENTRANCE, WORLD_W, WORLD_H, openTables, openBarSeats,
} from '../sim/layout.js';
import { INGREDIENTS, MENU, SIGN_DISHES } from '../data/menu.js';
import { FULL_SHOP, isOpen, stationOpen, cooking, cookTimeOf } from '../sim/kitchen.js';
import { drawDish } from './character.js';
import { ready, drawSprite, drawBackground } from './atlas.js';
import { PROPS, FOOD, BINS, STATION_ART, STATION_BUSY, BIN_ART, PROPS_SHEET } from '../data/sprites.js';
import { say, nameOf } from '../i18n.js';

// Draws a prop by name. Returns false if that drawing is not available, so
// the caller can fall back to shapes. Ingredient bins are looked up too: most
// are on a sheet of their own, but the first two were drawn onto the food
// sheet, beside the food they hold.
function prop(ctx, key, x, y, scale = 1, opts = {}) {
  const art = PROPS[key] || BINS[key] || FOOD[key];
  if (!art || !ready(art.sheet)) return false;
  return drawSprite(ctx, art.sheet, art.frame, x, y, art.scale * scale, opts);
}

// A kiosk is bought and paid for, so it has to be standing there. Before
// this the shop took the money and put nothing in the room: people queued at
// a patch of empty floor.
export function drawKiosk(ctx, kind, x, y) {
  groundShadow(ctx, x, y + 2, 26, 9);
  // Drawn at full size. At 0.62 it came up to a customer's waist and read as
  // a bin, which is a poor look for the shop's most expensive purchase.
  if (prop(ctx, kind, x, y + 2)) return;
  fillRound(ctx, x - 22, y - 98, 44, 98, 8, '#59646f');
  fillRound(ctx, x - 17, y - 88, 34, 44, 5, '#8fd0ff');
}

export function drawFloor(ctx, look) {
  if (drawBackground(ctx, WORLD_W, WORLD_H, look)) return;

  // wall
  ctx.fillStyle = '#f0e2d0';
  ctx.fillRect(0, 0, WORLD_W, 170);
  ctx.fillStyle = '#e2cdb4';
  for (let x = 0; x < WORLD_W; x += 64) ctx.fillRect(x, 0, 2, 170);
  for (let y = 0; y < 170; y += 48) ctx.fillRect(0, y, WORLD_W, 2);
  ctx.fillStyle = '#c0442f';
  ctx.fillRect(0, 150, WORLD_W, 22);

  // floor
  ctx.fillStyle = '#e8ddcb';
  ctx.fillRect(0, 172, WORLD_W, WORLD_H - 172);
  ctx.fillStyle = 'rgba(160,140,115,.22)';
  for (let y = 172; y < WORLD_H; y += 56) ctx.fillRect(0, y, WORLD_W, 2);
  for (let x = 0; x < WORLD_W; x += 56) ctx.fillRect(x, 172, 2, WORLD_H - 172);

  // entrance mat
  fillRound(ctx, ENTRANCE.x - 70, ENTRANCE.y - 34, 150, 70, 10, 'rgba(192,68,47,.18)');
}

export function drawKitchen(ctx, kitchen, d = FULL_SHOP) {
  // The counter is painted into the shop once the background is up.
  if (!ready(PROPS_SHEET)) {
    fillRound(ctx, 200, 230, 950, 86, 14, '#b9c2c9');
    fillRound(ctx, 200, 230, 950, 16, 8, '#d7dee3');
  }

  for (const bin of kitchen.bins) {
    const ing = INGREDIENTS[bin.ingredient];
    // Where the bin meets the worktop, measured off the background: any lower
    // and it hangs over the front edge of the counter.
    const base = bin.y + 5;
    if (!isOpen(d, bin.dish)) { drawShuttered(ctx, bin.x, base - 30, 68); continue; }
    groundShadow(ctx, bin.x, base, 30, 7);
    if (prop(ctx, BIN_ART[bin.ingredient], bin.x, base)) continue;
    fillRound(ctx, bin.x - 32, base - 54, 64, 54, 8, ing.bin);
    for (let i = 0; i < 4; i++) {
      fillRound(ctx, bin.x - 22 + i * 12, base - 48, 8, 26, 4, ing.color);
    }
    fillRound(ctx, bin.x - 34, base - 60, 68, 12, 6, '#9aa6ae');
  }

  for (const st of kitchen.stations) {
    if (!stationOpen(d, st.id)) drawShuttered(ctx, st.x, st.y, 92);
  }
}

// One cooking station, drawn in its place among the people rather than behind
// all of them. Standing at a stove used to put the cook on top of it, as if
// they had climbed up, and nothing on screen said they had reached it.
export function drawStation(ctx, st, d = FULL_SHOP) {
  if (!stationOpen(d, st.id)) return;
  const busyWith = cooking(st);
  const dish = busyWith ? MENU[busyWith] : null;
  groundShadow(ctx, st.x, st.y + 30, 42, 9);
  // A stove with something in it is drawn with that something in it. The cold
  // stove and the working one are the same object at the same height, so the
  // swap reads as the pan filling rather than as the furniture changing.
  const working = busyWith && st.rate !== 0 && STATION_BUSY[st.id];
  if (working && ready(working.sheet)
    && drawSprite(ctx, working.sheet, working.frame, st.x, st.y + 30, working.scale)) {
    // drawn
  } else if (!prop(ctx, STATION_ART[st.id], st.x, st.y + 30)) {
    fillRound(ctx, st.x - 44, st.y - 28, 88, 60, 9, '#8e9aa3');
    fillRound(ctx, st.x - 38, st.y - 24, 76, 40, 6, dish ? dish.sauce : '#3f4750');
  }

  if (dish) {
    // A pan nobody is holding is a pan not cooking, and the player has to be
    // able to see that from across the shop. The bar goes cold and the steam
    // stops; what is left is a stove sitting there with food on it.
    const stalled = st.rate !== undefined && st.rate < 1;
    const dead = st.rate === 0;
    if (dead) {
      const t = st.progress / cookTimeOf(busyWith, d);
      meter(ctx, st.x - 34, st.y + 20, 68, 7, t, '#9a8f84');
      text(ctx, say('kitchen.comeHere'), st.x, st.y - 46,
        { size: 14, color: '#fff', stroke: '#8c3b1e', align: 'center', weight: 700 });
    } else if (!stalled) {
      // Heat under the pan, pulsing. It sits behind whoever is standing at the
      // stove, which is the right place for it: what shows is the light at
      // their feet and around their legs.
      const flare = 0.5 + 0.5 * Math.sin(performance.now() / 190 + st.x);
      ctx.save();
      ctx.globalAlpha = 0.16 + flare * 0.14;
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.ellipse(st.x, st.y - 12, 30 + flare * 4, 11 + flare * 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (st.queue.length > 1) {
    text(ctx, `+${st.queue.length - 1}`, st.x + 34, st.y - 30, { size: 15, color: '#fff', stroke: '#2b2b33', align: 'center' });
  }

  // finished plates waiting on the pass
  st.output.forEach((o, i) => {
    drawDish(ctx, st.x - 26 + i * 26, st.y + 44, MENU[o.dish], 0.95);
  });
  if (st.output.length >= d.outputCap) {
    text(ctx, say('shop.full'), st.x, st.y - 36, { size: 14, color: '#ffd166', stroke: '#2b2b33', align: 'center' });
  }
}

// How far a stove is, drawn after everybody so the one person it is about is
// not standing in front of it.
//
// The bar used to sit at the stove's foot and the steam behind its shoulders,
// which meant that the moment somebody walked up to cook — the only moment the
// reading matters — the cook's own body covered both. Standing at a stove was
// standing in the dark. Both now clear head height: the bar above the cook,
// the steam above that, each puff on its own phase and drifting as it rises,
// so the difference between a stove being worked and one left ticking over
// reads from across the room.
export function drawStationHeat(ctx, st, d = FULL_SHOP) {
  if (!stationOpen(d, st.id)) return;
  const busyWith = cooking(st);
  if (!busyWith) return;
  if (st.rate === 0) return;              // the bar and the shout say it instead
  const stalled = st.rate !== undefined && st.rate < 1;

  // The bar goes on the wall above the stove: the only clear space on that
  // line, since the cook fills everything between the pan and the counter.
  const t = st.progress / cookTimeOf(busyWith, d);
  meter(ctx, st.x - 34, st.y - 104, 68, 8, t, stalled ? '#e9a13b' : '#ffd166');

  // The steam still comes off the pan, and passes in front of whoever is
  // standing at it, because that is where steam goes.
  const now = performance.now();
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const p = (now / 760 + i * 0.2 + st.x * 0.013) % 1;
    ctx.globalAlpha = (1 - p) * 0.5 * (stalled ? 0.4 : 1);
    const drift = Math.sin(p * 3.1 + i) * 9;
    circle(ctx, st.x - 26 + i * 13 + drift * p, st.y - 24 - p * 64,
      4 + p * 5, 'rgba(255,255,255,.75)');
  }
  ctx.restore();
}

export function drawTakeaway(ctx, d = FULL_SHOP) {
  if (!d.takeaway) { drawShuttered(ctx, TAKEAWAY.x, TAKEAWAY.y, 108); return; }
  groundShadow(ctx, TAKEAWAY.x, TAKEAWAY.y + 32, 48, 10);
  if (!prop(ctx, 'st_takeaway', TAKEAWAY.x, TAKEAWAY.y + 32)) {
    fillRound(ctx, TAKEAWAY.x - 52, TAKEAWAY.y - 30, 104, 64, 10, '#a8b4bd');
    fillRound(ctx, TAKEAWAY.x - 52, TAKEAWAY.y - 30, 104, 14, 7, '#c6d0d7');
  }
  text(ctx, say('shop.takeaway'), TAKEAWAY.x, TAKEAWAY.y + 50, {
    size: 13, color: '#6b5a4a', align: 'center', weight: 700,
  });
}

// Equipment the shop has not bought yet: present, but shuttered.
function drawShuttered(ctx, x, y, w) {
  fillRound(ctx, x - w / 2, y - 28, w, 58, 9, 'rgba(120,112,100,.3)');
  ctx.save();
  ctx.strokeStyle = 'rgba(90,84,74,.45)';
  ctx.lineWidth = 4;
  ctx.setLineDash([9, 7]);
  ctx.strokeRect(x - w / 2, y - 28, w, 58);
  ctx.restore();
}

// Stools sit under everyone, so they are drawn before the depth-sorted pass.
export function drawStools(ctx, d = FULL_SHOP) {
  for (const t of openTables(d.tableCount)) {
    groundShadow(ctx, t.x, t.y + 34, 64, 12);
    for (const s of t.seats) drawStool(ctx, s.x, s.y + 10);
  }
  // The bar's own stools are painted into the shop already.
  if (!ready(PROPS_SHEET)) {
    for (const s of openBarSeats(d.barCount)) drawStool(ctx, s.x, s.y + 10);
  }
}

function drawStool(ctx, x, y) {
  groundShadow(ctx, x, y + 4, 16, 5);
  if (prop(ctx, 'stool', x, y + 4, 0.44)) return;
  circle(ctx, x, y - 6, 15, '#c0442f');
  circle(ctx, x, y - 9, 15, '#d8543d');
}

// Table tops join the depth sort so people behind a table are partly hidden by
// it and people in front of it are drawn over it.
export function drawTableTop(ctx, t) {
  if (prop(ctx, 'table', t.x, t.y + 34, 0.92)) return;
  fillRound(ctx, t.x - 58, t.y - 30, 116, 62, 10, '#d9a05b');
  fillRound(ctx, t.x - 58, t.y - 30, 116, 12, 6, '#e8b672');
}

// The menu board painted on the wood room's wall.
//
// The ten cards are part of the picture, and the names on them were painted
// before the menu settled: they advertise 오뎅, 튀김 and 쫄면, which the shop
// does not sell, miss five dishes it does, are only in Korean, and two of
// them are misspelt. So the card fronts are repainted here and the real names
// written on them, in whichever language the player is reading.
//
// Measured off bg-shop-wood.webp: each pair is a card's left and right edge,
// and the glyphs on it sit between y 24 and y 64.
const SIGN_CARDS = [
  [327, 403], [416, 474], [486, 543], [556, 612], [625, 681],
  [693, 750], [762, 818], [831, 888], [901, 958], [971, 1028],
];
const SIGN_TOP = 24;
const SIGN_BOTTOM = 65;
const SIGN_PAPER = '#fde1a0';
const SIGN_INK = '#6b4a2a';
const SIGN_MAX = 17;
// Below this a name on one line is a smudge from across the room, so it wraps.
const SIGN_ONE_MIN = 13;
const SIGN_MIN = 9;
const HANGUL = /[\uac00-\ud7a3]/;

// Fits a dish name onto a card. One line as large as it will go, and if that
// would come out too small to read across the room, two lines instead: broken
// at the space nearest the middle, or, for a Korean name written without
// spaces, in the middle. The array carries the size to draw it at.
function signLines(ctx, name, room) {
  let size = SIGN_MAX;
  while (size > SIGN_ONE_MIN && textWidth(ctx, name, size, 800) > room) size -= 1;
  if (textWidth(ctx, name, size, 800) <= room) {
    const one = [name];
    one.size = size;
    return one;
  }
  const spaces = [];
  for (let i = 0; i < name.length; i++) if (name[i] === ' ') spaces.push(i);
  let cut = Math.floor(name.length / 2);
  let skip = 0;
  if (spaces.length) {
    cut = spaces.reduce((best, i) =>
      Math.abs(i - name.length / 2) < Math.abs(best - name.length / 2) ? i : best);
    skip = 1;
  } else if (!HANGUL.test(name)) {
    // A Korean name breaks cleanly anywhere, an English word does not:
    // 'Tteok bokki' reads worse small than 'Tteokbokki' reads smaller.
    while (size > SIGN_MIN && textWidth(ctx, name, size, 800) > room) size -= 1;
    const one = [name];
    one.size = size;
    return one;
  }
  const two = [name.slice(0, cut), name.slice(cut + skip)];
  let s2 = SIGN_MAX;
  const widest = () => Math.max(textWidth(ctx, two[0], s2, 800), textWidth(ctx, two[1], s2, 800));
  while (s2 > SIGN_MIN && widest() > room) s2 -= 1;
  two.size = s2;
  return two;
}

export function drawMenuSigns(ctx, look, d = FULL_SHOP) {
  if (look !== 'wood') return;              // the steel room hangs no cards
  SIGN_CARDS.forEach(([x0, x1], i) => {
    ctx.fillStyle = SIGN_PAPER;
    ctx.fillRect(x0 + 2, SIGN_TOP, x1 - x0 - 4, SIGN_BOTTOM - SIGN_TOP);

    const dish = SIGN_DISHES[i];
    if (!dish) return;
    const room = x1 - x0 - 12;
    const lines = signLines(ctx, nameOf(dish), room);
    const size = lines.size;
    ctx.save();
    if (!isOpen(d, dish.id)) ctx.globalAlpha = 0.34;
    const mid = (SIGN_TOP + SIGN_BOTTOM) / 2;
    const step = size + 3;
    const first = mid + size * 0.35 - (lines.length - 1) * step / 2;
    lines.forEach((line, n) => {
      text(ctx, line, (x0 + x1) / 2, first + n * step, {
        size, color: SIGN_INK, align: 'center', weight: 800,
      });
    });
    ctx.restore();
  });
}
