// How the shop is run. These are the choices that make the game a rehearsal
// for opening a real place: every one of them trades money for time, or a
// one-off cost for a cost that comes back every single day.
//
// Nothing here is strictly better than its alternative. People pay more when a
// person serves them; machines never go home.

export const ORDER_MODES = {
  inperson: {
    id: 'inperson',
    label: 'Take Orders Yourself',
    labelKo: '직접 주문 받기',
    hint: 'Costs you time. People like it.',
    hintKo: '손이 묶인다. 대신 손님이 좋아한다.',
    cost: 0,
    dailyUpkeep: 0,
    needsVisit: true,     // somebody has to walk over before they can order
    satisfaction: 1.06,
  },
};

// There was an order kiosk here, and it was taken out. It cut satisfaction
// from 1.06 to 0.90, which took the same share straight off the takings, and
// what it bought in return was nineteen per cent less walking for four tenths
// of a party more served a day: taking orders was never the thing holding the
// shop up. Measured over three hundred and twenty days on a twenty pyeong
// shop it was twenty thousand a day worse than not owning one, before it had
// its word of mouth to answer for as well. A machine nobody should buy at any
// price is not a decision, it is a trap, so the ordering row is gone and
// orders are taken by hand. The one machine left is the till, which is a real
// trade: it pays a quarter of the tips and holds the table for seventy
// seconds instead of twenty-two.

export const PAY_MODES = {
  inperson: {
    id: 'inperson',
    label: 'Take Payment Yourself',
    labelKo: '직접 계산하기',
    hint: 'They hold the table until you come. Tips are better.',
    hintKo: '올 때까지 자리를 잡고 있다. 대신 팁이 낫다.',
    cost: 0,
    dailyUpkeep: 0,
    needsVisit: true,
    tipMult: 1,
    unpaidAfter: 22,      // seconds before they give up waiting and walk out
  },
  kiosk: {
    id: 'kiosk',
    label: 'Install A Payment Kiosk',
    labelKo: '결제 키오스크 놓기',
    hint: 'They pay and go. Almost nobody tips a machine.',
    hintKo: '내고 바로 나간다. 기계에 팁 주는 사람은 거의 없다.',
    cost: 5000,
    dailyUpkeep: 3000,
    needsVisit: false,
    tipMult: 0.25,
    // Not forever. A till that can never lose a bill is a shop with nothing
    // at stake in getting to the table.
    unpaidAfter: 70,
  },
};

// A person. Cheap to take on, and then they are paid every day whether the
// shop was busy or not.
// Paying people more gets you more out of them, which is the oldest lesson
// in running a place and the one a game about it ought to let you find out by
// trying. A bonus comes out of today's takings; what it buys arrives tomorrow,
// and wears off if it is not paid again.
export const BONUS = {
  id: 'bonus',
  label: 'Hand Out A Bonus',
  labelKo: '보너스 주기',
  hint: 'They work harder for it. It does not last.',
  hintKo: '더 열심히 한다. 오래 가지는 않는다.',
  perHead: 4000,
  lift: 0.35,
};

// How willing the crew is, from dragging their feet to glad to be there.
export const MORALE = {
  start: 0.55,
  perDay: -0.1,          // a day on your feet takes it out of anybody
  // Below this they will still carry plates, because that is the job, but
  // they stop going out of their way to work a stove nobody asked them to.
  willTend: 0.35,
  speed: [0.86, 1.14],   // at nothing, and at everything
  delay: [1.18, 0.82],
};

export function moraleRate(morale, [low, high]) {
  const m = Math.max(0, Math.min(1, morale));
  return low + (high - low) * m;
}

// What the room says about the place afterwards.
//
// A restaurant is not judged a day at a time and forgotten. Before this, it
// was: a shop could turn twenty-three parties out of the door hungry and the
// same crowd arrived the next morning, so nothing the owner did to people
// mattered past the bill in front of him, and a shop too big for its staff
// cost money without ever costing customers.
//
// `settle` is how much of a day's verdict the reputation takes on, so one bad
// service is a dent and a bad week is a quiet shop. `crowd` is what it is
// worth: the interval between arrivals at nothing, and at everything.
// How long a shop may trade while it owes money. Two settlements: the first
// is a bad night, the second is the end of it. One would be a coin toss on a
// quiet day and three is a number nobody can hold in their head while they
// are deciding whether to take on another pair of hands.
//
// The warning on the first night is the whole point of the grace. A game that
// ends without having told you it was about to end has not set you a problem,
// it has played a trick on you.
// How many nights the shop may end in the red before the lease is taken off
// it. Two was set when a day's rent was a quarter of a day's takings and
// going into the red at all took real doing; the rent is most of the takings
// now, so a bad day is a thing that happens to people who are still learning
// the place, and two bad days in a row is not a career.
export const BROKE = { grace: 3 };

export const REPUTATION = {
  start: 0.5,
  settle: 0.34,
  crowd: [1.85, 0.68],
  // Satisfaction on its own cannot empty the shop; being turned out hungry
  // can. This is the share of the day's verdict that how they were treated
  // accounts for, against whether they were served at all.
  careShare: 0.5,
  // A day nobody came to is not a verdict on anything.
  quietDay: 4,
  // What somebody turned away at the door is worth against somebody who sat,
  // waited and left hungry. Less, because they were not kept waiting and
  // nothing was promised them — but not nothing, which is what it was: a shop
  // that fills by the first lunchtime and turns the rest of the day away is a
  // shop people stop walking to, and until this line existed it was the one
  // way of losing a customer that cost the owner absolutely nothing.
  doorShare: 0.3,
};

// The verdict on one day's service, 0 to 1, or null if too few people came
// through for it to mean anything.
export function dayVerdict(record) {
  const lost = (record.walkouts || 0) + (record.unpaid || 0)
    + (record.turnedAway || 0) * REPUTATION.doorShare;
  const seen = (record.served || 0) + lost;
  if (seen < REPUTATION.quietDay) return null;
  const kept = record.served / seen;
  const care = record.satCount ? record.satSum / record.satCount : 0.7;
  return kept * (1 - REPUTATION.careShare + REPUTATION.careShare * care);
}

// `loudness` is how far today travels. It is 1 on an ordinary day and higher
// when somebody was in with a notebook: the same day's work, heard twice over.
export function reputationAfter(rep, record, loudness = 1) {
  const v = dayVerdict(record);
  if (v === null) return rep;
  const settle = Math.min(0.95, REPUTATION.settle * loudness);
  return Math.max(0, Math.min(1, rep + (v - rep) * settle));
}

export const STAFF = {
  id: 'staff',
  label: 'Hire A Part-Timer',
  labelKo: '알바 쓰기',
  hint: 'Serves and takes orders. Green at first, quicker every day.',
  hintKo: '주문도 받고 서빙도 한다. 처음엔 서툴지만 일할수록 빨라진다.',
  // A day's wage used to be 11,000 against the 6,000 a part-timer actually
  // brought in, measured over two days in a mid-size shop. Nobody should ever
  // have hired one. The commitment moves to the front instead: taking somebody
  // on costs real money once, and then they earn their keep.
  hireCost: 9000,
  dailyWage: 6000,
  max: 3,
  speed: 158,
  canTakeOrders: true,
  canCollect: true,
};

// A machine. A lot of money once, then almost nothing. It only carries food,
// and older customers notice.
export const ROBOT = {
  id: 'robot',
  label: 'Buy A Serving Robot',
  labelKo: '서빙 로봇 들이기',
  hint: 'Big cost once, cheap after. It only carries food.',
  hintKo: '한 번 크게 들고 그 뒤로는 싸다. 나르기만 한다.',
  // Fifty-two thousand bought two hundred a day, so it paid for itself in two
  // hundred and sixty days of a game that runs for a fortnight. At this speed
  // and this price it is twelve days, which is a machine somebody might buy.
  cost: 34000,
  dailyUpkeep: 1400,
  max: 2,
  // It walked at 124 against the owner's 285, so fifty-two thousand bought
  // somebody who covered the room at not much over two fifths his pace.
  // Measured over three hundred and twenty days it moved the twenty pyeong
  // shop by two hundred a day, which is two hundred and sixty days to pay for
  // itself in a game that runs for a fortnight. A machine that only carries
  // plates has to at least carry them at walking speed.
  speed: 230,
  canTakeOrders: false,
  canCollect: false,
};

export function dismissLabel(n) {
  return n > 0 ? 'Let A Part-Timer Go' : null;
}
