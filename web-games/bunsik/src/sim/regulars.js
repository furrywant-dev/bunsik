// The shop's memory of people.
//
// Kept as its own small book rather than on the day or in the wallet, because
// it is the one thing that outlives both: the day is cleared every night and
// the wallet is money. The simulation holds the book and never asks where it
// came from, so the headless checks can hand it an empty one and a save can
// hand it last week's.

import { CUSTOMER_TYPES, canServe } from '../data/customers.js';
import { REGULARS, makeRegular } from '../data/regulars.js';
import { sulking } from './child.js';

// `rand` is the book's own stream of chance, kept apart from the one the
// floor draws on. Whether this arrival is somebody coming back is a question
// about the book, not about the street, and drawing it from the shop's own
// stream meant that turning the book off changed every tip and every
// customer after it — which made the two tables unmeasurable against each
// other, since they were no longer the same fortnight.
export function createRegulars(list = [], rand = null) {
  return {
    rand,
    list,
    // What happened to the book today, for the books tonight. Cleared when
    // the shutters go up, not when they come down: a settlement screen that
    // has already forgotten what it is reporting reports nothing.
    gained: [],
    lost: [],
    nextId: list.reduce((n, r) => Math.max(n, (r.id || 0) + 1), 1),
  };
}

export function startDayRegulars(book) {
  if (!book) return;
  book.gained = [];
  book.lost = [];
}

// Who is due back. Drawn against the whole book rather than per head, so a
// shop with seven regulars does not roll seven dice at every arrival; and
// only people whose order the kitchen can still turn out, because a regular
// who walks in for a dish that has been taken off the menu is a stranger
// having a bad time.
export function dueBack(book, rand, d, parties = []) {
  if (!book || !book.list.length) return null;
  const here = new Set(parties.filter((p) => !p.gone && p.regular).map((p) => p.regular.id));
  const out = book.list.filter((r) => {
    if (here.has(r.id)) return false;
    const type = CUSTOMER_TYPES[r.type];
    return type && canServe(type, d) && d.dishes.has(r.dish);
  });
  if (!out.length) return null;
  const roll = book.rand || rand;
  if (roll() >= Math.min(0.6, REGULARS.returnChance * out.length)) return null;
  return out[Math.floor(roll() * out.length)];
}

// Somebody left happy enough to think about coming back. Returns the entry if
// the book gained one, so whoever called can say so on the floor.
export function remember(book, party, satisfaction, rand = Math.random) {
  if (!book) return null;
  // Somebody who had to see to their own child does not become a regular.
  // They are not angry enough to walk out — they simply do not think of this
  // as their place, which is a slower and more deserved loss than a walkout.
  if (sulking(party)) return null;
  if (party.regular) {
    // Already one of them. The visit counts, and what they thought of it is
    // kept so the floor can show a regular who is being taken for granted.
    const entry = book.list.find((r) => r.id === party.regular.id);
    if (entry) {
      entry.visits += 1;
      entry.last = satisfaction;
      // And what they came in for this time, which is usually the usual.
      entry.dish = party.ordered[0] || entry.dish;
    }
    return null;
  }
  if (book.list.length >= REGULARS.max) return null;
  if (satisfaction < REGULARS.winsAt) return null;
  if ((book.rand || rand)() >= REGULARS.winChance) return null;
  const entry = makeRegular(book.nextId++, party, satisfaction);
  book.list.push(entry);
  book.gained.push(entry);
  return entry;
}

// Walked out, turned away at the door, or left without paying. Any of the
// three and they are off the books: the whole weight of a regular is that
// there is something to lose.
export function forget(book, party) {
  if (!book || !party || !party.regular) return null;
  const at = book.list.findIndex((r) => r.id === party.regular.id);
  if (at < 0) return null;
  const [entry] = book.list.splice(at, 1);
  book.lost.push(entry);
  return entry;
}

// The one at the door who never got in. There is no party for them, only the
// entry that was going to be one.
//
// This is not the same loss as a walkout and must not cost the same. A busy
// shop turns a dozen or more people away in a day, and at one strike the book
// emptied every night however well the room was run — which taught the one
// lesson a shop cannot act on, since the seats were full either way. It costs
// a visit instead: somebody who has been in nine times forgives a full house,
// somebody who came once does not come again. What a long friendship buys is
// room to have a bad day.
export function snub(book, entry) {
  if (!book || !entry) return null;
  const at = book.list.findIndex((r) => r.id === entry.id);
  if (at < 0) return null;
  const them = book.list[at];
  them.visits -= 1;
  if (them.visits > 0) return null;
  book.list.splice(at, 1);
  book.lost.push(them);
  return them;
}
