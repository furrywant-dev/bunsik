// Who is back there.
//
// The kitchen used to be a number on the shop you signed for: a ten pyeong
// place cooked slowly and a thirty pyeong place cooked quickly, and there was
// nothing to be done about either. That is not how a kitchen gets faster. It
// gets faster because somebody else is doing the chopping.
//
// So the number comes from the people instead. Each one takes a job off the
// head cook or adds a pair of hands to the line, and what they add is small
// enough that nobody is bought on sight and large enough to be felt.
//
// `pace` is plates a second the kitchen can turn out with that person in it,
// added together. The head cook alone manages a little over half a plate a
// second because he is also prepping and washing up; everyone else is worth
// about a third of what he is, which is what it looks like when one person is
// doing three jobs and you take one of them away.

// What these paces are worth, and why they were doubled.
//
// Measured with test/bottleneck.mjs: with the kitchen at its old pace the
// twenty pyeong shop served 25 parties a day, and three quarters of all the
// time anybody spent waiting was spent waiting on the kitchen. A part-timer
// made no difference to that, and could not: a part-timer who walked at eight
// times his speed still moved the day by a fifth of a party, because the
// plates he would have carried had not been cooked. The kitchen was the shop.
//
// So every pace here is well over half as much again as it was, and the hands
// are up more than the head cook is — he was two thirds of a full kitchen and
// is now a bit under half, which is what makes hiring into the kitchen worth
// the wage.
export const KITCHEN_ROLES = {
  chef: {
    id: 'chef',
    label: 'Head Cook',
    labelKo: '주방장',
    hint: 'Runs the kitchen. Comes with the shop.',
    hintKo: '주방을 맡는다. 가게에 딸려 온다.',
    pace: 0.66,
    // The shop is his kitchen. There is no version of this game where you
    // turn up on the first morning and sack him.
    permanent: true,
    // He has run kitchens longer than you have owned one, and he will go
    // faster if you ask. What comes out while you are asking is not his best
    // work, and he knows it, and that is the trade.
    temper: { lift: 1, warm: 0, rush: 1 },
  },
  prep: {
    id: 'prep',
    label: 'Prep Hand',
    labelKo: '찬모',
    hint: 'Does the chopping, so the head cook does not.',
    hintKo: '재료를 다듬는다. 주방장이 칼을 놓는다.',
    pace: 0.26,
    // Nobody has stood next to her and watched her work in years. Stay a
    // while and she speeds up more than anyone, but she does not warm up to
    // somebody who puts his head round the door and leaves.
    temper: { lift: 3.0, warm: 9 },
    hireCost: 9000,
    dailyWage: 6000,
  },
  dish: {
    id: 'dish',
    label: 'Kitchen Hand',
    labelKo: '주방 알바',
    hint: 'Washing up and fetching. Cheapest pair of hands back there.',
    hintKo: '설거지와 잔심부름. 주방에서 제일 싼 일손이다.',
    pace: 0.26,
    // Young, quick, and all over the place when somebody is watching. Things
    // get dropped.
    temper: { lift: 1.8, warm: 1.5, breaks: 0.05 },
    hireCost: 7000,
    dailyWage: 5000,
  },
  cook: {
    id: 'cook',
    label: 'Second Cook',
    labelKo: '정직원 요리사',
    hint: 'A line of his own. Expensive, and steady whatever you say to him.',
    hintKo: '한 라인을 통째로 맡는다. 비싸지만 뭐라 하든 흔들리지 않는다.',
    // Twice what a pair of hands adds, because he is not a pair of hands: he
    // is a cook, and the shop pays him like one. At the same 0.26 as the
    // washing-up for two and a half times the hire and nearly twice the wage,
    // measured over three hundred and twenty days, he was never worth buying:
    // the fry cook did the same for four thousand a day less and the second
    // cook came out four hundred a day behind hiring nobody at all.
    pace: 0.5,
    // Does the job at the speed the job takes. You can stand there all day.
    temper: { lift: 0, warm: 0 },
    hireCost: 20000,
    dailyWage: 9000,
  },
  fry: {
    id: 'fry',
    label: 'Fry Cook',
    labelKo: '튀김 막내',
    hint: 'Takes the fryer off everyone else.',
    hintKo: '튀김을 전담한다.',
    pace: 0.26,
    // First kitchen. Somebody standing over the fryer is the last thing he
    // needs, and his hands say so.
    temper: { lift: -2.0, warm: 0 },
    hireCost: 8000,
    dailyWage: 5000,
  },
};

export const KITCHEN_ROLE_IDS = ['chef', 'prep', 'dish', 'cook', 'fry'];

// Everyone in the kitchen: who the shop came with, then who was taken on.
export function crewOf(size, hired = []) {
  const list = [...size.kitchenCrew];
  for (const id of KITCHEN_ROLE_IDS) {
    if (hired.includes(id) && !list.includes(id)) list.push(id);
  }
  return list;
}

// What that kitchen can turn out, in plates a second.
//
// Past what the room holds, another body is worth half of what it would be
// with space to stand: a ten pyeong kitchen with three people in it is three
// people getting in each other's way, which is the reason to want the bigger
// shop rather than a cheap lease and a big crew.
export function paceOf(size, crew) {
  let pace = 0;
  crew.forEach((id, i) => {
    const role = KITCHEN_ROLES[id];
    if (!role) return;
    pace += i < size.kitchenRoom ? role.pace : role.pace * 0.5;
  });
  return pace;
}

// What the kitchen costs every day. Whoever the shop came with is in the
// rent; it is the ones you took on yourself that show up on the books.
export function kitchenWages(hired = []) {
  return hired.reduce((sum, id) => sum + (KITCHEN_ROLES[id]?.dailyWage || 0), 0);
}

// What standing over somebody is worth.
//
// The owner in the kitchen is not a second cook: he is a voice. So what he
// adds is a fraction of what the person he is standing over was already
// doing, which makes the head cook far and away the one worth pushing — and
// that is the point. Leaning on the head cook is the fastest the kitchen will
// ever go, and he is also the one who minds.
// It was 0.5, and at 0.5 going through the hatch was a losing move in every
// shop the measuring tool could build. test/kitchen-trip.mjs charges the trip
// honestly — the walk each way and the floor left to itself in between — and
// against a shop that never goes in, 0.5 came out behind by five to eighteen
// thousand a day at every size and every crew but one. A door the game marks
// on the floor, teaches with a lesson of its own, and then punishes you for
// using is worse than no door.
//
// Raising the lingering push instead does almost nothing: forty seconds of
// coast to eighty moved a thirteen-thousand loss to twelve, because repeat
// trips overlap and holdPush only ever keeps the better of the two. The
// multiplier is the lever, and this is where it crosses: at 2.0, a trip to
// the prep hand in the twenty pyeong shop with two part-timers clears about
// three and a half thousand a day over never going in.
//
// What it deliberately does NOT fix is the ten pyeong shop, where the kitchen
// is one man with `rush` at 1: pushing him is still a loss, because the only
// body back there trades the speed for food that goes out half done. That is
// the small shop's whole character and the reason to want a bigger one.
//
// Nor does it open the obvious abuse. test/balance.mjs stands the owner
// behind the wall for the whole of service, which is the extreme this number
// could have made optimal; measured in the small shop with a part-timer, it
// loses 23,578 a day at 2.0 against 25,811 at 0.5 — barely moved, and still
// some eighty thousand a day behind the same shop minding its floor. With
// nobody hired it serves nobody at all and loses the rent. Ordinary play is
// untouched either way, because `push` is 1 whenever the owner is out front,
// which is almost always: the floor runs came out at 58,313 against 59,573,
// inside the noise of a twelve-run sample.
export const PUSH = 2.0;

// What a broken bowl costs, which is the only way the kitchen hand's nerves
// reach the books.
export const BREAKAGE = 1500;

const DEFAULT_TEMPER = { lift: 1, warm: 0, rush: 0, breaks: 0 };

export function temperOf(who) {
  return (KITCHEN_ROLES[who] && KITCHEN_ROLES[who].temper) || DEFAULT_TEMPER;
}

// How far along somebody is in reacting to being stood over, 0 to 1. The ones
// with `warm` at 0 are there the moment you arrive; the prep hand takes the
// better part of ten seconds, which is the whole of her character.
export function warmth(who, heat = Infinity) {
  const t = temperOf(who);
  if (!t.warm) return 1;
  return Math.max(0, Math.min(1, heat / t.warm));
}

// The share of the kitchen's work that one person is doing.
function shareOf(size, crew, who) {
  const pace = paceOf(size, crew);
  if (!pace) return 0;
  const at = crew.indexOf(who);
  const own = KITCHEN_ROLES[who].pace * (at < size.kitchenRoom ? 1 : 0.5);
  return own / pace;
}

// `heat` is how long he has been stood there. Leave it out for the full
// reaction, which is what an offer screen or a test wants to compare.
export function pushLift(size, crew, who, heat = Infinity) {
  if (!who || !crew.includes(who)) return 1;
  const t = temperOf(who);
  const lift = 1 + PUSH * shareOf(size, crew, who) * t.lift * warmth(who, heat);
  // However badly it goes, a kitchen with somebody shouting in it is still a
  // kitchen that is cooking.
  return Math.max(0.5, lift);
}

// How much of what comes out while he is stood there is rushed, 0 to 1.
export function rushOf(who, heat = Infinity) {
  if (!who) return 0;
  return (temperOf(who).rush || 0) * warmth(who, heat);
}

// Breakages a second while he is stood there.
export function breakRate(who, heat = Infinity) {
  if (!who) return 0;
  return (temperOf(who).breaks || 0) * warmth(who, heat);
}
