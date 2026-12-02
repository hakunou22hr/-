import assert from 'node:assert/strict'
import { bounds, clip, conditions, far, H, inside, max, maxR, min, minR, value, vertices, circleMilestones, circleEdgePoints } from './math.mjs'
import { stateAt } from './film.mjs'
import { writeDoubleBars } from './inequalities.mjs'

assert.deepEqual(vertices.map(p=>p.map(x=>x||0)),[[2,1],[0,2],[1.5,3]])
assert(vertices.every(inside))
assert(!inside([0,0]))
assert.deepEqual(H,[4/5,8/5])
assert(inside(H))
assert.equal(H[0]+2*H[1],4)
assert(Math.abs(H[0]*2-H[1])<1e-12)
assert(Math.abs(min-16/5)<1e-12)
assert.equal(max,45/4)
assert.deepEqual(far,vertices[2])
const clipped=conditions.reduce(clip,bounds)
assert.equal(clipped.length,3)
assert(clipped.every(p=>vertices.some(q=>value(p.map((x,i)=>x-q[i]))<1e-16)))
assert(stateAt(50).radius<minR)
assert.equal(stateAt(54).focus,'min')
assert.equal(stateAt(54).radius,minR)
assert(stateAt(66).radius<maxR)
assert.equal(stateAt(71).focus,'max')
assert.equal(stateAt(71).radius,maxR)
assert.deepEqual([0,11,27,36,47,63,76,85].map(t=>stateAt(t).stage),[0,1,2,3,4,5,6,7])
for(const symbol of ['≧','≦']){
  const horizontal=[]
  let start
  const ctx={measureText:text=>({width: text.length*10}),save(){},restore(){},beginPath(){},stroke(){},fillText(){},
    moveTo:(x,y)=>{start=[x,y]},lineTo:(x,y)=>{if(start[1]===y)horizontal.push(y);start=[x,y]}}
  writeDoubleBars(ctx,symbol,0,40,32)
  assert.equal(horizontal.length,2)
  assert(horizontal[1]-horizontal[0]>4)
}
console.log('Feasible region, extrema and cue points verified.')

assert.deepEqual(circleMilestones.map(item=>item.key),['H','B','A','C'])
assert.equal(circleEdgePoints(minR-.01).length,0)
for(const [index,time] of [54,64.6,67.5,71].entries()){
  const event=stateAt(time)
  const contact=circleMilestones[index]
  assert.equal(event.impact.contact,contact)
  assert.equal(event.radius,contact.radius)
  assert(circleEdgePoints(event.radius).some(p=>Math.hypot(p[0]-contact.point[0],p[1]-contact.point[1])<1e-7))
}
