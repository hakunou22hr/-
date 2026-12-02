import katex from 'katex'
import 'katex/dist/katex.min.css'
import './style.css'
import { conditions, circleMilestones, minR, maxR, mix, smooth } from './math.mjs'
import { drawDiagram } from './film.mjs'
import videoUrl from './media/lesson.mp4?url'
import posterUrl from './media/poster.jpg?url'

const tex=source=>katex.renderToString(source)
const minStatus=`最初の接点 H。k の最小値は ${tex(String.raw`\frac{16}{5}`)}。`
const maxStatus=`最遠点 C。k の最大値は ${tex(String.raw`\frac{45}{4}`)}。`
const chapters=[[10,'半平面'],[26,'三角形 D'],[35,'円に読み替える'],[54,'最小値'],[75,'最大値']]
document.querySelector('#app').innerHTML=`
<header class="top"><a href="../../">↖ 教材ライブラリ</a><nav aria-label="教材内リンク"><a href="#film">映像</a><a href="#experiment">操作実験</a><a href="#solution">解説</a></nav></header>
<main>
  <section id="film" class="hero" aria-labelledby="title">
    <div class="intro">
      <p class="eyebrow">数学Ⅱ <span></span> 例題110</p>
      <h1 id="title">最初に<br class="hero-break">触れる円</h1>
      <p class="lead">三角形の領域の中で、<br class="wide">原点に最も近い点と遠い点を探そう。</p>
      <a class="button primary" href="#experiment">円を動かす <span aria-hidden="true">↓</span></a>
    </div>
    <div class="media">
      <div class="movie"><video controls playsinline preload="metadata" src="${videoUrl}" poster="${posterUrl}" aria-label="90秒の解説動画"></video></div>
      <div class="media-meta"><span>90秒の解説動画</span><a href="${videoUrl}" download="領域と最大最小-例題110.mp4">MP4を保存 ↓</a></div>
      <nav class="chapters" aria-label="映像の場面">${chapters.map(([t,name])=>`<button type="button" data-time="${t}">${name}</button>`).join('')}</nav>
    </div>
  </section>
  <section class="problem" aria-labelledby="problem-title">
    <div><p class="eyebrow">問題</p><h2 id="problem-title">領域と最大・最小</h2></div>
    <div class="problem-copy">${tex(String.raw`\begin{cases}4x+y\leqq9\\x+2y\geqq4\\2x-3y\geqq-6\end{cases}`)}<p>を満たす点 ${tex('(x,y)')} を動かすとき、${tex('x^2+y^2')} の最大値と最小値を求めよ。</p></div>
  </section>
  <section id="experiment" aria-labelledby="experiment-title">
    <div class="section-title"><div><p class="eyebrow">操作実験</p><h2 id="experiment-title">原点から、円を広げる</h2></div><p>3条件の共通部分が金色の領域 D。</p></div>
    <div class="workspace">
      <div class="plot"><canvas aria-label="3つの半平面と三角形D、原点中心の円。半径は横のスライダーで変更できます。" role="img"></canvas></div>
      <div class="controls">
        <div class="readings"><div><small>半径 r</small><output id="r"></output></div><div><small>k = r²</small><output id="k"></output></div></div>
        <p id="status" role="status"></p>
        <label class="range-label" for="radius">円の半径</label>
        <input id="radius" type="range" min="0" max="4.05" step="any" value="1.1">
        <div class="actions"><button type="button" id="play">円を広げる</button><button type="button" id="reset">リセット</button></div>
        <div class="actions contacts"><button type="button" id="min">最初の接点へ</button><button type="button" id="max">最遠点へ</button></div>
        <fieldset><legend>半平面を重ねる</legend>
          ${conditions.map(({text,color},i)=>`<label style="--rule:${color}"><input type="checkbox" value="${i}" checked> ${tex(text.replace('≦',String.raw`\leqq`).replace('≧',String.raw`\geqq`))}</label>`).join('')}
        </fieldset>
      </div>
    </div>
  </section>
  <section id="solution" aria-labelledby="solution-title">
    <div class="section-title"><div><p class="eyebrow">解説</p><h2 id="solution-title">円の接点を、式で確かめる</h2></div></div>
    <div class="solutions">
      <details><summary>領域 D の頂点を求める</summary><p>境界線を2本ずつ連立すると、${tex(String.raw`A(2,1),\ B(0,2),\ C\left(\tfrac32,3\right)`)}。3つの不等式の共通部分は、この三角形の周と内部。</p></details>
      <details><summary>最小値は、辺に初めて接するとき</summary><p>原点から辺 AB の直線 ${tex('x+2y=4')} に下ろした垂線の足は ${tex(String.raw`H\left(\tfrac45,\tfrac85\right)`)}。H は辺 AB 上にあり、ここに円が最初に触れる。</p><p>${tex(String.raw`OH=\frac{4}{\sqrt5},\quad \min(x^2+y^2)=OH^2=\frac{16}{5}`)}</p></details>
      <details><summary>最大値は、最後の頂点に届くとき</summary><p>${tex(String.raw`OA^2=5,\ OB^2=4,\ OC^2=\left(\tfrac32\right)^2+3^2=\tfrac{45}{4}`)}。3つの頂点を含む円盤は三角形全体を含むので、最遠点は C。</p></details>
      <details><summary>確認問題　半径が 2 の円は領域 D と交わる？</summary><p>交わる。半径が 2 なら ${tex('k=4')} で、${tex(String.raw`\tfrac{16}{5}\leqq4\leqq\tfrac{45}{4}`)}。操作実験のスライダーでも確認できる。</p></details>
    </div>
  </section>
</main>
<footer><a href="../../">↖ 教材ライブラリ</a><span>数学Ⅱ　領域と最大・最小</span></footer>`

const select=s=>document.querySelector(s)
const video=select('video')
for(const button of document.querySelectorAll('[data-time]')){
  button.onclick=()=>{
    video.currentTime=Number(button.dataset.time)
    video.play().catch(()=>{})
    video.focus({preventScroll:true})
  }
}

const canvas=select('canvas'),ctx=canvas.getContext('2d')
const slider=select('#radius'), status=select('#status'), play=select('#play')
const toggles=[...document.querySelectorAll('fieldset input')]
let radius=1.1,animation=0,burstFrame=0,hit,statusMarkup
const focusFor=()=>radius===minR?'min':radius===maxR?'max':undefined
function draw(){
  const {width:w,height:h}=canvas
  ctx.fillStyle='#0d1724';ctx.fillRect(0,0,w,h)
  const dpr=Math.min(window.devicePixelRatio||1,2)
  ctx.save();ctx.scale(dpr,dpr)
  const cw=w/dpr,ch=h/dpr
  const scale=Math.min((cw-64)/5.03,(ch-62)/4.48)
  const project=([x,y])=>[(cw-5.03*scale)/2+(x+.75)*scale,(ch-4.48*scale)/2+(3.83-y)*scale]
  const active=toggles.map(input=>input.checked)
  const time=performance.now()/1000
  const impact=hit&&time-hit.start<1.1?{contact:hit.contact,age:time-hit.start}:undefined
  drawDiagram(ctx,{project,radius,active,time,impact,growing:Boolean(animation),focus:active.every(Boolean)?focusFor():undefined})
  ctx.restore()
  select('#r').textContent=radius.toFixed(2)
  select('#k').textContent=(radius*radius).toFixed(2)
  const text=!active.every(Boolean)?'3条件を重ねると領域 D が見える。':radius===minR?minStatus:radius===maxR?maxStatus:radius<minR?'円はまだ領域 D に届いていない。':radius>maxR?'円は領域 D 全体より外側にある。':impact&&radius===impact.contact.radius&&['A','B'].includes(impact.contact.key)?`頂点 ${impact.contact.key} に到達。さらに円を広げてみよう。`:'円と領域 D に共有点がある。'
  if(statusMarkup!==text){
    status.innerHTML=text
    statusMarkup=text
  }
}
new ResizeObserver(()=>{
  const dpr=Math.min(window.devicePixelRatio||1,2)
  const box=canvas.getBoundingClientRect()
  canvas.width=Math.max(1,Math.round(box.width*dpr));canvas.height=Math.max(1,Math.round(box.height*dpr))
  draw()
}).observe(canvas)
function stop(){
  cancelAnimationFrame(animation);animation=0;play.textContent='円を広げる'
}
function clearBurst(){
  cancelAnimationFrame(burstFrame);burstFrame=0;hit=undefined
}
function startBurst(contact){
  hit={contact,start:performance.now()/1000}
  if(burstFrame)return
  const tick=now=>{
    burstFrame=0
    draw()
    if(hit&&now/1000-hit.start<1.1)burstFrame=requestAnimationFrame(tick)
  }
  burstFrame=requestAnimationFrame(tick)
}
function setRadius(value,{force=false,quiet=false}={}){
  if(!quiet&&toggles.every(input=>input.checked)){
    const crossed=circleMilestones.filter(({radius:r})=>(radius<r&&value>=r)||(radius>r&&value<=r)||(force&&value===r))
    const contact=value>=radius?crossed.at(-1):crossed[0]
    if(contact)startBurst(contact)
  }
  radius=value
  slider.value=String(value)
  draw()
}
slider.oninput=()=>{
  stop()
  const value=Number(slider.value)
  const near=circleMilestones.find(contact=>Math.abs(value-contact.radius)<.022)
  setRadius(near?.radius??value)
}
toggles.forEach(input=>{input.onchange=()=>{clearBurst();draw()}})
select('#reset').onclick=()=>{stop();clearBurst();toggles.forEach(input=>{input.checked=true});setRadius(1.1,{quiet:true})}
select('#min').onclick=()=>{stop();toggles.forEach(input=>{input.checked=true});setRadius(minR,{force:true})}
select('#max').onclick=()=>{stop();toggles.forEach(input=>{input.checked=true});setRadius(maxR,{force:true})}
play.onclick=()=>{
  if(animation){stop();return}
  toggles.forEach(input=>{input.checked=true})
  clearBurst()
  if(radius>=maxR)setRadius(.5,{quiet:true})
  play.textContent='一時停止'
  const legs=[]
  let from=radius,cursor=0
  for(const contact of circleMilestones.filter(item=>item.radius>radius)){
    const reach=cursor+Math.max(.37,(contact.radius-from)*1.2)
    const hold=reach+.66
    legs.push({from,to:contact.radius,start:cursor,reach,hold})
    from=contact.radius;cursor=hold
  }
  const start=performance.now()
  const tick=now=>{
    const elapsed=(now-start)/1000
    const leg=legs.find(item=>elapsed<item.hold)
    if(!leg){setRadius(maxR);stop();return}
    setRadius(elapsed>=leg.reach?leg.to:mix(leg.from,leg.to,smooth((elapsed-leg.start)/(leg.reach-leg.start))))
    animation=requestAnimationFrame(tick)
  }
  animation=requestAnimationFrame(tick)
}
