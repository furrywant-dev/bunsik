// A party is one arriving unit: a single person, a couple, a group of kids.
//
// The route through the shop depends on how the owner has chosen to run it:
//
//   order in person   walk in -> sit -> wait for someone to take the order
//   order by kiosk    walk in -> queue at the screen -> sit -> wait for food
//   pay in person     eat -> hold the table until somebody takes the money
//   pay by kiosk      eat -> pay on the way out

import { CUSTOMER_TYPES, rollCustomerType, canServe } from '../data/customers.js';
import { MENU } from '../data/menu.js';
import { makeLook } from '../render/character.js';
import { ENTRANCE, EXIT, TAKEAWAY, KIOSK, KIOSK_STAND, claimSeats, seatPos, seatKind } from './layout.js';
import {
  roomPressureFor, settleBill, registerWalkout, registerUnpaid,
} from './economy.js';
import { noteServed } from './day.js';
import { FULL_SHOP } from './kitchen.js';
import { selfBarCalm } from './selfbar.js';
import { cue } from './cues.js';

let nextSeed = 1;

// Seconds spent at the self-order screen. Some people are faster at it than
// they would be with a person; some are much, much slower.
export function kioskTimeFor(type) {
  return Math.max(0.4, 2.6 + 3.4 * (type.kioskTrouble || 0));
}

export function createParty(type, rand = Math.random, d = FULL_SHOP) {
  const size = type.groupSize || 1;
  const members = [];
  for (let i = 0; i < size; i++) {
    const seed = nextSeed++;
    members.push({
      look: makeLook(seed, (type.looks && type.looks[i]) || type.look || {}),
      walkT: Math.random() * 6,
      baseOx: i * 30, baseOy: 0, moving: false, turn: undefined,
      ox: i * 30, oy: 0,
    });
  }

  const available = type.wants.filter((dish) => d.dishes.has(dish));
  const choices = available.length ? available : type.wants;
  const ordered = [];
  for (let i = 0; i < (type.orderCount || 1); i++) {
    ordered.push(choices[Math.floor(rand() * choices.length)]);
  }

  return {
    type,
    members,
    ordered,
    servedCount: 0,
    seatKeys: [],
    x: ENTRANCE.x,
    y: ENTRANCE.y,
    tx: ENTRANCE.x,
    ty: ENTRANCE.y,
    facing: -1,
    facingVis: -1,     // catches up to `facing`, so turning round is not a snap
    pop: 0,            // a short reaction: food arriving, a bill paid, giving up
    moving: false,
    state: 'entering',
    patience: type.patience,
    timer: 0,
    billTimer: 0,
    gone: false,
    angry: false,
    payout: null,
    servedByRobot: false,
    flash: 0,
  };
}

export function spawnInto(parties, occupancy, rand = Math.random, forcedType = null, d = FULL_SHOP) {
  const type = forcedType || rollCustomerType(rand, (t) => canServe(t, d));
  if (!type) return null;
  const party = createParty(type, rand, d);

  if (type.takeaway) {
    party.tx = TAKEAWAY.x;
    party.ty = TAKEAWAY.y + 46;
  } else {
    const keys = claimSeats(occupancy, type.groupSize || 1, d.tableCount);
    if (!keys) return null;
    keys.forEach((k) => occupancy.add(k));
    party.seatKeys = keys;

    // With a kiosk they order before they sit down.
    if (!d.orderMode?.needsVisit) {
      party.state = 'to_kiosk';
      party.tx = KIOSK_STAND.x;
      party.ty = KIOSK_STAND.y;
    } else {
      const first = seatPos(keys[0]);
      party.tx = first.x;
      party.ty = first.y;
    }
  }
  parties.push(party);

  const with_ = type.relations?.arrivesWith;
  if (with_ && CUSTOMER_TYPES[with_]) return { party, companion: CUSTOMER_TYPES[with_] };
  return { party, companion: null };
}

function moveToward(p, dt) {
  const dx = p.tx - p.x;
  const dy = p.ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) { p.moving = false; return true; }
  const step = Math.min(dist, p.type.speed * dt);
  p.x += (dx / dist) * step;
  p.y += (dy / dist) * step;
  p.facing = dx < -0.5 ? -1 : dx > 0.5 ? 1 : p.facing;
  p.moving = true;
  return false;
}

function layoutMembers(p) {
  if (p.seatKeys.length) {
    p.seatKeys.forEach((key, i) => {
      const s = seatPos(key);
      p.members[i].baseOx = s.x - p.x;
      p.members[i].baseOy = s.y - p.y;
      p.members[i].seatKind = seatKind(key);
    });
  } else {
    p.members.forEach((m, i) => { m.baseOx = i * 34; m.baseOy = 0; });
  }
}

// Where each member actually stands this frame. Most people stand where they
// were put; a restless child never does, which is the whole point of them.
const ROAMING = new Set(['awaiting_order', 'waiting', 'eating', 'billing']);

function placeMembers(p) {
  const roams = p.type.restless && ROAMING.has(p.state);
  for (const m of p.members) {
    if (roams) {
      m.ox = m.baseOx + Math.sin(m.walkT * 2.3) * 32;
      m.oy = m.baseOy + Math.cos(m.walkT * 1.8) * 14;
      m.moving = true;
      m.turn = Math.cos(m.walkT * 2.3) >= 0 ? 1 : -1;
    } else {
      m.ox = m.baseOx;
      m.oy = m.baseOy;
      m.moving = p.moving;
      m.turn = undefined;
    }
  }
}

function headForSeat(p) {
  const first = seatPos(p.seatKeys[0]);
  p.tx = first.x;
  p.ty = first.y;
}

function leave(p, occupancy, angry) {
  p.angry = !!angry;
  if (angry) p.pop = 1;
  p.state = 'leaving';
  for (const k of p.seatKeys) occupancy.delete(k);
  p.seatKeys = [];
  p.members.forEach((m, i) => { m.baseOx = i * 30; m.baseOy = 0; });
  p.tx = EXIT.x;
  p.ty = EXIT.y;
}

// Patience is for waiting, not for walking.
//
// Nobody gets cross crossing the room to their own seat, and charging them
// for it made the far seats — the bar along the wall especially — a death
// sentence for anyone who sat there. It also kept the comparison between
// ordering in person and ordering at a screen honest in the wrong way: both
// walks are now free, and the screen is judged purely on the time people
// spend fumbling at it, which is the thing that actually differs.
function drain(p, dt, world, mult = 1) {
  // Nobody runs out of patience during the practice opening. Being taught how
  // to cook while the first person you ever served gets up and walks out
  // teaches one thing, and it is not how to cook.
  if (world.practice) return false;
  // A stocked self-serve bar buys this off for everybody sitting down. Not
  // for somebody still stuck at the kiosk by the door, who cannot reach it.
  const calm = p.state === 'at_kiosk' ? 1 : selfBarCalm(world);
  p.patience -= dt * roomPressureFor(p, world.parties) * mult * calm;
  if (p.patience <= 0) {
    cue(world, 'walkout');
    registerWalkout(world.wallet);
    leave(p, world.occupancy, true);
    return true;
  }
  return false;
}

export function updateParty(p, dt, world) {
  if (p.gone) return;
  const d = world.derived || FULL_SHOP;
  p.flash = Math.max(0, p.flash - dt);
  p.pop = Math.max(0, p.pop - dt * 3.4);
  // The clock runs whether or not they are walking, so people standing still
  // still breathe, and nobody starts a stride from the same foot.
  for (const m of p.members) m.walkT += dt;
  p.facingVis += (p.facing - p.facingVis) * Math.min(1, dt * 14);

  switch (p.state) {
    case 'to_kiosk': {
      if (moveToward(p, dt)) {
        p.state = 'at_kiosk';
        p.timer = kioskTimeFor(p.type);
      }
      break;
    }
    case 'at_kiosk': {
      // Standing in front of a screen is still standing and waiting.
      if (drain(p, dt, world, 1.15)) break;
      p.timer -= dt;
      if (p.timer <= 0) {
        p.state = 'to_seat';
        headForSeat(p);
      }
      break;
    }
    case 'to_seat': {
      if (moveToward(p, dt)) {
        layoutMembers(p);
        p.state = 'waiting';
      }
      break;
    }
    case 'entering': {
      if (moveToward(p, dt)) {
        layoutMembers(p);
        p.state = d.orderMode?.needsVisit ? 'awaiting_order' : 'waiting';
      }
      break;
    }
    case 'awaiting_order': {
      drain(p, dt, world);
      break;
    }
    case 'waiting': {
      drain(p, dt, world);
      break;
    }
    case 'eating': {
      p.timer -= dt;
      if (p.timer <= 0) {
        if (d.payMode?.needsVisit) {
          p.state = 'billing';
          p.billTimer = d.payMode.unpaidAfter;
        } else {
          p.payout = settleBill(world.wallet, p, world.parties, d);
          noteServed(world.day, p.payout.satisfaction);
          cue(world, 'coin');
          p.flash = 1.4;
          leave(p, world.occupancy, false);
        }
      }
      break;
    }
    case 'billing': {
      // They are done and holding the table until somebody takes the money.
      p.billTimer -= dt;
      if (p.billTimer <= 0) {
        cue(world, 'unpaid');
        registerUnpaid(world.wallet);
        leave(p, world.occupancy, true);
      }
      break;
    }
    case 'leaving': {
      layoutMembers(p);
      if (moveToward(p, dt)) p.gone = true;
      break;
    }
  }

  placeMembers(p);
}

// --- things the owner, a part-timer or a robot can do to a party ----------

export function needsOrderTaken(p) { return p.state === 'awaiting_order'; }
export function needsCollecting(p) { return p.state === 'billing'; }

export function tryTakeOrder(p) {
  if (p.state !== 'awaiting_order') return false;
  p.state = 'waiting';
  p.flash = 0.5;
  return true;
}

export function tryCollect(p, world) {
  if (p.state !== 'billing') return false;
  const d = world.derived || FULL_SHOP;
  p.payout = settleBill(world.wallet, p, world.parties, d);
  noteServed(world.day, p.payout.satisfaction);
  p.flash = 1.4;
  leave(p, world.occupancy, false);
  return true;
}

export function nextWantedDish(p) {
  if (p.state !== 'waiting') return null;
  return p.ordered[p.servedCount] || null;
}

export function tryServe(p, dishId, byRobot = false, rushed = false) {
  if (p.state !== 'waiting') return false;
  if (p.ordered[p.servedCount] !== dishId) return false;
  p.servedCount += 1;
  p.flash = 0.8;
  p.pop = 1;
  if (byRobot) p.servedByRobot = true;
  // One hurried plate is enough to colour the whole table's opinion of the
  // place, which is roughly how it works.
  if (rushed) p.servedRushed = true;
  if (p.servedCount >= p.ordered.length) {
    p.state = 'eating';
    p.timer = p.type.eatTime || 3;
  }
  return true;
}

// Is there anybody in the shop this plate is still for? A plate nobody is
// waiting on is dead weight; a plate somebody is waiting on must stay in the
// carrier's hands, however far from them they happen to be standing.
export function anyoneWants(parties, dishId) {
  for (const p of parties) {
    if (p.gone || p.state !== 'waiting') continue;
    if (p.ordered[p.servedCount] === dishId) return true;
  }
  return false;
}

export function orderSummary(p) {
  return p.ordered.slice(p.servedCount).map((id) => MENU[id]);
}
