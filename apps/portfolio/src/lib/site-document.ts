/**
 * Published pages as markdown for the read-only MCP server.
 * Prose comes from the same data the site renders. Nothing here is fetched.
 */
import articleMeta from '../data/article-index.json'
import catalog from '../data/mcp-pages.json'
import digestIndex from '../data/digest-index.json'
import pieceSummaries from '../data/piece-summaries.json'
import routes from '../data/routes.json'
import writingIndex from '../data/writing-index.json'
import { education, experiences, installations, projects, siteConfig } from '../data/content'
import { kitPrimitives, uiHooks, uiTiers } from '../data/library'
import { projectPages, type ProjectPageSlug } from '../data/project-pages'
import type { DigestMeta } from './digest'

const origin = 'https://n3wth.com'

interface CatalogEntry {
  title: string
  markdown: string
  description?: string
  date?: string
  excerpt?: string
}

interface Catalog {
  notes: Record<string, CatalogEntry>
  docs: Record<string, CatalogEntry>
  digests: Record<string, CatalogEntry>
  essays: Record<string, CatalogEntry>
}

interface WritingNote {
  slug: string
  href: string
  title: string
  description: string
  tags: string[]
  date?: string
}

interface RouteMeta {
  path: string
  title: string
  description: string
}

const pages = catalog as Catalog
const notes = writingIndex as WritingNote[]
const digests = digestIndex as DigestMeta[]
const routeList = routes as RouteMeta[]
const summaries = pieceSummaries as Record<string, string>

/** The opening paragraph of llms.txt. Keep it identical to that file. */
export const publishedBio = 'Oliver Newth is an AI Product Lead at Google (2025 to present), developing AI platforms that integrate DeepMind models into production software. Previously at Covariant, Meta, and Microsoft. MEng from MIT (Kennedy Scholar). His independent AI projects are separate from his work at Google. He also builds large-scale light installations for Burning Man and San Francisco memorials.'

const homeLede = 'I build tools for working with AI and make large-scale light art.'

const externalRedirects: Record<string, string> = {
  '/projects/elephant-goldfish': 'https://egm.dev',
  '/docs/elephant-goldfish/quickstart': 'https://github.com/google/elephant-goldfish-model#install',
  '/docs/elephant-goldfish/workflows': 'https://github.com/google/elephant-goldfish-model#choose-a-skill',
}

const aliases: Record<string, string> = {
  '/support': '/contact',
  '/world': '/',
  '/notes': '/thinking',
  '/tags': '/thinking',
  '/docs/ui/api-and-recipes': '/docs/ui/entry-points',
  '/docs/ui/primitives-and-themes': '/docs/ui/primitives',
  '/docs/ui/site-compositions': '/docs/ui/layouts',
  '/docs/r3/tools': '/docs/r3/memory-tools',
  '/docs/r3/mcp': '/docs/r3/transport',
  '/docs/r3/r3/configuration': '/docs/r3/configuration',
  '/docs/r3/r3/knowledge-graph': '/docs/r3/knowledge-graph',
  '/docs/r3/r3/cache-tools': '/docs/r3/cache-tools',
  '/docs/r3/r3/memory-tools': '/docs/r3/memory-tools',
  '/docs/r3/r3/troubleshooting': '/docs/r3/troubleshooting',
}

export function absoluteUrl(href: string): string {
  if (href.startsWith('https://') || href.startsWith('http://')) return href
  return new URL(href, origin).href
}

export function normalizeSitePath(input: string): { path: string } | { error: string } {
  const raw = input.trim()
  if (!raw) return { error: 'path is required' }
  if (raw.length > 300) return { error: 'path is too long' }
  if (raw.includes('\\') || raw.includes('..')) return { error: 'path must be a site path' }
  let url: URL
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
    if (!raw.startsWith('https://') && !raw.startsWith('http://')) return { error: 'path must stay on n3wth.com' }
    try {
      url = new URL(raw)
    } catch {
      return { error: 'path must be a site path' }
    }
    if (url.hostname !== 'n3wth.com' && url.hostname !== 'www.n3wth.com') return { error: 'path must stay on n3wth.com' }
  } else if (raw.startsWith('//')) {
    return { error: 'path must stay on n3wth.com' }
  } else {
    try {
      url = new URL(raw.startsWith('/') ? raw : `/${raw}`, origin)
    } catch {
      return { error: 'path must be a site path' }
    }
  }
  let path: string
  try {
    path = decodeURIComponent(url.pathname)
  } catch {
    return { error: 'path must be a site path' }
  }
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1)
  if (!path.startsWith('/') || path.includes('..')) return { error: 'path must be a site path' }
  return { path }
}

function routePath(route: RouteMeta): string {
  return route.path ? `/${route.path}` : '/'
}

function articleMarkdown(id: string): { markdown: string, kind: 'essay' | 'summary' } | undefined {
  const article = articleMeta.find(entry => entry.id === id)
  if (!article) return undefined
  const prose = pages.essays[id]?.markdown
  const summary = summaries[id]
  const body = prose || summary
  const note = prose
    ? ''
    : '\n\nThis is the published summary. The page is an interactive essay, and this response does not include its section prose.'
  return {
    kind: prose ? 'essay' : 'summary',
    markdown: [`# ${article.title}`, '', article.date, '', article.dek, ...(body ? ['', body] : []), note].join('\n').trim(),
  }
}

function projectRecord(slug: string) {
  const compact = slug.toLowerCase().replace(/^@/, '').split('/').pop()?.replace(/[^a-z0-9]+/g, '') ?? ''
  return projects.find(project => {
    const id = project.id.replace(/[^a-z0-9]+/g, '')
    const name = project.name.toLowerCase().replace(/^@/, '').split('/').pop()?.replace(/[^a-z0-9]+/g, '')
    const urlSlug = project.url.split('/').filter(Boolean).pop()?.replace(/[^a-z0-9]+/g, '')
    return id === compact || name === compact || urlSlug === compact
  })
}

export function projectDocument(slug: string): { markdown: string, structured: Record<string, unknown> } | undefined {
  const project = projectRecord(slug)
  if (!project) return undefined
  const page = project.id in projectPages ? projectPages[project.id as ProjectPageSlug] : undefined
  const tags = [project.focus, ...project.tech].filter((tag): tag is string => Boolean(tag))
  const url = absoluteUrl(project.url)
  const lines = [`# ${project.name}`, '']
  if (project.question || page?.question) lines.push(project.question || page?.question || '', '')
  lines.push(page?.description || project.description, '')
  lines.push(`- Site: ${url}`)
  if (project.github) lines.push(`- Source: ${project.github}`)
  else if (page?.source) lines.push(`- Source: ${page.source}`)
  if (project.docs || page?.docs) lines.push(`- Docs: ${absoluteUrl(project.docs || page?.docs || '')}`)
  if (page?.install) lines.push(`- Install: \`${page.install}\``)
  if (tags.length) lines.push(`- Tags: ${tags.join(', ')}`)
  if (page) {
    for (const [heading, body] of page.sections) lines.push('', `## ${heading}`, '', body)
  }
  return {
    markdown: lines.join('\n').trim(),
    structured: {
      slug: project.id,
      name: project.name,
      url,
      summary: project.question || firstSentence(project.description),
      description: page?.description || project.description,
      tags,
      year: null,
      ...(project.focus ? { focus: project.focus } : {}),
      ...(project.github || page?.source ? { source: project.github || page?.source } : {}),
      ...(project.docs || page?.docs ? { docs: absoluteUrl(project.docs || page?.docs || '') } : {}),
      ...(page?.install ? { install: page.install } : {}),
    },
  }
}

function firstSentence(text: string): string {
  const stop = text.indexOf('. ')
  return stop === -1 ? text : text.slice(0, stop + 1)
}

function catalogMarkdown(entry: CatalogEntry): string {
  const body = entry.markdown.trim()
  const heading = body.startsWith('# ') ? '' : `# ${entry.title}\n\n`
  const dek = entry.description?.trim() || entry.excerpt?.trim()
  const summary = dek && !body.includes(dek) ? `${dek}\n\n` : ''
  const dated = entry.date && !body.includes(entry.date) ? `${entry.date}\n\n` : ''
  return `${heading}${dated}${summary}${body}`.trim()
}

function staticMarkdown(path: string): string | undefined {
  if (path === '/') {
    return [`# ${siteConfig.name}`, '', 'AI product lead at Google', '', homeLede, '', publishedBio].join('\n')
  }
  if (path === '/work') {
    const jobs = experiences.map(job => {
      const link = job.project ? `\n\n[${job.project.label}](${job.project.href})` : ''
      return `## ${job.company}\n\n${job.role} (${job.period})\n\n${job.summary}${link}`
    }).join('\n\n')
    return [`# Work`, '', routeList.find(route => route.path === 'work')?.description ?? '', '', jobs, '', `## Education`, '', education].join('\n')
  }
  if (path === '/projects') {
    const list = projects.map(project => `- [${project.name}](${absoluteUrl(project.url)}): ${project.description}`).join('\n')
    return [`# Projects`, '', routeList.find(route => route.path === 'projects')?.description ?? '', '', list].join('\n')
  }
  if (path === '/art') {
    const works = installations.map(work => `## ${work.title}\n\n${work.year}. ${work.location}.\n\n${work.tagline}`).join('\n\n')
    return [`# After dark`, '', routeList.find(route => route.path === 'art')?.description ?? '', '', works].join('\n')
  }
  if (path === '/thinking') {
    const essays = articleMeta.map(article => `- [${article.title}](${origin}/thinking/${article.id}) (${article.date}): ${article.dek}`).join('\n')
    return [`# Thinking`, '', routeList.find(route => route.path === 'thinking')?.description ?? '', '', essays, '', 'Garden notes live on the same path. Use list_notes to browse them.'].join('\n')
  }
  if (path === '/library') {
    const kit = kitPrimitives.map(item => `- ${item.name}: ${item.blurb}`).join('\n')
    const tiers = uiTiers.map(tier => `### ${tier.name}\n\n${tier.components.join(', ')}`).join('\n\n')
    return [`# Library`, '', routeList.find(route => route.path === 'library')?.description ?? '', '', '## Essay kit', '', kit, '', '## @n3wth/ui', '', tiers, '', '## Hooks', '', uiHooks.join(', ')].join('\n')
  }
  if (path === '/contact') {
    return [
      '# Contact',
      '',
      'For collaborations and general inquiries, email me or find me on LinkedIn.',
      '',
      `- Email: ${siteConfig.email}`,
      `- LinkedIn: ${siteConfig.social.linkedin}`,
      `- GitHub: ${siteConfig.social.github}`,
      '',
      '## Support',
      '',
      'For help with a project, include its name, what you expected, and what happened. Screenshots and steps to reproduce the problem help. Leave out passwords and private data.',
      '',
      '- n3wth.com (support@n3wth.com): Portfolio, writing, and experiments.',
      '- hop.flights (support@hop.flights): Flight search and booking tools.',
      '- lunchmoney.sh (support@n3wth.com): Unofficial Lunch Money plugin for Claude, Codex, and Cursor.',
      '- theywontshutup.com (support@n3wth.com): AI voice hotline — call and chat with AI characters.',
    ].join('\n')
  }
  if (path === '/digest') {
    const list = digests.map(issue => `- [${issue.title}](${origin}${issue.href}) (${issue.date}): ${issue.excerpt}`).join('\n')
    return [`# Digest`, '', 'A weekly roundup of posts on X.', '', list || 'No digests yet.'].join('\n')
  }
  if (path === '/before-you-ship') {
    const route = routeList.find(entry => entry.path === 'before-you-ship')
    return [`# ${route?.title ?? 'Before You Ship'}`, '', route?.description ?? ''].join('\n')
  }
  if (path === '/graph') {
    const route = routeList.find(entry => entry.path === 'graph')
    return [`# ${route?.title ?? 'Site graph'}`, '', route?.description ?? ''].join('\n')
  }
  return undefined
}

export interface SitePage {
  path: string
  title: string
  url: string
  markdown: string
  kind?: 'essay' | 'summary'
}

export function readSitePage(input: string): SitePage | { error: string } {
  const normalized = normalizeSitePath(input)
  if ('error' in normalized) return normalized
  const redirected = externalRedirects[normalized.path]
  if (redirected) return { error: `This path redirects off-site to ${redirected}` }
  const path = aliases[normalized.path] ?? normalized.path
  const catalogEntry = pages.notes[path] ?? pages.docs[path] ?? pages.digests[path]
  if (catalogEntry) {
    return { path, title: catalogEntry.title, url: absoluteUrl(path), markdown: catalogMarkdown(catalogEntry) }
  }
  const articleId = path.startsWith('/thinking/') ? path.slice('/thinking/'.length) : ''
  const article = articleId && !articleId.includes('/') ? articleMarkdown(articleId) : undefined
  if (article) {
    const meta = articleMeta.find(entry => entry.id === articleId)
    return { path, title: meta?.title ?? articleId, url: absoluteUrl(path), markdown: article.markdown, kind: article.kind }
  }
  const projectSlug = path.startsWith('/projects/') ? path.slice('/projects/'.length) : ''
  if (projectSlug && !projectSlug.includes('/')) {
    const project = projectDocument(projectSlug)
    if (project) return { path, title: String(project.structured.name), url: absoluteUrl(path), markdown: project.markdown }
  }
  const composed = staticMarkdown(path)
  if (composed) {
    const title = composed.split('\n', 1)[0]?.replace(/^# /, '') || path
    return { path, title, url: absoluteUrl(path), markdown: composed }
  }
  const route = routeList.find(entry => routePath(entry) === path)
  if (route) {
    return { path, title: route.title, url: absoluteUrl(path), markdown: [`# ${route.title}`, '', route.description].join('\n') }
  }
  return { error: `Unknown page: ${path}` }
}

export function writingEntries(limit: number) {
  const essays = articleMeta.map(article => ({
    kind: 'essay' as const,
    title: article.title,
    url: `${origin}/thinking/${article.id}`,
    date: article.date,
    summary: article.dek,
  }))
  const issues = digests.map(issue => ({
    kind: 'digest' as const,
    title: issue.title,
    url: absoluteUrl(issue.href),
    date: issue.date,
    summary: issue.excerpt,
  }))
  return [...essays, ...issues].sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title)).slice(0, limit)
}

export function noteEntries(tag: string | undefined, limit: number) {
  const needle = tag?.trim().toLowerCase()
  const matched = notes.filter(note => !needle || note.tags.some(item => item.toLowerCase().includes(needle)))
  return matched
    .map(note => ({
      title: note.title,
      url: absoluteUrl(note.href),
      date: note.date ?? null,
      summary: note.description,
      tags: note.tags,
    }))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.title.localeCompare(b.title))
    .slice(0, limit)
}

export function installationEntries(limit: number) {
  return installations.slice(0, limit).map(work => ({
    title: work.title,
    year: work.year,
    location: work.location,
    summary: work.tagline,
    url: `${origin}/art#${work.id}`,
  }))
}

export function aboutDocument(): { markdown: string, structured: Record<string, unknown> } {
  const current = experiences[0]
  const markdown = [
    `# ${siteConfig.name}`,
    '',
    'AI product lead at Google',
    '',
    homeLede,
    '',
    publishedBio,
    '',
    '## Current focus',
    '',
    current ? `${current.role} at ${current.company} (${current.period}). ${current.summary}` : homeLede,
    ...(current?.project ? ['', `[${current.project.label}](${current.project.href})`] : []),
    '',
    '## Experience',
    '',
    ...experiences.flatMap(job => [`- ${job.role}, ${job.company} (${job.period}). ${job.summary}`]),
    '',
    education,
    '',
    '## Contact',
    '',
    'For collaborations and general inquiries, email me or find me on LinkedIn.',
    '',
    `- Email: ${siteConfig.email}`,
    `- LinkedIn: ${siteConfig.social.linkedin}`,
    `- GitHub: ${siteConfig.social.github}`,
    `- Support: support@n3wth.com`,
    '- Location: San Francisco',
  ].join('\n')
  return {
    markdown,
    structured: {
      name: siteConfig.name,
      focus: current ? `${current.role} at ${current.company}` : 'AI product lead at Google',
      summary: homeLede,
      bio: publishedBio,
      email: siteConfig.email,
      support: 'support@n3wth.com',
      location: 'San Francisco',
      links: [
        { name: 'Email', url: `mailto:${siteConfig.email}` },
        { name: 'LinkedIn', url: siteConfig.social.linkedin },
        { name: 'GitHub', url: siteConfig.social.github },
        { name: 'Site', url: origin },
      ],
    },
  }
}

export function projectList(tag: string | undefined, limit: number) {
  const needle = tag?.trim().toLowerCase()
  return projects.flatMap(project => {
    const tags = [project.focus, ...project.tech].filter((item): item is string => Boolean(item))
    if (needle && !tags.some(item => item.toLowerCase().includes(needle))) return []
    const page = project.id in projectPages ? projectPages[project.id as ProjectPageSlug] : undefined
    return [{
      name: project.name,
      url: absoluteUrl(project.url),
      summary: project.question || page?.question || firstSentence(project.description),
      tags,
      year: null,
    }]
  }).slice(0, limit)
}
