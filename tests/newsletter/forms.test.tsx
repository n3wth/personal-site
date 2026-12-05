import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { Footer as PortfolioFooter } from '../../apps/portfolio/src/components/Footer'

const { capture, trackSignup } = vi.hoisted(() => ({ capture: vi.fn(), trackSignup: vi.fn() }))
vi.mock('@n3wth/site-config/analytics', () => ({ captureNewsletterSubscribed: capture }))
vi.mock('../../apps/portfolio/src/lib/analytics', () => ({ trackSignup, trackOutbound: vi.fn() }))
vi.mock('posthog-js', () => ({ default: {} }))

beforeEach(() => {
  vi.stubEnv('VITE_SUBSCRIBE_ENDPOINT', 'http://localhost/api/subscribe')
  vi.clearAllMocks()
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs() })

function openSignup() {
  const trigger = screen.getByRole('button', { name: 'Subscribe' })
  const dialog = document.getElementById(trigger.getAttribute('aria-controls')!) as HTMLDialogElement
  // jsdom has no showModal. The browser suite covers native dialog behavior.
  dialog.showModal = () => { dialog.open = true }
  fireEvent.click(trigger)
  return within(screen.getByRole('dialog', { name: 'Subscribe' }))
}

it('disables server-rendered signup until its submit handler is hydrated', () => {
  const html = new DOMParser().parseFromString(renderToString(<PortfolioFooter />), 'text/html')
  expect(html.querySelector('input[type="email"]')?.hasAttribute('disabled')).toBe(true)
  expect(html.querySelector('button[type="submit"]')?.hasAttribute('disabled')).toBe(true)
})

for (const [source, Form] of [
  ['home', PortfolioFooter],
] as const) {
  describe(`${source} newsletter form`, () => {
    it('waits for confirmed API success before showing success or capturing analytics', async () => {
      let complete!: (value: Response) => void
      const request = vi.fn<typeof fetch>(() => new Promise<Response>(resolve => { complete = resolve }))
      vi.stubGlobal('fetch', request)
      render(<Form />)
      const signup = openSignup()
      const submit = signup.getByRole('button', { name: 'Subscribe' })
      fireEvent.change(signup.getByRole('textbox', { name: 'Email address' }), { target: { value: 'reader@example.com' } })
      fireEvent.submit(submit.closest('form')!)
      expect(submit).toBeDisabled()
      expect(screen.queryByText('Thanks. You are on the list.')).toBeNull()
      expect(capture).not.toHaveBeenCalled()
      expect(trackSignup).not.toHaveBeenCalled()
      expect(JSON.parse(request.mock.calls[0][1]!.body as string)).toEqual({ address: 'reader@example.com', source })
      await act(async () => { complete(Response.json({ ok: true })) })
      expect(screen.getByText('Thanks. You are on the list.')).toBeInTheDocument()
      expect(trackSignup).toHaveBeenCalledOnce()
    })

    it('preserves suppression feedback, retains the address and supports retry', async () => {
      const request = vi.fn()
        .mockResolvedValueOnce(Response.json({ ok: false, code: 'subscription_unavailable' }, { status: 409 }))
        .mockResolvedValueOnce(Response.json({ ok: true }))
      vi.stubGlobal('fetch', request)
      render(<Form />)
      const signup = openSignup()
      const email = signup.getByRole('textbox', { name: 'Email address' })
      const submit = signup.getByRole('button', { name: 'Subscribe' })
      fireEvent.change(email, { target: { value: 'reader@example.com' } })
      await act(async () => { fireEvent.submit(submit.closest('form')!) })
      expect(screen.getByText('We could not subscribe this address. Contact hey@n3wth.com for help.')).toBeInTheDocument()
      expect(email).toHaveValue('reader@example.com')
      expect(submit).toBeEnabled()
      expect(capture).not.toHaveBeenCalled()
      expect(trackSignup).not.toHaveBeenCalled()
      await act(async () => { fireEvent.submit(submit.closest('form')!) })
      expect(screen.getByText('Thanks. You are on the list.')).toBeInTheDocument()
      expect(request).toHaveBeenCalledTimes(2)
    })
  })
}
