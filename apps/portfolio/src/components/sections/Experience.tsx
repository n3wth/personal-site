import { education } from '../../data/content'
import { SiteSection, SiteText } from '@n3wth/ui/site'
import Steps06 from '../blocks/steps-06'

export function Experience() {
  return (
    <SiteSection id="work" aria-label="Experience" style={{ paddingTop: 0 }}>
      <div className="pro-block"><Steps06 /></div>
      <div className="work-education site-content-gutter">
        <SiteText className="work-detail">{education}</SiteText>
      </div>
    </SiteSection>
  )
}
