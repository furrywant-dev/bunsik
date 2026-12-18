// Drives tools/sound-preview.html in a headless browser and writes the result
// out as one wav, each sound followed by a short gap, in the order it prints.
//
//     python3 dev-server.py &
//     node tools/sound-preview.cjs /somewhere/sounds.wav
//
// The peak column is what matters: a sound near zero will not be heard over
// the rest of the shop, and one near one will crackle when it lands on top of
// another.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto('http://localhost:8777/tools/sound-preview.html', { waitUntil: 'networkidle' });
  await p.waitForFunction(() => window.__done, null, { timeout: 60000 })
        .catch(() => errs.push('render never finished'));
  if (errs.length) { console.log('ERRORS:', errs.join(' | ')); await b.close(); return; }
  const { wav, report, order } = await p.evaluate(() =>
    ({ wav: window.__wav, report: window.__report, order: window.__order }));
  const out = process.argv[2] || 'bunsik-sounds.wav';
  fs.writeFileSync(out, Buffer.from(wav, 'base64'));
  console.log('wrote', out);
  console.log('order:', order.join(' > '));
  console.table(report);
  await b.close();
})();
