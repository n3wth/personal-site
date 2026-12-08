// Network command for the public memory graph. Keep it out of build, prebuild and check.
//   node scripts/memory-graph.mjs sync      send every public page to the graph namespace
//   node scripts/memory-graph.mjs snapshot  write public/memory-graph.json from the namespace
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const origin = 'https://n3wth.com'
const api = 'https://api.supermemory.ai'
// This namespace holds published pages only. Never point it at a personal or repo namespace.
const namespace = 'n3wth_public'
const output = fileURLToPath(new URL('../public/memory-graph.json', import.meta.url))
// Policy and consent pages are public but are not site content. The graph page would only describe itself.
const skipped = new Set(['privacy', 'terms', 'consent', 'elsa', 'billy', 'graph'])
const supportingContext = 'Published pages from n3wth.com, the public website of Oliver Newth. Articles and notes are general reference writing. Record only what a page states. Do not infer personal facts about the author or the reader.'

const key = process.env.SUPERMEMORY_API_KEY
if (!key) throw new Error('SUPERMEMORY_API_KEY is not set')

async function request(method, path, body) {
  const response = await fetch(api + path, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${method} ${path} failed with ${response.status}: ${await response.text()}`)
  return response.json()
}

// The live sitemap is the source, so only pages that are already public can enter the namespace.
async function publicPages() {
  const response = await fetch(`${origin}/sitemap.xml`)
  if (!response.ok) throw new Error(`Sitemap request failed with ${response.status}`)
  const paths = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(match => new URL(match[1].replaceAll('&amp;', '&')).pathname.replace(/^\/|\/$/g, ''))
    .filter(path => !skipped.has(path))
  if (!paths.length) throw new Error('Sitemap listed no pages')
  return new Map(paths.map(path => [path.replaceAll('/', '.') || 'home', path]))
}

async function graph() {
  const nodes = []
  const edges = []
  let cursor
  do {
    const page = await request('POST', `/ns/${namespace}/graph?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`, {})
    nodes.push(...page.nodes)
    edges.push(...page.edges)
    cursor = page.nextCursor
  } while (cursor)
  return { nodes, edges }
}

async function sync() {
  const pages = await publicPages()
  const documents = [...pages].map(([id, path]) => ({ id, content: `${origin}/${path}`, supportingContext, metadata: { path: `/${path}` } }))
  let failed = 0
  for (let start = 0; start < documents.length; start += 100) {
    const result = await request('POST', `/ns/${namespace}/document/batch`, { documents: documents.slice(start, start + 100) })
    for (const item of result.results) if (item.status === 'error') console.error(`${item.id}: ${item.error}`)
    failed += result.failed
  }
  // A page removed from the site must also leave the public graph.
  const stale = (await graph()).nodes
    .filter(node => node.kind === 'document' && !pages.has(node.customId))
    .map(node => node.id)
  if (stale.length) await request('DELETE', `/ns/${namespace}/document`, { ids: stale })
  console.log(`Sent ${documents.length - failed} pages, ${failed} failed, removed ${stale.length}`)
  if (failed) process.exitCode = 1
}

async function snapshot() {
  const pages = await publicPages()
  const { nodes, edges } = await graph()
  // Keep facts their pages state, and the pages that are still public. Drop inferred and retired memories.
  const facts = new Set(nodes.filter(node => node.kind === 'memory' && !node.isInference && !node.isForgotten && node.isLatest).map(node => node.id))
  // A page with no stated facts would be an unconnected dot, so it is left out.
  const sources = new Set(edges.filter(edge => edge.type === 'source' && facts.has(edge.target)).map(edge => edge.source))
  const kept = nodes.filter(node => node.kind === 'document' ? pages.has(node.customId) && sources.has(node.id) : facts.has(node.id))
  const ids = new Set(kept.map(node => node.id))
  const data = {
    nodes: kept.map(node => node.kind === 'document'
      // Generated summaries are left out. Each page keeps its own title and links to its own text.
      ? { ...node, title: (node.title || pages.get(node.customId)).replace(/ [—|] Oliver Newth$/, ''), summary: null, namespaces: [], path: `/${pages.get(node.customId)}` }
      : { ...node, namespace: null, forgetAfter: null, forgetReason: null }),
    edges: edges.filter(edge => ids.has(edge.source) && ids.has(edge.target)),
    nextCursor: null,
  }
  const documents = data.nodes.filter(node => node.kind === 'document').length
  if (!documents) throw new Error('The namespace returned no public pages; the snapshot is unchanged')
  writeFileSync(output, JSON.stringify(data) + '\n')
  console.log(`Wrote ${documents} pages, ${data.nodes.length - documents} memories, ${data.edges.length} connections`)
}

const command = { sync, snapshot }[process.argv[2]]
if (!command) throw new Error('Usage: node scripts/memory-graph.mjs sync|snapshot')
await command()
