import { clamp, evaluate, format, mix, palette, smooth } from './math.mjs'

const W=1920,H=1080
const warm='#ffc47a',cold='#81cfff',muted='#acc0d0',ink='#f2f6f9'

function line(c,points,color,width=2) {
  c.beginPath()
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function path(c,x,y,w,h,r,fill,edge) {
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=1.5;c.stroke()}
}
function label(c,text,x,y,size,color=ink,align='left',math=false) {
  c.font=`${math?500:600} ${size}px "${math?'Noto Serif CJK JP':'Noto Sans CJK JP'}", sans-serif`
  c.textAlign=align;c.textBaseline='alphabetic';c.fillStyle=color;c.fillText(text,x,y)
}
function dot(c,x,y,r,color) {
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill()
}
function backdrop(c,base,light,x=960,y=390) {
  c.fillStyle=base;c.fillRect(0,0,W,H)
  const glow=c.createRadialGradient(x,y,0,x,y,1070)
  glow.addColorStop(0,light);glow.addColorStop(1,base)
  c.fillStyle=glow;c.fillRect(0,0,W,H)
}
function header(c,tag,title,accent) {
  line(c,[[100,93],[132,93]],accent,3)
  label(c,tag,147,102,23,accent)
  label(c,title,100,182,51)
}
function lessonNote(c,title,body,accent) {
  path(c,100,892,1720,111,13,'#080f19cc',accent+'61')
  label(c,title,132,935,31,accent)
  label(c,body,132,973,23,ink)
}

function slopes(c,state) {
  const {model,progress:p}=state
  backdrop(c,'#07121c','#123444',980,440)
  header(c,'第二次導関数','接線の傾きを、横に並べて比べる',cold)
  const xs=[1,1.5,2,2.5,3]
  const build=smooth((p-.51)/.20)
  const plot=(x,y)=>[mix(298,1622,(x-1)/2),565-y*65]
  for(let i=0;i<xs.length;i++){
    const x=xs[i],m=evaluate(model,x),cx=264+i*348,cy=438
    const rise=smooth((p-i*.065)/.18)
    const color=i<2?cold:i===2?palette.gold:warm
    c.globalAlpha=rise*(1-build)
    path(c,cx-142,250,284,466,13,'#102533','#7d99aa57')
    label(c,`x = ${format(x)}`,cx,310,34,color,'center',true)
    line(c,[[cx-105,cy],[cx+105,cy]],'#70859070',1)
    line(c,[[cx,cy-97],[cx,cy+97]],'#70859048',1)
    const points=Array.from({length:35},(_,j)=>{
      const step=mix(-.34,.34,j/34)
      return [cx+step*278,cy-(model.functions[0](x+step)-m.y)*74]
    })
    line(c,points,color,4)
    const direction=Math.atan2(m.slope*74,278)
    const dx=87*Math.cos(direction),dy=87*Math.sin(direction)
    line(c,[[cx-dx,cy+dy],[cx+dx,cy-dy]],'#fff5d9',3)
    dot(c,cx,cy,6,'#fff2c5')
    label(c,'接線の傾き',cx,626,23,muted,'center')
    label(c,format(m.slope),cx,677,47,color,'center',true)
    c.globalAlpha=rise*build
    const [tx,ty]=plot(x,m.slope)
    const bx=mix(cx,tx,build),by=mix(677,ty,build)
    dot(c,bx,by,7,color)
    label(c,format(m.slope),bx,by+46,27,color,'center',true)
    c.globalAlpha=1
  }
  if(build>0){
    c.globalAlpha=build
    const [x0,y0]=plot(1,0),x1=plot(3,0)[0]
    line(c,[[x0-70,y0],[x1+75,y0]],'#b0cbd88e',2)
    line(c,[[x0,y0-140],[x0,y0+243]],'#b0cbd861',1.5)
    xs.forEach(x=>label(c,format(x),plot(x,0)[0],y0-19,24,muted,'center',true))
    label(c,'f′(x)',x0+12,y0-128,32,cold,'left',true)
    label(c,'x',x1+69,y0-16,27,muted,'center',true)
    const trace=smooth((p-.66)/.16)
    for(const [from,to,color] of [[1,2,cold],[2,3,warm]]){
      const end=Math.min(to,mix(1,3,trace))
      if(end>from)line(c,Array.from({length:47},(_,i)=>{
        const x=mix(from,end,i/46)
        return plot(x,model.functions[1](x))
      }),color,4.5)
    }
    c.globalAlpha=1
  }
  lessonNote(c,'f″(x) = (f′)′(x)',p<.57?'白い線が接線。x を右へ動かしたときの傾きを順に比べる。':'傾き f′ は x = 2 まで減少し、その後は増加する。',cold)
}

const termSteps=[
  {terms:['x³','−6x²','9x','1'],jobs:['3 · x³⁻¹','−6 · 2x²⁻¹','9 · 1','定数'],results:['3x²','−12x','9','0'],before:'f(x) = x³ − 6x² + 9x + 1',after:'f′(x) = 3x² − 12x + 9'},
  {terms:['3x²','−12x','9'],jobs:['3 · 2x²⁻¹','−12 · 1','定数'],results:['6x','−12','0'],before:'f′(x) = 3x² − 12x + 9',after:'f″(x) = 6x − 12 = 6(x − 2)'},
]

function terms(c,{progress:p}) {
  backdrop(c,'#181015','#462d27',940,490)
  const over=p>=.53
  const phase=over?(p-.53)/.47:p/.53
  const step=termSteps[Number(over)]
  header(c,over?'例19 · 2回目の微分':'例19 · 1回目の微分',over?'導関数を、もう一度微分する':'4つの項を、一つずつ微分する',warm)
  label(c,step.before,960,293,50,ink,'center',true)
  const count=step.terms.length,width=300,gap=40
  for(let i=0;i<count;i++){
    const cx=960+(i-(count-1)/2)*(width+gap)
    const q=smooth((phase-.08-i*.063)/.25)
    path(c,cx-width/2,347,width,418,14,'#281b21','#ce9e6267')
    label(c,step.terms[i],cx,444,59,ink,'center',true)
    line(c,[[cx,474],[cx,mix(474,640,q)]],'#e6ae648a',2)
    c.globalAlpha=q
    const pos=mix(467,553,q)
    path(c,cx-120,pos-38,240,57,8,'#794c36','#f3bb7b54')
    label(c,step.jobs[i],cx,pos,31,warm,'center',true)
    label(c,step.results[i],cx,700,57,'#ffe5ac','center',true)
    c.globalAlpha=1
  }
  const settle=smooth((phase-.46)/.22)
  c.globalAlpha=settle
  path(c,380,793,1160,96,13,'#241a24','#e5c28c8a')
  label(c,step.after,960,859,48,warm,'center',true)
  c.globalAlpha=1
  label(c,over?'定数項は 0。残った式を因数分解して、符号が変わる境界を見つける。':'指数を係数に掛け、指数を 1 つ下げる。定数の微分は 0。',960,967,26,muted,'center')
}

function signChart(c,{model,progress:p}) {
  backdrop(c,'#0a101b','#1e2b39',960,445)
  header(c,'第二次導関数の符号','直線が 0 を通る場所を探す',palette.gold)
  const left=230,right=1690,top=304,bottom=800
  const plot=(x,y)=>[mix(left,right,(x+.2)/4.4),552-y*17]
  const middle=plot(2,0)[0]
  const visible=smooth(p/.32)
  for(const [from,to,color] of [[left,middle,'#487bb533'],[middle,right,'#c47c4b37']]){
    c.globalAlpha=visible
    c.fillStyle=color;c.fillRect(from,top,to-from,bottom-top)
  }
  c.globalAlpha=1
  for(let y=top+62;y<bottom;y+=62)line(c,[[left,y],[right,y]],'#c6d7e418',1)
  line(c,[[left,552],[right+25,552]],'#d0e5ef99',2)
  line(c,[[plot(0,0)[0],top-12],[plot(0,0)[0],bottom]],'#d0e5ef70',1.5)
  line(c,[[middle,top],[middle,bottom]],'#ffdd859f',2)
  for(const i of [0,1,2,3,4]){
    const [x,y]=plot(i,0)
    line(c,[[x,y-8],[x,y+8]],'#cddae2',1.5)
    label(c,String(i),x,y+42,24,i===2?palette.gold:muted,'center',true)
  }
  const scan=mix(-.2,4.2,smooth((p-.07)/.58))
  for(const [a,b,color] of [[-.2,2,cold],[2,4.2,warm]]){
    const end=Math.min(scan,b)
    if(end>a)line(c,[plot(a,model.functions[2](a)),plot(end,model.functions[2](end))],color,6)
  }
  const at=plot(scan,model.functions[2](scan))
  dot(c,at[0],at[1],8,'#fff6d2')
  if(p>.32){
    dot(c,middle,552,9,palette.gold)
    label(c,'(2, 0)',middle+25,531,28,palette.gold,'left',true)
  }
  label(c,'f″(x) < 0',left+42,381,47,cold,'left',true)
  label(c,'f″(x) > 0',right-34,764,47,warm,'right',true)
  lessonNote(c,'f″(x) = 6(x − 2)',p<.52?'直線の x 切片は 2。ここで第二次導関数が 0 になる。':'x = 2 の左では上に凸、右では下に凸。第二次導関数の符号が反転する。',palette.gold)
}

function coordinates(c,{progress:p,model}) {
  backdrop(c,'#111524','#2b3048',1000,395)
  header(c,'例19 · 変曲点','x = 2 を原関数に戻す',palette.gold)
  const axis=(x,y)=>[mix(136,798,(x-.5)/3),656-y*62]
  const [focusX,focusY]=axis(2,model.functions[0](2))
  line(c,[axis(.5,0),axis(3.65,0)],'#c3d3e885',2)
  line(c,[[focusX,282],[focusX,735]],'#f1d78a92',2)
  for(const [a,b,color] of [[.5,2,cold],[2,3.5,warm]]){
    line(c,Array.from({length:55},(_,i)=>{const x=mix(a,b,i/54);return axis(x,model.functions[0](x))}),color,5.5)
  }
  line(c,[axis(1.4,4.8),axis(2.6,1.2)],'#f8edd0',2.5)
  dot(c,focusX,focusY,10,palette.gold)
  label(c,'(2, 3)',focusX+20,focusY-23,40,palette.gold,'left',true)
  label(c,'2',focusX,703,31,ink,'center',true)
  label(c,'接線   y − 3 = −3(x − 2)',136,786,28,ink,'left',true)
  path(c,893,267,883,545,15,'#111b2ae9','#c5d7e459')
  label(c,'凹凸表',930,333,34,palette.gold)
  const rows=[['x','…','2','…'],['f″(x)','−','0','＋'],['f(x)','上に凸','3','下に凸']]
  rows.forEach((row,i)=>{
    c.globalAlpha=smooth((p-i*.09)/.16)
    const y=409+i*89
    for(let j=0;j<4;j++)label(c,row[j],1007+j*214,y,33,[muted,cold,palette.gold,warm][j],'center',j<3&&i<2)
    line(c,[[930,y+28],[1735,y+28]],'#d8eaf83b',1)
  })
  c.globalAlpha=1
  label(c,'f(2) = 8 − 24 + 18 + 1 = 3',930,721,39,ink,'left',true)
  lessonNote(c,'変曲点 (2, 3)','(2, 0) は第二次導関数の直線上の点。変曲点の座標は原関数から読む。',palette.gold)
}

const views={slopes,terms,signChart,coordinates}
export const hasExplanation=world=>Object.hasOwn(views,world)

export function drawExplanation(canvas,state) {
  const c=canvas.getContext('2d')
  c.save()
  c.scale(canvas.width/W,canvas.height/H)
  views[state.world](c,state)
  c.restore()
}
