import { ArrowUpRight } from 'lucide-react'
import { siteConfig, sections } from '../../data/content'
import { SectionHeader } from '../Frame'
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
          <a
            className="contact-mail"
            href={`mailto:${siteConfig.email}`}
            onClick={() => track('contact_intent', { ...contactEventProps, method: 'email' })}
          >
            {siteConfig.email}
            <ArrowUpRight size={24} strokeWidth={1.5} aria-hidden="true" />
          </a>
          <a
            className="contact-elsewhere"
            href={siteConfig.social.linkedin}
            rel="me noopener"
            onClick={() => track('contact_intent', { ...contactEventProps, method: 'linkedin' })}
          >
            LinkedIn
          </a>
        </div>
      </SectionHeader>
    </section>
  )
}
