import { experiences } from '@/data/content';

/* shadcn/ui Pro block steps-06, markup as published. The data is the site's:
   one milestone per role, so the grid has four columns rather than five. */
const milestones = experiences.map((exp) => ({
  id: exp.id,
  year: exp.period,
  title: `${exp.company}, ${exp.role}`,
  text: exp.metric ? `${exp.summary} ${exp.metric.label}, ${exp.metric.value}.` : exp.summary,
  link: exp.project,
}));

/**
 * Career roadmap: one milestone per role on a horizontal line with dots and monospaced year labels on desktop, collapsing to a left-lined vertical timeline on mobile.
 */
export default function Steps06() {
  return (
    <section className="w-full py-16 sm:py-24">
      <div className="mx-auto w-full max-w-6xl px-6">
        <div className="max-w-2xl">
          <p className="font-medium text-primary text-sm">Experience</p>
          <h2 className="mt-2 text-balance font-semibold text-3xl text-foreground tracking-tight sm:text-4xl">
            Twelve years of shipping technology people had to rely on
          </h2>
        </div>

        <ol className="relative mt-14 grid grid-cols-1 gap-10 border-border border-l pl-8 md:grid-cols-4 md:gap-6 md:border-l-0 md:pl-0">
          <div
            aria-hidden="true"
            className="absolute top-[5px] right-[12.5%] left-[12.5%] hidden border-border border-t md:block"
          />
          {milestones.map((item) => (
            <li className="relative scroll-mt-20 md:px-2" id={item.id} key={item.id}>
              <span
                aria-hidden="true"
                className="absolute top-1.5 -left-[37px] size-2.5 rounded-full bg-primary ring-4 ring-background md:top-0 md:left-1/2 md:size-3 md:-translate-x-1/2"
              />
              <div className="md:pt-8 md:text-center">
                <p className="font-mono text-muted-foreground text-sm">
                  {item.year}
                </p>
                <h3 className="mt-2 font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-1 text-pretty text-muted-foreground text-sm leading-6">
                  {item.text}
                </p>
                {item.link && (
                  <a
                    className="mt-2 inline-flex min-h-11 items-center text-foreground text-sm underline underline-offset-4"
                    href={item.link.href}
                  >
                    {item.link.label}
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
