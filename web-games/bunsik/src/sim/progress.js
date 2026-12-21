// What the shop can do right now, and what it costs to run.
//
// Two kinds of spending live here and they behave differently on purpose:
//  - equipment is bought once (levels)
//  - people and machines are decisions you keep paying for (ops)

import { UPGRADES, UPGRADE_IDS, costAt, maxLevel, valueAt } from '../data/upgrades.js';
import {
  ORDER_MODES, PAY_MODES, STAFF, ROBOT, BONUS, MORALE, REPUTATION,
} from '../data/operations.js';
import { MENU } from '../data/menu.js';
import {
  shopSize, DEFAULT_SHOP_SIZE, rentFor, NEXT_SIZE, MOVE_COST, SHOP_SIZE_IDS,
  seatsOf, RENT,
} from '../data/shops.js';
import {
  KITCHEN_ROLES, KITCHEN_ROLE_IDS, crewOf, paceOf, kitchenWages,
} from '../data/kitchen-crew.js';
import { DEFAULT_LOOK } from '../data/looks.js';
import { OWNER_CHOICES } from '../data/sprites.js';
import { makeHand, kitchenLift } from '../data/crew-skill.js';
import { createForm } from './goals.js';

export function createProgress() {
  const levels = {};
  for (const id of UPGRADE_IDS) levels[id] = 0;
  return {
    levels,
    // `kitchen` is who was taken on for the kitchen, on top of whoever the
    // shop came with. Never the head cook: he is the shop.
    ops: { order: 'inperson', pay: 'inperson', staff: 0, robots: 0, kitchen: [] },
    morale: MORALE.start,
    reputation: REPUTATION.start,
    // Chosen before the first customer, and never changed after.
    // `leaseFrom` is the day this lease was signed, which is what the rent
    // is worked out from rather than the day count: a shop that moved on day
    // thirty is a new tenant on day thirty, and pays what a new tenant pays.
    shop: {
      size: DEFAULT_SHOP_SIZE, owner: OWNER_CHOICES[0], look: DEFAULT_LOOK,
      leaseFrom: 1,
    },
    // Which day the shop is on, and how many settlements in a row it has
    // finished owing money. Both live here rather than on the day because
    // both outlive a day: the rent is worked out from the first and the shop
    // is shut on the second.
    day: 1,
    arrears: 0,
    // The day a free pair of hands turns up, earned at the books the night
    // before. One day only, and never more than one, so it is help with a
    // hard day rather than a part-timer nobody pays for.
    extraHand: 0,
    // The high scores. Nothing in the shop reads these — they buy nothing and
    // unlock nothing — and that is the point: they are the only line on the
    // settlement that is about the person playing rather than the business.
    best: { net: 0, served: 0, combo: 0 },
    // What the shop has been managing lately, which is what the day's goals
    // are set against. Kept here rather than on the day because it is an
    // average of the week, and a day is one night of it.
    form: createForm(),
    // Who is on the floor, one entry a part-timer, in the order they were
    // taken on. Kept beside `ops.staff` rather than replacing it: the count
    // is what the shop is paying for and every screen reads it, and this is
    // who those wages are going to.
    hands: [],
    nextHand: 1,
    // And how long each hired hand in the kitchen has been back there, by
    // role. The head cook is not in here: he is the shop, and he came with
    // it knowing the job.
    kitchenJobs: {},
  };
}

export function levelOf(progress, id) { return progress.levels[id] || 0; }

// The hands on the floor, kept the same length as the count the shop is
// paying for. A save from before anybody was remembered, or one that has
// been got at, simply comes back with green hands rather than with none.
export function handsFor(progress, count) {
  if (!Array.isArray(progress.hands)) progress.hands = [];
  const hands = progress.hands;
  while (hands.length > count) hands.pop();
  while (hands.length < count) {
    hands.push(makeHand(progress.nextHand = (progress.nextHand || 1) + 1));
  }
  return hands;
}

// Who leaves when the shop lets somebody go: the one who has done the least.
function greenestOut(progress) {
  const hands = Array.isArray(progress.hands) ? progress.hands : [];
  if (!hands.length) return null;
  let at = 0;
  for (let i = 1; i < hands.length; i++) {
    if ((hands[i].jobs || 0) < (hands[at].jobs || 0)) at = i;
  }
  return hands.splice(at, 1)[0];
}

// A plate came off the heat, so everybody back there has made one more.
// Counted per plate rather than per second: a kitchen standing idle teaches
// nobody anything, which is what makes a quiet week a week nobody improves.
export function kitchenLearned(progress, hired) {
  if (!progress || !hired || !hired.length) return;
  if (!progress.kitchenJobs) progress.kitchenJobs = {};
  for (const id of hired) {
    progress.kitchenJobs[id] = (progress.kitchenJobs[id] || 0) + 1;
  }
}

// Another day on their feet, for everyone on the books. Only used to say how
// long somebody has been here; the learning is in the jobs.
export function noteShift(progress) {
  if (!progress || !Array.isArray(progress.hands)) return;
  for (const h of progress.hands) h.shifts = (h.shifts || 0) + 1;
}

// What the hired hands in the kitchen are worth tonight, as one figure. The
// head cook is not counted: the shop came with him.
export function kitchenSkillOf(progress, hired) {
  const jobs = progress.kitchenJobs || {};
  if (!hired.length) return 1;
  let sum = 0;
  for (const id of hired) sum += kitchenLift(jobs[id] || 0);
  return sum / hired.length;
}

// Who was taken on for the kitchen. A save from before there was anybody to
// take on, or one naming somebody this build has never heard of, simply has
// nobody: the shop still comes with whoever the lease came with.
export function hiredKitchen(progress) {
  const list = progress.ops?.kitchen;
  if (!Array.isArray(list)) return [];
  return KITCHEN_ROLE_IDS.filter((id) => list.includes(id) && !KITCHEN_ROLES[id].permanent);
}

// Whether this is somebody the shop could still take on: a real role, not the
// head cook, not already back there, and the kitchen not already full.
export function canHireKitchen(progress, id) {
  const size = shopSize(progress.shop?.size);
  const role = KITCHEN_ROLES[id];
  if (!role || role.permanent) return false;
  const hired = hiredKitchen(progress);
  if (size.kitchenCrew.includes(id) || hired.includes(id)) return false;
  return crewOf(size, hired).length < size.kitchenMax;
}

// What the room says about the place, 0 to 1. Carried between days: it is the
// only thing besides the money that a day leaves behind.
export function reputationOf(progress) {
  const r = progress.reputation;
  return typeof r === 'number' ? Math.max(0, Math.min(1, r)) : REPUTATION.start;
}

export function moraleOf(progress) {
  const m = progress.morale;
  return typeof m === 'number' ? Math.max(0, Math.min(1, m)) : MORALE.start;
}

// A bonus is paid per head, so it costs what the crew costs.
export function bonusCost(progress) {
  return (progress.ops.staff || 0) * BONUS.perHead;
}

// A day on your feet takes something out of anybody. Called once, when the
// shutters come down, so a bonus paid tonight is felt tomorrow and not before.
export function restDay(progress) {
  progress.morale = Math.max(0, moraleOf(progress) + MORALE.perDay);
  return progress.morale;
}
export function isMaxed(progress, id) { return levelOf(progress, id) >= maxLevel(id); }

export function priceOf(progress, id) {
  if (isMaxed(progress, id)) return null;
  return costAt(id, levelOf(progress, id));
}

// How long the shop has been in this room, counted from the day the lease
// was signed. A save from before shops could move reads day one, which is
// what it was already paying.
export function leaseDayOf(progress) {
  const day = progress.day || 1;
  const from = progress.shop?.leaseFrom || 1;
  return Math.max(1, day - from + 1);
}

// The bigger room this shop could move into, and what the key money on it
// comes to. Null once there is nowhere left to go.
export function nextShop(progress) {
  const to = NEXT_SIZE[progress.shop?.size || DEFAULT_SHOP_SIZE];
  if (!to) return null;
  return { to, price: MOVE_COST[to] };
}

export function derive(progress) {
  const ops = progress.ops;
  const size = shopSize(progress.shop?.size);
  // What the shop is paying for the room this week. `progress.day` is kept in
  // step with the day count by whoever opens the shop, because the rent is the
  // one derived number that depends on how long the place has been open.
  const leaseDay = leaseDayOf(progress);
  const rent = rentFor(size, leaseDay);
  const dishes = new Set();
  for (const dish of Object.values(MENU)) {
    if (!dish.unlockCost || valueAt(dish.id, levelOf(progress, dish.id))) dishes.add(dish.id);
  }

  const orderMode = ORDER_MODES[ops.order];
  const payMode = PAY_MODES[ops.pay];
  const hired = hiredKitchen(progress);
  const crew = crewOf(size, hired);
  const pace = paceOf(size, crew);
  return {
    dishes,
    size,
    owner: progress.shop?.owner || OWNER_CHOICES[0],
    morale: moraleOf(progress),
    reputation: reputationOf(progress),
    // The shop came with tables; the upgrade adds to them, up to what the
    // floor can physically hold.
    // How long this lease has run, which is not how long the shop has been
    // open once it has moved.
    leaseDay,
    tableCount: Math.min(size.tables + valueAt('tables', levelOf(progress, 'tables')),
      size.maxTables),
    barCount: size.barSeats,
    staffMax: size.staffMax,
    robotMax: size.robotMax,
    rent,
    cookMult: valueAt('griddle', levelOf(progress, 'griddle')),
    outputCap: valueAt('pass', levelOf(progress, 'pass')),
    // What the kitchen behind the wall can do. How many plates it has on at
    // once is the shop you signed for; how fast it works them is 1 until the
    // owner goes back there and pushes.
    hobs: size.hobs,
    kitchenCrew: crew,
    kitchenHired: hired,
    // How fast the kitchen works, and how much of that is people who have
    // been back there a while. A hired hand who started this morning is
    // worth less than the same hand next week.
    kitchenPace: pace,
    kitchenSkill: kitchenSkillOf(progress, hired),
    // What one hob turns out. Spelt this way round because the kitchen works
    // its hobs in parallel: a kitchen that can turn out eight tenths of a
    // plate a second across three hobs moves each of them at a bit over a
    // quarter, and the plates arrive together rather than one at a time.
    kitchenRate: pace * kitchenSkillOf(progress, hired) / Math.max(1, size.hobs),
    playerSpeed: valueAt('shoes', levelOf(progress, 'shoes')),
    takeaway: valueAt('takeaway', levelOf(progress, 'takeaway')),
    selfbar: valueAt('selfbar', levelOf(progress, 'selfbar')),
    orderMode,
    payMode,
    staff: ops.staff,
    // Who those wages are going to. Handed out whole so the floor can bind
    // each part-timer to the same person every morning.
    hands: handsFor(progress, ops.staff),
    staffBonus: progress.extraHand && progress.extraHand === (progress.day || 1) ? 1 : 0,
    robots: ops.robots,
    dailyCost: rent + ops.staff * STAFF.dailyWage + ops.robots * ROBOT.dailyUpkeep
      + kitchenWages(hired)
      + (orderMode.dailyUpkeep || 0) + (payMode.dailyUpkeep || 0),
  };
}

// --- buying ---------------------------------------------------------------

export function buy(progress, id, wallet) {
  const ops = progress.ops;
  const size = shopSize(progress.shop?.size);

  // Taking the bigger place. Everything the shop has built comes with it:
  // the part-timers and what they have learned, the book of regulars, every
  // upgrade bought. What does not come is the rent, which starts again at
  // the new room's opening figure, and whichever kitchen hands the new lease
  // already covers — nobody should go on paying a wage the bigger shop
  // includes.
  if (id === 'move') {
    const next = nextShop(progress);
    if (!next || wallet.money < next.price) return false;
    wallet.money -= next.price;
    const to = shopSize(next.to);
    progress.shop = {
      ...progress.shop, size: next.to, leaseFrom: (progress.day || 1) + 1,
    };
    if (Array.isArray(ops.kitchen)) {
      ops.kitchen = ops.kitchen.filter((who) => !to.kitchenCrew.includes(who));
    }
    // What the floor has to show tomorrow morning. Read and cleared by
    // whoever opens the shop.
    progress.moved = { from: size.id, to: next.to, day: (progress.day || 1) + 1 };
    return true;
  }
  if (id === 'pay_kiosk') {
    if (ops.pay === 'kiosk' || wallet.money < PAY_MODES.kiosk.cost) return false;
    wallet.money -= PAY_MODES.kiosk.cost;
    ops.pay = 'kiosk';
    return true;
  }
  if (id === 'staff') {
    if (ops.staff >= size.staffMax || wallet.money < STAFF.hireCost) return false;
    wallet.money -= STAFF.hireCost;
    ops.staff += 1;
    handsFor(progress, ops.staff);
    return true;
  }
  if (id === 'staff_fire') {
    if (ops.staff <= 0) return false;
    ops.staff -= 1;                 // no cost, and no refund either
    // The greenest one goes. Which of them leaves is a real decision and the
    // shop makes it the kind way: what a fortnight taught somebody is not
    // thrown away to save six thousand won, and a player who hires for a
    // festival and lets the extra hand go on Monday keeps the one who knows
    // the room.
    greenestOut(progress);
    return true;
  }
  // Somebody for the kitchen. The id carries who: kcrew_prep takes one on,
  // kcrew_prep_fire lets them go again.
  if (id.startsWith('kcrew_')) {
    const fire = id.endsWith('_fire');
    const who = id.slice(6, fire ? -5 : undefined);
    const role = KITCHEN_ROLES[who];
    if (!role || role.permanent) return false;
    if (!Array.isArray(ops.kitchen)) ops.kitchen = [];
    if (fire) {
      const at = ops.kitchen.indexOf(who);
      if (at < 0) return false;
      ops.kitchen.splice(at, 1);       // no cost, and no refund either
      // Everything they learned back there goes with them. Taking the same
      // role on again tomorrow is taking on somebody new.
      if (progress.kitchenJobs) delete progress.kitchenJobs[who];
      return true;
    }
    if (!canHireKitchen(progress, who) || wallet.money < role.hireCost) return false;
    wallet.money -= role.hireCost;
    ops.kitchen.push(who);
    if (!progress.kitchenJobs) progress.kitchenJobs = {};
    progress.kitchenJobs[who] = 0;
    return true;
  }
  if (id === 'bonus') {
    const due = bonusCost(progress);
    if (!due || wallet.money < due) return false;
    wallet.money -= due;
    progress.morale = Math.min(1, moraleOf(progress) + BONUS.lift);
    return true;
  }
  if (id === 'robot') {
    if (ops.robots >= size.robotMax || wallet.money < ROBOT.cost) return false;
    wallet.money -= ROBOT.cost;
    ops.robots += 1;
    return true;
  }

  // A name this build has never heard of buys nothing, rather than throwing.
  // A save, a stale screen or a test can still ask for the order kiosk, which
  // was taken out, and asking for something that is not for sale is a no.
  if (!UPGRADES[id]) return false;
  const price = priceOf(progress, id);
  if (price === null || wallet.money < price) return false;
  wallet.money -= price;
  progress.levels[id] += 1;
  return true;
}

// --- what to show on the settlement screen --------------------------------

// An offer carries both names, so the settlement screen can be read in
// either language without this file knowing which one is on.
function named(src) {
  return { label: src.label, labelKo: src.labelKo, hint: src.hint, hintKo: src.hintKo };
}

// The machine that changes how a meal is paid for.
function kioskOffers(progress) {
  const ops = progress.ops;
  const list = [];
  if (ops.pay !== 'kiosk') {
    list.push({
      id: 'pay_kiosk', ...named(PAY_MODES.kiosk),
      price: PAY_MODES.kiosk.cost, level: 0, max: 1, daily: PAY_MODES.kiosk.dailyUpkeep,
    });
  }
  return list;
}

// Who works the floor with you.
function crewOffers(progress) {
  const ops = progress.ops;
  const size = shopSize(progress.shop?.size);
  const list = [];

  if (ops.staff < size.staffMax) {
    list.push({
      id: 'staff', ...named(STAFF),
      price: STAFF.hireCost, level: ops.staff, max: size.staffMax, daily: STAFF.dailyWage,
    });
  }
  if (ops.staff > 0) {
    list.push({
      id: 'staff_fire', label: 'Let A Part-Timer Go', labelKo: '알바 내보내기',
      hint: 'Saves the daily wage. The greenest hand goes, and takes their training.',
      hintKo: '내일부터 일당이 안 나간다. 가장 덜 익은 사람이 나가고, 쌓인 숙련도 같이 사라진다.',
      price: 0, level: ops.staff, max: size.staffMax, daily: -STAFF.dailyWage, refund: true,
    });
  }
  if (ops.robots < size.robotMax) {
    list.push({
      id: 'robot', ...named(ROBOT),
      price: ROBOT.cost, level: ops.robots, max: size.robotMax, daily: ROBOT.dailyUpkeep,
    });
  }
  if (ops.staff > 0 && moraleOf(progress) < 1) {
    const bonus = {
      id: 'bonus', ...named(BONUS),
      price: bonusCost(progress), level: 0, max: 1, daily: 0,
    };
    // Only a handful of offers fit on the screen. A bonus is worth one of
    // those places when the crew is about to stop pulling its weight, and
    // not when they are fine.
    if (moraleOf(progress) < MORALE.willTend + 0.15) list.unshift(bonus);
    else list.push(bonus);
  }

  return list;
}

// Who you could put in the kitchen, and who you could take back out.
//
// One at a time: the settlement screen has a handful of rows and a kitchen
// with three empty places would take all of them. The cheapest hand the shop
// has not got yet is the one worth showing, because it is the one that
// answers the question the shop is asking tonight.
function kitchenOffers(progress) {
  const size = shopSize(progress.shop?.size);
  const hired = hiredKitchen(progress);
  const list = [];

  const open = KITCHEN_ROLE_IDS
    .filter((id) => canHireKitchen(progress, id))
    .sort((a, b) => KITCHEN_ROLES[a].hireCost - KITCHEN_ROLES[b].hireCost);
  if (open.length) {
    const role = KITCHEN_ROLES[open[0]];
    list.push({
      id: `kcrew_${role.id}`, ...named(role),
      price: role.hireCost,
      level: crewOf(size, hired).length, max: size.kitchenMax,
      daily: role.dailyWage,
    });
  }
  if (hired.length) {
    const role = KITCHEN_ROLES[hired[hired.length - 1]];
    list.push({
      id: `kcrew_${role.id}_fire`,
      label: `Let The ${role.label} Go`, labelKo: `${role.labelKo} 내보내기`,
      hint: 'Saves the daily wage from tomorrow. The kitchen slows down.',
      hintKo: '내일부터 일당이 안 나간다. 대신 주방이 느려진다.',
      price: 0,
      level: crewOf(size, hired).length, max: size.kitchenMax,
      daily: -role.dailyWage, refund: true,
    });
  }
  return list;
}

function equipmentOffers(progress) {
  const d = derive(progress);
  return UPGRADE_IDS
    .filter((id) => !isMaxed(progress, id))
    .filter((id) => id !== 'tables' || d.tableCount < d.size.maxTables)
    .map((id) => ({
      id,
      ...named(UPGRADES[id]),
      price: priceOf(progress, id),
      level: levelOf(progress, id),
      max: maxLevel(id),
      daily: 0,
    }));
}

// Staffing decisions first, because they are the ones that change how a day
// feels; then equipment, cheapest first.
// Three kinds of spending compete for the same few rows, so they take turns
// instead of the cheapest kind crowding the others out: with a dozen dishes
// still to unlock, a list sorted purely by price would never show a kiosk or a
// bigger pass again.
// Only five rows fit on the settlement screen, and the round robin below
// hands one place to each queue in turn. With the kiosks and the hiring in a
// single queue the two kiosks always sat at the front of it, so a part-timer
// and a serving robot never once appeared on the screen that sells them until
// both kiosks had been bought. They are two queues now, and every night shows
// one of each. The kitchen is a fifth, for the same reason: a shop that can
// be made faster by hiring somebody should say so on the screen where the
// money is spent, and not only to whoever thought to look.
// The bigger place, as a row on the settlement screen.
//
// It appears only once the shop has outgrown the room, and not a night
// earlier. Two things say so: the floor is at its table ceiling, so there is
// nowhere left to put anybody, or the rent on this lease has climbed as far
// as it is going to, so the room has stopped being the cheap one.
//
// An earlier version put it up the first time the rent moved, around day
// five. Measured over 120 days that was a trap: the settlement bot took it
// the moment it could afford it, and shops that had been lasting 86 and 105
// days died at 58 and 55, because the key money was the buffer and the new
// room was dearer. A row that the screen puts first has to be a row the shop
// is ready for.
function moveOffer(progress) {
  const next = nextShop(progress);
  if (!next) return null;
  const size = shopSize(progress.shop?.size);
  const d = derive(progress);
  const capped = d.rent >= rentFor(size, 1e6);
  const full = d.tableCount >= size.maxTables;
  if (!capped && !full) return null;
  const to = shopSize(next.to);
  return {
    id: 'move',
    label: `Move To The ${to.label}`,
    labelKo: `${to.labelKo}로 옮기기`,
    hint: `${seatsOf(to)} seats · rent from ${to.dailyRent.toLocaleString()}`,
    hintKo: `자리 ${seatsOf(to)}개 · 월세 ${to.dailyRent.toLocaleString()}원부터`,
    price: next.price, level: SHOP_SIZE_IDS.indexOf(size.id) + 1, max: SHOP_SIZE_IDS.length,
    daily: 0, move: true,
  };
}

export function offers(progress, limit = 5) {
  const byPrice = (a, b) => a.price - b.price;
  const kit = equipmentOffers(progress).sort(byPrice);
  const queues = [
    crewOffers(progress),
    kit.filter((o) => UPGRADES[o.id] && UPGRADES[o.id].menu),
    kitchenOffers(progress),
    kioskOffers(progress),
    kit.filter((o) => !UPGRADES[o.id] || !UPGRADES[o.id].menu),
  ];

  const move = moveOffer(progress);
  const out = [];
  while (out.length < limit - (move ? 1 : 0) && queues.some((q) => q.length)) {
    for (const q of queues) {
      if (!q.length || out.length >= limit - (move ? 1 : 0)) continue;
      out.push(q.shift());
    }
  }
  // At the top, where the eye goes first.
  if (move) out.unshift(move);
  return out;
}

// Today against the best day there has ever been. Returns which records were
// broken, so the books can say so once and then keep the new figure.
export function recordDay(progress, record) {
  if (!progress.best) progress.best = { net: 0, served: 0, combo: 0 };
  const b = progress.best;
  const broke = {
    net: record.net > b.net && record.net > 0,
    served: record.served > b.served,
    combo: (record.bestCombo || 0) > b.combo,
  };
  b.net = Math.max(b.net, record.net);
  b.served = Math.max(b.served, record.served);
  b.combo = Math.max(b.combo, record.bestCombo || 0);
  return broke;
}
