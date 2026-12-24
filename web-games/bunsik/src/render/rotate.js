// What a phone held upright gets to see.
//
// The shop is a wide room: a counter along the back wall, tables in front of
// it, the door on the right. Squeezed into a portrait screen it became a strip
// about an inch tall with the whole game inside it, which is not a smaller
// version of the game so much as a picture of one.
//
// So the game does not run upright. This asks for the phone to be turned and
// holds everything until it is — the clock included, so nobody loses a
// lunchtime to having picked the phone up the wrong way round.
//
// Drawn in screen pixels, not world ones: there is no world on this screen.

import { text, textWidth, pushDrawScale, popDrawZoom } from './draw.js';
import { say } from '../i18n.js';

// Written out rather than ctx.roundRect, which older phone browsers — the ones
// most likely to be the thing held upright here — do not have.
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// How far round the phone is, 0 upright and 1 on its side. It rests upright,
// turns, rests on its side and comes back. A sine does none of that: it spends
// its time mid-turn, which reads as a phone wobbling rather than one being
// put down the other way up.
const HOLD = 1.1;
const TURN = 0.75;
const CYCLE = (HOLD + TURN) * 2;

function turn(t) {
  const u = ((t % CYCLE) + CYCLE) % CYCLE;
  if (u < HOLD) return 0;
  if (u < HOLD + TURN) return ease((u - HOLD) / TURN);
  if (u < HOLD * 2 + TURN) return 1;
  return 1 - ease((u - HOLD * 2 - TURN) / TURN);
}

const ease = (x) => x * x * (3 - 2 * x);

// Breaks a line so it fits the screen it is being read on. This screen is the
// one place in the game drawn at whatever size the phone happens to be rather
// than at a fixed 1280 wide, so a sentence that fits on a tablet runs off both
// edges of a phone unless somebody measures it.
function fit(ctx, str, size, weight, room) {
  if (textWidth(ctx, str, size, weight) <= room) return [str];
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(ctx, next, size, weight) > room) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawRotate(ctx, vw, vh, t) {
  // A unit on this screen is already a real pixel, so the smallest size the
  // writing may be drawn at is the number itself. Without this it is measured
  // against the world scale, which on an upright phone is about a third, and
  // the two lines below come out three times the size they were laid out at -
  // on top of each other and over the heading.
  pushDrawScale(1);
  ctx.fillStyle = '#17120f';
  ctx.fillRect(0, 0, vw, vh);

  const cx = vw / 2;
  const cy = vh / 2 - vh * 0.06;
  const angle = (Math.PI / 2) * turn(t);

  const h = Math.min(vw * 0.42, vh * 0.26);
  const w = h * 0.52;
  const r = w * 0.14;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = '#f3e7d8';
  ctx.lineWidth = Math.max(2, w * 0.06);
  roundRect(ctx, -w / 2, -h / 2, w, h, r);
  ctx.stroke();
  ctx.fillStyle = 'rgba(243,231,216,.16)';
  roundRect(ctx, -w / 2 + w * 0.1, -h / 2 + h * 0.09, w * 0.8, h * 0.82, r * 0.5);
  ctx.fill();
  ctx.restore();

  const room = vw * 0.88;
  let size = Math.max(13, Math.min(vw * 0.062, 30));
  while (size > 13 && textWidth(ctx, say('rotate.title'), size, 800) > room) size -= 1;
  let y = cy + h * 0.78 + size;
  text(ctx, say('rotate.title'), cx, y, {
    size, color: '#f3e7d8', align: 'center', weight: 800,
  });

  const small = Math.max(11, size * 0.62);
  y += size * 1.5;
  for (const line of fit(ctx, say('rotate.note'), small, 600, room)) {
    text(ctx, line, cx, y, { size: small, color: '#9c8b7a', align: 'center' });
    y += small * 1.35;
  }
  popDrawZoom();
}
