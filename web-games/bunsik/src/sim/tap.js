// Where a tap sends the cook.
//
// Everything in this shop happens by standing next to it, so a tap does not
// need to say what to do: it only needs to say where to stand, and the thing
// that is there happens by itself when the cook arrives. Tapping a customer
// puts the cook in front of them, tapping the hatch puts the cook at the floor
// in front of it, and tapping the floor is just a walk.
//
// This lives on its own rather than in the game loop so a test can ask it
// where a tap lands without starting a shop. What the picture shows and what
// a tap does have come apart here before — the plates were drawn along the
// counter while the tap still only knew about the hatch — and that is the kind
// of thing nobody notices until somebody taps the sixth plate and watches the
// cook walk to the middle and stand there.

import { PASS, DOOR } from './layout.js';

export const STAND_AT_SEAT = 54;

// How far outside the sill a tap still counts as a tap on the sill, and how
// close somebody has to be tapped for them to outrank it.
const SILL_SLACK = 24;
const ON_SOMEBODY = 44;
// A tap this near the middle of the hole is a tap on the hole, and goes to
// the one spot the way into the kitchen reads from. It is a fixed span and
// not half the hatch: the letterbox hatch is wide enough to hold four of the
// six plates, and snapping all four to the middle meant tapping the second
// plate walked him to the middle and handed him the third.
const ON_THE_HOLE = 30;

export function nearestParty(parties, x, y, radius) {
  let best = null;
  let bestD = radius;
  for (const p of parties) {
    if (p.gone) continue;
    for (const m of p.members) {
      const d = Math.hypot(p.x + m.ox - x, p.y + m.oy - y);
      if (d < bestD) { bestD = d; best = p; }
    }
  }
  return best;
}

// Is this tap on the hatch: the window, the sill, or a plate standing on it?
export function onPass(x, y) {
  return x > PASS.sillFrom - SILL_SLACK && x < PASS.sillTo + SILL_SLACK
    && y > PASS.y && y < PASS.shelfY + 40;
}

// Is this tap on the staff door at the left end of the wall: the doorway
// itself, or the floor in front of it?
export function onKitchenDoor(x, y) {
  return Math.abs(x - DOOR.stand.x) < DOOR.w / 2 + 14
    && y > DOOR.y - 30 && y < DOOR.stand.y + 44;
}

export function goalFor(parties, x, y) {
  // The way into the kitchen, and the only thing that arms it. A tap at the
  // far end of the counter is a tap on a plate; this is a tap on a door.
  if (onKitchenDoor(x, y) && !nearestParty(parties, x, y, ON_SOMEBODY)) {
    return { x: DOOR.stand.x, y: DOOR.stand.y, hatch: true };
  }
  if (onPass(x, y)) {
    // The sill runs well wider than the hole, so the tap follows the sill and
    // stops in front of whatever was tapped.
    const stand = Math.min(PASS.sillTo, Math.max(PASS.sillFrom, x));
    // Inside the hole itself he stands dead centre, because that is the spot
    // the way into the kitchen reads from.
    const at = Math.abs(stand - PASS.x) < ON_THE_HOLE ? PASS.x : stand;
    // Somebody tapped squarely outranks it, so a tap on a customer who has
    // wandered in front of the pass still goes to them. Their speech bubble
    // sits over their head, well inside this, and is theirs too.
    // hatch: this tap was aimed at the hole, not at a plate beside it. The way
    // into the kitchen reads that, so a cook who drifts to the middle of the
    // pass, or is left standing there by a pickup, is not taken through the
    // wall for standing still. Going round the back is a thing you ask for.
    if (!nearestParty(parties, x, y, ON_SOMEBODY)) {
      return { x: at, y: PASS.stand.y };
    }
  }
  const p = nearestParty(parties, x, y, 64);
  if (p) return { x: p.x, y: p.y + STAND_AT_SEAT };
  return { x, y };
}
