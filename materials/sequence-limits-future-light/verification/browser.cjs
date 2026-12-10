const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const path=process.env.CHECK_OUTPUT_DIR||'work/sequence-limits-check';
mkdirSync(path,{recursive:true});
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const url=process.env.LESSON_URL||'http://localhost:5173/materials/sequence-limits-future-light/';
if(process.env.VERIFY_PUBLISHED) {
 const catalog=await browser.newPage();
 const library=new URL('../../',url).href;
 assert.equal((await catalog.goto(library,{waitUntil:'domcontentloaded'})).status(),200);
 await catalog.locator('a[href*="sequence-limits-future-light"]').first().waitFor({state:'attached'});
 await catalog.close();
}
const response=await page.goto(url,{waitUntil:'networkidle'});
assert.equal(response.status(),200);
if(process.env.VERIFY_PUBLISHED) {
 const {readFileSync}=require('node:fs');
 const {createHash}=require('node:crypto');
 const {join}=require('node:path');
 const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
 for(const [id,duration] of [['film-download',150],['reel-download',30]]){
  await page.locator('#'+id+'[href]').waitFor({state:'attached'});
  const href=await page.locator('#'+id).evaluate(el=>el.href);
  const asset=await page.request.get(href,{timeout:60000});
  assert.equal(asset.status(),200);
  assert.equal(hash(await asset.body()),hash(readFileSync(join(__dirname,'..','films',`future-light-${duration}s.mp4`))));
 }
}
const seek=async time=>{
 await page.locator('#seek').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'));},time);
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
};
for(const [i,t] of [1,21,45,68,90,111,128,144].entries()){
 await seek(t);
 assert.match(await page.locator('#scene-count').innerText(),new RegExp('0'+(i+1)));
 await page.locator('#player').screenshot({path:path+'/scene-'+(i+1)+'.png'});
}
await seek(30);
await page.locator('#film-caption .mfrac').waitFor({state:'visible'});
assert.match(await page.locator('#film-caption').innerText(),/0.01や0.001/);
await page.locator('#player').screenshot({path:path+'/scene-2-fraction.png'});
await seek(42);
await page.locator('#film-caption .mfrac').waitFor({state:'visible'});
await seek(57);
assert.match(await page.locator('#film-caption').innerText(),/目盛りの間隔を縮め/);
await page.locator('#player').screenshot({path:path+'/scene-4-scale.png'});
const canvasFrame=id=>page.locator(id).evaluate(el=>el.toDataURL());
await seek(21);
const initialView=await canvasFrame('#film-world');
const surface=await page.locator('#film-world').boundingBox();
await page.mouse.move(surface.x+surface.width/2,surface.y+surface.height/2);
await page.mouse.down();
await page.mouse.move(surface.x+surface.width/2+90,surface.y+surface.height/2-30,{steps:5});
await page.mouse.up();
await page.waitForFunction(before=>document.querySelector('#film-world').toDataURL()!==before,initialView);
assert.equal(Number(await page.locator('#seek').inputValue()),21);
await page.locator('#reset-film-view').click();
await page.waitForFunction(before=>document.querySelector('#film-world').toDataURL()===before,initialView);
await seek(149.8);
await page.locator('#play-film').click();
await page.waitForURL('**/#lab');
assert.equal(await page.locator('#sequence option').count(),12);
await page.locator('#lab-world').waitFor({state:'visible'});
const labN=await page.locator('#n-value').inputValue();
const stillTerm=await canvasFrame('#lab-world');
await page.waitForFunction(before=>document.querySelector('#lab-world').toDataURL()!==before,stillTerm);
assert.equal(await page.locator('#n-value').inputValue(),labN);
await page.locator('#light-motion').uncheck();
await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const stopped=await canvasFrame('#lab-world');
await page.waitForTimeout(130);
assert.equal(await canvasFrame('#lab-world'),stopped);
await page.locator('#light-motion').check();
await page.selectOption('#sequence','7');await page.selectOption('#compare','6');
await page.locator('#n').evaluate(el=>{el.value=6;el.dispatchEvent(new Event('input'));});
assert.equal(await page.locator('#n-value').inputValue(),'1000000');
await page.selectOption('#epsilon','0.001');
await page.locator('#analysis').getByText(/1,001/).waitFor();
await page.selectOption('#parity','odd');
await page.selectOption('#view','2D');
await page.locator('#graph').waitFor({state:'visible'});
await page.selectOption('#sequence','3');
await page.locator('#threshold').fill('100');
await page.locator('#analysis').getByText(/n ≥ 11/).waitFor();
await page.locator('#show-class').uncheck();
await page.waitForTimeout(100);
assert(!((await page.locator('#analysis').innerText()).includes('正の無限大への発散')));
await page.locator('#reset').click();
assert.equal(await page.locator('#n-value').inputValue(),'1');
await page.locator('a[href="#quiz"]').click();
assert.equal(await page.locator('#question option').count(),10);
await page.selectOption('#question','8');
await page.locator('input[value=finite]').check();
await page.locator('#answer').click();
assert.match(await page.locator('#feedback').innerText(),/着目するところ.*振動/s);
assert.equal(await page.locator('#quiz-world').isVisible(),true);
for(const [width,height] of [[390,844],[768,1024]]) {
 await page.setViewportSize({width,height});
 await page.locator('a[href="#reel"]').click();
 await seek(24);
 const dimensions=await page.locator('#player').boundingBox();
 assert(Math.abs(dimensions.width/dimensions.height-9/16)<.01);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:path+'/portrait-'+width+'.png'});
 await page.locator('nav a[href="#lab"]').click();
 await page.locator('#lab-world').waitFor({state:'visible'});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}
assert.deepEqual(errors,[]);
await browser.close();
console.log('PASS: eight scenes, playback, 12 sequences, controls, quiz and two mobile viewports');
})().catch(e=>{console.error(e);process.exit(1)});
