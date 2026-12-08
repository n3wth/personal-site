import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { JSDOM } from 'jsdom'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')

for (const [slug, title] of [
  ['configuration', 'Configuration'],
  ['knowledge-graph', 'Knowledge Graph Tools'],
  ['cache-tools', 'Cache and Sync Tools'],
  ['memory-tools', 'Memory Tools Reference'],
  ['troubleshooting', 'Troubleshooting'],
]) {
  test(`repeated r3 path redirects to the published ${slug} page`, () => {
    const destination = `/docs/r3/${slug}`
    const alias = `/docs/r3/r3/${slug}`
    const redirects = read('../dist/_redirects').trim().split('\n').map(line => line.trim().split(/\s+/))
    for (const source of [alias, `${alias}/`]) {
      assert.ok(redirects.some(([from, to, status]) => from === source && to === destination && status === '308'), `Missing permanent redirect for ${source}`)
    }
    const redirect = new JSDOM(read(`../dist${alias}/index.html`))
    const page = new JSDOM(read(`../dist${destination}/index.html`))
    try {
      assert.equal(redirect.window.document.querySelector('meta[http-equiv="refresh"]')?.content, `0;url=${destination}`)
      assert.equal(page.window.document.querySelector('main h1')?.textContent, title)
      for (const link of page.window.document.querySelectorAll('a[href]')) {
        assert.ok(!link.getAttribute('href').startsWith('/docs/r3/r3/'), `Repeated r3 path in ${destination}`)
      }
    } finally {
      redirect.window.close()
      page.window.close()
    }
  })
}

test('policy content is static while navigation and newsletter keep their islands', () => {
  for (const [route, title] of [['privacy', 'Privacy Policy'], ['terms', 'Terms of Service'], ['consent', 'SMS Messaging Consent']]) {
    const dom = new JSDOM(read(`../dist/${route}/index.html`))
    try {
      const { document } = dom.window
      assert.equal(document.querySelector('main h1')?.textContent, title)
      assert.equal(document.querySelectorAll('main astro-island').length, 0)
      assert.ok(document.querySelector('main a[href="mailto:hey@n3wth.com"]'))
      if (route !== 'consent') assert.ok(document.querySelector('main a[href="/consent"]'))
      assert.ok(document.querySelector('astro-island[component-url*="SiteHeader"]'))
      assert.ok(document.querySelector('astro-island[component-url*="Footer"] input[type="email"]'))
    } finally { dom.window.close() }
  }
})

test('article pages and discovery outputs use the authored metadata', () => {
  const articles = JSON.parse(read('../src/data/article-index.json'))
  const sitemap = new JSDOM(read('../dist/sitemap.xml'), { contentType: 'application/xml' })
  const feed = new JSDOM(read('../dist/feed.xml'), { contentType: 'application/xml' })
  try {
    const urls = new Map([...sitemap.window.document.querySelectorAll('url')].map(node => [node.querySelector('loc').textContent, node.querySelector('lastmod')?.textContent]))
    const entries = new Map([...feed.window.document.querySelectorAll('entry')].map(node => [node.querySelector('id').textContent, node]))
    for (const article of articles) {
      const url = `https://n3wth.com/thinking/${article.id}`
      const dom = new JSDOM(read(`../dist/thinking/${article.id}/index.html`))
      try {
        assert.equal(dom.window.document.title, `${article.title} — Oliver Newth`)
        assert.equal(dom.window.document.querySelector('meta[name="description"]').content, article.dek)
        assert.equal(urls.get(url), article.date)
        assert.equal(entries.get(url)?.querySelector('title')?.textContent, article.title)
        assert.equal(entries.get(url)?.querySelector('published')?.textContent, new Date(article.date).toISOString())
      } finally { dom.window.close() }
    }
  } finally {
    sitemap.window.close()
    feed.window.close()
  }
})

test('final article HTML preserves authored chapters and links without JavaScript', () => {
  const dom = new JSDOM(read('../dist/thinking/field-guide/index.html'))
  try {
    const main = dom.window.document.querySelector('main')
    assert.equal(main.querySelectorAll('h1').length, 1)
    assert.ok([...main.querySelectorAll('h2')].some(h => h.textContent === 'Figure out the story'))
    assert.ok(main.querySelector('a[href="/thinking/night-field"]'))
    for (const path of ['/contact', '/support', '/privacy', '/terms']) {
      assert.ok(dom.window.document.querySelector(`a[href="${path}"]`), `Missing crawlable ${path}`)
    }
  } finally { dom.window.close() }
})

test('final note schema, sitemap and feed preserve source publication and revision dates', () => {
  const notes = JSON.parse(read('../src/data/writing-index.json'))
  const sitemap = new JSDOM(read('../dist/sitemap.xml'), { contentType: 'application/xml' })
  const feed = new JSDOM(read('../dist/feed.xml'), { contentType: 'application/xml' })
  try {
    const urls = new Map([...sitemap.window.document.querySelectorAll('url')].map(node => [node.querySelector('loc').textContent, node.querySelector('lastmod')?.textContent]))
    const entries = new Map([...feed.window.document.querySelectorAll('entry')].map(node => [node.querySelector('id').textContent, node]))
    for (const note of notes) {
      const url = `https://n3wth.com${note.href}`
      const dom = new JSDOM(read(`../dist${note.href}/index.html`))
      try {
        const article = [...dom.window.document.querySelectorAll('script[type="application/ld+json"]')].map(node => JSON.parse(node.textContent)).find(value => value['@type'] === 'Article')
        assert.equal(article.datePublished, note.date, `${note.slug}: publication`)
        assert.equal(article.dateModified, note.updated || note.date, `${note.slug}: revision`)
        assert.equal(urls.get(url), note.date ? note.updated || note.date : undefined, `${note.slug}: sitemap`)
        if (note.date) {
          assert.equal(entries.get(url)?.querySelector('published')?.textContent, new Date(note.date).toISOString(), `${note.slug}: feed publication`)
          assert.equal(entries.get(url)?.querySelector('updated')?.textContent, new Date(note.updated || note.date).toISOString(), `${note.slug}: feed revision`)
        }
      } finally { dom.window.close() }
    }
  } finally {
    sitemap.window.close()
    feed.window.close()
  }
})

test('digest pages and discovery follow the generated index', () => {
  const issues = JSON.parse(read('../src/data/digest-index.json'))
  const dom = new JSDOM(read('../dist/digest/index.html'))
  const sitemap = new JSDOM(read('../dist/sitemap.xml'), { contentType: 'application/xml' })
  const feed = new JSDOM(read('../dist/feed.xml'), { contentType: 'application/xml' })
  try {
    const { document } = dom.window
    assert.equal(document.querySelector('main h1')?.textContent, 'Digest')
    assert.equal(document.querySelector('link[rel="canonical"]').getAttribute('href'), 'https://n3wth.com/digest')
    const urls = new Map([...sitemap.window.document.querySelectorAll('url')].map(node => [node.querySelector('loc').textContent, node.querySelector('lastmod')?.textContent]))
    const entries = new Map([...feed.window.document.querySelectorAll('entry')].map(node => [node.querySelector('id').textContent, node]))
    assert.equal(urls.has('https://n3wth.com/digest'), true)
    const llms = read('../dist/llms.txt')
    const full = read('../dist/llms-full.txt')
    const digestSection = text => text.split('\n').includes('## Digest')
    assert.ok(llms.includes('https://n3wth.com/digest)'))
    assert.ok(full.includes('https://n3wth.com/digest)'))
    const listed = [...document.querySelectorAll('main .writing-results h2 a')].map(link => link.textContent)
    const issueUrls = [...urls.keys()].filter(url => url.startsWith('https://n3wth.com/digest/'))
    if (issues.length === 0) {
      assert.match(document.body.textContent, /No digests yet/)
      assert.deepEqual(listed, [])
      assert.deepEqual(issueUrls, [])
      assert.equal([...entries.keys()].some(url => url.includes('/digest/')), false)
      assert.equal(digestSection(llms), false)
      assert.equal(digestSection(full), false)
      return
    }
    assert.equal(document.body.textContent.includes('No digests yet'), false)
    assert.deepEqual(listed, issues.map(issue => issue.title))
    assert.deepEqual(issueUrls.sort(), issues.map(issue => `https://n3wth.com${issue.href}`).sort())
    for (const issue of issues) {
      const url = `https://n3wth.com${issue.href}`
      assert.equal(urls.get(url), issue.date, `${issue.slug}: sitemap`)
      assert.equal(entries.get(url)?.querySelector('title')?.textContent, issue.title, `${issue.slug}: feed`)
      assert.equal(entries.get(url)?.querySelector('published')?.textContent, new Date(issue.date).toISOString(), `${issue.slug}: feed publication`)
      assert.ok(llms.includes(`[${issue.title}](${url})`), `${issue.slug}: llms.txt`)
      assert.ok(full.includes(`[${issue.title}](${url})`), `${issue.slug}: llms-full.txt`)
      const page = new JSDOM(read(`../dist${issue.href}/index.html`))
      try {
        assert.equal(page.window.document.title, `${issue.title} — Oliver Newth`)
        assert.equal(page.window.document.querySelector('meta[name="description"]').content, issue.excerpt)
        const article = [...page.window.document.querySelectorAll('script[type="application/ld+json"]')].map(node => JSON.parse(node.textContent)).find(value => value['@type'] === 'Article')
        assert.equal(article.datePublished, issue.date, `${issue.slug}: publication`)
      } finally { page.window.close() }
    }
  } finally {
    dom.window.close()
    sitemap.window.close()
    feed.window.close()
  }
})

test('final docs canonical and Open Graph URLs match the sitemap', () => {
  const sitemap = new JSDOM(read('../dist/sitemap.xml'), { contentType: 'application/xml' })
  try {
    const docs = [...sitemap.window.document.querySelectorAll('loc')]
      .map(node => new URL(node.textContent))
      .filter(({ pathname }) => pathname === '/docs' || pathname.startsWith('/docs/'))
    assert.ok(docs.length, 'Missing docs URLs in the sitemap')
    for (const url of docs) {
      assert.ok(!url.pathname.endsWith('/'), `${url}: sitemap URL must be slashless`)
      const dom = new JSDOM(read(`../dist${url.pathname}/index.html`))
      try {
        const { document } = dom.window
        const canonical = [...document.querySelectorAll('link[rel="canonical"]')].map(tag => tag.href)
        const openGraph = [...document.querySelectorAll('meta[property="og:url"]')].map(tag => tag.content)
        assert.deepEqual(canonical, [url.href], `${url}: canonical`)
        assert.deepEqual(openGraph, [url.href], `${url}: Open Graph URL`)
      } finally { dom.window.close() }
    }
  } finally { sitemap.window.close() }
})
