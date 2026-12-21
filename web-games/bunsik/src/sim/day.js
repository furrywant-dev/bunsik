// A business day: serve for a while, close up, settle, open again.
// The settlement screen is also the only place an ad may ever be shown, so
// entering it is kept as a single clear hook.

import { payWages } from './economy.js';
import { REPUTATION, BROKE, reputationAfter, moraleRate } from '../data/operations.js';
import { rentRiseOn } from '../data/shops.js';
import { rollDayEvent } from '../data/events.js';

export const DAY_LENGTH = 150;     // seconds of service
export const CLOSING_GRACE = 28;   // time for the people already inside to finish

export function createDay() {
  const day = {
    number: 1,
    phase: 'service',              // 'service' | 'closing' | 'settlement'
    clock: DAY_LENGTH,
    closing: 0,
    met: {},
    satSum: 0,
    satCount: 0,
    event: null,                       // what kind of day this is
    nextEvent: null,                   // and what tomorrow looks like
    dishes: {},                        // what went out, by dish
    complaints: 0,                     // hands that went up today
    complaintsFixed: 0,                // and how many of them somebody answered
    comped: 0,                         // what the apologies cost in food
    record: null,
    snapshot: null,
  };
  return day;
}

export function snapshotWallet(day, wallet) {
  day.snapshot = {
    money: wallet.money, served: wallet.served,
    walkouts: wallet.walkouts, covered: wallet.covered, unpaid: wallet.unpaid,
    turnedAway: wallet.turnedAway || 0,
  };
}

export function noteArrival(day, typeId) {
  day.met[typeId] = (day.met[typeId] || 0) + 1;
}

// Spawn interval for the current day: busier as the days go on, and busier in
// a bigger room.
//
// The room used to count for nothing. Everyone arrived at the same rate in a
// 10-pyeong hole and on a 30-pyeong corner, and the only thing the big shop
// did was turn fewer of them away at the door — which is worth a few seats a
// day and nothing like the rent. Measured over two days the small shop cleared
// more than twice what the large one did, so the opening choice had one right
// answer. A bigger place draws a bigger crowd; that is what the rent buys.
// Getting on for twice as many people come through the door as used to.
//
// The old pace was set when the owner stood at a griddle and cooked, and one
// pair of hands could not take a crowd. The kitchen does the cooking now, and
// measured with test/bottleneck.mjs the owner alone was clearing every single
// party that walked in and still had time to spare — which is why a part-timer
// earned nothing: the floor was never the thing that was short. Now the door
// brings more people than one person can get to.
export function spawnIntervalFor(day, d = null) {
  const base = Math.max(1.33, 2.42 - (day.number - 1) * 0.15);
  if (!d) return base;
  const seats = (d.tableCount || 0) * 3 + (d.barCount || 0);
  // 12 seats is the mid shop, which is the pace the game is tuned at. The
  // spread used to be clamped almost shut, which meant the ten pyeong shop —
  // half the seats — got nearly the mid shop's crowd and turned a fifth of a
  // day away at the door for want of anywhere to put them. It now follows the
  // seats properly: a bigger place draws a bigger crowd, and that is what the
  // rent buys.
  // The floor was 0.86, which the fifteen-seat shop already sat above: a
  // bigger room drew no bigger crowd, so seats added to it stood empty. It is
  // now low enough to let a twenty-one seat shop fill.
  const room = Math.max(0.72, Math.min(1.45, Math.sqrt(12 / Math.max(1, seats))));
  // Word of mouth. A shop people queue for is a shop more people come to, and
  // one that turns them out hungry is one fewer people bother with.
  const rep = typeof d.reputation === 'number' ? d.reputation : REPUTATION.start;
  // And what kind of day it is: rain keeps people at home, a festival up the
  // road empties into the shop all at once.
  return base * room * moraleRate(rep, REPUTATION.crowd) * (d.crowd || 1);
}

export function updateDay(day, dt, world) {
  if (day.phase === 'service') {
    day.clock -= dt;
    if (day.clock <= 0) {
      day.clock = 0;
      day.phase = 'closing';
      day.closing = CLOSING_GRACE;
    }
    return;
  }

  if (day.phase === 'closing') {
    day.closing -= dt;
    const stillInside = world.parties.some((p) => !p.gone);
    if (!stillInside || day.closing <= 0) closeDay(day, world);
  }
}

// Shutting the doors early, from the pause menu. The grace period is kept so
// the people already eating are not thrown out mid-bite, and so the shop
// closes the same way it closes at the end of a full day.
export function closeEarly(day) {
  if (day.phase !== 'service') return;
  day.clock = 0;
  day.phase = 'closing';
  day.closing = CLOSING_GRACE;
}

function closeDay(day, world) {
  // Anyone left is shown out; nobody is charged on the way.
  for (const p of world.parties) {
    for (const k of p.seatKeys) world.occupancy.delete(k);
    p.seatKeys = [];
  }
  world.parties.length = 0;

  const s = day.snapshot;
  const revenue = world.wallet.money - s.money;
  // Wages and upkeep are due whether or not anybody came in.
  const wages = payWages(world.wallet, world.derived || { rent: 0, staff: 0, robots: 0 });

  day.record = {
    number: day.number,
    revenue,
    wages,
    net: revenue - wages,
    served: world.wallet.served - s.served,
    walkouts: world.wallet.walkouts - s.walkouts,
    covered: world.wallet.covered - s.covered,
    unpaid: world.wallet.unpaid - (s.unpaid || 0),
    turnedAway: (world.wallet.turnedAway || 0) - (s.turnedAway || 0),
    met: day.met,
    satSum: day.satSum || 0,
    satCount: day.satCount || 0,
    complaints: day.complaints || 0,
    complaintsFixed: day.complaintsFixed || 0,
    // The longest run of plates the owner carried over without losing
    // anybody, and how many went out during a fever. Both are kept on the
    // game rather than the day — the day never sees a plate — and handed
    // over here.
    bestCombo: world.bestCombo || 0,
    feverUsed: world.feverUsed || 0,
    dishes: day.dishes || {},
    comped: day.comped || 0,
    event: day.event || null,
    // What the room costs from tomorrow, when tomorrow is the day it goes up.
    rentRise: world.derived && world.derived.size
      ? rentRiseOn(world.derived.size, day.number + 1) : 0,
  };

  // Whether the shop is still a shop. The wages have just gone out, so this is
  // the balance the player actually has to open with, and a shop that cannot
  // pay for its own opening is not trading, it is borrowing from nobody.
  if (world.progress) {
    const owing = world.wallet.money < 0;
    world.progress.arrears = owing ? (world.progress.arrears || 0) + 1 : 0;
    day.record.arrears = world.progress.arrears;
    if (world.progress.arrears >= BROKE.grace) {
      world.progress.closed = true;
      day.record.closed = true;
    }
  }
  // Tomorrow's weather, drawn tonight so the books can say it. A day the
  // player can see coming is a day they can spend last night's takings on,
  // which is the only thing that makes the settlement screen a decision
  // rather than a receipt.
  day.nextEvent = rollDayEvent(day.number + 1, world.derived || {
    dishes: new Set(), staff: 0, reputation: REPUTATION.start,
  });
  day.record.nextEvent = day.nextEvent;
  // What the day did to the shop's name. Kept on progress, because it is the
  // one thing a day leaves behind besides the money.
  if (world.progress) {
    const was = typeof world.progress.reputation === 'number'
      ? world.progress.reputation : REPUTATION.start;
    const now = reputationAfter(was, day.record, (world.derived || {}).repMult || 1);
    world.progress.reputation = now;
    day.record.repWas = was;
    day.record.reputation = now;
  }
  day.phase = 'settlement';
}

export function startNextDay(day, world) {
  day.number += 1;
  day.phase = 'service';
  day.event = day.nextEvent || null;
  day.nextEvent = null;
  day.clock = DAY_LENGTH;
  day.closing = 0;
  day.met = {};
  day.satSum = 0;
  day.satCount = 0;
  day.complaints = 0;
  day.complaintsFixed = 0;
  day.comped = 0;
  day.dishes = {};
  day.record = null;
  snapshotWallet(day, world.wallet);
}

// How a table felt about the place, added to today's verdict as they pay.
export function noteServed(day, satisfaction) {
  if (!day || typeof satisfaction !== 'number') return;
  day.satSum = (day.satSum || 0) + satisfaction;
  day.satCount = (day.satCount || 0) + 1;
}

// A hand went up. Counted whether or not anybody gets to it, because the
// books have to be able to say both numbers: how often the shop let somebody
// down, and how often somebody went over.
export function noteComplaint(day) {
  if (!day) return;
  day.complaints = (day.complaints || 0) + 1;
}

export function noteSoothed(day, comped) {
  if (!day) return;
  day.complaintsFixed = (day.complaintsFixed || 0) + 1;
  day.comped = (day.comped || 0) + (comped || 0);
}

// What went out. Counted so the books can name the dish the street came for,
// which is the one number in them a player can act on tomorrow.
export function noteDish(day, dishId) {
  if (!day || !dishId) return;
  if (!day.dishes) day.dishes = {};
  day.dishes[dishId] = (day.dishes[dishId] || 0) + 1;
}

export function topDishOf(record) {
  const d = record && record.dishes;
  if (!d) return null;
  let best = null;
  for (const id of Object.keys(d)) if (!best || d[id] > d[best]) best = id;
  return best;
}
