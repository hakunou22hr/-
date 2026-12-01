import { clamp, mix } from './math.mjs'

export const tau = Math.PI * 2
const caches = new WeakMap()

// Procedural atmospheric scattering and stars are sampled once per viewport.
// The geometry and illumination in front of this sky are redrawn every frame.
export function nebula(stage, time, warm) {
  const {ctx,w,h}=stage
  let cached=caches.get(stage)
  if(!cached||cached.width!==w||cached.height!==h){
    const sky=document.createElement('canvas')
    sky.width=w;sky.height=h
    const c=sky.getContext('2d')
    const rand=index=>{
      const n=Math.sin(index*37.419+13.71)*43758.5453
      return n-Math.floor(n)
    }
    c.fillStyle='#020612';c.fillRect(0,0,w,h)
    for(let i=0;i<160;i++){
      const x=rand(i*7)*w
      const y=(.48-.41*x/w+.35*(rand(i*7+1)-.5))*h
      const r=(.02+rand(i*7+2)*.15)*w
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,i%4===0?'#d67a7b33':i%3===0?'#887bdd2f':'#3a83be1f')
      g.addColorStop(1,'transparent')
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
    }
    for(let i=0;i<790;i++){
      const x=rand(i*3+1008)*w,y=rand(i*3+1009)*h
      const b=rand(i*3+1010)
      c.fillStyle=i%7===0?'#fbe1bd':'#c4ddff'
      c.globalAlpha=.08+.8*b**6
      c.fillRect(x,y,(.45+2*b**9)*stage.s,(.45+2*b**9)*stage.s)
    }
    c.globalAlpha=1
    cached={width:w,height:h,sky}
    caches.set(stage,cached)
  }
  ctx.drawImage(cached.sky,0,0)
  stage.haze(w*(.62+.04*Math.sin(time*.36)),h*.5,h*.61,warm)
}

export function flare(stage,x,y,power,color) {
  const {ctx,s}=stage
  if(power<=0)return
  ctx.save()
  ctx.globalCompositeOperation='screen'
  stage.haze(x,y,108*s*power,color+'73')
  stage.haze(x,y,41*s*power,color+'bb')
  stage.haze(x,y,13*s*power,'#fff4d1')
  ctx.translate(x,y)
  ctx.scale(1,.095)
  stage.haze(0,0,140*s*power,color+'9e')
  ctx.restore()
}

export function vignette(stage, amount=.75) {
  const {ctx,w,h}=stage
  const g=ctx.createRadialGradient(w*.5,h*.47,h*.18,w*.5,h*.49,Math.max(w,h)*.68)
  g.addColorStop(0,'transparent')
  g.addColorStop(1,`rgba(0,2,9,${amount})`)
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
}

export function glassFill(stage, points, tint) {
  const {ctx}=stage
  const from=stage.project(points[0]),to=stage.project(points[2])
  const g=ctx.createLinearGradient(from[0],from[1],to[0],to[1])
  g.addColorStop(0,tint+'23')
  g.addColorStop(.30,tint+'1c')
  g.addColorStop(.47,'#fff2c630')
  g.addColorStop(.49,'#fff2c64a')
  g.addColorStop(.54,tint+'0e')
  g.addColorStop(.87,tint+'18')
  g.addColorStop(1,tint+'53')
  return g
}

export function brushedMetal(normal, hue, light) {
  const facing=clamp(normal[0]*-.42+normal[1]*.73+normal[2]*.54)
  const strip=(.5+.5*Math.cos(normal[0]*8-normal[1]*3+normal[2]*3))**7
  const specular=strip*.5+facing**13*.42
  const base=.105+facing*.33+specular+light
  const rgb=hue.map((component,i)=>Math.round(clamp(component*base+specular*[.16,.18,.22][i])*255))
  return `rgb(${rgb.join(',')})`
}

export function blendRGB(a,b,u) {
  return `rgb(${a.map((v,i)=>Math.round(mix(v,b[i],clamp(u)))).join(',')})`
}
