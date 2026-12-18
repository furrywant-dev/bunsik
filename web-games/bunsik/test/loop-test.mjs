// Headless checks for the shop simulation. No canvas, no browser.
//   node test/loop-test.mjs
//
// Covers the service loop, the relationships between customers, the business
// day, and the operating choices (staff, robots, kiosks) that decide how a day
// actually plays and what it costs.

import { TOTAL_SEATS, BAR } from '../src/sim/layout.js';
import { createKitchen, updateKitchen, tryDeposit, tryPickup, tryPutBack, tryDiscard, BIN_REACH, BESIDE, FULL_SHOP } from '../src/sim/kitchen.js';
import { createWallet, satisfactionOf, dailyCostOf } from '../src/sim/economy.js';
import {
  spawnInto, updateParty, tryServe, tryTakeOrder, tryCollect,
  needsOrderTaken, needsCollecting, kioskTimeFor,
} from '../src/sim/customer.js';
import { CUSTOMER_TYPES, CUSTOMER_IDS, canServe } from '../src/data/customers.js';
import { MENU } from '../src/data/menu.js';
import {
  createDay, updateDay, startNextDay, snapshotWallet, noteArrival,
  spawnIntervalFor, DAY_LENGTH, CLOSING_GRACE,
} from '../src/sim/day.js';
import {
  hitNextButton, NEXT_BUTTON, REWARD_BUTTON, hitRewardButton, rewardOffered,
  hitUpgrade, upgradeRowRect,
} from '../src/render/settlement.js';
import { createProgress, derive, offers, buy, priceOf } from '../src/sim/progress.js';
import { SHOP_SIZE_IDS } from '../src/data/shops.js';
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
import { SHOP_LOOKS, LOOK_IDS, DEFAULT_LOOK, shopLook, shopRoom, floorTop } from '../src/data/looks.js';
import { REACH, tendedBy, aloneRate, needsTending } from '../src/sim/kitchen.js';
import { dishesAt } from '../src/data/menu.js';
import { PROPS, STATION_ART } from '../src/data/sprites.js';
import { KIOSK, PAY_POINT, ENTRANCE, openTables } from '../src/sim/layout.js';
import { MORALE, BONUS, moraleRate, STAFF as CREW } from '../src/data/operations.js';
import { moraleOf, bonusCost, restDay } from '../src/sim/progress.js';
import { useLook, KITCHEN_LAYOUT, seatKind, TABLES, TAKEAWAY, KIOSK_STAND,
  currentFurniture } from '../src/sim/layout.js';
import { coaching, nextStep } from '../src/sim/coach.js';
import { SOUND_BTN, hitSoundButton, hitPauseButton, hitPause } from '../src/render/pause.js';
import { WORLD_H } from '../src/sim/layout.js';
import { createHelpers, updateHelpers } from '../src/sim/helper.js';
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
    updateKitchen(w.kitchen, STEP, w.d);
    updateHelpers(w.helpers, STEP, w.world, w.kitchen, w.d);
    for (const p of w.parties) updateParty(p, STEP, w.world);
  }
}

// Cook one dish and hand it over, standing right next to each station.
function cookAndServe(w, party, dishId) {
  const dish = MENU[dishId];
  const st = w.kitchen.stations.find((s) => s.id === dish.station);
  const bin = w.kitchen.bins.find((b) => b.dish === dishId);
  const carry = tryPickup(w.kitchen, bin.x, bin.y, w.d);
  if (!carry) return 'no ingredient';
  if (!tryDeposit(w.kitchen, carry, st.x, st.y, w.d)) return 'station refused';
  tick(w, dish.cookTime * w.d.cookMult + 0.2);
  const plate = tryPickup(w.kitchen, st.x, st.y, w.d);
  if (!plate || plate.kind !== 'dish') return 'nothing cooked';
  return tryServe(party, plate.dishId) ? 'served' : 'rejected';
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
  check('spawn interval has a floor', spawnIntervalFor(day) >= 2.4);
}

// --- 11. settlement hit tests ----------------------------------------------
{
  const list = offers(createProgress());
  check('next-day button accepts its own centre',
    hitNextButton(NEXT_BUTTON.x + NEXT_BUTTON.w / 2, NEXT_BUTTON.y + NEXT_BUTTON.h / 2));
  check('next-day button rejects the shop floor', !hitNextButton(40, 40));
  const r = upgradeRowRect(1);
  check('clicking a row picks that upgrade', hitUpgrade(r.x + 10, r.y + 10, list) === list[1].id);
  check('clicking away from the rows picks nothing', hitUpgrade(20, 20, list) === null);
}

// --- 12. the shop starts small and by hand ---------------------------------
{
  const d = derive(createProgress());
  check('starts with tteokbokki only', d.dishes.has('tteokbokki') && !d.dishes.has('kimbap'));
  check('the default shop comes with three tables', d.tableCount === 3, String(d.tableCount));
  check('takeaway starts shut', d.takeaway === false);
  check('starts taking orders in person', d.orderMode.id === 'inperson');
  check('starts taking payment in person', d.payMode.id === 'inperson');
  check('starts with nobody on the payroll', d.staff === 0 && d.robots === 0);
  check('the rent is the whole cost of opening on day one',
    d.dailyCost === d.size.dailyRent && d.dailyCost > 0, String(d.dailyCost));
  check('kimbap-only customers stay away at first',
    !canServe(CUSTOMER_TYPES.exam_student, d) && !canServe(CUSTOMER_TYPES.benefactor, d));
  check('riders stay away until the window opens', !canServe(CUSTOMER_TYPES.delivery_rider, d));
}

// --- 13. buying changes the shop -------------------------------------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  const price = priceOf(pr, 'kimbap');
  check('buying deducts the price', buy(pr, 'kimbap', wallet) && wallet.money === 300000 - price);
  check('kimbap is now on the menu', derive(pr).dishes.has('kimbap'));
  check('new faces can now be served', canServe(CUSTOMER_TYPES.exam_student, derive(pr)));
  const before = derive(pr).tableCount;
  buy(pr, 'tables', wallet);
  check('a table was squeezed in', derive(pr).tableCount === before + 1,
    `${before} -> ${derive(pr).tableCount}`);
  buy(pr, 'takeaway', wallet);
  check('riders start showing up', canServe(CUSTOMER_TYPES.delivery_rider, derive(pr)));
  check('a broke shop cannot buy', buy(createProgress(), 'kimbap', createWallet()) === false);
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
  check('a maxed track cannot be bought again', buy(pr, 'kimbap', wallet) === false);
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

// --- 16. an order kiosk changes who struggles ------------------------------
{
  check('a grandmother takes far longer at a screen',
    kioskTimeFor(CUSTOMER_TYPES.grandma) > kioskTimeFor(CUSTOMER_TYPES.exam_student) * 2,
    `${kioskTimeFor(CUSTOMER_TYPES.grandma).toFixed(1)}s vs ${kioskTimeFor(CUSTOMER_TYPES.exam_student).toFixed(1)}s`);
  check('a tourist struggles too', kioskTimeFor(CUSTOMER_TYPES.tourist) > kioskTimeFor(CUSTOMER_TYPES.office_worker));

  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  buy(pr, 'order_kiosk', wallet);
  const d = derive(pr);
  check('the kiosk is installed', d.orderMode.id === 'kiosk');

  const w = makeWorld(d);
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.grandma, w.d).party;
  check('they head for the screen first', p.state === 'to_kiosk', p.state);
  tick(w, 14);
  check('no order needs taking by hand', needsOrderTaken(p) === false);
  tick(w, 20);
  check('they end up seated and waiting for food', p.state === 'waiting', p.state);

  // Compare each type against itself: how much more patience the screen costs
  // them than being served by a person. Types have different patience to begin
  // with, so only the difference between the two modes is meaningful.
  const untilReady = (mode, type) => {
    const ww = makeWorld(mode);
    const q = spawnInto(ww.parties, ww.occupancy, Math.random, type, ww.d).party;
    for (let i = 0; i < 60 / STEP; i++) {
      updateParty(q, STEP, ww.world);
      if (needsOrderTaken(q)) tryTakeOrder(q);   // a person is right there
      if (q.state === 'waiting') break;
    }
    return q.patience / q.type.patience;
  };
  const screenCost = (type) => untilReady(FULL_SHOP, type) - untilReady(d, type);
  const granny = screenCost(CUSTOMER_TYPES.grandma);
  const student = screenCost(CUSTOMER_TYPES.exam_student);
  check('the screen costs a grandmother more than a student', granny > student,
    `grandmother -${(granny * 100).toFixed(1)}%  student -${(student * 100).toFixed(1)}%`);
  check('a screen barely slows a student down', student < 0.1,
    `${(student * 100).toFixed(1)}%`);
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

  // Cook, leave the plate on the pass, and let them run it over.
  const dish = MENU[p.ordered[0]];
  const st = w.kitchen.stations.find((s) => s.id === MENU[p.ordered[0]].station);
  const bin = w.kitchen.bins.find((b) => b.dish === p.ordered[0]);
  tryDeposit(w.kitchen, tryPickup(w.kitchen, bin.x, bin.y, w.d), st.x, st.y, w.d);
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
  const st = w.kitchen.stations.find((s) => s.id === MENU[p.ordered[0]].station);
  const bin = w.kitchen.bins.find((b) => b.dish === p.ordered[0]);
  tryDeposit(w.kitchen, tryPickup(w.kitchen, bin.x, bin.y, w.d), st.x, st.y, w.d);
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

  const prep = w.kitchen.stations.find((s) => s.id === 'prep');
  const bin = w.kitchen.bins.find((b) => b.dish === 'kimbap');
  check('a shut bin gives nothing', tryPickup(w.kitchen, bin.x, bin.y, d) === null);
  prep.queue.push('kimbap');
  for (let i = 0; i < 600; i++) updateKitchen(w.kitchen, STEP, d);
  check('a shut station cooks nothing', prep.output.length === 0, String(prep.output.length));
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
  g.day.number = 9;
  const wallet = g.wallet;
  buy(g.progress, 'kimbap', wallet);
  buy(g.progress, 'staff', wallet);
  buy(g.progress, 'order_kiosk', wallet);
  // What tomorrow is meant to point at. Bought at the books and shown the
  // morning after, so the tab being closed in between is exactly the case it
  // has to survive.
  g.focus = { dish: 'kimbap', station: MENU.kimbap.station, day: 10 };
  const expected = { money: wallet.money, staff: g.progress.ops.staff };

  check('writing a save reports success', saveGame(g, store) === true);

  const back = fakeGame();
  check('a save is found on the way back in', applySave(back, loadGame(store)) === true);
  check('the till is restored', back.wallet.money === expected.money, String(back.wallet.money));
  check('the counters are restored', back.wallet.served === 37 && back.wallet.unpaid === 2);
  check('the day is restored', back.day.number === 9, String(back.day.number));
  check('the menu is restored', derive(back.progress).dishes.has('kimbap'));
  check('the kiosk is restored', derive(back.progress).orderMode.id === 'kiosk');
  check('the payroll is restored', derive(back.progress).staff === expected.staff);
  check('what tomorrow points at comes back too',
    back.focus && back.focus.dish === 'kimbap' && back.focus.day === 10,
    JSON.stringify(back.focus));
  check('tomorrow still costs money',
    dailyCostOf(derive(back.progress))
      === derive(back.progress).rent + STAFF.dailyWage + ORDER_MODES.kiosk.dailyUpkeep);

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
  check('an unknown order mode is rejected', mangle((c) => { c.ops.order = 'telepathy'; }) === null);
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

  // A floor that is already full should stop advertising tables.
  const full = createProgress();
  full.shop.size = 'large';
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

  const kiosk = { ...plain, order: 'kiosk' };
  check('a kiosk costs money today',
    inHandOf(kiosk) === small.startingMoney - ORDER_MODES.kiosk.cost);
  // A machine is leased, not bought outright: cheaper on the first morning
  // than a person, and still there on the books every morning after.
  check('and a lease every day after',
    fixedCostOf(kiosk) === small.dailyRent + ORDER_MODES.kiosk.dailyUpkeep);
  check('and cheaper by the day than a person',
    ORDER_MODES.kiosk.dailyUpkeep < STAFF.dailyWage
      && PAY_MODES.kiosk.dailyUpkeep < STAFF.dailyWage);

  // Both machines on the first morning is the most a shop can be set up with,
  // and the smallest shop has to be able to reach it.
  const both = { ...plain, order: 'kiosk', pay: 'kiosk' };
  check('the smallest shop can start with both machines', inHandOf(both) > 0);
  const broke = { ...plain, size: 'large', order: 'kiosk', pay: 'kiosk' };
  check('and the largest can, with nothing left over', inHandOf(broke) === 0);
  check('which leaves it nothing for a part-timer',
    canAfford(broke, { staff: 1 }) === false);
  check('and the setup it has is still payable', inHandOf(settle(broke)) >= 0);

  // Moving to a smaller shop must never leave a bill that cannot be paid.
  const squeezed = settle({ ...plain, size: 'small', staff: 3, order: 'kiosk', pay: 'kiosk' });
  check('a small shop drops what it cannot hold or pay for',
    squeezed.staff <= SHOP_SIZES.small.staffMax && inHandOf(squeezed) >= 0,
    `staff ${squeezed.staff}, in hand ${inHandOf(squeezed)}`);

  // Every shop must be openable with no setup at all, or the size is a trap.
  check('every shop can be opened as it comes',
    Object.keys(SHOP_SIZES).every((id) => inHandOf({ ...plain, size: id }) > 0));
}

// --- 30. a stove only cooks while somebody is at it -----------------------
{
  const k = createKitchen();
  const pan = k.stations.find((st) => st.id === 'pan');
  const pot = k.stations.find((st) => st.id === 'pot');
  const dish = dishesAt('pan')[0];
  const soup = dishesAt('pot')[0];

  pan.queue.push(dish);
  updateKitchen(k, 2, FULL_SHOP, []);          // nobody in the kitchen
  check('a griddle with nobody at it does not cook', pan.progress === 0);
  check('and it says so', pan.rate === 0 && pan.tended === false);

  updateKitchen(k, 2, FULL_SHOP, [{ x: pan.x, y: pan.y + 30 }]);
  check('somebody standing at it cooks', pan.progress > 0);
  check('at full speed', pan.rate === 1 && pan.tended === true);

  // Reach has to be generous enough to stand at comfortably and tight enough
  // that one cook cannot work the whole counter.
  const far = { x: pan.x + REACH + 10, y: pan.y + 30 };
  check('standing too far away does not count', tendedBy(pan, [far]) === false);
  check('one cook cannot work every stove at once',
    k.stations.filter((st) => tendedBy(st, [{ x: pan.x, y: pan.y + 30 }])).length
      < k.stations.length);

  // A pot of stock does not need watching, and saying otherwise would make
  // the kitchen a worse model of a kitchen, not a harder game.
  pot.queue.push(soup);
  const before = pot.progress;
  updateKitchen(k, 2, FULL_SHOP, []);
  check('a stock pot simmers on its own', pot.progress > before);
  check('though not quite as fast', aloneRate(pot) < 1);

  // Whoever is free should go to the stove that is actually stuck.
  const stuck = needsTending(k, FULL_SHOP);
  check('an idle cook is sent to the stove that is stopped',
    stuck && stuck.id === 'pan', stuck && stuck.id);

  const quiet = createKitchen();
  quiet.stations.find((st) => st.id === 'pot').queue.push(soup);
  check('and is not sent to one that is coping',
    needsTending(quiet, FULL_SHOP) === null);
}

// --- 31. the two rooms are two different rooms ----------------------------
{
  useLook('steel');
  const steelStove = KITCHEN_LAYOUT.stations[0].y;
  const steelBar = BAR.seats.map((s) => s.y);

  useLook('wood');
  const woodStove = KITCHEN_LAYOUT.stations[0].y;
  const woodBar = BAR.seats.map((s) => s.y);

  // The two looks are drawn to one frame, so a repaint leaves the counter
  // where it was. What moves it is the size of the shop, tested further down.
  useLook('wood', 'large');
  check('the counter is at a different height in a bigger room',
    KITCHEN_LAYOUT.stations[0].y !== woodStove,
    `${KITCHEN_LAYOUT.stations[0].y} vs ${woodStove}`);
  useLook('wood');
  check('and the ingredient bins come with it',
    KITCHEN_LAYOUT.bins[0].y < woodStove);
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

  // A kitchen built before the room was chosen would stand in the wrong place.
  const built = createKitchen();
  check('a kitchen built now stands on this room\'s counter',
    built.stations[0].y === woodStove);

  for (const id of LOOK_IDS) {
    for (const size of SHOP_SIZE_IDS) {
      const L = shopRoom(id, size);
      check(`the ${size} ${id} room keeps its stools off the walls`,
        L.bar.every((s) => s.x > 0 && s.x < 1280 && s.y > 0 && s.y < 720));
      useLook(id, size);
      check(`and stands its tables on its own floor`,
        TABLES.length === 4 && TABLES.every((t) => t.y > L.workLine && t.y < 720));
      check(`and its door, hatch and screen on it too`,
        [ENTRANCE, TAKEAWAY, KIOSK, KIOSK_STAND].every((f) => f.y > L.workLine && f.y < 720));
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
      check(`the ${size} ${id} room lets you reach its bins`,
        L.workLine - L.binY < BIN_REACH);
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
    'table', 'stool', 'st_takeaway', 'kiosk_order', 'kiosk_pay', 'robot',
    // The same two in the other look's material, chosen by lookProp.
    'table_steel', 'stool_steel',
    // Scenery the painted rooms already have, kept for the shape fallback.
    'menuboard', 'fridge_old', 'plant', 'st_pass',
  ]);
  const orphans = Object.keys(PROPS).filter((k) => !used.has(k));
  check('no prop is drawn by nothing', orphans.length === 0, orphans.join(', '));

  // The machines must stand clear of the door and of the tables, or people
  // walk through them on the way in.
  const spots = [KIOSK, PAY_POINT];
  check('the machines are inside the shop',
    spots.every((s) => s.x > 0 && s.x < 1280 && s.y > 0 && s.y < 720));
  check('and not standing in the doorway',
    spots.every((s) => Math.hypot(s.x - ENTRANCE.x, s.y - ENTRANCE.y) > 60));
  check('nor on top of each other',
    Math.hypot(KIOSK.x - PAY_POINT.x, KIOSK.y - PAY_POINT.y) > 60);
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
      // Everything on the counter, stove or bin, is reached from one line on
      // the floor, and that line is in front of the counter rather than
      // inside it.
      check(`the ${size} ${id} room works its counter from the floor`,
        L.workLine > L.binY && L.workLine > L.counterTop && L.workLine >= L.stationY);
      check(`and the bins are within reach of that line`,
        L.workLine - L.binY < BIN_REACH);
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
  check('once the order is taken it points at the right bin', (() => {
    const step = nextStep(game);
    const bin = kitchen.bins.find((b) => b.dish === want);
    return step.key === 'fetch' && step.x === bin.x;
  })());

  game.player.carry = { kind: 'ingredient', id: MENU[want].ingredient };
  check('holding the ingredient it points at the right stove', (() => {
    const step = nextStep(game);
    const st = kitchen.stations.find((x) => x.id === MENU[want].station);
    // Beside the stove, not on it: a person the width of the pan standing dead
    // centre is a person hiding the pan.
    return step.key === 'cook' && step.x === st.x - BESIDE;
  })());

  const st = kitchen.stations.find((x) => x.id === MENU[want].station);
  game.player.carry = null;
  st.queue.push(want);
  st.tended = false;
  check('a stove left alone says to stand at it', nextStep(game).key === 'tend');

  st.queue.length = 0;
  st.tended = false;
  st.output.push({ dish: want });
  check('and a stove with the food on it says to pick it up',
    nextStep(game).key === 'take');

  st.output.length = 0;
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
  const spare = kitchen.stations.find((x) => x.id === MENU[want].station);
  spare.queue.push(want);
  spare.tended = false;
  check('food left on the stove does not undo a customer who is eating',
    nextStep(game).key === 'eating', nextStep(game).key);
  check('and the ring is on them, not on the stove',
    nextStep(game).x === p.x);
  spare.queue.length = 0;

  // While their own plate is on, the stove is where to be — but the words
  // change once somebody is stood at it, so it stops reading as a warning.
  p.state = 'waiting';
  p.servedCount = 0;
  spare.queue.push(p.ordered[0]);
  spare.tended = true;
  check('a stove being tended says it is cooking, not that it stopped',
    nextStep(game).key === 'cooking');
  spare.queue.length = 0;
  spare.tended = false;
  p.state = 'billing';

  // Every key it can return has to have words in both languages.
  const keys = ['order', 'fetch', 'cook', 'tend', 'take', 'serve', 'serveNobody',
                'pay', 'settling', 'wait', 'eating', 'cooking'];
  for (const lang of ['en', 'ko']) {
    setLang(lang);
    check(`every step of the first run reads in ${lang}`,
      keys.every((k) => say(`coach.${k}`) !== `coach.${k}`));
  }
  setLang('en');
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
    updateKitchen(kitchen, 0.5, d, null) === 0);

  const st = kitchen.stations.find((x) => x.id === MENU.tteokbokki.station);
  st.queue.push('tteokbokki');
  updateKitchen(kitchen, 999, d, null);
  check('and says so the tick a dish comes off the heat',
    st.output.length === 1);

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
  check('a profitable day is worth doubling', rewardOffered({ net: 4000 }, fresh));
  check('a day that lost money is not', !rewardOffered({ net: -200 }, fresh));
  check('a day that broke even is not', !rewardOffered({ net: 0 }, fresh));
  check('and the offer only comes once a night', !rewardOffered({ net: 4000 }, used));

  // The portal requires the way out to look like the way in: same size, and
  // neither button may sit on top of the other.
  check('both buttons are the same size',
    REWARD_BUTTON.w === NEXT_BUTTON.w && REWARD_BUTTON.h === NEXT_BUTTON.h);
  check('and they do not overlap',
    REWARD_BUTTON.x + REWARD_BUTTON.w < NEXT_BUTTON.x);
  check('the offer is only pressable when it is on',
    hitRewardButton(REWARD_BUTTON.x + 4, REWARD_BUTTON.y + 4, { net: 4000 }, fresh)
    && !hitRewardButton(REWARD_BUTTON.x + 4, REWARD_BUTTON.y + 4, { net: 4000 }, used));
  check('pressing where the offer is never starts tomorrow',
    !hitNextButton(REWARD_BUTTON.x + REWARD_BUTTON.w / 2, REWARD_BUTTON.y + 4));

  for (const lang of ['en', 'ko']) {
    setLang(lang);
    check(`every word the ads need reads in ${lang}`,
      ['ad.wait', 'settle.adBonus', 'settle.adDone', 'settle.adNone']
        .every((k) => say(k) !== k));
  }
  setLang('en');
}

// --- nothing picked up can strand the hands that picked it up --------------
{
  const pr = createProgress();
  const d = derive(pr);
  const w = makeWorld(d);
  const bin = w.kitchen.bins.find((b) => b.dish === 'tteokbokki');
  const st = w.kitchen.stations.find((s) => s.id === MENU.tteokbokki.station);

  const got = tryPickup(w.kitchen, bin.x, bin.y, w.d);
  check('an ingredient comes off the bin', got && got.kind === 'ingredient');

  // Fill the pass, so the one station that would take it cannot.
  while (st.queue.length + st.output.length < w.d.outputCap) st.output.push({ dish: 'tteokbokki' });
  check('a full station refuses it', !tryDeposit(w.kitchen, got, st.x, st.y, w.d));
  check('but the bin takes it back', tryDiscard(w.kitchen, got, bin.x, bin.y, w.d));
  check('and only at the bin', !tryDiscard(w.kitchen, got, bin.x, bin.y - 400, w.d));

  // A cooked plate nobody can take goes back on the pass rather than nowhere.
  st.output.length = 0;
  st.queue.length = 0;
  const plate = { kind: 'dish', dishId: 'tteokbokki' };
  check('a plate goes back at the bins', tryPutBack(w.kitchen, plate, bin.x, bin.y, w.d, true));
  check('and it is on the pass again', st.output.length === 1);
  check('a plate does not go back mid-floor',
    !tryPutBack(w.kitchen, plate, bin.x, bin.y - 400, w.d, true));
  // The bins stand on the same counter as the stoves, so this is the guard
  // that stops a plate being set down the step after it is picked up.
  st.output.length = 0;
  check('a plate somebody is waiting for stays in your hands',
    !tryPutBack(w.kitchen, plate, bin.x, bin.y, w.d, false));
  check('and the pass is left alone', st.output.length === 0);

  // An ingredient is only dead when there is nowhere to cook it.
  const held = tryPickup(w.kitchen, bin.x, bin.y, w.d);
  check('an ingredient with a free stove is kept',
    !tryDiscard(w.kitchen, held, bin.x, bin.y, w.d));
  while (st.queue.length + st.output.length < w.d.outputCap) st.output.push({ dish: 'tteokbokki' });
  check('an ingredient with nowhere to go is put back',
    tryDiscard(w.kitchen, held, bin.x, bin.y, w.d));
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
  check('and the room never changes the pace by more than a fifth',
    small / mid <= 1.18 + 1e-9 && large / mid >= 0.92 - 1e-9);
}

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILED`);
process.exit(failures ? 1 : 0);
