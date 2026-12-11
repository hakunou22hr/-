import { explanationAt, drawExplanation } from './visual-explanation.js';
import { ready as artReady } from './cinematography.js';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import './style.css';
import filmDownload from './films/future-light-150s.mp4?url';
import reelDownload from './films/future-light-30s.mp4?url';
import { MAX, sequences, labels, result, plottedValue, limitTex, firstTail, valueText, format, times, shortTimes, names, frameAt } from './model.js';
import { World } from './world.js';

const $ = id => document.getElementById(id);
const math = (el, tex) => { if (el.dataset.tex !== tex) { el.dataset.tex=tex; katex.render(tex,el,{throwOnError:false,output:'htmlAndMathml'}); } };
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const stamp = t => `${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const optionNames = ['1をnで割る','2に、1をnで割った値を足す','n','n²','−n','−n²','(−1)ⁿ','符号を交互に変え、1をnで割る','2の逆数のn乗','2ⁿ','(−2)ⁿ','3（定数列）'];
const formulas = sequences.map(s=>katex.renderToString(s.tex,{throwOnError:false}));
const next = n => MAX===n?'観測上限':format(Math.min(MAX,10**(Math.floor(Math.log10(n))+1)));
const text = (el,value) => { if(el.textContent!==value) el.textContent=value; };
const supportedPages = ['film','reel','lab','classify','quiz'];
$('film-download').href=filmDownload;
$('reel-download').href=reelDownload;
const film = new World($('film-world'));
const lab = new World($('lab-world'));
const quiz = new World($('quiz-world'));
let route='film', portrait=false, seconds=0, duration=150, filmPlaying=false, filmDirty=true;
const filmView={orbit:0,tilt:0};
let filmDrag=null,labTime=0,labPulse=0;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const initialLab = { n:1, sequence:0, compare:null, zoom:1, orbit:0, tilt:0 };
const state = {...initialLab};
let labProgress=0, labPlaying=false, labDirty=true;
let quizProgress=null, quizDirty=false, question=0;
const questionIds = [0,3,5,6,1,7,8,9,10,11];
const chapterButtons = names.map((name,i)=>{
  const button=document.createElement('button');
  button.dataset.chapter=i;
  button.type='button';
  button.textContent=name;
  button.onclick=()=>seek((portrait?shortTimes:times)[i]+.01);
  $('chapters').append(button);
  return button;
});

function filmCaption({scene,progress:p,n}) {
  if(scene===0) return p<.40?'数列は、無限の未来にどこへ向かうのか？':'項番号 n を進め、光の世界へ。';
  if(scene===1) {
    if(p<.26) return '点から0の線までの距離が、0との差。';
    if(p<.72) return '項番号が大きくなると、点と0の線の間が縮む。';
    if(p>.87)return '0との差は、どんな小さな正の数を決めても、ある項から先はずっとその数より小さくなる。';
    return ['どの項でも ', '\\frac{1}{n}>0', '。でも、0との差は、0.01や0.001よりも小さくできる。'];
  }
  if(scene===2) return p<.63 ? ['光の平面は高さ2。平面との差は ', '\\left|a_n-2\\right|=\\frac{1}{n}', '。'] : '収束先は0とは限らない。この数列は2に収束する。';
  if(scene===3) return p<.35 ? '目印は100。点が目印と同じ高さになるときと、越えるときを見よう。' : 'どれほど大きな数を決めても、ある項から先はずっとその数を上回る。';
  if(scene===4) return p<.35 ? '目印は −100。点が目印と同じ高さになるときと、下回るときを見よう。' : 'どれほど小さな数を決めても、ある項から先はずっとその数を下回る。';
  if(scene===5) return p<.57 ? '奇数番目は −1、偶数番目は 1。' : '二つの高さの間隔は変わらない。一つの値に近づかず、極限は存在しない。';
  if(scene===6) return p<.45?'左右を同じ項番号で比較。左の幅は一定、右の幅は縮む。':'上下に振動しても、振れ幅が0に近づけば収束する場合がある。';
  return p<.75 ? '収束は有限の値へ。発散には正の無限大、負の無限大、振動がある。' : '数列の未来は、一般項の性質から判断する。';
}
function setFilmCaption(caption) {
  const el=$('film-caption');
  const key=JSON.stringify(caption);
  if(el.dataset.caption===key)return;
  el.dataset.caption=key;
  if(typeof caption==='string'){el.textContent=caption;return;}
  const [before,tex,after]=caption;
  const fraction=document.createElement('span');
  fraction.className='caption-math';
  math(fraction,tex);
  el.replaceChildren(before,fraction,after);
}
function renderFilm() {
  const source=frameAt(seconds,portrait);
  const lesson=explanationAt(source);
  const frame=lesson ? {...source,n:lesson.n} : source;
  const {scene,progress:p,n,sequence}=frame;
  const s=sequences[sequence];
  $('film-world').classList.toggle('orbit-enabled',scene>0&&scene<7);
  const lookingAround=filmView.orbit!==0||filmView.tilt!==0;
  const showingDiagram=lesson&&p>=.08&&p<=.91&&!lookingAround;
  film.draw({...frame,...filmView,film:true,showingDiagram});
  if(showingDiagram)drawExplanation(film.ctx,film.width,film.height,frame,lesson);
  text($('scene-count'),`SCENE ${String(scene+1).padStart(2,'0')} / 08`);
  text($('scene-title'),scene===0 && p>.55?'∞ ― 無限の未来を見通す光 ―':names[scene]);
  $('film-equation').hidden=scene===7;
  if(scene!==7) {
    const expression=scene===6 ? (p>.46 ? '\\left|\\frac{(-1)^n}{n}\\right|=\\frac1n\\to0' : '(-1)^n\\quad\\Big|\\quad\\frac{(-1)^n}{n}')
      : scene===0 ? 'n\\to\\infty' : p>.72 ? limitTex(s) : 'a_n='+s.tex;
    math($('film-equation'),expression);
  }
  $('film-classification').hidden=scene!==7||p>.75;
  $('film-compare').hidden=scene!==6||showingDiagram;
  if(scene===6)math($('film-compare-fraction'),sequences[7].tex);
  $('film-lens').hidden=(scene===0&&p<.4)||scene===7;
  const gap=s.gap ? '差 '+format(s.gap(n)) : '差 —';
  text($('film-observation'), `n = ${format(n)}　aₙ = ${valueText(s,n)}\n${gap}　次: ${scene>=3&&scene<=6?format(n+1):next(n)}\n数学で求めた極限 ${result(s)}`);
  $('film-observation').style.whiteSpace='pre-line';
  setFilmCaption(filmCaption(frame));
  $('seek').value=seconds;
  text($('clock'),stamp(seconds)+' / '+stamp(duration));
  chapterButtons.forEach((b,i)=>b.toggleAttribute('aria-current',i===scene));
}
function resetFilmView() {
  filmView.orbit=filmView.tilt=0;
  filmDirty=true;
}
function seek(value) {
  const nextTime=clamp(value,0,duration);
  if(frameAt(nextTime,portrait).scene!==frameAt(seconds,portrait).scene)resetFilmView();
  seconds=nextTime;filmDirty=true;
}
function setFilmPlaying(value) {
  filmPlaying=value;
  text($('play-film'),value?'一時停止':'再生');
  $('film-overlay').hidden=value||seconds>0;
}
function toggleFilm() {
  if(seconds===duration) seek(0);
  setFilmPlaying(!filmPlaying);
}
$('play-film').onclick=toggleFilm;
$('film-overlay').onclick=toggleFilm;
$('restart-film').onclick=()=>{resetFilmView();seek(0);setFilmPlaying(true);};
$('reset-film-view').onclick=resetFilmView;
const filmCanvas=$('film-world');
const canOrbitFilm=()=>[1,2,3,4,5,6].includes(frameAt(seconds,portrait).scene);
filmCanvas.onpointerdown=e=>{
  if(e.button!==0||!canOrbitFilm())return;
  filmDrag=[e.clientX,e.clientY];
  filmCanvas.setPointerCapture(e.pointerId);
};
filmCanvas.onpointermove=e=>{
  if(!filmDrag||!canOrbitFilm())return;
  const dx=e.clientX-filmDrag[0],dy=e.clientY-filmDrag[1];
  if(!dx&&!dy)return;
  setFilmPlaying(false);
  filmView.orbit=clamp(filmView.orbit+dx*.007,-1.1,1.1);
  filmView.tilt=clamp(filmView.tilt+dy*.006,-.55,.55);
  filmDrag=[e.clientX,e.clientY];filmDirty=true;
};
filmCanvas.onlostpointercapture=()=>{filmDrag=null;};
filmCanvas.onkeydown=e=>{
  const directions={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.08],ArrowDown:[0,.08]};
  if(!canOrbitFilm()||!directions[e.key])return;
  e.preventDefault();setFilmPlaying(false);
  const [x,y]=directions[e.key];
  filmView.orbit=clamp(filmView.orbit+x,-1.1,1.1);
  filmView.tilt=clamp(filmView.tilt+y,-.55,.55);
  filmDirty=true;
};
$('seek').oninput=e=>{seek(+e.target.value);$('film-overlay').hidden=seconds>0||filmPlaying;};
$('fullscreen').onclick=async()=>{
  if(document.fullscreenElement) {
    await document.exitFullscreen();
    return;
  }
  if (!$('cinema').classList.contains('expanded') && $('cinema').requestFullscreen) {
    try { await $('cinema').requestFullscreen(); return; } catch {}
  }
  const open=$('cinema').classList.toggle('expanded');
  document.body.classList.toggle('expanded-player',open);
  text($('fullscreen'),open?'全画面を閉じる':'全画面');
};

function selectOption(select, i, name) { select.add(new Option(name,String(i))); }
sequences.forEach((s,i)=>{
  selectOption($('sequence'),i,optionNames[i]);
  selectOption($('compare'),i,optionNames[i]);
});
document.querySelectorAll('[data-example]').forEach(el=>math(el,limitTex(sequences[+el.dataset.example])));
function readLab() {
  state.compare=$('compare').value===''?null:+$('compare').value;
  state.sequence=+$('sequence').value;
  state.parity=$('parity').value;
  state.epsilon=+$('epsilon').value;
  state.threshold=$('threshold').valueAsNumber;
  if(!Number.isFinite(state.threshold)) state.threshold=0;
  state.zoom=+$('zoom').value;
  state.hideGuides=!$('show-gap').checked;
  for(const [id, predicate] of [
    ['epsilon-control',s=>s.kind==='finite'],
    ['threshold-control',s=>s.kind==='positive'||s.kind==='negative'],
    ['parity-control',s=>s.parity],
  ]) $(id).hidden=![sequences[state.sequence],sequences[state.compare]].filter(Boolean).some(predicate);
  labDirty=true;
}
const getIds=()=>state.compare===null?[state.sequence]:[state.sequence,state.compare];
function setN(n, fromSlider=false) {
  const previous=state.n;
  state.n=clamp(Math.round(n)||1,1,MAX);
  if(!fromSlider) {$('n').value=Math.log10(state.n);labProgress=Math.log10(state.n);}
  $('n-value').value=state.n;
  if(state.n!==previous)labPulse=1;
  labDirty=true;
}
function setLabPlaying(value) {
  labPlaying=value;
  text($('lab-play'),value?'一時停止':'自動再生');
}
$('n').oninput=e=>{setLabPlaying(false);labProgress=+e.target.value;setN(10**labProgress,true);};
$('n-value').onchange=e=>{setLabPlaying(false);setN(+e.target.value);};
$('lab-play').onclick=()=>{if(!labPlaying&&state.n===MAX)setN(1);setLabPlaying(!labPlaying);};
$('reset').onclick=()=>{
  setLabPlaying(false);
  Object.assign(state,initialLab);
  for(const [id,value] of Object.entries({sequence:'0',compare:'',zoom:'1',view:'3D',epsilon:'0.1',threshold:'10',parity:'all','lab-speed':'1'})) $(id).value=value;
  for(const id of ['show-lens','show-gap','show-class']) $(id).checked=true;
  setN(1);readLab();
};
for(const id of ['compare','sequence','epsilon','parity','threshold','zoom','view','show-lens','show-gap','show-class']) $(id).oninput=readLab;
let drag=null;
$('lab-world').onpointerdown=e=>{drag=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId);};
$('lab-world').onpointermove=e=>{
  if(!drag)return;
  state.orbit+=(e.clientX-drag[0])*.013;
  state.tilt=clamp(state.tilt+(e.clientY-drag[1])*.012,-1.2,1.2);
  drag=[e.clientX,e.clientY];labDirty=true;
};
$('lab-world').onlostpointercapture=()=>{drag=null;};
$('lab-world').addEventListener('wheel',e=>{
  e.preventDefault();$('zoom').value=clamp(state.zoom-e.deltaY*.001,.5,2);readLab();
},{passive:false});
$('lab-world').tabIndex=0;
$('lab-world').onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  state.orbit+=(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*.16;
  state.tilt=clamp(state.tilt+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)*.16,-1.2,1.2);
  e.preventDefault();labDirty=true;
};

const expScale = s => s.kind==='positive'||s.kind==='negative'||s===sequences[10];

function graph() {
  const c=$('graph'), {width,height}=c.getBoundingClientRect(), r=Math.min(devicePixelRatio,2);
  c.width=width*r;c.height=height*r;
  const ctx=c.getContext('2d');
  ctx.scale(r,r);
  ctx.fillStyle='#080f1c';ctx.fillRect(0,0,width,height);
  const ids=getIds(), panel=width/ids.length;
  ids.forEach((i,j)=>{
    const s=sequences[i], offset=j*panel;
    const first=Math.max(1,state.n-8), last=Math.min(MAX,first+16);
    const values=[];
    for(let k=first;k<=last;k++) if(!s.parity || state.parity==='all' || (k%2===1)===(state.parity==='odd')) values.push([k,plottedValue(s,k)]);
    const limit=s.limit??0;
    const logarithmic=expScale(s);
    const threshold=Math.sign(state.threshold)*Math.log10(1+Math.abs(state.threshold));
    const guides=state.hideGuides?[]:s.kind==='finite'?[limit,limit-state.epsilon,limit+state.epsilon]:
      s.kind==='oscillation'?[]:[threshold];
    const heights=[...values.map(x=>x[1]),...guides];
    const mid=(Math.max(...heights)+Math.min(...heights))/2;
    const range=Math.max(.01,Math.max(...heights)-Math.min(...heights))/state.zoom;
    const plotTop=48, plotBottom=height-34;
    const ticks=[-.5,0,.5].map(factor=>{
      const y=mid+range*factor;
      const magnitude=Math.abs(y);
      const label=logarithmic
        ? magnitude>=9 ? (y<0?'−':'')+'10^'+Math.round(magnitude*100)/100
          : format(Math.sign(y)*Math.expm1(magnitude*Math.LN10))
        : Number(y.toPrecision(3)).toString();
      return {y,label};
    });
    ctx.font='12px system-ui';
    const gutter=Math.min(panel*.54,Math.max(45,...ticks.map(t=>ctx.measureText(t.label).width+10)));
    const xy=(n,y)=>[offset+gutter+(n-first)/(last-first||1)*(panel-gutter-16),plotBottom-(y-mid+range*.65)/(range*1.3)*(plotBottom-plotTop)];
    ctx.fillStyle='#c0cadd';
    ctx.fillText(optionNames[i],offset+13,18,panel-22);
    ctx.fillText(logarithmic?'値（目盛りの間隔を圧縮）':'数列の値 aₙ',offset+13,36,panel-22);
    ctx.save();ctx.beginPath();ctx.rect(offset+gutter-3,plotTop,panel-gutter-9,plotBottom-plotTop+1);ctx.clip();
    for (const y of guides){
      const [x, py]=xy(first,y), [x2]=xy(last,y);
      ctx.strokeStyle='#a78555';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(x,py);ctx.lineTo(x2,py);ctx.stroke();ctx.setLineDash([]);
    }
    for(const [k,y] of values){
      const [x,py]=xy(k,y);
      ctx.fillStyle=s.parity?(k%2?'#d199ff':'#8dffda'):'#ffe0a2';
      ctx.beginPath();ctx.arc(x,py,k===state.n?5:2.6,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle='#c0cadd';
    for (const {y,label} of ticks) {
      const [,py]=xy(first,y);
      ctx.fillText(label,offset+2,py+4,gutter-8);
    }
    ctx.fillText(format(first),offset+gutter,height-10);
    ctx.fillText(format(last)+' → n',offset+Math.max(50,panel-95),height-10);
  });
}
function updateLab() {
  const ids=getIds();
  const twoD=$('view').value==='2D';
  $('graph').hidden=!twoD;$('lab-world').hidden=twoD;
  $('lab-lens').hidden=!$('show-lens').checked;
  if(twoD)graph();

  $('lab-observations').innerHTML=ids.map(i=>{
    const s=sequences[i], gap=s.gap ? (s.exponential && state.n>35 ? '2^−'+state.n : format(s.gap(state.n))) : '—';
    return `<dl><dt>一般項</dt><dd>${formulas[i]}</dd><dt>項番号 n</dt><dd>${format(state.n)}</dd><dt>値</dt><dd>${valueText(s,state.n)}</dd>
    ${$('show-gap').checked?'<dt>極限値との差</dt><dd>'+gap+'</dd>':''}<dt>次の観測</dt><dd>${next(state.n)}</dd>
    ${$('show-class').checked?'<dt>極限</dt><dd>'+result(s)+'</dd>':''}</dl>`;
  }).join('');
  $('analysis').innerHTML=ids.map(i=>{
    const s=sequences[i], tail=firstTail(s,state.epsilon,state.threshold);
    const showClass=$('show-class').checked;
    if(!showClass && state.hideGuides) return '';
    const tailText=s.kind==='finite' ? `n ≥ ${format(tail)} のすべての項で |aₙ − ${s.limit}| < ${state.epsilon}。`
      : tail===null ? '' : `n ≥ ${format(tail)} のすべての項で aₙ ${s.kind==='positive'?'>':'<'} ${format(state.threshold)}。`;
    return `<p><strong>${formulas[i]}${showClass?' · '+labels[s.kind]:''}</strong> ${!state.hideGuides?tailText:''}</p>` +
      (showClass?`<p>${s.rule}</p>`:'')+(expScale(s)?'<p>大きな値も画面に入るように、0から離れるほど縦の目盛りの間隔を縮めています。目盛りの数字は数列の値です。</p>':'');
  }).join('');
  $('analysis').hidden=!$('analysis').textContent;
  const start=Math.max(1,state.n-3), end=Math.min(MAX,start+7);
  const rows=[];
  for(let n=start;n<=end;n++){
    if(state.parity!=='all'&&ids.every(i=>sequences[i].parity)&&(n%2===1)!==(state.parity==='odd'))continue;
    rows.push(`<tr><th scope="row">${format(n)}</th>${ids.map(i=>{
      const s=sequences[i];return `<td>${s.parity&&state.parity!=='all'&&((n%2===1)!==(state.parity==='odd'))?'—':valueText(s,n)}</td>`;
    }).join('')}</tr>`);
  }
  $('terms').innerHTML=`<table><thead><tr><th>n</th>${ids.map(i=>'<th>'+formulas[i]+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}
questionIds.forEach((_,i)=>selectOption($('question'),i,`第 ${i+1} 問`));
for(const [kind,label] of Object.entries(labels)) {
  const el=document.createElement('label');
  el.innerHTML=`<input type="radio" name="guess" value="${kind}"> ${label}`;
  $('choices').append(el);
}
function initQuestion() {
  question=+$('question').value;
  math($('question-equation'),'a_n='+sequences[questionIds[question]].tex);
  document.querySelectorAll('input[name=guess]').forEach(el=>{el.checked=false;});
  $('feedback').replaceChildren();$('quiz-stage').hidden=true;quizProgress=null;
}
$('question').onchange=initQuestion;
$('answer').onclick=()=>{
  const s=sequences[questionIds[question]], guess=document.querySelector('input[name=guess]:checked')?.value;
  $('feedback').innerHTML=`<strong>${guess===undefined?'分類':guess===s.kind?'正解':'着目するところ'}：${labels[s.kind]}</strong><p>${s.rule}</p><div id="quiz-result"></div>`;
  math($('quiz-result'),limitTex(s));
  $('quiz-stage').hidden=false;quizProgress=0;quizDirty=true;
};

function navigate() {
  const hash=location.hash.slice(1);
  const newRoute=supportedPages.includes(hash)?hash:'film';
  const changed=newRoute!==route;
  route=newRoute;
  const movie=route==='film'||route==='reel';
  $('cinema').hidden=!movie;
  for (const page of ['lab','classify','quiz']) $(page).hidden=route!==page;
  document.querySelectorAll('nav a').forEach(a=>{
    if (a.hash==='#'+route) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if(movie) {
    portrait=route==='reel';
    duration=portrait?30:150;
    $('player').classList.toggle('portrait',portrait);
    $('seek').max=duration;
    $('film-download').hidden=portrait;
    $('reel-download').hidden=!portrait;
    if(changed){resetFilmView();seek(0);setFilmPlaying(false);}
    filmDirty=true;
  } else {
    setFilmPlaying(false);labDirty=true;quizDirty=true;
  }
  if(route!=='lab')setLabPlaying(false);
}
window.addEventListener('hashchange',navigate);
window.addEventListener('resize',()=>{filmDirty=labDirty=quizDirty=true;});
new ResizeObserver(()=>{filmDirty=labDirty=quizDirty=true;}).observe($('player'));
initQuestion();readLab();navigate();

if (new URLSearchParams(location.search).has('render')) {
  document.body.classList.add('render-mode');
  window.renderAssetsReady=artReady;
  window.renderFrame = value => {
    seconds=clamp(value,0,duration);
    renderFilm();
  };
}

$('light-motion').checked=!reducedMotion.matches;
$('light-motion').onchange=()=>{labDirty=true;};
artReady.then(()=>{filmDirty=labDirty=true;});

let last=performance.now(),lastLabDraw=0;
function tick(now) {
  const dt=Math.min(.25,(now-last)/1000);last=now;
  if ((route==='film'||route==='reel')) {
    if(filmPlaying) seek(seconds+dt*+$('film-speed').value);
    if(filmDirty){renderFilm();filmDirty=false;}
    if(filmPlaying&&seconds>=duration){
      setFilmPlaying(false);
      if(!portrait) location.hash='lab';
    }
  }
  if(route==='lab'){
    if(labPlaying){
      labProgress=Math.min(6,labProgress+dt*.47*+$('lab-speed').value);
      $('n').value=labProgress;
      const n=Math.round(10**labProgress);
      if(n!==state.n) setN(n,true);
      if(labProgress===6)setLabPlaying(false);
    }
    if($('light-motion').checked){
      labTime+=dt;
      labPulse=Math.max(0,labPulse-dt*1.6);
    }
    const drawLab=labDirty||($('light-motion').checked&&now-lastLabDraw>1000/30);
    if(labDirty){updateLab();labDirty=false;}
    if(drawLab&&!$('lab-world').hidden){
      lab.draw({...state,scene:-1,progress:0,time:labTime,motion:$('light-motion').checked?labPulse:0,film:false,portrait:false});
      lastLabDraw=now;
    }
  }
  if (route==='quiz'&&quizProgress!==null&&(quizProgress<8||quizDirty)){
    quizProgress=Math.min(8,quizProgress+dt);
    const sequence=questionIds[question], s=sequences[sequence];
    const n=s.parity?1+Math.floor(quizProgress*3):Math.floor(10**(quizProgress/2));
    quiz.draw({sequence,n,scene:-1,progress:0,film:false,portrait:false,threshold:0,epsilon:.1});
    quizDirty=false;
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
