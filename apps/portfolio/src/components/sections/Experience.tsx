import { ArrowRight } from 'lucide-react'
import { education, experiences } from '../../data/content'
import { SiteSection, SiteHeading, SiteText } from '@n3wth/ui/site'
import { GlassButton } from '../liquid-glass/glass-button'

export function Experience() {
  return (
    <SiteSection id="work" aria-label="Experience" className="site-content-gutter" style={{ paddingTop: 0 }}>
      <div className="work-body">
        <ol className="work-chapters">
          {experiences.map((exp) => (
            <li key={exp.id} id={exp.id} className="work-chapter">
              <div className="work-chapter-title">
                <div>
                  <SiteHeading variant="item" level={2} className="work-company">{exp.company}</SiteHeading>
                  <SiteText className="work-detail">{exp.role}</SiteText>
                </div>
                <SiteText className="work-period">{exp.period}</SiteText>
              </div>
              <div className="work-chapter-story">
                <p>{exp.summary}</p>
                {exp.project && (
                  <GlassButton asChild size="lg" material="tinted" pull={false} icon={<ArrowRight aria-hidden="true" />}>
                    <a className="work-project" href={exp.project.href}>{exp.project.label}</a>
                  </GlassButton>
                )}
                {exp.metric && <p className="work-recognition">{exp.metric.label}, {exp.metric.value}</p>}
              </div>
            </li>
          ))}
        </ol>
        <div className="work-education">
          <SiteText className="work-detail">{education}</SiteText>
        </div>
      </div>
    </SiteSection>
  )
}
