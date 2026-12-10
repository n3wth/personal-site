import { withTheme } from '../components/withTheme'
import { useEffect, useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import { SiteHeading, SiteText } from '@n3wth/ui/site'
import { GlassButton } from '../components/liquid-glass/glass-button'
import { track } from '../lib/analytics'

/* Unknown URLs used to silently render the homepage, which made bad
   links (and typos) indistinguishable from working ones. */
function NotFound() {
  const viewedLocationKey = useRef<string | null>(null)

  useEffect(() => {
    if (viewedLocationKey.current === '404') return
    viewedLocationKey.current = '404'
    track('not_found_viewed', { source_page: '/404' })
  }, [])

  const trackRecovery = (destination: 'home' | 'work' | 'contact') => {
    track('not_found_recovery_clicked', { source_page: '/404', destination })
  }

  return (
    <section className="portfolio-not-found site-content-gutter" aria-labelledby="not-found-title">
      <SiteHeading id="not-found-title" level={1} variant="page" className="portfolio-story-title">
        Page not found
      </SiteHeading>
      <SiteText variant="lede" className="portfolio-story-description">
        The link may be old, or the address mistyped.
      </SiteText>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {([
          ['Go home', '/', 'home'],
          ['View work', '/work', 'work'],
          ['Contact', '/contact', 'contact'],
        ] as const).map(([label, href, destination]) => (
          <GlassButton key={destination} asChild size="lg" material="tinted" pull={false} icon={<ArrowRight aria-hidden="true" />}>
            <a href={href} onClick={() => trackRecovery(destination)}>{label}</a>
          </GlassButton>
        ))}
      </div>
    </section>
  )
}

export default withTheme(NotFound)
