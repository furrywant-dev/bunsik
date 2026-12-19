// The kitchen, from inside it.
//
// The shop is one room and this is the other one. Walking back here is the
// only thing in the game that costs you the floor: the customers keep coming,
// the ones already sitting keep waiting, and nobody is out there to take an
// order or carry a plate unless somebody was hired to.
//
// What you get for it is the kitchen moving faster, and how much faster
// depends on who you stand over, which is the whole of the decision.

import { WORLD_W, WORLD_H, atPass } from './layout.js';

// Where the crew stand, and the strip of floor the owner has to move in.
// Measured off the kitchen drawings: their own tiled floor starts a little
// under three quarters of the way down, so the crew stand on it rather than
// on a band drawn underneath the picture.
export const PICTURE_TO = 652;
export const LINE_Y = 548;
export const FLOOR_FROM = 628;
export const FLOOR_TO = 650;
const SPREAD_FROM = 250;
const SPREAD_TO = 1030;

// How close the owner has to be to be talking to somebody rather than walking
// past them.
export const PUSH_REACH = 92;

// The strip along the bottom is both the way out and the only word the
// kitchen gets about the floor. Walking into it is walking out.
export const BAND_H = WORLD_H - PICTURE_TO;
export const DOOR_Y = PICTURE_TO - 14;

// How long you have to stand at the hatch with nothing to carry before you
// end up behind it. Long enough that nobody goes through by walking into the
// wall, short enough that somebody who meant to is not kept waiting.
export const WAY_IN = 0.9;

// Where each of them is standing, in the order the kitchen lists them.
export function crewSpot(i, of) {
  if (of <= 1) return { x: (SPREAD_FROM + SPREAD_TO) / 2, y: LINE_Y };
  const step = (SPREAD_TO - SPREAD_FROM) / (of - 1);
  return { x: SPREAD_FROM + i * step, y: LINE_Y };
}

// Who the owner is standing over, or null if he is only crossing the room.
export function nearestCrew(x, crew) {
  let best = null;
  let gap = PUSH_REACH;
  crew.forEach((id, i) => {
    const d = Math.abs(crewSpot(i, crew.length).x - x);
    if (d < gap) { gap = d; best = id; }
  });
  return best;
}

// Whether the shop is in a state where walking into the hatch should take
// somebody through it. Hands full or a plate waiting means they are at the
// hatch to work it, not to go round the back of it.
export function canGoThrough(game) {
  if (game.day.phase !== 'service') return false;
  if (game.player.carry) return false;
  if (game.kitchen.shelf.length) return false;
  return atPass(game.player.x, game.player.y);
}

// Standing at the hatch with nothing to do there for long enough. Returns the
// part of the way there, 0 to 1, and goes through at 1.
export function wayIn(game, dt) {
  if (!canGoThrough(game)) { game.throughT = 0; return 0; }
  game.throughT = Math.min(WAY_IN, (game.throughT || 0) + dt);
  return game.throughT / WAY_IN;
}

export const KITCHEN_SPEED = 240;

export function createKitchenView() {
  return { x: WORLD_W / 2, y: FLOOR_TO - 30, facing: 1, moving: false, goal: null, out: 0 };
}

// Where a tap in the kitchen takes him. The crew are standing on a line he
// cannot walk onto, so a tap on somebody is a tap on the floor in front.
export function kitchenGoal(x, y) {
  return {
    x: Math.max(60, Math.min(WORLD_W - 60, x)),
    // He can step into the strip at the bottom, because that is how he gets
    // out, but no further.
    y: Math.max(FLOOR_FROM, Math.min(WORLD_H - 14, y)),
  };
}

export function updateKitchenView(view, dt) {
  const g = view.goal;
  view.moving = false;
  if (!g) return;
  const dx = g.x - view.x;
  const dy = g.y - view.y;
  const d = Math.hypot(dx, dy);
  if (d < 3) { view.goal = null; return; }
  const step = Math.min(d, KITCHEN_SPEED * dt);
  view.x += (dx / d) * step;
  view.y += (dy / d) * step;
  view.moving = true;
  if (Math.abs(dx) > 1) view.facing = dx > 0 ? 1 : -1;
}

// Standing in the doorway on the way out. Same shape as the way in: you hold
// the spot rather than press anything.
export function wayOut(view, dt) {
  if (view.y < DOOR_Y) { view.out = 0; return 0; }
  view.out = Math.min(WAY_IN, view.out + dt);
  return view.out / WAY_IN;
}

export function roleAt(view, crew) {
  return nearestCrew(view.x, crew);
}

