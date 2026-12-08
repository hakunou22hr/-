import * as T from 'three';
import {makeEnvironment} from './environment.js';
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
        vec3 R=reflect(-E,N);
        float strip=pow(max(0.,dot(R,normalize(vec3(-.55,.72,.28)))),37.);
        float rim=pow(1.-abs(dot(N,E)),7.);
        vec3 c=tint*(.47+.87*f)+vec3(.66,.88,1.)*(shine*.73+strip*.85)+tint*(striation*.08+rim*.65);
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

function particleTexture(hot=false) {
  const c=document.createElement('canvas');
  c.width=c.height=48;
  const ctx=c.getContext('2d'), g=ctx.createRadialGradient(24,24,0,24,24,24);
  g.addColorStop(0,'#fff');
  g.addColorStop(.14,hot?'#fff4d9':'#eaffff');
  g.addColorStop(.37,hot?'#ffd08480':'#75ceff77');
  g.addColorStop(1,hot?'#ffb13300':'#51abff00');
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
  const environment=makeEnvironment(51);
  scene.add(environment.mesh);
  const texture=particleTexture(), fog=particles(null,film?1250:650,texture,false);
  scene.add(fog);
  const warmTexture=particleTexture(true);
  const halo=(color,opacity,width,height,x,y,z,map=texture)=>{

    const sprite=new T.Sprite(new T.SpriteMaterial({map,color,opacity,depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
    sprite.scale.set(width,height,1);
    sprite.position.set(x,y,z);
    scene.add(sprite);
    return sprite;
  };
  const blueLight=halo(0x188dff,.21,7,5,3,-.4,-4.8);
  const amberLight=halo(gold,.58,10,8,22,.95,0,warmTexture);
  const laserSpark=halo(0xffbc62,0,1.8,1.8,0,0,0,warmTexture);
  const laserSource=halo(0xffb049,0,2.1,2.1,0,0,-4.7,warmTexture);
  const plateShape=new T.Shape();
  plateShape.moveTo(-.45,-.79);plateShape.lineTo(.45,-.79);plateShape.lineTo(.45,.79);
  plateShape.lineTo(-.45,.79);plateShape.closePath();
  const aperture=new T.Path();
  aperture.moveTo(-.19,-.26);aperture.lineTo(-.19,.26);aperture.lineTo(.19,.26);
  aperture.lineTo(.19,-.26);aperture.closePath();
  plateShape.holes.push(aperture);
  const opticalBlank=new T.ExtrudeGeometry(plateShape,{depth:.13,steps:1,bevelEnabled:true,bevelThickness:.055,bevelSize:.047,bevelSegments:2,curveSegments:4});
  const optics=new T.Group();
  const opticalGlass=glass(0xffbd6e,.37,time);
  const opticalBase=new T.MeshBasicMaterial({color:0x211b19});
  const baseShape=new T.BoxGeometry(1.12,.16,.41);
  for(let i=0;i<4;i++){
    const z=-4.55+i*.79;
    const block=new T.Mesh(opticalBlank,opticalGlass);
    block.position.set(0,-.71,z);
    optics.add(block);
    const base=new T.Mesh(baseShape,opticalBase);
    base.position.set(0,-1.55,z+.065);
    optics.add(base);
  }
  scene.add(optics);
  const projection=halo(0x75dcff,0,4.8,3.2,2,-.8,0);
  const highlight=halo(0xb3edff,0,1,1,2,.88,.45);
  const platform=halo(0x21baff,0,4.7,4.7,2,-1.45,0);
  let body, interior, sparks, mirror, dynamic=new T.Group(), corridor=new T.Group(), previous, solid;
  scene.add(dynamic,corridor);
  const edgeMaterial=new T.MeshBasicMaterial({color:0xffce82});
  const innerEdgeMaterial=new T.MeshBasicMaterial({color:0xa3663a});
  const glassPlate=new T.BoxGeometry(.105,4.12,4.39);
  const edgeVertical=new T.BoxGeometry(.075,4.12,.021);
  const edgeHorizontal=new T.BoxGeometry(.075,.021,4.39);
  for(let i=0;i<28;i++){
    const panel=new T.Group();
    panel.position.set(-13.5+1.37*i,.48,0);
    panel.add(new T.Mesh(glassPlate,glass(0x88b9d5,.023,time)));
    for(const z of [-2.19,2.19]){
      const edge=new T.Mesh(edgeVertical,edgeMaterial);
      edge.position.z=z;
      panel.add(edge);
    }
    for(const y of [-2.06,2.06]){
      const edge=new T.Mesh(edgeHorizontal,innerEdgeMaterial);
      edge.position.y=y;
      panel.add(edge);
    }
    corridor.add(panel);
  }
  for(const z of [-2.19,2.19]){
    corridor.add(beam([-14,-1.54,z],[24,-1.54,z],.023,0xffbe69,.66));
  }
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
      if(body){[body,interior,sparks,mirror].forEach(dispose);}
      body=shell(s,s.a,s.b,blue,opacity,time,{rows:40});
      mirror=shell(s,s.a,s.b,blue,.045,time,{rows:28,wire:false});
      mirror.scale.y=-.78;mirror.position.y=-3.34;
      interior=particles(s,film?4100:1300,texture,true);
      sparks=particles(s,film?110:44,texture,true);
      sparks.material.size=.13;
      scene.add(body,interior,sparks,mirror);solid=s;
    }
    const hot=warm;
    const ambience=environment.uniforms;
    ambience.moment.value=t;
    ambience.theme.value=stage==='corridor'?1:state.laser ? .91:Math.min(.83,warm*.83);
    ambience.laserX.value=x;
    ambience.laserOn.value=state.laser??0;
    ambience.panelRun.value=stage==='corridor'?1:0;
    blueLight.material.opacity=(stage==='corridor'?.05:.33)*glow;
    amberLight.material.opacity=(stage==='corridor'?.28:(hot*.21))*glow;
    const laserStrength=state.laser??0;
    optics.visible=laserStrength>.35;
    optics.position.x=x;
    laserSource.position.x=x;
    laserSource.material.opacity=laserStrength*.82;
    laserSpark.position.x=x;
    laserSpark.material.opacity=laserStrength*.58;
    const tint=new T.Color(blue).lerp(new T.Color(gold),stage==='cut'?hot*.25:hot);
    body.children[0].material.uniforms.tint.value.copy(tint);
    body.children[0].material.uniforms.alpha.value=opacity*(.5+.5*opening);
    for(const child of body.children.slice(1)){child.material.color.copy(tint);child.material.opacity=glow*opening*.68;}
    body.visible=stage!=='corridor'&&stage!=='sum';
    mirror.visible=body.visible&&stage!=='delta';
    const bluePhase=(stage==='birth'||stage==='shell')*(1-warm);
    projection.position.x=center;
    projection.material.opacity=bluePhase*.36*glow;
    platform.position.x=center;
    platform.material.opacity=bluePhase*.37*glow;
    highlight.position.set(center + .65*Math.sin(t*.8),.72,.32);
    highlight.material.opacity=bluePhase*.5*opening*glow;
    sparks.visible=body.visible;
    sparks.material.opacity=glow*.79;
    sparks.material.color.copy(tint);
    sparks.geometry.setDrawRange(0,Math.round(sparks.geometry.attributes.position.count*density));
    sparks.scale.setScalar(1+(1-opening)*3.4);
    sparks.position.x=center*(1-sparks.scale.x);
    interior.visible=body.visible;
    body.scale.setScalar(.75+.25*opening);body.position.x=center*(1-body.scale.x);
    mirror.children[0].material.uniforms.tint.value.copy(tint);
    mirror.children[0].material.uniforms.alpha.value=.095*glow;
    interior.scale.setScalar(1+(1-opening)*2.8);
    interior.position.set(center*(1-interior.scale.x),0,0);
    interior.material.color.copy(tint);
    interior.material.opacity=glow;
    interior.geometry.setDrawRange(0,Math.round(interior.geometry.attributes.position.count*density));
    fog.material.color.copy(tint);
    fog.geometry.setDrawRange(0,Math.round(fog.geometry.attributes.position.count*density));
    fog.material.opacity=.46*glow;
    fog.position.x=(t*.32)%7;
    corridor.visible=stage==='corridor'||(!film&&Boolean(state.backdrop));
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
          dynamic.add(beam([x,0,-5.05],[x,0,3.1],.014,0xffedbd,.94),
            beam([x,0,-5.05],[x,0,3.1],.045,0xff9729,.29),
            beam([x,0,-5.05],[x,0,3.1],.096,0xff741c,.095),
            beam([x,0,-5.05],[x,0,3.1],.18,0xff8625,.039));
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
      const travel=state.travel??-12;
      camera.position.set(travel,.72,1.17+.48*Math.sin(travel*.22));
      target.set(20,.95,-.24);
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
