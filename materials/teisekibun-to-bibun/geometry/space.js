import { atmosphere, current, glow } from './atmosphere.js';
import { drawMath, mathMetrics } from '../math.js';

const GOLD = '#ffbb42';
const AMBER = '#e88421';
const PALE_GOLD = '#ffe9a1';
const ICE = '#35dcff';
const VIOLET = '#a45aff';
const WHITE = '#fff4d6';
const TAU = Math.PI * 2;
const frac = n => n-Math.floor(n);
const noise = n => frac(Math.sin(n*41.331+79.217)*47731.373);
const clamp = n => Math.min(1,Math.max(0,n));
const smooth = n => { n=clamp(n);return n*n*(3-2*n); };
const pulse = (t,center,width) => Math.exp(-((t-center)**2)/(width**2));

function path(g,points) {
  g.beginPath();
  for(let i=0;i<points.length;i++) {
    const [x,y]=points[i];
    if(i)g.lineTo(x,y);else g.moveTo(x,y);
  }
  g.stroke();
}

function light(g,points,color,width=1,power=1) {
  g.lineCap='round';
  g.lineJoin='round';
  for(const [scale,alpha,hue] of [[30,.035,color],[12,.10,color],[4,.25,color],[1,.71,color]]) {
    g.strokeStyle=hue;
    g.globalAlpha=alpha*power;
    g.lineWidth=Math.max(.35,width*scale);
    path(g,points);
  }
  g.globalAlpha=1;
}

function passage(g,makeCanvas,w,h,t,p,pointer,vertical) {
  const scale=Math.min(w,h);
  const cx=w*(.5+(pointer?(pointer.x-.5)*.23:.035*Math.sin(t*1.35)));
  const cy=h*(.46+(pointer?(pointer.y-.5)*.14:.042*Math.sin(t*1.65)));
  const rush=t*1.55+smooth(p)*3.1;
  const ignition=.35+.38*pulse(p,.81,.24);
  g.save();
  g.globalCompositeOperation='screen';
  glow(g,makeCanvas,cx,cy,scale*.83,GOLD,ignition*.48);
  glow(g,makeCanvas,cx+w*.20,cy+h*.21,scale*.61,AMBER,ignition*.54);
  glow(g,makeCanvas,cx-w*.21,cy-h*.08,scale*.45,GOLD,ignition*.40);
  glow(g,makeCanvas,cx+w*.22,cy-h*.17,scale*.74,ICE,.38);
  for(let n=10;n>=0;n--){
    const distance=.22+(n+1-frac(rush))*.72;
    const radius=scale*.52/distance;
    if(radius>h*2.2)continue;
    const x=cx+Math.sin(distance*.54+t*.49)*radius*.16;
    const y=cy+Math.cos(distance*.61+t*.30)*radius*.07;
    const hue=n%3===1?ICE:GOLD;
    const gain=Math.min(.97,.30+radius/215);
    const rx=radius*(vertical?.88:1.33);
    const outline=[];
    for(let i=0;i<38;i++){
      const a=(i/37)*Math.PI*1.19-Math.PI*.095;
      const wave=.95+.05*Math.sin(a*5+t*.95+n);
      const px=x+Math.cos(a)*rx*wave;
      const py=y-Math.sin(a)*radius*wave;
      outline.push([px,py]);
      const sparkle=.66+.34*Math.sin(t*2.1+i*.42+n*.83);
      glow(g,makeCanvas,px,py,Math.max(3,radius*.12),hue,gain*sparkle*(hue===GOLD?.74:.58));
    }
    light(g,outline,hue,Math.max(.6,Math.min(radius*.008,1.8)),gain*.76);
    if(hue===GOLD)light(g,outline,PALE_GOLD,Math.max(.48,Math.min(radius*.0035,.87)),gain*.69);
    const floor=radius*.69;
    light(g,[[x-rx*.95,y+floor],[x-rx*.38,y+floor*1.07],[x+rx*.38,y+floor*1.07],[x+rx*.95,y+floor]],ICE,1,gain*.26);
  }
  for(let i=0;i<143;i++){
    const a=noise(i)*TAU;
    const z=frac(noise(i+500)+rush*.40);
    const r=scale*(.035+z*z*1.3);
    const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
    const len=2+z*z*42;
    g.strokeStyle=i%4===0?GOLD:ICE;
    g.globalAlpha=z*.68;
    g.lineWidth=.7+z;
    path(g,[[x,y],[x+Math.cos(a)*len,y+Math.sin(a)*len]]);
  }
  const symbols=['sourceP','kernel','splitA','splitB','cosIntegral','partsP','plus','minus','function','result'];
  for(let i=0;i<22;i++){
    const side=i%2===0?-1:1;
    const lane=Math.floor(i/2);
    const z=frac(lane*.083+rush*.145+(side===1?.038:0));
    const depth=.07+.93*z*z;
    const x=cx+side*w*(.12+.54*depth);
    const y=cy+h*((noise(i+251)-.45)*.77*depth+.018*Math.sin(t+i));
    const key=symbols[i%symbols.length];
    const size=Math.min((vertical?29:36)*depth+4,w*.29/mathMetrics(key,1).width);
    if(size<6)continue;
    const alpha=Math.sin(Math.PI*z)*(.75+.25*Math.sin(t*.8+i));
    g.save();
    g.translate(x,y);
    g.rotate(side*(.05+.10*depth));
    g.globalAlpha=alpha;
    g.shadowColor=side===-1?'#ffb943c0':'#58caff80';
    g.shadowBlur=5+size*.29;
    drawMath(g,makeCanvas,key,0,0,size,side===-1?PALE_GOLD:'#bdeeff');
    g.restore();
  }
  g.restore();
}

function surfaces(g,w,h,t,id,p,colors,pointer,vertical) {
  const spread=id==='split'?.36*smooth(p):id==='cancel'?.29*(1-smooth(p)):.14;
  const tilt=.58*Math.sin(.32*t)+(pointer?(pointer.x-.5)*1.3:0);
  const sx=w*(vertical?.122:.166), sy=h*(vertical?.10:.175);
  const c=Math.cos(tilt), s=Math.sin(tilt);
  for(const side of [-1,1]){
    const center=w*(.5+side*spread);
    const color=colors[side===-1?0:1];
    function project(x,z) {
      const u=(x-2.8)/2.8;
      const v=(z-2.8)/2.8;
      const moved=u*c-v*s;
      const depth=u*s+v*c;
      let value;
      if(id==='result'||id==='differentiate') value=side===-1?1-Math.cos(x):Math.sin(x);
      else if(id==='parts'||id==='bounds') value=(x-z)*Math.sin(z)*.38;
      else value=(side===-1?x:-z)*Math.cos(z)*.30;
      const focal=1/(1+depth*.24);
      return [center+moved*sx*2.15*focal,h*(vertical?.61:.57)+(depth*.63-value*.78)*sy*focal];
    }
    for(let row=0;row<=15;row++){
      const z=row*5.6/15;
      const sequence=Array.from({length:25},(_,i)=>project(i*5.6/24,z));
      const scanner=frac(t*.38+(side===1?.35:0))*15;
      const energy=pulse(row,scanner,1.5);
      const strength=(row%4===0?.64:.29)+energy*.32;
      light(g,sequence,color,.55+energy*.85,strength);
    }
    g.strokeStyle=color;
    g.globalAlpha=.20;
    g.lineWidth=.65;
    for(let col=0;col<=12;col++){
      const x=col*5.6/12;
      path(g,Array.from({length:25},(_,i)=>project(x,i*5.6/24)));
    }
    g.globalAlpha=1;
    const scan=frac(t*.34+(side===1?.25:0))*5.6;
    light(g,Array.from({length:37},(_,i)=>project(scan,i*5.6/36)),color,1.9,.94);
  }
}

export function drawSpace(g,makeCanvas,w,h,t,id,p,colors,pointer,vertical) {
  g.fillStyle='#030b1d';
  g.fillRect(0,0,w,h);
  atmosphere(g,makeCanvas,w,h,t,pointer,id==='tunnel');
  if(id==='tunnel'){
    passage(g,makeCanvas,w,h,t,p,pointer,vertical);
    if(p<.16){
      g.fillStyle=`rgba(245,233,207,${.45*(1-p/.16)})`;
      g.fillRect(0,0,w,h);
    }
    return;
  }
  current(g,makeCanvas,w,h,t,id,p,colors,pointer);
  g.save();
  surfaces(g,w,h,t,id,p,colors,pointer,vertical);
  if(id==='cancel'){
    g.fillStyle='#03091650';
    g.fillRect(0,0,w,h);
  }else if(id==='origin'||id==='result'){
    g.fillStyle='#03091625';
    g.fillRect(0,0,w,h);
  }
  g.restore();
}

export function energyRelease(g,makeCanvas,w,h,x,y,p,colors) {
  const strength=Math.sin(Math.PI*clamp(p))**1.25;
  if(strength<=.001)return;
  const scale=Math.min(w,h);
  g.save();
  g.globalCompositeOperation='lighter';
  glow(g,makeCanvas,x,y,scale*(.22+.46*p),colors[0],strength*.61);
  if(colors[0]==='#ffd495'){
    glow(g,makeCanvas,x,y,scale*(.10+.29*p),GOLD,strength*.56);
    glow(g,makeCanvas,x-scale*.12,y+scale*.07,scale*.34,AMBER,strength*.42);
  }
  glow(g,makeCanvas,x+scale*.02,y,scale*(.14+.30*p),colors[1],strength*.56);
  glow(g,makeCanvas,x,y,scale*.13,'#fff0b2',strength*.42);
  for(let i=0;i<88;i++){
    const a=noise(i+367)*TAU;
    const wave=clamp(p*1.1-noise(i+23)*.34);
    const radius=scale*(.025+.47*wave);
    const x0=x+Math.cos(a)*radius;
    const y0=y+Math.sin(a)*radius*(.44+noise(i)*.18);
    if(i%7===0)glow(g,makeCanvas,x0,y0,4+noise(i+28)*11,colors[i%2],strength*.50);
    else{
      g.fillStyle=colors[i%2];
      g.globalAlpha=strength*(1-wave)*.91;
      const rr=.75+noise(i+99)*2;
      g.fillRect(x0,y0,rr,rr);
    }
  }
  for(let i=0;i<104;i++){
    const a=noise(i+600)*TAU;
    const velocity=.24+.76*noise(i+1400);
    const distance=(.025+.59*p)*scale*velocity;
    const dx=Math.cos(a)*distance,dy=Math.sin(a)*distance*.61;
    const gain=strength*(.26+.70*noise(i+230));
    const trail=1+.08+velocity*.10;
    g.globalAlpha=gain;
    g.strokeStyle=i%4?colors[i%2]:WHITE;
    g.lineWidth=i%7===0?1.8:.8;
    path(g,[[x+dx,y+dy],[x+dx*trail,y+dy*trail]]);
  }
  g.restore();
}
