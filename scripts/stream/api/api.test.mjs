import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { videoWorker } from './http.mjs'
import { videoInput, verifiedMuxEvent } from './video-api.mjs'

const [schema, template, spec] = await Promise.all(
  ['./schema.sql', '../watch-page.html', './openapi.json'].map(name => readFile(new URL(name, import.meta.url), 'utf8')))
const api = videoWorker(template, JSON.parse(spec))
const token = 'local-test-token'
const webhookSecret = 'local-test-webhook-secret'
const metadata = {
  slug: 'test-video', title: 'Test <video>', description: 'A test video.',
  posterTime: 600,
  chapters: [{ seconds: 0, title: 'Opening' }, { seconds: 3, title: 'Second scene' }],
  transcriptUrl: 'https://example.com/transcript.vtt',
  original: { key: 'videos/test.mp4', filename: 'test.mp4', width: 1920, height: 1080 },
}

function localDatabase() {
  const db = new DatabaseSync(':memory:')
  db.exec(schema)
  return { close: () => db.close(), prepare: sql => ({
    bind: (...args) => ({
      first: async () => db.prepare(sql).get(...args) ?? null,
      run: async () => ({ meta: db.prepare(sql).run(...args) }),
    }),
  }) }
}

function signature(raw, timestamp = Math.floor(Date.now() / 1000)) {
  const digest = createHmac('sha256', webhookSecret).update(timestamp + '.' + raw).digest('hex')
  return 't=' + timestamp + ',v1=' + digest
}

test('upload, signed processing, private draft, publication and agent metadata', async t => {
  const DB = localDatabase()
  t.after(() => DB.close())
  const env = { DB, VIDEO_API_TOKEN: token, MUX_TOKEN_ID: 'test-id', MUX_TOKEN_SECRET: 'test-secret', MUX_WEBHOOK_SECRET: webhookSecret }
  let playbackCreates = 0
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const key = init.method + ' ' + new URL(url).pathname
    if (key === 'POST /video/v1/uploads') {
      const settings = JSON.parse(init.body).new_asset_settings
      assert.equal(settings.passthrough, 'watch:test-video')
      assert.equal(settings.max_resolution_tier, '2160p')
      assert.equal(settings.playback_policies, undefined)
      return Response.json({ data: { id: 'upload-id', url: 'https://uploads.example.com/file' } })
    }
    if (key === 'GET /video/v1/assets/mux-asset') return Response.json({ data: { playback_ids: [] } })
    if (key === 'POST /video/v1/assets/mux-asset/playback-ids') {
      assert.deepEqual(JSON.parse(init.body), { policy: 'public' })
      playbackCreates++
      return Response.json({ data: { id: 'public-playback-id' } })
    }
    if (key === 'GET /videos/test.mp4') {
      assert.equal(new Headers(init.headers).get('Range'), 'bytes=0-1')
      return new Response('mp', { status: 206, headers: { 'Content-Range': 'bytes 0-1/10' } })
    }
    throw new Error('Unexpected upstream request')
  })
  const send = (path, { method = 'GET', body, auth = true, headers = {} } = {}) => api.fetch(new Request(
    'https://video-api.n3wth.com' + path, {
      method, body: body === undefined ? undefined : JSON.stringify(body),
      headers: { ...(auth ? { Authorization: 'Bearer ' + token } : {}), ...headers },
    }), env)

  assert.equal((await send('/v1/videos', { method: 'POST', body: metadata, auth: false })).status, 401)
  const init = await send('/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } } })
  assert.equal((await init.json()).result.protocolVersion, '2025-06-18')
  const list = await send('/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: 2, method: 'tools/list' } })
  assert.deepEqual((await list.json()).result.tools.map(tool => tool.name), ['create_video_upload', 'get_video_status', 'publish_video'])
  const created = await send('/v1/videos', { method: 'POST', body: metadata })
  assert.equal(created.status, 201)
  assert.equal((await created.json()).uploadUrl, 'https://uploads.example.com/file')
  assert.equal((await send('/v1/videos', { method: 'POST', body: metadata })).status, 409)
  assert.equal((await send('/v/test-video/metadata.json', { auth: false })).status, 404)
  assert.equal((await send('/v1/videos/test-video/publish', { method: 'POST' })).status, 409)

  const upload = { type: 'video.upload.asset_created', data: { id: 'upload-id', asset_id: 'mux-asset' } }
  const ready = { type: 'video.asset.ready', data: {
    id: 'mux-asset', passthrough: 'watch:test-video', duration: 5.6,
    tracks: [{ type: 'video', max_width: 1920, max_height: 1080 }],
  } }
  const deliver = body => send('/webhooks/mux', {
    method: 'POST', body, auth: false, headers: { 'Mux-Signature': signature(JSON.stringify(body)) },
  })
  assert.equal((await send('/webhooks/mux', { method: 'POST', body: ready, auth: false })).status, 401)
  assert.equal((await deliver(upload)).status, 204)
  assert.equal((await (await send('/v1/videos/test-video')).json()).status, 'processing')
  assert.equal((await deliver(ready)).status, 204)
  assert.equal((await deliver(upload)).status, 204)
  assert.equal((await (await send('/v1/videos/test-video')).json()).status, 'ready')
  assert.equal((await send('/v/test-video', { auth: false })).status, 404)

  const publish = await send('/mcp', { method: 'POST', body: {
    jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'publish_video', arguments: { slug: 'test-video' } },
  } })
  assert.equal((await publish.json()).result.structuredContent.watchUrl, 'https://stream.n3wth.com/v/test-video')
  assert.equal((await send('/v1/videos/test-video/publish', { method: 'POST' })).status, 200)
  assert.equal(playbackCreates, 1)
  const published = await (await send('/v/test-video/metadata.json', { auth: false })).json()
  assert.deepEqual(published.chapters, metadata.chapters)
  assert.equal(published.transcriptUrl, metadata.transcriptUrl)
  assert.match(published.posterUrl, /time=5\.5&width=1200/)
  const html = await (await send('/v/test-video', { auth: false })).text()
  assert.match(html, /<h1>Test &lt;video&gt;<\/h1>/)
  assert.match(html, /href="https:\/\/stream\.n3wth\.com\/v\/test-video\/metadata\.json"/)
  assert.match(html, /href="\/v\/test-video\/download"/)
  const download = await send('/v/test-video/download', { auth: false, headers: { Range: 'bytes=0-1' } })
  assert.equal(download.status, 206)
  assert.equal(download.headers.get('Content-Disposition'), 'attachment; filename="test.mp4"')
})

test('signature verification checks both the raw payload and age', async () => {
  assert(await verifiedMuxEvent('{}', signature('{}'), webhookSecret))
  assert(!await verifiedMuxEvent('{"modified":true}', signature('{}'), webhookSecret))
  assert(!await verifiedMuxEvent('{}', signature('{}', Math.floor(Date.now() / 1000) - 301), webhookSecret))
})

test('video metadata requires a safe slug and sorted chapter timestamps', () => {
  assert.throws(() => videoInput({ ...metadata, slug: '../escape' }), /Invalid slug/)
  assert.throws(() => videoInput({ ...metadata, chapters: [...metadata.chapters].reverse() }), /increasing/)
  assert.throws(() => videoInput({ ...metadata, transcriptUrl: 'javascript:alert(0)' }), /HTTPS/)
  assert.throws(() => videoInput({ ...metadata, original: { ...metadata.original, key: 'videos/../other.mp4' } }), /R2/)
})
