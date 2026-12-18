// Ten, twenty and thirty pyeong, run side by side by the same bot.
//   node test/balance.mjs
//
// The opening screen asks for a decision nobody can check: the rent, the
// crew and the machines all move the same money, and a player finds out
// three days later whether the shop they signed for can pay for itself.
// This runs each shop through the same crowd with the same pair of hands,
// so the answer is a table rather than a feeling. It is a measuring tool,
// not a test: it asserts nothing and prints what it found.
import { WORLD_W, WORLD_H, useLook } from '../src/sim/layout.js';
import { floorTop } from '../src/data/looks.js';
import { createKitchen, updateKitchen, tryPickup, tryDeposit, tryPutBack, tryDiscard, BESIDE, isOpen } from '../src/sim/kitchen.js';
import { createWallet, dailyCostOf } from '../src/sim/economy.js';
import { spawnInto, updateParty, tryServe, anyoneWants, needsOrderTaken, needsCollecting, tryTakeOrder, tryCollect } from '../src/sim/customer.js';
import { createHelpers, updateHelpers } from '../src/sim/helper.js';
import { createDay, updateDay, startNextDay, snapshotWallet, noteArrival, spawnIntervalFor } from '../src/sim/day.js';
import { createProgress, derive, buy } from '../src/sim/progress.js';
import { STAFF } from '../src/data/operations.js';
import { MENU } from '../src/data/menu.js';
import { SHOP_SIZES } from '../src/data/shops.js';
import { inHandOf } from '../src/render/start.js';
import { shopRoom } from '../src/data/looks.js';

const STEP = 1 / 60;
const ARRIVED = 7;
const STAND_AT_SEAT = 54;

// Deterministic noise, so the three shops meet the same crowd.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function build(size, ops, seed) {
  useLook('wood', size);
  const progress = createProgress();
  progress.shop = { size, owner: 'owner', look: 'wood' };
  progress.ops = { ...progress.ops, ...ops };
  const d = derive(progress);
  const wallet = createWallet();
  wallet.money = inHandOf({ size, ...ops });
  const g = {
    progress,
    d,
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
    walked: 0,
  };
  g.world = { parties: g.parties, wallet, occupancy: g.occupancy, derived: d, cues: [] };
  g.room = shopRoom('wood', size);
  snapshotWallet(g.day, wallet);
  return g;
}

// --- the bot ---------------------------------------------------------------

function stationFor(g, dishId) {
  return g.kitchen.stations.find((s) => s.id === MENU[dishId].station);
}
function binFor(g, dishId) {
  return g.kitchen.bins.find((b) => b.dish === dishId);
}
function atStation(g, st) {
  return { x: st.x - BESIDE, y: g.room.workLine };
}
function atBin(g, bin) {
  return { x: bin.x, y: g.room.workLine };
}

// What one pair of hands should do next, in the order a good player does it.
function decide(g) {
  const pl = g.player;
  const live = g.parties.filter((p) => !p.gone);

  if (pl.carry && pl.carry.kind === 'dish') {
    const t = live.find((p) => p.state === 'waiting' && p.ordered[p.servedCount] === pl.carry.dishId);
    if (t) return { x: t.x, y: t.y + STAND_AT_SEAT };
    const bin = g.kitchen.bins[0];
    return atBin(g, bin);
  }
  if (pl.carry && pl.carry.kind === 'ingredient') {
    const dish = Object.keys(MENU).find((id) => MENU[id].ingredient === pl.carry.id);
    const st = stationFor(g, dish);
    if (st) return atStation(g, st);
  }

  // Money on the table beats everything: the seat is freed by taking it.
  const bill = live.find(needsCollecting);
  if (bill) return { x: bill.x, y: bill.y + STAND_AT_SEAT };
  const order = live.find(needsOrderTaken);
  if (order) return { x: order.x, y: order.y + STAND_AT_SEAT };

  // A plate standing on the pass is already paid for in cooking time.
  const ready = g.kitchen.stations.find((s) => s.output.length);
  if (ready) return atStation(g, ready);

  // Something ordered that is not yet on the heat.
  const queued = new Map();
  for (const st of g.kitchen.stations) for (const q of st.queue) queued.set(q, (queued.get(q) || 0) + 1);
  for (const st of g.kitchen.stations) for (const o of st.output) queued.set(o.dish, (queued.get(o.dish) || 0) + 1);
  for (const p of live) {
    if (p.state !== 'waiting') continue;
    for (let i = p.servedCount; i < p.ordered.length; i++) {
      const id = p.ordered[i];
      const have = queued.get(id) || 0;
      if (have > 0) { queued.set(id, have - 1); continue; }
      if (!isOpen(g.d, id)) continue;
      const st = stationFor(g, id);
      const bin = binFor(g, id);
      if (!st || !bin) continue;
      if (st.queue.length + st.output.length >= g.d.outputCap) continue;
      return atBin(g, bin);
    }
  }
  // Nothing to do: wait by the stove that needs a person.
  const hot = g.kitchen.stations.find((s) => s.queue.length && s.rate < 1);
  if (hot) return atStation(g, hot);
  return null;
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
      g.walked += stepLen;
    }
  }

  g.cooldown = Math.max(0, g.cooldown - dt);
  if (g.cooldown <= 0) act(g);

  const cooks = [pl, ...g.helpers.filter((h) => h.kind === 'staff' && h.tending)];
  updateKitchen(g.kitchen, dt, g.d, cooks);
  // No practice opening: this is a balance run, not a first-timer's day.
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
    const got = tryPickup(g.kitchen, pl.x, pl.y, g.d, 58, !!pl.dropAt);
    if (got) { pl.carry = got; g.cooldown = 0.28; }
    return;
  }
  if (pl.carry.kind === 'ingredient') {
    if (tryDeposit(g.kitchen, pl.carry, pl.x, pl.y, g.d)) { pl.carry = null; g.cooldown = 0.28; return; }
    if (tryDiscard(g.kitchen, pl.carry, pl.x, pl.y, g.d)) {
      pl.carry = null; pl.dropAt = { x: pl.x, y: pl.y }; g.cooldown = 0.28;
    }
    return;
  }
  if (pl.carry.kind === 'dish') {
    let t = null;
    let bd = 72;
    for (const p of g.parties) {
      if (p.gone) continue;
      const d = near(pl, p);
      if (d < bd) { bd = d; t = p; }
    }
    if (t && tryServe(t, pl.carry.dishId)) { pl.carry = null; g.cooldown = 0.28; return; }
    const stranded = !anyoneWants(g.parties, pl.carry.dishId);
    if (tryPutBack(g.kitchen, pl.carry, pl.x, pl.y, g.d, stranded)) {
      pl.carry = null; pl.dropAt = { x: pl.x, y: pl.y }; g.cooldown = 0.28;
    }
  }
}

// --- run -------------------------------------------------------------------

function runDay(g) {
  const before = { ...g.wallet };
  g.walked = 0;
  let guard = 0;
  while (g.day.phase !== 'settlement' && guard < 60 * 400) { step(g, STEP); guard += 1; }
  const rec = g.day.record || {};
  const out = {
    served: g.wallet.served - before.served,
    walkouts: g.wallet.walkouts - before.walkouts,
    takings: rec.takings !== undefined ? rec.takings : g.wallet.money - before.money,
    cost: dailyCostOf(g.d),
    walked: Math.round(g.walked),
    money: g.wallet.money,
  };
  startNextDay(g.day, g.world);
  // What a player does on the settlement screen with money in hand: take on
  // another pair of hands, while two days' wages are still covered.
  if (HIRE) {
    while (g.progress.ops.staff < g.d.staffMax
      && g.wallet.money > STAFF.hireCost + STAFF.dailyWage * 2
      && buy(g.progress, 'staff', g.wallet)) {
      g.d = derive(g.progress);
      g.world.derived = g.d;
      g.helpers = createHelpers(g.d, g.helpers);
    }
  }
  snapshotWallet(g.day, g.wallet);
  return out;
}

const OPS = [
  ['직접 · 알바 0', { staff: 0, order: 'inperson', pay: 'inperson' }],
  ['알바 1', { staff: 1, order: 'inperson', pay: 'inperson' }],
  ['알바 최대', { staff: 'max', order: 'inperson', pay: 'inperson' }],
  ['주문 키오스크만', { staff: 0, order: 'kiosk', pay: 'inperson' }],
  ['계산 키오스크만', { staff: 0, order: 'inperson', pay: 'kiosk' }],
  ['키오스크 주문+계산', { staff: 0, order: 'kiosk', pay: 'kiosk' }],
];
const HIRE = process.argv.includes('--hire');
const DAYS = Number(process.env.DAYS || 3);
const RUNS = 12;

for (const [opsName, baseOps] of OPS) {
  const ops0 = baseOps;
  console.log(`\n=== ${opsName} ===`);
  console.log('평    시작금   고정비/일  처리팀/일  이탈/일  매출/일   손익/일   이동px/일  마지막잔액');
  for (const size of ['small', 'mid', 'large']) {
    let ops = ops0;
    const s = SHOP_SIZES[size];
    const max = s.staffMax;
    if (ops.staff === 'max') ops = { ...ops, staff: max };
    if (ops.staff > max) { console.log(`${s.pyeong}평  (알바 ${ops.staff}명 불가)`); continue; }
    const hand = inHandOf({ size, ...ops });
    if (hand < 0) { console.log(`${s.pyeong}평  (시작 자금 부족)`); continue; }
    let served = 0; let walk = 0; let take = 0; let net = 0; let walked = 0; let end = 0;
    for (let r = 0; r < RUNS; r++) {
      const g = build(size, ops, 1234 + r * 7919);
      for (let dyn = 0; dyn < DAYS; dyn++) {
        const o = runDay(g);
        served += o.served; walk += o.walkouts; take += o.takings;
        net += o.takings - o.cost; walked += o.walked;
      }
      end += g.wallet.money;
    }
    const n = RUNS * DAYS;
    const f = (v) => Math.round(v).toLocaleString().padStart(8);
    console.log(
      `${String(s.pyeong).padStart(2)}평 ${f(hand)} ${f(dailyCostOf(derive(Object.assign(createProgress(), { shop: { size, owner: 'owner', look: 'wood' }, ops: { ...createProgress().ops, ...ops } }))))}`
      + ` ${(served / n).toFixed(1).padStart(8)} ${(walk / n).toFixed(1).padStart(7)}`
      + ` ${f(take / n)} ${f(net / n)} ${f(walked / n)} ${f(end / RUNS)}`,
    );
  }
}
