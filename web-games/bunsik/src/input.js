// Unified input: pointer (touch + mouse) and keyboard.
// Mobile is never detected via ontouchstart / maxTouchPoints; both paths are
// always live and Pointer Events cover either device.

const keys = new Set();
const KEY_DIR = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
};

export const input = {
  pointer: { active: false, x: 0, y: 0 },
  dir: { x: 0, y: 0 },
  anyInputSeen: false,
  press: null,   // { x, y } in world space, or { confirm: true } from the keyboard
};

// Reads and clears the latest press. UI screens use this; the shop does not.
export function consumePress() {
  const p = input.press;
  input.press = null;
  return p;
}

// `onFirstInput` is called once, from inside the handler for the very first
// press or key. Audio has to be started from inside a real gesture — a
// callback a frame later is too late for some browsers — and this is the only
// place that knows when one happens.
export function initInput(canvas, toWorld, onFirstInput = null) {
  const first = () => {
    if (input.anyInputSeen) return;
    input.anyInputSeen = true;
    try { onFirstInput?.(); } catch { /* no audio: play on in silence */ }
  };

  const setPointer = (e) => {
    const p = toWorld(e.clientX, e.clientY);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
  };

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    first();
    input.pointer.active = true;
    setPointer(e);
    input.press = { x: input.pointer.x, y: input.pointer.y };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (input.pointer.active) setPointer(e);
  });
  const release = (e) => {
    input.pointer.active = false;
    if (e.pointerId !== undefined && canvas.hasPointerCapture?.(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      first();
      input.press = { confirm: true };
      e.preventDefault();
      return;
    }
    if (KEY_DIR[e.code]) {
      first();
      keys.add(e.code);
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
}

// Called once per fixed step. Returns a normalised movement vector.
export function readMove(playerX, playerY) {
  let x = 0, y = 0;
  for (const code of keys) {
    const d = KEY_DIR[code];
    x += d[0];
    y += d[1];
  }
  if (x !== 0 || y !== 0) {
    const len = Math.hypot(x, y);
    input.dir.x = x / len;
    input.dir.y = y / len;
    return input.dir;
  }
  if (input.pointer.active) {
    const dx = input.pointer.x - playerX;
    const dy = input.pointer.y - playerY;
    const len = Math.hypot(dx, dy);
    // Dead zone so a tap on the player does not jitter.
    if (len > 12) {
      input.dir.x = dx / len;
      input.dir.y = dy / len;
      return input.dir;
    }
  }
  input.dir.x = 0;
  input.dir.y = 0;
  return input.dir;
}
