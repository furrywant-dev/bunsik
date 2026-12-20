import { MENU } from './menu.js';

// What kind of day it is.
//
// Every day in this shop used to be the same day. The only thing that changed
// between one and the next was that a few more people came through the door,
// so once a player had worked out how to run the place there was nothing left
// to work out: the right answer on day three was still the right answer on
// day twenty, and the shop ran itself.
//
// A real 분식집 does not get that. It rains and nobody comes. There is a
// festival up the road and everybody comes at once. The weather turns and the
// water jug empties twice as fast. The delivery is short and two things come
// off the board. A part-timer does not turn up, and the wage goes out anyway
// because you are not sacking somebody over one morning.
//
// So each day now draws one of these, and the player is told the night before
// which it is. That is the point of telling them early: a day you can see
// coming is a day you can buy for. The right thing to spend last night's
// takings on is different if tomorrow is quiet than if tomorrow is a rush,
// and that decision is the whole settlement screen.
//
// Every one of these pulls a lever the player already understands. Nothing
// here is a new rule to learn; it is a day where one of the shop's existing
// problems is turned up and another is turned down.
//
//   crowd     multiplies the gap between arrivals. Above 1 is a quiet day.
//   patience  multiplies how long everybody will sit there
//   thirst    multiplies how fast the self-serve bar empties
//   off       how many dishes are short today
//   rowdy     chance that an arrival is one of the difficult ones
//   staffOut  part-timers who did not turn up. The wage is paid regardless.
//   tipMult   multiplies the chance of a tip
//
//   needs     what has to be true of the shop for this day to be drawn at all
//   weight    how often it comes up against the others, and against PLAIN

export const DAY_EVENTS = {
  rain: {
    id: 'rain',
    weight: 16,
    crowd: 1.42, patience: 1.26,
  },
  festival: {
    id: 'festival',
    weight: 13,
    crowd: 0.6,
  },
  hot: {
    id: 'hot',
    weight: 12,
    thirst: 2.4, patience: 0.88,
  },
  shortage: {
    id: 'shortage',
    weight: 11,
    off: 2, crowd: 1.22,
    needs: (d) => d.dishes.size >= 4,
  },
  rowdy: {
    id: 'rowdy',
    weight: 11,
    rowdy: 0.38,
  },
  // Not the day to have been counting on a second pair of hands.
  noshow: {
    id: 'noshow',
    weight: 10,
    staffOut: 1,
    needs: (d) => (d.staff || 0) >= 1,
  },
  // The one good day you have to earn. A shop nobody thinks much of never
  // gets written about, so this is the only event the player can make happen.
  buzz: {
    id: 'buzz',
    weight: 12,
    crowd: 0.72, patience: 1.15, tipMult: 2.4,
    needs: (d) => (d.reputation ?? 0) >= 0.62,
  },
};

// How much of the time nothing in particular happens. Set against the weights
// above this puts something on about two days in five: often enough that the
// night before is worth reading, rare enough that an ordinary day still feels
// like the shop's own baseline rather than a gap between events.
export const PLAIN_WEIGHT = 86;

// The first two days are always ordinary. The opening day is a lesson and the
// one after it is the first time the player runs the place unaided; neither is
// the moment to tell somebody their part-timer has not turned up.
export const SETTLED_IN = 2;

export function eventOf(id) { return (id && DAY_EVENTS[id]) || null; }

// Draw tomorrow. `d` is the shop as it stands tonight, which is what decides
// which days are even possible: nobody can fail to turn up at a shop with no
// part-timers, and nobody writes about a shop nobody has heard of.
export function rollDayEvent(dayNumber, d, rand = Math.random) {
  if (dayNumber <= SETTLED_IN) return null;
  const open = Object.values(DAY_EVENTS).filter((e) => !e.needs || e.needs(d));
  let total = PLAIN_WEIGHT;
  for (const e of open) total += e.weight;
  let roll = rand() * total;
  for (const e of open) {
    roll -= e.weight;
    if (roll < 0) return e.id;
  }
  return null;
}

// Tonight's shop, as tomorrow will have it. Everything an event does goes
// through here, so there is exactly one place where a day is bent out of
// shape and every measuring tool gets the same shop the player does.
export function applyEvent(d, id, rand = Math.random) {
  const e = eventOf(id);
  if (!e) return d;
  const out = { ...d, event: id };
  if (e.crowd) out.crowd = (d.crowd || 1) * e.crowd;
  if (e.patience) out.patience = (d.patience || 1) * e.patience;
  if (e.thirst) out.thirst = (d.thirst || 1) * e.thirst;
  if (e.rowdy) out.rowdy = Math.max(d.rowdy || 0, e.rowdy);
  if (e.tipMult) out.tipMult = (d.tipMult || 1) * e.tipMult;
  // The hands that did not turn up. The wage is left where it is on purpose:
  // `dailyCost` is not touched, so a shop that was counting on two people
  // pays for two and gets one. A no-show that saved you the wage would be a
  // present, and the second part-timer barely pays for itself as it is.
  if (e.staffOut) out.staffOut = Math.min(d.staff || 0, e.staffOut);
  // Short on the delivery. The dishes that come off are the dearest ones the
  // shop has unlocked, because losing the ones you paid most for is what
  // makes the day worth planning around — and the opening dish is never one
  // of them, so there is always something to sell.
  //
  // Taking dishes off the board is not on its own a bad day: measured, a
  // shorter menu cooks faster and very nearly pays for what it lost, and the
  // day came out level or ahead whichever end of the board was taken. What
  // costs the shop is the people who came for the thing that is off and turn
  // round at the door, and that is what this day's `crowd` is — not weather
  // keeping anybody in, but the ones who looked at the board and left.
  if (e.off) {
    const open2 = [...d.dishes]
      .filter((id2) => id2 !== 'tteokbokki' && MENU[id2])
      .sort((a, b) => MENU[b].price - MENU[a].price);
    const picked = new Set(open2.slice(0, Math.min(e.off, open2.length)));
    if (picked.size) {
      out.dishes = new Set([...d.dishes].filter((id2) => !picked.has(id2)));
      out.soldOut = [...picked];
    }
  }
  return out;
}
