import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import readingTime from 'reading-time'
import { extractHeadings, markdownToHtml } from './notes/lib/markdown.ts'

const appRoot = fileURLToPath(new URL('../', import.meta.url))
const FILE = /^(\d{4}-\d{2}-\d{2})\.mdx?$/
const KEYS = ['title', 'date', 'slug', 'excerpt', 'tags']

/** YAML dates and date-shaped strings, normalized to YYYY-MM-DD. */
export function digestText(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10)
  return typeof value === 'string' ? value.trim() : ''
}

/** Monday of the issue week, as YYYY-MM-DD. Accepts a YAML date or a string. */
export function digestDate(value) {
  const text = digestText(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null
  const parsed = new Date(`${text}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== text || parsed.getUTCDay() !== 1) return null
  return text
}

export function readDigestFile(fileName, raw) {
  const match = FILE.exec(fileName)
  if (!match) throw new Error(`${fileName}: file name must be YYYY-MM-DD.md or YYYY-MM-DD.mdx`)
  const { data, content } = matter(raw)
  const keys = Object.keys(data)
  const missing = KEYS.filter(key => !keys.includes(key))
  const extra = keys.filter(key => !KEYS.includes(key))
  if (missing.length || extra.length) {
    const problems = [
      extra.length ? `unexpected ${extra.join(', ')}` : '',
      missing.length ? `missing ${missing.join(', ')}` : '',
    ].filter(Boolean).join('; ')
    throw new Error(`${fileName}: frontmatter must contain ${KEYS.join(', ')}; ${problems}`)
  }
  const date = digestDate(data.date)
  const slug = digestText(data.slug)
  if (!date) throw new Error(`${fileName}: date must be the Monday of that week as YYYY-MM-DD`)
  if (slug !== match[1] || date !== match[1]) throw new Error(`${fileName}: date and slug must match the file name`)
  if (typeof data.title !== 'string' || !data.title.trim()) throw new Error(`${fileName}: title must be a non-empty string`)
  if (typeof data.excerpt !== 'string' || !data.excerpt.trim()) throw new Error(`${fileName}: excerpt must be a non-empty string`)
  if (!Array.isArray(data.tags) || data.tags.some(tag => typeof tag !== 'string' || !tag.trim())) {
    throw new Error(`${fileName}: tags must be a list of strings`)
  }
  if (!content.trim()) throw new Error(`${fileName}: body must include the week's sections`)
  return {
    slug: match[1],
    title: data.title.trim(),
    excerpt: data.excerpt.trim(),
    date,
    tags: data.tags.map(tag => tag.trim()),
    content,
  }
}

export async function buildDigest({
  contentDir = resolve(appRoot, 'content/digest'),
  indexFile = resolve(appRoot, 'src/data/digest-index.json'),
  outputDir = resolve(appRoot, 'public/digest'),
} = {}) {
  let names = []
  try {
    names = readdirSync(contentDir)
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
  const stray = names.filter(name => /\.mdx?$/i.test(name) && name !== 'README.md' && !FILE.test(name))
  if (stray.length) throw new Error(`Digest file names must be YYYY-MM-DD.md or YYYY-MM-DD.mdx: ${stray.join(', ')}`)
  const issues = []
  for (const name of names.filter(name => FILE.test(name)).sort()) {
    const parsed = readDigestFile(name, readFileSync(resolve(contentDir, name), 'utf8'))
    const html = await markdownToHtml(parsed.content)
    issues.push({
      slug: parsed.slug,
      href: `/digest/${parsed.slug}`,
      title: parsed.title,
      excerpt: parsed.excerpt,
      date: parsed.date,
      tags: parsed.tags,
      readingTime: readingTime(parsed.content).text,
      html,
      headings: extractHeadings(html),
    })
  }
  const seen = new Set()
  for (const issue of issues) {
    if (seen.has(issue.slug)) throw new Error(`${issue.slug}: duplicate digest`)
    seen.add(issue.slug)
  }
  issues.sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug))
  rmSync(outputDir, { recursive: true, force: true })
  for (const issue of issues) {
    const file = resolve(outputDir, `${issue.slug}.json`)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, JSON.stringify(issue, null, 2) + '\n')
  }
  const index = issues.map(({ html, headings, ...meta }) => meta)
  mkdirSync(dirname(indexFile), { recursive: true })
  writeFileSync(indexFile, JSON.stringify(index, null, 2) + '\n')
  return index
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const index = await buildDigest()
  console.log(`Built ${index.length} digest issues`)
}
