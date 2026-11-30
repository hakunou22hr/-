export const models = {
  example: {
    name: '例19', formula: ['x^3-6x^2+9x+1', '3x^2-12x+9', '6(x-2)'],
    functions: [x => ((x - 6) * x + 9) * x + 1, x => 3 * (x - 2) ** 2 - 3, x => 6 * (x - 2)],
    range: [-.2, 4.2], scales: [.49, .36, .28], roots: [2], turns: [2],
  },
  cube: {
    name: '比較例 A', formula: ['x^3', '3x^2', '6x'],
    functions: [x => x ** 3, x => 3 * x ** 2, x => 6 * x],
    range: [-1.6, 1.6], scales: [.65, .36, .29], roots: [0], turns: [0],
  },
  quartic: {
    name: '比較例 B', formula: ['x^4', '4x^3', '12x^2'],
    functions: [x => x ** 4, x => 4 * x ** 3, x => 12 * x ** 2],
    range: [-1.6, 1.6], scales: [.46, .16, .10], roots: [0], turns: [],
  },
  p1: {
    name: '練習33 (1)', formula: ['x^3-3x^2', '3x(x-2)', '6(x-1)'],
    functions: [x => x ** 2 * (x - 3), x => 3 * x * (x - 2), x => 6 * (x - 1)],
    range: [-1.3, 3.3], scales: [.42, .25, .24], roots: [1], turns: [1],
    hint: '各項にべき乗の微分公式を使う。',
    signs: ['−', '+'], coordinates: '(1,-2)',
  },
  p2: {
    name: '練習33 (2)', formula: ['x^3(x-4)', '4x^2(x-3)', '12x(x-2)'],
    functions: [x => x ** 3 * (x - 4), x => 4 * x ** 2 * (x - 3), x => 12 * x * (x - 2)],
    range: [-1, 4], scales: [.12, .06, .043], roots: [0, 2], turns: [0, 2],
    hint: '先に積を展開して x⁴−4x³ とおく。',
    signs: ['+', '−', '+'], coordinates: '(0,0),\\quad(2,-16)',
  },
  p3: {
    name: '練習33 (3)', formula: ['xe^x', '(x+1)e^x', '(x+2)e^x'],
    functions: [x => x * Math.exp(x), x => (x + 1) * Math.exp(x), x => (x + 2) * Math.exp(x)],
    range: [-4, 1], scales: [1.07, .58, .38], roots: [-2], turns: [-2],
    hint: '積の微分公式を使う。指数関数 eˣ は常に正。',
    signs: ['−', '+'], coordinates: '\\left(-2,-\\frac{2}{e^2}\\right)',
  },
}

export const palette = {
  blue: '#53a9ff', orange: '#ffad59', gold: '#ffe18a', purple: '#c4a4ff', cyan: '#83e8f5',
}
export const family = ['f', 'f′', 'f″']
export const format = value => Number(value.toFixed(3)).toString().replace('-', '−')
export const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(x, max))
export const mix = (a, b, u) => a + (b - a) * u
export const smooth = u => clamp(u) ** 2 * (3 - 2 * clamp(u))
export function evaluate(model, x) {
  const [y, slope, second] = model.functions.map(fn => fn(x))
  return { x, y, slope, second, angle: Math.atan(slope), angularRate: second / (1 + slope ** 2) }
}
export function tone(second, isInflection = false) {
  return second < 0 ? palette.blue : second > 0 ? palette.orange : isInflection ? palette.gold : '#c4d0da'
}
export function crossed(model, from, to) {
  if (from === to) return undefined
  return (from < to ? model.turns : [...model.turns].reverse())
    .find(root => from < to ? from < root && root <= to : to <= root && root < from)
}
