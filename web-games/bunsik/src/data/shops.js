// How big a shop you took on.
//
// This is the first real decision of the game and it is made before the first
// customer walks in, which is the point: the size of the place you sign for
// decides what every day afterwards feels like.
//
// The trade is deliberately uncomfortable. A bigger shop seats more people,
// but the deposit and the fit-out ate the money you would have run it with,
// and the rent goes out whether anybody comes in or not. A small shop can
// barely seat a group, but it is almost impossible to lose money in.

export const SHOP_SIZES = {
  small: {
    id: 'small',
    pyeong: 10,
    label: 'Small Shop',
    labelKo: '작은 가게',
    blurb: 'Mostly counter seats. Cheap to keep open.',
    blurbKo: '거의 바 자리. 유지비가 싸다.',
    startingMoney: 42000,
    dailyRent: 11000,
    tables: 1,
    maxTables: 2,
    barSeats: 3,
    staffMax: 1,
    robotMax: 1,
    // How many plates the kitchen behind the wall can have on at once; then
    // who is back there to start with, how many of them the room holds
    // without anybody getting in anybody's way, and how many it will take at
    // all. A ten pyeong kitchen is one person doing the cooking, the chopping
    // and the washing up, so little of their time is spent cooking.
    hobs: 1,
    kitchenCrew: ['chef'],
    kitchenRoom: 2,
    kitchenMax: 2,
  },
  mid: {
    id: 'mid',
    pyeong: 20,
    label: 'Mid-Size Shop',
    labelKo: '중간 가게',
    blurb: 'Room for groups, rent you have to earn.',
    blurbKo: '단체도 받지만, 월세를 벌어야 한다.',
    startingMoney: 24000,
    dailyRent: 26000,
    tables: 3,
    maxTables: 4,
    barSeats: 3,
    staffMax: 2,
    robotMax: 2,
    // The prep and the washing up come off the head cook, which is worth more
    // than the second hob is on its own.
    hobs: 2,
    kitchenCrew: ['chef', 'prep', 'dish'],
    kitchenRoom: 4,
    kitchenMax: 4,
  },
  large: {
    id: 'large',
    pyeong: 30,
    label: 'Large Shop',
    labelKo: '큰 가게',
    blurb: 'Every seat you could want. Almost no cash left.',
    blurbKo: '자리는 넉넉하다. 대신 수중에 돈이 없다.',
    // Seven thousand a day more than the mid-size shop, for six more seats, a
    // third part-timer and a third hob.
    //
    // It used to be three more seats, and the mid-size shop's fourth table
    // took even those back: both shops topped out at fifteen, both kitchens
    // at five, and the thirty pyeong lease bought a hob and a rent rise. It
    // lost to the twenty pyeong shop in every one of eleven measured ways and
    // never won one. The floor holds six tables; it was only ever laid out
    // for four.
    startingMoney: 15000,
    // Twenty-one seats against the mid shop's fifteen, for three thousand a
    // day more rather than seven. At seven it ran a sixteen per cent bigger
    // service on a twenty-five per cent bigger wage bill, which is a shop
    // nobody would sign for.
    dailyRent: 29000,
    tables: 5,
    maxTables: 6,
    barSeats: 3,
    staffMax: 3,
    robotMax: 2,
    // The big kitchen has the room and the hobs for five, but the lease only
    // buys three of them. The second cook and the fry hand are hired, which
    // is what the thirty pyeong rent is really for: not the seats, which the
    // mid-size shop nearly matches, but a kitchen that can be built up.
    hobs: 3,
    kitchenCrew: ['chef', 'prep', 'dish'],
    kitchenRoom: 5,
    kitchenMax: 5,
  },
};

export const SHOP_SIZE_IDS = ['small', 'mid', 'large'];
export const DEFAULT_SHOP_SIZE = 'mid';

export function shopSize(id) {
  return SHOP_SIZES[id] || SHOP_SIZES[DEFAULT_SHOP_SIZE];
}

// Seats the shop has before a single upgrade is bought.
export function seatsOf(size) {
  return size.tables * 3 + size.barSeats;
}
