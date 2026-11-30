import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { setTimeout } from 'node:timers/promises'

const origin = process.env.LESSON_ORIGIN
if (!origin) throw Error('Set LESSON_ORIGIN to the Pages base URL.')
const page = new URL('materials/second-derivative-inflection-point/', origin.replace(/\/?$/, '/'))
const hash = async stream => {
  const digest = createHash('sha256')
  for await (const chunk of stream) digest.update(chunk)
  return digest.digest('hex')
}

async function verify() {
  const response = await fetch(page, { cache: 'no-store', signal: AbortSignal.timeout(15000) })
  assert.equal(response.status, 200, page.href)
  const html = await response.text()
  assert.match(html, /<title>第二次導関数と変曲点<\/title>/)
  const src = html.match(/<script[^>]+src="([^"]*material-second-derivative-inflection-point-[^"]+\.js)"/)?.[1]
  assert(src, 'The built lesson script is missing.')
  const scriptUrl = new URL(src, page)
  const result = await fetch(scriptUrl, { signal: AbortSignal.timeout(15000) })
  assert.equal(result.status, 200, scriptUrl.href)
  const script = await result.text()
  for (const file of ['lesson', 'reel']) {
    const asset = script.match(new RegExp(`"${file}-[\\w-]+\\.mp4"`))?.[0].slice(1, -1)
    assert(asset, `The built ${file} MP4 path is missing.`)
    const url = new URL(asset, scriptUrl)
    const partial = await fetch(url, { headers: { Range: 'bytes=0-1023' }, signal: AbortSignal.timeout(15000) })
    assert.equal(partial.status, 206, url.href)
    assert.match(partial.headers.get('content-range') ?? '', /^bytes 0-1023\//)
    const header = Buffer.from(await partial.arrayBuffer())
    assert.equal(header.subarray(4, 8).toString(), 'ftyp')
    const download = await fetch(url, { signal: AbortSignal.timeout(90000) })
    assert.equal(download.status, 200, url.href)
    assert.match(download.headers.get('content-type') ?? '', /^video\/mp4/)
    assert.equal(await hash(download.body), await hash(createReadStream(new URL(`./media/${file}.mp4`, import.meta.url))))
    console.log(url.href)
  }
}

for (let attempt = 1; ; attempt++) {
  try {
    await verify()
    break
  } catch (error) {
    if (attempt === 6) throw error
    console.warn(`Published assets are not ready (attempt ${attempt}): ${error.message}`)
    await setTimeout(12000)
  }
}
