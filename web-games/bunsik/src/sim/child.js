// The child who will not stay in the chair, and what you can do about it.
//
// The shop is played by walking up to things, so this is too: a child gets
// up, the room starts to notice, and you deal with it by going over and
// standing there until it sits back down. No button, like everything else.
//
// It is deliberately not a complaint. A party carries one complaint at a
// time, and a table with a child at it is exactly the table most likely to
// also have something to complain about; putting the child in that slot would
// have the two silently cancel each other out.
//
// Two things make it a decision rather than a chore. It comes back — the
// child sits down, and a while later it is up again — so it is a rhythm and
// not an errand. And the grown-up at the table is watching: going over fast
// earns an apology, leaving it until the room has already turned earns a
// sulk, and the sulk costs you their tip. What it never costs is more than
// the room gains, so a busy shop should always go and a quiet one need not.

export const CHILD = {
  // How long the child sits before it is up again. The first wait is longer:
  // a table that erupts the moment it sits down reads as broken.
  firstSit: 26,
  sitAgain: 21,
  // How long somebody has to stand there. Measured down from two seconds:
  // what the walk costs is the plate not being carried while it happens, and
  // at two seconds a busy shop lost more by going than by leaving it.
  tend: 1.1,
  // The grown-up's reading of you, by how long the child was loose.
  quick: 4,
  slow: 10,
  // And the point at which the grown-up gets up and fetches it themselves.
  //
  // Without this the child ran for the whole visit whenever nobody came, and
  // the room paid for it the whole visit: a shop that could not spare the
  // walk was taxed without limit and without an end in sight, which measured
  // as a flat loss rather than as a choice. Bounded here, the price of not
  // going is a known one — a dozen seconds of a slower room, and a grown-up
  // who leaves nothing and does not come back.
  givesUp: 14,
  // What settling it gives the rest of the room: seconds of patience handed
  // back to every other table that is waiting on you.
  //
  // Measured rather than guessed. At three seconds the walk never paid for
  // itself outside a middling shop, which made the whole thing advice nobody
  // should take; at six it pays in a full room and still does not in a quiet
  // one, which is the shape that was wanted — a busy shop should go, a shop
  // with two tables in it has better things to do.
  reliefFor: 6,
  // And the grown-up's own patience, for having been seen to.
  calm: 0.12,
};

// The child's own state, carried on the party as `p.child`.
// How likely a child is to come in at all, by how much room there is to put
// one in.
//
// Measured, not chosen. Going over costs the same walk whatever the shop,
// but what it buys scales with the number of tables there are to hand the
// patience back to: a one-table shop gets the bill and almost none of the
// benefit, and children cost it a fifth of its profit even when every one of
// them was seen to, against nothing at all in a full-size room. Rather than
// thin them out everywhere and lose the rhythm where it works, the first
// shop simply sees fewer of them — which is also how a cramped shop with one
// table in it reads.
export function childRateFor(tables) {
  return tables <= 1 ? 0.5 : 1;
}

export function makeChild() {
  return { loose: false, t: 0, tend: 0, next: CHILD.firstSit, bouts: 0, mood: null };
}

export function hasChild(p) { return !!p.child; }

// Up and running: the only state in which the room suffers for it and the
// only one in which standing there does anything.
export function loose(p) { return !!p.child && p.child.loose; }

// States in which a child is at a table and could get out of its chair. Not
// while the party is walking in, and not while it is walking out: a child
// bolting for the door on the way out is not something anybody can fix.
const SETTLED_STATES = new Set(['awaiting_order', 'waiting', 'eating', 'billing']);

export function updateChild(p, dt) {
  const c = p.child;
  if (!c) return;
  if (!SETTLED_STATES.has(p.state)) {
    c.loose = false;
    return;
  }
  if (c.loose) {
    c.t += dt;
    if (c.t >= CHILD.givesUp) {
      // Fetched by the grown-up, who is not pleased about having had to.
      c.loose = false;
      c.next = CHILD.sitAgain;
      c.mood = 'cross';
      c.settledAt = c.t;
      // Said as loudly as a settling is said. A tip that goes quietly is a
      // tip the player never learns they had.
      c.cheer = 1.6;
      p.pop = 1;
    }
    return;
  }
  c.next -= dt;
  if (c.next <= 0) {
    c.loose = true;
    c.t = 0;
    c.tend = 0;
    c.bouts += 1;
    p.pop = 1;
  }
}

// Standing over the child. Returns the grown-up's reading of you on the tick
// it sits down — 'sorry', 'cross' or null for neither — and false on every
// other tick, so the caller can make a noise about it exactly once.
export function tendChild(p, dt) {
  if (!loose(p)) return false;
  const c = p.child;
  c.tend += dt;
  if (c.tend < CHILD.tend) return false;
  c.loose = false;
  c.next = CHILD.sitAgain;
  c.mood = c.t <= CHILD.quick ? 'sorry' : c.t >= CHILD.slow ? 'cross' : null;
  c.settledAt = c.t;
  c.cheer = 1.2;
  p.patience = Math.min(p.type.patience, p.patience + p.type.patience * CHILD.calm);
  p.flash = 0.8;
  p.pop = 1;
  return c.mood || 'ok';
}

// A grown-up who was left to it long enough to take it personally. Their tip
// goes, and they do not come back as a regular — they are not angry enough to
// walk out, and that is the point: the cost is small, certain, and entirely
// yours.
export function sulking(p) {
  return !!p.child && p.child.mood === 'cross';
}
