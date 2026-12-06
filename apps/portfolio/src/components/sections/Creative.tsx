import { SectionHeader } from '../Frame'
import Gallery12 from '../blocks/gallery-12'
import './art.css'
import { installations, sections } from '../../data/content'

const [opener] = installations

export function Creative() {
  return (
    <section aria-label="Art" className="art-exhibition">
      <SectionHeader story="art" title={sections.art.name} description={sections.art.description}>
        <a className="art-exhibition-link link-underline" href={`#${opener.id}`}>See {opener.title}</a>
      </SectionHeader>
      <div className="pro-block"><Gallery12 /></div>
    </section>
  )
}
