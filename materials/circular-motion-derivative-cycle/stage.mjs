import {paintEnvironment,paintOptics} from './environments.mjs';
import {colors,derivative,trace,TAU,clamp,ease} from './math.mjs';

const V = (x,y,z=0)=>[x,y,z];
const sub = (a,b)=>a.map((x,i)=>x-b[i]);
const dot = (a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit = a=>a.map(x=>x/(Math.hypot(...a)||1));
const cross = ([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const mix = (a,b,u)=>a+(b-a)*u;
const polar = (r,a,z=0)=>V(r*Math.cos(a),r*Math.sin(a),z);
const ring = (r,z=0,offset=0,extent=TAU,count=64)=>Array.from({length:count+1},(_,i)=>polar(r,offset+extent*i/count,z));
const palette = ['#202b35','#152644','#282b35','#281c29','#163241','#261a33'];
const stars = Array.from({length:195},(_,i)=>V(32*Math.sin(i*918.13),25*Math.cos(i*110.78),-17+11*Math.sin(i*54.93)));

function classroom(d,s) {
  const {box,line,poly,glow} = d;
  if(!s.environments?.[0]) {
    box(0,-2.56,1,15,.16,17,['#593f32','#45352d','#3a2b24']);
    box(0,2.8,1,15,.2,17,['#b6a997','#73695e','#7d776c']);
    box(0,.1,-2.9,15,5.5,.16,['#a29881','#655c4f','#7f7867']);
    box(6.9,.1,3,.15,5.4,23,['#504e4d','#82746a','#595350']);
    for(let i=0;i<5;i++){
      const z=-.8+i*2.4;
      poly([V(-6.7,-1.25,z),V(-6.7,-1.25,z+2.18),V(-6.7,2.55,z+2.18),V(-6.7,2.55,z)],i%2?'#b3d9e3':'#d7eced');
      for(let j=0;j<3;j++) line([V(-6.66,-1.25+j*1.9,z),V(-6.66,-1.25+j*1.9,z+2.2)],'#7b9ca8',2);
      line([V(-6.65,-1.3,z+1.08),V(-6.65,2.6,z+1.08)],'#637e8f',2);
      poly([V(-6.65,.3,z),V(-6.65,.7,z+1.5),V(3,-2.45,z+4.5),V(.4,-2.45,z+2.0)],'#ffdfa017');
    }
    for(let i=0;i<11;i++){
      const z=-2.3+i*1.28;
      line([V(-6.75,-2.45,z),V(6.75,-2.45,z)],'#7c5943',.67,.63);
    }
    for(let i=0;i<23;i++) line([V(i*.61-6.7,-2.46,-3),V(i*.61-6.7,-2.46,16)],'#866249',.6);
    box(0,.26,-2.68,8.35,3.18,.17,['#6d5544','#806f5c','#7b6952']);
    box(0,.28,-2.55,8.11,2.95,.13,['#1e3b38','#273c38','#1b2a29']);
    box(0,-1.22,-2.43,8.15,.08,.13,['#c3a583','#7b5c46','#966e51']);
    for(let row=0;row<5;row++) for(const x of [-4.55,-2.33,2.33,4.55]){
      const z=.45+row*2.13;
      box(x,-.98,z,1.37,.12,.82,['#87603c','#b89465','#6e4b30']);
      box(x,-1.13,z,1.26,.16,.71,['#594535','#806044','#4b3a31']);
      for(const side of [-1,1]){
        box(x+side*.55,-1.8,z,.07,1.38,.64,['#414b4e','#6a7071','#494d4b']);
        box(x+side*.33,-2.12,z+.82,.06,.72,.51,['#414b4e','#6a7071','#494d4b']);
      }
      box(x,-1.75,z+.82,.79,.08,.52,['#754b34','#a87650','#573c2d']);
      box(x,-1.26,z+1.1,.79,.46,.08,['#85604b','#aa7f59','#6c5144']);
      if((row+Math.round(x))%3===0) box(x+.18,-.895,z,.42,.035,.29,['#d1c4a0','#f1dfae','#a0a288']);
    }
    // Seated figures face the board, with a teacher beside the unit circle.
    for(let row=0;row<4;row++) for(const x of [-4.52,-2.32,2.32,4.52]){
      if((row*3+Math.round(x))%5===0) continue;
      const z=1.32+row*2.13, sway=.04*Math.sin(s.seconds*.8+x*2+row);
      const navy=row%2?'#273648':'#23323f';
      box(x+sway,-1.23,z,.55,.84,.34,[navy,'#445363','#172936']);
      const h=.28+.035*Math.sin(row+x);
      poly([V(x-.15,-.78,z+.15),V(x-.198,-.64,z+.11),V(x-.16,-.51+h*.3,z+.09),V(x+.13,-.51+h*.3,z+.10),V(x+.195,-.64,z+.09),V(x+.14,-.78,z+.15)],'#251f20');
      box(x,-.82,z,.13,.15,.18,['#b58c72','#cda58a','#866b59']);
    }
    box(-2.55,-1.82,-1.97,.54,1.13,.32,['#37414c','#4d5560','#252c39']);
    box(-2.55,-.85,-1.97,.64,.89,.36,['#554c55','#71636c','#453f4d']);
    box(-2.54,-.23,-1.94,.28,.34,.27,['#b1846f','#cb9f82','#896653']);
    box(-2.55,-.06,-1.98,.31,.14,.29,['#33282a','#493436','#211c23']);
    line([V(-2.24,-.55,-1.8),V(-1.86,-.73,-1.84),V(-1.65,-.46,-1.98)],'#71636c',15,.99);
    for(let z=-.5;z<12;z+=3.1) {
      box(0,2.66,z,3.05,.075,.26,['#adb1a4','#e3d7c2','#797a78']);
      line([V(-1.42,2.61,z),V(1.42,2.61,z)],'#ffeac5',1);
    }
  }
  const z=-2.46+Math.pow(s.board,5)*2;
  const points=ring(1+s.board*.25,z).map(([x,y,p])=>V(x,y+.28,p));
  line(points,'#c9dfd4',1.8);
  line([V(-1.46,.28,z),V(1.46,.28,z)],'#9bb9a6',1);
  line([V(0,-1.02,z),V(0,1.56,z)],'#9bb9a6',1);
  line([V(0,.28,z),V(.73,.94,z)],'#99d4fa',2);
  if(s.board>.4) {
    glow(V(.73,.94,z),.43*s.board,'#6bd1ff');
    for(let k=0;k<4;k++) line(ring(1+s.board*.25+k*.018,z+k*.1).map(([x,y,p])=>V(x,y+.28,p)),'#62c9ff',k===0?4:1,.25+s.board*.15);
  }
}

function observatory(d,s) {
  const {box,line,poly,glow} = d;
  for(const [i,p] of stars.entries()) glow(p,i%13===0?.12:.027,i%7===0?'#a69aff':'#b0dbff',.72);
  glow(V(-7,4,-9),8,'#405bd0',.55); glow(V(9,-3,-12),7,'#13a1be',.4);
  for(let j=0;j<32;j++){
    const a=j*TAU/32+s.seconds*.047;
    line([polar(4.5,a,-2),polar(5.38,a+.06,-3.6),polar(7.9,a+.14,-4.9)],j%4?'#40587c':'#9ddaff',j%4?1:2.1,.55);
  }
  for(let i=0;i<27;i++){
    const a=i/27*TAU;
    const z=-1.25;
    poly([polar(3.6,a,z),polar(4.5,a,z-.6),polar(4.5,a+.19,z-.6),polar(3.6,a+.19,z)],i%3?'#243a53':'#42617a');
    line([polar(3.68,a,z+.05),polar(4.48,a,z-.49),polar(5.55,a,z-1.92)],i%3?'#435e85':'#5ebaff',i%3?1:2);
    line([polar(5.55,a,z-1.92),polar(4.48,a+.19,z-.49)],'#304360',1);
    if(i%3===0) glow(polar(3.68,a+s.t*.08,z+.09),.26,'#49a9fa',.55);
  }
  for(const r of [3.65,4.37,5.55]) line(ring(r,-1.75),'#70899e',1.4,.8);
  for(let i=0;i<6;i++){
    const a=s.t*.26+i*TAU/6;
    const p=polar(4.25,a,-.65);
    box(...p,.22,.37,1.35,['#41526b','#829ab0','#263850']);
    glow(V(p[0],p[1],.09),.38,'#49afff',.68);
  }
}

function gyroscope(d,s) {
  const {box,line,poly,glow} = d;
  const turn = (s.n-1+s.rotation)*Math.PI/2*Math.sign(s.omega);
  const textured=Boolean(s.environments?.[s.world]);
  if(!textured){
    box(0,-3.7,-1,13,.22,20,['#17212d','#30414e','#1b2833']);
    for(let i=-6;i<=6;i++) {
      line([V(i,-3.57,-10),V(i,-3.57,8)],'#51677b',1,.45);
      box(i,-.12,-6,.53,7.5,.56,['#263441','#43586b','#25303c']);
      if(i%2===0) line([V(i,-3,-5.68),V(i,3.25,-5.68)],'#a4bdce',1,.62);
    }
    for(const x of [-3.85,3.85]) {
      box(x,-2.13,-.32,.74,3.0,1.1,['#3e4953','#71808a','#1e2c3a']);
      box(x,-.05,0,1.64,.51,.76,['#6a5b40','#b29c71','#494839']);
    }
  }
  for(let k=0;k<44;k++){
    const a=k*TAU/44+turn;
    const z=.16*Math.sin(a*2);
    const edge = [polar(2.56,a,z),polar(2.94,a,z+.04),polar(2.94,a+.127,z+.04),polar(2.56,a+.127,z)];
    const metal=k%3===0?'#a89572':k%2?'#5d7182':'#3b505f';
    poly(edge,textured?metal+'65':metal);
    if(textured){
      line([edge[0],edge[3]],'#c5e6ff',1,.34);
      line([edge[1],edge[2]],k%3?'#8f9bae':'#fbc187',1.3,.6);
      if(k%3===0) glow(polar(2.82,a+.06,z),.068,'#ffdb99',.64);
    }
    poly([edge[1],polar(3.11,a+.035,z-.14),polar(3.11,a+.105,z-.14),edge[2]],'#34475b');
    if(k%4===0) line([polar(2.6,a+.019,z+.08),polar(2.87,a+.019,z+.1)],k%11===0?'#fff0a9':'#75b6dc',2);
  }
  for(let j=0;j<6;j++) line(ring(2.51+j*.15,-.26-j*.105),'#73818b',j%2?1:2,.62);
  for(let i=0;i<56;i++){
    const a=i*TAU/56+turn;
    line([polar(2.58,a,.22),polar(i%4?2.66:2.78,a,.22)],i%4?'#c8d8dd':'#ffd189',i%4?1:2,.7);
  }
  for(let i=-4;i<10;i++) line([V(-6,-3.55,i),V(6,-3.55,i)],'#4c6475',1,.45);
  line(ring(2.52,-.23),'#91aabd',1.2,.8);
  const gimbal=ring(3.35,-.45).map(([x,y,z])=>[x*.91,y*.76,z+.44*x+.22*y]);
  line(gimbal,'#899b93',textured?2:7,textured?.28:.55); line(gimbal,'#e1b977',1,.65);
  if(s.rotation>.93) glow(polar(2.75,turn,.22),.78,colors[4]);
}

function energy(d,s) {
  const {line,poly,glow} = d;
  const color=colors[s.n%4];
  const textured=Boolean(s.environments?.[s.world]);
  if(!textured) for(let j=0;j<7;j++){
    const z=-8+j*1.62, r=4.1+.16*j;
    for(let k=0;k<22;k++){
      const a=k*TAU/22;
      poly([polar(r,a,z),polar(r+.38,a,z-.58),polar(r+.38,a+.26,z-.58),polar(r,a+.26,z)],k%2?'#302c37':'#44404a');
      if(k%3===0) line([polar(r-.025,a,z+.07),polar(r-.025,a+.21,z+.07)],color,1.25,.25+.35*Math.sin(s.t+a+j*.44)**2);
      if(k%2 && j%2===0) line([polar(r+.12,a,z-.52),polar(r+.16,a+.14,z-.38),polar(r+.14,a+.22,z-.48)],'#977f88',1,.7);
      if(j===0) line([polar(r,a,z),polar(r+1.0,a,4)],'#635361',1.3,.68);
    }
  }
  for(let k=0;k<12;k++){
    const a=k*TAU/12+s.t*.42;
    line([polar(.6,a,-1.9),polar(2.28,a,-2.38),polar(3.9,a+.12,-3)],color,1.2,.38);
  }
  for(let i=0;i<9;i++) line(ring(1.0+i*.27,-3.11-i*.12,s.t*.2+i*.3,TAU,42),color,1,.16);
  for(let j=0;j<4;j++) line(ring(.47+j*.17,-1.8-j*.18,s.t*.5+j,5,42),color,1.3,.55);
  glow(V(0,0,-1.6),1.05,color,.78);
  const angle=(s.n-1+s.rotation)*Math.PI/2;
  for(let i=0;i<18;i++){
    const a=angle+i*TAU/18;
    poly([polar(2.62,a,-.78),polar(2.9,a,-1),polar(2.88,a+.22,-1),polar(2.62,a+.18,-.78)],i%3===0?'#8b798075':'#51445042');
    if(i%3===0) line([polar(2.64,a,-.76),polar(2.83,a+.12,-.86)],color,2,.65);
  }
  if(s.n===3 && s.physical>.15){
    for(let j=0;j<4;j++) line(ring(.45+((s.seconds*1.1+j*.7)%3.8),-1.05,s.t+j*.52,1.1,20),color,2,.24);
  }
}

function layeredHall(d,s) {
  const {box,line,poly,glow} = d;
  if(!s.environments?.[s.world]) for(let i=0;i<18;i++){
    const a=i*TAU/18, p=polar(5.55,a,-3.65);
    box(...p,.23,.29,10.5,['#243c45','#385360','#152c38']);
    line([V(p[0],p[1],-8.2),V(p[0],p[1],2.0)],i%3?'#417182':'#88bacc',i%3?1:2,.5);
    poly([polar(5.5,a,-6.9),polar(5.5,a+.31,-6.9),polar(5.5,a+.31,-6.6),polar(5.5,a,-6.6)],'#547889');
  }
  for(let i=0;i<7;i++){
    line(ring(5.5,-8+i*1.7),'#538192',1,.5);
    if(i<3) line(ring(4.4+i*.48,-7.6),'#b1d8db',1,.62);
  }
  for(let k=0;k<8;k++) glow(polar(4.4,k*TAU/8,-7.2),.62,'#55d0ec',.6);
}

function reunion(d,s) {
  const {line,poly,glow} = d;
  for(const [i,p] of stars.entries()) glow(p,i%12===0?.18:.04,i%4?'#d8c4ff':'#ffd999',.66);
  const textured=Boolean(s.environments?.[s.world]);
  if(!textured) for(let k=0;k<12;k++){
    const a=k*TAU/12+s.seconds*.037;
    const color=s.fusion>.86?'#a8824b':['#443961','#3b6477','#785476'][k%3];
    poly([polar(3.38,a,-1),polar(8.4,a-.16,-3.5),polar(6.34,a+.36,-4.3),polar(4.06,a+.29,-1.45)],color);
    line([polar(3.38,a,-.95),polar(8.4,a-.16,-3.46),polar(6.34,a+.36,-4.24)],s.fusion>.86?'#f6c37a':'#8195bf',1.4,.72);
    line([polar(4.06,a+.29,-1.45),polar(8.4,a+.46,-3.46)],'#756c9a',1,.52);
    for(let j=0;j<12;j++){
      const u=(j+1)/13;
      const c=s.fusion>.76?'#e5ae63':'#9ca9ce';
      line([polar(3.7+3.15*u,a+.055,-1.18-2.28*u),polar(3.7+2.47*u,a+.21,-1.18-2.28*u)],c,j%3?1:1.8,.38);
    }
  }
  glow(V(0,0,-2.5),4.3,'#7956af',.57);
  const precursor=ease((s.u-.23)*2.23);
  if(textured && precursor>0){
    for(let k=0;k<10;k++){
      const a=k*TAU/10+s.seconds*.22;
      const arc=Array.from({length:31},(_,i)=>{
        const u=i/30;
        return polar(2.04+u*3.7*precursor,a+u*1.92,-.28-u*2);
      });
      line(arc,k%3===0?'#91fcfc':'#ffba67',k%3===0?1:1.8,.28+precursor*.42);
      if(k%2===0) glow(arc[Math.floor(precursor*26)],.16,'#ffcf7a',.75);
    }
    const wave=1.8+precursor*2.8;
    line(ring(wave,-.07,0,TAU,96),'#ffca70',14,.16*precursor);
    line(ring(wave,-.06,0,TAU,96),'#ffe0a7',2.1,.62*precursor);
  }
  const impact=ease((s.fusion-.58)*2.55);
  if(impact>0){
    glow(V(0,0,-.4),2.9+impact*4,colors[4],.86-impact*.43);
    for(let k=0;k<6;k++) line(ring(1.3+impact*(2.3+k*.75),-.48-k*.27,k*.28,TAU,72),colors[4],k===0?4:1,.74-impact*.43);
  }
}
const worlds=[classroom,observatory,gyroscope,energy,layeredHall,reunion];

function camera(s) {
  if(s.camera) return s.camera;
  const u=s.u;
  if(s.world===0) {
    const a=Math.pow(s.board,1.48);
    return {eye:V(mix(-.95,0,a),mix(.65,.28,a),mix(10.4,-.21,a)),target:V(0,.28,-2.48)};
  }
  if(s.world===4 || s.world===5) {
    const p=s.world===4?u:s.fusion;
    if(s.portrait) return {eye:V(mix(2.3,-2.1,ease(p)),-8.7,mix(5.8,7.0,p)),target:V(0,0,0)};
    return {eye:V(mix(4.2,-4.2,ease(p)),mix(-9.1,-7.5,p),mix(6.5,8.3,p)),target:V(0,0,mix(-.5,0,s.fusion||0))};
  }
  if(s.world===1) return {eye:V(2.6*Math.cos(1.7*u)-1.4,1.9*(1-u),mix(5.3,7.7,ease(u))+(s.portrait?2:0)),target:V(0,0,0)};
  if(s.world===3) return {eye:V(2.25*Math.sin(s.t*.7),.95*Math.cos(s.t*.7),6.1+(s.portrait?2.3:0)),target:V(0,0,-.15)};
  return {eye:V(1.46*Math.cos(u*2.4),.65-.54*u,7.25-2*Math.sin(Math.PI*clamp(s.rotation))+(s.portrait?2.5:0)),target:V(0,0,0)};
}

export function renderStage(ctx,width,height,s) {
  const environment=!s.flat && !s.low ? s.environments?.[s.world] : null;
  const scale=Math.min(width,height)/900;
  const {eye,target}=camera(s);
  const forward=unit(sub(target,eye));
  const right=unit(cross(forward,V(0,1,0)));
  const up=cross(right,forward);
  const focal=Math.min(width,height)*(s.portrait?.97:.99);
  const plotY=height*(s.portrait?.45:.48);
  const project=p=>{
    const relative=sub(p,eye),z=dot(relative,forward);
    if(z<.085) return null;
    return [width*.5+focal*dot(relative,right)/z,plotY-focal*dot(relative,up)/z,z];
  };
  const list=[];
  const add=(points,draw)=>{
    const projected=points.map(project);
    if(projected.some(p=>!p)) return;
    list.push({z:projected.reduce((a,p)=>a+p[2],0)/points.length,draw:()=>draw(projected)});
  };
  const path=(p)=>{ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);};
  const line=(points,color,w=1,a=1,dashOffset=null)=>{if(points.length>1)add(points,p=>{
    ctx.globalAlpha=a;ctx.strokeStyle=color;ctx.lineWidth=w*scale;
    if(dashOffset!==null){ctx.setLineDash([5*scale,15*scale]);ctx.lineDashOffset=dashOffset*scale;}
    path(p);ctx.stroke();ctx.globalAlpha=1;
    if(dashOffset!==null){ctx.setLineDash([]);ctx.lineDashOffset=0;}
  });};
  const poly=(points,color)=>add(points,p=>{ctx.fillStyle=color;path(p);ctx.closePath();ctx.fill();});
  const box=(x,y,z,w,h,l,cs)=>{
    const A=V(x-w/2,y-h/2,z-l/2), B=V(x+w/2,y-h/2,z-l/2);
    const C=V(x+w/2,y+h/2,z-l/2), D=V(x-w/2,y+h/2,z-l/2);
    const E=V(x-w/2,y-h/2,z+l/2), F=V(x+w/2,y-h/2,z+l/2);
    const G=V(x+w/2,y+h/2,z+l/2), H=V(x-w/2,y+h/2,z+l/2);
    poly(eye[2]>z?[E,F,G,H]:[A,B,C,D],cs[0]);
    poly(eye[1]>y?[D,C,G,H]:[A,B,F,E],cs[1]);
    poly(eye[0]>x?[B,C,G,F]:[A,D,H,E],cs[2]);
  };
  const glow=(point,r,color,a=1)=>add([point],([[x,y,z]])=>{
    const rr=Math.min(width*.8,Math.max(.8,focal*r/z));
    const g=ctx.createRadialGradient(x,y,0,x,y,rr);
    g.addColorStop(0,color+'e8');g.addColorStop(.2,color+'a4');g.addColorStop(1,color+'00');
    ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(x-rr,y-rr,2*rr,2*rr);ctx.globalAlpha=1;
  });
  const base=ctx.createRadialGradient(width*.48,plotY,0,width*.48,plotY,Math.max(width,height)*.69);
  base.addColorStop(0,palette[s.world]);base.addColorStop(1,s.world===0?'#100e11':'#04070f');
  ctx.fillStyle=base;ctx.fillRect(0,0,width,height);
  if(environment) paintEnvironment(ctx,environment,width,height,s,eye);
  const api={box,line,poly,glow};
  if(!s.flat && !s.low) worlds[s.world](api,s);
  if(environment && s.world!==0) ctx.globalCompositeOperation='screen';
  list.sort((a,b)=>b.z-a.z).forEach(x=>x.draw());
  ctx.globalCompositeOperation='source-over';
  list.length=0;
  if(environment) paintOptics(ctx,width,height,s);
  if(s.world!==0) drawMathematics(ctx,api,project,s,scale);
  list.sort((a,b)=>b.z-a.z).forEach(x=>x.draw());
  const vignette=ctx.createRadialGradient(width*.5,plotY,Math.min(width,height)*.22,width*.5,plotY,Math.max(width,height)*.67);
  vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,environment?'#02051080':'#020510b0');
  ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
  if(s.world===0 && s.board>.9){
    ctx.fillStyle='#9edeff'+Math.round(ease((s.board-.9)*10)*180).toString(16).padStart(2,'0');
    ctx.fillRect(0,0,width,height);
  }
}

function drawMathematics(ctx,{line,poly,glow},project,s,scale) {
  const {R,omega,t,n,rotation,physical}=s;
  const maxVector=Math.max(R,...[...new Set([...s.selected,...(s.traceOrders||[])])].map(j=>derivative(t,j,R,omega).magnitude),rotation<1&&n>0?derivative(t,n-1,R,omega).magnitude:0);
  const k=1.95/Math.max(1,maxVector*(physical>.1?1.38:1));
  const zs=j=>s.layers?(1.5-Math.min(j,3))*(s.portrait?2.35:s.environments?.[s.world]&&!s.camera?1.58:1.18)*(1-(s.fusion||0)):0;
  const pos=derivative(t,0,R,omega);
  const labels=[];
  function label(text,p,color='#eff4ff') { labels.push([text,p,color]); }
  function styleArrow(from,to,color,alpha=1) {
    const delta=sub(to,from),len=Math.hypot(delta[0],delta[1]);
    if(len<1e-8) {glow(from,.12,color,alpha);return;}
    line([from,to],color,11,.14*alpha);
    line([from,to],color,3.2,alpha);
    const a=Math.atan2(delta[1],delta[0]), d=Math.min(.24,len*.36);
    const [x,y,z]=to;
    poly([to,V(x-d*Math.cos(a-.4),y-d*Math.sin(a-.4),z),V(x-d*Math.cos(a+.4),y-d*Math.sin(a+.4),z)],color);
    if(s.environments?.[s.world] && !s.flat && !s.low){
      line([from,to],'#effbff',.82,alpha*.86);
      glow(to,.43,color,alpha*.75);
      glow(to,.058,'#ffffff',alpha*.84);
    }else glow(to,.25,color,alpha);
  }
  const axes=s.layers && (s.fusion||0)<.97 ? [0,1,2,3] : [0];
  for(const j of axes){
    const z=zs(j), r=Math.max(s.layers?2.23:Math.max(2.06,R*k*1.08),.3);
    if(s.layers){
      poly(ring(r,z),colors[j]+'12');
      line(ring(r,z-.02),colors[j],1.7,.51);
    line(ring(r+.04,z-.11),colors[j],3,.32);
    line(ring(r+.18,z-.08),colors[j],1,.31);
    for(let i=0;i<18;i++) line(ring(r+.11,z-.06,i*TAU/18,.19,3),colors[j],2,.59);
      for(let a=0;a<8;a++) line([polar(r,a*TAU/8,z),polar(r,a*TAU/8,z-.095)],colors[j],2,.58);
      label(['位置','速度','加速度','躍度'][j],V(-r*.87,r*.64,z),colors[j]);
    }
    line([V(-r,0,z+.02),V(r,0,z+.02)],'#d6e0ee',1,.55);
    line([V(0,-r,z+.02),V(0,r,z+.02)],'#d6e0ee',1,.55);
    for(let a=0;a<48;a++) line(ring(R*k,z+.028,a*TAU/48,.064,2),'#b6cae3',1,.38);
    glow(V(0,0,z+.05),.085,'#e6f5ff',.78);
    if(!s.layers) {label('O',V(-.12,-.16,z));label('x',V(r+.1,0,z));label('y',V(0,r+.12,z));}
  }
  if(s.layers && (s.fusion||0)<.97){
    const linked=Array.from({length:4},(_,j)=>{
      const p=derivative(t,j,R,omega);return V(p.x*k,p.y*k,zs(j)+.075);
    });
    line(linked,'#cbf6ff',2,.48);
  }
  const traceOrders=s.traceOrders||s.selected;
  for(const j of traceOrders){
    if(!s.visibleTrace || (rotation<1 && j===n)) continue;
    const start=s.starts?.[j]??s.start??t;
    const z=zs(j)+.082, color=colors[j===4&&s.world===5?4:j%4];
    const end=Math.min(t,s.ends?.[j]??t);
    const path=trace(start,end,j,R,omega,0).map(([x,y])=>V(k*x,k*y,z));
    const closed=(end-start)*Math.abs(omega)>=TAU;
    line(path,color,closed?12:7,closed?.28:.14);
    line(path,color,closed?3.3:2.1,.92,s.overlap?j*5:null);
    line(path.slice(-13),color,5,.62);
    line(path.slice(-6),'#f3fcff',1.1,.9);
  }
  if(s.radian){
    const z=.13,a=omega*t;
    line(ring(R*k,z,0,a,Math.max(2,Math.ceil(a*20))),colors[4],4,.93);
    line([V(pos.x*k,0,z),V(pos.x*k,pos.y*k,z),V(0,pos.y*k,z)],'#ecf2f8',1.5,.72);
    const q=polar(.75,a/2,z);label('θ',q,colors[4]);
    label('cos t',V(pos.x*k,-.21,z),colors[0]);label('sin t',V(-.28,pos.y*k,z),colors[0]);
  }
  if(physical>.001){
    const z=.09;
    label('P',V(pos.x*k+.13,pos.y*k+.16,z),colors[0]);
    glow(V(pos.x*k,pos.y*k,z),.24,colors[0]);
    if(n===2 && physical>.8) for(let j=1;j<=4;j++){
      const p=derivative(t-j*.29,0,R,omega),a=derivative(t-j*.29,2,R,omega);
      line([V(p.x*k,p.y*k,z),V((p.x+a.x)*k,(p.y+a.y)*k,z)],colors[2],1.9,.28);
    }
    if(n===3 && physical>.8 && omega!==0){
      const speed=derivative(t,1,R,omega);
      line([V(pos.x*k,pos.y*k,z),V((pos.x+speed.x*.72)*k,(pos.y+speed.y*.72)*k,z)],colors[1],2,.7);
    }
  }
  if(n>0 && omega!==0 && (rotation<1 || s.rightAngle || (s.world===2 && physical<.01))){
    const prev=derivative(t,n-1,R,omega);
    const a=Math.atan2(prev.y,prev.x), b=a+Math.sign(omega)*Math.PI/2, z=zs(n)+.12;
    styleArrow(V(0,0,z),V(k*prev.x,k*prev.y,z),colors[(n-1)%4],.37);
    const d=Math.min(.4,prev.magnitude*k*.6,derivative(t,n,R,omega).magnitude*k*.6);
    if(rotation>.92 && d>.025) {
      const p=polar(d,a,z), q=polar(d,b,z);
      line([p,V(p[0]+q[0],p[1]+q[1],z),q],colors[4],2.5,.99);
      glow(V(p[0]+q[0],p[1]+q[1],z),.25,colors[4],.7);
      label('90°',polar(d*1.8,(a+b)/2,z),colors[4]);
    } else line(ring(d*1.65,z,a,(b-a)*rotation,28),colors[4],2,.82);
  }
  for(const j of s.selected){
    const current=derivative(t,j,R,omega);
    let x=current.x,y=current.y;
    if(j===n && rotation<1 && n>0){
      const prev=derivative(t,n-1,R,omega);
      const a=Math.atan2(prev.y,prev.x)+Math.sign(omega)*Math.PI/2*rotation;
      const m=mix(prev.magnitude,current.magnitude,rotation);
      x=m*Math.cos(a);y=m*Math.sin(a);
    }
    const z=zs(j)+.1;
    const p=j?[pos.x*physical,pos.y*physical]:[0,0];
    const nextColor=colors[j%4];
    let color=j>0&&j%4===0&&(s.fusion||0)<.98?colors[4]:nextColor;
    if(j===n && n>0 && rotation<1) color=blendHex(colors[(n-1)%4],color,rotation);
    const tip=V((p[0]+x)*k,(p[1]+y)*k,z);
    styleArrow(V(p[0]*k,p[1]*k,z),tip,color,.96);
    if(!s.layers && j===n && !n) label('P',V(tip[0]+.16,tip[1]+.13,z),color);
  }
  if(n>0 && n%4===0 && rotation===1 && Math.abs(Math.abs(omega)-1)<1e-9){
    const z=zs(n)+.14;
    if(s.world===5 && (s.fusion||0)>.84) line([V(0,0,z),V(pos.x*k,pos.y*k,z)],colors[4],5,.75);
    glow(V(k*pos.x,k*pos.y,z),.53,colors[4],.74);
  }
  ctx.font=`600 ${20*scale}px "Noto Sans CJK JP",sans-serif`;
  for(const [text,p,color] of labels){
    const q=project(p);
    if(!q) continue;
    ctx.lineWidth=3.2*scale;ctx.strokeStyle='#071324';ctx.strokeText(text,q[0],q[1]);
    ctx.fillStyle=color;ctx.fillText(text,q[0],q[1]);
  }
}

function blendHex(a,b,u){
  return '#'+[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),u)).toString(16).padStart(2,'0')).join('');
}
