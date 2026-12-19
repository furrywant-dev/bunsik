// Fixed world layout. The world is 1280x720 and the camera never moves, so
// world coordinates and design coordinates are the same thing.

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

// --- the serving hatch ----------------------------------------------------
//
// The kitchen is behind the back wall and nobody in the room ever goes into
// it. What the room has is the window the kitchen hands food out through: a
// frame on the wall with a shelf along the bottom, and finished plates
// standing on that shelf waiting for somebody to carry them.
//
// There used to be sixteen ingredient bins and six stoves along this wall, and
// the shop was played by carrying a handful of something from one to the
// other. No restaurant is run that way. The cooking happens out of sight now
// and the room is about the floor: taking orders, carrying plates, taking the
// money.

// How much of the wall the hatch may take. The top stops clear of the painted
// menu board so the dish names stay readable, and the bottom dips onto the
// front of the counter, which is where a shelf handing food over would be.
const PASS_GAP = 10;
// A thirty-pyeong room is drawn with its back wall further off, so the strip of
// wall between the menu board and the counter is barely fifty pixels of it. A
// hatch sized to that strip is a letterbox nobody can read a plate on, so it
// comes down the front of the counter nearly to the floor the cook stands on,
// which is also where a shelf handing food over would be.
const PASS_DROP = 0.82;
// The drawing's own shape, from the sheet: 845 across by 414 down.
const PASS_RATIO = 414 / 845;
// How wide a serving hatch is.
//
// It used to be whatever the wall would take, which meant a ten pyeong shop —
// the one with the most bare wall between its menu board and its counter —
// had a hatch half the width of the room: a picture window onto a kitchen,
// with the head cook the size of a customer and three plates strung out along
// a ledge too long for them. A hatch is a hatch. It is the same hole in a
// ten pyeong shop and a thirty pyeong one, and what the room decides is how
// much wall there is around it, not how big it is.
//
// A hatch is as wide as two people leaning in to hand a plate through, and no
// wider. Two hundred pixels is about a head and a half of the art, which is
// what a real pass is: a hole you talk through, not a window you watch the
// kitchen from. The plates no longer have to fit inside it — the ledge they
// stand on is the counter, which runs the width of the room.
const PASS_WIDTH = 195;

// Where the hatch is, and where a plate stands on it. Rebuilt by useLook
// rather than replaced, so anything holding a reference keeps working.
export const PASS = {
  x: 0, y: 0, w: 0, h: 0,     // the whole frame; y is its top edge
  shelfY: 0,                  // the line a plate stands on
  ledge: 0,                   // how far plates may spread along the counter
  stand: { x: 0, y: 0 },      // the floor somebody works it from
};

// How many plates fit side by side on the shelf, and where each one stands.
// The shop's pass upgrade says how many it may hold; this says where they go.
// A plate is about forty-five across, so this is a plate and a finger's worth
// of air. Spacing the slots rather than dividing the ledge between them means
// a pass upgraded to hold six does not hold six plates on top of each other.
const PLATE_PITCH = 58;

export function shelfSpot(i, of) {
  if (of <= 1) return { x: PASS.x, y: PASS.shelfY };
  // Bounded by the counter, not by the hatch. Plates stand on the front of the
  // counter, so a sixth plate sits along the counter beside the hatch rather
  // than on top of the fifth — which is where the plates go in a real shop
  // once the pass itself is full.
  const span = Math.min(PASS.ledge, PLATE_PITCH * (of - 1));
  const step = span / (of - 1);
  return { x: PASS.x - span / 2 + i * step, y: PASS.shelfY };
}

// --- the self-serve bar ---------------------------------------------------
//
// It stands on the counter at the far end from the door, which is where a
// real one stands: people get up for water on their way back from nowhere,
// and anything by the door is in the way of everybody coming in.
//
// Written as a fraction of the counter rather than as an x, because the
// counter is the same run of wood in every room and the hatch is in the
// middle of it; a third of the way along leaves the plates the whole middle
// and keeps the unit clear of the left-hand corner.
const SELF_BAR_ALONG = 0.17;
const SELF_BAR_W = 128;

export const SELF_BAR = {
  x: 0, y: 0, w: SELF_BAR_W,   // y is the line its feet stand on, on the counter
  stand: { x: 0, y: 0 },       // the floor somebody refills it from
};

// How close somebody has to stand to refill it. Smaller than the pass's: the
// hatch is a destination and this is a thing on a counter you step up to.
export const SELF_BAR_REACH = 78;

export function atSelfBar(x, y) {
  return Math.abs(x - SELF_BAR.stand.x) <= SELF_BAR_REACH
    && Math.abs(y - SELF_BAR.stand.y) <= SELF_BAR_REACH;
}

function layOutSelfBar(room) {
  SELF_BAR.x = Math.round(
    room.counterFrom + (room.counterTo - room.counterFrom) * SELF_BAR_ALONG,
  );
  // Its feet stand on the counter top, at the back of it against the wall,
  // which is where an urn stands. The plates are a different line: they are
  // set down on the front edge, where a hand coming out of the hatch can
  // reach and a customer walking past can see what is theirs.
  SELF_BAR.y = room.counterTop + 18;
  SELF_BAR.stand.x = SELF_BAR.x;
  SELF_BAR.stand.y = room.workLine;
}

// How close somebody has to stand to take a plate off the shelf.
export const PASS_REACH = 96;

export function atPass(x, y) {
  return Math.abs(x - PASS.stand.x) <= PASS_REACH
    && Math.abs(y - PASS.stand.y) <= PASS_REACH;
}

function layOutPass(room) {
  // The shelf is the fixed point: it sits on the front of the counter, where
  // a hand reaching out of a kitchen would put a plate down, and the hatch is
  // hung above it. A narrow room simply gets more wall over the top.
  const bottom = Math.round(room.counterTop + (room.workLine - room.counterTop) * PASS_DROP);
  const headroom = bottom - (room.boardBottom + PASS_GAP);
  PASS.w = Math.round(Math.min(PASS_WIDTH, headroom / PASS_RATIO));
  PASS.h = Math.round(PASS.w * PASS_RATIO);
  PASS.x = Math.round((room.counterFrom + room.counterTo) / 2);
  PASS.y = bottom - PASS.h;
  PASS.shelfY = bottom;
  // The counter it stands on, less a plate's width at each end so nothing
  // hangs off the corner.
  PASS.ledge = Math.max(PASS.w, (room.counterTo - room.counterFrom) - 120);
  PASS.stand.x = PASS.x;
  PASS.stand.y = room.workLine;
}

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

  layOutPass(room);
  layOutSelfBar(room);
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
