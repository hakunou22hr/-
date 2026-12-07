const cache = new WeakMap();
const frac = n => n-Math.floor(n);
export const hash = n => frac(Math.sin(n*19.117+47.035)*46825.763);
const lerp = (a,b,t) => a+(b-a)*t;
const smooth = t => t*t*(3-2*t);

function lattice(x,y,seed) {
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
  const a=i+j*193+seed*851;
  return lerp(lerp(hash(a),hash(a+1),u),lerp(hash(a+193),hash(a+194),u),v);
}

function turbulence(x,y,seed) {
  let value=0,weight=.52;
  for(let octave=0;octave<5;octave++){
    value+=weight*lattice(x,y,seed+octave);
    x=x*2.17+3.8;
    y=y*2.06+1.1;
    weight*=.49;
  }
  return value;
}

function createCloud(makeCanvas,seed) {
  const w=300,h=190;
  const canvas=makeCanvas(w,h),context=canvas.getContext('2d');
  const pixels=context.createImageData(w,h);
  const tint=[[.36,1.06,1.66],[.51,.82,1.66],[1.28,.91,.51]][seed];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,nx=u*5.2,ny=v*4.0;
    const a=turbulence(nx+1.9,ny-.6,seed+1), b=turbulence(nx-2.8,ny+3.9,seed+3);
    const wx=nx+a*4.1,wy=ny+b*3.7;
    const cloud=turbulence(wx,wy,seed);
    const rim=Math.max(0,turbulence(wx+.095,wy-.14,seed)-cloud)*10;
    const density=Math.max(0,Math.min(1,(cloud-.23)*2.75));
    const falloff=Math.max(0,1-((u-.5)*2)**2-((v-.5)*2)**2)**.86;
    const bright=27+68*density+53*rim;
    const k=(y*w+x)*4;
    for(let c=0;c<3;c++)pixels.data[k+c]=bright*tint[c];
    pixels.data[k+3]=255*falloff*Math.min(.97,density**1.35*(.9+rim*.34));
  }
  context.putImageData(pixels,0,0);
  return canvas;
}

function assets(makeCanvas) {
  let result=cache.get(makeCanvas);
  if(!result){
    result={clouds:[0,1,2].map(n=>createCloud(makeCanvas,n)),orbs:new Map()};
    cache.set(makeCanvas,result);
  }
  return result;
}

export function glow(g,makeCanvas,x,y,r,color,alpha) {
  const orbs=assets(makeCanvas).orbs;
  let image=orbs.get(color);
  if(!image){
    image=makeCanvas(64,64);
    const p=image.getContext('2d'),grad=p.createRadialGradient(32,32,0,32,32,32);
    grad.addColorStop(0,color);
    grad.addColorStop(.16,color+'b8');
    grad.addColorStop(.40,color+'3f');
    grad.addColorStop(1,color+'00');
    p.fillStyle=grad;
    p.fillRect(0,0,64,64);
    orbs.set(color,image);
  }
  g.globalAlpha=alpha;
  g.drawImage(image,x-r,y-r,r*2,r*2);
  g.globalAlpha=1;
}

export function atmosphere(g,makeCanvas,w,h,time,pointer,tunnel) {
  const {clouds}=assets(makeCanvas);
  const shift=pointer ? (pointer.x-.5)*.12 : 0;
  g.save();
  g.globalCompositeOperation='screen';
  // Independent banks drift at different rates and shear with depth.
  for(let i=0;i<6;i++){
    const texture=clouds[i===5?2:i%2];
    const cx=w*(.13+.73*hash(i+33)+Math.sin(time*(.052+i*.008)+i)*.16+shift*(.3+i*.18));
    const cy=h*(.16+.73*hash(i+40)+Math.cos(time*.098+i)*.16);
    const width=w*(1.03+hash(i+50)*.61);
    const height=h*(.97+hash(i+65)*.56);
    g.save();
    g.translate(cx,cy);
    g.rotate((hash(i+5)-.5)*1.5+Math.sin(time*.075+i)*.15);
    g.globalAlpha=i===5?.48:tunnel?.75:.92;
    g.transform(1,Math.sin(i+time*.104)*.075,Math.cos(i+time*.107)*.12,1,0,0);
    g.drawImage(texture,-width/2,-height/2,width,height);
    g.restore();
  }
  for(let i=0;i<105;i++){
    const z=frac(hash(i+222)+time*.048);
    const x=frac(hash(i)+time*.012/(1.3-z))*w;
    const y=frac(hash(i+151)+Math.sin(time*.2+i)*.018)*h;
    const radius=.4+2.5*z*z;
    if(i%12===0) glow(g,makeCanvas,x,y,radius*5.1,i%24===0?'#ffce89':'#9dcfff',.36+z*.34);
    else{
      g.fillStyle=i%7===0?'#ffce8e':'#b3dbfc';
      g.globalAlpha=.16+z*.48;
      g.fillRect(x,y,radius,radius);
    }
  }
  g.restore();
}

export function current(g,makeCanvas,w,h,time,id,progress,colors,pointer) {
  const spread=id==='cancel'?1-progress:id==='split'?progress:.44;
  const offset=pointer ? (pointer.y-.5)*h*.17 : 0;
  const center=h*(.56+.07*Math.sin(time*.31))+offset;
  const power=id==='result'?.91:id==='cancel'?.48:.67;
  const wave=(u,band)=>{
    const envelope=Math.sin(Math.PI*u)**.75;
    const phase=u*9.2-time*.74+band*.12;
    return [
      w*(u*1.24-.12),
      center+(Math.sin(phase)*.16+Math.sin(u*13+band*.14-time*.33)*.035)*h*envelope+(band-.5)*h*.18*spread,
    ];
  };
  g.save();
  g.globalCompositeOperation='screen';
  for(let i=0;i<5;i++){
    const band=i/4;
    const hue=i%2?colors[1]:colors[0];
    for(const [width,alpha] of [[22,.035],[8,.12],[1.25,.34]]){
      g.beginPath();
      for(let j=0;j<=65;j++){
        const [x,y]=wave(j/65,band);
        if(j)g.lineTo(x,y);else g.moveTo(x,y);
      }
      g.strokeStyle=hue;
      g.globalAlpha=alpha*power;
      g.lineWidth=width;
      g.stroke();
    }
  }
  for(let i=0;i<205;i++){
    const z=hash(i+500);
    const u=frac(hash(i+180)+time*(.033+z*.025));
    const [x,y]=wave(u,hash(i+34));
    const dy=(hash(i+9)-.5)*h*.091;
    const color=i%7===0?colors[1]:i%3?'#ffe5b0':colors[0];
    const r=.55+z*z*1.8;
    g.fillStyle=color;
    g.globalAlpha=power*(.27+z*.66);
    g.fillRect(x,y+dy,r,r);
    if(i%31===0) glow(g,makeCanvas,x,y+dy,6+r*3,color,.46*power);
  }
  g.restore();
}
