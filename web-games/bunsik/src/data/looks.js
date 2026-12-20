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
//  menuSlots   the ten name plates on the painted board, left to right, each
//              as a box on the 1920x1080 picture. Measured off the picture
//              itself, plate by plate, from the tight box of its own dark
//              outline - the plates are in perspective and no two are the
//              same width. MENU_BOARD below says which dish each one is.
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
  menuSlots: [
    [329, 245, 463, 335], [468, 245, 591, 335],
    [595, 245, 719, 335], [722, 245, 844, 335],
    [848, 245, 970, 335], [973, 245, 1096, 335],
    [1098, 245, 1222, 335], [1225, 245, 1349, 335],
    [1353, 245, 1476, 335], [1479, 245, 1606, 335],
  ],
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
  menuSlots: [
    [344, 188, 468, 277], [473, 188, 593, 277],
    [597, 188, 719, 277], [726, 188, 845, 277],
    [849, 188, 970, 277], [974, 188, 1095, 277],
    [1098, 188, 1221, 277], [1225, 188, 1347, 277],
    [1350, 188, 1473, 277], [1478, 188, 1602, 277],
  ],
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
  menuSlots: [
    [363, 73, 476, 165], [482, 73, 592, 165],
    [599, 73, 711, 165], [717, 73, 829, 165],
    [836, 73, 948, 165], [960, 73, 1072, 165],
    [1079, 73, 1192, 165], [1199, 73, 1309, 165],
    [1317, 73, 1429, 165], [1437, 73, 1549, 165],
  ],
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
  menuSlots: [
    [329, 245, 462, 337], [468, 245, 591, 337],
    [595, 245, 719, 337], [722, 245, 844, 337],
    [847, 245, 970, 337], [973, 245, 1095, 337],
    [1098, 245, 1222, 337], [1224, 245, 1348, 337],
    [1352, 245, 1475, 337], [1479, 245, 1605, 337],
  ],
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
  menuSlots: [
    [345, 187, 466, 279], [472, 187, 594, 279],
    [596, 187, 720, 279], [722, 187, 845, 279],
    [848, 187, 970, 279], [973, 187, 1095, 279],
    [1097, 187, 1221, 279], [1223, 187, 1347, 279],
    [1350, 187, 1474, 279], [1477, 187, 1602, 279],
  ],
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
  menuSlots: [
    [363, 72, 474, 165], [482, 72, 592, 165],
    [599, 72, 710, 165], [717, 72, 828, 165],
    [835, 72, 947, 165], [958, 72, 1071, 165],
    [1078, 72, 1190, 165], [1197, 72, 1308, 165],
    [1315, 72, 1426, 165], [1434, 72, 1547, 165],
  ],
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

// What the ten painted plates say, left to right, and which dish each one is
// about. The same board in all six rooms, so this is a fact about the picture
// rather than about any one of them.
//
// The board is not the menu: it has ten plates and the shop sells sixteen
// things. Five rice dishes are nowhere on the wall, and the last plate says
// drinks rather than naming either of them, so it lights for whichever of the
// two is open. A plate for a dish the shop cannot sell today is covered over
// — see drawMenuLocks — and that covers a sold-out delivery as well as a dish
// nobody has bought yet, because both come out of the same `dishes` set.
export const MENU_BOARD = [
  'tteokbokki', 'sundae', 'odeng', 'twigim', 'ramen',
  'jjolmyeon', 'bibimbap', 'mandu', 'kimbap', ['cola', 'cider'],
];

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
