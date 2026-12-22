// Prices, satisfaction, tips and the cost of running the place.

import { MENU } from '../data/menu.js';
import { CUSTOMER_TYPES } from '../data/customers.js';
import { FULL_SHOP } from './kitchen.js';
import { regard } from './complaint.js';
import { sulking } from './child.js';
import { ORDER_MODES, PAY_MODES, STAFF, ROBOT } from '../data/operations.js';
import { kitchenWages } from '../data/kitchen-crew.js';
import { FEVER } from '../data/heat.js';
import { payLift } from '../data/regulars.js';

const DEFAULT_OPS = {
  orderMode: ORDER_MODES.inperson,
  payMode: PAY_MODES.inperson,
  staff: 0,
  robots: 0,
};

function ops(d) {
  return {
    orderMode: d.orderMode || DEFAULT_OPS.orderMode,
    payMode: d.payMode || DEFAULT_OPS.payMode,
  };
}

// What a hurried plate used to do to how the table feels about the place,
// silently. It is a complaint now — see `rushed` in data/complaints.js, whose
// unresolved figure is this one, and which can be answered by going over.
export const RUSHED = 0.72;

export function createWallet() {
  // `soothed` is only ever read by the coach: it is how the shop knows
  // whether this save has ever answered a raised hand, and so whether the
  // second lesson still needs showing.
  // `soothed` and `wentIn` are only ever read by the coach: they are how the
  // shop knows whether this save has answered a raised hand and whether it
  // has ever been round the back, and so which lessons still need showing.
  return {
    money: 0, served: 0, soothed: 0, wentIn: 0,
    walkouts: 0, covered: 0, unpaid: 0, wages: 0, turnedAway: 0,
  };
}

// 0..1, from how much patience was left, then adjusted by how they were
// treated: a person taking the order counts for something, and being handed
// food by a machine does not land the same way with everyone.
export function satisfactionOf(party, d = FULL_SHOP) {
  const { orderMode } = ops(d);
  let sat = (party.patience / party.type.patience) * 1.15;
  sat *= orderMode.satisfaction ?? 1;
  if (party.servedByRobot) {
    sat *= party.type.prefersPeople ? 0.86 : 1.05;
  }
  // Whatever they put their hand up about, and whether anybody came over.
  // A hurried plate used to be taken off the bill in silence here; it is a
  // complaint now, and this is where answering one is worth something.
  sat *= regard(party);
  return Math.max(0, Math.min(1, sat));
}

export function billFor(party) {
  let total = 0;
  for (const dishId of party.ordered) total += MENU[dishId].price;
  return Math.round(total * party.type.payMult);
}

// A bill can be quietly covered by someone else in the room.
export function findPatron(party, parties) {
  for (const other of parties) {
    if (other === party || other.gone) continue;
    const pays = other.type.relations?.paysFor;
    if (pays && pays.includes(party.type.id)) return other;
  }
  return null;
}

export function settleBill(wallet, party, parties, d = FULL_SHOP, rand = Math.random) {
  const { payMode } = ops(d);
  const sat = satisfactionOf(party, d);
  let amount = billFor(party);
  const patron = findPatron(party, parties);

  if (patron) {
    amount = Math.round(amount * (patron.type.relations.payBonus || 1));
    wallet.covered += 1;
  }
  // Hardly anyone tips a screen. A plate carried over during a fever is worth
  // twice the tip it would otherwise have left — twice what the tip is, not
  // twice as often: a fever that made people tip more often would read as the
  // shop getting lucky rather than as the owner getting quick.
  // Nobody who was left to deal with their own child leaves anything extra.
  // It is the whole price of having been slow, and it is small on purpose:
  // the room gains more than this every time, so the question is never
  // whether to go, only whether you had the seconds to spare.
  const sulk = sulking(party);
  if (!sulk && sat > 0.55
    && rand() < party.type.tipChance * payMode.tipMult * (d.tipMult || 1)) {
    amount = Math.round(amount * (1 + 0.25 * (party.feverServed ? FEVER.tipMult : 1)));
  }
  amount = Math.round(amount * (0.55 + 0.45 * sat));
  // And the run the owner was on when the plate went down. Held on the party
  // rather than read here, because the bill falls due some seconds after the
  // food did and the run has moved on by then.
  if (party.comboBonus) amount = Math.round(amount * (1 + party.comboBonus));
  // Somebody who eats here. They spend a touch more each time they come, and
  // it stops well short of anything a shop could live on: what a regular is
  // worth is that they wait, that their order is known before they sit down,
  // and that they are there tomorrow — not the few hundred won on the bill.
  if (party.regular) amount = Math.round(amount * payLift(party.regular));

  wallet.money += amount;
  wallet.served += 1;
  return { amount, satisfaction: sat, patron, robot: !!party.servedByRobot };
}

export function registerWalkout(wallet) { wallet.walkouts += 1; }

// Came to the door, found every seat taken, went somewhere else.
export function registerTurnedAway(wallet) {
  wallet.turnedAway = (wallet.turnedAway || 0) + 1;
}

// Ate, waited for someone to take the money, gave up and left.
export function registerUnpaid(wallet) { wallet.unpaid += 1; }

// How fast patience drains for one party, given everyone else in the room.
export function roomPressureFor(party, parties) {
  let aura = 0;
  for (const other of parties) {
    if (other === party || other.gone) continue;
    if (!WAITING_STATES.has(other.state)) continue;
    aura += other.type.relations?.auraPatience || 0;
    // A child only sours the room while it is out of its chair. Sat back
    // down it is just somebody small at a table, which is what makes going
    // over worth the walk.
    if (other.child && other.child.loose) {
      aura += CUSTOMER_TYPES.running_child.relations.auraPatience;
    }
  }
  return Math.max(0.4, Math.min(2.2, 1 + aura));
}

export const WAITING_STATES = new Set(['waiting', 'awaiting_order']);

// What tomorrow costs before a single customer walks in.
//
// The rent belongs here. It was left out, and for every day the shop has ever
// been open the screen has said one number and the till has taken another: the
// opening screen offers three rooms at three rents, the books call this line
// "rent, wages and upkeep", and none of it was ever charged. A bigger room was
// free, which is the one trade the whole shop is built on.
export function dailyCostOf(d) {
  return (d.rent || 0)
    + (d.staff || 0) * STAFF.dailyWage
    + (d.robots || 0) * ROBOT.dailyUpkeep
    // Whoever the lease came with is in the rent. Whoever was taken on for
    // the kitchen afterwards is a wage, the same as a part-timer is.
    + kitchenWages(d.kitchenHired)
    + (d.orderMode?.dailyUpkeep || 0)
    + (d.payMode?.dailyUpkeep || 0);
}

export function payWages(wallet, d) {
  const cost = dailyCostOf(d);
  wallet.money -= cost;
  wallet.wages += cost;
  return cost;
}

export const TEMPER_OF = (id) => CUSTOMER_TYPES[id].temper;
