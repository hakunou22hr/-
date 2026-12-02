export const TAU = 2 * Math.PI;
export const colors = ['#50bcff','#5eff9d','#ff626c','#ca89ff','#ffdb82'];
export const names = ['位置','速度','加速度','躍度'];
export const terms = [['\\cos t','\\sin t'],['-\\sin t','\\cos t'],['-\\cos t','-\\sin t'],['\\sin t','-\\cos t']];
export const clamp = x => Math.max(0, Math.min(1, x));
export const ease = x => { const u = clamp(x); return u*u*(3-2*u); };

export function derivative(t, n, R=1, omega=1) {
  const magnitude = R * Math.pow(Math.abs(omega), n);
  const angle = omega*t + Math.sign(omega)*n*Math.PI/2;
  return { x: magnitude*Math.cos(angle), y: magnitude*Math.sin(angle), magnitude };
}

export function tip(t, n, R, omega, physical=0) {
  const v = derivative(t,n,R,omega);
  const p = derivative(t,0,R,omega);
  return [v.x + (n ? p.x*physical : 0), v.y + (n ? p.y*physical : 0)];
}

export function trace(start, end, n, R, omega, physical=0) {
  if (end <= start || omega === 0) return [];
  const stop = Math.min(end,start+TAU/Math.abs(omega));
  const steps = Math.max(1,Math.ceil((stop-start)*Math.abs(omega)*23));
  return Array.from({length:steps+1},(_,i)=>tip(start+(stop-start)*i/steps,n,R,omega,physical));
}
