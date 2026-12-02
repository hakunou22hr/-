export const conditions = [
  { a: 4, b: 1, c: 9, text: '4x + y ≦ 9', color: '#acb9ff' },
  { a: -1, b: -2, c: -4, text: 'x + 2y ≧ 4', color: '#57e4d4' },
  { a: -2, b: 3, c: 6, text: '2x − 3y ≧ −6', color: '#62b5ff' },
]
export const value = ([x, y]) => x*x+y*y
export const dot = ([x,y],[a,b]) => x*a+y*b
export const mix = (a,b,t) => a+(b-a)*t
export const clamp = t => Math.min(1,Math.max(0,t))
export const smooth = t => clamp(t)**2*(3-2*clamp(t))
export function intersection(i,j) {
  const a=conditions[i],b=conditions[j],d=a.a*b.b-b.a*a.b
  return [(a.c*b.b-b.c*a.b)/d,(a.a*b.c-b.a*a.c)/d]
}
export const vertices = [intersection(0,1),intersection(1,2),intersection(2,0)]
export const inside = point => conditions.every(({a,b,c})=>dot(point,[a,b])<=c+1e-10)
export function projectSegment(from,to) {
  const d=to.map((n,i)=>n-from[i]), u=clamp(-dot(from,d)/value(d))
  return from.map((n,i)=>n+u*d[i])
}
export const H = vertices.map((p,i)=>projectSegment(p,vertices[(i+1)%3])).reduce((a,b)=>value(a)<value(b)?a:b)
export const far = vertices.reduce((a,b)=>value(a)>value(b)?a:b)
export const min = value(H), max = value(far), minR=Math.sqrt(min), maxR=Math.sqrt(max)
export const bounds=[[-.75,-.65],[4.28,-.65],[4.28,3.83],[-.75,3.83]]
export function clip(polygon,{a,b,c}) {
  const offset=([x,y])=>a*x+b*y-c
  return polygon.flatMap((p,i)=>{
    const q=polygon[(i+1)%polygon.length], f=offset(p),g=offset(q)
    const result=f<=0?[p]:[]
    if((f<=0)!==(g<=0)) result.push(p.map((n,k)=>mix(n,q[k],f/(f-g))))
    return result
  })
}

export const circleMilestones = [
  { key:'H', point:H, radius:minR, color:'#52fff0' },
  { key:'B', point:vertices[1], radius:Math.sqrt(value(vertices[1])), color:'#48c5ff' },
  { key:'A', point:vertices[0], radius:Math.sqrt(value(vertices[0])), color:'#c6a1ff' },
  { key:'C', point:far, radius:maxR, color:'#ffc050' },
]

export function circleEdgePoints(radius) {
  const points=[]
  for(const [i,from] of vertices.entries()){
    const to=vertices[(i+1)%vertices.length]
    const d=to.map((v,j)=>v-from[j]),a=value(d),b=dot(from,d)
    const discriminant=b*b-a*(value(from)-radius*radius)
    if(discriminant < -1e-10)continue
    const root=Math.sqrt(Math.max(0,discriminant))
    for(const u of [(-b-root)/a,(-b+root)/a]){
      if(u < -1e-10 || u > 1+1e-10)continue
      const point=from.map((v,j)=>mix(v,to[j],clamp(u)))
      if(!points.some(p=>value(p.map((v,j)=>v-point[j]))<1e-14))points.push(point)
    }
  }
  return points
}
