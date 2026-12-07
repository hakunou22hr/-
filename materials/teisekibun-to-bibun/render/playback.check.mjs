import{createRequire}from'node:module';import{mkdir,writeFile}from'node:fs/promises';import assert from'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=process.env.PLAYWRIGHT_MODULE_PATH?await import(process.env.PLAYWRIGHT_MODULE_PATH):require('playwright');
const origin=process.env.LESSON_ORIGIN||'http://127.0.0.1:4184',out=process.env.CHECK_OUTPUT_DIR||'/workspace/output/teisekibun-to-bibun/playback';await mkdir(out,{recursive:true});const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});const report=[];const crumbs=[];const mark=x=>crumbs.push(x);
const EDITIONS=[{seconds:90,id:'CB8HqxYBOLA',times:[12,23,40,65,85]},{seconds:30,id:'BpYveguofC8',times:[5,14,21,28]}];

try{for(const width of [1280,820,390]){const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push({message:e.message,stack:e.stack||''}));await page.goto(origin+'/materials/teisekibun-to-bibun/',{waitUntil:'domcontentloaded'});mark('goto'+width);await page.waitForFunction(()=>document.querySelectorAll('iframe.yt').length===2,null,{timeout:90000});mark('iframes'+width);assert.equal(await page.title(),'定積分と微分 ― ２種類の解法');assert.equal(await page.locator('iframe.yt').count(),2);await page.locator('.katex').first().waitFor();mark('katex'+width);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
for(let i=0;i<2;i++){const ed=EDITIONS[i];/* LIGHT CHECK (draft): verify the embed iframe itself (correct video ID in src) */const src=await page.locator('iframe.yt').nth(i).evaluate(f=>f.src);assert(src.includes('youtube.com/embed/'+ed.id),'embed src mismatch: '+src);report.push({viewportWidth:width,edition:ed.seconds,id:ed.id,embedVerified:true});}
for (const method of [0, 1]) {
  await page.locator(`[data-method="${method}"]`).click();
  for (let step = 0; step < 5; step += 1) {
    await page.locator('#next').click();
  }
  assert.match(await page.locator('#step-math annotation').last().textContent(), /sin x/);
  assert.equal(await page.locator('#next').isDisabled(), true);
  await page.locator('#back').click();
  assert.equal(await page.locator('#replay').isVisible(), true);
  await page.locator('#why summary').click();
  assert.equal(await page.locator('#reason').isVisible(), true);
}
await page.locator('#compare-toggle').click();
assert.equal(await page.locator('#comparison').isVisible(), true);
await page.locator('#input-x').evaluate((slider) => {
  slider.value = '-2.6';
  slider.dispatchEvent(new Event('input', { bubbles: true }));
});
assert.match(await page.locator('#orientation').textContent(), /左向き/);
assert.match(await page.locator('#values').textContent(), /-0\.516/);
assert.equal(await page.locator('#curves circle').count(), 2);
mark('interactive'+width);
const stage = page.locator('#geometry-stage');
const animation = stage.locator('canvas');
await stage.locator('fieldset:enabled').waitFor();
assert(await stage.locator('.geometry-classroom').isVisible());
assert(await animation.isHidden());
await stage.getByRole('button', {name:'光の回廊'}).click();
assert(await animation.isHidden());
assert(await stage.locator('.geometry-classroom').isVisible());
await stage.getByRole('button', {name:'積分の中の x と t'}).click();
assert(await animation.isVisible());
assert(await stage.locator('.geometry-classroom').isHidden());
const integralStill = await animation.evaluate(c => c.toDataURL());
await animation.focus();
await animation.press('ArrowRight');
await page.waitForFunction(before => document.querySelector('#geometry-stage canvas').toDataURL() !== before, integralStill);
await animation.press('Escape');
await stage.getByRole('button', {name:'正負の項を相殺'}).click();
assert.match(await stage.locator('#geometry-clock').textContent(), /^0:32/);
assert.match(await stage.locator('#geometry-detail').textContent(), /打ち消し/);
const still = await animation.evaluate(c => c.toDataURL());
await animation.focus();
await animation.press('ArrowRight');
await page.waitForFunction(before => document.querySelector('#geometry-stage canvas').toDataURL() !== before, still);
assert.match(await stage.locator('#geometry-clock').textContent(), /^0:32/);
await animation.press('Escape');
await page.waitForFunction(before => document.querySelector('#geometry-stage canvas').toDataURL() === before, still);
await stage.getByRole('button', {name:'再生',exact:true}).click();
await page.waitForFunction(() => Number(document.querySelector('#geometry-stage input[type="range"]').value) > 32.2);
await stage.getByRole('button', {name:'一時停止'}).click();
assert.notEqual(await animation.evaluate(c => c.toDataURL()),still);
await stage.locator('select').selectOption('30');
assert.equal(await animation.getAttribute('width'),'540');
assert.match(await stage.locator('.geometry-classroom').getAttribute('src'), /integral-geometry-30s\.mp4/);
await stage.locator('input[type=range]').evaluate((input) => {
  input.value = '6.9';
  input.dispatchEvent(new Event('input', {bubbles: true}));
});
assert(await stage.locator('.geometry-classroom').isVisible());
await stage.getByRole('button', {name:'光の回廊'}).click();
assert(await stage.locator('.geometry-classroom').isVisible());
await stage.getByRole('button', {name:'積分の中の x と t'}).click();
assert(await stage.locator('.geometry-classroom').isHidden());
await stage.getByRole('button', {name:'２つの解法が合流'}).click();
assert.match(await stage.locator('#geometry-clock').textContent(), /^0:25/);
mark('geometry-animation'+width);
for (const [selector, duration, videoWidth, videoHeight] of [
  ['#geometry-wide', 90, 1920, 1080],
  ['#geometry-tall', 30, 1080, 1920],
  ['#live-wide', 90, 1920, 1080],
  ['#live-vertical', 30, 1080, 1920],
]) {
  await page.waitForFunction(id => document.querySelector(id).readyState >= 1, selector);
  const player = page.locator(selector);
  const metadata = await player.evaluate(v => [v.duration, v.videoWidth, v.videoHeight, v.controls]);
  assert.deepEqual(metadata, [duration, videoWidth, videoHeight, true]);
  await player.evaluate(async v => {
    v.currentTime = v.duration / 2;
    v.muted = true;
    await v.play();
  });
  await page.waitForFunction(({ id, time }) => document.querySelector(id).currentTime > time + .15,
    { id: selector, time: duration / 2 });
  await player.evaluate(v => v.pause());
}
await page.locator('[data-film-time="44"]').click();
assert(Math.abs(await page.locator('#live-wide').evaluate(v => v.currentTime) - 44) < .1);
for (const selector of ['#live-instagram-download', '#geometry a[download]']) {
  for (const link of await page.locator(selector).all()) {
    assert.equal(await link.getAttribute('download'), '');
    const mp4 = await page.request.get(new URL(await link.getAttribute('href'), page.url()).href,
      {headers: {Range: 'bytes=0-31'}});
    assert([200,206].includes(mp4.status()));
    assert((await mp4.body()).subarray(0,32).toString().includes('ftyp'));
  }
}
mark('live-action'+width);

mark('embeds'+width);await page.locator('#films summary').click();await page.locator('[data-time="54"]').click();await page.waitForTimeout(500);await writeFile(out+'/diag-'+width+'.json',JSON.stringify({width,crumbs:[...crumbs],errors},null,2));assert.deepEqual(errors,[]);await page.screenshot({path:out+`/page-${width}.png`,fullPage:true});const original=page.locator('a.original');assert.equal(await original.getAttribute('href'),'https://youtu.be/UM8an6lsU70');const a=page.locator('#instagram-download');assert.equal(await a.getAttribute('href'),'https://youtu.be/BpYveguofC8');mark('links'+width);await page.close();}
const page=await browser.newPage();await page.goto(origin+'/');mark('portal');const search=page.locator('input[type="search"]');if(await search.count())await search.fill('定積分と微分');assert.equal(await page.locator('a[href*="materials/teisekibun-to-bibun"]').count(),1);await page.close();mark('card');await writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log('PASS PC and mobile: both live-action MP4s, old YouTube embed URLs, chapter controls, interactive steps, signed integral, tangent, KaTeX, YouTube links, library card');console.log(JSON.stringify(report));}catch(e){console.log('::error::DIAG crumbs='+crumbs.join('>')+' :: '+(e&&e.stack||e));throw e}finally{await browser.close()}
