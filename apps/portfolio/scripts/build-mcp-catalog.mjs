import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import { getPublishedNotes, resolveWikilink } from './notes/lib/content.ts'
import { notePath } from './notes/routes.mjs'
import { readDigestFile } from './build-digest.mjs'

const appRoot = fileURLToPath(new URL('../', import.meta.url))
const origin = 'https://n3wth.com'

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = join(dir, entry.name)
    if (entry.isDirectory()) return walk(file)
    return /\.mdx?$/.test(entry.name) ? [file] : []
  })
}

function pagePath(root, file) {
  const noExt = relative(root, file).replace(/\\/g, '/').replace(/\.mdx?$/, '')
  const trimmed = noExt.endsWith('/index') || noExt === 'index' ? noExt.replace(/\/?index$/, '') : noExt
  return `/${trimmed}`
}

function cleanWikilinks(markdown) {
  return markdown.replace(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|([^\]]+))?\]\]/g, (whole, target, label) => {
    const slug = resolveWikilink(String(target).trim())
    const text = String(label || target).trim()
    if (!slug) return text || whole
    const href = notePath(slug)
    return `[${text}](${origin}${href.startsWith('/') ? href : `/${href}`})`
  })
}

function cleanMdx(markdown) {
  const parts = markdown.split(/(```[\s\S]*?```)/g)
  return parts.map(part => part.startsWith('```')
    ? part
    : part.replace(/^\s*import\s+.+$/gm, '').replace(/^\s*export\s+.+$/gm, ''))
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function jsxInline(fragment) {
  return fragment
    .replace(/\{['"`]\s*['"`]\}/g, ' ')
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/g, (_, code) => `\`${code.trim()}\``)
    .replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (_, href, label) => `[${label.replace(/<[^>]+>/g, '').trim()}](${href})`)
    .replace(/<[^>]+>/g, '')
    .replace(/&rsquo;|&#8217;|&apos;|&#39;/g, "'")
    .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function stringList(source, name) {
  const match = source.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\n\\]`))
  if (!match) return null
  const items = [...match[1].matchAll(/'((?:\\'|[^'])*)'|"((?:\\"|[^"])*)"/g)]
    .map(item => (item[1] ?? item[2]).replace(/\\'/g, "'").replace(/\\"/g, '"').trim())
    .filter(Boolean)
  if (!items.length || !items.some(item => item.length >= 40)) return null
  return items
}

function listMarkdown(source, html) {
  const mapped = html.match(/\{(\w+)\.map\b/)
  const mappedItems = mapped ? stringList(source, mapped[1]) : null
  const items = mappedItems ?? [...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)]
    .map(li => jsxInline(li[1]).replace(/^\{[^}]+\}$/, '').trim())
    .filter(Boolean)
  if (items.join(' ').length < 40) return ''
  return items.map(item => `- ${item}`).join('\n')
}

/** Section copy from a Thinking piece, in source order. Inline code and lists stay with the paragraph they follow. */
function extractProse(source) {
  const start = source.search(/export default function/)
  const body = start >= 0 ? source.slice(start) : source
  const chunks = []
  const taken = []
  const covers = index => taken.some(([from, to]) => index >= from && index < to)
  const keep = (index, text) => {
    if (text) chunks.push({ index, text })
  }
  for (const match of body.matchAll(/prose=\{\s*<>([\s\S]*?)<\/>/g)) {
    keep(match.index, jsxInline(match[1]))
    taken.push([match.index, match.index + match[0].length])
  }
  for (const match of body.matchAll(/<Blockquote\b[^>]*>([\s\S]*?)<\/Blockquote>/g)) {
    if (covers(match.index)) continue
    keep(match.index, jsxInline(match[1]))
    taken.push([match.index, match.index + match[0].length])
  }
  for (const match of body.matchAll(/<(?:ol|ul)\b[^>]*>([\s\S]*?)<\/(?:ol|ul)>/g)) {
    if (covers(match.index)) continue
    keep(match.index, listMarkdown(source, match[0]))
    taken.push([match.index, match.index + match[0].length])
  }
  for (const match of body.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/g)) {
    if (covers(match.index)) continue
    if (/uppercase|font-mono|aria-hidden/.test(match[1])) continue
    const text = jsxInline(match[2])
    if (text.length >= 40) keep(match.index, text)
  }
  for (const match of body.matchAll(/\b(?:caption|title|description)\s*=\s*"([^"]+)"/g)) {
    if (covers(match.index)) continue
    const text = jsxInline(match[1])
    if (text.length >= 40) keep(match.index, text)
  }
  return chunks.sort((a, b) => a.index - b.index).map(chunk => chunk.text).join('\n\n')
}

function essayFiles(registry) {
  const imports = new Map()
  for (const line of registry.split('\n')) {
    const found = line.match(/const (\w+) = .*import\('\.\/([^']+)'\)/)
    if (found) imports.set(found[1], found[2])
  }
  const bodies = registry.slice(registry.indexOf('const bodies'))
  const files = {}
  for (const match of bodies.matchAll(/(?:'([^']+)'|(\w+))\s*:\s*(\w+)/g)) {
    const file = imports.get(match[3])
    const id = match[1] || match[2]
    if (file && id) files[id] = file.endsWith('.tsx') ? file : `${file}.tsx`
  }
  return files
}

function record(entries, path, value) {
  if (entries[path]) throw new Error(`Duplicate MCP page: ${path}`)
  entries[path] = value
}

const notes = {}
for (const note of getPublishedNotes()) {
  record(notes, notePath(note.slug), {
    title: note.title,
    markdown: cleanWikilinks(note.content).trim(),
  })
}

const docsRoot = resolve(appRoot, 'src/content/docs')
const docs = {}
for (const file of walk(docsRoot).sort()) {
  const parsed = matter(readFileSync(file, 'utf8'))
  const title = typeof parsed.data.title === 'string' && parsed.data.title.trim()
    ? parsed.data.title.trim()
    : relative(docsRoot, file)
  const description = typeof parsed.data.description === 'string' ? parsed.data.description.trim() : ''
  record(docs, pagePath(docsRoot, file), {
    title,
    ...(description ? { description } : {}),
    markdown: cleanMdx(parsed.content),
  })
}

const registry = readFileSync(resolve(appRoot, 'src/components/thinking/registry.tsx'), 'utf8')
const pieces = resolve(appRoot, 'src/components/thinking')
const essays = {}
for (const [id, file] of Object.entries(essayFiles(registry))) {
  const markdown = extractProse(readFileSync(resolve(pieces, file), 'utf8'))
  if (!markdown) throw new Error(`No essay prose extracted for ${id} (${file})`)
  const meta = JSON.parse(readFileSync(resolve(appRoot, 'src/data/article-index.json'), 'utf8')).find(entry => entry.id === id)
  record(essays, id, { title: meta?.title || id, markdown })
}

const digestDir = resolve(appRoot, 'content/digest')
const digests = {}
for (const name of readdirSync(digestDir).filter(entry => /^\d{4}-\d{2}-\d{2}\.mdx?$/.test(entry)).sort()) {
  const issue = readDigestFile(name, readFileSync(resolve(digestDir, name), 'utf8'))
  record(digests, `/digest/${issue.slug}`, {
    title: issue.title,
    date: issue.date,
    excerpt: issue.excerpt,
    markdown: issue.content.trim(),
  })
}

const catalog = { notes, docs, digests, essays }
const file = resolve(appRoot, 'src/data/mcp-pages.json')
mkdirSync(dirname(file), { recursive: true })
writeFileSync(file, JSON.stringify(catalog))
console.log(`Built MCP catalog: ${Object.keys(notes).length} notes, ${Object.keys(docs).length} docs, ${Object.keys(digests).length} digests, ${Object.keys(essays).length} essays`)
