// Drawing from the sheets.
//
// The sheets are loaded once at boot and drawn from directly: no slicing into
// separate images, no canvas copies, so there is one decode and one upload to
// the GPU for all sixteen drawings on a sheet.
//
// Nothing here ever blocks the game. Until a sheet has loaded, and for good if
// it fails to load at all, `ready` stays false and the caller falls back to
// drawing the shape version, so the shop is always playable.

import { SHEET_FILES, KITCHEN_FILES, SHEET_SRC_W } from '../data/sprites.js';
import { SHOP_LOOKS, MENU_BOARD } from '../data/looks.js';
import { roundRect } from './draw.js';
import { getLang } from '../i18n.js';

const sheets = {};

// Every room is loaded: the player can change their mind at the door, and at
// a few hundred kilobytes each that is cheaper than a stall when they do.
// Named after the file rather than after the room, so the sizes that share one
// picture share one download instead of fetching it once each.
export const BACKGROUND = (room) => `background_${room.file.replace(/\W/g, '_')}`;

// The English name plates for a room, if that room has a set.
export const MENU_EN = (room) => `menu_${room.menuEn.file.replace(/\W/g, '_')}`;

// The picture the plate places were measured on. The room pictures are all
// this size, and drawBackground stretches whatever arrives over the whole
// world, so the strip is placed as a fraction of these rather than in pixels.
const ART_W = 1920;
const ART_H = 1080;

// What is behind the hatch, one picture per size of shop. Loaded the same way
// and for the same reason: the shop you signed for is picked at the door.
export const KITCHEN = (sizeId) => `kitchen_${sizeId}`;

// How much of the artwork is in. A picture that failed counts as finished:
// the shop falls back to shapes for it and nothing is gained by waiting for a
// file that is never coming.
let wanted = 0;
let settled = 0;

export function loadProgress() {
  return { done: settled, total: wanted || 1 };
}

export function loadSheets() {
  if (typeof Image === 'undefined') return;        // headless tests
  const files = { ...SHEET_FILES };
  for (const look of Object.values(SHOP_LOOKS)) {
    for (const room of Object.values(look.rooms)) {
      files[BACKGROUND(room)] = room.file;
      if (room.menuEn) files[MENU_EN(room)] = room.menuEn.file;
    }
  }
  for (const [sizeId, file] of Object.entries(KITCHEN_FILES)) files[KITCHEN(sizeId)] = file;
  wanted = Object.keys(files).length;
  settled = 0;
  for (const [name, file] of Object.entries(files)) {
    // `k` turns a number from the frame tables into a pixel on the file that
    // actually arrived. It is 1 for anything the tables were measured on, and
    // less for a picture that ships smaller than it was painted.
    const entry = { img: new Image(), ok: false, k: 1 };
    const base = SHEET_SRC_W[file] || 0;
    entry.img.onload = () => {
      entry.ok = true;
      settled += 1;
      if (base && entry.img.naturalWidth) entry.k = entry.img.naturalWidth / base;
    };
    entry.img.onerror = () => { settled += 1; };
    entry.img.decoding = 'async';
    // Resolved against this module, so the game still works from a subfolder.
    entry.img.src = new URL(`../../assets/${file}`, import.meta.url).href;
    sheets[name] = entry;
  }
}

export function ready(name) {
  const s = sheets[name];
  return !!(s && s.ok);
}

export function allReady() {
  return Object.keys(SHEET_FILES).every(ready);
}

// Everything asked for has either arrived or failed. This is what the loading
// screen waits on, rather than allReady: a sheet that 404s would otherwise
// hold the door shut for ever.
export function allSettled() {
  return wanted > 0 && settled >= wanted;
}

// (x, y) is the bottom centre of the drawing for 'feet', its middle for
// 'center'. `scale` is the sheet's own scale, shared by every drawing on it.
//
// Everything is scaled and rotated about (x, y), which for a person is the
// floor under their feet. That is what makes squashing read as weight landing
// on the ground rather than the whole body shrinking.
//
// `turn` replaces `flip` when a character is in the middle of turning round:
// it runs from 1 to -1, so the drawing narrows to nothing and opens out the
// other way instead of snapping.
export function drawSprite(ctx, name, frame, x, y, scale, opts = {}) {
  const s = sheets[name];
  if (!s || !s.ok || !frame) return false;

  const [fx, fy, fw, fh] = frame;
  const w = fw * scale;                             // world, not source
  const dx = -w / 2;

  // Which band of the drawing to use, measured top to bottom as fractions of
  // its height, and how tall to draw that band. The bottom of the band lands
  // on (x, y). Sitting down takes a body in two bands: the top of it down to
  // the hip at its own height, and the legs below that drawn short, because
  // legs seen from in front fold away when somebody sits.
  const [from, to] = opts.band || [0, opts.crop === undefined ? 1 : opts.crop];
  const srcY = fy + fh * from;
  const useH = fh * (to - from);
  const k = s.k || 1;
  const drawH = opts.bandH === undefined ? useH * scale : opts.bandH;

  const facing = opts.turn !== undefined ? opts.turn : (opts.flip ? -1 : 1);
  const sx = facing * (opts.sx === undefined ? 1 : opts.sx);
  const sy = opts.sy === undefined ? 1 : opts.sy;
  if (sx === 0) return true;                      // edge-on mid-turn

  ctx.save();
  ctx.translate(x, y);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const dy = opts.anchor === 'center' ? -drawH / 2 : -drawH;
  ctx.drawImage(s.img, fx * k, srcY * k, fw * k, useH * k, dx, dy, w, drawH);
  ctx.restore();
  return true;
}

// The painted shop, stretched over the whole world. Returns false until it
// has loaded, so the drawn floor can stand in meanwhile.
export function drawBackground(ctx, w, h, room) {
  const s = sheets[BACKGROUND(room)];
  if (!s || !s.ok) return false;
  ctx.drawImage(s.img, 0, 0, w, h);
  drawMenuBoard(ctx, w, h, room);
  return true;
}

// The English name plates, laid over the Korean ones painted on the wall.
//
// Only the plates are in the file, cut to where each painted one sits, so a
// plate that arrived a pixel wide or a pixel tall covers the one underneath
// and the wall around it is untouched. If the strip has not loaded, or the
// game is in Korean, the wall stays as it was painted.
export function drawMenuBoard(ctx, w, h, room) {
  if (!room.menuEn || getLang() !== 'en') return false;
  const s = sheets[MENU_EN(room)];
  if (!s || !s.ok) return false;
  const m = room.menuEn;
  ctx.drawImage(s.img, m.x * w / ART_W, m.y * h / ART_H,
    m.w * w / ART_W, m.h * h / ART_H);
  return true;
}

// The plates on the painted board for things the shop cannot sell today,
// covered over.
//
// The board is painted into the room, so before this it said the same ten
// things on the first morning as on the last: on day one eight of its ten
// plates named something nobody could order. Now a plate is only legible once
// the dish behind it is, which also means a delivery that fails takes its
// plate off the wall for the day — `dishes` is already short of both.
//
// Not a flat black rectangle: a plate goes grey and a little dark, the way a
// board does under a strip of tape, and keeps its own rounded shape so it
// still reads as a plate rather than a hole.
const LOCK_FILL = 'rgba(38, 32, 28, 0.56)';
const LOCK_EDGE = 'rgba(38, 32, 28, 0.30)';

export function drawMenuLocks(ctx, w, h, room, dishes) {
  if (!room.menuSlots || !dishes) return false;
  const kx = w / ART_W;
  const ky = h / ART_H;
  ctx.save();
  for (let i = 0; i < room.menuSlots.length; i++) {
    const want = MENU_BOARD[i];
    if (!want) continue;
    const open = Array.isArray(want)
      ? want.some((id) => dishes.has(id))
      : dishes.has(want);
    if (open) continue;
    const [x0, y0, x1, y1] = room.menuSlots[i];
    const x = x0 * kx;
    const y = y0 * ky;
    const pw = (x1 - x0) * kx;
    const ph = (y1 - y0) * ky;
    const r = Math.min(pw, ph) * 0.2;
    roundRect(ctx, x, y, pw, ph, r);
    ctx.fillStyle = LOCK_FILL;
    ctx.fill();
    ctx.lineWidth = Math.max(1, 2 * ky);
    ctx.strokeStyle = LOCK_EDGE;
    ctx.stroke();
  }
  ctx.restore();
  return true;
}

// More floor than the drawing has.
//
// The three kitchens were drawn at three distances, and the ten pyeong one is
// so close in that it has about one row of tiles below its counter — nowhere
// near enough to stand anybody on. Rather than paint a slab of brown under
// it, its own last row of tiles is taken and laid again underneath, each row
// taller than the one above, which is what a tiled floor does as it comes
// towards you. The colour and the grout come from the drawing, so there is
// nothing to match and no join to see.
// The tiles come off the thirty pyeong drawing whichever kitchen this is: it
// is the one with a clear run of floor across its whole width, and all three
// kitchens are floored in the same tile.
const APRON_FROM = 500;   // the first row of it that has nothing standing on it

export function drawKitchenFloor(ctx, from, to, artH) {
  const s = sheets[KITCHEN('large')];
  if (!s || !s.ok) return false;
  const band = (artH - APRON_FROM) * (s.img.height / artH);
  const sy = s.img.height - band;
  let y = from;
  let h = band * (1280 / s.img.width) * 0.9;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, from, 1280, to - from);
  ctx.clip();
  // Half a dozen at most: each is a third taller than the last, so it is
  // over the bottom of the screen in three or four.
  for (let i = 0; i < 8 && y < to; i++) {
    ctx.drawImage(s.img, 0, sy, s.img.width, band, 0, y, 1280, Math.ceil(h) + 1);
    y += h;
    h *= 1.34;
  }
  ctx.restore();
  return true;
}

// The kitchen seen through the hatch, cropped to the hole in the frame and
// scaled so it covers it however the two shapes differ.
export function drawThroughPass(ctx, sizeId, x, y, w, h, anchor = 'middle') {
  const s = sheets[KITCHEN(sizeId)];
  if (!s || !s.ok) return false;
  const cover = Math.max(w / s.img.width, h / s.img.height);
  const sw = w / cover;
  const sh = h / cover;
  // Through the hatch the middle of the drawing is what you want. Standing in
  // the room it is the bottom: that is where the floor is, and the floor is
  // what somebody standing in there has to stand on.
  const sy = anchor === 'bottom' ? s.img.height - sh : (s.img.height - sh) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(s.img, (s.img.width - sw) / 2, sy, sw, sh, x, y, w, h);
  ctx.restore();
  return true;
}
