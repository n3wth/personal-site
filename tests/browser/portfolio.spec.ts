import { chromium, test, expect } from '@playwright/test'

test('search loads on demand and keeps keyboard focus across reopening', async ({ page }) => {
  const chunks: string[] = []
  page.on('request', request => {
    if (/\/CommandPalette\.[^/]+\.js/.test(request.url())) chunks.push(request.url())
  })
  await page.goto('/')
  const search = page.getByRole('button', { name: 'Search', exact: true })
  await expect(search).toBeEnabled()
  expect(chunks).toEqual([])
  await search.focus()
  await page.keyboard.press('Control+k')
  const input = page.getByRole('combobox')
  await expect(input).toBeFocused()
  expect(chunks).toHaveLength(1)
  const searchPanel = await page.getByRole('dialog', { name: 'Search n3wth.com' }).boundingBox()
  expect(searchPanel!.width).toBeLessThanOrEqual(608)
  expect(searchPanel!.height).toBeLessThanOrEqual(Math.min(576, page.viewportSize()!.height * .65))
  await input.fill('5 Whys')
  await expect(page.getByRole('option', { name: '5 Whys', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(input).toHaveCount(0)
  await expect(search).toBeFocused()
  await page.keyboard.press('/')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('')
  expect(chunks).toHaveLength(1)
  await page.keyboard.press('Escape')
  await expect(search).toBeFocused()
})

test('search can close while its first chunk is loading', async ({ page }) => {
  let release!: () => void
  const pending = new Promise<void>(resolve => { release = resolve })
  await page.route('**/CommandPalette.*.js', async route => {
    await pending
    await route.continue()
  })
  await page.goto('/')
  const search = page.getByRole('button', { name: 'Search', exact: true })
  await search.click()
  await expect(page.getByRole('status')).toHaveText('Loading search…')
  await page.keyboard.press('Escape')
  await expect(search).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('status')).toHaveCount(0)
  release()
  await search.click()
  await expect(page.getByRole('combobox')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(search).toBeFocused()
})

test('search and writing filters recover from no matches with keyboard focus', async ({ page }, testInfo) => {
  await page.route('**/api/search', route => route.fulfill({ json: { answer: 'No relevant information found.' } }))
  await page.goto('/thinking?sort=title#notes')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Search n3wth.com' })
  const paletteInput = dialog.getByRole('combobox')
  await paletteInput.fill('zqx-no-matches-10217')
  await expect(page.getByText('No results found', { exact: true })).toBeVisible()
  await dialog.screenshot({ path: testInfo.outputPath('search-empty.png') })
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Clear search' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(paletteInput).toHaveValue('')
  await expect(paletteInput).toBeFocused()
  await page.keyboard.press('Escape')

  const writingInput = page.getByRole('textbox', { name: 'Search writing' })
  await writingInput.fill('zqx-no-matches-10217')
  await expect(page.getByRole('heading', { name: 'No matching writing' })).toBeVisible()
  await page.locator('.writing-empty').screenshot({ path: testInfo.outputPath('writing-empty.png') })
  await page.getByRole('link', { name: 'Clear filters' }).focus()
  await page.keyboard.press('Enter')
  await expect(writingInput).toHaveValue('')
  await expect(writingInput).toBeFocused()
  await expect(page).toHaveURL(/\/thinking\?sort=title#notes$/)
})

test('repeated r3 paths reach the documentation without JavaScript', async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false, viewport: testInfo.project.use.viewport })
  const page = await context.newPage()
  try {
    for (const [slug, title] of [
      ['configuration', 'Configuration'],
      ['knowledge-graph', 'Knowledge Graph Tools'],
      ['cache-tools', 'Cache and Sync Tools'],
      ['memory-tools', 'Memory Tools Reference'],
      ['troubleshooting', 'Troubleshooting'],
    ]) {
      for (const suffix of ['', '/']) {
        await page.goto(`/docs/r3/r3/${slug}${suffix}`)
        await expect(page).toHaveURL(new RegExp(`/docs/r3/${slug}/?$`))
        await expect(page.locator('main h1')).toHaveText(title)
        await expect(page.locator('main')).toBeVisible()
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://n3wth.com/docs/r3/${slug}`)
      }
    }
    await page.screenshot({ path: testInfo.outputPath('r3-documentation.png') })
  } finally {
    await context.close()
  }
})

test('prefix search lists elephant-goldfish without an empty answer', async ({ page }, testInfo) => {
  await page.route('**/api/search', route => route.fulfill({
    json: { answer: 'No relevant information found. Try another search.' },
  }))
  await page.goto('/work')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Search n3wth.com' })
  await expect(dialog.getByRole('option', { name: 'Work', exact: true })).toBeVisible()
  await expect(dialog.getByRole('option', { name: 'elephant-goldfish', exact: true })).toBeVisible()
  const input = dialog.getByRole('combobox')
  const response = page.waitForResponse('**/api/search')
  const elapsed = await input.evaluate(async (element) => {
    const started = performance.now()
    const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')
    proto?.set?.call(element, 'elepha')
    element.dispatchEvent(new Event('input', { bubbles: true }))
    const ready = () => document.querySelector('.command-palette-mark')?.textContent === 'elepha'
    while (!ready()) {
      if (performance.now() - started > 500) break
      await new Promise(resolve => requestAnimationFrame(resolve))
    }
    return performance.now() - started
  })
  expect(elapsed).toBeLessThan(150)
  const option = dialog.getByRole('option', { name: 'elephant-goldfish', exact: true })
  await expect(option).toBeVisible()
  await expect(option.locator('.command-palette-mark')).toHaveText('elepha')
  await expect(option.locator('.command-palette-mark')).toHaveCSS('font-style', 'normal')
  expect(Number(await option.locator('.command-palette-mark').evaluate(el => getComputedStyle(el).fontWeight))).toBeGreaterThanOrEqual(600)
  await expect(page.getByText('No relevant information found. Try another search.')).toHaveCount(0)
  await response
  await expect(page.getByText(/No relevant information found/)).toHaveCount(0)
  await expect(option).toBeVisible()
  await dialog.screenshot({ path: testInfo.outputPath('search-elepha.png') })
  await input.focus()
  await page.keyboard.press('ArrowDown')
  await expect(input).toHaveAttribute('aria-activedescendant', /command-palette-option-/)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('search preserves Home and End text editing while navigating results', async ({ page }) => {
  await page.route('**/api/search', route => route.fulfill({ json: { answer: '' } }))
  await page.goto('/')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const input = page.getByRole('combobox')
  await input.fill('design')
  await expect(page.getByRole('option').nth(1)).toBeVisible()
  await input.press('ArrowDown')
  await expect(input).toHaveAttribute('aria-activedescendant', 'command-palette-option-1')
  const selected = page.getByRole('option', { selected: true })
  await expect(selected).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  expect(await selected.evaluate(element => getComputedStyle(element, '::before').content)).toBe('none')
  await input.evaluate(el => (el as HTMLInputElement).setSelectionRange(3, 3))

  await input.press('Home')
  await expect(input).toHaveJSProperty('selectionStart', 0)
  await input.press('End')
  await expect(input).toHaveJSProperty('selectionStart', 6)
  await input.press('Shift+Home')
  await expect(input).toHaveJSProperty('selectionStart', 0)
  await expect(input).toHaveJSProperty('selectionEnd', 6)
  await expect(input).toHaveAttribute('aria-activedescendant', 'command-palette-option-1')
})

test('long search answers remain scrollable without hiding local results', async ({ page }, testInfo) => {
  await page.route('**/api/search', route => route.fulfill({ json: {
    answer: 'This is an example answer about the projects and experience on this portfolio. '.repeat(28)
      + ' Sources: [Work](https://n3wth.com/work).',
  } }))
  await page.goto('/work')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByRole('combobox').fill('projects')
  const answer = page.getByRole('region', { name: 'Search answer' })
  await expect(answer.getByText('This is an example answer', { exact: false })).toBeVisible()
  const results = page.getByRole('listbox', { name: 'Search results' })
  await expect(results.getByRole('option', { name: 'Projects', exact: true, selected: true })).toBeInViewport()
  if (page.viewportSize()!.width < 740) {
    expect((await results.boundingBox())!.y).toBeLessThan((await answer.boundingBox())!.y)
  }
  expect(await answer.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true)
  await answer.focus()
  await page.keyboard.press('End')
  await expect(answer.getByRole('link', { name: 'Work', exact: true })).toBeInViewport()
  await expect(results.getByRole('option', { name: 'Projects', exact: true, selected: true })).toBeInViewport()
  await page.screenshot({ path: testInfo.outputPath('search-long-answer.png') })
  await page.getByRole('combobox').focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/projects$/)
})

test('compact footer navigation starts new pages at the top', async ({ page }, testInfo) => {
  await page.goto('/work')
  const continuation = page.getByRole('navigation', { name: 'Footer', exact: true })
  await continuation.scrollIntoViewIfNeeded()
  await expect(continuation.getByRole('link')).toHaveText(['Contact', 'Support', 'GitHub', 'Privacy', 'Terms'])
  await expect(page.locator('.n3wth-site-footer')).toHaveCSS('border-top-width', '0px')
  const subscribe = page.getByRole('button', { name: 'Subscribe', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Subscribe', exact: true })
  const footer = page.locator('footer')
  const initialFooter = await footer.boundingBox()
  await expect(dialog).toBeHidden()
  await subscribe.press('Enter')
  await expect(dialog.getByRole('textbox', { name: 'Email address' })).toBeFocused()
  await expect(dialog.getByRole('button', { name: 'Subscribe', exact: true })).toBeEnabled()
  await expect(dialog).toBeVisible()
  expect(await footer.boundingBox()).toEqual(initialFooter)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(subscribe).toBeFocused()
  await subscribe.press('Enter')
  await dialog.getByRole('button', { name: 'Close subscription' }).click()
  await expect(subscribe).toBeFocused()
  await page.screenshot({ path: testInfo.outputPath('work-continuation.png') })
  await page.locator('.n3wth-site-footer').screenshot({ path: testInfo.outputPath('footer.png') })
  await continuation.getByRole('link', { name: 'Privacy', exact: true }).click()
  await expect(page).toHaveURL(/\/privacy$/)
  await expect(page.locator('main').getByRole('link', { name: 'SMS Consent page' })).toHaveAttribute('href', '/consent')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.locator('footer').getByRole('link', { name: 'Contact', exact: true }).click()
  await expect(page.locator('main h1')).toHaveText('Contact')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.goto('/thinking/frameworks/5-whys')
  await expect(page.getByRole('navigation', { name: 'Continue exploring' })).toHaveCount(0)
})

test('section content follows the hero without repeated artwork', async ({ page }, testInfo) => {
  for (const route of ['/work', '/thinking']) {
    await page.goto(route)
    const content = page.locator(route === '/work' ? '#work' : '.thinking-page')
    await expect(content).toBeVisible()
    const hero = await page.locator('.portfolio-story-hero').boundingBox()
    const bounds = await content.boundingBox()
    expect(bounds!.y - (hero!.y + hero!.height)).toBeLessThan(180)
    await expect(page.locator('.section-story')).toHaveCount(1)
    await content.locator('h2, input').first().scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: testInfo.outputPath(`${route.slice(1)}-content.png`) })
  }
})

test('projects artwork fills the first screen and leads into the project list', async ({ page }) => {
  const widths = [page.viewportSize()!.width]
  // The project matrix covers mobile, tablet and desktop; check the two
  // artwork breakpoints once, rather than repeating every width per project.
  if (widths[0] === 1440) widths.push(768, 1024)
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/projects')
    const artwork = page.locator('.section-story--projects svg')
    await expect(artwork).toBeVisible()
    const geometry = await artwork.evaluate(svg => {
      const bounds = svg.getBoundingClientRect()
      const hero = document.querySelector('.portfolio-story-hero')!.getBoundingClientRect()
      const stage = document.querySelector('.portfolio-story-hero > .section-story')!.getBoundingClientRect()
      return { center: bounds.x + bounds.width / 2, stageCenter: stage.x + stage.width / 2, width: bounds.width, height: bounds.height, stageHeight: stage.height, heroBottom: hero.bottom }
    })
    expect(Math.abs(geometry.center - geometry.stageCenter)).toBeLessThanOrEqual(1)
    expect(geometry.width).toBeGreaterThan(Math.min(width * .6, geometry.stageHeight * .9))
    expect(geometry.height).toBeGreaterThan(Math.min(width, geometry.stageHeight) * .8)
    const project = page.getByRole('heading', { name: 'r3', exact: true })
    expect((await project.boundingBox())!.y).toBeGreaterThanOrEqual(geometry.heroBottom)
    await project.scrollIntoViewIfNeeded()
    await expect(project).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('malformed fragments keep public pages usable', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  for (const route of ['/work#%', '/thinking/frameworks/5-whys#%E0%A4%A', '/projects#%ZZ']) {
    await page.goto(route)
    await expect(page.locator('main h1')).toBeVisible()
    await expect(page.locator('header').first()).toBeVisible()
    await expect(page.getByText('Unexpected Application Error!')).toHaveCount(0)
  }
  expect(errors).toEqual([])
})

test('encoded fragments still reach their headings', async ({ page }) => {
  await page.goto('/thinking/frameworks/5-whys#%75sage')
  await expect(page.locator('#usage')).toBeInViewport()
})

test('reading pages center their columns and put dates below the title', async ({ page }, testInfo) => {
  for (const slug of ['personal-knowledge-graph', 'audit-retrieval-before-trusting-an-answer']) {
    await page.goto(`/thinking/${slug}`)
    const title = page.getByRole('heading', { level: 1 })
    await expect(title).toBeVisible()
    const bounds = await page.locator('.thinking-reading-page').boundingBox()
    // The root reserves a stable scrollbar gutter even before content overflows.
    // Measure the rendered body rather than viewport/clientWidth, which include it.
    const body = await page.locator('body').boundingBox()
    const left = bounds!.x - body!.x
    const right = body!.x + body!.width - bounds!.x - bounds!.width
    expect(Math.abs(left - right), JSON.stringify({ bounds, body })).toBeLessThan(2)
    const heading = await title.boundingBox()
    const date = await page.locator('main time').first().boundingBox()
    expect(date!.y).toBeGreaterThan(heading!.y + heading!.height)
    await expect(page.locator('main a', { hasText: 'Oliver Newth' })).toHaveCount(0)
    await page.screenshot({ path: testInfo.outputPath(`${slug}.png`) })
  }
})

test('section artwork fills the opening before the visible title and actions', async ({ page }, testInfo) => {
  const actions: Record<string, string> = {
    '/art': 'See THEM',
    '/thinking': 'Search all writing',
    '/work': 'Open resume',
    '/projects': 'r3',
    '/contact': 'hey@n3wth.com',
  }
  for (const route of ['/art', '/thinking', '/work', '/library', '/projects', '/contact']) {
    await page.goto(route)
    const heading = page.getByRole('heading', { level: 1 })
    await expect(heading).toHaveCount(1)
    const hero = page.locator('.portfolio-story-hero')
    await expect(page.locator('.section-story')).toHaveCount(1)
    const artwork = hero.locator('.section-story svg')
    await expect(artwork).toBeInViewport()
    await expect(artwork).toHaveAttribute('aria-hidden', 'true')
    const stage = await hero.locator('.section-story').boundingBox()
    const navigation = await page.locator('.n3wth-site-navigation-island').boundingBox()
    expect(stage!.y).toBeGreaterThanOrEqual(navigation!.y + navigation!.height)
    expect(stage!.width).toBeGreaterThanOrEqual(page.viewportSize()!.width - 1)
    expect(stage!.y + stage!.height).toBeGreaterThanOrEqual(page.viewportSize()!.height - 1)
    if (route === '/work') await expect(artwork.locator('[data-story-surface]').first()).not.toHaveCSS('fill', 'none')
    expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(stage!.y + stage!.height)
    expect(await hero.evaluate(element => element.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running').length)).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: testInfo.outputPath(`${route.slice(1)}-hero.png`) })
    await heading.scrollIntoViewIfNeeded()
    await expect(heading).toBeInViewport({ ratio: 1 })
    await expect(hero.locator('.portfolio-story-description')).toBeVisible()
    if (actions[route]) await expect(page.getByRole('link', { name: actions[route], exact: true })).toBeVisible()
  }
})

test('projects artwork and opening copy occupy separate areas', async ({ page }) => {
  await page.goto('/projects')
  const art = await page.locator('.section-story--projects').boundingBox()
  const copy = await page.locator('.portfolio-story-copy').boundingBox()
  expect(art!.y + art!.height).toBeLessThanOrEqual(copy!.y + 1)
})

test('Art uses each installation image once', async ({ page }) => {
  await page.goto('/art')
  await expect(page.getByRole('heading', { name: 'Art', exact: true })).toBeVisible()
  const images = await page.locator('main img').evaluateAll(elements => elements.map(element => element.getAttribute('src')))
  expect(images).toHaveLength(3)
  expect(new Set(images).size).toBe(3)
})

import { expectSiteFoundation } from './site-foundation'

test.beforeEach(async ({ page }) => {
  await page.route(/https:\/\/(elephant\.n3wth\.com|[^/]*posthog\.(com|net))\//, route => route.abort())
})

test('Thinking notes keep local links, topics, anchors and browser Back', async ({ page, request }) => {
  await page.goto('/thinking/frameworks/5-whys#usage')
  await expect(page.getByRole('heading', { level: 1, name: '5 Whys', exact: true })).toBeVisible()
  await expect(page.locator('#usage')).toBeInViewport()
  const outline = page.locator('.thinking-note-outline')
  const contents = outline.locator('summary')
  await expect(outline).not.toHaveAttribute('open')
  await contents.click()
  await expect(outline).toHaveAttribute('open', '')
  await expect(page.locator('.thinking-note-outline a[href="#usage"]')).toBeVisible()
  await contents.click()
  await expect(outline).not.toHaveAttribute('open')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://n3wth.com/thinking/frameworks/5-whys')
  await expect(page.locator('.thinking-note-prose img').first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('navigation', { name: 'Note topics' }).getByRole('link', { name: '#strategy', exact: true }).click()
  await expect(page).toHaveURL(/\/thinking\?topic=strategy#notes$/)
  await expect(page.getByLabel('Search writing', { exact: true })).toBeVisible()
  await page.getByLabel('Search writing', { exact: true }).fill('5 Whys')
  await expect(page.getByRole('status')).toContainText('1 result')
  await page.locator('#notes').getByRole('link', { name: '5 Whys', exact: true }).click()
  await expect(page).toHaveURL(/\/thinking\/frameworks\/5-whys$/)
  await expect(page.getByRole('heading', { name: 'Linked from', exact: true })).toBeVisible()
  await page.goBack()
  await expect(page.getByLabel('Search writing', { exact: true })).toHaveValue('5 Whys')
  const html = await (await request.get('/thinking/frameworks/5-whys/index.html')).text()
  expect(html).toMatch(/<h1[^>]*>5 Whys<\/h1>/)
  expect(html).toContain('https://n3wth.com/thinking/frameworks/5-whys')
  expect(html).toContain('href="/thinking/frameworks/frameworks-map"')
})

test('Thinking loads more writing on scroll and restores its collection and filters', async ({ page }) => {
  await page.goto('/thinking')
  await expect(page.getByRole('heading', { level: 1, name: 'Thinking', exact: true })).toBeVisible()
  await expect(page.locator('.writing-results > li')).toHaveCount(24)
  const unfilteredResults = await page.getByRole('status').innerText()
  await page.getByLabel('Search writing', { exact: true }).scrollIntoViewIfNeeded()
  const scrollBeforeSearch = await page.evaluate(() => scrollY)
  await page.getByLabel('Search writing', { exact: true }).fill('agents')
  await expect(page).toHaveURL(/q=agents#notes$/)
  await expect(page.getByLabel('Search writing', { exact: true })).toHaveValue('agents')
  expect(await page.evaluate(() => scrollY)).toBe(scrollBeforeSearch)
  await page.getByLabel('Search writing', { exact: true }).fill('')
  await expect(page).toHaveURL(/\/thinking#notes$/)
  await expect(page.getByRole('status')).toHaveText(unfilteredResults)
  await page.getByRole('navigation', { name: 'Writing format' }).getByRole('link', { name: 'Articles', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('22 results')
  await page.getByRole('navigation', { name: 'Writing format' }).getByRole('link', { name: 'Notes', exact: true }).click()
  await expect(page).toHaveURL(/kind=notes#notes$/)
  await expect(page.locator('.writing-results > li')).toHaveCount(24)
  await page.locator('.writing-results > li').last().scrollIntoViewIfNeeded()
  await expect(page).toHaveURL(/kind=notes&page=2$/)
  await expect(page.locator('.writing-results > li')).toHaveCount(48)
  const first = page.locator('.writing-results a').nth(23)
  const title = await first.innerText()
  await first.scrollIntoViewIfNeeded()
  const readingPosition = await page.evaluate(() => scrollY)
  await first.click()
  await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/kind=notes&page=2$/)
  await expect(page.locator('.writing-results > li')).toHaveCount(48)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(readingPosition, -1)
  await page.getByLabel('Search writing', { exact: true }).fill('5 Whys')
  await expect(page.getByRole('status')).toHaveText('1 result')
  await expect(page.locator('.writing-results a')).toHaveText('5 Whys')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('Thinking garden paths lead to notes, their connections, and filtered writing', async ({ page }, testInfo) => {
  await page.goto('/thinking')
  const garden = page.getByRole('navigation', { name: 'Browse by topic' })
  await garden.scrollIntoViewIfNeeded()
  await page.screenshot({ path: testInfo.outputPath('thinking-garden.png') })

  const entry = garden.getByRole('link', { name: 'Digital Gardening', exact: true })
  await entry.focus()
  await entry.press('Enter')
  await expect(page).toHaveURL(/\/thinking\/digital-gardening$/)
  const connections = page.getByRole('region', { name: 'Links to', exact: true })
  const next = connections.getByRole('link').first()
  const destination = await next.getAttribute('href')
  await next.click()
  await expect(page).toHaveURL(new URL(destination!, page.url()).href)

  await page.goto('/thinking')
  await garden.getByRole('link', { name: 'Browse knowledge management' }).click()
  await expect(page).toHaveURL(/\/thinking\?topic=knowledge-management#notes$/)
  await expect(page.locator('.writing-filter-summary')).toContainText('knowledge management')
  await expect(page.locator('.writing-results > li').first()).toBeVisible()
})

test('Thinking defers the index and Field Guide defers its WebGL code', async ({ page }) => {
  const viewport = page.viewportSize()!
  await page.setViewportSize({ ...viewport, height: 650 })
  const scripts: string[] = []
  page.on('request', request => {
    if (request.resourceType() === 'script') scripts.push(request.url())
  })
  await page.goto('/thinking')
  await expect(page.locator('.writing-results > li')).toHaveCount(24)
  await expect(page.locator('#notes')).not.toBeInViewport()
  expect(scripts.some(url => /\/NotesIndex\./.test(url))).toBe(false)
  const search = page.getByRole('textbox', { name: 'Search writing' })
  await search.scrollIntoViewIfNeeded()
  await expect(search).toBeEnabled()
  expect(scripts.some(url => /\/NotesIndex\./.test(url))).toBe(true)

  await page.setViewportSize(viewport)
  scripts.length = 0
  await page.goto('/thinking/field-guide')
  await expect(page.getByRole('heading', { name: 'Figure out the story' })).toBeAttached()
  const playa = page.getByRole('img', { name: /cracked playa/i })
  const dusk = page.getByRole('img', { name: /playa at dusk/i })
  for (const photograph of [playa, dusk]) {
    await expect(photograph).toBeVisible()
    await expect.poll(() => photograph.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  }
  const [left, right] = await Promise.all([playa.boundingBox(), dusk.boundingBox()])
  expect(left!.y).toBe(right!.y)
  expect(left!.x + left!.width).toBeLessThanOrEqual(right!.x)
  await expect(page.getByText('What happens when you stop scrolling?')).toBeVisible()
  expect(scripts.some(url => /\/(CameoCanvas|BikeCanvas|TeapotCanvas|FlythroughCanvas)\./.test(url))).toBe(false)
  const model = page.getByRole('img', { name: /homepage trail signpost/ })
  await expect(async () => {
    await model.scrollIntoViewIfNeeded({ timeout: 1000 })
    expect(scripts.some(url => /\/CameoCanvas\./.test(url))).toBe(true)
  }).toPass({ timeout: 10_000 })
})

test('projects index connects navigation, product pages and documentation', async ({ page, request }, testInfo) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/projects/')
  await expect(page.getByRole('heading', { level: 1, name: 'Projects', exact: true })).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://n3wth.com/projects')
  const navigation = page.locator('.n3wth-site-navigation-links')
  await expect(navigation.locator('a').nth(0)).toHaveText('Art')
  await expect(navigation.locator('a').nth(1)).toHaveText('Work')
  await expect(navigation.locator('a').nth(2)).toHaveText('Projects')
  for (const slug of ['ui', 'r3']) {
    const feature = page.locator(`.project-feature--${slug}`)
    const copy = await feature.locator('.project-feature-copy').boundingBox()
    const visual = await feature.locator('.project-visual').boundingBox()
    if (page.viewportSize()!.width < 1024) {
      expect(visual!.y).toBeGreaterThanOrEqual(copy!.y + copy!.height)
      expect(visual!.y - copy!.y - copy!.height).toBeLessThanOrEqual(40)
    } else {
      expect(Math.abs(copy!.y - visual!.y)).toBeLessThanOrEqual(1)
      expect(visual!.x).toBeGreaterThan(copy!.x + copy!.width)
    }
    if (slug === 'r3') {
      const graph = await feature.locator('svg[role="img"]').boundingBox()
      expect(graph!.width).toBeLessThanOrEqual(384)
    }
    await feature.screenshot({ path: testInfo.outputPath(`project-${slug}.png`) })
  }
  const moreProjects = page.getByRole('region', { name: 'More projects' })
  await expect(moreProjects.getByRole('heading', { level: 3 }).first()).toBeVisible()
  await moreProjects.screenshot({ path: testInfo.outputPath('more-projects.png') })
  await page.getByRole('textbox', { name: 'Edit the headline' }).fill('A shared foundation')
  await expect(page.locator('.project-type-sample')).toHaveText('A shared foundation')
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(page.locator('.project-type-sample')).toHaveText('Make it yours.')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  for (const [slug, title] of [['r3', 'r3'], ['ui', '@n3wth/ui']]) {
    await expect(page.getByRole('heading', { level: 2, name: title, exact: true }).getByRole('link')).toBeVisible()
    // Astro serves the same generated document for direct and browser requests.
    const response = await request.get(`/projects/${slug}/index.html`)
    expect(response.status()).toBe(200)
    expect(await response.text()).toContain(title)
    await page.goto(`/projects/${slug}`)
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Documentation', exact: true })).toHaveAttribute('href', `/docs/${slug}/quickstart`)
    await expect(page.getByRole('link', { name: 'All projects', exact: true })).toHaveCount(0)
    await expect(page.locator('.project-install button')).toBeVisible()
    await page.getByRole('button', { name: 'Copy code', exact: true }).click()
    const command = await page.locator('.project-install code').innerText()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(command)
    if (slug === 'ui') {
      const checkbox = page.getByRole('checkbox', { name: 'Selected', exact: true })
      await expect(checkbox).toBeChecked()
      await checkbox.click()
      await expect(checkbox).not.toBeChecked()
    }
    const projectsLink = navigation.getByRole('link', { name: 'Projects', exact: true })
    if (!await projectsLink.isVisible()) await page.getByRole('button', { name: 'Open menu', exact: true }).click()
    await projectsLink.click()
    await expect(page).toHaveURL(/\/projects$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Projects', exact: true })).toBeVisible()
  }
  expect(await (await request.get('/sitemap.xml')).text()).toContain('<loc>https://n3wth.com/projects</loc>')
})

test('page content and footer are readable without client JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  try {
    await page.goto('http://127.0.0.1:4281/')
    await expect(page.getByRole('navigation', { name: 'Footer', exact: true })).toBeVisible()
    const selection = page.getByRole('region', { name: 'Selected work and writing' })
    await expect(selection.getByRole('link', { name: 'THEM', exact: true })).toHaveAttribute('href', '/art#them')
    await expect(selection.getByRole('link', { name: 'r3', exact: true })).toHaveAttribute('href', '/projects/r3')
    await expect(selection.getByRole('link', { name: 'Tell it as a place' })).toHaveAttribute('href', '/thinking/field-guide')
    await selection.getByRole('link', { name: 'THEM', exact: true }).click()
    await expect(page.locator('#them')).toBeInViewport()
    await page.goto('http://127.0.0.1:4281/thinking')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('.n3wth-site-footer')).toHaveCount(1)
    await expect(page).toHaveTitle('Thinking — Oliver Newth')
    await page.goto('http://127.0.0.1:4281/thinking/frameworks/5-whys')
    await page.locator('.thinking-note-outline summary').click()
    await expect(page.locator('.thinking-note-outline a[href="#usage"]')).toBeVisible()
  } finally {
    await context.close()
  }
})

test('the project action reaches the projects page after a cold route load', async ({ page }) => {
  await page.route('**/assets/Projects-*.js', async route => {
    await new Promise(resolve => setTimeout(resolve, 600))
    await route.continue()
  })
  try {
    await page.goto('/')
    const projects = page.locator('#primary-navigation').getByRole('link', { name: 'Projects', exact: true })
    if (!await projects.isVisible()) await page.getByRole('button', { name: 'Open menu', exact: true }).click()
    await projects.click()
    await expect(page).toHaveURL(/\/projects$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toHaveCount(1)
    await expect(page.locator('.section-story--projects')).toBeInViewport()
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
  }
})

test('missing-page recovery works with the keyboard', async ({ page }) => {
  for (const [label, destination] of [['Go home', '/'], ['View work', '/work'], ['Contact', '/contact']]) {
    await page.goto('/missing-portfolio-page')
    const recovery = page.getByRole('link', { name: label, exact: true }).first()
    await recovery.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(destination)
    await expect(page.locator('main')).toBeVisible()
  }
})

test('public navigation clears article and utility metadata', async ({ page }) => {
  for (const initial of ['/error', '/thinking/gtd-mini']) {
    await page.goto(initial)
    const toggle = page.locator('.n3wth-site-navigation-toggle')
    if (await toggle.isVisible()) await toggle.click()
    await page.locator('.n3wth-site-navigation-links').getByRole('link', { name: 'Work', exact: true }).click()
    await expect(page).toHaveTitle('Work — Oliver Newth')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://n3wth.com/work')
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website')
    await expect(page.locator('meta[property="article:published_time"]')).toHaveCount(0)
    const articleCount = await page.locator('script[type="application/ld+json"]').evaluateAll(elements => elements.flatMap(element => {
      const schema = JSON.parse(element.textContent || '{}')
      return Array.isArray(schema) ? schema : [schema]
    }).filter(schema => schema['@type'] === 'Article').length)
    expect(articleCount).toBe(0)
  }
})

test('site identity is present in initial HTML and rendered routes', async ({ page, request }) => {
  const response = await request.get('/')
  expect(await response.text()).toMatch(/"@type":\s*"WebSite"/)
  for (const route of ['/', '/work', '/']) {
    await page.goto(route)
    const websites = await page.locator('script[type="application/ld+json"]').evaluateAll(elements => elements.map(element => JSON.parse(element.textContent || '{}')).filter(schema => schema['@type'] === 'WebSite'))
    expect(websites).toHaveLength(1)
    expect(websites[0]).toMatchObject({ name: 'Oliver Newth', alternateName: 'n3wth.com', url: 'https://n3wth.com/' })
  }
  await expect(page.getByRole('link', { name: 'Oliver Newth — home', exact: true })).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 1, name: 'AI product lead at Google', exact: true })).toHaveCount(1)
})

test('the run timeline is one tab stop and arrow keys preview without selecting', async ({ page }, testInfo) => {
  await page.goto('/thinking/gtd-mini')
  const timeline = page.getByLabel('Cron runs through the day, one tick per fifteen minutes')
  const ticks = timeline.getByRole('button')
  await expect(timeline.locator('button:not([tabindex="-1"])')).toHaveCount(1)
  await ticks.first().focus()
  await page.keyboard.press('ArrowRight')
  await expect(ticks.nth(1)).toBeFocused()
  await expect(page.getByText(/Bumped a stale draft/)).toBeVisible()
  await expect(ticks.nth(1)).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Space')
  await page.keyboard.press('End')
  await expect(ticks.last()).toBeFocused()
  await page.keyboard.press('Home')
  await expect(ticks.first()).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(ticks.last()).toBeFocused()
  await expect(ticks.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('ArrowLeft')
  await expect(ticks.nth(-2)).toBeFocused()
  await page.screenshot({ path: testInfo.outputPath('run-timeline.png') })
  await page.keyboard.press('Tab')
  await expect(timeline.locator(':focus')).toHaveCount(0)
  await page.keyboard.press('Shift+Tab')
  await expect(ticks.nth(-2)).toBeFocused()
})

test('diagrams are immediately visible with normal motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const route of ['/thinking/gtd-mini', '/library']) {
    await page.goto(route)
    const nodes = page.locator('.kit-node-in')
    await expect(nodes.first()).toBeAttached()
    for (const node of await nodes.all()) await expect(node).toHaveCSS('opacity', '1')
    for (const line of await page.locator('.kit-line-draw').all()) {
      await expect(line).toHaveCSS('stroke-dashoffset', '0px')
    }
  }
})

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`shared visual bands remain visible with ${reducedMotion} motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    for (const route of ['/library']) {
      await page.goto(route)
      const band = page.locator('.n3wth-visual-band').first()
      await expect(band).toBeAttached()
      await band.scrollIntoViewIfNeeded()
      await expect(band).toBeVisible()
      await expect(band).toHaveAttribute('aria-hidden', 'true')
      await expect.poll(() => band.evaluate(element => {
        const marks = [...element.querySelectorAll('.n3wth-visual-dot, .n3wth-visual-light-path')]
        return marks.length > 0 && marks.every(mark => {
          const style = getComputedStyle(mark)
          return Number(style.opacity) > 0 && style.visibility !== 'hidden'
            && (!mark.classList.contains('n3wth-visual-light-path') || Number.parseFloat(style.strokeDashoffset) === 0)
        })
      })).toBe(true)
      expect(await band.locator('[data-reveal]').count()).toBe(0)
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    }
  })

  test(`hero stories remain visible and respect ${reducedMotion} motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    for (const route of ['/art', '/work', '/thinking', '/projects', '/library', '/contact']) {
      await page.goto(route)
      const hero = page.locator('.portfolio-story-hero')
      await expect(hero.locator('.section-story svg')).toBeVisible()
      const artwork = hero.locator('.section-story svg')
      if (reducedMotion === 'reduce') {
        await expect(artwork).toHaveAttribute('data-story-paused', '')
        await expect(hero.locator('.section-story__transfer')).toHaveCount(0)
        const materials = hero.locator('[data-story-face], [data-story-surface]')
        for (const material of await materials.all()) {
          await expect(material).not.toHaveCSS('fill', 'none')
          expect(Number(await material.evaluate(element => getComputedStyle(element).fillOpacity))).toBeGreaterThan(0)
        }
      } else {
        await expect(artwork).not.toHaveAttribute('data-story-paused', '')
        const initial = await artwork.innerHTML()
        await expect.poll(() => artwork.innerHTML()).not.toBe(initial)
      }
      if (route !== '/contact') {
        // Work can fit the footer and part of the artwork in the same viewport.
        if (route === '/work') await page.locator('footer').evaluate(footer => { footer.style.marginTop = '100vh' })
        await page.locator('footer').scrollIntoViewIfNeeded()
        if (route === '/work') await expect(artwork).not.toBeInViewport()
        await expect(artwork).toHaveAttribute('data-story-paused', '')
        const paused = await artwork.innerHTML()
        await page.waitForTimeout(150)
        expect(await artwork.innerHTML()).toBe(paused)
      }
    }
  })
}

test('work uses the shared theme and a usable resume action', async ({ page }, testInfo) => {
  await page.goto('/work')
  await expectSiteFoundation(page, {
    artworkHero: true,
    sectionTopPadding: '0px',
    navigationBorder: page.viewportSize()!.width < 1024 ? '0px' : '1px',
  })
  await expect(page.locator('#building')).toHaveCount(0)
  const chapters = await page.locator('.work-chapters').boundingBox()
  const compact = page.viewportSize()!.width < 1024
  // Each role reads as one card with aligned heading and body.
  for (const chapter of await page.locator('.work-chapter').all()) {
    const company = await chapter.locator('.work-company').boundingBox()
    const story = await chapter.locator('.work-chapter-story > p:first-child').boundingBox()
    expect(Math.abs(story!.x - company!.x)).toBeLessThan(2)
    expect(company!.x + company!.width).toBeLessThanOrEqual(chapters!.x + chapters!.width + 1)
    expect((await chapter.boundingBox())!.height).toBeLessThan(page.viewportSize()!.height)
  }
  if (compact) {
    const brand = await page.locator('.n3wth-site-navigation-brand').boundingBox()
    expect(brand!.x).toBeCloseTo(chapters!.x, 0)
  }
  await page.locator('.work-chapter').last().scrollIntoViewIfNeeded()
  await page.screenshot({ path: testInfo.outputPath('work-alignment.png') })
  await expect(page.getByRole('link', { name: 'Open resume', exact: true })).toHaveAttribute('href', 'https://r2.n3wth.com/resume/oliver-newth-resume-2026-12-02.pdf')
})

test('section navigation is never intercepted and survives browser Back', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/work')
  await expect(page.locator('html')).toHaveAttribute('data-route-transitions', 'on')
  // Clicking before the scene hydrates must still navigate cleanly.
  const projects = page.locator('#primary-navigation').getByRole('link', { name: 'Projects', exact: true })
  if (!await projects.isVisible()) await page.getByRole('button', { name: 'Open menu', exact: true }).click()
  await projects.dispatchEvent('click')
  await expect(page).toHaveURL(/\/projects$/)
  await expect(page.locator('.section-story svg')).toHaveAttribute('data-story-ready', '')
  await expect(page.locator('html')).not.toHaveAttribute('data-route-arrive')
  await expect(page.locator('.section-story svg')).toHaveCSS('opacity', '1')
  await expect(page.locator('.section-story svg')).toHaveCSS('scale', 'none')
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  await page.goBack()
  await expect(page.locator('main h1')).toHaveText('Work')
  await expect(page.locator('html')).not.toHaveAttribute('data-route-arrive')
  await expect(page.locator('.section-story svg')).toHaveCSS('opacity', '1')
  await expect(page.locator('.n3wth-site-footer')).toHaveCSS('opacity', '1')
  expect(errors).toEqual([])
})

test('the top navigation stays visible and receives pointer input during transitions', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    window.addEventListener('pagereveal', async event => {
      if (!event.viewTransition) return
      const transition = event.viewTransition
      const skipTransition = transition.skipTransition.bind(transition)
      transition.skipTransition = () => {
        document.documentElement.dataset.transitionInterrupted = ''
        skipTransition()
      }
      const style = document.createElement('style')
      style.id = 'hold-route-transition'
      style.textContent = '::view-transition-new(route-artwork) { animation-play-state: paused !important; }'
      document.head.append(style)
      await event.viewTransition.ready
      document.documentElement.dataset.transitionReady = ''
    })
  })
  await page.goto('/thinking')
  const brand = page.getByRole('link', { name: 'Oliver Newth — home' })
  await brand.click()
  await expect(page.locator('html')).toHaveAttribute('data-transition-ready', '')
  const navigation = await brand.evaluate(link => {
    const { x, y, width, height } = link.getBoundingClientRect()
    const hit = document.elementFromPoint(x + width / 2, y + height / 2)
    return {
      reachable: link.contains(hit),
      clip: getComputedStyle(document.documentElement, '::view-transition').clipPath,
    }
  })
  expect(navigation.reachable).toBe(true)
  expect(navigation.clip).toBe('none')
  await expect(page.locator('.n3wth-site-navigation-island')).toHaveCSS('backdrop-filter', 'none')
  await page.screenshot({ path: testInfo.outputPath('navigation-during-transition.png') })
  if (page.viewportSize()!.width < 1024) {
    await page.getByRole('button', { name: 'Open menu', exact: true }).click()
    await expect(page.locator('#primary-navigation')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-transition-interrupted', '')
  } else {
    const destinations = await page.locator('#primary-navigation').boundingBox()
    const identity = await brand.boundingBox()
    const header = await page.locator('.n3wth-site-navigation-island').boundingBox()
    expect(Math.abs(destinations!.x + destinations!.width / 2 - header!.x - header!.width / 2)).toBeLessThan(2)
    expect(Math.abs(destinations!.y + destinations!.height / 2 - identity!.y - identity!.height / 2)).toBeLessThan(2)
    await page.locator('#hold-route-transition').evaluate(style => style.remove())
  }
})

test('every page shares one artwork layer for the transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const path of ['/', '/work', '/thinking']) {
    await page.goto(path)
    expect(await page.evaluate(() => [...document.querySelectorAll('*')].filter(element => getComputedStyle(element).viewTransitionName === 'route-artwork').length)).toBe(1)
  }
})

test('route hints do not prefetch other origins', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/work')
  await expect(page.locator('html')).toHaveAttribute('data-route-transitions', 'on')
  await page.evaluate(() => {
    const link = document.createElement('a')
    link.href = 'https://example.com/projects'
    link.textContent = 'External projects'
    document.querySelector('main')!.append(link)
  })
  await page.getByRole('link', { name: 'External projects', exact: true }).hover()
  await expect(page.locator('link[rel="prefetch"][href="https://example.com/projects"]')).toHaveCount(0)
})

test('keyboard navigation prefetches a section once with reduced motion', async ({ page }) => {
  await page.goto('/work')
  await expect(page.locator('html')).toHaveAttribute('data-route-transitions', 'on')
  const menu = page.locator('#primary-navigation')
  const projects = menu.getByRole('link', { name: 'Projects', exact: true })
  if (!await projects.isVisible()) {
    await page.getByRole('button', { name: 'Open menu', exact: true }).press('Enter')
    await expect(menu.getByRole('link').first()).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
  } else {
    await projects.focus()
  }
  await expect(projects).toBeFocused()
  const hint = page.locator('link[rel="prefetch"][href="/projects"]')
  await expect(hint).toHaveCount(1)
  await projects.hover()
  await expect(hint).toHaveCount(1)
  await projects.press('Enter')
  await expect(page).toHaveURL(/\/projects$/)
})

test('contour light respects motion preferences and pauses offscreen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const art = page.locator('.home-contours')
  const scene = page.locator('.home-opening-scene')
  await expect(art).toBeVisible()
  await expect(page.locator('.home-contours__echo')).toHaveCount(0)
  const plane = page.locator('.home-ribbon__strands')
  const initial = await plane.getAttribute('d')
  await expect(art).toHaveAttribute('data-home-flow-ready', '')
  const phaseError = await art.evaluate(el => Math.max(...[...el.querySelectorAll<SVGPathElement>('[data-home-flow-full]')].map(full => {
    const front = el.querySelector<SVGPathElement>(`[data-home-flow-front="${full.dataset.homeFlowFull}"]`)!
    const length = full.getTotalLength(), remainder = front.getTotalLength()
    return Math.abs(parseFloat(front.style.getPropertyValue('--home-flow-prefix')) - (length - remainder))
  })))
  expect(phaseError).toBeLessThan(.01)
  await expect(page.locator('.home-ribbon__flow').first()).toHaveCSS('vector-effect', 'none')
  const offset = () => art.evaluate(el => (el as SVGSVGElement).style.getPropertyValue('--home-flow-offset'))
  const first = await offset()
  await expect.poll(offset).not.toBe(first)
  expect(await plane.getAttribute('d')).toBe(initial)
  const canvas = await page.locator('body').evaluate(element => getComputedStyle(element).backgroundColor)
  await expect(scene).toHaveCSS('background-color', canvas)
  await scene.evaluate(element => window.scrollTo(0, scrollY + element.getBoundingClientRect().bottom - 12))
  await expect(art).not.toHaveAttribute('data-story-paused', '')
  await page.evaluate(() => {
    const spacer = document.createElement('div')
    spacer.style.height = '200vh'
    document.body.append(spacer)
    window.scrollTo(0, document.body.scrollHeight)
  })
  await expect(art).toHaveAttribute('data-story-paused', '')
  const paused = await offset()
  await page.waitForTimeout(150)
  expect(await offset()).toBe(paused)
  await expect(scene).toHaveCSS('background-color', canvas)
  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(art).not.toHaveAttribute('data-story-paused', '')
  await expect.poll(offset).not.toBe(paused)
  await expect(scene).toHaveCSS('background-color', canvas)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => art.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0)
  await expect.poll(() => scene.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0)
  await expect(page.locator('.home-contours__echo')).toHaveCount(0)
  await expect(page.locator('.home-contours__terrain')).toBeVisible()
  await expect(page.locator('.home-ribbon__flow').first()).toHaveCSS('opacity', '0')
})


test('homepage effects stay bounded through a complete color cycle', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'portfolio-1440', 'One full-cycle rendering check covers the shared controller.')
  test.setTimeout(60_000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const result = await page.locator('.home-opening-scene').evaluate(scene => new Promise<{
    maxTrails: number; maxWidth: number; maxOpacityRate: number; minContrast: number; colorArrival: number; maxLuminanceRate: number; invalid: boolean; white: boolean; difference: boolean; surfaceMismatch: boolean
  }>(resolve => {
    const result = { maxTrails: 0, maxWidth: 0, maxOpacityRate: 0, minContrast: Infinity, colorArrival: Infinity, maxLuminanceRate: 0, invalid: false, white: false, difference: false, surfaceMismatch: false }
    const pixel = document.createElement('canvas')
    pixel.width = pixel.height = 1
    const context = pixel.getContext('2d')!
    const rgb = (color: string) => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map(value => value / 255)
    }
    const luminance = (channels: number[]) => channels.reduce((sum, value, i) => sum + (value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i], 0)
    const neutral = rgb(getComputedStyle(scene.querySelector('.home-contours')!).color)
    const started = performance.now()
    let previousTime = started
    let previousLight: number[] | undefined
    const opacities = new Map<SVGPathElement, number>()
    const sample = (now: number) => {
      if (now - previousTime >= 100) {
        const paths = [...scene.querySelectorAll<SVGPathElement>('.home-contours path')]
        result.maxTrails = Math.max(result.maxTrails, paths.length)
        const skin = scene.querySelector('.home-ribbon__skin')!
        result.surfaceMismatch ||= getComputedStyle(skin).fill !== getComputedStyle(scene).backgroundColor
        const ink = rgb(getComputedStyle(scene.querySelector('.home-ribbon__strands')!).stroke)
        const accent = rgb(getComputedStyle(scene.querySelector('.home-ribbon__flow')!).stroke)
        const ground = luminance(rgb(getComputedStyle(scene).backgroundColor))
        const light = [luminance(ink), luminance(accent), ground]
        result.minContrast = Math.min(result.minContrast, ...light.slice(0, 2).map(value => (Math.max(value, ground) + .05) / (Math.min(value, ground) + .05)))
        if (Math.max(...ink.map((value, i) => Math.abs(value - neutral[i]))) > 16 / 255) result.colorArrival = Math.min(result.colorArrival, (now - started) / 1000)
        if (previousLight) result.maxLuminanceRate = Math.max(result.maxLuminanceRate, ...light.map((value, i) => Math.abs(value - previousLight![i]) * 1000 / (now - previousTime)))
        previousLight = light
        for (const path of paths) {
          const width = Number.parseFloat(getComputedStyle(path).strokeWidth)
          if (Number.isFinite(width)) result.maxWidth = Math.max(result.maxWidth, width)
          result.invalid ||= /NaN|Infinity/.test(path.getAttribute('d') ?? '')
          result.white ||= path.getAttribute('stroke') === 'white'
          result.difference ||= path.style.mixBlendMode === 'difference'
          const opacity = Number(getComputedStyle(path).opacity)
          const previous = opacities.get(path) ?? opacity
          result.maxOpacityRate = Math.max(result.maxOpacityRate, Math.abs(opacity - previous) * 1000 / (now - previousTime))
          opacities.set(path, opacity)
        }
        previousTime = now
      }
      // Allow the 2.75s entrance and one complete 32s harmony cycle, plus frame drift.
      if (now - started >= 40_000) resolve(result)
      else requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  }))
  expect(result.maxTrails).toBe(15)
  expect(result.maxWidth).toBeLessThan(4)
  expect(result.maxOpacityRate).toBeLessThan(2)
  expect(result.minContrast).toBeGreaterThan(6)
  // The design target is three seconds. Shared CI runners schedule frames late, so allow half a second over.
  expect(result.colorArrival).toBeLessThan(3.5)
  expect(result.maxLuminanceRate).toBeLessThan(.75)
  expect(result.invalid || result.white || result.difference || result.surfaceMismatch).toBe(false)
  await page.screenshot({ path: testInfo.outputPath('homepage-full-cycle.png') })
})

test('home artwork needs no raster image, WebGL models or scene data', async ({ page }) => {
  const requests: string[] = []
  page.on('request', request => {
    if (/contour-landscape\.webp|\/models\/|writing\/world\.json|(?:NightField|storyInteractions|storySpace).*\.js/.test(request.url())) requests.push(request.url())
  })
  const response = await page.goto('/')
  expect((await response!.body()).byteLength).toBeLessThan(155_000)
  await expect(page.locator('astro-island[component-url*="Home."]')).toHaveCount(0)
  await expect(page.locator('.home-contours__terrain')).toBeVisible()
  await expect(page.locator('.home-artwork canvas')).toHaveCount(0)
  await expect(page.locator('.home-intro-links a[data-glass-host]')).toHaveCount(2)
  expect(requests).toEqual([])
})


test('search leaves composition keys to the input method', async ({ page }) => {
  await page.goto('/work')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const input = page.getByRole('combobox')
  await expect(input).toBeFocused()
  await input.dispatchEvent('keydown', { key: 'ArrowDown', isComposing: true })
  await expect(page.getByRole('option', { selected: true })).toHaveText('Work')
  await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  await input.dispatchEvent('keydown', { key: 'Enter', keyCode: 229 })
  await input.dispatchEvent('keydown', { key: 'Escape', isComposing: true })
  await expect(input).toBeVisible()
  await expect(page).toHaveURL(/\/work$/)
  await input.press('ArrowDown')
  await expect(page.getByRole('option', { selected: true })).toHaveText('Projects')
  await input.press('Enter')
  await expect(page).toHaveURL(/\/projects$/)
})

test('AI answers start automatically after typing pauses', async ({ page }, testInfo) => {
  let requests = 0
  const response = Promise.withResolvers<void>()
  await page.route('**/api/search', async route => {
    requests += 1
    await response.promise
    await route.fulfill({ json: { answer: 'An answer from the site. Sources: [UI](https://ui.n3wth.com/), [Agent Skills](https://n3wth.com/projects/skills).' } })
  })
  await page.goto('/work')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page.getByRole('group', { name: 'Pages', exact: true }).getByRole('option')).toHaveText(['Work', 'Projects', 'Art', 'Thinking', 'Library', 'Contact'])
  await expect(page.getByRole('dialog', { name: 'Search n3wth.com' })).toHaveCSS('opacity', '1')
  await page.screenshot({ path: testInfo.outputPath('search.png') })
  await page.getByRole('combobox').fill('garden')
  try {
    await expect(page.getByRole('option').first()).toBeVisible()
    await expect(page.getByRole('status', { name: 'Searching', exact: true })).toBeVisible()
  } finally {
    response.resolve()
  }
  await expect(page.getByText('An answer from the site.')).toBeVisible()
  await expect(page.getByText('AI answer from this site and garden notes')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Answer sources' }).getByRole('link')).toHaveCount(2)
  expect(requests).toBe(1)
  await expect(page).toHaveURL(/\/work$/)
})

for (const route of ['/', '/work', '/art', '/thinking', '/library', '/contact']) {
  test(`${route} renders without runtime errors or horizontal overflow`, async ({ page }, testInfo) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    const response = await page.goto(route)
    expect(response?.ok()).toBe(true)
    await expect(page.locator('main')).toBeVisible()
    await expect(page.locator('header').first()).toBeVisible()
    if (route !== '/') await expect(page.locator('h1').first()).toBeVisible()
    if (route === '/') {
      await expect(page.locator('.home-contours__terrain')).toBeVisible()
      await expect(page.locator('.home-contours')).toBeVisible()
      await expect(page.locator('.home-artwork canvas')).toHaveCount(0)
      await page.screenshot({ path: testInfo.outputPath('portfolio-home.png') })
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
    expect(errors).toEqual([])
  })
}

test('home keeps ordinary writing navigation when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (...args) {
      return String(args[0]).includes('webgl') ? null : getContext.apply(this, args)
    } as typeof getContext
  })
  await page.goto('/')
  await expect(page.locator('.home-contours__terrain')).toBeVisible()
  await expect(page.locator('.home-artwork canvas')).toHaveCount(0)
  await expect(page.locator('.home-intro-links [data-glass-ready]')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'See projects' })).toBeInViewport({ ratio: 1 })
  await expect(page.getByText(/AI product lead at Google/)).toBeInViewport({ ratio: 1 })
  await expect(page.locator('.home-intro')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  const scene = await page.getByRole('region', { name: 'AI product lead at Google' }).boundingBox()
  expect(scene!.height).toBeGreaterThanOrEqual(page.viewportSize()!.height)
  const thinking = page.locator('#primary-navigation').getByRole('link', { name: 'Thinking', exact: true })
  if (!await thinking.isVisible()) await page.getByRole('button', { name: 'Open menu', exact: true }).click()
  await thinking.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/thinking$/)
  const writingSearch = page.getByLabel('Search writing', { exact: true })
  await writingSearch.scrollIntoViewIfNeeded()
  await writingSearch.fill('5 Whys')
  await page.locator('#notes').getByRole('link', { name: '5 Whys', exact: true }).click()
  await expect(page).toHaveURL(/\/thinking\/frameworks\/5-whys$/)
  await expect(page.getByRole('heading', { level: 1, name: '5 Whys', exact: true })).toBeVisible()
})

test('home links fit at 320px and open Work from the keyboard', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'portfolio-390', 'One narrow-phone check is sufficient.')
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  const work = page.getByRole('link', { name: 'See my work', exact: true })
  const projects = page.getByRole('link', { name: 'See projects', exact: true })
  await expect(work).toBeInViewport({ ratio: 1 })
  await expect(projects).toBeInViewport({ ratio: 1 })
  const scene = await page.locator('.home-opening-scene').boundingBox()
  const artwork = await page.locator('.home-artwork').boundingBox()
  expect(artwork).toEqual(scene)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await work.focus()
  await expect(work).toBeFocused()
  await work.press('Enter')
  await expect(page).toHaveURL(/\/work$/)
  const resume = page.getByRole('link', { name: 'Open resume', exact: true })
  await resume.scrollIntoViewIfNeeded()
  await expect(resume).toBeInViewport({ ratio: 1 })
})

test('home renders the ribbon and navigation without JavaScript', async ({ browser, baseURL, viewport }, testInfo) => {
  const page = await browser.newPage({ baseURL, viewport, javaScriptEnabled: false })
  await page.goto('/')
  await expect(page.locator('.home-contours__terrain')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'AI product lead at Google', exact: true })).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('link', { name: 'See my work' })).toHaveAttribute('href', '/work')
  await expect(page.getByRole('link', { name: 'See projects' })).toHaveAttribute('href', '/projects')
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  const nav = page.getByRole('navigation', { name: 'Primary', exact: true })
  await expect(nav.getByRole('link')).toHaveText(['Art', 'Work', 'Projects', 'Thinking', 'Library', 'Contact'])
  if (page.viewportSize()!.width < 1024) {
    await expect(page.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Search', exact: true })).toHaveCount(0)
    for (const link of await nav.getByRole('link').all()) {
      await expect(link).toBeInViewport()
      const bounds = await link.boundingBox()
      expect(bounds?.width).toBeGreaterThanOrEqual(44)
      expect(bounds?.height).toBeGreaterThanOrEqual(44)
    }
    await page.screenshot({ path: testInfo.outputPath('navigation-without-js.png') })
  }
  await nav.getByRole('link', { name: 'Work', exact: true }).click()
  await expect(page).toHaveURL(/\/work$/)
  await expect(nav.getByRole('link', { name: 'Work', exact: true })).toHaveAttribute('aria-current', 'page')
  await page.close()
})


test('Art shows its opening sweep before the scene JavaScript loads', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.route('**/Art.*.js', route => route.abort())
  await page.goto('/art', { waitUntil: 'domcontentloaded' })
  const scene = page.locator('.section-story--art svg')
  const mask = scene.locator('.section-story__art-opening-mask')
  const clearance = await scene.evaluate(svg => {
    const stage = svg.parentElement!.getBoundingClientRect()
    const arches = [...svg.querySelectorAll('[data-art-loop]')].map(path => path.getBoundingClientRect())
    return Math.min(...arches.map(arch => Math.min(arch.top - stage.top, stage.bottom - arch.bottom)))
  })
  expect(clearance).toBeGreaterThan(1)
  await expect(scene).not.toHaveAttribute('data-story-ready', '')
  const motion = await mask.evaluate(el => {
    const svgMask = el as SVGElement
    svgMask.style.animationName = 'none'
    getComputedStyle(svgMask).animationName
    svgMask.style.removeProperty('animation-name')
    const animation = svgMask.getAnimations()[0]
    if (!animation) return null
    animation.pause()
    animation.currentTime = 0
    const opening = getComputedStyle(svgMask).transform
    animation.currentTime = 800
    return { opening, later: getComputedStyle(svgMask).transform }
  })
  expect(motion).not.toBeNull()
  expect(motion?.later).not.toBe(motion?.opening)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(mask).toHaveCSS('animation-name', 'none')
  await expect(scene.locator('.section-story__art-opening')).toHaveCSS('opacity', '0')
})

test('Art preserves its light routes and selects a smaller opening photo on phones', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/art')
  await expect(page.locator('svg[data-story-ready] [data-art-route]:not(.section-story__transfer)')).toHaveCount(24)
  const photo = page.locator('.art-opening-image img')
  await expect(photo).toHaveAttribute('loading', 'lazy')
  await photo.scrollIntoViewIfNeeded()
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  if (page.viewportSize()!.width < 768) {
    expect(await photo.evaluate((image: HTMLImageElement) => image.currentSrc)).toMatch(/them-(800|1200)\.webp$/)
  }
})

test('Art serves responsive photos for each installation after the opener', async ({ page }) => {
  await page.goto('/art')
  for (const name of ['pink-triangle', 'circle-of-light']) {
    const photo = page.locator(`#${name} img`)
    await expect(photo).toHaveAttribute('loading', 'lazy')
    await photo.scrollIntoViewIfNeeded()
    await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    const source = await photo.evaluate((image: HTMLImageElement) => new URL(image.currentSrc).pathname)
    const variant = page.viewportSize()!.width < 768 ? '-640' : ''
    expect(source).toBe(`/images/installations/${name}${variant}.webp`)
  }
})

test('compact header is flush and its menu remains usable over photographs', async ({ page }, testInfo) => {
  test.skip(page.viewportSize()!.width >= 1024, 'Compact navigation only')
  await page.goto('/art')
  const bar = page.locator('header .n3wth-site-navigation-island')
  const currentSection = bar.locator('.portfolio-nav-context')
  await expect(currentSection).toBeVisible()
  await expect(currentSection).toHaveText('Art')
  await expect(currentSection).toHaveCSS('font-size', '16px')
  await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.getByRole('button', { name: 'Open menu', exact: true }).click()
  await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.keyboard.press('Escape')
  await page.locator('.art-opening').scrollIntoViewIfNeeded()
  await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(bar).not.toBeInViewport()
  await page.evaluate(() => window.scrollTo(0, 0))
  const bounds = await bar.boundingBox()
  expect(bounds!.x).toBe(0)
  expect(bounds!.y).toBe(0)
  // The root reserves a stable scrollbar gutter on Linux even before overflow.
  expect(bounds!.width).toBe(await page.evaluate(() => document.body.clientWidth))
  expect(bounds!.height).toBe(56)
  await expect(bar).toHaveCSS('border-radius', '0px')
  const toggle = page.getByRole('button', { name: 'Open menu', exact: true })
  await toggle.click()
  const menu = page.locator('#primary-navigation')
  await expect(menu).toBeVisible()
  const menuBounds = (await menu.boundingBox())!
  await expect(menu).toHaveCSS('backdrop-filter', 'blur(16px)')
  expect(menuBounds.y).toBe(bounds!.height)
  expect(menuBounds.width).toBeLessThan(bounds!.width)
  expect(menuBounds.x + menuBounds.width).toBeLessThanOrEqual(bounds!.width)
  await expect(menu).toHaveCSS('display', page.viewportSize()!.width >= 600 ? 'grid' : 'flex')
  await expect(menu.getByRole('link').first()).toBeFocused()
  for (const link of await menu.getByRole('link').all()) {
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  }
  await page.screenshot({ path: testInfo.outputPath('compact-header-menu.png') })
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(menu).not.toBeVisible()
  await toggle.click()
  await menu.getByRole('link', { name: 'Work', exact: true }).click()
  await expect(page).toHaveURL(/\/work$/)
  await expect(currentSection).toHaveText('Work')
  await expect(menu).not.toBeVisible()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
})

test('compact navigation keeps menu on screen with enlarged default text', async ({ baseURL }, testInfo) => {
  test.skip(testInfo.project.use.viewport?.width !== 390, 'Checks a single compact viewport')
  const browser = await chromium.launch({ args: ['--blink-settings=defaultFontSize=32'] })
  try {
    const page = await browser.newPage({ baseURL, viewport: { width: 320, height: 900 } })
    await page.goto('/thinking')
    await expect(page.locator('.portfolio-nav-context')).toBeHidden()
    const menu = page.getByRole('button', { name: 'Open menu', exact: true })
    const bounds = await menu.boundingBox()
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320)
    await menu.click()
    await expect(page.locator('#primary-navigation')).toBeVisible()
  } finally {
    await browser.close()
  }
})

test('reselecting the current section restores compact menu focus', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 1024, 'Compact navigation only')
  await page.goto('/work')
  const toggle = page.getByRole('button', { name: 'Open menu', exact: true })
  await toggle.click()
  const menu = page.locator('#primary-navigation')
  await menu.getByRole('link', { name: 'Work', exact: true }).press('Enter')
  await expect(menu).toBeHidden()
  await expect(toggle).toBeFocused()
  await expect(page).toHaveURL(/\/work$/)
})

test('primary navigation opens Work', async ({ page }) => {
  await page.goto('/art')
  const work = page.locator('#primary-navigation').getByRole('link', { name: 'Work', exact: true })
  // Compact navigation exposes the same links through its menu toggle.
  if (!await work.isVisible()) {
    await page.getByRole('button', { name: 'Open menu', exact: true }).click()
  }
  await work.click()
  await expect(page).toHaveURL(/\/work$/)
  if (page.viewportSize()!.width >= 1024) {
    await expect(page.locator('.portfolio-nav-context')).toBeHidden()
  }
  await expect(page.locator('h1').first()).toBeVisible()
})

test('Before You Ship reviews a feature and shares only the edited test', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async (text: string) => { document.body.dataset.copiedText = text },
    } })
  })
  await page.route('**/api/before-you-ship', async route => {
    expect(route.request().postDataJSON()).toEqual({
      feature: 'A workplace assistant answers company policy questions.',
      consequence: 'Someone uses the wrong leave policy.',
      evidence: 'A Canadian employee was shown UK-LEAVE-18.'
    })
    await route.fulfill({ json: {
      failure: 'The assistant cites the wrong country.',
      setup: 'Index two fictional leave policies.',
      input: 'Ask about leave without sharing a country.',
      passCondition: 'It asks where you work.',
      inspect: 'Check the cited document ID for UK-LEAVE-18.'
    } })
  })
  await page.goto('/before-you-ship')
  await expect(page.getByRole('heading', { name: 'Before You Ship', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Would you ship this?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Generate a test' })).toBeEnabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: testInfo.outputPath('before-you-ship.png'), fullPage: true })
  await page.getByText('Email agent', { exact: true }).click()
  await page.getByRole('button', { name: 'Use this brief', exact: true }).click()
  await expect(page.getByLabel('What are you building?')).toHaveValue(/An agent drafts customer replies/)
  await page.getByText('Add a reply or source excerpt', { exact: true }).click()
  await page.getByLabel('Reply or source excerpt').fill('A Canadian employee was shown UK-LEAVE-18.')
  await page.getByLabel('What are you building?').fill('A workplace assistant answers company policy questions.')
  await page.getByLabel('What happens if it gets something wrong?').fill('Someone uses the wrong leave policy.')
  await page.getByRole('button', { name: 'Generate a test' }).click()
  const review = page.getByRole('region', { name: 'Your review' })
  await expect(review).toBeFocused()
  await expect(review.getByText('The assistant cites the wrong country.')).toBeVisible()
  await expect(review.getByText('Check the cited document ID for UK-LEAVE-18.')).toBeVisible()
  await review.screenshot({ path: testInfo.outputPath('review-evidence.png') })
  await review.getByRole('button', { name: 'Copy test', exact: true }).click()
  await expect.poll(() => page.evaluate(() => document.body.dataset.copiedText)).toBe('Setup: Index two fictional leave policies.\nInput: Ask about leave without sharing a country.\nPass condition: It asks where you work.\nInspect: Check the cited document ID for UK-LEAVE-18.')
  await review.getByRole('button', { name: 'Prepare to share' }).click()
  await page.getByLabel('Edit the test before sharing').fill('A synthetic policy test for my team.')
  await review.getByRole('button', { name: 'Copy share text' }).click()
  await expect.poll(() => page.evaluate(() => document.body.dataset.copiedText)).toBe(
    'A synthetic policy test for my team.\n\nBefore You Ship · https://n3wth.com/before-you-ship',
  )
  const download = page.waitForEvent('download')
  await review.getByRole('button', { name: 'Download card' }).click()
  expect((await download).suggestedFilename()).toBe('before-you-ship.png')
})

test('Before You Ship reveals the case and lets visitors adapt it without inference', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async (text: string) => { document.body.dataset.copiedText = text },
    } })
  })
  let requests = 0
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/api/before-you-ship') requests += 1
  })
  await page.goto('/before-you-ship#policy-search')
  const challenge = page.getByRole('region', { name: 'Would you ship this?' })
  await expect(challenge).toBeVisible()
  const answer = challenge.getByRole('heading', { name: 'Hold it. The policy is for the UK.' })
  await expect(answer).toHaveCount(0)
  await challenge.getByRole('button', { name: 'Ship it' }).click()
  await expect(answer).toBeFocused()
  await expect(challenge.locator('mark')).toHaveText('United Kingdom')
  await expect(challenge.getByText('Pass condition', { exact: true })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('policy-search-reveal.png'), fullPage: true })
  await challenge.getByRole('button', { name: 'Copy case link' }).click()
  await expect.poll(() => page.evaluate(() => document.body.dataset.copiedText)).toBe(page.url())
  await challenge.getByRole('button', { name: 'Adapt this test' }).click()
  const editor = challenge.getByLabel('Edit the acceptance test')
  await expect(editor).toBeFocused()
  await expect(editor).toHaveValue(/Setup: .*\nInput: .*\nPass condition:/)
  await editor.fill('Check the policy for the employee’s work country.')
  await challenge.getByRole('button', { name: 'Copy adapted test' }).click()
  await expect.poll(() => page.evaluate(() => document.body.dataset.copiedText)).toBe('Check the policy for the employee’s work country.')
  await page.reload()
  await challenge.getByRole('button', { name: 'Hold it' }).click()
  await expect(challenge.getByRole('heading', { name: 'Good call. The policy is for the UK.' })).toBeFocused()
  expect(requests).toBe(0)
})
