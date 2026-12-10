import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { handleMcp } from './mcp'
import { handlePortfolioApi } from './runtime'
import { publishedBio } from '../src/lib/site-document'

const post = (body: unknown, headers?: Record<string, string>) => handleMcp(new Request('https://n3wth.com/mcp', {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
}))

const rpc = (method: string, params?: unknown, id: number | string = 1) => post({
  jsonrpc: '2.0',
  id,
  method,
  ...(params === undefined ? {} : { params }),
})

describe('mcp endpoint', () => {
  it('lists read-only tools', async () => {
    const response = await rpc('tools/list')
    expect(response.status).toBe(200)
    const body = await response.json()
    const names = body.result.tools.map((tool: { name: string }) => tool.name)
    expect(names).toEqual([
      'search_site',
      'list_projects',
      'get_project',
      'list_writing',
      'list_notes',
      'get_page',
      'get_about',
      'list_installations',
    ])
    expect(body.result.tools[0].inputSchema.required).toEqual(['query'])
    expect(response.headers.get('content-type')).toContain('application/json')
  })

  it('ranks search the same way as the site palette', async () => {
    const response = await rpc('tools/call', { name: 'search_site', arguments: { query: 'elepha', limit: 3 } })
    const body = await response.json()
    expect(body.result.isError).toBeUndefined()
    expect(body.result.structuredContent.hits[0]).toMatchObject({
      title: 'elephant-goldfish',
      type: 'projects',
      url: 'https://egm.dev',
    })
    expect(body.result.content[0].text).toContain('elephant-goldfish')
  })

  it('returns a project page and rejects an unknown slug', async () => {
    const found = await (await rpc('tools/call', { name: 'get_project', arguments: { slug: 'r3' } })).json()
    expect(found.result.structuredContent.install).toBe('npx @n3wth/r3')
    expect(found.result.structuredContent.year).toBeNull()
    expect(found.result.content[0].text).toContain('Memory that stays available')
    const missing = await (await rpc('tools/call', { name: 'get_project', arguments: { slug: 'not-a-project' } })).json()
    expect(missing.error).toMatchObject({ code: -32602, message: 'Unknown project: not-a-project' })
  })

  it('reads a same-site page and rejects external urls', async () => {
    const page = await (await rpc('tools/call', { name: 'get_page', arguments: { path: '/docs/r3/quickstart' } })).json()
    expect(page.result.structuredContent.markdown).toContain('local-first')
    expect(page.result.structuredContent.url).toBe('https://n3wth.com/docs/r3/quickstart')
    const theme = await (await rpc('tools/call', { name: 'get_page', arguments: { path: '/docs/ui/theme-provider' } })).json()
    expect(theme.result.structuredContent.markdown).toContain("import '@n3wth/ui/site.css'")
    expect(theme.result.structuredContent.markdown).toContain('export function App({ children }')
    const essay = await (await rpc('tools/call', { name: 'get_page', arguments: { path: '/thinking/night-field' } })).json()
    expect(essay.result.structuredContent.kind).toBe('essay')
    expect(essay.result.structuredContent.markdown).toContain('The first thing the night field did was go black')
    const pdf = await (await rpc('tools/call', { name: 'get_page', arguments: { path: '/thinking/pdf-charspace' } })).json()
    const pdfText = pdf.result.structuredContent.markdown
    expect(pdfText).toContain('right-align call, `drawRightString`')
    expect(pdfText).toContain('`ET`')
    expect(pdfText).toContain('`stringWidth`')
    expect(pdfText).toContain('t.setCharSpace(0)')
    expect(pdfText.indexOf('A document generator built on reportlab')).toBeLessThan(pdfText.indexOf('The math was never wrong'))
    const prototype = await (await rpc('tools/call', { name: 'get_page', arguments: { path: '/thinking/prototyping' } })).json()
    const prototypeText = prototype.result.structuredContent.markdown
    expect(prototypeText).toContain('- Expand it into a brief: goal, real components, screenshots, draft PR.')
    expect(prototypeText).toContain('- Build on a branch. Never on main.')
    expect(prototypeText.indexOf('The loop is short on purpose')).toBeLessThan(prototypeText.indexOf('- Expand it into a brief'))
    const guide = await (await rpc('tools/call', { name: 'get_page', arguments: { path: '/thinking/field-guide' } })).json()
    expect(guide.result.structuredContent.markdown).toContain('- scrub and toggleActions on the same trigger')
    expect(guide.result.structuredContent.markdown).toContain('- Treating reduced motion as a nice-to-have')
    const external = await (await rpc('tools/call', { name: 'get_page', arguments: { path: 'https://example.com/work' } })).json()
    expect(external.error.code).toBe(-32602)
    const offsite = await (await rpc('tools/call', { name: 'get_page', arguments: { path: '/projects/elephant-goldfish' } })).json()
    expect(offsite.error.message).toContain('https://egm.dev')
  })

  it('publishes only the contact details already on the site', async () => {
    const llms = readFileSync(resolve('src/data/llms-base.txt'), 'utf8')
    expect(llms).toContain(publishedBio)
    expect(llms).toContain('https://n3wth.com/mcp')
    const about = await (await rpc('tools/call', { name: 'get_about', arguments: {} })).json()
    expect(about.result.structuredContent.email).toBe('hey@n3wth.com')
    expect(about.result.structuredContent.bio).toBe(publishedBio)
    expect(about.result.content[0].text).toContain('https://www.linkedin.com/in/n3wth')
    expect(about.result.content[0].text).toContain('support@n3wth.com')
  })

  it('filters projects and keeps installation credits verbatim', async () => {
    const projects = await (await rpc('tools/call', { name: 'list_projects', arguments: { tag: 'MCP' } })).json()
    const names = projects.result.structuredContent.projects.map((project: { name: string }) => project.name)
    expect(names).toEqual(expect.arrayContaining(['r3', 'lunchmoney.sh']))
    const art = await (await rpc('tools/call', { name: 'list_installations', arguments: {} })).json()
    expect(art.result.content[0].text).toContain('Fractured Atlas')
  })

  it('answers initialize, ping, and an initialized notification', async () => {
    const initialized = await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '0' } })
    expect((await initialized.json()).result.protocolVersion).toBe('2025-03-26')
    expect((await (await rpc('ping')).json()).result).toEqual({})
    const note = await post({ jsonrpc: '2.0', method: 'notifications/initialized' })
    expect(note.status).toBe(202)
    expect(await note.text()).toBe('')
  })

  it('returns JSON-RPC errors for bad requests', async () => {
    expect((await (await rpc('tools/nope')).json()).error.code).toBe(-32601)
    expect((await (await rpc('tools/call', { name: 'search_site', arguments: {} })).json()).error.code).toBe(-32602)
    expect((await (await rpc('tools/call', { name: 'missing' })).json()).error.message).toContain('Unknown tool')
    expect(await (await post('{"jsonrpc"')).json()).toMatchObject({ error: { code: -32700 } })
    const get = await handleMcp(new Request('https://n3wth.com/mcp'))
    expect(get.status).toBe(405)
    expect(get.headers.get('allow')).toBe('POST')
    const routed = await handlePortfolioApi(new Request('https://n3wth.com/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    }))
    expect(routed?.status).toBe(200)
  })
})

describe('mcp over fetch', () => {
  it('serves tools/list and a tools/call', async () => {
    const server = createServer(async (req, res) => {
      const chunks: Buffer[] = []
      for await (const chunk of req) chunks.push(chunk as Buffer)
      const response = await handleMcp(new Request(`http://127.0.0.1${req.url}`, {
        method: req.method,
        headers: { 'content-type': 'application/json' },
        body: req.method === 'GET' ? undefined : Buffer.concat(chunks),
      }))
      res.statusCode = response.status
      response.headers.forEach((value, key) => res.setHeader(key, value))
      res.end(Buffer.from(await response.arrayBuffer()))
    })
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', () => resolve()))
    const address = server.address()
    const port = typeof address === 'object' && address ? address.port : 0
    try {
      const listed = await fetch(`http://127.0.0.1:${port}/mcp`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
      })
      expect(listed.status).toBe(200)
      const tools = await listed.json()
      expect(tools.result.tools.map((tool: { name: string }) => tool.name)).toContain('search_site')
      const called = await fetch(`http://127.0.0.1:${port}/mcp`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'list_writing', arguments: { limit: 2 } } }),
      })
      const writing = await called.json()
      expect(writing.result.structuredContent.writing).toHaveLength(2)
      expect(writing.result.structuredContent.writing[0].url).toMatch(/^https:\/\/n3wth\.com\//)
    } finally {
      await new Promise(resolve => server.close(resolve))
    }
  })
})
