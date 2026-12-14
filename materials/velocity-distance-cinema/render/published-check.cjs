const { createRequire } = require('node:module');
const req = createRequire(__filename);
const { chromium } = req(
  process.env.PLAYWRIGHT_MODULE_PATH || 'playwright'
);
const fs = require('node:fs/promises');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');

const crumbs = [];
const mark = value => crumbs.push(value);

(async () => {
  const base =
    process.env.LESSON_BASE_URL ||
    'https://hakunou22hr.github.io/-/';

  const out =
    process.env.VERIFY_OUTPUT ||
    'work/velocity-public';

  await fs.mkdir(out, { recursive: true });

  const executablePath =
    process.env.CHROMIUM_PATH ||
    [
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
    ].find(existsSync);

  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: [
      '--no-sandbox',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });

  try {
    const page = await browser.newPage({
      viewport: {
        width: 1920,
        height: 1080,
      },
      acceptDownloads: true,
    });

    const errors = [];

    page.on('pageerror', error => {
      errors.push(error.message);
    });

    const response = await page.goto(
      base + 'materials/velocity-distance-cinema/',
      { waitUntil: 'networkidle' }
    );

    assert.equal(response.status(), 200);
    mark('goto-ok');

    await page.waitForFunction(() => window.filmReady);
    mark('ready-ok');

    await page.evaluate(() => document.fonts.ready);

    for (let i = 0; i < 6; i++) {
      await page.evaluate(
        time => window.renderFilm(time),
        i * 15 + (i === 2 ? 13 : 9)
      );

      if (i === 2) {
        assert.equal(
          await page.locator('#value').textContent(),
          '38/3 ≈ 12.667'
        );
      }

      assert.equal(
        await page.evaluate(() => window.filmState.scene),
        i
      );

      assert.equal(
        await page.locator('.katex-error').count(),
        0
      );

      await page.screenshot({
        path: `${out}/scene-${i + 1}.jpg`,
        type: 'jpeg',
        quality: 85,
      });

      mark(`scene-${i}`);
    }

    const manifest = await (
      await page.request.get(
        base + 'media/velocity-distance/verification.json'
      )
    ).json();

    mark('manifest-ok');

    const videoLink = page.locator('#download');

    assert.equal(
      await videoLink.getAttribute('href'),
      'https://youtu.be/kszJZOy_KNY'
    );

    assert.equal(
      await videoLink.getAttribute('target'),
      '_blank'
    );

    mark('youtube-link-ok');

   

    await page.goto(
      base + 'media/velocity-distance/previews.html',
      { waitUntil: 'networkidle' }
    );

    assert.equal(
      await page.locator('figure img').count(),
      6
    );

    assert(
      await page.locator('figure img').evaluateAll(images =>
        images.every(image =>
          image.complete && image.naturalWidth > 0
        )
      )
    );

    mark('previews-ok');

    assert.deepEqual(errors, []);

    const report = {
  url: base,
  scenes: 6,
  youtubeLink: 'https://youtu.be/kszJZOy_KNY',
  previews: 6,
  errors,
  passed: true,
};

    await fs.writeFile(
      `${out}/report.json`,
      JSON.stringify(report, null, 2)
    );

    console.log(JSON.stringify(report));
  } finally {
    await browser.close();
  }
})().catch(error => {
  const message = (
    'DIAG crumbs=' +
    crumbs.join('>') +
    ' :: ' +
    (error.stack || error.message || String(error))
  )
    .replace(/\s+/g, ' ')
    .slice(0, 900);

  console.log(`::error::${message}`);
  console.error(error);
  process.exit(1);
});
