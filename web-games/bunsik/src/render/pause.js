// The pause button and what it opens.
//
// A web game has no window to close, so "quit" here means one of the two
// things a player actually wants mid-service: stop for today and take the
// settlement, or give this shop up and open a different one. The second
// throws away everything earned, so it asks twice.

import { fillRound, text } from './draw.js';
import { WORLD_W, WORLD_H } from '../sim/layout.js';
import { say } from '../i18n.js';
import { FEVER } from '../data/heat.js';
import { BROKE } from '../data/operations.js';

const INK = '#3b2f28';
const MUTED = '#8a7968';
const ACCENT = '#c0442f';

// Top right, clear of the menu signs painted on the wall from x 328 to 1040.
export const PAUSE_BTN = { x: 1242, y: 44, r: 19 };
// Straight under it. Muting is worth a button of its own rather than two taps
// through a menu: somebody whose room has gone quiet wants it off now.
export const SOUND_BTN = { x: 1242, y: 88, r: 19 };

// The two switches inside the menu, side by side under the three rows.
const TOGGLE = { w: 182, h: 46, gap: 16 };
export const toggleRect = (i) => ({
  x: WORLD_W / 2 - TOGGLE.w - TOGGLE.gap / 2 + i * (TOGGLE.w + TOGGLE.gap),
  y: rowY(3) + 10, w: TOGGLE.w, h: TOGGLE.h,
});

const ROW = { w: 380, h: 62, gap: 14 };
const rowY = (i) => WORLD_H / 2 - 56 + i * (ROW.h + ROW.gap);
export const rowRect = (i) => ({
  x: WORLD_W / 2 - ROW.w / 2, y: rowY(i), w: ROW.w, h: ROW.h,
});

// Once the warning is up, the row stops being one button and becomes two.
//
// It used to be the same button twice: press to arm it, press again to lose
// the shop. Two presses in the same place is how a finger behaves when it
// thinks the first one did not register, not how somebody decides to throw a
// week away, and there was no way to say no except to press something else
// and hope that counted. Now the press that armed it lands on 'keep it' if it
// is repeated - that half sits where the row's label was - and giving the
// shop up means moving the thumb somewhere it has never pressed before.
const ARM_GAP = 10;
export const giveUpSplit = () => {
  const r = rowRect(2);
  const keepW = Math.round((r.w - ARM_GAP) * 0.62);
  return {
    keep: { x: r.x, y: r.y, w: keepW, h: r.h },
    go: { x: r.x + keepW + ARM_GAP, y: r.y, w: r.w - keepW - ARM_GAP, h: r.h },
  };
};

export function drawPauseButton(ctx) {
  const b = PAUSE_BTN;
  fillRound(ctx, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, 10, 'rgba(32,26,22,.46)');
  ctx.fillStyle = '#fff';
  ctx.fillRect(b.x - 6, b.y - 8, 4, 16);
  ctx.fillRect(b.x + 2, b.y - 8, 4, 16);
}

// The two corner buttons are nineteen world pixels across, which on a phone
// held sideways is about ten real ones: too small to hit and too close
// together to hit the right one. They are not redrawn bigger — there is
// nothing up there worth more room — but the area that answers to a finger is,
// and the two areas are cut apart along the line between them so a thumb aimed
// at one can never land on the other.
const TOP_PAD_X = 30;
const TOP_TOP = PAUSE_BTN.y - 32;
const TOP_SPLIT = (PAUSE_BTN.y + SOUND_BTN.y) / 2;
const TOP_BOTTOM = SOUND_BTN.y + 32;

function inTopStrip(x, y) {
  return Math.abs(x - PAUSE_BTN.x) <= TOP_PAD_X && y >= TOP_TOP && y <= TOP_BOTTOM;
}

export function hitPauseButton(x, y) {
  return inTopStrip(x, y) && y < TOP_SPLIT;
}

// A speaker, with a bar through it when everything is off.
export function drawSoundButton(ctx, on) {
  const b = SOUND_BTN;
  fillRound(ctx, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, 10, 'rgba(32,26,22,.46)');
  ctx.fillStyle = on ? '#fff' : '#b9aa9c';
  ctx.beginPath();
  ctx.moveTo(b.x - 8, b.y - 3.5);
  ctx.lineTo(b.x - 4, b.y - 3.5);
  ctx.lineTo(b.x + 1, b.y - 8.5);
  ctx.lineTo(b.x + 1, b.y + 8.5);
  ctx.lineTo(b.x - 4, b.y + 3.5);
  ctx.lineTo(b.x - 8, b.y + 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = on ? '#fff' : '#b9aa9c';
  ctx.lineWidth = 2;
  if (on) {
    ctx.beginPath();
    ctx.arc(b.x + 2, b.y, 6, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x + 2, b.y, 10, -0.8, 0.8);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(b.x + 3, b.y - 6);
    ctx.lineTo(b.x + 12, b.y + 6);
    ctx.stroke();
  }
}

export function hitSoundButton(x, y) {
  return inTopStrip(x, y) && y >= TOP_SPLIT;
}

// `armed` is true once the player has tapped "start a new shop" once.
// `audio` is { sfx, music }: what the two switches at the bottom are showing.
// `day` is { phase, inside }: closing up is not the same thing as settling up,
// and the row used to say it was. It stops anybody new coming in and gives
// whoever is still at a table time to finish, so what the player needs to know
// before they press it is how many of those there are.
export function drawPause(ctx, armed, audio = { sfx: true, music: true },
  day = { phase: 'service', inside: 0 }) {
  ctx.fillStyle = 'rgba(24,18,15,.62)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // The question goes where the screen's name goes. There is no room for it
  // between the rows - the gap is fourteen pixels and the line sat in the
  // button above - and a menu asking something has no business still calling
  // itself PAUSED at the top.
  text(ctx, say(armed ? 'pause.homeSure' : 'pause.title'), WORLD_W / 2, rowY(0) - 34, {
    size: 20, color: armed ? '#f0a79a' : '#f3e7d8', align: 'center', weight: 800,
  });

  const closable = day.phase === 'service';
  const closeNote = !closable ? say('pause.closeNoteAlready')
    : day.inside ? say('pause.closeNote', { n: day.inside })
    : say('pause.closeNoteEmpty');

  const rows = [
    { label: say('pause.resume'), note: null, accent: true },
    { label: say('pause.close'), note: closeNote, accent: false, off: !closable },
    { label: say('pause.home'), note: say('pause.homeNote'), accent: false },
  ];

  rows.forEach((row, i) => {
    if (i === 2 && armed) return;
    const r = rowRect(i);
    fillRound(ctx, r.x, r.y, r.w, r.h, 14,
      row.accent ? ACCENT : row.warn ? '#f7dcd6' : row.off ? '#e7ded2' : '#f6efe4');
    const ink = row.accent ? '#fff' : row.warn ? ACCENT : row.off ? MUTED : INK;
    text(ctx, row.label, WORLD_W / 2, r.y + (row.note ? 28 : 38), {
      size: 17, color: ink, align: 'center', weight: 800,
    });
    if (row.note) {
      text(ctx, row.note, WORLD_W / 2, r.y + 47, {
        size: 12, color: row.warn ? ACCENT : MUTED, align: 'center',
      });
    }
  });

  if (armed) drawArmed(ctx);

  [
    { label: say('pause.sfx'), on: audio.sfx },
    { label: say('pause.music'), on: audio.music },
  ].forEach((t, i) => {
    const r = toggleRect(i);
    fillRound(ctx, r.x, r.y, r.w, r.h, 12, t.on ? '#f6efe4' : 'rgba(74,63,55,.92)');
    text(ctx, t.label, r.x + 16, r.y + 29, {
      size: 15, color: t.on ? INK : '#c4b7a9', weight: 700,
    });
    text(ctx, say(t.on ? 'pause.on' : 'pause.off'), r.x + r.w - 16, r.y + 29, {
      size: 14, color: t.on ? ACCENT : '#9c8d7e', align: 'right', weight: 800,
    });
  });

  drawHow(ctx);
}

function drawArmed(ctx) {
  const { keep, go } = giveUpSplit();
  fillRound(ctx, keep.x, keep.y, keep.w, keep.h, 14, '#f6efe4');
  text(ctx, say('pause.homeCancel'), keep.x + keep.w / 2, keep.y + 38, {
    size: 17, color: INK, align: 'center', weight: 800,
  });
  fillRound(ctx, go.x, go.y, go.w, go.h, 14, ACCENT);
  text(ctx, say('pause.homeGo'), go.x + go.w / 2, go.y + 38, {
    size: 17, color: '#fff', align: 'center', weight: 800,
  });
}

// The five rules the shop never gets another chance to say.
//
// Three of them are taught once, by a line at the foot of the screen that goes
// when the lesson is done: how to serve somebody, what a raised hand wants,
// and that the kitchen can be pushed. A player who looked away, or who comes
// back on another day, has no way back to any of it. The other two were never
// said at all - what the gauge in the corner buys, and that the fixed costs go
// out whether anybody came in or not.
//
// Pause is where they belong. It is the one screen nobody is in a hurry on,
// it is already open when somebody has stopped to work out what they are
// doing wrong, and it costs the playing screen nothing.
const HOW = [
  ['pause.howGuest', 'pause.howGuestNote', null],
  ['pause.howHand', 'pause.howHandNote', null],
  ['pause.howKitchen', 'pause.howKitchenNote', null],
  ['pause.howFever', 'pause.howFeverNote', () => ({ s: FEVER.seconds, x: FEVER.tipMult })],
  ['pause.howRent', 'pause.howRentNote', () => ({ d: BROKE.grace })],
];
const HOW_W = 760;
const HOW_LINE = 17;

function drawHow(ctx) {
  const x = WORLD_W / 2 - HOW_W / 2;
  const top = toggleRect(0).y + TOGGLE.h + 18;
  // Something to sit on. The dimming over the room is enough to read a button
  // against and not enough to read five lines of small type against: the
  // floorboards run diagonally behind them and the stools come through.
  fillRound(ctx, x - 20, top - 20, HOW_W + 40,
    28 + HOW.length * HOW_LINE + 18, 14, 'rgba(24,18,15,.5)');
  text(ctx, say('pause.howTitle'), x + 2, top, {
    size: 11, color: 'rgba(243,231,216,.5)', weight: 800, spacing: 0.8,
  });
  // The names in one column so the eye can run down them, the rules in
  // another so a long one cannot push the next name out of line.
  HOW.forEach(([name, note, vars], i) => {
    const y = top + 20 + i * HOW_LINE;
    text(ctx, say(name), x + 2, y, {
      size: 12, color: 'rgba(243,231,216,.62)', weight: 800,
    });
    text(ctx, say(note, vars ? vars() : undefined), x + 102, y, {
      size: 12, color: 'rgba(243,231,216,.9)', weight: 600,
    });
  });
}

// Which row was pressed: 'resume', 'close', 'home', 'sfx', 'music', or null.
export function hitPause(x, y, armed = false) {
  if (armed) {
    const { keep, go } = giveUpSplit();
    if (x >= go.x && x <= go.x + go.w && y >= go.y && y <= go.y + go.h) return 'home';
    if (x >= keep.x && x <= keep.x + keep.w && y >= keep.y && y <= keep.y + keep.h) {
      return 'homeCancel';
    }
  }
  const keys = ['resume', 'close', armed ? null : 'home'];
  for (let i = 0; i < keys.length; i++) {
    if (!keys[i]) continue;
    const r = rowRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return keys[i];
  }
  const toggles = ['sfx', 'music'];
  for (let i = 0; i < toggles.length; i++) {
    const r = toggleRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return toggles[i];
  }
  return null;
}
