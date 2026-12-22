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
import { spawnInto, updateParty, tryServe, anyoneWants, needsOrderTaken, needsCollecting, tryTakeOrder, tryCollect, needsSoothing, trySoothe, needsSettling, trySettleChild } from '../src/sim/customer.js';
import { createHelpers, updateHelpers } from '../src/sim/helper.js';
import { createDay, updateDay, startNextDay, snapshotWallet, noteArrival, spawnIntervalFor } from '../src/sim/day.js';
import { createProgress, derive, buy, offers, kitchenLearned, noteShift } from '../src/sim/progress.js';
import { SKILL } from '../src/data/crew-skill.js';
if (process.env.SKILL === '0') SKILL.off = true;
// CHILD=0 keeps every child at home, which is how much the whole business of
// them costs or earns. CHILD=1 brings them but never goes over, which is the
// shop that has the problem and no answer to it.
import { CUSTOMER_TYPES } from '../src/data/customers.js';
if (process.env.CHILD === '0') {
  for (const t of Object.values(CUSTOMER_TYPES)) delete t.bringsChild;
}
const SETTLE = process.env.CHILD !== '1';
// CHILDRATE=full cancels the thinning the smallest shop gets, by doubling
// the chance each type brings one: that is exactly what childRateFor halves,
// so the two runs differ in nothing else.
if (process.env.CHILDRATE === 'full') {
  for (const t of Object.values(CUSTOMER_TYPES)) {
    if (t.bringsChild) t.bringsChild *= 2;
  }
}
import { applyEvent, DAY_EVENTS } from '../src/data/events.js';
import { STAFF } from '../src/data/operations.js';
import { MENU } from '../src/data/menu.js';
import { comboBonus, FEVER } from '../src/data/heat.js';
import { createRegulars, startDayRegulars } from '../src/sim/regulars.js';
import { createForm, rollGoals } from '../src/sim/goals.js';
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
  // DISHES=n opens the n cheapest dishes the shop would buy, free. Several
  // things the shop can meet only show up on a board with something on it:
  // a short delivery takes nothing off a menu of one.
  for (const id of Object.keys(MENU).filter((k) => MENU[k].unlockCost).slice(0, DISHES)) {
    progress.levels[id] = 1;
  }
  // DISH_IDS=cola,kimbap opens those dishes by name instead, for asking which
  // second thing on the board is worth opening rather than how many.
  for (const id of DISH_IDS) {
    if (MENU[id]) progress.levels[id] = 1;
  }
  const d = applyEvent(derive(progress), EVENT, rng(seed ^ 0x5bf03635));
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
    combo: 0,
    bestCombo: 0,
    missSeen: 0,
    fever: 0,
    feverLeft: 0,
    feverUsed: 0,
    // The shop's memory of people. REGULARS=0 runs the same days with nobody
    // ever coming back, which is how much they are worth.
    // Both of these draw on streams of their own, so that turning one off
    // changes what it is for and nothing else: on the shop's own stream, a
    // table with the book off was no longer the same fortnight as one with
    // it on, and the two could not be read against each other at all.
    regulars: process.env.REGULARS === '0' ? null
      : createRegulars([], rng(seed ^ 0x27d4eb2f)),
  };
  // The day's three goals come off progress, so the measured shop has to
  // carry the form the targets are set from. GOALS=0 runs the same days with
  // nothing set and nothing paid, which is how much they are worth.
  progress.form = createForm();
  // Standing over the head cook all service, with the floor left to whoever
  // was hired for it. The extreme of the choice, which is what makes it
  // readable: the push is on the whole time and the owner's hands are off.
  g.inKitchen = !!ops.inKitchen;
  g.kitchen.push = g.inKitchen ? pushLift(SHOP_SIZES[size], d.kitchenCrew, 'chef') : 1;
  g.world = {
    parties: g.parties, wallet, occupancy: g.occupancy, derived: d, cues: [],
    day: g.day, progress,
    regulars: null,
    // The tip is the one coin-toss in a bill, and left on Math.random it was
    // worth a few per cent of the day either way — enough to swamp the thing
    // being measured. Seeded, two tables differ only by what was changed.
    rand: rng(seed ^ 0x2545f491),
    goalRand: rng(seed ^ 0x5bf03635),
  };
  g.day.number = Number(process.env.FROM_DAY || 1);
  g.progress.day = g.day.number;
  g.world.regulars = g.regulars;
  g.day.goals = process.env.GOALS === '0' ? [] : rollGoals(progress.form, g.world.goalRand);
  g.d = applyEvent(derive(progress), EVENT, rng(seed ^ 0x9e3779b9));
  g.world.derived = g.d;
  g.helpers = createHelpers(g.d, []);
  g.room = shopRoom('wood', size);
  if (EVENT) g.day.event = EVENT;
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

  // A table with its hand up. Last of the things worth walking to, because
  // every one of those is somebody else's walkout if it waits. SOOTHE=0 runs
  // the same day with the owner never going over, which is how much the
  // answering is worth.
  if (SOOTHE) {
    const cross = live.find(needsSoothing);
    if (cross) return { x: cross.x, y: cross.y + STAND_AT_SEAT };
  }

  // A child out of its chair. Below the hand up, because a hand up becomes a
  // walkout and a child does not, and above standing at the hatch doing
  // nothing. The bot goes to every one of them, which is the ceiling of how
  // much the answering can be worth; a player who weighs it up will do less.
  if (SETTLE) {
    const kid = live.find(needsSettling);
    if (kid) return { x: kid.x, y: kid.y + STAND_AT_SEAT };
  }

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
  if (updateKitchen(g.kitchen, dt, g.d)) kitchenLearned(g.progress, g.d.kitchenHired);
  if (g.day.phase === 'service') {
    const every = spawnIntervalFor(g.day, g.d);
    g.spawnTimer -= dt;
    if (g.pending.length && g.spawnTimer < every - 1.1) {
      const t = g.pending.shift();
      const why = {};
      const r = spawnInto(g.parties, g.occupancy, g.rand, t, g.d, why, g.regulars);
      if (r) noteArrival(g.day, r.party.type.id);
      else if (why.full) g.wallet.turnedAway = (g.wallet.turnedAway || 0) + 1;
    }
    if (g.spawnTimer <= 0) {
      g.spawnTimer = every;
      const why = {};
      const r = spawnInto(g.parties, g.occupancy, g.rand, null, g.d, why, g.regulars);
      if (r) {
        noteArrival(g.day, r.party.type.id);
        if (r.companion) g.pending.push(r.companion);
      } else if (why.full) {
        g.wallet.turnedAway = (g.wallet.turnedAway || 0) + 1;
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
      const stepLen = Math.min(len,
        g.d.playerSpeed * (g.feverLeft > 0 ? FEVER.speed : 1) * dt);
      pl.x += (dx / len) * stepLen;
      pl.y += (dy / len) * stepLen;
      pl.moving = true;
      g.walked += stepLen;
    }
  }

  if (SOOTHE) {
    let heard = null;
    let gap = 76;
    for (const p of g.parties) {
      if (p.gone || !needsSoothing(p)) continue;
      const d = near(pl, p);
      if (d < gap) { gap = d; heard = p; }
    }
    if (heard) trySoothe(heard, dt, g.world);
  }

  if (SETTLE) {
    let kid = null;
    let gap = 76;
    for (const p of g.parties) {
      if (p.gone || !needsSettling(p)) continue;
      const d = near(pl, p);
      if (d < gap) { gap = d; kid = p; }
    }
    if (kid) trySettleChild(kid, dt, g.world);
  }

  g.cooldown = Math.max(0, g.cooldown - dt);
  if (g.cooldown <= 0) act(g);

  // Anybody lost ends the run, the same three ways the game ends it.
  const missed = g.wallet.walkouts + g.wallet.unpaid + (g.wallet.turnedAway || 0);
  if (missed > g.missSeen) { g.missSeen = missed; g.combo = 0; }

  // The fever. The bot spends it the moment it is full, which is the floor of
  // how well it can be played rather than the ceiling: a player who saves it
  // for the worst minute of the day gets more out of it than this does.
  // FEVER=0 never presses it, for measuring what it is worth.
  if (!FEVER_OFF && g.feverLeft <= 0 && g.fever >= FEVER.full
      && g.day.phase === 'service') {
    g.fever = 0;
    g.feverLeft = FEVER.seconds;
    g.feverUsed += 1;
  }
  if (g.feverLeft > 0) g.feverLeft = Math.max(0, g.feverLeft - dt);
  g.world.fever = g.feverLeft > 0;
  g.d.heat = g.world.fever ? FEVER.kitchen : 1;

  const held = [];
  if (pl.carry) held.push(pl.carry.dishId);
  for (const h of g.helpers) if (h.carry) held.push(h.carry.dishId);
  syncOrders(g.kitchen, g.parties, held, g.d);
  if (updateKitchen(g.kitchen, dt, g.d)) kitchenLearned(g.progress, g.d.kitchenHired);
  // No practice opening: this is a balance run, not a first-timer's day.
  if (g.day.phase === 'service') {
    const every = spawnIntervalFor(g.day, g.d);
    g.spawnTimer -= dt;
    if (g.pending.length && g.spawnTimer < every - 1.1) {
      const t = g.pending.shift();
      const why = {};
      const r = spawnInto(g.parties, g.occupancy, g.rand, t, g.d, why, g.regulars);
      if (r) noteArrival(g.day, r.party.type.id);
      else if (why.full) g.wallet.turnedAway = (g.wallet.turnedAway || 0) + 1;
    }
    if (g.spawnTimer <= 0) {
      g.spawnTimer = every;
      const why = {};
      const r = spawnInto(g.parties, g.occupancy, g.rand, null, g.d, why, g.regulars);
      if (r) {
        noteArrival(g.day, r.party.type.id);
        if (r.companion) g.pending.push(r.companion);
      } else if (why.full) {
        g.wallet.turnedAway = (g.wallet.turnedAway || 0) + 1;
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

// SOOTHE=0 to measure the shop that never answers anybody.
const SOOTHE = process.env.SOOTHE !== '0';
// COMBO=0 pays no run bonus, for measuring what the run is worth.
const COMBO_OFF = process.env.COMBO === '0';
const FEVER_OFF = process.env.FEVER === '0';

// EVENT=<id> gives every day the same kind of day, which is the only way to
// read one of them on its own: mixed in at its real odds a rainy day is one
// row in five and the noise swallows it. Unset, days roll as they do in play.
const EVENT = DAY_EVENTS[process.env.EVENT || ''] ? process.env.EVENT : null;

// The day's own weather reaches the shop the way it does in the game: through
// the derived numbers, remade each morning.
function reshape(g) {
  // A shop that moved last night is standing in a different room: the floor
  // has to be laid out again before anything is derived from it.
  if (g.progress.moved) {
    useLook(g.progress.shop.look || 'wood', g.progress.shop.size);
    g.moves = (g.moves || 0) + 1;
    g.progress.moved = null;
  }
  g.progress.day = g.day.number;
  g.d = applyEvent(derive(g.progress), g.day.event, g.rand);
  g.world.derived = g.d;
  g.helpers = createHelpers(g.d, g.helpers);
  g.kitchen.push = g.inKitchen ? pushLift(SHOP_SIZES[g.progress.shop.size], g.d.kitchenCrew, 'chef') : 1;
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
    // The bot keeps the owner's run the way the game does, so the table can
    // show what the combo is worth. A miss of any kind ends it, counted off
    // the wallet's totals exactly as main.js counts them.
    g.combo += 1;
    if (g.combo > g.bestCombo) g.bestCombo = g.combo;
    t.comboBonus = COMBO_OFF ? 0 : comboBonus(g.combo);
    if (g.feverLeft > 0) { t.feverServed = true; }
    else g.fever = Math.min(FEVER.full, g.fever + FEVER.perServe);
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
    turnedAway: (g.wallet.turnedAway || 0) - (before.turnedAway || 0),
    // The day's takings before the wages go out. `record.takings` was never a
    // field, so this fell through to the change in the balance — which has
    // the wages already taken off it, and the net column then took them off
    // again. Every reading of margin off this table was wrong by one day's
    // fixed cost.
    takings: rec.revenue !== undefined ? rec.revenue : g.wallet.money - before.money,
    cost: dailyCostOf(g.d),
    bestCombo: g.bestCombo,
    feverUsed: g.feverUsed,
    walked: Math.round(g.walked),
    money: g.wallet.money,
    satSum: rec.satSum || 0,
    satCount: rec.satCount || 0,
    complaints: rec.complaints || 0,
    fixed: rec.complaintsFixed || 0,
    comped: rec.comped || 0,
    goalsMet: rec.goalsMet || 0,
    goalPay: rec.goalPay || 0,
    reputation: g.progress.reputation,
  };
  noteShift(g.progress);
  startNextDay(g.day, g.world);
  if (process.env.GOALS === '0') g.day.goals = [];
  startDayRegulars(g.regulars);
  if (EVENT) g.day.event = EVENT;
  // What a player does on the settlement screen with money in hand: take on
  // another pair of hands, while two days' wages are still covered.
  if (HIRE) {
    while (g.progress.ops.staff < g.d.staffMax
      && g.wallet.money > STAFF.hireCost + STAFF.dailyWage * 2
      && buy(g.progress, 'staff', g.wallet)) {
      reshape(g);
    }
  }
  reshape(g);
  // SURVIVE=1 plays the settlement screen the way somebody trying to stay
  // open plays it: spend what is there, cheapest useful thing first, and keep
  // two days' wages back. A shop that banks its takings and buys nothing dies
  // to the rent, and a shop that spends to the last won is dead by Thursday.
  if (SURVIVE) {
    for (let i = 0; i < 6; i++) {
      const keep = dailyCostOf(g.d) * 2;
      // The move is held to a longer purse than anything else: a shop that
      // signs a bigger lease with two days in the bank has not moved, it has
      // changed where it goes under.
      const want = offers(g.progress)
        .filter((o) => !(NO_MOVE && o.id === 'move'))
        .find((o) => g.wallet.money - o.price
          > (o.id === 'move' ? dailyCostOf(g.d) * 6 : keep));
      if (!want || !buy(g.progress, want.id, g.wallet)) break;
      reshape(g);
    }
  }
  snapshotWallet(g.day, g.wallet);
  return out;
}

const OPS = [
  ['직접 · 알바 0', { staff: 0, order: 'inperson', pay: 'inperson' }],
  ['알바 1', { staff: 1, order: 'inperson', pay: 'inperson' }],
  ['알바 최대', { staff: 'max', order: 'inperson', pay: 'inperson' }],
  ['계산 키오스크만', { staff: 0, order: 'inperson', pay: 'kiosk' }],
  ['주방 한 명 더', { staff: 0, order: 'inperson', pay: 'inperson', kitchen: 'one' }],
  ['주방 가득', { staff: 0, order: 'inperson', pay: 'inperson', kitchen: 'fill' }],
  ['주방 가득 · 알바 1', { staff: 1, order: 'inperson', pay: 'inperson', kitchen: 'fill' }],
  ['주방에 들어가 지시 · 알바 1', { staff: 1, order: 'inperson', pay: 'inperson', inKitchen: true }],
  ['주방에 들어가 지시 · 알바 최대', { staff: 'max', order: 'inperson', pay: 'inperson', inKitchen: true }],
  ['주방에 들어가 지시 · 알바 0', { staff: 0, order: 'inperson', pay: 'inperson', inKitchen: true }],
  ['주방 가득 · 알바 최대 · 사장 주방', { staff: 'max', order: 'inperson', pay: 'inperson', kitchen: 'fill', inKitchen: true }],
  ['주방 가득 · 알바 최대', { staff: 'max', order: 'inperson', pay: 'inperson', kitchen: 'fill' }],
  // One question at a time: what each kitchen hire is worth on its own. They
  // all cook at the same rate, so what separates them is the wage and what
  // happens when somebody stands over them.
  ['주방 +없음', { staff: 1, order: 'inperson', pay: 'inperson', kitchen: [] }],
  ['주방 +설거지', { staff: 1, order: 'inperson', pay: 'inperson', kitchen: ['dish'] }],
  ['주방 +튀김', { staff: 1, order: 'inperson', pay: 'inperson', kitchen: ['fry'] }],
  ['주방 +요리사', { staff: 1, order: 'inperson', pay: 'inperson', kitchen: ['cook'] }],
  ['주방 +튀김+요리사', { staff: 1, order: 'inperson', pay: 'inperson', kitchen: ['fry', 'cook'] }],
  // Is anything else the shop sells worth its price? Same baseline every time:
  // one part-timer, the kitchen the shop came with, orders and payment taken
  // by hand. One thing changes per row.
  ['살것 기준', { staff: 1, order: 'inperson', pay: 'inperson', kitchen: [] }],
  ['살것 알바2', { staff: 2, order: 'inperson', pay: 'inperson', kitchen: [] }],
  ['살것 알바3', { staff: 3, order: 'inperson', pay: 'inperson', kitchen: [] }],
  ['살것 결제키오스크', { staff: 1, order: 'inperson', pay: 'kiosk', kitchen: [] }],
  ['살것 로봇1', { staff: 1, order: 'inperson', pay: 'inperson', kitchen: [], robots: 1 }],
  ['살것 로봇2', { staff: 1, order: 'inperson', pay: 'inperson', kitchen: [], robots: 2 }],
];

// Whoever the kitchen would still take, cheapest first.
function fillKitchen(size) {
  const s = SHOP_SIZES[size];
  const room = s.kitchenMax - s.kitchenCrew.length;
  return KITCHEN_ROLE_IDS
    .filter((id) => !KITCHEN_ROLES[id].permanent && !s.kitchenCrew.includes(id))
    .sort((a, b) => KITCHEN_ROLES[a].hireCost - KITCHEN_ROLES[b].hireCost)
    .slice(0, room);
}
const HIRE = process.argv.includes('--hire');
const DISHES = Number(process.env.DISHES || 0);
const DISH_IDS = (process.env.DISH_IDS || '').split(',').filter(Boolean);
// SURVIVE=1 asks a different question from the rest of this file: not what a
// shop earns in three days, but how many days it lasts before it cannot pay
// for its own opening.
const SURVIVE = !!process.env.SURVIVE;
const NO_MOVE = process.env.MOVE === '0';
const DAYS = Number(process.env.DAYS || 3);
// Twelve runs of three days is quick but loose: the same settings measured
// twice came back four to five per cent apart, so a gap under about a tenth
// is the bot moving, not the shop. Raise RUNS before trusting a close call.
const RUNS = Number(process.env.RUNS || 12);

// ONLY=<text> runs just the rows whose name contains it, so one question can
// be asked with a big enough sample to answer it.
const ONLY = process.env.ONLY || '';
for (const [opsName, baseOps] of OPS.filter(([n]) => n.includes(ONLY))) {
  const ops0 = baseOps;
  console.log(`\n=== ${opsName} ===`);
  console.log('평    시작금   고정비/일  처리팀/일  이탈/일  문전/일  최고연속 피버/일  단골  단골방문  목표달성  목표금/일  매출/일   손익/일   이동px/일  마지막잔액  응대  평판  불만/일 응대율 서비스/일'
    + (SURVIVE ? '  버틴날' : ''));
  // SIZE=small runs one shop size on its own, so a question about one of
  // them can be asked with enough runs to be worth answering.
  const sizes = process.env.SIZE ? [process.env.SIZE] : ['small', 'mid', 'large'];
  for (const size of sizes) {
    let ops = ops0;
    const s = SHOP_SIZES[size];
    const max = s.staffMax;
    if (ops.staff === 'max') ops = { ...ops, staff: max };
    if (ops.kitchen === 'fill') ops = { ...ops, kitchen: fillKitchen(size) };
    if (ops.kitchen === 'one') ops = { ...ops, kitchen: fillKitchen(size).slice(0, 1) };
    if (ops.staff > max) { console.log(`${s.pyeong}평  (알바 ${ops.staff}명 불가)`); continue; }
    const hand = inHandOf({ size, ...ops });
    // CEILING=1 runs the kit anyway, to ask what the shop could do if the
    // money were there. The answer tells you whether a shop that cannot be
    // afforded on day one is held back by its price or by its shape.
    if (hand < 0 && !process.env.CEILING) { console.log(`${s.pyeong}평  (시작 자금 부족)`); continue; }
    let served = 0; let walk = 0; let take = 0; let net = 0; let walked = 0; let end = 0;
    let satSum = 0; let satCount = 0; let rep = 0; let lasted = 0;
    let gripes = 0; let fixed = 0; let comped = 0; let door = 0; let combo = 0; let fever = 0;
    // The book of regulars at the end of each day, and the visits on it: a
    // shop whose book is four people who have each been in once is not the
    // shop a book of four nine-timers is, and the two read the same without
    // the second figure.
    let book = 0; let visits = 0; let gmet = 0; let gpay = 0;
    for (let r = 0; r < RUNS; r++) {
      const g = build(size, ops, 1234 + r * 7919);
      for (let dyn = 0; dyn < DAYS; dyn++) {
        if (g.progress.closed) { lasted += dyn; break; }
        if (dyn === DAYS - 1) lasted += DAYS;
        const o = runDay(g);
        served += o.served; walk += o.walkouts; take += o.takings; door += o.turnedAway;
        net += o.takings - o.cost; walked += o.walked;
        satSum += o.satSum; satCount += o.satCount;
        gripes += o.complaints; fixed += o.fixed; comped += o.comped;
        combo += o.bestCombo; fever += o.feverUsed;
        gmet += o.goalsMet; gpay += o.goalPay;
        book += g.regulars ? g.regulars.list.length : 0;
        visits += g.regulars ? g.regulars.list.reduce((a, r) => a + r.visits, 0) : 0;
        g.bestCombo = 0; g.combo = 0; g.feverUsed = 0; g.fever = 0; g.feverLeft = 0;
      }
      end += g.wallet.money;
      rep += g.progress.reputation;
    }
    const n = RUNS * DAYS;
    const f = (v) => Math.round(v).toLocaleString().padStart(8);
    console.log(
      `${String(s.pyeong).padStart(2)}평 ${f(hand)} ${f(dailyCostOf(derive(Object.assign(createProgress(), { day: Number(process.env.FROM_DAY || 1), shop: { size, owner: 'owner', look: 'wood' }, ops: { ...createProgress().ops, ...ops } }))))}`
      + ` ${(served / n).toFixed(1).padStart(8)} ${(walk / n).toFixed(1).padStart(7)}`
      + ` ${(door / n).toFixed(1).padStart(7)}`
      + ` ${(combo / n).toFixed(1).padStart(6)}`
      + ` ${(fever / n).toFixed(1).padStart(5)}`
      + ` ${(book / n).toFixed(1).padStart(5)}`
      + ` ${(book ? visits / book : 0).toFixed(1).padStart(8)}`
      + ` ${(gmet / n).toFixed(2).padStart(8)}`
      + ` ${Math.round(gpay / n).toLocaleString().padStart(9)}`
      + ` ${f(take / n)} ${f(net / n)} ${f(walked / n)} ${f(end / RUNS)}`
      + ` ${(satCount ? satSum / satCount : 0).toFixed(2).padStart(5)}`
      + ` ${(rep / RUNS).toFixed(2).padStart(5)}`
      + ` ${(gripes / n).toFixed(1).padStart(6)}`
      + ` ${(gripes ? fixed / gripes : 0).toFixed(2).padStart(5)}`
      + ` ${Math.round(comped / n).toLocaleString().padStart(7)}`
      + (SURVIVE ? ` ${(lasted / RUNS).toFixed(1).padStart(6)}일` : ''),
    );
  }
}
