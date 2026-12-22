// A party is one arriving unit: a single person, a couple, a group of kids.
//
// The route through the shop depends on how the owner has chosen to run it:
//
//   order in person   walk in -> sit -> wait for someone to take the order
//   order by kiosk    walk in -> queue at the screen -> sit -> wait for food
//   pay in person     eat -> hold the table until somebody takes the money
//   pay by kiosk      eat -> pay on the way out

import { CUSTOMER_TYPES, rollCustomerType, canServe } from '../data/customers.js';
import { patienceLift } from '../data/regulars.js';
import { dueBack, forget, snub, remember } from './regulars.js';
import { MENU } from '../data/menu.js';
import { makeLook } from '../render/character.js';
import { ENTRANCE, EXIT, TAKEAWAY, claimSeats, seatPos, seatKind } from './layout.js';
import {
  roomPressureFor, settleBill, registerWalkout, registerUnpaid, WAITING_STATES,
} from './economy.js';
import { noteServed, noteSoothed, noteDish } from './day.js';
import { FULL_SHOP } from './kitchen.js';
import { selfBarCalm } from './selfbar.js';
import { cue } from './cues.js';
import { checkComplaints, checkPlate, pending, speed, tend } from './complaint.js';
import { COMPLAINTS } from '../data/complaints.js';
import { makeChild, updateChild, tendChild, loose, CHILD, childRateFor } from './child.js';

let nextSeed = 1;

export function createParty(type, rand = Math.random, d = FULL_SHOP, regular = null) {
  // Somebody who has a child with them today. A regular coming back comes
  // back as they were, child and all, rather than rolling for one each visit.
  const kid = type.bringsChild
    && (regular ? !!regular.child
      : rand() < type.bringsChild * childRateFor(d.tableCount || 1));
  const size = (type.groupSize || 1) + (kid ? 1 : 0);
  const members = [];
  for (let i = 0; i < size; i++) {
    // A regular comes back as the same person. The face is drawn from a seed,
    // so keeping the seed is the whole of it: without this they would be a
    // stranger wearing a badge, which is not somebody you would be sorry to
    // lose.
    const seed = i === 0 && regular ? regular.seed : nextSeed++;
    // The child is the last of them, and it is drawn as a child rather than
    // as a short version of whoever brought it.
    const isKid = kid && i === size - 1;
    members.push({
      kid: isKid,
      look: makeLook(seed, isKid
        ? CUSTOMER_TYPES.running_child.look
        : (type.looks && type.looks[i]) || type.look || {}),
      walkT: Math.random() * 6,
      baseOx: i * 30, baseOy: 0, moving: false, turn: undefined,
      ox: i * 30, oy: 0,
    });
  }

  const available = type.wants.filter((dish) => d.dishes.has(dish));
  const choices = available.length ? available : type.wants;
  const ordered = [];
  for (let i = 0; i < (type.orderCount || 1); i++) {
    // The usual, for somebody who has a usual. This is what a regular is
    // worth on the floor beyond the money: their order is known before they
    // sit down, so a shop that watches the door can have it on already.
    ordered.push(i === 0 && regular && d.dishes.has(regular.dish)
      ? regular.dish
      : choices[Math.floor(rand() * choices.length)]);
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
    regular,
    patience: type.patience * (d.patience || 1) * (regular ? patienceLift(regular) : 1),
    timer: 0,
    billTimer: 0,
    gone: false,
    angry: false,
    payout: null,
    servedByRobot: false,
    complaint: null,
    child: kid ? makeChild() : null,
    noiseT: 0,
    flash: 0,
  };
}

// `out`, when one is handed in, is told why nobody came in. A party that
// finds every seat taken used to vanish without trace: it was not served, not
// counted as lost, and cost the shop nothing at all. That one line is most of
// why a small shop was almost impossible to lose money in — it filled by the
// first lunchtime and then quietly turned the rest of the day away for free.
export function spawnInto(parties, occupancy, rand = Math.random, forcedType = null,
                          d = FULL_SHOP, out = null, book = null) {
  // Somebody the shop knows, before anybody is drawn from the street. A
  // regular who is due back takes the place of a stranger rather than
  // arriving on top of one, so the book cannot quietly add custom: what it
  // changes is who walks in, not how many.
  const back = forcedType ? null : dueBack(book, rand, d, parties);
  let type = back ? CUSTOMER_TYPES[back.type] : (forcedType || rollCustomerType(rand, (t) => canServe(t, d)));
  // A day when the wrong sort keep coming in. Drawn again from the difficult
  // ones only, so the shop meets the same cast it always does — just more of
  // the end of it that makes the room hard work.
  if (!back && !forcedType && type && d.rowdy && rand() < d.rowdy) {
    type = rollCustomerType(rand, (t) => t.temper === 'bad' && canServe(t, d)) || type;
  }
  // A day that keeps sending one kind of person: a coach party, or everybody
  // wanting it in a bag. Drawn the same way the difficult days are, so the
  // shop still meets its own cast — just a lot more of one of them.
  if (!back && !forcedType && type && d.favour && rand() < d.favour.chance) {
    const want = CUSTOMER_TYPES[d.favour.type];
    if (want && canServe(want, d)) type = want;
  }
  if (!type) return null;
  const party = createParty(type, rand, d, back);

  if (type.takeaway) {
    party.tx = TAKEAWAY.x;
    party.ty = TAKEAWAY.y + 46;
  } else {
    const keys = claimSeats(occupancy, type.groupSize || 1, d.tableCount);
    if (!keys) {
      if (out) out.full = type;
      // Turned away at your own door is the worst way to lose one of them,
      // and it has to count: a shop that could leave its regulars standing
      // outside for free would have no reason to keep a seat free.
      if (back) {
        const lost = snub(book, back);
        if (out) out.lostRegular = lost;
      }
      return null;
    }
    keys.forEach((k) => occupancy.add(k));
    party.seatKeys = keys;

    const first = seatPos(keys[0]);
    party.tx = first.x;
    party.ty = first.y;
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
// were put; a child who is out of its chair never does, which is the whole
// point of it. It used to be the whole party that wandered, because the child
// was a party of one; now it is the one member, and the grown-up who brought
// it stays sitting down and watches.
function placeMembers(p) {
  const out = loose(p);
  for (const m of p.members) {
    if (out && m.kid) {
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
  // And nobody gets cross while the owner is tearing round the room. Ten
  // seconds of nobody's temper moving is what makes a fever worth saving for
  // the moment the shop is about to come apart.
  if (world.fever) return false;
  // A stocked self-serve bar buys this off for everybody waiting, and a
  // complaint nobody has answered spends it faster than anything else can.
  p.patience -= dt * roomPressureFor(p, world.parties) * mult
    * selfBarCalm(world) * speed(p);
  if (p.patience <= 0) {
    cue(world, 'walkout');
    registerWalkout(world.wallet);
    // And if it was somebody the shop knew, the shop no longer knows them.
    p.lostRegular = forget(world.regulars, p);
    leave(p, world.occupancy, true);
    return true;
  }
  return false;
}

export function updateParty(p, dt, world) {
  if (p.gone) return;
  const d = world.derived || FULL_SHOP;
  p.flash = Math.max(0, p.flash - dt);
  if (p.complaint && p.complaint.cheer > 0) {
    p.complaint.cheer = Math.max(0, p.complaint.cheer - dt);
  }
  if (p.child && p.child.cheer > 0) {
    p.child.cheer = Math.max(0, p.child.cheer - dt);
  }
  if (p.complaint && !p.complaint.done) p.complaint.t += dt;
  p.pop = Math.max(0, p.pop - dt * 3.4);
  // The clock runs whether or not they are walking, so people standing still
  // still breathe, and nobody starts a stride from the same foot.
  for (const m of p.members) m.walkT += dt;
  p.facingVis += (p.facing - p.facingVis) * Math.min(1, dt * 14);

  switch (p.state) {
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
        p.state = 'awaiting_order';
      }
      break;
    }
    case 'awaiting_order': {
      if (drain(p, dt, world)) break;
      checkComplaints(p, dt, world);
      break;
    }
    case 'waiting': {
      if (drain(p, dt, world)) break;
      checkComplaints(p, dt, world);
      break;
    }
    case 'eating': {
      p.timer -= dt;
      if (p.timer <= 0) {
        if (d.payMode?.needsVisit) {
          p.state = 'billing';
          p.billTimer = d.payMode.unpaidAfter;
        } else {
          p.payout = settleBill(world.wallet, p, world.parties, d, world.rand || Math.random);
          noteServed(world.day, p.payout.satisfaction);
          p.wonRegular = remember(world.regulars, p, p.payout.satisfaction,
            world.rand || Math.random);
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
        p.lostRegular = forget(world.regulars, p);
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

  updateChild(p, dt);
  placeMembers(p);
}

// --- things the owner, a part-timer or a robot can do to a party ----------

export function needsOrderTaken(p) { return p.state === 'awaiting_order'; }
export function needsCollecting(p) { return p.state === 'billing'; }
export function needsSoothing(p) { return pending(p); }

// Standing at a table whose hand is up. There is no apology button: you go
// over, you stay there, and when you have been there long enough it is dealt
// with. Some of them cost a dish on top, which comes off the till the moment
// it is settled — a cold plate is not talked warm.
export function trySoothe(p, dt, world) {
  if (!pending(p)) return false;
  if (!tend(p, dt)) return false;
  const comp = COMPLAINTS[p.complaint.id].appease;
  if (comp && world && world.wallet) world.wallet.money -= comp;
  if (world) {
    cue(world, comp ? 'coin' : 'order');
    noteSoothed(world.day, comp);
    if (world.wallet) world.wallet.soothed = (world.wallet.soothed || 0) + 1;
  }
  return true;
}

// A child out of its chair, and somebody stood over it. Its own errand rather
// than a complaint, because a table with a child at it is exactly the table
// most likely to also have something to complain about, and one slot cannot
// hold both.
export function needsSettling(p) { return loose(p); }

export function trySettleChild(p, dt, world) {
  const how = tendChild(p, dt);
  if (!how) return false;
  if (world) {
    cue(world, how === 'cross' ? 'bad' : 'order');
    // What the rest of the room gets out of it: every other table that is
    // waiting on you is handed a few seconds of its patience back. This is
    // the whole reason to go: a busy shop wins more than one sulking
    // grown-up costs, and a quiet shop need not bother.
    for (const other of world.parties || []) {
      if (other === p || other.gone) continue;
      if (!WAITING_STATES.has(other.state)) continue;
      other.patience = Math.min(other.type.patience,
        other.patience + CHILD.reliefFor);
    }
  }
  return true;
}

export function tryTakeOrder(p) {
  if (p.state !== 'awaiting_order') return false;
  p.state = 'waiting';
  p.flash = 0.5;
  return true;
}

export function tryCollect(p, world) {
  if (p.state !== 'billing') return false;
  const d = world.derived || FULL_SHOP;
  p.payout = settleBill(world.wallet, p, world.parties, d, world.rand || Math.random);
  noteServed(world.day, p.payout.satisfaction);
  p.wonRegular = remember(world.regulars, p, p.payout.satisfaction,
    world.rand || Math.random);
  p.flash = 1.4;
  leave(p, world.occupancy, false);
  return true;
}

export function nextWantedDish(p) {
  if (p.state !== 'waiting') return null;
  return p.ordered[p.servedCount] || null;
}

export function tryServe(p, dishId, byRobot = false, rushed = false, world = null, age = 0) {
  if (p.state !== 'waiting') return false;
  if (p.ordered[p.servedCount] !== dishId) return false;
  p.servedCount += 1;
  p.flash = 0.8;
  p.pop = 1;
  if (byRobot) p.servedByRobot = true;
  // One hurried plate is enough to colour the whole table's opinion of the
  // place, which is roughly how it works. They say so out loud now, rather
  // than taking it off the bill in silence.
  if (rushed) p.servedRushed = true;
  if (world) noteDish(world.day, dishId);
  checkPlate(p, { rushed, age }, world || { practice: false });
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
