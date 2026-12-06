import { Button } from '@/components/ui/button';
import { projects } from '@/data/content';

/* shadcn/ui Pro block features-04, markup as published. The data is the
   site's: the six projects, featured ones first, each title linking out. */
const featuredIds = ['r3', 'ui'];
const features = [
  ...featuredIds.map((id) => projects.find((project) => project.id === id)!),
  ...projects.filter((project) => !featuredIds.includes(project.id)),
].map((project) => ({
  id: project.id,
  title: project.name,
  text: project.description,
  href: featuredIds.includes(project.id) ? `/projects/${project.id}` : project.url,
  docs: project.docs,
}));

/**
 * Sticky left heading rail beside a right-hand numbered list of six projects separated by hairline dividers.
 */
export default function Features04() {
  return (
    <section className="w-full py-16 sm:py-24">
      <div className="mx-auto w-full max-w-6xl px-6">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-16">
          <div className="md:sticky md:top-24 md:col-span-1 md:self-start">
            <p className="font-medium text-primary text-sm">Projects</p>
            <h2 className="mt-2 text-balance font-semibold text-3xl text-foreground tracking-tight sm:text-4xl">
              How do people and AI agents actually work together?
            </h2>
            <p className="mt-4 text-pretty text-muted-foreground leading-7">
              I keep building small answers. r3 gives an agent memory beyond
              one conversation. markup shows what agents are doing in a shared
              document. EGM has fresh agents review a design before any code
              is written.
            </p>
            <Button asChild className="mt-8" variant="outline">
              <a href="https://github.com/n3wth" rel="noopener noreferrer" target="_blank">More on GitHub</a>
            </Button>
          </div>

          <ol className="divide-y divide-border md:col-span-2">
            {features.map((feature, index) => (
              <li
                className="grid scroll-mt-20 grid-cols-[3rem_1fr] gap-4 py-7 first:pt-0 last:pb-0 sm:grid-cols-[5rem_1fr]"
                id={feature.id}
                key={feature.id}
              >
                <span className="font-mono text-muted-foreground text-sm tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="font-semibold text-foreground text-lg">
                    <a
                      className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                      href={feature.href}
                      {...(feature.href.startsWith('/') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                    >
                      {feature.title}
                    </a>
                  </h3>
                  <p className="mt-2 text-pretty text-muted-foreground leading-7">
                    {feature.text}
                  </p>
                  {feature.docs && (
                    <a
                      className="mt-2 inline-flex min-h-11 items-center text-foreground text-sm underline underline-offset-4"
                      href={feature.docs}
                    >
                      Documentation
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
