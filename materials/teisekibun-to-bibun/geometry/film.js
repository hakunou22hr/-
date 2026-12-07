import { drawMath, mathMetrics } from '../math.js';
import { cueAt } from './story.js';
import { areaScene, drawCursor, linkedScene } from './digital.js';
import { drawSpace, energyRelease } from './space.js';
import { glyphFlight } from './glyphs.js';

const palette = {
  gold: '#ffd495', cyan: '#8be8ff', orchid: '#b79aff', mint: '#9ceccf',
  orange: '#ff9d8c', white: '#f5f8ff', blue: '#80afff',
};
const themes = {
  classroom: ['cyan', 'orchid'], tunnel: ['gold', 'cyan'],
  origin: ['cyan', 'orchid'], split: ['cyan', 'gold'], product: ['blue', 'cyan'],
  cancel: ['orange', 'cyan'], parts: ['mint', 'blue'], bounds: ['orchid', 'mint'],
  differentiate: ['mint', 'gold'], result: ['gold', 'orchid'],
};
const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const between = (p, a, b) => ease((p - a) / (b - a));

function spark(g, x, y, t, color, size) {
  const p = clamp(t);
  if (p <= 0 || p >= 1) return;
  g.save();
  g.fillStyle = color;
  for (let i = 0; i < 48; i++) {
    const a = i * 2.399963;
    const r = (.26 + (i % 13)*.062) * size * ease(p);
    const s = (1+i%3)*(1-p);
    g.globalAlpha = (1-p)*.9;
    const px = Math.round((x+Math.cos(a)*r)/7)*7;
    const py = Math.round((y+Math.sin(a)*r*.63)/7)*7;
    g.fillRect(px,py,s+1,s+1);
  }
  g.restore();
}

export function drawGeometry(g, makeCanvas, w, h, time, vertical=false, pointer=null) {
  const {cue, progress:p, elapsed} = cueAt(time,vertical);
  const {id} = cue;
  const cx = w/2;
  const theme = palette[themes[id][0]];
  const colors = themes[id].map(color=>palette[color]);
  drawSpace(g,makeCanvas,w,h,time,id,p,colors,pointer,vertical);
  if(id==='result') energyRelease(g,makeCanvas,w,h,cx,h*.304,(p-.14)/.65,[palette.gold,palette.orchid]);
  if (id === 'classroom' || id === 'tunnel') {
    if (pointer) drawCursor(g,w,h,pointer,colors);
    return;
  }
  if (id === 'origin' || id === 'result') {
    const key = id === 'origin' ? 'source' : 'resultBox';
    const color = id === 'origin' ? palette.white : palette.gold;
    g.textAlign='center';
    g.fillStyle=colors[0];
    g.font='600 24px "Noto Sans CJK JP", sans-serif';
    g.fillText(cue.label,cx,h*.128,w*.84);
    const size=Math.min(42,w*.79/mathMetrics(key,1).width);
    const arrival=between(p,.02,.39);
    if(id==='result' && arrival>0 && arrival<1){
      glyphFlight(g,makeCanvas,key,{x:cx,y:h*.246,size,toX:cx,toY:h*.32,progress:arrival,color,reverse:true});
    }
    g.save();
    g.globalAlpha=id==='result'?between(p,.26,.47):1;
    g.shadowBlur=17;
    g.shadowColor=color+'a4';
    drawMath(g,makeCanvas,key,cx,h*.246,size,color);
    g.restore();
    if (id === 'origin') areaScene(g,w,h,elapsed,pointer,vertical);
    else linkedScene(g,w,h,elapsed,p,pointer,vertical);
    return;
  }

  const veil=g.createLinearGradient(0,h*.23,0,h*.78);
  veil.addColorStop(0,'#03091500');
  veil.addColorStop(.25,'#0309159c');
  veil.addColorStop(.8,'#030915a8');
  veil.addColorStop(1,'#03091500');
  g.fillStyle=veil;
  g.fillRect(0,h*.23,w,h*.55);
  drawCursor(g,w,h,pointer,colors);
  g.fillStyle=theme+'ba';
  g.fillRect(w*.08,h*.906,p*w*.84,1.6);

  g.textAlign='center';
  g.fillStyle=theme;
  g.font=`600 ${vertical?27:25}px "Noto Sans CJK JP", sans-serif`;
  g.fillText(cue.label,cx,h*(vertical?.199:.169),w*.88);
  const fade = .48 + .52 * ease(elapsed*4);
  const size = vertical ? 37 : 39;
  function formula(key,x,y,color='white',scale=1,alpha=1,limit=w*.79) {
    const fit = Math.min(size*scale,limit/mathMetrics(key,1).width);
    g.save();
    g.globalAlpha = clamp(alpha)*fade;
    g.shadowBlur = vertical ? 14 : 20;
    g.shadowColor = palette[color]+'ce';
    drawMath(g,makeCanvas,key,x,h*y,fit,palette[color]);
    g.restore();
  }
  function caption(text,where=vertical?.744:.722,color='white'){
    g.fillStyle = palette[color];
    g.font = `500 ${vertical?19:21}px "Noto Sans CJK JP", sans-serif`;
    g.fillText(text,cx,h*where,w*.78);
  }

  if(id==='split'){
    const k=between(p,.04,.43);
    formula('source',cx,.43-.075*k,'white',1,1-k*.65);
    formula('splitA',cx-w*.19*k,.52+.045*k,'gold',1,k,w*.36);
    formula('splitB',cx+w*.19*k,.52+.045*k,'cyan',1,k,w*.36);
    caption('分配して 2 つの積分へ。x は積分の外に出せる。');
  } else if(id==='product'){
    formula('splitA',cx-w*.19,.362,'gold',.89,1,w*.36);
    formula('splitB',cx+w*.19,.362,'cyan',.89,1,w*.36);
    const k=between(p,.10,.37);
    formula('leftDerivative',cx,.50,'white',1, k);
    formula('plus',cx-w*.16,.617,'orange',.97,k,w*.29);
    formula('minus',cx+w*.16,.617,'cyan',.97,k,w*.29);
    caption('積の微分と、微積分の基本定理を使う。');
  } else if(id==='cancel'){
    const travel=between(p,.16,.57);
    const vanish=between(p,.56,.73);
    energyRelease(g,makeCanvas,w,h,cx,h*.555,(p-.46)/.45,[palette.orange,palette.cyan]);
    formula('leftDerivative',cx,.394,'white');
    const flight=between(p,.27,.70);
    const dissolving=between(p,.27,.39);
    formula('plus',cx-w*(.16-.055*travel),.555,'orange',1,1-dissolving,w*.29);
    formula('minus',cx+w*(.16-.055*travel),.555,'cyan',1,1-dissolving,w*.29);
    if(flight>0&&flight<1){
      for(const [key,side,color] of [['plus',-1,'orange'],['minus',1,'cyan']]){
        const fit=Math.min(size,w*.29/mathMetrics(key,1).width);
        glyphFlight(g,makeCanvas,key,{x:cx+side*w*.149,y:h*.555,size:fit,toX:cx,toY:h*.555,progress:flight,color:palette[color]});
      }
    }
    spark(g,cx,h*.555,(p-.52)*2.2,palette.gold,w*.30);
    formula('zero',cx,.555,'gold',1,vanish*(1-between(p,.72,.82)));
    formula('result',cx,.587,'gold',1,between(p,.69,.91));
    caption('符号が逆の項が打ち消し合う。');
  } else if(id==='parts'){
    const k=between(p,.24,.53);
    formula('u',cx-w*.22,.392,'mint',1,1,w*.32);
    formula('dv',cx+w*.19,.392,'cyan',1,1,w*.35);
    formula('du',cx-w*.22,.527,'mint',1,k,w*.32);
    formula('v',cx+w*.19,.527,'cyan',1,k,w*.35);
    formula('parts',cx,.656,'white',.94,between(p,.43,.72));
  } else if(id==='bounds'){
    const k=between(p,.43,.68);
    formula('upperZero',cx,.378,'orange',.93,1-k);
    formula('lowerZero',cx,.50,'cyan',.93,1-k);
    energyRelease(g,makeCanvas,w,h,cx,h*.44,(p-.40)/.46,[palette.orchid,palette.mint]);
    spark(g,cx,h*.44,(p-.50)*2.2,palette.mint,w*.24);
    formula('evaluated',cx,.566,'mint',.96,k);
    caption('上端は x−x=0、下端は sin 0=0。');
  } else if(id==='differentiate'){
    formula('function',cx,.413,'mint',1.04);
    formula('diff',cx,.527,'cyan',.69,between(p,.08,.26));
    formula('result',cx,.652,'gold',1.1,between(p,.26,.58));
  }
}
