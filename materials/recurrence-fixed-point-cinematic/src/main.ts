import katex from 'katex';
import 'katex/dist/katex.min.css';
import './style.css';
import { clamp, describe, ease, example, fixedPoint, terms, timeline, titles, cue } from './model';
import { World, cinemaReady } from './world';

const get = <T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const math=(tex:string,displayMode=false)=>katex.renderToString(tex,{displayMode,throwOnError:true});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const params=new URLSearchParams(location.search);
const render=params.has('render');
const screen=get('screen'), searchView=params.get('mode')==='lab'?'lab':params.get('film')==='30'?'30':'90';
const film=new World(get<HTMLCanvasElement>('film'));
const plot=new World(get<HTMLCanvasElement>('plot'));
const transport=get<HTMLButtonElement>('play'),seek=get<HTMLInputElement>('seek');
const relative=get<HTMLButtonElement>('relative');
const inputs={a:get<HTMLInputElement>('a'),p:get<HTMLInputElement>('p'),q:get<HTMLInputElement>('q')};
const formats=[...document.querySelectorAll<HTMLAnchorElement>('[data-view]')];
const formatTime=(t:number)=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');

let short=searchView==='30', duration=short?30:90, position=0, playing=false, frame=0, lastFrame=0, cueKey='', chapter=-1;
let data={...example}, values=terms(data), found=false, shifted=false, shiftTime=-Infinity, invalid=false, labVisible=false, currentTerm=0;
let labStart=performance.now(), lastLabDraw=0, needsLab=true;
const chapterNav=get('chapters');
const fmt=new Intl.NumberFormat('ja',{maximumSignificantDigits:9});
const format=(v:number)=>fmt.format(Object.is(v,-0)?0:v);
const texNumber=(v:number)=>v.toPrecision(10).replace(/(?:\.0+|(\.\d+?)0+)(?=e|$)/,'$1').replace(/e([+-]?\d+)/,(_,n)=>'\\cdot 10^{'+Number(n)+'}');
const findView=(mode:string)=>formats.find(x=>x.dataset.view===mode);
const markView=(mode:string)=>formats.forEach(link=>{
  if(link.dataset.view===mode)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
});

function paint() {
  const {scene,u,i}=timeline(position,short);
  const shot=cue(scene,u,short), hologram=get('hologram');
  if (shot.key!==cueKey) {
    const old=hologram.querySelector('.main-formula');
    const echo=old && cueKey.startsWith(String(scene)) && (scene===3||scene===5||scene===6)?'<div class="echo" aria-hidden="true">'+old.innerHTML+'</div>':'';
    cueKey=shot.key;
    get('heading').textContent=titles[scene];
    get('caption').textContent=shot.caption;
    hologram.innerHTML=echo+'<div class="main-formula">'+math(shot.tex,true)+'</div>'+(shot.secondary?'<div class="sub-formula">'+math(shot.secondary,true)+'</div>':'');
    hologram.classList.toggle('gold',scene===3&&u>=.55||scene===6&&u>=.46||scene===7);
  }
  screen.dataset.scene=String(scene);
  screen.style.setProperty('--approach',String(scene===0&&!reduced.matches?1+ease((u-.74)*3.6)*.32:1));
  screen.style.setProperty('--outro',String(scene===7?1-ease((u-.47)*1.9)*.88:1));
  film.film(scene,u,position,reduced.matches);
  if(chapter!==i){
    chapter=i;
    get('counter').textContent='シーン '+(i+1)+' / '+(short?7:8);
    [...chapterNav.children].forEach((button,n)=>button.setAttribute('aria-pressed',String(i===n)));
  }
  seek.value=String(position);
  seek.setAttribute('aria-valuetext',formatTime(position)+' / '+formatTime(duration));
  get('clock').textContent=formatTime(position)+' / '+formatTime(duration);
}

function stop(){
  playing=false;
  cancelAnimationFrame(frame);
  transport.textContent='▶ PLAY';
  transport.setAttribute('aria-label','PLAY 再生');
}
function advance(now:number){
  if(!playing)return;
  if(!lastFrame)lastFrame=now;
  position=Math.min(duration,position+(now-lastFrame)/1000);
  lastFrame=now;
  paint();
  if(position>=duration){stop();return}
  frame=requestAnimationFrame(advance);
}
function play(){
  if(playing){stop();return}
  if(position>=duration)position=0;
  playing=true;lastFrame=0;
  transport.textContent='Ⅱ PAUSE';
  transport.setAttribute('aria-label','PAUSE 一時停止');
  frame=requestAnimationFrame(advance);
}
function go(t:number){stop();position=clamp(t,duration);paint()}
function mode(next:boolean){
  short=next;duration=short?30:90;$('#screen').classList.toggle('portrait',short);
  seek.max=String(duration);cueKey='';chapter=-1;
  chapterNav.replaceChildren();
  const cuts=timeline(0,short).cuts;
  cuts.slice(0,-1).forEach((start,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.innerHTML='<small>'+formatTime(start)+'</small>'+titles[timeline(start,short).scene];
    button.addEventListener('click',()=>go(start));
    chapterNav.append(button);
  });
  go(0);
}
function $(selector:string){return document.querySelector<HTMLElement>(selector)!}
function view(name:string, scroll=false){
  markView(name);
  if(name==='lab'){stop(); if(scroll)get('lab').scrollIntoView();return}
  mode(name==='30');
  if(scroll)screen.scrollIntoView({block:'nearest'});
}
formats.forEach(link=>link.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  history.pushState(null,'',link.getAttribute('href'));
  view(link.dataset.view!,true);
}));
addEventListener('popstate',()=>{
  const params=new URLSearchParams(location.search);
  view(params.get('mode')==='lab'?'lab':params.get('film')==='30'?'30':'90',true);
});
transport.addEventListener('click',play);
get('replay').addEventListener('click',()=>{go(0);play()});
seek.addEventListener('input',()=>go(Number(seek.value)));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
new ResizeObserver(paint).observe(screen);
reduced.addEventListener('change',()=>{paint();needsLab=true});

get('rule').innerHTML=math('a_{n+1}=pa_n+q',true);
get('a-label').innerHTML=math('a_1');
get('p-label').innerHTML=math('p');
get('q-label').innerHTML=math('q');

function updateLab(){
  invalid=Object.values(inputs).some(input=>!Number.isFinite(input.valueAsNumber)||!input.validity.valid);
  Object.values(inputs).forEach(input=>input.setAttribute('aria-invalid',String(!Number.isFinite(input.valueAsNumber)||!input.validity.valid)));
  get('input-error').textContent=invalid?'初項と q は −100〜100、p は −10〜10 の範囲で入力してください。':'';
  const find=get<HTMLButtonElement>('find');find.disabled=invalid;
  if(invalid){relative.disabled=true;return}
  data={a:inputs.a.valueAsNumber,p:inputs.p.valueAsNumber,q:inputs.q.valueAsNumber};
  values=terms(data);
  const point=fixedPoint(data.p,data.q);
  const c=point.kind==='one'?point.value:null;
  relative.disabled=!found||c===null;
  relative.textContent=shifted?'元の数直線に戻す':'cから見る';
  relative.setAttribute('aria-pressed',String(shifted));
  get('plot').setAttribute('aria-label',shifted?'固定点からの差を示す数直線':'数列の最初の6項を示す数直線');
  get('behavior').textContent=found?
    c===null?(point.kind==='all'?'すべての値が固定点です。各項は初項と同じ値です。':'固定点がなく、各項に同じ q を足します。'):describe(data.a,data.p,c):
    '色のついた点は数列の数です。「固定点を探す」を押すと、基準になる数がわかります。';
  let explanation='';
  if(found){
    explanation=math('c=pc+q',true);
    if(c!==null){
      explanation+=math('c=\\frac{q}{1-p}='+texNumber(c),true);
      if(shifted)explanation+=math('b_n=a_n-c,\\quad b_{n+1}=pb_n',true);
    }else{
      explanation+=math(data.q===0?'c=c':'0='+texNumber(data.q),true);
    }
  }
  get('proof').innerHTML=explanation;
  get('terms').replaceChildren(...values.map((v,i)=>{
    const cell=document.createElement('button');
    cell.type='button';
    cell.innerHTML='<span>'+math((shifted?'b':'a')+'_'+(i+1))+'</span><strong>'+format(shifted&&c!==null?v-c:v)+'</strong>';
    cell.addEventListener('click',()=>{currentTerm=i;labStart=performance.now()-i*860;needsLab=true;highlight()});
    return cell;
  }));
  needsLab=true;
}
function highlight(){
  [...get('terms').children].forEach((cell,i)=>cell.setAttribute('aria-pressed',String(i===currentTerm)));
}
function animateLab(now:number){
  if(labVisible && !invalid && (needsLab||!reduced.matches&&now-lastLabDraw>41)){
    const point=fixedPoint(data.p,data.q), c=found&&point.kind==='one'?point.value:null;
    const duration=860*values.length;
    const progress=((now-labStart)%duration)/duration;
    const step=reduced.matches?currentTerm:Math.min(values.length-1,Math.floor(progress*values.length));
    if(step!==currentTerm||needsLab){currentTerm=step;highlight()}
    const shift=ease((now-shiftTime)/850);
    const blend=reduced.matches?Number(shifted):shifted?shift:1-shift;
    plot.lab(values,c,data.p,reduced.matches?(step+.999)/values.length:progress,blend,reduced.matches?0:now/1000,reduced.matches?step:undefined);
    lastLabDraw=now;needsLab=false;
  }
  requestAnimationFrame(animateLab);
}
Object.values(inputs).forEach(input=>input.addEventListener('input',()=>{
  if(inputs.p.valueAsNumber===1){shifted=false;shiftTime=-Infinity}
  labStart=performance.now();updateLab();
}));
document.querySelectorAll<HTMLButtonElement>('[data-p]').forEach(button=>button.addEventListener('click',()=>{
  inputs.p.value=button.dataset.p!;
  inputs.p.dispatchEvent(new Event('input'));
}));
get('find').addEventListener('click',()=>{found=true;updateLab()});
relative.addEventListener('click',()=>{shifted=!shifted;shiftTime=performance.now();updateLab()});
get('reset').addEventListener('click',()=>{
  for(const key of ['a','p','q'] as const)inputs[key].value=String(example[key]);
  shifted=false;found=false;shiftTime=-Infinity;labStart=performance.now();currentTerm=0;updateLab();
});
new IntersectionObserver(([entry])=>{labVisible=entry.isIntersecting;needsLab=true}).observe(get('plot'));
new ResizeObserver(()=>{needsLab=true}).observe(get('plot'));

if(render){
  document.body.classList.add('render');
  document.body.classList.toggle('render-portrait',short);
} else requestAnimationFrame(animateLab);
mode(short);markView(searchView);updateLab();
void cinemaReady.then(paint);
if(searchView==='lab')requestAnimationFrame(()=>get('lab').scrollIntoView());
if(import.meta.env.DEV||render)Object.assign(window,{recurrenceFilm:{ready:cinemaReady,seek:go,state:()=>({time:position,short,playing,cue:cueKey})}});
