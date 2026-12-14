import katex from 'katex'
import 'katex/dist/katex.min.css'
export const $ = (id) => document.getElementById(id),
  F = (d, a = 1) => '\\dfrac{' + a + '}{' + d + '}',
  A = F('n(n+1)'),
  B = F('n+1'),
  L = '\\lim_{n\\to\\infty}',
  sum = '\\sum_{n=1}^{\\infty}',
  gap = (n) => 1 / (n + 1),
  S = (n) => n / (n + 1),
  steps = [1, 4, 9, 99, 999, 9999],
  clamp = (x) => Math.min(1, Math.max(0, x))
const cache = new Map()
export function M(s) {
  if (!cache.has(s)) {
    if (cache.size > 450) cache.clear()
    cache.set(
      s,
      katex.renderToString('\\displaystyle ' + s, { output: 'htmlAndMathml' }),
    )
  }
  return cache.get(s)
}
export const pos = (x) => '<span class="pos">' + M(x) + '</span>',
  neg = (x) => '<span class="neg">' + M(x) + '</span>',
  gold = (x) => '<span class="gold">' + M(x) + '</span>'
export const split = (n = 'n', d = 'n+1') => pos(F(n)) + neg('-' + F(d))
export function proof(n = 'n', d = 'n+1') {
  const q = n == 'n' ? 'n(n+1)' : n + '\\cdot ' + d
  return [
    split(n, d),
    pos(F(q, d)) + neg('-' + F(q, n)),
    M(
      F(
        q,
        '(' +
          (n == 'n' ? '\\textcolor{#75ffce}{n}+1' : d) +
          ')-' +
          (n == 'n' ? '\\textcolor{#ff9292}{n}' : n),
      ),
    ),
    gold(F(q)),
  ]
}
export function flight(t) {
  const i = Math.min(5, Math.floor((t - 59) / 3.5)),
    n = steps[i]
  return { i, n, z: 10 ** Math.max(0, i - 2), x: S(n) }
}
