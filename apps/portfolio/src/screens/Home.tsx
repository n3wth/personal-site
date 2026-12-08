import type { ReactNode } from 'react'
import { SiteHeading, SiteText } from '@n3wth/ui/site'
import { ribbonFrame } from '../components/ribbonSurface'
import './home.css'

const opening = ribbonFrame()

export default function Home({ children }: { children: ReactNode }) {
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
        <SiteHeading id="home-title" className="home-title" variant="page">AI product lead at Google</SiteHeading>
        <SiteText className="home-summary" variant="lede">I build tools for working with AI and make large-scale light art.</SiteText>
        {children}
      </div>
    </section>
  </div>
}
