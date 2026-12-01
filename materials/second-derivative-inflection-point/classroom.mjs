import { classroomLayout, classroomSource, sourceTime } from '../mean-value-theorem-revised/classroom.mjs'
import { clamp, mix, smooth, models } from './math.mjs'

export function classroomTake(state) {
  const opening=state.scene===0
  const time=opening?state.progress*(state.edition==='reel'?6.35:7.45):(state.time-state.start)*1.45
  return {
    index:Math.min(classroomSource.frames-1,Math.floor(sourceTime(time)*classroomSource.fps)),
    board:classroomLayout(time).board,
    chalk:opening?smooth((state.progress-.19)/.27):0,
    approach:opening?smooth((state.progress-.61)/.34):0,
    bridge:opening?smooth((state.progress-.90)/.10):0,
  }
}

export function classroomFrames(base) {
  const cache=new Map()
  return index=>{
    const existing=cache.get(index)
    if(existing)return existing
    const url=new URL(`frame-${String(index).padStart(3,'0')}.jpg`,base)
    const loaded=new Promise((resolve,reject)=>{
      const image=new Image()
      image.onload=()=>resolve(image)
      image.onerror=()=>reject(new Error(`Classroom frame unavailable: ${url}`))
      image.src=url.href
    })
    cache.set(index,loaded)
    if(cache.size>12)cache.delete(cache.keys().next().value)
    return loaded
  }
}

export function paintClassroom(canvas, image, take) {
  const ctx=canvas.getContext('2d')
  const {width,height}=canvas
  const scale=Math.max(width/image.width,height/image.height)
  const drawWidth=image.width*scale,drawHeight=image.height*scale
  const cropX=(width-drawWidth)/2,cropY=(height-drawHeight)/2
  ctx.drawImage(image,cropX,cropY,drawWidth,drawHeight)
  if(!take.chalk)return

  // The source board measurements are expressed at 1920×1080.
  const board=take.board, tracked=scale/1.5
  const minSide=Math.min(width,height)
  const centerX=clamp(cropX+(board.x+board.w*.50)*tracked,width*.43,width*.56)
  const centerY=clamp(cropY+(board.y+board.h*.51)*tracked,height*.24,height*.49)
  const horizontal=minSide*mix(.48,.76,take.approach)
  const vertical=Math.min(board.h*tracked*.51,minSide*.34)
  const point=x=>[centerX+(x-2)/4*horizontal, centerY-(models.example.functions[0](x)-3)/8*vertical]
  ctx.save()
  ctx.lineCap='round'
  ctx.globalAlpha=take.chalk*mix(.66,.91,take.approach)
  ctx.strokeStyle='#dde8d7'
  ctx.lineWidth=minSide*.00145
  ctx.beginPath()
  ctx.moveTo(centerX-horizontal*.54,centerY+vertical*.38)
  ctx.lineTo(centerX+horizontal*.54,centerY+vertical*.38)
  const axisX=centerX-horizontal*.50
  ctx.moveTo(axisX,centerY-vertical*.53)
  ctx.lineTo(axisX,centerY+vertical*.47)
  ctx.stroke()
  ctx.strokeStyle='#f0f5e5'
  ctx.lineWidth=minSide*.0026
  ctx.shadowBlur=take.approach*minSide*.017
  ctx.shadowColor='#7aeaef'
  ctx.beginPath()
  for(let i=0;i<=100;i++){
    const [x,y]=point(i/25)
    if(i===0)ctx.moveTo(x,y)
    else ctx.lineTo(x,y)
  }
  ctx.stroke()
  ctx.restore()
}
