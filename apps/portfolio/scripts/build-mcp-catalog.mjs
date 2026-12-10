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
  return markdown
    .replace(/^\s*import\s+.+$/gm, '')
    .replace(/^\s*export\s+.+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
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

const catalog = { notes, docs, digests }
const file = resolve(appRoot, 'src/data/mcp-pages.json')
mkdirSync(dirname(file), { recursive: true })
writeFileSync(file, JSON.stringify(catalog))
console.log(`Built MCP catalog: ${Object.keys(notes).length} notes, ${Object.keys(docs).length} docs, ${Object.keys(digests).length} digests`)
