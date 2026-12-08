import { withTheme } from '../components/withTheme'
import { sections } from '../data/content'
import { SectionHeader } from '../components/Frame'

function ThinkingPage() {

  return <SectionHeader story="thinking" title={sections.thinking.name} description="Essays and working notes on AI, design, and what I’m learning." />
}

export default withTheme(ThinkingPage)
