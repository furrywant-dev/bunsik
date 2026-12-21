// Three things to try for today.
//
// A day in the shop had no shape to aim at. The rent is a number you find out
// about at the books, the records are about the best night there has ever
// been, and between those two there was nothing a player could set out to do
// before the first customer walked in and know, by the time the shutters came
// down, whether they had done it.
//
// Goals are that and nothing more: small, drawn fresh each morning, and set
// against what this shop actually managed lately rather than against a
// number somebody picked. They are a reason to run today differently from
// yesterday — chase plates, or chase a clean room, or chase a run — and the
// reason they are worth having is that you cannot chase all three.

// What a goal is worth. Deliberately small: the shop already pays for runs,
// for fevers and for getting through a rush clean, and a fourth purse would
// turn a day's takings into the sum of its bonuses.
//
// Halved from where it started. Money early is not money: it is the next
// pair of hands, which is more custom, which is more money again, so what a
// goal pays and what it is worth are two different figures and only the
// second one matters. At 2,600 a goal a fortnight came out 15 to 24 per cent
// better off. At this figure the goals pay around 1,300 a day — about one
// and a half per cent of the takings — and a fortnight comes out some ten
// per cent ahead, which is a shop that is helped along rather than carried.
//
// Measured over twenty-four runs, not ten: at ten the three sizes disagreed
// about the sign of the effect, because a failing shop's average is mostly a
// question of which day it shut.
export const GOAL_PAY = 1500;

// And what all three together are worth on top. Bigger than one of them,
// smaller than the three, because the third goal is usually the one that
// pulls against the other two.
export const GOAL_SWEEP = 2500;

// How many are set each morning.
export const GOAL_COUNT = 3;

// What counts as this shop's usual, for setting a target that is neither
// free nor out of reach. A fifth above what it has been managing: enough
// that today has to be better than yesterday, not so much that a shop having
// an ordinary day is told it failed.
export const GOAL_STRETCH = 1.2;

// Where a shop with no history starts, before there is a week to average.
export const GOAL_FIRST = { served: 14, revenue: 42000 };

// How fast the shop's usual catches up with what it is doing now. A fifth of
// the gap a night: a single freak day cannot move the bar much, and a week of
// them moves it most of the way.
export const FORM_CATCHUP = 0.2;

const round = (n, to) => Math.max(to, Math.round(n / to) * to);

// The pool. Each goal knows how to set its own target from the shop's form,
// how to read today off the day's figures, and which way the comparison
// goes — `atMost` is a goal you hold rather than reach, and it is only
// failed, never met early.
//
// Every one of them is readable from figures the shop already keeps. That is
// not a coincidence: a goal that needed its own counter would be a goal the
// books could not report on, and the books are where a player finds out
// whether the day went the way they meant it to.
export const GOALS = {
  // --- reach ---
  serve: {
    id: 'serve', kind: 'atLeast',
    target: (form) => round(form.served * GOAL_STRETCH, 2),
    now: (r) => r.served,
  },
  takings: {
    id: 'takings', kind: 'atLeast',
    target: (form) => round(form.revenue * GOAL_STRETCH, 5000),
    now: (r) => r.revenue,
  },
  run: {
    id: 'run', kind: 'atLeast',
    // Off the shop's size rather than its form: a run is about the owner's
    // hands, and a shop with more seats does not make longer runs so much as
    // more chances at one.
    target: (form) => Math.max(4, Math.min(12, Math.round(form.served / 4) + 2)),
    now: (r) => r.bestCombo || 0,
  },
  regulars: {
    id: 'regulars', kind: 'atLeast',
    target: () => 2,
    now: (r) => r.regularsWon || 0,
  },
  fever: {
    id: 'fever', kind: 'atLeast',
    target: () => 2,
    now: (r) => r.feverUsed || 0,
  },
  // --- hold ---
  calm: {
    id: 'calm', kind: 'atMost',
    // A shop that loses nobody at all is a quiet shop, so this is a few
    // rather than none: it asks for a good day, not a miracle.
    target: (form) => Math.max(2, Math.round(form.served * 0.1)),
    now: (r) => r.walkouts,
  },
  door: {
    id: 'door', kind: 'atMost',
    target: (form) => Math.max(4, Math.round(form.served * 0.3)),
    now: (r) => r.turnedAway || 0,
  },
  heard: {
    id: 'heard', kind: 'atMost',
    // Hands that went up and were never gone over to. Nought is reachable
    // and is the whole point of it: every one of them is a walk across the
    // room that the shop chose not to make.
    target: () => 0,
    now: (r) => Math.max(0, (r.complaints || 0) - (r.complaintsFixed || 0)),
  },
};

export const GOAL_IDS = Object.keys(GOALS);

// Which goals cannot be set on the same morning. Three goals that all want
// plates carried faster is one goal written three times, and three that all
// want the room calm is a morning with nothing to decide. One from each
// bundle at most, so the set always pulls in more than one direction.
export const GOAL_GROUPS = [
  ['serve', 'takings'],
  ['calm', 'heard'],
  ['run', 'fever'],
];
