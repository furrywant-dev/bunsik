// What it takes to turn someone who ate here once into someone who eats here.
//
// The shop had no memory of a person. Everybody who came through the door was
// drawn fresh, which meant a good day and a bad day sent the same strangers
// tomorrow and nothing the owner did on the floor outlived the floor. A
// regular is the one thread the shop keeps between days, and the reason to
// care about the last plate of a dying day.
//
// The deal, in a line: look after somebody and they come back with their
// order already decided; let them walk out and they do not.

export const REGULARS = {
  // How many the shop can hold. Small on purpose. A dozen of them would be a
  // crowd of strangers again, and the point of a regular is that the face is
  // one you know.
  max: 7,

  // How well they have to have been looked after before they think about
  // coming back, as a share of their patience left when the plate landed.
  // Above a comfortable serve, below a perfect one: a shop that is merely
  // keeping up should gain somebody now and then.
  winsAt: 0.66,

  // And how likely they are to, once they are that pleased. Every satisfied
  // table rolls it, so this is not the chance of gaining somebody today: at
  // forty good tables a day it is five of them, against the three or four a
  // busy shop loses at the door and in the room. Set from the measured book
  // rather than from the look of the number — at half this the book sat at
  // two people and never grew, which reads as the shop having no regulars
  // rather than as having a few.
  winChance: 0.13,

  // How often an arrival is one of them coming back rather than a stranger,
  // per regular on the books, capped so a full book cannot crowd the street
  // out. A book of four puts a fifth of the day's arrivals in a face the
  // shop knows, which is enough to notice and not so much that the shop
  // stops being on a street.
  returnChance: 0.052,

  // What being known is worth, per visit and in total. The patience is the
  // one that matters: a regular waits, which is what lets a shop in the
  // middle of a rush leave them a moment longer than a stranger.
  patiencePerVisit: 0.06,
  patienceCap: 1.3,
  payPerVisit: 0.025,
  payCap: 1.12,

  // Visits before the badge over their head stops counting up. Past this the
  // number is noise; what it has to say is "this one knows you".
  visitsShown: 9,

  // A regular who walked out, was turned away at the door, or left without
  // paying is off the books. One strike: the whole weight of the thing is
  // that losing one costs something, and a shop that could lose the same
  // person three times would not be a shop anyone was loyal to.
  forgiving: false,
};

// A regular is remembered as the face, the order and the number of times.
// Nothing else: it has to survive being written to a save and read back by a
// build that has new dishes and new people in it.
export function makeRegular(id, party, satisfaction) {
  return {
    id,
    type: party.type.id,
    dish: party.ordered[0],
    seed: party.members[0]?.look?.seed ?? id,
    // Somebody who came in with a child comes back with one. A regular whose
    // family changed between visits is not the same person turning up again,
    // which is the only thing a regular is for.
    child: !!party.child,
    visits: 1,
    // What they thought of the place the last time. Kept so the badge can
    // show a regular who is being taken for granted before they are lost.
    last: satisfaction,
  };
}

export function patienceLift(entry) {
  return Math.min(REGULARS.patienceCap,
    1 + REGULARS.patiencePerVisit * Math.max(0, (entry.visits || 1) - 1));
}

export function payLift(entry) {
  return Math.min(REGULARS.payCap,
    1 + REGULARS.payPerVisit * Math.max(0, (entry.visits || 1) - 1));
}
