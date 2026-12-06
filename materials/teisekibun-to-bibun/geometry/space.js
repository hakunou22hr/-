const GOLD = '#ffbe62';
const ICE = '#63cfff';
const WHITE = '#fff4d6';
const TAU = Math.PI * 2;
const frac = n => n-Math.floor(n);
const noise = n => frac(Math.sin(n*41.331+79.217)*47731.373);
const clamp = n => Math.min(1,Math.max(0,n));
const smooth = n => { n=clamp(n);return n*n*(3-2*n); };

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
  for(const [scale,alpha,hue] of [[17,.055,color],[7,.13,color],[2.5,.28,color],[1,.94,WHITE]]) {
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
  haze(g,cx,cy,scale*.85,GOLD,.21);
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
    const power=Math.min(1,.20+r/220);
    light(g,arch(x,y,dx,r),n%3===0?ICE:GOLD,Math.max(.8,Math.min(4,r*.013)),power);
    const floor=[[x-dx,y+r],[x+dx,y+r]];
    light(g,floor,ICE,Math.max(.7,Math.min(2,r*.008)),.55*power);
    if(n<4){
      haze(g,x-dx,y+r*.4,r*.37,GOLD,power*.23);
      haze(g,x+dx,y+r*.4,r*.37,GOLD,power*.23);
    }
  }
  for(let i=0;i<115;i++){
    const a=noise(i)*TAU;
    const z=frac(noise(i+500)+rush*.40);
    const r=scale*(.035+z*z*1.3);
    const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
    const len=1+z*z*25;
    g.strokeStyle=i%5===0?ICE:GOLD;
    g.globalAlpha=z*.70;
    g.lineWidth=1+z;
    path(g,[[x,y],[x+Math.cos(a)*len,y+Math.sin(a)*len]]);
  }
  g.globalAlpha=1;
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
      const strength=row%4===0?.67:.33;
      light(g,sequence,color,.55,strength);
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
    light(g,Array.from({length:37},(_,i)=>project(scan,i*5.6/36)),color,1.25,.78);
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
  haze(g,w*.26,h*.59,w*.63,colors[0],.19);
  haze(g,w*.80,h*.44,w*.51,colors[1],.21);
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
  const power=id==='cancel'?.28:id==='origin'||id==='result'?.40:1;
  g.save();
  // The analytic surfaces remain behind the working equations and foreground graphs.
  if(power<1){
    surfaces(g,w,h,t,id,p,colors.map(c=>c.slice(0,7)),pointer,vertical);
    g.globalAlpha=1-power;
    g.fillStyle='#030916';
    g.fillRect(0,0,w,h);
  }else surfaces(g,w,h,t,id,p,colors,pointer,vertical);
  g.restore();
}
