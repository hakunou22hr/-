import {colors,ease,terms} from './math.mjs';
import {frame} from './timeline.mjs';
import {renderStage} from './stage.mjs';
const mathTerms=terms.map(row=>row.map(s=>s.replaceAll('\\','').replaceAll('-','−')));
const labels=['位置ベクトル','速度ベクトル','加速度ベクトル','躍度ベクトル','元の位置ベクトルと一致'];
const symbols=['r','v','a','j','r'];

function sans(ctx,text,x,y,size,color,weight=500,align='center'){
  ctx.font=`${weight} ${size}px "Noto Sans CJK JP", sans-serif`;
  ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(text,x,y);ctx.textAlign='start';
}

function math(ctx,text,x,y,size,color,align='center'){
  ctx.font=`italic ${size}px "DejaVu Serif", serif`;
  const plain=text.replaceAll('⃗','');
  ctx.textAlign='left';ctx.fillStyle=color;
  const start=align==='center'?x-ctx.measureText(plain).width/2:x;
  ctx.fillText(plain,start,y);
  for(let i=1;i<text.length;i++) if(text[i]==='⃗'){
    const left=start+ctx.measureText(text.slice(0,i-1).replaceAll('⃗','')).width;
    const length=Math.max(size*.27,ctx.measureText(text[i-1]).width*.85);
    ctx.strokeStyle=color;ctx.lineWidth=size*.035;ctx.beginPath();
    ctx.moveTo(left,y-size*.66);ctx.lineTo(left+length,y-size*.66);
    ctx.lineTo(left+length-size*.12,y-size*.77);ctx.moveTo(left+length,y-size*.66);
    ctx.lineTo(left+length-size*.12,y-size*.56);ctx.stroke();
  }
  ctx.textAlign='start';
}

export function drawFilm(ctx,w,h,seconds,portrait,environments){
  const s={...frame(seconds,portrait),environments};
  renderStage(ctx,w,h,s);
  if(s.world===0) return;
  const k=Math.min(w,h)/1080;
  const color=colors[s.n===4?4:s.n%4];
  const x=w*.5,y=h*(portrait?.725:.805);
  const vector=(n)=>symbols[n]+'\u20d7'+(n===4?'⁽⁴⁾':'')+'(t)';
  let title=labels[s.n], formula=vector(s.n)+' = ('+mathTerms[s.n%4].join(', ') + ')';
  let caption='', subformula='';
  if(s.chapter===1){
    title='半径 1・角速度 1 rad/s';
    formula=s.u<.41?'r⃗(t) = R(cos ωt, sin ωt)':'R = 1,   ω = 1,   θ = ωt = t';
    caption='半径 1 の円では、弧の長さの数値がラジアン角と等しい';
  }
  if(s.chapter===2) caption='点 P が通過したところに青い軌跡が残る';
  if(s.chapter===3){
    caption=s.rotation<1?'時刻 t を固定して反時計回りに 90°':'点 P に平行移動すると接線方向を向く';
    if(s.rotation===1 && s.u>.27 && (!portrait||s.u>.48)) subformula='r⃗(t) · v⃗(t) = −cos t sin t + sin t cos t = 0';
  }
  if(s.chapter===4){
    caption=portrait?'加速度は円の中心を向く':'速さが一定でも、速度の向きが変わる';
    if(s.rotation===1) subformula='a⃗(t) = −r⃗(t)';
  }
  if(s.chapter===5 || (s.chapter===6&&portrait)){
    caption=portrait?'加速度の時間変化率':'加速度の時間変化率。速度と逆向きの接線方向';
    if(s.rotation===1) subformula='j⃗(t) = −v⃗(t)';
  }
  if(s.chapter===6&&!portrait){
    title=s.t===0?'時刻を固定　t = 0':'時刻を固定　t = π/4';
    formula='(x, y)   →   (−y, x)';
    caption='成分の変換が反時計回りの 90° 回転に対応する';
    movingTerms(ctx,w,h,k,s);
    if(s.u>.66) subformula='r⃗⁽ⁿ⁾(t) = (cos(t + nπ/2), sin(t + nπ/2))';
  }
  if(s.chapter===7){
    title='4 層の円運動';
    formula='r⃗(t)     v⃗(t)     a⃗(t)     j⃗(t)';
    caption='同じ時刻 t で、隣り合うベクトルの位相差は 90°';
  }
  if(s.chapter===8){
    title='4 回微分';
    formula=s.rotation===1?'r⃗⁽⁴⁾(t) = r⃗(t)':'j⃗(t)  →  r⃗⁽⁴⁾(t)';
    subformula='90° × 4 = 360°';
    caption=s.fusion>.65?'4 つの軌跡が同じ単位円に重なる':'躍度から、さらに反時計回りに 90°';
  }
  if([3,4,5].includes(s.chapter) && s.rotation<1) movingTerms(ctx,w,h,k,s);
  const gradient=ctx.createLinearGradient(0,y-78*k,0,Math.min(h,y+174*k));
  gradient.addColorStop(0,'#02071000');gradient.addColorStop(.3,'#020710e8');gradient.addColorStop(1,'#020710');
  ctx.fillStyle=gradient;ctx.fillRect(0,y-79*k,w,h-y+80*k);
  ctx.fillStyle=color;ctx.fillRect(x-24*k,y-48*k,48*k,2*k);
  sans(ctx,title,x,y-12*k,(portrait?33:29)*k,color,700);
  math(ctx,formula,x,y+42*k,(portrait?48:45)*k,'#f9fafb');
  if(subformula) math(ctx,subformula,x,y+87*k,(portrait?33:30)*k,'#e8efff');
  if(caption) sans(ctx,caption,x,y+(subformula?132:102)*k,(portrait?23:25)*k,'#d4deeb');
}

function movingTerms(ctx,w,h,k,s){
  const before=mathTerms[(s.n+3)%4], after=mathTerms[s.n%4];
  const u=ease(s.rotation), center=w*.5, y=h*(s.portrait?.215:.17);
  for(let i=0;i<2;i++){
    const x=center+(i===0?-1:1)*(1-2*u)*120*k;
    const lift=(i===0?-1:1)*Math.sin(u*Math.PI)*40*k;
    const yy=y+lift;
    ctx.fillStyle='#102333e8';ctx.strokeStyle='#7398b1a0';ctx.lineWidth=1.25*k;
    ctx.fillRect(x-89*k,yy-30*k,178*k,60*k);ctx.strokeRect(x-89*k,yy-30*k,178*k,60*k);
    math(ctx,u<.5?before[i]:after[1-i],x,yy+11*k,31*k,'#e9faff');
  }
}
