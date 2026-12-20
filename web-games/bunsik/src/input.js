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
  // Has the cook ever been told to walk? Not the same as having been touched:
  // the shop is reached through three taps on the opening screens, so by the
  // time the door opens every player has "touched something" and nobody has
  // necessarily worked out that the floor is what you press.
  walkSeen: false,
  press: null,   // { x, y } in world space, or { confirm: true } from the keyboard
  tap: null,     // { x, y }: a press and release in the same place, nothing dragged
};

// A press counts as a tap if the finger came up near where it went down and
// did not linger. Anything longer or further is a drag, which is how the shop
// has always been steered: hold, and the cook walks towards your finger.
const TAP_SLOP = 14;
const TAP_MS = 480;

// Reads and clears the latest press. UI screens use this; the shop does not.
export function consumePress() {
  const p = input.press;
  input.press = null;
  return p;
}

// Reads and clears the latest tap. The shop uses this to be told where to go.
export function consumeTap() {
  const t = input.tap;
  input.tap = null;
  return t;
}

// A press the interface has already answered is not also a walking order.
export function dropTap() { input.tap = null; }

// A press somewhere nobody pointed at: what the accessibility buttons leave
// behind when one is reached by keyboard. It is the same thing a tap in that
// spot would have left, so the frame that reads it cannot tell the difference
// and none of what a button does has to be written out a second time.
export function pressAt(x, y) {
  input.anyInputSeen = true;
  input.press = { x, y };
  input.tap = { x, y };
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

  let down = null;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    first();
    input.pointer.active = true;
    setPointer(e);
    input.press = { x: input.pointer.x, y: input.pointer.y };
    down = { x: input.pointer.x, y: input.pointer.y, at: performance.now() };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (input.pointer.active) setPointer(e);
  });
  const release = (e) => {
    input.pointer.active = false;
    // A click on somebody did nothing at all: the only thing a pointer ever
    // did was push the cook towards it for as long as it was held, so a click
    // was a single frame of walking and read as the game ignoring you. A tap
    // is now a place to go to, and a hold still steers.
    if (down) {
      const far = Math.hypot(input.pointer.x - down.x, input.pointer.y - down.y);
      if (far <= TAP_SLOP && performance.now() - down.at <= TAP_MS) {
        input.tap = { x: down.x, y: down.y };
      }
      down = null;
    }
    if (e.pointerId !== undefined && canvas.hasPointerCapture?.(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    // On one of the accessibility buttons these keys are the button's own:
    // the browser raises a click from them, and taking them as the shop's
    // confirm as well would answer twice.
    if (e.target && e.target.dataset && e.target.dataset.a11y) return;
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
  // Leaving the window drops everything that is being held. The keys were let
  // go of here already; the pointer was not, so a finger or a button still
  // down when an advert, a tab switch or an alt-tab took the window came back
  // as a finger still held on the floor, and the cook walked off on their own
  // towards wherever it had last been. Nothing is being pressed in a window
  // that is not in front of anybody.
  const letGo = () => {
    keys.clear();
    input.pointer.active = false;
    input.press = null;
    input.tap = null;
    down = null;
  };
  // Only on blur. A hidden page is not animating either — the frame loop stops
  // on its own — so hanging this on visibilitychange as well added nothing a
  // player would feel, and took the pointer away from anything driving the
  // game from a page that is not the frontmost one.
  window.addEventListener('blur', letGo);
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
