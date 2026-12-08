import { ArrowUpRight } from 'lucide-react'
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
        description="At Google, I work on platforms that bring DeepMind models into production software. My earlier work spans robotics, video calling, and enterprise AI."
      >
        <a className="work-resume" href="https://r2.n3wth.com/resume/oliver-newth-resume-2026-12-02.pdf">
          Open resume <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </SectionHeader>
      <Experience />
    </>
  )
}

export default withTheme(Work)
