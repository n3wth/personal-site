import { withTheme } from '../components/withTheme'
import { ArrowRight, Github } from 'lucide-react'
import { SiteHeading } from '@n3wth/ui/site'
import { projects, sections } from '../data/content'
import { ProjectVisual } from '../components/ProjectVisual'
import { SectionHeader } from '../components/Frame'
import { GlassButton } from '../components/liquid-glass/glass-button'

const featuredIds = ['r3', 'ui']

function Projects() {

  return <>
    <SectionHeader story="projects" title={sections.projects.name} description="Tools and prototypes for working with AI, building interfaces, and planning travel." />
    <div className="site-content-gutter project-index">
      {featuredIds.map(slug => {
        const project = projects.find(item => item.id === slug)!
        return <article key={slug} className={`project-feature project-feature--${slug}`}>
          <div className="project-feature-copy">
            <div className="project-feature-heading">
              <SiteHeading level={2}><a href={`/projects/${slug}`}>{project.name}</a></SiteHeading>
              {project.github && <a className="project-source" href={project.github} aria-label={`${project.name} source on GitHub`} title="Source on GitHub" target="_blank" rel="noopener noreferrer"><Github size={16} strokeWidth={2} aria-hidden="true" /></a>}
            </div>
            <p className="project-purpose">{project.question}</p>
            <p>{project.description}</p>
            <div className="project-actions">
              {project.docs && (
                <GlassButton asChild size="lg" material="tinted" pull={false} icon={<ArrowRight aria-hidden="true" />}>
                  <a href={project.docs}>Documentation</a>
                </GlassButton>
              )}
            </div>
          </div>
          <ProjectVisual slug={slug} />
        </article>
      })}
      <section className="project-other" aria-labelledby="more-projects">
        <SiteHeading level={2} id="more-projects">More projects</SiteHeading>
        <div className="project-other-list">{projects.filter(project => !featuredIds.includes(project.id)).map(project => <article id={project.id} key={project.id}>
          <SiteHeading level={3} variant="item"><a href={project.url} target={project.url.startsWith('/') ? undefined : '_blank'} rel={project.url.startsWith('/') ? undefined : 'noopener noreferrer'}>{project.name}</a></SiteHeading>
          <div>
            <p>{project.description}</p>
            {project.github && project.github !== project.url && <a className="project-other-source" href={project.github} target="_blank" rel="noopener noreferrer" aria-label={`${project.name} source on GitHub`}>Source on GitHub</a>}
          </div>
        </article>)}</div>
      </section>
    </div>
  </>
}

export default withTheme(Projects)
