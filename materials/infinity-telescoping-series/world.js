import { environment, energy } from './cinema'
import { $, M, F, flight, clamp, gap } from './math'
const { sin, cos, PI, pow } = Math,
  tau = 2 * PI,
  seed = (i) => Math.abs(sin(i * 78.233) * 43758.54) % 1
export const hits = [44, 47, 49, 55.5]
export function world(canvas) {
  const c = canvas.getContext('2d')
  if (!c) throw Error('canvas')
  const labels = Array.from({ length: 20 }, (_, k) => {
    const a = document.createElement('i')
    a.innerHTML = M(F((k + 1) * (k + 2)))
    $('wall').append(a)
    return a
  })
  function line(points, color, width = 1) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.stroke()
  }
  function glow(x, y, r, col, alpha = 1, sy = 1) {
    c.save()
    c.translate(x, y)
    c.scale(1, sy)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
    for (const [p, a] of [
      [0, 1],
      [0.08, 0.74],
      [0.32, 0.22],
      [1, 0],
    ])
      g.addColorStop(p, 'rgba(' + col + ',' + a * alpha + ')')
    c.fillStyle = g
    c.fillRect(-r, -r, 2 * r, 2 * r)
    c.restore()
  }
  function ring(x, y, r, h, color, w = 1) {
    c.beginPath()
    c.ellipse(x, y, r, h, 0, 0, tau)
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke()
  }
  return function draw(t, portrait, poster) {
    const W = portrait ? 720 : 1280,
      H = portrait ? 1280 : 720,
      small = innerWidth < 700,
      scale = small ? 0.68 : 1
    if (
      canvas.width !== Math.floor(W * scale) ||
      canvas.height !== Math.floor(H * scale)
    ) {
      canvas.width = W * scale
      canvas.height = H * scale
    }
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#010617'
    c.fillRect(0, 0, W, H)
    c.globalCompositeOperation = 'lighter'
    const flying = t >= 59 && t < 80,
      end = t >= 80,
      split = t >= 23 && t < 36,
      chain = t >= 36 && t < 59
    const age = t - [23, ...hits, 84.7].filter((v) => v <= t).pop(),
      wave = age >= 0 && age < 1.55 ? age : 9
    const warm = poster ? 0 : end ? 1 : clamp((t - 58) / 19)
    const blue = '31,155,255',
      gold = '255,155,39',
      col = warm > 0.5 ? gold : blue
    const u = flying ? t - 59 : 0,
      high = clamp((u - 5) / 3),
      view = sin(t * 0.85),
      s = clamp((t - 8) / 11)
    const X =
        W *
        (0.5 +
          (t < 19
            ? 0.13 * view
            : chain
              ? 0.2 * sin(t * 0.91)
              : flying
                ? -0.25 + 0.49 * high
                : 0.04 * view)),
      Y =
        H *
        (flying
          ? 0.48 + 0.15 * high
          : chain
            ? 0.48 + 0.19 * cos(t * 0.78)
            : 0.49 + 0.08 * cos(t))
    const roll = poster
      ? 0
      : t < 19
        ? tau * s * s * (3 - 2 * s)
        : chain
          ? 0.45 * view
          : flying
            ? 0.25 * sin(u) * (1 - high)
            : 0.06 * view
    const travel =
      t < 19
        ? 4 * t + 20 * s * s
        : t < 36
          ? 96 + (t - 19) * 0.63
          : t < 59
            ? 106.71 + 2 * (t - 36) - pow(Math.max(0, t - 54), 2)
            : t < 80
              ? 127.71 + 5 * u + 7 * sin(u * 0.53)
              : 225 + 2 * (1 - Math.exp(80 - t))
    const f = portrait ? 485 : 580,
      pan = poster ? 0 : 0.43 * sin(t * 1.43),
      tilt = chain ? 0.64 * sin(t) : flying ? high * 0.8 : 0.28 * cos(t * 1.1)
    function project(x, y, z) {
      const k =
        (f / z) *
        (1 + 0.26 * Math.exp(-pow((z - 11 * wave) * 0.6, 2)) * (wave < 2))
      x -= pan
      y -= tilt
      return [
        X + (x * cos(roll) - y * sin(roll)) * k,
        Y + (x * sin(roll) + y * cos(roll)) * k,
      ]
    }
    c.globalCompositeOperation = 'source-over'
    environment(c, W, H, t, poster, wave, travel)
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = wave < 1 ? 0.15 : 0.035
    const colors = (j) =>
      split || chain ? (j < 4 ? '255,52,65' : '10,235,169') : col
    const rgba = (a, b) => 'rgba(' + a + ',' + b + ')'
    // Coaxial octagonal trusses, inset light strips and floor rails in world space.
    for (let k = 12; k >= 0; k--) {
      const z = k + 1 - (travel % 1)
      if (z < 0.25) continue
      const shade = clamp((33 - z) / 23) * clamp(z / 2)
      const P = (j, r = 3, d = 0) =>
        project(
          r * cos((j * PI) / 4 - PI / 2),
          r * sin((j * PI) / 4 - PI / 2),
          z + d,
        )
      for (let j = 0; j < 8; j++) {
        const rgb = colors(j),
          a = P(j),
          b = P(j + 1),
          width = (f / z) * 0.055
        line([a, b], rgba(rgb, 0.13 * shade), width * 4)
        line([a, b], rgba(rgb, 0.58 * shade), width)
        line(
          [P(j, 2.96), P(j + 1, 2.96)],
          rgba('184,231,255', 0.9 * shade),
          width * 0.21,
        )
        line(
          [P(j, 3.25, 0.15), P(j + 1, 3.25, 0.15), b, P(j + 1, 3, 1)],
          rgba(rgb, 0.44 * shade),
          1.5,
        )
        if (k < 13)
          for (let m = 1; m < 6; m++) {
            const p = a.map((v, i) => v + ((b[i] - v) * m) / 6)
            line(
              [p, p.map((v, i) => v + (v - [X, Y][i]) * 0.055)],
              rgba(rgb, 0.5 * shade),
              1,
            )
          }
      }
    }
    for (let j = -9; j <= 9; j++)
      line(
        [project(j * 0.15, 2, 1), project(j * 0.15, 2, 36)],
        rgba(col, 0.4),
        j % 4 ? 1 : 3,
      )
    c.globalAlpha = 1
    energy(c, W, H, t, wave, line, glow, seed, small)
    for (let j = 0; j < (small ? 370 : 950); j++) {
      const z = 0.35 + ((seed(j) * 30 + 600 - travel) % 30),
        a = j * 12.94,
        r = 0.55 + 3 * seed(j + 22)
      const p = project(r * cos(a), r * sin(a), z)
      line(
        [
          p,
          project(
            r * cos(a),
            r * sin(a),
            z + (end ? 0.01 : 0.08 + seed(j) * 0.22),
          ),
        ],
        rgba(j % 3 ? col : '221,242,255', seed(j + 1) * 0.88),
        0.55 + 2 / z,
      )
    }
    labels.forEach((el, j) => {
      const z = 1.4 + ((Math.floor(j / 2) * 2.4 + 240 - travel * 0.74) % 24),
        [x, y] = project((j % 2 ? 1 : -1) * 1.88, 0.75 * sin(j * 4), z)
      const opacity = clamp((z - 1.4) * 2) * clamp((10 - z) / 3)
      const size = Math.min(6, 21000 / z / W)
      el.hidden =
        t >= 13 ||
        flying ||
        end ||
        poster ||
        !opacity ||
        x < size * W * 0.014 ||
        x > W - size * W * 0.014 ||
        y < size * W * 0.017 ||
        y > H - size * W * 0.017 ||
        (t >= 13 &&
          Math.abs(x - W / 2) < W * 0.33 &&
          Math.abs(y - H / 2) < H * 0.25)
      if (el.hidden) return
      el.style.cssText =
        'left:' +
        (100 * x) / W +
        '%;top:' +
        (100 * y) / H +
        '%;font-size:' +
        size +
        'cqw;opacity:' +
        opacity * (t < 19 ? 0.94 : 0.3)
      const radius = (165 / z) * Math.cbrt(2 / ((j + 1) * (j + 2)))
      glow(x, y + size * W * 0.018, radius * 2, colors(j % 2 ? 1 : 6), opacity)
      glow(x, y + size * W * 0.018, radius * 0.45, '221,253,255', opacity)
    })
    for (let j = 0; j < (small ? 150 : 460); j++) {
      const a = j * 9.17,
        r = (seed(j + 8) * 1.3 + travel * 0.042) % 1.3
      const x = X + W * r * cos(a),
        y = Y + H * r * sin(a)
      if (x < 0 || x > W || y < 0 || y > H) continue
      c.fillStyle = rgba(
        j % 3 ? col : '255,255,255',
        0.35 + 0.32 * sin(j + t * 3),
      )
      c.fillRect(x, y, 2, 2)
      if (j % 11 === 0) {
        glow(x, y, 16, col, 0.8, 0.14)
        glow(x, y, 11, '200,244,255', 0.8, 2)
      }
    }
    if (t < 22)
      for (let j = 0; j < 5; j++) {
        const side = j % 2 ? 1 : -1,
          pts = []
        for (let k = 0; k <= 100; k++) {
          const a = k * 0.01,
            r = a * W * 0.68
          pts.push([
            X + side * r,
            Y +
              a *
                H *
                (0.24 +
                  0.16 * sin(6 * a + t * 2 + j * 0.19) +
                  0.04 * cos(15 * a - t * 3)),
          ])
        }
        const rgb =
          split || chain ? colors(side > 0 ? 1 : 6) : j % 2 ? blue : col
        line(pts, rgba(rgb, 0.1), 14)
        line(pts, rgba(rgb, 0.57), 2)
      }
    if (t < 22) {
      glow(X, Y, W * 0.24, col)
      glow(X, Y, W * 0.44, col, 0.95, 0.024)
    }
    if (wave < 2) {
      const x = W / 2,
        y = H / 2
      glow(x, y, W * 0.4, gold, Math.exp(-wave * 4))
      for (let j = 0; j < 5; j++) {
        let r = (wave * W * 0.65) / (1 + j * 0.06)
        ring(x, y, r, r, rgba(gold, Math.exp(-wave * 2)), 5 - j)
      }
      for (let j = 1; j < 210; j++) {
        const a = j * 1.78,
          r = seed(j) * W * 0.6 * wave
        line(
          [
            [x + r * cos(a), y + r * sin(a)],
            [x + r * 1.12 * cos(a), y + r * 1.12 * sin(a)],
          ],
          rgba(gold, Math.exp(-wave * 2)),
          2,
        )
      }
    }
    if (flying) {
      const { n, z, i } = flight(t),
        y = 0.61 * H,
        b = 0.86 * W,
        w = 0.72 * W
      const progress = clamp((u % 3.5) / 1.05),
        distance = gap(n) * z
      const start = [1, 0.5, 0.2, 1, 1, 1][i]
      const residual = distance + (start - distance) * (1 - progress) ** 3
      const current = Math.round(z / residual) - 1
      // Oblique perspective along the axis, followed by an orthographic readout.
      const turn = (1 - progress) ** 2
      const depth = turn * [1.5, 3, 0.6, 0.36, 0.36, 0.36][i]
      const pitch = turn * [0.28, 0.54, 0.12, 0.09, 0.09, 0.09][i]
      function axis(d, lateral = 0) {
        const k = 1 / (1 + depth * (1 - d))
        return [
          b + (-w * d + lateral * depth) * k,
          y + (H * pitch * d + lateral) * k,
        ]
      }
      const [x, yy] = axis(z * gap(current))
      for (let k = 1; k <= 20; k++) {
        const d = k / 20
        const span = 13 + turn * 68
        line([axis(d, -span), axis(d, span)], rgba(blue, 0.12 + 0.48 * turn), 1)
      }
      for (let j = -5; j <= 5; j++)
        line(
          [axis(0, j * 17 * turn), axis(1, j * 17 * turn)],
          rgba(blue, 0.7 * turn),
          2,
        )
      for (let j = 1; j < 19; j++) {
        const r = (j * 19 + u * 64) % 340
        ring(
          b,
          y,
          r,
          r * (0.08 + 0.23 * high),
          rgba(gold, 0.72 * (1 - r / 340)),
          2,
        )
      }
      glow(b, y, 90, gold, 0.78, 14)
      glow(b, y, 14, '255,215,110', 1, 100)
      line(
        [
          [b, 0],
          [b, H],
        ],
        '#fff9bf',
        3,
      )
      c.globalCompositeOperation = 'source-over'
      const shade = c.createLinearGradient(0, y - 90, 0, y + 90)
      shade.addColorStop(0, '#00102300')
      shade.addColorStop(0.5, '#001023b0')
      shade.addColorStop(1, '#00102300')
      c.fillStyle = shade
      c.fillRect(0, y - 90, W, 180)
      c.globalCompositeOperation = 'lighter'
      line([axis(1), axis(0)], '#a0eaff', 3)
      for (let j = 0; j <= 10; j++) {
        line([axis(j / 10, -8), axis(j / 10, 8)], '#fff', 2)
      }
      line(
        [
          [x, yy],
          [b, y],
        ],
        '#ffd570',
        6,
      )
      for (let m = 0; m < 60; m++) {
        const a = m / 60,
          dx = x - a * W * 0.35
        const dy = yy + a * (12 + turn * 65) * sin(t * 8 + m * 0.15)
        line(
          [
            [dx, dy],
            [dx + 6, dy],
          ],
          rgba(blue, 1 - a),
          4,
        )
      }
      glow(x, yy, 105, blue)
      glow(x, yy, 34, '210,255,255')
      glow(x, yy, 240, blue, 0.56, 0.036)
      ring(x, yy, 12, 12, '#dbffff', 3)
      c.globalCompositeOperation = 'source-over'
      c.shadowColor = 'black'
      c.shadowBlur = 6
      c.fillStyle = '#fff'
      c.textAlign = 'center'
      c.font = 'bold 29px serif'
      c.fillText('1', b, y - 38)
      if (progress === 1)
        c.fillText(String(Number((1 - 1 / z).toFixed(4))), b - w, y + 48)
      if (progress === 1) c.fillText(String(n / (n + 1)), x - 28, y + 52)
      c.shadowBlur = 0
    }
  }
}
