// Canvas drawing primitives. No image assets: everything is drawn from shapes.

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function fillRound(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
}

export function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function groundShadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const FACE = "'Segoe UI', 'Apple SD Gothic Neo', sans-serif";

// Every game is checked at 800x450, the smallest frame the portal serves, and
// no text may come out under 11px there. The shop is laid out in a world 1280
// across and scaled to fit, so in that frame a world pixel is 0.625 of a real
// one and most of the writing in the game lands between seven and ten.
//
// The floor goes here, where a world size becomes a font size, rather than
// into the sizes themselves: raising those would coarsen the text in every
// frame, including the full-screen ones most people play in, to buy nothing
// but legibility in the smallest. Below the floor the writing simply stops
// shrinking with the room. At 1280 and above the floor is never reached and
// nothing moves at all.
//
// textWidth applies it too, and must: it is what the boxes, the wrapping and
// the ellipsis are measured with, and a width measured at one size for text
// drawn at another is how a label ends up through the side of its box.
const MIN_CSS_PX = 11;
let worldScale = 1;

export function setDrawScale(scale) {
  worldScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
}

export function floorSize(size) {
  return Math.max(size, MIN_CSS_PX / worldScale);
}

// A screen may blow itself up to fill the frame - the night's books do, having
// nothing to share the frame with - and then a world pixel inside it is worth
// more real ones than it is anywhere else. Said here while that screen is
// being drawn, so the floor is measured against what the writing will actually
// come out at and does not lift text that is already big enough. Paired with
// the canvas save and restore that wrap the same drawing.
const zoomStack = [];

export function pushDrawZoom(z) {
  zoomStack.push(worldScale);
  if (Number.isFinite(z) && z > 0) worldScale *= z;
}

// And one screen is not in world pixels at all. The turn-your-device screen is
// drawn straight onto the canvas at whatever size the phone is, because there
// is no shop on it to scale - so a unit there is already a real pixel, and the
// floor must be told so. Held upright, a phone makes the world scale about a
// third, which had the floor lifting that screen's two lines to three times
// the size they were measured at: they came out on top of each other and over
// the heading. Paired with popDrawZoom, like the above.
export function pushDrawScale(scale) {
  zoomStack.push(worldScale);
  worldScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
}

export function popDrawZoom() {
  if (zoomStack.length) worldScale = zoomStack.pop();
}

// How wide a string will be drawn, for laying out a box around it. Korean
// dish names run from three letters to five, and English ones are longer
// again, so a box sized by eye fits in one language and crops in the other.
export function textWidth(ctx, str, size = 18, weight = 600) {
  ctx.font = `${weight} ${floorSize(size)}px ${FACE}`;
  return ctx.measureText(str).width;
}

export function text(ctx, str, x, y, opt = {}) {
  const {
    size = 18, color = '#fff', align = 'left', baseline = 'alphabetic',
    weight = 600, stroke = null, strokeWidth = 4,
  } = opt;
  ctx.font = `${weight} ${floorSize(size)}px ${FACE}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (stroke) {
    ctx.lineWidth = strokeWidth;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Speech bubble with a tail pointing down at (x, y).
export function bubble(ctx, x, y, w, h, bg = '#fffaf2') {
  const bx = x - w / 2;
  const by = y - h - 14;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.25)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  fillRound(ctx, bx, by, w, h, 12, bg);
  ctx.restore();
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(x - 8, by + h - 1);
  ctx.lineTo(x + 8, by + h - 1);
  ctx.lineTo(x, by + h + 13);
  ctx.closePath();
  ctx.fill();
  return { x: bx, y: by, w, h };
}

// Horizontal meter. Shown as a bar only: no numbers on screen.
export function meter(ctx, x, y, w, h, t, color, bg = 'rgba(0,0,0,.28)') {
  fillRound(ctx, x, y, w, h, h / 2, bg);
  const fw = Math.max(0, Math.min(1, t)) * w;
  if (fw > 1) fillRound(ctx, x, y, fw, h, h / 2, color);
}

export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// Deterministic 0..1 hash so a seeded character always looks the same.
export function hash01(seed, salt = 0) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2545f491);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function pick(arr, seed, salt) { return arr[Math.floor(hash01(seed, salt) * arr.length) % arr.length]; }
