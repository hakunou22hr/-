import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { conditions } from './math.mjs'
import { writeDoubleBars } from './inequalities.mjs'

const random=i=>{const n=Math.sin(i*127.1+.71)*43758.5453;return n-Math.floor(n)}
const brass=new T.Color(3.5,1.39,.22)
const ice=new T.Color(.09,1.46,2.9)
const insideLight=new T.Color(2.75,3.12,2.56)

export function createCorridor(width=768,height=432) {
  const scene=new T.Scene()
  scene.background=new T.Color('#060e18')
  scene.fog=new T.FogExp2('#071523',.015)
  const camera=new T.PerspectiveCamera(46,width/height,.15,145)
  camera.setViewOffset(width,height,-width*.194,0,width,height)
  const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
  renderer.setPixelRatio(1)
  renderer.setSize(width,height)
  renderer.toneMapping=T.NoToneMapping
  renderer.outputColorSpace=T.SRGBColorSpace
  const composer=new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene,camera))
  const bloom=new UnrealBloomPass(new T.Vector2(width,height),.48,.51,1.03)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  const surface=(color,options={})=>new T.MeshStandardMaterial({color,metalness:.55,roughness:.43,...options})
  const dark=surface('#14232c'), trim=surface('#766354',{metalness:.77,roughness:.28})
  const cyanMetal=surface('#2b5c66'), goldMetal=surface('#6c4d29')
  const neon=color=>new T.MeshBasicMaterial({color,toneMapped:false})
  const gold=neon(brass), cyan=neon(ice)
  function mesh(geometry,material,parent=scene){
    const object=new T.Mesh(geometry,material)
    parent.add(object)
    return object
  }
  function box(x,y,z,geometry,material,parent){
    const object=mesh(geometry,material,parent)
    object.position.set(x,y,z)
    return object
  }

  const floor=new Reflector(new T.PlaneGeometry(35,120),{color:'#9ca6ab',textureWidth:384,textureHeight:216,clipBias:.003,multisample:0})
  floor.rotation.x=-Math.PI/2
  floor.position.set(0,-3.02,-40)
  scene.add(floor)
  const coat=mesh(new T.PlaneGeometry(35,120),new T.MeshBasicMaterial({color:'#0a1c24',transparent:true,opacity:.37,depthWrite:false}))
  coat.rotation.x=-Math.PI/2;coat.position.copy(floor.position);coat.position.y+=.01
  const grid=new T.GridHelper(110,70,'#1b6b81','#143145')
  grid.position.set(0,-2.997,-37)
  grid.material.transparent=true
  grid.material.opacity=.46
  scene.add(grid)

  const atlas=document.createElement('canvas')
  atlas.width=768;atlas.height=512
  const c=atlas.getContext('2d')
  const fill=c.createLinearGradient(0,0,768,512)
  fill.addColorStop(0,'#163043')
  fill.addColorStop(.5,'#0b1725')
  fill.addColorStop(1,'#544032')
  c.fillStyle=fill;c.fillRect(0,0,768,512)
  c.strokeStyle='#80b4cc45'
  c.lineWidth=1
  for(let i=0;i<=16;i++){
    c.beginPath();c.moveTo(i*48,0);c.lineTo(i*48,512);c.stroke()
  }
  for(let i=0;i<=12;i++){
    c.beginPath();c.moveTo(0,i*42);c.lineTo(768,i*42);c.stroke()
  }
  c.font='46px "Noto Serif CJK JP", serif'
  for(const [i,rule] of conditions.entries()){
    c.fillStyle=i%2?'#91dcf1':'#f6cf9c'
    writeDoubleBars(c,rule.text,112,135+i*113,46)
  }
  const map=new T.CanvasTexture(atlas)
  map.colorSpace=T.SRGBColorSpace
  const walls=surface('#d2d6d5',{map,emissiveMap:map,emissive:'#b9ada0',emissiveIntensity:.35,side:T.DoubleSide,metalness:.22})
  const wallGeometry=new T.PlaneGeometry(7.45,5.36)
  const outerGeometry=new T.BoxGeometry(.43,6.15,.42)
  const rimGeometry=new T.BoxGeometry(.08,5.55,.065)
  const plinthGeometry=new T.BoxGeometry(.68,.32,.65)
  const topGeometry=new T.BoxGeometry(11.6,.24,.37)
  const railGeometry=new T.BoxGeometry(.042,.028,107)
  const braces=new T.BoxGeometry(.059,.045,8)
  const hall=new T.Group()
  scene.add(hall)
  for(let i=0;i<12;i++){
    const z=-i*8
    box(0,3.12,z,topGeometry,trim,hall)
    for(const side of [-1,1]){
      const a=side*5.18
      const lamp=side<0?cyan:gold
      box(a,.06,z,outerGeometry,dark,hall)
      box(a,-2.79,z,plinthGeometry,trim,hall)
      box(a,2.94,z,plinthGeometry,trim,hall)
      box(a-side*.24,.01,z+.12,rimGeometry,lamp,hall)
      box(a-side*.27,.02,z-.21,rimGeometry,side<0?gold:cyan,hall)
      const wall=box(a+.21*side,-.09,z-3.99,wallGeometry,walls,hall)
      wall.rotation.y=Math.PI/2
      box(a-side*.11,2.75,z-3.95,braces,lamp,hall)
      box(a-side*.1,-2.68,z-3.95,braces,lamp,hall)
    }
  }
  for(const z of [3,-15,-39,-63]){
    const blue=new T.PointLight('#39cbff',56,32,2)
    blue.position.set(-4.3,.4,z);scene.add(blue)
    const amber=new T.PointLight('#ffad56',69,38,2)
    amber.position.set(4.3,.8,z-3);scene.add(amber)
  }
  scene.add(new T.HemisphereLight('#a6d9f4','#1e130c',1.5))
  for(const side of [-1,1])box(side*4.8,-2.95,-40,railGeometry,side<0?cyan:gold)

  const particleCount=580
  const particleData=new Float32Array(particleCount*3)
  const particleColors=new Float32Array(particleCount*3)
  const particles=new T.BufferGeometry()
  particles.setAttribute('position',new T.BufferAttribute(particleData,3))
  particles.setAttribute('color',new T.BufferAttribute(particleColors,3))
  for(let i=0;i<particleCount;i++){
    const hue=i%3===0?brass:ice
    particleColors.set([hue.r,hue.g,hue.b],i*3)
  }
  const dust=new T.Points(particles,new T.PointsMaterial({size:.036,vertexColors:true,transparent:true,opacity:.49,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
  dust.frustumCulled=false
  scene.add(dust)

  const halo=new T.Group()
  halo.position.set(0,.08,-22)
  scene.add(halo)
  for(let i=0;i<4;i++){
    const ring=mesh(new T.TorusGeometry(.48+i*.33,.014,5,112),i%2?cyan:gold,halo)
    ring.position.z=i*.62
  }
  const disc=mesh(new T.CircleGeometry(.18,42),neon(insideLight),halo)
  disc.position.z=2.2

  return time=>{
    const cameraZ=13.7-time*.50
    camera.position.set(Math.sin(time*.25)*.55,.23+.37*Math.cos(time*.14),cameraZ)
    camera.lookAt(0,-.11,cameraZ-22)
    halo.position.z=-22+time*.18
    halo.rotation.y=.10*Math.sin(time*.38)
    for(let i=0;i<particleCount;i++){
      particleData[i*3]=(random(i*3)-.5)*10.4
      particleData[i*3+1]=(random(i*3+1)-.5)*6
      particleData[i*3+2]=10-((random(i*3+2)*90-time*.33+90)%90)
    }
    particles.attributes.position.needsUpdate=true
    composer.render()
    return renderer.domElement
  }
}
