// Fixed world layout. The world is 1280x720 and the camera never moves, so
// world coordinates and design coordinates are the same thing.

import { MENU, STATION_IDS, dishesAt } from '../data/menu.js';
import { shopRoom, lookFurniture, DEFAULT_LOOK } from '../data/looks.js';
import { DEFAULT_SHOP_SIZE } from '../data/shops.js';

export const WORLD_W = 1280;
export const WORLD_H = 720;

// Everything below stands on the floor, and the floor is a different depth in
// every room: 244 pixels in the ten-pyeong shop, 365 in the twenty, 456 in the
// thirty. The y written here is the one measured in the twenty-pyeong room,
// and useLook squeezes or stretches it into whichever room is open. Left
// fixed, the takeaway hatch would be behind the counter in the small shop and
// adrift in the middle of the floor in the large one.
const REF_WORK_LINE = 355;
// A floor this deep has room for two rows of tables. The twenty-pyeong room
// has 365 pixels of it and the thirty 456, so only the thirty qualifies.
const DEEP_FLOOR = 420;
function onFloor(y, room) {
  const r = (WORLD_H - room.workLine) / (WORLD_H - REF_WORK_LINE);
  return Math.round(WORLD_H - (WORLD_H - y) * r);
}

export const ENTRANCE = { x: 1215, y: 668 };
export const EXIT = { x: 1320, y: 700 };
// The takeaway hatch. It used to stand at x 1090 on the counter, which is
// where the drinks fridge now is: the hatch was drawn behind it and all the
// player could see of the word TAKEAWAY was the last three letters sticking
// out past the fridge door. It stands on the floor by the entrance instead,
// which is where somebody collecting a bag would actually wait.
export const TAKEAWAY = { x: 1186, y: 436 };
// Self-order screen. It stands on the floor beside the door, where a real one
// stands, so the queue forms as people come in instead of partway across the
// room. It used to sit further in and small enough to miss.
export const KIOSK = { x: 1150, y: 604 };
// Where a customer stands to use it: beside the screen, not on it. Standing on
// the spot the machine occupies hid the machine behind the person entirely.
export const KIOSK_STAND = { x: 1098, y: 640 };

// The card reader. Nobody queues at it — with one fitted people pay where
// they sit and walk out — so it lives on the end of the counter, where a card
// reader lives, and its height is whatever this room's counter is.
export const PAY_POINT = { x: 1098, y: 0 };

// The shop's own tables, three seats each. Placed against the painted shop:
// the wall bar takes the left edge, so the tables start clear of it. Rebuilt
// rather than replaced by useLook below, so everything holding a reference to
// the array keeps working when the room changes.
export const TABLES = [];

// The bar along the left wall: single seats, for people who came on their own.
// They run down the wall and lean in slightly as they go, following the
// perspective the shop is painted in.
// Filled in by useLook below, because where the stools stand is a fact about
// the picture on the wall rather than about the game.
export const BAR = { id: 'bar', seats: [] };

// The most seats any room has, which is what the occupancy book is sized
// against. Not the seats of the room you are in: a small shop opens fewer of
// them, and openTables and openBarSeats are what say which.
export const TOTAL_SEATS = 4 * 3 + 3;

// --- the kitchen ----------------------------------------------------------
//
// Worked out from the menu rather than written down, so adding a dish moves
// the counter along instead of landing a bin on top of another one. Each
// station keeps its own ingredients directly behind it: you pick up where you
// are about to cook, and a busy station is visibly a busy stretch of counter.

// Sixteen bins have to stand side by side on 928 pixels of counter, so the
// spacing is what it has to be rather than what looks roomiest: sixteen at the
// old 56 came to 960 before a single gap between stations, and the counter ran
// off the end of the painted wall.
const BIN_GAP = 52;
const STATION_MIN_W = 104;
const STATION_GAP = 14;

function layOutKitchen(room) {
  const groups = STATION_IDS.map((id) => {
    const dishes = dishesAt(id);
    return { id, dishes, width: Math.max(STATION_MIN_W, dishes.length * BIN_GAP) };
  });

  // Centred on the counter this room has actually painted on its wall, rather
  // than on one span for every room: the two rooms' counters do not start and
  // end in the same place, and the bins used to run off the end of one of them.
  const total = groups.reduce((w, g) => w + g.width, 0) + STATION_GAP * (groups.length - 1);
  let x = (room.counterFrom + room.counterTo) / 2 - total / 2;

  const stations = [];
  const bins = [];
  for (const g of groups) {
    const centre = x + g.width / 2;
    stations.push({ id: g.id, x: Math.round(centre), y: room.stationY });
    g.dishes.forEach((dishId, i) => {
      const offset = (i - (g.dishes.length - 1) / 2) * BIN_GAP;
      bins.push({
        ingredient: MENU[dishId].ingredient,
        dish: dishId,
        x: Math.round(centre + offset),
        y: room.binY,
      });
    });
    x += g.width + STATION_GAP;
  }
  return { stations, bins };
}

// Rebuilt rather than replaced, so everything that already holds a reference
// to it keeps working when the shop changes its look.
export const KITCHEN_LAYOUT = { stations: [], bins: [] };

// The room everything is currently laid out in. Kept here rather than looked
// up at each call site, so that nothing can draw one room's counter while the
// customers sit down in another's.
let ROOM = shopRoom(DEFAULT_LOOK, DEFAULT_SHOP_SIZE);

export function currentRoom() { return ROOM; }

// The counter is furniture, and anybody on the floor walks round it rather
// than over it.
//
// Pushed out along whichever edge is nearest, not simply dropped to the work
// line: coming at the counter from the end of the bar, a drop would teleport
// whoever it was most of the way down the room, where sliding along the end
// of the counter is what walking into it should feel like.
//
// This used to belong to the cook alone. Part-timers walked over the counter
// top like anyone would who had never been told not to, and worse, the corner
// they waited in between jobs was a fixed point from before the rooms had
// counters of their own: in a ten pyeong shop it is above the counter, so a
// part-timer with nothing to carry went and stood on the shelf.
export function keepOffCounter(who, room = ROOM) {
  if (who.y >= room.workLine) return;
  if (who.x <= room.counterFrom || who.x >= room.counterTo) return;
  const down = room.workLine - who.y;
  const left = who.x - room.counterFrom;
  const right = room.counterTo - who.x;
  if (down <= left && down <= right) who.y = room.workLine;
  else if (left < right) who.x = room.counterFrom;
  else who.x = room.counterTo;
}

// Where somebody with nothing to do waits: on the floor, out of the way of
// the stoves, in whichever room this is.
export function idleSpot(x) {
  return { x, y: Math.min(WORLD_H - 40, ROOM.workLine + 46) };
}

// The loose furniture this room wants. Kept beside the room so the renderer
// asks one place where it stands and what it is made of.
let FURNITURE = lookFurniture(DEFAULT_LOOK);

export function currentFurniture() { return FURNITURE; }

// People take the nearest free table to the door, not the far corner, so they
// stop crossing the whole shop and burning their own patience on the walk.
let TABLES_BY_DOOR = [];

export function useLook(lookId, sizeId) {
  const room = shopRoom(lookId, sizeId);
  ROOM = room;
  FURNITURE = lookFurniture(lookId);

  BAR.seats = room.bar.map((s) => ({ ...s }));

  // The wall bar takes the left edge, so the tables start clear of it, and the
  // door, the hatch and the kiosk take the right, so they stop short of it.
  //
  // A thirty-pyeong room has nearly twice the floor of a twenty, and four
  // tables strung across it in one line left the whole front of the shop
  // empty while the waiting was all done in one lane. With that much depth
  // they stand two by two instead, which is how the room would actually be
  // laid out and which puts a gangway between the kitchen and the near pair.
  const depth = WORLD_H - room.workLine;
  const rowY = (f) => Math.round(room.workLine + depth * f);
  const spots = depth >= DEEP_FLOOR
    ? [[400, 0.30], [780, 0.30], [400, 0.64], [780, 0.64]]
    : [[330, 0.41], [540, 0.41], [750, 0.41], [960, 0.41]];
  TABLES.length = 0;
  spots.forEach(([x, f], i) => {
    const tableY = rowY(f);
    TABLES.push({
      id: i,
      x,
      y: tableY,
      // Pushed out from the table with the furniture: three stools tucked
      // 54 pixels from the middle of a table now 99 wide sat half under it.
      seats: [
        { x: x - 72, y: tableY - 30 },
        { x: x + 72, y: tableY - 30 },
        { x,         y: tableY + 72 },
      ],
    });
  });
  TABLES_BY_DOOR = [...TABLES].sort(
    (a, b) => Math.hypot(a.x - ENTRANCE.x, a.y - ENTRANCE.y)
            - Math.hypot(b.x - ENTRANCE.x, b.y - ENTRANCE.y),
  );

  PAY_POINT.y = room.counterTop;
  ENTRANCE.y = onFloor(668, room);
  EXIT.y = onFloor(700, room);
  TAKEAWAY.y = onFloor(436, room);
  KIOSK.y = onFloor(604, room);
  KIOSK_STAND.y = onFloor(640, room);

  const built = layOutKitchen(room);
  KITCHEN_LAYOUT.stations = built.stations;
  KITCHEN_LAYOUT.bins = built.bins;
  return room;
}

useLook(DEFAULT_LOOK, DEFAULT_SHOP_SIZE);

// The tables currently open, nearest the door first.
export function openTables(tableCount = TABLES.length) {
  return TABLES_BY_DOOR.slice(0, tableCount);
}

export function openBarSeats(barCount = BAR.seats.length) {
  return BAR.seats.slice(0, barCount);
}

const fromDoor = (s) => Math.hypot(s.x - ENTRANCE.x, s.y - ENTRANCE.y);

// Finds somewhere for a party of `size` to sit.
//
// Somebody on their own takes whichever single seat is nearest the door,
// bar or table. The bar is along the far wall, so in practice it fills up
// once the tables are taken — which is what it is for: a shop with a bar
// turns fewer people away without giving up a table to a lone diner.
export function claimSeats(occupancy, size, tableCount = TABLES.length,
                           barCount = BAR.seats.length) {
  if (size === 1) {
    let best = null;
    const consider = (key, seat) => {
      if (occupancy.has(key)) return;
      const d = fromDoor(seat);
      if (!best || d < best.d) best = { key, d };
    };
    for (const t of openTables(tableCount)) {
      t.seats.forEach((seat, i) => consider(`${t.id}:${i}`, seat));
    }
    BAR.seats.slice(0, barCount).forEach((seat, i) => consider(`bar:${i}`, seat));
    if (best) return [best.key];
  }
  for (const table of openTables(tableCount)) {
    const free = table.seats
      .map((_, i) => `${table.id}:${i}`)
      .filter((key) => !occupancy.has(key));
    if (free.length >= size) {
      free.length = size;
      return free;
    }
  }
  return null;
}

export function seatPos(key) {
  const [t, i] = key.split(':');
  if (t === 'bar') return BAR.seats[Number(i)];
  return TABLES[Number(t)].seats[Number(i)];
}

// The bar's stools are painted into the shop, big and close to the camera;
// a table's chair is a small drawing the game puts down itself. Somebody
// sitting has to settle into whichever of the two it is.
export function seatKind(key) {
  return key.split(':')[0] === 'bar' ? 'bar' : 'table';
}
