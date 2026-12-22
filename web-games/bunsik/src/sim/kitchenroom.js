// The kitchen, from inside it.
//
// The shop is one room and this is the other one. Walking back here is the
// only thing in the game that costs you the floor: the customers keep coming,
// the ones already sitting keep waiting, and nobody is out there to take an
// order or carry a plate unless somebody was hired to.
//
// What you get for it is the kitchen moving faster, and how much faster
// depends on who you stand over, which is the whole of the decision.

import { WORLD_W, WORLD_H, atKitchenDoor } from './layout.js';

// Where the crew stand, and the strip of floor the owner has to move in.
// Measured off the kitchen drawings: their own tiled floor starts a little
// under three quarters of the way down, so the crew stand on it rather than
// on a band drawn underneath the picture.
// Each of the three kitchens is drawn at its own distance — the ten pyeong
// one is a close-up of a counter with barely a tile of floor under it, the
// thirty pyeong one stands well back — so the one line that matters, where
// the floor begins, lands somewhere different in each drawing. These are that
// line, measured on the drawings themselves, in their own 1000 x 563.
export const FLOOR_AT = { small: 518, mid: 395, large: 455 };
export const ART_W = 1000;
export const ART_H = 563;

// Where it is put on screen, which is the same line in all three: the crew
// stand on it, so it cannot move about between shops or they would be
// standing on the cupboards in one of them, which is exactly what they were.
export const FLOOR_TOP = 470;
export const LINE_Y = 516;      // the crew's feet
export const FLOOR_FROM = 586;  // the nearest the owner may get to them
export const FLOOR_TO = WORLD_H - 14;
const SPREAD_FROM = 250;
const SPREAD_TO = 1030;

// How far down the screen each drawing goes, so that its own floor line lands
// on FLOOR_TOP. Below that the floor is painted on, because two of the three
// drawings run out of kitchen before they run out of room.
export function pictureTo(sizeId) {
  const cover = WORLD_W / ART_W;
  const at = FLOOR_AT[sizeId] === undefined ? FLOOR_AT.mid : FLOOR_AT[sizeId];
  return Math.round(FLOOR_TOP + ART_H * cover - at * cover);
}

// How close the owner has to be to be talking to somebody rather than walking
// past them.
export const PUSH_REACH = 92;

// The strip along the bottom is both the way out and the only word the
// kitchen gets about the floor. Walking into it is walking out.
// The strip along the bottom is in the same place whatever is drawn above it.
export const DOOR_Y = 638;
export const BAND_H = WORLD_H - DOOR_Y;

// How long you have to stand at the hatch with nothing to carry before you
// end up behind it. Long enough that nobody goes through by walking into the
// wall, short enough that somebody who meant to is not kept waiting.
//
// It was nine tenths of a second, which is about as long as somebody new
// stands at an empty hatch wondering where his food is before the screen
// changes under him and he has no idea why. The mark on the floor and the
// filling ring say what is about to happen; this is how long he has to read
// them and step off.
export const WAY_IN = 1.4;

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

// Whether the shop is in a state where walking into the staff door should
// take somebody through it. Hands full or a plate waiting means there is
// something to do out front first.
export function canGoThrough(game) {
  if (game.day.phase !== 'service') return false;
  // The first lesson used to shut this off entirely, because the way in was
  // the hatch and the lesson sends a beginner to the hatch to wait for a
  // plate: they followed the ring, stood where it said, and were taken
  // through the wall before their first plate came up. The way in is its own
  // door at the other end of the wall now, and nothing sends anybody to it,
  // so a first day may go and look at the kitchen like any other day.
  if (game.player.carry) return false;
  if (game.kitchen.shelf.length) return false;
  // Somebody who has just come out of the kitchen is standing at the hatch
  // because that is where the kitchen door is, not because he wants to go
  // back in. Without this the way in starts filling the instant he is out and
  // takes him straight back through, with nothing touched.
  if (game.throughHeld) return false;
  // Asked for, not drifted into. A cook with empty hands and an empty sill is
  // a cook with nothing to do, and the hatch is the natural place to wait for
  // the next plate: it is where the food comes out and where the first lesson
  // sends him. Arming on standing still alone meant the shop's own advice took
  // him off the floor, and a day measured at that went from twenty-seven
  // tables served to two.
  if (!game.aimedAtHatch) return false;
  return atKitchenDoor(game.player.x, game.player.y);
}

// Standing at the hatch with nothing to do there for long enough. Returns the
// part of the way there, 0 to 1, and goes through at 1.
export function wayIn(game, dt) {
  // The latch comes off when he is anywhere but the hatch and is not on his
  // way there. Stepping away, or asking to be somewhere else, is what takes
  // it off again, which is what going in is meant to take.
  //
  // It used to come off on standing anywhere but the hatch, full stop, and
  // that meant it came off on the first frame of the walk over: the tap armed
  // it from across the room and the next tick disarmed it, so the only way in
  // was to tap the hole, walk over, and tap it a second time. Nobody is told
  // to tap twice, and the shop's own lesson says to tap the hatch and go
  // through. Taking the hands to the keys clears the goal, so a walk somebody
  // has steered out of still does not end up in the kitchen.
  const goal = game.player.goal;
  const headed = !!goal && atKitchenDoor(goal.x, goal.y);
  if (!headed && !atKitchenDoor(game.player.x, game.player.y)) {
    game.throughHeld = false;
    game.aimedAtHatch = false;
  }
  if (!canGoThrough(game)) { game.throughT = 0; return 0; }
  game.throughT = Math.min(WAY_IN, (game.throughT || 0) + dt);
  return game.throughT / WAY_IN;
}

export const KITCHEN_SPEED = 240;

export function createKitchenView() {
  return { x: WORLD_W / 2, y: FLOOR_FROM + 40, facing: 1, moving: false, goal: null, out: 0 };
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

