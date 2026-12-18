// Part-timers and serving robots.
//
// They do the same walking the owner does, which is the point: hiring buys
// back the owner's time, and the daily wage is what that time costs.
// A robot only carries food, so anything that needs a person still falls to
// the owner or to staff.

import { STAFF, ROBOT, MORALE, moraleRate } from '../data/operations.js';
import { makeLook } from '../render/character.js';
import { MENU } from '../data/menu.js';
import { tryDeposit, needsTending } from './kitchen.js';
import { needsOrderTaken, needsCollecting, tryTakeOrder, tryCollect, tryServe } from './customer.js';
import { seatPos, keepOffCounter, idleSpot } from './layout.js';

// Where they wait between jobs. Only the x is fixed: the y comes from the
// room, because 330 is the floor in no room this game has and in a ten pyeong
// shop it is the top of the counter, which is where a part-timer with nothing
// to carry went and stood.
const STAFF_HOME_X = 300;
const ROBOT_HOME_X = 860;
const REACH = 54;

let seed = 500;

export function createHelpers(d, previous = []) {
  const keep = (kind, n, make) => {
    const existing = previous.filter((h) => h.kind === kind).slice(0, n);
    while (existing.length < n) existing.push(make(existing.length));
    return existing;
  };

  const staff = keep('staff', d.staff || 0, (i) => ({
    kind: 'staff',
    ...idleSpot(STAFF_HOME_X + i * 40),
    speed: STAFF.speed,
    look: makeLook(seed++, { sprite: 'parttimer', shirt: '#f0a500', hairStyle: i % 2 ? 'bun' : 'short' }),
    carry: null, task: null, walkT: 0, facing: 1, facingVis: 1, moving: false, cooldown: 0,
  }));

  const robots = keep('robot', d.robots || 0, (i) => ({
    kind: 'robot',
    ...idleSpot(ROBOT_HOME_X + i * 48),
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

// A dish somebody has ordered that nothing is doing anything about: not on a
// stove, not on the pass, not already in somebody's hands. Finding one is how
// a part-timer stops being a waiter and starts being a second cook.
//
// Without this the one job that decides how much the shop can sell — carrying
// a handful of something from the bins to a stove and starting it — belonged
// to the owner alone, however many people were on the payroll. Measured over
// three days, a second part-timer in a twenty pyeong shop served three more
// tables than the first and cost a full day's wage to do it, and in a thirty
// pyeong shop the first one lost money outright. Paying somebody to carry
// plates does not help when the kitchen is what the queue is waiting on.
function findCookable(kitchen, world, helpers, self, d) {
  const spoken = new Map();
  const claim = (id) => spoken.set(id, (spoken.get(id) || 0) + 1);
  for (const st of kitchen.stations) {
    for (const q of st.queue) claim(q);
    for (const o of st.output) claim(o.dish);
  }
  for (const h of helpers) {
    if (h === self) continue;
    if (h.task && h.task.type === 'cook') claim(h.task.dish);
  }
  for (const p of world.parties) {
    if (p.gone || p.state !== 'waiting') continue;
    for (let i = p.servedCount; i < p.ordered.length; i++) {
      const dish = p.ordered[i];
      const held = spoken.get(dish) || 0;
      if (held > 0) { spoken.set(dish, held - 1); continue; }
      if (!d.dishes.has(dish)) continue;
      const st = kitchen.stations.find((s) => s.id === MENU[dish].station);
      const bin = kitchen.bins.find((b) => b.dish === dish);
      if (!st || !bin) continue;
      if (st.queue.length + st.output.length >= d.outputCap) continue;
      return { type: 'cook', dish, station: st, bin };
    }
  }
  return null;
}

// A stove with food on it and nobody at it. A griddle and a chopping board
// stop dead when they are left, so this is not idleness: it is the shop's
// output standing still, and it costs more than a plate carried a moment late.
// One body per stove, because two people cannot stir the same pan.
function findStalled(kitchen, helpers, self, d) {
  let best = null;
  for (const st of kitchen.stations) {
    if (!st.queue.length) continue;
    if (st.rate >= 0.85) continue;
    if (st.output.length >= d.outputCap) continue;
    if (helpers.some((h) => h !== self && h.task && h.task.type === 'tend' && h.task.station === st)) continue;
    if (!best || st.progress > best.progress) best = st;
  }
  return best ? { type: 'tend', station: best } : null;
}

function pickTask(self, world, kitchen, helpers, d, willTend) {
  const canPerson = self.kind === 'staff';

  // A cooked plate comes first whoever you are: it is already paid for in the
  // time somebody spent standing at the stove, and it blocks the pass.
  const first = findDeliverable(kitchen, world, helpers, self, d);
  if (first) return first;

  if (canPerson && willTend) {
    const tend = findStalled(kitchen, helpers, self, d);
    if (tend) return tend;
  }

  if (canPerson && d.orderMode?.needsVisit) {
    for (const p of world.parties) {
      if (!p.gone && needsOrderTaken(p) && !taken(helpers, self, p)) {
        return { type: 'order', party: p };
      }
    }
  }

  if (canPerson && d.payMode?.needsVisit) {
    for (const p of world.parties) {
      if (!p.gone && needsCollecting(p) && !taken(helpers, self, p)) {
        return { type: 'collect', party: p };
      }
    }
  }
  // Going to the bins unasked is initiative, the same as going to stand at a
  // stove, so it waits on the same morale.
  if (canPerson && willTend) return findCookable(kitchen, world, helpers, self, d);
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
  keepOffCounter(h);
  if (dx < -0.5) h.facing = -1;
  if (dx > 0.5) h.facing = 1;
  h.facingVis += (h.facing - h.facingVis) * Math.min(1, dt * 24);
  h.moving = true;
  return false;
}

function stillValid(task, d) {
  // Stand there until the pan is empty or the pass is full. Leaving the moment
  // somebody else's plate came up is what left every stove half-done.
  if (task.type === 'tend') {
    return task.station.queue.length > 0 && task.station.output.length < d.outputCap;
  }
  if (task.type === 'cook') {
    if (!d.dishes.has(task.dish)) return false;
    const st = task.station;
    return st.queue.length + st.output.length < d.outputCap;
  }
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

    if (h.task && !stillValid(h.task, d)) {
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
      h.task = pickTask(h, world, kitchen, helpers, d, willTend);
    }
    if (!h.task) {
      // With nothing to carry, a part-timer goes and works a stove rather
      // than standing about. It is the whole reason to hire one: a griddle
      // cooks nothing unless somebody is at it, and you cannot be.
      // Carrying plates is the job and gets done regardless. Going and
      // working a stove nobody asked them to is the bit that depends on how
      // they are being treated.
      const st = h.kind === 'staff' && willTend ? needsTending(kitchen, d) : null;
      const home = h.kind === 'staff'
        ? idleSpot(STAFF_HOME_X) : idleSpot(ROBOT_HOME_X);
      const to = st ? { x: st.x, y: st.y + 44 } : home;
      moveTo(h, to.x, to.y, dt, paceOf(h));
      h.tending = !!st;
      h.flagging = h.kind === 'staff' && !willTend;
      continue;
    }
    h.flagging = false;

    const task = h.task;
    const target = (task.type === 'deliver' && !h.carry) || task.type === 'tend'
      ? { x: task.station.x, y: task.station.y + 44 }
      : task.type === 'cook'
        ? (h.carry ? { x: task.station.x, y: task.station.y + 44 }
          : { x: task.bin.x, y: task.station.y + 44 })
        : partyPos(task.party);

    const there = moveTo(h, target.x, target.y, dt, paceOf(h));
    // Standing at a stove is the job, so the station counts them as a cook
    // from the moment they arrive and for as long as they stay.
    h.tending = task.type === 'tend' && there;
    if (!there) continue;
    if (task.type === 'tend') continue;
    if (h.cooldown > 0) continue;

    if (task.type === 'cook') {
      if (!h.carry) {
        h.carry = { kind: 'ingredient', id: MENU[task.dish].ingredient };
        h.cooldown = 0.28 * waitOf(h);
      } else {
        // The stove may have filled up while they walked. The handful goes
        // back where it came from rather than staying in their hands.
        tryDeposit(kitchen, h.carry, task.station.x, task.station.y, d);
        h.carry = null;
        h.task = null;
        h.cooldown = 0.28 * waitOf(h);
      }
    } else if (task.type === 'order') {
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
