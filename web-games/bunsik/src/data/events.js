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
//   favour    a kind of customer the day keeps sending, and how often
//   patience  multiplies how long everybody will sit there
//   thirst    multiplies how fast the self-serve bar empties
//   off       how many dishes are short today
//   rowdy     chance that an arrival is one of the difficult ones
//   staffOut  part-timers who did not turn up. The wage is paid regardless.
//   tipMult   multiplies the chance of a tip
//   repMult   multiplies how far today's showing moves what people think
//
//   needs     what has to be true of the shop for this day to be drawn at all
//   weight    how often it comes up against the others, and against PLAIN

export const DAY_EVENTS = {
  rain: {
    id: 'rain',
    weight: 14,
    crowd: 1.5, patience: 1.26,
  },
  festival: {
    id: 'festival',
    weight: 14,
    crowd: 0.52,
  },
  hot: {
    id: 'hot',
    weight: 13,
    thirst: 2.8, patience: 0.84,
  },
  shortage: {
    id: 'shortage',
    weight: 12,
    off: 3, crowd: 1.3,
    needs: (d) => d.dishes.size >= 4,
  },
  rowdy: {
    id: 'rowdy',
    weight: 13,
    rowdy: 0.46,
  },
  // Not the day to have been counting on a second pair of hands.
  noshow: {
    id: 'noshow',
    weight: 12,
    staffOut: 1,
    needs: (d) => (d.staff || 0) >= 1,
  },
  // The one good day you have to earn. A shop nobody thinks much of never
  // gets written about, so this is the only event the player can make happen.
  buzz: {
    id: 'buzz',
    weight: 11,
    crowd: 0.72, patience: 1.15, tipMult: 2.4,
    needs: (d) => (d.reputation ?? 0) >= 0.62,
  },
  // A coach party, a club, a class let out early: whatever the reason, they
  // come in threes and they want the big tables. A small room fills on the
  // first one and spends the day turning singles away at the door.
  group: {
    id: 'group',
    weight: 12,
    favour: { type: 'school_group', chance: 0.5 },
  },
  // Everybody wants it in a bag. Nobody takes a seat, so the room is not the
  // thing that runs out — the pass is. The shop that bought the takeaway
  // counter has a very good day and the shop that did not has a queue.
  takeout: {
    id: 'takeout',
    weight: 11,
    crowd: 0.78, favour: { type: 'delivery_rider', chance: 0.55 },
  },
  // Somebody is in with a notebook. Today counts for more than today: whatever
  // the shop does, people hear about it twice as loudly. The one day where
  // answering a raised hand is worth more than the plate it costs.
  critic: {
    id: 'critic',
    weight: 9,
    repMult: 2.6,
    needs: (d) => (d.reputation ?? 0) >= 0.3,
  },
};

// How much of the time nothing in particular happens. Set against the weights
// above this puts something on about three days in five. It was two in five to
// begin with, and an ordinary day stopped being the shop's own baseline and
// became the gap between the days worth planning for — which is the wrong way
// round when the night before is where the planning happens. A week with four
// kinds of day in it is a week with four decisions in it.
export const PLAIN_WEIGHT = 58;

// The opening day is always ordinary: it is a lesson, and there is no night
// before it to be told about it on.
export const SETTLED_IN = 1;

// The first night the books speak, they always have something to say.
//
// The settlement screen's whole argument is that the night before is where
// the planning happens, and the store page says so out loud. A first night
// that draws an ordinary day says nothing, and the one player who most needs
// convincing to come back tomorrow is the one who has seen the screen once.
// So the second day is named, every game, and the name is drawn from the
// three days that give a reason to spend tonight's takings: more people, or
// bigger tables, or everybody wanting it in a bag.
//
// A quiet day is left out on purpose — it is a true forecast that asks for
// nothing — and so is a rowdy one, because answering a raised hand is the
// second lesson and it has usually not been taught by the end of day one.
export const FIRST_NIGHT = ['festival', 'group', 'takeout'];

export function eventOf(id) { return (id && DAY_EVENTS[id]) || null; }

// Draw tomorrow. `d` is the shop as it stands tonight, which is what decides
// which days are even possible: nobody can fail to turn up at a shop with no
// part-timers, and nobody writes about a shop nobody has heard of.
export function rollDayEvent(dayNumber, d, rand = Math.random) {
  if (dayNumber <= SETTLED_IN) return null;
  if (dayNumber === SETTLED_IN + 1) {
    return FIRST_NIGHT[Math.min(FIRST_NIGHT.length - 1,
      Math.floor(rand() * FIRST_NIGHT.length))];
  }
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
  if (e.favour) out.favour = e.favour;
  if (e.repMult) out.repMult = (d.repMult || 1) * e.repMult;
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
    // Never what the shop opened with. Those two are the board the whole cast
    // walks in for, and a van that takes them away does not shorten the menu,
    // it empties the room.
    const open2 = [...d.dishes]
      .filter((id2) => MENU[id2] && MENU[id2].unlockCost)
      .sort((a, b) => MENU[b].price - MENU[a].price);
    const picked = new Set(open2.slice(0, Math.min(e.off, open2.length)));
    if (picked.size) {
      out.dishes = new Set([...d.dishes].filter((id2) => !picked.has(id2)));
      out.soldOut = [...picked];
    }
  }
  return out;
}
