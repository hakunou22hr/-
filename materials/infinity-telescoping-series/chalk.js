// Fixed grain in board coordinates. Keep the same pattern on every frame and seek.
export function chalkGrain() {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 256
  const ctx = tile.getContext('2d')
  if (!ctx) return 'none'
  let seed = 173
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const pixels = ctx.createImageData(256, 256)
  for (let y = 0; y < 256; y++) {
    const streak = 1 - 0.24 * rand() ** 4
    for (let x = 0; x < 256; x++) {
      pixels.data[(y * 256 + x) * 4 + 3] = 255 * streak * (1 - 0.95 * rand() ** 3)
    }
  }
  ctx.putImageData(pixels, 0, 0)
  ctx.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 1700; i++) {
    ctx.globalAlpha = 0.15 + rand() * 0.7
    ctx.fillRect(256 * rand(), 256 * rand(), 1 + 4 * rand(), 1 + rand())
  }
  return 'url(' + tile.toDataURL() + ')'
}
