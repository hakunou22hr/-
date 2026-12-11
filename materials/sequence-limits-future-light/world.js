import { cameraAt } from './film-camera.js';
import { plate } from './cinematography.js';
import { MAX, sequences, format, plottedValue, scaleFor } from './model.js';

const palette = { gold:'#ffc36a', white:'#fff3ca', blue:'#61e1ff', red:'#ff5262', green:'#84ffd0', violet:'#ca8dff' };
const random = x => (Math.sin(x*127.1+7.91)*43758.5453)%1 + 1;
const mix = (a,b,t) => a+(b-a)*t;
const log = n => Math.log10(n);
const vec = (x,y,z) => [x,y,z];
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const dot = (a,b) => a.reduce((v,x,i)=>v+x*b[i],0);
const unit = a => a.map(v=>v/Math.hypot(...a));
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const smooth = t => (t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
const triangle = (x,y,z,s) => [[x-s,y,z],[x,y+s,z],[x+s,y,z+s]];
const boundHeights = [10,100,1000,10000];

function height(s, n, scale, centered) {
  if (s.kind==='positive'||s.kind==='negative'||s===sequences[10]) {
    return (s.exponential ? plottedValue(s,n) : Math.sign(s.value(n))*Math.log10(1+Math.abs(s.value(n))))*scale;
  }
  if (centered && s.limit !== undefined) return (s===sequences[1] ? 1/n : s===sequences[11] ? 0 : s.value(n))*scale;
  return s.value(n)*scale;
}

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', {alpha:false});
    this.width = 0;
    this.height = 0;
  }
  resize() {
    const {width,height} = this.canvas.getBoundingClientRect();
    const pixelRatio = Math.min(devicePixelRatio,1.5,1440/Math.max(width,height));
    const w = Math.round(width*pixelRatio), h = Math.round(height*pixelRatio);
    if (w!==this.width || h!==this.height) {
      this.canvas.width = this.width = w;
      this.canvas.height = this.height = h;
    }
  }
  view(x,y,w,h,eye,target,zoom=1,bank=0) {
    const {ctx} = this;
    this.viewport = [x,y,w,h];
    this.eye = eye;
    this.forward = unit(sub(target,eye));
    this.right = unit(cross([0,1,0],this.forward));
    this.up = cross(this.forward,this.right);
    if(bank){
      const right=this.right,up=this.up;
      this.right=right.map((x,i)=>x*Math.cos(bank)+up[i]*Math.sin(bank));
      this.up=up.map((x,i)=>x*Math.cos(bank)-right[i]*Math.sin(bank));
    }
    this.focal = Math.min(w,h)*1.04*zoom;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x,y,w,h);
    ctx.clip();
  }
  cameraSpace(p) {
    const d = sub(p,this.eye);
    return [dot(d,this.right),dot(d,this.up),dot(d,this.forward)];
  }
  project([x,y,z]) {
    const [vx,vy,w,h] = this.viewport;
    const f = this.focal/z;
    return [vx+w*.5+x*f,vy+h*.51-y*f,f];
  }
  point(p) {
    const d = this.cameraSpace(p);
    return d[2]>.14 ? this.project(d) : null;
  }
  line(a,b,color,width=1,alpha=1) {
    let p=this.cameraSpace(a), q=this.cameraSpace(b);
    if (p[2]<=.15 && q[2]<=.15) return;
    if (p[2]<=.15) p=p.map((v,i)=>mix(v,q[i],(.15-p[2])/(q[2]-p[2])));
    if (q[2]<=.15) q=q.map((v,i)=>mix(v,p[i],(.15-q[2])/(p[2]-q[2])));
    this.screenLine(this.project(p),this.project(q),color,width,alpha);
  }
  screenLine(a,b,color,width,alpha) {
    const {ctx}=this;
    ctx.globalAlpha=alpha;
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.beginPath();
    ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
    ctx.globalAlpha=1;
  }
  face(points,color,alpha) {
    const screen=points.map(p=>this.point(p));
    if (screen.some(p=>!p)) return;
    const {ctx}=this;
    ctx.globalAlpha=alpha;ctx.fillStyle=color;
    ctx.beginPath();
    screen.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();ctx.fill();ctx.globalAlpha=1;
  }
  glow(p,color,size,alpha=1,core=true) {
    const a=this.point(p);
    if (!a) return;
    const [x,y,f]=a;
    const r=Math.max(1,Math.min(180,size*f));
    const {ctx}=this;
    if (x+r<0 || x-r>this.width || y+r<0 || y-r>this.height) return;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(.2,color+'99');g.addColorStop(1,color+'00');
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
    if (core) {
      ctx.fillStyle='#fff9e9';ctx.beginPath();ctx.arc(x,y,Math.min(5,Math.max(.85,r*.095)),0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  beam(a,b,color,strength=1) {
    this.line(a,b,color,10,.06*strength);
    this.line(a,b,color,4,.22*strength);
    this.line(a,b,color,1,.78*strength);
  }
  text(p,text,color='#e7edf4',size=12) {
    const a=this.point(p);
    if (!a) return;
    this.ctx.font=size+'px system-ui, sans-serif';
    this.ctx.fillStyle=color;
    this.ctx.fillText(text,a[0],a[1]);
  }
  numberLabels(labels) {
    const {ctx,viewport:[left,top,width,height]}=this;
    const placed=[];
    ctx.save();
    ctx.textAlign='left';
    ctx.textBaseline='middle';
    for(const {point,value,color,primary} of labels){
      const anchor=this.point(point);
      if(!anchor)continue;
      const [px,py]=anchor;
      if(px<left||px>left+width||py<top||py>top+height)continue;
      const size=Math.min(width*.055,height*(primary?.057:.048),primary?35:28);
      const pad=Math.max(4,size*.29),boxHeight=size+pad*2;
      ctx.font='700 '+size+'px system-ui, sans-serif';
      const boxWidth=ctx.measureText(value).width+pad*2;
      const fits=(x,y)=>x>=left+3&&x+boxWidth<=left+width-3&&y>=top+3&&y+boxHeight<=top+height-3&&
        placed.every(r=>x+boxWidth+3<r.x||x>r.x+r.w+3||y+boxHeight+3<r.y||y>r.y+r.h+3);
      const positions=[
        [px+12,py-boxHeight-8],[px+12,py+9],[px-boxWidth-12,py-boxHeight-8],[px-boxWidth-12,py+9],
      ];
      const position=positions.find(([x,y])=>fits(x,y));
      if(!position&&!primary)continue;
      const [x,y]=position??[
        Math.min(left+width-boxWidth-3,Math.max(left+3,px+12)),
        Math.min(top+height-boxHeight-3,Math.max(top+3,py-boxHeight-8)),
      ];
      this.screenLine([px,py],[Math.min(Math.max(px,x),x+boxWidth),Math.min(Math.max(py,y),y+boxHeight)],color,1.5,.75);
      ctx.fillStyle='rgba(5, 9, 17, .93)';
      ctx.fillRect(x,y,boxWidth,boxHeight);
      ctx.strokeStyle=color;
      ctx.lineWidth=1;
      ctx.strokeRect(x+.5,y+.5,boxWidth-1,boxHeight-1);
      ctx.fillStyle='#fffdf5';
      ctx.fillText(value,x+pad,y+boxHeight/2);
      placed.push({x,y,w:boxWidth,h:boxHeight});
    }
    ctx.restore();
  }
  background(color) {
    const {ctx,width:w,height:h}=this;
    ctx.fillStyle='#050711';ctx.fillRect(0,0,w,h);
    const g=ctx.createRadialGradient(w*.49,h*.52,0,w*.49,h*.52,Math.max(w,h)*.66);
    g.addColorStop(0,color+'47');g.addColorStop(.37,color+'12');g.addColorStop(1,'#05071100');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }
  classroom(p,ending) {
    const {ctx,width,height}=this;
    const progress=ending?1-p:p;
    this.view(0,0,width,height,[0,0,0],[0,0,1]);
    plate(ctx,'classroom',[0,0,width,height],0,progress);
    const size=Math.min(width*.038,height*.042);
    ctx.textAlign='center';
    ctx.font='500 '+size+'px system-ui, sans-serif';
    ctx.shadowColor='#121b17';
    ctx.shadowBlur=5;
    ctx.fillStyle='#fff2cf';
    ctx.fillText('数列は、無限の未来にどこへ向かうのか？',width*.50,height*.343);
    const termCount=ending?6:Math.min(6,1+Math.floor(p*7));
    ctx.font=size*1.05+'px Georgia, serif';
    ctx.textBaseline='middle';
    for(let i=0;i<termCount;i++){
      const x=width*.5+(i-2.5)*size*2.2,y=height*.446;
      if(i===0||i===5){ctx.fillText(i===0?'1':'…',x,y);continue;}
      ctx.fillText('1',x,y-size*.54);
      ctx.fillRect(x-size*.38,y, size*.76,Math.max(1,size*.055));
      ctx.fillText(String(i+1),x,y+size*.60);
    }
    if(!ending && p>.78) {
      const flare=ctx.createRadialGradient(width*.50,height*.41,0,width*.50,height*.41,width*.53);
      flare.addColorStop(0,'#fff5c4');
      flare.addColorStop(.18,'#ffa828a5');
      flare.addColorStop(1,'#f9890000');
      ctx.globalCompositeOperation='screen';
      ctx.globalAlpha=smooth((p-.78)/.22)*.77;
      ctx.fillStyle=flare;
      ctx.fillRect(0,0,width,height);
    }
    this.ctx.restore();
  }
  tunnel(t,p) {
    const flight=Math.max(0,(p-.40)/.60);
    const speed=.32+.68*Math.sin(flight*Math.PI);
    const z=13+57*flight+240*flight**2;
    this.view(0,0,this.width,this.height,[Math.sin(flight*6)*1.1,Math.sin(flight*8)*.55,z],
      [0,0,z+18],1.12+speed*.15,Math.sin(flight*5)*.16);
    const c=palette.gold;
    const lens=Math.max(0,1-Math.abs(p-.47)*12);
    plate(this.ctx,'tunnel',this.viewport,t,p);
    if(lens>0)plate(this.ctx,'lens',this.viewport,t,p,lens);
    for(let j=43;j>=0;j--){
      const k=(Math.floor(z/3)-1+j)*3;
      const s=3.6+Math.sin(j*.92)*.42;
      const ring=[[-s,-s,k],[s,-s,k],[s,s,k],[-s,s,k]];
      for(let i=0;i<4;i++){
        this.line(ring[i],ring[(i+1)%4],c,5,.08);
        this.line(ring[i],ring[(i+1)%4],c,1.25,.37);
        const [x,y]=ring[i];
        this.line(ring[i],[x,y,k+3],c,1.5,.28);
        this.glow([x,y,k],c,.45,.55);
        const f=(random(j*9+i)%1)*.8+.15;
        this.line([x*f,y,k],[x*f,y,k+18],c,1,.38);
      }
      this.face([[-s,-s,k],[s,-s,k],[s,-s,k+3],[-s,-s,k+3]],'#815321',.10);
    }
    this.dollyStreaks(t,speed,c,0);
    this.glow([0,0,z+85],palette.white,6,.48);
    if(p>.4) this.text([0,-1,z+11],'n → ∞',palette.white,15);
    this.ctx.restore();
  }
  dollyStreaks(time,speed,color,vertical) {
    for(let i=0;i<54;i++){
      const seed=i+190;
      const cycle=(random(seed)%1+time*(.56+speed*.68))%1;
      const angle=seed*2.39996;
      const radius=3+(random(seed*7)%1)*8;
      const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
      const depth=3+(1-cycle)*36;
      const a=this.project([x,y,depth]);
      const b=this.project([x,y-vertical*(1+speed*4),depth+3+speed*9]);
      const alpha=Math.sin(cycle*Math.PI)*(.09+.40*speed);
      this.screenLine(a,b,color,4,alpha*.28);
      this.screenLine(a,b,color,1.25,alpha);
    }
  }
  lightFlow(s,n,time,zn,yn,y0,color,motion) {
    const divergence=s.kind==='positive'||s.kind==='negative';
    const direction=s.kind==='negative'?-1:1;
    const spread=s.kind==='finite' ? 1+Math.min(5,Math.abs(yn-y0)*3) : 5;
    for(let i=0;i<68;i++){
      const seed=i+89;
      const phase=(random(seed)%1+time*(divergence?.31:.24))%1;
      const gain=Math.sin(phase*Math.PI);
      const x=(random(seed*7)%1-.5)*17;
      const z=zn+1+(random(seed*3)%1)*29;
      const y=yn+(random(seed*11)%1-.5)*12;
      const length=.035+.11*(random(seed*13)%1);
      const point=t=>{
        if(divergence)return [x*(.75+t*.3),y+direction*(t-.5)*25,z-t*4];
        if(s.kind==='finite')return [x*(1-t)*.73,y0+(y-y0)*(1-t)*spread/6,z+t*20];
        const side=(i+n)%2===0?1:-1;
        return [x*(.8-t*.35),yn+side*(.65+.45*Math.sin(t*5+seed)),z+t*16];
      };
      const hue=s.kind==='oscillation'?((i+n)%2?palette.violet:palette.green):color;
      const a=point(Math.max(0,phase-length)),b=point(phase);
      this.line(a,b,hue,5,.10*gain);
      this.line(a,b,hue,1.4,.66*gain);
      if(i%5===0)this.glow(b,hue,.27,.65*gain,false);
    }
    if(motion>0){
      const radius=1+(1-motion)*6;
      const alpha=motion*.65;
      for(let i=0;i<36;i++){
        const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
        this.line([Math.cos(a)*radius,yn,zn+Math.sin(a)*radius],
          [Math.cos(b)*radius,yn,zn+Math.sin(b)*radius],color,2,alpha);
      }
    }
  }
  chamber(s,n,{film,scene,progress,time,width,x,parity='all',epsilon=.1,threshold=0,zoom=1,orbit=0,tilt=0,hideGuides=false,motion=0,recap=false,showingDiagram=false}) {
    const {height:h}=this;
    const labels=[];
    const centered=film&&(scene===1||scene===2||scene===6);
    const scale=film ? scaleFor(scene,n) : 1;
    const zn=log(n)*6;
    const yn=height(s,n,scale,centered);
    const y0=centered?0:s.limit||0;
    const color=s.kind==='positive'?palette.blue:s.kind==='negative'?palette.red:palette.gold;
    const shot=film&&!recap&&scene>=1&&scene<=6 ? cameraAt(scene,progress) : null;
    const lateral=(shot?.x??2.4)+Math.sin(orbit)*7;
    const cameraHeight=(shot?.y??2.1)+Math.sin(tilt)*5;
    const distance=(shot?.distance??8)+Math.abs(Math.sin(orbit))*3;
    const eye=[lateral,yn+cameraHeight,zn-distance];
    const target=[0,yn,zn+(shot?2.8:8)];
    this.view(x,0,width,h,eye,target,zoom*(shot?.zoom??1),shot?.bank??0);
    const picture=s.kind==='positive'?'ascent':s.kind==='negative'?'descent':s.kind==='oscillation'?'oscillation':'focus';
    plate(this.ctx,picture,this.viewport,time,progress,film?(scene===6?.52:.73):.30,
      orbit+(shot?.x??0)*.095,tilt+(shot?.y??0)*.06);
    if(shot)this.dollyStreaks(time,shot.speed,color,s.kind==='positive'?1:s.kind==='negative'?-1:0);
    this.lightFlow(s,n,time,zn,yn,y0,color,motion);
    const left=-8,right=8,start=Math.max(-8,Math.floor(zn/3)*3-15),end=Math.max(44,zn+25);
    for(let z=start;z<end;z+=3){
      this.line([left,-3,z],[right,-3,z],color,1,.21);
      if(scene>=3 && scene<=5){
        this.line([-3,-7,z],[-3,9,z],color,1,.18);
        this.line([3,-7,z],[3,9,z],color,1,.26);
      }
    }
    for(let x=left;x<=right;x++) this.line([x,-3,start],[x,-3,end],color,1,film?.10:.19);
    if(film) {
      for(let j=0;j<15;j++){
        const z=start+j*4;
        if(scene===1){
          const narrowing=1.1+4.4/(1+Math.max(0,z-zn+4)*.13);
          for(const side of [-1,1]){
            const x=side*narrowing;
            this.beam([x,-1.8,z],[x,2.6,z],color,.36);
            this.beam([x,-1.8,z],[side*1.1,-1.8,z+12],color,.61);
          }
        }
        if(scene===2 || scene===5 || scene===6){
          const y=scene===2?0:1.8;
          for(const side of [-1,1]){
            this.beam([side*4,y,z],[side*6,y+1.2,z+3],color,.72);
            this.beam([side*6,y+1.2,z+3],[side*6,y+1.2,z+12],color,.47);
          }
        }
        if(scene===3||scene===4){
          const dir=scene===3?1:-1;
          for(const side of [-1,1]){
            this.beam([side*4,yn-dir*8,z],[side*4,yn+dir*12,z],color,.72);
            this.beam([side*4,yn+dir*5,z],[side*7,yn+dir*8,z+4],color,.74);
          }
        }
      }
    }
    for(let i=0;i<128;i++){
      const k=i+7,z=start+(random(k*4)%1)*(end-start);
      this.glow([(random(k*9)%1-.5)*23,(random(k*3)%1-.5)*15+yn*.25,z],color,.045+(i%7)*.013,.24+(i%6)*.09,false);
    }
    const plane=(y,c,amount,span=5)=>{
      for(let z=start;z<end;z+=3){
        this.face([[-span,y,z],[span,y,z],[span,y,z+3],[-span,y,z+3]],c,amount*.21);
        this.line([-span,y,z],[span,y,z],c,1,amount);
      }
      for(let i=-span;i<=span;i+=1) this.line([i,y,start],[i,y,end],c,i===0?2:1,amount);
    };
    if(!hideGuides && s.limit!==undefined){
      if (scene===2 || !film) plane(y0,palette.gold,.35);
      this.line([0,y0,start],[0,y0,end],palette.white,6,.16);
      this.line([0,y0,start],[0,y0,end],palette.white,1.8,.95);
      labels.push({point:[0,y0,zn+2],value:String(s.limit),color:palette.white});
      if(!film){
        plane(s.limit+epsilon,palette.gold,.13,2);
        plane(s.limit-epsilon,palette.gold,.13,2);
      }
    }
    if(s===sequences[6] && !hideGuides){
      plane(1,palette.green,n%2 ? .18 : .55,3);
      plane(-1,palette.violet,n%2 ? .55 : .18,3);
    }
    if(scene===6 && s===sequences[7]){
      for(let j=0;j<39;j++){
        const z=start+j*1.2, k=Math.max(1,10**(z/6));
        for(const dir of [-1,1]) this.line([-2,dir*scale/k,z],[2,dir*scale/k,z],palette.gold,1,.30);
      }
    }
    if(['positive','negative'].includes(s.kind)){
      const dir=s.kind==='positive'?1:-1;
      const bounds=film?boundHeights.map(v=>v*dir):hideGuides?[]:[threshold];
      for(const v of bounds){
        const first=film?Math.floor(Math.sqrt(Math.abs(v)))+1:1;
        const z=film?6*log(first):zn+.35;
        const y=Math.sign(v)*Math.log10(1+Math.abs(v));
        if(film && n>=first && n<first+10){
          this.glow([0,y,z],color,1.8,.7*(1-(n-first)/10),false);
          const d0=.2+(n-first)*.45;
          this.beam([-d0,y,z],[d0,y,z],color,1-(n-first)/11);
          for(let i=0;i<32;i++){
            const d=(n-first+.5)/10,k=(random(i*33)%1-.5)*9;
            this.face(triangle(k*d,y+dir*d*(random(i)%1)*4,z+(random(i*8)%1-.5)*d*9,.08+(i%7)*.04),color,.75*(1-d));
          }
        } else if(!film || n<first){
          this.face([[-7,y,z-2],[7,y,z-2],[7,y,z+2],[-7,y,z+2]],color,.12);
          for(let j=-7;j<=7;j++) this.line([j,y,z-2],[j,y,z+2],color,1,.42);
        }
        labels.push({point:[1.3,y+.14,z],value:format(v),color});
      }
    }
    const observed=new Set([n]);
    for(let i=1;i<=35;i++) observed.add(Math.min(MAX, i<19?Math.max(1,n+i-10):Math.floor(n*10**((i-25)/10))));
    const showTerm=k=>!s.parity||parity==='all'||(parity==='odd'?k%2===1:k%2===0);
    for(const k of [...observed].sort((a,b)=>b-a)){
      if(!showTerm(k)) continue;
      const y=height(s,k,scale,centered);
      const c=s.parity ? (k%2?palette.violet:palette.green) : color;
      this.glow([0,y,log(k)*6],c,k===n?.52:.19,k===n?1:.64);
      if(k===n && film) {
        const p=this.point([0,y,log(k)*6]);
        if(p) {
          const [px,py]=p;
          this.screenLine([px-14,py],[px+14,py],'#fff7d5',1,.82);
          this.screenLine([px,py-9],[px,py+9],'#fff7d5',1,.66);
        }
      }
      if(k===n) labels.unshift({point:[0,y,zn],value:'n = '+format(n),color:c,primary:true});
    }
    if(s.limit!==undefined && !hideGuides && showTerm(n)){
      this.line([0,y0,zn],[0,yn,zn],palette.white,2,.88);
      this.glow([0,y0,zn],palette.white,.15,.65,false);
    }
    if(!showingDiagram)this.numberLabels(labels);
    this.ctx.restore();
  }
  draw(frame) {
    this.resize();
    const {width:w,height:h,ctx}=this;
    if(!w||!h) return;
    const {scene,progress,film,portrait,n,sequence}=frame;
    this.background(scene===3?palette.blue:scene===4?palette.red:scene===5?palette.violet:palette.gold);
    if(film && (scene===0||scene===7)){
      if(scene===0 && progress<.40) this.classroom(progress/.4,false);
      else if(scene===7 && progress>.75) this.classroom((progress-.75)*4,true);
      else if (scene===0) this.tunnel(frame.time,progress);
      else {
        const ids=[0,3,5,6];
        ids.forEach((id,i)=>{
          ctx.save();
          const wide=!portrait;
          const cw=wide?w/4:w/2,ch=wide?h:h/2,left=wide?i*cw:i%2*cw,top=wide?0:Math.floor(i/2)*ch;
          ctx.translate(left,top);
          this.height=ch;
          this.chamber(sequences[id],id===0?10:11,{...frame,scene:i+1,width:cw,x:0,recap:true});
          this.height=h;
          ctx.restore();
        });
      }
      return;
    }
    const second=frame.compare ?? (film&&scene===6 ? sequence : null);
    const first=film&&scene===6 ? 6 : sequence;
    const width=second===null ? w : w/2;
    this.chamber(sequences[first],n,{...frame,width,x:0});
    if(second!==null){
      this.chamber(sequences[second],n,{...frame,width,x:width});
      this.screenLine([width,0],[width,h],'#ffffff',1,.34);
    }
  }
}
