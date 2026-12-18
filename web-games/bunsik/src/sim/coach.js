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
import { needsOrderTaken, needsCollecting, nextWantedDish } from './customer.js';
import { cooking, BESIDE } from './kitchen.js';
import { currentRoom } from './layout.js';

export function coaching(game) {
  return game.wallet.served < 1 && game.day.phase === 'service';
}

// The party that ordered this dish and is still waiting for it.
function waitingFor(game, dishId) {
  return game.parties.find((p) => !p.gone && nextWantedDish(p) === dishId) || null;
}

function stationFor(game, dishId) {
  return game.kitchen.stations.find((s) => s.id === MENU[dishId].station) || null;
}

function binFor(game, dishId) {
  return game.kitchen.bins.find((b) => b.dish === dishId) || null;
}

// Is this dish already on its way — queued at a stove, or cooked and waiting?
function underway(game, dishId) {
  return game.kitchen.stations.some(
    (s) => s.queue.includes(dishId) || s.output.some((o) => o.dish === dishId),
  );
}

// At a bin or a stove you stand on the floor in front of the counter, not on
// the counter and not inside the cabinet under it.
function workLine() {
  return currentRoom().workLine;
}

// The one customer the first lesson is about. Everything the shop teaches is
// taught on them, so the line at the bottom and the ring on the floor stay on
// one story instead of jumping to whatever else is on the stove.
function practiceParty(game) {
  return game.parties.find((p) => !p.gone && p.state !== 'leaving')
    || game.parties.find((p) => !p.gone)
    || null;
}

// Where this dish is in the kitchen: cooking, queued, or already cooked.
function stationHolding(game, dishId) {
  const done = game.kitchen.stations.find((s) => s.output.some((o) => o.dish === dishId));
  if (done) return { st: done, ready: true };
  const on = game.kitchen.stations.find((s) => s.queue.includes(dishId));
  return on ? { st: on, ready: false } : null;
}

// The lesson, told as that one customer's own story. It only ever moves
// forward: a player who cooked three plates before anybody sat down is not
// sent back to the stove after serving, because this asks what the customer
// still needs, never what is left lying in the kitchen.
function practiceStep(game, p, carry) {
  if (carry && carry.kind === 'dish' && nextWantedDish(p) === carry.dishId) {
    return { key: 'serve', dish: MENU[carry.dishId], x: p.x, y: p.y };
  }

  // Taking an order comes before anything else that can be done with full
  // hands: somebody is sitting there running out of patience.
  if (needsOrderTaken(p)) return { key: 'order', x: p.x, y: p.y };
  if (needsCollecting(p)) return { key: 'pay', x: p.x, y: p.y };

  if (carry && carry.kind === 'dish') {
    return { key: 'serveNobody', dish: MENU[carry.dishId] };
  }

  if (carry && carry.kind === 'ingredient') {
    const dishId = game.kitchen.bins.find((b) => b.ingredient === carry.id)?.dish;
    const st = dishId && stationFor(game, dishId);
    return st ? { key: 'cook', x: st.x - BESIDE, y: workLine() } : { key: 'cook' };
  }

  const dishId = nextWantedDish(p);
  if (!dishId) {
    if (p.state === 'eating') return { key: 'eating', x: p.x, y: p.y };
    return { key: 'settling' };
  }

  const at = stationHolding(game, dishId);
  if (at && at.ready) return { key: 'take', x: at.st.x - BESIDE, y: workLine() };
  if (at) {
    const key = at.st.tended === false ? 'tend' : 'cooking';
    return { key, x: at.st.x - BESIDE, y: workLine() };
  }

  const bin = binFor(game, dishId);
  if (bin) return { key: 'fetch', dish: MENU[dishId], x: bin.x, y: workLine() };
  return { key: 'settling' };
}

export function nextStep(game) {
  const pl = game.player;

  const carry = pl.carry;

  // Still teaching, and somebody is in: the whole lesson is about them.
  if (coaching(game)) {
    const p = practiceParty(game);
    if (p) return practiceStep(game, p, carry);
  }

  // A plate somebody is waiting for goes to them before anything else.
  if (carry && carry.kind === 'dish') {
    const p = waitingFor(game, carry.dishId);
    if (p) return { key: 'serve', dish: MENU[carry.dishId], x: p.x, y: p.y };
  }

  // An ingredient in your hands only goes one place.
  if (carry && carry.kind === 'ingredient') {
    const dishId = game.kitchen.bins.find((b) => b.ingredient === carry.id)?.dish;
    const st = dishId && stationFor(game, dishId);
    return st ? { key: 'cook', x: st.x - BESIDE, y: workLine() } : { key: 'cook' };
  }

  // Taking an order is the one thing you can do with your hands full, and it
  // comes before the kitchen: somebody is sitting there running out of
  // patience while you cook.
  const order = game.parties.find((p) => !p.gone && needsOrderTaken(p));
  if (order) return { key: 'order', x: order.x, y: order.y };

  if (!carry) {
    const bill = game.parties.find((p) => !p.gone && needsCollecting(p));
    if (bill) return { key: 'pay', x: bill.x, y: bill.y };

    // A stove with something ready on it that somebody is waiting for.
    for (const st of game.kitchen.stations) {
      if (st.output.some((o) => waitingFor(game, o.dish))) {
        return { key: 'take', x: st.x - BESIDE, y: workLine() };
      }
    }
  }

  // A stove left to itself. A griddle does nothing at all unattended, so
  // standing at one beats walking off to fetch the next thing.
  for (const st of game.kitchen.stations) {
    if (cooking(st) && st.tended === false) {
      return { key: 'tend', x: st.x - BESIDE, y: workLine() };
    }
  }

  // Nothing on, and somebody waiting for a dish: go and get what it is made of.
  if (!carry) {
    for (const p of game.parties) {
      if (p.gone) continue;
      const dishId = nextWantedDish(p);
      if (!dishId || underway(game, dishId)) continue;
      const bin = binFor(game, dishId);
      if (bin) return { key: 'fetch', dish: MENU[dishId], x: bin.x, y: workLine() };
    }
  }

  if (carry && carry.kind === 'dish') {
    return { key: 'serveNobody', dish: MENU[carry.dishId] };
  }
  // Somebody is in, but still crossing the floor to a seat. Saying the shop is
  // empty while a group walks past you reads as a game that is not watching.
  if (game.parties.some((p) => !p.gone)) return { key: 'settling' };
  return { key: 'wait' };
}
