const TAU=Math.PI*2
const mix=(a,b,t)=>a+(b-a)*t
const sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const seed=i=>{const n=Math.sin(i*127.1+19.7)*43758.5453;return n-Math.floor(n)}

function path(c,points,{stroke,fill,width=1}={}) {
  c.beginPath()
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}

function glow(c,[x,y],r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'transparent')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}

function light(c,points,color,width,intensity=1){
  c.save()
  const alpha=c.globalAlpha*intensity
  c.globalCompositeOperation='screen'
  for(const [scale,opacity] of [[19,.036],[8,.08],[3.1,.24],[1,.99]]){
    c.globalAlpha=alpha*opacity
    path(c,points,{stroke:color,width:scale*width})
  }
  c.restore()
}

// Corridor dimensions are in world units. Every arch, floor seam and reflected
// highlight uses the same camera, so depth and reflections survive the dolly.
export function drawCorridor(c,time,opacity){
  if(opacity<=0)return
  const opening=time<10
  const travel=time*.94+Math.sin(time*.28)*.12
  const ignition=opening?Math.min(1,.39+time*.145):.55
  const origin=[opening?824+Math.sin(time*.23)*26:905,332]
  const cameraY=1.47+.12*Math.sin(time*.29)
  const project=([x,y,z])=>{
    const size=228/(z+1.32)
    return [origin[0]+x*size,origin[1]-(y-cameraY)*size]
  }
  const reflect=points=>points.map(([x,y,z])=>[x,-y*.64,z])
  const floor=(x,z)=>project([x,0,z])
  c.save()
  c.globalAlpha=opacity
  c.fillStyle='#071421';c.fillRect(0,0,1280,720)
  const horizon=project([0,2.5,18])
  glow(c,horizon,545,opening?'#136e9c9a':'#22728c65')
  glow(c,project([.56,2.1,10]),325,'#f69c426e')
  const under=c.createLinearGradient(0,origin[1]+8,0,720)
  under.addColorStop(0,'#153640');under.addColorStop(.5,'#122332');under.addColorStop(1,'#080f1c')
  path(c,[floor(-8,29),floor(8,29),floor(8,0),floor(-8,0)],{fill:under})
  c.save()
  c.beginPath()
  ;[floor(-8,29),floor(8,29),floor(8,0),floor(-8,0)].forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.closePath();c.clip()
  glow(c,floor(-2.1,4.4),203,'#009bd95e')
  glow(c,floor(2.3,4.2),224,'#f39a414c')
  c.restore()

  for(let col=-8;col<=8;col++){
    const x=col*.72
    path(c,[floor(x,0),floor(x,30)],{stroke:col%4===0?'#3695a04f':'#4475943c',width:.66})
  }
  for(let i=16;i>=0;i--){
    const z=i*1.79+(1-travel%1)*1.79
    path(c,[floor(-7,z),floor(7,z)],{stroke:i%4===0?'#72d9e04e':'#6697a64d',width:.7})
  }
  for(const side of [-1,1]){
    const x=side*2.32
    const seam=[floor(x,0),floor(x,29)]
    light(c,seam,side<0?'#4ee9eb':'#ffb165',2.2,.96)
  }

  const arch=z=>{
    const shape=[[-2.72,0,z],[-2.72,2.64,z],...sequence(23,i=>{
      const a=Math.PI*i/22
      return [-2.72*Math.cos(a),2.64+1.48*Math.sin(a)**.79,z]
    }),[2.72,0,z]]
    return shape
  }
  const sections=sequence(11,i=>.22+(i+1)*2.2-travel%2.2).reverse()
  for(const z of sections){
    const width=3.8/(z*.20+1)
    const shape=arch(z)
    const frame=shape.map(project)
    light(c,reflect(shape).map(project),'#4bbbdc',width*.65,.41)
    light(c,frame,'#ffbe62',width,.94)
    path(c,frame,{stroke:'#fff1c3',width:Math.max(.55,width*.46)})
    for(const side of [-1,1]){
      const x=side*2.72, travelColor=side<0?'#62f0fb':'#ffad50'
      const footing=project([x,.02,z]), crown=project([x,2.75,z])
      const finish=c.createLinearGradient(footing[0],footing[1],crown[0],crown[1])
      finish.addColorStop(0,'#123343');finish.addColorStop(.4,side<0?'#326171':'#624029');finish.addColorStop(.82,'#40354a');finish.addColorStop(1,'#b5854d')
      const block=[[x-.17,.03,z],[x+.17,.03,z],[x+.17,2.76,z],[x-.17,2.76,z]]
      path(c,block.map(project),{fill:finish,stroke:'#ffe5a76b',width:.75})
      const led=[[x-side*.075,.16,z-.02],[x-side*.075,2.69,z-.02]]
      light(c,led.map(project),travelColor,width*.89,.97)
      light(c,reflect(led).map(project),travelColor,width*.94,.32)
      if(z<12){
        glow(c,footing,73/(1+z*.17),side<0?'#24dcff83':'#ff8f37a3')
        glow(c,crown,65/(1+z*.21),side<0?'#4bdcff56':'#ffce8a72')
      }
    }
  }

  const portalZ=opening?mix(10.6,4.95,Math.min(1,time/9.2)):12
  const portal=project([0,2.09,portalZ]), size=228/(portalZ+1.32)
  c.save();c.globalCompositeOperation='screen'
  const rays=sequence(9,i=>{
    const a=(i-4)*.105+time*.034
    return [[portal[0]-4,portal[1]-4],[portal[0]+233*Math.sin(a-.6),portal[1]-250*Math.cos(a-.6)],[portal[0]+238*Math.sin(a-.57),portal[1]-241*Math.cos(a-.57)]]
  })
  for(const ray of rays)path(c,ray,{fill:'#ffca8621'})
  glow(c,portal,size*(6.7+ignition*1.8),'#ff941e9a')
  glow(c,portal,size*3.4,'#ffc66aaf')
  glow(c,portal,size*1.3,'#fff8dafa')
  const [px,py]=portal
  c.save();c.translate(px,py);c.scale(1,.14);glow(c,[0,0],size*4.7,'#ffc875ab');c.restore()
  for(let i=0;i<5;i++){
    const z=2.3+((i*1.8-time*.9)%9+9)%9
    const color=i%2?'#ffbc5f':'#63efff'
    light(c,[floor(-2.22,z),floor(-1.25,z+.28),floor(1.25,z+.28),floor(2.22,z)],color,1.2,.28+ignition*.35)
  }
  for(let ring=0;ring<4;ring++){
    const r=.65+ring*.37
    const points=sequence(67,j=>{
      const a=TAU*j/66+time*.26+ring*.34
      return project([Math.cos(a)*r,2.09+Math.sin(a)*r,portalZ+(ring-.5)*.42])
    })
    light(c,points,ring%2===0?'#ffd28d':'#77eafa',1.35+ring*.13,.92)
  }
  c.restore()
  for(let i=0;i<105;i++){
    const z=.25+((seed(i+110)*21-travel)%21+21)%21
    const x=mix(-3.2,3.3,seed(i+270))+.13*Math.sin(i+time)
    const y=seed(i+397)*4.35
    const p=project([x,y,z]),r=(.62+seed(i)*1.65)/(1+z*.08)
    c.fillStyle=i%3?'#fff1b692':'#69e8ffab'
    c.fillRect(p[0],p[1],r,r)
    if(i%9===0)glow(c,p,r*7,i%3?'#ffb06c90':'#75edff90')
  }
  const shade=c.createLinearGradient(0,0,730,0)
  shade.addColorStop(0,'#070d18ee');shade.addColorStop(.46,'#090f1abb');shade.addColorStop(1,'#090f1a00')
  c.fillStyle=shade;c.fillRect(0,0,730,720)
  c.restore()
}
