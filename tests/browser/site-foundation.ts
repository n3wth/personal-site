import { expect, type Page } from '@playwright/test'

export async function expectSiteFoundation(page: Page, options: { sectionTopPadding?: string; headerPadding?: string; navigationBorder?: string; navigationBackdrop?: string; artworkHero?: boolean } = {}) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  await expect(page.locator('html')).toHaveAttribute('data-astryx-theme', 'n3wth')
  const heading = page.locator('.n3wth-site-heading--page').first()
  await expect(heading).toBeVisible()
  await expect(heading).toHaveCSS('font-family', /Suisse Intl/)
  const sectionSpacing = (page.viewportSize()?.width ?? 1440) >= 768 ? '64px' : '48px'
  if (options.artworkHero) {
    await expect(page.locator('.portfolio-story-hero .section-story')).toBeInViewport()
    await expect(page.locator('.portfolio-story-hero .section-story svg')).toHaveAttribute('aria-hidden', 'true')
  } else {
    await expect(page.locator('.n3wth-site-page-header').first()).toHaveCSS('padding-top', options.headerPadding ?? sectionSpacing)
    await expect(page.locator('.n3wth-site-page-header').first()).toHaveCSS('padding-bottom', options.headerPadding ?? sectionSpacing)
  }
  const section = page.locator('.n3wth-site-section').first()
  if (await section.count()) {
    await expect(section).toHaveCSS('padding-top', options.sectionTopPadding ?? sectionSpacing)
    await expect(section).toHaveCSS('padding-bottom', sectionSpacing)
  }
  const fonts = await page.evaluate(async () => {
    const headingFonts = await document.fonts.load('600 24px "Suisse Intl"')
    const bodyFonts = await document.fonts.load('400 16px "Suisse Intl"')
    return [headingFonts.length, bodyFonts.length]
  })
  expect(fonts.every(count => count > 0)).toBe(true)
  const canvas = await page.locator('html').evaluate(element => getComputedStyle(element).backgroundColor)
  expect(canvas).not.toBe('rgba(0, 0, 0, 0)')
  const island = page.locator('.n3wth-site-navigation-island')
  await expect(island).toHaveAttribute('data-nosnippet', 'true')
  await expect(island).toHaveCSS('height', '56px')
  await expect(island).toHaveCSS('border-top-width', options.navigationBorder ?? '1px')
  await expect(island).toHaveCSS('backdrop-filter', options.navigationBackdrop ?? 'none')
  await expect(page.locator('.n3wth-site-footer')).toHaveCount(1)
  const toggle = page.locator('.n3wth-site-navigation-toggle')
  if (await toggle.isVisible()) {
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('.n3wth-site-navigation-links').getByRole('link').first()).toBeVisible()
    await expect(page.locator('.n3wth-site-navigation-links').getByRole('link').first()).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(toggle).toBeFocused()
  }
}
