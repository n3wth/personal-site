import { Fragment, type ReactNode } from 'react'
import { Blockquote } from '@n3wth/ui/primitives'
import { CodeBlock, CommandBox } from '@n3wth/ui'
import { Beat } from '../kit/Beat'
import { FlowDiagram } from '../kit/FlowDiagram'
import type { FlowEdge, FlowNode } from '../kit/FlowDiagram'

const STAGES = [
  { n: '01', label: 'Why' },
  { n: '02', label: 'Loop' },
  { n: '03', label: 'Stack' },
  { n: '04', label: 'Start' },
  { n: '05', label: 'Template' },
  { n: '06', label: 'Agents' },
  { n: '07', label: 'Taste' },
  { n: '08', label: 'Real' },
]

const LOOP_NODES: FlowNode[] = [
  { id: 'idea', label: 'Idea', x: 60, y: 120 },
  { id: 'brief', label: 'One-paragraph brief', x: 280, y: 120 },
  { id: 'build', label: 'Build on a branch', x: 520, y: 120 },
  { id: 'preview', label: 'Preview URL', x: 740, y: 120, active: true },
  { id: 'look', label: 'Phone + desktop', x: 960, y: 120 },
  { id: 'merge', label: 'Merge and iterate', x: 1180, y: 120 },
]

const LOOP_EDGES: FlowEdge[] = [
  { from: 'idea', to: 'brief' },
  { from: 'brief', to: 'build' },
  { from: 'build', to: 'preview' },
  { from: 'preview', to: 'look' },
  { from: 'look', to: 'merge' },
]

type StackRow = {
  tool: ReactNode
  does: ReactNode
  why: ReactNode
  free?: string
}

function Code({ children, soft = false }: { children: string; soft?: boolean }) {
  if (!soft) {
    return <code className="piece-code">{children}</code>
  }

  const parts = children.split(/([./\-@<>])/g)
  return (
    <code className="piece-code piece-code--path">
      {parts.map((part, index) =>
        part === '' ? null : /^[./\-@<>]$/.test(part) ? (
          <Fragment key={`${part}-${index}`}>
            {part}
            <wbr />
          </Fragment>
        ) : (
          <Fragment key={`${part}-${index}`}>{part}</Fragment>
        ),
      )}
    </code>
  )
}

const STACK: StackRow[] = [
  {
    tool: (
      <>
        Next.js 16.5 + React 19.3
      </>
    ),
    does: 'App Router pages, TypeScript, and a fast local dev server.',
    why: (
      <>
        One framework from blank folder to production. My prototypes repo pins{' '}
        <Code>next@16.5.0</Code> and <Code>react@19.3.1</Code>.
      </>
    ),
    free: 'Open source',
  },
  {
    tool: 'Vercel',
    does: 'Git push deploys. Every PR gets its own preview URL.',
    why: 'You look at a real link on your phone instead of a localhost screenshot. Hobby tier is free for personal projects.',
    free: 'Hobby free',
  },
  {
    tool: 'GitHub + draft PRs',
    does: 'Branches, review, and a place for agents to open work without merging.',
    why: 'Draft means look, do not ship. Free for public repos and private personal work on the free plan.',
    free: 'Free tier',
  },
  {
    tool: (
      <>
        Tailwind CSS v4 + shadcn/ui
      </>
    ),
    does: 'Utility styles and copy-paste components with CSS variables.',
    why: (
      <>
        My prototypes use Tailwind 4.3.3, style <Code>radix-nova</Code>, and tokens matched to
        n3wth.com. Free. Pro registries are optional.
      </>
    ),
    free: 'Core free',
  },
  {
    tool: 'Cloudflare DNS (+ R2)',
    does: 'Point a subdomain at Vercel. Optional object storage for assets.',
    why: (
      <>
        I keep DNS on Cloudflare. Brand marks on this site live at <Code soft>r2.n3wth.com</Code>.
        Free DNS. R2 has a free tier.
      </>
    ),
    free: 'Free tiers',
  },
  {
    tool: 'Coding agents (draft PRs)',
    does: 'Turn a short brief into a branch with screenshots and a short demo video.',
    why: 'I review on the preview URL. Agents open drafts only. I merge.',
    free: 'Depends on tool',
  },
  {
    tool: 'Registry file + one route',
    does: (
      <>
        <Code soft>lib/prototypes.ts</Code> lists each prototype.{' '}
        <Code soft>app/prototypes/&lt;slug&gt;/</Code> holds the page.
      </>
    ),
    why: 'Adding one takes two edits. You do not need a new app. Easy to delete too.',
  },
  {
    tool: 'WorkOS AuthKit',
    does: 'Sign-in when a demo needs a real user session.',
    why: (
      <>
        My prototypes repo uses <Code soft>@workos-inc/authkit-nextjs</Code>. Skip it until you need
        auth. Free developer tier available.
      </>
    ),
    free: 'Dev free',
  },
]

const PAGE_SKELETON = `import type { Metadata } from "next"

import { RecipeBox } from "./recipe-box"

export const metadata: Metadata = {
  title: "Recipe Box · Prototypes",
}

export default function RecipeBoxPrototype() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-6 py-8">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Recipe Box
      </h1>
      <RecipeBox />
    </div>
  )
}`

const REGISTRY_ENTRY = `{
  slug: "recipe-box",
  title: "Recipe Box",
  description: "Save recipes and plan the week's cooking.",
  status: "exploring",
  updated: "2026-12-10",
  tags: ["cooking"],
},`

const BRIEF_EXAMPLE = `Goal: a trip board that shows flights, hotels, and gaps on one page.

Build it as a Next.js prototype under app/prototypes/trip-board/.
Reuse existing shadcn/ui components. Use real city names and dates. Skip placeholder text.

Done means:
- Registry entry in lib/prototypes.ts
- Desktop light, desktop dark, and 390px mobile screenshots
- A short demo video of adding a stop and seeing a conflict
- Draft PR only. Do not merge.`

function StackTable() {
  return (
    <div className="w-full max-w-4xl overflow-x-auto">
      <table className="piece-stack-table">
        <thead>
          <tr style={{ color: 'var(--piece-muted, var(--ink-dim))' }}>
            <th style={{ fontWeight: 600 }}>Tool</th>
            <th style={{ fontWeight: 600 }}>What it does</th>
            <th style={{ fontWeight: 600 }}>Why I pick it</th>
          </tr>
        </thead>
        <tbody>
          {STACK.map((row, index) => (
            <tr key={index} style={{ borderTop: '1px solid var(--piece-rule, var(--rail))' }}>
              <td>
                <div style={{ color: 'var(--piece-ink, var(--ink))', fontWeight: 600 }}>{row.tool}</div>
                {row.free && (
                  <div className="mt-1 text-xs" style={{ color: 'var(--piece-muted, var(--ink-dim))' }}>
                    {row.free}
                  </div>
                )}
              </td>
              <td style={{ color: 'var(--piece-muted, var(--ink-dim))' }}>{row.does}</td>
              <td style={{ color: 'var(--piece-muted, var(--ink-dim))' }}>{row.why}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function StepCommands({
  steps,
}: {
  steps: Array<{
    title: string
    command?: string
    commands?: string[]
    after: string
    note?: ReactNode
    shell?: boolean
  }>
}) {
  return (
    <ol className="piece-steps">
      {steps.map((step, index) => {
        const commands = step.commands ?? (step.command ? [step.command] : [])
        return (
          <li key={step.title} className="piece-step">
            <h3 className="font-sans text-base" style={{ color: 'var(--piece-ink, var(--ink))', fontWeight: 600 }}>
              <span className="mr-2 tabular-nums" style={{ color: 'var(--piece-muted, var(--ink-dim))', fontWeight: 400 }}>
                {String(index + 1).padStart(2, '0')}
              </span>
              {step.title}
            </h3>
            {step.note && (
              <p className="max-w-[62ch] text-sm leading-relaxed" style={{ color: 'var(--piece-muted, var(--ink-dim))' }}>
                {step.note}
              </p>
            )}
            <div className="piece-step-commands">
              {commands.map((command) =>
                step.shell === false ? (
                  <CodeBlock key={command} code={command} language="text" size="sm" isWrapped showCopyButton />
                ) : (
                  <CommandBox key={command} command={command} isWrapped />
                ),
              )}
            </div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--piece-muted, var(--ink-dim))' }}>
              You should see: {step.after}
            </p>
          </li>
        )
      })}
    </ol>
  )
}

export default function Prototyping() {
  return (
    <div className="thinking-prototyping">
      <p className="max-w-[62ch] text-base leading-relaxed md:text-lg" style={{ color: 'var(--piece-muted, var(--ink-dim))' }}>
        A working link beats a doc. It beats a Figma file that nobody can click. On day one I want a
        public URL I can open on my phone and send to a friend.
      </p>

      <Beat
        stage={STAGES[0]}
        prose={
          <>
            Most ideas die in slides. A prototype that runs at a real URL dies less often, because
            you can poke it. Gaps show up. Taste shows up. You stop arguing about what it might feel
            like and start fixing what it actually does. Live examples stay at{' '}
            <a className="link-underline" href="https://prototypes.n3wth.com">
              prototypes.n3wth.com
            </a>
            .
          </>
        }
      />

      <Beat
        stage={STAGES[1]}
        prose={
          <>
            The loop is short on purpose. One idea. One paragraph that says what done looks like.
            Someone builds it on a branch (me or an agent). Vercel gives a preview URL. I look at it
            on desktop and at 390px. If it holds up, I merge and start the next pass.
          </>
        }
      >
        <div className="h-64 w-full max-w-5xl sm:h-72">
          <FlowDiagram nodes={LOOP_NODES} edges={LOOP_EDGES} width={1240} height={220} />
        </div>
        <ol
          className="mt-6 max-w-[62ch] list-decimal space-y-2 pl-5 text-base leading-relaxed"
          style={{ color: 'var(--piece-muted, var(--ink-dim))' }}
        >
          <li>Write the idea in one sentence.</li>
          <li>Expand it into a brief: goal, real components, screenshots, draft PR.</li>
          <li>Build on a branch. Never on main.</li>
          <li>Open the preview URL on phone and desktop, light and dark.</li>
          <li>Merge when the preview is good enough to react to. Iterate from there.</li>
        </ol>
      </Beat>

      <Beat
        stage={STAGES[2]}
        prose={
          <>
            This is the stack behind my prototypes repo (same code that powers{' '}
            <a className="link-underline" href="https://prototypes.n3wth.com">
              prototypes.n3wth.com
            </a>
            ). Versions below come from that repo package.json and components.json, not from memory.
          </>
        }
      >
        <StackTable />
      </Beat>

      <Beat
        stage={STAGES[3]}
        prose={
          <>
            From a blank machine to a live URL. Accounts you will need along the way: GitHub, Vercel,
            and Cloudflare if you want a custom subdomain. WorkOS only when you add sign-in later.
            My prototypes repo uses npm (there is a <Code>package-lock.json</Code>). pnpm works too if
            you pass <Code>--use-pnpm</Code> to create-next-app. Prefer a known-good template? Start
            from a checkout of that repo and trim. For a first app, create-next-app is lighter.
          </>
        }
      >
        <StepCommands
          steps={[
            {
              title: 'Install Node (LTS)',
              command: 'node -v',
              after:
                'a version string such as v24.x. If the command fails, install Node from nodejs.org, then reopen the terminal.',
              note: 'Node 20 or newer is fine. I run current LTS on new machines.',
            },
            {
              title: 'Optional: enable pnpm via Corepack',
              commands: ['corepack enable', 'corepack prepare pnpm@latest --activate', 'pnpm -v'],
              after:
                'a pnpm version from the last command. Skip this block if you prefer npm, which is what the prototypes repo uses.',
            },
            {
              title: 'Create the Next.js app',
              command: 'npx create-next-app@latest my-prototypes --yes',
              after:
                'a my-prototypes folder with TypeScript, Tailwind, ESLint, App Router, and AGENTS.md (current create-next-app defaults). Then cd my-prototypes.',
              note: (
                <>
                  Needs network.{' '}
                  <a className="link-underline" href="https://nextjs.org/docs/app/api-reference/cli/create-next-app">
                    create-next-app docs
                  </a>
                  : <Code>--yes</Code> skips prompts and uses recommended defaults. Add{' '}
                  <Code>--use-pnpm</Code> if you enabled pnpm above.
                </>
              ),
            },
            {
              title: 'Enter the project',
              command: 'cd my-prototypes',
              after: 'your prompt sitting inside the new folder.',
            },
            {
              title: 'Initialize shadcn/ui',
              command: 'npx shadcn@latest init',
              after:
                'a components.json file and CSS variables. Answer the prompts (base style, colors). My prototypes repo uses style radix-nova and baseColor neutral.',
              note: 'Needs network. Free. Pro registries are optional and need license keys in env vars, never in the repo.',
            },
            {
              title: 'Create the GitHub repo from this folder',
              command: 'gh repo create my-prototypes --private --source=. --remote=origin --push',
              after:
                'a new GitHub repo and origin set. Needs a GitHub account and gh auth login if you have not signed in.',
              note: (
                <>
                  Install GitHub CLI from cli.github.com if <Code>gh</Code> is missing. Use{' '}
                  <Code>--public</Code> if you want it open.
                </>
              ),
            },
            {
              title: 'Link and deploy on Vercel',
              command: 'npx vercel',
              after:
                'login or signup prompts, a linked project, and a deployment URL on stdout. Needs a Vercel account.',
              note: (
                <>
                  Per{' '}
                  <a className="link-underline" href="https://vercel.com/docs/cli/deploying-from-cli">
                    Vercel CLI deploy docs
                  </a>
                  , the first deploy of a new project is production. Later runs without{' '}
                  <Code>--prod</Code> create previews.
                </>
              ),
            },
            {
              title: 'Promote a production deploy when you mean it',
              command: 'npx vercel --prod',
              after:
                'a production deployment URL. After you connect GitHub in the Vercel project, every push and PR also gets a preview automatically.',
            },
            {
              title: 'Log in to Cloudflare (DNS and optional R2)',
              command: 'npx wrangler login',
              after: 'a browser auth window, then a success message in the terminal. Needs a Cloudflare account.',
              note: 'Use this for DNS on a domain you already have at Cloudflare. Brand assets on n3wth.com are also served from R2.',
            },
            {
              title: 'Point a subdomain at Vercel (DNS-only)',
              command: 'prototypes  CNAME  cname.vercel-dns.com',
              after:
                'the CNAME saved in Cloudflare as DNS only (grey cloud). Then add that hostname under Vercel project Domains.',
              note: 'Paste these values into Cloudflare DNS. This is a DNS record. Do not run it in a shell. Replace the name for your subdomain. Apex domains use an A record instead. Keep DNS only so Vercel can issue certificates cleanly.',
              shell: false,
            },
            {
              title: 'Optional: create an R2 bucket for assets',
              command: 'npx wrangler r2 bucket create my-prototype-assets',
              after: 'a created bucket confirmation. Free tier available. Skip until you need durable object storage.',
              note: (
                <>
                  Matches{' '}
                  <a className="link-underline" href="https://developers.cloudflare.com/r2/buckets/create-buckets/">
                    Cloudflare R2 create-buckets docs
                  </a>{' '}
                  (<Code soft>wrangler r2 bucket create</Code>).
                </>
              ),
            },
          ]}
        />
      </Beat>

      <Beat
        stage={STAGES[4]}
        prose={
          <>
            In the prototypes repo, a prototype is one folder plus one registry row. That is the whole
            pattern. Home page reads <Code soft>lib/prototypes.ts</Code>. Routes live under{' '}
            <Code soft>app/prototypes/recipe-box/</Code> for the example below.
          </>
        }
      >
        <div className="grid max-w-4xl gap-6">
          <div>
            <p className="mb-2 text-sm" style={{ color: 'var(--piece-muted, var(--ink-dim))' }}>
              <Code soft>app/prototypes/recipe-box/page.tsx</Code>
            </p>
            <CodeBlock code={PAGE_SKELETON} language="tsx" size="sm" isWrapped showCopyButton />
          </div>
          <div>
            <p className="mb-2 text-sm" style={{ color: 'var(--piece-muted, var(--ink-dim))' }}>
              Prepend this object in <Code soft>lib/prototypes.ts</Code> (newest first)
            </p>
            <CodeBlock code={REGISTRY_ENTRY} language="ts" size="sm" isWrapped showCopyButton />
          </div>
        </div>
        <p
          className="mt-6 max-w-[62ch] text-base leading-relaxed"
          style={{ color: 'var(--piece-muted, var(--ink-dim))' }}
        >
          Put interactive UI in a sibling client component. Keep secrets out of both files. If you
          need an API key, call it from a route handler and read <Code>process.env</Code>.
        </p>
      </Beat>

      <Beat
        stage={STAGES[5]}
        prose={
          <>
            Agents are fast when the brief is boringly specific. I write the goal, name the real
            components to reuse, define done, and ask for screenshots at desktop light, desktop dark,
            and 390px mobile. Always a draft PR. I merge.
          </>
        }
      >
        <div className="max-w-3xl">
          <p className="mb-2 text-sm" style={{ color: 'var(--piece-muted, var(--ink-dim))' }}>
            Example brief
          </p>
          <CodeBlock code={BRIEF_EXAMPLE} language="markdown" size="sm" isWrapped showCopyButton />
        </div>
      </Beat>

      <Beat
        stage={STAGES[6]}
        prose={
          <>
            Taste rules that keep prototypes from turning into slop. Use real content. Skip filler.
            One idea per screen. Design mobile from the start. Motion belongs on state changes the
            user caused. Font weight 600 or under. Hierarchy from size. No entry animations. No
            sparkle icons. No letterspaced uppercase labels of your own invention.
          </>
        }
      />

      <Beat
        stage={STAGES[7]}
        prose={
          <>
            When the demo needs a real person, add WorkOS AuthKit. The prototypes repo already wires{' '}
            <Code soft>@workos-inc/authkit-nextjs</Code> and keeps <Code>WORKOS_CLIENT_ID</Code>,{' '}
            <Code>WORKOS_API_KEY</Code>, <Code>WORKOS_COOKIE_PASSWORD</Code>, and{' '}
            <Code soft>NEXT_PUBLIC_WORKOS_REDIRECT_URI</Code> in env vars. Connect real data the same
            way: server routes, env vars in Vercel, never committed keys. If a key is missing, show a
            clear offline path instead of crashing.
          </>
        }
      />

      <Blockquote className="mt-4 max-w-[48ch]">Ship the link. Then argue with something you can click.</Blockquote>

      <p
        className="mt-10 max-w-[62ch] text-base leading-relaxed"
        style={{ color: 'var(--piece-muted, var(--ink-dim))' }}
      >
        Live gallery:{' '}
        <a className="link-underline" href="https://prototypes.n3wth.com">
          https://prototypes.n3wth.com
        </a>
        .
      </p>
    </div>
  )
}
