import { withTheme } from '../components/withTheme'
import { useEffect } from 'react'
import { useQueryString } from '../lib/navigation'
import { track } from '../lib/analytics'
import { Button } from '@n3wth/ui/primitives'
import { UtilityPage } from '../components/UtilityPage'

/* Landing page for error redirects from auth providers (Auth0 sends
   ?error=...&error_description=... when a login can't complete). Raw
   provider strings are shown verbatim in a mono block, never as the
   headline — they're machine output, not copy. */

const HEADLINES: Record<string, string> = {
  access_denied: 'Sign-in was cancelled or refused',
  unauthorized: 'This account isn’t allowed in',
  login_required: 'You need to sign in again',
  consent_required: 'Sign-in needs your consent to continue',
  invalid_request: 'The sign-in request was malformed',
  server_error: 'The sign-in service hit a problem',
  temporarily_unavailable: 'The sign-in service is briefly down',
}

function ErrorPage() {

  const [params] = useQueryString()
  const code = params.get('error') ?? params.get('code') ?? ''
  /* Shown verbatim on a trusted domain, so strip anything that could turn
     a crafted link into a phishing lure: URLs and unbounded length. */
  const rawDescription = params.get('error_description') ?? params.get('message') ?? ''
  const description = rawDescription.replace(/https?:\/\/\S+/g, '').slice(0, 240)
  const headline = HEADLINES[code] ?? 'Something went wrong'

  useEffect(() => {
    track('error_page_viewed', { code })
  }, [code])

  return (
    <UtilityPage label="Error" title={headline} description={<>
      Try again. If it keeps happening,{' '}
      <a href="/support" className="underline underline-offset-4">get support</a>{' '}
      and include the details below.
    </>} actions={<>
            <Button
              label="Try again"
              variant="primary"
              clickAction={() => {
                /* Auth0 redirects often land in a fresh browsing context
                   where back() is a no-op — fall through to home. */
                if (window.history.length > 1) history.back()
                else window.location.assign('/')
              }}
            />
            <Button label="Go home" variant="ghost" href="/" />
          </>}>
          {(code || description) && (
            <div
              className="mt-8 max-w-lg border p-4 font-mono text-sm"
              style={{ borderColor: 'var(--rail)', color: 'var(--ink-dim)' }}
            >
              {code && <p>error: {code}</p>}
              {description && <p className="mt-1">{description}</p>}
            </div>
          )}
    </UtilityPage>
  )
}

export default withTheme(ErrorPage)
