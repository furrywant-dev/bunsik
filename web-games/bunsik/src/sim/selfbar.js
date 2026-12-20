// The self-serve bar.
//
// Every 분식집 has one and none of them is on the menu: a water urn, a stack
// of cups, a tray of 단무지 and one of 김치, and a sign saying help yourself.
// Nobody is served from it. That is the whole point of it — it is the one
// thing in the room that works while the owner is somewhere else.
//
// So that is what it does here. A stocked bar does not make food arrive any
// faster; it makes the wait for food cost less, because somebody with a cup of
// water and a saucer of radish in front of them is not sitting there with
// nothing. It empties while it does that, and refilling it is the owner's job,
// which is the trade: a few seconds at the counter buys patience off everybody
// in the room at once.

// 0..1. Full at the start of every day — the trays are laid out before the
// shutters go up, the same as in a real shop.
export const SELF_BAR_FULL = 1;

// How fast a stocked bar empties, per party sitting and waiting, per second.
// A day is 150 seconds and three or four parties are typically waiting, so a
// full bar lasts about half a minute of real trade: four or five trips to the
// counter in a day.
export const SELF_BAR_USE = 0.010;

// How fast it fills while somebody stands at it. Empty to full in under two
// seconds, which is about two plates' worth of walking given up.
export const SELF_BAR_FILL = 0.55;

// How much slower a waiting party's patience runs with the bar stocked.
// Measured with test/selfbar.mjs: at this figure a twenty pyeong shop with
// one part-timer loses 4.4 tables a day to the door instead of 6.9, for six
// seconds a day spent at the counter. It pays for itself in under three days.
export const SELF_BAR_CALM = 0.68;

// Below this the trays are visibly down to the last of it and the effect
// fades with them, so the gauge means something before it reads nothing.
export const SELF_BAR_LOW = 0.25;

export function createSelfBar() {
  return { level: SELF_BAR_FULL };
}

export function fillSelfBar(bar) {
  if (bar) bar.level = SELF_BAR_FULL;
}

// The states that are sitting there wanting something. Ordering at a screen
// is done standing by the door, which is nowhere near the bar.
const USING = new Set(['waiting', 'awaiting_order']);

export function selfBarUsers(parties) {
  let n = 0;
  for (const p of parties) if (!p.gone && USING.has(p.state)) n += 1;
  return n;
}

// What the bar is worth to somebody waiting right now: 1 means it is worth
// nothing, SELF_BAR_CALM that it is full.
export function selfBarCalm(world) {
  const d = world && world.derived;
  const bar = world && world.selfbar;
  if (!d || !d.selfbar || !bar || bar.level <= 0) return 1;
  const fade = Math.min(1, bar.level / SELF_BAR_LOW);
  return 1 - (1 - SELF_BAR_CALM) * fade;
}

// A tick of the room helping itself.
export function useSelfBar(bar, dt, parties, d) {
  if (!bar || !d || !d.selfbar) return;
  if (bar.level <= 0) return;
  bar.level = Math.max(0, bar.level - dt * SELF_BAR_USE * (d.thirst || 1)
    * selfBarUsers(parties));
}

// A tick of somebody standing at it with a jug. Returns true while there is
// still something to do, so a part-timer knows when to walk away.
export function restockSelfBar(bar, dt) {
  if (!bar || bar.level >= SELF_BAR_FULL) return false;
  bar.level = Math.min(SELF_BAR_FULL, bar.level + dt * SELF_BAR_FILL);
  return bar.level < SELF_BAR_FULL;
}

export function needsRestock(bar) {
  return !!bar && bar.level < SELF_BAR_LOW;
}
