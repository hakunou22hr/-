import { drawMath, mathMetrics } from '../math.js';
import { cueAt } from './story.js';

const palette = {
  gold: '#ffcf77', cyan: '#76e9ff', orchid: '#d9a2ff', mint: '#9af3be',
  orange: '#ff9b92', white: '#f4f8ff', blue: '#819dff',
};
const themes = {
  origin: ['cyan', 'orchid'], split: ['cyan', 'gold'], product: ['blue', 'cyan'],
  cancel: ['orange', 'cyan'], parts: ['mint', 'cyan'], bounds: ['orchid', 'mint'],
  differentiate: ['mint', 'gold'], result: ['gold', 'orchid'],
};
const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const between = (p, a, b) => ease((p - a) / (b - a));
const TAU = Math.PI * 2;

function line(g, x, y, tx, ty) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(tx, ty);
  g.stroke();
}

function polygon(g, cx, cy, radius, squash, spin, sides) {
  g.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = TAU * i / sides + spin;
    const x = cx + Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius * squash;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.stroke();
}

function atmosphere(g, w, h, t, id, p) {
  const [first, second] = themes[id].map(color => palette[color]);
  const cx = w * (.5 + .065 * Math.sin(t * .22));
  const cy = h * .41;
  g.fillStyle = '#080819';
  g.fillRect(0, 0, w, h);
  for (const [x, y, color] of [[w*.12,h*.23,second],[w*.91,h*.69,first]]) {
    const light = g.createRadialGradient(x,y,0,x,y,w*.68);
    light.addColorStop(0,color+'39');
    light.addColorStop(1,color+'00');
    g.fillStyle = light;
    g.fillRect(0,0,w,h);
  }

  // Each polygon is a section of a rotating prism. Perspective changes as it approaches.
  const sides = id === 'split' || id === 'parts' ? 3 : id === 'bounds' ? 4 : 6;
  for (let i = 0; i < 16; i++) {
    const z = ((i * .0625 + t * .105) % 1 + 1) % 1;
    const r = w * (.08 + 1.02 * z ** 2.7);
    const drift = id === 'split' ? w * .23 * Math.sin(z * 3) * (i % 2 ? 1 : -1) * ease(p * 2) : 0;
    const color = i % 2 ? first : second;
    g.strokeStyle = color;
    g.lineWidth = 7 * z + .7;
    g.globalAlpha = .12 * Math.sin(Math.PI * z);
    polygon(g,cx+drift,cy,r,.76,t*.17+z*.9,sides);
    g.lineWidth = 1.35;
    g.globalAlpha *= 3.1;
    polygon(g,cx+drift,cy,r,.76,t*.17+z*.9,sides);
  }

  // A moving projected mesh gives the lower half a continuous horizon.
  g.strokeStyle = second;
  g.lineWidth = 1;
  g.globalAlpha = .25;
  for (let i = -12; i <= 12; i++) line(g,cx+i*8,cy,cx+i*w*.105,h);
  for (let i = 0; i < 13; i++) {
    const z = (i / 13 + t*.14) % 1;
    const y = cy + (h-cy)*z*z;
    line(g, 0, y, w, y);
  }

  // Persistent trajectories travel in depth. No random state depends on the frame order.
  for (let i = 0; i < 83; i++) {
    const a = i * 2.399963;
    const z = (i * .618034 + t * (.16 + (i%7)*.009)) % 1;
    const r = w * (.075 + .74*z*z);
    const x = cx + Math.cos(a + t*.05)*r;
    const y = cy + Math.sin(a + t*.05)*r*.85;
    g.globalAlpha = Math.sin(Math.PI*z) * .67;
    g.strokeStyle = i%3 ? first : second;
    g.lineWidth = .75 + 1.6*z;
    line(g, x, y, x + Math.cos(a) * (2+16*z), y + Math.sin(a)*(2+16*z));
  }
  g.globalAlpha = 1;
}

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
    g.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r*.63,s,s);
  }
  g.restore();
}

function sinePlot(g, x, y, w, h, p, phase) {
  const X = t => x + w * (t+2*Math.PI)/(4*Math.PI);
  const Y = v => y + h/2 - h*.26*v;
  g.save();
  g.lineWidth = 1;
  g.strokeStyle = '#aeb9db79';
  g.fillStyle = '#d7dff6';
  g.font = '17px "Noto Sans CJK JP", sans-serif';
  g.textAlign = 'center';
  line(g,x,Y(0),x+w,Y(0));
  line(g,X(0),y+7,X(0),y+h-24);
  for (const [t, label] of [[-2*Math.PI,'−2π'],[-Math.PI,'−π'],[0,'0'],[Math.PI,'π'],[2*Math.PI,'2π']]) {
    line(g,X(t),Y(0)-4,X(t),Y(0)+4);
    g.fillText(label,X(t),y+h-2);
  }
  for (const v of [-1,1]) {
    line(g,X(0)-4,Y(v),X(0)+4,Y(v));
    g.fillText(String(v),X(0)-18,Y(v)+5);
  }
  const n = Math.max(1, Math.floor(160 * p));
  for (const [stroke,width] of [['#ffb43a41',13],['#ffc9619b',6],[palette.gold,2.6]]) {
    g.strokeStyle=stroke;
    g.lineWidth=width;
    g.beginPath();
    for(let i=0;i<=n;i++){
      const t = -2*Math.PI + 4*Math.PI*i/160;
      if(i) g.lineTo(X(t),Y(Math.sin(t)));
      else g.moveTo(X(t),Y(Math.sin(t)));
    }
    g.stroke();
  }
  const theta = -2*Math.PI + 4*Math.PI*p*(.5 + .5*Math.sin(phase*1.5));
  g.fillStyle = '#fff2c2';
  g.beginPath();
  g.arc(X(theta),Y(Math.sin(theta)),4,0,TAU);
  g.fill();
  g.restore();
}

export function drawGeometry(g, makeCanvas, w, h, time, vertical=false) {
  const {cue, progress:p, elapsed} = cueAt(time,vertical);
  const {id} = cue;
  const cx = w/2;
  const theme = palette[themes[id][0]];
  atmosphere(g,w,h,time,id,p);

  const panel = {x:w*.06, y:h*(vertical?.26:.235), width:w*.88, height:h*(vertical?.54:.56)};
  g.fillStyle='#0b0d2292';
  g.strokeStyle=theme+'83';
  g.lineWidth=1.2;
  g.beginPath();
  g.roundRect(panel.x,panel.y,panel.width,panel.height,18);
  g.fill();
  g.stroke();
  const track = p * (panel.width-52);
  g.fillStyle = theme;
  g.fillRect(panel.x+26,panel.y+panel.height-14,track,2);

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
    g.shadowBlur = 8;
    g.shadowColor = palette[color]+'7a';
    drawMath(g,makeCanvas,key,x,h*y,fit,palette[color]);
    g.restore();
  }
  function caption(text,where=vertical?.744:.722,color='white'){
    g.fillStyle = palette[color];
    g.font = `500 ${vertical?19:21}px "Noto Sans CJK JP", sans-serif`;
    g.fillText(text,cx,h*where,w*.78);
  }

  if(id==='origin'){
    formula('source',cx,.47,'white',1.14);
    caption('t で積分する間、x は固定する。');
  } else if(id==='split'){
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
    const vanish=between(p,.52,.66);
    formula('leftDerivative',cx,.394,'white');
    formula('plus',cx-w*(.16-.12*travel),.555,'orange',1,1-vanish,w*.29);
    formula('minus',cx+w*(.16-.12*travel),.555,'cyan',1,1-vanish,w*.29);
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
    spark(g,cx,h*.44,(p-.50)*2.2,palette.mint,w*.24);
    formula('evaluated',cx,.566,'mint',.96,k);
    caption('上端は x−x=0、下端は sin 0=0。');
  } else if(id==='differentiate'){
    formula('function',cx,.413,'mint',1.04);
    formula('diff',cx,.527,'cyan',.69,between(p,.08,.26));
    formula('result',cx,.652,'gold',1.1,between(p,.26,.58));
  } else {
    const k=between(p,.04,.30);
    const opacity=1-between(p,.25,.39);
    formula('result',cx-w*.207*(1-k),.383,'cyan',.92,opacity,w*.36);
    formula('result',cx+w*.207*(1-k),.383,'mint',.92,opacity,w*.36);
    spark(g,cx,h*.383,(p-.25)*2.6,palette.gold,w*.28);
    formula('resultBox',cx,.383,'gold',1.17,between(p,.26,.44));
    g.save();
    g.globalAlpha=between(p,.33,.49);
    sinePlot(g,cx-w*.347,h*.465,w*.694,h*(vertical?.208:.23),between(p,.33,.93),elapsed);
    g.restore();
  }
}
