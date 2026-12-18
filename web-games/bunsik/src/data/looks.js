// The rooms the shop can be.
//
// Two things decide which room you are standing in: the look you chose at the
// door, and the size of the place you signed for. They are not the same room
// repainted. The counter in one sits lower than in the other, the stools stand
// in different places, and a ten-pyeong shop has a fraction of the floor a
// thirty-pyeong one has, so the kitchen, the bar seats and the tables all
// travel with the picture.
//
// Every number here was measured off the image rather than guessed, because a
// stool eyeballed from a screenshot once left customers sitting in mid-air.

import { DEFAULT_SHOP_SIZE } from './shops.js';

// One room: the picture, and where everything in the game stands in it.
//
//  counterTop  the surface the ingredient bins stand on
//  binY        where a bin is drawn
//  stationY    where a stove cart stands, on the floor in front of the counter
//  workLine    the floor the cook stands on to work any of it
//  backWall    how far back the floor goes where there is no counter
//  counterFrom, counterTo
//              where the painted counter begins and ends along the wall; the
//              cook is kept out of the box those make with the work line
//  bar         the middle of each stool cushion on the wall bar
//  tableX, tableY
//              where the shop's own tables stand on the floor. The game draws
//              these, not the picture, so they move with the room.
const STEEL_MID = {
  file: 'bg-shop.webp',
  stationY: 282,
  binY: 202,
  workLine: 312,
  backWall: 215,
  counterTop: 206,
  counterFrom: 150,
  counterTo: 1160,
  // Its bar was rebuilt at sitting height; the stools moved a little when it
  // was, so these were measured again off the new picture.
  bar: [{ x: 153, y: 412 }, { x: 120, y: 514 }, { x: 86, y: 622 }],
  tableX: [330, 540, 750, 960],
  tableY: 505,
};

const WOOD_MID = {
  file: 'bg-shop-wood.webp',
  // Its counter is built lower than the other one's, so the stoves and the
  // ingredient bins come down with it. Measured off the picture again when
  // the room was repainted: the counter landed within two pixels of where
  // it was, but the bar was rebuilt much larger, and the stools with it.
  stationY: 327,
  binY: 255,
  workLine: 357,
  backWall: 268,
  counterTop: 259,
  counterFrom: 172,
  counterTo: 1125,
  // Three stools that a person can actually be told apart on. The old bar
  // ran them 92 apart down a wall drawn small; at 86 pixels a person that
  // was three customers in a heap. These are 112 and 145 apart.
  //
  // Each one is the middle of its own seat, found by picking the red of the
  // cushions out of the picture rather than by eye: the first was set 38
  // pixels high at first, which sat its customer on the wall behind the
  // stool.
  bar: [{ x: 178, y: 333 }, { x: 130, y: 445 }, { x: 72, y: 590 }],
  tableX: [330, 540, 750, 960],
  tableY: 505,
};

export const SHOP_LOOKS = {
  steel: {
    id: 'steel',
    label: 'Steel & Tile', labelKo: '스테인리스',
    blurb: 'Bright, new, easy to wipe down.', blurbKo: '밝고 깔끔한 신식 가게.',
    rooms: { mid: STEEL_MID },
  },
  wood: {
    id: 'wood',
    label: 'Warm Wood', labelKo: '원목',
    blurb: 'Sunlit boards and low stools.', blurbKo: '볕 드는 원목 바닥에 낮은 의자.',
    rooms: { mid: WOOD_MID },
  },
};

export const LOOK_IDS = ['wood', 'steel'];
export const DEFAULT_LOOK = 'wood';

export function shopLook(id) {
  return SHOP_LOOKS[id] || SHOP_LOOKS[DEFAULT_LOOK];
}

// The room for a look at a size. A size with no picture of its own falls back
// to the middle one, which is why the ten- and thirty-pyeong shops look like
// the twenty for now: the two pictures exist, the other four do not yet.
//
// To add one: put the picture in assets as bg-shop-<look>-<size>.webp, measure
// its counter, its stools and its floor the way the two above were measured,
// and add it to that look's rooms under its size. Nothing else changes — every
// coordinate the game uses comes through here.
export function shopRoom(lookId, sizeId) {
  const rooms = shopLook(lookId).rooms;
  return rooms[sizeId] || rooms[DEFAULT_SHOP_SIZE];
}

// How far back somebody on foot can stand at a given x. The counter is a solid
// thing, not a line painted on the floor: in front of it the floor stops at
// the work line, and anyone allowed past that line was drawn standing on the
// counter top with their legs behind its face. Off either end of it — the wall
// bar at one end, the door at the other — the floor runs back to the wall.
export function floorTop(room, x) {
  return x > room.counterFrom && x < room.counterTo ? room.workLine : room.backWall;
}
