// What people complain about, and what it costs to be told.
//
// Until now a bad service was only ever a number: patience ran down, the bill
// came out smaller, and nobody ever said why. A shop where the trouble is
// invisible teaches nothing — the player cannot tell a slow kitchen from an
// uncleared pass from a dry water jug, because all three arrive as the same
// quiet shortfall at the end of the day.
//
// So each of the shop's real failings now has a face. Somebody puts their hand
// up, says what is wrong, and goes on being unhappy until it is dealt with.
//
// Dealing with it is the same gesture as everything else in this game: stand
// at their table. No button. `tend` is how long you have to stand there, which
// is time taken off the floor, and `appease` is what it costs in money on top
// — you do not talk a cold plate warm, you comp it.
//
// The numbers that matter:
//   drain      how much faster their patience runs out while it is unanswered.
//              This is what turns a complaint into a walkout if ignored.
//   calm       how much of their own patience they get back once somebody has
//              been over. This is the whole reason to walk across the room.
//              Without it, answering a complaint was worth almost nothing:
//              people put their hand up at a quarter of their patience and
//              most of them walked out before paying, so the better bill you
//              earned by going over was a bill nobody ever paid. Measured,
//              the shop that answered everybody and the shop that answered
//              nobody came out the same to within noise. Being told the food
//              is coming is what buys the shop the time to bring it.
//   unresolved what they think of the place if they pay with it still standing
//   resolved   what they think of it if somebody came over
//
// Both of those multiply satisfaction, which sets the bill, the tip, and — by
// way of the day's verdict — how many people come through the door tomorrow.
// That is the whole chain: a complaint ignored today is an empty seat next
// week.

export const COMPLAINTS = {
  // The kitchen is behind and they have been sitting there long enough to
  // notice. Nothing to comp — they just want to be told it is coming.
  slow: {
    id: 'slow',
    label: 'Where is our food?', labelKo: '음식 언제 나와요?',
    icon: 'clock', color: '#e08b00',
    drain: 1.5, tend: 1.4, appease: 0, calm: 0.38,
    unresolved: 0.62, resolved: 0.93,
  },
  // The plate stood on the pass while nobody came for it. This one is the
  // shop's own fault twice over, so it costs money as well as time.
  cold: {
    id: 'cold',
    label: 'This is stone cold.', labelKo: '다 식었는데요.',
    icon: 'cold', color: '#3d8bfd',
    drain: 1.25, tend: 1.6, appease: 1200, calm: 0.2,
    unresolved: 0.55, resolved: 0.88,
  },
  // Off the heat early because the owner stood over the cook telling him to
  // hurry. The fastest plate in the shop is the one most likely to come back.
  //
  // `unresolved` is 0.72 on purpose: that is exactly what a hurried plate
  // already cost before anybody said a word about it (economy.js RUSHED).
  // Saying it out loud must not make it cost more, or the trip into the
  // kitchen stops being a trade and becomes a mistake — measured at 0.56 it
  // turned a four second word with the chef from +22,000 a day into -10,000,
  // which would have made the one upgrade in the kitchen a trap. At 0.72 the
  // old trade is back and going over afterwards is a way to get some of it
  // back, which is what a complaint is for.
  rushed: {
    id: 'rushed',
    label: 'This is half raw.', labelKo: '덜 익었어요.',
    icon: 'flame', color: '#c22a3f',
    drain: 1.02, tend: 0.9, appease: 900, calm: 0.18,
    unresolved: 0.72, resolved: 0.94,
  },
  // The self-serve bar ran dry. Only a shop that has one can disappoint
  // anybody this way, which is the point: the jug is a promise.
  thirsty: {
    id: 'thirsty',
    label: 'No water left.', labelKo: '물이 없어요.',
    icon: 'cup', color: '#2dbd8a',
    drain: 1.15, tend: 1.0, appease: 0, calm: 0.26,
    unresolved: 0.78, resolved: 0.97,
  },
  // Somebody in the room is making it unpleasant for everybody else. There is
  // nothing to fix and nothing to comp: all you can do is go over, which is
  // exactly what it is like.
  noise: {
    id: 'noise',
    label: 'Could you say something?', labelKo: '옆자리 좀 어떻게 해주세요.',
    icon: 'noise', color: '#8a5cf0',
    drain: 1.3, tend: 2.0, appease: 0, calm: 0.32,
    unresolved: 0.7, resolved: 0.95,
  },
};

export const COMPLAINT_IDS = Object.keys(COMPLAINTS);

// When each one comes up.
//
// SLOW_AT is a share of their own patience, not a number of seconds, so a
// soldier who waits happily for half a minute and a drunk who waits for eight
// seconds both speak up at the same point in their own temper.
export const WHEN = {
  slowAt: 0.26,       // patience left, as a share, before they ask
  coldAfter: 18,      // seconds a plate may stand on the pass before it is cold
  thirstyBelow: 0.12, // self-bar level that counts as run dry
  noiseEvery: 13,     // seconds a sour table has to be in the room first
  noiseChance: 0.3,   // and then it is still only a one in three
};

// These are set where they are because a complaint has to be an event. At the
// first numbers tried — half their patience, thirteen seconds on the pass —
// a thirty pyeong shop raised forty-four of them a day while serving
// forty-three tables, which is not a shop with a problem, it is a shop where
// everybody shouts and the player learns to ignore all of it. Spending three
// quarters of your patience and only then speaking up is what makes the
// bubble mean something when it appears.

// Nobody raises two at once. A table with a complaint already standing gets no
// second one, however badly the shop then behaves: the player is being asked
// to answer one thing at one table, and a queue of grievances over one head is
// a wall of text nobody reads in the middle of a lunch rush. It also bounds
// what any one table can cost, so a run of bad luck cannot make a party
// unservable.
export function complaintOf(id) { return COMPLAINTS[id] || null; }
