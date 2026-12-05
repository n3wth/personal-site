import { PageHeader } from '@n3wth/ui/site'
import { withTheme } from '../components/withTheme'
import { formatDigestDate, type DigestIssue as DigestIssueData } from '../lib/digest'
import '../notes.css'

function DigestIssue({ issue }: { issue: DigestIssueData }) {
  const headings = issue.headings.filter(heading => heading.level <= 3)
  return (
    <article className="site-content-gutter thinking-note thinking-reading-page">
      <PageHeader spacing="compact" title={issue.title} description={issue.excerpt} />
      <p className="text-sm mt-4" style={{ color: 'var(--ink-dim)' }}>
        <time dateTime={issue.date}>{formatDigestDate(issue.date)}</time>
        {' · '}
        {issue.readingTime}
      </p>
      {issue.tags.length > 0 && (
        <p className="flex flex-wrap gap-x-5 mt-2 text-sm" style={{ color: 'var(--ink-dim)' }}>
          {issue.tags.map(tag => <span className="inline-flex min-h-11 items-center" key={tag}>{tag}</span>)}
        </p>
      )}
      <div className="thinking-note-layout">
        {headings.length > 0 && (
          <details className="thinking-note-outline n3wth-site-reading-outline">
            <summary className="n3wth-site-reading-outline-label">Contents</summary>
            <nav aria-label="Contents" className="n3wth-site-reading-outline-content">
              {headings.map(({ id, text, level }) => <a key={id} className={level === 3 ? 'ms-3' : undefined} href={`#${id}`}>{text}</a>)}
            </nav>
          </details>
        )}
        <div className="min-w-0">
          {/* HTML comes from the repository's trusted Markdown build pipeline. */}
          <div className="n3wth-site-prose thinking-note-prose" dangerouslySetInnerHTML={{ __html: issue.html }} />
        </div>
      </div>
    </article>
  )
}

export default withTheme(DigestIssue)
