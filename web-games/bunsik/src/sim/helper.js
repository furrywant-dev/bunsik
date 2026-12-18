// Part-timers and serving robots.
//
// They do the same walking the owner does, which is the point: hiring buys
// back the owner's time, and the daily wage is what that time costs.
// A robot only carries food, so anything that needs a person still falls to
// the owner or to staff.

import { STAFF, ROBOT, MORALE, moraleRate } from '../data/operations.js';
import { makeLook } from '../render/character.js';
import { MENU } from '../data/menu.js';
import { tryPickup, needsTending } from './kitchen.js';
import { needsOrderTaken, needsCollecting, tryTakeOrder, tryCollect, tryServe } from './customer.js';
import { seatPos } from './layout.js';

const STAFF_HOME = { x: 300, y: 330 };
const ROBOT_HOME = { x: 860, y: 330 };
const REACH = 54;

let seed = 500;

export function createHelpers(d, previous = []) {
  const keep = (kind, n, home, make) => {
    const existing = previous.filter((h) => h.kind === kind).slice(0, n);
    while (existing.length < n) existing.push(make(existing.length));
    return existing;
  };

  const staff = keep('staff', d.staff || 0, STAFF_HOME, (i) => ({
    kind: 'staff',
    x: STAFF_HOME.x + i * 40, y: STAFF_HOME.y,
    speed: STAFF.speed,
    look: makeLook(seed++, { sprite: 'parttimer', shirt: '#f0a500', hairStyle: i % 2 ? 'bun' : 'short' }),
    carry: null, task: null, walkT: 0, facing: 1, facingVis: 1, moving: false, cooldown: 0,
  }));

  const robots = keep('robot', d.robots || 0, ROBOT_HOME, (i) => ({
    kind: 'robot',
    x: ROBOT_HOME.x + i * 48, y: ROBOT_HOME.y,
    speed: ROBOT.speed,
    carry: null, task: null, walkT: 0, facing: 1, facingVis: 1, moving: false, cooldown: 0,
  }));

  return [...staff, ...robots];
}

function partyPos(p) {
  if (p.seatKeys.length) {
    const s = seatPos(p.seatKeys[0]);
    return { x: s.x, y: s.y };
  }
  return { x: p.x, y: p.y };
}

function taken(helpers, self, party) {
  return helpers.some((h) => h !== self && h.task && h.task.party === party);
}

// A plate already on the pass that somebody in the room is waiting for.
function findDeliverable(kitchen, world, helpers, self, d) {
  for (const st of kitchen.stations) {
    for (const out of st.output) {
      if (!d.dishes.has(out.dish)) continue;
      for (const p of world.parties) {
        if (p.gone || p.state !== 'waiting') continue;
        if (p.ordered[p.servedCount] !== out.dish) continue;
        if (taken(helpers, self, p)) continue;
        return { type: 'deliver', station: st, party: p, dish: out.dish };
      }
    }
  }
  return null;
}

function pickTask(self, world, kitchen, helpers, d) {
  const canPerson = self.kind === 'staff';

  if (canPerson && d.orderMode?.needsVisit) {
    for (const p of world.parties) {
      if (!p.gone && needsOrderTaken(p) && !taken(helpers, self, p)) {
        return { type: 'order', party: p };
      }
    }
  }

  const deliver = findDeliverable(kitchen, world, helpers, self, d);
  if (deliver) return deliver;

  if (canPerson && d.payMode?.needsVisit) {
    for (const p of world.parties) {
      if (!p.gone && needsCollecting(p) && !taken(helpers, self, p)) {
        return { type: 'collect', party: p };
      }
    }
  }
  return null;
}

function moveTo(h, tx, ty, dt, keen = 1) {
  const dx = tx - h.x;
  const dy = ty - h.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 3) { h.moving = false; return true; }
  const step = Math.min(dist, h.speed * keen * dt);
  h.x += (dx / dist) * step;
  h.y += (dy / dist) * step;
  if (dx < -0.5) h.facing = -1;
  if (dx > 0.5) h.facing = 1;
  h.facingVis += (h.facing - h.facingVis) * Math.min(1, dt * 24);
  h.moving = true;
  return false;
}

function stillValid(task) {
  const p = task.party;
  if (!p || p.gone) return false;
  if (task.type === 'order') return needsOrderTaken(p);
  if (task.type === 'collect') return needsCollecting(p);
  if (task.type === 'deliver') return p.state === 'waiting' && p.ordered[p.servedCount] === task.dish;
  return false;
}

export function updateHelpers(helpers, dt, world, kitchen, d) {
  // A machine does not care whether it was thanked. Only the people do.
  const morale = d && typeof d.morale === 'number' ? d.morale : MORALE.start;
  const keen = moraleRate(morale, MORALE.speed);
  const dawdle = moraleRate(morale, MORALE.delay);
  const willTend = morale >= MORALE.willTend;
  const paceOf = (h) => (h.kind === 'staff' ? keen : 1);
  const waitOf = (h) => (h.kind === 'staff' ? dawdle : 1);

  // Ground covered, not time passed, so a dispirited part-timer's slower walk
  // reads as a slower walk and not as the same walk at a lower speed.
  for (const h of helpers) h.walkT += dt * (h.moving ? h.speed * paceOf(h) / 285 : 1);
  for (const h of helpers) {
    h.cooldown = Math.max(0, h.cooldown - dt);

    if (h.task && !stillValid(h.task)) {
      // The plate goes back on the pass. It used to say so and then drop the
      // plate out of the world: a party that left, or that somebody else got
      // to first, took a cooked dish with it, and the stove that cooked it had
      // already been paid for in the one thing the shop cannot make more of,
      // which is the time somebody spent standing at it.
      if (h.carry && h.carry.kind === 'dish' && h.task.station) {
        h.task.station.output.push({ dish: h.carry.dishId });
      }
      h.task = null;
      h.carry = null;
    }
    if (!h.task) {
      h.task = pickTask(h, world, kitchen, helpers, d);
    }
    if (!h.task) {
      // With nothing to carry, a part-timer goes and works a stove rather
      // than standing about. It is the whole reason to hire one: a griddle
      // cooks nothing unless somebody is at it, and you cannot be.
      // Carrying plates is the job and gets done regardless. Going and
      // working a stove nobody asked them to is the bit that depends on how
      // they are being treated.
      const st = h.kind === 'staff' && willTend ? needsTending(kitchen, d) : null;
      const home = h.kind === 'staff' ? STAFF_HOME : ROBOT_HOME;
      const to = st ? { x: st.x, y: st.y + 44 } : home;
      moveTo(h, to.x, to.y, dt, paceOf(h));
      h.tending = !!st;
      h.flagging = h.kind === 'staff' && !willTend;
      continue;
    }
    h.tending = false;
    h.flagging = false;

    const task = h.task;
    const target = task.type === 'deliver' && !h.carry
      ? { x: task.station.x, y: task.station.y + 44 }
      : partyPos(task.party);

    if (!moveTo(h, target.x, target.y, dt, paceOf(h))) continue;
    if (h.cooldown > 0) continue;

    if (task.type === 'order') {
      tryTakeOrder(task.party);
      h.task = null;
      h.cooldown = 0.3 * waitOf(h);
    } else if (task.type === 'collect') {
      tryCollect(task.party, world);
      h.task = null;
      h.cooldown = 0.3 * waitOf(h);
    } else if (task.type === 'deliver') {
      if (!h.carry) {
        const at = task.station.output.findIndex((o) => o.dish === task.dish);
        if (at >= 0) {
          task.station.output.splice(at, 1);
          h.carry = { kind: 'dish', dishId: task.dish, dish: MENU[task.dish] };
        } else {
          h.task = null;              // somebody else got there first
        }
        h.cooldown = 0.25 * waitOf(h);
      } else {
        tryServe(task.party, h.carry.dishId, h.kind === 'robot');
        h.carry = null;
        h.task = null;
        h.cooldown = 0.3 * waitOf(h);
      }
    }
  }
}
