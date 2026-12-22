// Uso: node render.js [frames_dir] [fps] [solo tiempos separados por coma]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2] || 'frames', fps = +(process.argv[3] || 30), only = process.argv[4];
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve('index.html') + '?render'); await p.evaluate(() => window.ready);
  const times = only ? only.split(',').map(Number) : [...Array(Math.round(39 * fps)).keys()].map(i => i / fps);
  for (let i = 0; i < times.length; i++) {
    await p.evaluate(t => window.render(t), times[i]);
    await p.screenshot({ path: `${out}/${only ? 't' + times[i] : String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 94 });
  }
  await b.close();
})();
