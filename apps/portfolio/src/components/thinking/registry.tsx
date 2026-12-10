import { lazy } from 'react'
import type { ComponentType } from 'react'
import articleMeta from '../../data/article-index.json'

// Astro renders article prose synchronously; browsers load only the selected body.
const serverBodies = import.meta.env.SSR ? import.meta.glob<ComponentType>(['./pieces/*.tsx', './pieces/FieldGuide/FieldGuide.tsx'], { eager: true, import: 'default' }) : {}

/**
 * Registry of rich Thinking pieces. Each owns its own interaction
 * pattern (registered in docs/thinking-pieces-tracker.md), lazy-loaded
 * so a piece using e.g. react-three-fiber doesn't add weight to pieces
 * that don't need it. Each piece renders in full on its own route
 * (/thinking/:slug, src/pages/ThinkingPiece.tsx).
 */

export interface ThinkingPieceMeta {
  id: string
  title: string
  dek: string
  date: string
  /** Which spine this piece's index stop sits on: a belief vs. a build
      story, assigned by what the piece actually is, not registration order. */
  group: 'position' | 'system'
  /** 'note' pieces drop to the compact working-notes list in the index. */
  tier?: 'note'
}

export interface RegisteredPiece {
  meta: ThinkingPieceMeta
  Body: ComponentType
}

const NightField = import.meta.env.SSR ? serverBodies['./pieces/NightField.tsx'] : lazy(() => import('./pieces/NightField'))
const AgentsOrgDesign = import.meta.env.SSR ? serverBodies['./pieces/AgentsOrgDesign.tsx'] : lazy(() => import('./pieces/AgentsOrgDesign'))
const TrustProduction = import.meta.env.SSR ? serverBodies['./pieces/TrustProduction.tsx'] : lazy(() => import('./pieces/TrustProduction'))
const AmbientAi = import.meta.env.SSR ? serverBodies['./pieces/AmbientAi.tsx'] : lazy(() => import('./pieces/AmbientAi'))
const GtdMini = import.meta.env.SSR ? serverBodies['./pieces/GtdMini.tsx'] : lazy(() => import('./pieces/GtdMini'))
const AiDesignSlop = import.meta.env.SSR ? serverBodies['./pieces/AiDesignSlop.tsx'] : lazy(() => import('./pieces/AiDesignSlop'))
const LiveArtifacts = import.meta.env.SSR ? serverBodies['./pieces/LiveArtifacts.tsx'] : lazy(() => import('./pieces/LiveArtifacts'))
const PersonalKnowledgeGraph = import.meta.env.SSR ? serverBodies['./pieces/PersonalKnowledgeGraph.tsx'] : lazy(() => import('./pieces/PersonalKnowledgeGraph'))
const HomeAutomation = import.meta.env.SSR ? serverBodies['./pieces/HomeAutomation.tsx'] : lazy(() => import('./pieces/HomeAutomation'))
const CompoundEngineering = import.meta.env.SSR ? serverBodies['./pieces/CompoundEngineering.tsx'] : lazy(() => import('./pieces/CompoundEngineering'))
const AutonomousAgents = import.meta.env.SSR ? serverBodies['./pieces/AutonomousAgents.tsx'] : lazy(() => import('./pieces/AutonomousAgents'))
const LlmInference = import.meta.env.SSR ? serverBodies['./pieces/LlmInference.tsx'] : lazy(() => import('./pieces/LlmInference'))
const EdgeTypescript = import.meta.env.SSR ? serverBodies['./pieces/EdgeTypescript.tsx'] : lazy(() => import('./pieces/EdgeTypescript'))
const HopFlights = import.meta.env.SSR ? serverBodies['./pieces/HopFlights.tsx'] : lazy(() => import('./pieces/HopFlights'))
const KrootsMap = import.meta.env.SSR ? serverBodies['./pieces/KrootsMap.tsx'] : lazy(() => import('./pieces/KrootsMap'))
const TollFreeMaze = import.meta.env.SSR ? serverBodies['./pieces/TollFreeMaze.tsx'] : lazy(() => import('./pieces/TollFreeMaze'))
const AgentDesks = import.meta.env.SSR ? serverBodies['./pieces/AgentDesks.tsx'] : lazy(() => import('./pieces/AgentDesks'))
const WorkingNotes2026 = import.meta.env.SSR ? serverBodies['./pieces/WorkingNotes2026.tsx'] : lazy(() => import('./pieces/WorkingNotes2026'))
const PdfCharspaceGotcha = import.meta.env.SSR ? serverBodies['./pieces/PdfCharspaceGotcha.tsx'] : lazy(() => import('./pieces/PdfCharspaceGotcha'))
const ThisPage = import.meta.env.SSR ? serverBodies['./pieces/ThisPage.tsx'] : lazy(() => import('./pieces/ThisPage'))
const FieldGuide = import.meta.env.SSR ? serverBodies['./pieces/FieldGuide/FieldGuide.tsx'] : lazy(() => import('./pieces/FieldGuide/FieldGuide'))
const Prototyping = import.meta.env.SSR ? serverBodies['./pieces/Prototyping.tsx'] : lazy(() => import('./pieces/Prototyping'))

const bodies: Record<string, ComponentType> = {
  prototyping: Prototyping,
  'night-field': NightField,
  'agents-org-design': AgentsOrgDesign,
  'trust-production': TrustProduction,
  'ambient-ai': AmbientAi,
  'gtd-mini': GtdMini,
  'ai-design-slop': AiDesignSlop,
  'live-artifacts': LiveArtifacts,
  'personal-knowledge-graph': PersonalKnowledgeGraph,
  'home-automation': HomeAutomation,
  'compound-engineering': CompoundEngineering,
  'autonomous-agents': AutonomousAgents,
  'llm-inference': LlmInference,
  'edge-typescript': EdgeTypescript,
  'hop-flights': HopFlights,
  'kroots-map': KrootsMap,
  'twilio-compliance': TollFreeMaze,
  'agent-desks': AgentDesks,
  '2026-goals': WorkingNotes2026,
  'pdf-charspace': PdfCharspaceGotcha,
  'this-page': ThisPage,
  'field-guide': FieldGuide,
}

export const registeredPieces: RegisteredPiece[] = (articleMeta as ThinkingPieceMeta[]).map(meta => ({
  meta,
  Body: bodies[meta.id],
}))
