# Agent video publishing API

The upload API lives on `video-api.n3wth.com`. New API-managed watch pages use `stream.n3wth.com/v/<slug>`. They use the same Git-owned renderer as the existing catalog. The `/v/*` Worker route keeps the existing video and Agents routes on their current Worker. The watch pages use the existing host's favicon and fonts.

## Upload and publish

1. Send an authenticated `POST /v1/videos` with `slug`, `title`, and `description`. Optional fields are `posterTime`, ordered `chapters` with seconds and titles, a public HTTPS `transcriptUrl`, and an `original` containing the key, filename, width and height for an existing public R2 MP4 under `videos/`.
2. PUT the video bytes directly to the returned `uploadUrl` before it expires. Treat that URL as a credential. A signed Mux webhook moves the record to ready or failed. Check progress with authenticated `GET /v1/videos/<slug>`.
3. Send authenticated `POST /v1/videos/<slug>/publish` to make a ready video and its metadata public. The watch page links to `/v/<slug>/metadata.json`, which includes chapters, transcript URL and original download when provided.

The Worker serves `/openapi.json`. The bearer-authenticated Streamable HTTP endpoint at `/mcp` exposes `create_video_upload`, `get_video_status`, and `publish_video`. A Cloudflare portal can add it as a bearer-authenticated upstream and select the allowed tools. Gate write tools to the intended operators. Keep the service bearer token in secure storage.

## Verify and deploy

Run `node --test scripts/stream/api/api.test.mjs scripts/stream/watch.test.mjs` on Node 24. The tests exercise the HTTP and MCP flows with a real in-memory SQLite database and mocked Mux requests. They also verify raw webhook signatures, draft privacy, duplicate slugs, publication retries and original downloads.

Create a dedicated D1 database with the production Cloudflare credential, replace the zero UUID in the deployment copy of `wrangler.jsonc`, and apply `schema.sql` with `wrangler d1 execute stream-video-api --remote --file=scripts/stream/api/schema.sql --config=scripts/stream/api/wrangler.jsonc`. Deploy the Worker with this config. Set `VIDEO_API_TOKEN`, `MUX_TOKEN_ID`, `MUX_TOKEN_SECRET` and `MUX_WEBHOOK_SECRET` as Worker secrets. Configure the Mux webhook at `https://video-api.n3wth.com/webhooks/mux` and store the signing secret when creating it. This is a webhook HMAC secret and uses a different key from Mux signed playback.

For previews, generate a separate Wrangler config with a distinct Worker name and D1 database, remove the production routes, and keep write credentials scoped to preview data. Verify the public health and OpenAPI routes, that anonymous writes fail, and one authenticated upload through a verified Mux callback and publication before moving production traffic. Verify `/n3wth` and `/agents-team-demo` on the existing Worker after adding the `/v/*` route.
