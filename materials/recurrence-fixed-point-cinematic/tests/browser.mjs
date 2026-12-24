import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=process.env.APP_URL||'http://127.0.0.1:8899/materials/recurrence-fixed-point-cinematic/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  const atlasResponse=page.waitForResponse(response=>/cinema-atlas.*\.png/.test(response.url()));
  await page.goto(url);
  assert.equal((await atlasResponse).status(),200);
  const screen=page.locator('#screen');
  const seek=async t=>page.locator('#seek').evaluate((el,t)=>{el.value=String(t);el.dispatchEvent(new Event('input'))},t);
  const chapter=page.locator('#chapters button');
  for(let index=0;index<8;index++){
    await chapter.nth(index).click();
    assert.equal(await screen.getAttribute('data-scene'),String(index));
  }
  for(const [t,formula] of [[8.5,'6'],[11,'6+6+6=18'],[14,'18-4'],[18,'18-4=14'],[43,'c=2'],[53,'6-2=4'],[57,'14-2=12'],[62,'38-2=36'],[74,'3b_n'],[82,'+2']]){
    await seek(t);
    assert.ok((await page.locator('#hologram .main-formula annotation').first().textContent()).includes(formula),String(t));
  }
  for(const [time,text] of [[11,'6個が3組で18個'],[14,'4個だけを取り出す'],[18,'6個・6個・2個'],[43,'2 → 6 → 2'],[57,'4 → 12'],[62,'12 → 36'],[82,'最後に2を足せば']]){
    await seek(time);
    assert.ok((await page.locator('#caption').innerText()).includes(text),text);
  }
  assert.ok((await page.locator('#hologram annotation').allTextContents()).some(tex=>tex==='a_2=12+2=14'));
  await seek(89.4);
  await page.getByRole('button',{name:/^PLAY/}).click();
  await page.waitForFunction(()=>document.querySelector('#seek').value==='90');
  const replay=await page.evaluate(()=>{
    document.querySelector('#replay').click();
    const current=document.querySelector('#seek').value;
    const label=document.querySelector('#play').getAttribute('aria-label');
    document.querySelector('#play').click();
    return {current,label};
  });
  assert.equal(replay.current,'0');
  assert.match(replay.label,/PAUSE/);
  const at=await page.locator('#seek').inputValue();
  await page.waitForTimeout(160);
  assert.equal(await page.locator('#seek').inputValue(),at);
  for(const viewport of [{width:1024,height:768},{width:390,height:844},{width:844,height:390}]){
    await page.setViewportSize(viewport);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('link',{name:'30秒・縦型'}).click();
  assert.equal(await chapter.count(),7);
  const box=await screen.boundingBox();
  assert.ok(Math.abs(box.width/box.height-9/16)<.007);
  await seek(27);
  assert.ok((await page.locator('#hologram .main-formula annotation').first().textContent()).includes('n-1'));
  await page.getByRole('link',{name:'自分で動かす'}).click();
  const sample=()=>page.locator('#terms strong').allTextContents();
  assert.deepEqual((await sample()).slice(0,4),['6','14','38','110']);
  await page.getByRole('button',{name:'固定点を探す'}).click();
  assert.ok((await page.locator('#proof annotation').last().textContent()).endsWith('=2'));
  await page.getByRole('button',{name:'cから見る'}).click();
  assert.deepEqual((await sample()).slice(0,4),['4','12','36','108']);
  await page.getByRole('button',{name:'左右に往復'}).click();
  assert.match(await page.locator('#behavior').innerText(),/左右/);
  await page.locator('#p').fill('1');
  assert.match(await page.locator('#behavior').innerText(),/固定点がなく/);
  assert.ok(await page.locator('#relative').isDisabled());
  await page.locator('#q').fill('0');
  assert.match(await page.locator('#behavior').innerText(),/すべての値が固定点/);
  await page.locator('#p').fill('');
  assert.ok(await page.locator('#find').isDisabled());
  await page.getByRole('button',{name:'初期状態に戻す'}).click();
  assert.deepEqual((await sample()).slice(0,4),['6','14','38','110']);
  assert.equal(await page.locator('.katex-error').count(),0);
  assert.deepEqual(errors,[]);
  if(process.env.VERIFY_MP4==='1'){
    for(const path of await page.locator('.downloads a').evaluateAll(links=>links.map(link=>link.href))){
      const response=await page.request.get(path,{headers:{Range:'bytes=0-1023'}});
      assert.ok([200,206].includes(response.status()),path);
      assert.ok((await response.body()).subarray(0,48).includes(Buffer.from('ftyp')),path);
    }
  }
  if(process.env.VERIFY_CATALOG==='1'){
    await page.goto(new URL('../../',url).href);
    await page.getByRole('searchbox',{name:'教材を検索'}).fill('漸化式から一般項を求める');
    const card=page.getByRole('link',{name:'漸化式から一般項を求めるを開く',exact:true});
    assert.ok((await card.getAttribute('href')).includes('recurrence-fixed-point-cinematic'));
    const image=card.locator('..').locator('img');
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(img=>img.decode());
    assert.equal(await image.evaluate(img=>img.naturalWidth),640);
  }
  if(process.env.SCREENSHOTS){
    await mkdir(process.env.SCREENSHOTS,{recursive:true});
    await page.setViewportSize({width:1280,height:720});
    await page.goto(url+'?render=1');
    await page.waitForFunction(()=>window.recurrenceFilm);
    for(const [name,t] of [['encounter',3],['copies',12],['remove',15.5],['remaining',18],['city',30],['fixed',43],['distance',62],['geometric',74],['finale',82]]){
      await seek(t);
      await page.screenshot({path:process.env.SCREENSHOTS+'/'+name+'.png'});
    }
  }
  const motionPage=await browser.newPage({viewport:{width:960,height:540}});
  await motionPage.goto(url+'?render=1&film=90');
  await motionPage.waitForFunction(()=>window.recurrenceFilm);
  await motionPage.evaluate(()=>window.recurrenceFilm.ready);
  const frame=t=>motionPage.evaluate(async t=>{
    window.recurrenceFilm.seek(t);
    const data=await new Promise(resolve=>document.querySelector('#film').toBlob(resolve));
    const bytes=await data.arrayBuffer();
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    return [...new Uint8Array(hash)].join(',');
  },t);
  await frame(12.1);
  const initial=await frame(12.1);
  assert.notEqual(await frame(12.24),initial,'Particles move between frames in the same cue');
  assert.equal(await frame(12.1),initial,'Seeking restores the particle field');
  await motionPage.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await frame(12.1),await frame(12.12),'Reduced motion holds the field within the cue');
  await motionPage.close();
  if(process.env.REAL_TIME==='1'){
    await page.goto(url);
    await page.getByRole('button',{name:/^PLAY/}).click();
    await page.waitForFunction(()=>document.querySelector('#seek').value==='90',{},{timeout:105000});
    assert.equal(await page.locator('#counter').innerText(),'シーン 8 / 8');
  }
  console.log('8場面、字幕と式、再生操作、9:16、3つのモバイル相当画面、入力と固定点を確認しました。');
} finally {await browser.close()}
