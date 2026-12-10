import { MAX, sequences, format } from './model.js';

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

export function scaleFor(s, n, zoom = 1, film = false) {
  const convergence = s === sequences[0] || s === sequences[1] || s === sequences[7];
  if (film && convergence) return Math.min(1000, 10**Math.floor(log(n))) * zoom;
  if (s.kind==='positive'||s.kind==='negative'||s===sequences[10]) return zoom;
  return zoom;
}
function height(s, n, scale, centered) {
  if (s.kind==='positive'||s.kind==='negative'||s===sequences[10]) {
    if (s.exponential) return (s.kind==='negative'||s.parity&&n%2 ? -1 : 1)*n*Math.LOG10E*Math.LN2*scale;
    return Math.sign(s.value(n))*Math.log10(1+Math.abs(s.value(n)))*scale;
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
  view(x,y,w,h,eye,target,zoom=1) {
    const {ctx} = this;
    this.viewport = [x,y,w,h];
    this.eye = eye;
    this.forward = unit(sub(target,eye));
    this.right = unit(cross([0,1,0],this.forward));
    this.up = cross(this.forward,this.right);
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
  background(color) {
    const {ctx,width:w,height:h}=this;
    ctx.fillStyle='#050711';ctx.fillRect(0,0,w,h);
    const g=ctx.createRadialGradient(w*.49,h*.52,0,w*.49,h*.52,Math.max(w,h)*.66);
    g.addColorStop(0,color+'47');g.addColorStop(.37,color+'12');g.addColorStop(1,'#05071100');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }
  classroom(p,ending) {
    const z=ending ? mix(15,3,p) : mix(1,16,p);
    this.view(0,0,this.width,this.height,[.5,2.4,z],[0,2.75,24]);
    this.face([[-14,0,0],[14,0,0],[14,0,24],[-14,0,24]],'#32271f',1);
    this.face([[-14,0,24],[14,0,24],[14,8,24],[-14,8,24]],'#62544a',1);
    this.face([[-9,1.1,23.9],[9,1.1,23.9],[9,7,23.9],[-9,7,23.9]],'#a18656',1);
    this.face([[-8.75,1.3,23.8],[8.75,1.3,23.8],[8.75,6.85,23.8],[-8.75,6.85,23.8]],'#162923',1);
    for (let i=1;i<=5;i++) {
      this.line([-14,0,i*4],[14,0,i*4],'#977f65',1,.25);
      for (const x of [-6,-2,2,6]) {
        const a=i*3.4;
        this.face([[x-1,1,a],[x+1,1,a],[x+1,1,a+1.1],[x-1,1,a+1.1]],'#9a6950',1);
        for (const t of [x-.8,x+.8]) this.line([t,0,a+1],[t,1,a+1],'#878681',3);
        this.face([[x-.54,.4,a-.5],[x+.54,.4,a-.5],[x+.54,.91,a-.5],[x-.54,.91,a-.5]],'#563c32',1);
      }
    }
    this.text([-6.7,5,23.6],'数列は、無限の未来にどこへ向かうのか？','#f4e9cc',Math.max(10,this.height*.038));
    const terms=['1','1/2','1/3','1/4','1/5','…'];
    this.text([-5,3.35,23.6],terms.slice(0,ending?6:Math.min(6,1+Math.floor(p*7))).join('     '),'#f9db9d',Math.max(11,this.height*.047));
    if (!ending) this.glow([0,3.2,23.5],palette.gold,1+4*p,.4*p,false);
    this.ctx.restore();
  }
  tunnel(t,p) {
    const z=13+t*18;
    this.view(0,0,this.width,this.height,[Math.sin(t)*.36,Math.sin(t*.7)*.25,z],[0,0,z+18]);
    const c=palette.gold;
    for(let j=43;j>=0;j--){
      const k=(Math.floor(z/3)-1+j)*3;
      const s=3.6+Math.sin(j*.92)*.42;
      const ring=[[-s,-s,k],[s,-s,k],[s,s,k],[-s,s,k]];
      for(let i=0;i<4;i++){
        this.line(ring[i],ring[(i+1)%4],c,5,.12);
        this.line(ring[i],ring[(i+1)%4],c,1.25,.78);
        const [x,y]=ring[i];
        this.line(ring[i],[x,y,k+3],c,1.5,.48);
        this.glow([x,y,k],c,.45,.55);
        const f=(random(j*9+i)%1)*.8+.15;
        this.line([x*f,y,k],[x*f,y,k+18],c,1,.38);
      }
      this.face([[-s,-s,k],[s,-s,k],[s,-s,k+3],[-s,-s,k+3]],'#815321',.10);
    }
    this.glow([0,0,z+85],palette.white,8,.75);
    if(p>.4) this.text([0,-1,z+11],'n → ∞',palette.white,15);
    this.ctx.restore();
  }
  chamber(s,n,{film,scene,progress,time,width,x,parity='all',epsilon=.1,threshold=0,zoom=1,orbit=0,tilt=0,hideGuides=false}) {
    const {height:h}=this;
    const centered=film&&(scene===1||scene===2||scene===6);
    const scale=scaleFor(s,n,1,film);
    const zn=log(n)*6;
    const yn=height(s,n,scale,centered);
    const y0=centered?0:s.limit||0;
    const color=s.kind==='positive'?palette.blue:s.kind==='negative'?palette.red:palette.gold;
    const dynamicX=scene===2 ? 5*Math.cos(progress*5) : scene===5 ? 2.1+2*smooth(progress) : 2.4;
    const drift=film ? .48*Math.sin(time*.28):0;
    const lateral=dynamicX+Math.sin(orbit)*7+drift;
    const cameraHeight=(scene===2?5.5-3.2*smooth(progress):scene===3?-1:scene===4?2.6:2.1)+Math.sin(tilt)*5;
    const run=film ? Math.sin(progress*Math.PI)*2.5 : 0;
    const eye=[lateral,yn+cameraHeight,zn-8-Math.abs(Math.sin(orbit))*3+run];
    const target=[0,yn*.65,zn+8];
    if (film && scene===1 && progress>.37) {eye[0]=.38+drift*.2;eye[1]=yn*.45+.035;eye[2]=zn-4.5+run*.5;}
    if (film && scene===5) eye[1]=mix(yn+.8,5.6,smooth((progress-.54)*2.3));
    this.view(x,0,width,h,eye,target,zoom);
    const left=-8,right=8,start=Math.max(-8,Math.floor(zn/3)*3-15),end=Math.max(44,zn+25);
    for(let z=start;z<end;z+=3){
      this.line([left,-3,z],[right,-3,z],color,1,.21);
      if(scene>=3 && scene<=5){
        this.line([-3,-7,z],[-3,9,z],color,1,.18);
        this.line([3,-7,z],[3,9,z],color,1,.26);
      }
    }
    for(let x=left;x<=right;x++) this.line([x,-3,start],[x,-3,end],color,1,.19);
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
      this.text([.15,y0,zn+2],String(s.limit),palette.white,14);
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
        this.text([1.3,y+.14,z],format(v),color,12);
      }
    }
    const observed=new Set([n]);
    for(let i=1;i<=35;i++) observed.add(Math.min(MAX, i<19?Math.max(1,n+i-10):Math.floor(n*10**((i-25)/10))));
    const showTerm=k=>!s.parity||parity==='all'||(parity==='odd'?k%2===1:k%2===0);
    for(const k of [...observed].sort((a,b)=>b-a)){
      if(!showTerm(k)) continue;
      const y=height(s,k,scale,centered);
      const c=s.parity ? (k%2?palette.violet:palette.green) : color;
      this.glow([0,y,log(k)*6],c,k===n?.60:.24,k===n?1:.52);
      if(k===n) this.text([.28,y+.19,zn],'n = '+format(n),c,13);
    }
    if(s.limit!==undefined && !hideGuides && showTerm(n)){
      this.line([0,y0,zn],[0,yn,zn],palette.white,2,.88);
      this.glow([0,y0,zn],palette.white,.15,.65,false);
    }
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
          this.chamber(sequences[id],id===0?10:11,{...frame,scene:i+1,width:cw,x:0});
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
