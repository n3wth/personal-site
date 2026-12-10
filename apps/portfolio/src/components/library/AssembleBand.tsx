import { AssembleField, VisualBand } from '@n3wth/ui/visuals'

/**
 * /library's decorative band, drawn with the kit's own AssembleField. The
 * viewBox is 900x400 rather than the 1600x400 /work uses: AssembleField
 * slices rather than fits, and at 1600 wide a phone crops the clusters.
 */

const CLUSTERS: [number, number][] = [
  [530, 132],
  [645, 284],
  [762, 158],
  [850, 262],
]

export function AssembleBand() {
  return (
    <VisualBand className="mt-16 md:mt-24">
      <AssembleField
        seed={4}
        cols={30}
        rows={12}
        width={900}
        height={400}
        clusters={CLUSTERS}
        travelerCount={4}
      />
    </VisualBand>
  )
}
