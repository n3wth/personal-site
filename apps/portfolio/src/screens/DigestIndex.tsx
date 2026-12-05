import { PageHeader } from '@n3wth/ui/site'
import { withTheme } from '../components/withTheme'
import { formatDigestDate, type DigestMeta } from '../lib/digest'
import '../components/thinking/writingIndex.css'

function DigestIndex({ issues }: { issues: DigestMeta[] }) {
  const sorted = [...issues].sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug))
  return (
    <div className="site-content-gutter writing-index digest-index">
      <PageHeader spacing="compact" title="Digest" description="A weekly roundup of posts on X." />
      {sorted.length === 0 ? (
        <div className="writing-empty">
          <h2>No digests yet</h2>
          <p>Weekly roundups of posts on X will be listed here.</p>
        </div>
      ) : (
        <ul className="writing-results">
          {sorted.map(issue => (
            <li key={issue.slug}>
              <div>
                <h2><a href={issue.href}>{issue.title}</a></h2>
                <p>{issue.excerpt}</p>
                <span className="writing-entry-meta">
                  <time dateTime={issue.date}>{formatDigestDate(issue.date)}</time>
                  {' · Digest'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default withTheme(DigestIndex)
