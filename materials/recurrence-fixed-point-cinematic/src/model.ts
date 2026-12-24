export const example = { a: 6, p: 3, q: -4 };
export const terms = ({a,p,q}: typeof example, count = 6) => {
  const values = [a];
  for (let n = 1; n < count; n++) values.push(p * values[n-1] + q);
  return values;
};

export function fixedPoint(p: number, q: number) {
  if (p === 1) return {kind: q === 0 ? 'all' : 'none'} as const;
  return {kind: 'one', value: q / (1-p)} as const;
}

export function describe(a: number, p: number, c: number) {
  if (a === c) return '初項が固定点と一致するので、すべての項が同じ位置にあります。';
  if (p === 0) return '第2項で固定点に到達し、その後は同じ位置にとどまります。';
  if (p === 1) return 'すべての項が同じ位置にとどまります。';
  if (p === -1) return '固定点の左右を、同じ距離で交互に移動します。';
  if (p < 0) return Math.abs(p) < 1 ? '固定点の左右を交互に移動しながら、近づきます。' : '固定点の左右を交互に移動しながら、遠ざかります。';
  return p < 1 ? '同じ側から固定点へ近づきます。' : '同じ側のまま固定点から遠ざかります。';
}

export const clamp = (x: number, max = 1) => Math.min(max, Math.max(x, 0));
export const ease = (x: number) => {const t = clamp(x); return t*t*(3-2*t)};
export const mix = (a: number, b: number, t: number) => a+(b-a)*t;

export const titles = ['漸化式との遭遇','数列トンネル','急速に巨大化する数列','動かない点 c','2を基準に世界を見る','等比数列への変身','一般項の形成','余韻'];
const longCuts = [0,8,20,35,48,65,77,87,90];
const shortCuts = [0,3,8,12,19,24,29,30];
const shortOrder = [0,1,3,4,5,6,7];
export const exampleTerms = terms(example, 4);
export const distances = exampleTerms.map(value => value - 2);
export const tunnelValues = [6,18,14,42,38,114,110];

export function timeline(time: number, short: boolean) {
  const cuts = short ? shortCuts : longCuts;
  let i = cuts.findIndex((start,index) => time >= start && time < cuts[index+1]);
  if (i < 0) i = cuts.length-2;
  const scene = short ? shortOrder[i] : i;
  const u = clamp((time-cuts[i])/(cuts[i+1]-cuts[i]));
  return {scene, i, u, cuts};
}

type Cue = {tex:string; caption:string; key:string; secondary?:string};
export function cue(scene: number, u: number, short: boolean): Cue {
  const at = (tex:string, caption:string, secondary?:string): Cue => ({tex, caption, secondary, key:scene+tex});
  switch (scene) {
    case 0: return at('a_{n+1}=\\textcolor{#80edff}{3}a_n\\textcolor{#80edff}{-4}', '前の項を3倍して、4を引く。',short ? undefined : 'a_1=6');
    case 1: {
      const n = Math.min(5,Math.floor(u*6)), op = n%2 ? '-4' : '\\times 3';
      return at(tunnelValues[n]+'\\xrightarrow{'+op+'}'+tunnelValues[n+1], n%2 ? '4を引いて、次の項になる。' : 'いまの項を3倍する。');
    }
    case 2: return at('6,\\;14,\\;38,\\;110,\\;\\ldots','何度も計算せずに、第n項を求められるだろうか。');
    case 3:
      if (u < .35) return at('c=3c-4','同じ操作をしても、値が変わらない数を探す。');
      if (u < .55) return at('2c=4','両辺から c を引き、整理する。');
      return at('\\textcolor{#ffd58b}{c=2}','2を3倍して4を引くと、また2になる。','3\\cdot2-4=2');
    case 4: {
      const n = u < .39 ? 0 : u < .70 ? 1 : 2;
      return at(exampleTerms[n]+'-2='+distances[n],'2から右へ '+distances[n]+'。距離は一つ先の項で3倍になる。',n===0 ? undefined : distances[n-1]+'\\xrightarrow{\\times 3}'+distances[n]);
    }
    case 5:
      if (u < .32) return at('a_{n+1}-2=3(a_n-2)','漸化式の両辺から2を引く。');
      if (u < .61) return at('b_n=a_n-2','2からの差を、新しい数列の項にする。','b_1=6-2=4');
      return at('b_{n+1}=3b_n','新しい数列は、初項4、公比3の等比数列。','4,\\;12,\\;36,\\;108,\\;\\ldots');
    case 6:
      if (u < .46) return at('b_n=4\\cdot3^{n-1}','初項4に、3を n−1 回掛ける。');
      return at('\\boxed{a_n=4\\cdot3^{n-1}\\textcolor{#ffd58b}{+2}}','差に2を戻すと、元の数列の一般項になる。');
    default: return at('a_{n+1}-c=p(a_n-c)', short ? '基準を変えると、規則が見える。' : '基準を変えると、等比数列が見える。');
  }
}
