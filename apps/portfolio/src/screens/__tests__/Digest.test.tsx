import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import DigestIndex from '../DigestIndex'
import DigestIssue from '../DigestIssue'
import type { DigestIssue as DigestIssueData, DigestMeta } from '../../lib/digest'

const issue: DigestMeta = {
  slug: '2026-11-30',
  href: '/digest/2026-11-30',
  title: 'Week of November 30',
  excerpt: 'A short week on X.',
  date: '2026-11-30',
  tags: ['x'],
  readingTime: '1 min read',
}

describe('Digest index', () => {
  it('renders an empty collection', () => {
    render(<DigestIndex issues={[]} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Digest' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'No digests yet' })).toBeTruthy()
    expect(screen.queryByRole('list')).toBeNull()
  })

  it('lists issues newest first', () => {
    const older = issue
    const newer: DigestMeta = { ...issue, slug: '2026-12-07', href: '/digest/2026-12-07', title: 'Week of December 7', date: '2026-12-07' }
    render(<DigestIndex issues={[older, newer]} />)
    const titles = screen.getAllByRole('heading', { level: 2 }).map(heading => heading.textContent)
    expect(titles).toEqual(['Week of December 7', 'Week of November 30'])
    expect(screen.getByRole('link', { name: 'Week of December 7' })).toHaveAttribute('href', '/digest/2026-12-07')
    expect(screen.getByText('Nov 30, 2026')).toBeTruthy()
  })
})

describe('Digest issue', () => {
  it('renders the markdown in the initial HTML', () => {
    const page: DigestIssueData = {
      ...issue,
      html: '<h2 id="shipping">Shipping</h2><p><a href="https://x.com/n3wth/status/1">Source</a></p>',
      headings: [{ id: 'shipping', text: 'Shipping', level: 2 }],
    }
    const html = renderToString(<DigestIssue issue={page} />)
    expect(html).toContain('Week of November 30')
    expect(html).toContain('href="#shipping"')
    expect(html).toContain('href="https://x.com/n3wth/status/1"')
    expect(html).toContain('Nov 30, 2026')
  })
})
