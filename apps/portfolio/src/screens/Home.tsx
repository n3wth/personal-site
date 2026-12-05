import { ArrowRight } from 'lucide-react'
import { SiteHeading, SiteText } from '@n3wth/ui/site'
import { ribbonFrame } from '../components/ribbonSurface'
import { sections, siteConfig } from '../data/content'
import './home.css'

const opening = ribbonFrame()

export default function Home() {
  return <div className="home-opening">
    <section aria-labelledby="home-title" className="bleed home-opening-scene">
      <div className="home-artwork">
      <svg className="home-contours" viewBox="0 0 1586 992" fill="none" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
        <g data-home-plane className="home-contours__terrain">
          <path d={opening.strands} className="home-ribbon__strands" />
          {opening.flow.map((path, i) => <path key={i} d={path.full} data-home-flow-full={i} className="home-ribbon__flow" />)}
          <path d={opening.surface} className="home-ribbon__skin" />
          <path d={opening.foreground} className="home-ribbon__front" />
          {opening.flow.map((path, i) => <path key={i} d={path.front} data-home-flow-front={i} className="home-ribbon__flow" />)}
        </g>
      </svg>
      </div>
      <div className="home-intro">
        <SiteHeading id="home-title" className="home-title" variant="page">{siteConfig.name}</SiteHeading>
        <SiteText className="home-summary" variant="lede">AI product lead at Google. I build tools for working with AI and make large-scale light art.</SiteText>
        <div className="home-intro-links">
          <a href={sections.work.href}>See my work <ArrowRight size={16} aria-hidden="true" /></a>
          <a href={sections.projects.href}>Explore projects <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  </div>
}
