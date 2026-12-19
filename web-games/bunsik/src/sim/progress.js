// What the shop can do right now, and what it costs to run.
//
// Two kinds of spending live here and they behave differently on purpose:
//  - equipment is bought once (levels)
//  - people and machines are decisions you keep paying for (ops)

import { UPGRADES, UPGRADE_IDS, costAt, maxLevel, valueAt } from '../data/upgrades.js';
import { ORDER_MODES, PAY_MODES, STAFF, ROBOT, BONUS, MORALE } from '../data/operations.js';
import { MENU } from '../data/menu.js';
import { shopSize, DEFAULT_SHOP_SIZE } from '../data/shops.js';
import { DEFAULT_LOOK } from '../data/looks.js';
import { OWNER_CHOICES } from '../data/sprites.js';

export function createProgress() {
  const levels = {};
  for (const id of UPGRADE_IDS) levels[id] = 0;
  return {
    levels,
    ops: { order: 'inperson', pay: 'inperson', staff: 0, robots: 0 },
    morale: MORALE.start,
    // Chosen before the first customer, and never changed after.
    shop: { size: DEFAULT_SHOP_SIZE, owner: OWNER_CHOICES[0], look: DEFAULT_LOOK },
  };
}

export function levelOf(progress, id) { return progress.levels[id] || 0; }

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

export function derive(progress) {
  const ops = progress.ops;
  const size = shopSize(progress.shop?.size);
  const dishes = new Set();
  for (const dish of Object.values(MENU)) {
    if (!dish.unlockCost || valueAt(dish.id, levelOf(progress, dish.id))) dishes.add(dish.id);
  }

  const orderMode = ORDER_MODES[ops.order];
  const payMode = PAY_MODES[ops.pay];
  return {
    dishes,
    size,
    owner: progress.shop?.owner || OWNER_CHOICES[0],
    morale: moraleOf(progress),
    // The shop came with tables; the upgrade adds to them, up to what the
    // floor can physically hold.
    tableCount: Math.min(size.tables + valueAt('tables', levelOf(progress, 'tables')),
      size.maxTables),
    barCount: size.barSeats,
    staffMax: size.staffMax,
    robotMax: size.robotMax,
    rent: size.dailyRent,
    cookMult: valueAt('griddle', levelOf(progress, 'griddle')),
    outputCap: valueAt('pass', levelOf(progress, 'pass')),
    // What the kitchen behind the wall can do. How many plates it has on at
    // once is the shop you signed for; how fast it works them is 1 until the
    // owner goes back there and pushes.
    hobs: size.hobs,
    kitchenCrew: size.kitchenCrew,
    kitchenRate: size.kitchenRate,
    playerSpeed: valueAt('shoes', levelOf(progress, 'shoes')),
    takeaway: valueAt('takeaway', levelOf(progress, 'takeaway')),
    orderMode,
    payMode,
    staff: ops.staff,
    robots: ops.robots,
    dailyCost: size.dailyRent + ops.staff * STAFF.dailyWage + ops.robots * ROBOT.dailyUpkeep
      + (orderMode.dailyUpkeep || 0) + (payMode.dailyUpkeep || 0),
  };
}

// --- buying ---------------------------------------------------------------

export function buy(progress, id, wallet) {
  const ops = progress.ops;
  const size = shopSize(progress.shop?.size);

  if (id === 'order_kiosk') {
    if (ops.order === 'kiosk' || wallet.money < ORDER_MODES.kiosk.cost) return false;
    wallet.money -= ORDER_MODES.kiosk.cost;
    ops.order = 'kiosk';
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
    return true;
  }
  if (id === 'staff_fire') {
    if (ops.staff <= 0) return false;
    ops.staff -= 1;                 // no cost, and no refund either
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

// The machines that change how an order is taken and how it is paid for.
function kioskOffers(progress) {
  const ops = progress.ops;
  const list = [];
  if (ops.order !== 'kiosk') {
    list.push({
      id: 'order_kiosk', ...named(ORDER_MODES.kiosk),
      price: ORDER_MODES.kiosk.cost, level: 0, max: 1, daily: ORDER_MODES.kiosk.dailyUpkeep,
    });
  }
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
      hint: 'Saves the daily wage from tomorrow.',
      hintKo: '내일부터 일당이 안 나간다.',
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
// one of each.
export function offers(progress, limit = 5) {
  const byPrice = (a, b) => a.price - b.price;
  const kit = equipmentOffers(progress).sort(byPrice);
  const queues = [
    crewOffers(progress),
    kit.filter((o) => UPGRADES[o.id] && UPGRADES[o.id].menu),
    kioskOffers(progress),
    kit.filter((o) => !UPGRADES[o.id] || !UPGRADES[o.id].menu),
  ];

  const out = [];
  while (out.length < limit && queues.some((q) => q.length)) {
    for (const q of queues) {
      if (!q.length || out.length >= limit) continue;
      out.push(q.shift());
    }
  }
  return out;
}
