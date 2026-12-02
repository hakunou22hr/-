import katex from 'katex';
import 'katex/dist/katex.min.css';
import {renderStage} from './stage.mjs';
import {environmentNames} from './environments.mjs';
import {colors,names,terms,TAU,derivative,clamp,ease} from './math.mjs';

const $ = id => document.getElementById(id);
const canvas=$('plot'), ctx=canvas.getContext('2d',{alpha:false});
const termPanels=$('termPanels'), termCards=[...termPanels.children];
const vectorToggles=Array.from(document.querySelectorAll('[data-vector]'));
const presets=Array.from(document.querySelectorAll('[data-preset]'));
const motionReduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const newState=()=>({ t:0,n:0,playing:false,R:1,omega:1,view:'orbit',physical:0,targetPhysical:0,
  layerMix:0,overlapFrom:0,overlapAt:0,extra:new Set(),history:new Map(),transition:null,
  angleUntil:0,pending:0,dimension:3,azimuth:0,zoom:1 });
let state=newState(),last=performance.now(), dirty=true, formulas='', pointer=null;

function media(name){return new URL(`../../media/${name}`,location.href).href;}
const environments=environmentNames.map((name,index)=>{
  if(![2,3,4].includes(index)) return null;
  const image=new Image();
  image.addEventListener('load',()=>{environments[index]=image;dirty=true;},{once:true});
  image.src=media(`circular-motion-environments/${name}.jpg`);
  return null;
});
for(const seconds of [90,30]){
  const video=$('video'+seconds);
  video.src=media(`circular-motion-${seconds}s.mp4?v=classroom-daylight-v3`);
  video.poster=media(`circular-motion-review/${seconds}s-${seconds===90?'17':'21'}.jpg?v=classroom-daylight-v3`);
}
$('watch90').href=$('video90').src;
$('download30').href=$('video30').src;
document.querySelector('.actions a').addEventListener('click',()=>{$('video90').play().catch(()=>{});});
for(const [second,label] of [[2,'教室'],[9,'天体観測施設'],[17,'青い軌跡'],[26,'微分装置と速度'],[38,'中心方向の加速度'],[49,'躍度'],[59,'成分の変換'],[70,'4層の円運動'],[81,'金色の衝撃波'],[85,'軌跡の融合'],[89,'教室への帰還']]){
  const link=document.createElement('a'), img=document.createElement('img');
  link.href=media(`circular-motion-review/90s-${String(second).padStart(2,'0')}.jpg?v=classroom-daylight-v3`);
  img.src=link.href;img.loading='lazy';img.alt='';
  link.append(img,`${second}秒・${label}`);$('sceneGallery').append(link);
}
function openGalleryFromLink(){if(location.hash==='#scenes') $('scenes').open=true;}
window.addEventListener('hashchange',openGalleryFromLink);
openGalleryFromLink();
for(const node of document.querySelectorAll('[data-math]')) katex.render(node.dataset.math,node,{throwOnError:false});

function selected(){
  if(state.view==='layers'||state.view==='overlap') return Array.from(new Set([0,1,2,3,state.n]));
  return [...new Set([...state.extra,state.n])].sort((a,b)=>a-b);
}
function sample(){
  for(const order of selected()){
    if(state.transition && order===state.n) continue;
    const entry=state.history.get(order);
    if(entry) entry.end=Math.max(entry.end,state.t);
    else state.history.set(order,{start:state.t,end:state.t});
  }
}
function clearTrails(){
  state.history.clear();
  sample();
  dirty=true;
}
function setOrder(n){
  state.pending=0;
  state.transition=null;
  state.angleUntil=0;
  state.n=n;
  sample();
  dirty=true;
}
function next(now){
  if(state.n>=12) return;
  state.pending=Math.max(0,state.pending-1);
  state.targetPhysical=0;
  $('origin').value='0';
  state.n++;
  state.transition={start:now,duration:motionReduced?180:1100};
  dirty=true;
}
function parameters(){
  state.R=+$('radius').value;
  state.omega=+$('omega').value*+$('direction').value;
  setOrder(state.n);
  clearTrails();
}
function view(value,now=performance.now()){
  state.overlapFrom=state.layerMix;
  state.overlapAt=now;
  state.view=value;
  if(value!=='orbit'){
    state.targetPhysical=0;
    $('origin').value='0';
  }
  $('view').value=value;
  sample();
  dirty=true;
}
function preset(name){
  for(const button of presets) button.setAttribute('aria-pressed',String(button.dataset.preset===name));
  state.extra.clear();
  $('parameters').open=name==='parameters';
  $('drawing').open=true;
  state.targetPhysical=0;
  const comparison=['layers','physics'].includes(name);
  view(name==='layers'?'layers':'orbit');
  if(name==='physics'){
    state.extra=new Set([0,1,2,3]);
    state.targetPhysical=1;
  }
  if(comparison) setOrder(0);
  $('origin').value=String(state.targetPhysical);
  sample();
}
for(const button of presets) button.addEventListener('click',()=>preset(button.dataset.preset));
$('differentiate').onclick=()=>{
  if(state.transition){state.pending=Math.min(12-state.n,state.pending+1);dirty=true;}
  else next(performance.now());
};
$('back').onclick=()=>setOrder(Math.max(0,state.n-1));
$('order').oninput=e=>setOrder(+e.target.value);
$('time').oninput=e=>{
  if(state.transition) return;
  state.t=+e.target.value;state.playing=false;
  sample();dirty=true;
};
$('play').onclick=()=>{
  if(!state.playing && state.t>=20){state.t=0;clearTrails();}
  state.playing=!state.playing;dirty=true;
};
$('trails').onchange=()=>{dirty=true;};
$('clear').onclick=clearTrails;
for(const toggle of vectorToggles) toggle.onchange=()=>{
  const order=+toggle.dataset.vector;
  if(toggle.checked) state.extra.add(order);
  else {
    state.extra.delete(order);
    if(order===state.n){
      const replacement=[...state.extra].find(j=>j!==order);
      if(replacement!==undefined) setOrder(replacement);
    }
  }
  sample();dirty=true;
};
$('all').onchange=()=>{
  if(!$('all').checked && state.view!=='orbit') view('orbit');
  state.extra=$('all').checked?new Set([0,1,2,3]):new Set();
  sample();dirty=true;
};
$('view').onchange=e=>view(e.target.value);
$('origin').onchange=e=>{
  const physical=+e.target.value;
  if(physical && state.view!=='orbit') view('orbit');
  state.targetPhysical=physical;dirty=true;
};
for(const id of ['radius','omega','direction']) $(id).oninput=parameters;
$('sampleSpeeds').onclick=e=>{
  if(!e.target.matches('[data-omega]')) return;
  const value=+e.target.dataset.omega;
  $('omega').value=Math.abs(value);$('direction').value=value<0?-1:1;
  parameters();
};
$('dimension').onchange=e=>{state.dimension=+e.target.value;dirty=true;};
$('quality').onchange=()=>{dirty=true;};
$('zoom').oninput=e=>{state.zoom=+e.target.value;dirty=true;};
$('azimuth').oninput=e=>{state.azimuth=+e.target.value;dirty=true;};
$('reset').onclick=()=>{
  state=newState();
  for(const [id,value] of Object.entries({radius:1,omega:1,direction:1,speed:1,dimension:3,quality:'high',zoom:1,azimuth:0})) $(id).value=value;
  $('trails').checked=true;
  preset('relay');clearTrails();
};

canvas.addEventListener('pointerdown',e=>{
  if(state.dimension===2) return;
  canvas.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,x:e.clientX};
});
canvas.addEventListener('pointermove',e=>{
  if(pointer?.id!==e.pointerId) return;
  state.azimuth=Math.max(-50,Math.min(50,state.azimuth+(e.clientX-pointer.x)*.34));
  pointer.x=e.clientX;$('azimuth').value=state.azimuth;dirty=true;
});
for(const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,()=>{pointer=null;});
new ResizeObserver(()=>{dirty=true;}).observe(canvas);

function formulaTex(n){
  const v='\\vec r'+(n?`^{(${n})}`:'')+'(t)';
  if(state.omega===0) return `${v}=${n?'\\vec 0':'(R,0)'}`;
  if(state.R===1 && state.omega===1){
    const alias=['','\\vec v(t)=','\\vec a(t)=','\\vec j(t)='][n]||'';
    const same=n&&n%4===0?'=\\vec r(t)':'';
    return `${alias}${v}=(${terms[n%4].join(',\\ ' )})${same}`;
  }
  return `${v}=R\\omega^{${n}}\\!\\left(\\cos\\!\\left(\\omega t+\\frac{${n}\\pi}{2}\\right),\\ \\sin\\!\\left(\\omega t+\\frac{${n}\\pi}{2}\\right)\\right)`;
}
function updateReadout(now,orders,rotation){
  const {n,t,R,omega,transition}=state;
  termPanels.hidden=!transition || omega===0;
  if(!termPanels.hidden){
    const u=rotation;
    for(const [i,card] of termCards.entries()){
      const x=(i===0?-1:1)*(1-2*u)*49;
      const y=(i===0?-1:1)*Math.sin(u*Math.PI)*21;
      const expression=R===1&&omega===1?
        u<.5?terms[(n-1)%4][i]:terms[n%4][1-i]:
        u<.5?['x','y'][i]:['\\omega x','-\\omega y'][i];
      if(card.dataset.expression!==expression){
        card.dataset.expression=expression;katex.render(expression,card,{throwOnError:false});
      }
      card.style.transform=`translate(calc(-50% + ${x}px), ${y}px)`;
    }
  }
  const destination=formulaTex(transition && rotation<.55 ? n-1 : n);
  if(formulas!==destination){katex.render(destination,$('formula'),{throwOnError:false});formulas=destination;}
  const displayed=transition&&rotation<.55?n-1:n;
  const v=derivative(t,displayed,R,omega);
  const f=x=>Math.abs(x)<.0005?'0.000':x.toFixed(3);
  $('components').textContent=`成分 (${f(v.x)}, ${f(v.y)})　大きさ ${f(v.magnitude)}`;
  const direction=omega===0?'ゼロベクトル':omega>0?'反時計回り 90°':'時計回り 90°';
  const reunion=n>0&&n%4===0&&omega!==0;
  const message=transition?`時刻固定 · ${direction}${state.pending?`（待機 ${state.pending} 回）`:''}`:
    reunion?Math.abs(omega)===1?`累積 ${n*90}° · 位置ベクトルと一致`:`累積 ${n*90}° · 大きさは位置の ${Math.pow(Math.abs(omega),n).toPrecision(4)} 倍`:
    now<state.angleUntil?direction:state.targetPhysical&&n===2?'加速度は中心方向':state.targetPhysical&&n===3?'躍度は速度と逆向き':state.playing?'時間経過による円運動':names[n%4]+'ベクトル';
  if($('status').textContent!==message) $('status').textContent=message;
  $('clock').textContent=`t = ${t.toFixed(2)} s${transition?' · 固定':''}`;
  $('worldName').textContent=state.view==='layers'?'4層の円運動':state.view==='overlap'?'軌跡の重ね合わせ':state.targetPhysical?'エネルギー施設':'微分装置';
  $('timeValue').textContent=`${t.toFixed(2)} s`;$('time').value=t;$('time').disabled=Boolean(transition);
  $('orderValue').textContent=n;$('order').value=n;
  $('radiusValue').textContent=String(R);$('omegaValue').textContent=`${omega} rad/s`;
  $('azimuthValue').textContent=`${Math.round(state.azimuth)}°`;
  $('play').textContent=state.playing?'一時停止':t>0&&t<20?'再開':'自動円運動';
  $('differentiate').disabled=n+state.pending>=12;$('back').disabled=n===0;
  canvas.classList.toggle('orbiting',state.dimension===3);
  for(const toggle of vectorToggles) toggle.checked=orders.includes(+toggle.dataset.vector);
  $('all').checked=[0,1,2,3].every(j=>orders.includes(j));
  const key=orders.join(',');
  if($('legend').dataset.orders!==key){
    $('legend').dataset.orders=key;
    $('legend').replaceChildren(...orders.map(j=>{
      const el=document.createElement('span');
      el.style.setProperty('--vector',colors[j%4]);
      el.textContent=j<4?names[j]:`${j}回微分`;return el;
    }));
  }
  const degree=n===0?'I': ['I','J','−I','−J'][n%4];
  $('matrixReadout').textContent=`微分 ${n} 回：J の ${n} 乗は ${degree}。一般の角速度では、これに ω の ${n} 乗を掛けます。`;
}
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  let rotation=1;
  if(state.transition){
    rotation=ease((now-state.transition.start)/state.transition.duration);
    if(rotation===1){
      state.transition=null;state.angleUntil=now+650;sample();
    }
    dirty=true;
  } else if(state.pending && now>=state.angleUntil){
    next(now);rotation=0;
  } else if(state.playing && !state.pending){
    state.t=Math.min(20,state.t+dt*+$('speed').value);
    if(state.t===20) state.playing=false;
    sample();dirty=true;
  }
  if(state.angleUntil && now>=state.angleUntil){state.angleUntil=0;dirty=true;}
  const targetPhysical=state.transition?0:state.targetPhysical;
  if(Math.abs(targetPhysical-state.physical)>.001){
    state.physical+=(targetPhysical-state.physical)*Math.min(1,dt*9);
    if(Math.abs(targetPhysical-state.physical)<.002) state.physical=targetPhysical;
    dirty=true;
  }
  const separation=state.view==='layers'?1:0;
  if(state.layerMix!==separation){
    const a=ease((now-state.overlapAt)/800);
    state.layerMix=state.overlapFrom+(separation-state.overlapFrom)*a;
    dirty=true;
  }
  if(!dirty) return;
  dirty=false;
  const {n,t,R,omega,physical,layerMix,dimension,zoom,azimuth,view}=state;
  const orders=selected();
  const low=$('quality').value==='low';
  const dpr=low?1:Math.min(devicePixelRatio||1,1.65);
  const {width,height}=canvas.getBoundingClientRect();
  const w=Math.round(width*dpr), h=Math.round(height*dpr);
  if(!w||!h) return;
  if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
  const layered=layerMix>.01&&dimension===3;
  const angle=azimuth*Math.PI/180;
  const near=1-.18*Math.sin(Math.PI*rotation);
  const eye=dimension===2?[0,0,6.4/zoom]:layered?[Math.sin(angle)*8/zoom,-8.2/zoom,7.1/zoom]:[Math.sin(angle)*5.4/zoom,.35/zoom,6.45*near/zoom];
  const starts={}, ends={};
  for(const [order,entry] of state.history){starts[order]=entry.start;ends[order]=entry.end;}
  renderStage(ctx,w,h,{seconds:now/1000,u:.2,world:layered?4:physical>.1?3:2,n,t,R,omega,rotation,
    physical,starts,ends,environments,layers:layered,fusion:1-layerMix,flat:dimension===2,low,overlap:view==='overlap',
    camera:{eye,target:[0,0,0]}, selected:orders,
    traceOrders:view==='overlap'?[0,1,2,3]:[...state.history.keys()],
    visibleTrace:$('trails').checked&&physical<.01, rightAngle:now<state.angleUntil});
  updateReadout(now,orders,rotation);
}
clearTrails();
requestAnimationFrame(loop);
