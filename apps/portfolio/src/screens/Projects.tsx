import { withTheme } from '../components/withTheme'
import { sections } from '../data/content'
import { SectionHeader } from '../components/Frame'
import Features04 from '../components/blocks/features-04'

function Projects() {
  return <>
    <SectionHeader story="projects" title={sections.projects.name} description="Tools and prototypes for working with AI, building interfaces, and planning travel." />
    <div className="pro-block"><Features04 /></div>
  </>
}

export default withTheme(Projects)
