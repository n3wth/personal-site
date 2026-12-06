import { education, experiences } from '../../data/content'
import { SiteSection, SiteHeading, SiteText } from '@n3wth/ui/site'

export function Experience() {
  return (
    <SiteSection id="work" aria-label="Experience" className="site-content-gutter" style={{ paddingTop: 0 }}>
      <div className="work-body">
        <ol className="work-chapters">
          {experiences.map((exp) => (
            <li key={exp.id} id={exp.id} className="work-chapter">
              <div className="work-chapter-pin">
                <div className="work-chapter-title">
                  <SiteHeading variant="item" level={2}>
                    <span className="work-company">{exp.company}</span>
                  </SiteHeading>
                  <SiteText className="work-detail">{exp.role}</SiteText>
                </div>
                <div className="work-chapter-story">
                  <p>{exp.summary}</p>
                  {exp.project && <a className="link-underline work-project" href={exp.project.href}>{exp.project.label}</a>}
                  {exp.metric && <p className="work-recognition">{exp.metric.label}, {exp.metric.value}</p>}
                </div>
                <p className="work-period">{exp.period}</p>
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
