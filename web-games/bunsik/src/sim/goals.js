// Setting the day's three goals, and telling whether they were met.
//
// Rolled in the evening for the morning after, and kept on the day rather
// than worked out on the fly: a set of goals that could be rolled again by
// reloading the tab is not a set of goals, and one that is recomputed every
// frame from the shop's current form would move while it was being chased.

import {
  GOALS, GOAL_IDS, GOAL_GROUPS, GOAL_COUNT, GOAL_FIRST, GOAL_PAY, GOAL_SWEEP,
  FORM_CATCHUP,
} from '../data/goals.js';

export function createForm() {
  return { served: GOAL_FIRST.served, revenue: GOAL_FIRST.revenue };
}

// What the shop has been managing lately, moved a fifth of the way towards
// last night every night. Called once, at the books.
export function noteForm(form, record) {
  if (!form || !record) return form;
  form.served += ((record.served || 0) - form.served) * FORM_CATCHUP;
  form.revenue += ((record.revenue || 0) - form.revenue) * FORM_CATCHUP;
  // A shop that has just opened, or one that has had a disaster, still gets
  // targets worth aiming at rather than targets of nothing.
  form.served = Math.max(6, form.served);
  form.revenue = Math.max(15000, form.revenue);
  return form;
}

function groupOf(id) {
  for (let i = 0; i < GOAL_GROUPS.length; i++) {
    if (GOAL_GROUPS[i].includes(id)) return i;
  }
  return -1;
}

// Three for the morning: never two from the same bundle, so the set always
// pulls in more than one direction.
export function rollGoals(form, rand = Math.random, count = GOAL_COUNT) {
  const pool = [...GOAL_IDS];
  const out = [];
  const used = new Set();
  while (out.length < count && pool.length) {
    const at = Math.floor(rand() * pool.length);
    const [id] = pool.splice(at, 1);
    const g = groupOf(id);
    if (g >= 0 && used.has(g)) continue;
    if (g >= 0) used.add(g);
    out.push({ id, target: GOALS[id].target(form), done: false });
  }
  return out;
}

// Where a goal stands against figures that are still moving. `record` here is
// anything carrying the day's counts — tonight's books, or the live tallies
// dressed up to look like them.
export function goalNow(goal, counts) {
  const def = GOALS[goal.id];
  return def ? def.now(counts) : 0;
}

export function goalMet(goal, counts) {
  const def = GOALS[goal.id];
  if (!def) return false;
  const now = def.now(counts);
  return def.kind === 'atMost' ? now <= goal.target : now >= goal.target;
}

// A goal you hold rather than reach is lost the moment it is broken, and
// cannot be won back. Said separately from `goalMet` because the two are not
// opposites while the day is still running: a shop that has served nobody
// has not failed the serving goal, it has simply not met it yet.
export function goalLost(goal, counts) {
  const def = GOALS[goal.id];
  if (!def || def.kind !== 'atMost') return false;
  return def.now(counts) > goal.target;
}

// What the day's goals paid, settled once when the shutters come down.
export function settleGoals(goals, counts) {
  const list = Array.isArray(goals) ? goals : [];
  const met = list.filter((g) => goalMet(g, counts));
  const sweep = list.length >= GOAL_COUNT && met.length === list.length;
  return {
    met: met.length,
    of: list.length,
    sweep,
    pay: met.length * GOAL_PAY + (sweep ? GOAL_SWEEP : 0),
  };
}
