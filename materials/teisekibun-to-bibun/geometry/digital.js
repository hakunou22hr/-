const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function trace(g, points) {
  g.beginPath();
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.stroke();
}

function offsetPoint(points, progress) {
  const lengths = points.slice(1).map(([x,y],i) => Math.abs(x-points[i][0])+Math.abs(y-points[i][1]));
  let distance = progress * lengths.reduce((a,b) => a+b,0);
  for (const [i,length] of lengths.entries()) {
    if (length > 0 && distance <= length) {
      const [x,y] = points[i];
      const [tx,ty] = points[i+1];
      return [x+(tx-x)*distance/length,y+(ty-y)*distance/length,tx!==x];
    }
    distance -= length;
  }
  return [...points.at(-1),true];
}

function packet(g, path, fraction, accent) {
  const [x,y,horizontal] = offsetPoint(path,fraction);
  const width = horizontal ? 20 : 5;
  const height = horizontal ? 5 : 20;
  g.fillStyle = accent+'30';
  g.fillRect(x-width/2-4,y-height/2-4,width+8,height+8);
  g.fillStyle = accent;
  g.fillRect(x-width/2,y-height/2,width,height);
  g.fillStyle = '#edfcff';
  g.fillRect(x-1,y-1,3,3);
}

function terminals(g,w,h,t,p,colors,active) {
  const pitch = Math.max(13,Math.floor(w/49));
  const columns = Math.floor(w/pitch) + 1;
  const rows = Math.floor(h/pitch) + 1;
  for (let row=0;row<rows;row++) {
    const cy = row*pitch+2;
    for (let col=0;col<columns;col++) {
      const cx = col*pitch+2;
      const side = col<columns/2 ? 0 : 1;
      const edge = col<columns*.16 || col>columns*.84 || row<rows*.15 || row>rows*.83;
      const hash = (col*17 + row*23 + (col^row)*7) % 97;
      const cursor = active ? Math.abs(cx-active[0])+Math.abs(cy-active[1]) : Infinity;
      const charge = cursor < pitch*6 && ((col+row+Math.floor(t*10))%3 !== 1);
      const train = (row + (side ? -1 : 1)*Math.floor(t*12) + 4000) % 19;
      const hot = edge && (train<3 && hash<52 || hash<5);
      if (charge || hot) {
        const size=charge ? pitch-3 : hash<13 ? pitch-4 : 5;
        g.fillStyle = colors[side]+(charge ? '78' : train===0 ? '68' : '38');
        g.fillRect(cx-size/2,cy-size/2,size,size);
        if (hash<20 || charge) {
          g.fillStyle = colors[side]+'af';
          g.fillRect(cx-2,cy-2,4,4);
        }
      } else if (hash<53) {
        g.fillStyle = edge ? '#2773a951' : '#1b50775c';
        g.fillRect(cx,cy,hash%4===0 ? 4 : 2,2);
      }
    }
  }
  // Thin offset perimeter rails keep movement legible behind the central formula.
  for(let k=0;k<2;k++){
    const y=h*(k===0?.14:.84);
    const lit=Math.floor(14*((p+k*.25)%1));
    for(let i=0;i<14;i++){
      g.fillStyle=colors[k]+(i===lit?'dc':i%3===0?'65':'32');
      const x=w*(.14+i*.052);
      g.fillRect(x,y,w*.036,2);
      if(i%4===0)g.fillRect(x,y-3,2,8);
    }
  }
}

export function drawDigital(g,w,h,t,id,p,colors,pointer,vertical) {
  g.fillStyle='#030814';
  g.fillRect(0,0,w,h);
  for(let i=0;i<2;i++){
    const x=w*(i===0?.09:.91);
    const y=h*(i===0?.20:.81);
    const wash=g.createRadialGradient(x,y,0,x,y,w*.64);
    wash.addColorStop(0,colors[i]+'30');
    wash.addColorStop(1,colors[i]+'00');
    g.fillStyle=wash;
    g.fillRect(0,0,w,h);
  }
  const active=pointer && [pointer.x*w,pointer.y*h];
  terminals(g,w,h,t,p,colors,active);

  const routing = id==='split' ? 1 : id==='cancel' || id==='result' ? -1 : 0;
  const seam = h*(vertical?.48:.50);
  const center = w/2;
  for (let i=0;i<10;i++) {
    const left = i<5;
    const k = i%5;
    const s = left ? -1 : 1;
    const color = colors[left?0:1];
    const edge = left ? 0 : w;
    const x = center+s*w*(.19+k*.048);
    const enter = h*(.16+k*.058);
    const exit = h*(.82-k*.038);
    const approach = routing === 1 ? .28 + p*.19 : routing === -1 ? .27*(1-p)+.025 : .22;
    const target = center+s*w*approach;
    const path = [[edge,enter],[x,enter],[x,seam],[target,seam],[target,exit],[edge,exit]];
    g.lineWidth = k%2===0 ? 2 : 1;
    g.strokeStyle = color+(k%2===0?'98':'55');
    trace(g,path);
    const tick = (t*(.4+k*.026)+k*.19) % 1;
    packet(g,path,routing===1 ? 1-tick : tick,color);
    if(k%2===0)packet(g,path,(tick+.48)%1,color);
  }

}

export function drawCursor(g,w,h,pointer,colors) {
  if (pointer) {
    const px=pointer.x*w;
    const py=pointer.y*h;
    const q = 12;
    const x = clamp(Math.round(px/q)*q,0,w);
    const y = clamp(Math.round(py/q)*q,0,h);
    const accent = colors[x<w/2?0:1];
    g.strokeStyle=accent+'9a';
    g.lineWidth=1;
    trace(g,[[0,y],[x,y],[x,h]]);
    trace(g,[[x,0],[x,y],[w,y]]);
    for(let n=1;n<=3;n++){
      const r=10+n*12;
      g.strokeStyle=accent+(n===1?'bb':'60');
      g.strokeRect(x-r,y-r,r*2,r*2);
    }
    g.fillStyle='#ecffff';
    g.fillRect(x-2,y-2,4,4);
  }
}
