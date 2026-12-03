import type { ReactNode } from 'react'
import { SectionStory, type SectionStoryKind } from './SectionStory'
import './sectionHero.css'

/** A section's opening artwork. Its page heading stays available to screen readers. */
export function SectionHeader({ title, story }: { title: ReactNode; story: SectionStoryKind }) {
  return (
    <div className="portfolio-story-hero">
      <SectionStory kind={story} />
      <h1 className="sr-only">{title}</h1>
    </div>
  )
}
