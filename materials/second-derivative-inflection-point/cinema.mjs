import { clamp, evaluate, format, mix, models, palette, smooth, tone } from './math.mjs'
import { Stage } from './worlds.mjs'
import { classroomTake, paintClassroom } from './classroom.mjs'

const wide = [
  [0,5,'classroom'],[5,12,'fabric'],[12,23,'gyroscope'],[23,33,'gyroscope'],
  [33,43,'gyroscope'],[43,53,'layers'],[53,63,'inflection'],[63,73,'inflection'],
  [73,80,'layers'],[80,87,'bridge'],[87,90,'classroom'],
]
const tall = [
  [0,3,'classroom'],[3,9,'gyroscope'],[9,15,'layers'],
  [15,24,'inflection'],[24,27,'bridge'],[27,30,'classroom'],
]
export const duration = { lesson:90, reel:30 }
const model = models.example
const dark='#0b1320'

function crossing(t,crossTime) {
  const offset=t-crossTime
  return 2+Math.sign(offset)*Math.abs(offset)**1.65
}

export function filmState(edition,time) {
  const vertical=edition==='reel'
  const segments=vertical?tall:wide
  const index=segments.findIndex(([,end])=>time<end)
  const scene=index===-1?segments.length-1:index
  const [start,end,world]=segments[scene]
  const p=clamp((time-start)/(end-start))
  let x=2,shock=0,stageCount=3,trace=false,multi=false
  const isPeak=vertical?scene===3:scene===7
  if(isPeak){
    const hit=vertical?19.1:68
    const pause=.36
    const delta=time-hit
    const u=delta<0?delta/(hit-start):Math.max(0,delta-pause)/(end-hit-pause)
    x=crossing(u,0)
    shock=time>=hit&&time-hit<1.6?Math.max(.001,time-hit):0
  }else if(world==='fabric'){
    x=mix(1.04,2.96,smooth(p))
  }else if(world==='gyroscope'){
    x=mix(scene===3?1:0.5,scene===3?3:3.52,smooth(p))
    multi=scene===3
  }else if(world==='layers'){
    x=scene===8?2:mix(.75,3.25,p)
    trace=scene!==8
    stageCount=3
  }else if(world==='bridge'){
    x=mix(1,3,p)
  }else if(world==='inflection'){
    x=p<.7?2:mix(2,1.04,smooth((p-.7)/.3))
  }
  return { edition,time,scene,start,end,p,progress:p,world,x,shock,trace,multi,stageCount,model,
    visibility:world==='layers'?[true,true,true]:[true,false,false] }
}

function rounded(c,x,y,w,h,r) {
  c.beginPath()
  c.roundRect(x,y,w,h,r)
}

function text(c,value,x,y,size,{color='#f3f6fa',align='left',serif=false,weight=600}={}) {
  c.font=`${weight} ${size}px ${serif?'"Noto Serif CJK JP", Georgia':'"Noto Sans CJK JP", sans-serif'}`
  c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(value,x,y)
}

function panel(s,lines,{accent='#a8d3ff',title,formula}={}) {
  const {ctx:c,w,h}=s,v=s.portrait
  const scale=Math.min(w,h)/1080
  const width=(v?856:800)*scale
  const x=v?(w-width)/2:.061*w
  const bottom=v?.815*h:.933*h
  const height=(title?48:16)+(formula?60:0)+lines.length*38+24
  const y=bottom-height*scale
  rounded(c,x,y,width,height*scale,12*scale)
  c.fillStyle='#09101ce8';c.fill();c.strokeStyle='#c6ddf34b';c.lineWidth=scale;c.stroke()
  c.fillStyle=accent;c.fillRect(x,y+17*scale,3*scale,(height-34)*scale)
  let yy=y+35*scale
  if(title){text(c,title,x+26*scale,yy,21*scale,{color:accent});yy+=52*scale}
  if(formula){text(c,formula,x+26*scale,yy,42*scale,{serif:true});yy+=45*scale}
  for(const line of lines){
    text(c,line,x+26*scale,yy,25*scale,{weight:500});yy+=38*scale
  }
}

function badge(s,value,color='#dce9f9') {
  const {ctx:c,w,h}=s,u=Math.min(w,h)/1080
  const x=s.portrait?.104*w:.061*w,y=s.portrait?.164*h:.108*h
  c.fillStyle=color;c.fillRect(x,y-16*u,27*u,2*u)
  text(c,value,x+40*u,y-8*u,21*u,{color})
}

function readings(s,state) {
  const {ctx:c,w,h}=s, u=Math.min(w,h)/1080
  const x=s.portrait?.104*w:.737*w
  const y=s.portrait?.194*h:.119*h
  const found=state.x
  const m=evaluate(model,found),color=tone(m.second,found===2)
  const size=s.portrait?.79*w:359*u
  rounded(c,x,y,size,(s.portrait?90:142)*u,10*u)
  c.fillStyle='#08111ce9';c.fill();c.strokeStyle='#b8d2ee45';c.lineWidth=u;c.stroke()
  if(s.portrait){
    text(c,`x = ${format(m.x)}`,x+20*u,y+55*u,32*u,{serif:true})
    text(c,`f′ = ${format(m.slope)}`,x+270*u,y+55*u,32*u,{serif:true})
    text(c,`f″ = ${format(m.second)}`,x+540*u,y+55*u,32*u,{serif:true,color})
  }else{
    text(c,`x = ${format(m.x)}`,x+25*u,y+39*u,29*u,{serif:true})
    text(c,`f′(x) = ${format(m.slope)}`,x+25*u,y+82*u,29*u,{serif:true})
    text(c,`f″(x) = ${format(m.second)}`,x+25*u,y+123*u,29*u,{serif:true,color})
  }
}

const morphs = [
  {before:['x','³',' − 6x','²',' + 9x',' + 1'],after:['3','x²',' − 12','x',' + 9',' + 0'], lead:'f(x) =',next:'f′(x) =',caption:'指数を係数へ移し、指数を1つ下げる。定数の微分は0。'},
  {before:['3x','²',' − 12x',' + 9'],after:['6','x',' − 12',' + 0'],lead:'f′(x) =',next:'f″(x) =',caption:'放物線を微分すると、傾きは直線で表せる。'},
]

function morph(s,progress) {
  const {ctx:c,w,h}=s, u=Math.min(w,h)/1080
  const second=progress>=.55
  const {before,after,lead,next,caption}=morphs[Number(second)]
  const q=second?(progress-.55)/.45:progress/.55
  const x=w*.216,y=h*.625,width=w*.575
  rounded(c,x,y,width,h*.251,11*u);c.fillStyle='#080f1aeb';c.fill()
  c.strokeStyle='#b0c6df55';c.lineWidth=u;c.stroke()
  const active=smooth((q-.24)/.39)
  text(c,lead,x+38*u,y+64*u,41*u,{serif:true})
  text(c,next,x+38*u,y+143*u,41*u,{serif:true,color:palette.purple})
  let a=x+218*u,b=a
  for(let i=0;i<before.length;i++){
    const literal=before[i],result=after[i]
    text(c,literal,a,y+64*u,45*u,{serif:true,color:i===1||literal==='²'?palette.gold:'#f1e9d8'})
    const oldWidth=c.measureText(literal).width
    c.globalAlpha=active>.94?0:.75-active*.45
    text(c,literal,mix(a,b,active),mix(y+64*u,y+143*u,active),45*u,{serif:true,color:palette.gold})
    c.globalAlpha=clamp((active-.26)*1.5)
    text(c,result,b,y+143*u,45*u,{serif:true})
    const nextWidth=c.measureText(result).width
    c.globalAlpha=1;a+=oldWidth;b+=nextWidth
  }
  text(c,caption,x+38*u,y+209*u,26*u,{weight:500,color:'#c3d5eb'})
}

function summary(s,p) {
  const {ctx:c,w,h}=s, u=Math.min(w,h)/1080
  const x=w*.618,y=h*.22,width=w*.323
  rounded(c,x,y,width,h*.485,12*u);c.fillStyle='#0a1321f4';c.fill()
  c.strokeStyle='#c6d7e064';c.lineWidth=u;c.stroke()
  text(c,'凹凸表',x+32*u,y+50*u,26*u,{color:palette.gold})
  const rows=[['x','…','2','…'],['f″(x)','−','0','＋'],['f(x)','上に凸','3','下に凸']]
  rows.forEach((row,i)=>{
    const yy=y+(104+i*67)*u
    if(p<i*.14)return
    for(let j=0;j<4;j++){
      const xx=x+width*(.16+j*.223)
      const color=j===2?palette.gold:j===1&&i>0?palette.blue:j===3&&i>0?palette.orange:'#e3edf6'
      text(c,row[j],xx,yy,27*u,{color,align:'center'})
    }
    c.beginPath();c.moveTo(x+21*u,yy+17*u);c.lineTo(x+width-21*u,yy+17*u);c.stroke()
  })
  text(c,'f(2) = 8 − 24 + 18 + 1 = 3',x+31*u,y+324*u,32*u,{serif:true})
  text(c,'原関数 (2, 3)   ／   第二次導関数 (2, 0)',x+31*u,y+385*u,21*u,{color:'#ccd6e6'})
  text(c,'変曲点 (2, 3)',x+31*u,y+462*u,29*u,{color:palette.gold})
}

function splitRegions(s) {
  const {ctx:c,w,h}=s,u=Math.min(w,h)/1080
  const labels=['x < 2     f″(x) < 0','x > 2     f″(x) > 0']
  labels.forEach((label,i)=>{
    const xx=w*(i?.71:.29),yy=h*.267
    text(c,label,xx,yy,30*u,{color:i?palette.orange:palette.blue,align:'center',serif:true})
  })
}

function closing(s,state) {
  const {ctx:c,w,h}=s,u=Math.min(w,h)/1080
  if(state.progress<.73)return
  const q=smooth((state.progress-.73)/.27)
  c.globalAlpha=1-q*.42
  const point=[w/2,h*mix(.52,.48,q)]
  for(let i=0;i<6;i++){
    const sx=w*(.09+.161*i),sy=h*(.24+.078*(i%4))
    c.beginPath();c.moveTo(mix(sx,point[0],q),mix(sy,point[1],q))
    c.quadraticCurveTo(w*.55,h*.32,point[0],point[1]);c.strokeStyle=i%2?palette.orange:palette.blue
    c.lineWidth=(2+q*3)*u;c.stroke()
  }
  c.globalAlpha=1
}

function captions(s,state) {
  const {scene,x,edition,progress,world}=state
  const color=tone(model.functions[2](x),x===2)
  if(world==='classroom')return
  if(edition==='reel'){
    if(scene===1){
      badge(s,'接線の傾きと凹凸');readings(s,state)
      panel(s,[x<2?'傾きは減少する。曲線は上に凸。':x>2?'傾きは増加する。曲線は下に凸。':'接線の角度の変化率は 0。'],{formula:x<2?'f″(x) < 0':x>2?'f″(x) > 0':'f″(x) = 0',accent:color})
    }
    if(scene===2){
      badge(s,'傾きを、もう一度微分する')
      panel(s,['f′(x) = 3x² − 12x + 9','f″(x) = 6(x − 2)'],{formula:'f(x) = x³ − 6x² + 9x + 1',accent:palette.purple})
    }
    if(scene===3){
      badge(s,'x = 2 を通過',palette.gold);readings(s,state)
      panel(s,[x<2?'上に凸 · 傾きが減少':x>2?'下に凸 · 傾きが増加':'接線の傾きは −3。'],{formula:x<2?'f″(x) < 0':x>2?'f″(x) > 0':'f″(2) = 0',accent:color})
    }
    if(scene===4){
      panel(s,['f(2) = 3　／　f′(2) = −3'],{formula:'変曲点 (2, 3)',accent:palette.gold})
    }
    return
  }
  if(scene===1){
    badge(s,'曲線の凹凸')
    panel(s,[x<2?'接線の傾きが減少する → 上に凸':x>2?'接線の傾きが増加する → 下に凸':'ここでは傾きの変化率が 0。','地形の変形は曲線の凹凸を表す映像上の比喩。'],{formula:x<2?'f″(x) < 0':x>2?'f″(x) > 0':'f″(x) = 0',accent:color})
  }
  if(scene===2){
    readings(s,state)
    panel(s,['正の傾きでは増加し、負の傾きでは減少する。'],{title:'第一次導関数',formula:'f′(x) = 接線の傾き',accent:palette.purple})
  }
  if(scene===3){
    readings(s,state)
    panel(s,['接線の傾きの変化率。x が増える向きで観察する。',x<2?'傾きが減少 · 時計回り':x>2?'傾きが増加 · 反時計回り':'この瞬間の角度の変化率は 0。'],{title:'第二次導関数',formula:'f″(x) = (f′)′(x)',accent:color})
  }
  if(scene===4){badge(s,'例19　べき乗を微分する');morph(s,progress)}
  if(scene===5){
    badge(s,'例19　同じ x を3層で見る')
    panel(s,['接線の傾き → 放物線 f′','放物線の接線の傾き → 直線 f″'],{formula:'f(x) → f′(x) → f″(x)',accent:palette.purple})
  }
  if(scene===6){
    badge(s,'第二次導関数の符号');splitRegions(s)
    panel(s,[progress<.48?'直線 f″ の零点で、x 軸を2つの区間に分ける。':'符号を原関数に写す。左は上に凸、右は下に凸。'],{formula:progress<.48?'f″(x) = 6(x − 2)':'6(x − 2) = 0  ⇒  x = 2',accent:palette.gold})
  }
  if(scene===7){
    badge(s,'凹凸が切り替わる瞬間',palette.gold);readings(s,state)
    panel(s,['x = 2 でも接線の傾きは −3。','x      1      1.5      2      2.5      3','f′     0     −2.25    −3    −2.25     0','f″   −6     −3        0        3        6'],{formula:'f″(x)   −   →   0   →   ＋',accent:palette.gold})
  }
  if(scene===8){
    badge(s,'変曲点の座標');summary(s,progress)
    panel(s,['f″ 上の零点 (2, 0) から、原関数上の (2, 3) を読む。'],{formula:'y − 3 = −3(x − 2)',accent:palette.gold})
  }
  if(scene===9){
    badge(s,'極値と変曲点')
    panel(s,['極大 (1, 5)・極小 (3, 1)　接線は水平。','変曲点 (2, 3)　凹凸が変化し、接線は傾く。'],{accent:palette.gold})
    closing(s,state)
  }
}

export function filmRenderer(canvas, loadClassroomFrame) {
  const stage=new Stage(canvas)
  let transition
  const drawMath=(target,state)=>{
    target.paint(state)
    captions(target,state)
  }
  return async (edition,time)=>{
    const state=filmState(edition,time)
    if(state.world!=='classroom'){
      drawMath(stage,state)
      return state
    }
    const take=classroomTake(state)
    paintClassroom(canvas,await loadClassroomFrame(take.index),take)
    if(take.bridge>0){
      transition??=new Stage(document.createElement('canvas'))
      if(transition.canvas.width!==canvas.width||transition.canvas.height!==canvas.height){
        transition.canvas.width=canvas.width
        transition.canvas.height=canvas.height
      }
      drawMath(transition,filmState(edition,state.end))
      stage.ctx.save()
      stage.ctx.globalAlpha=take.bridge
      stage.ctx.drawImage(transition.canvas,0,0)
      stage.ctx.restore()
    }
    return state
  }
}
