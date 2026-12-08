import { type MouseEvent } from 'react'
import { Search } from 'lucide-react'
import { SiteNavigation, SiteText } from '@n3wth/ui/site'
import { navigation, sections } from '../data/content'
import { useHydrated } from '../lib/navigation'
import { GlassLayer } from './liquid-glass/glass-layer'

export interface NavProps { onOpenSearch?: () => void; searchOpen?: boolean; pathname?: string }

const topNavigation = [sections.art, ...navigation.filter(item => item !== sections.art)]

export function Nav({ onOpenSearch, searchOpen = false, pathname = '/' }: NavProps) {
  const ready = useHydrated()
  const currentSection = topNavigation.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
  const sameRouteClick = (href: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (href !== pathname || event.defaultPrevented || event.button !== 0
      || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const menu = event.currentTarget.closest('#primary-navigation')
    menu?.parentElement?.querySelector<HTMLButtonElement>(
      `button[aria-controls="${menu.id}"][aria-expanded="true"]`,
    )?.focus({ preventScroll: true })
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }
  return (
    <SiteNavigation
      id="portfolio-header"
      className="portfolio-navigation"
      data-compact-panel
      data-split-desktop
      data-glass-controls
      navigationId="primary-navigation"
      controlsReady={ready}
      collapseAt="lg"
      compactBar
      staticCompactFallback
      menuLabel="Open menu"
      data-nosnippet
      islandDecoration={
        <span className="portfolio-nav-glass" data-glass-host="" aria-hidden="true">
          <GlassLayer material="tinted" swell={false} optics={{ rim: 1.3, cursorLight: false }} />
        </span>
      }
      brand={<>
        <a className="portfolio-brand-link" href="/" aria-label="Oliver Newth — home" onClick={sameRouteClick('/')}>Oliver Newth</a>
        {currentSection && <SiteText as="span" variant="supporting" className="portfolio-nav-context" aria-hidden="true">{currentSection.name}</SiteText>}
      </>}
      links={<>
        <span className="portfolio-menu-glass" data-glass-host="" aria-hidden="true">
          <GlassLayer material="clear" tint={0.72} blur={12} swell={false}
            optics={{ rim: 0.55, inner: 0.45, cursorLight: false }} />
        </span>
        {topNavigation.map((item) => (
          <a key={item.href} className="portfolio-nav-link" href={item.href} aria-current={item === currentSection ? 'page' : undefined}
            data-glass-host={item === currentSection ? '' : undefined} onClick={sameRouteClick(item.href)}>
            {item === currentSection && <GlassLayer material="tinted" swell={false} optics={{ cursorLight: false }} />}
            <span>{item.name}</span>
          </a>
        ))}
      </>}
      actions={<>
        {onOpenSearch && (
          <button
            type="button"
            className="portfolio-search-control"
            disabled={!ready}
            onClick={onOpenSearch}
            aria-label="Search"
            aria-haspopup="dialog"
            aria-expanded={searchOpen}
            aria-controls="command-palette"
            aria-keyshortcuts="Control+K Meta+K /"
          >
            <Search size={16} aria-hidden="true" />
          </button>
        )}
      </>}
    />
  )
}
