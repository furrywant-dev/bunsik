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
//  menuEn      the strip of English name plates that is laid over the painted
//              wall board when the game is in English, and its place on the
//              1920x1080 picture. The plates are cut from a repaint of the
//              same room, so only the ten plates are in the file: the wall
//              between them stays transparent and the original shows through.
//              Korean draws nothing extra - the painting is already Korean.
//  counterTop  the surface the counter presents along the back wall
//  boardBottom the bottom of the painted menu board, which is as high up the
//              wall as the serving hatch may reach before it covers the names
//  binY        where a bin is drawn
//  stationY    where a stove cart stands, on the floor in front of the counter
//  workLine    the floor the cook stands on to work any of it
//  backWall    how far back the cook can stand where there is no counter:
//              the wall bar at one end of it, the doorway at the other
//  counterFrom, counterTo
//              where the painted counter begins and ends along the wall; the
//              cook is kept out of the box those make with the work line
//  bar         the middle of each stool cushion on the wall bar
// The steel shop at its three sizes, drawn to the same frame as the wooden
// one, so a player who repaints the place finds the counter, the stools and
// the floor where they left them.
const STEEL_SMALL = {
  file: 'bg-shop-steel-small.webp',
  menuEn: { file: 'menu-en-steel-small.webp', x: 323, y: 239, w: 1289, h: 102 },
  stationY: 447,
  binY: 377,
  workLine: 477,
  backWall: 488,
  counterTop: 382,
  boardBottom: 222,
  counterFrom: 183,
  counterTo: 1113,
  bar: [{ x: 152, y: 462 }, { x: 105, y: 533 }, { x: 56, y: 621 }],
};

const STEEL_MID = {
  file: 'bg-shop-steel-mid.webp',
  menuEn: { file: 'menu-en-steel-mid.webp', x: 338, y: 182, w: 1270, h: 101 },
  stationY: 325,
  binY: 254,
  workLine: 355,
  backWall: 388,
  counterTop: 259,
  boardBottom: 184,
  counterFrom: 183,
  counterTo: 1113,
  bar: [{ x: 125, y: 373 }, { x: 89, y: 478 }, { x: 42, y: 598 }],
};

const STEEL_LARGE = {
  file: 'bg-shop-steel-large.webp',
  menuEn: { file: 'menu-en-steel-large.webp', x: 357, y: 67, w: 1198, h: 104 },
  stationY: 237,
  binY: 160,
  workLine: 267,
  backWall: 303,
  counterTop: 165,
  boardBottom: 109,
  counterFrom: 183,
  counterTo: 1113,
  bar: [{ x: 130, y: 360 }, { x: 88, y: 470 }, { x: 46, y: 596 }],
};

// The wooden shop at its three sizes. One room drawn three times, with the
// counter moved up the wall to leave more floor: the ten-pyeong shop has 244
// pixels of floor in front of its counter, the twenty 365 and the thirty 456,
// which is the difference a player can actually see.
//
// Measured the same way in each picture: the counter's own top plank for the
// bins, where its cabinet meets the floor for the line the cook works from,
// and the red of each stool cushion for the bar. The counter itself is drawn
// in the same place along the wall in all three — it has to hold sixteen
// ingredient bins whatever the shop costs in rent.
const WOOD_SMALL = {
  file: 'bg-shop-wood-small.webp',
  menuEn: { file: 'menu-en-wood-small.webp', x: 323, y: 239, w: 1288, h: 104 },
  stationY: 446,
  binY: 372,
  workLine: 476,
  backWall: 487,
  counterTop: 377,
  boardBottom: 222,
  counterFrom: 183,
  counterTo: 1113,
  bar: [{ x: 151, y: 457 }, { x: 106, y: 528 }, { x: 56, y: 616 }],
};

const WOOD_MID = {
  file: 'bg-shop-wood-mid.webp',
  menuEn: { file: 'menu-en-wood-mid.webp', x: 339, y: 181, w: 1269, h: 104 },
  stationY: 325,
  binY: 251,
  workLine: 355,
  backWall: 388,
  counterTop: 256,
  boardBottom: 184,
  counterFrom: 183,
  counterTo: 1113,
  bar: [{ x: 124, y: 375 }, { x: 88, y: 478 }, { x: 41, y: 598 }],
};

const WOOD_LARGE = {
  file: 'bg-shop-wood-large.webp',
  menuEn: { file: 'menu-en-wood-large.webp', x: 357, y: 66, w: 1196, h: 105 },
  stationY: 234,
  binY: 158,
  workLine: 264,
  backWall: 300,
  counterTop: 163,
  boardBottom: 109,
  counterFrom: 183,
  counterTo: 1113,
  bar: [{ x: 129, y: 357 }, { x: 88, y: 468 }, { x: 46, y: 593 }],
};

export const SHOP_LOOKS = {
  steel: {
    id: 'steel',
    label: 'Steel & Tile', labelKo: '스테인리스',
    blurb: 'Bright, new, easy to wipe down.', blurbKo: '밝고 깔끔한 신식 가게.',
    furniture: 'steel',
    rooms: { small: STEEL_SMALL, mid: STEEL_MID, large: STEEL_LARGE },
  },
  wood: {
    id: 'wood',
    label: 'Warm Wood', labelKo: '원목',
    blurb: 'Sunlit boards and low stools.', blurbKo: '볕 드는 원목 바닥에 낮은 의자.',
    furniture: 'wood',
    rooms: { small: WOOD_SMALL, mid: WOOD_MID, large: WOOD_LARGE },
  },
};

export const LOOK_IDS = ['wood', 'steel'];
export const DEFAULT_LOOK = 'wood';

export function shopLook(id) {
  return SHOP_LOOKS[id] || SHOP_LOOKS[DEFAULT_LOOK];
}

// The room for a look at a size. A size with no picture of its own falls back
// to the middle one, so a look can be added with one picture and grow the
// other two later.
//
// To add one: put the picture in assets as bg-shop-<look>-<size>.webp, measure
// its counter, its stools and its floor the way the two above were measured,
// and add it to that look's rooms under its size. Nothing else changes — every
// coordinate the game uses comes through here.
// Which set of loose furniture a look wants. The tables and stools the shop
// puts on its floor belong to the look, not to the size: an orange plank table
// in a white-tiled room reads as a prop borrowed from another game. Art that
// has not been drawn yet falls back to the wooden set, which is why this
// returns a name rather than a sheet.
export function lookFurniture(id) {
  return shopLook(id).furniture || 'wood';
}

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
