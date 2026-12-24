import atlasUrl from '../assets/cinema-atlas.png?url';
import { clamp, ease, mix, distances, exampleTerms, blockExample, blockStep } from './model';

const atlas = new Image();
atlas.src = atlasUrl;
export const cinemaReady = atlas.decode().catch(() => undefined);

type Vec = [number,number,number];
type Point = [number,number,number];
const cyan = '#56d7ff', indigo = '#7467ff', gold = '#ffbc60';
const tau = Math.PI*2;
const neonCyan = '#00eaff', neonBlue = '#2687ff', neonViolet = '#b64dff';
const neonMagenta = '#f85aff', neonGold = '#ffc12d', neonOrange = '#ff6b13';
const seed = (i:number) => {const n = Math.sin(i*127.1+46.7)*43758.5453; return n-Math.floor(n)};
const stars = Array.from({length:640},(_,i)=>[seed(i*4),seed(i*4+1),seed(i*4+2),seed(i*4+3)]);

export class World {
  private ctx: CanvasRenderingContext2D;
  private w = 1;
  private h = 1;
  private focal = 1;
  private camera:Vec = [0,0,0];
  private orbit = 0;
  private tilt = 0;
  private horizon = .5;
  private reducedMotion = false;
  private sprites = new Map<string,HTMLCanvasElement>();

  constructor(private canvas:HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', {alpha:false})!;
  }

  size() {
    const {clientWidth:w,clientHeight:h} = this.canvas;
    if (!w || !h) return false;
    const density = Math.min(window.devicePixelRatio || 1,1.5,1700/Math.max(w,h));
    const width = Math.round(w*density), height = Math.round(h*density);
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.ctx.setTransform(density,0,0,density,0,0);
    this.w=w; this.h=h; this.focal=Math.min(w,h)*.98;
    return true;
  }

  private project([x,y,z]:Vec):Point | null {
    x-=this.camera[0]; y-=this.camera[1]; z-=this.camera[2];
    const yaw = this.orbit, pitch = this.tilt;
    const dx = x*Math.cos(yaw)-z*Math.sin(yaw);
    const dz = x*Math.sin(yaw)+z*Math.cos(yaw);
    const dy = y*Math.cos(pitch)-dz*Math.sin(pitch);
    const depth = y*Math.sin(pitch)+dz*Math.cos(pitch);
    if(depth < .35) return null;
    const k = this.focal/depth;
    return [this.w/2+dx*k,this.h*this.horizon-dy*k,k];
  }

  private path(points:Vec[], color:string, alpha=.4, width=1, closed=false) {
    this.stroke(points.map(v=>this.project(v)),color,alpha,width,closed);
  }

  private stroke(points:(Point|null)[], color:string, alpha:number, width:number, closed=false) {
    const c=this.ctx;
    c.beginPath();
    let started=false;
    for(const p of points) {
      if (!p) {started=false;continue}
      if (started) c.lineTo(p[0],p[1]); else c.moveTo(p[0],p[1]);
      started=true;
    }
    if(closed && points.every(Boolean)) c.closePath();
    c.globalAlpha=clamp(alpha); c.strokeStyle=color; c.lineWidth=width; c.stroke(); c.globalAlpha=1;
  }

  private sprite(color:string) {
    const existing=this.sprites.get(color);
    if(existing) return existing;
    const sprite=document.createElement('canvas');
    sprite.width=sprite.height=128;
    const c=sprite.getContext('2d')!;
    const gradient=c.createRadialGradient(64,64,0,64,64,63);
    gradient.addColorStop(0,'#fff6df');
    gradient.addColorStop(.06,color);
    gradient.addColorStop(.21,color+'a0');
    gradient.addColorStop(.51,color+'29');
    gradient.addColorStop(1,color+'00');
    c.fillStyle=gradient;c.fillRect(0,0,128,128);
    this.sprites.set(color,sprite);
    return sprite;
  }

  private light(p:Point|null, radius:number, color:string, alpha:number) {
    if(!p||radius<1||p[0]<-radius||p[0]>this.w+radius||p[1]<-radius||p[1]>this.h+radius) return;
    this.ctx.globalAlpha=clamp(alpha);
    this.ctx.globalCompositeOperation='screen';
    this.ctx.drawImage(this.sprite(color),p[0]-radius,p[1]-radius,2*radius,2*radius);
    this.ctx.globalCompositeOperation='source-over';
    this.ctx.globalAlpha=1;
  }

  private label(p:Point|null,text:string,color=cyan,size=24) {
    if(!p)return;
    const c=this.ctx;
    c.font='600 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';
    c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#060b19';c.strokeText(text,p[0],p[1]);
    c.fillStyle=color;c.fillText(text,p[0],p[1]);
  }

  private backdrop(t:number, purple:number, energy:number, still=false) {
    const c=this.ctx, w=this.w, h=this.h;
    c.fillStyle='#040716';c.fillRect(0,0,w,h);
    const haze=c.createRadialGradient(w*.50,h*.53,0,w*.52,h*.53,w*.68);
    haze.addColorStop(0,purple>.5?'#26205d':'#0d314d');haze.addColorStop(.55,'#0a112c');haze.addColorStop(1,'#040611');
    c.fillStyle=haze;c.fillRect(0,0,w,h);
    for(let i=0;i<stars.length;i+=w<550?2:1){
      const [x,y,z,k]=stars[i], depth=6+z*76;
      const v:Vec=[(x-.5)*depth*2.1,(y-.45)*depth*1.5,depth];
      const p=this.project(v);
      if (!p||p[0]<0||p[0]>w||p[1]<0||p[1]>h) continue;
      const r=.45+k*1.6;
      c.globalAlpha=(.16+k*.55)*(still?1:.84+.15*Math.sin(t+k*30));
      c.fillStyle=k>.74?'#c2aaff':'#b8ebff';
      c.fillRect(p[0],p[1],r,r);
      if(energy>.2 && k>.6) {
        const q=this.project([v[0],v[1],v[2]+energy*(1+3*k)]);
        this.stroke([p,q],k>.74?indigo:cyan,energy*k*.44,r);
      }
    }
    c.globalAlpha=1;
  }

  private matte(tile:number, zoom:number, drift:number, opacity:number, rise=0) {
    if(!atlas.naturalWidth)return;
    const c=this.ctx, w=this.w, h=this.h;
    const tw=atlas.naturalWidth/2, th=atlas.naturalHeight/2;
    const scale=Math.max(w/tw,h/th)*zoom;
    const sw=w/scale, sh=h/scale;
    const sx=(tile%2)*tw+(tw-sw)*(.5+drift);
    const sy=Math.floor(tile/2)*th+(th-sh)*(.5+rise);
    c.globalAlpha=clamp(opacity);
    c.drawImage(atlas,sx,sy,sw,sh,0,0,w,h);
    c.globalAlpha=1;
  }

  private atmosphere(t:number, energy:number, warm=false) {
    const color=warm?gold:cyan;
    const c=this.ctx, count=this.w<550?64:112;
    const advance=t*(.28+energy*.77);
    for(let i=0;i<count;i++){
      const [x,y,z,weight]=stars[i+40];
      const phase=(z+1-advance*.18*(.3+weight)%1)%1;
      const depth=2.5+phase*36;
      const drift=t*(.13+x*.19)+z*tau;
      const radius=1.4+y*8.7;
      const px=Math.cos(drift)*radius, py=Math.sin(drift)*radius*.59;
      const center=this.project([px+this.camera[0],py+this.camera[1],depth+this.camera[2]]);
      if(!center)continue;
      const size=clamp(center[2]*(.007+weight*.013),3.8);
      const fade=ease(phase*10)*ease((1-phase)*9);
      const tint=warm
        ? (i%4===0?neonOrange:neonGold)
        : (i%7===0?neonMagenta:i%3===0?neonViolet:i%4===0?neonBlue:neonCyan);
      if(this.reducedMotion || energy<.12){
        this.spark([center],size,tint,fade*.28);
        continue;
      }
      const smear=.22+energy*1.35;
      const history=this.project([px+this.camera[0],py+this.camera[1]-.12,depth+smear+this.camera[2]]);
      this.spark([history,center],size,tint,fade*(.36+energy*.72));
    }
    const haze=c.createLinearGradient(0,this.h*.58,0,this.h);
    haze.addColorStop(0,'#04081100');
    haze.addColorStop(.52,warm?'#b56c1e18':'#307ca024');
    haze.addColorStop(1,'#02060d92');
    c.fillStyle=haze;c.fillRect(0,this.h*.58,this.w,this.h*.42);
  }

  private beams(x:number,y:number,strength:number,color:string) {
    const c=this.ctx, px=x*this.w, py=y*this.h;
    const reach=Math.max(this.w,this.h);
    c.globalCompositeOperation='screen';
    for(let i=0;i<13;i++){
      const a=(i/13)*tau+.15, spread=.008+seed(i+121)*.045;
      const length=reach*(.46+.54*seed(i+100));
      const gradient=c.createRadialGradient(px,py,4,px,py,length);
      gradient.addColorStop(0,color+'80');gradient.addColorStop(1,color+'00');
      c.globalAlpha=clamp(strength*(.26+seed(i+9)*.54));
      c.fillStyle=gradient;c.beginPath();c.moveTo(px,py);
      c.lineTo(px+length*Math.cos(a-spread),py+length*Math.sin(a-spread));
      c.lineTo(px+length*Math.cos(a+spread),py+length*Math.sin(a+spread));
      c.closePath();c.fill();
    }
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
  }

  private grid(t:number, energy:number, color=cyan, shift=0) {
    const floor=(x:number,z:number):Vec=>[x+Math.sin(z*.18)*shift,-2.7+Math.sin(z*.22+x*.18+t*1.15)*energy,z];
    for(let x=-24;x<=24;x+=2){
      this.path(Array.from({length:25},(_,j)=>floor(x,2+j*3)),color,x%8===0?.4:.18,x%8===0?1.15:.7);
    }
    for(let z=2;z<76;z+=2.25) {
      const depth=z+(t%2.25);
      this.path(Array.from({length:17},(_,j)=>floor(-24+j*3,depth)),color,.29*(1-z/90),.85);
    }
  }

  private ring(x:number,y:number,z:number,r:number,color:string,alpha:number,phase=0,segments=56) {
    const v:Vec[]=[];
    for(let i=0;i<=segments;i++){
      const a=i/segments*tau+phase;
      v.push([x+Math.cos(a)*r,y+Math.sin(a)*r,z]);
    }
    this.path(v,color,alpha*.36,5);
    this.path(v,color,alpha,1.4);
  }

  private spark(points:(Point|null)[], size:number,color:string,alpha:number) {
    const head=points[points.length-1];
    if(!head||alpha<.02||head[0]<-20||head[0]>this.w+20||head[1]<-20||head[1]>this.h+20)return;
    const c=this.ctx;
    c.globalCompositeOperation='screen';
    if(points.length>1){
      const tail=points.find(p=>p!==null);
      if(tail&&Math.hypot(head[0]-tail[0],head[1]-tail[1])>1){
        const glow=c.createLinearGradient(tail[0],tail[1],head[0],head[1]);
        glow.addColorStop(0,color+'00');
        glow.addColorStop(.47,color+'46');
        glow.addColorStop(1,color);
        c.beginPath();
        c.moveTo(tail[0],tail[1]);
        for(const point of points)if(point)c.lineTo(point[0],point[1]);
        c.strokeStyle=glow;
        c.globalAlpha=clamp(alpha*.31);
        c.lineWidth=size*6+1;
        c.stroke();
        c.globalAlpha=clamp(alpha*.94);
        c.lineWidth=size*1.18+.45;
        c.stroke();
      }
    }
    if(size>.65)this.light(head,4+size*5.2,color,clamp(alpha*1.1));
    c.globalCompositeOperation='screen';
    const core=Math.max(.7,size*.91);
    c.globalAlpha=clamp(alpha*1.18);
    c.fillStyle=size>1.32?'#fff9f0':color;
    c.fillRect(head[0]-core/2,head[1]-core/2,core,core);
    c.globalCompositeOperation='source-over';
    c.globalAlpha=1;
  }

  private converge(progress:number,x:number,y:number,color:string,strength:number) {
    if(this.reducedMotion || progress<=0 || progress>=1)return;
    const scale=Math.min(this.w,this.h), count=this.w<550?42:72;
    const shutter=.035;
    for(let i=0;i<count;i++){
      const [angle,radius,depth,weight]=stars[i+210];
      const point=(t:number):Point=>{
        const p=ease((t-weight*.29)/.71);
        const a=tau*angle+(1-p)*(1.45+depth*2.4);
        const r=scale*(.035+(1-p)*(.12+.52*radius));
        return [x*this.w+Math.cos(a)*r,y*this.h+Math.sin(a)*r*(.58+depth*.28),1];
      };
      const alpha=ease(progress*3)*(1-ease((progress-.91)*11));
      this.spark([point(progress-shutter*2),point(progress-shutter),point(progress)],.55+depth*1.35,i%4===0?neonOrange:color===gold?neonGold:neonCyan,alpha*(.40+weight*.68)*strength);
    }
  }

  private burst(u:number,x:number,y:number,color:string,strength=1) {
    if(u<0||u>1||this.reducedMotion)return;
    const p:Point=[x*this.w,y*this.h,1], scale=Math.min(this.w,this.h);
    const pulse=Math.exp(-u*4);
    const front=scale*(.016+.95*(1-Math.exp(-u*2.8)));
    this.light(p,scale*(.10+u*.54),color,pulse*.68*strength);
    for(let j=0;j<2;j++){
      const r=front*(1-j*.17);
      const wave:Point[]=Array.from({length:73},(_,i)=>{
        const a=i/72*tau;
        const ripple=1+Math.sin(a*9+u*6)*.026;
        return [p[0]+Math.cos(a)*r*ripple,p[1]+Math.sin(a)*r*ripple*.66,1];
      });
      this.stroke(wave,color,pulse*strength*.37/(1+j*.50),j===0?2.6:1);
    }
    const count=this.w<550?72:134;
    for(let i=0;i<count;i++){
      const [angle,speed,depth,weight]=stars[i+310];
      const age=u-weight*.12;
      if(age<=0)continue;
      const life=.44+depth*.52;
      const fade=ease(age*36)*(1-ease((age/life-.50)*2));
      const tint=color===gold ? (i%5===0?neonOrange:neonGold) : (i%5===0?neonMagenta:i%3===0?neonViolet:neonCyan);
      const position=(dt:number):Point=>{
        const t=Math.max(0,age-dt);
        const r=scale*(.015+(.29+speed*.75)*(1-Math.exp(-t*(1.6+speed*1.9))));
        const a=angle*tau+Math.sin(depth*8+t*2)*(.05+t*.19);
        return [p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r*(.48+depth*.37)+scale*t*t*.14,1];
      };
      const shutter=.020+speed*.065;
      this.spark([position(shutter*2),position(shutter),position(0)],.37+depth*depth*1.95,tint,fade*(.46+speed*.74)*strength);
    }
  }

  private distanceSparks(origin:number,end:number,y:number,t:number,growth:number) {
    if(this.reducedMotion||end-origin<12)return;
    const length=end-origin;
    for(let i=0;i<34;i++){
      const [x,lane,depth,weight]=stars[i+500];
      const phase=(x+t*(.31+depth*.37))%1;
      const curve=(p:number):Point=>[origin+p*length,y+Math.sin(p*8+lane*tau)*(1+depth*5)*Math.sin(p*Math.PI),1];
      const fade=ease(phase*6)*ease((1-phase)*9);
      this.spark([curve(Math.max(0,phase-.09-depth*.04)),curve(phase)],.35+depth*1.29,i%6?neonGold:neonCyan,fade*weight*(.48+growth*.78));
    }
  }

  private flare(x:number,y:number,color:string,strength:number) {
    if(strength<=0)return;
    const c=this.ctx, px=x*this.w,py=y*this.h, span=this.w*.58;
    const beam=c.createLinearGradient(px-span,py,px+span,py);
    beam.addColorStop(0,color+'00');
    beam.addColorStop(.34,color+'12');
    beam.addColorStop(.50,color);
    beam.addColorStop(.66,color+'17');
    beam.addColorStop(1,color+'00');
    c.globalCompositeOperation='screen';
    c.fillStyle=beam;
    for(const [height,alpha] of [[38,.075],[13,.24],[4,.64],[1.4,.92]]){
      c.globalAlpha=clamp(strength*alpha);
      c.fillRect(px-span,py-height/2,span*2,height);
    }
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    this.light([px,py,1],Math.min(this.w,this.h)*.32,color,strength*.57);
  }

  private artifact(u:number,t:number) {
    this.camera=[Math.sin(u*2)*1.1,.1, mix(-9,5,ease((u-.61)/.39))+u*2];
    this.tilt=.03;
    this.backdrop(t,.95,ease((u-.67)*3));
    const rush=ease((u-.64)/.36);
    this.matte(0,1.03+u*.23+rush*.70,Math.sin(u*2.3)*.18,.96,-.045);
    this.atmosphere(t,.15+rush*.72);
    this.beams(.5,.49,rush*.56,cyan);
    this.ring(0,0,8,3.25+u,cyan,.4);
    this.ring(0,0,9,4.1,indigo,.36);
    this.light(this.project([0,0,7]), this.h*.34, cyan,.24);
    this.burst((u-.17)*2,.5,.48,cyan,.44);
    this.burst((u-.82)*5.5,.5,.48,cyan,.9);
  }

  private tunnel(u:number,t:number) {
    const motion=this.reducedMotion?.5:u;
    const phase=ease(motion);
    this.camera=[0,0,motion*11];
    this.tilt=.009*Math.sin(motion*5);
    this.backdrop(t,.9,.65);
    this.matte(1,1.045+motion*.27+ease(phase)*.12,Math.sin(motion*11)*.11,.93);
    this.atmosphere(t,.26);
    for(let i=26;i>=0;i--){
      const z=(Math.floor(this.camera[2]/2.9)+i)*2.9+.1;
      const near=z-this.camera[2], color=i%3===0?indigo:cyan;
      if(near<.6)continue;
      const r=2.15+Math.sin(z*.35)*.42+(i%3===0?.29:0);
      this.ring(0,0,z,r,color,Math.min(.85,9/near)*(.71+.29*Math.sin(z+t*5)),z,12);
      if(i%3===0) this.ring(0,0,z,r+.26,color,.27,z,12);
      for(let spoke=0;spoke<8;spoke++){
        const a=spoke/8*tau;
        this.path([[Math.cos(a)*2.7,Math.sin(a)*2.7,z],[Math.cos(a)*2.55,Math.sin(a)*2.55,z+2.9]],color,.31,1.1);
      }
    }
    this.blockDemonstration(u);
  }

  private blockDemonstration(u:number) {
    const ctx=this.ctx, step=blockStep(u), portrait=this.h>this.w;
    const {start,groups,removed}=blockExample;
    const width=Math.min(this.w*(portrait?.88:.68),590);
    const height=Math.min(this.h*(portrait?.36:.48),292);
    const left=(this.w-width)/2, top=this.h*(portrait?.34:.32);
    const center=this.w*.5;
    const spacing=width*.108, rowGap=height*.22;
    const size=Math.min(spacing*.72,rowGap*.73);
    const startX=center-spacing*(start-1)/2-width*.035;
    const firstRow=top+height*.24;
    const removal=ease((u-.55)/.19);

    ctx.fillStyle='#060e21e8';
    ctx.strokeStyle='#66d6ff57';
    ctx.lineWidth=1;
    ctx.beginPath();
    ctx.roundRect(left,top,width,height,12);
    ctx.fill();
    ctx.stroke();

    const labelSize=Math.max(10,Math.min(width*.038,20));
    const label=['最初の数','同じ6個を3組','右下の4個を取り出す','残ったブロック'][step];
    this.label([center,top+height*.105,1],label,'#e3f6ff',labelSize);
    this.stroke([[left+width*.07,top+height*.79,1],[left+width*.93,top+height*.79,1]],'#4a6991',.70,1);

    for(let row=0;row<groups;row++){
      const copy=this.reducedMotion?Number(step>=1):row===0?1:ease((u-.17-(row-1)*.075)/.13);
      if(copy<=0)continue;
      const y=firstRow+row*rowGap*copy;
      const color=row===0?neonCyan:row===1?neonBlue:neonViolet;
      for(let column=0;column<start;column++){
        const taken=row===groups-1&&column>=start-removed;
        const lift=taken?(this.reducedMotion?Number(step===3):removal):0;
        const x=startX+column*spacing;
        const by=y+lift*(top+height*.895-y);
        const glow=taken&&step>=2?neonOrange:color;
        if(lift>0&&lift<1){
          this.stroke([[x,y+size*.5,1],[x,by,1]],glow,.44,2);
        }
        this.light([x,by,1],size*.94,glow,lift>=1?.19:.50*copy);
        ctx.globalAlpha=copy*(lift>=1?.56:1);
        ctx.fillStyle=glow+'40';
        ctx.strokeStyle=glow;
        ctx.lineWidth=Math.max(1,size*.073);
        ctx.beginPath();
        ctx.roundRect(x-size/2,by-size/2,size,size,Math.max(2,size*.15));
        ctx.fill();ctx.stroke();
        ctx.fillStyle=glow;
        ctx.fillRect(x-size*.31,by-size*.27,size*.62,Math.max(1,size*.078));
        ctx.globalAlpha=1;
      }
      if(copy>.85){
        const count=step===3&&row===groups-1?start-removed:start;
        this.label([left+width*.89,y,1],count+'個',color,labelSize);
      }
    }

    if(step>=2){
      this.label([left+width*.275,top+height*.895,1],'取り出す', '#ffdcad', labelSize*.84);
      this.label([left+width*.89,top+height*.895,1],'−'+removed+'個','#ffbc78',labelSize);
    }else{
      this.label([center,top+height*.895,1],step===0?'1組 = 6個':'6個ずつ、3組', '#c1eafa',labelSize);
    }
  }

  private city(u:number,t:number,frozen=false) {
    const surge=ease((u-.68)*3.1);
    this.camera=[mix(-3,4,u),mix(0,5,u),mix(0,20,u)+surge*4];
    this.orbit=mix(-.29,-.1,u);this.tilt=mix(.02,-.17,u);
    this.backdrop(t,.45,frozen?0:surge*.62,frozen);
    this.matte(2,1.06+u*.32+surge*.16,-.24+u*.43,.88,.1-u*.3);
    this.atmosphere(frozen?34.9:t,frozen?0:.27+surge*.45);
    this.grid(t*.62,u*.95,cyan,u*.65);
    for(let i=0;i<108;i++){
      const x=(seed(i+30)-.5)*57,z=4+seed(i+103)*75;
      if(Math.abs(x)<3.5)continue;
      const width=.36+seed(i+520)*1.2,h=(.55+seed(i+220)**2*7)*(1+u*.78);
      const y=-2.7;
      const base:Vec[]=[[x,y,z],[x+width,y,z],[x+width,y,z+width],[x,y,z+width]];
      const roof=base.map(([x,y,z]):Vec=>[x,y+h,z]);
      const projected=roof.map(v=>this.project(v));
      if(projected.every(Boolean)){
        const c=this.ctx;c.beginPath();
        projected.forEach((v,j)=>j?c.lineTo(v![0],v![1]):c.moveTo(v![0],v![1]));
        c.fillStyle='#102959';c.fill();
      }
      this.path(roof, i%4===0?indigo:cyan,.38,.8,true);
      base.forEach((p,j)=>this.path([p,roof[j]],j%2===0?indigo:cyan,.26,1));
      for(let j=1;j<4;j++) this.path([[x,y+h*j/4,z],[x+width,y+h*j/4,z]],cyan,.26,.9);
    }
    const nodes:Vec[]=exampleTerms.map((v,i)=>[i*1.65-3,-1.4+v/11,13+i*7]);
    const curve=Array.from({length:65},(_,i):Vec=>{const s=i/64*3;return [s*1.65-3,-1.4+(4*3**s+2)/11,13+s*7]});
    this.path(curve,cyan,.17,12);this.path(curve,cyan,.8,2);
    nodes.forEach((v,i)=>{
      const p=this.project(v);
      if(!p)return;
      this.light(p,32+i*7,cyan,.8);this.label([p[0],p[1]-23,1],String(exampleTerms[i]),'#d6f7ff',21+i*2);
    });
  }

  private fixed(u:number,t:number) {
    this.city(1,34.9,true);
    const c=this.ctx;c.fillStyle='rgba(5,7,22,.50)';c.fillRect(0,0,this.w,this.h);
    const ignition=ease((u-.52)*5);
    this.matte(3,1.08+u*.39,.12-u*.18,.31+ignition*.60,-.15);
    this.atmosphere(ignition>0?t:34.9,.06+ignition*.17,true);
    this.beams(.5,.57,ignition*.47,gold);
    this.converge((u-.18)/.37,.5,.57,gold,.92);
    this.camera=[.15*(1-u),.32,mix(-4,2.6,ease(u))];this.orbit=.05*(1-u);this.tilt=0;
    const p:Point=[this.w*.5,this.h*.57,1];
    for(let i=0;i<4;i++)this.ring(0,-.48,7,1.06+i*.47,i===1?gold:indigo,.22+ease(u*3)*.32,0,96);
    for(let i=0;i<60;i++){
      const a=i/60*tau,r=2.61;
      this.path([[Math.cos(a)*r,Math.sin(a)*r-.48,7],[Math.cos(a)*(r-(i%5===0?.18:.07)),Math.sin(a)*(r-(i%5===0?.18:.07))-.48,7]],gold,i%5===0?.75:.33,1);
    }
    this.path([[0,-.48,7],[.55,.55,7]],gold,.62,1.6);
    this.path([[0,-.48,7],[-.83,-.74,7]],gold,.65,2);
    this.light(p,this.h*(.15+u*.1),gold,.45+u*.36);
    this.burst((u-.55)*2.25,.5,.57,gold,1);
    if(u>=.55)this.flare(.5,.57,gold,.3+.83*Math.exp(-(u-.55)*10));
    if(u>.53&&u<.88) {
      const warp=Math.sin((u-.53)/.35*Math.PI);
      for(let i=0;i<15;i++){
        const r=(i+1)*this.w*.065;
        this.stroke(Array.from({length:60},(_,j)=> {
          const a=j/59*tau, bend=1+.16*warp*Math.sin(a*6+i*.5);
          return [p[0]+Math.cos(a)*r*bend,p[1]+Math.sin(a)*r*.64*bend,1];
        }),gold,warp*.21,1);
      }
    }
  }

  private numberLine(u:number,t:number,p:number, progress:number, values:number[], fixed:number, relative:number, lab=false, activeIndex?:number, showFixed=true) {
    const zoom = lab?0:ease(u/.23);
    const turn = lab?Math.sin(relative*Math.PI)*.45:Math.sin(zoom*Math.PI)*1.38;
    this.camera=[0,.12,-7.5];this.orbit=turn;this.tilt=.13;this.horizon=lab?.49:.61;
    this.backdrop(t,.28,Math.abs(turn)*.45);
    if(!lab){
      this.matte(2,1.07+progress*.34,(zoom-.5)*.31,.54,.23);
      this.atmosphere(t,.25+Math.abs(turn)*.28);
    }
    const sign=Math.abs(p)>1?1:Math.abs(p)<1?-1:0;
    this.grid(t*.38, Math.sin(progress*Math.PI)*.63,(lab&&p<0)?indigo:cyan,sign*progress*1.55);
    this.camera=[0,0,0];this.orbit=0;this.tilt=0;
    const left=this.w*.075,right=this.w*.925, y=this.h*(lab?.59:.66);
    const min=lab?Math.min(...values,fixed):2,max=lab?Math.max(...values,fixed):38;
    const width=(max-min)||1;
    const position=(v:number)=>left+(right-left)*(max===min?.5:(v-min)/width);
    const origin=position(fixed);
    const n = activeIndex ?? (lab?Math.floor(progress*values.length)%values.length:u<.39?0:u<.70?1:2);
    const previous=n>0?values[n-1]:fixed;
    const fraction=lab?ease(progress*values.length-n):ease(n===0?(u-.05)*4:n===1?(u-.39)*6:(u-.70)*6);
    const current=mix(previous,values[n],fraction), end=position(current);
    const leftEdge:Point=[left,y,1],rightEdge:Point=[right,y,1];
    this.stroke([leftEdge,rightEdge],cyan,.12,22);
    this.stroke([leftEdge,rightEdge],cyan,.28,9);
    this.stroke([leftEdge,rightEdge],cyan,.86,1.7);
    for(let i=0;i<=28;i++){
      const x=mix(left,right,i/28), len=i%4===0?13:5;
      this.stroke([[x,y-len,1],[x,y+len,1]],cyan,.52,1);
    }
    if(showFixed){
    this.stroke([[origin,y,1],[end,y,1]],gold,.12,27);
    this.stroke([[origin,y,1],[end,y,1]],gold,.34,11);
    this.stroke([[origin,y,1],[end,y,1]],'#ffdda4',.92,2.5);
    this.light([origin,y,1],37,gold,.82);
    this.label([origin,y+29,1],lab ? this.compact(fixed) : '2',gold,19);
    }
    values.forEach((v,i)=>{
      if(i>n && !lab)return;
      const x=position(v);
      this.light([x,y,1],i===n?31:17,cyan,i===n?.9:.5);
      if(!lab||i===n)this.label([x,y-25,1],this.compact(v),'#def8ff',20);
    });
    this.light([end,y,1],36,cyan,.95);
    if(!lab){
      const growth=Math.sin(Math.PI*fraction);
      this.beams(end/this.w,y/this.h,growth*.32,cyan);
      this.distanceSparks(origin,end,y,t,growth);
      for(let i=1;i<=4;i++){
        const x=mix(origin,end,i/4), a=(.15+i*.08)*growth;
        this.stroke([[x,y+14,1],[x,y-this.h*(.15+i*.021),1]],gold,a,1.3);
      }
      this.burst((fraction-.25)*1.55,end/this.w,y/this.h,cyan,n>0?.72:.24);
      this.flare(end/this.w,y/this.h,cyan,fraction>.25 ? (1-fraction)*.6 : 0);
      if(n>0 && fraction>.1)this.label([(origin+end)/2,y+28,1],'×3',gold,18);
    } else if(n>0 && p<0){
      const a=position(previous), b=position(values[n]);
      this.stroke(Array.from({length:28},(_,i):Point=>[mix(a,b,i/27),y-Math.sin(i/27*Math.PI)*this.h*.27,1]),indigo,.8,2);
      this.light([end,y-Math.sin(fraction*Math.PI)*this.h*.27,1],28,cyan,.85);
    }
  }

  private compact(v:number){return new Intl.NumberFormat('ja',{maximumSignificantDigits:5}).format(v)}

  private geometric(u:number,t:number) {
    this.camera=[Math.sin(u*4)*1.0,mix(-.9,.8,u),u*11-4];
    this.orbit=.1*Math.cos(u*3);this.tilt=-.04;
    this.backdrop(t,.84,.55*(1-u));
    this.matte(1,1.17+u*.44,.16-u*.27,.57);
    this.atmosphere(t,.49*(1-u));
    const settle=ease((u-.34)*2.7);
    this.grid(t*.55,1.1*(1-settle),indigo);
    for(let i=0;i<16;i++){
      const points:Vec[]=Array.from({length:31},(_,j)=>{
        const z=5+j*1.45,a=z*.35+i/16*tau+t*.3,r=(1-settle)*(1+i%4*.28);
        return [Math.cos(a)*r+(i%4-1.5)*.16,Math.sin(a)*r-.5,z];
      });
      this.path(points,i%3===0?indigo:cyan,.18+(i%4)*.09,1);
    }
    for(let i=0;i<172;i++){
      const [x,y,z,k]=stars[i];
      const depth=6+z*39,a=t*.7+tau*x;
      this.light(this.project([Math.cos(a)*y*3*(1-settle),Math.sin(a)*y*3*(1-settle)-.5,depth]),2+k*4,i%3?cyan:indigo,.43);
    }
    distances.forEach((value,i)=>{
      const p=this.project([0,-.52,8+i*7+u*8]);
      if(!p)return;
      this.light(p,31,cyan,.77);this.label([p[0]+(-1)**i*37,p[1]-11,1],String(value),'#e0fbff',21);
    });
    this.burst((u-.61)*2.6,.5,.55,cyan,.72);
  }

  private finale(u:number,t:number,ending=false) {
    this.camera=[0,0, ending?mix(1,-2,u):mix(-2,2,u)];
    this.backdrop(t,ending?.2:.76,ending?0:.43*ease((u-.25)*3),ending);
    const alpha=ending?1-u*.82:1;
    const p:Point=[this.w*.5,this.h*.52,1];
    if(ending){
      this.ctx.fillStyle='rgba(3,5,13,.78)';this.ctx.fillRect(0,0,this.w,this.h);
      this.light([p[0],p[1]+this.h*.18,1],this.h*.106,gold,alpha);
      return;
    }
    this.matte(3,1.04+ease(u)*.35,.08-u*.12,.8,-.07);
    this.atmosphere(t,.17+ease(u)*.48,true);
    this.beams(.5,.52,.12+ease((u-.42)*5)*.52,gold);
    this.converge((u-.06)/.40,.5,.52,gold,1);
    for(let i=0;i<8;i++)this.ring(0,-.18,9+i*.73,1+i*.38+u*.45,i%2?gold:cyan,(.15+ease((u-.38)*4)*.19),t*.1);
    this.light(p,this.h*(.24+u*.35),gold,ease((u-.35)*4)*.6);
    ['4','3','n−1','+2'].forEach((token,i)=>{
      const progress=ease((u-.04-i*.075)*4.5);
      if(progress>=1)return;
      const a=i*tau*.25-.54, r=(1-progress)*Math.min(this.w,this.h)*.62;
      this.label([p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r,1],token,i===3?gold:cyan,17+progress*25);
      this.stroke([[p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r,1],[p[0]+Math.cos(a)*(r+80*progress),p[1]+Math.sin(a)*(r+80*progress),1]],i===3?gold:cyan,progress*.56,2);
    });
    this.burst((u-.46)*1.8,.5,.52,gold,1);
    if(u>=.46){
      const energy=.36+.85*Math.exp(-(u-.46)*6);
      this.flare(.5,.52,gold,energy);

    }
  }

  film(scene:number, u:number,t:number,reduced:boolean) {
    if(!this.size()) return;
    this.reducedMotion=reduced;
    this.camera=[0,0,0];this.tilt=this.orbit=0;this.horizon=.5;
    const motion=reduced?.51:u, now=reduced?scene:t;
    switch(scene){
      case 0: this.artifact(motion,now); break;
      case 1: this.tunnel(u,now); break;
      case 2: this.city(motion,now); break;
      case 3: this.fixed(reduced?(u<.55?.28:.79):motion,now); break;
      case 4: this.numberLine(reduced?(u<.39?.30:u<.70?.65:.99):motion,now,3,motion,exampleTerms.slice(0,3),2,0); break;
      case 5: this.geometric(motion,now); break;
      case 6: this.finale(reduced?.78:motion,now); break;
      case 7: this.finale(motion,now,true); break;
    }
    if(!reduced && (scene===0 || scene===2 || scene===3 || scene===5)){
      const cut=ease((u-.92)/.08);
      if(cut>0){
        this.beams(.5,.49,cut*.85,scene===3?gold:cyan);
        this.light([this.w*.5,this.h*.49,1],this.h*.7,scene===3?gold:cyan,cut*.55);
      }
    }
    const c=this.ctx,g=c.createRadialGradient(this.w*.5,this.h*.48,Math.min(this.w,this.h)*.24,this.w*.5,this.h*.48,Math.max(this.w,this.h)*.69);
    g.addColorStop(0,'#02051300');g.addColorStop(1,'#02040ec7');c.fillStyle=g;c.fillRect(0,0,this.w,this.h);
  }

  lab(values:number[], c:number|null,p:number,progress:number,relative:number,t:number,active?:number) {
    if(!this.size())return;
    const reference=c??(Math.min(...values)+Math.max(...values))/2;
    this.numberLine(.7,t,p,progress,values.map(v=>v-(c??0)*relative),reference-(c??0)*relative,relative,true,active,c!==null);
  }
}
