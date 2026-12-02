// Draw the two equality bars explicitly so they remain distinct in the MP4
// even when the available CJK font varies between rendering environments.
export function writeDoubleBars(ctx, text, x, y, size, { center = false } = {}) {
  const parts = text.split(/([≦≧])/)
  const width = size*.77
  const measure = part => /[≦≧]/.test(part) ? width : ctx.measureText(part).width
  let cursor = center ? x-parts.reduce((sum,part)=>sum+measure(part),0)/2 : x
  ctx.save()
  ctx.textAlign='left'
  ctx.textBaseline='alphabetic'
  ctx.strokeStyle=ctx.fillStyle
  ctx.lineWidth=Math.max(1.35,size*.065)
  ctx.lineCap='round'
  ctx.lineJoin='round'
  for(const part of parts){
    if(/[≦≧]/.test(part)){
      const near=cursor+size*.10, far=cursor+width-size*.09
      const [a,b]=part==='≦'?[far,near]:[near,far]
      ctx.beginPath()
      ctx.moveTo(a,y-size*.71)
      ctx.lineTo(b,y-size*.53)
      ctx.lineTo(a,y-size*.35)
      for(const offset of [.20,.035]){
        ctx.moveTo(near,y-size*offset)
        ctx.lineTo(far,y-size*offset)
      }
      ctx.stroke()
    }else ctx.fillText(part,cursor,y)
    cursor+=measure(part)
  }
  ctx.restore()
}
