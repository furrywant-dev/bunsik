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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page. Returns where the owner should go next, and why.
const PLAN = `() => {
  const g = window.bunsikDev && window.bunsikDev();
  if (!g || g.phase !== 'playing') return null;
  const pl = g.player;
  const live = g.parties.filter((p) => !p.gone);
  const near = (a) => Math.hypot(a.x - pl.x, a.y - pl.y);
  const pick = (list) => list.sort((a, b) => near(a) - near(b))[0] || null;

  // Carrying an ingredient: the only useful place is the pan that cooks it.
  if (pl.carry && pl.carry.kind === 'ingredient') {
    const bin = g.kitchen.bins.find((b) => b.ingredient === pl.carry.id);
    const st = g.kitchen.stations.reduce((best, s) => (
      Math.abs(s.x - (bin ? bin.x : pl.x)) < Math.abs(best.x - (bin ? bin.x : pl.x))
        ? s : best), g.kitchen.stations[0]);
    return { x: st.x, y: st.y + 26, hold: 500, why: 'cook' };
  }

  // Carrying a dish: it can only be given to whoever ordered it next.
  if (pl.carry && pl.carry.kind === 'dish') {
    const p = pick(live.filter((q) => q.state === 'waiting'
      && q.ordered[q.servedCount] === pl.carry.dishId));
    if (p) return { x: p.x, y: p.y, hold: 450, why: 'serve' };
    return { x: pl.x, y: pl.y, hold: 600, why: 'hold' };
  }

  // A plate left on a station blocks the next one.
  const ready = g.kitchen.stations.filter((s) => s.output.length);
  if (ready.length) {
    const s = ready.sort((a, b) => near(a) - near(b))[0];
    return { x: s.x, y: s.y + 26, hold: 350, why: 'collect' };
  }

  const order = pick(live.filter((p) => p.state === 'awaiting_order'));
  if (order) return { x: order.x, y: order.y, hold: 450, why: 'order' };

  const bill = pick(live.filter((p) => p.state === 'billing'));
  if (bill) return { x: bill.x, y: bill.y, hold: 450, why: 'bill' };

  // A pan nobody is standing at barely cooks, so a dish dropped in and walked
  // away from never arrives. Stay with it: that is the game's whole bargain.
  const busy = g.kitchen.stations.filter((s) => s.queue.length);
  if (busy.length) {
    const s = busy.sort((a, b) => near(a) - near(b))[0];
    return { x: s.x, y: s.y + 26, hold: 1400, why: 'tend' };
  }

  // Nothing to hand over: start whatever the room is waiting on.
  const queued = new Set();
  for (const s of g.kitchen.stations) for (const d of s.queue) queued.add(d);
  const wanted = [];
  for (const p of live) {
    if (p.state !== 'waiting') continue;
    const d = p.ordered[p.servedCount];
    if (d) wanted.push(d);
  }
  const todo = wanted.find((d) => !queued.has(d)) || wanted[0];
  if (todo) {
    const bin = g.kitchen.bins.find((b) => b.dish === todo);
    if (bin) return { x: bin.x, y: bin.y + 26, hold: 300, why: 'fetch' };
  }

  // A quiet moment: wait where the pans are.
  const st = g.kitchen.stations[Math.floor(g.kitchen.stations.length / 2)];
  return { x: st.x, y: st.y + 40, hold: 600, why: 'wait' };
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
  const picks = await page.evaluate(async () => {
    const S = await import('/src/render/start.js');
    const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
    return { staff: mid(S.opsRect(0, 1, 3)), open: mid(S.OPEN_BUTTON) };
  });
  await page.mouse.click(picks.staff.x, picks.staff.y);
  await page.waitForTimeout(400);
  await page.mouse.click(picks.open.x, picks.open.y);
  await page.waitForTimeout(1500);

  let at = { x: 640, y: 420 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  const until = Date.now() + SECONDS * 1000;
  const tally = {};
  while (Date.now() < until) {
    const step = await page.evaluate((src) => eval(src)(), PLAN);
    if (!step) { await sleep(500); continue; }
    tally[step.why] = (tally[step.why] || 0) + 1;
    const travel = Math.hypot(step.x - at.x, step.y - at.y) / SPEED * 1000 + 220;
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
