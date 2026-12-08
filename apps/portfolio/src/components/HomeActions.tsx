import { ArrowRight } from 'lucide-react'
import { sections } from '../data/content'
import { GlassButton } from './liquid-glass/glass-button'

export default function HomeActions() {
  return (
    <div className="home-intro-links">
      <GlassButton asChild size="lg" material="tinted" pull={false} icon={<ArrowRight aria-hidden="true" />}>
        <a href={sections.work.href}>See my work</a>
      </GlassButton>
      <GlassButton asChild size="lg" material="tinted" pull={false} icon={<ArrowRight aria-hidden="true" />}>
        <a href={sections.projects.href}>Explore projects</a>
      </GlassButton>
    </div>
  )
}
