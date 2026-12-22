// Part-timers and serving robots.
//
// They do the same walking the owner does, which is the point: hiring buys
// back the owner's time, and the daily wage is what that time costs.
// A robot only carries food, so anything that needs a person still falls to
// the owner or to staff.

import { STAFF, ROBOT, MORALE, moraleRate } from '../data/operations.js';
import { makeLook } from '../render/character.js';
import { MENU } from '../data/menu.js';
import { takeFromShelf, putBack } from './kitchen.js';
import {
  needsOrderTaken, needsCollecting, tryTakeOrder, tryCollect, tryServe,
  needsSoothing, trySoothe,
} from './customer.js';
import { seatPos, keepOffCounter, idleSpot, PASS, SELF_BAR } from './layout.js';
import { restockSelfBar, needsRestock } from './selfbar.js';
import { speedLift, waitLift } from '../data/crew-skill.js';

// Where they wait between jobs. Only the x is fixed: the y comes from the
// room, because 330 is the floor in no room this game has and in a ten pyeong
// shop it is the top of the counter, which is where a part-timer with nothing
// to carry went and stood.
const STAFF_HOME_X = 300;
const ROBOT_HOME_X = 860;

let seed = 500;

export function createHelpers(d, previous = []) {
  const keep = (kind, n, make) => {
    const existing = previous.filter((h) => h.kind === kind).slice(0, n);
    while (existing.length < n) existing.push(make(existing.length));
    return existing;
  };

  const staff = keep('staff', Math.max(0, (d.staff || 0) + (d.staffBonus || 0) - (d.staffOut || 0)), (i) => ({
    kind: 'staff',
    // Each of them has a spot of their own to stand in. They used to be
    // given one at hiring and then all sent back to the same one, so two
    // part-timers with nothing to do stood inside each other and the shop
    // looked like it had hired one.
    homeX: STAFF_HOME_X + i * 62,
    lane: i,
    ...idleSpot(STAFF_HOME_X + i * 62),
    speed: STAFF.speed,
    look: makeLook(seed++, { sprite: 'parttimer', shirt: '#f0a500', hairStyle: i % 2 ? 'bun' : 'short' }),
    carry: null, task: null, walkT: 0, facing: 1, facingVis: 1, moving: false, cooldown: 0,
  }));

  const robots = keep('robot', d.robots || 0, (i) => ({
    kind: 'robot',
    homeX: ROBOT_HOME_X + i * 48,
    lane: i,
    ...idleSpot(ROBOT_HOME_X + i * 48),
    speed: ROBOT.speed,
    carry: null, task: null, walkT: 0, facing: 1, facingVis: 1, moving: false, cooldown: 0,
  }));

  // Each part-timer is given the record of the person they are. Done here
  // rather than at hiring because the floor is rebuilt whenever the shop
  // changes shape, and a hand that was handed out once would be lost the
  // first time the owner bought a table. The free pair of hands earned at
  // the books has no record: they are here for the day and nobody is paying
  // to train them.
  const hands = Array.isArray(d.hands) ? d.hands : [];
  staff.forEach((h, i) => { h.hand = hands[i] || null; });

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

// A plate standing on the pass that somebody in the room is waiting for.
//
// This is the whole of the kitchen work now. The shop used to ask a part-timer
// to fetch a handful of rice cake, carry it to a griddle and stand at it,
// because that is how the cooking was done; the cooking happens behind the
// wall, so what is left is the one job a floor has — clear the pass before it
// blocks, and get the plate to the table while it is hot.
function findDeliverable(kitchen, world, helpers, self) {
  for (const plate of kitchen.shelf) {
    for (const p of world.parties) {
      if (p.gone || p.state !== 'waiting') continue;
      if (p.ordered[p.servedCount] !== plate.dish) continue;
      if (taken(helpers, self, p)) continue;
      return { type: 'deliver', party: p, dish: plate.dish };
    }
  }
  return null;
}

function pickTask(self, world, kitchen, helpers, d) {
  const canPerson = self.kind === 'staff';

  // A cooked plate comes first whoever you are: it is already paid for in the
  // kitchen's time, and while it stands there the pass is one plate smaller.
  const first = findDeliverable(kitchen, world, helpers, self);
  if (first) return first;

  if (canPerson) {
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

  // A table with its hand up. After the money, because the money is already
  // earned, and before the jug, because a person at a table is worth more
  // than a jug. A robot never gets here: a machine cannot say sorry, and a
  // shop run on robots is a shop where every complaint waits for the owner.
  // That is the robot's real limit, and it is meant to be felt.
  if (canPerson) {
    for (const p of world.parties) {
      if (!p.gone && needsSoothing(p) && !taken(helpers, self, p)) {
        return { type: 'soothe', party: p };
      }
    }
  }

  // Last of all, and only when there is nothing else: the self-serve bar
  // wants filling. It comes last on purpose. A part-timer who stops to top up
  // the water while a plate goes cold on the pass has got the order of the
  // job wrong, and a shop busy enough that nobody ever gets to it is a shop
  // where the owner has to do it — which is the point of the thing.
  if (canPerson && d.selfbar && needsRestock(world.selfbar)
      && !helpers.some((h) => h !== self && h.task && h.task.type === 'restock')) {
    return { type: 'restock' };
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
  keepOffCounter(h);
  if (dx < -0.5) h.facing = -1;
  if (dx > 0.5) h.facing = 1;
  h.facingVis += (h.facing - h.facingVis) * Math.min(1, dt * 24);
  h.moving = true;
  return false;
}

// Empty-handed, a delivery means going to the hatch first; with the plate in
// hand it means going to the table.
// A spot along the sill of its own, rather than the one spot in the middle.
//
// Two tables are never given to the same part-timer, so party errands spread
// themselves; the pass does not. Everybody fetching a plate walked to the
// same point and stood in each other, and a shop with two part-timers in it
// looked like a shop with one and a rendering fault. Lanes alternate out
// from the middle and are kept on the sill, so nobody is sent past the end
// of the counter to make room.
function passLane(h) {
  const lane = h.lane || 0;
  if (!lane) return PASS.stand.x;
  const step = 54;
  const side = lane % 2 ? 1 : -1;
  const out = Math.ceil(lane / 2) * step * side;
  return Math.max(PASS.sillFrom + 24,
    Math.min(PASS.sillTo - 24, PASS.stand.x + out));
}

function targetFor(h) {
  if (h.task.type === 'restock') return { x: SELF_BAR.stand.x, y: SELF_BAR.stand.y };
  if (h.task.type === 'deliver' && !h.carry) {
    return { x: passLane(h), y: PASS.stand.y };
  }
  return partyPos(h.task.party);
}

function stillValid(task, world, d) {
  if (task.type === 'restock') return !!d.selfbar && !!world.selfbar;
  const p = task.party;
  if (!p || p.gone) return false;
  if (task.type === 'order') return needsOrderTaken(p);
  if (task.type === 'collect') return needsCollecting(p);
  if (task.type === 'soothe') return needsSoothing(p);
  if (task.type === 'deliver') return p.state === 'waiting' && p.ordered[p.servedCount] === task.dish;
  return false;
}

export function updateHelpers(helpers, dt, world, kitchen, d) {
  // A machine does not care whether it was thanked. Only the people do.
  const morale = d && typeof d.morale === 'number' ? d.morale : MORALE.start;
  const keen = moraleRate(morale, MORALE.speed);
  const dawdle = moraleRate(morale, MORALE.delay);
  const willWork = morale >= MORALE.willTend;
  // Morale is how they feel about the place; skill is how well they know the
  // job. They multiply rather than replace each other, because a dispirited
  // veteran is still a veteran and a keen beginner is still a beginner.
  const jobsOf = (h) => (h.hand ? h.hand.jobs || 0 : 0);
  const paceOf = (h) => (h.kind === 'staff' ? keen * speedLift(jobsOf(h)) : 1);
  const waitOf = (h) => (h.kind === 'staff' ? dawdle * waitLift(jobsOf(h)) : 1);

  // One more job done. Counted on finishing rather than on starting, so a
  // task picked up and dropped because somebody else got there first teaches
  // nobody anything.
  const learned = (h) => { if (h.hand) h.hand.jobs = (h.hand.jobs || 0) + 1; };

  // Ground covered, not time passed, so a dispirited part-timer's slower walk
  // reads as a slower walk and not as the same walk at a lower speed.
  for (const h of helpers) h.walkT += dt * (h.moving ? h.speed * paceOf(h) / 285 : 1);
  for (const h of helpers) {
    h.cooldown = Math.max(0, h.cooldown - dt);

    if (h.task && !stillValid(h.task, world, d || {})) {
      // The plate goes back on the pass. It used to say so and then drop the
      // plate out of the world: a party that left, or that somebody else got
      // to first, took a cooked dish with it, and the kitchen had already been
      // paid for it in the one thing the shop cannot make more of, which is
      // the time it spent on the heat.
      if (h.carry && h.carry.kind === 'dish') putBack(kitchen, h.carry.dishId, d, h.carry.rushed);
      h.task = null;
      h.carry = null;
    }
    if (!h.task) h.task = pickTask(h, world, kitchen, helpers, d);
    if (!h.task) {
      const home = idleSpot(h.homeX === undefined
        ? (h.kind === 'staff' ? STAFF_HOME_X : ROBOT_HOME_X) : h.homeX);
      moveTo(h, home.x, home.y, dt, paceOf(h));
      // A part-timer who has stopped caring stands there and lets the pass
      // fill up. The only thing that fixes it is being paid a bonus.
      h.flagging = h.kind === 'staff' && !willWork;
      continue;
    }
    h.flagging = false;

    const target = targetFor(h);
    const there = moveTo(h, target.x, target.y, dt, paceOf(h));
    if (!there) continue;
    if (h.cooldown > 0) continue;

    const task = h.task;
    if (task.type === 'restock') {
      // Standing there with a jug, the same as the owner does it. No cooldown
      // and no instant: it takes the time it takes.
      // A dispirited one takes longer over it, the same as over everything.
      if (!restockSelfBar(world.selfbar, dt / Math.max(0.01, waitOf(h)))) h.task = null;
    } else if (task.type === 'order') {
      tryTakeOrder(task.party);
      learned(h);
      h.task = null;
      h.cooldown = 0.3 * waitOf(h);
    } else if (task.type === 'collect') {
      tryCollect(task.party, world);
      learned(h);
      h.task = null;
      h.cooldown = 0.3 * waitOf(h);
    } else if (task.type === 'soothe') {
      // Standing at the table hearing them out. It takes the time it takes,
      // and a dispirited one takes longer over it.
      if (trySoothe(task.party, dt / Math.max(0.01, waitOf(h)), world)) {
        learned(h);
        h.task = null;
        h.cooldown = 0.3 * waitOf(h);
      }
    } else if (task.type === 'deliver') {
      if (!h.carry) {
        const plate = takeFromShelf(kitchen, task.dish);
        if (plate) {
          h.carry = {
            kind: 'dish', dishId: task.dish, dish: MENU[task.dish], rushed: !!plate.rushed,
            age: plate.age || 0,
          };
        } else {
          h.task = null;              // somebody else got there first
        }
        h.cooldown = 0.25 * waitOf(h);
      } else {
        tryServe(task.party, h.carry.dishId, h.kind === 'robot', h.carry.rushed,
          world, h.carry.age);
        learned(h);
        h.carry = null;
        h.task = null;
        h.cooldown = 0.3 * waitOf(h);
      }
    }
  }
}
