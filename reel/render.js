// Renderiza reel.html a reel.mp4 (1080x1920, 30 fps).
// Uso:  node render.js            -> vídeo completo
//       node render.js 1.5 9 20   -> solo capturas de esos segundos (preview-*.jpg)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.join(__dirname, 'reel.html') + '?render');
  await page.evaluate(() => window.ready);
  const fps = 30, dur = await page.evaluate(() => window.REEL_DURATION);
  const times = process.argv.slice(2).map(Number);
  if (times.length) {
    for (const t of times) { await page.evaluate(t => render(t), t);
      await page.screenshot({ path: `preview-${t}.jpg`, type: 'jpeg', quality: 80 }); }
    return browser.close();
  }
  const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow', '-movflags', '+faststart',
    'reel.mp4'], { stdio: ['pipe', 'ignore', 'inherit'] });
  const n = Math.round(dur * fps);
  for (let i = 0; i < n; i++) {
    await page.evaluate(t => render(t), i / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`frame ${i}/${n}`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await browser.close();
  console.log('Listo: reel.mp4');
})();
