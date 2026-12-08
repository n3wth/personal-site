const slug = { type: 'string', description: 'Lowercase URL slug, such as after-yang' }
const slugOnly = { type: 'object', properties: { slug }, required: ['slug'], additionalProperties: false }
const uploadInput = {
  type: 'object',
  required: ['slug', 'title', 'description'],
  additionalProperties: false,
  properties: {
    slug, title: { type: 'string' }, description: { type: 'string' },
    posterTime: { type: 'number', minimum: 0 },
    transcriptUrl: { type: 'string', format: 'uri' },
    original: {
      type: 'object', required: ['key', 'filename', 'width', 'height'], additionalProperties: false,
      properties: { key: { type: 'string' }, filename: { type: 'string' }, width: { type: 'integer' }, height: { type: 'integer' } },
    },
    chapters: {
      type: 'array', items: {
        type: 'object', properties: { seconds: { type: 'number', minimum: 0 }, title: { type: 'string' } },
        required: ['seconds', 'title'], additionalProperties: false,
      },
    },
  },
}

const tools = [
  {
    name: 'create_video_upload',
    description: 'Reserve a draft and return a short-lived URL for uploading video bytes directly to Mux with PUT.',
    inputSchema: uploadInput,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: 'get_video_status',
    description: 'Check whether a draft is awaiting upload, processing, ready, published or failed.',
    inputSchema: slugOnly,
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'publish_video',
    description: 'Make the ready video and its metadata public on stream.n3wth.com. Call only when the user requests publication.',
    inputSchema: slugOnly,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  },
]

const response = (id, result) => Response.json({ jsonrpc: '2.0', id, result })
const error = (id, code, message) => Response.json({ jsonrpc: '2.0', id, error: { code, message } })

export async function mcpResponse(message, handlers) {
  if (!message || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    return error(null, -32600, 'Invalid Request')
  }
  const { id, method, params = {} } = message
  if (id === undefined) return new Response(null, { status: 202 })
  if (method === 'initialize') {
    const supported = ['2025-11-25', '2025-06-18', '2025-03-26']
    return response(id, {
      protocolVersion: supported.includes(params.protocolVersion) ? params.protocolVersion : supported[0],
      capabilities: { tools: {} },
      serverInfo: { name: 'n3wth-video', version: '0.1.0' },
    })
  }
  if (method === 'ping') return response(id, {})
  if (method === 'tools/list') return response(id, { tools })
  if (method !== 'tools/call') return error(id, -32601, 'Method not found')
  if (!params || !Object.hasOwn(handlers, params.name)) return error(id, -32602, 'Unknown tool')
  try {
    const result = await handlers[params.name](params.arguments ?? {})
    return response(id, { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result })
  } catch (failure) {
    const message = failure.status ? failure.message : 'Video operation failed'
    return response(id, { isError: true, content: [{ type: 'text', text: message }] })
  }
}
