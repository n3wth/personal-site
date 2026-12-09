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

export function growSpecimen(seed: string, stage: SpecimenStage = 'budding'): Specimen {
  const { strands: count, depth: maxDepth, trunk } = SIZE[stage]
  const next = random(seed)
  const between = (low: number, high: number) => low + next() * (high - low)
  const routes: [number, number][][] = Array.from({ length: count }, () => [])
  const reach = Array.from({ length: count }, () => between(.62, 1))
  const tones = routes.map((_, index) => (index % 9 === 4 ? 'gold' : index % 6 === 1 ? 'green' : 'base') as 'base' | 'green' | 'gold')

  function grow(x: number, y: number, from: number, to: number, length: number, lo: number, hi: number, depth: number) {
    const centre = (lo + hi - 1) / 2
    const leaf = hi - lo < 2 || depth >= maxDepth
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
  const xs = routes.flat().map(([x]) => x), ys = routes.flat().map(([, y]) => y)
  const left = Math.min(...xs) - 6, top = Math.min(...ys) - 6
  for (const route of routes) for (const spot of route) { spot[0] -= left; spot[1] -= top }
  const width = Math.max(...xs) - left + 6, height = -top
  const point = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`
  const strands = routes.map((route, index) => {
    let d = `M${point(route[0])}`
    for (let i = 1; i < route.length - 1; i++) {
      const [x, y] = route[i], [nextX, nextY] = route[i + 1]
      d += `Q${point(route[i])} ${point([(x + nextX) / 2, (y + nextY) / 2])}`
    }
    return { d: `${d}L${point(route.at(-1)!)}`, tone: tones[index] }
  })
  return { width: Math.round(width), height: Math.round(height), strands }
}
