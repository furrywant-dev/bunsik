// What a pair of hands learns by using them.
//
// A part-timer was a number. Two of them were the same two people every
// morning however long they had been there, and letting one go cost nothing
// but the hiring fee to undo — so the only question hiring ever asked was
// whether this week's takings covered this week's wages.
//
// Hands now start green and get better at the job. That turns one number
// into two decisions: whether to take somebody on at all, and whether to let
// somebody go who has been doing this for a fortnight. The second is the one
// worth having, and it only exists because the shop remembers.

export const SKILL = {
  // Jobs — plates carried, orders taken, bills collected, hands heard out —
  // before somebody is as good as they are going to get. About four busy
  // days. Short enough that the first week shows it, long enough that a
  // trained hand is worth keeping through a slow one.
  toLearn: 170,

  // How the learning is spread. A square root, so the first morning is
  // visibly better than the first hour and the hundredth plate teaches less
  // than the tenth: the shape of actually getting the hang of something, and
  // the shape that makes a new hire feel like an investment rather than a
  // tax.
  curve: 0.5,

  // What green and fully trained are worth, against the figure the shop was
  // balanced at. Set either side of 1 rather than above it: a skill that only
  // ever added would be a pay rise for doing nothing, and a shop that hired
  // three on day one would simply be richer than the one that was measured.
  green: { speed: 0.9, wait: 1.2 },
  full: { speed: 1.12, wait: 0.84 },

  // And the same for the kitchen, where it multiplies what a hired hand
  // brings to the pace rather than how fast anybody walks.
  kitchenGreen: 0.86,
  kitchenFull: 1.14,

  // What the shop will say it can see. Below this a hand is simply new.
  shownAt: 0.08,

  // Set to true and everybody works at the figure the shop was balanced at,
  // green or trained alike. Only the balance runs touch it, so a measured
  // fortnight with skill and the same fortnight without it differ in skill
  // and nothing else.
  off: false,
};

// 0 while somebody is new, 1 once they have the hang of it.
export function skillOf(jobs) {
  const n = Math.max(0, Math.min(SKILL.toLearn, jobs || 0));
  return (n / SKILL.toLearn) ** SKILL.curve;
}

const between = (a, b, t) => a + (b - a) * t;

// How fast they walk, and how long they stand over a job, against the
// figures the shop was balanced at.
export function speedLift(jobs) {
  if (SKILL.off) return 1;
  return between(SKILL.green.speed, SKILL.full.speed, skillOf(jobs));
}

export function waitLift(jobs) {
  if (SKILL.off) return 1;
  return between(SKILL.green.wait, SKILL.full.wait, skillOf(jobs));
}

export function kitchenLift(jobs) {
  if (SKILL.off) return 1;
  return between(SKILL.kitchenGreen, SKILL.kitchenFull, skillOf(jobs));
}

// A fresh pair of hands. `id` only has to be unique inside one shop: it is
// what lets a part-timer be the same person tomorrow as today.
export function makeHand(id) {
  return { id, jobs: 0, shifts: 0 };
}
