import type { ReactNode } from 'react'
import { SiteHeading, SiteText } from '@n3wth/ui/site'
import { SectionStory, type SectionStoryKind } from './SectionStory'
import './sectionHero.css'

interface SectionHeaderProps {
  title: string
  story: SectionStoryKind
  description: string
  children?: ReactNode
}

export function SectionHeader({ title, story, description, children }: SectionHeaderProps) {
  return (
    <header className="portfolio-story-hero" data-story={story}>
      <SectionStory kind={story} />
      <div className="portfolio-story-copy">
        <SiteHeading className="portfolio-story-title" variant="page">{title}</SiteHeading>
        <SiteText variant="lede" className="portfolio-story-description">{description}</SiteText>
        {children}
      </div>
    </header>
  )
}
