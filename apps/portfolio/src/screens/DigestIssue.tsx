import { SiteHeading, SiteText } from '@n3wth/ui/site'
import { withTheme } from '../components/withTheme'
import { formatDigestDate, type DigestIssue as DigestIssueData } from '../lib/digest'
import '../notes.css'

function DigestIssue({ issue }: { issue: DigestIssueData }) {
  const headings = issue.headings.filter(heading => heading.level <= 3)
  const showRail = headings.filter(heading => heading.level === 2).length >= 5
  const outline = (
    <nav aria-label="Contents" className="n3wth-site-reading-outline-content">
      {headings.map(({ id, text, level }) => <a key={id} className={level === 3 ? 'ms-3' : undefined} href={`#${id}`}>{text}</a>)}
    </nav>
  )

  return (
    <article className={`site-content-gutter thinking-note thinking-reading-page${showRail ? ' thinking-note-long' : ''}`}>
      <div className="thinking-note-intro">
        <header>
          <SiteHeading variant="page" level={1}>{issue.title}</SiteHeading>
          <SiteText className="thinking-note-deck">{issue.excerpt}</SiteText>
        </header>
        <div className="thinking-note-details">
          <p className="thinking-note-meta">
            <time dateTime={issue.date}>{formatDigestDate(issue.date)}</time>
            <span>{issue.readingTime}</span>
            {issue.tags.map(tag => <span key={tag}>{tag}</span>)}
          </p>
        </div>
      </div>
      <div className="thinking-note-layout">
        {headings.length > 0 && (
          <details className="thinking-note-outline n3wth-site-reading-outline">
            <summary className="n3wth-site-reading-outline-label">Contents</summary>
            {outline}
          </details>
        )}
        {showRail && (
          <aside className="thinking-note-rail">
            <p>Contents</p>
            {outline}
          </aside>
        )}
        <div className="thinking-note-body min-w-0">
          {/* HTML comes from the repository's trusted Markdown build pipeline. */}
          <div className="n3wth-site-prose thinking-note-prose" dangerouslySetInnerHTML={{ __html: issue.html }} />
        </div>
      </div>
    </article>
  )
}

export default withTheme(DigestIssue)
