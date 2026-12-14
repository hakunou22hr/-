import { ready } from './cinema'
import './style.css'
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
  flight,
  clamp,
} from './math'
import { world, hits } from './world'
import { lab } from './lab'
const draw = world($('space')),
  copy = $('copy'),
  room = $('room'),
  seek = $('seek'),
  chapter = $('chapter')
let short = location.search.includes('30'),
  playing = false,
  time = 0,
  last,
  poster = true,
  cc = true,
  marks,
  duration
const long = [0, 8, 19, 36, 59, 80, 87, 90],
  names = [
    '黒板の中へ',
    '分数の回廊',
    '部分分数分解',
    '連鎖する相殺',
    '収束点への飛行',
    '極限の証明',
    '教室へ',
  ]
const pair = (k) =>
  '\\left(' + (k === 1 ? '1' : F(k)) + '-' + F(k + 1) + '\\right)'
const original = [1, 2, 3, 4].map((k) => F(k + '\\cdot ' + (k + 1)))
const result = sum + A + '=1',
  sn = 'S_n=1-' + B
let html
function render() {
  let j = marks.findLastIndex((v) => time >= v)
  j = Math.min(6, j)
  const t = poster
    ? 12
    : long[j] +
      ((time - marks[j]) / (marks[j + 1] - marks[j])) * (long[j + 1] - long[j])
  chapter.value = j
  seek.value = time
  $('time').textContent = time.toFixed(1) + ' / ' + duration + ' 秒'
  $('scene').textContent = poster ? '' : '0' + (j + 1) + '　' + names[j]
  const classroom = !poster && (j === 0 || j === 6)
  room.hidden = !classroom
  if (!classroom || (t > 6 && t < 8)) draw(t, short, poster)
  $('wall').hidden = classroom || poster
  let text = '',
    caption = '',
    size = 1,
    y = 50,
    tilt = 0
  const br = short ? '<br>' : ''
  if (classroom) {
    const opening = j === 0,
      p = opening ? clamp(t / 5.4) : 1
    const zoom = opening
      ? 1 + 0.58 * (t / 8) ** 2 + 12 * clamp((t - 6.35) / 1.65) ** 4
      : 1 + 2.7 * clamp(88.15 - t) ** 3
    room.style.transform = 'scale(' + zoom + ')'
    room.style.opacity = opening ? clamp(8 - t) : 1
    const chalk = $('chalk')
    if (chalk.dataset.scene !== String(j) + short) {
      chalk.dataset.scene = String(j) + short
      chalk.innerHTML = opening
        ? M(
            original.slice(0, 3).join('+') +
              '+\\cdots' +
              (short ? '' : '+' + A + '+\\cdots'),
          )
        : gold(result)
    }
    chalk.style.clipPath = 'inset(0 ' + 100 * (1 - p) + '% 0 0)'
    chalk.style.textShadow =
      '0 0 ' + (opening ? clamp(t - 4.5) : 1) * 18 + 'px #41deff'
    const teacher = $('teacher')
    const ink = chalk.firstElementChild
    const length =
      ink.getBoundingClientRect().width / chalk.getBoundingClientRect().width
    const edge =
      (short ? 34 : 28) + (short ? 40 : 57) * (0.5 + (p - 0.5) * length)
    chalk.style.clipPath =
      'inset(0 ' + (50 - 100 * (p - 0.5) * length) + '% 0 0)'
    teacher.style.left = edge - 11.6 + (opening ? 0 : 1.5) + '%'
    teacher.style.top = (opening ? 33 + 1.1 * sin(t * 14) : 35) + '%'
    caption = opening
      ? '無限に足し続けたとき、' +
        (short ? '\n' : '') +
        'その和はどこへ向かうのか？'
      : ''
  } else if (!poster && j === 1) {
    caption =
      '項は小さくなる。' +
      (short ? '\n' : '') +
      'しかし、それだけでは収束するとは限らない。'
    text =
      t > 13
        ? M(
            [2, 6, 12, 20, 30].map((d) => F(d)).join('\\quad ') +
              '\\quad\\cdots',
          )
        : ''
    size = 0.83
  } else if (!poster && j === 2) {
    if (t < 23) {
      text = M(A)
      size = 1.25 + (t - 19) * 0.18
      tilt = 29 * sin((t - 19) * 1.55)
      caption = '隣り合う二つの数に注目しよう。'
    } else if (t < 26) {
      const offset =
        clamp((24.4 - t) / 1.4) * 0.06 -
        (short ? 0.22 : 0.63) * Math.sin((Math.PI * (t - 23)) / 3)
      text =
        '<span style="display:inline-block;transform:translateX(' +
        offset +
        'em)">' +
        pos(F('n')) +
        '</span><span style="display:inline-block;transform:translateX(-' +
        offset +
        'em)">' +
        neg('-' + B) +
        '</span>'
      size = 1.65
      if (t < 23.16) text = ''
      caption = '一つの分数を、二つの分数の差へ。'
    } else if (t < 33) {
      size = short ? 0.87 : 1
      const k = t < 28 ? 1 : t < 31 ? 2 : 3
      text = proof()[k - 1] + '<br>' + M('=') + proof()[k]
      caption = [
        '',
        '通分して、分母をそろえる。',
        '分子をまとめると、正負の n が消える。',
        '分子には 1 だけが残る。',
      ][k]
    } else {
      text = M(A + '=') + split()
      caption = 'これが部分分数分解。'
    }
  } else if (!poster && j === 3) {
    if (t < 39) {
      text =
        M('S_4=' + original.slice(0, 2).join('+')) +
        br +
        M('+' + original.slice(2).join('+'))
      caption = 'まず、第4項までの和を考える。'
      size = 0.85
    } else if (t < 50) {
      const k = hits.findIndex((h) => t < h + 0.55),
        d = k + 2,
        dt = hits[k] - t
      const term = (i) =>
        M('(') + (i === 1 ? pos('1') : pos(F(i))) + neg('-' + F(i + 1)) + M(')')
      if (t < 41.5) {
        text =
          term(1) + M('+') + term(2) + br + M('+') + term(3) + M('+') + term(4)
        size = short ? 0.65 : 0.68
        caption = '4つの項を、それぞれ分解する。'
      } else if (k < 3) {
        let shift = clamp(dt / (k === 0 ? 2.5 : 1.3)) * (short ? 1.3 : 2.65)
        const span = (a, x) =>
          '<span style="display:inline-block;transform:translateX(' +
          x +
          'em)">' +
          a +
          '</span>'
        text =
          dt > 0
            ? span(pos('+' + F(d)), -shift) + span(neg('-' + F(d)), shift)
            : dt > -0.17
              ? ''
              : gold('-' + F(d) + '+' + F(d) + '=0')
        size = 1.24
        caption = '同じ大きさで符号が逆の項を相殺する。'
      } else text = gold('S_4=1-' + F(5) + '=' + F(5, 4))
    } else if (t < 52.6) {
      text = gold('S_4=1-' + F(5) + '=' + F(5, 4))
      caption = '両端の項だけが残った。'
    } else if (t < 56.4) {
      text =
        M('S_n=' + pair(1) + '+' + pair(2)) +
        '<br>' +
        M('+' + pair(3) + '+\\cdots+\\left(' + F('n') + '-' + B + '\\right)')
      size = short ? 0.54 : 0.78
      caption = '第 n 項まででも、中間の項が消える。'
    } else {
      text = gold(sn)
      caption = '有限の部分和が求まった。'
    }
  } else if (!poster && j === 4) {
    const { n, z, x } = flight(t),
      moving = (t - 59) % 3.5 < 1.05
    y = 27
    size = 0.86
    text = moving
      ? M(sn)
      : M('S_{' + n + '}=' + F(n + 1, n) + '=' + x) +
        '<br>' +
        gold('1-S_{' + n + '}=' + F(n + 1))
    caption =
      (z > 1 ? '×' + z + '　拡大　' : '') +
      (short ? '残りの距離は正。' : 'どの有限の n でも、1 までの距離は正。')
  } else if (!poster && j === 5) {
    if (t < 82) {
      text = M(L + B + '=0')
      caption = '項数を増やすと、残りの距離は 0 に近づく。'
    } else if (t < 84.7) {
      text =
        M(L + 'S_n=') +
        br +
        M(L + '\\left(1-' + B + '\\right)') +
        '<br>' +
        gold('=1-0=1')
      size = 0.84
    } else {
      text = gold(result)
      size = short ? 1 : 1.28
      caption = '無限に足し続けても、その和は1に収束する。'
    }
  }
  if (text !== html) {
    copy.innerHTML = text
    html = text
  }
  if (short && j === 4) size = 0.78
  if (text)
    size = Math.min(
      size,
      (0.94 * $('stage').clientWidth) /
        Math.max(
          copy.offsetWidth,
          ...Array.from(copy.querySelectorAll('.katex'), (e) => e.offsetWidth),
        ),
    )
  copy.classList.toggle(
    'free',
    (j === 2 && t >= 23 && t < 26) ||
      (j === 3 &&
        t >= 41.5 &&
        t < 50 &&
        hits.every((h) => t < h || t > h + 0.55)) ||
      (j === 5 && t > 84.7),
  )
  copy.style.top = 2 * y - 100 + '%'
  copy.style.transform =
    'perspective(800px) rotateY(' + tilt + 'deg) scale(' + size + ')'
  $('cap').textContent = cc ? caption : ''
}
const { sin } = Math
function play(on) {
  playing = on
  $('play').textContent = on ? 'Ⅱ 停止' : '▶ 再生'
  if (on) {
    if (time >= duration) time = 0
    poster = false
    $('poster').hidden = true
    last = performance.now()
  }
  render()
}
function frame(now) {
  if (playing) {
    time = Math.min(
      duration,
      time + (Math.max(0, now - last) * parseFloat($('speed').value)) / 1000,
    )
    last = now
    if (time === duration) play(false)
    else render()
  }
  requestAnimationFrame(frame)
}
function init() {
  marks = short ? [0, 3, 7, 13, 20, 27, 29.1, 30] : long
  duration = marks[7]
  seek.max = duration
  chapter.innerHTML = names
    .map(
      (v, i) =>
        '<option value="' + i + '">0' + (i + 1) + '　' + v + '</option>',
    )
    .join('')
  $('stage').classList.toggle('short', short)
  $('edition').textContent = short ? '横 90秒へ' : '縦 30秒へ'
  time = 0
  poster = true
  $('poster').hidden = false
  play(false)
}
function go(x) {
  time = x
  poster = false
  $('poster').hidden = true
  last = performance.now()
  render()
}
seek.oninput = () => go(+seek.value)
chapter.onchange = () => go(marks[chapter.value])
$('poster').onclick = $('play').onclick = () => play(!playing)
$('reset').onclick = () => {
  time = 0
  play(true)
}
$('edition').onclick = () => {
  short = !short
  history.replaceState(null, '', short ? '?v=30' : '?v=90')
  init()
}
$('cc').onclick = () => {
  cc = !cc
  $('cc').textContent = '字幕 ' + (cc ? 'ON' : 'OFF')
  render()
}
$('full').onclick = async () => {
  const p = $('player')
  if (document.fullscreenElement) await document.exitFullscreen()
  else
    try {
      await p.requestFullscreen()
    } catch {
      p.classList.toggle('expand')
    }
}
window.addEventListener('resize', render)
init()
lab()
ready
  .then(() => {
    render()
    $('error').textContent = ''
  })
  .catch(() => {
    $('error').textContent =
      '一部の背景を読み込めません。簡易映像で再生します。'
  })
requestAnimationFrame(frame)
if (location.hash === '#lab') $('lab').scrollIntoView()
