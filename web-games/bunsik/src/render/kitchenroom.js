// The kitchen, drawn from inside it.
//
// The same picture that shows through the hatch, filling the screen: there is
// no second drawing of this room and there does not need to be, because the
// room on the other side of the hatch is the room on the other side of the
// hatch. What is added here is the people, who are never visible through the
// hole, and the strip along the bottom, which is the way out and the only
// word the kitchen gets about the floor — the two belong together, because
// what pulls you out of here is what is happening out there.

import { WORLD_W, WORLD_H } from '../sim/layout.js';
import {
  crewSpot, LINE_Y, PICTURE_TO, DOOR_Y, BAND_H, PUSH_REACH, WAY_IN,
} from '../sim/kitchenroom.js';
import { KITCHEN_CREW } from '../data/sprites.js';
import { ready, drawSprite, drawThroughPass } from './atlas.js';
import { drawCharacter } from './character.js';
import { fillRound, text, groundShadow } from './draw.js';
import { say } from '../i18n.js';

// The drawings end a little above where he walks, so the last stretch of
// floor is drawn, in the colour the picture's own floor is leaving off at.
function floor(ctx, look) {
  const warm = look === 'steel' ? '#9a9089' : '#a9774a';
  ctx.fillStyle = warm;
  ctx.fillRect(0, PICTURE_TO - 2, WORLD_W, WORLD_H - PICTURE_TO + 2);
  ctx.fillStyle = 'rgba(0,0,0,.10)';
  for (let y = PICTURE_TO + 16; y < WORLD_H; y += 38) ctx.fillRect(0, y, WORLD_W, 3);
  const g = ctx.createLinearGradient(0, PICTURE_TO - 2, 0, WORLD_H);
  g.addColorStop(0, 'rgba(40,24,12,.26)');
  g.addColorStop(1, 'rgba(40,24,12,.04)');
  ctx.fillStyle = g;
  ctx.fillRect(0, PICTURE_TO - 2, WORLD_W, WORLD_H - PICTURE_TO + 2);
}

function crewMember(ctx, id, at, pushed, t) {
  const art = KITCHEN_CREW[id];
  groundShadow(ctx, at.x, at.y + 3, 22, 7, 0.22);
  // Somebody being leaned on works faster, and the one thing a drawing can do
  // to say so is get on with it: a shorter, quicker bob.
  const beat = pushed ? Math.sin(t * 9) * 3.2 : Math.sin(t * 3.4) * 1.6;
  if (!art || !ready(art.sheet)
    || !drawSprite(ctx, art.sheet, art.frame, at.x, at.y + beat, art.scale, { anchor: 'feet' })) {
    fillRound(ctx, at.x - 14, at.y - 70, 28, 70, 8, '#e8e2d4');
  }
}

// The way out, what it costs to stay, and how far through it he is. One strip
// rather than two, because a number about the floor and the door back to it
// are the same thought.
function band(ctx, hallState, out) {
  const y = DOOR_Y;
  ctx.fillStyle = 'rgba(24,18,14,.86)';
  ctx.fillRect(0, y, WORLD_W, BAND_H);
  if (out > 0) {
    ctx.fillStyle = 'rgba(255,209,102,.22)';
    ctx.fillRect(0, y, WORLD_W * Math.min(1, out), BAND_H);
  }
  ctx.fillStyle = hallState.waiting ? 'rgba(255,143,107,.75)' : 'rgba(255,209,102,.5)';
  ctx.fillRect(0, y, WORLD_W, 2);

  text(ctx, say('kitchen.hall'), 36, y + 26, {
    size: 13, color: 'rgba(255,255,255,.55)', weight: 700,
  });
  text(ctx, say('kitchen.waiting', { n: hallState.waiting }), 36, y + 56, {
    size: 21, color: hallState.waiting ? '#ff8f6b' : 'rgba(255,255,255,.5)', weight: 800,
  });
  text(ctx, say('kitchen.walked', { n: hallState.walkouts }), 220, y + 56, {
    size: 21, color: hallState.walkouts ? '#ff8f6b' : 'rgba(255,255,255,.4)', weight: 800,
  });
  text(ctx, say('kitchen.out'), WORLD_W - 36, y + 46, {
    size: 16, color: '#fff6e2', stroke: 'rgba(0,0,0,.45)', align: 'right', weight: 800,
  });
}

export function drawKitchenRoom(ctx, game) {
  const d = game.derived;
  const view = game.kitchenView;
  const crew = d.kitchenCrew;

  if (!drawThroughPass(ctx, d.size?.id || 'mid', 0, 0, WORLD_W, PICTURE_TO)) {
    ctx.fillStyle = '#2a2320';
    ctx.fillRect(0, 0, WORLD_W, PICTURE_TO);
  }
  floor(ctx, game.progress.shop?.look);

  const pushing = game.pushing;
  crew.forEach((id, i) => {
    crewMember(ctx, id, crewSpot(i, crew.length), id === pushing, game.elapsed);
  });

  drawCharacter(ctx, {
    x: view.x, y: view.y, look: game.player.look,
    facing: view.facing, turn: view.facing,
    walkT: game.player.walkT, moving: view.moving, apron: true,
  });

  // Who he is standing over, and what that is worth. The number is the point:
  // leaning on the head cook is worth several times leaning on the fry hand,
  // and nobody would guess that from the drawing.
  crew.forEach((id, i) => {
    const at = crewSpot(i, crew.length);
    const near = Math.abs(at.x - view.x) < PUSH_REACH;
    // Over their heads, not at their feet: the owner walks in front of them
    // and a name under somebody's shoes is a name he is standing on.
    text(ctx, say(`crew.${id}`), at.x, at.y - 98, {
      size: 13, color: near ? '#ffd166' : 'rgba(255,255,255,.62)',
      stroke: 'rgba(0,0,0,.55)', align: 'center', weight: 800,
    });
    if (id === pushing) {
      text(ctx, `+${Math.round((game.kitchen.push - 1) * 100)}%`, at.x, at.y - 122, {
        size: 19, color: '#9be8a0', stroke: 'rgba(0,0,0,.55)', align: 'center', weight: 800,
      });
    }
  });

  band(ctx, game.hallState, view.out / WAY_IN);
}

// The ring that fills while somebody stands at the hatch on their way through.
export function drawWayIn(ctx, x, y, p) {
  if (p <= 0) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
  ctx.stroke();
  ctx.restore();
  text(ctx, say('kitchen.goIn'), x, y - 46, {
    size: 13, color: '#fff6e2', stroke: 'rgba(0,0,0,.5)', align: 'center', weight: 800,
  });
}
