import { searchItems } from '../src/lib/search'
import { searchCorpus } from '../src/lib/search-corpus'
import {
  aboutDocument,
  absoluteUrl,
  installationEntries,
  noteEntries,
  projectDocument,
  projectList,
  readSitePage,
  writingEntries,
} from '../src/lib/site-document'

const protocol = '2025-06-18'
const supportedProtocols = new Set(['2024-11-05', '2025-03-26', '2025-06-18'])

type JsonRpcId = string | number | null

interface CallToolResult {
  content: Array<{ type: 'text', text: string }>
  structuredContent: Record<string, unknown>
  isError?: boolean
}

const searchHit = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'url', 'type', 'snippet'],
  properties: {
    title: { type: 'string' },
    url: { type: 'string' },
    type: { type: 'string', enum: ['pages', 'projects', 'thinking', 'library', 'garden', 'elsewhere'] },
    snippet: { type: 'string' },
  },
} as const

const tools = [
  {
    name: 'search_site',
    description: 'Search the public n3wth.com index: pages, projects, essays, library entries, garden notes, and related sites. Matches prefixes and small typos with the same ranking as the on-site search palette. Use this first when the right page is unknown.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['query'],
      properties: {
        query: { type: 'string', minLength: 1, maxLength: 200, description: 'Words, a prefix, or a short typo. For example elepha or goldf.' },
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 8, description: 'How many hits to return. Defaults to 8.' },
      },
    },
    outputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['query', 'hits'],
      properties: {
        query: { type: 'string' },
        hits: { type: 'array', items: searchHit },
      },
    },
  },
  {
    name: 'list_projects',
    description: 'List Oliver Newth’s published independent projects with a one-line summary, tags, and URL. Filter with a tag such as MCP or React. Employer history is on get_about, not here. year is null because these project records do not store one.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        tag: { type: 'string', minLength: 1, maxLength: 80, description: 'Case-insensitive substring matched against the project tags.' },
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 20 },
      },
    },
  },
  {
    name: 'get_project',
    description: 'Read one published project by slug: r3, ui, elephant-goldfish, markup, hop-flights, or lunchmoney. Returns the public description, links, install command, and on-site page when one exists.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['slug'],
      properties: {
        slug: { type: 'string', minLength: 1, maxLength: 80, description: 'Project id, such as r3 or hop-flights. @n3wth/ui and hop.flights also match.' },
      },
    },
  },
  {
    name: 'list_writing',
    description: 'List published essays on /thinking and weekly digest issues, newest first. Each item has a title, URL, date, and one-line summary. Garden notes are a separate, rougher collection: use list_notes for those.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
      },
    },
  },
  {
    name: 'list_notes',
    description: 'List garden notes under /thinking. These are working notes, shorter and rougher than the essays from list_writing. Filter with a tag such as skills or garden.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        tag: { type: 'string', minLength: 1, maxLength: 80, description: 'Case-insensitive substring matched against note tags.' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
      },
    },
  },
  {
    name: 'get_page',
    description: 'Read one same-site page as markdown: a route, essay, garden note, digest, or doc. Essays include the published section prose; interactive demos are left out. path is a path on n3wth.com such as /work, /thinking/night-field, or /docs/r3/quickstart. External URLs are rejected.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['path'],
      properties: {
        path: { type: 'string', minLength: 1, maxLength: 300, description: 'Site path or https://n3wth.com URL. Query strings are ignored.' },
      },
    },
  },
  {
    name: 'get_about',
    description: 'Who Oliver Newth is, what he is focused on now, and the public contact and social links already published on n3wth.com. Returns email, LinkedIn, GitHub, and the support address. No private contact details.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {} },
  },
  {
    name: 'list_installations',
    description: 'List the public light installations on /art with title, year, place, and the published credit line.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 20 },
      },
    },
  },
] as const

type ToolName = (typeof tools)[number]['name']

function json(body: unknown, status: number, extra?: Record<string, string>): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Mcp-Protocol-Version': protocol,
    ...extra,
  })
  return new Response(JSON.stringify(body), { status, headers })
}

function rpcError(id: JsonRpcId, code: number, message: string, status = 200): Response {
  return json({ jsonrpc: '2.0', id, error: { code, message } }, status)
}

function rpcResult(id: JsonRpcId, result: unknown): Response {
  return json({ jsonrpc: '2.0', id, result }, 200)
}

function toolResult(text: string, structuredContent: Record<string, unknown>): CallToolResult {
  return { content: [{ type: 'text', text }], structuredContent }
}

function textList(title: string, lines: string[]): string {
  return [`# ${title}`, '', ...lines].join('\n')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

type Arg<T> = { value: T } | { error: string }

function optionalLimit(args: Record<string, unknown>, key: string, fallback: number, max: number): Arg<number> {
  if (args[key] === undefined) return { value: fallback }
  const value = args[key]
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > max) {
    return { error: `${key} must be an integer from 1 to ${max}` }
  }
  return { value }
}

function optionalString(args: Record<string, unknown>, key: string, max: number): Arg<string | undefined> {
  if (args[key] === undefined) return { value: undefined }
  const value = args[key]
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > max) {
    return { error: `${key} must be a string of 1 to ${max} characters` }
  }
  return { value: value.trim() }
}

function requireString(args: Record<string, unknown>, key: string, max: number): Arg<string> {
  const parsed = optionalString(args, key, max)
  if ('error' in parsed) return parsed
  if (parsed.value === undefined) return { error: `${key} is required` }
  return { value: parsed.value }
}

function unknownKeys(args: Record<string, unknown>, allowed: string[]): string | undefined {
  const extra = Object.keys(args).filter(key => !allowed.includes(key))
  return extra.length ? `Unknown argument: ${extra[0]}` : undefined
}

function searchSite(args: Record<string, unknown>): CallToolResult | string {
  const extra = unknownKeys(args, ['query', 'limit'])
  if (extra) return extra
  const query = requireString(args, 'query', 200)
  if ('error' in query) return query.error
  const limit = optionalLimit(args, 'limit', 8, 20)
  if ('error' in limit) return limit.error
  const hits = searchItems(searchCorpus, query.value, limit.value).map(item => ({
    title: item.title,
    url: absoluteUrl(item.href),
    type: item.group.toLowerCase(),
    snippet: item.subtitle ?? '',
  }))
  const lines = hits.map(hit => `- [${hit.title}](${hit.url}) (${hit.type})${hit.snippet ? `: ${hit.snippet}` : ''}`)
  return toolResult(textList(`Search: ${query.value}`, lines.length ? lines : ['No matches.']), { query: query.value, hits })
}

function listProjects(args: Record<string, unknown>): CallToolResult | string {
  const extra = unknownKeys(args, ['tag', 'limit'])
  if (extra) return extra
  const tag = optionalString(args, 'tag', 80)
  if ('error' in tag) return tag.error
  const limit = optionalLimit(args, 'limit', 20, 20)
  if ('error' in limit) return limit.error
  const projects = projectList(tag.value, limit.value)
  const lines = projects.map(project => `- [${project.name}](${project.url}): ${project.summary}`)
  return toolResult(textList('Projects', lines), { projects })
}

function getProject(args: Record<string, unknown>): CallToolResult | string {
  const extra = unknownKeys(args, ['slug'])
  if (extra) return extra
  const slug = requireString(args, 'slug', 80)
  if ('error' in slug) return slug.error
  const project = projectDocument(slug.value)
  if (!project) return `Unknown project: ${slug.value}`
  return toolResult(project.markdown, project.structured)
}

function listWriting(args: Record<string, unknown>): CallToolResult | string {
  const extra = unknownKeys(args, ['limit'])
  if (extra) return extra
  const limit = optionalLimit(args, 'limit', 20, 50)
  if ('error' in limit) return limit.error
  const writing = writingEntries(limit.value)
  const lines = writing.map(entry => `- [${entry.title}](${entry.url}) (${entry.date}): ${entry.summary}`)
  return toolResult(textList('Writing', lines), { writing })
}

function listNotes(args: Record<string, unknown>): CallToolResult | string {
  const extra = unknownKeys(args, ['tag', 'limit'])
  if (extra) return extra
  const tag = optionalString(args, 'tag', 80)
  if ('error' in tag) return tag.error
  const limit = optionalLimit(args, 'limit', 20, 50)
  if ('error' in limit) return limit.error
  const notes = noteEntries(tag.value, limit.value)
  const lines = notes.map(note => `- [${note.title}](${note.url})${note.date ? ` (${note.date})` : ''}: ${note.summary}`)
  return toolResult(textList(tag.value ? `Notes tagged ${tag.value}` : 'Notes', lines.length ? lines : ['No notes matched.']), { notes })
}

function getPage(args: Record<string, unknown>): CallToolResult | string {
  const extra = unknownKeys(args, ['path'])
  if (extra) return extra
  const path = requireString(args, 'path', 300)
  if ('error' in path) return path.error
  const page = readSitePage(path.value)
  if ('error' in page) return page.error
  return toolResult(page.markdown, {
    path: page.path,
    title: page.title,
    url: page.url,
    markdown: page.markdown,
    ...(page.kind ? { kind: page.kind } : {}),
  })
}

function getAbout(args: Record<string, unknown>): CallToolResult | string {
  const extra = unknownKeys(args, [])
  if (extra) return extra
  const about = aboutDocument()
  return toolResult(about.markdown, about.structured)
}

function listInstallations(args: Record<string, unknown>): CallToolResult | string {
  const extra = unknownKeys(args, ['limit'])
  if (extra) return extra
  const limit = optionalLimit(args, 'limit', 20, 20)
  if ('error' in limit) return limit.error
  const installations = installationEntries(limit.value)
  const lines = installations.map(work => `- ${work.title} (${work.year}, ${work.location}). ${work.summary}`)
  return toolResult(textList('Installations', lines), { installations })
}

const handlers: Record<ToolName, (args: Record<string, unknown>) => CallToolResult | string> = {
  search_site: searchSite,
  list_projects: listProjects,
  get_project: getProject,
  list_writing: listWriting,
  list_notes: listNotes,
  get_page: getPage,
  get_about: getAbout,
  list_installations: listInstallations,
}

function isToolName(name: string): name is ToolName {
  return Object.prototype.hasOwnProperty.call(handlers, name)
}

function callTool(name: string, args: unknown): CallToolResult | string {
  if (!isToolName(name)) return `Unknown tool: ${name}`
  if (args !== undefined && !isRecord(args)) return 'arguments must be an object'
  const result = handlers[name](args ?? {})
  return result
}

function acceptJson(request: Request): boolean {
  const accept = request.headers.get('accept')
  if (!accept) return true
  return accept.split(',').some(part => {
    const type = part.split(';')[0]?.trim().toLowerCase()
    return type === '*/*' || type === 'application/json' || type === 'application/*' || type === 'text/event-stream'
  })
}

export async function handleMcp(request: Request): Promise<Response> {
  if (request.method === 'GET' || request.method === 'HEAD' || request.method === 'DELETE') {
    return new Response(request.method === 'HEAD' ? null : 'Method Not Allowed', {
      status: 405,
      headers: { Allow: 'POST', 'Cache-Control': 'no-store' },
    })
  }
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST', 'Cache-Control': 'no-store' } })
  }
  if (!acceptJson(request)) return rpcError(null, -32600, 'Accept must include application/json', 406)
  const raw = await request.text()
  if (raw.length > 32_768) return rpcError(null, -32600, 'Request is too large', 400)
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return rpcError(null, -32700, 'Parse error', 400)
  }
  if (Array.isArray(body)) return rpcError(null, -32600, 'Batch requests are not supported', 400)
  if (!isRecord(body) || body.jsonrpc !== '2.0' || typeof body.method !== 'string') {
    return rpcError(null, -32600, 'Invalid Request', 400)
  }
  const method = body.method
  const hasId = Object.prototype.hasOwnProperty.call(body, 'id')
  const id = body.id
  const idOk = id === null || typeof id === 'string' || typeof id === 'number'
  if (hasId && !idOk) return rpcError(null, -32600, 'Invalid Request', 400)
  if (method.startsWith('notifications/') || !hasId) {
    if (!method.startsWith('notifications/')) return rpcError(null, -32600, 'Invalid Request', 400)
    return new Response(null, { status: 202, headers: { 'Cache-Control': 'no-store' } })
  }
  const rpcId = id as JsonRpcId
  if (method === 'ping') return rpcResult(rpcId, {})
  if (method === 'initialize') {
    const params = body.params
    if (params !== undefined && !isRecord(params)) return rpcError(rpcId, -32602, 'Invalid params')
    const requested = isRecord(params) ? params.protocolVersion : undefined
    if (requested !== undefined && typeof requested !== 'string') return rpcError(rpcId, -32602, 'Invalid params')
    const protocolVersion = typeof requested === 'string' && supportedProtocols.has(requested) ? requested : protocol
    return rpcResult(rpcId, {
      protocolVersion,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: 'n3wth', version: '0.1.0' },
      instructions: 'Read-only tools for Oliver Newth’s public site, n3wth.com. Search when the page is unknown. These tools do not write, sign in, or read private data.',
    })
  }
  if (method === 'tools/list') {
    const params = body.params
    if (params !== undefined && !isRecord(params)) return rpcError(rpcId, -32602, 'Invalid params')
    if (isRecord(params) && params.cursor !== undefined) return rpcError(rpcId, -32602, 'Unknown cursor')
    const annotations = { readOnlyHint: true, destructiveHint: false, openWorldHint: false }
    return rpcResult(rpcId, { tools: tools.map(tool => ({ ...tool, annotations })) })
  }
  if (method === 'tools/call') {
    const params = body.params
    if (!isRecord(params) || typeof params.name !== 'string') return rpcError(rpcId, -32602, 'Invalid params')
    const outcome = callTool(params.name, params.arguments)
    if (typeof outcome === 'string') return rpcError(rpcId, -32602, outcome)
    return rpcResult(rpcId, outcome)
  }
  return rpcError(rpcId, -32601, `Method not found: ${method}`)
}
