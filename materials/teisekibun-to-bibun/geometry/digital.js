const CYAN = '#57eaff';
const PINK = '#fc57b4';
const GOLD = '#ffd174';
const GREEN = '#85ffc5';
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
  g.strokeStyle = hue+'22';
  g.lineWidth = width*5;
  polyline(g,points);
  g.strokeStyle = hue+'cb';
  g.lineWidth = width;
  polyline(g,points);
}

export function drawDigital(g,w,h,t,id,p,colors,pointer,vertical) {
  const passage = id === 'tunnel';
  const split = id === 'split' ? p : id === 'cancel' || id === 'result' ? 1-p : .22;
  const cx = w*(.50 + (pointer ? (pointer.x-.5)*.13 : .055*Math.sin(t*.54)));
  const cy = h*(.44 + (pointer ? (pointer.y-.5)*.1 : .032*Math.sin(t*.41)));
  g.fillStyle='#03071a';
  g.fillRect(0,0,w,h);
  const wash=g.createRadialGradient(cx,cy,0,cx,cy,w*.69);
  wash.addColorStop(0,passage?'#2a3d78':'#172850');
  wash.addColorStop(1,'#03071a');
  g.fillStyle=wash;
  g.fillRect(0,0,w,h);

  // Rectangular apertures recede in perspective and pass the camera one by one.
  const travel = passage ? t*2.65+p*p*2 : t*.72;
  const span = Math.max(w,h);
  for (let i=15;i>=0;i--) {
    const z=1+((i+16-travel%1)%16)*.67;
    const radius=span*.72/z;
    const x=cx+radius*.24*Math.sin(z*.71+t*.26);
    const y=cy+radius*.08*Math.cos(z+t*.43);
    const rx=radius*(vertical?.73:1.08);
    const ry=radius*(vertical?1.14:.70);
    const corner=Math.min(rx,ry)*.23;
    const color=colors[i%2];
    const edge=[[x-rx+corner,y-ry],[x+rx-corner,y-ry],[x+rx,y-ry+corner],[x+rx,y+ry-corner],[x+rx-corner,y+ry],[x-rx+corner,y+ry],[x-rx,y+ry-corner],[x-rx,y-ry+corner],[x-rx+corner,y-ry]];
    g.globalAlpha=passage?.89:.35;
    luminous(g,edge,color,Math.min(4,1+radius/240));
    g.fillStyle=color;
    g.fillRect(x-rx-2,y-corner,4,Math.max(2,corner*.32));
    g.fillRect(x+rx-2,y+corner,4,Math.max(2,corner*.32));
  }
  g.globalAlpha=1;

  // The side rails separate when the integrand is split, then converge at cancellation.
  const dim=passage?.76:.50;
  g.globalAlpha=dim;
  for(let side=-1;side<=1;side+=2){
    const color=colors[side===-1?0:1];
    for(let k=0;k<5;k++){
      const dx=w*(.03+k*.025+split*.10);
      const y=h*(.16+k*.055);
      luminous(g,[[cx+side*dx,cy], [cx+side*dx*1.55,y],[cx+side*w*.37,y],[cx+side*w*.42,y+h*.10],[cx+side*w*.65,y+h*.10]],color,1.15);
    }
  }
  g.globalAlpha=1;

  for(let i=0;i<54;i++){
    const z=(i*.618034+t*(passage?.52:.22))%1;
    const a=i*2.39996+t*.12;
    const r=span*(.06+z*z*.75);
    const x=cx+Math.cos(a)*r;
    const y=cy+Math.sin(a)*r;
    g.fillStyle=colors[i%2]+(i%3?'a0':'e0');
    const size=1+z*3;
    g.fillRect(x,y,size*(passage?3:1),size);
  }
  if (passage && p<.20) {
    g.fillStyle=`rgba(200,235,255,${.48*(1-p/.20)})`;
    g.fillRect(0,0,w,h);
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
  g.fillStyle='#061125e8';
  g.fillRect(x,y,width,height);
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
  luminous(g,[[x,plane.y],[x,plane.y+plane.height]],color,1.3);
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
    g.fillStyle=Math.cos((a+b)/2)>0?'#46e4ff72':'#fc57b48e';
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
  const left=Math.max(0,x-1.0),right=Math.min(end,x+1.0);
  luminous(g,[[a.X(left),a.Y(y+slope*(left-x))],[a.X(right),a.Y(y+slope*(right-x))]],PINK,2);
  verticalMarker(g,a,x,y,CYAN);
  verticalMarker(g,b,x,slope,CYAN);
  g.fillStyle=GOLD;
  g.textAlign='center';
  g.font='600 20px "Noto Sans CJK JP", sans-serif';
  g.fillText(`x = ${x.toFixed(2)}　 接線の傾き = F′(x) = ${slope.toFixed(2)}`,w/2,h*(vertical?.85:.80),w*.86);
}
