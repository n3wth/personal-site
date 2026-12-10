import { withTheme } from '../components/withTheme'
import { sections } from '../data/content'
import { SectionHeader } from '../components/Frame'
import { KitShelf } from '../components/library/KitShelf'
import { AssembleBand } from '../components/library/AssembleBand'
import { UiShelf } from '../components/library/UiShelf'
import { GardenShelf } from '../components/library/GardenShelf'
import { EcosystemStrip } from '../components/library/EcosystemStrip'

/**
 * /library: shelves of things to install, copy, or click through to.
 * Every shelf and kit primitive has a stable id with scroll-mt-24, so the
 * command palette can deep-link to it and clear the fixed nav.
 */
function Library() {

  return (
    <>
      <SectionHeader
        story="library"
        title={sections.library.name}
        description="Components and live demos from this site’s essays, with source and examples to build from."
      />

      <KitShelf />
      <AssembleBand />
      <UiShelf />
      <GardenShelf />
      <EcosystemStrip />
    </>
  )
}

export default withTheme(Library)
