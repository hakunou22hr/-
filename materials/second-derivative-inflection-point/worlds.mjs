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
    for(const face of faces)face.depth=dot(face.center,this.forward)
    faces.sort((a,b)=>b.depth-a.depth)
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
      const p=frame(state.model,0,state.world==='layers'?[0,2.49,-.35]:state.world==='gyroscope'?[0,.57,0]:[0,1.05,0])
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

function fabric(s,state) {
  const {model,x,time=0,p=.5,orbit=0,tilt=0,zoom=1}=state
  const second=model.functions[2](x), curvature=Math.tanh(second/2.15)
  const amount=Math.abs(curvature), sink=curvature>=0
  const primary=sink?[255,117,52]:[64,157,255]
  const highlight=sink?[255,213,172]:[156,224,255]
  const cold=[52,144,248]
  nebula(s,time,sink?'#c441276d':'#154cac88')
  const pan=mix(-.60,.49,p)+orbit
  const radius=(s.portrait?9.85:8.85)/zoom
  s.aim([Math.sin(pan)*radius,(3.9+tilt*4)/zoom,Math.cos(pan)*radius],[0,.38,-.53],.94)
  const ctx=s.ctx
  ctx.save()
  ctx.globalCompositeOperation='screen'
  for(let band=0;band<15;band++){
    const spread=band/14, width=1.1+spread*3.5
    const points=list(61,i=>{
      const u=i/60,a=mix(-9,10,u)
      const droop=Math.exp(-(a*a)*.14)*1.47
      return [a,1.2+Math.sin(u*5.2+spread*.59)*.74-droop+spread*.71,-3.8-width*.42+Math.cos(u*5+time*.21)*1.6]
    })
    ctx.globalAlpha=.11+Math.sin(spread*Math.PI)*.24
    s.path(points,band<6?'#62b5fc':sink?'#ff8c64':'#98caff',band%5===0?1.86:.72)
  }
  ctx.restore()
  const [glowX,glowY]=s.project([-2.3,1.57,-5.32])
  flare(s,glowX,glowY,.83+amount*.29,sink?'#ff7654':'#63b5fc')
  const height=(a,b)=>{
    const r=Math.hypot(a*.88,b)
    const wave=Math.sin(3.4*r-time*4+Math.atan2(b,a)*2)*.084
    const well=-4.05*Math.exp(-(r*r)*.37)
    const rim=.85*Math.exp(-((r-2.24)**2)*1.03)
    const peak=3.01*Math.exp(-r*r*.38)*(1+.19*Math.cos(a*3.7+b*.75)*Math.cos(b*2.6))
    return -1.17+amount*(sink?well+rim:peak)+wave
  }

  const segments=s.w<850&&state.interactive?28:42
  const gap=19.8/segments
  const grid=list(segments+1,i=>list(segments+1,j=>{
    const a=(i-segments/2)*gap,b=(j-segments/2)*gap
    const r=Math.hypot(a,b),bend=.59*Math.exp(-r*.29)*curvature
    const u=a*Math.cos(bend)-b*Math.sin(bend)
    const v=a*Math.sin(bend)+b*Math.cos(bend)
    return [u,height(u,v),v]
  }))
  const cells=[]
  const keyLight=unit([-.48,.7,-.41])
  for(let i=0;i<segments;i++)for(let j=0;j<segments;j++){
    const points=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]]
    const q=mul(points.reduce(add),.25)
    const r=Math.hypot(q[0]*.88,q[2]),az=Math.atan2(q[2],q[0])
    const normal=unit(cross(sub(points[3],points[0]),sub(points[1],points[0])))
    const facing=clamp(dot(normal,keyLight))
    const rim=Math.exp(-((r-2.17)**2)*3.6)*amount
    const streak=(.5+.5*Math.cos(az*10+r*4.23-time*.64))**5
    const wave=(.5+.5*Math.cos(r*3.8-time*5.2))**8
    const tint=az<.27||!sink?primary:primary.map((v,i)=>mix(v,cold[i],.48))
    const light=.032+.17*facing+rim*(.39+.23*streak)+wave*.13*Math.exp(-r*.15)
    const line=.17+rim*.70+wave*.24+facing*.11
    cells.push({points,center:q,fill:blendRGB([4,10,27],tint,light),
      stroke:blendRGB(tint,highlight,line),width:i%4===0||j%4===0?1.02:.54})
  }
  s.faces(cells)

  // Curved filaments sit on the deforming surface and climb its illuminated rim.
  ctx.save()
  ctx.globalCompositeOperation='screen'
  for(let band=0;band<16;band++){
    const inner=band/15
    const points=list(94,i=>{
      const u=i/93,a=mix(-.23,Math.PI*2.05,u)+time*.25+inner*.37
      const r=mix(.69,5.3,inner)+.45*Math.sin(a+inner*8)
      const v=Math.sin(a)*r,k=Math.cos(a)*r/.88
      return [k,height(k,v)+.055+inner*.15,v]
    })
    ctx.globalAlpha=(.07+amount*.56)*(band%4===0?1:.68)
    s.path(points,sink?(band<5?'#539af2':'#ffad71'):'#6bd4ff',band%4===0?1.85:.57)
  }
  ctx.restore()
  for(let i=0;i<16;i++){
    const a=i/16*tau+time*.29,r=2.15+.23*Math.sin(i*4+time)
    const xx=Math.cos(a)*r/.88,zz=Math.sin(a)*r
    const [px,py,z]=s.project([xx,height(xx,zz)+.09,zz])
    if(z>.15)s.haze(px,py,(13+18*random(i+81))*s.s*amount+1,sink?'#ff9761a0':'#55caffaa')
  }
  for(const [a,r,power] of [[-1.05,2.17,1.22],[2.63,2.28,.59],[.87,2.15,.68]]){
    const xx=Math.cos(a+pan*.21)*r/.88,zz=Math.sin(a+pan*.21)*r
    const [px,py,z]=s.project([xx,height(xx,zz)+.16,zz])
    if(z>.15)flare(s,px,py,power*amount,sink?'#ff9d60':'#58c6ff')
  }
  const [centerX,centerY]=s.project([0,height(0,0)+.13,0])
  flare(s,centerX,centerY,amount*(sink?.85:1.13),sink?'#4f99ff':'#8beaff')
  vignette(s,.63)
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

function controlDisplay(s,center,time,side) {
  const [x,y,z]=center, w=2.31,h=1.37
  const point=(u,v)=>[x+(u-.5)*w,y+(v-.5)*h,z+side*(u-.5)*.31]
  const panel=[point(0,0),point(1,0),point(1,1),point(0,1)]
  s.path(panel,'#43bbf1aa',1.85,glassFill(s,panel,'#2b81b6'))
  s.beam([point(.025,.94),point(.98,.94)],'#3dc2f5',1.3)
  for(let i=1;i<8;i++){
    const u=i/8
    s.path([point(u,.12),point(u,.86)],'#57c6ed31',.7)
    s.path([point(.05,u),point(.93,u)],'#57c6ed41',.7)
  }
  s.path(list(35,i=>{
    const u=.07+i/42
    return point(u,.48+Math.sin(i*.44+time)*.13+Math.cos(i*.14-time*.7)*.12)
  }),'#59cffa',1.3)
  for(let i=0;i<6;i++)s.path([point(.07+i*.09,.08),point(.11+i*.09,.08)],'#9de6ff',1.85)
}

function gimbal(s, center, angle, color, time) {
  const bands=[]
  const outer=[{r:.43,tilt:.10,spin:1,wide:.10,deep:.21,copper:false},
    {r:.82,tilt:-.34,spin:1,wide:.076,deep:.14,copper:true},
    {r:1.22,tilt:.48,spin:1,wide:.104,deep:.16,copper:false},
    {r:1.64,tilt:-.74,spin:1,wide:.132,deep:.21,copper:true},
    {r:2.03,tilt:.31,spin:-.64,wide:.119,deep:.17,copper:false},
    {r:2.33,tilt:.19,spin:.68,wide:.11,deep:.21,copper:true}]
  for(const [index,part] of outer.entries()){
    const spin=angle*part.spin
    const u=[Math.cos(spin),Math.sin(spin),0]
    const v=[-Math.sin(spin)*Math.cos(part.tilt),Math.cos(spin)*Math.cos(part.tilt),Math.sin(part.tilt)]
    const axis=unit(cross(u,v))
    const sample=(a,d,z)=>add(center,add(add(mul(u,Math.cos(a)*(part.r+d)),mul(v,Math.sin(a)*(part.r+d))),mul(axis,z)))
    const {wide:w,deep:d}=part
    const alloy=part.copper?[1,.74,.43]:[.68,.83,1]
    for(let i=0;i<80;i++){
      const a=i/80*tau,b=(i+1)/80*tau
      const ray=add(mul(u,Math.cos(a)),mul(v,Math.sin(a)))
      const cast=(.5+.5*Math.cos(a*2.7+spin*2+.9))**8
      const arc=(.5+.5*Math.cos(a*5.4+index*.81-time*.15))**14
      const exposure=.045+.51*cast+.22*arc
      for(const [j,k,jj,kk,normal] of [[w,-d,w,d,ray],[-w,d,w-.036,d,axis],[w-.036,d,w,d-.049,unit(add(axis,ray))],[-w,-d,w,-d,mul(axis,-1)]]){
        const points=[sample(a,j,k),sample(b,j,k),sample(b,jj,kk),sample(a,jj,kk)]
        bands.push({points,center:mul(points.reduce(add),.25),fill:brushedMetal(normal,alloy,exposure)})
      }
      if((i+index*3)%20<9){
        const edge=[sample(a,w-.029,d+.015),sample(b,w-.029,d+.015)]
        bands.push({points:edge,center:mul(edge.reduce(add),.5),stroke:part.copper?'#ffc079':'#a7ddff',width:1.35+cast*1.6})
      }
      if(i%10===index%3 && index>0){
        const a1=a-.021,a2=a+.027
        const points=[sample(a1,-w*.76,d+.02),sample(a2,-w*.76,d+.02),sample(a2,w*.76,d+.02),sample(a1,w*.76,d+.02)]
        bands.push({points,center:mul(points.reduce(add),.25),fill:part.copper?'#f5b86e':'#cae3eb',stroke:'#292c31',width:.74})
      }
    }
    if(index>0&&index<5)for(let i=0;i<8;i++){
      const a=i/8*tau+(index%2)*.29
      const length=.17+random(i+index*18)*.12
      const points=[sample(a-.075,-w,d*.38),sample(a+.075,-w,d*.38),
        sample(a+.033,-w-length,d*.38),sample(a-.033,-w-length,d*.38)]
      const m=mul(points.reduce(add),.25)
      bands.push({points,center:m,fill:brushedMetal(axis,alloy,.19+random(i+983)*.4),stroke:'#a9c8dd',width:.84})
      const edge=[sample(a-.047,-w-.04,d*.45),sample(a+.047,-w-.04,d*.45)]
      bands.push({points:edge,center:mul(edge.reduce(add),.5),stroke:i%2?color:'#ffc068',width:2.5})
    }
    if(index===0){
      const points=list(48,i=>sample(i/47*tau,-w*.96,d*.21))
      bands.push({points,center:mul(points.reduce(add),1/points.length),fill:'#071b29',stroke:'#2e92c5',width:1.6})
    }
  }
  s.faces(bands)
}

function gyroscope(s,state) {
  const {model,x,time=0,p=.5,orbit=0,zoom=1,tilt=0}=state
  const m=evaluate(model,x),color=tone(m.second,model.turns.includes(x))
  s.sky('#020809','#102c3c','#132c5f9b',.52,.32)
  const origin=[0,.57,0]
  const center=frame(model,0,origin).point(x,m.y)
  const yaw=orbit+mix(-.27,.21,p)
  const radius=(s.portrait?8.5:7.3)/zoom
  const track=center[0]*.32
  s.aim([Math.sin(yaw)*radius+track,2.55+tilt*4,Math.cos(yaw)*radius],[track,1.88,-.25],s.portrait?.83:1.04)
  const room=[]
  s.box(room,[0,-1.64,-2],[18,.27,21],'#101f29')
  s.box(room,[0,1.83,-8.1],[17,7.3,.36],'#101e28')
  for(let i=0;i<5;i++){
    const z=-7.6+i*2.53
    for(const side of [-1,1]){
      s.box(room,[side*5.25,1.8,z],[.44,6.8,.56],'#243b49','#0f1e2d')
      s.box(room,[side*5.1,-.76,z],[.80,1.23,.87],'#1d3243')
    }
    s.box(room,[0,4.71,z],[11.6,.36,.70],'#1d2935')
  }
  s.faces(room)
  for(let i=-8;i<=8;i++){
    s.path([[i*.67,-1.5,-8],[i*.67,-1.5,7]],'#76c7ed30',.7)
    s.path([[-6,-1.5,i*.81],[6,-1.5,i*.81]],'#76c7ed26',.75)
  }
  for(const side of [-1,1]){
    controlDisplay(s,[side*4.28,1.69,-2.96],time,side)
    controlDisplay(s,[side*3.95,2.42,-6.45],time*.74,-side)
    s.path([[side*4.1,4.47,-4.6],[side*5.30,-1.51,.4],[side*2.74,-1.51,2.1]],null,1,'#80dbff14')
    s.beam([[side*4.9,4.50,-6.6],[side*4.9,4.50,1.7]],'#a0edff',2.7)
    s.beam([[side*4.83,-1.47,-7.2],[side*4.83,-1.47,3.7]],'#168ce4',1.7)
    const [sx,sy]=s.project([side*4.15,2.87,-2.69])
    flare(s,sx,sy,.64,'#56d6ff')
  }
  const deck=[center[0]*.70,-1.29,-.83]
  const fixtures=[]
  cylinder(s,fixtures,deck,2.15,.34,'#253344')
  cylinder(s,fixtures,add(deck,[0,.21,0]),1.84,.13,'#456473')
  s.box(fixtures,[deck[0]-.90,-.78,-.81],[.45,.69,.69],'#455564','#121f2a')
  s.box(fixtures,[deck[0]+.90,-.78,-.81],[.45,.69,.69],'#455564','#121f2a')
  s.faces(fixtures)
  s.beam(list(84,i=>add(deck,[Math.cos(i/83*tau)*2.13,-.059,Math.sin(i/83*tau)*2.13])),'#f5a857',2)
  const [floorX,floorY]=s.project(add(deck,[0,-.12,.6]))
  s.ctx.save()
  s.ctx.translate(floorX,floorY);s.ctx.scale(1,.25)
  s.haze(0,0,196*s.s,'#ff782477')
  s.haze(0,0,95*s.s,m.second<0?'#55bdff79':'#ffa3559a')
  s.ctx.restore()
  gimbal(s,center,m.angle,color,time)
  for(const [a,power] of [[-.65,.58],[2.19,.77],[.28,.46]]){
    const [fx,fy]=s.project(add(center,[Math.cos(a+m.angle)*2.33,Math.sin(a+m.angle)*2.28,.42]))
    flare(s,fx,fy,power,'#ffb364')
  }
  vignette(s,.55)
  graph(s,state,{origin,multi:state.multi})
  if(state.interactive)overlayDerivatives(s,state,origin)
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

const worlds={fabric,gyroscope,layers,inflection,bridge,flat}
