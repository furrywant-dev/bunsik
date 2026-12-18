// The pause button and what it opens.
//
// A web game has no window to close, so "quit" here means one of the two
// things a player actually wants mid-service: stop for today and take the
// settlement, or give this shop up and open a different one. The second
// throws away everything earned, so it asks twice.

import { fillRound, text } from './draw.js';
import { WORLD_W, WORLD_H } from '../sim/layout.js';
import { say } from '../i18n.js';

const INK = '#3b2f28';
const MUTED = '#8a7968';
const ACCENT = '#c0442f';

// Top right, clear of the menu signs painted on the wall from x 328 to 1040.
export const PAUSE_BTN = { x: 1242, y: 44, r: 19 };

const ROW = { w: 380, h: 62, gap: 14 };
const rowY = (i) => WORLD_H / 2 - 56 + i * (ROW.h + ROW.gap);
const rowRect = (i) => ({
  x: WORLD_W / 2 - ROW.w / 2, y: rowY(i), w: ROW.w, h: ROW.h,
});

export function drawPauseButton(ctx) {
  const b = PAUSE_BTN;
  fillRound(ctx, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, 10, 'rgba(32,26,22,.46)');
  ctx.fillStyle = '#fff';
  ctx.fillRect(b.x - 6, b.y - 8, 4, 16);
  ctx.fillRect(b.x + 2, b.y - 8, 4, 16);
}

export function hitPauseButton(x, y) {
  const b = PAUSE_BTN;
  return Math.abs(x - b.x) <= b.r + 4 && Math.abs(y - b.y) <= b.r + 4;
}

// `armed` is true once the player has tapped "start a new shop" once.
export function drawPause(ctx, armed) {
  ctx.fillStyle = 'rgba(24,18,15,.62)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  text(ctx, say('pause.title'), WORLD_W / 2, rowY(0) - 34, {
    size: 20, color: '#f3e7d8', align: 'center', weight: 800,
  });

  const rows = [
    { label: say('pause.resume'), note: null, accent: true },
    { label: say('pause.close'), note: say('pause.closeNote'), accent: false },
    {
      label: armed ? say('pause.homeSure') : say('pause.home'),
      note: say('pause.homeNote'),
      accent: false,
      warn: armed,
    },
  ];

  rows.forEach((row, i) => {
    const r = rowRect(i);
    fillRound(ctx, r.x, r.y, r.w, r.h, 14,
      row.accent ? ACCENT : row.warn ? '#f7dcd6' : '#f6efe4');
    const ink = row.accent ? '#fff' : row.warn ? ACCENT : INK;
    text(ctx, row.label, WORLD_W / 2, r.y + (row.note ? 28 : 38), {
      size: 17, color: ink, align: 'center', weight: 800,
    });
    if (row.note) {
      text(ctx, row.note, WORLD_W / 2, r.y + 47, {
        size: 12, color: row.warn ? ACCENT : MUTED, align: 'center',
      });
    }
  });
}

// Which row was pressed: 'resume', 'close', 'home', or null.
export function hitPause(x, y) {
  const keys = ['resume', 'close', 'home'];
  for (let i = 0; i < keys.length; i++) {
    const r = rowRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return keys[i];
  }
  return null;
}
