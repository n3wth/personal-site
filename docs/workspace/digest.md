# Weekly digest

The portfolio publishes a weekly digest at `/digest`. Each issue is one Markdown file committed under `apps/portfolio/content/digest/`. The notes build ignores that directory. `scripts/build-digest.mjs` reads the files during the portfolio build and writes the index, issue pages, sitemap entries, the site feed, and the digest section of `llms.txt`.

## File name

`YYYY-MM-DD.md` or `YYYY-MM-DD.mdx`. The date is the Monday of that week, UTC. `README.md` is the only other Markdown file allowed in the folder.

## Frontmatter

```yaml
---
title: Week of March 2
date: 2026-03-02
slug: 2026-03-02
excerpt: One sentence on the week.
tags:
  - x
---
```

| Field | Schema |
| --- | --- |
| `title` | Non-empty string. This is the page title. |
| `date` | `YYYY-MM-DD`, the Monday of the week. A quoted string or a YAML date both work. |
| `slug` | The same `YYYY-MM-DD` as the file name. A quoted string or a YAML date both work. |
| `excerpt` | Non-empty string. Used on the index, in the feed, and in `llms.txt`. |
| `tags` | List of non-empty strings. An empty list is valid. |

Those five fields are the whole frontmatter. The body is Markdown with headings, short sections, and links to the source posts on X. A level-1 heading in the body is omitted, the same way other writing pages take their title from frontmatter. Use heading levels from 2 down.

An empty folder is a valid build. The index explains that no issue has been published yet. Do not commit sample or placeholder issues. These files are weekly posts, not editorial manuscripts, so the evidence check ignores `content/digest/`.

## Publishing

Committing an issue does not update n3wth.com by itself. Cloudflare does not build this site from a Git connection. The static portfolio has to be deployed after the file is on `main`.

A push to `main` that changes `apps/portfolio` selects the portfolio in the Cloudflare production workflow, which builds and deploys it. Confirm that workflow finished before treating the issue as published. A manual run of the same workflow is the other way to deploy. See [deployment](deployment.md).
