import { withTheme } from '../components/withTheme'
import { ArrowRight } from 'lucide-react'
import { CodeBlock } from '@n3wth/ui'
import { SiteSection, SiteHeading } from '@n3wth/ui/site'
import { projects } from '../data/content'
import { projectPages } from '../data/project-pages'
import { ProjectVisual } from '../components/ProjectVisual'
import { GlassButton } from '../components/liquid-glass/glass-button'

const details = projectPages

type ProjectSlug = keyof typeof projectPages

function ProjectPage({ slug }: { slug: string }) {
  const detail = slug && slug in details ? details[slug as ProjectSlug] : undefined
  const project = projects.find(item => item.id === slug)

  if (!detail || !project) {
    return <div className="site-content-gutter py-24"><SiteHeading level={1}>Project not found</SiteHeading><a className="mt-6 inline-block underline" href="/projects">All projects</a></div>
  }

  return <>
    <header className="site-content-gutter project-detail">
      <div className="project-detail-hero">
        <div>
          <h1 className="project-detail-title">{detail.title}</h1>
          <p className="project-detail-purpose">{detail.question}</p>
          <p className="project-detail-description">{detail.description}</p>
          <div className="project-actions">
            <GlassButton asChild size="lg" material="tinted" pull={false} icon={<ArrowRight aria-hidden="true" />}>
              <a href={detail.docs}>Documentation</a>
            </GlassButton>
            <a href={detail.source} target="_blank" rel="noopener noreferrer">Source</a>
          </div>
        </div>
        <ProjectVisual slug={slug!} />
      </div>
    </header>
    <SiteSection className="site-content-gutter">
      <div className="project-detail-body">
        <div className="project-install">
          <SiteHeading level={2}>Install</SiteHeading>
          <CodeBlock code={detail.install} language="bash" size="sm" isWrapped showCopyButton />
        </div>
        <div className="project-detail-notes">
          {detail.sections.map(([heading, body]) => <article key={heading}><SiteHeading variant="item" level={2}>{heading}</SiteHeading><p>{body}</p></article>)}
        </div>
      </div>
    </SiteSection>
  </>
}

export default withTheme(ProjectPage)
