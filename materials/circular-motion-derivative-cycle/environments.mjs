import {clamp,ease,colors} from './math.mjs';

export const environmentNames=['classroom','observatory','gyroscope','energy','layers','fusion'];

const relief=[
  {periphery:2.6, floor:3.3, yaw:.22, pitch:.1},
  {periphery:2.4, floor:.5, yaw:.7, pitch:.4},
  {periphery:2.7, floor:1.6, yaw:.63, pitch:.27},
  {periphery:3.8, floor:2.2, yaw:.8, pitch:.62},
  {periphery:2.1, floor:2.2, yaw:.57, pitch:.2},
  {periphery:3.3, floor:.1, yaw:.76, pitch:.35},
];

function triangle(ctx,image,source,dest){
  const [[x0,y0],[x1,y1],[x2,y2]]=source;
  const [[u0,v0],[u1,v1],[u2,v2]]=dest;
  const dx1=x1-x0,dx2=x2-x0,dy1=y1-y0,dy2=y2-y0;
  const inv=1/(dx1*dy2-dx2*dy1);
  const a=((u1-u0)*dy2-(u2-u0)*dy1)*inv;
  const b=((v1-v0)*dy2-(v2-v0)*dy1)*inv;
  const c=((u2-u0)*dx1-(u1-u0)*dx2)*inv;
  const d=((v2-v0)*dx1-(v1-v0)*dx2)*inv;
  const centerX=(u0+u1+u2)/3,centerY=(v0+v1+v2)/3;
  ctx.save();
  ctx.beginPath();
  for(const [x,y] of dest){
    const scale=.85/(Math.hypot(x-centerX,y-centerY)||1);
    ctx.lineTo(x+(x-centerX)*scale,y+(y-centerY)*scale);
  }
  ctx.closePath();
  ctx.clip();
  ctx.transform(a,b,c,d,u0-a*x0-c*y0,v0-b*x0-d*y0);
  ctx.drawImage(image,0,0);
  ctx.restore();
}

export function paintEnvironment(ctx,image,w,h,state,eye){
  const {periphery,floor,yaw,pitch}=relief[state.world];
  const classroom=state.world===0;
  const intro=classroom?state.board:0;
  const vertical=h>w;
  const coverage=Math.max(w/image.width,h/image.height);
  const baseZoom=classroom?1.09+1.86*Math.pow(intro,2.5):state.world===5?1.29:1.17;
  const approach=classroom?0:.054*Math.sin(Math.PI*state.rotation)+.015*Math.sin(state.u*5);
  const zoom=coverage*(baseZoom+approach);
  const cx=w*.5,cy=h*(vertical?.47:.49);
  const imageCenterY=classroom ? .43 : state.world===4 ? .46 : .49;
  const textureWidth=image.width*zoom,textureHeight=image.height*zoom;
  const columns=6,rows=5;
  const source=[],destination=[];
  const projection=8.5;
  const phase=state.u*Math.PI;
  const tiltX=eye[0]*yaw*.14+(classroom ? 0 : .15*Math.sin(phase));
  const tiltY=eye[1]*pitch*.14;
  for(let row=0;row<=rows;row++) for(let col=0;col<=columns;col++){
    const u=col/columns,v=row/rows;
    const x=u-.5,y=v-imageCenterY;
    const radius=Math.hypot(x*1.65,y*1.25);
    const height=periphery*clamp(radius**1.42)+floor*Math.max(0,v-.56)**1.25;
    const factor=projection/(projection-height);
    const scale=1+(factor-1)*(classroom?.16:.25);
    source.push([u*image.width,v*image.height]);
    destination.push([cx+(x*scale+tiltX*(factor-1)*.52)*textureWidth,cy+(y*scale+tiltY*(factor-1)*.52)*textureHeight]);
  }
  for(let row=0;row<rows;row++) for(let col=0;col<columns;col++){
    const p=row*(columns+1)+col;
    const q=p+columns+1;
    for(const ids of [[p,p+1,q],[p+1,q+1,q]]){
      triangle(ctx,image,ids.map(i=>source[i]),ids.map(i=>destination[i]));
    }
  }

  const min=Math.min(w,h);
  if(!classroom){
    const aperture=ctx.createRadialGradient(cx,cy,min*.04,cx,cy,min*.36);
    aperture.addColorStop(0,'#0207108f');
    aperture.addColorStop(.45,'#0207106b');
    aperture.addColorStop(1,'#02071000');
    ctx.fillStyle=aperture;ctx.fillRect(0,0,w,h);
  }
  const color=state.world===5?colors[4]:state.world===0||state.world===1?colors[0]:colors[state.n%4];
  const pulse=state.world===5?ease((state.u-.24)*3):state.world===0?ease((intro-.44)*2):.12+.10*Math.sin(state.t*1.4)**2;
  if(pulse>0){
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha=pulse*(classroom?.8:.73);
    const light=ctx.createRadialGradient(cx,cy,0,cx,cy,min*(state.world===5?.72:.52));
    light.addColorStop(0,color+'93');light.addColorStop(.38,color+'40');light.addColorStop(1,color+'00');
    ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
}

export function paintOptics(ctx,w,h,s){
  if(s.world===0 || s.flat || s.low) return;
  const min=Math.min(w,h), x=w*.5, y=h*(s.portrait?.445:.48);
  const active=s.world===5?ease((s.u-.2)*3.8):.15;
  if(active<.12) return;
  const color=s.world===5?colors[4]:colors[s.n%4];
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const stroke=ctx.createLinearGradient(x-min*.55,y,x+min*.55,y);
  stroke.addColorStop(0,color+'00');stroke.addColorStop(.49,color+'70');stroke.addColorStop(.51,color+'70');stroke.addColorStop(1,color+'00');
  ctx.globalAlpha=active;
  ctx.fillStyle=stroke;
  ctx.fillRect(x-min*.55,y-min*.002,min*1.1,min*.004);
  if(s.world===5){
    const width=min*(.014+.037*active);
    const shaft=ctx.createLinearGradient(x-width,0,x+width,0);
    shaft.addColorStop(0,'#ff8b2200');
    shaft.addColorStop(.43,'#ffc67c45');
    shaft.addColorStop(.5,'#fff2ceb5');
    shaft.addColorStop(.57,'#ffc67c45');
    shaft.addColorStop(1,'#ff8b2200');
    const height=min*(.24+.40*active);
    ctx.fillStyle=shaft;
    ctx.globalAlpha=active*.78;
    ctx.beginPath();
    ctx.moveTo(x-width,y);
    ctx.lineTo(x-width*.34,y-height);
    ctx.lineTo(x+width*.34,y-height);
    ctx.lineTo(x+width,y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
