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

export const titles = ['6からスタート','6個から14個へ','数がどんどん大きくなる','なぜ2が特別？','2からの距離を比べる','距離は毎回3倍','何番目でも求められる','まとめ'];
const longCuts = [0,8,20,35,48,65,77,87,90];
const shortCuts = [0,3,8,12,19,24,29,30];
const shortOrder = [0,1,3,4,5,6,7];
export const exampleTerms = terms(example, 4);
export const distances = exampleTerms.map(value => value - 2);
export const blockExample = {start:exampleTerms[0], groups:example.p, removed:-example.q};
export const blockTotal = blockExample.start*blockExample.groups;
export const blockResult = blockTotal-blockExample.removed;
export const blockStep = (u:number) => u<.17?0:u<.46?1:u<.76?2:3;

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
    case 0: return at('a_{n+1}=\\textcolor{#80edff}{3}a_n\\textcolor{#80edff}{-4}', '最初の数は6。「3倍して4を引く」をくり返そう。',short ? undefined : 'a_1=6');
    case 1: {
      const step=blockStep(u);
      const {start,groups,removed}=blockExample;
      if(step===0)return at(String(start),'まず、光るブロックを6個並べる。');
      if(step===1)return at(Array(groups).fill(start).join('+')+'='+blockTotal,'同じ6個の列をあと2列作る。6個が3組で18個。');
      const subtraction=blockTotal+'-'+removed;
      if(step===2)return at(subtraction,'色を変えた4個だけを取り出す。');
      return at(subtraction+'='+blockResult,'残ったのは、6個・6個・2個。次の数は14。');
    }
    case 2: return at('6,\\;14,\\;38,\\;110,\\;\\ldots','6、14、38、110。たとえば10番目を一度に求められる？');
    case 3:
      if (u < .35) return at('c=3c-4','「3倍して4を引く」と元に戻る数を c とおこう。');
      if (u < .55) return at('2c=4','右の 3c から左の c を引くと 2c。2c が4なら c は2。');
      return at('\\textcolor{#ffd58b}{c=2}','2 → 6 → 2。元に戻るこの2を「固定点」と呼ぶ。','3\\cdot2-4=2');
    case 4: {
      const n = u < .39 ? 0 : u < .70 ? 1 : 2;
      return at(exampleTerms[n]+'-2='+distances[n],n===0?'6は、2から右に4。まずこの距離を見ておこう。':'2からの距離は '+distances[n-1]+' → '+distances[n]+'。前の距離の3倍だ。',n===0 ? undefined : distances[n-1]+'\\xrightarrow{\\times 3}'+distances[n]);
    }
    case 5:
      if (u < .32) return at('a_{n+1}-2=3(a_n-2)','次の数から2を引くと 3aₙ−6。これは前の数と2の差の3倍。','3a_n-4-2=3a_n-6');
      if (u < .61) return at('b_n=a_n-2','「元の数 − 2」を bₙ と呼ぼう。最初は 6 − 2 = 4。','b_1=6-2=4');
      return at('b_{n+1}=3b_n','4、12、36、108。毎回同じ数を掛けて進むので「等比数列」。','4,\\;12,\\;36,\\;108,\\;\\ldots');
    case 6:
      if (u < .46) return at('b_n=4\\cdot3^{n-1}','最初は4。2番目なら3を1回、n番目なら n−1 回掛ける。');
      return at('\\boxed{a_n=4\\cdot3^{n-1}\\textcolor{#ffd58b}{+2}}','求めたのは2からの差。最後に2を足せば、元の数になる。',String.raw`a_2=12+2=14`);
    default: return at(String.raw`6,14,38\;\longrightarrow\;4,12,36`,'2を引いて3倍の規則を見つけ、最後に2を足す。');
  }
}
