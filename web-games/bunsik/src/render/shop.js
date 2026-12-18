// The shop itself: floor, kitchen line, tables, counters.
//
// Every piece is drawn from the art when the art has loaded and from shapes
// when it has not, so the shop is playable from the first frame and never
// half-drawn.

import { fillRound, circle, groundShadow, text, meter } from './draw.js';
import {
  TABLES, BAR, TAKEAWAY, ENTRANCE, WORLD_W, WORLD_H, openTables, openBarSeats,
  currentFurniture,
} from '../sim/layout.js';
import { INGREDIENTS, MENU } from '../data/menu.js';
import { FULL_SHOP, isOpen, stationOpen, cooking, cookTimeOf } from '../sim/kitchen.js';
import { drawDish } from './character.js';
import { ready, drawSprite, drawBackground } from './atlas.js';
import { PROPS, FOOD, BINS, STATION_ART, STATION_BUSY, BIN_ART, PROPS_SHEET } from '../data/sprites.js';
import { say, nameOf } from '../i18n.js';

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
// thing on a counter of sixteen tubs is the thing the eye lands on.
function spotlight(ctx, x, y, w, h, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  ctx.save();
  ctx.strokeStyle = `rgba(255,209,102,${0.55 + pulse * 0.4})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(x - w / 2, y - h, w, h);
  ctx.restore();
}

// What the shop gained last night: its dish, and for how long the rings stay
// up. Nothing is drawn for it once the player has used it.
function isNew(focus, dish) {
  return !!focus && focus.dish === dish;
}

export function drawKitchen(ctx, kitchen, d = FULL_SHOP, focus = null, t = 0) {
  // The counter is painted into the shop once the background is up.
  if (!ready(PROPS_SHEET)) {
    fillRound(ctx, 200, 230, 950, 86, 14, '#b9c2c9');
    fillRound(ctx, 200, 230, 950, 16, 8, '#d7dee3');
  }

  for (const bin of kitchen.bins) {
    const ing = INGREDIENTS[bin.ingredient];
    // Where the bin meets the worktop, measured off the background: any lower
    // and it hangs over the front edge of the counter.
    const base = bin.y + 5;
    // A tub the shop has not bought is not drawn at all. A row of dashed grey
    // boxes across the counter is the first thing a new player sees, and it
    // pulls the eye away from the four tubs that actually hold anything.
    if (!isOpen(d, bin.dish)) continue;
    groundShadow(ctx, bin.x, base, 30, 7);
    if (prop(ctx, BIN_ART[bin.ingredient], bin.x, base)) continue;
    fillRound(ctx, bin.x - 26, base - 50, 52, 50, 8, ing.bin);
    for (let i = 0; i < 4; i++) {
      fillRound(ctx, bin.x - 19 + i * 10, base - 45, 7, 24, 3, ing.color);
    }
    fillRound(ctx, bin.x - 28, base - 56, 56, 11, 6, '#9aa6ae');
  }

  // The rings and their labels go over every tub, so a neighbour drawn after
  // the new one cannot cover them.
  if (focus) {
    for (const bin of kitchen.bins) {
      if (!isOpen(d, bin.dish) || !isNew(focus, bin.dish)) continue;
      spotlight(ctx, bin.x, bin.y + 5, 62, 60, t);
      text(ctx, say('shop.newBin'), bin.x, bin.y - 60, {
        size: 12, color: '#8c5a12', stroke: '#fff6e2', align: 'center', weight: 800,
      });
    }
  }
}

// One cooking station, drawn in its place among the people rather than behind
// all of them. Standing at a stove used to put the cook on top of it, as if
// they had climbed up, and nothing on screen said they had reached it.
export function drawStation(ctx, st, d = FULL_SHOP, focus = null, t = 0) {
  if (!stationOpen(d, st.id)) return;
  const busyWith = cooking(st);
  const dish = busyWith ? MENU[busyWith] : null;
  groundShadow(ctx, st.x, st.y + 30, 42, 9);
  // A stove with something in it is drawn with that something in it. The cart
  // stays where it is and the cooking goes on top of it: the busy drawings are
  // of the pan and the pot alone, so standing one in the cart's place took the
  // cart away and left the food cooking on the floor at the cook's knee.
  if (!prop(ctx, STATION_ART[st.id], st.x, st.y + 30)) {
    fillRound(ctx, st.x - 44, st.y - 28, 88, 60, 9, '#8e9aa3');
    fillRound(ctx, st.x - 38, st.y - 24, 76, 40, 6, dish ? dish.sauce : '#3f4750');
  }
  const working = busyWith && st.rate !== 0 && STATION_BUSY[st.id];
  if (working && ready(working.sheet)) {
    drawSprite(ctx, working.sheet, working.frame,
      st.x, st.y + 30 - working.deck, working.scale);
  }

  if (dish) {
    // A pan nobody is holding is a pan not cooking, and the player has to be
    // able to see that from across the shop. The bar goes cold and the steam
    // stops; what is left is a stove sitting there with food on it.
    const stalled = st.rate !== undefined && st.rate < 1;
    const dead = st.rate === 0;
    if (dead) {
      const t = st.progress / cookTimeOf(busyWith, d);
      meter(ctx, st.x - 34, st.y + 20, 68, 7, t, '#9a8f84');
      text(ctx, say('kitchen.comeHere'), st.x, st.y - 46,
        { size: 14, color: '#fff', stroke: '#8c3b1e', align: 'center', weight: 700 });
    } else if (!stalled) {
      // Heat under the pan, pulsing. It sits behind whoever is standing at the
      // stove, which is the right place for it: what shows is the light at
      // their feet and around their legs.
      const flare = 0.5 + 0.5 * Math.sin(performance.now() / 190 + st.x);
      ctx.save();
      ctx.globalAlpha = 0.16 + flare * 0.14;
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.ellipse(st.x, st.y - 12, 30 + flare * 4, 11 + flare * 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (st.queue.length > 1) {
    text(ctx, `+${st.queue.length - 1}`, st.x + 34, st.y - 30, { size: 15, color: '#fff', stroke: '#2b2b33', align: 'center' });
  }

  // Finished plates, on a shelf across the front of the cart. They used to be
  // drawn below its feet, at the cook's own ankle height, where a plate of
  // tteokbokki read as something painted on the floor rather than as the thing
  // you came to collect.
  if (st.output.length) {
    const w = 30 + st.output.length * 26;
    fillRound(ctx, st.x - w / 2, st.y + 14, w, 9, 4, '#b7c0c7');
    fillRound(ctx, st.x - w / 2, st.y + 14, w, 4, 2, '#dde4e9');
    st.output.forEach((o, i) => {
      const x = st.x - (st.output.length - 1) * 13 + i * 26;
      drawDish(ctx, x, st.y + 4, MENU[o.dish], 0.95);
    });
  }
  if (st.output.length >= d.outputCap) {
    text(ctx, say('shop.full'), st.x, st.y - 36, { size: 14, color: '#ffd166', stroke: '#2b2b33', align: 'center' });
  }

  // Newly installed, and the dish it was bought for. A tub on the counter and
  // a fridge on the floor arriving on the same morning is two new things and
  // no order to do them in, so each says what it is for.
  if (focus && focus.station === st.id) {
    spotlight(ctx, st.x, st.y + 32, 86, 64, t);
    text(ctx, say('shop.newStation'), st.x, st.y - 40, {
      size: 12, color: '#8c5a12', stroke: '#fff6e2', align: 'center', weight: 800,
    });
  }
}

// How far a stove is, drawn after everybody so the one person it is about is
// not standing in front of it.
//
// The bar used to sit at the stove's foot and the steam behind its shoulders,
// which meant that the moment somebody walked up to cook — the only moment the
// reading matters — the cook's own body covered both. Standing at a stove was
// standing in the dark. Both now clear head height: the bar above the cook,
// the steam above that, each puff on its own phase and drifting as it rises,
// so the difference between a stove being worked and one left ticking over
// reads from across the room.
export function drawStationHeat(ctx, st, d = FULL_SHOP) {
  if (!stationOpen(d, st.id)) return;
  const busyWith = cooking(st);
  if (!busyWith) return;
  if (st.rate === 0) return;              // the bar and the shout say it instead
  const stalled = st.rate !== undefined && st.rate < 1;

  // The bar goes on the wall above the stove: the only clear space on that
  // line, since the cook fills everything between the pan and the counter.
  const t = st.progress / cookTimeOf(busyWith, d);
  meter(ctx, st.x - 34, st.y - 104, 68, 8, t, stalled ? '#e9a13b' : '#ffd166');

  // The steam still comes off the pan, and passes in front of whoever is
  // standing at it, because that is where steam goes.
  const now = performance.now();
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const p = (now / 760 + i * 0.2 + st.x * 0.013) % 1;
    ctx.globalAlpha = (1 - p) * 0.5 * (stalled ? 0.4 : 1);
    const drift = Math.sin(p * 3.1 + i) * 9;
    circle(ctx, st.x - 26 + i * 13 + drift * p, st.y - 24 - p * 64,
      4 + p * 5, 'rgba(255,255,255,.75)');
  }
  ctx.restore();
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
