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
    <header className={story === 'art' ? 'portfolio-story-hero portfolio-story-hero--exhibition' : 'portfolio-story-hero'}>
      <div className="portfolio-story-copy">
        <SiteHeading className="portfolio-story-title" variant="page">{title}</SiteHeading>
        <SiteText variant="lede" className="portfolio-story-description">{description}</SiteText>
        {children}
      </div>
      <SectionStory kind={story} />
    </header>
  )
}
