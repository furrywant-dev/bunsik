// The gauge the game is named after, and the button that spends it.
//
// One element, always in the same corner, doing three jobs in turn: a ring
// that fills as the owner carries plates, a button that asks to be pressed
// once it is full, and a countdown while it runs. Three separate widgets
// appearing and disappearing in the bottom corner would be three things to
// learn; one thing changing colour is one.
//
// It answers to a finger only while it is full. That matters more here than
// on the two corner buttons at the top: this one sits over the floor, and a
// tap on the floor is how the whole game is played. An element that swallowed
// taps for the four minutes it is not ready would cost the player a walk
// every time they wanted to stand near the door.

import { circle, text, textWidth, fillRound } from './draw.js';
import { WORLD_W, WORLD_H } from '../sim/layout.js';
import { FEVER } from '../data/heat.js';
import { say } from '../i18n.js';

// Lifted clear of the door. At the old height the gauge sat 48 world pixels
// from the spot people walk in on, which is inside its own shadow: every
// arrival crossed it, and a dial with somebody's head passing through it
// four times a minute is a dial nobody reads.
export const FEVER_BTN = { x: WORLD_W - 92, y: WORLD_H - 150, r: 44 };
// Wider than it is drawn, the same bargain the pause button strikes: forty
// world pixels is about twenty real ones on a phone held sideways.
const HIT_R = 62;

const READY = '#ffd166';
const RUNNING = '#ff7a3d';
const WAITING = 'rgba(255,209,102,.5)';

export function hitFeverButton(x, y, ready) {
  if (!ready) return false;
  return Math.hypot(x - FEVER_BTN.x, y - FEVER_BTN.y) <= HIT_R;
}

// fill  0..1, how full the gauge is
// left  0..1, how much of a running fever is left, or 0 when none runs
// t     seconds since the shop opened, for the pulse
export function drawFeverButton(ctx, fill, left, t) {
  const b = FEVER_BTN;
  const running = left > 0;
  const ready = !running && fill >= 1;
  // A slow breath while it waits to be pressed, so a full gauge is noticed
  // out of the corner of an eye in a room with twelve people in it.
  const pulse = ready ? 1 + 0.06 * Math.sin(t * 5.2) : 1;
  const r = b.r * pulse;

  ctx.save();
  circle(ctx, b.x, b.y, r + 7, 'rgba(26,20,16,.42)');

  // The ring. Clockwise from the top, which is the only direction a gauge
  // reads as filling.
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath();
  ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
  ctx.stroke();

  const sweep = running ? left : Math.min(1, fill);
  if (sweep > 0) {
    ctx.strokeStyle = running ? RUNNING : ready ? READY : WAITING;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sweep);
    ctx.stroke();
  }

  circle(ctx, b.x, b.y, r - 8,
    running ? 'rgba(255,122,61,.9)' : ready ? 'rgba(255,209,102,.92)' : 'rgba(32,26,22,.5)');

  // What is written in the middle. The name of the thing while it can be
  // pressed, the seconds left while it runs, and nothing at all before then:
  // a gauge that is a quarter full does not need a caption.
  if (running) {
    text(ctx, String(Math.ceil(left * 10) / 10 >= 10 ? 10 : Math.ceil(left * 10)),
      b.x, b.y + 11, {
        size: 30, color: '#2b1a10', align: 'center', weight: 900,
      });
  } else if (ready) {
    // And when it is full, what pressing it buys. The ring pulses and the
    // word inside reads GO, which between them say a press is wanted; what
    // neither said was what the press is worth. The gauge doubles tips for
    // ten seconds, and a player who does not know that cannot choose the
    // moment to spend it on - which is the whole decision the gauge exists
    // to pose. Read off the numbers themselves, so the line cannot drift
    // away from what the gauge actually does.
    text(ctx, say('fever.effect', { s: FEVER.seconds, x: FEVER.tipMult }),
      b.x, b.y - r - 12, {
        size: 13, color: '#ffd166', align: 'center', weight: 800,
        stroke: 'rgba(0,0,0,.6)',
      });
    const label = say('fever.go');
    const size = Math.min(19, (r * 1.74) / Math.max(1, textWidth(ctx, label, 19, 900)) * 19);
    text(ctx, label, b.x, b.y + size * 0.36, {
      size, color: '#2b1a10', align: 'center', weight: 900,
    });
  } else {
    // What it is and how full it is. A bare `14` in a corner is a number
    // with nothing attached: it was read as a count of something, which it
    // is not, and the one thing it had to say — that this fills up and then
    // does something — it never said.
    text(ctx, say('fever.name'), b.x, b.y - 6, {
      size: 13, color: 'rgba(255,255,255,.66)', align: 'center', weight: 800,
    });
    text(ctx, `${Math.floor(fill * 100)}%`, b.x, b.y + 18, {
      size: 19, color: 'rgba(255,255,255,.82)', align: 'center', weight: 800,
    });
  }
  ctx.restore();
}

// The banner across the middle of the room when one starts. Short, big, and
// gone again before it can get in the way of the thing it is celebrating.
export function drawFeverShout(ctx, age) {
  const t = Math.min(1, age / 0.9);
  const label = say('fever.shout');
  const size = 56 - 10 * t;
  const w = textWidth(ctx, label, size, 900) + 56;
  const y = WORLD_H * 0.42 - t * 26;
  ctx.save();
  ctx.globalAlpha = 1 - t * t;
  fillRound(ctx, WORLD_W / 2 - w / 2, y - size * 0.82, w, size * 1.24, 18,
    'rgba(255,122,61,.92)');
  text(ctx, label, WORLD_W / 2, y + size * 0.3, {
    size, color: '#fff', align: 'center', weight: 900, stroke: 'rgba(90,30,0,.6)', strokeWidth: 4,
  });
  ctx.restore();
}
