import assert from 'node:assert/strict';
import {derivative,trace,tip,TAU} from './math.mjs';
import {frame} from './timeline.mjs';

const equal=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
const dot=(a,b)=>a.x*b.x+a.y*b.y;
const atZero=[[1,0],[0,1],[-1,0],[0,-1],[1,0]];
const q=Math.sqrt(.5), atQuarter=[[q,q],[-q,q],[-q,-q],[q,-q],[q,q]];
for(const [t,expected] of [[0,atZero],[Math.PI/4,atQuarter]]){
  for(const [n,[x,y]] of expected.entries()){
    const v=derivative(t,n);
    equal(v.x,x);equal(v.y,y);equal(v.magnitude,1);
    equal(dot(v,derivative(t,n+1)),0);
  }
}
for(const omega of [1,2,.5,-1,0]) for(const R of [1,2.25]) for(const t of [0,.71,3.4]){
  const p=derivative(t,0,R,omega);
  for(let n=0;n<=12;n++){
    const v=derivative(t,n,R,omega), next=derivative(t,n+1,R,omega);
    const fourth=derivative(t,n+4,R,omega);
    const later=derivative(t+.15,n,R,omega);
    equal(next.x,-omega*v.y);equal(next.y,omega*v.x);
    equal(v.magnitude,R*Math.abs(omega)**n);
    equal(fourth.x,omega**4*v.x);equal(fourth.y,omega**4*v.y);
    equal(later.x,v.x*Math.cos(.15*omega)-v.y*Math.sin(.15*omega));
    equal(later.y,v.x*Math.sin(.15*omega)+v.y*Math.cos(.15*omega));
    if(omega!==0){
      const points=trace(t,t+TAU/Math.abs(omega),n,R,omega);
      equal(points[0][0],points.at(-1)[0]);equal(points[0][1],points.at(-1)[1]);
      for(const point of points) equal(Math.hypot(...point),v.magnitude);
      assert.ok(trace(t,t+.1,n,R,omega).length<points.length);
    }else assert.deepEqual(trace(t,t+1,n,R,omega),[]);
  }
  const [ax,ay]=tip(t,2,R,omega,1);
  equal(ax-p.x,-p.x*omega**2);equal(ay-p.y,-p.y*omega**2);
}
for(const [start,portrait] of [[20,false],[32,false],[44,false],[77,false],[4.45,true],[8,true],[13,true],[24,true]]){
  const a=frame(start,portrait), b=frame(start+.5,portrait);
  equal(a.t,b.t);assert.ok(b.rotation>a.rotation);
}
console.log('OK: unit circle, phase, signed angular speed, scaling, centripetal direction, traces, and both film timelines');
