// Headless checks for the shop simulation. No canvas, no browser.
//   node test/loop-test.mjs
//
// Covers the service loop, the relationships between customers, the business
// day, and the operating choices (staff, robots, kiosks) that decide how a day
// actually plays and what it costs.

import { TOTAL_SEATS, BAR } from '../src/sim/layout.js';
import { MOVE_COST, seatsOf } from '../src/data/shops.js';
import {
  createKitchen, updateKitchen, syncOrders, takeFromShelf, takeWanted, putBack,
  clearKitchen, onShelf, FULL_SHOP, handState, SET_DOWN, SET_RELEASE,
  holdPush, COAST,
} from '../src/sim/kitchen.js';
import { createWallet, satisfactionOf, dailyCostOf, settleBill, roomPressureFor } from '../src/sim/economy.js';
import { COMBO, comboBonus, comboStep } from '../src/data/heat.js';
import { REGULARS, patienceLift, payLift } from '../src/data/regulars.js';
import {
  GOALS, GOAL_COUNT, GOAL_GROUPS, GOAL_PAY, GOAL_SWEEP,
} from '../src/data/goals.js';
import {
  createForm, noteForm, rollGoals, goalMet, goalLost, settleGoals,
} from '../src/sim/goals.js';
import {
  SKILL, skillOf, speedLift, waitLift, kitchenLift,
} from '../src/data/crew-skill.js';
import {
  createRegulars, startDayRegulars, dueBack, remember, forget, snub,
} from '../src/sim/regulars.js';
import {
  spawnInto, updateParty, tryServe, tryTakeOrder, tryCollect,
  needsOrderTaken, needsCollecting,
} from '../src/sim/customer.js';
import { CUSTOMER_TYPES, CUSTOMER_IDS, canServe } from '../src/data/customers.js';
import { MENU } from '../src/data/menu.js';
import {
  createDay, updateDay, startNextDay, snapshotWallet, noteArrival,
  spawnIntervalFor, DAY_LENGTH, CLOSING_GRACE,
  RUSHES, RUSH_BONUS, RUSH_WARN, rushAt, rushComing, throughDay,
} from '../src/sim/day.js';
import {
  hitNextButton, NEXT_BUTTON, REWARD_BUTTON, hitRewardButton, rewardOffered,
  hitUpgrade, upgradeRowRect, onScreen,
} from '../src/render/settlement.js';
import {
  createProgress, derive, offers, buy, priceOf, canHireKitchen, recordDay,
  kitchenLearned, nextShop,
} from '../src/sim/progress.js';
import {
  KITCHEN_ROLES, pushLift, rushOf, breakRate, warmth, BREAKAGE,
} from '../src/data/kitchen-crew.js';
import {
  canGoThrough, wayIn, wayOut, createKitchenView, kitchenGoal, updateKitchenView,
  crewSpot, roleAt, WAY_IN, FLOOR_FROM, LINE_Y, PUSH_REACH, FLOOR_TOP, DOOR_Y, pictureTo,
} from '../src/sim/kitchenroom.js';
import { SHOP_SIZE_IDS } from '../src/data/shops.js';
import { rollDayEvent, applyEvent, FIRST_NIGHT } from '../src/data/events.js';
import { RENT, rentFor, rentRiseOn } from '../src/data/shops.js';
import { BROKE } from '../src/data/operations.js';
import { OWNER_CHOICES } from '../src/data/sprites.js';
import { setLang, getLang, say, nameOf, hintOf } from '../src/i18n.js';
import { moodOf } from '../src/render/party.js';
import { MOOD_ART, PEOPLE } from '../src/data/sprites.js';
import {
  hitStart, OPEN_BUTTON, ownerRect, sizeRect,
  settle, inHandOf, fixedCostOf, canAfford, upfrontOf, opsRect, staffOptions,
  hitGate, GATE_QUICK, GATE_CUSTOM, BACK_BUTTON, QUICK_CHOICE,
} from '../src/render/start.js';
import { SHOP_SIZES } from '../src/data/shops.js';
import { SHOP_LOOKS, LOOK_IDS, DEFAULT_LOOK, MENU_BOARD, shopLook, shopRoom, floorTop } from '../src/data/looks.js';
import { kitchenHeat } from '../src/sim/kitchen.js';
import { dishesAt } from '../src/data/menu.js';
import { PROPS, STATION_ART } from '../src/data/sprites.js';
import { PAY_POINT, ENTRANCE, openTables } from '../src/sim/layout.js';
import { MORALE, BONUS, moraleRate, STAFF as CREW } from '../src/data/operations.js';
import { moraleOf, bonusCost, restDay } from '../src/sim/progress.js';
import { useLook, PASS, atPass, DOOR, atKitchenDoor, seatKind, TABLES, TAKEAWAY,
  currentFurniture, shelfSpot } from '../src/sim/layout.js';
import { goalFor, onPass } from '../src/sim/tap.js';
import { coaching, nextStep, soothingLesson, soothingStep, kitchenLesson } from '../src/sim/coach.js';
import { SOUND_BTN, hitSoundButton, hitPauseButton, hitPause } from '../src/render/pause.js';
import { WORLD_H } from '../src/sim/layout.js';
import { createHelpers, updateHelpers } from '../src/sim/helper.js';
import { SELF_BAR, atSelfBar, SELF_BAR_REACH } from '../src/sim/layout.js';
import { SELF_BAR_H } from '../src/render/shop.js';
import {
  createSelfBar, fillSelfBar, useSelfBar, restockSelfBar, selfBarCalm,
  needsRestock, SELF_BAR_LOW, SELF_BAR_CALM, SELF_BAR_FULL,
} from '../src/sim/selfbar.js';
import { UPGRADE_IDS } from '../src/data/upgrades.js';
import { ORDER_MODES, PAY_MODES, STAFF, ROBOT } from '../src/data/operations.js';
import {
  serialize, deserialize, saveGame, loadGame, clearSave, applySave,
  pickStore, SAVE_KEY, SAVE_VERSION,
} from '../src/save.js';

const STEP = 1 / 60;
let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`);
  if (!cond) failures++;
}

function makeWorld(d = FULL_SHOP) {
  const w = {
    kitchen: createKitchen(), wallet: createWallet(),
    parties: [], occupancy: new Set(), helpers: [],
  };
  w.world = {
    parties: w.parties, wallet: w.wallet, occupancy: w.occupancy, derived: d,
  };
  w.d = d;
  return w;
}

function tick(w, seconds) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const held = w.helpers.filter((h) => h.carry).map((h) => h.carry.dishId);
    syncOrders(w.kitchen, w.parties, held, w.d);
    updateKitchen(w.kitchen, STEP, w.d);
    updateHelpers(w.helpers, STEP, w.world, w.kitchen, w.d);
    for (const p of w.parties) updateParty(p, STEP, w.world);
  }
}

// Wait for the kitchen to send a dish out, then carry it over. The order went
// in by itself the moment the party asked for it.
function cookAndServe(w, party, dishId) {
  const dish = MENU[dishId];
  for (let i = 0; i < 40 && !onShelf(w.kitchen, dishId); i++) {
    tick(w, dish.cookTime * w.d.cookMult + 0.2);
  }
  const plate = takeFromShelf(w.kitchen, dishId);
  if (!plate) return 'nothing cooked';
  return tryServe(party, plate.dish, false, plate.rushed) ? 'served' : 'rejected';
}

// Walk a party all the way through the shop, doing by hand whatever the
// current operating mode asks a person to do.
function fullService(w, p) {
  tick(w, 10);
  if (needsOrderTaken(p)) tryTakeOrder(p);
  for (const dish of [...p.ordered]) cookAndServe(w, p, dish);
  tick(w, p.type.eatTime + 0.5);
  if (needsCollecting(p)) tryCollect(p, w.world);
  return p;
}

// --- 1. one soldier, full loop -------------------------------------------
{
  const w = makeWorld();
  const res = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.soldier, w.d);
  const p = res.party;
  check('soldier takes a seat', p.seatKeys.length === 1);
  check('soldier orders two dishes', p.ordered.length === 2, `got ${p.ordered.length}`);
  tick(w, 10);
  check('waits for someone to take the order', p.state === 'awaiting_order', p.state);
  check('nothing can be served before the order is taken',
    tryServe(p, p.ordered[0]) === false);

  tryTakeOrder(p);
  check('order taken, now waiting for food', p.state === 'waiting', p.state);
  const r1 = cookAndServe(w, p, p.ordered[0]);
  const r2 = cookAndServe(w, p, p.ordered[1]);
  check('both dishes accepted', r1 === 'served' && r2 === 'served', `${r1}/${r2}`);
  check('starts eating once the order is complete', p.state === 'eating', p.state);

  tick(w, p.type.eatTime + 0.5);
  check('holds the table until the money is taken', p.state === 'billing', p.state);
  check('nothing is in the till yet', w.wallet.money === 0);
  tryCollect(p, w.world);
  check('bill is settled', w.wallet.money > 0, `money=${w.wallet.money}`);
  check('seat is released', w.occupancy.size === 0);
  tick(w, 12);
  check('party leaves the shop', p.gone === true);
}

// --- 2. benefactor covers the soldier's bill ------------------------------
{
  const plain = makeWorld();
  const s1 = spawnInto(plain.parties, plain.occupancy, Math.random, CUSTOMER_TYPES.soldier, plain.d).party;
  fullService(plain, s1);
  const alone = s1.payout.amount;

  const w = makeWorld();
  const res = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.benefactor, w.d);
  check('benefactor arrives with a soldier', res.companion?.id === 'soldier', String(res.companion?.id));
  const sol = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.soldier, w.d).party;
  fullService(w, sol);
  check('soldier bill is covered by the benefactor',
    sol.payout.patron?.type.id === 'benefactor', String(sol.payout.patron?.type.id));
  check('covered bill pays more than an uncovered one',
    sol.payout.amount > alone, `covered=${sol.payout.amount} alone=${alone}`);
  check('wallet counts the covered bill', w.wallet.covered === 1);
}

// --- 3. the room affects how long people will wait ------------------------
{
  const run = (extra) => {
    const w = makeWorld();
    const a = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.office_worker, w.d).party;
    if (extra) spawnInto(w.parties, w.occupancy, Math.random, extra, w.d);
    tick(w, 12);
    return a.patience;
  };
  const alone = run(null);
  const sour = run(CUSTOMER_TYPES.complainer);
  const kind = run(CUSTOMER_TYPES.grandma);
  check('a complainer shortens everyone else\'s patience', sour < alone - 0.5,
    `alone=${alone.toFixed(2)} sour=${sour.toFixed(2)}`);
  check('a calm customer slows it down again', kind > alone + 0.5,
    `alone=${alone.toFixed(2)} kind=${kind.toFixed(2)}`);
}

// --- 4. nobody is served, so they walk out ---------------------------------
{
  const w = makeWorld();
  spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.complainer, w.d);
  tick(w, 40);
  check('unserved customer walks out', w.wallet.walkouts === 1, `walkouts=${w.wallet.walkouts}`);
  check('walkout frees the seat', w.occupancy.size === 0);
  check('walkout pays nothing', w.wallet.money === 0);
}

// --- 5. groups ------------------------------------------------------------
{
  const w = makeWorld();
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.school_group, w.d).party;
  check('group of three takes three seats', p.seatKeys.length === 3, `${p.seatKeys.length}`);
  check('group draws three people', p.members.length === 3);
  const couple = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.couple, w.d).party;
  check('couple sits together at one table',
    new Set(couple.seatKeys.map((k) => k.split(':')[0])).size === 1);
  check('the two of them do not look identical',
    couple.members[0].look.shirt !== couple.members[1].look.shirt);
}

// --- 6. a full shop turns people away --------------------------------------
{
  const w = makeWorld();
  let refused = 0;
  for (let i = 0; i < 20; i++) {
    if (spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.office_worker, w.d) === null) refused++;
  }
  check('a full shop stops letting people in', refused > 0, `refused=${refused}`);
  check('never more seats taken than exist', w.occupancy.size <= TOTAL_SEATS, `${w.occupancy.size}`);
}

// --- 7. the business day runs and settles ---------------------------------
{
  const w = makeWorld();
  const day = createDay();
  snapshotWallet(day, w.wallet);
  const tickDay = (secs) => {
    for (let i = 0; i < Math.round(secs / STEP); i++) {
      for (const p of w.parties) updateParty(p, STEP, w.world);
      updateDay(day, STEP, w.world);
    }
  };
  tickDay(DAY_LENGTH - 1);
  check('still serving before closing time', day.phase === 'service', day.phase);
  tickDay(2);
  check('day settles once service time is up', day.phase === 'settlement', day.phase);
  check('an empty day takes nothing', day.record.revenue === 0, String(day.record.revenue));
  check('an empty day with no staff costs nothing', day.record.wages === 0);

  startNextDay(day, w.world);
  check('next day opens', day.phase === 'service' && day.number === 2, `${day.phase}/${day.number}`);
  check('yesterday\'s record is cleared', day.record === null);
}

// --- 8. takings and faces are counted per day ------------------------------
{
  const w = makeWorld();
  const day = createDay();
  snapshotWallet(day, w.wallet);
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.soldier, w.d).party;
  noteArrival(day, p.type.id);
  fullService(w, p);
  const takings = w.wallet.money;

  for (let i = 0; i < Math.round((DAY_LENGTH + CLOSING_GRACE + 2) / STEP); i++) {
    for (const q of w.parties) updateParty(q, STEP, w.world);
    updateDay(day, STEP, w.world);
  }
  check('day records the takings', day.record.revenue === takings,
    `record=${day.record.revenue} wallet=${takings}`);
  check('day records who came in', day.record.met.soldier === 1, JSON.stringify(day.record.met));
  check('closing clears the shop', w.parties.length === 0 && w.occupancy.size === 0);
}

// --- 9. closing time shows people out --------------------------------------
{
  const w = makeWorld();
  const day = createDay();
  snapshotWallet(day, w.wallet);
  spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.grandma, w.d);
  for (let i = 0; i < Math.round((DAY_LENGTH + CLOSING_GRACE + 2) / STEP); i++) {
    for (const q of w.parties) updateParty(q, STEP, w.world);
    updateDay(day, STEP, w.world);
  }
  check('a lingering customer does not block the close', day.phase === 'settlement', day.phase);
  check('their seat is freed', w.occupancy.size === 0, String(w.occupancy.size));
}

// --- 10. the shop gets busier, but not infinitely --------------------------
{
  const day = createDay();
  const first = spawnIntervalFor(day);
  day.number = 40;
  check('later days are busier', spawnIntervalFor(day) < first);
  check('spawn interval has a floor', spawnIntervalFor(day) >= 1.33);
}

// --- 11. settlement hit tests ----------------------------------------------
{
  const list = offers(createProgress());
  // Pressed where the button appears, not where its numbers say it is: the
  // books are blown up to fill the frame, so the two are no longer the same
  // place and only the first of them is a press anybody can make.
  const mid = onScreen(NEXT_BUTTON.x + NEXT_BUTTON.w / 2, NEXT_BUTTON.y + NEXT_BUTTON.h / 2);
  check('next-day button accepts its own centre', hitNextButton(mid.x, mid.y));
  check('next-day button rejects the shop floor', !hitNextButton(40, 40));
  const r = upgradeRowRect(1);
  const row = onScreen(r.x + 10, r.y + 10);
  check('clicking a row picks that upgrade', hitUpgrade(row.x, row.y, list) === list[1].id);
  check('clicking away from the rows picks nothing', hitUpgrade(20, 20, list) === null);
}

// --- 12. the shop starts small and by hand ---------------------------------
{
  const d = derive(createProgress());
  check('starts with tteokbokki and kimbap',
    d.dishes.has('tteokbokki') && d.dishes.has('kimbap') && d.dishes.size === 2);
  check('everything else on the board is shut', !d.dishes.has('ramen') && !d.dishes.has('odeng'));
  check('the default shop comes with three tables', d.tableCount === 3, String(d.tableCount));
  check('takeaway starts shut', d.takeaway === false);
  check('starts taking orders in person', d.orderMode.id === 'inperson');
  check('starts taking payment in person', d.payMode.id === 'inperson');
  check('starts with nobody on the payroll', d.staff === 0 && d.robots === 0);
  check('the rent is the whole cost of opening on day one',
    d.dailyCost === d.size.dailyRent && d.dailyCost > 0, String(d.dailyCost));
  // Why there are two dishes on the board rather than one: between them they
  // are what the whole cast came in for. On tteokbokki alone, four of the
  // seventeen - the student, the monk, the benefactor, the one on the phone -
  // never walk in at all, and the first day meets two thirds of the game.
  const away = Object.values(CUSTOMER_TYPES).filter((t) => !canServe(t, d));
  check('everybody but the rider can be served on day one',
    away.length === 1 && away[0].id === 'delivery_rider', away.map((t) => t.id).join(' '));
  check('riders stay away until the window opens', !canServe(CUSTOMER_TYPES.delivery_rider, d));
}

// --- 13. buying changes the shop -------------------------------------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  const price = priceOf(pr, 'ramen');
  check('buying deducts the price', buy(pr, 'ramen', wallet) && wallet.money === 300000 - price);
  check('ramen is now on the menu', derive(pr).dishes.has('ramen'));
  const before = derive(pr).tableCount;
  buy(pr, 'tables', wallet);
  check('a table was squeezed in', derive(pr).tableCount === before + 1,
    `${before} -> ${derive(pr).tableCount}`);
  buy(pr, 'takeaway', wallet);
  check('riders start showing up', canServe(CUSTOMER_TYPES.delivery_rider, derive(pr)));
  check('a broke shop cannot buy', buy(createProgress(), 'ramen', createWallet()) === false);
}

// --- 14. equipment tops out ------------------------------------------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 10 ** 7;
  for (let round = 0; round < 10; round++) for (const id of UPGRADE_IDS) buy(pr, id, wallet);
  const d = derive(pr);
  check('a fully kitted shop has four tables', d.tableCount === 4, String(d.tableCount));
  check('a fully kitted shop cooks faster', d.cookMult < 1, String(d.cookMult));
  check('a maxed track cannot be bought again', buy(pr, 'ramen', wallet) === false);
}

// --- 15. hiring costs money every day --------------------------------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  // The rent is due before anybody is paid, so every figure here is rent plus
  // whatever has been taken on. The shop charged no rent at all until now, and
  // these checks were written around that: they are the reason it went unseen.
  const rent = derive(pr).rent;
  check('an empty payroll still owes the rent', dailyCostOf(derive(pr)) === rent);
  check('hiring deducts the one-off cost',
    buy(pr, 'staff', wallet) && wallet.money === 300000 - STAFF.hireCost);
  check('a part-timer adds a daily wage', dailyCostOf(derive(pr)) === rent + STAFF.dailyWage);
  buy(pr, 'robot', wallet);
  check('a robot adds upkeep, not a wage',
    dailyCostOf(derive(pr)) === rent + STAFF.dailyWage + ROBOT.dailyUpkeep);
  check('letting someone go costs nothing', buy(pr, 'staff_fire', wallet));
  check('the wage stops tomorrow', dailyCostOf(derive(pr)) === rent + ROBOT.dailyUpkeep);
  check('cannot let go of nobody', buy(pr, 'staff_fire', wallet) === false);

  // An empty day still has to pay for itself.
  const w = makeWorld(derive(pr));
  const day = createDay();
  snapshotWallet(day, w.wallet);
  for (let i = 0; i < Math.round((DAY_LENGTH + CLOSING_GRACE + 2) / STEP); i++) {
    updateDay(day, STEP, w.world);
  }
  check('a quiet day still costs money', day.record.wages === rent + ROBOT.dailyUpkeep,
    String(day.record.wages));
  check('and shows up as a loss', day.record.net < 0, String(day.record.net));
}

// --- 16. every order is taken by hand --------------------------------------
//
// The order kiosk was taken out: it cut satisfaction by a sixth, which came
// straight off the takings, and bought nothing worth having back. What has to
// stay true is that there is no way left to skip the walk to the table, and
// that nothing is still on sale that cannot be bought.
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  check('there is only one way to take an order', Object.keys(ORDER_MODES).length === 1);
  check('and nobody can buy their way out of it',
    buy(pr, 'order_kiosk', wallet) === false && wallet.money === 300000);
  check('the books never offer one',
    offers(pr, 40).every((o) => o.id !== 'order_kiosk'));

  const d = derive(pr);
  check('orders are taken in person', d.orderMode.needsVisit === true);

  const w = makeWorld(d);
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.grandma, w.d).party;
  tick(w, 14);
  check('somebody has to go and take it', needsOrderTaken(p) === true, p.state);
  tryTakeOrder(p);
  check('and once taken they wait for food', p.state === 'waiting', p.state);
}

// --- 17. a payment kiosk frees the table but costs the tips -----------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  buy(pr, 'pay_kiosk', wallet);
  const d = derive(pr);
  check('people pay on the way out now', d.payMode.needsVisit === false);
  check('almost nobody tips a machine', d.payMode.tipMult < PAY_MODES.inperson.tipMult);

  const w = makeWorld(d);
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.office_worker, w.d).party;
  tick(w, 10);
  tryTakeOrder(p);
  for (const dish of [...p.ordered]) cookAndServe(w, p, dish);
  tick(w, p.type.eatTime + 0.5);
  check('no table is held for the bill', p.state === 'leaving', p.state);
  check('the money is already in', w.wallet.money > 0, String(w.wallet.money));
}

// --- 18. nobody takes the money, so they leave without paying ---------------
{
  const w = makeWorld();
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.office_worker, w.d).party;
  tick(w, 10);
  tryTakeOrder(p);
  for (const dish of [...p.ordered]) cookAndServe(w, p, dish);
  tick(w, p.type.eatTime + 0.5);
  check('they wait with the money out', p.state === 'billing', p.state);
  tick(w, PAY_MODES.inperson.unpaidAfter + 1);
  check('eventually they give up and leave', w.wallet.unpaid === 1, String(w.wallet.unpaid));
  check('and the till stays empty', w.wallet.money === 0);
  check('but the table is free again', w.occupancy.size === 0);
}

// --- 19. a part-timer does the walking for you ------------------------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  buy(pr, 'staff', wallet);
  const d = derive(pr);

  const w = makeWorld(d);
  w.helpers = createHelpers(d);
  check('one part-timer is on the floor', w.helpers.length === 1);

  // A patient customer, so the test measures the part-timer and not the clock.
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.grandma, w.d).party;
  tick(w, 14);
  check('the part-timer took the order without you', p.state === 'waiting', p.state);

  // The kitchen cooks it by itself; the part-timer clears the pass.
  const dish = MENU[p.ordered[0]];
  tick(w, dish.cookTime + 10);
  check('the part-timer served the food', p.servedCount >= 1, String(p.servedCount));
  tick(w, p.type.eatTime + 14);
  check('the part-timer took the money too', w.wallet.money > 0, String(w.wallet.money));
  check('nobody left unpaid', w.wallet.unpaid === 0);
}

// --- 20. a robot carries food, and some people mind -------------------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  buy(pr, 'robot', wallet);
  const d = derive(pr);

  const w = makeWorld(d);
  w.helpers = createHelpers(d);
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.grandma, w.d).party;
  tick(w, 14);
  check('a robot cannot take an order', p.state === 'awaiting_order', p.state);
  tryTakeOrder(p);

  const dish = MENU[p.ordered[0]];
  tick(w, dish.cookTime + 12);
  check('the robot served the food', p.servedCount >= 1, String(p.servedCount));
  check('and it is marked as machine-served', p.servedByRobot === true);

  const byRobot = satisfactionOf(p, d);
  p.servedByRobot = false;
  const byHand = satisfactionOf(p, d);
  check('a grandmother is happier when a person brings it',
    byHand > byRobot, `hand=${byHand.toFixed(3)} robot=${byRobot.toFixed(3)}`);

  const student = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.school_group, w.d).party;
  student.patience = student.type.patience;
  student.servedByRobot = true;
  const kidRobot = satisfactionOf(student, d);
  student.servedByRobot = false;
  check('younger customers do not mind the robot',
    kidRobot >= satisfactionOf(student, d), String(kidRobot));
}

// --- 21. locked menu and closed tables --------------------------------------
{
  const small = createProgress();
  small.shop.size = 'small';
  const d = derive(small);
  const w = makeWorld(d);
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.soldier, w.d).party;
  check('orders stay on the open menu', p.ordered.every((id) => d.dishes.has(id)), p.ordered.join(','));
  for (let i = 0; i < 12; i++) {
    spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.office_worker, w.d);
  }
  check('the smallest shop cannot seat more than its one table and the bar',
    w.occupancy.size <= 3 + BAR.seats.length, String(w.occupancy.size));

  // A dish the shop has not unlocked never reaches the kitchen, however it
  // got asked for.
  const shut = makeWorld(d);
  const asker = spawnInto(shut.parties, shut.occupancy, Math.random, CUSTOMER_TYPES.soldier, shut.d).party;
  asker.state = 'waiting';
  asker.ordered = ['ramen'];
  asker.servedCount = 0;
  syncOrders(shut.kitchen, shut.parties, [], d);
  check('the kitchen refuses a dish off the menu', shut.kitchen.orders.length === 0,
    shut.kitchen.orders.join(','));
  for (let i = 0; i < 600; i++) updateKitchen(shut.kitchen, STEP, d);
  check('and nothing comes up for it', shut.kitchen.shelf.length === 0,
    String(shut.kitchen.shelf.length));
}


// --- 22. progress survives a reload ----------------------------------------
{
  const fakeGame = () => ({
    wallet: createWallet(),
    progress: createProgress(),
    day: createDay(),
  });

  const store = pickStore();
  clearSave(store);
  check('a fresh player has no save', loadGame(store) === null);

  const g = fakeGame();
  g.wallet.money = 48250;
  g.wallet.served = 37;
  g.wallet.unpaid = 2;
  g.wallet.soothed = 4;
  g.day.number = 9;
  const wallet = g.wallet;
  buy(g.progress, 'ramen', wallet);
  buy(g.progress, 'staff', wallet);
  buy(g.progress, 'pay_kiosk', wallet);
  // What tomorrow is meant to point at. Bought at the books and shown the
  // morning after, so the tab being closed in between is exactly the case it
  // has to survive.
  g.focus = { dish: 'ramen', station: MENU.ramen.station, day: 10 };
  const expected = { money: wallet.money, staff: g.progress.ops.staff };

  check('writing a save reports success', saveGame(g, store) === true);

  const back = fakeGame();
  check('a save is found on the way back in', applySave(back, loadGame(store)) === true);
  check('the till is restored', back.wallet.money === expected.money, String(back.wallet.money));
  check('the counters are restored', back.wallet.served === 37 && back.wallet.unpaid === 2);
  // The coach reads this one, so a save that loses it would re-teach a shop
  // that has been running for a week.
  check('answered complaints are counted across days', back.wallet.soothed === 4,
    String(back.wallet.soothed));
  // A save written before that counter existed is a shop that has simply
  // never answered one, not a save to throw away.
  const older = JSON.parse(JSON.stringify(loadGame(store)));
  delete older.wallet.soothed;
  const old = fakeGame();
  check('a save from before it existed still opens', applySave(old, older) === true);
  check('and starts the count at nothing', old.wallet.soothed === 0,
    String(old.wallet.soothed));
  check('the day is restored', back.day.number === 9, String(back.day.number));
  check('the menu is restored', derive(back.progress).dishes.has('ramen'));
  check('the till is restored', derive(back.progress).payMode.id === 'kiosk');
  check('the payroll is restored', derive(back.progress).staff === expected.staff);
  check('what tomorrow points at comes back too',
    back.focus && back.focus.dish === 'ramen' && back.focus.day === 10,
    JSON.stringify(back.focus));
  check('tomorrow still costs money',
    dailyCostOf(derive(back.progress))
      === derive(back.progress).rent + STAFF.dailyWage + PAY_MODES.kiosk.dailyUpkeep);

  clearSave(store);
  check('clearing really clears', loadGame(store) === null);

  // The portal's script loads on any site that asks for it, so on a plain web
  // host the save module is in the page with nothing behind it and every call
  // throws. Handing that out as the store lost the shop on every refresh.
  const hadWindow = 'window' in globalThis;
  const prevWindow = globalThis.window;
  const dead = () => { throw new Error('CrazySDK is not initialized yet'); };
  globalThis.window = { CrazyGames: { SDK: { data: { getItem: dead, setItem: dead } } } };
  const stubborn = pickStore();
  const h = fakeGame();
  h.wallet.money = 12345;
  check('a portal that never started is not the save store',
    saveGame(h, stubborn) === true);
  const after = fakeGame();
  check('and the shop is still there on the way back',
    applySave(after, loadGame(stubborn)) === true && after.wallet.money === 12345,
    String(after.wallet.money));
  clearSave(stubborn);
  if (hadWindow) globalThis.window = prevWindow; else delete globalThis.window;
}

// --- 23. a damaged save is thrown away, never half-applied ------------------
{
  const good = serialize({
    wallet: createWallet(), progress: createProgress(), day: createDay(),
  });
  const mangle = (fn) => {
    const copy = JSON.parse(JSON.stringify(good));
    fn(copy);
    return deserialize(JSON.stringify(copy));
  };

  check('a clean save round-trips', deserialize(JSON.stringify(good)) !== null);

  // A refresh at the books must not replay the day the books are for.
  {
    const mid = createDay();
    const settled = createDay();
    settled.phase = 'settlement';
    const base = { wallet: createWallet(), progress: createProgress() };
    check('a day in service saves its own number',
      serialize({ ...base, day: mid }).day === mid.number);
    check('a day that is settled saves tomorrow',
      serialize({ ...base, day: settled }).day === settled.number + 1);
  }

  check('junk is rejected', deserialize('not json at all') === null);
  check('an empty string is rejected', deserialize('') === null);
  check('null is rejected', deserialize('null') === null);
  check('an old version is rejected', mangle((c) => { c.version = SAVE_VERSION - 1; }) === null);
  check('a missing wallet is rejected', mangle((c) => { delete c.wallet; }) === null);
  check('an absurd balance is rejected', mangle((c) => { c.wallet.money = 1e18; }) === null);
  check('a non-numeric balance is rejected', mangle((c) => { c.wallet.money = 'lots'; }) === null);
  check('a negative service count is rejected', mangle((c) => { c.wallet.served = -4; }) === null);
  check('day zero is rejected', mangle((c) => { c.day = 0; }) === null);
  check('an over-levelled upgrade is rejected', mangle((c) => { c.levels.tables = 99; }) === null);
  // A save made before a dish was added has to survive the update, or every
  // content update would wipe everyone's shop.
  const older = mangle((c) => { delete c.levels.griddle; delete c.levels.budae; });
  check('a save from before a new dish still loads', older !== null);
  check('and a track it never knew counts as unbought',
    !!older && older.levels.griddle === 0 && older.levels.budae === 0);
  check('a corrupt level is still rejected', mangle((c) => { c.levels.griddle = 'lots'; }) === null);
  // The order kiosk was taken out. A save that still names it, or names
  // anything else this build cannot read, opens taking orders by hand rather
  // than being thrown away: a shop somebody has been running is worth more
  // than the record of how they used to take an order.
  const hadKiosk = mangle((c) => { c.ops.order = 'kiosk'; });
  check('a save from when orders came by machine still loads', hadKiosk !== null);
  check('and opens taking them by hand', !!hadKiosk && hadKiosk.ops.order === 'inperson');
  check('an unknown payment mode is still rejected',
    mangle((c) => { c.ops.pay = 'telepathy'; }) === null);
  check('more staff than can be hired is rejected',
    mangle((c) => { c.ops.staff = STAFF.max + 1; }) === null);
  check('negative robots are rejected', mangle((c) => { c.ops.robots = -1; }) === null);

  // A rejected save must leave a fresh game untouched.
  const fresh = { wallet: createWallet(), progress: createProgress(), day: createDay() };
  check('a rejected save changes nothing', applySave(fresh, null) === false);
  check('and the shop is still day one', fresh.day.number === 1 && fresh.wallet.money === 0);
}

// --- 24. saving works even with no storage at all --------------------------
{
  const store = pickStore();
  check('there is always some store', store && typeof store.setItem === 'function');
  const g = { wallet: createWallet(), progress: createProgress(), day: createDay() };
  g.wallet.money = 1234;
  check('writing never throws', saveGame(g, store) === true);
  const back = { wallet: createWallet(), progress: createProgress(), day: createDay() };
  applySave(back, loadGame(store));
  check('and reads back', back.wallet.money === 1234, String(back.wallet.money));
  clearSave(store);
}

// --- 25. the shop you signed for ------------------------------------------
{
  const of = (id) => { const pr = createProgress(); pr.shop.size = id; return derive(pr); };
  const small = of('small');
  const mid = of('mid');
  const large = of('large');

  check('a bigger shop seats more',
    small.tableCount < mid.tableCount && mid.tableCount <= large.tableCount,
    `${small.tableCount} ${mid.tableCount} ${large.tableCount}`);
  check('and costs more to keep open',
    small.rent < mid.rent && mid.rent < large.rent);
  // The whole decision rests on this: more room, less money to run it with.
  check('and leaves you less to run it with',
    small.size.startingMoney > mid.size.startingMoney
    && mid.size.startingMoney > large.size.startingMoney);
  check('rent is owed before a single customer', small.dailyCost === small.rent);
  check('the smallest shop can only carry one part-timer', small.staffMax === 1);

  // The big shop opens with five of its six tables, so it has one left to buy.
  const roomy = createProgress();
  roomy.shop.size = 'large';
  check('the biggest shop still has a table to add',
    offers(roomy, 20).some((o) => o.id === 'tables'));
  // A floor that is already full should stop advertising tables.
  const full = createProgress();
  full.shop.size = 'large';
  const purseT = createWallet();
  purseT.money = 500000;
  buy(full, 'tables', purseT);
  check('a full floor is offered no more tables',
    !offers(full, 20).some((o) => o.id === 'tables'));
  const room = createProgress();
  room.shop.size = 'small';
  check('a shop with room still is',
    offers(room, 20).some((o) => o.id === 'tables'));

  // Hiring stops at what the shop can hold, not at a number in a table.
  const tiny = createProgress();
  tiny.shop.size = 'small';
  const purse = createWallet();
  purse.money = 500000;
  check('the first hire goes through', buy(tiny, 'staff', purse));
  check('the second one does not', buy(tiny, 'staff', purse) === false);
  check('and nothing was charged for it', derive(tiny).staff === 1);
}

// --- 26. the game speaks two languages ------------------------------------
{
  const dish = MENU.tteokbokki;
  setLang('en');
  check('English is what it starts in', getLang() === 'en');
  check('and a dish has its English name', nameOf(dish) === 'Tteokbokki', nameOf(dish));
  check('a day reads in English', say('settle.closed', { n: 2 }) === 'DAY 2 CLOSED');

  setLang('ko');
  check('Korean changes the dish name', nameOf(dish) === '\uB5A1\uBCF6\uC774', nameOf(dish));
  check('and the day with it', say('settle.closed', { n: 2 }) === '2\uC77C\uCC28 \uC601\uC5C5 \uC885\uB8CC');
  check('every offer can be read in it',
    offers(createProgress(), 20).every((o) => nameOf(o) && hintOf(o)));
  check('a language nobody has is ignored', setLang('martian') === 'ko');
  setLang('en');
}

// --- 27. the opening screen hands back what was pressed --------------------
{
  // The first screen, which asks for nothing.
  const q = hitGate(GATE_QUICK.x + 10, GATE_QUICK.y + 10);
  check('the first button starts a shop', q && q.quick === true);
  const c = hitGate(GATE_CUSTOM.x + 10, GATE_CUSTOM.y + 10);
  check('the second opens the setup', c && c.custom === true);
  check('and nothing else on it is a button', hitGate(640, WORLD_H - 20) === null);
  // What the quick start signs for has to be a shop that can be opened with
  // nothing else bought: the whole point is that nobody had to choose.
  const quick = settle({
    lang: 'en', owner: OWNER_CHOICES[0], look: DEFAULT_LOOK, ...QUICK_CHOICE,
  });
  check('the quick shop can be paid for', inHandOf(quick) >= 0);
  check('and it is the small one with nobody hired',
    quick.size === 'small' && quick.staff === 0
    && quick.order === 'inperson' && quick.pay === 'inperson');
  const back = hitStart(BACK_BUTTON.x + 6, BACK_BUTTON.y + 6);
  check('the setup screen has a way back', back && back.back === true);

  const open = hitStart(OPEN_BUTTON.x + 10, OPEN_BUTTON.y + 10);
  check('the open button opens', open && open.open === true);
  const o = ownerRect(2);
  check('an owner tile picks that owner',
    hitStart(o.x + 5, o.y + 5).owner === OWNER_CHOICES[2]);
  const s = sizeRect(0);
  check('a size card picks that size', hitStart(s.x + 5, s.y + 5).size === SHOP_SIZE_IDS[0]);
  check('empty space picks nothing', hitStart(4, WORLD_H - 4) === null);
  const setup = {
    lang: 'en', owner: OWNER_CHOICES[0], size: 'mid',
    staff: 0, order: 'inperson', pay: 'inperson',
  };
  const crew = opsRect(0, 1, 2);
  check('an operating pill picks that option',
    hitStart(crew.x + 4, crew.y + 4, setup).staff === 1);
  // Three part-timers on fifteen thousand is the one thing the big shop
  // plainly cannot pay for on its first morning.
  const big = { ...setup, size: 'large' };
  const third = opsRect(0, 3, staffOptions(big).length);
  check('one you cannot pay for is refused, not applied',
    hitStart(third.x + 4, third.y + 4, big).refused === true);

  // The screen is only useful if every row of it is on the screen and none of
  // it covers the one button that has to work.
  const rows = [
    ...[0, 1, 2, 3, 4, 5].map(ownerRect),
    ...[0, 1, 2].map(sizeRect),
    ...[0, 1, 2].map((g) => opsRect(g, 0, 2)),
  ];
  check('every row is clear of the open button',
    rows.every((r) => r.y + r.h <= OPEN_BUTTON.y));
  check('and the button itself is on the screen',
    OPEN_BUTTON.y + OPEN_BUTTON.h <= WORLD_H);
  check('nothing runs off the sides',
    rows.every((r) => r.x >= 0 && r.x + r.w <= 1280));
}

// --- 28. the face a customer is wearing -----------------------------------
{
  const face = (type, left, state = 'waiting', extra = {}) => moodOf({
    type, patience: type.patience * left, state, flash: 0, angry: false, ...extra,
  });
  const gran = CUSTOMER_TYPES.grandma;

  check('a fresh customer just looks like themselves', face(gran, 1) === null);
  check('and still does most of the way down', face(gran, 0.7) === null);
  check('past halfway they look unimpressed', face(gran, 0.45) === 'meh');
  check('near the end they look cross', face(gran, 0.2) === 'cross');
  check('walking out is cross whatever is left',
    face(gran, 1, 'waiting', { angry: true }) === 'cross');
  check('the moment of being served is happy',
    face(gran, 0.2, 'waiting', { flash: 1 }) === 'happy');
  check('eating after a short wait is happy', face(gran, 0.9, 'eating') === 'happy');
  // Patience stops draining once the food lands, so the face at the table is
  // a reading of the wait, not of the meal.
  check('eating after a long one is not', face(gran, 0.4, 'eating') === 'meh');

  // Each person is judged against their own patience, not a shared clock.
  const student = CUSTOMER_TYPES.exam_student;
  check('a short-fused customer and a patient one cross over at the same share',
    face(student, 0.45) === face(gran, 0.45)
    && student.patience !== gran.patience);
  check('every mood a customer can wear has a sheet',
    ['happy', 'meh', 'cross'].every((m) => MOOD_ART[m] && MOOD_ART[m].people));
  check('and every customer has a face on each of them',
    CUSTOMER_IDS.every((id) => {
      const sprite = CUSTOMER_TYPES[id].look.sprite;
      return ['happy', 'meh', 'cross'].every((m) => MOOD_ART[m].people[sprite]);
    }));
  // A face must never change how big somebody is.
  check('no mood changes anyone\'s size',
    CUSTOMER_IDS.every((id) => {
      const sprite = CUSTOMER_TYPES[id].look.sprite;
      const base = PEOPLE[sprite];
      const drawn = base.frame[3] * base.scale;
      return ['happy', 'meh', 'cross'].every((m) => {
        const f = MOOD_ART[m].people[sprite];
        return Math.abs(f.frame[3] * f.scale - drawn) < 0.5;
      });
    }));
}

// --- 29. setting the shop up costs what it costs --------------------------
{
  const plain = {
    lang: 'en', owner: OWNER_CHOICES[0], size: 'small',
    staff: 0, order: 'inperson', pay: 'inperson',
  };
  const small = SHOP_SIZES.small;

  check('an unequipped shop spends nothing up front', upfrontOf(plain) === 0);
  check('and starts with everything it was given',
    inHandOf(plain) === small.startingMoney);
  check('its only daily cost is the rent', fixedCostOf(plain) === small.dailyRent);

  const hired = { ...plain, staff: 1 };
  check('hiring costs money today', inHandOf(hired) === small.startingMoney - STAFF.hireCost);
  check('and every day after', fixedCostOf(hired) === small.dailyRent + STAFF.dailyWage);

  const kiosk = { ...plain, pay: 'kiosk' };
  check('a till costs money today',
    inHandOf(kiosk) === small.startingMoney - PAY_MODES.kiosk.cost);
  // A machine is leased, not bought outright: cheaper on the first morning
  // than a person, and still there on the books every morning after.
  check('and a lease every day after',
    fixedCostOf(kiosk) === small.dailyRent + PAY_MODES.kiosk.dailyUpkeep);
  check('and cheaper by the day than a person',
    PAY_MODES.kiosk.dailyUpkeep < STAFF.dailyWage);

  // The till and a pair of hands on the first morning is the most the
  // smallest shop can be set up with, and it has to be able to reach it.
  const both = { ...plain, pay: 'kiosk', staff: 1 };
  check('the smallest shop can start with the till and a hand', inHandOf(both) > 0);
  const broke = { ...plain, size: 'large', pay: 'kiosk' };
  check('the largest can afford the till', inHandOf(broke) >= 0);
  check('and the setup it has is still payable', inHandOf(settle(broke)) >= 0);

  // Moving to a smaller shop must never leave a bill that cannot be paid.
  const squeezed = settle({ ...plain, size: 'small', staff: 3, pay: 'kiosk' });
  check('a small shop drops what it cannot hold or pay for',
    squeezed.staff <= SHOP_SIZES.small.staffMax && inHandOf(squeezed) >= 0,
    `staff ${squeezed.staff}, in hand ${inHandOf(squeezed)}`);

  // Every shop must be openable with no setup at all, or the size is a trap.
  check('every shop can be opened as it comes',
    Object.keys(SHOP_SIZES).every((id) => inHandOf({ ...plain, size: id }) > 0));
}

// --- 30. the kitchen behind the wall --------------------------------------
{
  const k = createKitchen();
  const d = { ...FULL_SHOP, hobs: 2, outputCap: 2 };
  const parties = [];
  const want = (...dishes) => {
    parties.length = 0;
    parties.push({ gone: false, state: 'waiting', ordered: dishes, servedCount: 0 });
    syncOrders(k, parties, [], d);
  };

  const dish = dishesAt('pan')[0];
  const soup = dishesAt('pot')[0];
  const third = dishesAt('steamer')[0];

  want(dish);
  check('an order asked for in the room reaches the kitchen', k.orders.length === 1, k.orders.join());
  updateKitchen(k, STEP, d);
  check('and goes straight on a hob', k.hobs.length === 1 && k.orders.length === 0);

  updateKitchen(k, MENU[dish].cookTime, d);
  check('it comes up on the pass when it is cooked',
    k.shelf.length === 1 && k.shelf[0].dish === dish, String(k.shelf.length));
  check('and the hob is free again', k.hobs.length === 0);

  // What the kitchen can have on at once is the shop you signed for.
  const three = createKitchen();
  parties.length = 0;
  parties.push({ gone: false, state: 'waiting', ordered: [dish, soup, third], servedCount: 0 });
  syncOrders(three, parties, [], d);
  updateKitchen(three, STEP, d);
  check('a two-hob kitchen cooks two at a time', three.hobs.length === 2, String(three.hobs.length));
  check('and the third waits its turn', three.orders.length === 1, String(three.orders.length));

  // The pass is the bottleneck, not the kitchen: a finished plate stays on
  // the heat until the floor has cleared room for it.
  const full = createKitchen();
  const tiny = { ...FULL_SHOP, hobs: 3, outputCap: 1 };
  parties.length = 0;
  parties.push({ gone: false, state: 'waiting', ordered: [dish, soup, third], servedCount: 0 });
  syncOrders(full, parties, [], tiny);
  for (let i = 0; i < 60 * 60; i++) updateKitchen(full, STEP, tiny);
  check('a full pass holds the rest back', full.shelf.length === 1, String(full.shelf.length));
  check('and they stay on the heat rather than being thrown away',
    full.hobs.length === 2, String(full.hobs.length));
  takeFromShelf(full, full.shelf[0].dish);
  updateKitchen(full, STEP, tiny);
  check('clearing it lets the next one through', full.shelf.length === 1);

  // Nobody waiting means nothing queued, however long ago it was asked for.
  const dropped = createKitchen();
  parties.length = 0;
  parties.push({ gone: true, state: 'waiting', ordered: [dish], servedCount: 0 });
  syncOrders(dropped, parties, [], d);
  check('a party that walked out takes its order with it', dropped.orders.length === 0);

  // A plate already in somebody's hands is not cooked again.
  const held = createKitchen();
  parties.length = 0;
  parties.push({ gone: false, state: 'waiting', ordered: [dish], servedCount: 0 });
  syncOrders(held, parties, [dish], d);
  check('what is already being carried is not ordered twice', held.orders.length === 0);

  check('an idle kitchen reads as cold', kitchenHeat(createKitchen(), d) === 0);
  check('and a busy one as hot', kitchenHeat(three, d) > 0);

  // A plate does not appear on the shelf. A hand comes through and puts it
  // there, and it is the kitchen that says so, not the drawing.
  const put = createKitchen();
  parties.length = 0;
  parties.push({ gone: false, state: 'waiting', ordered: [dish], servedCount: 0 });
  syncOrders(put, parties, [], d);
  for (let i = 0; i < 60 * 60 && !put.shelf.length; i++) updateKitchen(put, STEP, d);
  check('a plate reaching the shelf brings a hand through',
    !!handState(put) && handState(put).dish === dish);
  check('and it is still holding the plate at first', handState(put).holding);
  for (let i = 0; i < Math.ceil(SET_RELEASE / STEP) + 1; i++) updateKitchen(put, STEP, d);
  check('then it lets go and the plate is the shop\'s', !handState(put).holding);
  for (let i = 0; i < Math.ceil(SET_DOWN / STEP); i++) updateKitchen(put, STEP, d);
  check('and the hand goes back', handState(put) === null);

  // Collected mid-reach: the hand has nothing left to put down and stops,
  // rather than carrying on over a plate that is already across the room.
  const grabbed = createKitchen();
  parties.length = 0;
  parties.push({ gone: false, state: 'waiting', ordered: [dish], servedCount: 0 });
  syncOrders(grabbed, parties, [], d);
  for (let i = 0; i < 60 * 60 && !grabbed.shelf.length; i++) updateKitchen(grabbed, STEP, d);
  check('the hand is through', !!handState(grabbed));
  takeFromShelf(grabbed, dish);
  updateKitchen(grabbed, STEP, d);
  check('taking the plate mid-reach calls the hand back', handState(grabbed) === null);

  // The head cook is the only thing in the shop that can say the shelf is
  // full and nobody has come for it, so that is the first thing he says.
  const seen = createKitchen();
  const oneUp = { ...FULL_SHOP, hobs: 1, outputCap: 1 };
  parties.length = 0;
  parties.push({ gone: false, state: 'waiting', ordered: [dish, soup], servedCount: 0 });
  syncOrders(seen, parties, [], oneUp);
  for (let i = 0; i < 60 * 60 && !seen.shelf.length; i++) updateKitchen(seen, STEP, oneUp);
  check('a shelf nobody has cleared puts the cook at the hatch',
    seen.chef.mood === 'cross' && seen.chef.hold > 0, seen.chef.mood);

  // Nor does he stand there pleased with a plate he was hurried over. The
  // shelf has something on it and nothing is waiting, which is the state he
  // is glad about; the mark on the plate is what overrules it.
  const rough = createKitchen();
  const roomy = { ...FULL_SHOP, hobs: 1, outputCap: 4 };
  putBack(rough, dish, roomy, false);
  updateKitchen(rough, STEP, roomy);
  check('a clean plate waiting leaves him glad', rough.chef.mood === 'glad', rough.chef.mood);
  putBack(rough, soup, roomy, true);
  updateKitchen(rough, STEP, roomy);
  check('one plate he was hurried over takes that away',
    rough.chef.mood === 'cross', rough.chef.mood);
  check('and brings him to the hatch to say so', rough.chef.hold > 0);

  // And when there is nothing to say he still looks out now and then, so the
  // kitchen reads as a room with somebody in it rather than a picture.
  const quiet = createKitchen();
  let looks = 0;
  for (let i = 0; i < 60 * 60; i++) {
    const was = quiet.chef.hold;
    updateKitchen(quiet, STEP, d);
    if (was <= 0 && quiet.chef.hold > 0) looks += 1;
  }
  check('an empty kitchen still has somebody in it', looks >= 3 && looks <= 6, String(looks));

  clearKitchen(k);
  check('nothing in a pot carries over to tomorrow',
    k.orders.length === 0 && k.hobs.length === 0 && k.shelf.length === 0);
}

// --- 31. the two rooms are two different rooms ----------------------------
{
  useLook('steel');
  const steelBar = BAR.seats.map((s) => s.y);

  useLook('wood');
  const woodShelf = PASS.shelfY;
  const woodBar = BAR.seats.map((s) => s.y);

  // The two looks are drawn to one frame, so a repaint leaves the hatch where
  // it was. What moves it is the size of the shop, tested further down.
  useLook('wood', 'large');
  check('the hatch is at a different height in a bigger room',
    PASS.shelfY !== woodShelf, `${PASS.shelfY} vs ${woodShelf}`);
  useLook('wood');
  check('and the shelf is below the window it is cut into',
    PASS.shelfY > PASS.y && PASS.h > 0);
  useLook('wood', 'small');
  check('the stools stand in different places',
    BAR.seats.map((s) => s.y).join() !== woodBar.join());
  useLook('wood');
  check('but both rooms seat the same people',
    steelBar.length === woodBar.length && TOTAL_SEATS === 15);

  // The loose furniture travels with the look, not the size.
  useLook('steel', 'small');
  const steelMade = currentFurniture();
  useLook('steel', 'large');
  check('the furniture is the look\'s, whatever the shop costs',
    currentFurniture() === steelMade && steelMade === 'steel');
  useLook('wood');
  check('and the wooden room keeps its own',
    currentFurniture() === 'wood');

  // The hatch has to clear the painted menu board, or it covers the names of
  // the very dishes the shop sells.
  for (const id of LOOK_IDS) {
    for (const size of SHOP_SIZE_IDS) {
      useLook(id, size);
      const L = shopRoom(id, size);
      check(`the ${size} ${id} hatch clears the menu board`, PASS.y > L.boardBottom);
      check(`and is worked from that room's floor`, PASS.stand.y === L.workLine);
      check(`and is wider than it is tall`, PASS.w > PASS.h);
    }
  }
  useLook('wood');

  for (const id of LOOK_IDS) {
    for (const size of SHOP_SIZE_IDS) {
      const L = shopRoom(id, size);
      check(`the ${size} ${id} room keeps its stools off the walls`,
        L.bar.every((s) => s.x > 0 && s.x < 1280 && s.y > 0 && s.y < 720));
      useLook(id, size);
      // The big room is laid out three across and two deep; the others are one
      // row of four. Its description promises room for everybody, and for a
      // long time the code gave it the same fifteen seats as the mid shop.
      check(`and stands its tables on its own floor`,
        TABLES.length === (size === 'large' ? 6 : 4)
        && TABLES.every((t) => t.y > L.workLine && t.y < 720));
      check(`and keeps every stool on the screen`,
        TABLES.every((t) => t.seats.every((q) => q.x > 140 && q.x < 1060
          && q.y > L.workLine - 40 && q.y < 720)));
      check(`and its door and hatch on it too`,
        [ENTRANCE, TAKEAWAY].every((f) => f.y > L.workLine && f.y < 720));
    }
  }
  // The ten plates painted on the wall. Their boxes were measured off each
  // picture, so the thing worth guarding is that all six rooms still have ten
  // of them, in order, inside the picture and not on top of each other: a
  // plate measured wrong covers the wrong name or half the wall.
  const boardIds = MENU_BOARD.flat();
  check('every plate on the board names something the shop could sell',
    boardIds.every((id) => MENU[id]), boardIds.filter((id) => !MENU[id]).join(','));
  check('the two opening dishes are both on the wall',
    boardIds.includes('tteokbokki') && boardIds.includes('kimbap'));
  for (const id of LOOK_IDS) {
    for (const size of ['small', 'mid', 'large']) {
      const slots = shopRoom(id, size).menuSlots;
      check(`${id} ${size} has a box for all ten plates`,
        Array.isArray(slots) && slots.length === MENU_BOARD.length,
        String(slots && slots.length));
      check(`${id} ${size} keeps its plates on the picture`,
        slots.every(([x0, y0, x1, y1]) => x0 >= 0 && y0 >= 0 && x1 <= 1920 && y1 <= 1080
          && x1 - x0 > 40 && y1 - y0 > 40));
      check(`${id} ${size} reads its plates left to right without overlap`,
        slots.every((b, i) => i === 0 || b[0] > slots[i - 1][2]));
    }
  }

  check('an unknown room falls back rather than breaking',
    shopLook('nonsense').id === DEFAULT_LOOK);
  check('and a size with no picture of its own falls back to the middle one',
    shopRoom(DEFAULT_LOOK, 'nonsense') === shopRoom(DEFAULT_LOOK, 'mid'));

  // A seat is a bar stool or a chair, and a body settles into each of them
  // by a different amount, so the two have to stay tellable apart.
  check('a bar stool is known for one', seatKind('bar:0') === 'bar');
  check('and a chair at a table for the other', seatKind('2:1') === 'table');

  // You have to be able to reach the ingredients without walking through the
  // cabinets to get at them.
  for (const id of LOOK_IDS) {
    for (const size of SHOP_SIZE_IDS) {
      const L = shopRoom(id, size);
      check(`the ${size} ${id} room lets you reach its hatch`,
        atPass(PASS.stand.x, PASS.stand.y));
      // backWall is the floor off either end of the counter. Above the counter
      // top it would put the cook behind the counter by walking round it.
      check(`and keeps you out from behind its counter`, L.backWall > L.counterTop);
      // The cook is kept out of the box the counter makes with the work line,
      // so a room whose counter runs the whole wall would wall the floor off.
      check(`and leaves a way round the end of its counter`,
        L.counterFrom > 0 && L.counterTo < 1280 && L.counterFrom < L.counterTo);
    }
  }
}

// --- 32. a bonus buys willingness, and it wears off -----------------------
{
  const p = createProgress();
  check('a new crew starts willing enough to work a stove',
    moraleOf(p) >= MORALE.willTend);

  p.ops.staff = 2;
  check('a bonus is paid per head', bonusCost(p) === 2 * BONUS.perHead);
  check('and costs less than a day of their wages',
    bonusCost(p) < 2 * CREW.dailyWage);

  const purse = { money: 50000 };
  const before = moraleOf(p);
  check('paying one lifts them', buy(p, 'bonus', purse) && moraleOf(p) > before);
  check('and it comes out of the till', purse.money === 50000 - 2 * BONUS.perHead);
  check('it never lifts them past glad', moraleOf({ ...p, morale: 0.95 }) <= 1);

  check('a crew that cannot be paid is not paid',
    buy(p, 'bonus', { money: 10 }) === false);

  const nobody = createProgress();
  check('with nobody on shift there is nothing to pay',
    buy(nobody, 'bonus', { money: 50000 }) === false);

  // Left alone they wind down, and the game has to say so before they stop.
  const tired = createProgress();
  tired.ops.staff = 1;
  let days = 0;
  while (moraleOf(tired) >= MORALE.willTend && days < 20) { restDay(tired); days += 1; }
  check('a crew never thanked stops going to the stove', days > 1 && days < 10,
    `after ${days} days`);
  check('and the shop is told before it happens',
    offers(tired).some((o) => o.id === 'bonus'));

  // It must be worth paying: keen people have to be meaningfully quicker.
  const slow = moraleRate(0, MORALE.speed);
  const fast = moraleRate(1, MORALE.speed);
  check('willing people move faster than unwilling ones', fast > slow * 1.2,
    `${slow} vs ${fast}`);
  check('but nobody is ever twice the worker', fast < slow * 2);
  check('and dawdling is the other way round',
    moraleRate(1, MORALE.delay) < moraleRate(0, MORALE.delay));

  // Robots are machines; the whole mechanic has to pass them by.
  const shop = derive(tired);
  check('the crew mood reaches the shop', typeof shop.morale === 'number');
}

// --- 33. what the shop buys has to be standing in it ---------------------
{
  // Every drawing on the props sheet is there because something needs it.
  // One left unused is a thing the shop sells and never puts in the room.
  const used = new Set([
    ...Object.values(STATION_ART),
    'table', 'stool', 'st_takeaway', 'kiosk_pay', 'robot',
    // The same two in the other look's material, chosen by lookProp.
    'table_steel', 'stool_steel',
    // Scenery the painted rooms already have, kept for the shape fallback.
    'menuboard', 'fridge_old', 'plant', 'st_pass',
  ]);
  const orphans = Object.keys(PROPS).filter((k) => !used.has(k));
  check('no prop is drawn by nothing', orphans.length === 0, orphans.join(', '));

  // The till must stand clear of the door and of the tables, or people walk
  // through it on the way in.
  const spots = [PAY_POINT];
  check('the till is inside the shop',
    spots.every((s) => s.x > 0 && s.x < 1280 && s.y > 0 && s.y < 720));
  check('and not standing in the doorway',
    spots.every((s) => Math.hypot(s.x - ENTRANCE.x, s.y - ENTRANCE.y) > 60));
  check('nor on a table',
    openTables().every((t) => spots.every((s) => Math.hypot(s.x - t.x, s.y - t.y) > 90)));

  // The card reader sits on the counter, so it has to come down with it when
  // the shop changes rooms.
  for (const id of LOOK_IDS) {
    for (const size of SHOP_SIZE_IDS) {
      useLook(id, size);
      const L = shopRoom(id, size);
      check(`the ${size} ${id} room puts the card reader on its counter`,
        PAY_POINT.y === L.counterTop);
      check(`and not out on the floor in front of it`, L.counterTop < L.stationY);
      // The counter is worked from one line on the floor, and that line is in
      // front of the counter rather than inside it.
      check(`the ${size} ${id} room works its counter from the floor`,
        L.workLine > L.counterTop && L.workLine >= L.stationY);
      // Whoever sits at the bar has to be reachable from the floor, or their
      // order can never be taken.
      check(`and the ${size} ${id} bar can be served from the floor`,
        BAR.seats.every((s) => Math.max(s.y + 54, floorTop(L, s.x)) - s.y <= 76));
    }
  }
}

// The first run through the shop ------------------------------------------
//
// Nothing in this game has a button, so the one thing that must never go wrong
// is the line that tells a new player what to do next. A dead end here means
// somebody puts the game down on day one.
{
  useLook(DEFAULT_LOOK);
  const d = FULL_SHOP;
  const kitchen = createKitchen();
  const parties = [];
  const occupancy = new Set();
  const game = {
    player: { x: 640, y: 500, carry: null },
    kitchen, parties,
    wallet: createWallet(),
    day: { phase: 'service' },
  };

  check('the line shows until the first customer has been served', coaching(game));
  game.wallet.served = 1;
  check('and never again after that', !coaching(game));
  game.wallet.served = 0;
  game.day.phase = 'closed';
  check('and not while the shop is shut', !coaching(game));
  game.day.phase = 'service';

  check('an empty shop says it is waiting', nextStep(game).key === 'wait');

  spawnInto(parties, occupancy, () => 0.5, CUSTOMER_TYPES.office, d);
  const p = parties[0];
  p.state = 'awaiting_order';
  check('somebody waiting to order is the next thing to do',
    nextStep(game).key === 'order');

  tryTakeOrder(p);
  const want = p.ordered[0];
  check('once the order is taken it says the kitchen has it',
    nextStep(game).key === 'ordered', nextStep(game).key);

  kitchen.hobs.push({ dish: want, left: 5, of: 5 });
  check('and while it is on, it points at the hatch', (() => {
    const step = nextStep(game);
    return step.key === 'cooking' && step.x === PASS.stand.x;
  })());

  kitchen.hobs.length = 0;
  kitchen.shelf.push({ dish: want });
  check('a plate up on the pass says to go and take it', (() => {
    const step = nextStep(game);
    return step.key === 'take' && step.x === PASS.stand.x;
  })());

  kitchen.shelf.length = 0;
  game.player.carry = { kind: 'dish', dishId: want };
  check('holding the food it points at whoever ordered it', (() => {
    const step = nextStep(game);
    return step.key === 'serve' && step.x === p.x;
  })());

  // Holding a plate nobody ordered used to be a dead end: it said so and
  // stopped, even with somebody sitting there waiting to order.
  p.state = 'awaiting_order';
  p.servedCount = 0;
  check('a plate nobody wants still sends you to take an order',
    nextStep(game).key === 'order');

  p.gone = true;
  check('and says so only when there is nothing else at all',
    nextStep(game).key === 'serveNobody');

  p.gone = false;
  game.player.carry = null;
  p.state = 'arriving';
  p.servedCount = 0;
  check('somebody still crossing the floor says to let them sit',
    nextStep(game).key === 'settling');

  p.state = 'billing';
  check('somebody who has finished eating says to go and be paid',
    nextStep(game).key === 'pay');

  // The lesson only goes forward. Somebody who cooked a second plate before
  // anybody sat down used to be sent back to the stove the moment the first
  // one was served, with the customer eating in front of them.
  p.state = 'eating';
  p.servedCount = p.ordered.length;
  game.player.carry = null;
  kitchen.hobs.push({ dish: want, left: 5, of: 5 });
  check('food still on behind the wall does not undo a customer who is eating',
    nextStep(game).key === 'eating', nextStep(game).key);
  check('and the ring is on them, not on the hatch',
    nextStep(game).x === p.x);
  kitchen.hobs.length = 0;
  p.state = 'billing';

  // Every key it can return has to have words in both languages.
  const keys = ['order', 'ordered', 'take', 'serve', 'serveNobody',
                'pay', 'settling', 'wait', 'eating', 'cooking', 'soothe', 'kitchen'];
  for (const lang of ['en', 'ko']) {
    setLang(lang);
    check(`every step of the first run reads in ${lang}`,
      keys.every((k) => say(`coach.${k}`) !== `coach.${k}`));
  }
  setLang('en');

  // The second lesson: a raised hand. It is the only other thing the shop
  // ever explains, and it waits for a hand to go up to explain it.
  game.wallet.served = 1;
  game.wallet.soothed = 0;
  p.state = 'waiting';
  p.complaint = null;
  check('nothing to say while every table is content', !soothingLesson(game));
  const { raise: raiseHand } = await import('../src/sim/complaint.js');
  raiseHand(p, 'slow', null);
  p.complaint.t = 3;
  check('a raised hand is explained once', soothingLesson(game));
  check('and the ring is on that table',
    soothingStep(game).x === p.x && soothingStep(game).what === 'slow');
  game.wallet.served = 0;
  check('the first lesson is never interrupted by the second', !soothingLesson(game));
  game.wallet.served = 1;
  game.wallet.soothed = 1;
  check('and a shop that has answered one is never told again', !soothingLesson(game));
  p.complaint = null;

  // The third lesson: the door behind the hatch. It is a losing move for most
  // shops, so what is worth guarding is every reason it stays quiet.
  game.wallet.wentIn = 0;
  // From twenty pyeong up: a kitchen with somebody in it besides the head
  // cook, which is the shop where the trip pays.
  game.derived = { staff: 1, kitchenHired: [], kitchenCrew: ['chef', 'prep', 'dish'] };
  p.state = 'waiting';
  kitchen.shelf.length = 0;
  kitchen.orders.length = 0;
  kitchen.hobs.length = 0;
  check('nothing is said while the kitchen is keeping up', !kitchenLesson(game));
  kitchen.orders.push('tteokbokki', 'tteokbokki');
  check('a kitchen falling behind is explained once', kitchenLesson(game));
  game.derived = { staff: 0, kitchenHired: [] };
  // The ten pyeong kitchen is the head cook on his own, and leaning on him
  // sends the food out half done: measured at 2,608 a day behind never going
  // in, so the shop is not told to.
  game.derived = { staff: 1, kitchenHired: [], kitchenCrew: ['chef'] };
  check('nor to a shop whose kitchen is the head cook alone', !kitchenLesson(game));
  game.derived = { staff: 0, kitchenHired: [], kitchenCrew: ['chef', 'prep', 'dish'] };
  check('but never to a shop with nobody on the floor', !kitchenLesson(game));
  game.derived = { staff: 1, kitchenHired: ['fry'], kitchenCrew: ['chef', 'prep', 'dish', 'fry'] };
  check('nor to one that paid for cooks instead', !kitchenLesson(game));
  game.derived = { staff: 1, kitchenHired: [], kitchenCrew: ['chef', 'prep', 'dish'] };
  kitchen.shelf.push({ dish: 'tteokbokki', age: 0 });
  check('nor while a plate is standing on the sill', !kitchenLesson(game));
  kitchen.shelf.length = 0;
  p.state = 'awaiting_order';
  check('nor while somebody is waiting to order', !kitchenLesson(game));
  p.state = 'waiting';
  check('it is back once the floor is clear again', kitchenLesson(game));
  game.wallet.wentIn = 1;
  check('and a shop that has been through is never told again', !kitchenLesson(game));
  kitchen.orders.length = 0;
}

// What the shop says out loud ----------------------------------------------
//
// Nothing in sim/ knows there is such a thing as sound. It drops a word on a
// list the caller hands it, and these checks are that caller.
{
  useLook(DEFAULT_LOOK);
  const d = FULL_SHOP;
  const kitchen = createKitchen();
  const parties = [];
  const occupancy = new Set();
  const world = {
    parties, occupancy, wallet: createWallet(), derived: d, cues: [],
  };

  check('a kitchen with nothing on says no dishes finished',
    updateKitchen(kitchen, 0.5, d) === 0);

  kitchen.orders.push('tteokbokki');
  updateKitchen(kitchen, 999, d);
  check('and says so the tick a dish comes off the heat',
    kitchen.shelf.length === 1);

  spawnInto(parties, occupancy, () => 0.5, CUSTOMER_TYPES.office, d);
  const p = parties[0];
  p.state = 'waiting';
  p.patience = 0.01;
  updateParty(p, 0.5, world);
  check('somebody running out of patience is announced',
    world.cues.includes('walkout'));

  world.cues.length = 0;
  const q = spawnInto(parties, occupancy, () => 0.5, CUSTOMER_TYPES.office, d).party;
  q.state = 'billing';
  q.billTimer = 0.01;
  updateParty(q, 0.5, world);
  check('and so is a table that walks out without paying',
    world.cues.includes('unpaid'));

  // The same run with no list at all is the headless case: it must not throw.
  const quiet = { parties: [], occupancy: new Set(), wallet: createWallet(), derived: d };
  const r = spawnInto(quiet.parties, quiet.occupancy, () => 0.5, CUSTOMER_TYPES.office, d);
  r.party.state = 'waiting';
  r.party.patience = 0.01;
  let threw = false;
  try { updateParty(r.party, 0.5, quiet); } catch { threw = true; }
  check('a caller that wants no cues gets none and no error', !threw);

  // Both switches in the pause menu need words in both languages.
  for (const lang of ['en', 'ko']) {
    setLang(lang);
    check(`the sound switches read in ${lang}`,
      ['pause.sfx', 'pause.music', 'pause.on', 'pause.off']
        .every((k) => say(k) !== k));
  }
  setLang('en');

  // And the two corner buttons must not sit on top of each other.
  check('the mute button is clear of the pause button',
    !hitPauseButton(SOUND_BTN.x, SOUND_BTN.y) && hitSoundButton(SOUND_BTN.x, SOUND_BTN.y));
}

// Advertising ---------------------------------------------------------------
//
// The one that matters: a rewarded ad that did not play must not pay. The
// portal's own docs warn that an SDK given no error callback calls the finish
// callback instead, so the wrapper is the only thing standing between a failed
// ad and a free bonus.
{
  const fake = (behave) => {
    globalThis.window = {
      CrazyGames: {
        SDK: {
          init: async () => {},
          game: { settings: {}, addSettingsChangeListener: () => {} },
          ad: { requestAd: (type, cb) => behave(type, cb) },
        },
      },
    };
  };
  const run = async (behave) => {
    fake(behave);
    const sdkmod = await import(`../src/sdk.js?v=${Math.random()}`);
    await sdkmod.initSdk(() => {});
    const seen = { start: 0, finish: 0, fail: 0, type: null };
    sdkmod.requestAd('rewarded', {
      onStart: () => { seen.start += 1; },
      onFinish: () => { seen.finish += 1; },
      onFail: () => { seen.fail += 1; },
    });
    seen.type = behave.type;
    return seen;
  };

  const ok = await run((type, cb) => { cb.adStarted(); cb.adFinished(); });
  check('an ad that played reports finished, once', ok.finish === 1 && ok.fail === 0);
  check('and reports that it started', ok.start === 1);

  const bad = await run((type, cb) => { cb.adStarted(); cb.adError({ code: 'unfilled' }); });
  check('an ad that failed never reports finished', bad.finish === 0 && bad.fail === 1);

  const cool = await run((type, cb) => cb.adError({ code: 'adCooldown' }));
  check('being told it is too soon is a failure, not a reward', cool.finish === 0 && cool.fail === 1);

  const twice = await run((type, cb) => { cb.adFinished(); cb.adFinished(); cb.adError({}); });
  check('an SDK that calls back twice still pays once', twice.finish === 1 && twice.fail === 0);

  let askedFor = null;
  await run((type, cb) => { askedFor = type; cb.adFinished(); });
  check('the ad asked for is the one requested', askedFor === 'rewarded');

  // A portal that takes the request and then says nothing at all. This one
  // froze the books solid: every button on that screen waits on the answer,
  // so with no answer the evening could only be left by reloading.
  const mute = await run(() => { /* no callback, ever */ });
  check('a portal that never answers has not answered yet', mute.fail === 0 && mute.finish === 0);
  await new Promise((r) => { setTimeout(r, 8300); });
  check('but it gives up on its own and never pays', mute.fail === 1 && mute.finish === 0);

  // And one that starts an ad and then goes quiet is given far longer, because
  // by then something really is on screen.
  const slow = await run((type, cb) => { cb.adStarted(); });
  await new Promise((r) => { setTimeout(r, 8300); });
  check('an ad that is playing is not cut off at the short wait',
    slow.start === 1 && slow.fail === 0 && slow.finish === 0);

  // No portal in the page at all, which is every play outside CrazyGames.
  globalThis.window = {};
  const bare = await import(`../src/sdk.js?v=${Math.random()}`);
  let failed = 0;
  bare.requestAd('midgame', { onFinish: () => { failed -= 99; }, onFail: () => { failed += 1; } });
  check('with no portal the request fails at once and never pays', failed === 1);
  delete globalThis.window;
}

// The nightly offer --------------------------------------------------------
{
  const used = { rewardedUsed: true };
  const fresh = { rewardedUsed: false };
  // What the ad buys is a pair of hands for tomorrow, so the offer stands or
  // falls on whether there is room on the payroll for one — which is also
  // what makes the alternative, hiring one with money, a real alternative.
  const room = { staff: 1, staffMax: 2 };
  const full = { staff: 2, staffMax: 2 };
  check('a shop with room on the payroll is offered a hand',
    rewardOffered({ net: 4000 }, fresh, room));
  check('a shop that is already full is not', !rewardOffered({ net: 4000 }, fresh, full));
  check('a losing day is still offered one', rewardOffered({ net: -200 }, fresh, room));
  check('a shop that has closed is not',
    !rewardOffered({ net: 4000, closed: true }, fresh, room));
  check('and the offer only comes once a night', !rewardOffered({ net: 4000 }, used, room));
  check('a hand already earned is not offered again',
    !rewardOffered({ net: 4000 }, fresh, { ...room, staffBonus: 1 }));
  // The portal's rule: a feature an adblocker has taken away is explained,
  // never left on screen as a button that can only fail.
  check('an adblocked page is offered nothing',
    !rewardOffered({ net: 4000 }, fresh, room, true));

  // The portal requires the way out to look like the way in: same size, and
  // neither button may sit on top of the other.
  check('both buttons are the same size',
    REWARD_BUTTON.w === NEXT_BUTTON.w && REWARD_BUTTON.h === NEXT_BUTTON.h);
  check('and they do not overlap',
    REWARD_BUTTON.x + REWARD_BUTTON.w < NEXT_BUTTON.x);
  const off = onScreen(REWARD_BUTTON.x + 4, REWARD_BUTTON.y + 4);
  check('the offer is only pressable when it is on',
    hitRewardButton(off.x, off.y, { net: 4000 }, fresh, room)
    && !hitRewardButton(off.x, off.y, { net: 4000 }, used, room));
  check('pressing where the offer is never starts tomorrow',
    !hitNextButton(REWARD_BUTTON.x + REWARD_BUTTON.w / 2, REWARD_BUTTON.y + 4));

  for (const lang of ['en', 'ko']) {
    setLang(lang);
    check(`every word the ads need reads in ${lang}`,
      ['ad.wait', 'settle.adBonus', 'settle.adDone', 'settle.adNone', 'settle.adAlt']
        .every((k) => say(k) !== k));
  }
  setLang('en');
}

// --- nothing picked up can strand the hands that picked it up --------------
{
  const pr = createProgress();
  const d = derive(pr);
  const w = makeWorld(d);

  w.kitchen.shelf.push({ dish: 'tteokbokki' });
  check('nobody is waiting for it, so it is left where it is',
    takeWanted(w.kitchen, () => false) === null);
  check('and the pass still has it', w.kitchen.shelf.length === 1);
  check('somebody waiting for it takes it',
    takeWanted(w.kitchen, (id) => id === 'tteokbokki').dish === 'tteokbokki');
  check('and the pass is clear', w.kitchen.shelf.length === 0);

  // A plate whose party walked out goes back on the pass rather than nowhere.
  check('a plate goes back on the pass', putBack(w.kitchen, 'tteokbokki', w.d));
  check('and it is standing there again', w.kitchen.shelf.length === 1);

  // Until the pass is full, at which point it is simply lost, the same as it
  // would be in a real kitchen.
  while (w.kitchen.shelf.length < w.d.outputCap) w.kitchen.shelf.push({ dish: 'tteokbokki' });
  check('a full pass will not take another', !putBack(w.kitchen, 'tteokbokki', w.d));
  check('and does not grow to fit it', w.kitchen.shelf.length === w.d.outputCap);
}

// --- a bigger room draws a bigger crowd ------------------------------------
{
  const day = { number: 1 };
  const room = (seats) => ({ tableCount: (seats - 3) / 3, barCount: 3 });
  const small = spawnIntervalFor(day, room(6));
  const mid = spawnIntervalFor(day, room(12));
  const large = spawnIntervalFor(day, room(15));
  check('a small shop sees fewer people', small > mid, `${small} vs ${mid}`);
  check('a large shop sees more', large < mid, `${large} vs ${mid}`);
  check('the rent of the big room buys custom, not only seats',
    large / mid < 0.95);
  // Half the seats really does mean a good deal less custom. It used to be
  // clamped to a fifth either way, which sent the ten pyeong shop a crowd it
  // had nowhere to seat and turned a fifth of a day away at the door.
  check('and half the seats sees about two thirds of the people',
    small / mid >= 1.35 && small / mid <= 1.5, String(small / mid));
  check('while the room still cannot change the pace without limit',
    small / mid <= 1.45 + 1e-9 && large / mid >= 0.86 - 1e-9);
}

// --- who is in the kitchen -------------------------------------------------
{
  const w = { money: 1000000 };
  const open = (size) => {
    const p = createProgress();
    p.shop = { size, owner: 'owner', look: 'wood' };
    return p;
  };

  // What the kitchen turns out comes from the people in it, not from the
  // lease. A ten pyeong shop is one person doing three jobs.
  const tiny = derive(open('small'));
  const mid = derive(open('mid'));
  check('one person in the kitchen is one person\'s worth of cooking',
    Math.abs(tiny.kitchenPace - KITCHEN_ROLES.chef.pace) < 1e-9, String(tiny.kitchenPace));
  check('taking the chopping and the washing up off him is worth more than he is alone',
    mid.kitchenPace > tiny.kitchenPace * 1.5, `${mid.kitchenPace} vs ${tiny.kitchenPace}`);

  // The big kitchen has the room and the hobs for five and the lease pays for
  // three, which is what the thirty pyeong rent is actually for.
  const big = open('large');
  check('the big shop opens with the same three as the mid-size one',
    derive(big).kitchenCrew.join() === derive(open('mid')).kitchenCrew.join());
  check('and it can take two more', canHireKitchen(big, 'cook') && canHireKitchen(big, 'fry'));
  check('the head cook is not somebody you hire', !canHireKitchen(big, 'chef'));
  check('and not somebody you can let go', buy(big, 'kcrew_chef_fire', w) === false);

  const was = derive(big).kitchenPace;
  check('hiring a second cook', buy(big, 'kcrew_cook', w));
  check('makes the kitchen quicker', derive(big).kitchenPace > was);
  check('and puts a wage on the books',
    dailyCostOf(derive(big)) === SHOP_SIZES.large.dailyRent + KITCHEN_ROLES.cook.dailyWage,
    String(dailyCostOf(derive(big))));
  check('the same person is not hired twice', buy(big, 'kcrew_cook', w) === false);
  check('letting them go takes the wage off again', buy(big, 'kcrew_cook_fire', w)
    && dailyCostOf(derive(big)) === SHOP_SIZES.large.dailyRent);
  check('and the kitchen is back where it was',
    Math.abs(derive(big).kitchenPace - was) < 1e-9);

  // A kitchen fills up, and then it is full. The shop used to go on selling
  // bodies past what the room holds: they worked at half pace on a full wage,
  // so the last hire a twenty pyeong kitchen offered cost nine thousand a day
  // and brought back about three. Nobody should be sold that.
  const cramped = open('small');
  const empty = derive(cramped).kitchenPace;
  buy(cramped, 'kcrew_dish', w);
  const second = derive(cramped).kitchenPace - empty;
  check('the second person in a ten pyeong kitchen is worth a whole person', second > 0.1);
  check('and a third will not fit', canHireKitchen(cramped, 'fry') === false);
  for (const id of SHOP_SIZE_IDS) {
    const z = SHOP_SIZES[id];
    check(`the ${id} kitchen is never sold more than it holds`,
      z.kitchenMax <= z.kitchenRoom, `${z.kitchenMax} vs ${z.kitchenRoom}`);
  }

  // A machine that only carries plates has to carry them at close to walking
  // pace. At 124 against the owner's 285 the serving robot moved the twenty
  // pyeong shop by two hundred a day for fifty-two thousand.
  check('a serving robot keeps up with the floor', ROBOT.speed > 285 * 0.7,
    String(ROBOT.speed));

  // The second cook costs two and a half times the hire and nearly twice the
  // wage of the cheapest pair of hands, so he has to cook like it.
  check('a second cook is worth more than a pair of hands',
    KITCHEN_ROLES.cook.pace > KITCHEN_ROLES.dish.pace * 1.5);

  // The owner back there is a voice, not a pair of hands, so what he is worth
  // is a share of whoever he is standing over.
  const crew = derive(open('mid')).kitchenCrew;
  const size = SHOP_SIZES.mid;
  check('leaning on the head cook is the fastest the kitchen goes',
    pushLift(size, crew, 'chef') > pushLift(size, crew, 'dish'));
  check('and standing in the kitchen saying nothing is worth nothing',
    pushLift(size, crew, null) === 1);
  check('as is leaning on somebody who is not there',
    pushLift(size, crew, 'fry') === 1);

  // The push reaches the pots, which is the whole reason to walk back there.
  const k = createKitchen();
  const d = derive(open('mid'));
  const slow = createKitchen();
  slow.orders.push('tteokbokki');
  k.orders.push('tteokbokki');
  k.push = pushLift(size, crew, 'chef');
  for (let i = 0; i < 30; i++) { updateKitchen(k, STEP, d); updateKitchen(slow, STEP, d); }
  check('a kitchen somebody is pushing is ahead of one nobody is',
    k.hobs[0].left < slow.hobs[0].left, `${k.hobs[0].left} vs ${slow.hobs[0].left}`);
}

// --- Behind the hatch ----------------------------------------------------
// Walking into the kitchen costs you the floor, so getting in and out has to
// be something you do on purpose and never something you do by accident.
{
  useLook('wood', 'mid');
  const far = { x: DOOR.stand.x, y: DOOR.stand.y + 400 };
  const game = () => ({
    day: { phase: 'service' },
    // Somebody who has served a customer: the first lesson is over.
    wallet: { served: 3 },
    player: { x: DOOR.stand.x, y: DOOR.stand.y, carry: null },
    kitchen: { shelf: [] },
    throughT: 0,
    // He tapped the hole. Going round the back is asked for, not drifted into.
    aimedAtHatch: true,
  });

  check('tapping the hatch with empty hands is the way in', canGoThrough(game()));

  // Standing there is what you do while the kitchen cooks: it is where the
  // food comes out and where the first lesson sends you. Arming on that alone
  // took the owner off the floor for the rest of the day — a measured service
  // went from twenty-seven tables to two, with thirteen walkouts.
  const drifted = game();
  drifted.aimedAtHatch = false;
  check('but standing there without asking is not', canGoThrough(drifted) === false);

  // The lesson tells a beginner to wait at the hatch while the kitchen cooks,
  // and while the way in was the hatch that took him through the wall before
  // his first plate came up — he never served anybody. The way in is its own
  // door now, at the other end of the wall, and nothing sends anybody to it,
  // so a first day may walk through it like any other.
  const learner = game();
  learner.wallet.served = 0;
  check('and a first day may go and look at the kitchen',
    canGoThrough(learner) === true);
  const atSill = game();
  atSill.player.x = PASS.stand.x; atSill.player.y = PASS.stand.y;
  check('while waiting at the hatch never takes anybody through it',
    canGoThrough(atSill) === false);

  const away = game();
  away.player.x = far.x; away.player.y = far.y;
  check('standing anywhere else is not', canGoThrough(away) === false);

  const holding = game();
  holding.player.carry = { dish: 'tteokbokki' };
  check('a plate in your hands means you are there to work the hatch',
    canGoThrough(holding) === false);

  const waiting = game();
  waiting.kitchen.shelf.push({ dish: 'tteokbokki' });
  check('and so does a plate waiting on the shelf', canGoThrough(waiting) === false);

  const shut = game();
  shut.day.phase = 'settle';
  check('the kitchen is not somewhere to wander after closing',
    canGoThrough(shut) === false);

  // Holding the spot, not pressing anything.
  const g = game();
  let p = 0;
  for (let i = 0; i < Math.round(WAY_IN / STEP) - 2; i++) p = wayIn(g, STEP);
  check('a moment at the hatch is only part of the way through', p > 0 && p < 1);
  g.player.y = far.y;
  check('stepping away drops it', wayIn(g, STEP) === 0);
  check('and puts the ask away with it', g.aimedAtHatch === false);
  // Walking back is not asking again, so the spot stays cold until he taps it.
  g.player.y = PASS.stand.y;
  for (let i = 0; i < 400; i++) p = wayIn(g, STEP);
  check('walking back onto the spot does nothing', p === 0);
  g.aimedAtHatch = true;
  for (let i = 0; i < 400; i++) p = wayIn(g, STEP);
  check('tapping it again takes you through', p === 1);

  // Inside, he walks a strip of floor and cannot climb into the pots.
  const view = createKitchenView();
  check('he comes in on the kitchen floor',
    view.y >= FLOOR_FROM - 40 && view.y <= WORLD_H);
  const high = kitchenGoal(640, 100);
  check('a tap up by the hobs stops at the floor', high.y === FLOOR_FROM);
  const wide = kitchenGoal(-500, 700);
  check('and a tap off the side stops at the wall', wide.x === 60);

  view.goal = kitchenGoal(200, LINE_Y);
  for (let i = 0; i < 600; i++) updateKitchenView(view, STEP);
  check('he gets where he was sent', Math.abs(view.x - 200) < 4, String(view.x));
  check('and faces that way', view.facing === -1);
  check('and stops when he is there', view.moving === false);

  // Who he ends up standing over.
  const crew = ['chef', 'prep', 'dish'];
  const mid = crewSpot(1, crew.length);
  view.x = mid.x;
  check('standing in front of somebody is leaning on them',
    roleAt(view, crew) === 'prep');
  view.x = mid.x + PUSH_REACH + 20;
  check('and standing between them is leaning on nobody',
    roleAt(view, crew) === null);

  // The way out is the same shape as the way in.
  view.y = FLOOR_FROM;
  check('the floor of the kitchen is not the door', wayOut(view, STEP) === 0);
  view.y = WORLD_H - 20;
  let o = 0;
  for (let i = 0; i < 400; i++) o = wayOut(view, STEP);
  check('standing in the doorway takes you back out', o === 1);
}

// --- What each of them does about being stood over -----------------------
// One thing to do in the kitchen, five answers to it. The decision is which
// of them to walk to, so the five had better not come out the same.
{
  const size = SHOP_SIZES.large;
  const crew = ['chef', 'prep', 'dish', 'cook', 'fry'];
  const at = (id, heat) => pushLift(size, crew, id, heat);

  check('the head cook goes faster the moment you are there', at('chef', 0) > 1.05);
  check('and what comes out while you are is hurried', rushOf('chef') === 1);
  check('which is the only one of them that happens to',
    ['prep', 'dish', 'cook', 'fry'].every((id) => rushOf(id) === 0));

  check('the prep hand does nothing at all at first', at('prep', 0) === 1);
  check('and is still coming round halfway', warmth('prep', 4.5) > 0.4
    && warmth('prep', 4.5) < 0.6);
  check('and in the end beats the head cook', at('prep', 60) > at('chef', 60),
    `${at('prep', 60)} vs ${at('chef', 60)}`);
  check('the head cook does not need warming up', at('chef', 0) === at('chef', 60));

  check('the kitchen hand goes faster', at('dish', 60) > 1);
  check('and starts breaking things', breakRate('dish', 60) > 0);
  check('which is the only one of them that does',
    ['chef', 'prep', 'cook', 'fry'].every((id) => breakRate(id) === 0));
  check('a broken bowl costs real money', BREAKAGE > 0);

  check('the second cook does not care either way', at('cook', 60) === 1);
  check('and the fry cook goes to pieces', at('fry', 60) < 0.9, String(at('fry', 60)));
  check('though never to a standstill', at('fry', 60) >= 0.5);

  // Walking off and coming back is not the same as having stayed.
  check('wandering away loses the prep hand', at('prep', 0) < at('prep', 9));
}

// --- A hurried plate -----------------------------------------------------
{
  const w = makeWorld();
  const d = w.d;
  w.kitchen.rush = 1;
  w.kitchen.orders.push('tteokbokki');
  for (let i = 0; i < 60 * 20 && !w.kitchen.shelf.length; i++) updateKitchen(w.kitchen, STEP, d);
  check('a plate cooked under a push comes out marked',
    w.kitchen.shelf[0] && w.kitchen.shelf[0].rushed === true);

  const plate = takeWanted(w.kitchen, () => true);
  check('and carries the mark off the shelf', plate.rushed === true);

  // Two identical parties, one handed the hurried plate.
  const mk = () => {
    const p = { state: 'waiting', servedCount: 0, ordered: ['tteokbokki'],
      patience: CUSTOMER_TYPES.exam_student.patience * 0.5,
      type: CUSTOMER_TYPES.exam_student };
    return p;
  };
  const calm = mk();
  const cross = mk();
  tryServe(calm, 'tteokbokki', false, false);
  tryServe(cross, 'tteokbokki', false, true);
  check('the table that got it is less happy about the place',
    satisfactionOf(cross) < satisfactionOf(calm),
    `${satisfactionOf(cross)} vs ${satisfactionOf(calm)}`);
  check('and the one that did not is untouched', cross.servedRushed === true
    && calm.servedRushed === undefined);
}

// --- The hatch is a hatch ------------------------------------------------
// It used to be sized to whatever wall was going spare, which made the ten
// pyeong shop — the one with the most bare wall — a picture window.
{
  const sizes = ['small', 'mid', 'large'];
  const got = {};
  for (const look of ['wood', 'steel']) {
    for (const id of sizes) {
      useLook(look, id);
      got[`${look}.${id}`] = { w: PASS.w, h: PASS.h, y: PASS.y, shelfY: PASS.shelfY };
      const room = shopRoom(look, id);

      check(`the ${look} ${id} hatch is no wider than a hatch`, PASS.w <= 210,
        String(PASS.w));
      check('and wide enough to pass a plate through', PASS.w >= 100,
        String(PASS.w));
      check('it stands on its own sill', PASS.y + PASS.h === PASS.shelfY,
        `${PASS.y}+${PASS.h} vs ${PASS.shelfY}`);
      check('and clear of the menu board', PASS.y > room.boardBottom,
        `${PASS.y} vs ${room.boardBottom}`);
      // The sill is a shelf bolted along the wall at counter height, not a
      // ledge hanging off the front of the counter: plates used to stand a
      // body's width in front of it, on the floor.
      check('its sill sits on the counter top',
        PASS.shelfY > room.counterTop && PASS.shelfY < room.counterTop + 20,
        `${PASS.shelfY} vs ${room.counterTop}`);
      check('and runs wider than the hole', PASS.sillTo - PASS.sillFrom > PASS.w,
        `${PASS.sillTo - PASS.sillFrom} vs ${PASS.w}`);
      // The till and the takeaway counter live at the right-hand end. Plates
      // waiting to go out must not stand in the middle of that.
      check('and stops well short of the till', PASS.sillTo < PAY_POINT.x - 80,
        `${PASS.sillTo} vs ${PAY_POINT.x}`);
      check('somebody at the hatch is in reach of the sill',
        atPass(PASS.stand.x, PASS.stand.y));
      // The staff door is its own place, at the left end of the wall, and no
      // part of the sill is it. Working the counter and going round the back
      // are two different errands and must not share a square of floor.
      check('the staff door takes you in', atKitchenDoor(DOOR.stand.x, DOOR.stand.y));
      check('the hatch does not',
        !atKitchenDoor(PASS.stand.x, PASS.stand.y));
      check('nor does the far end of the sill',
        atPass(PASS.sillTo, PASS.stand.y) && !atKitchenDoor(PASS.sillTo, PASS.stand.y));
      check('and the door is clear of the counter',
        DOOR.stand.x + DOOR.w / 2 < PASS.sillFrom,
        `${DOOR.stand.x} vs ${PASS.sillFrom}`);

      // Six plates is what the pass holds fully upgraded.
      const ends = [shelfSpot(0, 6).x, shelfSpot(5, 6).x];
      const gap = (ends[1] - ends[0]) / 5;
      check('six plates stand side by side rather than on each other', gap >= 45,
        String(Math.round(gap)));
      // They may stand along the counter beside the hatch — that is where
      // plates go once the pass itself is full — but never off the counter.
      check('and none of them off the end of the counter',
        ends[0] >= room.counterFrom + 40 && ends[1] <= room.counterTo - 40,
        `${Math.round(ends[0])}..${Math.round(ends[1])}`);
      check('the middle ones are in front of the hole',
        Math.abs(shelfSpot(2, 6).x - PASS.x) <= PASS.w / 2
        && Math.abs(shelfSpot(3, 6).x - PASS.x) <= PASS.w / 2);
      check('and every one of them stands on the sill',
        ends[0] >= PASS.sillFrom - 24 && ends[1] <= PASS.sillTo + 24,
        `${Math.round(ends[0])}..${Math.round(ends[1])} on ${PASS.sillFrom}..${PASS.sillTo}`);
      check('one plate stands in the middle', shelfSpot(0, 1).x === PASS.x);
    }
  }
  // One hatch, the same in all six shops. It is a hole cut in a wall, not a
  // thing that grows with the rent, and for a while it did grow: the frame
  // was half as tall as it was wide, the thirty pyeong room has fifty-four
  // pixels of wall between its painted menu and its counter, and the hatch
  // shrank to fit — so the biggest shop had the smallest hatch, with a head
  // cook nobody could make out. The letterbox frame fits that wall at full
  // width. The margin in the thirty pyeong room is two pixels, so if this
  // ever fails, that is what moved.
  const boxes = new Set(Object.values(got).map((g) => `${g.w}x${g.h}`));
  check('every shop has the same hatch', boxes.size === 1,
    [...boxes].join(' '));
  check('and it is a letterbox', got['wood.mid'].w > got['wood.mid'].h * 2,
    `${got['wood.mid'].w}x${got['wood.mid'].h}`);
  check('every hatch is in the same place along the wall',
    PASS.x === 803, String(PASS.x));
  useLook('wood', 'mid');
}

// --- A tap lands where the picture says it does ---------------------------
// The plates are drawn in their slots along the sill. For a long time the tap
// only knew about the hatch, so the two end plates of six were visible, were
// on a shelf somebody could walk to, and could not be picked up.
{
  for (const look of ['wood', 'steel']) {
    for (const id of ['small', 'mid', 'large']) {
      useLook(look, id);
      const mid = (PASS.y + PASS.shelfY) / 2;
      for (let i = 0; i < 6; i++) {
        const at = shelfSpot(i, 6).x;
        check(`${look} ${id}: the tap sees plate ${i + 1} as the hatch`,
          onPass(at, PASS.shelfY - 4), String(Math.round(at)));
        const g = goalFor([], at, PASS.shelfY - 4);
        const near = Math.abs(g.x - at) < 1 || g.x === PASS.x;
        check('and sends him to it, not past it', near,
          `tapped ${Math.round(at)} -> ${Math.round(g.x)}`);
        check('and he can reach it from there', atPass(g.x, g.y),
          `${Math.round(g.x)},${g.y}`);
      }
      // One plate stands in the middle of the hole, which is also the way in.
      const one = shelfSpot(0, 1).x;
      check('one plate is reachable too', atPass(goalFor([], one, mid).x, PASS.stand.y));
      // No plate on the sill is ever the way into the kitchen.
      check('and tapping any plate is not a tap on the way in',
        !atKitchenDoor(shelfSpot(0, 6).x, PASS.stand.y)
        && !atKitchenDoor(shelfSpot(5, 6).x, PASS.stand.y));
    }
  }
  useLook('wood', 'mid');
}

// --- Tapping a plate comes away with that plate ---------------------------
{
  useLook('wood', 'mid');
  const w = { kitchen: createKitchen() };
  w.kitchen.shelf = [
    { dish: 'tteokbokki' }, { dish: 'kimbap' }, { dish: 'sundae' },
    { dish: 'odeng' }, { dish: 'ramen' }, { dish: 'twigim' },
  ];
  const left = shelfSpot(0, 6).x;
  const right = shelfSpot(5, 6).x;
  check('standing at the left end takes the left plate',
    takeWanted(w.kitchen, () => true, left).dish === 'tteokbokki');
  // Five left now, so the slots move under him; the far one is still the far
  // one, which is the point.
  check('and at the right end, the right plate',
    takeWanted(w.kitchen, () => true, right).dish === 'twigim');
  check('a dish nobody wants is still not taken',
    takeWanted(w.kitchen, (d) => d === 'odeng', left).dish === 'odeng');
  check('and with no spot named it takes the first it can',
    takeWanted(w.kitchen, () => true).dish === 'kimbap');
}

// --- Customers outrank the hatch they are standing in front of ------------
{
  useLook('wood', 'mid');
  const sitter = {
    gone: false, x: PASS.x, y: PASS.shelfY + 20,
    members: [{ ox: 0, oy: 0 }],
  };
  const on = goalFor([sitter], PASS.x, PASS.shelfY + 20);
  check('a tap on somebody in front of the pass goes to them',
    on.y === sitter.y + 54, `${on.x},${on.y}`);
  const off = goalFor([sitter], PASS.sillTo - 4, PASS.shelfY - 4);
  check('and a tap on the far end of the sill still goes to the sill',
    off.y === PASS.stand.y, `${Math.round(off.x)},${off.y}`);
  check('tapping bare floor is just a walk',
    goalFor([], 400, 640).x === 400);
}

// --- What the play test turned up ----------------------------------------
{
  // Coming out of the kitchen used to drop him on the one spot that takes him
  // back into it, so he went out and straight back in with nothing pressed.
  useLook('wood', 'mid');
  const g = {
    day: { phase: 'service' },
    wallet: { served: 3 },
    player: { x: DOOR.stand.x, y: DOOR.stand.y + 44, carry: null },
    kitchen: { shelf: [] },
    throughT: 0,
    throughHeld: true,
    aimedAtHatch: true,
  };
  check('just out of the kitchen is not on the way back in', canGoThrough(g) === false);
  let p = 0;
  for (let i = 0; i < 400; i++) p = wayIn(g, STEP);
  check('and standing there does nothing at all', p === 0);
  g.player.y = DOOR.stand.y + 400;
  wayIn(g, STEP);
  check('walking off the spot unlatches it', g.throughHeld === false);
  g.player.y = DOOR.stand.y;
  g.aimedAtHatch = true;
  for (let i = 0; i < 400; i++) p = wayIn(g, STEP);
  check('and asking again works as it did', p === 1);

  // The crew stand on the floor of whichever kitchen it is. The three were
  // drawn at three distances, so one line for all of them had them standing
  // on the cupboards in the ten pyeong one.
  check('the crew stand below where the floor starts', LINE_Y > FLOOR_TOP);
  check('and the owner stands in front of the crew', FLOOR_FROM > LINE_Y);
  check('and still has room before the way out', DOOR_Y > FLOOR_FROM);
  for (const id of ['small', 'mid', 'large']) {
    check(`the ${id} kitchen is drawn past its own floor line`, pictureTo(id) > FLOOR_TOP,
      String(pictureTo(id)));
    check('and not off the bottom of the screen', pictureTo(id) <= 720);
  }
  check('the closest-drawn kitchen is the one that needs the most floor painting',
    pictureTo('small') < pictureTo('large'));
}

{
  // Two part-timers with nothing to do used to stand inside each other.
  const d = { ...FULL_SHOP, staff: 3, robots: 2 };
  const crew = createHelpers(d, []);
  const staff = crew.filter((h) => h.kind === 'staff');
  const homes = staff.map((h) => h.homeX);
  check('every part-timer has a spot of their own', new Set(homes).size === homes.length);
  check('and far enough apart to be two people',
    Math.min(...homes.slice(1).map((x, i) => x - homes[i])) >= 56);
  const bots = crew.filter((h) => h.kind === 'robot');
  check('and so does every robot',
    new Set(bots.map((h) => h.homeX)).size === bots.length);

  // Nobody to serve and nothing to carry: they go to their own spot and stop.
  const world = { parties: [], wallet: createWallet(), occupancy: new Set(), derived: d, cues: [] };
  const kitchen = createKitchen();
  for (let i = 0; i < 60 * 12; i++) updateHelpers(crew, STEP, world, kitchen, d);
  const at = staff.map((h) => Math.round(h.x));
  check('and that is where they end up', at.every((x, i) => Math.abs(x - homes[i]) < 6),
    at.join());
  check('so no two of them are in the same place',
    Math.min(...at.slice(1).map((x, i) => x - at[i])) >= 50, at.join());
}

{
  // One day is a day.
  setLang('en');
  check('a day is not 1 days', say('start.day1') === '1 day');
  setLang('ko');
  check('and reads right in Korean too', say('start.day1') === '1일');
  setLang('en');
}

{
  // A refresh at the books leaves you at the books.
  const booksGame = () => {
    const g = { wallet: createWallet(), progress: createProgress(), day: createDay(), ad: {} };
    g.day.number = 4;
    g.day.phase = 'settlement';
    g.day.record = {
      number: 4, revenue: 91000, wages: 23000, net: 68000,
      served: 31, walkouts: 2, covered: 3, unpaid: 1,
      met: { office_worker: 11, exam_student: 7 },
    };
    g.ad.rewardedUsed = true;
    return g;
  };

  const sent = serialize(booksGame());
  check('a day at the books saves its books', sent.settling !== null);
  check('and still saves tomorrow as the day', sent.day === 5);

  const read = deserialize(JSON.stringify(sent));
  check('the books survive the round trip', read !== null && read.settling !== null);

  const land = { wallet: createWallet(), progress: createProgress(), day: createDay(), ad: {} };
  check('a save is taken', applySave(land, read) === true);
  check('and lands back at the books', land.day.phase === 'settlement');
  check('on the day the books are for', land.day.number === 4, String(land.day.number));
  check('with the night\'s figures intact',
    land.day.record.net === 68000 && land.day.record.served === 31
    && land.day.record.met.office_worker === 11,
    JSON.stringify(land.day.record));
  check('and the ad already taken', land.ad.rewardedUsed === true);

  // Anything that does not read cleanly falls back to the old behaviour: the
  // morning after, with the money already banked.
  const drop = (fn) => {
    const copy = JSON.parse(JSON.stringify(sent));
    fn(copy);
    const back = deserialize(JSON.stringify(copy));
    if (back === null) return 'whole save rejected';
    const g = { wallet: createWallet(), progress: createProgress(), day: createDay(), ad: {} };
    applySave(g, back);
    return g.day.phase === 'settlement' ? 'still at the books' : 'next morning';
  };
  check('books for the wrong day are dropped',
    drop((c) => { c.settling.record.number = 2; }) === 'next morning');
  check('books with no record are dropped',
    drop((c) => { delete c.settling.record; }) === 'next morning');
  check('books with a missing figure are dropped',
    drop((c) => { delete c.settling.record.net; }) === 'next morning');
  check('books with a junk figure are dropped',
    drop((c) => { c.settling.record.revenue = 'lots'; }) === 'next morning');
  check('a build with no books at all starts the next day',
    drop((c) => { delete c.settling; }) === 'next morning');

  // A day still in service saves nothing of the kind.
  const mid = { wallet: createWallet(), progress: createProgress(), day: createDay() };
  mid.day.record = { number: 1, net: 5 };
  check('a day in service saves no books', serialize(mid).settling === null);
}

// --- The self-serve bar ---------------------------------------------------
// Bought once, then it costs time for the rest of the shop's life. What has
// to hold is that it stands somewhere a plate does not, that it only does
// anything while it has something in it, and that it runs down.
{
  for (const look of ['wood', 'steel']) {
    for (const id of ['small', 'mid', 'large']) {
      useLook(look, id);
      const room = shopRoom(look, id);
      check(`the ${look} ${id} self-serve bar stands on the counter`,
        SELF_BAR.x > room.counterFrom + 40 && SELF_BAR.x < room.counterTo - 40,
        String(SELF_BAR.x));
      // Six plates is what the pass holds fully upgraded, and they spread
      // along the counter. Nothing may be standing where one of them goes.
      check('and clear of every plate on the shelf',
        SELF_BAR.x + SELF_BAR.w / 2 < shelfSpot(0, 6).x - 24,
        `${SELF_BAR.x + SELF_BAR.w / 2} vs ${Math.round(shelfSpot(0, 6).x)}`);
      check('it stands on the counter top, not on the front of it',
        SELF_BAR.y > room.counterTop && SELF_BAR.y < room.workLine,
        `${SELF_BAR.y} in ${room.counterTop}..${room.workLine}`);
      check('and clear of the painted menu board',
        SELF_BAR.y - SELF_BAR_H > room.boardBottom,
        `${SELF_BAR.y - SELF_BAR_H} vs ${room.boardBottom}`);
      check('somebody at it is in reach of it',
        atSelfBar(SELF_BAR.stand.x, SELF_BAR.stand.y));
      check('and somebody at the hatch is not',
        !atSelfBar(PASS.stand.x, PASS.stand.y),
        `${Math.round(Math.abs(PASS.stand.x - SELF_BAR.stand.x))} apart,`
        + ` reach ${SELF_BAR_REACH}`);
    }
  }
  useLook('wood', 'mid');

  // A shop that has not bought one gets nothing from it, however full it is.
  const bar = createSelfBar();
  const waiting = [{ gone: false, state: 'waiting' }, { gone: false, state: 'waiting' }];
  check('a shop with no self-serve bar gets nothing',
    selfBarCalm({ derived: { selfbar: false }, selfbar: bar }) === 1);
  check('and one that has bought one waits easier',
    selfBarCalm({ derived: { selfbar: true }, selfbar: bar }) === SELF_BAR_CALM);

  // It runs down while people sit at it, and only while they do.
  useSelfBar(bar, 1, waiting, { selfbar: true });
  check('it runs down while people are waiting', bar.level < SELF_BAR_FULL,
    String(bar.level));
  const held = bar.level;
  useSelfBar(bar, 1, [{ gone: false, state: 'eating' }], { selfbar: true });
  check('and not while they are eating', bar.level === held);
  useSelfBar(bar, 1, waiting, { selfbar: false });
  check('and not at all in a shop that never bought one', bar.level === held);

  // Empty, it is worth nothing again, and the last of it tapers rather than
  // switching off, so the trays mean something before they read nothing.
  bar.level = 0;
  check('an empty one is worth nothing',
    selfBarCalm({ derived: { selfbar: true }, selfbar: bar }) === 1);
  bar.level = SELF_BAR_LOW / 2;
  const half = selfBarCalm({ derived: { selfbar: true }, selfbar: bar });
  check('and the last of it tapers', half > SELF_BAR_CALM && half < 1, String(half));
  check('a bar this low wants filling', needsRestock(bar));

  // Filling it takes real time and stops at full.
  let guard = 0;
  while (restockSelfBar(bar, 1 / 60) && guard < 600) guard += 1;
  check('filling it from empty takes a second or two',
    guard > 30 && guard < 240, `${(guard / 60).toFixed(2)}s`);
  check('and it stops at full', bar.level === SELF_BAR_FULL);
  check('a full one does not want filling', !needsRestock(bar));
  check('and standing there longer does nothing', restockSelfBar(bar, 1) === false);

  // Every morning it is laid out again, whatever last night left.
  bar.level = 0;
  fillSelfBar(bar);
  check('and the trays are laid out again every morning', bar.level === SELF_BAR_FULL);
}

// --- The settlement screen offers it --------------------------------------
{
  const p = createProgress();
  p.shop = { size: 'mid', owner: 'owner', look: 'wood' };
  check('a shop with no self-serve bar is sold one',
    offers(p, 40).some((o) => o.id === 'selfbar'));
  check('and starts without one', derive(p).selfbar === false);
  p.levels.selfbar = 1;
  check('one that has bought one has one', derive(p).selfbar === true);
  check('and is not sold a second',
    !offers(p, 40).some((o) => o.id === 'selfbar'));
}

// --- A word in the kitchen carries out of the door ------------------------
// Without this a trip through the hatch buys only the seconds spent behind
// it, which never once covered the floor time it cost.
{
  const d = { ...FULL_SHOP, kitchenRate: 1, hobs: 1, outputCap: 6 };
  // How far one plate gets in a second, under whatever the kitchen is on.
  const progress = (k, secs) => {
    k.orders.length = 0;
    k.hobs.length = 0;
    k.hobs.push({ dish: 'tteokbokki', left: 1000, of: 1000 });
    const before = k.hobs[0].left;
    for (let i = 0; i < secs * 60; i++) updateKitchen(k, 1 / 60, d);
    return before - k.hobs[0].left;
  };

  const plain = createKitchen();
  const flat = progress(plain, 1);
  check('a kitchen with nobody over it works at its own pace',
    Math.abs(flat - 1) < 0.02, String(flat));

  const pushed = createKitchen();
  holdPush(pushed, 1.5);
  check('standing over somebody lifts it', progress(pushed, 1) > flat * 1.4);
  check('and the kitchen carries that out of the door', pushed.coast === COAST
    || pushed.coast > COAST - 1.1, String(pushed.coast));

  // He walks out. The lift is gone from `push` and the tail is what is left.
  pushed.push = 1;
  pushed.rush = 0;
  const tail = progress(pushed, 1);
  check('it keeps going once he has gone', tail > flat * 1.2, String(tail));
  check('and runs down as it goes', pushed.coast < COAST, String(pushed.coast));

  // Right to the end of the tail and it is an ordinary kitchen again.
  let guard = 0;
  while (pushed.coast > 0 && guard < 60 * 200) {
    updateKitchen(pushed, 1 / 60, d);
    guard += 1;
  }
  check('the tail is as long as it says it is',
    Math.abs(guard / 60 - COAST) < 2, `${(guard / 60).toFixed(1)}s of ${COAST}`);
  check('and then it is an ordinary kitchen again',
    Math.abs(progress(pushed, 1) - flat) < 0.02);

  // Standing over somebody who works slower for being watched is bad while
  // you are there and nothing at all afterwards.
  const sulked = createKitchen();
  holdPush(sulked, 0.6);
  check('a kitchen that was slowed down carries nothing out of the door',
    sulked.coast === 0);
  check('though it is still slow while he stands there',
    progress(sulked, 1) < flat * 0.7);

  // Walking to the door goes past whoever stands between it and the head
  // cook, and a fraction of a second of them must not wipe the trip.
  const brushed = createKitchen();
  holdPush(brushed, 1.5);
  holdPush(brushed, 1.02);
  check('brushing past somebody on the way out keeps the better word',
    brushed.coastLift === 1.5 && brushed.coast === COAST,
    `${brushed.coastLift} for ${brushed.coast}`);
  // A better word still replaces a worse one, and starts the clock again.
  updateKitchen(brushed, 5, d);
  holdPush(brushed, 1.8);
  check('and a better one still replaces it',
    brushed.coastLift === 1.8 && brushed.coast === COAST);

  // The morning wipes it, like everything else in there.
  const overnight = createKitchen();
  holdPush(overnight, 1.5);
  clearKitchen(overnight);
  check('and the morning wipes it', overnight.coast === 0 && overnight.push === 1);
}

// --- word of mouth ---------------------------------------------------------
//
// The point of the thing: a shop that turns people away gets fewer people
// through the door tomorrow, and one that looks after them gets more. Without
// that loop a bigger room is free money, which is the opposite of the game.
{
  const { REPUTATION, dayVerdict, reputationAfter } =
    await import('../src/data/operations.js');

  const good = { served: 40, walkouts: 2, unpaid: 0, satSum: 40 * 0.9, satCount: 40 };
  const bad = { served: 20, walkouts: 24, unpaid: 2, satSum: 20 * 0.55, satCount: 20 };

  check('a day that looked after people is judged above one that did not',
    dayVerdict(good) > dayVerdict(bad) + 0.25,
    `${dayVerdict(good).toFixed(2)} vs ${dayVerdict(bad).toFixed(2)}`);

  // A handful of customers is not a verdict. A shop that saw four people
  // should not be ruined, or made, by them.
  check('too quiet a day is no verdict at all',
    dayVerdict({ served: 2, walkouts: 0, unpaid: 0, satSum: 2, satCount: 2 }) === null);
  check('and leaves the word where it was',
    reputationAfter(0.42, { served: 2, walkouts: 0, unpaid: 0, satSum: 2, satCount: 2 })
      === 0.42);

  // It moves, but not all at once: one good day does not undo a bad week.
  const lifted = reputationAfter(0.3, good);
  check('one good day lifts the word without finishing the job',
    lifted > 0.3 && lifted < dayVerdict(good),
    `${lifted.toFixed(2)}`);
  const sunk = reputationAfter(0.8, bad);
  check('and one bad day drops it the same way', sunk < 0.8 && sunk > dayVerdict(bad));

  // Repeated, it settles on what the shop deserves, and stays inside 0..1.
  let r = REPUTATION.start;
  for (let i = 0; i < 60; i++) r = reputationAfter(r, bad);
  check('a shop that keeps turning people away ends up near its verdict',
    Math.abs(r - dayVerdict(bad)) < 0.01 && r >= 0 && r <= 1, `${r.toFixed(3)}`);

  // And the door is the thing it moves.
  const { moraleRate: rate } = await import('../src/data/operations.js');
  check('a well thought of shop draws people faster than a shunned one',
    rate(0.9, REPUTATION.crowd) < rate(0.2, REPUTATION.crowd) * 0.72,
    `${rate(0.9, REPUTATION.crowd).toFixed(2)} vs ${rate(0.2, REPUTATION.crowd).toFixed(2)}`);
}

// --- complaints -------------------------------------------------------------
//
// The shop's failings have faces now. Each one has to come up when the thing
// that causes it happens, cost something while it stands, and be worth
// answering — and answering has to be the same gesture as everything else in
// this game, which is standing there.
{
  const { COMPLAINTS, WHEN } = await import('../src/data/complaints.js');
  const { raise, pending, speed, tend, regard, checkPlate } =
    await import('../src/sim/complaint.js');
  const { needsSoothing, trySoothe } = await import('../src/sim/customer.js');

  // Nobody raises two at once: a queue of grievances over one head is a wall
  // of text nobody reads in the middle of a lunch rush.
  {
    const w = makeWorld();
    const p = spawnInto(w.parties, w.occupancy, Math.random,
      CUSTOMER_TYPES.office_worker, w.d).party;
    check('somebody can put their hand up', raise(p, 'slow', w.world) === true);
    check('and it is waiting to be answered', needsSoothing(p) === true);
    check('but only one thing at a time', raise(p, 'cold', w.world) === false);
    check('and only about something real', raise(p, 'nonsense', w.world) === false);

    // While it stands, their patience goes faster. This is what turns a
    // complaint into a walkout.
    check('an unanswered one spends their patience faster',
      speed(p) === COMPLAINTS.slow.drain && speed(p) > 1);
    check('and costs the shop at the till', regard(p) === COMPLAINTS.slow.unresolved);

    // Standing at the table. Not an instant, and not a button.
    check('a moment at the table is not enough', tend(p, 0.2) === false);
    check('still waiting', pending(p) === true);
    // Worn down to nearly nothing, which is when people actually speak up.
    p.patience = p.type.patience * 0.2;
    const was = p.patience;
    check('standing there long enough settles it', tend(p, COMPLAINTS.slow.tend) === true);
    check('and it stops costing what it cost',
      regard(p) === COMPLAINTS.slow.resolved && regard(p) > COMPLAINTS.slow.unresolved);
    check('they calm down again', p.patience > was, `${was} -> ${p.patience}`);
    check('but never past what they came in with', p.patience <= p.type.patience);
    check('and their patience runs at its own speed once more', speed(p) === 1);
    check('nothing more to answer', needsSoothing(p) === false);
  }

  // Answering is the only thing that ever helps, so it has to be worth more
  // than it costs. Every complaint has to settle above where it stood.
  for (const c of Object.values(COMPLAINTS)) {
    check(`'${c.id}' is better answered than ignored`, c.resolved > c.unresolved);
    check(`and '${c.id}' takes a moment of somebody's day`, c.tend > 0 && c.tend <= 3);
    check(`and ignoring '${c.id}' costs patience`, c.drain > 1);
  }

  // A plate carries its own history to the table.
  {
    const w = makeWorld();
    const hot = spawnInto(w.parties, w.occupancy, Math.random,
      CUSTOMER_TYPES.office_worker, w.d).party;
    checkPlate(hot, { rushed: false, age: 1 }, w.world);
    check('a plate taken straight over is nothing to complain about',
      hot.complaint === null);
    const cold = spawnInto(w.parties, w.occupancy, Math.random,
      CUSTOMER_TYPES.office_worker, w.d).party;
    checkPlate(cold, { rushed: false, age: WHEN.coldAfter + 1 }, w.world);
    check('one left standing on the pass is', cold.complaint && cold.complaint.id === 'cold');
    const raw = spawnInto(w.parties, w.occupancy, Math.random,
      CUSTOMER_TYPES.office_worker, w.d).party;
    checkPlate(raw, { rushed: true, age: 0 }, w.world);
    check('and so is one the owner hurried the cook over',
      raw.complaint && raw.complaint.id === 'rushed');
  }

  // Some apologies cost a dish. It comes off the till when it is settled, not
  // when it is raised: you pay for the comp, not for being complained at.
  {
    const w = makeWorld();
    w.world.wallet = w.wallet;
    w.wallet.money = 50000;
    const p = spawnInto(w.parties, w.occupancy, Math.random,
      CUSTOMER_TYPES.office_worker, w.d).party;
    raise(p, 'cold', w.world);
    check('being complained at costs nothing by itself', w.wallet.money === 50000);
    trySoothe(p, COMPLAINTS.cold.tend, w.world);
    check('comping the plate does', w.wallet.money === 50000 - COMPLAINTS.cold.appease,
      String(w.wallet.money));
  }

  // Nobody is barracked during the practice opening. Being taught to carry a
  // plate while somebody shouts about a cold one teaches one thing, and it is
  // not how to carry a plate.
  {
    const w = makeWorld();
    w.world.practice = true;
    const p = spawnInto(w.parties, w.occupancy, Math.random,
      CUSTOMER_TYPES.office_worker, w.d).party;
    check('the first lesson is never interrupted', raise(p, 'slow', w.world) === false);
  }
}

// --- what kind of day it is ------------------------------------------------
{
  const plain = derive(createProgress());

  check('the opening day is never anything but ordinary',
    rollDayEvent(1, plain, () => 0) === null);
  // The first night always names the day after it, whatever the dice say, and
  // never names one the player has not been taught to handle.
  check('the first night always has something to say',
    [0, 0.34, 0.67, 0.999].every((r) => FIRST_NIGHT.includes(rollDayEvent(2, plain, () => r))));
  check('after that a day can be something', rollDayEvent(3, plain, () => 0) !== null);
  check('and most days still are not', rollDayEvent(3, plain, () => 0.999) === null);

  // Nothing is drawn that the shop cannot have. A no-show needs somebody to
  // not turn up, and nobody writes about a shop nobody has heard of.
  {
    let staffless = 0;
    let unknown = 0;
    const d0 = { ...plain, staff: 0, reputation: 0.2 };
    for (let i = 0; i < 400; i++) {
      const id = rollDayEvent(9, d0, () => i / 400);
      if (id === 'noshow') staffless += 1;
      if (id === 'buzz') unknown += 1;
    }
    check('a shop with nobody to lose never loses anybody', staffless === 0);
    check('and one nobody has heard of is never written about', unknown === 0);
  }

  // Every lever reaches the shop through the derived numbers, which is the
  // only road any of them takes.
  {
    const wet = applyEvent(plain, 'rain');
    check('rain thins the crowd and settles it', wet.crowd > 1 && wet.patience > 1);
    const out = applyEvent({ ...plain, staff: 1 }, 'noshow');
    check('a no-show costs a pair of hands', out.staffOut === 1);
    check('and does not cost the wage', dailyCostOf(out) === dailyCostOf({ ...plain, staff: 1 }));
    check('nobody can fail to turn up who was never hired',
      applyEvent({ ...plain, staff: 0 }, 'noshow').staffOut === 0);
  }

  // A short delivery takes the dearest things off the board, never the one
  // dish the shop opened with.
  {
    const rich = createProgress();
    for (const id of ['odeng', 'ramen', 'budae', 'donkatsu', 'jeyuk']) rich.levels[id] = 1;
    const short = applyEvent(derive(rich), 'shortage');
    check('a short delivery takes three things off', short.soldOut.length === 3);
    check('and they are the dearest three',
      ['budae', 'jeyuk', 'donkatsu'].every((id) => short.soldOut.includes(id)),
      short.soldOut.join(','));
    check('there is always something left to sell',
      short.dishes.has('tteokbokki') && short.dishes.has('kimbap'));
    check('the two opening dishes are never short', !applyEvent(plain, 'shortage').soldOut);
  }

  check('an ordinary day bends nothing', applyEvent(plain, null) === plain);
}

// --- the rent, and the end of the lease ------------------------------------
{
  const mid = SHOP_SIZES.mid;
  check('the first week is the rent that was signed for',
    rentFor(mid, 1) === mid.dailyRent && rentFor(mid, RENT.every) === mid.dailyRent);
  check('it goes up the week after', rentFor(mid, RENT.every + 1) > mid.dailyRent);
  check('and it only ever goes one way',
    rentFor(mid, 60) >= rentFor(mid, 30) && rentFor(mid, 30) >= rentFor(mid, 10));
  check('it stops climbing', rentFor(mid, 900) === rentFor(mid, 9000),
    String(rentFor(mid, 900)));
  check('it never gets past the cap', rentFor(mid, 9000) <= mid.dailyRent * RENT.cap);
  check('a rise is announced on the day it lands',
    rentRiseOn(mid, RENT.every + 1) > 0 && rentRiseOn(mid, RENT.every + 2) === 0);
  check('and the rent is what the day costs',
    derive({ ...createProgress(), day: RENT.every + 1 }).rent === rentFor(mid, RENT.every + 1));

  // Owing money once is a warning. Twice is the end of it.
  //
  // The day is shut by hand rather than played out: what is under test is what
  // the books do with a balance, not how the balance got there.
  const shutUp = (money, owed) => {
    const w = makeWorld();
    const progress = createProgress();
    progress.arrears = owed;
    const day = createDay();
    w.world.progress = progress;
    w.wallet.money = money;
    snapshotWallet(day, w.wallet);
    day.clock = 0;
    day.closing = 0;
    for (let i = 0; i < 400 && day.phase !== 'settlement'; i++) updateDay(day, STEP, w.world);
    return { progress, day };
  };

  const once = shutUp(-1, 0);
  check('a day ended owing money is counted', once.progress.arrears === 1);
  check('and the shop is still open', !once.progress.closed);

  const twice = shutUp(-1, BROKE.grace - 1);
  check('the next one closes it', twice.progress.closed === true);
  check('and the books say so', twice.day.record.closed === true);

  const paid = shutUp(900000, 1);
  check('a day that pays for itself wipes the slate', paid.progress.arrears === 0);
  check('and leaves the books with nothing to warn about', !paid.day.record.arrears);
}

{
  // --- the run and the gauge ---------------------------------------------
  //
  // Both of these end up on the same bill, which is the whole reason they are
  // worth testing: a bonus that is fine alone can be absurd on top of another.
  const steps = COMBO.tiers.map((t) => t.at);
  check('a plate on its own is not a run', comboBonus(1) === 0);
  check('the run bonus never goes backwards',
    steps.every((at, i) => i === 0 || comboBonus(at) > comboBonus(steps[i - 1])));
  check('and it stops at the last step',
    comboBonus(999) === COMBO.tiers[COMBO.tiers.length - 1].bonus);
  check('the shop shouts once per step, not once per plate',
    steps.every((at) => comboStep(at) > 0)
    && [1, 4, 6, 8, 9, 11].every((n) => comboStep(n) === 0));

  // The bill, with and without a run behind it. Everything else about the two
  // tables is identical, so the only thing that can move the figure is the run.
  const billWith = (bonus) => {
    const w = createWallet();
    const p = {
      type: CUSTOMER_TYPES.soldier, ordered: ['tteokbokki'], patience: 34,
      servedCount: 1, comboBonus: bonus,
    };
    // rand() returning 1 never leaves a tip, so the tip cannot blur the test.
    settleBill(w, p, [], FULL_SHOP, () => 1);
    return w.money;
  };
  check('no run leaves the bill alone', billWith(0) === billWith(undefined));
  check('a run adds exactly what it says to the bill',
    Math.abs(billWith(0.25) / billWith(0) - 1.25) < 0.02);
  // The top step is what decides whether a good player can outrun the rent,
  // so it is pinned: raising it is a balance decision, not a tidy-up.
  check('and the longest run is worth a quarter of the bill',
    COMBO.tiers[COMBO.tiers.length - 1].bonus === 0.25);

  // The books' high scores. A record broken is said once; the same day's
  // figures the next night are no longer a record.
  const prog = createProgress();
  const night = { net: 50000, served: 20, bestCombo: 7 };
  const first = recordDay(prog, night);
  check('the first night breaks every record', first.net && first.served && first.combo);
  const second = recordDay(prog, night);
  check('and the same night again breaks none',
    !second.net && !second.served && !second.combo);
  check('the best figures are kept', prog.best.net === 50000 && prog.best.combo === 7);
  check('a worse night does not lower them',
    !recordDay(prog, { net: 10, served: 1, bestCombo: 1 }).net && prog.best.net === 50000);
}

// --- the shape of a trading day -------------------------------------------
//
// The rushes exist to make the day uneven. What they must not do is change
// how many people come in a day: the whole economy was measured on that one
// figure, so a rush that quietly brings a tenth more customers is a pay rise
// nobody asked for and nobody would find.
{
  const span = (i) => RUSHES[i].upTo - (i === 0 ? 0 : RUSHES[i - 1].upTo);
  const mean = RUSHES.reduce((sum, r, i) => sum + span(i) * r.rate, 0);
  check('the stretches cover the whole day',
    RUSHES[RUSHES.length - 1].upTo >= 1 && RUSHES.every((r, i) => span(i) > 0));
  // A touch above one on purpose. Bunching arrivals costs a shop custom even
  // when the total is unchanged — the rush overflows the seats while the lull
  // leaves them empty — and the extra few per cent of the quiet stretches is
  // what puts the night's takings back where they were measured.
  check('and bring about the flat day\'s crowd', Math.abs(mean - 1) < 0.12, mean.toFixed(3));

  check('the day opens quiet and ends quiet',
    !rushAt(DAY_LENGTH).peak && !rushAt(0).peak);
  check('and has two rushes in it', RUSHES.filter((r) => r.peak).length === 2);
  check('a rush is busier than the stretch before it',
    RUSHES.every((r, i) => !r.peak || r.rate > RUSHES[i - 1].rate * 1.4));

  // The clock counts down, so being further through the day is a smaller
  // clock. Getting this backwards would run the day's shape in reverse and
  // nothing else in the shop would notice.
  check('further through the day is further along',
    throughDay(DAY_LENGTH) === 0 && throughDay(0) === 1
    && throughDay(DAY_LENGTH / 2) === 0.5);

  // Arrivals are a gap, so a busier stretch is a shorter gap.
  const gapAt = (clock) => spawnIntervalFor({ number: 1, clock }, null);
  const lunch = RUSHES[1];
  const lull = RUSHES[2];
  const at = (frac) => DAY_LENGTH * (1 - frac);
  check('people come faster in a rush',
    gapAt(at((lunch.upTo + RUSHES[0].upTo) / 2)) < gapAt(at((lull.upTo + lunch.upTo) / 2)));

  // The warning. It has to be up before the rush and gone once it is here:
  // a sign saying a crowd is coming, while the crowd is in the room, is a
  // sign nobody believes a second time.
  const warnAt = (frac) => rushComing({ phase: 'service', clock: at(frac) });
  const lead = RUSH_WARN / DAY_LENGTH;
  check('the rush is announced before it starts',
    warnAt(RUSHES[0].upTo - lead / 2) === lunch);
  check('and not once it has started', warnAt(RUSHES[0].upTo + 0.01) === null);
  check('and not long before', warnAt(RUSHES[0].upTo - lead * 3) === null);
  check('nothing is announced after hours', rushComing({ phase: 'closing', clock: 0 }) === null);

  // Getting through one clean pays. It must not pay a shop that is shut: an
  // empty room loses nobody either, and paying for that would make standing
  // still the best way through a rush.
  const clean = (served) => {
    const day = createDay(1);
    const world = { parties: [], wallet: createWallet(), cues: [] };
    for (let t = 0; t < DAY_LENGTH; t += 0.5) {
      world.wallet.served = served ? Math.ceil(t / 10) : 0;
      updateDay(day, 0.5, world);
      if (day.phase !== 'service') break;
    }
    return day.rushBonus || 0;
  };
  check('a rush got through clean pays', clean(true) === RUSH_BONUS * 2);
  check('but a shop that served nobody is paid nothing', clean(false) === 0);
}

// --- the shop's memory of people -------------------------------------------
//
// A regular is the only thread the shop keeps between days, so the two things
// that have to hold are that it is hard to gain one and easy to lose one.
{
  const book = createRegulars();
  const party = (dish = 'tteokbokki', type = CUSTOMER_TYPES.office_worker) => ({
    type, ordered: [dish], servedCount: 1,
    members: [{ look: { seed: 77 } }],
  });

  check('a bad table wins nobody',
    remember(book, party(), REGULARS.winsAt - 0.01, () => 0) === null);
  check('and a good one only sometimes',
    remember(book, party(), 1, () => REGULARS.winChance + 0.001) === null);
  const won = remember(book, party(), 1, () => 0);
  check('but it does happen', !!won && book.list.length === 1 && book.gained.length === 1);
  check('and the shop remembers the order and the face',
    won.dish === 'tteokbokki' && won.seed === 77 && won.visits === 1);

  // The book is small on purpose: past its size, a full house wins nobody.
  while (book.list.length < REGULARS.max) remember(book, party(), 1, () => 0);
  check('the book fills up',
    book.list.length === REGULARS.max
    && remember(book, party(), 1, () => 0) === null);

  // Coming back counts the visit rather than adding a second entry for the
  // same person, and what they are worth grows with it and then stops.
  const again = { ...party(), regular: book.list[0] };
  remember(book, again, 1, () => 0);
  check('a return is a visit, not a second person',
    book.list.length === REGULARS.max && book.list[0].visits === 2);
  check('being known is worth more each time, up to a point',
    patienceLift({ visits: 1 }) === 1
    && patienceLift({ visits: 3 }) > patienceLift({ visits: 2 })
    && patienceLift({ visits: 400 }) === REGULARS.patienceCap
    && payLift({ visits: 400 }) === REGULARS.payCap);

  // And losing one. Walking out, or being turned away at the door.
  const had = book.list.length;
  check('a walkout costs the shop a regular',
    !!forget(book, again) && book.list.length === had - 1 && book.lost.length === 1);
  check('and losing them twice is not possible', forget(book, again) === null);
  // Turned away at a full door is a lesser loss, and has to be: a busy shop
  // does it a dozen times a day, and at one strike the book emptied nightly
  // however well the room was run.
  const old_ = book.list[0];
  old_.visits = 3;
  check('a full house costs a long-standing regular a visit, not the shop',
    snub(book, old_) === null && old_.visits === 2 && book.list.includes(old_));
  const new_ = book.list[1];
  new_.visits = 1;
  check('but somebody who came once does not come again',
    !!snub(book, new_) && !book.list.includes(new_));

  // Who is due back. Nobody whose dish is off the menu, and nobody already
  // sitting in the room: a shop cannot meet the same person twice at once.
  const d = { ...FULL_SHOP, dishes: new Set(['tteokbokki']) };
  const only = createRegulars([
    { id: 1, type: 'office_worker', dish: 'tteokbokki', seed: 1, visits: 1 },
    { id: 2, type: 'office_worker', dish: 'jjolmyeon', seed: 2, visits: 1 },
  ]);
  const back = dueBack(only, () => 0, d, []);
  check('only somebody whose order is still on', back && back.id === 1);
  check('and not one who is already in the room',
    dueBack(only, () => 0, d, [{ regular: { id: 1 } }]) === null);
  check('an empty book sends nobody', dueBack(createRegulars(), () => 0, d, []) === null);

  // The day's tally is cleared as the shutters go up, not as they come down:
  // the books report last night.
  startDayRegulars(only);
  check('the night\'s tally is cleared in the morning',
    only.gained.length === 0 && only.lost.length === 0 && only.list.length === 2);
}

// --- the day's three goals -------------------------------------------------
{
  const form = createForm();
  const fixedRand = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };

  const three = rollGoals(form, fixedRand([0.01, 0.37, 0.61, 0.83, 0.2, 0.5, 0.7, 0.9]));
  check('three goals a morning', three.length === GOAL_COUNT);
  check('and never the same one twice',
    new Set(three.map((g) => g.id)).size === three.length);
  // Two goals from the same bundle is one goal written twice, and a morning
  // with nothing to decide between.
  const groupOf = (id) => GOAL_GROUPS.findIndex((grp) => grp.includes(id));
  const groups = three.map((g) => groupOf(g.id)).filter((n) => n >= 0);
  check('and never two that want the same thing',
    new Set(groups).size === groups.length);
  check('every goal comes with a target it can reach',
    three.every((g) => GOALS[g.id] && typeof g.target === 'number' && g.target >= 0));

  // Reaching and holding are not opposites while the day is still running.
  const reach = { id: 'serve', target: 10, done: false };
  const hold = { id: 'calm', target: 3, done: false };
  check('a goal not reached yet is not failed',
    !goalMet(reach, { served: 4 }) && !goalLost(reach, { served: 4 }));
  check('and reaching it is met', goalMet(reach, { served: 10 }));
  check('a goal being held is met until it is broken',
    goalMet(hold, { walkouts: 3 }) && !goalLost(hold, { walkouts: 3 }));
  check('and broken it is lost for good',
    !goalMet(hold, { walkouts: 4 }) && goalLost(hold, { walkouts: 4 }));

  // What they pay. Three met pays the sweep on top; two does not.
  const set = [
    { id: 'serve', target: 10 }, { id: 'calm', target: 3 }, { id: 'run', target: 5 },
  ];
  const all = settleGoals(set, { served: 11, walkouts: 1, bestCombo: 6 });
  check('all three pays the sweep as well',
    all.met === 3 && all.sweep && all.pay === GOAL_PAY * 3 + GOAL_SWEEP);
  const some = settleGoals(set, { served: 11, walkouts: 9, bestCombo: 6 });
  check('two of three pays two', some.met === 2 && !some.sweep && some.pay === GOAL_PAY * 2);
  check('and none pays nothing',
    settleGoals(set, { served: 0, walkouts: 9, bestCombo: 0 }).pay === 0);

  // The bar follows the shop. A week of better days raises it; a disaster
  // does not drop it to nothing.
  const f = createForm();
  const was = f.served;
  for (let i = 0; i < 12; i++) noteForm(f, { served: 60, revenue: 200000 });
  check('a shop that grows is asked for more', f.served > was * 2);
  for (let i = 0; i < 40; i++) noteForm(f, { served: 0, revenue: 0 });
  check('and a ruined shop is still asked for something',
    f.served >= 6 && f.revenue >= 15000);
  check('the target asks for more than the shop already does',
    GOALS.serve.target({ served: 20, revenue: 60000 }) > 20);
}

// ---------------------------------------------------------------------------
// What a pair of hands learns.
//
// The point of the whole thing is that hiring and firing stop being the same
// decision twice. These checks are about the two halves of that: time spent
// has to be worth something, and letting somebody go has to cost the shop the
// least of what it has built rather than the most.
{
  check('a green hand is slower than a trained one',
    speedLift(0) < speedLift(SKILL.toLearn));
  check('and stands over a job longer', waitLift(0) > waitLift(SKILL.toLearn));
  check('learning tails off rather than running on',
    skillOf(SKILL.toLearn / 3) > skillOf(SKILL.toLearn) / 2);
  check('and nobody gets better than trained',
    skillOf(SKILL.toLearn * 9) === 1 && speedLift(1e9) === speedLift(SKILL.toLearn));
  // Green below the figure the shop was balanced at, trained above it: a shop
  // that hired three on day one must not simply be richer than the one the
  // numbers were measured on.
  check('green is a cost and trained is a gain',
    speedLift(0) < 1 && speedLift(SKILL.toLearn) > 1
    && waitLift(0) > 1 && waitLift(SKILL.toLearn) < 1);

  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  buy(pr, 'staff', wallet);
  buy(pr, 'staff', wallet);
  check('every hand hired is a person of their own',
    pr.hands.length === 2 && pr.hands[0].id !== pr.hands[1].id);
  // A fortnight on one of them and a first morning on the other.
  pr.hands[0].jobs = 400;
  const kept = pr.hands[0].id;
  buy(pr, 'staff_fire', wallet);
  check('the greenest hand is the one who goes',
    pr.hands.length === 1 && pr.hands[0].id === kept);
  check('and the one who stays keeps what they learned', pr.hands[0].jobs === 400);
  // Hiring again is a new person, not the one who left coming back trained.
  buy(pr, 'staff', wallet);
  const back = pr.hands.find((h) => h.id !== kept);
  check('somebody taken on afterwards starts green', back && back.jobs === 0);
  check('the floor is given exactly the hands it pays for',
    derive(pr).hands.length === pr.ops.staff);

  // The kitchen keeps its time by role, so letting a role go loses it.
  const kp = createProgress();
  const kw = createWallet();
  kw.money = 300000;
  buy(kp, 'shop_20', kw);
  const role = offers(kp).find((o) => o.id.startsWith('kcrew_') && !o.id.endsWith('_fire'));
  if (role) {
    buy(kp, role.id, kw);
    const who = role.id.slice('kcrew_'.length);
    check('a new kitchen hand starts at nothing', kp.kitchenJobs[who] === 0);
    check('the kitchen is slower for it', derive(kp).kitchenSkill < 1);
    kitchenLearned(kp, derive(kp).kitchenHired);
    check('and a plate off the heat is one more behind them',
      kp.kitchenJobs[who] === 1);
    kp.kitchenJobs[who] = SKILL.toLearn;
    check('a trained kitchen is faster than the shop was measured at',
      derive(kp).kitchenSkill > 1);
    buy(kp, `kcrew_${who}_fire`, kw);
    check('and letting them go takes their time with them',
      kp.kitchenJobs[who] === undefined);
  }

  // Turned off, everybody works at the figure the shop was balanced at. The
  // balance runs lean on this to measure a fortnight that differs in skill
  // and in nothing else.
  SKILL.off = true;
  check('skill switched off leaves the old shop exactly as it was',
    speedLift(0) === 1 && waitLift(999) === 1 && kitchenLift(0) === 1);
  SKILL.off = false;
}

// ---------------------------------------------------------------------------
// Moving to a bigger shop.
//
// The rent climbs every week and the note under it says the only answer is to
// grow. These checks are that the answer exists, that it carries everything
// the shop has built, and that it is actually an answer: a new lease at the
// opening figure, rather than the old squeeze in a bigger room.
{
  const pr = createProgress();
  pr.shop.size = 'small';
  const w = createWallet();
  w.money = MOVE_COST.mid - 1;
  check('a shop that cannot afford the key money does not move',
    buy(pr, 'move', w) === false && pr.shop.size === 'small');

  w.money = MOVE_COST.mid + 5000;
  pr.day = 30;
  pr.ops.staff = 1;
  pr.hands = [{ id: 2, jobs: 150, shifts: 9 }];
  // Somebody taken on for the small kitchen whom the bigger lease covers.
  pr.ops.kitchen = ['prep'];
  const rentWas = derive(pr).rent;
  check('the small shop is being squeezed by then', rentWas > SHOP_SIZES.small.dailyRent);

  check('and it can move', buy(pr, 'move', w) === true);
  check('into the next room up', pr.shop.size === 'mid');
  check('paying the key money', w.money === 5000);
  const d = derive(pr);
  check('on a lease that starts again at the opening figure',
    d.rent === SHOP_SIZES.mid.dailyRent);
  check('which is less than the squeeze it was under', d.rent < rentWas);
  check('with more seats than it had', seatsOf(d.size) > seatsOf(SHOP_SIZES.small));
  check('the part-timer comes along, fortnight and all',
    d.hands.length === 1 && d.hands[0].jobs === 150);
  check('and stops being paid for what the new lease covers',
    !pr.ops.kitchen.includes('prep') && d.kitchenCrew.includes('prep'));
  check('the floor is told to show it tomorrow',
    pr.moved && pr.moved.from === 'small' && pr.moved.to === 'mid');

  // One room left, and then none.
  const w2 = createWallet();
  w2.money = MOVE_COST.large;
  check('and the biggest room is the last one', buy(pr, 'move', w2) === true
    && pr.shop.size === 'large' && nextShop(pr) === null
    && buy(pr, 'move', createWallet()) === false);

  // The row itself: only once the shop has outgrown the room.
  const fresh = createProgress();
  fresh.shop.size = 'small';
  fresh.day = 2;
  check('nobody is sold a second shop on night one',
    !offers(fresh).some((o) => o.id === 'move'));
  fresh.day = 12;
  check('nor while the room still has somewhere to put a table',
    !offers(fresh).some((o) => o.id === 'move'));
  // The floor at its ceiling is the shop saying it has run out of room.
  fresh.levels = { ...fresh.levels, tables: 1 };
  check('it is there once the floor is full',
    offers(fresh).some((o) => o.id === 'move'));
  check('without taking more than one of the five rows',
    offers(fresh).filter((o) => o.id === 'move').length === 1
    && offers(fresh).length === 5);
  // And a shop whose rent has stopped climbing has outgrown the room too,
  // whatever its floor looks like.
  const old = createProgress();
  old.shop.size = 'small';
  old.day = 400;
  check('or once the rent has climbed as far as it goes',
    offers(old).some((o) => o.id === 'move'));
}


// --- The child who will not stay in the chair -----------------------------
// It arrives with somebody, it gets out of its chair, and standing over it is
// what puts it back. The grown-up reads how long that took.
{
  const { makeChild, tendChild, updateChild, loose, sulking, CHILD } =
    await import('../src/sim/child.js');

  const party = (state = 'waiting') => ({
    type: { patience: 30 }, state, patience: 10, pop: 0, flash: 0,
    child: makeChild(),
  });

  const p = party();
  check('a child starts in its chair', loose(p) === false);
  updateChild(p, CHILD.firstSit - 1);
  check('and stays there a while', loose(p) === false);
  updateChild(p, 2);
  check('then it is up', loose(p) === true);

  // Standing there is what settles it, and only standing there long enough.
  const half = party();
  half.child.loose = true;
  check('half a moment over it does nothing', tendChild(half, CHILD.tend / 2) === false);
  check('a moment does', tendChild(half, CHILD.tend) !== false);
  check('and it is back in its chair', loose(half) === false);

  // What the grown-up makes of it, which is the whole of the decision.
  const quick = party();
  quick.child.loose = true; quick.child.t = CHILD.quick - 1;
  check('going over fast earns an apology', tendChild(quick, CHILD.tend) === 'sorry');
  check('and no grudge', sulking(quick) === false);

  const slow = party();
  slow.child.loose = true; slow.child.t = CHILD.slow + 1;
  check('leaving it earns a sulk', tendChild(slow, CHILD.tend) === 'cross');
  check('and the grudge is remembered', sulking(slow) === true);

  const mid = party();
  mid.child.loose = true; mid.child.t = (CHILD.quick + CHILD.slow) / 2;
  check('in between earns neither', tendChild(mid, CHILD.tend) === 'ok');
  check('and still no grudge', sulking(mid) === false);

  // The sulk has to cost something, or going over is free advice.
  const book = createRegulars();
  const payer = party('billing');
  payer.child.mood = 'cross';
  payer.ordered = ['tteokbokki'];
  payer.members = [{ look: { seed: 1 } }];
  payer.type = { ...CUSTOMER_TYPES.grandma };
  check('a sulking grown-up never becomes a regular',
    remember(book, payer, 1, () => 0) === null);
  payer.child.mood = 'sorry';
  check('and one who was seen to may', remember(book, payer, 1, () => 0) !== null);

  // Left to itself the grown-up fetches it, so the room is never taxed
  // without end — and they take it personally.
  const left = party();
  left.child.loose = true;
  updateChild(left, CHILD.givesUp + 0.1);
  check('a child left alone is fetched in the end', loose(left) === false);
  check('and that grown-up has taken it personally', sulking(left) === true);

  // Fewer of them where there is nobody to hand the patience back to.
  const { childRateFor } = await import('../src/sim/child.js');
  check('a one-table shop sees fewer children', childRateFor(1) < childRateFor(3));
  check('and a bigger floor sees all of them', childRateFor(3) === 1);
  check('and the rate never turns them off altogether', childRateFor(1) > 0);

  // A child walking in or out is nobody's to fix.
  const going = party('leaving');
  going.child.next = 0.01;
  updateChild(going, 1);
  check('a child on the way out is not an errand', loose(going) === false);

  // The room only suffers for a child that is actually out of its chair.
  const others = [
    { type: CUSTOMER_TYPES.office_worker, state: 'waiting', gone: false, child: null },
  ];
  const withKid = { type: CUSTOMER_TYPES.grandma, state: 'waiting', gone: false,
    child: makeChild() };
  const calm = roomPressureFor(others[0], [others[0], withKid]);
  const childless = { ...withKid, child: null };
  const plain = roomPressureFor(others[0], [others[0], childless]);
  withKid.child.loose = true;
  const loud = roomPressureFor(others[0], [others[0], withKid]);
  check('a child in its chair costs the room no more than no child at all',
    calm === plain, `${calm} vs ${plain}`);
  check('and a child out of it does', loud > calm, `${loud} vs ${calm}`);
}

// --- Saying a line ------------------------------------------------------
// A placeholder used twice has to be filled twice.
{
  const { say, setLang } = await import('../src/i18n.js');
  setLang('ko');
  const line = say('goal.allow', {
    now: '1', max: '2', unit: '팀', unitMax: '팀',
  });
  check('an allowance names its unit on both halves',
    !line.includes('{') && line.includes('1팀') && line.includes('2팀'), line);
  setLang('en');
  // One of something and two of it are not the same word in English.
  const one = say('goal.allow', {
    now: '1', max: '1', unit: ' table', unitMax: ' table',
  });
  const many = say('goal.allow', {
    now: '1', max: '2', unit: ' table', unitMax: ' tables',
  });
  check('and does so in English too', !one.includes('{') && !many.includes('{'));
  check('with the right word for one of them', one.includes('1 table allowed'), one);
  check('and for more than one', many.includes('2 tables allowed'), many);

  // Every goal has to be able to say its unit in both languages, or a line
  // comes out with a key printed on it where a word should be.
  const { GOAL_IDS } = await import('../src/data/goals.js');
  for (const lang of ['en', 'ko']) {
    setLang(lang);
    for (const id of GOAL_IDS) {
      for (const k of ['unit', 'unitOne']) {
        check(`${lang} has a ${k} for ${id}`,
          !say(`goal.${k}.${id}`).includes(`goal.${k}.`));
      }
    }
  }
}

// --- Part-timers at the pass --------------------------------------------
// Two of them fetching plates must not be sent to the same spot.
{
  const { createHelpers } = await import('../src/sim/helper.js');
  useLook('wood', 'mid');
  const two = createHelpers({ ...FULL_SHOP, staff: 2, robots: 0 }, []);
  check('two part-timers are two people', two.length === 2, String(two.length));
  const lanes = new Set(two.map((h) => h.lane));
  check('and each has a lane of its own at the pass', lanes.size === 2,
    [...lanes].join(','));
  // Three of them, to be sure the lanes keep spreading and stay on the sill.
  const three = createHelpers({ ...FULL_SHOP, staff: 3, robots: 0 }, []);
  check('a third gets a third lane', new Set(three.map((h) => h.lane)).size === 3);
}

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILED`);
process.exit(failures ? 1 : 0);
