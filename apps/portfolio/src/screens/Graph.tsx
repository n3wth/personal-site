import { useEffect, useState } from 'react'
import { MemoryGraph, graphPageToDocuments, type GraphApiDocument, type GraphPage, type GraphThemeColors } from '@supermemory/memory-graph'
import { Minus, Plus } from 'lucide-react'
import { GlassButton } from '../components/liquid-glass/glass-button'
import { GlassLayer } from '../components/liquid-glass/glass-layer'
import { withTheme } from '../components/withTheme'
import './graph.css'

// scripts/memory-graph.mjs writes this file. Each page node also carries the path it came from.
const snapshot = '/memory-graph.json'

interface Graph {
  documents: GraphApiDocument[]
  paths: Map<string, string>
  colors: Partial<GraphThemeColors>
}

// The graph draws on canvas and needs plain hex colours. Theme tokens are light-dark() values,
// so each one is resolved through a probe element.
function themeColors(): Partial<GraphThemeColors> {
  const probe = document.body.appendChild(document.createElement('span'))
  const hex = (token: string) => {
    probe.style.color = `var(--color-${token})`
    const channels = getComputedStyle(probe).color.match(/[\d.]+/g) ?? []
    return `#${channels.slice(0, 3).map(value => Math.round(Number(value)).toString(16).padStart(2, '0')).join('')}`
  }
  const body = hex('background-body')
  const surface = hex('background-surface')
  const raised = hex('background-muted')
  const ink = hex('text-primary')
  const supporting = hex('text-secondary')
  const faint = hex('text-disabled')
  const colors: Partial<GraphThemeColors> = {
    bg: body,
    dotColor: 'transparent',
    docFill: raised,
    docStroke: faint,
    docInnerFill: surface,
    memFill: surface,
    memFillHover: raised,
    memStrokeDefault: supporting,
    accent: ink,
    textPrimary: ink,
    textSecondary: supporting,
    textMuted: supporting,
    edgeDocument: faint,
    edgeDerives: hex('success'),
    // Revised facts carry this colour as a ring. Gold reads as a change; the error colour would not.
    edgeUpdates: hex('warning'),
    edgeExtends: supporting,
    // The snapshot holds current facts only, so the status borders match the default.
    memBorderForgotten: supporting,
    memBorderExpiring: supporting,
    memBorderRecent: supporting,
    glowColor: 'transparent',
    iconColor: supporting,
    popoverBg: raised,
    popoverBorder: faint,
    popoverTextPrimary: ink,
    popoverTextSecondary: supporting,
    popoverTextMuted: supporting,
    controlBg: raised,
    controlBorder: faint,
  }
  probe.remove()
  return colors
}

function SiteGraph() {
  const [graph, setGraph] = useState<Graph>()
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    fetch(snapshot)
      .then(response => {
        if (!response.ok) throw new Error(`The graph did not load (${response.status}).`)
        return response.json() as Promise<GraphPage>
      })
      .then(page => setGraph({
        documents: graphPageToDocuments(page),
        paths: new Map(page.nodes.flatMap(node => 'path' in node && typeof node.path === 'string' ? [[node.id, node.path]] : [])),
        colors: themeColors(),
      }))
      .catch(setError)
  }, [])

  // The library's own controls are hidden. These buttons send the keys it listens for.
  const press = (key: string) => () => window.dispatchEvent(new KeyboardEvent('keydown', { key }))

  return (
    <section className="site-graph-stage" aria-labelledby="site-graph-title">
      <div className="site-graph-canvas">
        {(graph || error) && (
          <MemoryGraph
            documents={graph?.documents}
            colors={graph?.colors}
            error={error}
            variant="console"
            labels={{ documentGroup: 'Pages', documentTypeFallback: 'page', viewDocument: 'Open page', goToDocument: 'Go to page', nextDocument: 'Next page', previousDocument: 'Previous page' }}
            openDocumentOnEnter
            onOpenDocument={id => {
              const path = graph?.paths.get(id)
              if (path) window.location.assign(path)
            }}
          />
        )}
      </div>
      <div className="site-graph-overlay">
        <div className="site-graph-intro" data-glass-host="">
          <GlassLayer material="clear" tint={0.3} blur={10} swell={false}
            optics={{ rimShine: 0, rim: 0, inner: 0, bendMode: 'bezel', cursorLight: false }} />
          <h1 id="site-graph-title">Site graph</h1>
          <p>A map of pages on this site and the facts each one states. Select a page to open it.</p>
        </div>
        <div className="site-graph-controls">
          <GlassButton material="tinted" pull={false} onClick={press('z')}>Fit</GlassButton>
          <GlassButton material="tinted" pull={false} aria-label="Zoom out" onClick={press('-')} icon={<Minus aria-hidden="true" />} />
          <GlassButton material="tinted" pull={false} aria-label="Zoom in" onClick={press('+')} icon={<Plus aria-hidden="true" />} />
        </div>
      </div>
    </section>
  )
}

export default withTheme(SiteGraph)
