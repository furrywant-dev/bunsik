// Raising a complaint, standing there until it is answered, and what it does
// to the bill. The table of what people complain about is in
// `../data/complaints.js`; this is the part that happens during service.

import { COMPLAINTS, WHEN } from '../data/complaints.js';
import { noteComplaint } from './day.js';

// A party carries at most one, as `p.complaint`:
//   { id, t, tend, done }  — t is how long it has stood, tend how much of the
//   standing-there it has had, done once somebody saw it through.

export function raise(p, id, world) {
  if (p.gone || p.complaint) return false;
  if (!COMPLAINTS[id]) return false;
  // Not during the practice opening. Being taught how to carry a plate while
  // somebody shouts about a cold one teaches one thing, and it is not how to
  // carry a plate.
  if (world && world.practice) return false;
  p.complaint = { id, t: 0, tend: 0, done: false };
  p.pop = 1;
  if (world) noteComplaint(world.day);
  return true;
}

export function pending(p) {
  return !!p.complaint && !p.complaint.done;
}

export function speed(p) {
  if (!pending(p)) return 1;
  return COMPLAINTS[p.complaint.id].drain;
}

// Somebody is stood at their table. Returns true on the tick it is settled, so
// the caller can take the comp off the till and make a noise about it.
export function tend(p, dt) {
  if (!pending(p)) return false;
  const c = COMPLAINTS[p.complaint.id];
  p.complaint.tend += dt;
  if (p.complaint.tend < c.tend) return false;
  p.complaint.done = true;
  p.complaint.cheer = 1.2;   // how long the table shows that somebody came
  // Somebody came over and said it is coming. They settle back down: not all
  // the way, but enough that the shop has bought itself time to make good.
  p.patience = Math.min(p.type.patience,
    p.patience + p.type.patience * (c.calm || 0));
  p.flash = 0.8;
  p.pop = 1;
  return true;
}

// What the comp costs, once it is settled.
export function appeaseCost(p) {
  return pending(p) || !p.complaint ? 0 : COMPLAINTS[p.complaint.id].appease;
}

// What the table thinks of the place, as a multiplier on satisfaction.
export function regard(p) {
  if (!p.complaint) return 1;
  const c = COMPLAINTS[p.complaint.id];
  return p.complaint.done ? c.resolved : c.unresolved;
}

// --- when they come up ------------------------------------------------------

const SEATED = new Set(['waiting', 'awaiting_order']);

// Called once a tick for every party still in the room. The situations a shop
// can get itself into, in the order they are worth hearing about.
export function checkComplaints(p, dt, world) {
  if (p.gone || p.complaint) return;
  if (!SEATED.has(p.state)) return;
  if (world.practice) return;

  // Sitting in front of an empty table for long enough to notice.
  if (p.patience / p.type.patience < WHEN.slowAt) {
    raise(p, 'slow', world);
    return;
  }

  // The jug is empty. Only a shop that put one out can let anybody down this
  // way, which is the trade the self-serve bar really is: it buys patience,
  // and it has to be kept full to go on buying it.
  const bar = world.derived && world.derived.selfbar ? world.selfbar : null;
  if (bar && bar.level < WHEN.thirstyBelow) {
    raise(p, 'thirsty', world);
    return;
  }

  // Somebody in the room is making it unpleasant. It takes a while to wear on
  // them, and then it is still a coin toss, so one sour table does not set the
  // whole room off at the same instant.
  const sour = world.parties.some((o) => !o.gone && o !== p
    && o.type.temper === 'bad' && SEATED.has(o.state));
  if (!sour) { p.noiseT = 0; return; }
  p.noiseT = (p.noiseT || 0) + dt;
  if (p.noiseT < WHEN.noiseEvery) return;
  p.noiseT = 0;
  if ((world.rand || Math.random)() < WHEN.noiseChance) raise(p, 'noise', world);
}

// The two that come with a plate rather than with time. Called from tryServe,
// where the plate's own history is known.
export function checkPlate(p, plate, world) {
  if (!plate) return;
  if (plate.rushed) { raise(p, 'rushed', world); return; }
  if ((plate.age || 0) > WHEN.coldAfter) raise(p, 'cold', world);
}
