/* Each piece of writing grows its own plant: a bundle of fine strands that
   forks until every strand ends alone. The slug seeds the shape, so a piece
   keeps its plant, and the growth stage sets how far it has grown. */
export type SpecimenStage = 'seedling' | 'budding' | 'evergreen'

export interface Specimen {
  width: number
  height: number
  strands: { d: string; tone: 'base' | 'green' | 'gold' }[]
}

const SIZE = { seedling: { strands: 10, depth: 4, trunk: 150 }, budding: { strands: 20, depth: 6, trunk: 165 }, evergreen: { strands: 34, depth: 7, trunk: 180 } }
const STEPS = 5, GAP = 2.4

function random(seed: string) {
  let h = 2166136261
  for (const char of seed) h = Math.imul(h ^ char.charCodeAt(0), 16777619)
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Route = [number, number][]
const tone = (index: number) => (index % 9 === 4 ? 'gold' : index % 6 === 1 ? 'green' : 'base') as 'base' | 'green' | 'gold'

/* With a time, every branch leans with a slow shared gust and its own flutter.
   Each fork inherits its parent's lean, so the tips travel further than the trunk. */
function trace(seed: string, stage: SpecimenStage, time?: number) {
  const { strands: count, depth: maxDepth, trunk } = SIZE[stage]
  const next = random(seed)
  const between = (low: number, high: number) => low + next() * (high - low)
  const routes: Route[] = Array.from({ length: count }, () => [])
  const reach = Array.from({ length: count }, () => between(.62, 1))
  const gust = time === undefined ? 0 : .024 * Math.sin(time * .35) + .013 * Math.sin(time * .83 + 1.3)

  function grow(x: number, y: number, from: number, to: number, length: number, lo: number, hi: number, depth: number) {
    const centre = (lo + hi - 1) / 2
    const leaf = hi - lo < 2 || depth >= maxDepth
    const phase = next()
    if (time !== undefined) to += gust + .022 * (.3 + depth * .22) * Math.sin(time * (.55 + phase * .8) + phase * 6.283)
    const hook = leaf ? between(.9, 1.5) : 0
    if (leaf) length *= 1.45
    let heading = from
    for (let step = 0; step <= STEPS; step++) {
      const t = step / STEPS
      heading = from + (to - from) * t * t * (3 - 2 * t) - to * hook * t * t * t
      if (step > 0) {
        x += Math.sin(heading) * length / STEPS
        y -= Math.cos(heading) * length / STEPS
      }
      for (let strand = lo; strand < hi; strand++) {
        if (leaf && t > reach[strand]) continue
        const offset = (strand - centre) * GAP * (leaf ? 1 + t * 5 : 1)
        routes[strand].push([x + Math.cos(heading) * offset, y + Math.sin(heading) * offset])
      }
    }
    if (leaf) return
    const split = Math.min(hi - 1, Math.max(lo + 1, lo + Math.round((hi - lo) * between(.36, .64))))
    for (const [a, b, side] of [[lo, split, -1], [split, hi, 1]] as const) {
      const shift = ((a + b - 1) / 2 - centre) * GAP
      const lean = (heading + side * between(.34, .68)) * .86
      grow(x + Math.cos(heading) * shift, y + Math.sin(heading) * shift, heading, lean, length * between(.66, .82), a, b, depth + 1)
    }
  }

  grow(0, 0, 0, between(-.14, .14), trunk, 0, count, 0)
  return routes
}

function frame(routes: Route[]) {
  const xs = routes.flat().map(([x]) => x), ys = routes.flat().map(([, y]) => y)
  const left = Math.min(...xs) - 6, top = Math.min(...ys) - 6
  return { left, top, width: Math.round(Math.max(...xs) - left + 6), height: Math.round(-top) }
}

function draw(routes: Route[], left: number, top: number) {
  const point = (x: number, y: number) => `${(x - left).toFixed(1)} ${(y - top).toFixed(1)}`
  return routes.map(route => {
    let d = `M${point(...route[0])}`
    for (let i = 1; i < route.length - 1; i++) {
      const [x, y] = route[i], [nextX, nextY] = route[i + 1]
      d += `Q${point(x, y)} ${point((x + nextX) / 2, (y + nextY) / 2)}`
    }
    return `${d}L${point(...route.at(-1)!)}`
  })
}

export function growSpecimen(seed: string, stage: SpecimenStage = 'budding'): Specimen {
  const routes = trace(seed, stage)
  const { left, top, width, height } = frame(routes)
  return { width, height, strands: draw(routes, left, top).map((d, index) => ({ d, tone: tone(index) })) }
}

/* The moving plant keeps the still plant's frame, so it sways in place. */
export function swaySpecimen(seed: string, stage: SpecimenStage) {
  const { left, top } = frame(trace(seed, stage))
  return (time: number) => draw(trace(seed, stage, time), left, top)
}
