// The shop itself: floor, kitchen line, tables, counters.
//
// Every piece is drawn from the art when the art has loaded and from shapes
// when it has not, so the shop is playable from the first frame and never
// half-drawn.

import { fillRound, circle, groundShadow, text, textWidth, meter } from './draw.js';
import {
  TABLES, BAR, TAKEAWAY, ENTRANCE, WORLD_W, WORLD_H, openTables, openBarSeats,
  currentFurniture, PASS, DOOR, SELF_BAR, shelfSpot,
} from '../sim/layout.js';
import { SELF_BAR_LOW } from '../sim/selfbar.js';
import { MENU } from '../data/menu.js';
import {
  FULL_SHOP, handState, SET_DOWN, SET_RELEASE, CHEF_HOLD, COAST,
} from '../sim/kitchen.js';
import { drawDish } from './character.js';
import { ready, drawSprite, drawBackground, drawThroughPass, drawMenuLocks } from './atlas.js';
import {
  PROPS, FOOD, BINS, PASS_ART, PROPS_SHEET, PASS_HAND, PASS_HAND_SCALE, CHEF_FACE,
} from '../data/sprites.js';
import { say } from '../i18n.js';

// Draws a prop by name. Returns false if that drawing is not available, so
// the caller can fall back to shapes. Ingredient bins are looked up too: most
// are on a sheet of their own, but the first two were drawn onto the food
// sheet, beside the food they hold.
function prop(ctx, key, x, y, scale = 1, opts = {}) {
  const art = PROPS[key] || BINS[key] || FOOD[key];
  if (!art || !ready(art.sheet)) return false;
  return drawSprite(ctx, art.sheet, art.frame, x, y, art.scale * scale, opts);
}

// The same prop in whatever the room is furnished with. A look asks for its
// own tables and stools by name — table_steel, stool_steel — and gets the
// wooden ones until that art exists, rather than dropping to flat shapes.
function lookProp(key) {
  const made = currentFurniture();
  if (made === 'wood') return key;
  const alt = `${key}_${made}`;
  const art = PROPS[alt];
  return art && ready(art.sheet) ? alt : key;
}

// A kiosk is bought and paid for, so it has to be standing there. Before
// this the shop took the money and put nothing in the room: people queued at
// a patch of empty floor.
export function drawKiosk(ctx, kind, x, y) {
  groundShadow(ctx, x, y + 2, 26, 9);
  // Drawn at full size. At 0.62 it came up to a customer's waist and read as
  // a bin, which is a poor look for the shop's most expensive purchase.
  if (prop(ctx, kind, x, y + 2)) return;
  fillRound(ctx, x - 22, y - 98, 44, 98, 8, '#59646f');
  fillRound(ctx, x - 17, y - 88, 34, 44, 5, '#8fd0ff');
}

// The way behind the counter: a break in it, cut through the cabinet fronts
// and the counter top, with the passage to the kitchen behind. The way in
// used to be the serving hatch, which is a hole with plates in it and reads
// as nothing of the sort; a gap you can walk through is a gap you can walk
// through, and it is drawn as one rather than left as a patch of painted
// counter somebody is expected to guess at.
function drawKitchenDoorway(ctx, room) {
  const w = DOOR.w;
  const x = DOOR.x - w / 2;
  const bottom = room.workLine - 4;
  // Up past the counter top, so the top edge is cut too: a gap that stops at
  // the counter line reads as a cupboard, not as a way through.
  const top = room.counterTop - 16;
  const h = bottom - top;
  // The dark of the passage, lit from the floor so it does not read flat.
  ctx.fillStyle = '#2a1d16';
  ctx.fillRect(x, top, w, h);
  ctx.save();
  const lit = ctx.createLinearGradient(0, top, 0, bottom);
  lit.addColorStop(0, 'rgba(255,196,110,0)');
  lit.addColorStop(0.72, 'rgba(255,196,110,.10)');
  lit.addColorStop(1, 'rgba(255,196,110,.34)');
  ctx.fillStyle = lit;
  ctx.fillRect(x, top, w, h);
  ctx.restore();
  // The cut ends of the counter, left and right, and the worn lip of the
  // threshold: the three edges that say this is a gap and not a painting.
  ctx.fillStyle = '#b98a5c';
  ctx.fillRect(x - 4, top, 4, h);
  ctx.fillRect(x + w, top, 4, h);
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.fillRect(x, top, w, 6);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x - 4, bottom, w + 8, 4);
}

export function drawFloor(ctx, room, d) {
  if (drawBackground(ctx, WORLD_W, WORLD_H, room)) {
    // Straight after the room and its names, while the wall is still the only
    // thing on the canvas: the plates the shop cannot sell today go dark.
    drawMenuLocks(ctx, WORLD_W, WORLD_H, room, d && d.dishes);
    drawKitchenDoorway(ctx, room);
    return;
  }

  // wall
  ctx.fillStyle = '#f0e2d0';
  ctx.fillRect(0, 0, WORLD_W, 170);
  ctx.fillStyle = '#e2cdb4';
  for (let x = 0; x < WORLD_W; x += 64) ctx.fillRect(x, 0, 2, 170);
  for (let y = 0; y < 170; y += 48) ctx.fillRect(0, y, WORLD_W, 2);
  ctx.fillStyle = '#c0442f';
  ctx.fillRect(0, 150, WORLD_W, 22);

  // floor
  ctx.fillStyle = '#e8ddcb';
  ctx.fillRect(0, 172, WORLD_W, WORLD_H - 172);
  ctx.fillStyle = 'rgba(160,140,115,.22)';
  for (let y = 172; y < WORLD_H; y += 56) ctx.fillRect(0, y, WORLD_W, 2);
  for (let x = 0; x < WORLD_W; x += 56) ctx.fillRect(x, 172, 2, WORLD_H - 172);

  // entrance mat
  fillRound(ctx, ENTRANCE.x - 70, ENTRANCE.y - 34, 150, 70, 10, 'rgba(192,68,47,.18)');
}

// A ring drawn round something the shop has only just gained, so the one new
// thing on the pass is the thing the eye lands on.
function spotlight(ctx, x, y, w, h, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  ctx.save();
  ctx.strokeStyle = `rgba(255,209,102,${0.55 + pulse * 0.4})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(x - w / 2, y - h, w, h);
  ctx.restore();
}

// The hole in the hatch, in world pixels: everything that happens behind the
// pass is placed against this rather than against the frame, because the frame
// is mostly wood and the hole is the only part the room can see through.
function opening() {
  const art = PASS_ART[currentFurniture()] || PASS_ART.wood;
  const [, , fw] = art.frame;
  const [ox, oy, ow, oh] = art.opening;
  const k = PASS.w / fw;
  return {
    art, k,
    x: PASS.x - PASS.w / 2 + ox * k,
    y: PASS.y + oy * k,
    w: ow * k,
    h: oh * k,
  };
}

// The cloth over the top of the hatch, and the words on the wall above it.
//
// Every real pass has both. Photographs of a dozen Korean shops all show the
// same two things and neither of them is the hole: "음식 나오는 곳" painted on
// the wall over it, and a noren hung across the top so the room sees the
// counter and the hands and not the kitchen. The hole itself is the part
// nobody bothers to make interesting.
//
// The words go on the cloth, which is where a shop puts them: the noren is
// the sign. It hangs inside the opening, not over the frame — hung over the
// frame it has more room for the words and it also swallows the hatch, and a
// black band on a wall with no woodwork round it is not a hatch at all.
//
// It stops a fifth of the way down the hole, and that is not an aesthetic
// choice. A full-length one would be right and would also hide the head cook,
// who is the kitchen's only way of telling the room its shelf is full, so it
// is cut to the length that leaves him looking out from under it — his head
// comes up to exactly the hem, which is why NOREN_DROP and the 0.95 in
// drawChef are one number in two places and have to move together.
//
// It used to be a third, with the words printed on it, back when the hole was
// ninety-six pixels tall. The letterbox hole is forty-six, and a third of
// that is a black band across half the kitchen with the cook's forehead gone.
// The words moved to a sign on the lintel above, where they have the whole
// width of the frame and take nothing from the hole.
const NOREN_DROP = 0.2;
const NOREN = {
  wood: { cloth: '#2b1d14', hem: '#120c08', band: '#c6a35e', ink: '#f3e4c8' },
  steel: { cloth: '#171b21', hem: '#0a0d10', band: '#8e9aa6', ink: '#e8eef4' },
};
const NOREN_PANELS = 5;

// Where the cloth hangs: from the top of the frame down to a third of the way
// into the hole.
function norenBox(o) {
  return { x: o.x, y: o.y, w: o.w, h: o.h * NOREN_DROP };
}

// The words, on a board screwed to the lintel over the hole. On the cloth
// they cost the kitchen a third of its hole; up here they cost it nothing and
// have the whole width of the frame to be read across.
function drawPassSign(ctx, o) {
  const top = PASS.y + 2;
  const h = Math.max(9, Math.round(o.y - PASS.y - 3));
  if (h < 9) return;
  const w = PASS.w - 16;
  const x = PASS.x - w / 2;
  const skin = NOREN[currentFurniture()] || NOREN.wood;
  fillRound(ctx, x, top, w, h, 3, skin.cloth);
  const str = say('shop.passSign');
  let size = Math.max(7, Math.round(h * 0.74));
  while (size > 6 && textWidth(ctx, str, size, 800) > w * 0.92) size -= 1;
  text(ctx, str, PASS.x, top + h / 2 + 0.5, {
    size, color: skin.ink, align: 'center', baseline: 'middle', weight: 800,
  });
}

function drawNoren(ctx, o) {
  const skin = NOREN[currentFurniture()] || NOREN.wood;
  const b = norenBox(o);
  if (b.h < 8) return;
  const rod = Math.max(2, Math.round(b.h * 0.12));
  const hem = Math.max(1, Math.round(b.h * 0.1));
  ctx.save();
  ctx.beginPath();
  ctx.rect(o.x, o.y, o.w, o.h);
  ctx.clip();
  ctx.fillStyle = skin.cloth;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  // The rail it hangs from, and the weighted hem that keeps it hanging.
  ctx.fillStyle = skin.band;
  ctx.fillRect(b.x, b.y, b.w, rod);
  ctx.fillStyle = skin.hem;
  ctx.fillRect(b.x, b.y + b.h - hem, b.w, hem);
  // It is not one sheet: it is panels, slit from the hem up, which is how a
  // hand gets through one without taking it down.
  ctx.strokeStyle = 'rgba(0,0,0,.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < NOREN_PANELS; i++) {
    const x = Math.round(b.x + (b.w * i) / NOREN_PANELS) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, b.y + rod + (b.h - rod) * 0.5);
    ctx.lineTo(x, b.y + b.h);
    ctx.stroke();
  }
  ctx.restore();
}

// The order board over the hatch.
//
// Real ones call a number; this one counts. The player has no way of seeing
// the kitchen from the floor, and the kitchen is where three quarters of all
// the waiting in this shop happens — so the one thing worth putting on a
// board is how much it is behind: what has been asked for and is not out
// yet, on the heat and waiting for a hob alike.
//
// That is the number the two decisions turn on. A board at nothing means the
// kitchen is idle and the floor is what is slow. A board that climbs means
// going back there and leaning on somebody, or hiring whoever is missing.
// Wide enough for the longest word on it at the smallest size the portal
// allows. It used to be eighty-six, which fitted COOKING at the size the
// board was drawn in and no longer does: no writing may come out under eleven
// real pixels in the smallest frame served, and at that floor the word is
// eighty-four on its own. The board gives it the room rather than the word
// being cut to COOKI, which is what the board was doing.
const BOARD = { w: 122, h: 19, gap: 7 };
const BOARD_LIT = ['#4a1f16', '#ff8a4c', '#ff4d3d'];   // nothing, a few, buried
const BOARD_BUSY = 3;
const READY_LIT = ['#1d3326', '#6fe09a', '#ffd166'];   // none, some, no room left
// A strip along the bottom of the board, draining, for as long as the kitchen
// is still running on whatever was said to it. Without it the one thing a
// trip through the hatch buys is invisible from the floor, and a player has
// no way of learning when the next one is worth taking.
// The board stops here, short of the till and the takeaway counter.
const BOARD_KEEP_RIGHT = 1060;
const COAST_BAR = 3;
const COAST_LIT = '#5fe08a';

function boardRow(ctx, x, top, label, n, colour) {
  text(ctx, label, x + 6, top + BOARD.h / 2, {
    size: 8, color: '#7d8894', align: 'left', baseline: 'middle', weight: 700,
  });
  text(ctx, n, x + BOARD.w - 7, top + BOARD.h / 2 + 1, {
    size: 13, color: colour, align: 'right', baseline: 'middle', weight: 800,
  });
}

// Two numbers, because they are two different problems with the same look
// from the floor: a queue that will not move. COOKING climbing means the
// kitchen is behind and the answer is back there. READY sitting still means
// the food is already out and nobody has fetched it, and the answer is here.
// Told as one number, the player cannot tell which shop he is running.
// Where the two counts sit, so whatever else is on screen can be told to keep
// out of the way of them rather than be drawn over.
export function passBoardRect() {
  return {
    x: Math.round(Math.min(PASS.sillTo + 10, BOARD_KEEP_RIGHT - BOARD.w)),
    y: Math.round(PASS.shelfY + 14),
    w: BOARD.w,
    h: BOARD.h * 2,
  };
}

export function drawPassBoard(ctx, kitchen, d, alpha = 1) {
  const behind = kitchen.orders.length + kitchen.hobs.length;
  const up = kitchen.shelf.length;
  const cap = d && d.outputCap ? d.outputCap : up;
  const full = up >= cap;
  const H = BOARD.h * 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  // Propped on the counter just past the end of the sill. It has been over the
  // hatch, where it blacked out a painted dish name, and level with it, where
  // in a thirty pyeong room the plates stood in front of it. Down here it is
  // beside the plates it counts and in the clear in all six shops.
  const top = Math.round(PASS.shelfY + 14);
  const x = Math.round(Math.min(PASS.sillTo + 10, BOARD_KEEP_RIGHT - BOARD.w));
  fillRound(ctx, x, top, BOARD.w, H, 4, '#15181d');
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, top + 0.5, BOARD.w - 1, H - 1);
  ctx.fillStyle = 'rgba(255,255,255,.10)';
  ctx.fillRect(x + 5, top + BOARD.h, BOARD.w - 10, 1);
  ctx.restore();
  const hot = behind === 0 ? 0 : (behind < BOARD_BUSY ? 1 : 2);
  boardRow(ctx, x, top, say('shop.cooking'), String(behind), BOARD_LIT[hot]);
  if (full) {
    // The word takes the whole row. Set beside the label it ran off the end
    // of the board: 'FULL' is four letters where a count is one.
    text(ctx, say('shop.full'), x + BOARD.w / 2, top + BOARD.h * 1.5 + 1, {
      size: 12, color: READY_LIT[2], align: 'center', baseline: 'middle', weight: 800,
    });
  } else {
    boardRow(ctx, x, top + BOARD.h, say('shop.ready'), String(up),
      READY_LIT[up ? 1 : 0]);
  }
  if (kitchen.coast > 0) {
    const left = Math.max(0, Math.min(1, kitchen.coast / COAST));
    ctx.fillStyle = COAST_LIT;
    ctx.fillRect(x + 2, top + H - COAST_BAR - 2, (BOARD.w - 4) * left, COAST_BAR);
  }
  ctx.restore();
}

// The head cook, leaning into the hatch from behind his own counter. He is
// drawn into the hole and clipped to it, so he rises out of the kitchen rather
// than appearing on the wall.
//
// He is the only way the kitchen has of answering back. A shelf nobody has
// cleared is the shop's real problem and the numbers say nothing about it, so
// the face says it instead.
function drawChef(ctx, kitchen, o) {
  const chef = kitchen.chef;
  if (!chef || chef.hold <= 0) return;
  const face = CHEF_FACE[chef.mood] || CHEF_FACE.calm;
  // Up over about a fifth of a second at each end, held in between.
  const p = Math.min(1, (CHEF_HOLD - chef.hold) / 0.22, chef.hold / 0.22);
  const h = o.h * 0.72;
  const scale = h / face.frame[3];
  // Low enough that the noren clears his face, and as tall as that leaves
  // room for: in a letterbox hole a cook drawn at half its height is a thumb
  // print, and he is the kitchen's only way of telling the room anything.
  const foot = o.y + o.h * 0.95 + h * (1 - p);
  ctx.save();
  ctx.beginPath();
  ctx.rect(o.x, o.y, o.w, o.h);
  ctx.clip();
  drawSprite(ctx, face.sheet, face.frame, o.x + o.w * 0.3, foot, scale, { anchor: 'feet' });
  ctx.restore();
}

// The arm coming through to set a plate down.
//
// The plate is held still and the arm changes under it, which is why each
// drawing carries where its own plate is: reaching in, setting down, and the
// empty hand going back. The arm is scaled to the plate rather than to the
// hatch, so what it is carrying is the size of what is already standing there.
// The arm is only as long as the plate it was drawn carrying, and a ten
// pyeong hatch is deeper than that, so the sleeve would stop in mid air over
// the counter. The top sliver of it is a flat band of white with the outline
// down either side; stretched up to the top of the hole and clipped there, it
// gives the arm a sleeve as long as the hatch happens to be, and an end made
// by the frame rather than by nothing.
// Rows eight to eighteen, not rows nought to ten: the first few rows of the
// drawing are its anti-aliased edge and stretching those gives a sleeve you
// can see the kitchen through.
const SLEEVE_FROM = 8;
const SLEEVE_TO = 18;

function sleeveUp(ctx, art, s, cx, top, o, alpha = 1) {
  const fh = art.frame[3];
  const foot = top + SLEEVE_TO * s;
  if (foot <= o.y) return;
  const band = [SLEEVE_FROM / fh, SLEEVE_TO / fh];
  const steps = 6;
  const step = (foot - o.y) / steps;
  ctx.save();
  ctx.beginPath();
  ctx.rect(o.x, o.y, o.w, o.h);
  ctx.clip();
  // Drawn in slices from the cuff upwards, each one fainter than the last, so
  // the sleeve goes back into the dark of the kitchen instead of ending at a
  // line or standing there as a pale column of nothing.
  for (let i = 0; i < steps; i++) {
    const fade = 1 - i / steps;
    drawSprite(ctx, art.sheet, art.frame, cx, foot - i * step, s, {
      anchor: 'feet', band, bandH: step + 1, alpha: alpha * fade * fade,
    });
  }
  ctx.restore();
}

function reach(ctx, art, s, left, top, o, alpha) {
  const [, , fw, fh] = art.frame;
  const cx = left + (fw * s) / 2;
  sleeveUp(ctx, art, s, cx, top, o, alpha);
  drawSprite(ctx, art.sheet, art.frame, cx, top + fh * s, s, { anchor: 'feet', alpha });
}

function drawHand(ctx, kitchen, cap, o) {
  const h = handState(kitchen);
  if (!h) return;
  const s = PASS_HAND_SCALE;
  const spot = shelfSpot(h.slot, cap);
  const rest = spot.y - 4;

  if (h.holding) {
    const p = h.t / SET_RELEASE;
    const ease = 1 - (1 - p) * (1 - p);
    const art = PASS_HAND[p < 0.58 ? 0 : 1];
    const plateY = rest - 34 * (1 - ease);
    reach(ctx, art, s, spot.x - art.plate[0] * s, plateY - art.plate[1] * s, o);
    // The food on it. The arm was drawn carrying a bare plate, and the arm's
    // scale was set so that plate comes out the size of a plate on the shelf,
    // which means the dish sits straight on top of it. Without this the
    // kitchen hands out an empty plate and the food appears once it lets go.
    drawDish(ctx, spot.x, plateY, MENU[h.dish], 0.95);
    return;
  }
  // Let go. The empty hand lifts away and fades as it goes.
  const q = (h.t - SET_RELEASE) / (SET_DOWN - SET_RELEASE);
  const art = PASS_HAND[2];
  const left = spot.x - art.entry * s + PASS_HAND[1].entry * s;
  const top = rest - PASS_HAND[1].plate[1] * s - 44 * q;
  reach(ctx, art, s, left, top, o, 1 - q);
}

// The hatch: the kitchen seen through the opening, whoever is looking out of
// it, the frame around it, and the plates standing on its shelf. All of it is
// drawn before anybody in the room, because the hatch is set in the back wall
// and the floor somebody works it from is nearer the camera: a cook who walks
// up to collect stands in front of the shelf, not behind it.
// The stainless lip the plates stand on, running on into the counter either
// side of the hole. Drawn before the frame, so the frame's own steel ledge
// lands on top of it and the two read as one piece of metal.
const SILL = {
  wood: {
    top: '#eef2f5', face: '#aeb8c0', lip: '#7d8891', line: '#5d666e', cast: '#8d7250',
  },
  steel: {
    top: '#f2f7fa', face: '#b4bfc7', lip: '#86919a', line: '#656f77', cast: '#8d969c',
  },
};
// The stainless shelf bolted along the bottom of the hatch, which the plates
// stand on. It has to read as a separate shelf and not as a pale streak on the
// counter, so it gets a lit top lip, a shaded face and a shadow cast down onto
// the counter top under it: without the shadow the eye puts the plates on the
// counter and the hatch floats above them.
function drawSill(ctx) {
  const skin = SILL[currentFurniture()] || SILL.wood;
  const from = PASS.sillFrom;
  const w = PASS.sillTo - from;
  if (w <= 0) return;
  const h = PASS.sillH;
  const y = PASS.shelfY - h;
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = skin.cast;
  ctx.fillRect(from + 3, PASS.shelfY, w - 6, 5);
  ctx.restore();
  ctx.fillStyle = skin.face;
  ctx.fillRect(from, y, w, h);
  ctx.fillStyle = skin.top;
  ctx.fillRect(from, y, w, 3);
  ctx.fillStyle = skin.lip;
  ctx.fillRect(from, y + h - 3, w, 3);
  ctx.fillStyle = skin.line;
  ctx.fillRect(from, PASS.shelfY - 1, w, 1);
  // Rounded-off ends, so the shelf stops rather than running out of paint.
  ctx.fillStyle = skin.lip;
  ctx.fillRect(from, y, 2, h);
  ctx.fillRect(PASS.sillTo - 2, y, 2, h);
}

export function drawPass(ctx, kitchen, d = FULL_SHOP) {
  const o = opening();
  drawSill(ctx);
  if (!drawThroughPass(ctx, d.size?.id || 'mid', o.x, o.y, o.w, o.h)) {
    ctx.fillStyle = '#2a2320';
    ctx.fillRect(o.x, o.y, o.w, o.h);
  }
  drawChef(ctx, kitchen, o);
  if (!drawSprite(ctx, o.art.sheet, o.art.frame, PASS.x, PASS.shelfY, o.k, { anchor: 'feet' })) {
    fillRound(ctx, PASS.x - PASS.w / 2, PASS.y, PASS.w, PASS.h, 10, 'rgba(60,48,40,.9)');
  }
  // After the frame: a noren hangs on the room's side of the opening, in front
  // of the lamps the hatch has inside it.
  drawNoren(ctx, o);
  drawPassSign(ctx, o);

  // What is ready, standing on the shelf. The kitchen holds a finished plate
  // on the heat until there is room here, so a full shelf is the shop telling
  // you the floor is what is slow, not the kitchen.
  //
  // The newest plate is skipped while the hand is still holding it: the arm is
  // carrying one of its own, and two plates in one place is the artefact that
  // gives the whole thing away.
  const held = handState(kitchen);
  // Laid out for the plates that are actually there, not for the shelf the
  // shop has paid for. Spaced by capacity, a single plate stood at the far
  // left of an empty sill, which looks like a dropped plate and is a long
  // walk for one bowl.
  const cap = kitchen.shelf.length;
  kitchen.shelf.forEach((plate, i) => {
    if (held && held.holding && held.slot === i) return;
    const at = shelfSpot(i, cap);
    drawDish(ctx, at.x, at.y - 4, MENU[plate.dish], 0.95);
    // A plate that came off the heat with somebody being hurried over it.
    // Marked, because being handed one and finding out at the table that the
    // table minded would be a rule the shop never told you.
    if (plate.rushed) {
      text(ctx, say('kitchen.rushed'), at.x, at.y + 16, {
        size: 10, color: '#ff8f6b', stroke: 'rgba(0,0,0,.6)', align: 'center', weight: 800,
      });
    }
  });
  drawHand(ctx, kitchen, cap, o);
}

// What the hatch has to say, which belongs over whoever is standing at it.
export function drawPassFront(ctx, kitchen, d = FULL_SHOP, focus = null, t = 0) {
  // Both of these go under the shelf rather than over the hatch: in a thirty
  // pyeong room the top of the hatch is up among the painted dish names, and a
  // word dropped there lands on top of one of them.

  // A dish the shop only bought last night, pointed at until it is used.
  if (focus && focus.dish && kitchen.shelf.some((pl) => pl.dish === focus.dish)) {
    spotlight(ctx, PASS.x, PASS.shelfY + 6, PASS.w * 0.8, PASS.h * 0.5, t);
    text(ctx, say('shop.newDish'), PASS.x, PASS.shelfY + 50, {
      size: 12, color: '#8c5a12', stroke: '#fff6e2', align: 'center', weight: 800,
    });
  }
}

// The self-serve bar: a water urn, a stack of cups and two trays of banchan,
// standing on the counter at the quiet end.
//
// There is no gauge on it and no number. What it has left is drawn as what it
// has left — the water line in the urn drops, the radish and the kimchi go
// down in their trays — because that is how anyone reads a real one from
// across a room, and because a shop with a lit board over the hatch does not
// want a second lit board on the same wall.
// Short, because the strip of wall between the painted menu board and the
// counter is only seventy pixels of it in a thirty pyeong room, and a unit
// sized to the twenty pyeong shop stands up through the dish names.
export const SELF_BAR_H = 58;
const SELF_BAR_SKIN = {
  wood: { body: '#a9703f', top: '#c9924f', ink: '#fbf0dc' },
  steel: { body: '#79838d', top: '#a7b2bb', ink: '#f0f5f9' },
};
const URN = { w: 36, h: 38 };
const TRAY = { w: 22, h: 13 };
// What is in the trays. Pickled radish and kimchi, which is what is in them.
const BANCHAN = ['#f2dc8a', '#cf4733'];
const PLINTH = 13;

export function drawSelfBar(ctx, d = FULL_SHOP, bar = null) {
  if (!d.selfbar) return;
  const level = bar ? Math.max(0, Math.min(1, bar.level)) : 1;
  const skin = SELF_BAR_SKIN[currentFurniture()] || SELF_BAR_SKIN.wood;
  const left = SELF_BAR.x - SELF_BAR.w / 2;
  const base = SELF_BAR.y;
  const deck = base - PLINTH;

  // The stand it all sits on, with what it is written across the front of it.
  // The words go here and not on the wall over it: in a thirty pyeong room
  // the wall over it is the menu board.
  fillRound(ctx, left, deck, SELF_BAR.w, PLINTH, 3, skin.body);
  fillRound(ctx, left, deck, SELF_BAR.w, 4, 2, skin.top);
  text(ctx, say('shop.selfbar'), SELF_BAR.x, deck + PLINTH / 2 + 2, {
    size: 9, color: skin.ink, align: 'center', baseline: 'middle', weight: 800,
  });

  // The urn, with the water showing through the gauge glass down its side.
  const ux = left + 5;
  const uy = deck - URN.h;
  fillRound(ctx, ux, uy, URN.w, URN.h, 4, '#c9d2d8');
  fillRound(ctx, ux, uy, URN.w, 8, 3, '#8d99a3');
  const glassH = URN.h - 16;
  ctx.fillStyle = '#39434b';
  ctx.fillRect(ux + URN.w - 10, uy + 11, 5, glassH);
  ctx.fillStyle = '#5fc1e8';
  ctx.fillRect(ux + URN.w - 10, uy + 11 + glassH * (1 - level), 5, glassH * level);
  // The tap, and the little grate the drips go into.
  ctx.fillStyle = '#5c6670';
  ctx.fillRect(ux + 7, uy + URN.h - 15, 4, 8);
  ctx.fillRect(ux + 4, uy + URN.h - 5, 11, 2);

  // Cups, upside down in a stack beside it. The stack shrinks with everything
  // else, because the cups run out the same way the water does.
  const cups = Math.max(1, Math.round(1 + level * 3));
  for (let i = 0; i < cups; i++) {
    // Each rim a shade off the one under it, or four cups read as one.
    fillRound(ctx, ux + URN.w + 4, deck - 5 - i * 6, 13, 6, 2,
      i % 2 ? '#d6cdbd' : '#f4efe6');
  }

  // The trays, each holding what it holds down to the level.
  const ty = deck - TRAY.h;
  BANCHAN.forEach((colour, i) => {
    const tx = left + SELF_BAR.w - 6 - (BANCHAN.length - i) * (TRAY.w + 4);
    fillRound(ctx, tx, ty, TRAY.w, TRAY.h, 3, '#e8e2d8');
    const fill = (TRAY.h - 4) * level;
    if (fill >= 1) {
      fillRound(ctx, tx + 2, ty + TRAY.h - 2 - fill, TRAY.w - 4, fill, 2, colour);
    }
  });

  if (level < SELF_BAR_LOW) {
    text(ctx, say('shop.selfbarLow'), SELF_BAR.x, base + 18, {
      size: 12, color: '#ffd166', stroke: '#2b2b33', align: 'center', weight: 800,
    });
  }
}

export function drawTakeaway(ctx, d = FULL_SHOP) {
  if (!d.takeaway) return;
  groundShadow(ctx, TAKEAWAY.x, TAKEAWAY.y + 32, 48, 10);
  if (!prop(ctx, 'st_takeaway', TAKEAWAY.x, TAKEAWAY.y + 32)) {
    fillRound(ctx, TAKEAWAY.x - 52, TAKEAWAY.y - 30, 104, 64, 10, '#a8b4bd');
    fillRound(ctx, TAKEAWAY.x - 52, TAKEAWAY.y - 30, 104, 14, 7, '#c6d0d7');
  }
  text(ctx, say('shop.takeaway'), TAKEAWAY.x, TAKEAWAY.y + 50, {
    size: 13, color: '#6b5a4a', align: 'center', weight: 700,
  });
}

// Stools sit under everyone, so they are drawn before the depth-sorted pass.
export function drawStools(ctx, d = FULL_SHOP) {
  for (const t of openTables(d.tableCount)) {
    groundShadow(ctx, t.x, t.y + 34, 64, 12);
    for (const s of t.seats) drawStool(ctx, s.x, s.y + 10);
  }
  // The bar's own stools are painted into the shop already.
  if (!ready(PROPS_SHEET)) {
    for (const s of openBarSeats(d.barCount)) drawStool(ctx, s.x, s.y + 10);
  }
}

// The stools at the tables, drawn to match the ones painted along the wall
// bar. They used to be set to 0.44, which put a 21-pixel seat in the same room
// as a 47-pixel one, and a shop where the furniture at the tables is half the
// size of the furniture at the wall reads as two shops photographed together.
// Measured off the sheets: the seat of this drawing is 300 of its 346 pixels
// wide, so this scale lands it at about 32 world pixels. Not the wall's 47 —
// at that size the stool stands taller than the table it is pulled up to —
// but near enough that the two read as furniture from the same shop.
const STOOL_SCALE = 0.70;

function drawStool(ctx, x, y) {
  groundShadow(ctx, x, y + 4, 22, 7);
  if (prop(ctx, lookProp('stool'), x, y + 4, STOOL_SCALE)) return;
  circle(ctx, x, y - 6, 15, '#c0442f');
  circle(ctx, x, y - 9, 15, '#d8543d');
}

// Table tops join the depth sort so people behind a table are partly hidden by
// it and people in front of it are drawn over it.
// The table grew with its stools: a four-seat table has to look like one next
// to three of them, and at 0.92 it was the size of a side table.
const TABLE_SCALE = 1.3;

export function drawTableTop(ctx, t) {
  if (prop(ctx, lookProp('table'), t.x, t.y + 34, TABLE_SCALE)) return;
  fillRound(ctx, t.x - 72, t.y - 36, 144, 74, 10, '#d9a05b');
  fillRound(ctx, t.x - 72, t.y - 36, 144, 14, 7, '#e8b672');
}

// The menu board painted on the wood room's wall.
//
