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

export function createKitchen() {
  return { orders: [], hobs: [], shelf: [] };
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

// Returns how many plates reached the shelf on this tick, which is the one
// thing that happens in here without anybody asking for it.
export function updateKitchen(kitchen, dt, d = FULL_SHOP) {
  const hobs = d.hobs || 1;
  const rate = d.kitchenRate === undefined ? 1 : d.kitchenRate;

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
  for (const job of kitchen.hobs) {
    if (job.left > 0) job.left = Math.max(0, job.left - dt * rate);
  }
  // Done, but it only comes through once there is room on the shelf.
  for (let i = kitchen.hobs.length - 1; i >= 0; i--) {
    if (kitchen.hobs[i].left > 0) continue;
    if (kitchen.shelf.length >= d.outputCap) continue;
    kitchen.shelf.push({ dish: kitchen.hobs[i].dish });
    kitchen.hobs.splice(i, 1);
    finished += 1;
  }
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

// Take a named plate off the shelf. Returns the dish id, or null if somebody
// got there first.
export function takeFromShelf(kitchen, dishId) {
  const at = kitchen.shelf.findIndex((p) => p.dish === dishId);
  if (at < 0) return null;
  kitchen.shelf.splice(at, 1);
  return dishId;
}

// Take whichever plate somebody in the room is actually waiting for. Reaching
// over the pass and coming away with a plate nobody ordered is how the old
// kitchen wasted a cook's walk; `wanted` says which dishes are worth taking.
export function takeWanted(kitchen, wanted) {
  for (let i = 0; i < kitchen.shelf.length; i++) {
    if (wanted(kitchen.shelf[i].dish)) return kitchen.shelf.splice(i, 1)[0].dish;
  }
  return null;
}

// Putting a plate back, for a carrier whose party walked out from under them.
// It goes back on the shelf if the shelf will take it, and otherwise it is
// simply lost, the same as it would be in a real kitchen.
export function putBack(kitchen, dishId, d = FULL_SHOP) {
  if (kitchen.shelf.length >= d.outputCap) return false;
  kitchen.shelf.push({ dish: dishId });
  return true;
}

// Nothing in a pot carries over to tomorrow.
export function clearKitchen(kitchen) {
  kitchen.orders.length = 0;
  kitchen.hobs.length = 0;
  kitchen.shelf.length = 0;
}
