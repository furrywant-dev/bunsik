// A row of real buttons over the canvas, for people who do not use a mouse.
//
// The whole shop is one <canvas>, which to a screen reader is one unlabelled
// image and to a keyboard is nothing at all: there is no element to move to,
// so there is nothing to announce and nothing to press. Walking was never the
// problem — the arrow keys drive the cook and the space bar is the one action
// — but every button on every screen was a painted rectangle, so starting a
// shop, changing the language, pausing, and buying anything at settlement
// could only be done by pointing at it.
//
// So each painted button gets a real <button> laid exactly over it, carrying
// the same words the canvas is showing. The buttons are invisible and take no
// pointer events, which leaves tapping and clicking exactly as they were: a
// finger goes through to the canvas and the game handles it as it always has.
// A keyboard still reaches them, because `pointer-events: none` says nothing
// about focus, and Enter on a focused button raises a click wherever the
// pointer happens to be.
//
// Pressing one does not call into the game directly. It puts a press at the
// middle of that button in world coordinates, which is exactly what a tap
// there would have left, and the ordinary frame picks it up. There is no
// second copy of what any button does, so none of it can drift.

const BUTTONS = new Map();

// Transparent, but not hidden: `display: none`, `visibility: hidden` and
// `aria-hidden` all take an element out of the accessibility tree, which is
// the one thing these must stay in. The words are kept at a pixel so the
// button is its label and not an empty box, and the outline on focus is the
// only thing about them anybody sees.
function make(host, id) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.a11y = id;
  b.style.cssText = [
    'position:absolute', 'margin:0', 'padding:0', 'border:0',
    'background:transparent', 'color:transparent', 'font-size:1px',
    'line-height:1', 'overflow:hidden', 'white-space:nowrap',
    'pointer-events:none', 'cursor:default',
  ].join(';');
  host.appendChild(b);
  BUTTONS.set(id, b);
  return b;
}

// `controls` is this frame's buttons, in the order somebody tabbing through
// them should meet them: { id, label, x, y, w, h, pressed, disabled }, in
// world coordinates. `view` is the canvas transform. `onPress` is handed the
// middle of the button that was pressed, in world coordinates.
export function syncA11y(host, controls, view, onPress) {
  if (!host) return;
  const seen = new Set();
  let previous = null;
  for (const c of controls) {
    seen.add(c.id);
    const b = BUTTONS.get(c.id) || make(host, c.id);
    if (b.textContent !== c.label) b.textContent = c.label;
    const pressed = c.pressed === undefined ? null : String(!!c.pressed);
    if (b.getAttribute('aria-pressed') !== pressed) {
      if (pressed === null) b.removeAttribute('aria-pressed');
      else b.setAttribute('aria-pressed', pressed);
    }
    const off = !!c.disabled;
    if (b.disabled !== off) b.disabled = off;
    if (b.dataset.wired !== '1') {
      b.dataset.wired = '1';
      b.addEventListener('click', () => {
        const r = BUTTONS.get(c.id)?.rect;
        if (r) onPress(r.x + r.w / 2, r.y + r.h / 2);
      });
    }
    b.rect = { x: c.x, y: c.y, w: c.w, h: c.h };
    const left = Math.round(view.ox + c.x * view.scale);
    const top = Math.round(view.oy + c.y * view.scale);
    const w = Math.max(1, Math.round(c.w * view.scale));
    const h = Math.max(1, Math.round(c.h * view.scale));
    const css = `${left}px|${top}px|${w}px|${h}px`;
    if (b.dataset.box !== css) {
      b.dataset.box = css;
      b.style.left = `${left}px`;
      b.style.top = `${top}px`;
      b.style.width = `${w}px`;
      b.style.height = `${h}px`;
    }
    // Tab order follows the list, whatever order the elements were made in.
    if (previous ? previous.nextSibling !== b : host.firstChild !== b) {
      host.insertBefore(b, previous ? previous.nextSibling : host.firstChild);
    }
    previous = b;
  }
  for (const [id, b] of BUTTONS) {
    if (seen.has(id)) continue;
    b.remove();
    BUTTONS.delete(id);
  }
}
