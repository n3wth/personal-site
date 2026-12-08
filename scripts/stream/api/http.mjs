import { watchResponse } from '../render.mjs'
import {
  ApiError, applyMuxEvent, authorized, createVideo, getVideo, publicMetadata, publishedVideo,
  publishVideo, verifiedMuxEvent, watchOrigin,
} from './video-api.mjs'
import { mcpResponse } from './mcp.mjs'

async function requestBody(request) {
  const reader = request.body?.getReader()
  if (!reader) throw new ApiError(400, 'Expected a request body')
  let length = 0
  let text = ''
  const decoder = new TextDecoder()
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return text + decoder.decode()
    length += value.byteLength
    if (length > 65536) {
      await reader.cancel()
      throw new ApiError(413, 'Request body is too large')
    }
    text += decoder.decode(value, { stream: true })
  }
}

function parseJson(raw) {
  try { return JSON.parse(raw) } catch { throw new ApiError(400, 'Invalid JSON') }
}

const json = (value, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } })

export function videoWorker(template, openapi, fonts = {}) {
  async function fetch(request, env) {
    try {
      const { pathname, hostname } = new URL(request.url)
      const { method } = request
      if (Object.hasOwn(fonts, pathname)) return watchResponse(request, [], template, fonts)
      if (method === 'GET' && pathname === '/openapi.json') return json(openapi)
      if (method === 'POST' && pathname === '/webhooks/mux') {
        const raw = await requestBody(request)
        if (!await verifiedMuxEvent(raw, request.headers.get('Mux-Signature'), env.MUX_WEBHOOK_SECRET)) {
          throw new ApiError(401, 'Invalid webhook signature')
        }
        await applyMuxEvent(env, parseJson(raw))
        return new Response(null, { status: 204 })
      }

      const watch = pathname.match(/^\/v\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/(metadata\.json|download))?\/?$/)
      if (watch && (method === 'GET' || method === 'HEAD')) {
        const row = await publishedVideo(env, watch[1])
        if (!row) throw new ApiError(404, 'Video not found')
        if (watch[2] === 'metadata.json') {
          return new Response(method === 'HEAD' ? null : JSON.stringify(publicMetadata(row)), {
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          })
        }
        const { slug, title, description, width, height } = row
        const page = await watchResponse(request, [{
          slug, title, description, width, height, posterTime: row.poster_time, playbackId: row.playback_id,
          metadataUrl: watchOrigin + '/v/' + slug + '/metadata.json',
          original: row.original_json ? JSON.parse(row.original_json) : undefined,
        }], template, fonts, '/v')
        return page ?? new Response(null, { status: 404 })
      }
      if (pathname === '/mcp' || pathname.startsWith('/v1/')) {
        if (!authorized(request, env.VIDEO_API_TOKEN)) {
          return Response.json({ error: 'Unauthorized' }, { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } })
        }
        if (pathname === '/mcp') {
          const origin = request.headers.get('Origin')
          if (origin && origin !== 'https://' + hostname) throw new ApiError(403, 'Origin not allowed')
          if (method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } })
          return mcpResponse(parseJson(await requestBody(request)), {
            create_video_upload: input => createVideo(env, input),
            get_video_status: input => getVideo(env, input.slug),
            publish_video: input => publishVideo(env, input.slug),
          })
        }
        if (pathname === '/v1/videos' && method === 'POST') return json(await createVideo(env, parseJson(await requestBody(request))), 201)
        const video = pathname.match(/^\/v1\/videos\/([a-z0-9]+(?:-[a-z0-9]+)*)(\/publish)?$/)
        if (video && method === 'GET' && !video[2]) return json(await getVideo(env, video[1]))
        if (video && method === 'POST' && video[2]) return json(await publishVideo(env, video[1]))
      }
      if (pathname === '/health') return json({ service: 'n3wth-video' })
      throw new ApiError(404, 'Route not found')
    } catch (error) {
      if (!(error instanceof ApiError)) console.error('Video API request failed')
      return json({ error: error instanceof ApiError ? error.message : 'Video operation failed' }, error.status ?? 500)
    }
  }
  return { fetch }
}
