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

export const KITCHEN_ROLES = {
  chef: {
    id: 'chef',
    label: 'Head Cook',
    labelKo: '주방장',
    hint: 'Runs the kitchen. Comes with the shop.',
    hintKo: '주방을 맡는다. 가게에 딸려 온다.',
    pace: 0.40,
    // The shop is his kitchen. There is no version of this game where you
    // turn up on the first morning and sack him.
    permanent: true,
  },
  prep: {
    id: 'prep',
    label: 'Prep Hand',
    labelKo: '찬모',
    hint: 'Does the chopping, so the head cook does not.',
    hintKo: '재료를 다듬는다. 주방장이 칼을 놓는다.',
    pace: 0.14,
    hireCost: 9000,
    dailyWage: 6000,
  },
  dish: {
    id: 'dish',
    label: 'Kitchen Hand',
    labelKo: '주방 알바',
    hint: 'Washing up and fetching. Cheapest pair of hands back there.',
    hintKo: '설거지와 잔심부름. 주방에서 제일 싼 일손이다.',
    pace: 0.14,
    hireCost: 7000,
    dailyWage: 5000,
  },
  cook: {
    id: 'cook',
    label: 'Second Cook',
    labelKo: '정직원 요리사',
    hint: 'A second line. Expensive, and steady whatever you say to him.',
    hintKo: '조리 둘째 라인. 비싸지만 뭐라 하든 흔들리지 않는다.',
    pace: 0.14,
    hireCost: 20000,
    dailyWage: 9000,
  },
  fry: {
    id: 'fry',
    label: 'Fry Cook',
    labelKo: '튀김 막내',
    hint: 'Takes the fryer off everyone else.',
    hintKo: '튀김을 전담한다.',
    pace: 0.14,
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
export const PUSH = 0.5;

export function pushLift(size, crew, who) {
  if (!who || !crew.includes(who)) return 1;
  const pace = paceOf(size, crew);
  if (!pace) return 1;
  const at = crew.indexOf(who);
  const own = KITCHEN_ROLES[who].pace * (at < size.kitchenRoom ? 1 : 0.5);
  return 1 + PUSH * (own / pace);
}
