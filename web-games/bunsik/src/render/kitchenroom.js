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
  crewSpot, LINE_Y, pictureTo, DOOR_Y, BAND_H, PUSH_REACH, WAY_IN, ART_H,
} from '../sim/kitchenroom.js';
import { KITCHEN_CREW } from '../data/sprites.js';
import { warmth, temperOf, BREAKAGE } from '../data/kitchen-crew.js';
import { ready, drawSprite, drawThroughPass, drawKitchenFloor } from './atlas.js';
import { drawCharacter } from './character.js';
import { fillRound, text, groundShadow } from './draw.js';
import { say } from '../i18n.js';

// The three kitchens were drawn at three distances and the closest of them —
// the ten pyeong one — has about one tile of floor in it, nowhere near enough
// to stand five people and the owner on. So each drawing is hung by its own
// floor line and the rest of the floor is painted on underneath it, in the
// colour that drawing's own last row of tiles is leaving off at. The tile
// lines widen as they come forward, the way the ones above them do.
//
// Measured off the bottom row of each drawing rather than picked by eye, so
// the join does not show.
const FLOOR_TONE = { small: '#aa491e', mid: '#bd4f1e', large: '#c15122' };

function floor(ctx, sizeId, from) {
  // The fallback, for the moment before the drawing has loaded.
  ctx.fillStyle = FLOOR_TONE[sizeId] || FLOOR_TONE.mid;
  ctx.fillRect(0, from - 2, WORLD_W, WORLD_H - from + 2);
  drawKitchenFloor(ctx, from - 2, WORLD_H, ART_H);
  // Nearer the camera is nearer the lamps.
  const g = ctx.createLinearGradient(0, from - 2, 0, WORLD_H);
  g.addColorStop(0, 'rgba(40,16,4,.18)');
  g.addColorStop(1, 'rgba(255,214,160,.06)');
  ctx.fillStyle = g;
  ctx.fillRect(0, from - 2, WORLD_W, WORLD_H - from + 2);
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

  const sizeId = d.size?.id || 'mid';
  const to = pictureTo(sizeId);
  if (!drawThroughPass(ctx, sizeId, 0, 0, WORLD_W, to, 'bottom')) {
    ctx.fillStyle = '#2a2320';
    ctx.fillRect(0, 0, WORLD_W, to);
  }
  floor(ctx, sizeId, to);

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
    // What this one does about being stood over. It is written up whether or
    // not he is stood there, because the whole decision is which of them to
    // walk to, and a reason you can only read after you have already walked
    // over is not a reason you decided anything with.
    text(ctx, say(`push.${id}`), at.x, at.y - 82, {
      size: 11, color: near ? 'rgba(255,246,226,.9)' : 'rgba(255,255,255,.38)',
      stroke: 'rgba(0,0,0,.5)', align: 'center', weight: 700,
    });
    if (id !== pushing) return;

    const lift = Math.round((game.kitchen.push - 1) * 100);
    const grown = warmth(id, game.pushHeat);
    // Said with what it is a measure of. A bare percentage over somebody's
    // head was read as that person getting faster at their own job; it is
    // the whole kitchen's output, and standing by the one whose hands most
    // of it passes through is the reason to pick them.
    const pct = lift === 0 ? '0%' : `${lift > 0 ? '+' : ''}${lift}%`;
    text(ctx, `${say('push.rate')} ${pct}`, at.x, at.y - 122, {
      size: 15, color: lift > 0 ? '#9be8a0' : '#ff8f6b',
      stroke: 'rgba(0,0,0,.55)', align: 'center', weight: 800,
    });
    // Somebody who takes a while to come round gets a bar for it, so standing
    // still looks like it is doing something rather than nothing.
    if (temperOf(id).warm && grown < 1) {
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.fillRect(at.x - 30, at.y - 110, 60, 5);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(at.x - 30, at.y - 110, 60 * grown, 5);
    }
  });

  // A bowl just went. Said where the money went, not where the bowl went.
  if (game.breakFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.breakFlash);
    text(ctx, say('kitchen.broke', { n: BREAKAGE.toLocaleString() }), view.x, view.y - 118, {
      size: 17, color: '#ff8f6b', stroke: 'rgba(0,0,0,.6)', align: 'center', weight: 800,
    });
    ctx.restore();
  }

  band(ctx, game.hallState, view.out / WAY_IN);

  // The same filling ring as the way in, at his feet, while he stands in the
  // doorway, and over the strip rather than under it. The strip says what it
  // is at the far right of the screen, which is not where he is looking: the
  // only thing telling him that standing still was doing anything was a bar
  // creeping across a band he had already read once. Going in and coming out
  // look alike now.
  if (view.out > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,209,102,.95)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    // Round his middle rather than his feet: his feet are on the bottom edge
    // of the screen by the time he is standing in the doorway, and a ring
    // drawn there is half off the picture.
    ctx.arc(view.x, Math.min(view.y - 38, WORLD_H - 44), 30, -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.min(1, view.out / WAY_IN));
    ctx.stroke();
    ctx.restore();
    text(ctx, say('kitchen.out'), view.x, view.y - 118, {
      size: 14, color: '#fff6e2', stroke: 'rgba(0,0,0,.6)',
      align: 'center', weight: 800,
    });
  }
}

// The ring that fills while somebody stands at the hatch on their way through.
// A mark on the floor in front of the hole, shown whenever going round the
// back is a thing that could happen: hands empty, nothing waiting on the sill.
// The sill is wide and stainless and about plates; this is narrow, lit and
// only ever under the hole, so the two readings of the hatch do not run
// together. Without it the way in is invisible until you are already on it.
export function drawWayMark(ctx, x, y, w, t) {
  const half = Math.max(26, w / 2 - 6);
  const puff = 0.5 + 0.5 * Math.sin(t * 2.2);
  ctx.save();
  ctx.globalAlpha = 0.26 + 0.14 * puff;
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, half, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.65 + 0.2 * puff;
  ctx.strokeStyle = '#d8f2ff';
  ctx.lineWidth = 2;
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.ellipse(x, y + 2, half, 15, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // An arrow pointing back through the wall, so it reads as a way in and not
  // as one more place to stand.
  ctx.globalAlpha = 0.8 + 0.2 * puff;
  ctx.fillStyle = '#eaf8ff';
  ctx.beginPath();
  ctx.moveTo(x, y - 12);
  ctx.lineTo(x - 8, y - 2);
  ctx.lineTo(x - 3, y - 2);
  ctx.lineTo(x - 3, y + 8);
  ctx.lineTo(x + 3, y + 8);
  ctx.lineTo(x + 3, y - 2);
  ctx.lineTo(x + 8, y - 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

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
