// The publisher embeds this self-contained function into the shared Worker.
export async function watchResponse(request, videos, template, fonts = {}, pathPrefix = '') {
  const url = new URL(request.url)
  if (Object.hasOwn(fonts, url.pathname)) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
    }
    const bytes = request.method === 'HEAD' ? null : Uint8Array.from(atob(fonts[url.pathname]), char => char.charCodeAt(0))
    return new Response(bytes, {
      headers: { 'Content-Type': 'font/woff2', 'Cache-Control': 'public, max-age=86400' },
    })
  }
  if (url.pathname === '/favicon.ico' || url.pathname === '/favicon.svg') {
    return Response.redirect('https://n3wth.com' + url.pathname, 302)
  }

  const video = videos.find(({ slug, aliases = [] }) =>
    [slug, ...aliases].some(path => url.pathname === pathPrefix + '/' + path || url.pathname === pathPrefix + '/' + path + '/') ||
    url.pathname === pathPrefix + '/' + slug + '/download')
  if (!video) return null
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
  }

  const { original } = video
  const downloadPath = pathPrefix + '/' + video.slug + '/download'
  if (url.pathname === downloadPath) {
    if (!original) return new Response(null, { status: 404 })
    const headers = new Headers()
    for (const name of ['Range', 'If-Range']) {
      const value = request.headers.get(name)
      if (value) headers.set(name, value)
    }
    const key = original.key.split('/').map(encodeURIComponent).join('/')
    const file = await fetch('https://r2.n3wth.com/' + key, { method: request.method, headers })
    if (!file.ok) return file
    const download = new Response(file.body, file)
    download.headers.set('Content-Disposition', 'attachment; filename="' + original.filename + '"')
    download.headers.set('X-N3wth-Watch-Page', '1')
    return download
  }

  const encoding = url.searchParams.get('encoding')
  const usePlus = video.comparison && encoding === 'plus'
  const playbackId = usePlus ? video.comparison.plusPlaybackId : video.playbackId
  const resolution = video.comparison && (usePlus || encoding === 'basic') ? video.comparison.minResolution : ''
  const values = {
    TITLE: video.title,
    SOCIAL_TITLE: video.socialTitle ?? video.title,
    DESCRIPTION: video.description,
    CANONICAL_URL: 'https://stream.n3wth.com' + pathPrefix + '/' + video.slug,
    METADATA_LINK: video.metadataUrl,
    POSTER_URL: 'https://image.mux.com/' + playbackId + '/thumbnail.jpg?time=' + (video.posterTime ?? 0) + '&width=1200',
    IMAGE_ALT: video.imageAlt ?? video.title,
    PLAYBACK_ID: playbackId,
    PLAYER_LABEL: video.playerLabel ?? video.title,
    ANALYTICS_TITLE: video.title + (usePlus ? ' (Plus comparison)' : ''),
    VIDEO_WIDTH: video.width,
    VIDEO_HEIGHT: video.height,
    DOWNLOAD_PATH: downloadPath,
    DOWNLOAD_FILENAME: original?.filename,
    ORIGINAL_WIDTH: original?.width,
    ORIGINAL_HEIGHT: original?.height,
    COMPARISON_RESOLUTION_ATTRIBUTE: resolution,
  }
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
  const html = template
    .replace(/<!-- download:start -->([\s\S]*?)<!-- download:end -->/, (_, markup) => original ? markup.trimEnd() : '')
    .replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
      if (!Object.hasOwn(values, key)) throw new Error('Unknown watch template field: ' + key)
      if (key === 'COMPARISON_RESOLUTION_ATTRIBUTE') return resolution ? ' min-resolution="' + escape(resolution) + '"' : ''
      if (key === 'METADATA_LINK') return video.metadataUrl
        ? '<link rel="alternate" type="application/json" href="' + escape(video.metadataUrl) + '">' : ''
      return escape(values[key])
    })
  return new Response(request.method === 'HEAD' ? null : html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-N3wth-Watch-Page': '1' },
  })
}
