/**
 * The same index the search palette filters on a keystroke. Kept here so
 * the palette and the read-only MCP server cannot drift apart.
 */
import articleMeta from '../data/article-index.json'
import digestMeta from '../data/digest-index.json'
import gardenSearch from '../data/garden-search.json'
import { ecosystem, kitPrimitives, uiHooks, uiTiers } from '../data/library'
import { navigation, projects } from '../data/content'
import { shipReviewPath } from './shipReview'
import type { ResultGroup, SearchItem } from './search'

function firstSentence(text: string): string {
  const stop = text.indexOf('. ')
  return stop === -1 ? text : text.slice(0, stop + 1)
}

/* Mirrors the route table minus utility routes (/error, /login, /logout, 404).
   A new user-facing route must be added here too. */
const pages: SearchItem[] = [
  {
    id: 'page-home',
    title: 'Home',
    subtitle: 'One full-screen scene, and the way into the rest of it',
    href: '/',
    group: 'Pages',
  },
  ...navigation.map(({ name, href, description }) => ({
    id: `page-${href.slice(1)}`,
    title: name,
    subtitle: description,
    href,
    group: 'Pages' as const,
  })),
  {
    id: 'page-before-you-ship',
    title: 'Before You Ship',
    subtitle: 'Review an AI feature and generate an acceptance test',
    href: shipReviewPath,
    group: 'Pages',
  },
  {
    id: 'page-support',
    title: 'Support',
    subtitle: 'One inbox for n3wth.com, hop.flights, lunchmoney.sh and theywontshutup.com',
    href: '/support',
    group: 'Pages',
  },
  {
    id: 'page-digest',
    title: 'Digest',
    subtitle: 'A weekly roundup of posts on X',
    href: '/digest',
    group: 'Pages',
  },
]

const digests: SearchItem[] = (digestMeta as Array<{ slug: string, title: string, excerpt: string, tags: string[] }>).map(issue => ({
  id: `digest-${issue.slug}`,
  title: issue.title,
  subtitle: issue.excerpt,
  tags: issue.tags,
  href: `/digest/${issue.slug}`,
  group: 'Pages' as const,
}))

const thinking: SearchItem[] = articleMeta.map(meta => ({
  id: `thinking-${meta.id}`,
  title: meta.title,
  subtitle: meta.dek,
  href: `/thinking/${meta.id}`,
  group: 'Thinking' as const,
}))

const kit: SearchItem[] = kitPrimitives.map(primitive => ({
  id: `kit-${primitive.id}`,
  title: primitive.name,
  subtitle: firstSentence(primitive.blurb),
  href: `/library#kit-${primitive.id}`,
  group: 'Library' as const,
}))

const hooks: SearchItem[] = uiHooks.map(name => ({
  id: `ui-hook-${name.toLowerCase()}`,
  title: name,
  subtitle: '@n3wth/ui hook',
  href: `/library#ui-hook-${name.toLowerCase()}`,
  group: 'Library' as ResultGroup,
}))

const ui: SearchItem[] = uiTiers.flatMap(tier => {
  const tierLabel = tier.name.replace(/s$/, '').toLowerCase()
  return tier.components.map(name => ({
    id: `ui-${name.toLowerCase()}`,
    title: name,
    subtitle: `@n3wth/ui ${tierLabel}`,
    href: `/library#ui-${name.toLowerCase()}`,
    group: 'Library' as ResultGroup,
  }))
})

/** Section routes already appear in pages, even if an older project still points at one. */
export const searchProjects: SearchItem[] = projects
  .filter(project => !navigation.some(section => section.href === project.url))
  .map(project => ({
    id: `project-${project.id}`,
    title: project.name,
    subtitle: project.description,
    tags: [project.focus, ...project.tech].filter((tag): tag is string => Boolean(tag)),
    href: project.url,
    external: project.url.startsWith('http'),
    group: 'Projects' as const,
  }))

interface GardenNote {
  title: string
  href: string
  description: string
  tags?: string[]
  section: string | null
}

const garden: SearchItem[] = (gardenSearch as { notes: GardenNote[] }).notes.map(note => ({
  id: `garden-${note.href}`,
  title: note.title,
  subtitle: [note.description, note.section].filter((part): part is string => Boolean(part && part.length > 0)).join(' · ') || undefined,
  tags: note.tags,
  href: note.href,
  external: false,
  group: 'Garden' as ResultGroup,
}))

const elsewhere: SearchItem[] = ecosystem
  .filter(property => !searchProjects.some(project => project.href === property.href))
  .map(property => ({
    id: `elsewhere-${property.id}`,
    title: property.name,
    subtitle: property.purpose,
    href: property.href,
    external: property.href.startsWith('http'),
    group: 'Elsewhere' as const,
  }))

export const searchCorpus: SearchItem[] = [
  ...pages,
  ...digests,
  ...searchProjects,
  ...thinking,
  ...kit,
  ...ui,
  ...hooks,
  ...garden,
  ...elsewhere,
]
