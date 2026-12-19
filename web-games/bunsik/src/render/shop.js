// The shop itself: floor, kitchen line, tables, counters.
//
// Every piece is drawn from the art when the art has loaded and from shapes
// when it has not, so the shop is playable from the first frame and never
// half-drawn.

import { fillRound, circle, groundShadow, text, meter } from './draw.js';
import {
  TABLES, BAR, TAKEAWAY, ENTRANCE, WORLD_W, WORLD_H, openTables, openBarSeats,
  currentFurniture, PASS, shelfSpot,
} from '../sim/layout.js';
import { MENU } from '../data/menu.js';
import { FULL_SHOP } from '../sim/kitchen.js';
import { drawDish } from './character.js';
import { ready, drawSprite, drawBackground, drawThroughPass } from './atlas.js';
import { PROPS, FOOD, BINS, PASS_ART, PROPS_SHEET } from '../data/sprites.js';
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

export function drawFloor(ctx, room) {
  if (drawBackground(ctx, WORLD_W, WORLD_H, room)) return;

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

// The hatch: the kitchen seen through the opening, the frame around it, and
// the plates standing on its shelf. All of it is drawn before anybody in the
// room, because the hatch is set in the back wall and the floor somebody works
// it from is nearer the camera: a cook who walks up to collect stands in front
// of the shelf, not behind it.
export function drawPass(ctx, kitchen, d = FULL_SHOP) {
  const art = PASS_ART[currentFurniture()] || PASS_ART.wood;
  const [, , fw] = art.frame;
  const [ox, oy, ow, oh] = art.opening;
  const k = PASS.w / fw;
  const x = PASS.x - PASS.w / 2 + ox * k;
  const y = PASS.y + oy * k;
  if (!drawThroughPass(ctx, d.size?.id || 'mid', x, y, ow * k, oh * k)) {
    ctx.fillStyle = '#2a2320';
    ctx.fillRect(x, y, ow * k, oh * k);
  }
  if (!drawSprite(ctx, art.sheet, art.frame, PASS.x, PASS.shelfY, k, { anchor: 'feet' })) {
    fillRound(ctx, PASS.x - PASS.w / 2, PASS.y, PASS.w, PASS.h, 10, 'rgba(60,48,40,.9)');
  }

  // What is ready, standing on the shelf. The kitchen holds a finished plate
  // on the heat until there is room here, so a full shelf is the shop telling
  // you the floor is what is slow, not the kitchen.
  const cap = Math.max(d.outputCap, kitchen.shelf.length);
  kitchen.shelf.forEach((plate, i) => {
    const at = shelfSpot(i, cap);
    drawDish(ctx, at.x, at.y - 4, MENU[plate.dish], 0.95);
  });
}

// What the hatch has to say, which belongs over whoever is standing at it.
export function drawPassFront(ctx, kitchen, d = FULL_SHOP, focus = null, t = 0) {
  // Both of these go under the shelf rather than over the hatch: in a thirty
  // pyeong room the top of the hatch is up among the painted dish names, and a
  // word dropped there lands on top of one of them.
  if (kitchen.shelf.length >= d.outputCap) {
    text(ctx, say('shop.full'), PASS.x, PASS.shelfY + 20, {
      size: 14, color: '#ffd166', stroke: '#2b2b33', align: 'center',
    });
  }

  // A dish the shop only bought last night, pointed at until it is used.
  if (focus && focus.dish && kitchen.shelf.some((pl) => pl.dish === focus.dish)) {
    spotlight(ctx, PASS.x, PASS.shelfY + 6, PASS.w * 0.8, PASS.h * 0.5, t);
    text(ctx, say('shop.newDish'), PASS.x, PASS.shelfY + 36, {
      size: 12, color: '#8c5a12', stroke: '#fff6e2', align: 'center', weight: 800,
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
