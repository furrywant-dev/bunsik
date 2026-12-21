// What a player meets, day by day, for the first fortnight.
//   node test/arc.mjs            ten pyeong, the money a careful shop makes
//   SIZE=large TAKE=90000 node test/arc.mjs
//
// The portal's first bar is time in the shop, not money in it: ten minutes a
// session, which at two and a half minutes a day is four days. So the
// question this answers is not whether the shop pays — balance.mjs answers
// that — but whether days two, three and four still have something in them
// that day one did not. A shop that has shown everything it has by Tuesday
// loses the player on Tuesday whatever the books say.
//
// It asserts nothing. It prints what is new each morning and leaves the
// judgement to whoever reads it.
import { createProgress, derive, buy, offers } from '../src/sim/progress.js';
import { DAY_EVENTS, PLAIN_WEIGHT, SETTLED_IN } from '../src/data/events.js';
import { dailyCostOf } from '../src/sim/economy.js';
import { SHOP_SIZES } from '../src/data/shops.js';
import { MENU } from '../src/data/menu.js';
import { CUSTOMER_TYPES, canServe } from '../src/data/customers.js';
import { nameOf, setLang } from '../src/i18n.js';

setLang('ko');

const SIZE = process.env.SIZE || 'small';
const DAYS = Number(process.env.DAYS || 14);
// What a day leaves in the till before the rent. Taken from balance.mjs:
// ten pyeong with one part-timer turns over about this much a day early on.
const TAKE = Number(process.env.TAKE || 61000);

const progress = createProgress();
progress.shop = { size: SIZE, owner: 'owner', look: 'wood' };
const wallet = { money: SHOP_SIZES[SIZE].startingMoney };

const seen = { dishes: new Set(), machines: new Set(), crew: new Set() };
const d0 = derive(progress);
for (const id of d0.dishes) seen.dishes.add(id);

// The weighted draw, counted rather than rolled: what share of mornings each
// kind of day takes once the shop has settled in.
function eventOdds(d) {
  const live = Object.values(DAY_EVENTS).filter((e) => !e.needs || e.needs(d));
  const total = PLAIN_WEIGHT + live.reduce((s, e) => s + e.weight, 0);
  return [['평범한 날', PLAIN_WEIGHT / total], ...live
    .sort((a, b) => b.weight - a.weight)
    .map((e) => [e.id, e.weight / total])];
}

console.log(`${SHOP_SIZES[SIZE].pyeong}평 · 하루 매출 ${TAKE.toLocaleString()} 가정\n`);
console.log('일  잔액       고정비   그날 새로 생기는 것 (어젯밤 산 것 포함)');
let lastNight = [];

for (let day = 1; day <= DAYS; day++) {
  progress.day = day;
  const d = derive(progress);
  const fresh = [...lastNight];
  lastNight = [];

  for (const id of d.dishes) {
    if (!seen.dishes.has(id)) { seen.dishes.add(id); fresh.push(`메뉴 ${nameOf(MENU[id])}`); }
  }
  // Day one has nothing new by definition, which made this table print a dash
  // against the only day every player sees. What it opens with is the answer
  // to the question this file asks, so it says it.
  if (day === 1) {
    fresh.push(`메뉴 ${[...d.dishes].map((id) => nameOf(MENU[id])).join('·')}`);
  }
  // How much of the cast can get through the door. A customer only walks in
  // if the board has something they came for, so a short menu is a short cast
  // as well as a short till.
  const cast = Object.values(CUSTOMER_TYPES).filter((t) => canServe(t, d)).length;
  if (cast !== seen.cast) {
    if (seen.cast !== undefined) fresh.push(`손님 유형 ${seen.cast} → ${cast}종`);
    else fresh.push(`손님 유형 ${cast}종`);
    seen.cast = cast;
  }
  if (day === SETTLED_IN + 1) fresh.push('날씨·손님 사건이 붙기 시작');
  if (day > 1 && dailyCostOf(d) > dailyCostOf(derive({ ...progress, day: day - 1 }))) {
    fresh.push('임대료 인상');
  }

  console.log(`${String(day).padStart(2)}  ${String(Math.round(wallet.money)).padStart(9)}`
    + `  ${String(dailyCostOf(d)).padStart(7)}  ${fresh.join(' · ') || '—'}`);

  // The night's shopping, the way somebody trying to stay open does it:
  // cheapest useful thing first, two days' costs kept back.
  wallet.money += TAKE - dailyCostOf(d);
  const bought = [];
  for (let i = 0; i < 6; i++) {
    const keep = dailyCostOf(derive(progress)) * 2;
    // Anything that gives money back is somebody undoing a decision, not
    // somebody growing a shop: a bot that takes it buys and sacks the same
    // part-timer all fortnight.
    const want = offers(progress)
      .filter((o) => !o.refund)
      .find((o) => wallet.money - o.price > keep);
    if (!want || !buy(progress, want.id, wallet)) break;
    bought.push(nameOf(want));
  }
  lastNight = bought;
  const left = offers(progress);
  if (!left.length) console.log('                            └ 더 살 것이 없음');
}

console.log('\n사건이 나오는 비율 (마지막 날 기준)');
for (const [id, p] of eventOdds(derive(progress))) {
  console.log(`  ${String(id).padEnd(10)} ${(p * 100).toFixed(1)}%`);
}
