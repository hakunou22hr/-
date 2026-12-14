import vault from './vault.png'
import plasma from './plasma.png'
import orbit from './orbit.png'
import { clamp } from './math'
const [hall, field, sky] = [vault, plasma, orbit].map((src) => {
  const img = new Image()
  img.src = src
  return img
})
export const ready = Promise.all([hall, field, sky].map((x) => x.decode()))
const { cos, sin, PI, exp } = Math
// Each portal is a separately projected open mesh. The texture's optical
// centre is below the principal point because the runway is in view.
const corners = [
  [-286, -587],
  [286, -587],
  [580, -300],
  [580, 24],
  [272, 325],
  [-272, 325],
  [-580, 24],
  [-580, -300],
]
function arch(c, s, x, y) {
  corners.forEach(([a, b], i) =>
    i ? c.lineTo(x + a * s, y + b * s) : c.moveTo(x + a * s, y + b * s),
  )
  c.closePath()
}
export function environment(c, W, H, t, poster, wave, travel) {
  if (!hall.naturalWidth || !sky.naturalWidth || !field.naturalWidth) return
  c.save()
  const p = W < H,
    C = W * 0.5,
    D = H * 0.5
  const blend = clamp((t - 21.8) / 1.2),
    cosmic = clamp((t - 57) / 2)
  if (!blend || blend < 1) {
    const a = clamp((t - 8) / 11),
      r = poster ? 0 : PI * 2 * a * a * (3 - 2 * a)
    const f = H * (poster ? 2.3 : 2.05),
      z0 = poster ? 0.35 : 1 - ((travel * 0.26) % 1)
    const x = C + (poster ? 0 : W * 0.088 * sin(t * 1.2)),
      y = H * (poster ? 0.61 : 0.56 + 0.055 * cos(t * 1.54))
    c.translate(x, y)
    c.rotate(r)
    // The camera moves through equally spaced portals with lateral parallax.
    for (let k = 23; k >= 0; k--) {
      const z = z0 + k,
        s = f / (z * 518)
      if (z < 0.18) continue
      const dx = poster ? 0 : s * 85 * sin(1.8 * t),
        dy = poster ? 0 : s * 45 * cos(t * 1.13)
      c.save()
      c.beginPath()
      arch(c, s, dx, dy)
      arch(c, ((s * z) / (z + 1)) * 0.98, dx, dy)
      c.clip('evenodd')
      c.globalAlpha = (1 - blend) * clamp(1.12 - z / 26)
      c.drawImage(hall, dx - 836 * s, dy - 598 * s, 1672 * s, 941 * s)
      c.restore()
    }
    c.rotate(-r)
    c.translate(-x, -y)
  }
  if (blend > 0 && cosmic < 1) {
    const w = p ? W * 1.33 : W * 1.02,
      h = p ? H * 1.01 : H * 1.02
    c.globalAlpha = blend * (1 - cosmic)
    c.drawImage(field, C - w / 2, D - h / 2, w, h)
  }
  if (cosmic > 0) {
    const h = H * 1.03,
      w = p ? W * 2.4 : W * 1.12
    c.globalAlpha = cosmic
    c.drawImage(sky, W * 0.86 - w * 0.842, H * 0.61 - h * 0.709, w, h)
  }
  c.restore()
}
export function energy(c, W, H, t, wave, line, glow, seed, small) {
  const x = W / 2,
    y = H / 2,
    red = '255,36,18',
    green = '13,255,119',
    gold = '255,160,35'
  if (t >= 21.8 && t < 59) {
    const force = exp(-wave * 3),
      focus = Math.min(...[23, 44, 47, 49, 55.5].map((h) => Math.abs(h - t)))
    const reach = clamp(focus * 0.67)
    const R = Math.min(W, H) * (0.3 * reach + 0.065 + 0.13 * force)
    c.save()
    c.globalAlpha = clamp((t - 21.8) * 1.2) * clamp(59 - t)
    for (const side of [-1, 1]) {
      const col = side < 0 ? green : red
      for (let j = 0; j < (small ? 9 : 18); j++) {
        const path = []
        for (let k = 0; k <= 94; k++) {
          const v = k / 94,
            a = t * 4 + v * 10 + j * 0.24,
            b = sin(v * PI),
            z = 1 + 0.35 * b * cos(a)
          path.push([
            x + (side * (W * 0.54 * (1 - v) + R * 0.76 * v)) / z,
            y +
              (H *
                (0.14 * sin(a) * b +
                  0.05 * cos(v * 5 + t * 2) +
                  0.008 * sin(62 * v + j + t * 14))) /
                z,
          ])
        }
        line(path, 'rgba(' + col + ',.08)', 10)
        line(
          path,
          'rgba(' + col + ',' + (j % 3 ? 0.26 : 0.76) + ')',
          j % 3 ? 0.9 : 2,
        )
      }
      glow(x + side * R * 0.85, y, R * 0.84, col, 0.86)
    }
    for (let j = 0; j < (small ? 6 : 13); j++) {
      const pts = []
      for (let k = 0; k <= 240; k++) {
        const a = (k * PI) / 120,
          s = a + t * 0.65
        const r =
          R *
          (1 +
            0.08 * sin(13 * s + j * 0.14) +
            0.038 * sin(33 * s - t * 6) +
            0.029 * sin(47 * s + j + t * 3) +
            0.12 * cos(j * 0.43 + 5 * s))
        const depth = 1 + 0.17 * sin(s * 3 + j * 0.1) * cos(t * 0.91)
        pts.push([x + (r * cos(a)) / depth, y + (r * sin(a)) / depth])
      }
      for (const [i, p] of [
        pts.slice(60, 181),
        pts.slice(180).concat(pts.slice(0, 61)),
      ].entries()) {
        line(p, 'rgba(' + (i ? red : green) + ',.22)', j % 3 ? 1 : 3)
      }
    }
    for (let k = 0; k < (small ? 400 : 1050); k++) {
      const a = k * 7.524 + t * (0.2 + seed(k) * 0.53),
        r = R * (0.8 + seed(k + 16) ** 3 * 1.36)
      const dx = r * cos(a),
        dy = r * sin(a)
      line(
        [
          [x + dx, y + dy],
          [x + dx + dy * 0.019, y + dy - dx * 0.019],
        ],
        'rgba(' + (k % 6 ? (dx < 0 ? green : red) : gold) + ',' + seed(k) + ')',
        1.5,
      )
    }
    c.restore()
  }
  if (wave < 1.6) {
    const power = exp(-wave * 4)
    glow(x, y, W * 0.79, gold, power * 1.0, 0.09)
    glow(x, y, W * 0.34, '255,232,170', power)
    for (let k = 0; k < 80; k++) {
      const a = k * 1.345,
        r = seed(k) * W * 0.67
      line(
        [
          [x, y],
          [x + r * cos(a), y + r * sin(a)],
        ],
        'rgba(255,190,78,' + power * 0.5 + ')',
        seed(k + 5) * 3,
      )
    }
  }
  if (t >= 58) {
    const u = t - 59,
      angle = 0.16 + 0.21 * sin(u * 0.37),
      h = H * 0.61,
      b = W * 0.86
    for (let j = 0; j < 7; j++) {
      const pts = []
      for (let k = 0; k <= 240; k++) {
        const a = (k * PI) / 120 + u * 0.13,
          r = W * (0.24 + j * 0.078),
          z = 1 + 0.6 * sin(a)
        pts.push([
          b + (r * cos(a)) / z,
          h - H * 0.62 + (r * angle * sin(a) + H * 0.14) / z,
        ])
      }
      line(pts, 'rgba(255,191,82,.45)', j % 3 ? 1 : 2)
    }
    for (let k = 0; k < (small ? 300 : 900); k++) {
      const a = k * 1.74 + u * 0.13,
        r = W * seed(k),
        z = 1 + 0.6 * sin(a),
        v = (k * 0.735 + u * 0.24 + 1) % 1
      const dx = (r * cos(a)) / z,
        dy = (r * 0.135 * sin(a)) / z
      const px = b + dx,
        py = h + dy - v * v * H * 0.36
      line(
        [
          [px, py],
          [px, py - 1 - v * 5],
        ],
        'rgba(255,191,91,' + seed(k + 1) * (1 - v) + ')',
        1.7,
      )
    }
  }
}
