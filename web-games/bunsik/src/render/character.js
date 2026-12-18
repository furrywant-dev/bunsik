// Drawing the people.
//
// Each customer type names a drawing on the character sheet. When the sheet is
// there, that is what gets drawn. When it is not — still loading, failed to
// load, or a type with no drawing yet — the character is assembled from shapes
// instead, out of a seeded set of parts, so the shop is never empty-handed and
// a new customer type can be added before any art exists for it.

import { circle, fillRound, groundShadow, hash01, pick } from './draw.js';
import { ready, drawSprite } from './atlas.js';
import {
  PEOPLE, PEOPLE_SEATED, FOOD, PROPS, CHARACTER_HEIGHT, MOOD_ART, MOOD_SEATED,
} from '../data/sprites.js';

const SKIN   = ['#f6cda6', '#edb584', '#d49a68', '#b07545', '#8d5a33'];
const HAIR   = ['#231a16', '#3b2a1e', '#574033', '#1b1b20', '#6d4f2c', '#8a6a44'];
const SHIRT  = ['#e4572e', '#3d8bfd', '#2dbd8a', '#f4a259', '#9b5de5', '#ef476f',
                '#118ab2', '#ffc857', '#6a7fdb', '#d16ba5'];
const HAIR_STYLES = ['short', 'bun', 'long', 'cap', 'bald'];

export function makeLook(seed, overrides = {}) {
  return {
    seed,
    skin: pick(SKIN, seed, 1),
    hair: pick(HAIR, seed, 2),
    shirt: pick(SHIRT, seed, 3),
    hairStyle: pick(HAIR_STYLES, seed, 4),
    build: 0.9 + hash01(seed, 5) * 0.35,
    height: 0.92 + hash01(seed, 6) * 0.2,
    glasses: hash01(seed, 7) < 0.22,
    accessory: null,   // 'phone' | 'helmet' | 'backpack' | 'sunhat' | 'bag' | 'cane'
    pose: null,        // 'crossed' | 'phone'
    sprite: null,      // a key in CHARACTER_FRAMES; drawn instead of the shapes
    ...overrides,
  };
}

// c: { x, y, look, facing, turn, walkT, moving, pop, mood, carry, apron }
// (x, y) is the character's feet.
export function drawCharacter(ctx, c) {
  const L = c.look;
  const art = L.sprite && PEOPLE[L.sprite];
  if (art && ready(art.sheet)) {
    drawDrawnCharacter(ctx, c, art);
    return;
  }
  const bodyW = 26 * L.build;
  const bodyH = 40 * L.height;
  const headR = 13 * L.height;
  const bob = Math.sin(c.walkT * 11) * (c.moving ? 2.2 : 0);
  const feetY = c.y;
  const bodyY = feetY - bodyH + bob;
  const headY = bodyY - headR * 0.75;

  groundShadow(ctx, c.x, feetY + 2, bodyW * 0.62, 6.5);

  // legs
  const legSwing = c.moving ? Math.sin(c.walkT * 11) * 5 : 0;
  ctx.strokeStyle = '#3a3a44';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c.x - 5, feetY - 12 + bob);
  ctx.lineTo(c.x - 5 + legSwing, feetY - 1);
  ctx.moveTo(c.x + 5, feetY - 12 + bob);
  ctx.lineTo(c.x + 5 - legSwing, feetY - 1);
  ctx.stroke();

  // torso
  fillRound(ctx, c.x - bodyW / 2, bodyY, bodyW, bodyH, 11, L.shirt);
  if (c.apron) {
    fillRound(ctx, c.x - bodyW / 2 + 3, bodyY + bodyH * 0.38, bodyW - 6, bodyH * 0.62, 6, '#f5f1e6');
    ctx.strokeStyle = 'rgba(0,0,0,.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x - bodyW / 2 + 3, bodyY + bodyH * 0.38);
    ctx.lineTo(c.x + bodyW / 2 - 3, bodyY + bodyH * 0.38);
    ctx.stroke();
  }

  // arms
  const armY = bodyY + bodyH * 0.3;
  ctx.strokeStyle = L.skin;
  ctx.lineWidth = 7;
  ctx.beginPath();
  if (L.pose === 'crossed') {
    ctx.moveTo(c.x - bodyW / 2 + 1, armY + 4);
    ctx.lineTo(c.x + bodyW / 2 - 1, armY + 11);
    ctx.moveTo(c.x + bodyW / 2 - 1, armY + 4);
    ctx.lineTo(c.x - bodyW / 2 + 1, armY + 11);
  } else if (L.pose === 'phone') {
    ctx.moveTo(c.x - bodyW / 2 + 2, armY);
    ctx.lineTo(c.x - bodyW / 2 - 3, armY + 17);
    ctx.moveTo(c.x + bodyW / 2 - 2, armY);
    ctx.lineTo(c.x + 7, headY + 4);
  } else if (c.carry) {
    ctx.moveTo(c.x - bodyW / 2 + 2, armY);
    ctx.lineTo(c.x - 9, armY + 14);
    ctx.moveTo(c.x + bodyW / 2 - 2, armY);
    ctx.lineTo(c.x + 9, armY + 14);
  } else {
    const sw = c.moving ? Math.sin(c.walkT * 11) * 4 : 0;
    ctx.moveTo(c.x - bodyW / 2 + 2, armY);
    ctx.lineTo(c.x - bodyW / 2 - 2, armY + 18 + sw);
    ctx.moveTo(c.x + bodyW / 2 - 2, armY);
    ctx.lineTo(c.x + bodyW / 2 + 2, armY + 18 - sw);
  }
  ctx.stroke();

  // head
  circle(ctx, c.x, headY, headR, L.skin);

  // hair
  ctx.fillStyle = L.hair;
  if (L.hairStyle !== 'bald') {
    ctx.beginPath();
    ctx.arc(c.x, headY, headR + 1.5, Math.PI * 1.04, Math.PI * 1.96);
    ctx.fill();
  }
  if (L.hairStyle === 'bun') circle(ctx, c.x, headY - headR - 3, 5.5, L.hair);
  if (L.hairStyle === 'long') {
    fillRound(ctx, c.x - headR - 1, headY - 2, 5, headR + 12, 2.5, L.hair);
    fillRound(ctx, c.x + headR - 4, headY - 2, 5, headR + 12, 2.5, L.hair);
  }
  if (L.hairStyle === 'cap') {
    fillRound(ctx, c.x - headR - 1, headY - headR + 1, headR * 2 + 2, 7, 3, '#2b4c7e');
    fillRound(ctx, c.x - headR - 5, headY - headR + 6, headR * 2 + 10, 3.5, 2, '#1f3a63');
  }

  // face, looking the way the character walks
  const fx = c.x + (c.facing === -1 ? -3 : 3);
  ctx.fillStyle = '#2b2b33';
  ctx.beginPath();
  ctx.arc(fx - 4, headY + 1, 1.7, 0, Math.PI * 2);
  ctx.arc(fx + 4, headY + 1, 1.7, 0, Math.PI * 2);
  ctx.fill();
  if (L.glasses) {
    ctx.strokeStyle = 'rgba(40,40,50,.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(fx - 4, headY + 1, 4, 0, Math.PI * 2);
    ctx.arc(fx + 4, headY + 1, 4, 0, Math.PI * 2);
    ctx.moveTo(fx, headY + 1);
    ctx.lineTo(fx, headY + 1);
    ctx.stroke();
  }

  drawAccessory(ctx, L, c.x, headY, headR, bodyY, bodyH, bodyW);

  if (c.carry) drawCarried(ctx, c.carry, c.x, armY + 16);
}

// How a still drawing is made to move.
//
// One picture cannot swing its own legs, so the weight is animated instead.
// A walk is two footfalls per stride: the body rises and stretches between
// them and drops and squashes as each foot lands, leaning into the step. That
// reads as walking even though the legs never move, and it costs no art.
//
// Standing still is not frozen: the body breathes, and sways a little. The
// difference between a shop of statues and a shop of people is mostly this.
export function poseOf(c) {
  const t = c.walkT || 0;
  let pose;

  if (c.moving) {
    // Walking, not hopping. A person's head does rise and fall as they walk,
    // but by a couple of centimetres: the body is at its tallest halfway
    // through a step, when the leg underneath it is straight, and at its
    // lowest as the other foot lands. What actually reads as walking is not
    // that rise — it is the weight shifting from side to side and the body
    // leaning into where it is going, so those carry it and the rise stays
    // small enough to feel rather than see.
    const step = Math.sin(t * 7.4);
    const stance = Math.abs(step);            // 1 mid-step, 0 as a foot lands
    const settle = (1 - stance) * 0.028;      // weight coming down on the foot
    pose = {
      lift: stance * 1.5,
      sway: step * 2.1,
      tilt: step * 0.018 + 0.03,              // a steady lean into the walk
      sx: 1 + settle * 0.8,
      sy: 1 - settle,
    };
  } else {
    const breath = Math.sin(t * 2);
    pose = {
      lift: 0,
      sway: Math.sin(t * 0.6) * 0.5,
      tilt: Math.sin(t * 0.47) * 0.01,
      sx: 1 - breath * 0.008,
      sy: 1 + breath * 0.013,
    };
  }

  // A reaction: a plate arriving, a bill paid, giving up and walking out. It
  // decays in the simulation, so the same pop works for any of them.
  const pop = c.pop || 0;
  if (pop > 0) {
    pose.lift += pop * 5;
    pose.sx *= 1 - pop * 0.06;
    pose.sy *= 1 + pop * 0.13;
  }
  return pose;
}

// Where a body folds when it sits: the hip, as a fraction of the drawing's
// height from the top. These are big-headed drawings, so the hip is lower down
// the picture than it would be on a real person.
const SEAT_HIP = 0.66;
// How much of their length the legs keep below the hip. Seen from in front
// and slightly above, a sitting person's thighs come towards us and all but
// disappear; the shins stay. Cutting the legs off instead left a torso
// sticking out of the floor.
const LEG_FOLD = 0.68;
// Cutting the drawing off at the seat left people hovering just above it,
// because a seat is a disc seen from in front and above: its middle is where
// somebody's weight goes, and the front lip belongs in front of them. Dropping
// the cut this far puts the body into the seat instead of on top of it.
// A painted bar stool is a wide disc; a body has to come down into it before
// it reads as sitting rather than standing behind it. The chair at a table is
// a fraction of that size, and the same drop would bury it.
const SEAT_SINK = { bar: 14, table: 6 };
// Where the seat is in the seated drawings: the line the backs of the thighs
// rest on, as a fraction of the drawing's height from the top. Measured off
// the sheet. Everything below it — shins, feet — hangs in front of the stool.
const SEATED_LINE = 0.78;
// How far above the point a seat is placed at its top surface actually is.
// Our own stool is drawn from its feet up and stands this tall; the bar stools
// are painted into the shop and sit lower.
const SEAT_TOP = { bar: 7, table: 15 };

// The drawing of this person sitting down, if there is one, wearing the face
// their patience has earned them. A mood sheet that has not loaded, or does not
// have this person on it, falls back to the plain seated face rather than
// standing them up again.
function seatedArtFor(c) {
  if (c.mood) {
    const mood = MOOD_SEATED[c.mood];
    const face = mood && mood.people[c.look.sprite];
    if (face && ready(mood.sheet)) {
      return { sheet: mood.sheet, frame: face.frame, scale: face.scale };
    }
  }
  const art = PEOPLE_SEATED[c.look.sprite];
  return art && ready(art.sheet) ? art : null;
}

// Where the bottom of a seated drawing goes: far enough below the seat that
// the thighs land on it.
function seatedFeet(c, art) {
  const top = SEAT_TOP[c.seatKind] === undefined ? SEAT_TOP.table : SEAT_TOP[c.seatKind];
  return c.y - top + art.frame[3] * art.scale * (1 - SEATED_LINE);
}

function seatedPose(c) {
  const breath = Math.sin((c.walkT || 0) * 2.2);
  return {
    lift: 0,
    sway: Math.sin((c.walkT || 0) * 0.5) * 0.4,
    tilt: Math.sin((c.walkT || 0) * 0.4) * 0.008,
    sx: 1 - breath * 0.007,
    sy: 1 + breath * 0.011,
  };
}

function drawDrawnCharacter(ctx, c, baseArt) {
  const pose = c.seated ? seatedPose(c) : poseOf(c);
  const turn = c.turn === undefined ? (c.facing === -1 ? -1 : 1) : c.turn;
  const seat = c.seated ? seatedArtFor(c) : null;
  const art = seat || moodArtFor(c, baseArt);

  // Sitting people have no feet on show, so no shadow under them either —
  // unless they are drawn sitting, which puts their feet back on the floor.
  // The shadow is the only thing saying where the floor is. At the default
  // weight it was a grey smudge that the wood grain swallowed, and a room full
  // of people read as a room of stickers laid over a drawing of a floor. A
  // sitting person casts the wider, darker one: the stool is under them, and
  // their feet are planted rather than mid-stride.
  if (!c.seated) {
    groundShadow(ctx, c.x, c.y + 2, 17 - pose.lift * 0.9, 6.5 - pose.lift * 0.3, 0.28);
  } else if (seat) {
    groundShadow(ctx, c.x, seatedFeet(c, seat), 19, 7, 0.34);
  }

  const sit = c.seated ? (SEAT_SINK[c.seatKind] || SEAT_SINK.table) : 0;
  const x = c.x + pose.sway;
  let bottom = c.y - pose.lift + sit;
  if (seat) {
    // Drawn sitting: put the seat line of the drawing on top of the stool, and
    // the feet end up where they end up, in front of it.
    bottom = seatedFeet(c, seat);
  } else if (c.seated) {
    // No seated drawing for this person: fold the standing one. The hip goes
    // on the seat and the legs hang off the front of it, drawn short. Two
    // bands of the one drawing, so anybody can sit down without seated art.
    const legs = art.frame[3] * art.scale * (1 - SEAT_HIP) * LEG_FOLD;
    drawSprite(ctx, art.sheet, art.frame, x, bottom + legs, art.scale, {
      turn, band: [SEAT_HIP, 1], bandH: legs,
    });
  }
  drawSprite(ctx, art.sheet, art.frame, x, bottom, art.scale, {
    turn, tilt: pose.tilt, sx: pose.sx, sy: pose.sy,
    crop: c.seated && !seat ? SEAT_HIP : undefined,
  });

  if (c.carry) {
    // Held out in front, and lagging behind the body: the hands catch up.
    // Held at chest height. Any higher and the plate covered the face, which
    // is the one part of these drawings that carries the mood.
    const base = c.seated ? bottom : c.y;
    const hands = base - CHARACTER_HEIGHT * (c.seated ? 0.3 : 0.42) - pose.lift * 1.35;
    drawCarried(ctx, c.carry, x + turn * 7, hands);
  }
}

// A mood sheet is the whole cast redrawn with a different face. It is its own
// drawing with its own layout, so the face comes with its own frame and scale
// and never borrows the ordinary sheet's. Anyone the sheet does not redraw,
// and everyone while the file is missing or still loading, keeps the face they
// have.
function moodArtFor(c, art) {
  if (!c.mood) return art;
  const mood = MOOD_ART[c.mood];
  const face = mood && mood.people[c.look.sprite];
  if (!face || !ready(mood.sheet)) return art;
  return { sheet: mood.sheet, frame: face.frame, scale: face.scale };
}

function drawAccessory(ctx, L, x, headY, headR, bodyY, bodyH, bodyW) {
  switch (L.accessory) {
    case 'helmet':
      ctx.fillStyle = '#e8e4dd';
      ctx.beginPath();
      ctx.arc(x, headY - 1, headR + 3, Math.PI, 0);
      ctx.fill();
      fillRound(ctx, x - headR - 3, headY - 2, headR * 2 + 6, 5, 2.5, '#cfcac1');
      ctx.fillStyle = 'rgba(70,90,120,.55)';
      fillRound(ctx, x - headR + 1, headY - 1, headR * 2 - 2, 7, 3, 'rgba(70,90,120,.55)');
      break;
    case 'backpack':
      fillRound(ctx, x - bodyW / 2 - 9, bodyY + 6, 11, bodyH * 0.62, 5, '#5a6b4a');
      break;
    case 'bag':
      fillRound(ctx, x + bodyW / 2 - 3, bodyY + 4, 15, 20, 4, '#2f8f6b');
      break;
    case 'sunhat':
      fillRound(ctx, x - headR - 8, headY - headR + 2, headR * 2 + 16, 4.5, 2.2, '#e8d9a8');
      ctx.fillStyle = '#f0e3bb';
      ctx.beginPath();
      ctx.arc(x, headY - 1, headR + 1, Math.PI, 0);
      ctx.fill();
      break;
    case 'phone':
      fillRound(ctx, x + headR - 2, headY - 5, 6, 13, 2, '#2b2b33');
      break;
    case 'cane':
      ctx.strokeStyle = '#8a6a44';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + bodyW / 2 + 6, bodyY + bodyH * 0.34);
      ctx.lineTo(x + bodyW / 2 + 6, bodyY + bodyH + 10);
      ctx.stroke();
      break;
    default:
      break;
  }
}

export function drawCarried(ctx, carry, x, y) {
  if (carry.kind === 'ingredient') {
    const art = FOOD[carry.id];
    if (art && ready(art.sheet)) {
      drawSprite(ctx, art.sheet, art.frame, x, y, art.scale * 0.62, { anchor: 'center' });
      return;
    }
    fillRound(ctx, x - 13, y - 9, 26, 17, 5, '#cfd6dd');
    for (let i = 0; i < 3; i++) {
      fillRound(ctx, x - 9 + i * 7, y - 13, 5, 10, 2.5, '#f7f1e3');
    }
  } else if (carry.kind === 'dish') {
    drawDish(ctx, x, y, carry.dish, 1);
  }
}

export function drawDish(ctx, x, y, dish, scale = 1) {
  const art = dish.sprite && FOOD[dish.sprite];
  if (art && ready(art.sheet)) {
    groundShadow(ctx, x, y + 6 * scale, 15 * scale, 4 * scale, 0.18);
    drawSprite(ctx, art.sheet, art.frame, x, y, art.scale * scale, { anchor: 'center' });
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  groundShadow(ctx, 0, 6, 15, 4, 0.18);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dish.sauce;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7f1e3';
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6;
    ctx.save();
    ctx.translate(Math.cos(a) * 5, Math.sin(a) * 2);
    ctx.rotate(a);
    fillRound(ctx, -3, -2, 6, 4, 2, '#f7f1e3');
    ctx.restore();
  }
  ctx.fillStyle = dish.garnish;
  ctx.fillRect(-2, -4, 4, 1.6);
  ctx.restore();
}


// A serving robot. Deliberately reads as a machine next to the people.
export function drawRobot(ctx, r) {
  const bob = Math.sin(r.walkT * 9) * (r.moving ? 1.4 : 0);
  const y = r.y + bob;
  groundShadow(ctx, r.x, r.y + 2, 20, 7);

  // There is a drawing of it; the boxes below are what gets used until the
  // sheet has loaded, or if it never does.
  const art = PROPS.robot;
  if (art && ready(art.sheet)) {
    drawSprite(ctx, art.sheet, art.frame, r.x, y, art.scale * 0.5, {
      turn: r.facing === -1 ? -1 : 1,
    });
    if (r.carry) drawDish(ctx, r.x, y - 60, r.carry.dish, 0.9);
    return;
  }

  // base and tray column
  fillRound(ctx, r.x - 18, y - 26, 36, 24, 7, '#8d98a4');
  fillRound(ctx, r.x - 6, y - 50, 12, 26, 4, '#aab4bf');
  // trays
  fillRound(ctx, r.x - 22, y - 54, 44, 6, 3, '#cdd5dd');
  fillRound(ctx, r.x - 20, y - 34, 40, 5, 2.5, '#cdd5dd');
  // screen face
  fillRound(ctx, r.x - 14, y - 78, 28, 24, 6, '#3a424c');
  ctx.fillStyle = '#6ee7ff';
  const eye = r.moving ? 2.6 : 3;
  ctx.beginPath();
  ctx.arc(r.x - 5 + (r.facing === -1 ? -1 : 1), y - 68, eye, 0, Math.PI * 2);
  ctx.arc(r.x + 5 + (r.facing === -1 ? -1 : 1), y - 68, eye, 0, Math.PI * 2);
  ctx.fill();

  if (r.carry) drawDish(ctx, r.x, y - 60, r.carry.dish, 0.9);
}
