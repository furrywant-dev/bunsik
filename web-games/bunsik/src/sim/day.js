// A business day: serve for a while, close up, settle, open again.
// The settlement screen is also the only place an ad may ever be shown, so
// entering it is kept as a single clear hook.

import { payWages } from './economy.js';
import { REPUTATION, BROKE, reputationAfter, moraleRate } from '../data/operations.js';
import { rentRiseOn } from '../data/shops.js';
import { rollDayEvent } from '../data/events.js';
import { cue } from './cues.js';
import { createForm, noteForm, rollGoals, goalMet, settleGoals } from './goals.js';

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
    // Which stretch of the day it is, how many had been lost when it began,
    // and which rush was just got through clean.
    stretch: null,
    rushLost: 0,
    rushServed: 0,
    rushDone: null,
    rushShoutT: 0,
    rushBonus: 0,
    // Three things to try for today, and the three for tomorrow once the
    // books have been done.
    goals: [],
    nextGoals: null,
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
  // Arrivals are a gap between people, so a stretch that brings half as many
  // again is a gap two thirds as long. Applied here rather than at the end so
  // that the shape of the day survives a caller with no shop to hand.
  const base = Math.max(1.33, 2.42 - (day.number - 1) * 0.15) / rushAt(day.clock).rate;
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
  // And the time of day. This is a gap between arrivals, so a stretch that
  // brings half as many people again is a gap two thirds as long.
  return base * room * moraleRate(rep, REPUTATION.crowd) * (d.crowd || 1);
}

// The shape of a trading day.
//
// Everybody used to arrive at the same rate from the moment the shutter went
// up to the moment it came down, which is not how a food shop works and, more
// to the point, is not how one feels to run: two and a half minutes at one
// pitch is tiring whatever the pitch is. A day needs somewhere to catch your
// breath so that the next thing can be frightening.
//
// `upTo` is how far through service the stretch ends, and `rate` is how many
// people come compared with the old flat day. The rates are weighted by
// length to average almost exactly one, so the same number of people walk
// past the door in a day as before and only their arrangement changes: the
// balance was measured on that figure and nothing here is meant to move it.
//
// Two of the stretches are marked `peak`. Those are the ones the shop is
// warned about beforehand and paid for getting through, and the two quiet
// stretches on either side exist to make them land.
export const RUSHES = [
  { id: 'open', upTo: 0.15, rate: 0.75 },
  { id: 'lunch', upTo: 0.40, rate: 1.26, peak: true },
  { id: 'lull', upTo: 0.55, rate: 0.78 },
  { id: 'school', upTo: 0.80, rate: 1.34, peak: true },
  { id: 'last', upTo: 0.95, rate: 1.15 },
  { id: 'wind', upTo: 1.01, rate: 0.45 },
];

// How long before a rush the shop is told it is coming. Long enough to put
// the pans on and get back on the floor, short enough that the warning is
// still about what is happening now.
export const RUSH_WARN = 5;
// What getting through a rush without losing anybody is worth. Flat rather
// than a share of the takings: it is paid for not losing people, so it must
// not be bigger in the shop that loses more of them.
export const RUSH_BONUS = 4000;

// How far through service the clock is, 0 at opening and 1 at closing.
export function throughDay(clock) {
  return 1 - Math.max(0, Math.min(1, clock / DAY_LENGTH));
}

export function rushAt(clock) {
  const t = throughDay(clock);
  for (const r of RUSHES) if (t <= r.upTo) return r;
  return RUSHES[RUSHES.length - 1];
}

// The rush about to start, if one starts within the warning. Returns null the
// rest of the time, including during the rush itself: a sign saying a crowd is
// coming, while the crowd is in the room, is a sign nobody believes again.
export function rushComing(day) {
  if (day.phase !== 'service') return null;
  const t = throughDay(day.clock);
  for (let i = 1; i < RUSHES.length; i++) {
    if (!RUSHES[i].peak) continue;
    const starts = RUSHES[i - 1].upTo;
    const lead = RUSH_WARN / DAY_LENGTH;
    if (t > starts - lead && t <= starts) return RUSHES[i];
  }
  return null;
}

function lostSoFar(world) {
  const w = world.wallet;
  return w.walkouts + w.unpaid + (w.turnedAway || 0);
}

export function updateDay(day, dt, world) {
  if (day.phase === 'service') {
    day.clock -= dt;
    // Which stretch the shop is in, and whether a rush just started or ended.
    // Worked out from the clock rather than counted down, so a dropped frame
    // or a tab left in the background cannot leave the day in a stretch it
    // has already passed.
    const now = rushAt(day.clock);
    if (!day.stretch || day.stretch.id !== now.id) {
      const was = day.stretch;
      // A rush survived without losing a soul. Said once, as it ends.
      //
      // Serving somebody is part of it. A shop with the lights off loses
      // nobody either, and paying it for that would make the best way
      // through a rush to stand still and wait for it to pass.
      if (was && was.peak) {
        const clean = lostSoFar(world) <= (day.rushLost || 0)
          && world.wallet.served > (day.rushServed || 0);
        day.rushDone = clean ? was.id : null;
        if (day.rushDone) {
          world.wallet.money += RUSH_BONUS;
          day.rushBonus = (day.rushBonus || 0) + RUSH_BONUS;
          cue(world, 'rushdone');
        }
        day.rushShoutT = 0;
      }
      day.stretch = now;
      day.rushLost = lostSoFar(world);
      day.rushServed = world.wallet.served;
      if (now.peak) cue(world, 'rush');
    }
    if (day.rushDone) {
      day.rushShoutT = (day.rushShoutT || 0) + dt;
      if (day.rushShoutT > 2.6) day.rushDone = null;
    }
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
    rushBonus: day.rushBonus || 0,
    // The shop's memory of people, as it stands tonight and as it moved
    // today. Three numbers rather than the book itself: the settlement is a
    // picture of one evening and must not hold a live reference to a thing
    // that keeps changing after it is drawn.
    regulars: world.regulars ? world.regulars.list.length : 0,
    regularsWon: world.regulars ? world.regulars.gained.length : 0,
    regularsLost: world.regulars ? world.regulars.lost.length : 0,
    bestCombo: world.bestCombo || 0,
    feverUsed: world.feverUsed || 0,
    dishes: day.dishes || {},
    comped: day.comped || 0,
    event: day.event || null,
    // What the room costs from tomorrow, when tomorrow is the day it goes up.
    // Counted on the lease rather than on the day: a shop that moved last
    // week is a new tenant, and its first rise is a week from the move.
    rentRise: world.derived && world.derived.size
      ? rentRiseOn(world.derived.size, (world.derived.leaseDay || day.number) + 1) : 0,
  };

  // What this morning's three goals came to. Settled against the record
  // rather than against the live tallies, so a goal is judged on the day
  // that was and not on the frame the shutters happened to come down in,
  // and paid into the same till the plates went into — which is what puts
  // it in tonight's takings and in tonight's profit, where a player can see
  // what it was worth.
  day.record.goals = (day.goals || []).map((g) => ({ ...g, done: goalMet(g, day.record) }));
  const paid = settleGoals(day.goals, day.record);
  day.record.goalsMet = paid.met;
  day.record.goalsOf = paid.of;
  day.record.goalsSweep = paid.sweep;
  day.record.goalPay = paid.pay;
  if (paid.pay) {
    world.wallet.money += paid.pay;
    day.record.revenue += paid.pay;
    day.record.net += paid.pay;
  }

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
  // And tomorrow's three. Rolled tonight for the same reason the weather is:
  // a player who could reload the tab until the goals suited them would be
  // playing a different game, and the shop's form is settled now rather than
  // in the morning, so the bar is set by the week that actually happened.
  if (world.progress) {
    if (!world.progress.form) world.progress.form = createForm();
    noteForm(world.progress.form, day.record);
    // Its own stream, for the same reason the book of regulars has one: the
    // morning's three must not move what happens on the floor.
    day.nextGoals = rollGoals(world.progress.form, world.goalRand || Math.random);
    day.record.nextGoals = day.nextGoals;
  }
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
  day.stretch = null;
  day.rushLost = 0;
  day.rushServed = 0;
  day.rushDone = null;
  day.rushShoutT = 0;
  day.rushBonus = 0;
  // This morning's three, drawn at last night's books.
  day.goals = day.nextGoals || rollGoals(
    (world.progress && world.progress.form) || createForm(), world.goalRand || Math.random);
  day.nextGoals = null;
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
