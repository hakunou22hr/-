import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { mkdir, rename, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { duration } from './cinema.mjs'

const [edition, renderUrl = 'http://127.0.0.1:5173/materials/second-derivative-inflection-point/render.html'] = process.argv.slice(2)
if (!Object.hasOwn(duration, edition)) throw Error('Usage: node export.mjs lesson|reel [render URL]')
const playwright = await import(process.env.PLAYWRIGHT_MODULE_PATH ?? 'playwright')
const executablePath = process.env.CHROMIUM_EXECUTABLE
const browser = await playwright.chromium.launch({ headless: true, executablePath })
const [width, height] = edition === 'lesson' ? [1920, 1080] : [1080, 1920]
const fps = 30
const total = duration[edition] * fps
const media = new URL('./media/', import.meta.url)
const pending = fileURLToPath(new URL(`${edition}.pending.mp4`, media))
const target = fileURLToPath(new URL(`${edition}.mp4`, media))
let encoder

try {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.goto(renderUrl)
  await page.waitForFunction(() => typeof window.frame === 'function')
  await page.evaluate(async () => {
    await document.fonts.load('600 32px "Noto Sans CJK JP"')
    await document.fonts.ready
  })
  await mkdir(media, { recursive: true })
  encoder = spawn('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps),
    '-vcodec', 'mjpeg', '-i', 'pipe:0', '-c:v', 'libx264', '-threads', '2', '-preset', 'veryfast',
    '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', pending,
  ], { stdio: ['pipe', 'inherit', 'inherit'] })
  const encoded = once(encoder, 'exit')
  const failed = new Promise((_, reject) => {
    encoder.once('error', reject)
    encoder.stdin.once('error', reject)
  })
  // Observe encoder errors during rendering as well as during backpressure waits.
  void failed.catch(() => {})
  const batchSize = 10
  for (let start = 0; start < total; start += batchSize) {
    const end = Math.min(total, start + batchSize)
    const images = await Promise.race([failed, page.evaluate(async ({ edition, start, end, fps, width, height }) => {
      const canvas = document.querySelector('canvas')
      const images = []
      for (let index = start; index < end; index++) {
        await window.frame(edition, index / fps, width, height)
        images.push(canvas.toDataURL('image/jpeg', .94).split(',')[1])
      }
      return images
    }, { edition, start, end, fps, width, height })])
    for (const image of images) {
      if (!encoder.stdin.write(Buffer.from(image, 'base64'))) {
        await Promise.race([failed, once(encoder.stdin, 'drain')])
      }
    }
    if (end % (10 * fps) === 0) console.log(`${edition}: ${end}/${total}`)
  }
  encoder.stdin.end()
  const [code] = await Promise.race([encoded, failed])
  if (code !== 0) throw Error(`FFmpeg exited with status ${code}`)
  await rename(pending, target)
} finally {
  if (encoder && encoder.exitCode === null) encoder.kill()
  await rm(pending, { force: true })
  await browser.close()
}
