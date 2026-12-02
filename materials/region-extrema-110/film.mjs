import { writeDoubleBars } from './inequalities.mjs'
import { drawCorridor } from './corridor.mjs'
import { bounds, clip, conditions, H, maxR, minR, vertices, circleMilestones, circleEdgePoints, mix, smooth } from './math.mjs'

const gold='#ffdc8a', cyan='#65ecde', ink='#eef6f7', muted='#a4b5c4'
const tau=2*Math.PI
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const rand=i=>{const x=Math.sin(i*417.231+12.4)*43758.5453;return x-Math.floor(x)}
const labels=['A (2, 1)','B (0, 2)','C (3/2, 3)']
const base=[0,0]

function line(c,points,color,width=1,fill=null) {
  c.beginPath()
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(color){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
}
function beam(c,points,color,width=2) {
  c.save();c.shadowColor=color;c.shadowBlur=14;c.globalAlpha*=.85
  line(c,points,color,width);c.restore()
}
function words(c,str,x,y,size=23,color=ink,options={}) {
  c.font=`${options.bold?700:500} ${size}px "${options.math?'Noto Serif CJK JP':'Noto Sans CJK JP'}", serif`
  c.fillStyle=color;c.textAlign=options.align??'left';c.textBaseline='alphabetic'
  if(/\d+\/\d+/.test(str))fractionText(c,str,x,y,size)
  else if(/[≦≧]/.test(str))writeDoubleBars(c,str,x,y,size,{center:options.align==='center'})
  else if(str==='r = √k')radicalFormula(c,'r = ','k',x,y,size)
  else if(str==='OH = 4/√5')radicalFormula(c,'OH = ','5',x,y,size,true)
  else c.fillText(str,x,y)
}
function fractionText(c,text,x,y,size) {
  const alignment=c.textAlign, font=c.font
  const fractionFont=font.replace(/\d+(?:\.\d+)?px/,`${size*.72}px`)
  const parts=text.split(/(\d+\/\d+|[≦≧])/).map(part=>{
    if(part.includes('/')){
      const [numerator,denominator]=part.split('/')
      c.font=fractionFont
      const width=Math.max(c.measureText(numerator).width,c.measureText(denominator).width)+size*.22
      c.font=font
      return {numerator,denominator,width}
    }
    return {text:part,width:/[≦≧]/.test(part)?size*.77:c.measureText(part).width}
  })
  const width=parts.reduce((total,part)=>total+part.width,0)
  let cursor=x-(alignment==='center'?width/2:alignment==='right'?width:0)
  c.save()
  c.textAlign='left'
  for(const part of parts){
    if(part.numerator){
      const middle=cursor+part.width/2
      c.font=fractionFont;c.textAlign='center'
      c.fillText(part.numerator,middle,y-size*.39)
      line(c,[[cursor+size*.04,y-size*.25],[cursor+part.width-size*.04,y-size*.25]],c.fillStyle,Math.max(1.05,size*.053))
      c.fillText(part.denominator,middle,y+size*.45)
      c.font=font;c.textAlign='left'
    }else if(/[≦≧]/.test(part.text))writeDoubleBars(c,part.text,cursor,y,size)
    else c.fillText(part.text,cursor,y)
    cursor+=part.width
  }
  c.restore()
}

function radicalFormula(c,prefix,radicand,x,y,size,fraction=false) {
  c.save()
  c.textAlign='left'
  c.fillText(prefix,x,y)
  x+=c.measureText(prefix).width
  if(fraction)c.font=`500 ${size*.78}px "Noto Serif CJK JP", serif`
  const unit=fraction?size*.78:size
  const width=unit*.59+c.measureText(radicand).width+unit*.11
  if(fraction){
    c.textAlign='center'
    c.fillText('4',x+width/2,y-unit*.43)
    line(c,[[x,y-unit*.21],[x+width,y-unit*.21]],c.fillStyle,1.5)
    c.textAlign='left'
    y+=unit*.79
  }
  c.fillText(radicand,x+unit*.57,y)
  line(c,[[x+unit*.03,y-unit*.36],[x+unit*.13,y-unit*.41],
    [x+unit*.27,y+unit*.01],[x+unit*.49,y-unit*.82],
    [x+width,y-unit*.82]],c.fillStyle,Math.max(1.6,unit*.069))
  c.restore()
}

function halo(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'transparent')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function point(c,p,color,r=5) {
  halo(c,p[0],p[1],r*6,color+'6b');c.beginPath();c.arc(...p,r,0,tau)
  c.fillStyle=color;c.fill()
}
function circle(r,segments=162) { return seq(segments+1,i=>[r*Math.cos(tau*i/segments),r*Math.sin(tau*i/segments)]) }

function luminousCircle(c,project,radius,time,growing){
  const rim=circle(radius).map(p=>project(p))
  c.save()
  c.globalCompositeOperation='screen'
  const alpha=c.globalAlpha
  if(growing){
    const trail=circle(Math.max(.014,radius-.065)).map(p=>project(p))
    c.globalAlpha=alpha*.55
    line(c,trail,'#ff921c',2.1)
  }
  for(const [width,opacity,color] of [
    [108,.038,'#ff6318'],[75,.064,'#ff7814'],[53,.10,'#ff8515'],
    [36,.16,'#ff9514'],[24,.22,'#ffad14'],[16,.26,'#ffb723'],
  ]){
    c.globalAlpha=alpha*opacity
    line(c,rim,color,width)
  }
  c.globalCompositeOperation='source-over'
  c.globalAlpha=alpha*.9
  line(c,rim,'#ff9c16',10)
  c.globalAlpha=alpha
  line(c,rim,'#ffcf36',6.3)
  line(c,rim,'#fff2a7',2.4)
  c.globalCompositeOperation='screen'
  for(let i=0;i<3;i++){
    const phase=time*1.6+i*tau/3
    const spark=project([radius*Math.cos(phase),radius*Math.sin(phase)])
    halo(c,...spark,48,'#ff951da6')
    point(c,spark,'#fff4c5',2.7)
  }
  c.restore()
}

function contactBurst(c,project,contact,age){
  const spot=project(contact.point),strength=Math.max(0,1-age/1.10)
  if(!strength)return
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha*=strength
  halo(c,...spot,108+age*45,'#ff951a91')
  halo(c,...spot,86+age*32,contact.color+'ed')
  halo(c,...spot,31,'#ffd95cc9')
  for(let i=0;i<2;i++){
    const r=10+i*16+age*(50+i*14)
    const ring=circle(r,72).map(([x,y])=>[spot[0]+x,spot[1]+y])
    line(c,ring,contact.color+'78',11-i*2)
    line(c,ring,contact.color,2.8-i*.5)
  }
  for(let i=0;i<18;i++){
    const a=i*tau/18,dx=Math.cos(a),dy=Math.sin(a)
    const inner=9+age*40, outer=inner+9+rand(i+373)*29
    line(c,[[spot[0]+dx*inner,spot[1]+dy*inner],[spot[0]+dx*outer,spot[1]+dy*outer]],i%3===0?'#fff7d2':contact.color,1.8)
  }
  point(c,spot,'#fffbee',7.5)
  c.restore()
}

const rect = ([x,y])=>[x,y]
export function drawDiagram(c,{project=rect, active=[true,true,true], alpha=[1,1,1], triangle=1, radius, focus, annotation=true, orbit=false, step=0, wideCircle=false, time=0, growing=false, impact}) {
  const projectAt=(p,z=0)=>project(p,z)
  if(orbit)for(let i=0;i<3;i++){
    const r=1.6+i*.71
    line(c,circle(r,95).filter((_,n)=>n%2===0).map(p=>projectAt([p[0]+1.25,p[1]+1.45],-.12)),'#79bad132',1)
  }
  line(c,bounds.map(p=>projectAt(p)),'#7f9bbf7a',1.2,'#101f2dcc')
  for(let x=-.5;x<=4;x+=.5)line(c,[projectAt([x,-.65]),projectAt([x,3.83])],x===0?'#9ab4c89e':'#7495ac30',x===0?1.25:.8)
  for(let y=-.5;y<=3.5;y+=.5)line(c,[projectAt([-.75,y]),projectAt([4.28,y])],y===0?'#9ab4c89e':'#7495ac30',y===0?1.25:.8)
  conditions.forEach((rule,i)=>{
    if(!active[i])return
    const poly=clip(bounds,rule), z=orbit?(1-alpha[i])*.73:0
    c.save();c.globalAlpha=alpha[i]
    line(c,poly.map(p=>projectAt(p,z)),null,1,rule.color+'27')
    const edge=poly.filter(([x,y])=>Math.abs(rule.a*x+rule.b*y-rule.c)<1e-7)
    if(edge.length===2)beam(c,edge.map(p=>projectAt(p,z)),rule.color,1.55)
    c.restore()
  })
  if(triangle>0&&active.every(Boolean)){
    c.save();c.globalAlpha=triangle
    const path=vertices.map(p=>projectAt(p))
    const [a,b,d]=path
    const [cx,cy]=[(a[0]+b[0]+d[0])/3,(a[1]+b[1]+d[1])/3]
    const glow=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(1,...path.map(([x,y])=>Math.hypot(x-cx,y-cy))))
    glow.addColorStop(0,'#ffb326c2')
    glow.addColorStop(1,'#ce781d91')
    line(c,path,'#ffd05a',2.35,glow)
    if(annotation)path.forEach(([x,y],i)=>{
      halo(c,x,y,27,'#ffbd55a0')
      point(c,[x,y],'#fff2b1',4.2)
      const offsets=[[13,23],[-11,-10],[15,-13]]
      const [dx,dy]=offsets[i]
      words(c,labels[i],x+dx,y+dy,18,ink,{align:i===1?'right':'left',math:true})
    })
    c.restore()
  }
  const O=projectAt(base)
  if(radius>0.01){
    c.save()
    const crop=wideCircle?[[506,63],[1256,63],[1256,649],[506,649]]:bounds.map(p=>projectAt(p))
    c.beginPath();crop.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip()
    luminousCircle(c,projectAt,radius,time,growing)
    if(active.every(Boolean)){
      for(const q of circleEdgePoints(radius)){
        const crossing=projectAt(q)
        halo(c,...crossing,42,'#ffa918dd')
        point(c,crossing,'#fff4b9',4.1)
      }
      if(impact)contactBurst(c,projectAt,impact.contact,impact.age)
    }
    c.restore()
  }
  point(c,O,ink,3.1);words(c,'O',O[0]-10,O[1]+21,18,ink,{align:'right',math:true})
  if(focus){
    const target=focus==='min'?H:vertices[2],P=projectAt(target)
    beam(c,[O,P],focus==='min'?cyan:gold,1.7)
    if(focus==='min'){
      const z=[-.1,.05],u=[-.05,-.1]
      line(c,[z,z.map((x,i)=>x+u[i]),u].map(v=>projectAt(target.map((x,i)=>x+v[i]))),cyan,1.6)
    }
    point(c,P,focus==='min'?'#5effef':'#ffc45b',6)
    if(focus==='min')words(c,'H (4/5, 8/5)',P[0]+14,P[1]+25,18,cyan,{math:true})
  }
  const xAxis=projectAt([4.28,0]),yAxis=projectAt([0,3.83])
  words(c,'x',xAxis[0]+11,xAxis[1]+2,17,muted,{math:true})
  words(c,'y',yAxis[0]+5,yAxis[1]-10,17,muted,{math:true})
  if(!orbit)for(let i=1;i<5;i++){
    const x=projectAt([i,0]);words(c,String(i),x[0],x[1]+20,14,muted,{align:'center'})
    if(i<4){const y=projectAt([0,i]);words(c,String(i),y[0]-8,y[1]+5,14,muted,{align:'right'})}
  }
  if(step>0)for(let i=0;i<step;i++){
    const v=projectAt(vertices[[1,0,2][i]]);beam(c,[O,v],i===2?gold:'#9dafcf',i===2?2.4:1.05)
  }
}

export function stateAt(t) {
  const fx=(a,b)=>smooth((t-a)/(b-a))
  let stage=0
  const boundaries=[10,26,35,45,62,75,84]
  for(const end of boundaries)if(t>=end)stage++
  const alpha=conditions.map((_,i)=>fx(10+i*4.2,13+i*4.2))
  const triangle=fx(23,29)
  let radius=0,focus,step=0,impact,growing=false
  const beats=[{ time:54, contact:circleMilestones[0] },{ time:64.6, contact:circleMilestones[1] },
    { time:67.5, contact:circleMilestones[2] },{ time:71, contact:circleMilestones[3] }]
  if(stage===3){radius=mix(.22,1.18,fx(35,44));growing=t<44}
  if(stage===4){radius=mix(1.18,minR,fx(45,54));if(t>=54)focus='min';else growing=true}
  if(stage===5){
    const index=beats.findIndex(beat=>t<beat.time)
    if(index<0){radius=maxR;focus='max';step=3}
    else{
      const from=beats[index-1],to=beats[index]
      const start=index===1?62:from.time+.60
      radius=mix(from.contact.radius,to.contact.radius,fx(start,to.time))
      growing=t>start
      step=index-1
    }
  }
  if(stage>=6){radius=stage===6?maxR:minR;focus=stage===6?'max':'min';if(stage===6)step=3}
  const hit=beats.find(beat=>t>=beat.time&&t-beat.time<1.1)
  if(hit)impact={contact:hit.contact,age:t-hit.time}
  return {stage,alpha,triangle,radius,focus,step,time:t,impact,growing}
}

const scenes=[
  {title:'最初に触れる円',lead:'三角形の中で、原点に近い点はどこ？',formula:['x² + y²'],foot:'距離を「円」に置き換えて考える。'},
  {title:'条件を重ねる',lead:'3本の境界線を、同じ平面に置く。',foot:'実線上の点を含む。3条件をすべて満たす部分が D。'},
  {title:'共通部分は三角形',lead:'境界線を2本ずつ連立する。',formula:['A (2, 1) ／ B (0, 2)','C (3/2, 3)'],foot:'3つの頂点と、その周・内部が領域 D。'},
  {title:'式を円に読み替える',lead:'原点 O から P までの距離の2乗。',formula:['x² + y² = k','r = √k'],foot:'半径 r を広げると、k = r² も大きくなる。'},
  {title:'最初の接点をつかむ',lead:'辺 AB に最初に触れる。',formula:['x + 2y = 4','OH = 4/√5'],foot:'原点から引いた垂線の足 H は辺 AB の上にある。'},
  {title:'いちばん遠い頂点へ',lead:'頂点までの距離の2乗を比べる。',formula:['OA² = 5　　OB² = 4','OC² = 45/4'],foot:'円を広げると、最後に頂点 C に届く。'},
]

function setScene(c,t,stage) {
  c.fillStyle='#090e18';c.fillRect(0,0,1280,720)
  halo(c,920+Math.sin(t*.18)*90,405,490,stage>=5?'#61381e6c':'#1f527374')
  halo(c,285,480,398,'#152c485e')
  const vanish=[924+24*Math.sin(t*.13),295]
  for(let id=0;id<9;id++){
    const z=((id/9+t*.025)%1),a=1-z
    const x=mix(vanish[0],1239,a),y=mix(vanish[1],678,a)
    line(c,[[x-582*a,y],[x,y],[x-34*a,y-540*a],[x-388*a,y-475*a]],'#729ac52a',.7)
    line(c,[[x-6*a,y-34*a],[x-20*a,y-375*a]],stage===4?'#79ffe84e':'#ffce814e',1.1+a)
  }
  for(let i=0;i<16;i++){
    const x=490+i*70
    line(c,[[x,720],[vanish[0]+(x-880)*.21,542]],'#6992b931',.78)
    const y=546+((i/16+t*.18)%1)**2*169
    line(c,[[414,y],[1280,y]],'#6992b92d',.7)
  }
  for(let i=0;i<80;i++){
    const x=rand(i*3)*1280,y=(rand(i*3+1)*680-t*(3+rand(i)*6)+720)%720
    c.fillStyle=i%8===0?'#ffdb7cad':'#83c8ef4d'
    c.fillRect(x,y,.7+rand(i+67)*1.5,.7+rand(i+67)*1.5)
  }
  const gradient=c.createLinearGradient(0,0,594,0)
  gradient.addColorStop(0,'#080e18fa');gradient.addColorStop(.72,'#080e18c8');gradient.addColorStop(1,'#080e1800')
  c.fillStyle=gradient;c.fillRect(0,0,594,720)
}

function explanationBackground(c,state,project) {
  const {stage,time,radius,impact}=state
  const [ox,oy]=project([0,0])
  c.save()
  c.beginPath();c.rect(466,0,814,650);c.clip()
  c.globalCompositeOperation='screen'
  const motion=stage===4?'#35dce0':'#eaa651'
  const sweepStrength=.68+.32*Math.sin(time*.39)**2
  const bands=stage===4?['#26e8d8','#438efa','#6557df']:stage===5?['#ff9b3c','#c561f2','#546fdf']:['#66abff','#a769ed','#3849b0']
  halo(c,978,289,440,bands[2]+'68')
  halo(c,1120,354,325,bands[1]+'50')
  halo(c,ox,oy,390,motion+'36')
  for(const [band,color] of bands.entries()){
    for(let layer=0;layer<11;layer++){
      const offset=layer-5
      const points=seq(39,i=>{
        const u=i/38
        const x=440+u*880
        const y=347+band*99+Math.sin(u*6.8+time*.43+band*2.4)*(87+band*23)
          +Math.sin(u*13-time*.24+band)*32+offset*(5+11*Math.sin(Math.PI*u)**2)
        return [x,y]
      })
      c.globalAlpha=sweepStrength*(1-Math.abs(offset)*.125)
      line(c,points,color+'34',offset===0?7:3.2)
      line(c,points,color+'a0',offset===0?1.9:.8)
    }
  }
  c.globalAlpha=1
  for(let i=0;i<65;i++){
    const phase=(rand(i+201)+time*(.014+.034*rand(i+30)))%1
    const angle=rand(i+204)*tau
    const spread=50+phase*610
    const x=ox+Math.cos(angle)*spread,y=oy+Math.sin(angle)*spread*.69
    c.globalAlpha=Math.sin(phase*Math.PI)*(.29+rand(i+559)*.36)
    c.fillStyle=bands[i%bands.length]
    const size=1+rand(i+440)*2.2
    c.fillRect(x,y,size,size)
  }
  c.globalAlpha=1
  for(let i=0;i<34;i++){
    const angle=i*tau/34+time*.055
    const sweep=(rand(i+53)+time*(.12+rand(i+9)*.09))%1
    const distance=(65+radius*17)+sweep**1.4*440
    const length=8+sweep*72
    const x=Math.cos(angle),y=Math.sin(angle)*.67
    c.globalAlpha=Math.sin(Math.PI*sweep)*(.28+rand(i+16)*.35)
    line(c,[[ox+x*distance,oy+y*distance],[ox+x*(distance+length),oy+y*(distance+length)]],i%4===0?'#ffe0a5':motion,1+rand(i+82)*1.6)
  }
  c.globalAlpha=1
  if(impact){
    const [x,y]=project(impact.contact.point)
    const energy=Math.max(0,1-impact.age/1.1)
    c.globalAlpha=energy*.8
    halo(c,x,y,241+impact.age*218,impact.contact.color+'68')
    for(let i=0;i<3;i++){
      const spread=55+(impact.age+i*.15)*345
      const wave=circle(spread,80).map(([a,b])=>[x+a,y+b*.65])
      line(c,wave,impact.contact.color+'54',13-i)
      line(c,wave,impact.contact.color+'76',1.5)
    }
  }
  c.restore()
}

function outcome(c,t,state) {
  words(c,'数学Ⅱ / 領域と最大・最小',54,48,15,cyan,{bold:true})
  words(c,'辺に触れる。頂点に届く。',54,110,38,ink,{bold:true})
  const active=state.stage===6?'max':'min'
  for(const [i,kind] of ['min','max'].entries()){
    const x=54+i*594, color=kind==='min'?cyan:gold
    const panel=[[x,151],[x+572,151],[x+572,609],[x,609]]
    line(c,panel,kind===active?color+'af':'#7999b950',1.4,'#0b1826ee')
    beam(c,[[x+1,152],[x+571,152]],color,1.1)
    words(c,kind==='min'?'最初の接点 H':'最後に届く頂点 C',x+24,194,27,color,{bold:true})
    const project=([a,b])=>[x+113+(a+.75)*70,525-(b+.65)*66]
    c.save()
    const opacity=kind===active?.92:.63
    c.globalAlpha=opacity
    drawDiagram(c,{project,radius:kind==='min'?minR:maxR,focus:kind,annotation:true})
    c.restore()
    words(c,kind==='min'?'最小値　16/5':'最大値　45/4',x+24,563,30,color,{math:true})
    words(c,kind==='min'?'半径は辺 AB に垂直。':'頂点を含む円盤は三角形を含む。',x+24,596,16,muted)
  }
  const after=smooth((t-84)/1.2)
  c.fillStyle='#080e19eb';c.fillRect(0,645,1280,75)
  words(c,after>.6?'16/5 ≦ k ≦ 45/4':'頂点の距離を比べると、最も遠いのは C。',640,682,after>.6?31:20,ink,{align:'center',math:after>.6})
  line(c,[[0,717],[1280*t/90,717]],'#d0a45e',3)
}

export function renderFilm(canvas,t,renderCorridor) {
  const c=canvas.getContext('2d'),state=stateAt(t)
  c.save();c.scale(canvas.width/1280,canvas.height/720)
  setScene(c,t,state.stage)
  const opacity=1-smooth((t-20)/5)
  if(opacity>0&&renderCorridor){
    c.save()
    c.globalAlpha=opacity
    c.drawImage(renderCorridor(t),0,0,1280,720)
    const mask=c.createLinearGradient(0,0,650,0)
    mask.addColorStop(0,'#07111af5');mask.addColorStop(.61,'#08121ba1');mask.addColorStop(1,'#08121b00')
    c.fillStyle=mask;c.fillRect(0,0,650,720)
    c.restore()
  }else if(opacity>0)drawCorridor(c,t,opacity)
  c.lineJoin='round';c.lineCap='round'
  if(state.stage>=6){explanationBackground(c,state,([x,y])=>[650+x*75,366-y*75]);outcome(c,t,state);c.restore();return}
  const scene=scenes[state.stage]
  const swing=state.stage<3?mix(.9,.09,smooth((t-10)/24)):.085+.027*Math.sin(t*.22)
  function project([x,y],z=0) {
    x-=1.60;y-=1.58
    const depth=1+(Math.sin(swing)*x+z)*.077
    return [867+(Math.cos(swing)*x*110-z*82)/depth,352-(y*108+Math.sin(swing)*x*17+z*39)/depth]
  }
  const wideCircle=state.stage>=3
  const open=smooth((t-38)/8)
  function circleProject([x,y],z=0) {
    const [px,py]=project([x,y],z)
    return [mix(px,878+x*79-z*47,open),mix(py,350-y*79-z*23,open)]
  }
  if(state.stage>=2)explanationBackground(c,state,wideCircle?circleProject:project)
  if(state.stage!==0) drawDiagram(c,{...state,project:wideCircle?circleProject:project,wideCircle,orbit:true,annotation:state.stage>=2})
  words(c,'数学Ⅱ / 領域と最大・最小',54,48,15,cyan,{bold:true})
  words(c,scene.title,54,state.stage===0?138:119,state.stage===0?49:39,ink,{bold:true})
  words(c,scene.lead,54,state.stage===0?184:165,20,muted)
  line(c,[[55,state.stage===0?211:195],[435,state.stage===0?211:195]],'#7799ae51')
  const rows=state.stage===1?conditions.map(rule=>rule.text):scene.formula
  rows.forEach((r,i)=>{
    c.globalAlpha=state.stage===1?.26+.74*state.alpha[i]:1
    words(c,r,56,(state.stage===0?297:260)+i*62,state.stage===0?52:31,state.stage===1?conditions[i].color:i===0?gold:ink,{math:true})
    c.globalAlpha=1
  })
  if(state.stage===4&&t>=54){
    words(c,'H (4/5, 8/5)',56,406,31,cyan,{math:true})
    words(c,'最小値　16/5',56,469,36,ink,{math:true})
  }
  if(state.stage===5){
    words(c,`r = ${state.radius.toFixed(2)}`,56,405,26,muted,{math:true})
    if(state.impact)words(c,`頂点 ${state.impact.contact.key} に到達`,56,458,27,state.impact.contact.color,{bold:true})
    else if(state.focus)words(c,'最遠点 C',56,458,30,gold,{bold:true})
  }
  c.fillStyle='#080e19e8';c.fillRect(0,656,1280,64)
  words(c,scene.foot,640,694,20,ink,{align:'center'})
  line(c,[[0,717],[1280*t/90,717]],'#d0a45e',3)
  c.restore()
}
