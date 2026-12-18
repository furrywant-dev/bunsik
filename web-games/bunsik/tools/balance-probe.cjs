// Plays the shop headlessly and reports what a day actually earns.
//
// The numbers in src/data are a guess until somebody plays against them, and
// the rent was never charged, so nothing in the shop has ever been balanced
// against its largest fixed cost. This measures: it opens each size of room,
// plays the same way in each, and prints takings, costs and net per day.
//
// What it measures is a floor, not a ceiling. The driver is a plain set of
// rules — serve whoever the plate belongs to, keep a pan company, take the
// nearest order — and a person who knows the shop will beat it. Read a day it
// cannot make pay as a day that is too hard, not as a day that is fair.
//
//   python3 -I dev-server.py &
//   node tools/balance-probe.cjs [days]
const { chromium } = require('playwright');

const DAYS = Number(process.argv[2] || 2);
const SPEED = 285;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PLAN = `() => {
  const g = window.bunsikDev && window.bunsikDev();
  if (!g || g.phase !== 'playing') return null;
  const pl = g.player;
  const live = g.parties.filter((p) => !p.gone);
  const near = (a) => Math.hypot(a.x - pl.x, a.y - pl.y);
  const pick = (list) => list.sort((a, b) => near(a) - near(b))[0] || null;

  if (pl.carry && pl.carry.kind === 'ingredient') {
    const bin = g.kitchen.bins.find((b) => b.ingredient === pl.carry.id);
    const at = bin ? bin.x : pl.x;
    const st = g.kitchen.stations.reduce((best, s) => (
      Math.abs(s.x - at) < Math.abs(best.x - at) ? s : best), g.kitchen.stations[0]);
    return { x: st.x, y: st.y + 26, hold: 500, why: 'cook' };
  }
  if (pl.carry && pl.carry.kind === 'dish') {
    const p = pick(live.filter((q) => q.state === 'waiting'
      && q.ordered[q.servedCount] === pl.carry.dishId));
    if (p) return { x: p.x, y: p.y, hold: 450, why: 'serve' };
    const bin = g.kitchen.bins[0];
    return { x: bin.x, y: bin.y + 26, hold: 400, why: 'putback' };
  }
  const ready = g.kitchen.stations.filter((s) => s.output.length);
  if (ready.length) {
    const s = ready.sort((a, b) => near(a) - near(b))[0];
    return { x: s.x, y: s.y + 26, hold: 350, why: 'collect' };
  }
  const order = pick(live.filter((p) => p.state === 'awaiting_order'));
  if (order) return { x: order.x, y: order.y, hold: 450, why: 'order' };
  const bill = pick(live.filter((p) => p.state === 'billing'));
  if (bill) return { x: bill.x, y: bill.y, hold: 450, why: 'bill' };
  const busy = g.kitchen.stations.filter((s) => s.queue.length);
  if (busy.length) {
    const s = busy.sort((a, b) => near(a) - near(b))[0];
    return { x: s.x, y: s.y + 26, hold: 1400, why: 'tend' };
  }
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
  const st = g.kitchen.stations[Math.floor(g.kitchen.stations.length / 2)];
  return { x: st.x, y: st.y + 40, hold: 600, why: 'wait' };
}`;

async function run(browser, sizeIndex, staffIndex, label) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem('bunsik.lang', 'en');
      localStorage.setItem('bunsik.audio', JSON.stringify({ sfx: false, music: false }));
    } catch { /* first run */ }
  });
  await page.goto('http://127.0.0.1:8777/index.html?dev=1');
  await page.waitForTimeout(2200);

  const picks = await page.evaluate(async ([si, hi]) => {
    const S = await import('/src/render/start.js');
    const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
    return { size: mid(S.sizeRect(si)), staff: mid(S.opsRect(0, hi, 3)), open: mid(S.OPEN_BUTTON) };
  }, [sizeIndex, staffIndex]);
  await page.mouse.click(picks.size.x, picks.size.y);
  await page.waitForTimeout(250);
  await page.mouse.click(picks.staff.x, picks.staff.y);
  await page.waitForTimeout(250);
  await page.mouse.click(picks.open.x, picks.open.y);
  await page.waitForTimeout(1200);

  const records = [];
  let at = { x: 640, y: 420 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  for (let day = 0; day < DAYS; day++) {
    for (;;) {
      const phase = await page.evaluate(() => {
        const g = window.bunsikDev();
        return { phase: g.day.phase, record: g.day.record, money: g.wallet.money };
      });
      if (phase.phase === 'settlement') {
        records.push({ ...phase.record, money: phase.money });
        break;
      }
      const step = await page.evaluate((src) => eval(src)(), PLAN);
      if (!step) { await sleep(400); continue; }
      const travel = Math.hypot(step.x - at.x, step.y - at.y) / SPEED * 1000 + 220;
      // The game lets go of the pointer when its window loses focus, which is
      // right for a player and fatal here: every page these runs open steals
      // focus from the ones already going, and a probe whose finger has been
      // lifted stands still for the rest of the day and reports nothing. Put
      // the finger back down whenever the game says it is up.
      const held = await page.evaluate(async () => {
        const I = await import('/src/input.js');
        return I.input.pointer.active;
      });
      if (!held) {
        await page.mouse.move(at.x, at.y);
        await page.mouse.down();
      }
      await page.mouse.move(step.x, step.y, { steps: 6 });
      await sleep(travel + step.hold);
      at = step;
    }
    // Open tomorrow without buying anything: the first days are what matters.
    await page.mouse.up();
    const next = await page.evaluate(async () => {
      const S = await import('/src/render/settlement.js');
      const b = S.NEXT_BUTTON;
      return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    });
    await page.mouse.click(next.x, next.y);
    await page.waitForTimeout(1500);
    at = { x: 640, y: 420 };
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
  }
  await page.mouse.up();
  await ctx.close();
  return { label, records };
}

(async () => {
  const browser = await chromium.launch({ args: ['--hide-scrollbars'] });
  const jobs = [
    run(browser, 0, 0, 'small, no staff'),
    run(browser, 1, 0, 'mid, no staff'),
    run(browser, 1, 1, 'mid, one part-timer'),
    run(browser, 2, 0, 'large, no staff'),
    run(browser, 2, 1, 'large, one part-timer'),
  ];
  for (const out of await Promise.all(jobs)) {
    console.log('\n== ' + out.label);
    for (const r of out.records) {
      console.log(`  day ${r.number}  revenue ${r.revenue}  costs ${r.wages}`
        + `  net ${r.net}  served ${r.served}  walkouts ${r.walkouts}`
        + `  in hand ${r.money}`);
    }
  }
  await browser.close();
})();
