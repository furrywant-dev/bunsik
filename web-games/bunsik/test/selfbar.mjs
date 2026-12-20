// What the self-serve bar is worth, and how it ought to be worked.
//   node test/selfbar.mjs            twenty pyeong, one part-timer
//   SIZE=large STAFF=2 node test/selfbar.mjs
//
// The bar is bought once and then costs time for the rest of the shop's life,
// so the question is not whether a calmer room is better — it obviously is —
// but whether the trips to the counter cost more than the calm is worth, and
// when a player should take them. Three ways of running it are measured
// against a shop that never bought one:
//
//   off      no self-serve bar at all
//   idle     refilled only when there is nothing else to do
//   low      refilled the moment it runs down, plate in hand excepted
//
// A measuring tool. It asserts nothing and prints what it found.
import { WORLD_W, WORLD_H, useLook, PASS, atPass, SELF_BAR, atSelfBar } from '../src/sim/layout.js';
import { floorTop, shopRoom } from '../src/data/looks.js';
import {
  createKitchen, updateKitchen, syncOrders, takeWanted, putBack,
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
import { KITCHEN_ROLES, KITCHEN_ROLE_IDS } from '../src/data/kitchen-crew.js';
import { inHandOf } from '../src/render/start.js';
import {
  createSelfBar, fillSelfBar, useSelfBar, restockSelfBar, SELF_BAR_LOW, SELF_BAR_FULL,
} from '../src/sim/selfbar.js';

const STEP = 1 / 60;
const ARRIVED = 7;
const STAND_AT_SEAT = 54;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function build(size, ops, seed, policy) {
  useLook('wood', size);
  const progress = createProgress();
  progress.shop = { size, owner: 'owner', look: 'wood' };
  progress.ops = { ...progress.ops, ...ops };
  if (policy !== 'off') progress.levels.selfbar = 1;
  const d = derive(progress);
  const wallet = createWallet();
  wallet.money = inHandOf({ size, ...ops });
  const g = {
    progress, d, policy,
    kitchen: createKitchen(),
    selfbar: createSelfBar(),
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
    filling: 0,
  };
  g.world = {
    parties: g.parties, wallet, occupancy: g.occupancy, derived: d,
    selfbar: g.selfbar, cues: [],
  };
  g.room = shopRoom('wood', size);
  snapshotWallet(g.day, wallet);
  return g;
}

function barSpot() { return { x: SELF_BAR.stand.x, y: SELF_BAR.stand.y }; }
function passSpot() { return { x: PASS.stand.x, y: PASS.stand.y }; }

function wantsFilling(g) {
  return g.d.selfbar && g.selfbar.level < SELF_BAR_LOW;
}

function decide(g) {
  const pl = g.player;
  const live = g.parties.filter((p) => !p.gone);

  if (pl.carry) {
    const t = live.find((p) => p.state === 'waiting' && p.ordered[p.servedCount] === pl.carry.dishId);
    return t ? { x: t.x, y: t.y + STAND_AT_SEAT } : passSpot();
  }

  // Dropping everything to go and fill the trays.
  if (g.policy === 'low' && wantsFilling(g)) return barSpot();

  const bill = live.find(needsCollecting);
  if (bill) return { x: bill.x, y: bill.y + STAND_AT_SEAT };
  const order = live.find(needsOrderTaken);
  if (order) return { x: order.x, y: order.y + STAND_AT_SEAT };
  if (g.kitchen.shelf.some((pl2) => anyoneWants(g.parties, pl2.dish))) return passSpot();

  // Nothing else to do. Fill it now rather than when it is needed.
  if (g.d.selfbar && g.selfbar.level < SELF_BAR_FULL) return barSpot();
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

function step(g, dt) {
  const pl = g.player;
  pl.goal = decide(g);
  pl.moving = false;
  if (pl.goal) {
    const gx = Math.max(40, Math.min(WORLD_W - 40, pl.goal.x));
    const gy = Math.max(floorTop(g.room, gx), Math.min(WORLD_H - 30, pl.goal.y));
    const dx = gx - pl.x;
    const dy = gy - pl.y;
    const len = Math.hypot(dx, dy);
    if (len > ARRIVED) {
      const stepLen = Math.min(len, g.d.playerSpeed * dt);
      pl.x += (dx / len) * stepLen;
      pl.y += (dy / len) * stepLen;
      pl.moving = true;
    }
  }

  // The owner's hands on the jug, exactly as the game does it.
  if (g.d.selfbar && !pl.carry && atSelfBar(pl.x, pl.y)) {
    if (restockSelfBar(g.selfbar, dt)) g.filling += dt;
  }

  g.cooldown = Math.max(0, g.cooldown - dt);
  if (g.cooldown <= 0) act(g);

  const held = [];
  if (pl.carry) held.push(pl.carry.dishId);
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
  useSelfBar(g.selfbar, dt, g.parties, g.d);
  updateHelpers(g.helpers, dt, g.world, g.kitchen, g.d);
  for (const p of g.parties) updateParty(p, dt, g.world);
  for (let i = g.parties.length - 1; i >= 0; i--) if (g.parties[i].gone) g.parties.splice(i, 1);
  updateDay(g.day, dt, g.world);
  g.world.cues.length = 0;
  g.levelSum += g.selfbar.level;
  g.levelN += 1;
}

function runDay(g) {
  const before = { ...g.wallet };
  g.filling = 0;
  g.levelSum = 0;
  g.levelN = 0;
  let guard = 0;
  while (g.day.phase !== 'settlement' && guard < 60 * 400) { step(g, STEP); guard += 1; }
  const out = {
    served: g.wallet.served - before.served,
    walkouts: g.wallet.walkouts - before.walkouts,
    takings: g.wallet.money - before.money,
    cost: dailyCostOf(g.d),
    filling: g.filling,
    level: g.levelN ? g.levelSum / g.levelN : 0,
  };
  startNextDay(g.day, g.world);
  fillSelfBar(g.selfbar);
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
const KITCHEN = process.env.KITCHEN === 'fill' ? fillKitchen(SIZE) : [];
const STAFF = Math.min(
  SHOP_SIZES[SIZE].staffMax,
  process.env.STAFF === undefined ? 1 : Number(process.env.STAFF),
);
const OPS = { staff: STAFF, order: 'inperson', pay: 'inperson', kitchen: KITCHEN };

console.log(`${SHOP_SIZES[SIZE].pyeong}평 · 알바 ${STAFF}명`
  + `${KITCHEN.length ? ' · 주방 가득' : ''} · ${DAYS}일 × ${RUNS}회`);
console.log('운영       처리팀/일  이탈/일   매출/일    손익/일   채우기초/일  평균잔량');

for (const policy of ['off', 'idle', 'low']) {
  let served = 0; let walk = 0; let take = 0; let net = 0; let fill = 0; let lvl = 0;
  for (let r = 0; r < RUNS; r++) {
    const g = build(SIZE, OPS, 1234 + r * 7919, policy);
    for (let dyn = 0; dyn < DAYS; dyn++) {
      const o = runDay(g);
      served += o.served; walk += o.walkouts; take += o.takings;
      net += o.takings - o.cost; fill += o.filling; lvl += o.level;
    }
  }
  const n = RUNS * DAYS;
  const f = (v) => Math.round(v).toLocaleString().padStart(9);
  console.log(
    `${policy.padEnd(10)} ${(served / n).toFixed(1).padStart(8)} ${(walk / n).toFixed(1).padStart(8)}`
    + ` ${f(take / n)} ${f(net / n)} ${(fill / n).toFixed(1).padStart(11)}`
    + ` ${((lvl / n) * 100).toFixed(0).padStart(9)}%`,
  );
}
