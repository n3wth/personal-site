import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import Home from '../Home'
import HomeActions from '../../components/HomeActions'
import { Nav } from '../../components/Nav'

vi.mock('../../lib/analytics', () => ({ track: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('Contour homepage', () => {
  it.each([false, true])('keeps identity available (WebGL: %s)', (webgl) => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      webgl ? { getExtension: () => null, getParameter: () => 'hardware' } as unknown as WebGLRenderingContext : null
    )

    render(<><Nav /><Home><HomeActions /></Home></>)

    expect(screen.getByRole('heading', { level: 1, name: 'AI product lead at Google' })).toBeInTheDocument()
    expect(screen.getByText('Oliver Newth')).toBeInTheDocument()
    for (const name of ['Work', 'Projects', 'Art', 'Thinking', 'Library', 'Contact']) {
      expect(screen.getByRole('link', { name, exact: true })).toHaveAttribute('href', `/${name.toLowerCase()}`)
    }
    expect(screen.queryByRole('navigation', { name: 'Scene destinations' })).toBeNull()
    expect(screen.getByRole('link', { name: 'See my work' })).toHaveAttribute('href', '/work')
    expect(screen.getByRole('link', { name: 'Explore projects' })).toHaveAttribute('href', '/projects')
    expect(screen.getByText(/I build tools for working with AI/)).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Site chapters' })).toBeNull()
    const landscape = screen.getByRole('region', { name: 'AI product lead at Google' }).querySelector('.home-artwork')!
    expect(landscape.querySelector('svg')).toBeInTheDocument()
    expect(landscape.querySelectorAll('svg path')).toHaveLength(15)
    expect(landscape.querySelectorAll('.home-ribbon__flow')).toHaveLength(12)
    expect(landscape.querySelectorAll('.home-ribbon__skin')).toHaveLength(1)
    expect(landscape.querySelectorAll('.home-contours__echo')).toHaveLength(0)
    expect(landscape.querySelector('img, image')).toBeNull()
    expect(landscape.querySelector('canvas')).toBeNull()
  })

})
