import { clamp, evaluate, mix, palette, tone } from './math.mjs'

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
      const p=frame(state.model,0,state.world==='layers'?[0,2.47,0]:[0,1.05,0])
        .point(state.impact,state.model.functions[0](state.impact))
      screenPulse(this,p,state.shock)
    }
  }
}

function frame(model, layer, origin) {
  const [lo,hi]=model.range, center=(lo+hi)/2
  const stretch=5.8/(hi-lo)
  return {
    point:(x,y)=>add(origin,[(x-center)*stretch,y*model.scales[layer],0]),
    lo,hi,stretch,
  }
}

function graph(stage,state,options={}) {
  const {model,x,visibility=[true,false,false]}=state
  const {layer=0,origin=[0,0,0],reveal=1,multi=false,axes=true,force=false,tangent=true,labels=true}=options
  const {point,lo,hi,stretch}=frame(model,layer,origin)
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
      const d=mul(unit([stretch,model.scales[layer]*slope,0]),len)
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
  if(p<.81){
    for(let i=0;i<34;i++){
      const x=-5.3+8*random(i), y=.6+3.5*random(i+200), zz=-5+10*random(i+600)
      const screen=s.project([x+.16*Math.sin(time+i),y+.1*Math.cos(.7*time+i),zz])
      if(screen[2]>.5)s.haze(screen[0],screen[1],2.8*s.s,'#ffdfa961')
    }
  }
}

function fabric(s,state,split=false) {
  const {model,x,time=0,p=.5,orbit=0,tilt=0,zoom=1,shock=0}=state
  const math=evaluate(model,x),color=tone(math.second,model.turns.includes(x))
  const warm=shade('#173a63','#7c341c',.5+.5*Math.tanh(math.second/3))
  s.sky('#050811','#10182d',warm,.55,.61)
  s.aim([Math.sin((split?.34:.7)-p*.65+orbit)*8/zoom,(4.1+tilt*4)/zoom,(s.portrait?12.5:9.2)/zoom],[0,1,0])
  for(let i=0;i<58;i++){
    const xx=(random(i+100)+.45)*s.w*.70, yy=(random(i+22)+.45)*s.h*.53
    s.haze(xx,yy,s.s*(i%3+1),'#cee4ff58')
  }
  const height=(a,b)=>{
    const deformation=split ? Math.tanh((a-(x-2)*1.75)*1.25) : Math.tanh(math.second/3)
    return -.98 - deformation*2.1*Math.exp(-(a*a+b*b*.7)/15) +
      .2*Math.sin(Math.hypot(a,b)*2-time*4)*Math.exp(-Math.abs(a)*.14)
  }
  const n=22, gap=.62
  const grid=list(n+1,i=>list(n+1,j=>{
    const a=(i-n/2)*gap,b=(j-n/2)*gap
    return [a,height(a,b),b]
  }))
  const cells=[]
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const points=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]]
    const center=mul(points.reduce(add),.25)
    const cellColor=split?(center[0]<0?palette.blue:palette.orange):color
    const sheen=.11+.10*Math.cos((center[1]+1.65)*2.2)+.085*Math.cos(Math.hypot(center[0],center[2])*1.4-time*3)
    cells.push({points,center,fill:shade('#0b1424',cellColor,sheen),stroke:shade('#25324d',cellColor,sheen+.15),width:.66})
  }
  s.faces(cells)
  if(split){
    for(const side of [-1,1]){
      const a=side*.16
      s.beam(list(40,i=>[a,height(a,mix(-6.5,6.5,i/39))+.06,mix(-6.5,6.5,i/39)]),side<0?palette.blue:palette.orange,1.7)
    }
  }
  graph(s,state,{origin:[0,1.05,0],multi:!split,labels:true})
  if(state.interactive) overlayDerivatives(s,state,[0,1.05,0])
  if(split){
    const center=frame(model,0,[0,1.05,0]).point(2,model.functions[0](2))
    if(shock>0){
      const impact=shock+.13
      s.ctx.globalAlpha=clamp(1-shock/1.7)
      s.beam(list(75,i=>{
        const a=i/74*Math.PI*2,r=.13+impact*5.6
        const xx=Math.cos(a)*r,zz=Math.sin(a)*r
        return [xx,height(xx,zz)+.12,zz]
      }),palette.gold,3.8)
      const [sx,sy]=s.project(center)
      s.haze(sx,sy,(58+120*impact)*s.s,'#ffd78770')
      s.ctx.globalAlpha=1
    }
    const m=evaluate(model,x), ring=frame(model,0,[0,1.05,0]).point(x,m.y)
    const angle=m.angle
    s.path(list(65,i=>{
      const a=i/64*Math.PI*2, u=Math.cos(a)*.99,v=Math.sin(a)*.30
      return add(ring,[u*Math.cos(angle)-v*Math.sin(angle),u*Math.sin(angle)+v*Math.cos(angle),.41*Math.sin(a)])
    }),color,1.4)
  }
}

function gyroscope(s,state) {
  const {model,x,time=0,p=.5,orbit=0,zoom=1,tilt=0}=state
  const m=evaluate(model,x), color=tone(m.second,model.turns.includes(x))
  s.sky('#090d17','#25202a',shade('#11213a',color,.27),.53,.49)
  const angle=orbit+.24*Math.cos(p*3.14)
  const target=[0,1.05,0],radius=(s.portrait?9.2:7.7)/zoom
  s.aim([Math.sin(angle)*radius,2.22+tilt*4,Math.cos(angle)*radius],target)
  const faces=[]
  s.box(faces,[0,-1.8,-1],[17,.35,20],'#303a49')
  for(let i=0;i<7;i++){
    const z=-8+i*2.5
    for(const side of [-1,1]){
      s.box(faces,[side*5.7,1.8,z],[.42,7,.52],'#49525a','#202831')
      s.box(faces,[side*5.7,4.55,z],[1.16,.16,.38],'#dad2a8')
      s.box(faces,[side*5.7,-.8,z],[1.42,1.5,1.02],'#39414b')
    }
    s.box(faces,[0,4.96,z],[11.7,.28,.32],'#36404e')
    s.box(faces,[0,-1.60,z],[11.1,.027,.07],shade('#242a30',color,.36))
  }
  s.box(faces,[0,-1.45,-.5],[4.6,.45,2.7],'#596271','#828d9b')
  s.faces(faces)
  for(const a of [-1,1]){
    s.beam([[a*5.4,2.4,-3.5],[0,1.05,.10+Math.sin(time*1.8)*.7],[-a*5.4,.12,3]],shade('#172338',color,.64),.8)
    s.path([[a*5.4,2.4,-3.5],[0,.4-Math.sin(time)*.25,2],[0,1.98,2]],null,1,a===1?'#ff995516':'#55a9ff16')
  }
  const center=frame(model,0,target).point(x,m.y)
  for(let ring=0;ring<3;ring++){
    const ellipse=a=>{
      const u=Math.cos(a)*(1.12+ring*.245)
      const v=Math.sin(a)*(ring===1?1.32:.50+ring*.18)
      const z=Math.sin(a)*(ring===1?.26:1.03-ring*.20)
      const rotation=ring===2?-m.angle*.64:m.angle
      return add(center,[u*Math.cos(rotation)-v*Math.sin(rotation),u*Math.sin(rotation)+v*Math.cos(rotation),z*.8])
    }
    const points=list(97,i=>ellipse(i/96*Math.PI*2))
    s.path(points,'#101824',12-ring)
    s.path(points,shade('#65788b',color,.28+ring*.17),7-ring)
    s.path(points,'#a4afbd',1.5)
    for(let i=0;i<16;i++){
      const a=(i/16)*Math.PI*2
      s.path([ellipse(a),ellipse(a+.018)],i%4===0?color:'#b4bbc4',i%4===0?8:4)
    }
    s.dot(ellipse(0),color,4)
  }
  graph(s,state,{origin:target,multi:state.multi})
  if(state.interactive) overlayDerivatives(s,state,target)
}

function overlayDerivatives(s,state,origin) {
  for(const layer of [1,2]) graph(s,state,{layer,origin,axes:false,tangent:false,labels:false})
}

function layers(s,state) {
  const {x,time=0,p=.5,orbit=0,tilt=0,zoom=1,linked=true,three=true,compare=false,stageCount=3}=state
  s.sky('#0a1825','#101e29','#285477',.52,.46)
  const positions=three?[[0,2.47,0],[0,-.22,-1.12],[0,-2.8,-2.25]]:[[0,2.47,0],[0,-.22,0],[0,-2.8,0]]
  const rot=three?orbit+mix(-.47,.33,p):0
  const distance=(s.portrait?13:8.9)/zoom
  s.aim([Math.sin(rot)*distance,(three?1.2+tilt*6+Math.sin(p*Math.PI*2)*1.36:0),Math.cos(rot)*distance],[0,.24,-.95],s.portrait?.81:.71)
  for(let i=0;i<9;i++){
    const z=-3.85-i*1.25
    s.path([[-4.35,-4.8,z],[-4.35,4.8,z],[4.35,4.8,z],[4.35,-4.8,z]],'#4e78905b',1)
  }
  const positionsOfPoints=[]
  for(let i=0;i<stageCount;i++){
    if(!state.visibility[i])continue
    const [a,b,c]=positions[i],color=['#64bebf',palette.purple,'#74b1f2'][i]
    const limits=list(65,j=>state.model.functions[i](mix(...state.model.range,j/64))*state.model.scales[i])
    const low=Math.min(-1.04,...limits)-.16, high=Math.max(1.91,...limits)+.15
    const points=[[a-3.32,b+low,c],[a+3.32,b+low,c],[a+3.32,b+high,c],[a-3.32,b+high,c]]
    s.path(points,color,1.1,color+'1c')
    if(three)s.path([[a-3.32,b+low,c],[a+3.32,b+low,c],[a+3.32,b+low-.08,c-.19],[a-3.32,b+low-.08,c-.19]],color,.6,color+'39')
    for(let j=1;j<11;j++){
      const gx=mix(-3.32,3.32,j/11)
      s.path([[a+gx,b+low,c],[a+gx,b+high,c]],color+'36',.7)
    }
    s.label([a-2.65,b+1.48,c],['y = f(x)','y = f′(x)','y = f″(x)'][i],color,16)
    const reveal=state.trace?i===0?1:clamp((p-(i===1?.09:.24))*3.6):1
    const point=graph(s,state,{origin:positions[i],layer:i,reveal,axes:true,labels:!compare})
    if(point)positionsOfPoints.push(point)
  }
  if(linked&&positionsOfPoints.length>1){
    s.ctx.globalAlpha=.48
    s.beam(positionsOfPoints,'#ffe2a2',2.2)
    s.ctx.globalAlpha=1
    for(let i=1;i<positionsOfPoints.length;i++){
      const u=(time*.77+i*.42)%1
      s.dot(add(positionsOfPoints[i-1],mul(sub(positionsOfPoints[i],positionsOfPoints[i-1]),u)),'#ffe1a3',4.2)
    }
  }
}

function bridge(s,state) {
  const {model,p=.5,time=0}=state
  s.sky('#162d51','#e7b68b','#ffedb380',.76,.55)
  s.aim([mix(-6,2.9,p),mix(3.8,2.15,p),s.portrait?12.2:9.2],[0,.48,-1])
  const sun=s.project([16,5,-18]);s.haze(sun[0],sun[1],s.h*.38,'#ffe1a29e')
  for(let band=0;band<4;band++){
    const mountain=list(65,i=>{
      const xx=i*.64-20.5
      return [xx,-2.6+Math.abs(Math.sin(i*.43+band*3)*1.27+Math.cos(i*.76+band)*.84)+.42*Math.sin(i*.94),-21+band*3.5]
    })
    s.path([...mountain,[20,-7,-21+band*3.5],[-22,-7,-21+band*3.5]],null,1,['#9f9295','#7e859a','#526985','#344e6e'][band])
  }
  for(let i=0;i<50;i++){
    const [x,y,z]=s.project([random(i+824)*24-14+(time*.11)%2,-2.6+random(i+21)*.9,-16+random(i+521)*24])
    if(z>1)s.haze(x,y,Math.min(s.h*.33,s.focal/z*(1.1+Math.abs(random(i+59)))),'#ebd8d282')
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
  s.dot(add(point(state.x),[0,.15,.3]),'#ffffff',4)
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

const worlds={classroom,fabric,gyroscope,layers,inflection:(s,state)=>fabric(s,state,true),bridge,flat}
