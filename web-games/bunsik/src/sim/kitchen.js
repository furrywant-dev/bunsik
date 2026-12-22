// The kitchen, which is behind the back wall and which nobody in the room
// ever walks into.
//
// The shop used to be played by carrying a handful of rice cake from a bin to
// a griddle and standing at it. No restaurant works that way: the kitchen
// cooks, and the room carries plates. So what is left out here is the hatch —
// orders go through it, plates come back onto its shelf, and the floor staff
// take them from there.
//
// Three things in order:
//   orders   what has been asked for and is waiting for a free hob
//   hobs     what is on the heat, one entry per hob the kitchen has
//   shelf    what is cooked and standing on the pass, waiting to be carried
//
// The shelf is the bottleneck on purpose. A kitchen that can cook three at
// once and a pass that holds two means the third plate sits on the heat until
// somebody clears the shelf, which is what a real pass does to a slow floor.

import { MENU } from '../data/menu.js';
import { ORDER_MODES, PAY_MODES } from '../data/operations.js';
import { shopSize } from '../data/shops.js';
import { shelfSpot } from './layout.js';

// A shop with everything unlocked, run the way it starts: by hand.
// Used as the default wherever a caller has no progress to hand.
export const FULL_SHOP = {
  dishes: new Set(Object.keys(MENU)),
  tableCount: 4,
  cookMult: 1,
  outputCap: 3,
  hobs: shopSize('mid').hobs,
  kitchenRate: 1,
  playerSpeed: 285,
  takeaway: true,
  orderMode: ORDER_MODES.inperson,
  payMode: PAY_MODES.inperson,
  staff: 0,
  robots: 0,
  dailyCost: 0,
};

// The two things the kitchen does where the room can see it.
//
// A plate does not appear on the shelf: a hand comes through the hatch and
// sets it down. And the head cook looks out — when he is caught up, when every
// hob is going, and above all when the shelf is full and nobody has come for
// it, which is the one thing he has no way of saying out loud.
export const SET_DOWN = 0.62;   // how long the hand is through the hatch
export const SET_RELEASE = 0.44; // when it lets go and the plate is the shop's
export const CHEF_HOLD = 2.1;   // how long he stays looking out
const CHEF_IDLE = 14;           // how long between looks when nothing is up

export function createKitchen() {
  return {
    orders: [],
    hobs: [],
    shelf: [],
    // A plate on its way down, or null: { t, slot, dish }.
    hand: null,
    chef: { mood: 'calm', hold: 0, wait: CHEF_IDLE },
    // 1, or more while the owner is in the kitchen leaning on somebody.
    push: 1,
    // What is left of the last word he had with them, and what it was worth.
    coast: 0,
    coastLift: 1,
    // How much of what is coming out right now is being hurried, 0 to 1.
    // Set by whoever is being stood over; the head cook is the only one who
    // works this way.
    rush: 0,
  };
}

// The head cook's reading of his own kitchen, in the order that matters most.
function moodOf(kitchen, d) {
  if (kitchen.shelf.length >= d.outputCap) return 'cross';
  // A plate he was hurried over, standing out there with his name on it.
  // Ranked under a full shelf and over everything else, `glad` above all: a
  // cook beaming at a plate the table is about to mind would be the shop
  // saying the hurrying was free, which is the one thing it is not. It costs
  // what the plate costs, and he is the one who has to send it out.
  //
  // It shares the cross face with a full shelf rather than asking for a
  // drawing of its own. Both mean the same thing to somebody on the floor —
  // come to the hatch — and what is wrong when they get there is written on
  // the pass itself, by the plate's own mark or by the board saying FULL.
  if (kitchen.shelf.some((plate) => plate.rushed)) return 'cross';
  const hobs = d.hobs || 1;
  if (kitchen.hobs.length >= hobs && kitchen.orders.length) return 'busy';
  if (kitchen.shelf.length && !kitchen.orders.length) return 'glad';
  return 'calm';
}

// He looks out when his mood changes, and otherwise now and then, so the
// kitchen reads as a room with somebody in it rather than a picture.
function updateChef(kitchen, dt, d) {
  const chef = kitchen.chef;
  const was = chef.mood;
  chef.mood = moodOf(kitchen, d);
  if (chef.hold > 0) {
    chef.hold = Math.max(0, chef.hold - dt);
    return;
  }
  chef.wait -= dt;
  // A shelf nobody has cleared is worth interrupting for. Nothing else is: a
  // cook who came to the hatch every time a plate went up would be at it all
  // day, and then the one time it mattered would look like all the others.
  const urgent = chef.mood === 'cross' && was !== 'cross';
  if (urgent || chef.wait <= 0) { chef.hold = CHEF_HOLD; chef.wait = CHEF_IDLE; }
}

// Where the hand has got to, or null. `out` is how far through the hatch it
// is, `holding` is whether the plate is still its to drop.
export function handState(kitchen) {
  const h = kitchen.hand;
  if (!h) return null;
  return { t: h.t, slot: h.slot, dish: h.dish, holding: h.t < SET_RELEASE };
}

export function isOpen(d, dishId) { return d.dishes.has(dishId); }

export function cookTimeOf(dishId, d) { return MENU[dishId].cookTime * d.cookMult; }

// Everything the kitchen is already dealing with, dish by dish.
function accounted(kitchen, held) {
  const have = new Map();
  const add = (id) => have.set(id, (have.get(id) || 0) + 1);
  for (const job of kitchen.hobs) add(job.dish);
  for (const plate of kitchen.shelf) add(plate.dish);
  for (const id of held) add(id);
  return have;
}

// What the room still owes, in the order it was asked for.
//
// Worked out afresh every tick rather than pushed in when an order is taken.
// An order can arrive three ways — somebody takes it at the table, a kiosk
// takes it, or a party gives up and leaves halfway through — and a queue that
// is rebuilt cannot drift out of step with the room the way a queue that is
// appended to can.
export function syncOrders(kitchen, parties, held = [], d = FULL_SHOP) {
  const have = accounted(kitchen, held);
  const orders = [];
  for (const p of parties) {
    if (p.gone || p.state !== 'waiting') continue;
    for (let i = p.servedCount; i < p.ordered.length; i++) {
      const dish = p.ordered[i];
      if (!isOpen(d, dish)) continue;
      const n = have.get(dish) || 0;
      if (n > 0) { have.set(dish, n - 1); continue; }
      orders.push(dish);
    }
  }
  kitchen.orders = orders;
}

// What a word in the kitchen is still worth once the owner is back on the
// floor.
//
// Without this, a trip through the hatch buys exactly the seconds spent
// behind it, and it costs a great deal more than that: the walk over with the
// hands empty, nine tenths of a second going through, the same coming back,
// and the floor left to itself the whole while. Six seconds behind the wall
// at a fifth faster is one extra plate against a dozen seconds of nobody
// taking orders, and test/kitchen-trip.mjs could not find a trip length, a
// shop size or a crew where that came out ahead.
//
// A kitchen that has just been leaned on does not stop the moment the door
// shuts. It keeps going and it runs down. So the lift fades over most of a
// minute rather than snapping back, which is what makes the trip worth taking
// — and makes when to take it the decision, because the tail is spent whether
// or not the room is busy enough to need it.
//
// Only a lift leaves a tail. Standing over somebody who works slower for
// being watched is bad while you are there and nothing afterwards: a kitchen
// does not stay demoralised for a minute because somebody looked at it.
// Forty seconds. Measured with test/kitchen-trip.mjs in a thirty pyeong shop
// with a full floor and nobody taken on for the kitchen, a four second trip
// is worth nothing at all without it, 16,000 a day at fifteen seconds, 21,500
// at forty and 23,000 at seventy. Forty is where it stops paying to go
// further, and a tail much longer than that is a bonus rather than a trip.
export const COAST = 40;

// What is left of the last word, right now.
export function coastingAt(kitchen) {
  if (!kitchen.coast) return 1;
  return 1 + ((kitchen.coastLift || 1) - 1) * (kitchen.coast / COAST);
}

// Called every tick the owner is behind the wall. Whatever he is getting out
// of them now is what the kitchen carries out of the door with him.
//
// It only ever takes the better of the two. Walking to the door goes past
// whoever is standing between it and the head cook, and for the fraction of a
// second that the prep hand is the nearest body she is worth about a
// fiftieth — which, written in flat, wiped the whole of what leaning on the
// head cook had just bought. Leaving a kitchen is not a thing that undoes
// what you said to it.
export function holdPush(kitchen, lift) {
  kitchen.push = lift;
  if (lift <= 1 || lift < coastingAt(kitchen)) return;
  kitchen.coastLift = lift;
  kitchen.coast = COAST;
}

// Returns how many plates reached the shelf on this tick, which is the one
// thing that happens in here without anybody asking for it.
export function updateKitchen(kitchen, dt, d = FULL_SHOP) {
  const hobs = d.hobs || 1;
  // What one hob turns out, and then whatever the owner is adding by standing
  // back here saying so. `push` is 1 whenever he is out on the floor, which is
  // most of the time and all of the time in a shop run by one pair of hands.
  let lift = kitchen.push || 1;
  if (kitchen.coast > 0) {
    kitchen.coast = Math.max(0, kitchen.coast - dt);
    lift = Math.max(lift, coastingAt(kitchen));
  }
  // `heat` is the fever, set on the derived numbers for as long as one runs.
  // It is not part of what the shop is worth: it is gone again in ten seconds.
  const rate = (d.kitchenRate === undefined ? 1 : d.kitchenRate) * lift * (d.heat || 1);

  // Start whatever there is a free hob for.
  while (kitchen.hobs.length < hobs && kitchen.orders.length) {
    const dish = kitchen.orders.shift();
    kitchen.hobs.push({ dish, left: cookTimeOf(dish, d), of: cookTimeOf(dish, d) });
  }
  // A hob that has been taken away by a smaller kitchen gives its plate back
  // to the queue rather than dropping it.
  while (kitchen.hobs.length > hobs) {
    kitchen.orders.unshift(kitchen.hobs.pop().dish);
  }

  let finished = 0;
  // How long each plate has stood there. Nobody has to be told a plate goes
  // cold; the shop has to be told, because an uncleared pass is invisible
  // from the floor until somebody eats off it.
  for (const plate of kitchen.shelf) plate.age = (plate.age || 0) + dt;
  for (const job of kitchen.hobs) {
    if (job.left > 0) job.left = Math.max(0, job.left - dt * rate);
  }
  // Done, but it only comes through once there is room on the shelf.
  for (let i = kitchen.hobs.length - 1; i >= 0; i--) {
    if (kitchen.hobs[i].left > 0) continue;
    if (kitchen.shelf.length >= d.outputCap) continue;
    const dish = kitchen.hobs[i].dish;
    // A plate that came off the heat while somebody was being hurried over
    // it carries that to the table. It looks the same on the shelf bar one
    // mark, and the person who eats it can tell.
    kitchen.shelf.push({ dish, rushed: Math.random() < (kitchen.rush || 0), age: 0 });
    kitchen.hobs.splice(i, 1);
    // The newest plate is the one the hand is still setting down. Only one at
    // a time: two arms through one hatch is not a thing a kitchen does.
    kitchen.hand = { t: 0, slot: kitchen.shelf.length - 1, dish };
    finished += 1;
  }

  // The hand gives up the moment the plate it was setting down is no longer
  // where it put it, which is what happens when somebody collects mid-reach.
  if (kitchen.hand) {
    const h = kitchen.hand;
    h.t += dt;
    const plate = kitchen.shelf[h.slot];
    if (h.t >= SET_DOWN || !plate || plate.dish !== h.dish) kitchen.hand = null;
  }
  updateChef(kitchen, dt, d);
  return finished;
}

// How hard the kitchen is working, 0 to 1, for the sound of the place.
export function kitchenHeat(kitchen, d = FULL_SHOP) {
  const hobs = d.hobs || 1;
  return Math.min(1, kitchen.hobs.filter((j) => j.left > 0).length / hobs);
}

// Whether a plate of this dish is standing on the shelf right now.
export function onShelf(kitchen, dishId) {
  return kitchen.shelf.some((p) => p.dish === dishId);
}

// Take a named plate off the shelf. Returns the plate — `{ dish, rushed }` —
// or null if somebody got there first.
export function takeFromShelf(kitchen, dishId) {
  const at = kitchen.shelf.findIndex((p) => p.dish === dishId);
  if (at < 0) return null;
  return kitchen.shelf.splice(at, 1)[0];
}

// Take whichever plate somebody in the room is actually waiting for. Reaching
// over the pass and coming away with a plate nobody ordered is how the old
// kitchen wasted a cook's walk; `wanted` says which dishes are worth taking.
// Take a plate somebody is waiting for. With nearX given, take the one
// standing nearest that spot on the sill rather than the leftmost: the plates
// are drawn in their slots, so a tap on the sixth plate has to come away with
// the sixth plate and not with whatever happened to be at the far end.
export function takeWanted(kitchen, wanted, nearX) {
  let best = -1;
  let gap = Infinity;
  const of = kitchen.shelf.length;
  for (let i = 0; i < kitchen.shelf.length; i++) {
    if (!wanted(kitchen.shelf[i].dish)) continue;
    if (nearX === undefined || nearX === null) return kitchen.shelf.splice(i, 1)[0];
    const d = Math.abs(shelfSpot(i, of).x - nearX);
    if (d < gap) { gap = d; best = i; }
  }
  if (best < 0) return null;
  return kitchen.shelf.splice(best, 1)[0];
}

// Putting a plate back, for a carrier whose party walked out from under them.
// It goes back on the shelf if the shelf will take it, and otherwise it is
// simply lost, the same as it would be in a real kitchen.
export function putBack(kitchen, dishId, d = FULL_SHOP, rushed = false, age = 0) {
  if (kitchen.shelf.length >= d.outputCap) return false;
  // It does not get any warmer for having been carried round the room.
  kitchen.shelf.push({ dish: dishId, rushed, age });
  return true;
}

// Nothing in a pot carries over to tomorrow.
export function clearKitchen(kitchen) {
  kitchen.orders.length = 0;
  kitchen.hobs.length = 0;
  kitchen.shelf.length = 0;
  kitchen.hand = null;
  kitchen.chef.mood = 'calm';
  kitchen.chef.hold = 0;
  kitchen.chef.wait = CHEF_IDLE;
  kitchen.push = 1;
  kitchen.rush = 0;
  kitchen.coast = 0;
  kitchen.coastLift = 1;
}
