// Is going into the kitchen worth it, and for how long?
//   node test/kitchen-trip.mjs
//   SIZE=large STAFF=2 TRIP=8 node test/kitchen-trip.mjs
//
// test/balance.mjs answers a different question. Its `inKitchen` run stands
// the owner behind the wall for the whole of service, which is the extreme
// and not the decision: the shop poses it as a trip. Go through the hatch
// when the board over it climbs, lean on somebody, come back out. This runs
// that trip at a range of lengths against a shop that never takes one.
//
// Both ends of the trip are charged honestly: the walk to the hatch with the
// hands empty, nine tenths of a second going through, the same coming back,
// and the whole of the floor left to itself in between.
//
// A measuring tool. It asserts nothing and prints what it found.
import { WORLD_W, WORLD_H, useLook, PASS, atPass } from '../src/sim/layout.js';
import { floorTop, shopRoom } from '../src/data/looks.js';
import {
  createKitchen, updateKitchen, syncOrders, takeWanted, putBack, holdPush,
} from '../src/sim/kitchen.js';
import { createWallet, dailyCostOf } from '../src/sim/economy.js';
import {
  spawnInto, updateParty, tryServe, anyoneWants,
  needsOrderTaken, needsCollecting, tryTakeOrder, tryCollect,
} from '../src/sim/customer.js';
import { createHelpers, updateHelpers } from '../src/sim/helper.js';
import {
  createDay, updateDay, startNextDay, snapshotWallet, noteArrival, spawnIntervalFor,
} from '../src/sim/day.js';
import { createProgress, derive } from '../src/sim/progress.js';
import { SHOP_SIZES } from '../src/data/shops.js';
import {
  KITCHEN_ROLES, KITCHEN_ROLE_IDS, pushLift, rushOf, breakRate, BREAKAGE,
} from '../src/data/kitchen-crew.js';
import { inHandOf } from '../src/render/start.js';
import { WAY_IN } from '../src/sim/kitchenroom.js';

const STEP = 1 / 60;
const ARRIVED = 7;
const STAND_AT_SEAT = 54;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function build(size, ops, seed, plan) {
  useLook('wood', size);
  const progress = createProgress();
  progress.shop = { size, owner: 'owner', look: 'wood' };
  progress.ops = { ...progress.ops, ...ops };
  const d = derive(progress);
  const wallet = createWallet();
  wallet.money = inHandOf({ size, ...ops });
  const g = {
    progress, d, plan,
    kitchen: createKitchen(),
    wallet,
    parties: [],
    occupancy: new Set(),
    day: createDay(),
    helpers: createHelpers(d, []),
    player: { x: 500, y: 400, facing: 1, moving: false, goal: null, carry: null, dropAt: null },
    spawnTimer: 2,
    pending: [],
    cooldown: 0,
    rand: rng(seed),
    // Where the owner is in the round trip, and how long he has been there.
    mode: 'floor',
    modeT: 0,
    heat: 0,
    breakT: 0,
    inside: 0,
    trips: 0,
  };
  g.world = { parties: g.parties, wallet, occupancy: g.occupancy, derived: d, cues: [] };
  g.room = shopRoom('wood', size);
  snapshotWallet(g.day, wallet);
  return g;
}

function passSpot() { return { x: PASS.stand.x, y: PASS.stand.y }; }

// What the board over the hatch says: asked for and not out yet.
function behind(g) {
  return g.kitchen.orders.length + g.kitchen.hobs.length;
}

// Is the floor clear enough to leave? A plate going cold on the pass or
// money sitting on a table is always worth more than a faster kitchen.
function floorClear(g) {
  for (const p of g.parties) {
    if (p.gone) continue;
    if (needsCollecting(p) || needsOrderTaken(p)) return false;
  }
  return !g.kitchen.shelf.some((pl) => anyoneWants(g.parties, pl.dish));
}

function wantsToGoIn(g) {
  const { style, board } = g.plan;
  if (style === 'never') return false;
  if (g.player.carry) return false;
  if (behind(g) < board) return false;
  return style === 'greedy' || floorClear(g);
}

function decide(g) {
  const pl = g.player;
  const live = g.parties.filter((p) => !p.gone);

  if (pl.carry) {
    const t = live.find((p) => p.state === 'waiting' && p.ordered[p.servedCount] === pl.carry.dishId);
    return t ? { x: t.x, y: t.y + STAND_AT_SEAT } : passSpot();
  }
  const bill = live.find(needsCollecting);
  if (bill) return { x: bill.x, y: bill.y + STAND_AT_SEAT };
  const order = live.find(needsOrderTaken);
  if (order) return { x: order.x, y: order.y + STAND_AT_SEAT };
  if (g.kitchen.shelf.some((pl2) => anyoneWants(g.parties, pl2.dish))) return passSpot();
  return passSpot();
}

function near(pl, p) {
  let best = Infinity;
  for (const m of p.members) best = Math.min(best, Math.hypot(p.x + m.ox - pl.x, p.y + m.oy - pl.y));
  return best;
}

function act(g) {
  const pl = g.player;
  let close = null;
  let bestD = 76;
  for (const p of g.parties) {
    if (p.gone) continue;
    const d = near(pl, p);
    if (d < bestD) { bestD = d; close = p; }
  }
  if (close) {
    if (needsOrderTaken(close) && tryTakeOrder(close)) { g.cooldown = 0.26; return; }
    if (!pl.carry && needsCollecting(close) && tryCollect(close, g.world)) { g.cooldown = 0.26; return; }
  }
  if (!pl.carry) {
    if (pl.dropAt && Math.hypot(pl.dropAt.x - pl.x, pl.dropAt.y - pl.y) > 44) pl.dropAt = null;
    if (pl.dropAt || !atPass(pl.x, pl.y)) return;
    const got = takeWanted(g.kitchen, (id) => anyoneWants(g.parties, id));
    if (got) {
      pl.carry = { kind: 'dish', dishId: got.dish, rushed: got.rushed, age: got.age || 0 };
      g.cooldown = 0.28;
    }
    return;
  }
  let t = null;
  let bd = 72;
  for (const p of g.parties) {
    if (p.gone) continue;
    const d = near(pl, p);
    if (d < bd) { bd = d; t = p; }
  }
  if (t && tryServe(t, pl.carry.dishId, false, pl.carry.rushed, g.world, pl.carry.age)) {
    pl.carry = null; g.cooldown = 0.28; return;
  }
  if (!anyoneWants(g.parties, pl.carry.dishId) && atPass(pl.x, pl.y)
      && putBack(g.kitchen, pl.carry.dishId, g.d, pl.carry.rushed, pl.carry.age)) {
    pl.carry = null; pl.dropAt = { x: pl.x, y: pl.y }; g.cooldown = 0.28;
  }
}

function walkTo(g, goal, dt) {
  const pl = g.player;
  const gx = Math.max(40, Math.min(WORLD_W - 40, goal.x));
  const gy = Math.max(floorTop(g.room, gx), Math.min(WORLD_H - 30, goal.y));
  const dx = gx - pl.x;
  const dy = gy - pl.y;
  const len = Math.hypot(dx, dy);
  if (len <= ARRIVED) { pl.moving = false; return true; }
  const s = Math.min(len, g.d.playerSpeed * dt);
  pl.x += (dx / len) * s;
  pl.y += (dy / len) * s;
  pl.moving = true;
  return false;
}

// The owner's half of a tick: on the floor, on his way through, or behind the
// wall leaning on somebody.
function owner(g, dt) {
  const pl = g.player;
  g.modeT += dt;

  if (g.mode === 'floor') {
    if (wantsToGoIn(g)) { g.mode = 'toHatch'; g.modeT = 0; }
  }
  if (g.mode === 'floor') {
    pl.goal = decide(g);
    walkTo(g, pl.goal, dt);
    g.cooldown = Math.max(0, g.cooldown - dt);
    if (g.cooldown <= 0) act(g);
    g.kitchen.push = 1;
    g.kitchen.rush = 0;
    return;
  }
  if (g.mode === 'toHatch') {
    // Hands empty, straight to the hatch, serving nobody on the way.
    pl.moving = false;
    if (walkTo(g, passSpot(), dt)) { g.mode = 'through'; g.modeT = 0; }
    g.kitchen.push = 1;
    g.kitchen.rush = 0;
    return;
  }
  if (g.mode === 'through' || g.mode === 'out') {
    pl.moving = false;
    g.kitchen.push = 1;
    g.kitchen.rush = 0;
    if (g.modeT >= WAY_IN) {
      g.mode = g.mode === 'through' ? 'kitchen' : 'floor';
      g.modeT = 0;
      g.heat = 0;
      if (g.mode === 'kitchen') g.trips += 1;
      if (g.mode === 'floor') { pl.x = PASS.stand.x; pl.y = PASS.stand.y + 44; }
    }
    return;
  }
  // Behind the wall, stood over one person the whole time.
  pl.moving = false;
  g.heat += dt;
  g.inside += dt;
  const who = g.plan.who;
  holdPush(g.kitchen, pushLift(g.d.size, g.d.kitchenCrew, who, g.heat));
  g.kitchen.rush = rushOf(who, g.heat);
  g.breakT += breakRate(who, g.heat) * dt;
  while (g.breakT >= 1) { g.breakT -= 1; g.wallet.money -= BREAKAGE; }
  if (g.modeT >= g.plan.trip) { g.mode = 'out'; g.modeT = 0; }
}

function step(g, dt) {
  owner(g, dt);

  const held = [];
  if (g.player.carry) held.push(g.player.carry.dishId);
  for (const h of g.helpers) if (h.carry) held.push(h.carry.dishId);
  syncOrders(g.kitchen, g.parties, held, g.d);
  updateKitchen(g.kitchen, dt, g.d);
  if (g.day.phase === 'service') {
    const every = spawnIntervalFor(g.day, g.d);
    g.spawnTimer -= dt;
    if (g.pending.length && g.spawnTimer < every - 1.1) {
      const t = g.pending.shift();
      const r = spawnInto(g.parties, g.occupancy, g.rand, t, g.d);
      if (r) noteArrival(g.day, r.party.type.id);
    }
    if (g.spawnTimer <= 0) {
      g.spawnTimer = every;
      const r = spawnInto(g.parties, g.occupancy, g.rand, null, g.d);
      if (r) {
        noteArrival(g.day, r.party.type.id);
        if (r.companion) g.pending.push(r.companion);
      }
    }
  }
  updateHelpers(g.helpers, dt, g.world, g.kitchen, g.d);
  for (const p of g.parties) updateParty(p, dt, g.world);
  for (let i = g.parties.length - 1; i >= 0; i--) if (g.parties[i].gone) g.parties.splice(i, 1);
  updateDay(g.day, dt, g.world);
  g.world.cues.length = 0;
  g.behindSum += behind(g);
  g.behindN += 1;
}

function runDay(g) {
  const before = { ...g.wallet };
  g.inside = 0; g.trips = 0; g.behindSum = 0; g.behindN = 0;
  let guard = 0;
  while (g.day.phase !== 'settlement' && guard < 60 * 400) { step(g, STEP); guard += 1; }
  const out = {
    served: g.wallet.served - before.served,
    walkouts: g.wallet.walkouts - before.walkouts,
    takings: g.wallet.money - before.money,
    cost: dailyCostOf(g.d),
    inside: g.inside,
    trips: g.trips,
    behind: g.behindN ? g.behindSum / g.behindN : 0,
  };
  startNextDay(g.day, g.world);
  g.mode = 'floor'; g.modeT = 0; g.heat = 0;
  g.kitchen.push = 1; g.kitchen.rush = 0;
  snapshotWallet(g.day, g.wallet);
  return out;
}

function fillKitchen(size) {
  const s = SHOP_SIZES[size];
  const room = s.kitchenMax - s.kitchenCrew.length;
  return KITCHEN_ROLE_IDS
    .filter((id) => !KITCHEN_ROLES[id].permanent && !s.kitchenCrew.includes(id))
    .sort((a, b) => KITCHEN_ROLES[a].hireCost - KITCHEN_ROLES[b].hireCost)
    .slice(0, room);
}

const SIZE = process.env.SIZE || 'mid';
const DAYS = Number(process.env.DAYS || 3);
const RUNS = Number(process.env.RUNS || 16);
const BOARD = Number(process.env.BOARD || 3);
const KITCHEN = process.env.KITCHEN === 'fill' ? fillKitchen(SIZE) : [];
const STAFF = Math.min(
  SHOP_SIZES[SIZE].staffMax,
  process.env.STAFF === undefined ? 1 : Number(process.env.STAFF),
);
const OPS = { staff: STAFF, order: 'inperson', pay: 'inperson', kitchen: KITCHEN };
const TRIPS = (process.env.TRIP ? [Number(process.env.TRIP)] : [4, 8, 14, 25]);

const PLANS = [{ name: 'never', style: 'never', trip: 0, who: 'chef', board: 99 }];
for (const who of ['chef', 'prep']) {
  for (const trip of TRIPS) {
    PLANS.push({ name: `careful ${who} ${trip}s`, style: 'careful', trip, who, board: BOARD });
  }
}
for (const trip of TRIPS) {
  PLANS.push({ name: `greedy chef ${trip}s`, style: 'greedy', trip, who: 'chef', board: BOARD });
}

console.log(`${SHOP_SIZES[SIZE].pyeong}평 · 알바 ${STAFF}명`
  + `${KITCHEN.length ? ' · 주방 가득' : ''} · 보드 ${BOARD} 이상에서 진입 · ${DAYS}일 × ${RUNS}회`);
console.log('방식              처리팀/일  이탈/일    손익/일   차이     주방안초/일  왕복/일  보드평균');

let base = null;
for (const plan of PLANS) {
  let served = 0; let walk = 0; let net = 0; let inside = 0; let trips = 0; let bd = 0;
  for (let r = 0; r < RUNS; r++) {
    const g = build(SIZE, OPS, 1234 + r * 7919, plan);
    for (let dyn = 0; dyn < DAYS; dyn++) {
      const o = runDay(g);
      served += o.served; walk += o.walkouts; net += o.takings - o.cost;
      inside += o.inside; trips += o.trips; bd += o.behind;
    }
  }
  const n = RUNS * DAYS;
  if (base === null) base = net / n;
  const f = (v) => Math.round(v).toLocaleString().padStart(9);
  const diff = net / n - base;
  console.log(
    `${plan.name.padEnd(17)} ${(served / n).toFixed(1).padStart(8)} ${(walk / n).toFixed(1).padStart(8)}`
    + ` ${f(net / n)} ${(diff >= 0 ? '+' : '') + Math.round(diff).toLocaleString().padStart(8)}`
    + ` ${(inside / n).toFixed(1).padStart(11)} ${(trips / n).toFixed(1).padStart(8)}`
    + ` ${(bd / n).toFixed(1).padStart(9)}`,
  );
}
