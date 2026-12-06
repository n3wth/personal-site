# Personal sites workspace

Before UI changes, read [DESIGN.md](DESIGN.md) and [STYLE.md](STYLE.md). They define the shared design and implementation rules across all apps. Update these documents when an accepted pattern changes; do not maintain competing app-specific versions.

Use Node 24 and npm 11.19.1, then run npm ci at the repository root. npm 10 has a peer-resolution failure on this workspace. The root package-lock.json is the only application/library lockfile. Use feature branches.

- apps/portfolio: n3wth.com and /docs. Astro builds pages, Starlight owns docs, React islands retain interactions. Read its AGENTS.md before editing.
- apps/ui: local redirect fixture for the retired UI site; production uses Cloudflare zone rules.
- apps/skills: static legacy download compatibility only, not an npm workspace. Do not restore the retired app.
- apps/garden: production redirect Worker. Read its AGENTS.md before editing.
- apps/r3: local redirect fixture and independent search service. Read its AGENTS.md before editing. Production site redirects use Cloudflare zone rules.
- packages/ui: public @n3wth/ui library. Read its AGENTS.md before editing.
- packages/site-config: canonical public origins, with no framework dependency or secrets.

Applications may import shared packages. Packages must not import applications. Preserve UI package exports; releases from 2.0.0 publish from the monorepo through publish-ui.yml on a `ui-v*` tag. See docs/workspace/npm-release.md.

All site foundations come from `@n3wth/ui/site` and `@n3wth/ui/site.css`. Apps declare `"@n3wth/ui": "*"` so npm resolves the workspace, not a nested registry copy. Use `npm run site:new -- idea-name "Idea name"` for new sites; read `docs/workspace/design-system.md`. Keep themes and typography in the shared package rather than copying them into applications.

Sites must import native controls through `@n3wth/ui/primitives` and Tailwind tokens through `@n3wth/ui/tailwind-theme.css`. Only packages/ui may depend on or import Astryx. Keep dependency upgrades and runtime integration in UI; do not add application JSX-runtime shims. `check:design` enforces the import/dependency boundary.

One exception, by the owner's decision: the portfolio's main page content may use shadcn/ui Pro blocks unmodified. They live in `apps/portfolio/src/components/blocks`, with the stock shadcn components they import in `apps/portfolio/src/components/ui` and the `cn` helper in `src/lib/utils.ts`. `blocks/theme.css` maps shadcn theme tokens to the site palette; change the look there, never in a block's markup. Site chrome, forms and everything outside those blocks still use `@n3wth/ui`.

Commands: npm run dev, npm run dev:ui, npm run build, npm run build:portfolio and npm run check. Root and app-targeted builds use scripts/workspace/build.mjs so shared packages build before consumers and only once per run. CI uses scripts/workspace/affected.mjs to check changed workspaces and their consumers in dependency order. Build packages before their apps. Run browser checks when changing routes, layout or packaging.

For shared changes, identify affected consumers and verify them at mobile and desktop widths. Check both themes where supported, initial theme paint, scroll reset on page navigation, anchor links, browser Back, code overflow and footer consistency. Preserve useful product actions; remove redundant navigation only where appropriate. Keep public metadata and sitemaps correct. Never report production complete from a local build alone.

The approved architecture consolidates portfolio and docs under Astro and Starlight. Preserve useful public routes, redirects, metadata, assets and retained API behavior. Skills product features are retired. The original feature/contact-form checkout contains unfinished work and must not be reset.

Deployment cutover and rollback are separate from source preparation. See docs/workspace/architecture.md and the Linear Personal sites workspace project. Keep existing projects and domains and verify previews before any production root changes.

## Deployment policy

Cloudflare builds use `npm run build:cloudflare`, with optional repeated
`--workspace @n3wth/<app>` arguments. This reuses the dependency-aware build
script. Active apps' `wrangler.jsonc` files target production; local redirect
fixtures do not. Preview configs use isolated identities and bindings. See the deployment runbook before deploying.

The content site and legacy redirects use Cloudflare. Vercel is retired: there is no `vercel.json` in any app and the site generator creates none. The six Vercel projects stay disconnected from GitHub so pushes and pull requests do not create Vercel deployments or status checks. Their domains and deployment history are kept for reference only, with no path back without redoing the integration from scratch; do not reconnect Git as part of normal work.

Keep GitHub CI and Cloudflare workflows enabled and wait for passing checks before merging. The current branch ruleset does not require CI or pull requests. Verify the target environment, successful deployment, and live behavior before reporting a release complete. Follow [the deployment runbook](docs/workspace/deployment.md), including its rollback guidance.
