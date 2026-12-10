import { ready as artReady } from './cinematography.js';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import './style.css';
import filmDownload from './films/future-light-150s.mp4?url';
import reelDownload from './films/future-light-30s.mp4?url';
import { MAX, sequences, labels, result, plottedValue, limitTex, firstTail, valueText, format, times, shortTimes, names, frameAt, scaleFor } from './model.js';
import { World } from './world.js';

const $ = id => document.getElementById(id);
const math = (el, tex) => { if (el.dataset.tex !== tex) { el.dataset.tex=tex; katex.render(tex,el,{throwOnError:false,output:'htmlAndMathml'}); } };
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const stamp = t => `${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const prefix = ['1/n','2 + 1/n','n','n²','−n','−n²','(−1)ⁿ','(−1)ⁿ/n','(1/2)ⁿ','2ⁿ','(−2)ⁿ','3（定数列）'];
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
    if(p<.26) return 'n が大きくなると、0との差が小さくなる。';
    if(p<.72) return `0 に限りなく近づく。距離を ${format(scaleFor(scene,n))} 倍にして観測。`;
    return 'どの有限の n でも 1/n > 0。ある項以降は、どんな正の許容差よりも小さくなる。';
  }
  if(scene===2) return p<.63 ? '光の平面は高さ2。平面との差は |aₙ − 2| = 1/n。' : '収束先は0とは限らない。この数列は2に収束する。';
  if(scene===3) return p<.35 ? '1、4、9、16、25、……。光の壁は有限の基準値。' : 'どれほど大きな数を用意しても、ある項以降はその数より大きくなる。縦軸は符号付き対数。';
  if(scene===4) return p<.35 ? '−1、−4、−9、−16、−25、……。光の壁は有限の基準値。' : 'どれほど小さな数を用意しても、ある項以降はその数より小さくなる。縦軸は符号付き対数。';
  if(scene===5) return p<.57 ? '奇数番目は −1、偶数番目は 1。' : '二つの高さの間隔は変わらない。一つの値に近づかず、極限は存在しない。';
  if(scene===6) return p<.45?'左右を同じ項番号で比較。左の幅は一定、右の幅は縮む。':'上下に振動しても、振れ幅が0に近づけば収束する場合がある。';
  return p<.75 ? '収束は有限の値へ。発散には正の無限大、負の無限大、振動がある。' : '数列の未来は、一般項の性質から判断する。';
}
function renderFilm() {
  const frame=frameAt(seconds,portrait);
  const {scene,progress:p,n,sequence}=frame;
  const s=sequences[sequence];
  $('film-world').classList.toggle('orbit-enabled',scene>0&&scene<7);
  film.draw({...frame,...filmView,film:true});
  text($('scene-count'),`SCENE ${String(scene+1).padStart(2,'0')} / 08`);
  text($('scene-title'),scene===0 && p>.55?'∞ ― 無限の未来を見通す光 ―':names[scene]);
  $('film-equation').hidden=scene===7;
  if(scene!==7) {
    const expression=scene===6 ? (p>.46 ? '\\left|\\frac{(-1)^n}{n}\\right|=\\frac1n\\to0' : '(-1)^n\\quad\\Big|\\quad\\frac{(-1)^n}{n}')
      : scene===0 ? 'n\\to\\infty' : p>.72 ? limitTex(s) : 'a_n='+s.tex;
    math($('film-equation'),expression);
  }
  $('film-classification').hidden=scene!==7||p>.75;
  $('film-compare').hidden=scene!==6;
  $('film-lens').hidden=(scene===0&&p<.4)||scene===7;
  const gap=s.gap ? '差 '+format(s.gap(n)) : '差 —';
  text($('film-observation'), `n = ${format(n)}　aₙ = ${valueText(s,n)}\n${gap}　次: ${scene>=3&&scene<=6?format(n+1):next(n)}\n数学で求めた極限 ${result(s)}`);
  $('film-observation').style.whiteSpace='pre-line';
  text($('film-caption'),filmCaption(frame));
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
  selectOption($('sequence'),i,prefix[i]);
  selectOption($('compare'),i,prefix[i]);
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
    const xy=(n,y)=>[offset+45+(n-first)/(last-first||1)*(panel-62),plotBottom-(y-mid+range*.65)/(range*1.3)*(plotBottom-plotTop)];
    ctx.font='12px system-ui';
    ctx.fillStyle='#c0cadd';
    ctx.fillText(prefix[i],offset+13,18);
    ctx.fillText(logarithmic?'符号付き対数':'aₙ',offset+13,36);
    ctx.save();ctx.beginPath();ctx.rect(offset+42,plotTop,panel-54,plotBottom-plotTop+1);ctx.clip();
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
    for (const factor of [-.5,0,.5]) {
      const y=mid+range*factor;
      const [,py]=xy(first,y);
      ctx.fillText(Number(y.toPrecision(3)).toString(),offset+2,py+4);
    }
    ctx.fillText(format(first),offset+45,height-10);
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
    return `<dl><dt>一般項</dt><dd>${prefix[i]}</dd><dt>項番号 n</dt><dd>${format(state.n)}</dd><dt>値</dt><dd>${valueText(s,state.n)}</dd>
    ${$('show-gap').checked?'<dt>極限値との差</dt><dd>'+gap+'</dd>':''}<dt>次の観測</dt><dd>${next(state.n)}</dd>
    ${$('show-class').checked?'<dt>極限</dt><dd>'+result(s)+'</dd>':''}</dl>`;
  }).join('');
  $('analysis').innerHTML=ids.map(i=>{
    const s=sequences[i], tail=firstTail(s,state.epsilon,state.threshold);
    const showClass=$('show-class').checked;
    if(!showClass && state.hideGuides) return '';
    const tailText=s.kind==='finite' ? `n ≥ ${format(tail)} のすべての項で |aₙ − ${s.limit}| < ${state.epsilon}。`
      : tail===null ? '' : `n ≥ ${format(tail)} のすべての項で aₙ ${s.kind==='positive'?'>':'<'} ${format(state.threshold)}。`;
    return `<p><strong>${prefix[i]}${showClass?' · '+labels[s.kind]:''}</strong> ${!state.hideGuides?tailText:''}</p>` +
      (showClass?`<p>${s.rule}</p>`:'')+(expScale(s)?'<p>高さの尺度：sgn(aₙ) log₁₀(1 + |aₙ|)。横方向は項番号の対数。</p>':'');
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
  $('terms').innerHTML=`<table><thead><tr><th>n</th>${ids.map(i=>'<th>'+prefix[i]+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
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
