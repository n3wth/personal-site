export interface DigestMeta {
  slug: string
  href: string
  title: string
  excerpt: string
  date: string
  tags: string[]
  readingTime: string
}

export interface DigestIssue extends DigestMeta {
  html: string
  headings: { id: string; text: string; level: number }[]
}

export function formatDigestDate(value: string): string {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
