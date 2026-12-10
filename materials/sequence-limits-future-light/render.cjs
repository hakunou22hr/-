const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const assert = require('node:assert/strict');

async function main() {
  const portrait = process.argv[2] === '30';
  const length = portrait ? 30 : 150;
  const base = process.env.LESSON_URL || 'http://localhost:5173/materials/sequence-limits-future-light/';
  const output = process.argv[3] || `future-light-${length}s.mp4`;
  const width = portrait ? 540 : 960;
  const height = portrait ? 960 : 540;
  const fps = 24;
  const startFrame = Number(process.env.START_FRAME || 0);
  const endFrame = Number(process.env.END_FRAME || fps*length);
  assert(Number.isInteger(startFrame) && Number.isInteger(endFrame) && startFrame>=0 && startFrame<endFrame && endFrame<=fps*length);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${base}?render#${portrait ? 'reel' : 'film'}`);
    await page.waitForFunction(() => typeof window.renderFrame === 'function');
    await page.evaluate(() => Promise.all([document.fonts.ready,window.renderAssetsReady]).then(() => undefined));
    const ffmpeg = spawn('ffmpeg', [
      '-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r',String(fps),'-i','-',
      '-an','-c:v','libx264','-threads','1','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',output,
    ], { stdio: ['pipe','ignore','inherit'] });
    const finished = once(ffmpeg, 'exit');
    try {
      for (let frame = startFrame; frame < endFrame; frame++) {
        await page.evaluate(t => window.renderFrame(t), frame / fps);
        const image = await page.screenshot({ type: 'jpeg', quality: 91, animations: 'disabled' });
        if (!ffmpeg.stdin.write(image)) await once(ffmpeg.stdin, 'drain');
        if (frame % (fps*15) === 0) console.log(`${frame / fps}s / ${length}s`);
      }
    } finally {
      ffmpeg.stdin.end();
    }
    assert.equal((await finished)[0], 0);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
