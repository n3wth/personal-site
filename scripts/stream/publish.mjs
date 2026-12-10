import { createHash } from 'node:crypto'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { watchResponse } from './render.mjs'

const origin = 'https://stream.n3wth.com'
const start = '    // END AGENTS PROTOTYPE RELEASE\n'
const end = "    if (url.pathname === '/agents-team-demo/4k.mp4')"
const beginManaged = '    // BEGIN PERSONAL-SITE WATCH PAGES\n'
const endManaged = '    // END PERSONAL-SITE WATCH PAGES\n'
// Only this exact pre-catalog version may be replaced on the first deployment.
const legacyDigest = '37d974389de9ca05b7dc6c8c7493a88ab62f7fe8475c8c93cbef3fbda1f25dfe'
const routePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const playbackPattern = /^[a-zA-Z0-9]{16,128}$/
const positiveInt = value => Number.isSafeInteger(value) && value > 0

export function validateCatalog(videos) {
  if (!Array.isArray(videos) || !videos.length) throw new Error('Expected a nonempty video catalog')
  const paths = new Set()
  for (const video of videos) {
    const { slug, aliases = [], title, description, playbackId, width, height, posterTime, comparison, original } = video
    if (!Array.isArray(aliases) || ![slug, ...aliases].every(path => typeof path === 'string' && routePattern.test(path))) {
      throw new Error('Invalid watch path')
    }
    for (const path of [slug, ...aliases]) {
      if (paths.has(path)) throw new Error('Duplicate watch path: ' + path)
      paths.add(path)
    }
    if (![title, description].every(value => typeof value === 'string' && value.trim()) ||
      typeof playbackId !== 'string' || !playbackPattern.test(playbackId) ||
      !positiveInt(width) || !positiveInt(height) ||
      (posterTime !== undefined && (!Number.isFinite(posterTime) || posterTime < 0))) {
      throw new Error('Invalid title, playback ID, dimensions or poster time for ' + slug)
    }
    if (comparison && (typeof comparison.plusPlaybackId !== 'string' || !playbackPattern.test(comparison.plusPlaybackId) ||
      !['480p', '540p', '720p', '1080p', '1440p', '2160p'].includes(comparison.minResolution))) {
      throw new Error('Invalid comparison settings for ' + slug)
    }
    if (original && (typeof original.key !== 'string' || !/^(?:videos\/(?:[\w .-]+\/)*)?[\w .-]+\.mp4$/.test(original.key) ||
      original.key.split('/').some(part => part === '.' || part === '..') ||
      typeof original.filename !== 'string' || !/^[\w .-]+\.mp4$/.test(original.filename) ||
      !positiveInt(original.width) || !positiveInt(original.height))) {
      throw new Error('Invalid original MP4 for ' + slug)
    }
  }
}

export function replaceWatchRegion(source, videos, template, fonts = {}) {
  if (source.split(start).length !== 2 || source.split(end).length !== 2) {
    throw new Error('Shared Worker route boundaries changed')
  }
  const from = source.indexOf(start) + start.length
  const to = source.indexOf(end)
  if (to <= from) throw new Error('Shared Worker route boundaries are out of order')
  const old = source.slice(from, to)
  const migrating = createHash('sha256').update(old).digest('hex') === legacyDigest
  if (!migrating && !(old.startsWith(beginManaged) && old.endsWith(endManaged + '\n') &&
    old.split(beginManaged).length === 2 && old.split(endManaged).length === 2)) {
    throw new Error('Refusing to replace an unrecognized shared Worker region')
  }

  const block = beginManaged +
    '    const watchPageResponse = await (' + watchResponse.toString() + ')(request, ' +
    JSON.stringify(videos) + ', ' + JSON.stringify(template) + ', ' + JSON.stringify(fonts) + ')\n' +
    '    if (watchPageResponse) return watchPageResponse\n' +
    endManaged + '\n'
  return { source: source.slice(0, from) + block + source.slice(to), migrating }
}

async function main() {
  const command = process.argv[2] ?? '--check'
  if (!['--check', '--dry-run', '--publish'].includes(command) || process.argv.length > 3) {
    throw new Error('Usage: node scripts/stream/publish.mjs [--check|--dry-run|--publish]')
  }
  const [template, catalogText] = await Promise.all(['watch-page.html', 'videos.json'].map(file =>
    readFile(new URL(file, import.meta.url), 'utf8')))
  const videos = JSON.parse(catalogText)
  const fonts = Object.fromEntries(await Promise.all(['Book', 'Medium'].map(async weight => {
    const file = new URL('../../packages/ui/public/fonts/SuisseIntl-' + weight + '.woff2', import.meta.url)
    const bytes = await readFile(file)
    if (bytes.subarray(0, 4).toString() !== 'wOF2') throw new Error('Invalid portfolio font: ' + weight)
    return ['/_watch/suisse-' + weight.toLowerCase() + '.woff2', bytes.toString('base64')]
  })))
  validateCatalog(videos)
  for (const video of videos) {
    const page = await watchResponse(new Request(origin + '/' + video.slug), videos, template)
    if (!page?.ok || /\{\{[A-Z_]+\}\}/.test(await page.text())) throw new Error('Invalid rendered page for ' + video.slug)
  }
  if (command === '--check') {
    console.log('Validated the watch template and ' + videos.length + ' video record(s).')
    return
  }

  const token = process.env.CLOUDFLARE_API_TOKEN
  if (!token) throw new Error('CLOUDFLARE_API_TOKEN is required. The publishing credential is available on Studio.')
  const worker = 'https://api.cloudflare.com/client/v4/accounts/ac23513945eb49f73a89faf1be12384e/workers/scripts/stream-n3wth'
  async function cloudflare(path = '', options = {}) {
    const result = await fetch(worker + path, { ...options, headers: { Authorization: 'Bearer ' + token } })
    if (!result.ok) {
      const error = await result.json().catch(() => null)
      throw new Error('Cloudflare HTTP ' + result.status + ': ' + (error?.errors?.map(item => item.message).join(', ') || 'request failed'))
    }
    return result
  }
  async function getModule() {
    const form = await (await cloudflare()).formData()
    const entries = [...form]
    if (entries.length !== 1 || !['worker.js', 'worker.mjs'].includes(entries[0][0])) {
      throw new Error('Unexpected shared Worker module structure')
    }
    const [name, module] = entries[0]
    return { name, source: typeof module === 'string' ? module : await module.text() }
  }

  const current = await getModule()
  const next = replaceWatchRegion(current.source, videos, template, fonts)
  const agentsUrl = origin + '/agents-team-demo'
  const smoke = async (url, options) => fetch(url, { ...options, redirect: 'manual' })
  if (!(await smoke(agentsUrl)).ok) throw new Error('Agents smoke check failed before publish')
  for (const { slug, aliases = [], playbackId, comparison, posterTime = 0, original } of videos) {
    for (const route of [slug, ...aliases, ...(original ? [slug + '/download'] : [])]) {
      const live = await smoke(origin + '/' + route, { method: 'HEAD' })
      const legacy = next.migrating && ['n3wth', 'n3wth/download', 'da8baaf9360d8d17286dc538288766f6'].includes(route)
      if (live.status !== 404 && !live.headers.has('X-N3wth-Watch-Page') && !legacy) {
        throw new Error('Refusing to shadow an existing route: /' + route)
      }
    }
    for (const id of [playbackId, ...(comparison ? [comparison.plusPlaybackId] : [])]) {
      const playlist = await smoke('https://stream.mux.com/' + id + '.m3u8')
      if (!playlist.ok || !(await playlist.text()).startsWith('#EXTM3U')) throw new Error('Mux playback is unavailable for ' + slug)
      const poster = await smoke('https://image.mux.com/' + id + '/thumbnail.jpg?time=' + posterTime + '&width=1200', { method: 'HEAD' })
      if (!poster.ok) throw new Error('Mux social thumbnail is unavailable for ' + slug)
    }
    if (original) {
      const file = await smoke('https://r2.n3wth.com/' + original.key.split('/').map(encodeURIComponent).join('/'), { method: 'HEAD' })
      if (!file.ok || !file.headers.get('Content-Type')?.startsWith('video/mp4')) throw new Error('Original MP4 is unavailable for ' + slug)
    }
  }

  const backup = await mkdtemp(join(tmpdir(), 'stream-watch-'))
  await writeFile(join(backup, 'previous.mjs'), current.source, { mode: 0o600 })
  await writeFile(join(backup, 'candidate.mjs'), next.source, { mode: 0o600 })
  const syntax = spawnSync(process.execPath, ['--check', join(backup, 'candidate.mjs')], { encoding: 'utf8' })
  if (syntax.status !== 0) throw new Error(syntax.stderr || 'Worker syntax check failed')
  if (command === '--dry-run') {
    console.log('Validated live inputs and Worker candidate: ' + join(backup, 'candidate.mjs'))
    return
  }
  console.log('Rollback snapshot: ' + join(backup, 'previous.mjs'))

  if (next.source !== current.source) {
    const payload = new FormData()
    payload.set('metadata', new Blob([JSON.stringify({ main_module: current.name })], { type: 'application/json' }))
    payload.set(current.name, new Blob([next.source], { type: 'application/javascript+module' }), current.name)
    const latest = await getModule()
    if (latest.name !== current.name || latest.source !== current.source) throw new Error('Shared Worker changed during preparation')
    const result = await (await cloudflare('/content', { method: 'PUT', body: payload })).json()
    if (!result.success) throw new Error('Cloudflare did not accept the Worker content update')
  }

  for (let attempt = 0; attempt < 6; attempt++) {
    const published = await Promise.all(videos.map(async ({ slug, playbackId, original }) => {
      const response = await smoke(origin + '/' + slug)
      const html = await response.text()
      if (!response.ok || !response.headers.has('X-N3wth-Watch-Page') || !html.includes('playback-id="' + playbackId + '"')) return false
      if (!original) return true
      const file = await smoke(origin + '/' + slug + '/download', { method: 'HEAD' })
      return file.ok && file.headers.get('Content-Disposition') === 'attachment; filename="' + original.filename + '"'
    }))
    const liveFonts = await Promise.all(Object.keys(fonts).map(async path => {
      const response = await smoke(origin + path, { method: 'HEAD' })
      return response.ok && response.headers.get('Content-Type') === 'font/woff2'
    }))
    if (published.every(Boolean) && liveFonts.every(Boolean) && (await smoke(agentsUrl)).ok) {
      console.log('Verified live watch pages, originals and the Agents route.')
      return
    }
    if (attempt < 5) await new Promise(resolve => setTimeout(resolve, 2000))
  }
  throw new Error('Live verification failed. Inspect Worker versions and the rollback snapshot before retrying.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
