import { ArrowUpRight } from 'lucide-react'
import { withTheme } from '../components/withTheme'
import { sections } from '../data/content'
import { SectionHeader } from '../components/Frame'
import { Experience } from '../components/sections/Experience'
import { GlassButton } from '../components/liquid-glass/glass-button'
import { GlassLayer } from '../components/liquid-glass/glass-layer'
import './work.css'

function Work() {

  return (
    <>
      <SectionHeader
        story="work"
        title={sections.work.name}
        description="At Google, I work on platforms that bring DeepMind models into production software. My earlier work spans robotics, video calling, and enterprise AI."
      >
        <div className="work-art-lens" data-glass-host="" aria-hidden="true">
          <GlassLayer material="clear" backdrop=".portfolio-story-hero" tint={0.06}
            swell={false} optics={{ bendMode: 'bezel', zoom: 1.05, rimShine: 0.5, cursorLight: false }} />
        </div>
        <GlassButton asChild material="tinted" pull={false} icon={<ArrowUpRight aria-hidden="true" />}>
          <a className="work-resume" href="https://r2.n3wth.com/resume/oliver-newth-resume-2026-12-02.pdf">Open resume</a>
        </GlassButton>
      </SectionHeader>
      <Experience />
    </>
  )
}

export default withTheme(Work)
