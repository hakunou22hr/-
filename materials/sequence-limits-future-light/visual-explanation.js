import { sequences, format } from './model.js';

const milestones=[1,10,100,1000,10000,1000000];

const gold='#ffc977', cyan='#6deaff', pink='#ff7799', violet='#d594ff';

export function explanationAt({scene,progress,n}) {
  if(scene<1||scene>6)return null;
  if(scene<=2)return {n:milestones[Math.min(5,Math.floor(progress*6))],limit:scene===1?0:2};
  if(scene<=4){
    const sign=scene===3?1:-1;
    const advanced=progress>=.54;
    const first=advanced?28:6;
    const bound=advanced?1000:100;
    const count=advanced?12:10;
    const phase=advanced?(progress-.54)/.46:progress/.54;
    return {n:first+Math.min(count-1,Math.floor(phase*count)),first,count,bound,sign};
  }
  return {n:Math.min(n,10)};
}

export function drawExplanation(ctx,w,h,frame,lesson) {
  const {scene,time,progress}=frame;
  const portrait=h>w*1.16;
  const x=w*(portrait?.075:.22),y=h*(portrait?.28:.25);
  const width=w*(portrait?.85:.56),height=h*(portrait?.38:.58);
  const size=Math.min(width*.054,height*.101);
  const c=scene===3?cyan:scene===4?pink:gold;
  ctx.save();
  const reveal=Math.min(1,(progress-.08)*38,(.91-progress)*32);
  ctx.globalAlpha=reveal;
  ctx.translate(0,(1-reveal)*height*.04);
  const glass=ctx.createLinearGradient(x,y,x+width,y+height);
  glass.addColorStop(0,'#071728f5');
  glass.addColorStop(1,'#0d101fea');
  ctx.fillStyle=glass;
  ctx.fillRect(x,y,width,height);
  ctx.strokeStyle=c;
  ctx.lineWidth=1.3;
  ctx.strokeRect(x+.5,y+.5,width-1,height-1);
  function label(text,px,py,color='#f5f9fd',align='left',scale=1) {
    ctx.fillStyle=color;
    ctx.font='650 '+size*scale+'px system-ui, sans-serif';
    ctx.textAlign=align;
    ctx.textBaseline='middle';
    ctx.fillText(text,px,py);
  }
  function line(ax,ay,bx,by,color,weight=2) {
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);
    ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
  }
  function point(px,py,color,active) {
    const radius=size*(active?.24:.12);
    if(active){
      ctx.strokeStyle=color+'88';
      ctx.lineWidth=1.6;
      ctx.beginPath();ctx.arc(px,py,radius*(1.8+.6*Math.sin(time*5)),0,Math.PI*2);ctx.stroke();
      ctx.shadowColor=color;ctx.shadowBlur=size*.65;
    }
    ctx.fillStyle=active?'#fff4dc':color;
    ctx.beginPath();ctx.arc(px,py,radius,0,Math.PI*2);ctx.fill();
    ctx.shadowBlur=0;
  }
  const left=x+width*.16,right=x+width*.91;
  const top=y+height*.35,bottom=y+height*.76;
  if(scene<=2){
    const {limit,n}=lesson;
    const terms=milestones;
    label(limit+'との差を見る',x+width*.07,y+height*.13,c);
    const baseline=bottom-height*.03;
    const topLine=top+height*.02;
    line(left,baseline,right,baseline,'#fff0c8',2.5);
    label(String(limit),left-size*.42,baseline,'#fff0c8','right',1);
    const selected=terms.indexOf(n);
    // The light sweeps the reference line while the plotted terms stay discrete.
    const sweep=left+(right-left)*((progress*6)%1);
    const beam=ctx.createLinearGradient(Math.max(left,sweep-size*4),baseline,sweep,baseline);
    beam.addColorStop(0,'#ffc97700');beam.addColorStop(1,'#fff6cd');
    line(Math.max(left,sweep-size*4),baseline,sweep,baseline,beam,4);
    // Each earlier item uses the same linear scale: marker height above the limit equals the gap.
    terms.forEach((term,i)=>{
      const px=left+(right-left)*i/5;
      const py=baseline-(baseline-topLine)/term;
      const active=i===selected;
      if(i<=selected){
        line(px,baseline,px,py,active?c:'#9ca7b290',active?3.5:1.6);
        point(px,py,i===0?'#e8b66f':'#85c9ef',active);
      }
      label(i===5?'100万':format(term),px,bottom+size*.79,i===selected?c:'#c5d4e3','center',.68);
    });
    const shown=n===1000000?'100万':format(n);
    const difference=(1/n).toFixed(Math.round(Math.log10(n)));
    label('n = '+shown+'　差 = '+difference,x+width*.5,y+height*.91,'#fff0c8','center',.90);
  }else if(scene<=4){
    const {n,first,count,bound,sign}=lesson;
    const thresholdY=sign===1?top+height*.16:bottom-height*.16;
    label('目印 '+(sign<0?'−':'')+format(bound)+' を'+(sign>0?'超える':'下回る'),x+width*.07,y+height*.13,c);
    const low=first**2,high=(first+count-1)**2;
    const py=k=>thresholdY-sign*(k*k-bound)/(high-low)*(bottom-top)*.78;
    line(left,thresholdY,right,thresholdY,c,2.4);
    label((sign<0?'−':'')+format(bound),left-size*.32,thresholdY,c,'right',.66);
    const currentX=left+(right-left)*(n-first)/(count-1);
    if(n*n>bound){
      line(currentX,thresholdY,currentX,py(n),c+'a0',3);
      if(n===Math.floor(Math.sqrt(bound))+1){
        const shock=Math.abs(Math.sin(time*4));
        ctx.strokeStyle=c+'96';
        ctx.lineWidth=2;
        ctx.beginPath();ctx.ellipse(currentX,thresholdY,size*(.45+shock),size*.26,0,0,2*Math.PI);ctx.stroke();
      }
    }
    for(let k=first;k<=n;k++){
      const px=left+(right-left)*(k-first)/(count-1);
      point(px,py(k),c,k===n);
    }
    const before=n*n<bound,equal=n*n===bound;
    label('n = '+n+'　値は '+(sign<0?'−':'')+format(n*n),x+width*.5,y+height*.88,'#fff4dc','center',.87);
    label(equal?'ちょうど目印と同じ':before?'まだ目印を越えていない':'この先もずっと目印の向こう',x+width*.5,y+height*.25,'#d8e5f2','center',.76);
  }else{
    label(scene===5?'奇数と偶数で別の高さ':'同じ目盛りで振れ幅を比べる',x+width*.07,y+height*.13,c);
    const count=10,zero=(top+bottom)/2,amp=(bottom-top)/2;
    const groups=scene===5?[6]:[6,7];
    groups.forEach((id,j)=>{
      const gap=width*.065;
      const span=(right-left-gap*(groups.length-1))/groups.length;
      const start=left+j*(span+gap);
      for(const v of [-1,0,1]){
        line(start,zero-v*amp,start+span,zero-v*amp,v===0?'#f8fbff90':'#b9cbe04d',v===0?1.8:1);
        if(j===0)label(String(v).replace('-','−'),start-size*.42,zero-v*amp,'#cbd7e4','right',.7);
      }
      for(let k=1;k<=lesson.n;k++){
        const value=sequences[id].value(k);
        point(start+span*(k-1)/(count-1),zero-value*amp,k%2?violet:cyan,k===lesson.n);
      }
      label(scene===5?'奇数 −1　／　偶数 +1':j===0?'幅が変わらない':'0へ集まる',
        start+span/2,y+height*.89,j===0?violet:cyan,'center',.76);
    });
  }
  ctx.restore();
}
