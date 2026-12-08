import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { replaceWatchRegion, validateCatalog } from './publish.mjs'
import { watchResponse } from './render.mjs'

const template = await readFile(new URL('./watch-page.html', import.meta.url), 'utf8')
const videos = JSON.parse(await readFile(new URL('./videos.json', import.meta.url), 'utf8'))
const origin = 'https://stream.n3wth.com'
const request = (path, init) => new Request(origin + path, init)

test('a second video inherits the same responsive page and may omit the download', async () => {
  const sample = {
    slug: 'sample',
    title: 'Example <script>',
    description: 'A "quoted" description',
    playbackId: 'examplePlaybackId123',
    width: 1920,
    height: 1080,
  }
  validateCatalog([...videos, sample])
  const response = await watchResponse(request('/sample'), [...videos, sample], template)
  const html = await response.text()
  assert.match(html, /<nav aria-label="Watch page">[\s\S]*?<h1>Example &lt;script&gt;<\/h1>/)
  assert.match(html, /\.brand\s*\{\s*display: none;/)
  assert.match(html, /@media \(min-width: 48rem\)[\s\S]*?\.brand \{ display: inline-flex;/)
  assert.match(html, /property="og:image" content="https:\/\/image\.mux\.com\/examplePlaybackId123\/thumbnail\.jpg\?time=0&amp;width=1200"/)
  assert.match(html, /content="A &quot;quoted&quot; description"/)
  assert.match(html, /aspect-ratio: 1920 \/ 1080/)
  assert.match(html, /<mux-player theme="n3wth-player"/)
  assert.match(html, /border: 0;\s*border-radius: 0;/)
  assert.match(html, /--media-font-family: 'Suisse Intl'/)
  assert.match(html, /<svg slot="pause" aria-hidden="true"/)
  assert.doesNotMatch(html, /aria-label="Download video"|\{\{[A-Z_]+\}\}/)
  assert.equal((await watchResponse(request('/sample/download'), [sample], template)).status, 404)
})

test('the walkthrough retains its alias, comparison and download behavior', async t => {
  const [video] = videos
  const response = await watchResponse(request('/' + video.aliases[0] + '?encoding=plus'), videos, template)
  const html = await response.text()
  assert(html.includes('href="' + origin + '/n3wth"'))
  assert(html.includes('playback-id="' + video.comparison.plusPlaybackId + '"'))
  assert(html.includes('min-resolution="2160p"'))
  assert(html.includes('href="/n3wth/download" download="n3wth.mp4"'))
  assert.equal(await watchResponse(request('/agents-team-demo'), videos, template), null)
  assert.equal((await watchResponse(request('/n3wth', { method: 'HEAD' }), videos, template)).body, null)
  assert.equal((await watchResponse(request('/n3wth/download', { method: 'POST' }), videos, template)).status, 405)
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://r2.n3wth.com/videos/n3wth.mp4')
    assert.equal(options.headers.get('Range'), 'bytes=0-1')
    assert.equal(options.headers.get('If-Range'), '"original"')
    return new Response('mp', { status: 206, headers: { 'Content-Range': 'bytes 0-1/10' } })
  })
  const download = await watchResponse(request('/n3wth/download', {
    headers: { Range: 'bytes=0-1', 'If-Range': '"original"' },
  }), videos, template)
  assert.equal(fetch.mock.callCount(), 1)
  assert.equal(download.status, 206)
  assert.equal(download.headers.get('Content-Disposition'), 'attachment; filename="n3wth.mp4"')
  assert.equal(download.headers.get('X-N3wth-Watch-Page'), '1')
  assert.equal(download.headers.get('Content-Range'), 'bytes 0-1/10')
  assert.equal(await download.text(), 'mp')
})

test('publisher only swaps its marked region and the injected handler renders a page', async () => {
  const prefix = '    // END AGENTS PROTOTYPE RELEASE\n'
  const suffix = "    if (url.pathname === '/agents-team-demo/4k.mp4') return new Response('Agents')\n"
  const current = prefix + '    // BEGIN PERSONAL-SITE WATCH PAGES\n' + '    // END PERSONAL-SITE WATCH PAGES\n\n' + suffix
  const { source } = replaceWatchRegion(current, videos, template)
  assert(source.startsWith(prefix))
  assert(source.endsWith(suffix))
  assert.equal(replaceWatchRegion(source, videos, template).source, source)
  assert.throws(() => replaceWatchRegion(prefix + 'manual code\n' + suffix, videos, template), /unrecognized/)
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
  const handler = new AsyncFunction('request', 'url', source)
  const page = await handler(request('/n3wth'), new URL(origin + '/n3wth'))
  assert.match(await page.text(), /<h1>n3wth.com walkthrough<\/h1>/)
})

test('catalog rejects duplicate aliases and unsafe original paths', () => {
  const [video] = videos
  assert.throws(() => validateCatalog([video, { ...video, slug: 'other' }]), /Duplicate watch path/)
  assert.throws(() => validateCatalog([{ ...video, original: { ...video.original, key: 'videos/../a.mp4' } }]), /Invalid original/)
  assert.doesNotThrow(() => validateCatalog([{ ...video, original: { ...video.original, key: 'legacy.mp4' } }]))
})

test('watch fonts are served from the checked-in shared assets', async () => {
  const path = '/_watch/suisse-book.woff2'
  const font = await readFile(new URL('../../packages/ui/public/fonts/SuisseIntl-Book.woff2', import.meta.url))
  const fonts = { [path]: font.toString('base64') }
  const response = await watchResponse(request(path), videos, template, fonts)
  assert.equal(response.headers.get('Content-Type'), 'font/woff2')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), font)
})
