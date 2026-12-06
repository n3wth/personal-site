import { ArrowRightIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import { installations } from '@/data/content';

/* shadcn/ui Pro block gallery-12, markup as published. Only the data is the
   site's: each installation's photograph, credit and provenance. */
const sentenceCase = (type: string) =>
  type === 'burning-man' ? 'Burning Man' : type.charAt(0).toUpperCase() + type.slice(1).replace(/-/g, ' ');

const srcSet = (image: string, widths: number[]) =>
  widths.map((width) => `${image.replace('.webp', `-${width}.webp`)} ${width}w`).concat(`${image} 2000w`).join(', ');

const projects = installations.map((inst, index) => ({
  id: inst.id,
  alt: inst.imageAlt,
  title: inst.title,
  summary: inst.tagline,
  year: inst.year,
  location: inst.location,
  size: sentenceCase(inst.type),
  image: inst.image,
  srcSet: srcSet(inst.image, index === 0 ? [800, 1200] : [640, 960, 1280]),
  link: inst.creditLinks?.[0],
}));

/**
 * Three alternating image-and-text rows: each project pairs a 4:3 photo with a title, summary, a Year/Location/Type definition list and a project link, swapping sides on every row.
 */
export default function Gallery12() {
  return (
    <section className="w-full py-16 sm:py-24">
      <div className="mx-auto w-full max-w-6xl px-6">
        <div className="max-w-2xl">
          <p className="font-medium text-primary text-sm">Installations</p>
          <h2 className="mt-2 text-balance font-semibold text-3xl text-foreground tracking-tight sm:text-4xl">
            Light at the scale of a grove, a hillside and a desert
          </h2>
        </div>

        <div className="mt-14 flex flex-col gap-16 sm:gap-20">
          {projects.map((project, i) => (
            <article
              className="grid scroll-mt-20 grid-cols-1 gap-8 md:grid-cols-2 md:items-center md:gap-12"
              id={project.id}
              key={project.id}
            >
              <div
                className={cn(
                  'overflow-hidden rounded-xl bg-muted',
                  i % 2 === 1 && 'md:order-2'
                )}
              >
                <img
                  alt={project.alt}
                  className="aspect-[4/3] w-full object-cover"
                  decoding="async"
                  loading="lazy"
                  sizes="(max-width: 767px) 100vw, 560px"
                  src={project.image}
                  srcSet={project.srcSet}
                />
              </div>
              <div className={cn(i % 2 === 1 && 'md:order-1')}>
                <h3 className="font-semibold text-2xl text-foreground tracking-tight">
                  {project.title}
                </h3>
                <p className="mt-3 text-pretty text-muted-foreground leading-7">
                  {project.summary}
                </p>
                <dl className="mt-6 grid grid-cols-3 gap-4 border-border border-t pt-6 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Year</dt>
                    <dd className="mt-1 font-medium text-foreground">
                      {project.year}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Location</dt>
                    <dd className="mt-1 font-medium text-foreground">
                      {project.location}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Type</dt>
                    <dd className="mt-1 font-medium text-foreground">
                      {project.size}
                    </dd>
                  </div>
                </dl>
                {project.link && (
                  <a
                    className="mt-6 inline-flex items-center gap-1.5 font-medium text-foreground text-sm transition-colors hover:text-primary"
                    href={project.link.href}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {project.link.text}
                    <ArrowRightIcon aria-hidden="true" className="size-4" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
