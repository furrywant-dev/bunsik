// Ingredient bins and cooking stations.
// The player carries one thing at a time; everything triggers on proximity, so
// the game needs no interact button on either touch or keyboard.
//
// A station is a kind of cooking, not one recipe. The griddle takes anything
// fried on a flat top, the pot anything boiled, the fridge anything poured.
// So a station holds a queue of whatever has been dropped into it and works
// through it in order — which is why a griddle carrying four dishes becomes
// the bottleneck of a busy shop, exactly as it does in a real one.
//
// What is open for business comes from the shop's progress, passed in as
// `derived` — bins and stations for dishes that are not on the menu yet are
// inert, and draw as shuttered.

import { INGREDIENTS, MENU, STATIONS, DISH_BY_INGREDIENT, dishesAt } from '../data/menu.js';
import { ORDER_MODES, PAY_MODES } from '../data/operations.js';
import { KITCHEN_LAYOUT } from './layout.js';

// A shop with everything unlocked, run the way it starts: by hand.
// Used as the default wherever a caller has no progress to hand.
export const FULL_SHOP = {
  dishes: new Set(Object.keys(MENU)),
  tableCount: 4,
  cookMult: 1,
  outputCap: 3,
  playerSpeed: 285,
  takeaway: true,
  orderMode: ORDER_MODES.inperson,
  payMode: PAY_MODES.inperson,
  staff: 0,
  robots: 0,
  dailyCost: 0,
};

export function createKitchen() {
  return {
    bins: KITCHEN_LAYOUT.bins.map((b) => ({ ...b })),
    stations: KITCHEN_LAYOUT.stations.map((s) => ({
      ...s, queue: [], progress: 0, output: [],
    })),
  };
}

export function isOpen(d, dishId) { return d.dishes.has(dishId); }

// A station is worth walking to if anything it cooks is on the menu.
export function stationOpen(d, stationId) {
  return dishesAt(stationId).some((id) => d.dishes.has(id));
}

export function cookTimeOf(dishId, d) { return MENU[dishId].cookTime * d.cookMult; }

// What a station is busy with right now, or null.
export function cooking(st) { return st.queue.length ? st.queue[0] : null; }

// How close you have to stand for a station to count as being worked.
export const REACH = 84;

export function tendedBy(st, cooks) {
  for (const c of cooks) {
    if (Math.hypot(c.x - st.x, c.y - (st.y + 30)) <= REACH) return true;
  }
  return false;
}

// `cooks` is everyone who could be working a station right now: you, and any
// part-timer. A station nobody is at runs at whatever speed that kind of
// cooking manages alone, which for a griddle or a chopping board is not at
// all. The rate is left on the station so the shop can draw what is happening
// without working it out a second time.
//
// Returns how many dishes finished on this tick, which is the one thing that
// happens in here without anybody asking for it and so the one thing a caller
// cannot see by looking.
export function updateKitchen(kitchen, dt, d = FULL_SHOP, cooks = null) {
  let finished = 0;
  for (const st of kitchen.stations) {
    // Anything queued for a dish that has left the menu is dropped.
    if (st.queue.length) st.queue = st.queue.filter((id) => isOpen(d, id));

    const dishId = cooking(st);
    if (!dishId) { st.progress = 0; st.rate = 1; st.tended = false; continue; }
    if (st.output.length >= d.outputCap) { st.rate = 0; continue; }

    // No list of cooks at all means nobody is being tracked, so everything
    // cooks itself. That is what the headless checks want.
    st.tended = cooks ? tendedBy(st, cooks) : true;
    st.rate = st.tended ? 1 : aloneRate(st);
    if (st.rate <= 0) continue;

    st.progress += dt * st.rate;
    if (st.progress >= cookTimeOf(dishId, d)) {
      st.progress = 0;
      st.queue.shift();
      st.output.push({ dish: dishId });
      finished += 1;
    }
  }
  return finished;
}

export function aloneRate(st) {
  const kind = STATIONS[st.id];
  return kind && kind.tending !== undefined ? kind.tending : 1;
}

// Where a cook should go if they want to be useful: the station that is
// stopped, or nearly, with the most work already put into it.
export function needsTending(kitchen, d = FULL_SHOP) {
  let best = null;
  for (const st of kitchen.stations) {
    if (!cooking(st)) continue;
    if (st.output.length >= d.outputCap) continue;
    if (aloneRate(st) >= 0.85) continue;
    if (!best || st.progress > best.progress) best = st;
  }
  return best;
}

// Returns a carry object if the player picked something up, else null.
export function tryPickup(kitchen, px, py, d = FULL_SHOP, radius = 58) {
  for (const bin of kitchen.bins) {
    if (!isOpen(d, bin.dish)) continue;
    if (Math.hypot(bin.x - px, bin.y - py) < radius) {
      return { kind: 'ingredient', id: bin.ingredient, color: INGREDIENTS[bin.ingredient].color };
    }
  }
  for (const st of kitchen.stations) {
    if (st.output.length && Math.hypot(st.x - px, st.y - py) < radius) {
      const out = st.output.shift();
      return { kind: 'dish', dishId: out.dish };
    }
  }
  return null;
}

// Returns true if the carried ingredient was accepted by a station.
export function tryDeposit(kitchen, carry, px, py, d = FULL_SHOP, radius = 58) {
  if (!carry || carry.kind !== 'ingredient') return false;
  const dishId = DISH_BY_INGREDIENT[carry.id];
  if (!dishId || !isOpen(d, dishId)) return false;

  const wanted = MENU[dishId].station;
  for (const st of kitchen.stations) {
    if (st.id !== wanted) continue;
    if (Math.hypot(st.x - px, st.y - py) >= radius) continue;
    if (st.queue.length + st.output.length >= d.outputCap) return false;
    st.queue.push(dishId);
    return true;
  }
  return false;
}
