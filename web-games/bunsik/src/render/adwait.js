// While an advert is being fetched, and while one is playing.
//
// Asking for an ad is not instant: there is an auction behind it and it can
// take a few seconds to come back with either an advert or a shrug. The portal
// asks that nothing in the game can be pressed in the meantime, so this covers
// the screen and the shop swallows every press behind it until the answer
// arrives. Without it a player taps twice and buys two upgrades, or starts
// tomorrow while an advert is opening on top of them.

import { text } from './draw.js';
import { WORLD_W, WORLD_H } from '../sim/layout.js';
import { say } from '../i18n.js';

export function drawAdWait(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(14,11,10,.82)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2 - 16;
  ctx.strokeStyle = 'rgba(243,231,216,.22)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, t * 4, t * 4 + 1.5);
  ctx.stroke();

  text(ctx, say('ad.wait'), cx, cy + 62, {
    size: 18, color: '#f3e7d8', align: 'center', weight: 700,
  });
  ctx.restore();
}
