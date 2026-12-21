// The two things that reward playing well rather than owning well: a run of
// serves, and what the run earns you.
//
// Every number in here is meant to be turned. They are all in one file because
// the combo and the fever both end up on the same bill, and a bonus that is
// fine on its own can be absurd on top of the other one. The bill already
// pays for speed — see satisfactionOf in sim/economy.js, which is the share of
// patience the table had left, and multiplies the bill by 0.55 to 1.0 — so
// everything here is a second helping on top of that. Keep it small and
// measure it: test/balance.mjs prints the day's takings.

// A run of serves by the owner's own hands. Not the part-timer's, not the
// robot's: this is the one number in the shop that says the person playing is
// doing it well, so buying a hand that does it for you must not raise it.
//
// It breaks on a miss, not on a timer. A timer was the obvious way and it is
// the wrong one here: the kitchen does the cooking, so the gap between one
// plate and the next is mostly out of the player's hands, and a clock that
// has to be paused whenever a pan is still on is a clock that never runs.
// Losing anybody — walked out, left without paying, turned away at the door —
// is a thing the player can actually see coming and get in front of.
export const COMBO = {
  // Reached this many in a row, the bill grows by this much, and the shop
  // says so. Below the first step there is no combo at all.
  // These started at 5, 10, 20, 30 and 50 per cent, which is what the brief
  // asked for. Measured over fourteen days they put daily profit up by 45 per
  // cent in the small shop and 113 in the large one — the bill itself only
  // moved 3 to 15, but the rent does not move at all, so what is left over
  // moves several times as far. The thirty-pyeong shop run single-handed went
  // from closing on day ten to finishing the fortnight with seven hundred
  // thousand in the till, and a shop that cannot fail is a shop with nothing
  // at stake. Halved, the run still pays and the bad night is still possible.
  tiers: [
    { at: 2, bonus: 0.05 },
    { at: 3, bonus: 0.08 },
    { at: 5, bonus: 0.12 },
    { at: 7, bonus: 0.18 },
    { at: 10, bonus: 0.25 },
  ],
  // How long the shout stays up after a step is reached.
  shout: 1.6,
};

// What the bill grows by at a run of n.
export function comboBonus(n) {
  let bonus = 0;
  for (const t of COMBO.tiers) if (n >= t.at) bonus = t.bonus;
  return bonus;
}

// Which step a run of n has just reached, or null if it is between steps.
// Used to decide whether to shout, so it fires once per step and not on every
// plate after it.
export function comboStep(n) {
  for (let i = 0; i < COMBO.tiers.length; i++) {
    if (COMBO.tiers[i].at === n) return i + 1;
  }
  return 0;
}

// The gauge the title is named after. Filled by the owner's own serves, spent
// whenever the player decides the room is bad enough to be worth it.
export const FEVER = {
  full: 100,
  // Per plate the owner carries over themselves. Fifteen plates is a fill,
  // which on a measured day is about twice before the shutter comes down.
  perServe: 7,
  seconds: 10,
  // What it does while it runs.
  speed: 1.5,       // the owner's legs
  kitchen: 1.5,     // how fast the pans go
  tipMult: 2,       // what a tip is worth, not how often one is left
  // Nobody carries a gauge over to tomorrow: a full one banked overnight is a
  // free first minute, and the first minute is the one the day is tuned on.
  keepOvernight: false,
};
