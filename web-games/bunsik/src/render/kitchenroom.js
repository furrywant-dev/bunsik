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
import { KITCHEN_CREW, KITCHEN_CREW_PUSHED } from '../data/sprites.js';
import { warmth, temperOf, BREAKAGE } from '../data/kitchen-crew.js';
import { ready, drawSprite, drawThroughPass, drawKitchenFloor } from './atlas.js';
import { drawCharacter } from './character.js';
import { fillRound, text, textWidth, groundShadow } from './draw.js';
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

function crewMember(ctx, id, at, pushed, t, warm = 1) {
  // Which of the two drawings of this person to use. Being leaned on used to
  // be said by a shorter, quicker bob and nothing else, which is the same
  // signal whoever is being leaned on — and they do not all take it the same
  // way. Now the push is worth something, who you stand next to is the
  // decision of the screen, and a bob cannot carry that.
  //
  // The prep hand waits until she has warmed to it. Nine seconds to come
  // round is her whole character, and a face that lights up the instant
  // somebody walks over would be the one thing on the screen saying it does
  // not matter how long you stay.
  const art = (pushed && warm >= 0.5 && KITCHEN_CREW_PUSHED[id]) || KITCHEN_CREW[id];
  groundShadow(ctx, at.x, at.y + 3, 22, 7, 0.22);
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
  // What is waiting on somebody, not what the day has cost so far.
  //
  // The strip used to read `대기 2팀 · 4팀 나감`, and the second of those
  // cannot help: the day's walkouts are the same number whether the room is
  // empty or on fire, and they never come down, so a glance at the strip
  // could not say whether to go back out. That is the day's tally, and the
  // day's tally belongs at the books. What is here now is three things that
  // are true this second and that walking out would each deal with.
  const now = [
    { n: hallState.waiting, key: 'kitchen.waiting' },
    { n: hallState.ready || 0, key: 'kitchen.ready' },
    { n: (hallState.complaints || 0) + (hallState.loose || 0), key: 'kitchen.hands' },
  ];
  let at = 36;
  for (const part of now) {
    const label = say(part.key, { n: part.n });
    text(ctx, label, at, y + 56, {
      size: 20, color: part.n ? '#ff8f6b' : 'rgba(255,255,255,.42)', weight: 800,
    });
    at += textWidth(ctx, label, 20, 800) + 26;
  }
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
    crewMember(ctx, id, crewSpot(i, crew.length), id === pushing, game.elapsed,
      warmth(id, game.pushHeat));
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
    //
    // On a plate against a dark cupboard, because grey letters outlined in
    // black against brown wood is nothing at all from a yard away, and this
    // is the one screen whose whole content is five labels.
    const name = say(`crew.${id}`);
    // The one being stood over says what it does about that; the rest say
    // only who they are. Five temperaments written out at once is a wall of
    // small print, and four of them are about somebody the owner is not
    // standing next to.
    const line = near ? say(`push.${id}`) : '';
    const nameW = textWidth(ctx, name, 13, 800);
    const lineW = line ? textWidth(ctx, line, 11, 700) : 0;
    const w = Math.max(nameW, lineW) + 22;
    const h = line ? 40 : 24;
    fillRound(ctx, at.x - w / 2, at.y - 110, w, h, 11,
      near ? 'rgba(46,32,20,.92)' : 'rgba(26,20,16,.7)');
    text(ctx, name, at.x, at.y - 93, {
      size: 13, color: near ? '#ffd166' : 'rgba(255,255,255,.78)',
      align: 'center', weight: 800,
    });
    if (line) {
      text(ctx, line, at.x, at.y - 77, {
        size: 11, color: 'rgba(255,246,226,.92)', align: 'center', weight: 700,
      });
    }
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
