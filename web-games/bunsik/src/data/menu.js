// The menu, its ingredients, and which station cooks what.
//
// A station is a kind of cooking, not a single recipe: the griddle takes
// anything that gets fried on a flat top, the pot takes anything boiled. So a
// new dish is one row here and nothing else — no new code, no new furniture —
// and it lands on a station the shop already owns.
//
// `unlockCost` of 0 means the dish is on the menu from day one. Any other
// number becomes an upgrade the player buys, generated in upgrades.js.
//
// Two dishes are open on day one rather than one, and the reason is who walks
// in rather than what sells. `canServe` in data/customers.js only lets a
// customer through the door if the shop has something they came for, and on a
// board of tteokbokki alone that is twelve of the seventeen kinds of person in
// the game. Kimbap brings the other four - the student, the monk, the
// benefactor, the one on the phone - so the first day meets almost everybody
// instead of two thirds of them. A drink does the same for nobody: every type
// that will drink a cola eats tteokbokki too.

export const STATIONS = {
  // `tending` is how fast a station works with nobody standing at it, as a
  // share of its proper speed. It is not a difficulty knob: it is what the
  // cooking actually is. Nothing stirs itself on a griddle and nothing chops
  // itself on a board, so those stop dead. A fryer will go on frying without
  // you, badly. A pot of stock and a steamer genuinely do not need you, and a
  // fridge never did.
  pan:     { id: 'pan',     label: 'Griddle',       labelKo: '철판',   verb: 'Frying',   verbKo: '볶는 중',   tending: 0 },
  pot:     { id: 'pot',     label: 'Stock Pot',     labelKo: '냄비',   verb: 'Simmering', verbKo: '끓는 중',   tending: 0.9 },
  prep:    { id: 'prep',    label: 'Prep Counter',  labelKo: '조리대', verb: 'Chopping', verbKo: '써는 중',   tending: 0 },
  steamer: { id: 'steamer', label: 'Steamer',       labelKo: '찜기',   verb: 'Steaming', verbKo: '찌는 중',   tending: 1 },
  fryer:   { id: 'fryer',   label: 'Fryer',         labelKo: '튀김기', verb: 'Frying',   verbKo: '튀기는 중', tending: 0.3 },
  fridge:  { id: 'fridge',  label: 'Drinks Fridge', labelKo: '음료 냉장고', verb: 'Pouring', verbKo: '따르는 중', tending: 1 },
};

export const STATION_IDS = Object.keys(STATIONS);

export const INGREDIENTS = {
  rice_cake:   { id: 'rice_cake',   label: 'Rice Cakes',    color: '#f7f1e3', bin: '#cfd6dd' },
  kimbap_roll: { id: 'kimbap_roll', label: 'Kimbap Rolls',  color: '#2f3b2a', bin: '#c9d3c0' },
  ramen_pack:  { id: 'ramen_pack',  label: 'Ramen',         color: '#f0c247', bin: '#e8dcc0' },
  mandu_tray:  { id: 'mandu_tray',  label: 'Dumplings',     color: '#f3e7d3', bin: '#d8d2c6' },
  sundae_coil: { id: 'sundae_coil', label: 'Sundae',        color: '#4a3140', bin: '#c7bcc4' },
  kimchi_mix:  { id: 'kimchi_mix',  label: 'Kimchi & Rice', color: '#d2452c', bin: '#e3c3bb' },
  bibim_bowl:  { id: 'bibim_bowl',  label: 'Bibim Veg',     color: '#4e8c3a', bin: '#cfdcc3' },
  cutlet:      { id: 'cutlet',      label: 'Pork Cutlets',  color: '#d9a05b', bin: '#e3d4c0' },
  omurice_kit: { id: 'omurice_kit', label: 'Egg & Rice',    color: '#f6c445', bin: '#eadfc4' },
  pork_belly:  { id: 'pork_belly',  label: 'Pork Belly',    color: '#c8553d', bin: '#e0c6bd' },
  budae_kit:   { id: 'budae_kit',   label: 'Budae Pot',     color: '#cf4a3a', bin: '#e0c3bc' },
  odeng_stick: { id: 'odeng_stick', label: 'Fish Cake',    color: '#e8d9b8', bin: '#d9cdb4' },
  twigim_mix:  { id: 'twigim_mix',  label: 'To Fry',        color: '#e0ab5a', bin: '#e6d7bd' },
  jjolmyeon_noodle: { id: 'jjolmyeon_noodle', label: 'Chewy Noodles', color: '#e8c87a', bin: '#ded2b6' },
  cola_bottle: { id: 'cola_bottle', label: 'Cola',          color: '#3a2318', bin: '#c9bdb6' },
  cider_bottle:{ id: 'cider_bottle',label: 'Cider',         color: '#bfe4d2', bin: '#c3d6cd' },
};

export const MENU = {
  tteokbokki: {
    id: 'tteokbokki', label: 'Tteokbokki', labelKo: '떡볶이', sprite: 'tteokbokki',
    ingredient: 'rice_cake', station: 'pan',
    cookTime: 3.4, price: 4000, unlockCost: 0,
    sauce: '#e03b25', garnish: '#2f9e44',
  },
  kimbap: {
    id: 'kimbap', label: 'Kimbap', labelKo: '김밥', sprite: 'kimbap',
    ingredient: 'kimbap_roll', station: 'prep',
    cookTime: 2.2, price: 3000, unlockCost: 0,
    sauce: '#2f3b2a', garnish: '#f4c04f',
  },
  ramen: {
    id: 'ramen', label: 'Ramen', labelKo: '라면', sprite: 'ramen',
    ingredient: 'ramen_pack', station: 'pot',
    cookTime: 3.0, price: 4500, unlockCost: 21000,
    unlockHint: 'The first thing the pot is good for',
    unlockHintKo: '냄비로 할 수 있는 첫 음식',
    sauce: '#d6452c', garnish: '#f6c445',
  },
  odeng: {
    id: 'odeng', label: 'Fish Cake Skewers', labelKo: '오뎅', sprite: 'broth',
    ingredient: 'odeng_stick', station: 'pot',
    cookTime: 2.0, price: 3000, unlockCost: 17000,
    unlockHint: 'Cheap, fast, and nobody leaves without one',
    unlockHintKo: '싸고 빠르다. 안 먹고 가는 사람이 없다',
    sauce: '#d8c49a', garnish: '#9db36a',
  },
  mandu: {
    id: 'mandu', label: 'Dumplings', labelKo: '만두', sprite: 'mandu',
    ingredient: 'mandu_tray', station: 'steamer',
    cookTime: 3.2, price: 5000, unlockCost: 31000,
    unlockHint: 'Steams while you do something else',
    unlockHintKo: '찌는 동안 다른 일을 할 수 있다',
    sauce: '#efe2cc', garnish: '#b4843f',
  },
  twigim: {
    id: 'twigim', label: 'Fritters', labelKo: '튀김', sprite: 'twigim',
    ingredient: 'twigim_mix', station: 'fryer',
    cookTime: 3.2, price: 4000, unlockCost: 36000,
    unlockHint: 'What people add when the tteokbokki is already ordered',
    unlockHintKo: '떡볶이를 시킨 사람이 하나 더 시키는 것',
    sauce: '#dba85c', garnish: '#c7773a',
  },
  sundae: {
    id: 'sundae', label: 'Sundae', labelKo: '순대', sprite: 'sundae',
    ingredient: 'sundae_coil', station: 'steamer',
    cookTime: 3.6, price: 5500, unlockCost: 42000,
    unlockHint: 'Regulars order it without looking',
    unlockHintKo: '단골은 메뉴판도 안 보고 시킨다',
    sauce: '#4a3140', garnish: '#d8cfc5',
  },
  jjolmyeon: {
    id: 'jjolmyeon', label: 'Chewy Noodles', labelKo: '쫄면', sprite: 'jjolmyeon',
    ingredient: 'jjolmyeon_noodle', station: 'prep',
    cookTime: 3.4, price: 6000, unlockCost: 48000,
    unlockHint: 'Mixed cold, so the pot stays free',
    unlockHintKo: '찬 것을 비벼 낸다. 냄비를 안 쓴다',
    sauce: '#d4452c', garnish: '#4e8c3a',
  },
  kimchi_rice: {
    id: 'kimchi_rice', label: 'Kimchi Fried Rice', labelKo: '김치볶음밥', sprite: 'kimchi_rice',
    ingredient: 'kimchi_mix', station: 'pan',
    cookTime: 4.0, price: 6500, unlockCost: 56000,
    unlockHint: 'A proper meal, priced like one',
    unlockHintKo: '한 끼다운 한 끼, 값도 그만큼',
    sauce: '#d2452c', garnish: '#f6c445',
  },
  bibimbap: {
    id: 'bibimbap', label: 'Bibimbap', labelKo: '비빔밥', sprite: 'bibimbap',
    ingredient: 'bibim_bowl', station: 'prep',
    cookTime: 3.0, price: 6500, unlockCost: 73000,
    unlockHint: 'No cooking, just assembly',
    unlockHintKo: '불을 안 쓴다. 담기만 하면 된다',
    sauce: '#c3452e', garnish: '#4e8c3a',
  },
  donkatsu: {
    id: 'donkatsu', label: 'Pork Cutlet', labelKo: '돈까스', sprite: 'donkatsu',
    ingredient: 'cutlet', station: 'fryer',
    cookTime: 5.2, price: 8000, unlockCost: 92000,
    unlockHint: 'Slow to fry, worth the wait',
    unlockHintKo: '튀기는 데 오래 걸리지만 값을 한다',
    sauce: '#8a4a28', garnish: '#d9a05b',
  },
  omurice: {
    id: 'omurice', label: 'Omurice', labelKo: '오무라이스', sprite: 'omurice',
    ingredient: 'omurice_kit', station: 'pan',
    cookTime: 4.6, price: 7500, unlockCost: 115000,
    unlockHint: 'Another thing the griddle has to fit in',
    unlockHintKo: '철판이 떠안을 일이 하나 더 는다',
    sauce: '#e8a33d', garnish: '#d6452c',
  },
  jeyuk: {
    id: 'jeyuk', label: 'Spicy Pork Rice', labelKo: '제육덮밥', sprite: 'jeyuk',
    ingredient: 'pork_belly', station: 'pan',
    cookTime: 4.8, price: 8500, unlockCost: 140000,
    unlockHint: 'The lunch crowd comes for this',
    unlockHintKo: '점심 손님은 이걸 먹으러 온다',
    sauce: '#b8402c', garnish: '#2f9e44',
  },
  budae: {
    id: 'budae', label: 'Army Stew', labelKo: '부대찌개', sprite: 'budae',
    ingredient: 'budae_kit', station: 'pot',
    cookTime: 6.0, price: 10000, unlockCost: 175000,
    unlockHint: 'Takes the longest and earns the most',
    unlockHintKo: '가장 오래 걸리고 가장 많이 남는다',
    sauce: '#cf4a3a', garnish: '#f0c247',
  },
  cola: {
    id: 'cola', label: 'Cola', labelKo: '콜라', sprite: 'cola',
    ingredient: 'cola_bottle', station: 'fridge',
    cookTime: 0.8, price: 2000, unlockCost: 8000,
    unlockHint: 'Costs you nothing to pour, and almost everyone wants one',
    unlockHintKo: '따르는 데 드는 게 없고, 거의 다 찾는다',
    sauce: '#3a2318', garnish: '#e8e2d8',
  },
  cider: {
    id: 'cider', label: 'Cider', labelKo: '사이다', sprite: 'cider',
    ingredient: 'cider_bottle', station: 'fridge',
    cookTime: 0.8, price: 2000, unlockCost: 17000,
    unlockHint: 'The other half of the fridge',
    unlockHintKo: '냉장고의 나머지 절반',
    sauce: '#bfe4d2', garnish: '#e8e2d8',
  },
};

export const MENU_IDS = Object.keys(MENU);
export function dishOf(id) { return MENU[id]; }

// Which dishes a station can cook, in menu order.
export function dishesAt(stationId) {
  return MENU_IDS.filter((id) => MENU[id].station === stationId);
}

// The dish an ingredient turns into.
export const DISH_BY_INGREDIENT = {};
for (const dish of Object.values(MENU)) DISH_BY_INGREDIENT[dish.ingredient] = dish.id;

