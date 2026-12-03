import { withTheme } from '../components/withTheme'
import { sections } from '../data/content'
import { SectionHeader } from '../components/Frame'

function ThinkingPage() {

  return <SectionHeader story="thinking" title={sections.thinking.name} />
}

export default withTheme(ThinkingPage)
