import * as T from 'three';
import {samples} from './math.js';

const blue=0x62dfff, gold=0xffc76b, green=0x51f9a4;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=x=>Math.max(0,Math.min(1,x));
export const ease=x=>clamp(x)**2*(3-2*clamp(x));
const ringPoint=(s,x,i)=> {
  const angle=2*Math.PI*i/s.sides;
  return [s.rx(x)*Math.cos(angle),s.ry(x)*Math.sin(angle)];
};

function geometry(s, start, end, rows, sample, closed) {
  const vertices=[], indices=[];
  for(let j=0;j<=rows;j++){
    const x=mix(start,end,j/rows);
    for(let i=0;i<s.sides;i++){
      const [y,z]=ringPoint(s,sample??x,i);
      vertices.push(x,y,z);
      if(j<rows){
        const a=j*s.sides+i, b=j*s.sides+(i+1)%s.sides;
        indices.push(a,b,a+s.sides,b,b+s.sides,a+s.sides);
      }
    }
  }
  if(closed) {
    const l=vertices.length/3;
    vertices.push(start,0,0,end,0,0);
    for(let i=0;i<s.sides;i++){
      const next=(i+1)%s.sides;
      indices.push(l,next,i,l+1,rows*s.sides+i,rows*s.sides+next);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function line(points,color,opacity=1,loop=false) {
  const buffer=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));
  const material=new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false});
  return loop ? new T.LineLoop(buffer,material) : new T.Line(buffer,material);
}

function glass(color, opacity, time) {
  return new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(color)},alpha:{value:opacity},time},
    vertexShader:`
      varying vec3 n; varying vec3 p; varying vec3 q;
      void main(){vec4 v=modelViewMatrix*vec4(position,1.);p=v.xyz;n=normalize(normalMatrix*normal);q=position;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`
      varying vec3 n; varying vec3 p; varying vec3 q;
      uniform vec3 tint;uniform float alpha;uniform float time;
      void main(){
        vec3 N=normalize(n), E=normalize(-p);
        float f=pow(1.-abs(dot(N,E)),3.);
        vec3 L=normalize(vec3(sin(time*.38)*.8,.78,.55));
        float shine=pow(abs(dot(N,normalize(L+E))),21.);
        float striation=.5+.5*cos(30.*q.x+7.*q.z);
        vec3 c=tint*(.58+.78*f)+vec3(.66,.88,1.)*shine*.68+tint*striation*.07;
        gl_FragColor=vec4(c,clamp(alpha*(.62+1.1*f)+shine*alpha*.28,0.,.94));
      }`,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
}

function shell(s,a,b,color,opacity,time,{sample,rows=30,wire=true,closed=true}={}) {
  const group=new T.Group();
  const mesh=new T.Mesh(geometry(s,a,b,rows,sample,closed),glass(color,opacity,time));
  group.add(mesh);
  if(wire){
    for(const x of [a,b]){
      group.add(line(Array.from({length:s.sides},(_,i)=>[x,...ringPoint(s,sample??x,i)]),color,.86,true));
    }
    if(rows>1){
      for(let k=0;k<s.sides;k+=Math.ceil(s.sides/12)){
        group.add(line(Array.from({length:rows+1},(_,i)=>{
          const x=mix(a,b,i/rows);
          return [x,...ringPoint(s,sample??x,k)];
        }),color,.33));
      }
    }
  }
  return group;
}

function disk(s,x,color,time) {
  const group=new T.Group();
  group.add(new T.Mesh(geometry(s,x,x,1,x,true),glass(color,.61,time)),
    line(Array.from({length:s.sides},(_,i)=>[x,...ringPoint(s,x,i)]),color,1,true));
  return group;
}

function plane(x,size,color,opacity,time) {
  const group=new T.Group();
  group.position.x=x;
  const geometry=new T.PlaneGeometry(size,size);
  geometry.rotateY(Math.PI/2);
  group.add(new T.Mesh(geometry,glass(color,opacity,time)));
  const h=size/2;
  group.add(line([[0,-h,-h],[0,h,-h],[0,h,h],[0,-h,h]],color,.76,true));
  return group;
}

function beam(a,b,r,color,opacity) {
  const origin=new T.Vector3(...a), end=new T.Vector3(...b), direction=end.clone().sub(origin);
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,direction.length(),7,1,true),
    new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));
  mesh.position.copy(origin).lerp(end,.5);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
  return mesh;
}

function particleTexture() {
  const c=document.createElement('canvas');
  c.width=c.height=48;
  const ctx=c.getContext('2d'), g=ctx.createRadialGradient(24,24,0,24,24,24);
  g.addColorStop(0,'#fff');g.addColorStop(.18,'#eaffff');g.addColorStop(.43,'#75ceff77');g.addColorStop(1,'#51abff00');
  ctx.fillStyle=g;ctx.fillRect(0,0,48,48);
  return new T.CanvasTexture(c);
}

function particles(s,n,texture,inside) {
  let state=2453329;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const points=[];
  for(let i=0;i<n;i++){
    if(inside){
      const x=mix(s.a,s.b,rand()), r=Math.sqrt(rand()), a=rand()*Math.PI*2;
      points.push(x,r*s.rx(x)*Math.cos(a)*(s.sides===4?.66:1),r*s.ry(x)*Math.sin(a)*(s.sides===4?.66:1));
    }else points.push(rand()*42-21,rand()*8-1.6,rand()*32-16);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  return new T.Points(g,new T.PointsMaterial({map:texture,color:blue,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,opacity:.8,size:inside?.045:.10}));
}

function dispose(object) {
  object.traverse(child=>{
    child.geometry?.dispose();
    child.material?.dispose();
  });
  object.removeFromParent();
}

export function createWorld(element,{film=false,portrait=false}={}) {
  const renderer=new T.WebGLRenderer({antialias:!film,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:film});
  renderer.setPixelRatio(film?1:Math.min(devicePixelRatio,1.65));
  element.append(renderer.domElement);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(portrait?45:37,1,.014,95);
  scene.background=new T.Color(0x020a16);
  const time={value:0};
  const floor=new T.Mesh(new T.PlaneGeometry(110,72),new T.ShaderMaterial({uniforms:{time,warm:{value:0}},vertexShader:`
    varying vec2 q;
    void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,fragmentShader:`
    varying vec2 q;uniform float time;uniform float warm;
    void main(){
      vec2 p=q-vec2(1.5,0.);
      float spill=exp(-.18*dot(p,p))*(.7+.3*sin(time*.68));
      float grid=max(1.-smoothstep(.006,.035,abs(fract(q.x*.5+.5)-.5)),1.-smoothstep(.007,.038,abs(fract(q.y*.5+.5)-.5)));
      float sweep=exp(-abs(p.y)*2.2)*exp(-abs(p.x)*.22);
      vec3 c=mix(vec3(.035,.34,.51),vec3(.69,.36,.086),warm);
      gl_FragColor=vec4(vec3(.008,.024,.047)+c*(.34*spill+.13*grid*exp(-length(p)*.13)+.21*sweep),1.);
    }`}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-1.67;scene.add(floor);
  const sky=new T.Mesh(new T.SphereGeometry(50,20,14),new T.ShaderMaterial({
    uniforms:{time,warm:floor.material.uniforms.warm},side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 q;uniform float time;uniform float warm;void main(){
      vec3 d=normalize(q);
      float h=exp(-8.*abs(d.y+.055));
      float g=pow(max(0.,dot(d,normalize(vec3(.7,.14,-.52)))),8.);
      float glow=pow(max(0.,dot(d,normalize(vec3(1.,0.,-.08)))),43.);
      vec3 c=mix(vec3(.016,.18,.30),vec3(.34,.16,.045),warm);
      gl_FragColor=vec4(vec3(.004,.012,.032)+c*(.42*h+.25*g+.77*glow),1.);
    }`}));
  sky.renderOrder=-10;scene.add(sky);
  const texture=particleTexture(), fog=particles(null,film?1250:650,texture,false);
  scene.add(fog);
  const halo=(color,opacity,width,height,x,y,z)=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,color,opacity,depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
    sprite.scale.set(width,height,1);
    sprite.position.set(x,y,z);
    scene.add(sprite);
    return sprite;
  };
  const blueLight=halo(0x188dff,.22,14,7,3,-.4,-5);
  const amberLight=halo(gold,.58,8,7,20,.7,0);
  let body, interior, mirror, dynamic=new T.Group(), corridor=new T.Group(), previous, solid;
  scene.add(dynamic,corridor);
  for(let i=0;i<33;i++){
    const frame=plane(-14+1.13*i,5.5,gold,.12,time);
    frame.position.y=.78;
    corridor.add(frame);
  }
  for(const z of [-2.73,2.73]) corridor.add(beam([-14,-1.58,z],[23,-1.58,z],.022,gold,.54));
  let lastKey='', labels=[];
  const resize=()=>{
    renderer.setSize(element.clientWidth,element.clientHeight,false);
    camera.aspect=element.clientWidth/Math.max(1,element.clientHeight);
  };
  if(!film)new ResizeObserver(()=>{resize();}).observe(element);
  resize();
  const view={az:.68,el:.31,zoom:1};
  const project=point=>{
    const p=new T.Vector3(...point).project(camera);
    return [(p.x+1)*50,(1-p.y)*50];
  };
  function render(state,t) {
    const {s,x=sMid(state.s),dx=0,n=0,fraction=.5,spacing=0,stage='cut',opacity=.22,planeOpacity=.25,glow=.85,density=.65,warm=0,opening=1,extract=0}=state;
    const center=sMid(s);
    time.value=t;
    if(s!==solid){
      if(body){[body,interior,mirror].forEach(dispose);}
      body=shell(s,s.a,s.b,blue,opacity,time,{rows:40});
      mirror=shell(s,s.a,s.b,blue,.045,time,{rows:28,wire:false});
      mirror.scale.y=-.45;mirror.position.y=-1.71;
      interior=particles(s,film?1650:850,texture,true);
      scene.add(body,interior,mirror);solid=s;
    }
    const hot=floor.material.uniforms.warm.value=warm;
    blueLight.material.opacity=(stage==='corridor'?.05:.33)*glow;
    amberLight.material.opacity=(stage==='corridor'?.9:(hot*.33))*glow;
    const tint=new T.Color(blue).lerp(new T.Color(gold),stage==='cut'?hot*.25:hot);
    body.children[0].material.uniforms.tint.value.copy(tint);
    body.children[0].material.uniforms.alpha.value=opacity*(.5+.5*opening);
    for(const child of body.children.slice(1)){child.material.color.copy(tint);child.material.opacity=glow*opening*.68;}
    body.visible=stage!=='corridor'&&stage!=='sum';
    mirror.visible=body.visible;
    interior.visible=body.visible;
    body.scale.setScalar(.75+.25*opening);body.position.x=center*(1-body.scale.x);
    mirror.children[0].material.uniforms.tint.value.copy(tint);
    mirror.children[0].material.uniforms.alpha.value=.065*glow;
    interior.scale.setScalar(1+(1-opening)*2.8);
    interior.position.set(center*(1-interior.scale.x),0,0);
    interior.material.color.copy(tint);
    interior.material.opacity=glow;
    interior.geometry.setDrawRange(0,Math.round(interior.geometry.attributes.position.count*density));
    fog.material.color.copy(tint);
    fog.geometry.setDrawRange(0,Math.round(fog.geometry.attributes.position.count*density));
    fog.material.opacity=.46*glow;
    fog.position.x=(t*.32)%7;
    corridor.visible=stage==='corridor'||Boolean(state.backdrop);
    const key=[stage,x,dx,n,fraction,spacing,planeOpacity,extract,state.compare,state.laser,state.endpoints,state.white,warm,glow].join('|');
    if(key!==lastKey||previous!==s){
      dispose(dynamic);dynamic=new T.Group();scene.add(dynamic);
      lastKey=key;previous=s;labels=[];
      if(stage!=='corridor'&&stage!=='birth'){
        dynamic.add(line([[s.a-.85,0,0],[s.b+.95,0,0]],gold,.88),
          beam([s.a-.8,0,0],[s.b+.9,0,0],.016,gold,.40));
        labels.push(['x',[s.b+.95,0,0]]);
      }
      if(state.endpoints&&stage!=='corridor'){
        dynamic.add(plane(s.a,3.16,blue,planeOpacity*.55,time),plane(s.b,3.16,blue,planeOpacity*.55,time));
        labels.push(['α · a',[s.a,-1.58,.30]],['β · b',[s.b,-1.58,.30]]);
      }
      if(stage==='cut'||stage==='delta'){
        const cutColor=state.white?0xfff9de:gold;
        const scan=plane(x*(1-extract*.37)+s.b*extract*.37,3.18*(state.laser??1),gold,planeOpacity,time);
        scan.position.x=x;
        dynamic.add(scan);
        const slice=disk(s,x,cutColor,time);
        slice.position.set(extract*.15,extract*.12,extract*1.23);
        dynamic.add(slice);
        labels.push(['S(x)',[x+extract*.15,s.rx(x)+.22+extract*.12,extract*1.23]]);
        if(state.laser) {
          dynamic.add(beam([x,0,-7],[x,0,3.1],.018,gold,.60),
            beam([x,0,-7],[x,0,3.1],.085,gold,.16));
        }
      }
      if(stage==='delta'&&dx!==0){
        const x2=x+dx, a=Math.min(x,x2), b=Math.max(x,x2);
        dynamic.add(shell(s,a,b,green,.68,time,{rows:10}),plane(x2,3.12,blue,planeOpacity*.8,time));
        const dy=state.compare?-1.35:0, dz=state.compare?1.25:0;
        if(state.compare){
          const approximation=shell(s,a,b,blue,.36,time,{rows:1,sample:x});
          approximation.position.set(0,dy,dz);
          dynamic.add(approximation);
        }
        dynamic.add(line([[x,-1.48,.85],[x2,-1.48,.85]],blue,1));
        if(Math.abs(dx)>.011)labels.push(['Δx',[(x+x2)/2,-1.54,1.1],'cyan']);
      }
      if(stage==='sum'){
        for(const [i,{x:origin,point,dx:width}] of samples(s,n,fraction).entries()){
          const color=new T.Color(blue).lerp(new T.Color(gold),i/Math.max(n,1)*warm);
          const prism=shell(s,origin,origin+width,color,.39,time,{rows:1,sample:point,wire:n<=48||i%3===0});
          prism.position.x=(i-(n-1)/2)*spacing/n;
          dynamic.add(prism);
        }
      }
    }
    let target=new T.Vector3(state.focus??center,state.height??0,0);
    if(stage==='corridor'){
      camera.position.set(state.travel??-12,.77,1.7);
      target.set(14,.76,0);
    }else{
      const az=state.az??view.az, el=state.el??view.el;
      const distance=(state.distance??(portrait?9:8.8))/view.zoom;
      camera.position.set(target.x+distance*Math.sin(az)*Math.cos(el),target.y+distance*Math.sin(el),distance*Math.cos(az)*Math.cos(el));
    }
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    if(film){
      camera.projectionMatrix.elements[8]+=(portrait?0:-.42)*(stage==='corridor'?0:1);
      camera.projectionMatrix.elements[9]+=(portrait?.37:.02)*(stage==='corridor'?0:1);
    }
    renderer.render(scene,camera);
    return labels.map(([label,point,color])=>[label,...project(point),color]);
  }
  return {render,view};
}

function sMid(s){return (s.a+s.b)/2;}
