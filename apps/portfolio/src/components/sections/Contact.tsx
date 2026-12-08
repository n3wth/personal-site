import { ArrowUpRight } from 'lucide-react'
import { siteConfig, sections } from '../../data/content'
import { SectionHeader } from '../Frame'
import { GlassButton } from '../liquid-glass/glass-button'
import './contact.css'
import { track } from '../../lib/analytics'

const contactEventProps = { source_page: '/contact' } as const

export function Contact() {
  return (
    <section id="contact" aria-label="Contact">
      <SectionHeader
        story="contact"
        title={sections.contact.name}
        description="For collaborations and general inquiries, email me or find me on LinkedIn."
      >
        <div className="contact-invitation-actions">
          <GlassButton asChild size="lg" material="tinted" pull={false} icon={<ArrowUpRight aria-hidden="true" />}>
            <a
              href={`mailto:${siteConfig.email}`}
              onClick={() => track('contact_intent', { ...contactEventProps, method: 'email' })}
            >
              {siteConfig.email}
            </a>
          </GlassButton>
          <GlassButton asChild size="lg" material="tinted" pull={false} icon={<ArrowUpRight aria-hidden="true" />}>
            <a
              href={siteConfig.social.linkedin}
              rel="me noopener"
              onClick={() => track('contact_intent', { ...contactEventProps, method: 'linkedin' })}
            >
              LinkedIn
            </a>
          </GlassButton>
        </div>
      </SectionHeader>
    </section>
  )
}
