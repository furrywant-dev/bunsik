// The door, before the shop is ready.
//
// There was nothing here. The game started drawing on the first frame and the
// artwork arrived over the next second or two, so the first thing a new player
// saw was an empty room filling up with furniture — which reads as a broken
// game rather than a loading one, and the portal measures how many people who
// open a game ever reach gameplay.
//
// Everything on this screen is drawn from shapes and system text on purpose:
// it is the one screen that has to work before a single picture has arrived.

import { WORLD_W, WORLD_H } from '../sim/layout.js';
import { fillRound, text } from './draw.js';
import { say } from '../i18n.js';

const BAR = { w: 360, h: 12 };

export function drawBoot(ctx, progress, t) {
  ctx.fillStyle = '#17110f';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // A warm band behind the name, so the screen reads as the shop's own rather
  // than as a browser still thinking about it.
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;
  fillRound(ctx, cx - 300, cy - 94, 600, 108, 22, '#f0592f');
  text(ctx, say('boot.title'), cx, cy - 42, {
    size: 44, color: '#fff', align: 'center', weight: 800,
  });
  text(ctx, say('boot.note'), cx, cy - 8, {
    size: 15, color: 'rgba(255,255,255,.82)', align: 'center', weight: 600,
  });

  const x = cx - BAR.w / 2;
  const y = cy + 54;
  fillRound(ctx, x, y, BAR.w, BAR.h, 6, 'rgba(255,255,255,.14)');
  const at = Math.max(0.04, Math.min(1, progress));
  fillRound(ctx, x, y, BAR.w * at, BAR.h, 6, '#ffd166');

  // Three dots that keep moving even while a slow file is on its way, because
  // a bar that has not moved for four seconds looks like a bar that has died.
  const dots = '.'.repeat(1 + (Math.floor(t * 2) % 3));
  text(ctx, `${Math.round(at * 100)}%${dots}`, cx, y + 38, {
    size: 15, color: 'rgba(255,255,255,.6)', align: 'center', weight: 700,
  });
}
