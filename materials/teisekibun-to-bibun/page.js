import katex from 'katex';
import 'katex/dist/katex.min.css';
import './graphs.js';

const tex = String.raw;
const X = tex`\textcolor{#ffda88}{x}`;
const T = tex`\textcolor{#8fddff}{t}`;
const original = tex`F(x)=\int_0^{${X}}(${X}-${T})\cos ${T}\,d${T}`;
const methods = [
  [
    ['問題', [original], '積分の中では t を動かし、x を固定する。導関数を求めるときには x を動かす。'],
    ['積分を２つに分ける', [tex`F(x)=`, tex`\int_0^x ${X}\cos t\,dt-\int_0^x t\cos t\,dt`], '分配法則で被積分関数を２項に展開し、定積分の線形性を使う。'],
    ['x を積分の外へ出す', [tex`F(x)=${X}\int_0^x\cos t\,dt-\int_0^x t\cos t\,dt`], 't について積分するとき、x は定数倍として外へ出せる。'],
    ['積の微分法を使う', [tex`F'(x)=\int_0^x\cos t\,dt`, tex`+x\frac{d}{dx}\int_0^x\cos t\,dt-\frac{d}{dx}\int_0^x t\cos t\,dt`], '第１項に (xA(x))′ = A(x) + xA′(x) を使う。'],
    ['正負の同じ項が相殺する', [tex`F'(x)=[\sin t]_0^x`, tex`\htmlClass{cancel-positive}{\textcolor{#ffda88}{+x\cos x}}\;\htmlClass{cancel-negative}{\textcolor{#8fddff}{-x\cos x}}`, tex`\htmlClass{arrival}{+x\cos x-x\cos x=0}`], '微積分の基本定理で、上端 x を代入した cos x と x cos x が現れる。符号が逆なので２項の和は 0。', true],
    ['導関数', [tex`F'(x)=\sin x`], '残った [sin t]₀ˣ は sin x − sin 0。sin 0 = 0 より sin x になる。'],
  ],
  [
    ['問題', [original], 'x を固定して t で部分積分し、得られた F(x) を最後に微分する。'],
    ['部分積分の公式', [tex`\int_a^b f(t)g'(t)\,dt=[f(t)g(t)]_a^b`, tex`-\int_a^b f'(t)g(t)\,dt`], '積の微分 (fg)′ = f′g + fg′ を積分して整理すると得られる。'],
    ['微分する側と積分する側', [tex`\textcolor{#a7e7bb}{f(t)=x-t},\quad\textcolor{#8fddff}{g'(t)=\cos t}`, tex`\textcolor{#a7e7bb}{f'(t)=-1},\quad\textcolor{#8fddff}{g(t)=\sin t}`], 't で微分すると x は定数なので f′(t) = −1。cos t の原始関数として sin t を選ぶ。'],
    ['公式に代入する', [tex`F(x)=[(x-t)\sin t]_0^x`, tex`-\int_0^x(-1)\sin t\,dt`], '残る積分の符号は −(−1) で正。sin t の原始関数は −cos t。'],
    ['上下の境界項が消える', [tex`\htmlClass{boundary}{F(x)=\textcolor{#ffa195}{(x-x)}\sin x - (x-0)\textcolor{#ffa195}{\sin 0}}`, tex`\htmlClass{boundary}{+[-\cos t]_0^x}`, tex`\htmlClass{arrival}{\begin{gathered} x-x=0,\quad\sin 0=0\\ F(x)=[-\cos t]_0^x \end{gathered}}`], '上端では (x − x) が 0。下端では sin 0 が 0。どちらの積も 0 になる。', true],
    ['積分を計算し、最後に微分する', [tex`F(x)=1-\cos x`, tex`F'(x)=\sin x`], '−cos x − (−cos 0) = 1 − cos x。これを x で微分すると sin x。'],
  ],
];

const get = (id) => document.getElementById(id);
const math = (formula, element) => katex.render(formula, element, {
  displayMode: true,
  throwOnError: true,
  trust: ({ command }) => command === '\\htmlClass',
});
document.querySelectorAll('[data-tex]').forEach((element) => math(element.dataset.tex, element));

let method = 0;
let step = 0;
let timer;
const stepMath = get('step-math');
function animateTerms() {
  stepMath.classList.remove('animating');
  stepMath.getBoundingClientRect();
  stepMath.classList.add('animating');
}
function showStep() {
  const [title, formulas, reason, animated] = methods[method][step];
  get('step-label').textContent = `ステップ ${step + 1} / ${methods[method].length}`;
  get('step-title').textContent = title;
  stepMath.classList.remove('animating');
  stepMath.replaceChildren(...formulas.map((formula) => {
    const row = document.createElement('div');
    math(formula, row);
    return row;
  }));
  get('reason').textContent = reason;
  get('why').open = false;
  get('replay').hidden = !animated;
  get('back').disabled = step === 0;
  get('next').disabled = step === methods[method].length - 1;
  if (animated) animateTerms();
}
function stop() {
  clearInterval(timer);
  timer = undefined;
  get('auto').textContent = 'ステップ再生';
}
function move(delta) {
  stop();
  step += delta;
  showStep();
}
get('back').onclick = () => move(-1);
get('next').onclick = () => move(1);
get('replay').onclick = animateTerms;
get('auto').onclick = () => {
  if (timer !== undefined) {
    stop();
    return;
  }
  const last = methods[method].length - 1;
  if (step === last) {
    step = 0;
    showStep();
  }
  get('auto').textContent = '一時停止';
  timer = setInterval(() => {
    step += 1;
    showStep();
    if (step === last) stop();
  }, 4800);
};
const switches = document.querySelectorAll('[data-method]');
switches.forEach((button) => {
  button.onclick = () => {
    stop();
    method = Number(button.dataset.method);
    step = 0;
    switches.forEach((item) => item.setAttribute('aria-pressed', item === button));
    showStep();
  };
});
get('compare-toggle').onclick = (event) => {
  const comparison = get('comparison');
  comparison.hidden = !comparison.hidden;
  event.currentTarget.setAttribute('aria-expanded', !comparison.hidden);
};
showStep();

const frame = document.querySelector('iframe.yt');
const youtube = 'https://www.youtube.com';
document.querySelectorAll('[data-time]').forEach((button) => {
  button.onclick = () => {
    const command = (func, args) => {
      frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), youtube);
    };
    command('seekTo', [Number(button.dataset.time), true]);
    command('playVideo', []);
    frame.scrollIntoView({ block: 'center' });
  };
});

const liveFilm = document.querySelector('#live-wide');
document.querySelectorAll('[data-film-time]').forEach((button) => {
  button.onclick = () => {
    liveFilm.currentTime = Number(button.dataset.filmTime);
    liveFilm.scrollIntoView({ block: 'center' });
  };
});
