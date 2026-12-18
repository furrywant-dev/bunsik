// A business day: serve for a while, close up, settle, open again.
// The settlement screen is also the only place an ad may ever be shown, so
// entering it is kept as a single clear hook.

import { payWages } from './economy.js';

export const DAY_LENGTH = 150;     // seconds of service
export const CLOSING_GRACE = 28;   // time for the people already inside to finish

export function createDay() {
  const day = {
    number: 1,
    phase: 'service',              // 'service' | 'closing' | 'settlement'
    clock: DAY_LENGTH,
    closing: 0,
    met: {},                       // customer type id -> how many came today
    record: null,
    snapshot: null,
  };
  return day;
}

export function snapshotWallet(day, wallet) {
  day.snapshot = {
    money: wallet.money, served: wallet.served,
    walkouts: wallet.walkouts, covered: wallet.covered, unpaid: wallet.unpaid,
  };
}

export function noteArrival(day, typeId) {
  day.met[typeId] = (day.met[typeId] || 0) + 1;
}

// Spawn interval for the current day: busier as the days go on.
export function spawnIntervalFor(day) {
  return Math.max(2.4, 4.4 - (day.number - 1) * 0.28);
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
  const wages = payWages(world.wallet, world.derived || { staff: 0, robots: 0 });

  day.record = {
    number: day.number,
    revenue,
    wages,
    net: revenue - wages,
    served: world.wallet.served - s.served,
    walkouts: world.wallet.walkouts - s.walkouts,
    covered: world.wallet.covered - s.covered,
    unpaid: world.wallet.unpaid - (s.unpaid || 0),
    met: day.met,
  };
  day.phase = 'settlement';
}

export function startNextDay(day, world) {
  day.number += 1;
  day.phase = 'service';
  day.clock = DAY_LENGTH;
  day.closing = 0;
  day.met = {};
  day.record = null;
  snapshotWallet(day, world.wallet);
}
