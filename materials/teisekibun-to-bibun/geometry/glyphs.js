import { drawMath, mathMetrics } from '../math.js';

const masks = new WeakMap();
const fract = n=>n-Math.floor(n);
const noise = i=>fract(Math.sin(i*27.563+7.45)*17835.17);
const clamp = n=>Math.min(1,Math.max(0,n));
const ease = n=>{ n=clamp(n);return n*n*(3-2*n); };

function samples(makeCanvas,key) {
  let cache=masks.get(makeCanvas);
  if(!cache){cache=new Map();masks.set(makeCanvas,cache);}
  if(cache.has(key)) return cache.get(key);
  const m=mathMetrics(key,32);
  const w=Math.ceil(m.width), h=Math.ceil(m.height);
  const canvas=makeCanvas(w,h);
  const g=canvas.getContext('2d');
  drawMath(g,makeCanvas,key,w/2,h/2,32);
  const rgba=g.getImageData(0,0,w,h).data;
  const points=[];
  for(let y=1;y<h;y+=2)for(let x=1;x<w;x+=2){
    if(rgba[(y*w+x)*4+3]>130)points.push([x/w-.5,y/h-.5]);
  }
  cache.set(key,points);
  return points;
}

export function glyphFlight(g,makeCanvas,key,{x,y,size,toX,toY,progress,color,reverse=false}) {
  const points=samples(makeCanvas,key);
  const measured=mathMetrics(key,size);
  if(!points.length)return;
  const stop=ease(progress);
  g.save();
  for(let i=0;i<Math.min(700,points.length);i++){
    const n=i+key.length*323;
    const [u,v]=points[Math.floor(i*points.length/Math.min(700,points.length))];
    const a=noise(n+211)*Math.PI*2;
    const ring=24+noise(n+1200)*Math.min(measured.width,166)*.60;
    const wave=4*stop*(1-stop);
    const dx=Math.cos(a)*ring,dy=Math.sin(a)*ring*.58;
    const q=reverse?1-stop:stop;
    const nx=x+u*measured.width,ny=y+v*measured.height;
    const px=nx+(toX-nx)*q+dx*wave;
    const py=ny+(toY-ny)*q+dy*wave;
    const r=(.7+noise(n)*1.45)*(1+wave*.55);
    g.globalAlpha=.5+noise(n+700)*.46;
    g.fillStyle=color+'42';
    g.fillRect(px-r*2,py-r*2,r*4,r*4);
    g.fillStyle=i%6?'#fff6de':color;
    g.fillRect(px-r/2,py-r/2,r,r);
  }
  g.restore();
}
