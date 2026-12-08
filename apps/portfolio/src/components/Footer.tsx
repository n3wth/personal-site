import { useId, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { withTheme } from './withTheme'
import { submitNewsletter, newsletterErrorMessage } from '@n3wth/site-config/newsletter'
import { SiteFooter, SiteHeading, SiteSignup } from '@n3wth/ui/site'
import { siteConfig } from '../data/content'
import { trackOutbound, trackSignup } from '../lib/analytics'
import { useHydrated } from '../lib/navigation'
import { GlassLayer } from './liquid-glass/glass-layer'

export function Footer() {
  const ready = useHydrated()
  const dialogId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const [errorMessage, setErrorMessage] = useState<string>()
  async function subscribe(address: string) {
    try {
      await submitNewsletter(address, 'home', { endpoint: import.meta.env.VITE_SUBSCRIBE_ENDPOINT })
    } catch (error) {
      setErrorMessage(newsletterErrorMessage(error))
      throw error
    }
    trackSignup()
  }
  return <SiteFooter className="portfolio-footer" brand={null} inlineSignup separator={false} data-nosnippet signup={<>
    <button
      type="button"
      className="portfolio-subscribe-trigger"
      data-glass-host=""
      disabled={!ready}
      aria-haspopup="dialog"
      aria-controls={dialogId}
      onClick={event => {
        event.currentTarget.focus({ preventScroll: true })
        dialog.current?.showModal()
      }}
    ><GlassLayer material="tinted" pull={false} />Subscribe</button>
    <dialog ref={dialog} id={dialogId} aria-labelledby={`${dialogId}-title`} className="portfolio-subscribe-dialog">
      <SiteHeading id={`${dialogId}-title`} level={2} variant="item">Subscribe</SiteHeading>
      <p>Get new work and writing by email.</p>
      <SiteSignup label="Email address" disabled={!ready} onSubmit={subscribe} errorMessage={errorMessage} />
      <button type="button" className="portfolio-subscribe-close" aria-label="Close subscription" onClick={() => dialog.current?.close()}>
        <X size={18} aria-hidden="true" />
      </button>
    </dialog>
  </>} links={<>
      <div className="portfolio-footer-group">
        <a href="/contact">Contact</a>
        <a href="/support">Support</a>
        <a href={siteConfig.social.github} onClick={() => trackOutbound(siteConfig.social.github, 'footer')}>GitHub</a>
      </div>
      <div className="portfolio-footer-group">
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
      </div>
  </>} />
}

export default withTheme(Footer)
