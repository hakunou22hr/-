export const MAX = 1_000_000;
export const labels = { finite: '収束', positive: '正の無限大への発散', negative: '負の無限大への発散', oscillation: '振動' };
export const sequences = [
  { tex: '\\frac1n', kind: 'finite', value: n => 1/n, limit: 0, gap: n => 1/n, rule: 'n>1/ε なら、以降のすべての項で 0<1/n<ε。' },
  { tex: '2+\\frac1n', kind: 'finite', value: n => 2+1/n, limit: 2, gap: n => 1/n, rule: '2 との差は 1/n なので、0 に限りなく近づく。' },
  { tex: 'n', kind: 'positive', value: n => n, rule: 'どんな基準値 M に対しても n>M なら、以降のすべての項が M を超える。' },
  { tex: 'n^2', kind: 'positive', value: n => n*n, rule: 'M≥0 に対して n>√M を取れば、以降のすべての項が M を超える。' },
  { tex: '-n', kind: 'negative', value: n => -n, rule: 'n>−M なら、以降のすべての項で −n<M。' },
  { tex: '-n^2', kind: 'negative', value: n => -n*n, rule: 'M≤0 に対して n>√(−M) を取れば、以降のすべての項が M より小さい。' },
  { tex: '(-1)^n', kind: 'oscillation', value: n => n%2 ? -1 : 1, parity: true, rule: '奇数項は −1、偶数項は 1。二つの部分列が異なる値にとどまる。' },
  { tex: '\\frac{(-1)^n}{n}', kind: 'finite', value: n => (n%2 ? -1 : 1)/n, limit: 0, gap: n => 1/n, parity: true, rule: '符号が交互でも、絶対値は 1/n。振れ幅が縮むので 0 に収束する。' },
  { tex: '\\left(\\frac12\\right)^n', kind: 'finite', value: n => 2**(-n), limit: 0, gap: n => 2**(-n), exponential: -1, rule: '一項進むごとに 1/2 倍になる。n>log₂(1/ε) なら 2⁻ⁿ<ε。' },
  { tex: '2^n', kind: 'positive', value: n => 2**n, exponential: 1, rule: 'M>0 に対して n>log₂ M なら、以降のすべての項で 2ⁿ>M。' },
  { tex: '(-2)^n', kind: 'oscillation', value: n => (n%2 ? -1 : 1)*2**n, exponential: 1, parity: true, rule: '偶数項は +∞、奇数項は −∞ に向かう。数列全体はいずれにも発散せず、振動する。' },
  { tex: '3', kind: 'finite', value: () => 3, limit: 3, gap: () => 0, rule: 'すべての項が 3。3 との差は常に 0。' },
];
export const result = s => ({ finite: String(s.limit), positive: '+∞', negative: '−∞', oscillation: '存在しない' })[s.kind];
export const limitTex = s => s.kind === 'oscillation' ? '\\text{極限は存在しない}' :
  '\\displaystyle\\lim_{n\\to\\infty}'+s.tex+'='+({ finite: s.limit, positive: '+\\infty', negative: '-\\infty' })[s.kind];
export function firstTail(s, epsilon, threshold) {
  if (s.kind === 'finite') {
    if (s === sequences[11]) return 1;
    return 1 + Math.floor(s.exponential ? Math.log2(1/epsilon) : 1/epsilon);
  }
  if (s.kind === 'oscillation') return null;
  const bound = s.kind === 'positive' ? threshold : -threshold;
  if (bound < 1) return 1;
  if (s.exponential) return 1 + Math.floor(Math.log2(bound));
  return 1 + Math.floor(s === sequences[3] || s === sequences[5] ? Math.sqrt(bound) : bound);
}
export function valueText(s, n) {
  const value = s.value(n);
  if (s.exponential && (!Number.isFinite(value) || value === 0 || n>35)) {
    return (s.parity && n%2 ? '−' : '') + '2^' + (n*s.exponential);
  }
  return format(value);
}
export const format = x => x !== 0 && (Math.abs(x)<.0001 || Math.abs(x)>=1e9)
  ? x.toExponential(4) : Number(x.toPrecision(8)).toLocaleString('en-US', { maximumFractionDigits: 8 });
export const times = [0,10,35,55,78,98,118,138,150];
export const shortTimes = [0,3,8,11,15,19,22,27,30];
export const names = ['無限への入口','極限0','高さ2への収束','正の無限大','負の無限大','振動','振動と収束','数列の未来'];
export const sceneSequences = [0,0,1,3,5,6,7,0];
const milestones = [1,10,100,1000,10000,MAX];
export function frameAt(seconds, portrait = false) {
  const cuts = portrait ? shortTimes : times;
  const scene = Math.max(0, cuts.findLastIndex(t => t<=seconds && t<cuts.at(-1)));
  const progress = Math.max(0, Math.min(1, (seconds-cuts[scene])/(cuts[scene+1]-cuts[scene])));
  const n = scene===3 || scene===4 ? Math.floor(1+104*progress) :
    scene===5 || scene===6 ? 1+Math.floor(23*progress) :
    scene===2 && progress<.32 ? 1+Math.floor(progress*12) : milestones[Math.min(5,Math.floor(progress*6))];
  return { scene, progress, n, time: times[scene]+progress*(times[scene+1]-times[scene]), portrait, sequence: sceneSequences[scene] };
}

export function plottedValue(s,n) {
  if (s.kind !== 'positive' && s.kind !== 'negative' && s !== sequences[10]) return s.value(n);
  const value=s.value(n);
  if (Number.isFinite(value)) return Math.sign(value)*Math.log1p(Math.abs(value))*Math.LOG10E;
  return (value < 0 ? -1 : 1)*n*Math.log10(2);
}

export function scaleFor(scene,n) {
  return scene===1 ? Math.min(1000,Math.max(1,10**Math.floor(Math.log10(n)-1))) : 1;
}
