import classroom from './art/classroom.webp';
import tunnel from './art/tunnel.webp';
import focus from './art/focus.webp';
import ascent from './art/ascent.webp';
import descent from './art/descent.webp';
import oscillation from './art/oscillation.webp';
import lens from './art/lens.webp';

const sources={classroom,tunnel,focus,ascent,descent,oscillation,lens};
const plates=Object.fromEntries(Object.entries(sources).map(([name,url])=>{
  const picture=new Image();
  picture.src=url;
  return [name,picture];
}));
export const ready=Promise.all(Object.values(plates).map(image=>image.decode().catch(()=>undefined)));

export function plate(ctx,name,[x,y,width,height],time,progress,opacity=1,orbit=0,tilt=0) {
  const picture=plates[name];
  if(!picture?.naturalWidth)return;
  const factor=Math.max(width/picture.naturalWidth,height/picture.naturalHeight);
  const push=name==='tunnel'?.23:.085;
  const scale=factor*(1.045+push*progress+.11*Math.max(Math.abs(orbit),Math.abs(tilt)));
  const dw=picture.naturalWidth*scale,dh=picture.naturalHeight*scale;
  const dx=(name==='tunnel'||name==='focus'||name==='classroom')?0:(dw-width)*Math.sin(time*.31)*.16;
  const vertical=name==='descent'?-1:name==='ascent'?1:0;
  const dy=name==='tunnel'?-Math.min((dh-height)*.5,dh*.045):(dh-height)*(vertical*(progress-.5)*.68+Math.cos(time*.21)*.065);
  ctx.save();
  ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip();
  ctx.globalAlpha=opacity;
  ctx.drawImage(picture,x+(width-dw)/2+dx-Math.sin(orbit)*(dw-width)*.23,y+(height-dh)/2+dy+Math.sin(tilt)*(dh-height)*.34,dw,dh);
  const grade=ctx.createLinearGradient(x,y,x,y+height);
  grade.addColorStop(0,'#03060d80');
  grade.addColorStop(.34,'#03060d16');
  grade.addColorStop(.68,'#03060d20');
  grade.addColorStop(1,'#03060dbd');
  ctx.fillStyle=grade;ctx.fillRect(x,y,width,height);
  ctx.restore();
}
