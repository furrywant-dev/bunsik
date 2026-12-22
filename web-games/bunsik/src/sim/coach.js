// The first run through the shop, one step at a time.
//
// Everything in this game happens by standing next to it. There is no button
// to press, which is quick to play and impossible to guess: the person who
// commissioned the game could not work out how to cook. So until somebody has
// served one customer, the game says what to do next and rings the place to do
// it. After that it says nothing, and a save that has ever served anybody
// never sees it again.
//
// This only reads the world. Nothing here changes it, and nothing in the rest
// of the game depends on it, so the shop plays exactly the same with the line
// showing or not.

import { MENU } from '../data/menu.js';
import { needsOrderTaken, needsCollecting, needsSoothing, nextWantedDish } from './customer.js';
import { onShelf } from './kitchen.js';
import { PASS, shelfSpot } from './layout.js';

export function coaching(game) {
  return game.wallet.served < 1 && game.day.phase === 'service';
}

// The second lesson, and the only other one: a table with its hand up.
//
// It needs teaching more than anything else in the shop. The first day raises
// about eight of them, every one of them a drawn bubble over somebody's head
// that does nothing if it is ignored, and nowhere does the game say that
// walking over is what answers it. The first lesson cannot carry it either -
// that one is finished by the first bill, and a hand usually goes up later.
//
// So it waits for its own moment and then stops for good: once this save has
// settled one complaint it is never shown again, exactly like the first.
export function soothingLesson(game) {
  return game.day.phase === 'service'
    && !coaching(game)
    && (game.wallet.soothed || 0) < 1
    && !!raisedHand(game);
}

// The table that has been waiting longest with its hand up: the one a person
// would walk to, and the one most likely to leave if nobody does.
function raisedHand(game) {
  let worst = null;
  for (const p of game.parties) {
    if (p.gone || !needsSoothing(p)) continue;
    if (!worst || p.complaint.t > worst.complaint.t) worst = p;
  }
  return worst;
}

// The party that ordered this dish and is still waiting for it.
function waitingFor(game, dishId) {
  return game.parties.find((p) => !p.gone && nextWantedDish(p) === dishId) || null;
}

// Where somebody stands to take a plate off the hatch. With a dish named, the
// spot in front of that plate's own place on the sill, so the ring on the
// floor lands under the plate the line is talking about: six plates stand
// three quarters of a metre apart and a ring in the middle points at nothing.
function atPass(game, dishId) {
  if (game && dishId) {
    const of = game.kitchen.shelf.length;
    const i = game.kitchen.shelf.findIndex((pl) => pl.dish === dishId);
    if (i >= 0) return { x: Math.round(shelfSpot(i, of).x), y: PASS.stand.y };
  }
  return { x: PASS.stand.x, y: PASS.stand.y };
}

// Is this dish on the heat behind the wall?
function onTheHeat(game, dishId) {
  return game.kitchen.hobs.some((j) => j.dish === dishId)
    || game.kitchen.orders.includes(dishId);
}

// The one customer the first lesson is about. Everything the shop teaches is
// taught on them, so the line at the bottom and the ring on the floor stay on
// one story instead of jumping to whatever else is on the hatch.
function practiceParty(game) {
  return game.parties.find((p) => !p.gone && p.state !== 'leaving')
    || game.parties.find((p) => !p.gone)
    || null;
}

// The lesson, told as that one customer's own story. It only ever moves
// forward: it asks what the customer still needs, never what is left lying
// about the shop.
function practiceStep(game, p, carry) {
  if (carry && nextWantedDish(p) === carry.dishId) {
    return { key: 'serve', dish: MENU[carry.dishId], x: p.x, y: p.y };
  }

  // Taking an order comes before anything else that can be done with full
  // hands: somebody is sitting there running out of patience.
  if (needsOrderTaken(p)) return { key: 'order', x: p.x, y: p.y };
  if (needsCollecting(p)) return { key: 'pay', x: p.x, y: p.y };

  if (carry) return { key: 'serveNobody', dish: MENU[carry.dishId] };

  const dishId = nextWantedDish(p);
  if (!dishId) {
    if (p.state === 'eating') return { key: 'eating', x: p.x, y: p.y };
    return { key: 'settling' };
  }

  if (onShelf(game.kitchen, dishId)) {
    return { key: 'take', dish: MENU[dishId], ...atPass(game, dishId) };
  }
  if (onTheHeat(game, dishId)) {
    return { key: 'cooking', ...atPass() };
  }
  return { key: 'ordered', dish: MENU[dishId] };
}

// The third lesson, and the last: the door behind the hatch.
//
// It is the most particular thing in the game and nothing ever mentioned it.
// Teaching it is not a matter of saying it early, because going round the
// back is a losing move most of the time, and a lesson that teaches a losing
// move is worse than no lesson. test/kitchen-trip.mjs says when it pays, and
// this waits for exactly that:
//
//   somebody is minding the floor      - a shop with no hire loses the room
//   there is somebody worth pushing    - see below
//   the kitchen has not been bought    - paying for cooks buys the same thing
//   there is nothing else to do        - empty hands, empty sill, no hand up
//   the kitchen is behind              - otherwise there is nothing to push
//
// The second of those is the ten pyeong shop. Its kitchen is the head cook on
// his own, and he is the one with `rush` at 1: lean on him and what comes out
// goes out half done, so the trip loses money there however short it is —
// measured at 2,608 a day behind never going in, with the push already raised
// to where it pays everywhere else. A lesson that teaches a losing move is
// worse than no lesson, and this one was teaching one to the commonest shop
// in the game, since the quick start opens a ten pyeong and the first thing
// anybody buys is a part-timer. From twenty pyeong the shop comes with a prep
// hand and a kitchen hand, and the trip pays.
//
// And once this save has been through, never again.
const KITCHEN_BEHIND = 2;

export function kitchenLesson(game) {
  if (game.day.phase !== 'service') return false;
  if (coaching(game) || soothingLesson(game)) return false;
  if ((game.wallet.wentIn || 0) >= 1) return false;
  const d = game.derived;
  if (!d || !d.staff) return false;
  if (!d.kitchenCrew || d.kitchenCrew.length < 2) return false;
  if (d.kitchenHired && d.kitchenHired.length) return false;
  if (game.player.carry || game.kitchen.shelf.length) return false;
  if (game.parties.some((p) => !p.gone && (needsSoothing(p) || needsOrderTaken(p)
    || needsCollecting(p)))) return false;
  return game.kitchen.orders.length + game.kitchen.hobs.length >= KITCHEN_BEHIND;
}

// What the second lesson says, and which table it points at. Named after what
// they are unhappy about, because that is what tells the player whether to
// walk over or go and fix the thing itself.
export function soothingStep(game) {
  const p = raisedHand(game);
  if (!p) return null;
  return { key: 'soothe', what: p.complaint.id, x: p.x, y: p.y };
}

export function nextStep(game) {
  const carry = game.player.carry;

  // Still teaching, and somebody is in: the whole lesson is about them.
  if (coaching(game)) {
    const p = practiceParty(game);
    if (p) return practiceStep(game, p, carry);
  }

  // A plate somebody is waiting for goes to them before anything else.
  if (carry) {
    const p = waitingFor(game, carry.dishId);
    if (p) return { key: 'serve', dish: MENU[carry.dishId], x: p.x, y: p.y };
  }

  // Taking an order is the one thing you can do with your hands full, and it
  // comes before the hatch: somebody is sitting there running out of patience
  // while you fetch.
  const order = game.parties.find((p) => !p.gone && needsOrderTaken(p));
  if (order) return { key: 'order', x: order.x, y: order.y };

  if (!carry) {
    const bill = game.parties.find((p) => !p.gone && needsCollecting(p));
    if (bill) return { key: 'pay', x: bill.x, y: bill.y };

    // A plate standing on the hatch that somebody is waiting for. It blocks
    // the pass while it stands there, so it comes before anything else.
    const up = game.kitchen.shelf.find((pl) => waitingFor(game, pl.dish));
    if (up) return { key: 'take', dish: MENU[up.dish], ...atPass(game, up.dish) };
  }

  if (carry) return { key: 'serveNobody', dish: MENU[carry.dishId] };

  // Somebody has ordered and the kitchen is still on it.
  for (const p of game.parties) {
    if (p.gone) continue;
    const dishId = nextWantedDish(p);
    if (dishId) return { key: 'cooking', ...atPass() };
  }

  // Somebody is in, but still crossing the floor to a seat. Saying the shop is
  // empty while a group walks past you reads as a game that is not watching.
  if (game.parties.some((p) => !p.gone)) return { key: 'settling' };
  return { key: 'wait' };
}
