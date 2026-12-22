// The kitchen clip, with a shop that has been worked first.
//
// The day driver cannot be made to go round the back: the way in closes while
// a plate is on the sill and in a two-hob shop the sill is clear only in
// snatches, so three days of recording went by with the kitchen never once on
// screen. This serves the room for a minute and a half - crudely, but enough
// to move the counters the kitchen screen shows along its bottom - and then
// stands in the gap until one of those snatches comes.
const { chromium } = require('playwright');
const OUT = process.argv[2] || './vidk2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SERVE = `(PASS) => {
  const g = window.bunsikDev && window.bunsikDev();
  if (!g || g.phase !== 'playing' || g.kitchenView) return null;
  const pl = g.player;
  const live = g.parties.filter((p) => !p.gone);
  const near = (a) => Math.hypot(a.x - pl.x, a.y - pl.y);
  const pick = (l) => l.sort((a, b) => near(a) - near(b))[0] || null;
  if (pl.carry) {
    const who = pick(live.filter((p) => p.dish === pl.carry && p.waitingFood));
    if (who) return { x: who.x, y: who.y + 46, hold: 420 };
  }
  if (!pl.carry && g.kitchen.shelf.length) {
    return { x: PASS.stand.x, y: PASS.stand.y, hold: 420 };
  }
  const want = pick(live.filter((p) => p.ordering || p.waitingBill || p.complaint));
  if (want) return { x: want.x, y: want.y + 46, hold: 900 };
  const any = pick(live);
  if (any) return { x: any.x, y: any.y + 46, hold: 700 };
  return { x: PASS.stand.x, y: PASS.stand.y, hold: 700 };
}`;

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: OUT, size: { width: 1280, height: 720 } },
  });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:8777/index.html?dev=1');
  await p.waitForTimeout(3400);
  await p.mouse.click(640, 373);
  await p.waitForFunction(() => window.bunsikDev().phase === 'playing', null, { polling: 120, timeout: 25000 });
  await p.evaluate(async () => {
    const P = await import('/src/sim/progress.js');
    const L = await import('/src/sim/layout.js');
    const g = window.bunsikDev();
    g.progress.shop.size = 'mid';
    g.progress.ops.staff = 1;
    L.useLook(g.progress.shop.look, 'mid');
    g.derived = P.derive(g.progress, g.day.event);
  });
  const pass = await p.evaluate(async () => {
    const L = await import('/src/sim/layout.js');
    return { stand: { x: L.PASS.stand.x, y: L.PASS.stand.y },
             door: { x: L.DOOR.stand.x, y: L.DOOR.stand.y } };
  });
  // Work the room.
  const until = Date.now() + 95000;
  while (Date.now() < until) {
    const step = await p.evaluate(([src, q]) => eval(src)(q), [SERVE, pass]);
    if (!step) { await sleep(400); continue; }
    await p.mouse.click(step.x, step.y);
    await sleep(step.hold + 700);
  }
  console.log('일한 뒤', await p.evaluate(() => {
    const g = window.bunsikDev();
    return { served: g.wallet.served, money: Math.round(g.wallet.money) };
  }));
  // Now stand in the gap and wait for a clear sill.
  await p.mouse.click(pass.door.x, pass.door.y + 40);
  await sleep(2400);
  for (let n = 0; n < 90; n += 1) {
    const st = await p.evaluate(() => {
      const g = window.bunsikDev();
      return { in: !!g.kitchenView, clear: !g.player.carry && !g.kitchen.shelf.length };
    });
    if (st.in) break;
    if (st.clear) await p.keyboard.press('Space');
    await sleep(220);
  }
  const inside = await p.evaluate(() => !!window.bunsikDev().kitchenView);
  console.log('주방 진입', inside);
  if (inside) {
    await p.mouse.click(640, 500);
    await sleep(13000);
    await p.mouse.click(380, 500);
    await sleep(5000);
    await p.mouse.click(900, 500);
    await sleep(5000);
  }
  await sleep(1200);
  await ctx.close();
  await b.close();
})();
