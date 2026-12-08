export const solids = {
  organic: {name:'不規則な立体', a:0, b:4, rx:x=>Math.sqrt(0.64+0.36*x), ry:x=>0.91+0.22*x-0.06*x*x, sides:64,
    area:x=>Math.PI*Math.sqrt(0.64+0.36*x)*(0.91+0.22*x-0.06*x*x), shape:'楕円'},
  cylinder: {name:'円柱', a:0, b:3, rx:()=>Math.sqrt(4/Math.PI), ry:()=>Math.sqrt(4/Math.PI), sides:64, area:()=>4, primitive:x=>4*x, shape:'円'},
  cone: {name:'円すい', a:0, b:2, rx:x=>x/Math.sqrt(Math.PI), ry:x=>x/Math.sqrt(Math.PI), sides:64, area:x=>x*x, primitive:x=>x**3/3, shape:'円'},
  sphere: {name:'球（半径1.5）', a:-1.5, b:1.5, rx:x=>Math.sqrt(Math.max(0,2.25-x*x)), ry:x=>Math.sqrt(Math.max(0,2.25-x*x)), sides:64, area:x=>Math.PI*(2.25-x*x), primitive:x=>Math.PI*(2.25*x-x**3/3), shape:'円'},
  square: {name:'正方形断面', a:0, b:3, rx:x=>0.6+0.2*x, ry:x=>0.6+0.2*x, sides:4, area:x=>2*(0.6+0.2*x)**2, primitive:x=>(10/3)*(0.6+0.2*x)**3, shape:'正方形'},
};
solids.organic.primitive = x => {
  const u = 0.64 + 0.36*x;
  const c = 0.64, d = 0.36;
  const p = [0.91-0.22*c/d-0.06*(c/d)**2, 0.22/d+0.12*c/d**2, -0.06/d**2];
  return Math.PI/d * p.reduce((sum,coefficient,k)=>sum+coefficient*u**(k+1.5)/(k+1.5),0);
};
export const volume = (solid, a, b) => solid.primitive(b)-solid.primitive(a);
export const samples = (solid, n, fraction) => {
  const dx = (solid.b-solid.a)/n;
  return Array.from({length:n},(_,i)=>({x:solid.a+i*dx, point:solid.a+(i+fraction)*dx, dx}));
};
