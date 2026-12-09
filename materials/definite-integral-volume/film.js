import katex from 'katex';
import {createWorld,ease} from './world.js';
import {solids} from './math.js';

const S=String.raw`\textcolor{#ffd484}{S(x)}`;
const D=String.raw`\textcolor{#95eeff}{\Delta x}`;
const V=String.raw`\textcolor{#81f4b5}{\Delta V}`;
const approx=String.raw`${V}\fallingdotseq ${S}${D}`;
const quotient=String.raw`\frac{${V}}{${D}}`;
const derivative=String.raw`\boxed{V'(x)=${S}}`;
const integral=String.raw`\color{#ffd484}\boxed{V=\int_a^b S(x)\,dx}`;
const linear=(a,b,t)=>a+(b-a)*ease(t);
const format=(...rows)=>String.raw`\begin{aligned}${rows.join('\\\\')}\end{aligned}`;

function wide(t) {
  if(t<20){
    const p=(t-8)/12;
    return [{stage:p<.30?'birth':'shell',opening:ease(p*3.8),az:linear(-.56,.89,p),endpoints:p>.37},
      '透明な立体','立体の中に眠る\n無限の断面',p>.42?String.raw`a\leqq x\leqq b`:'',p>.42?'平面 α と β は x 軸に垂直。':''];
  }
  if(t<32){
    const p=(t-20)/12;
    return [{stage:'cut',x:linear(.38,3.62,p),az:linear(.52,1.37,p),laser:Math.max(.03,ease(p*5)),endpoints:true,
      warm:.61,extract:Math.sin(Math.PI*ease((p-.46)/.50))**2},
      '黄金の切断面','切る位置で、\n面積が変わる。',S,'平面 γ と立体が交わる部分が断面。'];
  }
  if(t<36){
    return [{stage:'corridor',travel:linear(-11,1,(t-32)/4),warm:1},'ガラスの回廊','二枚の平面を\n近づける。','', ''];
  }
  if(t<47){
    const p=(t-36)/11;
    return [{stage:p<.32?'cut':'delta',x:1.2,dx:1,az:linear(.55,.26,p),warm:.22,compare:p>.52,endpoints:p<.44},
      '微小体積','薄い立体を\n柱体で近似する。',p<.32?String.raw`V(x)\quad(a\leqq x\leqq b)`:p<.55?String.raw`${V}=V(x+${D})-V(x)`:approx,
      p<.32?'V(x) は a から x までの体積。':p<.55?'x と x＋Δx の間の薄い立体に注目。':'底面積 × 高さ。曲面と柱体には差がある。'];
  }
  if(t<62){
    const p=(t-47)/15;
    const dx=p<.65?10**(-3*ease(p/.65)):p<.77?-.12*10**(-2*ease((p-.65)/.12)):0;
    const tick=p<.16?'1':p<.32?'0.1':p<.48?'0.01':'0.001';
    const formula=p<.54?format(String.raw`${D}\fallingdotseq ${tick}`,String.raw`${quotient}\fallingdotseq ${S}`):p<.77?String.raw`\lim_{\Delta x\to 0}${quotient}=${S}`:derivative;
    return [{stage:dx?'delta':'cut',x:1.2,dx,az:linear(.33,.06,p),focus:linear(1.95,1.2,p),distance:linear(8,4.3,p),warm:p>.77?.72:.3,
      white:p>.77},'微分の誕生',p<.77?'厚さを \n0 に近づける。':'体積を微分すると\n断面積になる。',formula,
      p<.65?'断面積が連続なら、厚さで割った値は S(x) に近づく。':p<.77?'負の Δx でも同じ極限になる。':'断面そのものの厚さは 0。'];
  }
  if(t<73){
    const p=(t-62)/11, n=2**Math.min(7,Math.floor(p*8));
    return [{stage:'sum',n,spacing:1.4*(1-ease(p)),distance:linear(10.7,8.8,p),az:linear(-.75,.44,p),warm:.4},
      '断面の積み重ね','薄い柱体が\n一つの形をつくる。',p<.53?String.raw`n=${n}`:String.raw`\lim_{n\to\infty}\sum_{k=1}^{n}S(x_k)\Delta x`,
      p<.53?'分割を細かくすると、もとの立体に近づく。':'xₖ は第 k 区間の中点。柱体の体積を足し合わせる。'];
  }
  const p=(t-73)/14;
  return [{stage:p<.54?'shell':'birth',opening:p>.91?1-.85*ease((p-.91)/.09):1,
    endpoints:p<.54,distance:linear(8.9,9.8,p),az:linear(-.35,.69,p),warm:linear(.32,1,p)},
    '体積の公式','断面積を積分して\n立体の体積へ。',p<.6?format(String.raw`V(b)-V(a)&=\int_a^b V'(x)\,dx`,String.raw`&=\int_a^b S(x)\,dx`):integral,
    p<.6?'V(a)＝0、V(b)＝V。微積分の基本定理を使う。':'断面積の小さな積み重ねが、全体の体積になる。'];
}

function vertical(t) {
  if(t<7)return [{stage:'birth',opening:ease((t-4)/2),az:linear(-.5,.65,(t-4)/3)},'数学Ⅲ / 定積分と体積',
    '立体の中に眠る\n無限の断面','','立体を切ると、何が見える？'];
  if(t<12)return [{stage:'cut',x:linear(.55,3.5,(t-7)/5),az:linear(.64,1.13,(t-7)/5),laser:1,warm:.6},
    '黄金の切断面','切る位置が変わる',S,'切断面は x 軸に垂直。'];
  if(t<13.2)return [{stage:'corridor',travel:linear(-10,-2,(t-12)/1.2),warm:1},'ガラスの回廊','二枚の平面を近づける','',''];
  if(t<17){
    const p=(t-13.2)/3.8;
    return [{stage:'delta',x:1.24,dx:10**(-2*ease(p)),az:.21,warm:.28,compare:p<.55},
      '微小体積','薄い層を柱体で近似',approx,'断面積 × 厚さで近似する。'];
  }
  if(t<21)return [{stage:'cut',x:1.24,az:.44,white:true,warm:.53},'極限','厚さを 0 に近づける',
    t<19?String.raw`\lim_{\Delta x\to0}${quotient}=${S}`:derivative,'体積の変化率が断面積になる。'];
  if(t<25)return [{stage:'sum',n:2**Math.min(7,1+Math.floor((t-21)*1.8)),spacing:1.7*(1-ease((t-21)/4)),az:linear(-.65,.55,(t-21)/4),warm:.48},
    '断面の積み重ね','分割を細かく','','柱体の体積の和は、もとの体積に近づく。'];
  return [{stage:'birth',opening:1-.75*ease((t-27.32)/.68),az:linear(.58,-.26,(t-25)/3),warm:1},
    '体積の公式','断面積を積分する',integral,''];
}

export function setupFilm(portrait){
  document.querySelector('#lesson').hidden=true;
  const element=document.querySelector('#film');
  element.hidden=false;
  element.classList.toggle('portrait',portrait);
  const world=createWorld(document.querySelector('#image'),{film:true,portrait});
  const chapter=document.querySelector('#chapter'), title=document.querySelector('#filmTitle'),
    formula=document.querySelector('#formula'), subtitle=document.querySelector('#subtitle'), labelLayer=document.querySelector('#filmLabels');
  const labels=Array.from({length:8},()=>{
    const el=document.createElement('span');
    el.className='film-label';
    labelLayer.append(el);
    return el;
  });
  let last='';
  window.renderFilm=t=>{
    const [state,c,h,f,sub]=portrait?vertical(t):wide(t);
    const distance=state.distance??(portrait?10:8.8);
    const positions=world.render({s:solids.organic,...state,distance},t);
    for(const [i,label] of labels.entries()){
      if(!positions[i]){label.hidden=true;continue;}
      const [text,x,y,color]=positions[i];
      label.hidden=x<3||x>96||y<6||y>94||(portrait&&y<51)||(!portrait&&x<48);
      label.textContent=text;label.style.left=x+'%';label.style.top=y+'%';
      label.classList.toggle('cyan',color==='cyan');
    }
    if(last!==f){katex.render(f,formula,{displayMode:true,throwOnError:true});last=f;}
    chapter.textContent=c;title.textContent=h;subtitle.textContent=sub;
    element.style.opacity=1;
  };
}
