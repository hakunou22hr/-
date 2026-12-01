import katex from 'katex'
import 'katex/dist/katex.min.css'
import './style.css'
import { Stage } from './worlds.mjs'
import { clamp, crossed, evaluate, family, format, models, tone } from './math.mjs'
import lessonUrl from './media/lesson.mp4?url'
import reelUrl from './media/reel.mp4?url'
import poster from './stills/68.jpg?url'
import reelPoster from './stills/reel.jpg?url'

const tex = value => katex.renderToString(value, { throwOnError: true })
const formula = (model, i) => tex(['f(x)=', "f'(x)=", "f''(x)="][i] + model.formula[i])
const app = document.querySelector('#app')
const timestamps = [
  [2,'教室'], [9,'凹凸と地形'], [18,'接線と回転リング'], [28,'傾きの変化率'],
  [38,'数式の変形'], [48,'3層のグラフ'], [58,'符号の境界'], [68,'変曲点'],
  [77,'座標と凹凸表'], [84,'光の橋'], [89,'教室への帰還'],
]
const stills = import.meta.glob('./stills/*.jpg', { eager:true, query:'?url', import:'default' })
const stillPath = seconds => stills[`./stills/${String(seconds).padStart(2,'0')}.jpg`]
const chapters = [
  ['rings',12,'回転方向の切り替え','接線の傾きにつれて金属リングが回転する。'],
  ['terrain',5,'空間の凹凸変形','第二次導関数の符号が、山と谷の形に表れる。'],
  ['glass',43,'3層のグラフ空間','原関数と2つの導関数を同じ x の光で結ぶ。'],
  ['turn',63,'変曲点での空間反転','凹凸が切り替わる瞬間に、金色の衝撃波が広がる。'],
]

app.innerHTML = `
<header class="site-header">
  <a href="../../" class="back"><span aria-hidden="true">↖</span> 教材ライブラリ</a>
  <nav aria-label="教材内リンク"><a href="#lesson">映画</a><a href="#lab">操作教材</a><a href="#practice">練習33</a></nav>
</header>
<main>
  <section class="hero" id="lesson" aria-labelledby="title">
    <div class="hero-copy">
      <p class="overline">数学Ⅲ <span></span> 微分法の応用</p>
      <h1 id="title">第二次導関数<br><span>と</span>変曲点</h1>
      <p class="intro">接線を動かし、傾きの変化から<br class="desktop">曲線の凹凸が切り替わる瞬間を見つけよう。</p>
      <a class="button primary" href="#lab">インタラクティブ教材を開く <span aria-hidden="true">↓</span></a>
    </div>
    <div class="screen">
      <div class="screen-tabs" role="group" aria-label="映像を選ぶ">
        <button id="wide" type="button" aria-pressed="true">90秒映画版</button>
        <button id="tall" type="button" aria-pressed="false">30秒Instagram版</button>
      </div>
      <div class="video-shell">
        <video id="movie" controls playsinline preload="metadata" src="${lessonUrl}" poster="${poster}" aria-label="90秒映画版"></video>
      </div>
      <div class="movie-controls">
        <button class="start" id="movie-play" type="button">90秒映画版を再生</button>
        <label for="movie-speed">再生速度</label>
        <select id="movie-speed"><option value=".5">0.5×</option><option value=".75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>
      </div>
      <div class="file-controls"><a href="${reelUrl}" download="第二次導関数と変曲点-30秒.mp4">30秒版 MP4をダウンロード <span aria-hidden="true">↓</span></a><span id="film-spec">16:9 · 90秒 · 無音</span></div>
    </div>
  </section>

  <section class="chapter-section" aria-labelledby="chapters-title">
    <h2 id="chapters-title">映像の場面を選ぶ</h2>
    <div class="chapter-grid">
      ${chapters.map(([key,seconds,title,description])=>`
        <button class="chapter" data-time="${seconds}" type="button">
          <span class="chapter-image"><img src="${stills[`./stills/${key}.jpg`]}" alt="" width="720" height="405" loading="lazy"><span aria-hidden="true">▶</span></span>
          <strong>${title}</strong><span class="chapter-description">${description}</span>
        </button>`).join('')}
    </div>
  </section>

  <section class="lesson-note" aria-labelledby="meaning">
    <div><p class="overline">第二次導関数の意義</p><h2 id="meaning">傾きを、もう一度微分する</h2></div>
    <p>第一次導関数 ${tex("f'(x)")} は接線の傾き、第二次導関数 ${tex("f''(x)=\\dfrac{d}{dx}f'(x)")} はその傾きの変化率。x が増える向きに接点を動かすと、${tex("f''(x)<0")} では傾きが減少して上に凸に、${tex("f''(x)>0")} では傾きが増加して下に凸になる。</p>
  </section>

  <section id="lab" class="section" aria-labelledby="lab-title">
    <div class="section-top">
      <div><p class="overline">例19</p><h2 id="lab-title">接線を動かして観察する</h2></div>
      <div class="math-title">${formula(models.example,0)}</div>
    </div>
    <div id="lab-mount"></div>
  </section>

  <section class="lesson-note" aria-labelledby="inflection">
    <div><p class="overline">変曲点と極値</p><h2 id="inflection">どの値が 0 になる？</h2></div>
    <div>
      <p>例19では ${tex("f''(x)=6(x-2)")} が x = 2 を境に負から正へ変わり、凹凸が反転する。変曲点は ${tex("(2,3)")}。その接線は ${tex("y=-3x+9")}。</p>
      <p>極大点 ${tex("(1,5)")} では ${tex("f'")} が正から負へ、極小点 ${tex("(3,1)")} では負から正へ変わる。どちらも接線は水平。</p>
    </div>
  </section>

  <section id="compare" class="section" aria-labelledby="compare-title">
    <div class="section-top">
      <div><p class="overline">比較実験</p><h2 id="compare-title">どちらも 0。どちらが変曲点？</h2></div>
      <p>2つのグラフで同じ x を動かして、<br class="desktop">0 の左右の符号を比べよう。</p>
    </div>
    <div class="comparison">
      <div class="comparison-grid">
        ${['cube','quartic'].map(key=>`<article class="compare-card" data-compare="${key}">
           <h3>${models[key].name}　${formula(models[key],0)}</h3>
           <canvas width="640" height="360" aria-label="${models[key].formula[0]} のグラフ"></canvas>
           <div class="compare-info"><span>${formula(models[key],1)}</span><span>${formula(models[key],2)}</span><output></output></div>
        </article>`).join('')}
      </div>
      <div class="comparison-controls"><label for="compare-x">共通の x <output id="compare-value"></output></label><input id="compare-x" type="range" min="-1.6" max="1.6" step=".01" value="-.65"><button id="compare-zero">x = 0</button></div>
      <p class="explanation">両方とも ${tex("f''(0)=0")}。x³ は負から正に変わるので原点が変曲点。x⁴ は両側で正なので、原点の前後で下に凸のまま。</p>
    </div>
  </section>

  <section id="practice" class="section" aria-labelledby="practice-title">
    <div class="section-top"><div><p class="overline">教科書 p.115</p><h2 id="practice-title">練習33</h2></div><p>手を動かしてから、解答を一段ずつ確認しよう。</p></div>
    <div class="exercise-list">
    ${['p1','p2','p3'].map((key,i)=>`<details class="exercise" data-exercise="${key}">
      <summary><span>問題 ${i+1}</span><span>${tex('y='+models[key].formula[0])}</span><span class="summary-action">問題を見る</span></summary>
      <div class="exercise-body"></div>
    </details>`).join('')}
    </div>
  </section>
  <section class="section frames" id="frames">
    <details><summary>制作フレームを見る（90秒版・11枚）</summary>
    <div class="frames-grid">${timestamps.map(([time,label])=>`<figure><a href="${stillPath(time)}"><img src="${stillPath(time)}" alt="${label}" loading="lazy"></a><figcaption><span>${time}秒</span> ${label}</figcaption></figure>`).join('')}</div></details>
  </section>
</main>
<footer><a href="../../">↖ 教材ライブラリ</a><span>数学Ⅲ　第二次導関数と変曲点</span></footer>
`

const $ = selector => document.querySelector(selector)
const movie = $('#movie')
const moviePlay = $('#movie-play')
let isReel = false
function movieLabel() {
  moviePlay.textContent = movie.paused ? `${isReel?'30秒Instagram版':'90秒映画版'}を再生` : '一時停止'
}
function selectFilm(reel) {
  if (isReel === reel) return
  isReel = reel
  movie.pause()
  movie.src = reel ? reelUrl : lessonUrl
  movie.poster = reel ? reelPoster : poster
  movie.classList.toggle('reel', reel)
  movie.setAttribute('aria-label', reel ? '30秒Instagram版' : '90秒映画版')
  $('#wide').setAttribute('aria-pressed', String(!reel))
  $('#tall').setAttribute('aria-pressed', String(reel))
  $('#film-spec').textContent = reel ? '9:16 · 30秒 · 無音' : '16:9 · 90秒 · 無音'
  movieLabel()
}
function showLink() {
  if(location.hash==='#reel')selectFilm(true)
  else if(location.hash==='#lesson')selectFilm(false)
  else if(location.hash==='#frames')$('#frames details').open=true
}
$('#wide').onclick = () => { history.replaceState(null,'','#lesson'); selectFilm(false) }
$('#tall').onclick = () => { history.replaceState(null,'','#reel'); selectFilm(true) }
window.addEventListener('hashchange',showLink)
showLink()
moviePlay.onclick = () => movie.paused ? movie.play().catch(()=>{}) : movie.pause()
for(const button of document.querySelectorAll('.chapter')){
  button.onclick=()=>{
    history.replaceState(null,'','#lesson')
    selectFilm(false)
    movie.currentTime=Number(button.dataset.time)
    movie.play().catch(()=>{})
    movie.focus({preventScroll:true})
    movie.scrollIntoView({block:'center'})
  }
}
movie.onplay = movie.onpause = movie.onended = movieLabel
$('#movie-speed').onchange = e => { movie.defaultPlaybackRate = movie.playbackRate = Number(e.currentTarget.value) }

function signTable(model, x) {
  const second = model.functions[2](x), rootIndex=model.roots.indexOf(x)
  const column = rootIndex >= 0 ? 1+rootIndex*2 : 2*model.roots.filter(root=>x>root).length
  const coordinates=[], values=[], convex=[]
  for(let i=0;i<=model.roots.length;i++){
    const left=model.roots[i-1],right=model.roots[i]
    const sample=left===undefined?right-1:right===undefined?left+1:(left+right)/2
    const neg=model.functions[2](sample)<0
    coordinates.push(left===undefined?`x < ${format(right)}`:right===undefined?`x > ${format(left)}`:`${format(left)} < x < ${format(right)}`)
    values.push(neg?'−':'+')
    convex.push(neg?'上に凸':'下に凸')
    if(right!==undefined){
      coordinates.push(format(right))
      values.push('0');convex.push(format(model.functions[0](right)))
    }
  }
  const headings=['x','f″(x)','f(x)']
  const active = Number.isFinite(x) && Number.isFinite(second)
  return `<table class="sign-table"><tbody>${[coordinates,values,convex].map((row,i)=>`<tr><th scope="row">${headings[i]}</th>${row.map((v,j)=>`<td class="${active&&j===column?'current':''}"${active&&j===column?' aria-current="true"':''}>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`
}

const steps = [
  ['接線の傾き','接点を横に動かそう。f′ の符号が、原関数の増減を表す。','gyroscope'],
  ['傾きの変化率','x が増える向きに見る。f″ が負なら時計回り、正なら反時計回り。','fabric'],
  ['3層のグラフ','光の柱は、3つのグラフ上の同じ x に対応する点を結ぶ。','layers'],
  ['凹凸の反転','x = 2 の前後を往復しよう。傾き −3 の接線を境に、回転方向が変わる。','inflection'],
]

function createLab(mount, model, main=false) {
  const id=main?'example':Object.keys(models).find(k=>models[k]===model)
  mount.innerHTML=`
  <div class="lab-layout">
    <div class="graph-pane">
      <div class="graph-header">
        <div><span class="status-dot"></span><strong>${model.name}</strong></div>
        <div class="button-group"><button data-view="2d" aria-pressed="false">2D</button><button data-view="3d" aria-pressed="true">3D</button></div>
      </div>
      <canvas class="lab-canvas" width="960" height="540" tabindex="0" aria-label="グラフ。左右矢印で接点を移動できます。"></canvas>
      <div class="graph-legend"><span><i class="blue"></i>上に凸</span><span><i class="orange"></i>下に凸</span><span><i class="gold"></i>変曲点</span><label>拡大 <input data-zoom type="range" min=".8" max="1.8" step=".05" value="1"></label></div>
    </div>
    <div class="lab-controls">
      <div class="measure">${['x','f(x)','f′(x)','f″(x)'].map(name=>`<div><span>${name}</span><output>—</output></div>`).join('')}</div>
      <div class="status" data-status></div>
      <label class="range-label" for="range-${id}">接点の x 座標 <output data-x></output></label>
      <input class="x-slider" id="range-${id}" type="range" min="${model.range[0]}" max="${model.range[1]}" step=".01" value="${model.range[0]}">
      <div class="play-tools"><button data-play>自動再生</button><label>速度 <select data-speed><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label><button data-reset>リセット</button></div>
      ${main?`<div class="jump-tools"><button data-jump="1">極大点</button><button data-jump="2">変曲点</button><button data-jump="3">極小点</button></div>`:''}
      <fieldset class="visibility"><legend>グラフの表示</legend>
      ${family.map((label,i)=>`<label><input type="checkbox" data-layer="${i}" checked> ${label}</label>`).join('')}
      <label><input type="checkbox" data-linked checked> 光の柱</label></fieldset>
    </div>
  </div>
  ${main?`<div class="steps" aria-label="解説のステップ">${steps.map(([name],i)=>`<button data-step="${i}" aria-pressed="${i===2}">${name}</button>`).join('')}</div><p class="step-caption"></p>`:''}
  <p class="graph-instruction">スライダー・左右矢印で接点を移動。3D画面をドラッグして回転。</p>
  <div data-table class="table-area"></div>
  `
  const find=s=>mount.querySelector(s)
  const canvas=find('canvas')
  const stage=new Stage(canvas)
  const range=find('.x-slider')
  const zoom=find('[data-zoom]')
  const status=find('[data-status]')
  const measure=[...mount.querySelectorAll('.measure output')]
  const play=find('[data-play]')
  const linked=find('[data-linked]')
  const selection=[...mount.querySelectorAll('[data-layer]')]
  let x=main?1.25:model.range[0], time=0, pulse=-9, impact
  let playing=false, playbackId=0, frameId=0,last=0,speed=1, three=true, step=2, orbit=0, tilt=0
  let lastColumn
  const resize = new ResizeObserver(()=>{
    const width=Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,1.6))
    if(width>0){canvas.width=width;canvas.height=Math.round(width*.5625);requestPaint()}
  })
  resize.observe(canvas)
  function setX(next, animate=true) {
    next=clamp(next,...model.range)
    const root=crossed(model,x,next)
    if(animate&&root!==undefined&&performance.now()-pulse>260){pulse=performance.now();impact=root}
    x=next
    range.value=String(x)
    requestPaint()
  }
  function requestPaint() {
    if(!frameId)frameId=requestAnimationFrame(draw)
  }
  function draw(now) {
    frameId=0
    const m=evaluate(model,x), color=tone(m.second,model.turns.includes(x))
    const shock=Math.max(0,(now-pulse)/1000)
    const activeShock=pulse>0&&shock<1.35?Math.max(.001,shock):0
    const mode=main?steps[step][2]:'layers'
    stage.paint({world:three?mode:mode==='layers'?'layers':'flat',three,model,x,time,
      p:.47,orbit,tilt,zoom:Number(zoom.value),linked:linked.checked,
      visibility:selection.map(input=>input.checked),
      multi:step===1,shock:activeShock,impact,interactive:true})
    ;[m.x,m.y,m.slope,m.second].forEach((value,i)=>{measure[i].textContent=format(value)})
    measure[3].style.color=color
    find('[data-x]').textContent=format(x)
    status.style.setProperty('--status-color',color)
    const rotation=m.second<0?'時計回り':m.second>0?'反時計回り':'角度の変化率は 0'
    const label=m.second<0?'上に凸 · 接線の傾きは減少':m.second>0?'下に凸 · 接線の傾きは増加':
      model.turns.includes(x)?'変曲点 · 前後で凹凸が変化':'f″(x) = 0'
    status.innerHTML=`<strong>${label}</strong><span>x が増える向き：${rotation}</span>`
    if(main){
      find('.step-caption').textContent=steps[step][1]
      const column=model.roots.includes(x)?x:'interval'+model.roots.filter(root=>x>root).length
      if(column!==lastColumn){find('[data-table]').innerHTML=signTable(model,x);lastColumn=column}
    }
    if(activeShock)requestPaint()
  }
  function tick(now) {
    if(!playing)return
    if(last){
      const delta=Math.min(.08,(now-last)/1000)*speed
      time+=delta
      const next=x+delta*.63
      if(next>model.range[1])setX(model.range[0],false)
      else setX(next)
    }
    last=now;playbackId=requestAnimationFrame(tick)
  }
  function setPlaying(value) {
    if(value===playing)return
    playing=value;last=0
    if(playing){play.textContent='一時停止';playbackId=requestAnimationFrame(tick)}
    else{play.textContent='自動再生';cancelAnimationFrame(playbackId)}
  }
  play.onclick=()=>setPlaying(!playing)
  find('[data-speed]').onchange=e=>{speed=Number(e.target.value)}
  range.oninput=()=>{setPlaying(false);setX(Number(range.value))}
  zoom.oninput=requestPaint
  for(const input of [...selection,linked])input.onchange=requestPaint
  mount.querySelectorAll('[data-jump]').forEach(button=>{button.onclick=()=>{setPlaying(false);setX(Number(button.dataset.jump))}})
  const views=[...mount.querySelectorAll('[data-view]')]
  function view(value){
    three=value
    views.forEach(button=>button.setAttribute('aria-pressed',String((button.dataset.view==='3d')===three)))
    requestPaint()
  }
  views.forEach(button=>{button.onclick=()=>view(button.dataset.view==='3d')})
  const stepButtons=[...mount.querySelectorAll('[data-step]')]
  function chooseStep(index) {
    if(main && ((step===2)!==(index===2))) selection.forEach((input,i)=>{input.checked=index===2||i===0})
    step=index
    stepButtons.forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.step)===index)))
    requestPaint()
  }
  stepButtons.forEach(button=>{button.onclick=()=>chooseStep(Number(button.dataset.step))})
  find('[data-reset]').onclick=()=>{
    setPlaying(false);orbit=0;tilt=0;zoom.value=1;time=0;pulse=-9;speed=1
    find('[data-speed]').value=1
    linked.checked=true;selection.forEach(input=>{input.checked=true})
    view(true);chooseStep(2);setX(main?1.25:model.range[0],false)
  }
  let pointer
  canvas.onpointerdown=e=>{
    pointer=[e.clientX,e.clientY,x,orbit,tilt]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!pointer)return
    const dx=e.clientX-pointer[0],dy=e.clientY-pointer[1]
    if(!three){setPlaying(false);setX(pointer[2]+dx/canvas.clientWidth*(model.range[1]-model.range[0]));return}
    orbit=clamp(pointer[3]+dx*.004,-1.05,1.05)
    tilt=clamp(pointer[4]-dy*.006,-.6,.6)
    requestPaint()
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{pointer=undefined}
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault();setPlaying(false);setX(Number((x+(e.key==='ArrowRight'?.05:-.05)).toFixed(2)))
  }
  setX(x,false)
}
createLab($('#lab-mount'),models.example,true)

const compareRange=$('#compare-x')
const cards=[...document.querySelectorAll('[data-compare]')].map(el=>({ model:models[el.dataset.compare],
  output:el.querySelector('output'), stage:new Stage(el.querySelector('canvas')), pulse:-2000 }))
let lastX=Number(compareRange.value), animation=0
function updateCompare(now) {
  const x=Number(compareRange.value)
  $('#compare-value').textContent=format(x)
  let moving=false
  for(const card of cards){
    const root=crossed(card.model,lastX,x)
    if(root!==undefined&&now-card.pulse>260){card.pulse=now;card.impact=root}
    const elapsed=(now-card.pulse)/1000
    const shock=elapsed<1.15?Math.max(.001,elapsed):0
    moving ||= shock>0
    const second=card.model.functions[2](x)
    card.stage.paint({world:'flat',model:card.model,x,visibility:[true,false,false],shock,impact:card.impact})
    card.output.style.color=tone(second,card.model.turns.includes(x))
    card.output.textContent=`f″(x) = ${format(second)} · ${second<0?'上に凸':second>0?'下に凸':card.model.turns.includes(x)?'変曲点':'両側で下に凸'}`
  }
  lastX=x
  animation=moving?requestAnimationFrame(updateCompare):0
}
function comparePaint(){if(!animation)animation=requestAnimationFrame(updateCompare)}
compareRange.oninput=comparePaint
$('#compare-zero').onclick=()=>{compareRange.value=0;comparePaint()}
comparePaint()

const practiceSteps=['ヒントを見る','第一次導関数を求める','第二次導関数を求める','第二次導関数の符号を調べる','凹凸表を表示する','変曲点を確認する','グラフを操作する','解答・解説を見る']
document.querySelectorAll('[data-exercise]').forEach(details=>{
  const model=models[details.dataset.exercise]
  const contents=details.querySelector('.exercise-body')
  const answers=[
    model.hint,formula(model,1),formula(model,2),
    `左から ${model.signs.join(' → ')}。零点 ${model.roots.map(format).join('、')} を境に調べる。`,
    signTable(model,NaN),tex(model.coordinates),'',
    `まず ${formula(model,2)} を求め、零点ごとに左右の符号を比較する。すべての零点で符号が変わる。原関数に代入して、変曲点 ${tex(model.coordinates)} を得る。`,
  ]
  contents.innerHTML=`<p>${formula(model,0)} のグラフの凹凸と変曲点を調べよ。</p><div class="exercise-steps">${practiceSteps.map((label,i)=>`<details data-practice-step="${i}"><summary>${label}</summary><div class="exercise-answer">${answers[i]}</div></details>`).join('')}</div>`
  const graph=contents.querySelector('[data-practice-step="6"]')
  graph.addEventListener('toggle',()=>{
    const target=graph.querySelector('.exercise-answer')
    if(graph.open&&!target.firstElementChild)createLab(target,model)
  })
})
