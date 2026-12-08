import { withTheme } from '../components/withTheme'
import { PageHeader } from '@n3wth/ui/site'
import '../notes.css'

export interface Note {
  slug: string
  href: string
  title: string
  description: string
  tags: string[]
  stage: 'seedling' | 'budding' | 'evergreen'
  readingTime: string
  date?: string
  updated?: string
  html: string
  headings: { id: string; text: string; level: number }[]
  outgoing: { title: string; href: string }[]
  backlinks: { slug: string; title: string; href: string; context: { before: string; mention: string; after: string } | null }[]
}

function ThinkingNote({ note }: { note: Note }) {
  const headings = note.headings.filter(heading => heading.level <= 3)
  const showRail = headings.filter(heading => heading.level === 2).length >= 5
  const outline = (
    <nav aria-label="Contents" className="n3wth-site-reading-outline-content">
      {headings.map(({ id, text, level }) => <a key={id} className={level === 3 ? 'ms-3' : undefined} href={`#${id}`}>{text}</a>)}
    </nav>
  )

  return (
    <article className={`site-content-gutter thinking-note thinking-reading-page${showRail ? ' thinking-note-long' : ''}`}>
      <div className="thinking-note-intro">
        <PageHeader align="center" spacing="compact" title={note.title} />
        <div className={`thinking-note-summary${note.description ? ' thinking-note-summary-with-deck' : ''}`}>
          {note.description && <p className="thinking-note-deck">{note.description}</p>}
          <div className="thinking-note-details">
            <p className="thinking-note-meta">
              {note.date && <time dateTime={note.date}>{new Date(note.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}</time>}
              <span>{note.readingTime}</span>
              <span>{note.stage}</span>
            </p>
            {note.tags.length > 0 && <nav aria-label="Note topics" className="flex flex-wrap gap-x-4">
              {note.tags.map(tag => <a className="link-underline inline-flex min-h-11 items-center text-sm" key={tag} href={`/thinking?topic=${encodeURIComponent(tag)}#notes`}>{tag}</a>)}
            </nav>}
          </div>
        </div>
      </div>
      <div className="thinking-note-layout">
        {headings.length > 0 && <details className="thinking-note-outline n3wth-site-reading-outline">
          <summary className="n3wth-site-reading-outline-label">Contents</summary>
          {outline}
        </details>}
        {showRail && <aside className="thinking-note-rail">
          <p>Contents</p>
          {outline}
        </aside>}
        <div className="thinking-note-body min-w-0">
          {/* HTML comes from the repository's trusted Markdown build pipeline. */}
          <div className="n3wth-site-prose thinking-note-prose" dangerouslySetInnerHTML={{ __html: note.html }} />
          {note.outgoing.length > 0 && <section className="mt-16" aria-labelledby="outgoing-heading">
            <h2 id="outgoing-heading" className="text-lg">Links to</h2>
            <ul className="mt-4 text-sm">
              {note.outgoing.map(link => <li key={link.href}>
                <a href={link.href} className="link-underline inline-flex min-h-11 items-center">{link.title}</a>
              </li>)}
            </ul>
          </section>}
          {note.backlinks.length > 0 && <section className="mt-16" aria-labelledby="backlinks-heading">
            <h2 id="backlinks-heading" className="text-lg">Linked from</h2>
            <ul className="mt-6 space-y-6">
              {note.backlinks.map(link => <li key={link.slug}>
                <a href={link.href} className="link-underline">{link.title}</a>
                {link.context && <p className="text-sm mt-2" style={{ color: 'var(--ink-dim)' }}>{link.context.before}{link.context.mention}{link.context.after}</p>}
              </li>)}
            </ul>
          </section>}
        </div>
      </div>
    </article>
  )
}

export default withTheme(ThinkingNote)
