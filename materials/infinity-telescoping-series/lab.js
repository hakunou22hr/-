import {
  $,
  M,
  F,
  A,
  B,
  L,
  sum,
  pos,
  neg,
  gold,
  split,
  proof,
  gap,
  S,
  steps,
} from './math'
const fig = (x) => '<figure>' + x + '</figure>',
  btn = (id, x) => '<button id="' + id + '">' + x + '</button>',
  row = (x) => '<div class="row">' + x + '</div>',
  details = (x, y) => '<details><summary>' + x + '</summary>' + y + '</details>'
const box = (i, x, y) =>
  '<section><small>EXPERIMENT　0' +
  i +
  '</small><h2>' +
  x +
  '</h2>' +
  y +
  '</section>'
function burst(el) {
  const b = el.getBoundingClientRect()
  for (let i = 0; i <= 28; i++) {
    const a = document.createElement('i')
    a.className = 'spark'
    a.style.left = b.x + b.width / 2 + 'px'
    a.style.top = b.y + b.height / 2 + 'px'
    document.body.append(a)
    a.animate(
      [
        { transform: 'scale(1)' },
        {
          transform: i
            ? 'translate(' +
              Math.cos(i * 8) * (45 + i * 3) +
              'px,' +
              Math.sin(i * 8) * (45 + i * 3) +
              'px)'
            : 'scale(32)',
          opacity: 0,
        },
      ],
      550,
    ).onfinish = () => a.remove()
  }
}
function collide(a, b, done) {
  const p = a.getBoundingClientRect(),
    q = b.getBoundingClientRect(),
    x = (q.x - p.x + (q.width - p.width) / 2) / 2,
    y = (q.y - p.y) / 2
  for (const [el, s] of [
    [a, 1],
    [b, -1],
  ]) {
    const anim = el.animate(
      [
        { filter: 'brightness(2)' },
        {
          transform: 'translate(' + s * x + 'px,' + s * y + 'px)',
          filter: 'brightness(4)',
        },
      ],
      { duration: 570, fill: 'forwards' },
    )
    anim.onfinish = () => {
      if (s === 1) burst(el)
      el.style.visibility = 'hidden'
      anim.cancel()
      if (s === 1) done()
    }
  }
}
const Q = [
  [
    F('(n+1)(n+2)'),
    '分母の二つの因数は差が 1。最初の正の項は何になる？',
    split('n+1', 'n+2'),
    F(2) + '-' + F('n+2'),
    F(2),
    [3, 4, 5],
  ],
  [
    F('n(n+2)', 2),
    '差が 2 なので、二つ先の項と相殺する。最初の二つを残そう。',
    split('n', 'n+2'),
    '1+' + F(2) + '-' + F('n+1') + '-' + F('n+2'),
    F(2, 3),
    [3, 4, 5],
  ],
  [
    F('(2n-1)(2n+1)'),
    '二つの逆数の差を通分すると分子は 2。全体を半分にしよう。',
    M(F(2) + '(') + split('2n-1', '2n+1') + M(')'),
    F(2) + '\\left(1-' + F('2n+1') + '\\right)',
    F(2),
    [3, 5, 7],
  ],
]
export function lab() {
  $('lab').innerHTML =
    '<small>INFINITY　 /　 THE DESTINATION OF ONE</small><h2>無限の先にある、1</h2><p>項が 0 に近づくだけでは、和が収束するとは言えません。まず有限個の和を調べましょう。</p>' +
    details(
      '01　逆数の差を通分する',
      '隣り合う整数の差は 1。これを分子に利用します。' +
        proof()
          .map((v, i) => fig((i ? M('=') : '') + v))
          .join(''),
    ) +
    details(
      '02　部分和を作り、両端を残す',
      '第 n 項までを足したものが部分和です。負の項は次の正の項と打ち消し合います。' +
        fig(M('S_n=\\sum_{k=1}^{n}' + F('k(k+1)'))) +
        fig(
          pos('1') +
            neg('-' + F(2)) +
            pos('+' + F(2)) +
            neg('-' + F(3)) +
            M('+\\cdots'),
        ) +
        fig(pos('+' + F('n')) + neg('-' + B)) +
        fig(gold('S_n=1-' + B)),
    ) +
    details(
      '03　部分和の極限をとる',
      '無限級数の和は部分和の極限です。残りの距離は正で、限りなく小さくなります。' +
        fig(M('1-S_n=' + B + '\\to0')) +
        fig(M(L + 'S_n=1-0=1')) +
        fig(gold(sum + A + '=1')),
    ) +
    box(
      1,
      '分数を分解する',
      '<label>n = <output id="nv"></output><input type="range" min="1" max="30" value="3" id="n"></label><div id="parts"></div>' +
        btn('breakup', '分解する'),
    ) +
    box(
      2,
      '相殺チャレンジ',
      '<p>第5項までの和です。和が 0 になる2項をタップしてください。</p><div id="pairs" class="row"></div><output id="score"></output><figure id="feedback" aria-live="polite"></figure>' +
        row(
          btn('auto', '自動再生') +
            btn('next', '1ステップ進む') +
            btn('undo', '元に戻す') +
            btn('clear', 'リセット'),
        ),
    ) +
    box(
      3,
      '1 までの距離を測る',
      '<label>項数 n　<input type="number" id="count" min="1" max="10000" value="4"></label><input type="range" id="log" aria-label="項数（対数目盛）" min="0" max="100000" value="15051"><div id="values"></div><canvas id="graph" aria-label="部分和の数直線、残りの距離の拡大図と部分和のグラフ"></canvas>' +
        row(
          btn('run', '自動増加') +
            btn('mode', '3D表示へ') +
            steps.map((n) => btn('s' + n, n)).join(''),
        ),
    ) +
    box(
      4,
      '面積 1 の長方形を埋める',
      '<p>左から順に、各項の大きさだけ色を塗ります。金色の部分が残りの面積です。</p><div id="area"></div><figure id="remain"></figure>' +
        row(btn('add', '次の項を追加') + btn('again', 'リセット')),
    ) +
    '<small>PRACTICE</small><h2>確認問題</h2>' +
    Q.map(
      ([q, h, d, s, a, ds], i) =>
        '<article><h3>問 ' +
        (i + 1) +
        '　無限級数の和を求めよ。</h3>' +
        fig(M(sum + q)) +
        details('ヒント', h) +
        details(
          '解答・解説',
          '① 部分分数分解' +
            fig(d) +
            '② ' +
            (i === 1 ? '二つ先の' : '次の') +
            '項と相殺' +
            (i === 2 ? '（括弧の中）' : '') +
            '<div id="demo' +
            i +
            '"></div>' +
            btn('demoBtn' + i, '相殺を再生') +
            fig(M('S_n=' + s)) +
            '③ 末尾の分数は 0 に近づく。' +
            fig(gold(L + 'S_n=' + a)),
        ) +
        '</article>',
    ).join('')
  Q.forEach((q, i) => {
    const demo = $('demo' + i),
      button = $('demoBtn' + i)
    function load() {
      demo.innerHTML = q[5]
        .map((n) => fig(neg('-' + F(n)) + pos('+' + F(n))))
        .join('')
    }
    load()
    button.onclick = () => {
      load()
      button.disabled = true
      let k = 0
      function step() {
        const el = demo.children[k++]
        collide(el.firstChild, el.lastChild, () => {
          el.innerHTML = gold('0')
          if (k < 3) step()
          else button.disabled = false
        })
      }
      step()
    }
  })
  let stage = 0
  function parts() {
    const n = +$('n').value
    $('nv').textContent = n
    $('parts').innerHTML =
      fig(M(F(n + '\\cdot ' + (n + 1)))) +
      proof(n, n + 1)
        .slice(0, stage)
        .map((v) => fig(M('=') + v))
        .join('')
    $('breakup').textContent = [
      '分解する',
      '通分する',
      '分子をまとめる',
      '確かめる',
      '最初に戻る',
    ][stage]
    if (stage === 1) {
      burst($('parts').lastChild)
      $('parts')
        .querySelectorAll('span.pos,span.neg')
        .forEach((el, i) =>
          el.animate(
            [
              { transform: 'translateX(' + (i ? -35 : 35) + 'px)', opacity: 0 },
              { transform: 'none' },
            ],
            650,
          ),
        )
    }
  }
  $('n').oninput = () => {
    stage = 0
    parts()
  }
  $('breakup').onclick = () => {
    stage = (stage + 1) % 5
    parts()
  }
  parts()
  let selected,
    removed = [],
    auto = false,
    busy = false,
    timer
  const terms = [1, -2, 2, -3, 3, -4, 4, -5, 5, -6],
    feedback = $('feedback')
  function resetPairs() {
    selected = null
    $('pairs').innerHTML = terms
      .map((n, i) =>
        btn(
          'p' + n,
          i === 0 ? pos('1') : n > 0 ? pos('+' + F(n)) : neg('-' + F(-n)),
        ),
      )
      .join('')
    terms.forEach((n) => {
      const b = $('p' + n)
      b.hidden = removed.includes(Math.abs(n))
      b.onclick = () => choose(n)
    })
    $('score').textContent = '相殺した組　' + removed.length + ' / 4'
    if (removed.length === 4) {
      feedback.innerHTML = gold('S_5=1-' + F(6) + '=' + F(6, 5))
      stop()
    }
  }
  function choose(n) {
    if (busy) return
    if (!selected) {
      selected = n
      $('p' + n).classList.add('active')
      return
    }
    if (n !== -selected) {
      feedback.textContent =
        n === selected
          ? '選択を解除しました。'
          : n * selected > 0
            ? '符号が同じです。正と負を選ぼう。'
            : '大きさが違うので、差が残ります。'
      resetPairs()
      return
    }
    busy = true
    const d = Math.abs(n)
    collide($('p' + n), $('p' + selected), () => {
      busy = false
      removed.push(d)
      feedback.innerHTML = M('-' + F(d) + '+' + F(d) + '=0')
      resetPairs()
      if (auto) timer = setTimeout(next, 650)
    })
  }
  function next() {
    if (busy || removed.length === 4) return
    resetPairs()
    const n = [2, 3, 4, 5].find((x) => !removed.includes(x))
    choose(-n)
    choose(n)
  }
  function stop() {
    auto = false
    clearTimeout(timer)
    $('auto').textContent = '自動再生'
  }
  $('next').onclick = () => {
    stop()
    next()
  }
  $('auto').onclick = () => {
    if (auto) return stop()
    if (removed.length === 4) removed = []
    auto = true
    $('auto').textContent = '停止'
    next()
  }
  for (const id of ['undo', 'clear'])
    $(id).onclick = () => {
      stop()
      if (busy) return
      if (id === 'undo') removed.pop()
      else removed = []
      feedback.textContent = ''
      resetPairs()
    }
  resetPairs()
  let k = 0
  function area() {
    $('remain').innerHTML =
      (k ? '第 ' + k + ' 項　' + M(F(k * (k + 1))) + '<br>' : '') +
      '残り　' +
      gold(k ? F(k + 1) : '1')
  }
  $('add').onclick = () => {
    k++
    const a = document.createElement('i')
    a.style.cssText =
      'width:' +
      100 / (k * (k + 1)) +
      '%;background:hsl(' +
      ((181 + k * 14) % 360) +
      ' 76% 53%)'
    $('area').append(a)
    area()
  }
  $('again').onclick = () => {
    k = 0
    $('area').replaceChildren()
    area()
  }
  area()
  graph()
}
function graph() {
  const c = $('graph'),
    g = c.getContext('2d'),
    log = $('log'),
    count = $('count')
  let three = false,
    n = 4,
    interval
  function update(x) {
    n = Math.max(1, Math.min(10000, Math.round(x) || 1))
    count.value = n
    log.value = Math.log10(n) * 25000
    $('values').innerHTML =
      fig(M('S_n=' + F(n + 1, n) + '\\approx ' + S(n).toFixed(7))) +
      fig(gold('1-S_n=' + F(n + 1)))
    const w = Math.max(315, c.clientWidth),
      h = 335
    c.width = w * 2
    c.height = h * 2
    g.scale(2, 2)
    const a = 38,
      b = w - 38,
      r = b - a
    function line(points, col, width = 1) {
      g.beginPath()
      points.forEach(([x, y]) => g.lineTo(x, y))
      g.strokeStyle = col
      g.lineWidth = width
      g.stroke()
    }
    function label(text, x, y) {
      g.fillStyle = '#daeaff'
      g.font = '13px sans-serif'
      g.fillText(text, x, y)
    }
    function ball(x, y) {
      g.shadowBlur = 14
      g.shadowColor = '#21dfff'
      g.fillStyle = '#aeffff'
      g.beginPath()
      g.arc(x, y, 5, 0, 7)
      g.fill()
      g.shadowBlur = 0
    }
    const z = 10 ** Math.floor(Math.log10((n + 1) / 2))
    for (const [y, m] of [
      [53, 1],
      [132, z],
    ]) {
      const x = b - r * gap(n) * m
      label(m === 1 && y === 53 ? '部分和の位置' : '1 の近く　×' + m, a, y - 23)
      line(
        [
          [a, y],
          [b, y],
        ],
        '#519ddd',
        2,
      )
      line(
        [
          [x, y],
          [b, y],
        ],
        '#ffc458',
        3,
      )
      ball(x, y)
      line(
        [
          [b, y - 8],
          [b, y + 8],
        ],
        '#ffc458',
        2,
      )
      label('1', b, y + 22)
      label(String(+(1 - 1 / m).toFixed(5)), a, y + 22)
    }
    label('部分和のグラフ　横軸 n（対数）', a, 190)
    const project = (x, y, z) => [
      a + (r * (x + 0.25 * z)) / (1 + 0.55 * z),
      308 - (92 * (y + 0.48 * z)) / (1 + 0.55 * z),
    ]
    for (let i = 0; i <= 4; i++) {
      line([project(i / 4, 0, 0), project(i / 4, 1, 0)], '#254261')
      label(10 ** i, a + (i * r) / 4 - 11, 327)
    }
    line(
      [
        [a, 216],
        [b, 216],
      ],
      '#ffa939',
    )
    label('1', 15, 220)
    label('0', 15, 308)
    const points = []
    for (let i = 1; i <= 10000; i += Math.ceil(i * 0.026)) {
      if (i > n) break
      points.push(
        project(Math.log10(i) / 4, S(i), three ? 0.8 * (1 - i / n) : 0),
      )
    }
    const last = project(Math.log10(n) / 4, S(n), 0)
    points.push(last)
    if (three) {
      for (let j = 0; j < 10; j++) {
        const p = j / 10
        line([project(0, 0, p), project(1, 0, p)], '#184865')
        line([project(p, 0, 0), project(p, 0, 1)], '#184865')
      }
      g.shadowColor = '#23aaff'
      g.shadowBlur = 12
      line(points, '#008eff', 6)
    }
    line(points, '#55eaff', 2)
    ball(...last)
  }
  function stop() {
    clearInterval(interval)
    interval = null
    $('run').textContent = '自動増加'
  }
  log.oninput = () => {
    stop()
    update(10 ** (log.value / 25000))
  }
  count.onchange = () => {
    stop()
    update(+count.value)
  }
  steps.forEach(
    (i) =>
      ($('s' + i).onclick = () => {
        stop()
        update(i)
      }),
  )
  $('mode').onclick = () => {
    three = !three
    $('mode').textContent = three ? '2D表示へ' : '3D表示へ'
    update(n)
  }
  $('run').onclick = () => {
    if (interval) return stop()
    if (n === 10000) update(1)
    $('run').textContent = '停止'
    interval = setInterval(() => {
      update(n + Math.ceil(n * 0.08))
      if (n === 10000) stop()
    }, 115)
  }
  window.addEventListener('resize', () => update(n))
  update(4)
}
