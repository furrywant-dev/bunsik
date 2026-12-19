// What the money is for.
//
// Upgrades are levels on a track. `values[n]` is the effect after buying n
// levels, so values[0] is where the shop starts and costs[i] is the price of
// moving from level i to level i+1.
//
// The menu tracks matter most: a new dish is not just another recipe, it is a
// reason for a different kind of person to walk in. Those are generated from
// the menu itself, so a dish is defined in one place only.

import { MENU } from './menu.js';

// One track per dish that is not on the menu on day one, in menu order, so
// adding a dish adds a thing to buy without anyone writing it down twice.
const MENU_TRACKS = {};
for (const dish of Object.values(MENU)) {
  if (!dish.unlockCost) continue;
  MENU_TRACKS[dish.id] = {
    id: dish.id,
    label: `Put ${dish.label} On The Menu`,
    labelKo: `${dish.labelKo} 팔기`,
    hint: dish.unlockHint,
    hintKo: dish.unlockHintKo,
    menu: true,
    values: [false, true],
    costs: [dish.unlockCost],
  };
}

export const UPGRADES = {
  ...MENU_TRACKS,
  tables: {
    id: 'tables',
    label: 'Squeeze In Another Table',
    labelKo: '테이블 하나 더 놓기',
    hint: 'More seats, fewer people turned away',
    hintKo: '자리가 늘고, 돌려보내는 손님이 준다',
    // Extra tables on top of whatever the shop came with, so this means the
    // same thing in a ten-pyeong place as in a thirty-pyeong one.
    values: [0, 1, 2, 3],
    costs: [10000, 22000, 42000],
  },
  griddle: {
    id: 'griddle',
    label: 'Hotter Griddle',
    labelKo: '화력 좋은 철판',
    hint: 'Cooks faster',
    hintKo: '조리가 빨라진다',
    values: [1, 0.84, 0.7, 0.58],
    costs: [7000, 17000, 34000],
  },
  pass: {
    id: 'pass',
    label: 'Bigger Pass',
    labelKo: '넓은 배식대',
    hint: 'More finished plates can wait',
    hintKo: '다 된 음식을 더 올려둘 수 있다',
    values: [3, 4, 6],
    costs: [11000, 25000],
  },
  shoes: {
    id: 'shoes',
    label: 'Better Shoes',
    labelKo: '편한 신발',
    hint: 'You move faster',
    hintKo: '발이 빨라진다',
    values: [285, 325, 370],
    costs: [8000, 21000],
  },
  selfbar: {
    id: 'selfbar',
    label: 'Put In A Self-Serve Bar',
    labelKo: '셀프바 놓기',
    hint: 'Water and side dishes. Waiting goes easier — while it lasts',
    hintKo: '물과 반찬. 기다리는 게 수월해진다. 채워 둔 동안만',
    values: [false, true],
    costs: [14000],
  },
  takeaway: {
    id: 'takeaway',
    label: 'Open The Takeaway Window',
    labelKo: '포장 창구 열기',
    hint: 'Delivery riders start showing up',
    hintKo: '배달 기사가 오기 시작한다',
    values: [false, true],
    costs: [18000],
  },
};

export const UPGRADE_IDS = Object.keys(UPGRADES);

export function maxLevel(id) { return UPGRADES[id].values.length - 1; }
export function costAt(id, level) { return UPGRADES[id].costs[level] ?? null; }
export function valueAt(id, level) { return UPGRADES[id].values[level]; }
