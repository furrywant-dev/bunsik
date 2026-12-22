// Drives the shop and records it, for the portal's preview video.
//
// The first driver walked a fixed round of the room and served nobody: it had
// no way of telling who was waiting for what, so the shop filled up, seventeen
// people walked out, and the takings never moved off the opening float. This
// one reads the shop each time it decides where to go next — through the ?dev
// handle the game only hands out when that flag is in the address — and picks
// the most useful place to stand. Everything still happens by standing there:
// the driver presses the pointer once and steers, like a player.
const { chromium } = require('playwright');

const OUT = process.argv[2] || './video';
const SECONDS = Number(process.argv[3] || 150);
const SPEED = 285;
// How long to let the shop fill before taking the one trip round the back.
const QUIET_FOR = 25000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page. Returns where the owner should go next, and why.
//
// Rewritten for the kitchen that is behind the wall. The first driver worked
// the pans itself - it carried ingredients to a hob, stood over it and
// collected the plate - and none of that exists any more: the cook does it,
// out of sight, and the owner's job is the floor. Driving the old kitchen
// against the new one threw on the first decision, because there are no
// stations to sort.
const PLAN = `(PASS, mayGoIn) => {
  const g = window.bunsikDev && window.bunsikDev();
  if (!g || g.phase !== 'playing') return null;
  const k = g.kitchen;

  // Round the back. Standing over somebody is what makes them quicker, and
  // the way out is the strip along the bottom, so it leans on the cook for a
  // few seconds and then steps down into the doorway.
  if (g.kitchenView) {
    const v = g.kitchenView;
    const crew = (g.derived && g.derived.kitchenCrew) || [];
    // Three turns of leaning and then out, and once it is leaving it keeps
    // leaving. Resetting the count on the way out had it step into the
    // doorway, not stand there long enough, and get pulled back up to the
    // cook: forty-nine leans, six plates served and a day that lost money.
    g.recLeanT = (g.recLeanT || 0) + 1;
    if (g.recOut || g.recLeanT > 3) {
      g.recOut = true;
      return { x: PASS.door.x, y: PASS.door.y, hold: 2600, why: 'out' };
    }
    const n = Math.max(1, crew.length);
    const i = Math.min(n - 1, Math.floor(n / 2));
    const at = PASS.crewFrom + (PASS.crewTo - PASS.crewFrom) * ((i + 0.5) / n);
    return { x: at, y: PASS.lean, hold: 1500, why: 'lean' };
  }
  g.recLeanT = 0;
  g.recOut = false;
  const pl = g.player;
  const live = g.parties.filter((p) => !p.gone);
  const near = (a) => Math.hypot(a.x - pl.x, a.y - pl.y);
  const pick = (list) => list.sort((a, b) => near(a) - near(b))[0] || null;

  // Carrying a plate: it goes to whoever ordered that dish, and nowhere else.
  if (pl.carry && pl.carry.dishId) {
    const p = pick(live.filter((q) => q.state === 'waiting'
      && q.ordered[q.servedCount] === pl.carry.dishId));
    if (p) return { x: p.x, y: p.y, hold: 500, why: 'serve' };
  }

  // A hand up is the thing that costs most if it is left, so it comes first
  // among the floor jobs: an unanswered complaint drains the whole table.
  const cross = pick(live.filter((p) => p.complaint && !p.complaint.done));
  if (cross) return { x: cross.x, y: cross.y, hold: 1500, why: 'soothe' };

  // Food on the sill that somebody is waiting for. Left there it goes cold
  // and the sill fills, which stops the kitchen.
  const wanted = new Set();
  for (const p of live) {
    if (p.state !== 'waiting') continue;
    const d = p.ordered[p.servedCount];
    if (d) wanted.add(d);
  }
  if (!pl.carry && PASS && k.shelf.some((pl2) => wanted.has(pl2.dish))) {
    return { x: PASS.stand.x, y: PASS.stand.y, hold: 420, why: 'collect' };
  }

  const order = pick(live.filter((p) => p.state === 'awaiting_order'));
  if (order) return { x: order.x, y: order.y, hold: 500, why: 'order' };

  const bill = pick(live.filter((p) => p.state === 'billing'));
  if (bill) return { x: bill.x, y: bill.y, hold: 500, why: 'bill' };

  // Nothing out front and the kitchen is buried: the one thing left that
  // helps is going round the back and standing over the cook. It is also the
  // half of the game a preview has to show.
  if (mayGoIn && !pl.carry && !k.shelf.length && PASS
    && k.orders.length + k.hobs.length >= 1) {
    // Aimed at the hole, not at the floor in front of it. Going round the
    // back is a thing you ask for, and the game only reads it as asked when
    // the tap lands squarely in the window: the first driver walked to the
    // right spot five times over and stood there, and the kitchen never once
    // came up in three minutes of footage.
    return { x: PASS.hole.x, y: PASS.hole.y, hold: 3400, why: 'kitchen' };
  }

  // A quiet moment: wait where the food comes out.
  if (PASS) return { x: PASS.stand.x, y: PASS.stand.y + 30, hold: 700, why: 'wait' };
  return { x: pl.x, y: pl.y, hold: 700, why: 'wait' };
}`;

(async () => {
  const browser = await chromium.launch({ args: ['--hide-scrollbars'] });
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    recordVideo: { dir: OUT, size: { width: 1280, height: 720 } },
  });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    try {
      localStorage.setItem('bunsik.lang', 'en');
      localStorage.setItem('bunsik.audio', JSON.stringify({ sfx: false, music: false }));
    } catch { /* first run */ }
  });
  await page.goto('http://127.0.0.1:8777/index.html?dev=1');
  await page.waitForTimeout(2500);

  // One part-timer, so the room has somebody else moving in it.
  //
  // The opening screen asks a question before it shows the shop to set up -
  // take the quick start, or choose - and this went straight for the staff
  // row, clicking the empty wall of a screen that was not up yet. The shop
  // never opened and the driver sat through the whole recording with nothing
  // to decide, which is what an empty tally of decisions at the end means.
  const picks = await page.evaluate(async () => {
    const S = await import('/src/render/start.js');
    const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
    return {
      custom: mid(S.GATE_CUSTOM),
      size: mid(S.sizeRect(1)),
      staff: mid(S.opsRect(0, 1, 3)),
      open: mid(S.OPEN_BUTTON),
    };
  });
  await page.mouse.click(picks.custom.x, picks.custom.y);
  await page.waitForTimeout(600);
  // The middle room. The small one is two tables and a bench, and a preview
  // of it reads as a game with nothing in it: the shot wants a floor with
  // enough people on it that the owner has to choose who to go to.
  await page.mouse.click(picks.size.x, picks.size.y);
  await page.waitForTimeout(400);
  await page.mouse.click(picks.staff.x, picks.staff.y);
  await page.waitForTimeout(400);
  await page.mouse.click(picks.open.x, picks.open.y);
  await page.waitForTimeout(1500);
  // A driver that steers an unopened shop records nothing worth keeping, so
  // this stops here rather than spending three minutes finding that out.
  const open = await page.evaluate(() => {
    const g = window.bunsikDev && window.bunsikDev();
    return g ? g.phase : 'no handle';
  });
  if (open !== 'playing') throw new Error('the shop did not open: phase is ' + open);
  // Where the food comes out. Read once: the driver cannot import a module
  // from inside the one expression it is allowed to evaluate each step.
  const pass = await page.evaluate(async () => {
    const L = await import('/src/sim/layout.js');
    const K = await import('/src/sim/kitchenroom.js');
    return {
      stand: { x: L.PASS.stand.x, y: L.PASS.stand.y },
      hole: { x: L.PASS.x, y: L.PASS.y + L.PASS.h / 2 },
      door: { x: 640, y: K.DOOR_Y + 30 },
      lean: K.FLOOR_FROM + 20,
      crewFrom: 220,
      crewTo: 1060,
    };
  });

  // The floor is the game; the kitchen is the thing you leave it for. One
  // trip round the back a minute keeps both in the footage without the shop
  // filling up while nobody is in it.
  let wentIn = false;
  let at = { x: 640, y: 420 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  const started = Date.now();
  const until = started + SECONDS * 1000;
  const tally = {};
  while (Date.now() < until) {
    // Going round the back is rare in a full shop, and rightly so: with
    // plates up and hands going up there is always something better to do,
    // and a driver that plays well never goes. So the one trip is taken early,
    // while the room is still quiet and leaving the floor costs nothing. The
    // cut that shows the kitchen is lifted from there.
    const mayGoIn = !wentIn && Date.now() - started > QUIET_FOR;
    const step = await page.evaluate(([src, at, go]) => eval(src)(at, go), [PLAN, pass, mayGoIn]);
    if (!step) { await sleep(500); continue; }
    tally[step.why] = (tally[step.why] || 0) + 1;
    const travel = Math.hypot(step.x - at.x, step.y - at.y) / SPEED * 1000 + 220;
    if (step.why === 'kitchen') {
      // Going round the back is the one thing a held pointer cannot ask for.
      // A tap is only read when the button comes back up, having barely moved
      // and barely waited, and this driver holds the button down from the
      // first second to the last: it steered to the right spot again and
      // again and the kitchen never opened once. So it lets go, taps the hole
      // the way a player does, and takes hold again.
      await page.mouse.up();
      await page.mouse.move(step.x, step.y, { steps: 8 });
      await page.mouse.down();
      await sleep(60);
      await page.mouse.up();
      // The pointer stays up while he walks over and stands there: taking
      // hold again would steer him into the counter instead.
      await sleep(travel + 300);
      // And then ask from the keyboard, which is the other way in the game
      // gives and the only one that survives the walk. Tapping the hole arms
      // a latch that comes off again the moment anything else is asked for,
      // and on the way across a filling room something always is - two whole
      // days were recorded without the kitchen opening once. Standing in the
      // gap and pressing for it cannot be undone that way.
      // And then wait it out at the gap. The way in closes while a plate is
      // on the sill, and the sill in a shop with two hobs is clear only in
      // snatches: the driver chose the kitchen three times in a day, walked
      // over each time, and each time found a plate up by the time it got
      // there. Standing in the gap and asking again whenever the sill clears
      // catches one of those snatches. Twelve seconds of waiting, which is a
      // cost a real player pays for the same trip.
      for (let n = 0; n < 60; n += 1) {
        const st = await page.evaluate(() => {
          const g = window.bunsikDev && window.bunsikDev();
          if (!g) return null;
          return { in: !!g.kitchenView, clear: !g.player.carry && !g.kitchen.shelf.length };
        });
        if (!st || st.in) break;
        if (st.clear) await page.keyboard.press('Space');
        await sleep(200);
      }
      await sleep(step.hold);
      // Spent only once he is actually through. The flag used to go up on
      // deciding to go, so one attempt that did not open the kitchen spent
      // the single trip and the driver never tried again - and the hatch is
      // easy to miss, because the latch comes off the moment anything else is
      // asked for on the way over, which in a filling room it always is. A
      // whole recording came back with no kitchen anywhere in it.
      wentIn = await page.evaluate(
        () => !!(window.bunsikDev && window.bunsikDev().kitchenView));
      await page.mouse.move(step.x, step.y);
      await page.mouse.down();
      at = step;
      continue;
    }
    await page.mouse.move(step.x, step.y, { steps: 8 });
    await sleep(travel + step.hold);
    at = step;
  }
  await page.mouse.up();

  console.log('decisions', tally);
  console.log('end', await page.evaluate(() => {
    const g = window.bunsikDev();
    return { money: g.wallet.money, day: g.day.number, phase: g.day.phase };
  }));

  await page.close();
  await ctx.close();
  await browser.close();
  console.log('recorded into', OUT);
})();
