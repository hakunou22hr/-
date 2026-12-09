import katex from 'katex';
import {createWorld,ease} from './world.js';
import {solids,volume,samples} from './math.js';

const $=selector=>document.querySelector(selector);
const eq=tex=>katex.renderToString(tex,{throwOnError:true});
const fmt=x=>new Intl.NumberFormat('ja-JP',{maximumSignificantDigits:7}).format(Math.abs(x)<1e-13?0:x);
const limit=(x,min,max)=>Math.min(max,Math.max(min,x));
const color=(css,text)=>'<span class="'+css+'">'+text+'</span>';
const gold=text=>color('gold',text);
const cyan=text=>color('cyan',text);
const green=text=>color('green',text);

const proof=[
  {stage:'cut',tex:String.raw`V(x)=\text{区間 }[a,x]\text{ にある立体の体積}`,why:'x に垂直な平面を動かし、a から切断位置までの体積を V(x) とおく。'},
  {stage:'delta',tex:String.raw`\Delta V=V(x+\Delta x)-V(x)\fallingdotseq S(x)\Delta x`,why:'厚さが小さいと断面積の変化も小さい。底面積 S(x)、高さ |Δx| の柱体で近似し、Δx が負なら増分に負の符号を付ける。'},
  {stage:'delta',tex:String.raw`\lim_{\Delta x\to0}\frac{\Delta V}{\Delta x}=S(x)`,why:'二つの位置の間で断面積の最小値と最大値を考えると、ΔV/Δx はその間にある。断面積が連続なので、両方とも S(x) に近づく。負の Δx でも同様。'},
  {stage:'cut',tex:String.raw`V'(x)=S(x)`,why:'差商の極限は微分の定義そのもの。断面の厚さは 0 で、ここでは体積の変化率を求めている。'},
  {stage:'sum',tex:String.raw`V(b)-V(a)=\int_a^b V'(x)\,dx=\int_a^b S(x)\,dx`,why:'微積分の基本定理を V に使い、V′(x) を S(x) で置き換える。'},
  {stage:'shell',tex:String.raw`V(a)=0,\quad V(b)=V\quad\Longrightarrow\quad V=\int_a^b S(x)\,dx`,why:'a から a までの体積は 0、a から b までの体積は全体 V。'},
];

const questions=[
  {solid:'cylinder',title:'断面積が一定の立体',question:String.raw`0\leqq x\leqq 3,\quad S(x)=4`,hint:'断面積が一定なら、底面積に高さを掛ける。',answer:String.raw`V=\int_0^3 4\,dx=[4x]_0^3=12`},
  {solid:'cone',title:'断面積が二次式の立体',question:String.raw`0\leqq x\leqq 2,\quad S(x)=x^2`,hint:'x² の原始関数は x³/3。',answer:String.raw`V=\int_0^2 x^2\,dx=\left[\frac{x^3}{3}\right]_0^2=\frac83`},
  {solid:'sphere',title:'半径 r の球',question:String.raw`S(x)=\pi(r^2-x^2)\quad(-r\leqq x\leqq r)`,hint:'中心からの距離が |x| の断面では、切り口の半径と |x| が直角三角形の二辺になる。',answer:String.raw`V=\pi\left[r^2x-\frac{x^3}{3}\right]_{-r}^{r}=\frac43\pi r^3`},
];

export function startLesson(){
  const view=$('#view'), controls=$('#controls'), results=$('#results');
  const solidSelect=$('#solid');
  for(const [key,value] of Object.entries(solids)) solidSelect.add(new Option(value.name,key));
  const planar=document.createElement('canvas');
  planar.hidden=true;
  planar.setAttribute('aria-label','2Dの断面図');
  let world;
  const fallback=document.createElement('p');
  try {world=createWorld(view);}
  catch {
    fallback.textContent='このブラウザーでは WebGL を利用できません。映像演出の「表示」から2D断面図を選べます。';
    view.append(fallback);
  }
  view.append(planar);
  let s=solids.organic,x=1.25,dx=.8,n=8,fraction=.5,extract=false,spacing=0,mode='cut',step=0,reason=false,raf=0;
  let animation=null;
  const settings=Object.fromEntries(['opacity','planeOpacity','panelOpacity','glow','density','spin','light','dimension','style'].map(id=>[id,$('#'+id)]));
  const ruler=(id,label,min,max,increment,value)=>
    '<label for="'+id+'">'+label+' <output id="'+id+'Out">'+fmt(value)+'</output><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+increment+'" value="'+value+'"></label>';
  const button=(id,label)=>'<button type="button" id="'+id+'">'+label+'</button>';
  const row=(label,value)=>'<p>'+label+' <strong>'+value+'</strong></p>';

  function setMode(value){
    mode=value;animation=null;step=0;reason=false;
    for(const b of document.querySelectorAll('#modes button'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    renderControls();refresh();
  }

  function renderControls(){
    const xControl=ruler('position','切断位置 x',s.a,s.b,.001,x);
    const common=mode==='cut'||mode==='delta'?xControl:'';
    const panels={
      cut:button('extract',extract?'断面を戻す':'断面を取り出す'),
      delta:ruler('thickness','厚さ Δx',s.a-x,s.b-x,.001,dx)+
        '<div class="buttons">'+button('zero','Δx を 0 にする')+button('shrink','0 に近づける')+'</div>',
      sum:ruler('count','分割数 n',2,128,1,n)+
        '<label>標本点<select id="fraction"><option value="0">左端</option><option value="0.5">中点</option><option value="1">右端</option></select></label>'+
        '<div class="buttons">'+button('explode','分解')+button('assemble','組み立て')+'</div>',
      proof:'<div class="buttons">'+button('previous','戻る')+button('next','進む')+button('autoproof','自動再生')+
        button('pauseproof','一時停止')+button('resetproof','リセット')+'</div>',
    };
    controls.innerHTML=common+panels[mode];
    const pos=$('#position');
    if(pos)pos.oninput=()=>{
      animation=null;x=+pos.value;dx=limit(dx,s.a-x,s.b-x);
      const d=$('#thickness');
      if(d){d.min=s.a-x;d.max=s.b-x;d.value=dx;}
      refresh();
    };
    if(mode==='cut')$('#extract').onclick=()=>{
      extract=!extract;$('#extract').textContent=extract?'断面を戻す':'断面を取り出す';refresh();
    };
    if(mode==='delta'){
      $('#thickness').oninput=e=>{animation=null;dx=+e.target.value;refresh();};
      $('#zero').onclick=()=>{animation=null;dx=0;refresh();};
      $('#shrink').onclick=()=>{
        if(!dx){
          dx=s.b-x>=.05?Math.min(.6,s.b-x):-Math.min(.6,x-s.a);
        }
        animation={kind:'delta',from:dx,start:performance.now()};
        refresh();
      };
    }
    if(mode==='sum'){
      $('#count').oninput=e=>{n=+e.target.value;refresh();};
      $('#fraction').value=fraction;
      $('#fraction').onchange=e=>{fraction=+e.target.value;refresh();};
      $('#explode').onclick=()=>{animation=null;spacing=2.1;refresh();};
      $('#assemble').onclick=()=>{animation={kind:'sum',start:performance.now(),from:spacing};refresh();};
    }
    if(mode==='proof'){
      const go=next=>{animation=null;step=limit(next,0,proof.length-1);reason=false;refresh();};
      $('#previous').onclick=()=>go(step-1);
      $('#next').onclick=()=>go(step+1);
      $('#autoproof').onclick=()=>{if(step===proof.length-1)step=0;animation={kind:'proof',start:performance.now(),from:step};refresh();};
      $('#pauseproof').onclick=()=>{animation=null;refresh();};
      $('#resetproof').onclick=()=>{if(world){world.view.az=.68;world.view.el=.31;world.view.zoom=1;}go(0);};
    }
  }
  function refresh(){
    if(mode==='cut'){
      $('#positionOut').textContent=fmt(x);
      results.innerHTML=row(gold('S(x)'),fmt(s.area(x)))+row('断面の形',s.shape);
    }
    if(mode==='delta'){
      $('#positionOut').textContent=fmt(x);
      $('#thicknessOut').textContent=fmt(dx);
      $('#thickness').value=dx;
      const increment=volume(s,x,x+dx), approximate=s.area(x)*dx;
      results.innerHTML=row(green('ΔV'),fmt(increment))+row('近似 '+gold('S(x)')+' × '+cyan('Δx'),fmt(approximate))+
        row('絶対誤差',fmt(Math.abs(approximate-increment)))+row(gold('S(x)'),fmt(s.area(x)))+
        (dx?row(green('ΔV')+' / '+cyan('Δx'),fmt(increment/dx)):'<p>Δx＝0。差商の極限として考える。</p>')+
        '<div class="equation">'+eq(String.raw`\lim_{\Delta x\to0}\frac{\Delta V}{\Delta x}=V'(x)=S(x)`)+'</div>';
    }
    if(mode==='sum'){
      $('#countOut').textContent=n;
      const exact=volume(s,s.a,s.b);
      const estimate=samples(s,n,fraction).reduce((sum,{point,dx})=>sum+s.area(point)*dx,0);
      results.innerHTML=row('柱体の体積の和',fmt(estimate))+row('正確な体積',fmt(exact))+row('絶対誤差',fmt(Math.abs(exact-estimate)))+
        '<p>xₖ は第 k 区間の標本点です。</p>'+
        '<div class="equation">'+eq(String.raw`\lim_{n\to\infty}\sum_{k=1}^n S(x_k)\Delta x=\int_a^b S(x)\,dx`)+'</div>';
    }
    if(mode==='proof'){
      $('#previous').disabled=step===0;
      $('#next').disabled=step===proof.length-1;
      $('#pauseproof').disabled=!animation;
      results.innerHTML='<p>'+(step+1)+' / '+proof.length+'</p><div class="equation"><button type="button" id="why" aria-expanded="'+reason+'">'+eq(proof[step].tex)+'</button></div>'+
        (reason?'<p>'+proof[step].why+'</p>':'<p>数式を押すと理由を表示します。</p>');
      $('#why').onclick=()=>{reason=!reason;refresh();$('#why').focus();};
    }
    requestDraw();
  }

  function chooseSolid(key){
    solidSelect.value=key;s=solids[key];x=(s.a+s.b)/2;dx=Math.min(.8,s.b-x);extract=false;animation=null;
    renderControls();refresh();
  }
  function draw(t){
    raf=0;
    if(animation){
      const elapsed=t-animation.start;
      if(animation.kind==='delta'){
        dx=elapsed>=3200?0:animation.from*10**(-3*ease(elapsed/3200));
        if(elapsed>=3200)animation=null;
      }else if(animation.kind==='sum'){
        spacing=animation.from*(1-ease(elapsed/1750));
        if(elapsed>=1750)animation=null;
      }else{
        const next=Math.min(proof.length-1,animation.from+Math.floor(elapsed/3600));
        if(next!==step){step=next;reason=false;}
        if(next===proof.length-1)animation=null;
      }
      if(mode!=='proof'||!animation||Math.floor(elapsed/3600)!==Math.floor((elapsed-20)/3600))refresh();
    }
    const twoD=settings.dimension.value==='2';
    const demoX=mode==='proof'?(s.a+s.b)/2:x;
    planar.hidden=!twoD;
    fallback.hidden=twoD;
    if(world)view.querySelector('canvas').hidden=twoD;
    if(twoD)drawPlane(demoX);
    if(world&&!twoD){
      const film=settings.style.value==='film';
      const stage=mode==='proof'?proof[step].stage:mode;
      const zoomDelta=mode==='delta'&&dx!==0?Math.min(2.1,Math.max(0,-Math.log10(Math.abs(dx))*.65)):0;
      world.render({
        s,x:demoX,dx:mode==='proof'?(step===2?.13:Math.min(.75,s.b-demoX)):dx,
        stage,n:mode==='proof'?48:n,fraction,spacing,extract:mode==='cut'&&extract?1:0,
        compare:stage==='delta',endpoints:stage==='cut'||stage==='shell',
        opacity:+settings.opacity.value,planeOpacity:+settings.planeOpacity.value,
        glow:+settings.glow.value,density:+settings.density.value,warm:settings.light.value==='gold'?.85:0,
        distance:10.2-zoomDelta,az:world.view.az+t*.0003*(+settings.spin.value+(film?.14:0)),
        el:world.view.el,backdrop:film,
      },t/1000);
    }
    if(animation||(!twoD&&(+settings.spin.value||settings.style.value==='film')))requestDraw();
  }

  function drawPlane(position){
    const width=view.clientWidth, height=view.clientHeight;
    const ratio=Math.min(devicePixelRatio,2);
    if(planar.width!==Math.round(width*ratio)||planar.height!==Math.round(height*ratio)){
      planar.width=Math.round(width*ratio);
      planar.height=Math.round(height*ratio);
    }
    const ctx=planar.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    const originX=width/2, originY=height/2;
    const scale=Math.min(width,height)*.225;
    ctx.strokeStyle='#355970';
    ctx.lineWidth=1;
    ctx.beginPath();
    ctx.moveTo(width*.1,originY);ctx.lineTo(width*.9,originY);
    ctx.moveTo(originX,height*.12);ctx.lineTo(originX,height*.88);
    ctx.stroke();
    ctx.beginPath();
    for(let i=0;i<s.sides;i++){
      const angle=2*Math.PI*i/s.sides;
      const horizontal=originX+scale*s.ry(position)*Math.sin(angle);
      const vertical=originY-scale*s.rx(position)*Math.cos(angle);
      if(i)ctx.lineTo(horizontal,vertical);
      else ctx.moveTo(horizontal,vertical);
    }
    ctx.closePath();
    ctx.fillStyle='rgba(255,203,113,.27)';
    ctx.strokeStyle='#ffd484';
    ctx.lineWidth=2;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle='#eaf6ff';
    ctx.font='16px system-ui';
    ctx.textAlign='center';
    ctx.fillText('断面  x ＝ '+fmt(position)+'    S(x) ＝ '+fmt(s.area(position)),originX,height-20);
  }
  function requestDraw(){if(!raf)raf=requestAnimationFrame(draw);}
  for(const input of Object.values(settings))input.oninput=()=>{
    results.style.setProperty('--panel',settings.panelOpacity.value);requestDraw();
  };
  solidSelect.onchange=()=>chooseSolid(solidSelect.value);
  $('#modes').onclick=e=>{if(e.target.dataset.mode)setMode(e.target.dataset.mode);};
  window.addEventListener('resize',requestDraw);

  if(world){
    const pointers=new Map();
    const gap=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
    view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});};
    view.onpointermove=e=>{
      const old=pointers.get(e.pointerId);
      if(!old)return;
      const before=pointers.size===2?gap():0;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(before>0){world.view.zoom=limit(world.view.zoom*gap()/before,.55,3);}
      else if(pointers.size===1){
        world.view.az-=(e.clientX-old.x)*.009;
        world.view.el=limit(world.view.el+(e.clientY-old.y)*.008,-1.35,1.35);
      }
      requestDraw();
    };
    view.onlostpointercapture=e=>pointers.delete(e.pointerId);
    view.onpointerup=e=>pointers.delete(e.pointerId);
    view.onpointercancel=e=>pointers.delete(e.pointerId);
    view.addEventListener('wheel',e=>{
      e.preventDefault();world.view.zoom=limit(world.view.zoom*Math.exp(-e.deltaY*.001),.55,3);requestDraw();
    },{passive:false});
  }
  $('#questions').innerHTML=questions.map(({solid,title,question,hint,answer},i)=>'<article><h3>'+(i+1)+'．'+title+
    '</h3><div class="equation">'+eq(question)+'</div><details><summary>ヒント</summary><p>'+hint+
    '</p></details><details><summary>解答と式変形</summary><div class="equation">'+eq(answer)+
    '</div></details><button type="button" data-example="'+solid+'">3Dで確認</button></article>').join('');
  $('#questions').onclick=e=>{
    if(e.target.dataset.example){chooseSolid(e.target.dataset.example);setMode('cut');$('#lab').scrollIntoView();}
  };
  setMode('cut');
}
