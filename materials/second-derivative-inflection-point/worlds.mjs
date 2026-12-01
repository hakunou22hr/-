import { clamp, evaluate, mix, palette, tone } from './math.mjs'
import { blendRGB, brushedMetal, flare, glassFill, nebula, tau, vignette } from './lighting.mjs'

const add = (a,b) => a.map((v,i) => v+b[i])
const sub = (a,b) => a.map((v,i) => v-b[i])
const mul = (a,s) => a.map(v => v*s)
const dot = (a,b) => a.reduce((sum,v,i) => sum+v*b[i],0)
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x]
const unit = a => mul(a,1/Math.hypot(...a))
const list = (n, fn) => Array.from({length:n},(_,i)=>fn(i))
const random = i => {
  const value = Math.sin(i * 127.1 + 73.2) * 43758.5453
  return value - Math.floor(value)
}
const rgb = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
const shade = (a,b,u) => 'rgb('+rgb(a).map((v,i)=>Math.round(mix(v,rgb(b)[i],clamp(u)))).join(',')+')'

export class Stage {
  constructor(canvas) {
    this.canvas=canvas
    this.ctx=canvas.getContext('2d',{alpha:false})
  }
  aim(eye, target, focal=0.87) {
    this.eye=eye
    this.forward=unit(sub(target,eye))
    this.right=unit(cross(this.forward,[0,1,0]))
    this.up=cross(this.right,this.forward)
    this.focal=focal*Math.min(this.w,this.h)
  }
  project(point) {
    const d=sub(point,this.eye)
    const z=dot(d,this.forward)
    const scale=this.focal/Math.max(.12,z)
    return [this.w/2+dot(d,this.right)*scale,this.h/2-dot(d,this.up)*scale,z]
  }
  path(points, stroke, width=1, fill, glow=0) {
    let projected=points.map(p=>this.project(p))
    if(fill){
      projected=projected.flatMap((p,i)=>{
        const next=projected[(i+1)%projected.length]
        const output=p[2]>=.12?[p]:[]
        if((p[2]>=.12)!==(next[2]>=.12)){
          const u=(.12-p[2])/(next[2]-p[2])
          output.push(this.project(add(points[i],mul(sub(points[(i+1)%points.length],points[i]),u))))
        }
        return output
      })
    }
    if(projected.length<2) return
    const c=this.ctx
    c.beginPath()
    let pen=false
    for(const [x,y,z] of projected){
      if(z<.1199){pen=false;continue}
      if(pen)c.lineTo(x,y)
      else c.moveTo(x,y)
      pen=true
    }
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(stroke){
      c.strokeStyle=stroke;c.lineWidth=width*this.s
      if(glow){c.shadowColor=stroke;c.shadowBlur=glow*this.s}
      c.stroke();c.shadowBlur=0
    }
  }
  beam(points,color,width=2) {
    const c=this.ctx
    c.globalAlpha=.15;this.path(points,color,width*4)
    c.globalAlpha=.38;this.path(points,color,width*2)
    c.globalAlpha=1;this.path(points,color,width)
  }
  dot(point,color, size=5) {
    const [x,y,z]=this.project(point)
    if(z<.12)return
    const c=this.ctx, r=size*this.s
    const gradient=c.createRadialGradient(x,y,0,x,y,r*3)
    gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.28,color);gradient.addColorStop(1,'transparent')
    c.fillStyle=gradient;c.fillRect(x-r*3,y-r*3,r*6,r*6)
  }
  label(point, value, color='#edf6ff',size=17) {
    const [x,y,z]=this.project(point)
    if(z<.12)return
    const c=this.ctx
    c.font=`600 ${size*this.s}px "Noto Sans CJK JP", sans-serif`
    c.textAlign='center';c.strokeStyle='#0a101b';c.lineWidth=4*this.s
    c.strokeText(value,x,y);c.fillStyle=color;c.fillText(value,x,y)
  }
  sky(top,bottom,light,x=.5,y=.45,r=.72) {
    const c=this.ctx
    const g=c.createLinearGradient(0,0,0,this.h)
    g.addColorStop(0,top);g.addColorStop(1,bottom)
    c.fillStyle=g;c.fillRect(0,0,this.w,this.h)
    if(light)this.haze(this.w*x,this.h*y,Math.max(this.w,this.h)*r,light)
  }
  haze(x,y,r,color) {
    const c=this.ctx,g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,'transparent')
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  faces(faces) {
    faces.sort((a,b)=>dot(sub(b.center,a.center),this.forward))
    for(const face of faces)this.path(face.points,face.stroke,face.width,face.fill)
  }
  box(faces,[x,y,z],[w,h,d],color, edge) {
    const points=list(8,i=>[x+((i&1)-.5)*w,y+(((i>>1)&1)-.5)*h,z+(((i>>2)&1)-.5)*d])
    const sides=[[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3],[0,2,3,1],[4,5,7,6]]
    sides.forEach((indexes,i)=>{
      const corners=indexes.map(n=>points[n])
      faces.push({points:corners,center:mul(corners.reduce(add),.25),
        fill:shade(color,i===3?'#f0d9b7':'#061020',[.12,.24,.55,.21,.09,.31][i]),stroke:edge,width:.6})
    })
  }
  paint(state) {
    this.w=this.canvas.width;this.h=this.canvas.height
    this.s=Math.min(this.w,this.h)/720
    this.portrait=this.h>this.w
    this.ctx.lineJoin='round';this.ctx.lineCap='round'
    worlds[state.world](this,state)
    if(state.interactive && state.shock>0 && !['flat','inflection'].includes(state.world)) {
      const p=frame(state.model,0,state.world==='layers'?[0,2.49,-.35]:[0,1.05,0])
        .point(state.impact,state.model.functions[0](state.impact))
      screenPulse(this,p,state.shock)
    }
  }
}

function frame(model, layer, origin, tilt=0) {
  const [lo,hi]=model.range, center=(lo+hi)/2
  const stretch=5.8/(hi-lo)
  return {
    point:(x,y)=>add(origin,[(x-center)*stretch,y*model.scales[layer]*Math.cos(tilt),-y*model.scales[layer]*Math.sin(tilt)]),
    lo,hi,stretch,
  }
}

function graph(stage,state,options={}) {
  const {model,x,visibility=[true,false,false]}=state
  const {layer=0,origin=[0,0,0],reveal=1,multi=false,axes=true,force=false,tangent=true,labels=true,tilt=0}=options
  const {point,lo,hi}=frame(model,layer,origin,tilt)
  const evaluateY=model.functions[layer], y=evaluateY(x)
  const highlight=tone(model.functions[2](x),model.turns.includes(x))
  if(!force&&!visibility[layer])return null
  if(axes){
    const zero=clamp(0,lo,hi)
    const limits=list(50,i=>evaluateY(mix(lo,hi,i/49)))
    const min=Math.min(-.32,Math.min(...limits)*.88),max=Math.max(.38,Math.max(...limits)*.94)
    stage.path([point(lo,0),point(hi+.12,0)],'#8ca1b8',.85)
    stage.path([point(zero,min),point(zero,max)],'#8ca1b8',.85)
    if(labels)stage.label(point(hi+.22,0),'x','#bdd2e5',13)
    for(let tick=Math.ceil(lo);tick<=Math.floor(hi);tick++){
      stage.path([point(tick,-.08/model.scales[layer]),point(tick,.08/model.scales[layer])],'#94a9bd',1)
      if(labels)stage.label(point(tick,-.27/model.scales[layer]),String(tick),'#bdcce0',13)
    }
  }
  const divisions=[lo,...model.roots.filter(root=>root>lo&&root<hi),hi]
  const end=mix(lo,hi,reveal)
  for(let i=0;i<divisions.length-1;i++){
    const a=divisions[i],b=Math.min(end,divisions[i+1])
    if(b<=a)break
    const color=layer===1?palette.purple:tone(model.functions[2]((a+b)/2))
    stage.beam(list(45,j=>{
      const t=mix(a,b,j/44)
      return point(t,evaluateY(t))
    }),color,layer===0?3.2:2.5)
  }
  if(tangent && layer<2){
    const tangentAt=(u,color,len)=>{
      const center=point(u,evaluateY(u))
      const slope=model.functions[layer+1](u)
      const d=mul(unit(sub(point(u+1,evaluateY(u)+slope),center)),len)
      stage.beam([sub(center,d),add(center,d)],color,1.5)
    }
    if(multi) for(const offset of [-.60,-.30,.30,.60]){
      const sample=clamp(x+offset,lo,hi)
      tangentAt(sample,'#818288',.30)
    }
    tangentAt(x,'#fff0cf',.79)
  }
  if(x<=end+.00001)stage.dot(point(x,y),highlight,5)
  return point(x,y)
}

function classroom(s,{p=0,time=0}) {
  const z=mix(10.3,-6.68,p)
  s.aim([mix(.9,0,p),mix(2.5,2.43,p),z],[mix(-.6,0,p),2.43,-7.1],1.04)
  s.sky('#32241c','#85604a','#e1b99733')
  const objects=[]
  s.box(objects,[0,-.14,1],[12,.25,18],'#715342')
  s.box(objects,[0,5,1],[12,.14,18],'#97816b')
  s.box(objects,[0,2.5,-7],[12,5,.24],'#b5a68b')
  s.box(objects,[5.9,2.5,1],[.2,5,18],'#7f6e62')
  s.box(objects,[-5.95,.65,1],[.15,1.3,18],'#876b53')
  for(let i=0;i<5;i++){
    const zz=-5.65+i*3.35
    s.box(objects,[-5.98,2.9,zz],[.1,2.95,3.28],'#fcdfaa')
    s.box(objects,[-5.89,2.89,zz],[.12,.09,3.3],'#8c7b66')
    s.box(objects,[-5.89,2.9,zz],[.12,3.1,.07],'#695e58')
    s.box(objects,[-5.87,1.44,zz],[.23,.12,3.27],'#8a735c')
  }
  s.box(objects,[0,2.5,-6.79],[7.15,3.3,.18],'#71513e')
  s.box(objects,[0,2.53,-6.68],[6.94,3.07,.055],'#213e36')
  s.box(objects,[0,.98,-6.55],[7.07,.09,.28],'#a29172')
  for(let row=0;row<5;row++)for(let column=0;column<4;column++){
    const x=(column-1.5)*1.55+(column<2?-.32:.32),zz=-3.65+row*2.55
    s.box(objects,[x,.93,zz],[1.14,.12,.66],'#c38e61','#533421')
    for(const dx of [-.48,.48])for(const dz of [-.22,.22]){
      s.box(objects,[x+dx,.46,zz+dz],[.045,.89,.045],'#49464a')
    }
    s.box(objects,[x,.52,zz+.81],[.64,.09,.62],'#9b6344')
    s.box(objects,[x,.83,zz+1.07],[.64,.39,.09],'#a77551')
    for(const dx of [-.24,.24])s.box(objects,[x+dx,.34,zz+.86],[.05,.68,.30],'#48454b')
  }
  s.faces(objects.splice(0, 30))
  for(let i=-42;i<=42;i++){
    const x=i*.139
    s.path([[x,.004,-6.93],[x,.004,10]],i%4===0?'#281d205e':'#40312c39',.62)
    for(let j=0;j<5;j++){
      const z=j*3.45-7+(i%4)*.78
      s.path([[x,.007,z],[x+.138,.007,z]],'#33282561',.53)
    }
  }
  for(let i=0;i<5;i++){
    const gz=-5.6+i*3.35
    s.path([[-5.8,4.35,gz-.9],[-5.8,1.52,gz+.94],[1.6,.024,gz+3.2],[2.4,.024,gz+1.58]],null,1,'#fff0c615')
  }
  for(let i=0;i<5;i++){
    const zz=-5.6+i*3.35
    s.path([[-5.8,.025,zz-1],[-5.8,.025,zz+1],[2.5,.025,zz+3],[2.5,.025,zz+1.9]],null,1,'#ffd69a1c')
  }
  s.faces(objects)
  const points=list(70,i=>{
    const xx=mix(-1.7,1.7,i/69)
    return [xx,2.49+.31*(xx**3-1.75*xx),-6.636+Math.max(0,p-.74)*(i/69)*3.8]
  })
  s.ctx.globalAlpha=mix(.36,1,p)
  s.beam(points,shade('#cfdbce','#a1f9df',p),1.9+2*p)
  s.path([[-2.22,2.5,-6.63],[2.22,2.5,-6.63+p*.17]],'#c1d4c7',1)
  s.path([[0,1.32,-6.63],[0,3.63,-6.63+p*.4]],'#c1d4c7',1)
  s.ctx.globalAlpha=1
  vignette(s,.55)
  if(p>.75){
    const [fx,fy]=s.project([0,2.48,-6.63])
    flare(s,fx,fy,(p-.75)*4.6,'#77e3d8')
  }
  if(p<.81){
    for(let i=0;i<34;i++){
      const x=-5.3+8*random(i), y=.6+3.5*random(i+200), zz=-5+10*random(i+600)
      const screen=s.project([x+.16*Math.sin(time+i),y+.1*Math.cos(.7*time+i),zz])
      if(screen[2]>.5)s.haze(screen[0],screen[1],2.8*s.s,'#ffdfa961')
    }
  }
}

function fabric(s,state) {
  const {model,x,time=0,p=.5,orbit=0,tilt=0,zoom=1}=state
  const curvature=Math.tanh(model.functions[2](x)/2.7)
  const color=tone(model.functions[2](x),x===2)
  const positive=curvature>=0
  nebula(s,time,positive?'#aa461943':'#1154af62')
  const radius=(s.portrait?11.2:8.8)/zoom
  const pan=-.62+p*.91+orbit
  s.aim([Math.sin(pan)*radius,(4.85+tilt*4)/zoom,Math.cos(pan)*radius],[0,.90,0],.91)
  const height=(a,b)=>{
    const r=Math.hypot(a*.66,b*.63)
    const summit=Math.exp(-r*r*.46)*(3.34+.63*Math.sin(a*5+1)*Math.cos(b*3))
    const bowl=5.4*Math.exp(-r*r*.40)
    const ridges=.43*Math.exp(-r*.33)*Math.sin((a+b*.66)*3.3)*Math.cos(b*3.1)
    return -1.35+(positive?-bowl:summit+ridges)*Math.abs(curvature)
      +.17*Math.sin(r*2.25-time*3.3)*Math.exp(-r*.09)
  }
  const n=state.interactive&&s.w<850?25:35, gap=16.8/n
  const grid=list(n+1,i=>list(n+1,j=>{
    let a=(i-n/2)*gap,b=(j-n/2)*gap
    const r=Math.hypot(a,b)
    const bend=.39*Math.exp(-r*.37)*curvature
    a+=b*bend;b-=a*bend
    return [a,height(a,b),b]
  }))
  const cells=[]
  const tint=positive?[248,141,69]:[59,182,246]
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const points=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]]
    const q=points[0]
    const r=Math.hypot(q[0],q[2])
    const normal=unit(cross(sub(points[3],q),sub(points[1],q)))
    const facing=clamp(dot(normal,[-.4,.67,.45]),0,1)
    const wave=(.5+.5*Math.cos(r*2.16-time*4.1))**10
    const glow=Math.exp(-r*.14)
    const material=.025+.18*facing+.35*wave*glow+.11*glow
    cells.push({points,center:mul(points.reduce(add),.25),
      fill:blendRGB([3,8,19],tint,material),
      stroke:blendRGB([37,70,104],tint,.28+.81*wave*glow+.28*glow),width:i%5===0||j%5===0?1.16:.75})
  }
  s.faces(cells)
  const crest=[0,height(0,0)+.08,0], [cx,cy]=s.project(crest)
  if(positive)flare(s,cx,cy,.91+curvature*1.04,'#ffad58')
  else {
    const r=3.07+Math.sin(time*2)*.13
    s.beam(list(82,i=>{const a=i/81*tau;return [Math.cos(a)*r,-1.08,Math.sin(a)*r]}),'#50caff',1.65)
    flare(s,cx,cy,.56+Math.abs(curvature)*.4,'#66dafb')
  }
  vignette(s,.72)
  graph(s,state,{origin:[0,1.05,0],multi:true,labels:true})
  if(state.interactive)overlayDerivatives(s,state,[0,1.05,0])
}

function inflection(s,state) {
  const {model,x,time=0,p=.5,orbit=0,tilt=0,zoom=1,shock=0}=state
  const m=evaluate(model,x), warmth=clamp(.5+m.second*.33)
  const origin=[0,.6,0], scale=(s.portrait?11.3:9.2)/zoom
  const yaw=mix(-.44,.48,p)+orbit
  nebula(s,time,m.second<0?'#0644bd69':'#bc3b2067')
  s.aim([Math.sin(yaw)*scale,(2.55+tilt*3.8)/zoom,Math.cos(yaw)*scale],[0,1.08,-.55],.88)
  const pt=frame(model,0,origin).point(2,model.functions[0](2))
  const portal=add(pt,[0,0,-3.54])
  const event=shock>0?Math.exp(-shock*1.18):0
  const c=s.ctx
  c.save()
  c.globalCompositeOperation='screen'
  const [cx,cy]=s.project(portal)
  s.haze(cx,cy,264*s.s,'#195afb68')
  s.haze(cx,cy,193*s.s,'#ef590351')
  for(let i=0;i<31;i++){
    const offset=i/30
    const advance=(m.angle*.56+time*.13)+offset*.83
    const lane=list(72,j=>{
      const u=j/71, a=u*tau*1.16+advance, r=mix(.37,6.45,u*u)+offset*.84
      return add(portal,[Math.cos(a)*r,Math.sin(a)*r*(.72+offset*.2),-u*3+Math.sin(a)*offset*.74])
    })
    const hot=i<15?warmth:1-warmth
    c.globalAlpha=.22+hot*.49+event*.2
    s.path(lane,i<15?'#ff9c3e':'#60bfff',i%7===0?2.45:.69)
  }
  c.restore()
  for(const side of [-1,1]){
    for(let lane=0;lane<16;lane++){
      const weight=lane/15
      const ribbon=list(57,j=>{
        const t=j/56, ax=side*(t*9.1+.19)
        return [ax,-.9+.25*Math.sin(t*5+weight*3)+side*.59*t*t+(weight-.5)*1.05, -2.5+weight*6.4+t*2]
      })
      c.globalAlpha=.26+.27*(1-weight)
      s.path(ribbon,side===1?'#ff9948':'#498fff',lane%5===0?1.45:.66)
    }
  }
  c.globalAlpha=1
  if(event){
    for(let i=0;i<3;i++){
      const radius=.6+shock*(4.5+i*.9)+i*.43
      c.globalAlpha=event*(1-i*.24)
      s.path(list(89,j=>{const a=j/88*tau;return add(portal,[Math.cos(a)*radius,Math.sin(a)*radius*.75,Math.sin(a)*.6+i*.23])}),
        '#ffe7a1',3-i*.57)
    }
  }
  c.globalAlpha=1
  if(event){
    for(let i=0;i<35;i++){
      const a=random(i+293)*tau,r=(.65+random(i+184)*4.8)*(shock+.19)
      const v=[Math.cos(a),Math.sin(a)*.83,Math.sin(a*.4)*.35]
      c.globalAlpha=event*(.29+.44*random(i+145))
      s.path([add(portal,mul(v,r)),add(portal,mul(v,r+.14+.58*shock))],i%3===0?'#fff0b3':'#ff9c51',i%5===0?1.6:.65)
    }
  }
  c.globalAlpha=1
  flare(s,cx,cy,.83+event*2.05,'#ff9b44')
  vignette(s,.66)
  graph(s,state,{origin,labels:true})
  if(state.interactive)overlayDerivatives(s,state,origin)
  const center=frame(model,0,origin).point(x,m.y)
  const ring=list(75,j=>{
    const a=j/74*tau,u=Math.cos(a)*1.02,v=Math.sin(a)*.52
    return add(center,[u*Math.cos(m.angle)-v*Math.sin(m.angle),u*Math.sin(m.angle)+v*Math.cos(m.angle),Math.sin(a)*.47])
  })
  s.beam(ring,tone(m.second,x===2),1.1)
}

function cylinder(s,faces,center,radius,depth,color) {
  const rim=(a,h)=>add(center,[Math.cos(a)*radius,h,Math.sin(a)*radius])
  const top=list(49,i=>rim(i/48*tau,depth/2))
  faces.push({points:top,center:add(center,[0,depth/2,0]),fill:color})
  for(let i=0;i<48;i++){
    const a=i/48*tau,b=(i+1)/48*tau
    const points=[rim(a,-depth/2),rim(b,-depth/2),rim(b,depth/2),rim(a,depth/2)]
    faces.push({points,center:mul(points.reduce(add),.25),
      fill:brushedMetal([Math.cos(a),0,Math.sin(a)],[.66,.73,.79],.03)})
  }
}

function gyroscope(s,state) {
  const {model,x,time=0,p=.5,orbit=0,zoom=1,tilt=0}=state
  const m=evaluate(model,x), color=tone(m.second,model.turns.includes(x))
  s.sky('#02070a','#12252e','#1d546048',.54,.32)
  const yaw=orbit+.24*Math.cos(p*Math.PI)
  const target=[0,1.05,0],radius=(s.portrait?9.35:8.1)/zoom
  s.aim([Math.sin(yaw)*radius,2.42+tilt*4,Math.cos(yaw)*radius],target)
  const faces=[]
  s.box(faces,[0,-1.83,-1],[18,.32,21],'#121b21')
  s.box(faces,[0,1.4,-9.7],[18,7.1,.4],'#0b1b25')
  for(let i=0;i<6;i++){
    const z=-8.6+i*2.8
    for(const side of [-1,1]){
      s.box(faces,[side*5.15,1.4,z],[.38,6.6,.52],'#26343d','#121c23')
      s.box(faces,[side*5.31,-1,z],[.84,1,.8],'#35404a')
      s.box(faces,[side*4.88,2.9,z],[.06,1.33,.24],'#786030')
    }
    s.box(faces,[0,4.25,z],[10.6,.26,.56],'#18212b')
    s.box(faces,[0,4.08,z],[i===2?4.7:2.2,.09,.12],'#d9dcd0')
  }
  s.faces(faces)
  for(let i=-7;i<=7;i++){
    s.path([[i*.68,-1.65,-9],[i*.68,-1.65,9]],'#91bcc31c',.85)
    s.path([[-6,-1.65,i*.85],[6,-1.65,i*.85]],'#91bcc322',.85)
  }
  for(const side of [-1,1]){
    s.path([[side*4.62,-1.61,-7.7],[side*5.11,-1.61,5],[side*4.33,-1.61,5]],null,1,'#ffc55528')
    s.beam([[side*4.8,-1.57,-7],[side*4.8,-1.57,5]],'#e6aa47',1.5)
    s.beam([[side*5.04,-.4,-3.1],[side*5.04,.33,-3.1],[side*5.04,3.03,-3.1],[side*4.6,3.7,-3.1]],'#ffc150',2.3)
    s.path([[side*4.8,4.07,-2.8],[side*1.1,-1.61,1.6],[side*4.7,-1.61,3.2]],null,1,'#f9d77811')
  }
  const center=frame(model,0,target).point(x,m.y)
  const foot=[center[0]*.72,-1.43,-.37]
  const support=[]
  cylinder(s,support,foot,1.92,.33,'#26313b')
  cylinder(s,support,add(foot,[0,.20,0]),1.65,.17,'#303f48')
  s.box(support,[foot[0],-1.0,-.73],[.70,.68,.66],'#354550')
  s.faces(support)
  for(const h of [-.13,.11]){
    s.beam(list(72,i=>add(foot,[Math.cos(i/71*tau)*1.87,h,Math.sin(i/71*tau)*1.87])),'#eab65a',2.35)
  }
  const bands=[], highlights=[]
  for(let ring=0;ring<4;ring++){
    const spin=m.angle*(ring===3?-.61:1)
    const twist=[.22,1.12,-.91,.62][ring]
    const r=[1.11,1.42,1.73,2.04][ring]
    const u=[Math.cos(spin),Math.sin(spin),0]
    const v=[-Math.sin(spin)*Math.cos(twist),Math.cos(spin)*Math.cos(twist),Math.sin(twist)]
    const axis=unit(cross(u,v))
    const sample=(a,d,z)=>add(center,add(add(mul(u,Math.cos(a)*(r+d)),mul(v,Math.sin(a)*(r+d))),mul(axis,z)))
    const width=ring===0?.072:.09
    const finish=ring%2?[.95,.77,.44]:[.73,.82,.88]
    for(let i=0;i<76;i++){
      const a=i/76*tau,b=(i+1)/76*tau
      const n=unit(add(mul(u,Math.cos(a)),mul(v,Math.sin(a))))
      for(const [d,z,dd,zz,normal] of [[width,-.091,width,.091,n],[-width,.091,width,.091,axis],[-width,-.091,width,-.091,mul(axis,-1)]]){
        const points=[sample(a,d,z),sample(b,d,z),sample(b,dd,zz),sample(a,dd,zz)]
        const seam=i%12===0
        bands.push({points,center:mul(points.reduce(add),.25),fill:brushedMetal(normal,finish,seam?.09:.014)})
      }
      if(i%19===0||((i+ring*5)%38)<11){
        const points=[sample(a,width+.007,.071),sample(b,width+.007,.071)]
        highlights.push({points,center:mul(points.reduce(add),.5),stroke:i%19===0?color:'#fff0b4',width:i%19===0?3.1:1.4})
      }
    }
  }
  const ground=add(foot,[0,-.215,.05])
  for(let i=0;i<6;i++){
    const r=2.07+i*.19
    s.path(list(68,j=>add(ground,[Math.cos(j/67*tau)*r,0,Math.sin(j/67*tau)*r])),
      i%2===0?'#ffc6584a':'#ffb84a30',2.7-i*.27)
  }
  const [rx,ry]=s.project(ground)
  s.ctx.save()
  s.ctx.translate(rx,ry)
  s.ctx.scale(1,.22)
  s.haze(0,0,172*s.s,'#ffc04354')
  s.haze(0,0,76*s.s,m.second<0?'#5cbcf65a':'#ffc45c66')
  s.ctx.restore()
  s.faces([...bands,...highlights])
  const [sx,sy]=s.project([foot[0],-1.45,.81])
  flare(s,sx,sy,.49,'#ffb853')
  vignette(s,.7)
  graph(s,state,{origin:target,multi:state.multi})
  if(state.interactive)overlayDerivatives(s,state,target)
}

function overlayDerivatives(s,state,origin) {
  for(const layer of [1,2]) graph(s,state,{layer,origin,axes:false,tangent:false,labels:false})
}

function layers(s,state) {
  const {x,time=0,p=.5,orbit=0,tilt=0,zoom=1,linked=true,three=true,compare=false,stageCount=3}=state
  s.sky('#070b13','#241b26','#92624461',.52,.36)
  const positions=three?[[0,2.49,-.35],[0,-.16,-1.08],[0,-2.7,-1.81]]:[[0,2.47,0],[0,-.22,0],[0,-2.8,0]]
  const rot=three?orbit+mix(-.52,.36,p):0
  const distance=(s.portrait?12.6:8.8)/zoom
  const inclination=three?.52:0
  s.aim([Math.sin(rot)*distance,three?1.7+tilt*6+Math.sin(p*Math.PI*2)*1.17:0,Math.cos(rot)*distance],[0,.24,-.95],s.portrait?.84:.70)
  if(three){
    for(let i=0;i<9;i++){
      const z=-4.45-i*1.22
      const path=[[-5.6,-4.1,z],[-5.6,4.8,z],[-4.15,6.2,z],[4.15,6.2,z],[5.6,4.8,z],[5.6,-4.1,z]]
      s.path(path,'#946e503c',1.2)
      for(const side of [-1,1]){
        s.path([[side*4.94,-4.1,z],[side*4.94,4.55,z]],'#c2966435',3)
        s.path([[side*5.13,-4.1,z],[side*5.13,4.55,z]],'#ffce8140',.8)
      }
    }
    for(let i=-7;i<=7;i++){
      s.path([[i*1.2,-4.27,-15],[i*1.2,-4.27,5]],'#cb936226',.7)
      s.path([[-8,-4.27,i*1.4-5],[8,-4.27,i*1.4-5]],'#cb936220',.7)
    }
    for(let i=0;i<50;i++){
      const v=(random(i+79)+time*.12)%1
      const pt=s.project([(random(i+114)-.5)*11,v*9-4.5,-1-random(i+307)*11])
      if(pt[2]>.5)s.haze(pt[0],pt[1],(i%6===0?5:2.3)*s.s,'#ffe8af70')
    }
  }
  const markers=[]
  for(let i=0;i<stageCount;i++){
    if(!state.visibility[i])continue
    const origin=positions[i], tint=['#ffc87a','#ddaaff','#8abfff'][i]
    const plane=(a,b,d=0)=>add(origin,[a,b*Math.cos(inclination),-b*Math.sin(inclination)+d])
    const limits=list(60,j=>state.model.functions[i](mix(...state.model.range,j/59))*state.model.scales[i])
    const low=Math.min(-1.06,...limits)-.14,high=Math.max(1.82,...limits)+.15
    const r=3.5
    const bounds=[plane(-r,low),plane(r,low),plane(r,high),plane(-r,high)]
    if(three){
      for(const side of [-1,1]){
        const shelf=[plane(side*r,low),plane(side*r,high),plane(side*r,high,-1.14),plane(side*r,low,-1.14)]
        s.path(shelf,tint+'66',.9,glassFill(s,shelf,tint))
      }
      const back=[plane(-r,high),plane(r,high),plane(r,high,-1.14),plane(-r,high,-1.14)]
      s.path(back,tint+'84',.9,tint+'18')
      s.path([plane(-r,low),plane(r,low),plane(r,low-.12,-.13),plane(-r,low-.12,-.13)],tint+'53',.7,tint+'37')
    }
    s.path(bounds,tint+'c2',1.32,glassFill(s,bounds,tint))
    s.beam([plane(-r,low),plane(r,low)],tint,1.27)
    for(let j=1;j<14;j++){
      const u=mix(-r,r,j/14)
      s.path([plane(u,low),plane(u,high)],tint+'31',.54)
      if(j<10){
        const v=mix(low,high,j/10)
        s.path([plane(-r,v),plane(r,v)],tint+'29',.53)
      }
    }
    s.label(plane(-2.77,high-.34),['y = f(x)','y = f′(x)','y = f″(x)'][i],tint,17)
    const reveal=state.trace?i===0?1:clamp((p-(i===1?.09:.24))*3.6):1
    const marker=graph(s,state,{origin,layer:i,reveal,axes:true,labels:!compare,tilt:inclination})
    if(marker)markers.push(marker)
  }
  if(linked&&markers.length>1){
    s.beam(markers,'#ffcd82',2.9)
    s.path(markers,'#fff4df',1.25)
    for(let i=0;i<markers.length;i++){
      const [px,py]=s.project(markers[i])
      flare(s,px,py,.43,'#ffd583')
      if(i){
        const u=(time*.77+i*.42)%1
        s.dot(add(markers[i-1],mul(sub(markers[i],markers[i-1]),u)),'#ffe1a3',4.6)
      }
    }
  }
  vignette(s,.43)
}

function bridge(s,state) {
  const {model,p=.5,time=0}=state
  s.sky('#071227','#e7ab7a','#ffe2a395',.76,.47)
  s.aim([mix(-6,2.9,p),mix(3.8,2.15,p),s.portrait?12.2:9.2],[0,.48,-1])
  const sun=s.project([13,4.2,-18]);s.haze(sun[0],sun[1],s.h*.38,'#ffe1a29e')
  flare(s,sun[0],sun[1],1.22,'#ffd381')
  for(let band=0;band<4;band++){
    const mountain=list(65,i=>{
      const xx=i*.64-20.5
      return [xx,-2.6+Math.abs(Math.sin(i*.43+band*3)*1.27+Math.cos(i*.76+band)*.84)+.42*Math.sin(i*.94),-21+band*3.5]
    })
    const base=['#9d8190','#726982','#435877','#2c435f'][band]
    const z=-21+band*3.5
    s.path([...mountain,[20,-7,z],[-22,-7,z]],null,1,base)
    for(let i=1;i<mountain.length-1;i++){
      const [a,h]=mountain[i]
      const end=[a+.7+1.2*random(i+band*260),-5.5,z]
      s.path([mountain[i],mountain[i+1],end],null,1,shade(base,i%3===0?'#ffe7c9':'#070d20',.15+.27*random(i+65)))
      if(h>-.72)s.path([mountain[i-1],mountain[i],[a+.58,h-.44,z]],null,1,'#f9ddd85a')
    }
  }
  for(let i=0;i<89;i++){
    const [x,y,z]=s.project([random(i+824)*24-14+(time*.11)%2,-2.6+random(i+21)*.9,-16+random(i+521)*24])
    if(z>1)s.haze(x,y,Math.min(s.h*.33,s.focal/z*(1.1+Math.abs(random(i+59)))),i%4===0?'#fbe2d960':'#d3d6e24b')
  }
  const faces=[]
  for(let i=0;i<14;i++){
    const h=.5+Math.abs(random(i+421))*1.7, xx=(i-6.5)*1.2
    s.box(faces,[xx,-1.65+h/2,-10+.4*Math.sin(i)],[.44,h,.62],'#56657a','#adb7bb')
    s.box(faces,[xx,-1.65+h,-10+.4*Math.sin(i)],[.53,.11,.7],'#baa69a')
  }
  const origin=[0,.04,0], f=frame(model,0,origin)
  const point=x=>f.point(x,model.functions[0](x))
  for(let i=0;i<21;i++){
    const x=mix(f.lo,f.hi,i/20),[xx,y]=point(x)
    s.box(faces,[xx,(y-2.7)/2,-.19],[.063,y+2.7,.57],'#788894')
    s.box(faces,[xx,y-.15,-.19],[.15,.13,.65],shade('#444f60',tone(model.functions[2](x)),.31))
  }
  for(let i=0;i<79;i++){
    const a=point(mix(f.lo,f.hi,i/79)), b=point(mix(f.lo,f.hi,(i+1)/79))
    const points=[add(a,[0,-.05,.18]),add(b,[0,-.05,.18]),add(b,[0,-.05,-.54]),add(a,[0,-.05,-.54])]
    faces.push({points,center:mul(points.reduce(add),.25),fill:i<39?'#425e77':'#936951',stroke:'#efe0cc',width:.3})
  }
  s.faces(faces)
  for(const offset of [.18,-.54]){
    for(const [a,b,c] of [[f.lo,2,palette.blue],[2,f.hi,palette.orange]]){
      s.beam(list(69,i=>add(point(mix(a,b,i/68)),[0,.13,offset])),c,2.4)
    }
  }
  for(const [x,color,label] of [[1,palette.purple,'極大点'],[2,palette.gold,'変曲点'],[3,palette.cyan,'極小点']]){
    const pt=point(x), m=evaluate(model,x)
    const direction=mul(unit([f.stretch,m.slope*model.scales[0],0]),.59)
    s.beam([sub(pt,direction),add(pt,direction)],'#fff2de',1.6)
    s.dot(pt,color,7)
    s.label(add(pt,[0,.39,.23]),label,color,18)
  }
  const [px,py]=s.project(point(2))
  flare(s,px,py,.62,'#ffe090')
  s.dot(add(point(state.x),[0,.15,.3]),'#ffffff',4)
  vignette(s,.55)
}

function flat(s,state) {
  const {model,x,zoom=1}=state
  const color=tone(model.functions[2](x),model.turns.includes(x))
  s.sky('#07101a','#132331',color+'33')
  s.aim([0,0,(s.portrait?8.2:6.5)/zoom],[0,0,0],.93)
  for(let i=-6;i<=6;i++){
    s.path([[i*.5,-3,0],[i*.5,3,0]],'#7191ab28',1)
    s.path([[-3,i*.5,0],[3,i*.5,0]],'#7191ab28',1)
  }
  for(let i=2;i>=0;i--)if(state.visibility[i])graph(s,state,{layer:i,labels:i===0,tangent:i===0})
  if(state.shock>0){
    const root=state.impact
    screenPulse(s,frame(model,0,[0,0,0]).point(root,model.functions[0](root)),state.shock)
  }
}

function screenPulse(s,point,age) {
  const [x,y]=s.project(point),c=s.ctx
  c.globalAlpha=clamp(1-age/1.1)
  s.haze(x,y,(90+age*190)*s.s,'#ffe0869f')
  c.strokeStyle=palette.gold;c.lineWidth=2*s.s;c.beginPath()
  c.arc(x,y,(26+age*150)*s.s,0,2*Math.PI);c.stroke()
  c.globalAlpha=1
}

const worlds={classroom,fabric,gyroscope,layers,inflection,bridge,flat}
