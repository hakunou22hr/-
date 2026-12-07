const CYAN = '#26eaff';
const PINK = '#ff4aab';
const GOLD = '#ffc258';
const GREEN = '#54ffc2';
const plotFraction = (pointer, left, width) => Math.max(0,Math.min(1,(pointer.x-left)/width));

function polyline(g, points) {
  g.beginPath();
  for (let i = 0; i < points.length; i++) {
    const [x,y] = points[i];
    if (i) g.lineTo(x,y);
    else g.moveTo(x,y);
  }
  g.stroke();
}

function luminous(g, points, hue, width=1.4) {
  for(const [factor,alpha] of [[9,'18'],[4,'49'],[1.5,'de']]){
    g.strokeStyle=hue+alpha;
    g.lineWidth=width*factor;
    polyline(g,points);
  }
}

export function drawCursor(g,w,h,pointer,colors) {
  if(!pointer) return;
  const x=pointer.x*w, y=pointer.y*h;
  const c=colors[x<w/2?0:1];
  g.strokeStyle=c+'7c';
  g.lineWidth=1;
  polyline(g,[[0,y],[w,y]]);
  polyline(g,[[x,0],[x,h]]);
  g.strokeRect(x-11,y-11,22,22);
  g.fillStyle=c;
  g.fillRect(x-2,y-2,4,4);
}

function makePlane(g,x,y,width,height,minX,maxX,minY,maxY,xLabel,yLabel) {
  const X=v=>x+width*(v-minX)/(maxX-minX);
  const Y=v=>y+height*(maxY-v)/(maxY-minY);
  const glass=g.createLinearGradient(x,y,x+width*.88,y+height);
  glass.addColorStop(0,'#0a20306e');
  glass.addColorStop(.46,'#06132583');
  glass.addColorStop(1,'#04172c91');
  g.fillStyle=glass;
  g.fillRect(x,y,width,height);
  g.strokeStyle='#9ed9f65c';
  g.lineWidth=1;
  g.strokeRect(x+.5,y+.5,width-1,height-1);
  g.lineWidth=1;
  for(let i=0;i<=8;i++){
    const a=x+i*width/8;
    g.strokeStyle=i%2?'#15517c62':'#277aaa76';
    polyline(g,[[a,y],[a,y+height]]);
  }
  for(let i=0;i<=4;i++){
    const a=y+i*height/4;
    g.strokeStyle='#1b65947c';
    polyline(g,[[x,a],[x+width,a]]);
  }
  g.strokeStyle='#9dcce1b9';
  if(minX<=0&&maxX>=0)polyline(g,[[X(0),y],[X(0),y+height]]);
  if(minY<=0&&maxY>=0)polyline(g,[[x,Y(0)],[x+width,Y(0)]]);
  g.fillStyle='#b5deee';
  g.font='15px "Noto Sans CJK JP", sans-serif';
  g.textAlign='right';
  g.fillText(xLabel,x+width-5,y+height-5);
  g.textAlign='left';
  g.fillText(yLabel,x+8,y+19);
  g.font='12px "Noto Sans CJK JP", sans-serif';
  g.fillStyle='#b5deeea9';
  for (const [value,label] of [[0,'0'],[Math.PI/2,'π/2'],[Math.PI,'π'],[3*Math.PI/2,'3π/2'],[2*Math.PI,'2π']]) {
    if(value>maxX+.001)continue;
    g.textAlign=value===0?'left':value>=maxX-.001?'right':'center';
    g.fillText(label,X(value)+(value===0?3:value>=maxX-.001?-15:0),y+height-5);
  }
  return {X,Y,x,y,width,height};
}

function curve(g,plane,left,right,fn,color,width=2.3) {
  const points=Array.from({length:97},(_,i)=>{
    const t=left+(right-left)*i/96;
    return [plane.X(t),plane.Y(fn(t))];
  });
  luminous(g,points,color,width);
}

function verticalMarker(g,plane,t,value,color) {
  const x=plane.X(t),y=plane.Y(value);
  luminous(g,[[x,plane.y],[x,plane.y+plane.height]],color,1.4);
  const glow=g.createRadialGradient(x,y,0,x,y,24);
  glow.addColorStop(0,color+'db');
  glow.addColorStop(.28,color+'60');
  glow.addColorStop(1,color+'00');
  g.fillStyle=glow;
  g.fillRect(x-24,y-24,48,48);
  g.fillStyle=color;
  g.fillRect(x-4,y-4,8,8);
  g.fillStyle='#fff';
  g.fillRect(x-1,y-1,2,2);
}

export function areaScene(g,w,h,time,pointer,vertical) {
  const tMax=2*Math.PI;
  const x=pointer ? tMax*plotFraction(pointer,.105,.79) : 3.05+2.66*Math.sin(time*.80);
  // F(x) is signed area. Fill each cosine-sign region separately.
  const plane=makePlane(g,w*.105,h*.38,w*.79,h*(vertical?.34:.36),0,tMax,-4,6.4,'t','(x−t) cos t');
  const fn=t=>(x-t)*Math.cos(t);
  const cuts=[0,Math.PI/2,3*Math.PI/2,x].filter((v,i,a)=>i===0||i===a.length-1||v<x);
  for(let j=0;j<cuts.length-1;j++){
    const a=cuts[j], b=cuts[j+1];
    g.beginPath();
    g.moveTo(plane.X(a),plane.Y(0));
    for(let i=0;i<=30;i++){
      const t=a+(b-a)*i/30;
      g.lineTo(plane.X(t),plane.Y(fn(t)));
    }
    g.lineTo(plane.X(b),plane.Y(0));
    g.closePath();
    const light=Math.cos((a+b)/2)>0?CYAN:PINK;
    const scan=(.52+.40*Math.sin(time*1.5+j))*plane.width;
    const gradient=g.createLinearGradient(plane.x,0,plane.x+plane.width,0);
    const bright=scan/plane.width;
    gradient.addColorStop(0,light+'57');
    gradient.addColorStop(Math.max(0,bright-.17),light+'7a');
    gradient.addColorStop(bright,light+'db');
    gradient.addColorStop(Math.min(1,bright+.16),light+'69');
    gradient.addColorStop(1,light+'46');
    g.fillStyle=gradient;
    g.fill();
  }
  curve(g,plane,0,x,fn,CYAN);
  verticalMarker(g,plane,x,0,GOLD);
  g.fillStyle=GOLD;
  g.textAlign='center';
  g.font='600 20px "Noto Sans CJK JP", sans-serif';
  g.fillText(`x = ${x.toFixed(2)}　　符号付き面積 F(x) = ${(1-Math.cos(x)).toFixed(2)}`,w*.5,h*.82,w*.84);
}

export function linkedScene(g,w,h,time,progress,pointer,vertical) {
  const end=2*Math.PI;
  const x=pointer ? end*plotFraction(pointer,vertical||pointer.x<.522?.105:.522,vertical?.79:.397) : end*(.5-.48*Math.cos(time*1.01));
  const F=t=>1-Math.cos(t), derivative=Math.sin;
  const top= h*.36;
  const graphW=w*(vertical?.79:.397), graphH=h*(vertical?.198:.335);
  const a=makePlane(g,w*.105,top,graphW,graphH,0,end,-.66,2.65,'x','F(x) = 1 − cos x');
  const b=makePlane(g,w*(vertical?.105:.522),vertical?top+graphH+h*.026:top,graphW,graphH,0,end,-1.45,1.45,'x','F′(x) = sin x');
  const y=F(x), slope=derivative(x);
  curve(g,a,0,end,F,GREEN);
  const clipEnd=pointer ? end : Math.max(x,end*Math.min(1,progress*1.9+.15));
  curve(g,b,0,clipEnd,derivative,GOLD);
  const head=Math.min(clipEnd,end*(.15+.85*Math.min(1,progress*1.15)));
  curve(g,b,Math.max(0,head-.38),head,derivative,'#fff2c0',2.6);
  const left=Math.max(0,x-1.0),right=Math.min(end,x+1.0);
  luminous(g,[[a.X(left),a.Y(y+slope*(left-x))],[a.X(right),a.Y(y+slope*(right-x))]],PINK,2);
  verticalMarker(g,a,x,y,CYAN);
  verticalMarker(g,b,x,slope,CYAN);
  g.save();
  g.setLineDash([4,5]);
  g.globalAlpha=.65;
  g.strokeStyle=CYAN;
  g.lineWidth=1;
  if(vertical) polyline(g,[[a.X(x),a.y+a.height],[b.X(x),b.y]]);
  else polyline(g,[[a.x+a.width,a.y+a.height*.61],[b.x,b.y+b.height*.61]]);
  g.restore();
  g.fillStyle=GOLD;
  g.textAlign='center';
  g.font='600 20px "Noto Sans CJK JP", sans-serif';
  g.fillText(`x = ${x.toFixed(2)}　 接線の傾き = F′(x) = ${slope.toFixed(2)}`,w/2,h*(vertical?.85:.80),w*.86);
}
