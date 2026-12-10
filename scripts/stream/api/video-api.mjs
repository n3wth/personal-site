const muxOrigin = 'https://api.mux.com/video/v1'
export const watchOrigin = 'https://stream.n3wth.com'
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function requiredText(value, maximum) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maximum
}

export function videoInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ApiError(400, 'Expected a video record')
  const { slug, title, description, posterTime = 0, chapters = [], transcriptUrl = null, original = null } = input
  if (typeof slug !== 'string' || slug.length > 80 || !slugPattern.test(slug) ||
      !requiredText(title, 160) || !requiredText(description, 2000) ||
      !Number.isFinite(posterTime) || posterTime < 0 || !Array.isArray(chapters) || chapters.length > 50) {
    throw new ApiError(400, 'Invalid slug, title, description, poster time or chapters')
  }
  for (const [index, chapter] of chapters.entries()) {
    if (!chapter || !Number.isFinite(chapter.seconds) ||
        chapter.seconds < 0 || (index > 0 && chapter.seconds <= chapters[index - 1].seconds) ||
        !requiredText(chapter.title, 200)) throw new ApiError(400, 'Chapters require a title and increasing timestamps')
  }
  if (transcriptUrl !== null) {
    const url = typeof transcriptUrl === 'string' && transcriptUrl.length <= 1000 ? URL.parse(transcriptUrl) : null
    if (!url || url.protocol !== 'https:' || url.username || url.password) throw new ApiError(400, 'Transcript URL must be public HTTPS')
  }
  if (original !== null && (typeof original.key !== 'string' || !/^videos\/(?:[\w .-]+\/)*[\w .-]+\.mp4$/.test(original.key) ||
      original.key.split('/').some(part => part === '.' || part === '..') ||
      typeof original.filename !== 'string' || !/^[\w .-]+\.mp4$/.test(original.filename) ||
      ![original.width, original.height].every(value => Number.isSafeInteger(value) && value > 0))) {
    throw new ApiError(400, 'Original must identify an MP4 under the R2 videos directory')
  }
  return { slug, title: title.trim(), description: description.trim(), posterTime, chapters: chapters.map(({ seconds, title }) => ({ seconds, title })), transcriptUrl, original }
}

function sameToken(left, right) {
  if (!left || !right || left.length !== right.length) return false
  let different = 0
  for (let index = 0; index < left.length; index++) different |= left.charCodeAt(index) ^ right.charCodeAt(index)
  return different === 0
}

export function authorized(request, token) {
  return sameToken(request.headers.get('Authorization'), token && 'Bearer ' + token)
}

export async function verifiedMuxEvent(raw, header, secret, now = Date.now()) {
  const parts = header?.split(',').map(part => part.trim().split('=')) ?? []
  const timestamp = parts.find(([key]) => key === 't')?.[1]
  if (!secret || !/^\d{1,12}$/.test(timestamp ?? '') || Math.abs(now / 1000 - Number(timestamp)) > 300) return false
  const text = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', text.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])
  const message = text.encode(timestamp + '.' + raw)
  for (const [type, signature] of parts) {
    if (type === 'v1' && /^[0-9a-f]{64}$/i.test(signature ?? '')) {
      const bytes = Uint8Array.from(signature.match(/../g), pair => Number.parseInt(pair, 16))
      if (await crypto.subtle.verify('HMAC', key, bytes, message)) return true
    }
  }
  return false
}

function findVideo(env, slug) {
  if (typeof slug !== 'string' || slug.length > 80 || !slugPattern.test(slug)) throw new ApiError(400, 'Invalid slug')
  return env.DB.prepare('SELECT * FROM watch_videos WHERE slug = ?').bind(slug).first()
}

async function mux(env, path, data) {
  if (!env.MUX_TOKEN_ID || !env.MUX_TOKEN_SECRET) throw new ApiError(503, 'Mux credentials are unavailable')
  let response
  try {
    response = await fetch(muxOrigin + path, {
      method: data === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: 'Basic ' + btoa(env.MUX_TOKEN_ID + ':' + env.MUX_TOKEN_SECRET),
        'Content-Type': 'application/json',
      },
      body: data === undefined ? undefined : JSON.stringify(data),
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new ApiError(502, 'Mux did not respond')
  }
  if (!response.ok) throw new ApiError(502, 'Mux request failed')
  return (await response.json()).data
}

export function publicMetadata(row) {
  return {
    slug: row.slug, title: row.title, description: row.description, duration: row.duration,
    width: row.width, height: row.height, chapters: JSON.parse(row.chapters), transcriptUrl: row.transcript_url,
    watchUrl: watchOrigin + '/v/' + row.slug,
    posterUrl: 'https://image.mux.com/' + row.playback_id + '/thumbnail.jpg?time=' + row.poster_time + '&width=1200',
    ...(row.original_json ? { downloadUrl: watchOrigin + '/v/' + row.slug + '/download' } : {}),
    publishedAt: row.published_at,
  }
}

function status(row) {
  return {
    slug: row.slug, title: row.title, status: row.status,
    ...(row.status === 'published' ? { watchUrl: publicMetadata(row).watchUrl } : {}),
  }
}

export async function createVideo(env, input) {
  const video = videoInput(input)
  const { slug, title, description, posterTime, chapters, transcriptUrl, original } = video
  const insert = await env.DB.prepare(
    `INSERT INTO watch_videos (slug, title, description, poster_time, chapters, transcript_url, original_json, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'awaiting_upload') ON CONFLICT(slug) DO NOTHING`)
    .bind(slug, title, description, posterTime, JSON.stringify(chapters), transcriptUrl, original ? JSON.stringify(original) : null).run()
  if (!insert.meta.changes) throw new ApiError(409, 'Slug is already reserved')
  try {
    const upload = await mux(env, '/uploads', {
      cors_origin: env.UPLOAD_ORIGIN || watchOrigin,
      timeout: 3600,
      new_asset_settings: {
        video_quality: 'basic',
        max_resolution_tier: '2160p',
        passthrough: 'watch:' + slug,
        meta: { title },
      },
    })
    await env.DB.prepare('UPDATE watch_videos SET mux_upload_id = ? WHERE slug = ?').bind(upload.id, slug).run()
    return { slug, status: 'awaiting_upload', uploadUrl: upload.url, uploadMethod: 'PUT', expiresIn: 3600 }
  } catch (error) {
    await env.DB.prepare("UPDATE watch_videos SET status = 'failed' WHERE slug = ? AND status = 'awaiting_upload'").bind(slug).run()
    throw error
  }
}

export async function getVideo(env, slug) {
  const row = await findVideo(env, slug)
  if (!row) throw new ApiError(404, 'Video not found')
  return status(row)
}

export async function publishVideo(env, slug) {
  const row = await findVideo(env, slug)
  if (!row) throw new ApiError(404, 'Video not found')
  if (row.status === 'published') return publicMetadata(row)
  if (row.status !== 'ready') throw new ApiError(409, 'Video must be ready to publish')
  const now = Date.now()
  const claim = await env.DB.prepare(
    "UPDATE watch_videos SET publish_claimed_at = ? WHERE slug = ? AND status = 'ready' AND publish_claimed_at < ?")
    .bind(now, slug, now - 60000).run()
  if (!claim.meta.changes) throw new ApiError(409, 'Publication is already in progress')
  const path = '/assets/' + encodeURIComponent(row.mux_asset_id)
  try {
    const asset = await mux(env, path)
    const playback = asset.playback_ids?.find(item => item.policy === 'public') ??
      await mux(env, path + '/playback-ids', { policy: 'public' })
    await env.DB.prepare(
      "UPDATE watch_videos SET status = 'published', playback_id = ?, published_at = ? WHERE slug = ? AND publish_claimed_at = ?")
      .bind(playback.id, new Date(now).toISOString(), slug, now).run()
  } finally {
    await env.DB.prepare('UPDATE watch_videos SET publish_claimed_at = 0 WHERE slug = ? AND publish_claimed_at = ?')
      .bind(slug, now).run()
  }
  return publicMetadata(await findVideo(env, slug))
}

export async function publishedVideo(env, slug) {
  const row = await findVideo(env, slug)
  return row?.status === 'published' ? row : null
}

export async function applyMuxEvent(env, event) {
  const { type, data } = event
  if (!data) return
  if (type === 'video.upload.asset_created') {
    await env.DB.prepare(
      "UPDATE watch_videos SET mux_asset_id = ?, status = 'processing' WHERE mux_upload_id = ? AND status = 'awaiting_upload'")
      .bind(data.asset_id, data.id).run()
    return
  }
  if (['video.upload.errored', 'video.upload.cancelled', 'video.upload.timed_out'].includes(type)) {
    await env.DB.prepare(
      "UPDATE watch_videos SET status = 'failed' WHERE mux_upload_id = ? AND status IN ('awaiting_upload', 'processing')")
      .bind(data.id).run()
    return
  }
  const slug = typeof data.passthrough === 'string' && data.passthrough.startsWith('watch:') ? data.passthrough.slice(6) : null
  if (!slug || !slugPattern.test(slug)) return
  if (type === 'video.asset.errored') {
    await env.DB.prepare(
      "UPDATE watch_videos SET mux_asset_id = ?, status = 'failed' WHERE slug = ? AND status IN ('awaiting_upload', 'processing')")
      .bind(data.id, slug).run()
  }
  if (type === 'video.asset.ready') {
    const video = data.tracks?.find(track => track.type === 'video')
    const width = video?.max_width
    const height = video?.max_height
    if (!Number.isSafeInteger(width) || width <= 0 || !Number.isSafeInteger(height) || height <= 0 ||
        !Number.isFinite(data.duration) || data.duration <= 0) throw new ApiError(422, 'Mux event lacks video metadata')
    await env.DB.prepare(
      `UPDATE watch_videos SET mux_asset_id = ?, status = 'ready', duration = ?, width = ?, height = ?,
       poster_time = MIN(poster_time, MAX(0, ? - 0.1))
       WHERE slug = ? AND status IN ('awaiting_upload', 'processing')`)
      .bind(data.id, data.duration, width, height, data.duration, slug).run()
  }
}
