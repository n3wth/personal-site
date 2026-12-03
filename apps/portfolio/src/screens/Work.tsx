import { withTheme } from '../components/withTheme'
import { sections } from '../data/content'
import { SectionHeader } from '../components/Frame'
import { Experience } from '../components/sections/Experience'
import './work.css'

function Work() {

  return (
    <>
      <SectionHeader
        story="work"
        title={sections.work.name}
      />
      <Experience />
    </>
  )
}

export default withTheme(Work)
