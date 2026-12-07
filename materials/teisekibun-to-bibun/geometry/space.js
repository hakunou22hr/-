const GOLD = '#ffbe62';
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
  for(const [scale,alpha,hue] of [[25,.045,color],[10,.17,color],[3.5,.52,color],[1,.94,WHITE]]) {
    g.strokeStyle=hue;
    g.globalAlpha=alpha*power;
    g.lineWidth=Math.max(.35,width*scale);
    path(g,points);
  }
  g.globalAlpha=1;
}

function haze(g,x,y,r,color,power) {
  const gradient=g.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,color);
  gradient.addColorStop(.27,color+'9c');
  gradient.addColorStop(1,color+'00');
  g.fillStyle=gradient;
  g.globalAlpha=power;
  g.fillRect(x-r,y-r,r*2,r*2);
  g.globalAlpha=1;
}

function passage(g,w,h,t,p,pointer,vertical) {
  const scale=Math.min(w,h);
  const cx=w*(.5+(pointer?(pointer.x-.5)*.23:.035*Math.sin(t*1.35)));
  const cy=h*(.48+(pointer?(pointer.y-.5)*.14:.026*Math.sin(t*2.05)));
  const rush=t*1.5+smooth(p)*2.8;
  const ignition=.14+.43*pulse(p,.19,.19)+.52*pulse(p,.85,.20);
  g.globalCompositeOperation='lighter';
  haze(g,cx,cy,scale*.88,GOLD,ignition*.48);
  haze(g,cx+w*.17,cy-h*.16,scale*.68,ICE,ignition*.60);
  haze(g,cx-w*.19,cy+h*.20,scale*.64,VIOLET,ignition*.45);
  for(let lane=0;lane<5;lane++){
    const offset=(lane-2)*scale*.06;
    const sweep=frac(rush*.53+lane*.137);
    const length=scale*(.15+sweep*.45);
    const x=cx+offset*(1+sweep*2);
    light(g,[[x,cy+length*.18],[cx+offset*7,cy+length]],lane%2 ? ICE:GOLD,2.0,.18+sweep*.43);
  }
  const arch=(x,y,dx,dy)=>[[x-dx,y+dy],[x-dx,y-dy*.66],[x-dx*.78,y-dy],[x+dx*.78,y-dy],[x+dx,y-dy*.66],[x+dx,y+dy]];
  // Parallel light guides and segmented arches share one vanishing point.
  for(let side of [-1,1]){
    light(g,[[cx+side*8,cy+9],[cx+side*w*.66,h*1.1]],ICE,1.1,.62);
    light(g,[[cx+side*8,cy+9],[cx+side*w*.84,h*.96]],GOLD,2,.57);
  }
  for(let n=9;n>=0;n--){
    const z=.24+(n+1-frac(rush))*.74;
    const r=scale*.46/z;
    if(r>h*2.4)continue;
    const x=cx+Math.sin(z*.53+t*.48)*r*.10;
    const y=cy+Math.cos(z*.43+t*.3)*r*.03;
    const dx=r*(vertical?.88:1.36);
    const power=Math.min(1,.24+r/190+ignition*.26);
    light(g,arch(x,y,dx,r),n%3===0?ICE:GOLD,Math.max(.9,Math.min(5,r*.019)),power);
    const floor=[[x-dx,y+r],[x+dx,y+r]];
    light(g,floor,ICE,Math.max(.7,Math.min(2,r*.008)),.55*power);
    if(n<3){
      const rim=n%3===0?ICE:GOLD;
      haze(g,x-dx,y+r*.25,r*.52,rim,power*.25);
      haze(g,x+dx,y+r*.25,r*.52,rim,power*.25);
    }
  }
  for(let i=0;i<115;i++){
    const a=noise(i)*TAU;
    const z=frac(noise(i+500)+rush*.40);
    const r=scale*(.035+z*z*1.3);
    const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
    const len=1+z*z*(27+48*ignition);
    g.strokeStyle=i%5===0?ICE:GOLD;
    g.globalAlpha=z*.70;
    g.lineWidth=1+z;
    path(g,[[x,y],[x+Math.cos(a)*len,y+Math.sin(a)*len]]);
  }
  g.globalAlpha=1;
  g.globalCompositeOperation='source-over';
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

export function drawSpace(g,w,h,t,id,p,colors,pointer,vertical) {
  g.fillStyle='#030915';
  g.fillRect(0,0,w,h);
  if(id==='tunnel'){
    passage(g,w,h,t,p,pointer,vertical);
    if(p<.16){
      g.fillStyle=`rgba(245,233,207,${.45*(1-p/.16)})`;
      g.fillRect(0,0,w,h);
    }
    return;
  }
  const accent = id==='cancel' ? pulse(p,.65,.125) : id==='result' ? pulse(p,.37,.2) : pulse(p,.46,.25);
  const sweep = .5+.5*Math.sin(t*.9);
  g.globalCompositeOperation='lighter';
  haze(g,w*(.18+.13*sweep),h*.60,w*.62,colors[0],.24+accent*.19);
  haze(g,w*(.84-.12*sweep),h*.40,w*.61,colors[1],.26+accent*.18);
  haze(g,w*.64,h*.89,w*.55,VIOLET,.13+accent*.08);
  g.globalCompositeOperation='source-over';
  const drift=pointer?(pointer.x-.5)*w*.07:0;
  for(let i=0;i<145;i++){
    const z=frac(noise(i+900)+t*.058);
    const x=frac(noise(i)+z*.36)*w+drift;
    const y=frac(noise(i+120)+z*.12)*h;
    g.globalAlpha=.13+z*.44;
    g.fillStyle=i%6===0?colors[0]:i%7===0?colors[1]:'#c8edff';
    const r=.65+z*z*1.65;
    g.fillRect(x,y,r,r);
  }
  g.globalAlpha=1;
  g.save();
  surfaces(g,w,h,t,id,p,colors,pointer,vertical);
  if(id==='cancel'){
    g.fillStyle='#03091668';
    g.fillRect(0,0,w,h);
  }else if(id==='origin'||id==='result'){
    g.fillStyle='#03091630';
    g.fillRect(0,0,w,h);
  }
  g.restore();
}

export function energyRelease(g,w,h,x,y,p,colors) {
  const strength=Math.sin(Math.PI*clamp(p))**1.25;
  if(strength<=.001)return;
  const scale=Math.min(w,h);
  g.save();
  g.globalCompositeOperation='lighter';
  haze(g,x,y,scale*(.14 + .44*p),colors[0],strength*.54);
  haze(g,x+scale*.02,y,scale*(.12 + .27*p),colors[1],strength*.52);
  haze(g,x,y,scale*.095,'#fff0b2',strength*.72);
  for(let i=0;i<3;i++){
    const rate=clamp((p-i*.10)*1.30);
    const radius=scale*(.035+rate*.51);
    const rim=colors[i%2];
    g.beginPath();
    g.ellipse(x,y,radius,Math.max(1,radius*(.32+i*.055)),i*.143,0,TAU);
    g.lineWidth=8-i*1.25;
    g.strokeStyle=rim+'36';
    g.globalAlpha=strength*(1-rate);
    g.stroke();
    g.strokeStyle=rim;
    g.lineWidth=1.7;
    g.stroke();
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
    g.lineWidth=i%7===0?2.2:1.0;
    path(g,[[x+dx,y+dy],[x+dx*trail,y+dy*trail]]);
  }
  g.restore();
}
