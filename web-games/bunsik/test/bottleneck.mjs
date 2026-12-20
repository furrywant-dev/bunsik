// Ten, twenty and thirty pyeong, run side by side by the same bot.
//   node test/balance.mjs
//
// The opening screen asks for a decision nobody can check: the rent, the
// crew and the machines all move the same money, and a player finds out
// three days later whether the shop they signed for can pay for itself.
// This runs each shop through the same crowd with the same pair of hands,
// so the answer is a table rather than a feeling. It is a measuring tool,
// not a test: it asserts nothing and prints what it found.
import { WORLD_W, WORLD_H, useLook, PASS, atPass } from '../src/sim/layout.js';
import { floorTop } from '../src/data/looks.js';
import {
  createKitchen, updateKitchen, syncOrders, takeWanted, putBack,
} from '../src/sim/kitchen.js';
import { createWallet, dailyCostOf } from '../src/sim/economy.js';
import { spawnInto, updateParty, tryServe, anyoneWants, needsOrderTaken, needsCollecting, tryTakeOrder, tryCollect } from '../src/sim/customer.js';
import { createHelpers, updateHelpers } from '../src/sim/helper.js';
import { createDay, updateDay, startNextDay, snapshotWallet, noteArrival, spawnIntervalFor } from '../src/sim/day.js';
import { createProgress, derive, buy } from '../src/sim/progress.js';
import { STAFF } from '../src/data/operations.js';
import { MENU } from '../src/data/menu.js';
import { SHOP_SIZES } from '../src/data/shops.js';
import { KITCHEN_ROLES, KITCHEN_ROLE_IDS, pushLift } from '../src/data/kitchen-crew.js';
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
  // Standing over the head cook all service, with the floor left to whoever
  // was hired for it. The extreme of the choice, which is what makes it
  // readable: the push is on the whole time and the owner's hands are off.
  g.inKitchen = !!ops.inKitchen;
  g.kitchen.push = g.inKitchen ? pushLift(SHOP_SIZES[size], d.kitchenCrew, 'chef') : 1;
  g.world = {
    parties: g.parties, wallet, occupancy: g.occupancy, derived: d, cues: [],
    day: g.day, progress,
  };
  g.room = shopRoom('wood', size);
  snapshotWallet(g.day, wallet);
  return g;
}

// --- the bot ---------------------------------------------------------------

function passSpot() {
  return { x: PASS.stand.x, y: PASS.stand.y };
}

// What one pair of hands should do next, in the order a good player does it.
// There is nothing to cook any more: the kitchen does that behind the wall,
// and the floor is orders, plates and money.
function decide(g) {
  const pl = g.player;
  const live = g.parties.filter((p) => !p.gone);

  if (pl.carry) {
    const t = live.find((p) => p.state === 'waiting' && p.ordered[p.servedCount] === pl.carry.dishId);
    return t ? { x: t.x, y: t.y + STAND_AT_SEAT } : passSpot();
  }

  // Money on the table beats everything: the seat is freed by taking it.
  const bill = live.find(needsCollecting);
  if (bill) return { x: bill.x, y: bill.y + STAND_AT_SEAT };
  const order = live.find(needsOrderTaken);
  if (order) return { x: order.x, y: order.y + STAND_AT_SEAT };

  // A plate standing on the pass is already paid for in the kitchen's time,
  // and while it stands there the pass is one plate smaller.
  if (g.kitchen.shelf.some((pl2) => anyoneWants(g.parties, pl2.dish))) return passSpot();

  // Nothing to do: wait at the hatch, which is where the next thing happens.
  return passSpot();
}

// The same day with the owner behind the wall: no hands on the floor, and
// the kitchen running at the pushed rate.
function stepKitchen(g, dt) {
  g.player.moving = false;
  const held = [];
  for (const h of g.helpers) if (h.carry) held.push(h.carry.dishId);
  syncOrders(g.kitchen, g.parties, held, g.d);
  for (let i = 0; i < (MAGIC ? 8 : 1); i++) updateKitchen(g.kitchen, dt, g.d);
  if (g.day.phase === 'service') {
    const every = spawnIntervalFor(g.day, g.d) / FLOW;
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
      } else {
        // Nobody counts a party that found the door and no seat.
        g.turnedAway = (g.turnedAway || 0) + 1;
      }
    }
  }
  updateHelpers(g.helpers, dt, g.world, g.kitchen, g.d);
  for (const p of g.parties) updateParty(p, dt, g.world);
  for (let i = g.parties.length - 1; i >= 0; i--) if (g.parties[i].gone) g.parties.splice(i, 1);
  updateDay(g.day, dt, g.world);
  g.world.cues.length = 0;
}

function step(g, dt) {
  const pl = g.player;
  if (g.inKitchen) { stepKitchen(g, dt); return; }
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

  const held = [];
  if (pl.carry) held.push(pl.carry.dishId);
  for (const h of g.helpers) if (h.carry) held.push(h.carry.dishId);
  syncOrders(g.kitchen, g.parties, held, g.d);
  for (let i = 0; i < (MAGIC ? 8 : 1); i++) updateKitchen(g.kitchen, dt, g.d);
  // No practice opening: this is a balance run, not a first-timer's day.
  if (g.day.phase === 'service') {
    const every = spawnIntervalFor(g.day, g.d) / FLOW;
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
      } else {
        // Nobody counts a party that found the door and no seat.
        g.turnedAway = (g.turnedAway || 0) + 1;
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
  snapshotWallet(g.day, g.wallet);
  return out;
}

// Whoever the kitchen would still take, cheapest first.
function fillKitchen(size) {
  const s = SHOP_SIZES[size];
  const room = s.kitchenMax - s.kitchenCrew.length;
  return KITCHEN_ROLE_IDS
    .filter((id) => !KITCHEN_ROLES[id].permanent && !s.kitchenCrew.includes(id))
    .sort((a, b) => KITCHEN_ROLES[a].hireCost - KITCHEN_ROLES[b].hireCost)
    .slice(0, room);
}

// --- where a day is lost ---------------------------------------------------
//
// The balance tool says what each shop earns. It does not say why, and the
// difference matters: a part-timer who looks like a bad buy may be a bad buy,
// or may be a good pair of hands with nothing to do. So every frame, each
// party still in the shop is put on one of two stopwatches —
//
//   주방대기  waiting for a dish the kitchen has not cooked yet
//   배식대기  waiting for a dish that is cooked and standing on the pass
//
// — and the day's losses are counted at the door as well as at the table,
// because a party that finds no free seat never appears at all and so never
// shows up as a walkout.
//
// Two knobs turn the thing into an experiment rather than a report:
//   FAST=1    the part-timers walk at 1,200 instead of 158
//   MAGIC=1   the kitchen runs eight times over, so it never keeps anybody
//   FLOW=1.5  half as many people again come through the door
//
//   node test/bottleneck.mjs
//   MAGIC=1 FLOW=1.5 SIZE=large node test/bottleneck.mjs
const FLOW = Number(process.env.FLOW || 1);
const MAGIC = !!process.env.MAGIC;
if (process.env.FAST) (await import('../src/data/operations.js')).STAFF.speed = 1200;
// KITCHEN=1.4 is every cook turning out four tenths more than they do today.
if (process.env.KITCHEN) {
  const mult = Number(process.env.KITCHEN);
  for (const role of Object.values(KITCHEN_ROLES)) role.pace *= mult;
}

function runProbe(g) {
  let starved = 0;
  let stranded = 0;
  let seatBusy = 0;
  let seatTotal = 0;
  let guard = 0;
  const sz = SHOP_SIZES[g.progress.shop.size];
  const seats = g.d.tableCount * 3 + sz.barSeats;
  while (g.day.phase !== 'settlement' && guard < 60 * 400) {
    step(g, STEP);
    guard += 1;
    seatTotal += seats * STEP;
    seatBusy += g.occupancy.size * STEP;
    for (const p of g.parties) {
      if (p.gone || p.state !== 'waiting') continue;
      const want = p.ordered[p.servedCount];
      const ready = g.kitchen.shelf.some((pl) => pl.dish === want)
        || g.helpers.some((h) => h.carry && h.carry.dishId === want)
        || (g.player.carry && g.player.carry.dishId === want);
      if (ready) stranded += STEP; else starved += STEP;
    }
  }
  return { starved, stranded, seatUse: seatBusy / seatTotal, away: g.turnedAway || 0 };
}

const CASES = [
  ['혼자', { staff: 0, order: 'inperson', pay: 'inperson' }],
  ['알바 1', { staff: 1, order: 'inperson', pay: 'inperson' }],
  ['알바 최대', { staff: 'max', order: 'inperson', pay: 'inperson' }],
  ['주방 가득 · 혼자', { staff: 0, order: 'inperson', pay: 'inperson', kitchen: 'fill' }],
  ['주방 가득 · 알바 1', { staff: 1, order: 'inperson', pay: 'inperson', kitchen: 'fill' }],
  ['주방 가득 · 알바 최대', { staff: 'max', order: 'inperson', pay: 'inperson', kitchen: 'fill' }],
];

const RUNS = Number(process.env.RUNS || 10);
const size = process.env.SIZE || 'mid';
const knobs = [FLOW !== 1 ? `유입 x${FLOW}` : null, MAGIC ? '주방 무제한' : null,
  process.env.KITCHEN ? `주방 x${process.env.KITCHEN}` : null,
  process.env.FAST ? '알바 순간이동' : null].filter(Boolean);
console.log(`${SHOP_SIZES[size].pyeong}평${knobs.length ? `  (${knobs.join(' · ')})` : ''}`
  + `  —  하루 평균. 대기 시간은 그날 손님 전원을 더한 초`);
console.log('경우                  처리팀   이탈 주방대기 배식대기 좌석가동 문전박대    손익/일');
for (const [name, ops0] of CASES) {
  let ops = ops0;
  const s = SHOP_SIZES[size];
  if (ops.staff === 'max') ops = { ...ops, staff: s.staffMax };
  if (ops.kitchen === 'fill') ops = { ...ops, kitchen: fillKitchen(size) };
  let served = 0; let walk = 0; let starved = 0; let stranded = 0;
  let seatUse = 0; let away = 0; let net = 0; let n = 0;
  for (let r = 0; r < RUNS; r++) {
    const g = build(size, ops, 1234 + r * 7919);
    let awaySoFar = 0;
    // Day one is the coaching day, so it is run and thrown away.
    for (let dyn = 0; dyn < 3; dyn++) {
      const before = { ...g.wallet };
      const t = runProbe(g);
      const rec = g.day.record || {};
      const took = rec.takings !== undefined
        ? rec.takings : g.wallet.money - before.money;
      startNextDay(g.day, g.world);
      snapshotWallet(g.day, g.wallet);
      if (dyn > 0) {
        served += g.wallet.served - before.served;
        walk += g.wallet.walkouts - before.walkouts;
        starved += t.starved; stranded += t.stranded; seatUse += t.seatUse;
        away += t.away - awaySoFar;
        net += took - dailyCostOf(g.d);
        n += 1;
      }
      awaySoFar = t.away;
    }
  }
  const f = (v) => v.toFixed(1).padStart(7);
  console.log(name.padEnd(20) + f(served / n) + f(walk / n)
    + f(starved / n) + f(stranded / n)
    + String(`${(seatUse / n * 100).toFixed(0)}%`).padStart(8)
    + f(away / n) + Math.round(net / n).toLocaleString().padStart(11));
}
