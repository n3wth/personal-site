---
name: Newth sites
description: Shared neutral surfaces, Suisse typography and autonomous line artwork.
colors:
  canvas: "#08090b"
  surface: "#0d0e10"
  ink: "#f2f3f5"
  supporting: "#9aa0a8"
  paragraph: "#e8e8ed"
  cyan: "#64d2ff"
  green: "#30d158"
  gold: "#ffd60a"
  coral: "#ff6961"
typography:
  body:
    fontFamily: "Suisse Intl, system-ui, -apple-system, sans-serif"
    fontWeight: 400
  code:
    fontFamily: "Geist Mono, ui-monospace, 'SF Mono', Menlo, Monaco, monospace"
rounded:
  button: "9999px"
---

# Site design

One visual system, with small differences for each site's content. This applies to portfolio, UI docs, Kit, Skills, Garden, r3 and future apps.

## Ownership

Use the supplied Newth four-part mark across site identity, favicons and social
images. The exact SVG geometry is shared in `packages/site-config/brand-marks.js`.
Use black or white on contrasting surfaces and the contained version for app
icons. Originals are also hosted at `https://r2.n3wth.com/mark-contained.svg`,
`mark-black.svg` and `mark-white.svg`. Generate raster sizes from these originals.

- Astryx provides primitive controls and interaction behavior. Link to its [external source](https://github.com/facebook/astryx).
- `packages/ui` owns the Newth theme, fonts, site compositions, component adapters and decorative primitives.
- `packages/site-config` owns shared site identity, metadata and analytics helpers.
- Apps own content, routes, data, router links and specialized product interactions.

Change the lowest appropriate shared layer. Do not copy shared components, CSS or theme tokens into an app to repair a shared problem. Adopt a pattern only where it fits; article outlines, product install commands and immersive artwork have different jobs.

## Page structure

- Use `SiteNavigation`, `PageHeader`, `SiteContainer`, `SiteSection` and `SiteFooter`.
- Use one top navbar. The portfolio header stays pinned on desktop and scrolls with the page on compact screens.
- The portfolio navigation capsule, compact menu, and search panel use the Liquid Glass renderer. Navigation links and utility buttons use a quiet tint on hover and press. Keep the existing focus and current-page indicators.
- Portfolio uses a transparent header with 44px touch targets. It is flush below 1024px and inset on desktop. Other sites opt into the shared compact bar when appropriate.
- Section artwork spans the first viewport edge to edge. Put the visible title, description and useful actions in the reading column immediately below it.
- The homepage renders its contour landscape as SVG paths in initial HTML. Ordinary navigation stays available without waiting for hydration or artwork animation; no image or model-loading state is involved.
- The homepage scene fills the opening viewport. The header carries the name. Place the role, a short introduction and direct links to Work and Projects near the foot of the ribbon’s open space. Use the upstream Liquid Glass Button for these two links, with neutral site colors and server-rendered anchors. Hydrate the links as a separate island. On compact screens, the arc frames the copy from above and the right.
- Follow the homepage stage with a featured installation photograph that runs edge to edge, with its caption on the content gutters. Pair a project and an essay beneath it, each led by its own existing image or diagram. The whole item is one link target. Leave space below the section heading and end the page with the shared footer.
- For a few section or documentation destinations, use `SiteSectionLinks`: plain wrapping links in page flow, without a selected-section marker. Persistent desktop sidebars may track the current section.
- For a grouped documentation hierarchy on compact screens, put the pages in the top navigation menu and show the documentation context in its brand path. Include every page, mark the current page and close after navigation; do not add a second navigation row.
- Use a clear title and short description in a hero. Omit actions that repeat navigation or merely jump to the content immediately below. Keep useful product actions such as installation or a resume download.
- Do not place small category labels or eyebrow text above titles. Let the title stand on its own.
- Experience dates belong beneath the role within the company group, rather than in a separate grid column.
- Portfolio art photographs fill the available page width; their captions share the page content gutters.
- Documentation articles use `PageHeader spacing="compact"` with parent-owned margins. Keep the title, description and useful start links together; avoid hero-sized gaps and cards for simple navigation.
- Documentation brand paths link each segment to its own home. Keep page-copy and Markdown actions compact below the title. Use one search dialog for content results and explicitly requested, cited AI answers; keep results available when AI fails.
- Starlight docs use the shared Suisse Intl and Geist Mono font assets, an Oliver Newth / Docs brand path, and a compact heading scale. Order navigation by getting started, core concepts, then recipes/reference; contributor setup comes last. Keep detailed recipes collapsed until needed. The overview needs no contents bar; guides show section links below the title on compact screens and an outline on wide screens.
- Portfolio search shows pages, projects, and writing from a prebuilt index immediately, including prefix and typo matches. AI answers start after typing pauses and render below those results, with loading dots while that answer is still arriving. An abstain reply stays off screen while local results are listed. Sources appear as wrapping link chips below the answer, without a separate AI introduction label.
- Keep footer content minimal: identity, Contact, GitHub and necessary legal links. All footer text uses the same muted color.
- The portfolio footer uses the header gutters and sits at the viewport bottom on short pages. It keeps Contact, Support, GitHub, Privacy, Terms and a plain Subscribe button in one row where space permits. The button opens a focused email dialog. Privacy and Terms link to SMS consent.
- Keep the footer identity and links on one row when their content fits; wrap naturally on narrow screens instead of stacking at a fixed breakpoint. The portfolio footer keeps its five links and Subscribe on a single line down to 360px, spreading them across the row, and wraps only below that.
- In the portfolio's compact header, the control pill's edge sits on the same gutter as the brand. Home's selected items show a plain title that underlines on hover, with the kind of piece in the supporting line beneath.
- Keep heading order semantic: one primary page heading, section headings below it, then item headings. Visual size does not determine heading level.
- Paragraph copy uses regular weight (400) across all six sites, including article prose and lead paragraphs. Preserve heading, emphasis and control weights.
- Primary paragraph copy uses the existing softer gray ink in dark mode. Supporting/status text retains its semantic color; light-theme ink stays unchanged.
- Reading outline labels, section counts and links use the same supporting type size and regular weight; active links may use medium weight.
- Documentation sidebar groups and page links share one font size; weight and indentation communicate hierarchy.
- Connected-note links use the same supporting size. Avoid decorative side-accent borders on callouts or article graphics.

## Interaction

Active primary navigation uses the shared bright label and a single text-width underline. Keep the indicator neutral and static, without a colored dot or traveling marker. Links underline in their own text colour on hover and focus; the harmony colours are for artwork only.

The portfolio keeps desktop destinations centered in a fixed glass capsule. The name and search sit at the top of the page along the left and right gutters. A filled glass pill marks the current page. The selected search result uses an inset highlight. Keyboard navigation keeps its focus outline. Search opens in a compact panel and expands when an answer needs a second column.

Portfolio section actions use the same tinted glass pill and keyboard focus treatment as the home actions. In-content links keep their text treatment.

Below the canopy, Thinking sets each band on a two-column grid: the band's heading sits in a left label column and its content in the reading column beside it. The label column holds only the heading and one supporting line, and the bands stack below 900px. The newest note opens the page in a feature card, using the shared info-card surface, with its title in the usual heading style. Beside the copy grows the note's plant: a bundle of fine strands that forks until each strand ends alone, echoing the hero tree. It is generated from the note's slug, so a piece keeps its plant, and sized by its growth stage. The plant is rooted on the card floor and grows out through the card's top edge; it never sits behind text. It uses the shared 1px neutral base stroke with a few strands in the section's seafoam and gold. The newest article follows in a second info card with a seedling. The plants sway slowly on their own: a shared gust plus a small flutter per branch, so tips travel further than the trunk. The sway never responds to the cursor or scroll, pauses offscreen and in hidden tabs, and reduced motion keeps the still plant. Band headings and the feature label use an italic display serif; titles and body copy stay in Suisse. The serif is Newsreader, under the SIL Open Font License, defined once in the portfolio stylesheet. Portfolio section labels, such as Home's selected-work heading, use it through `.portfolio-section-label`. Move it into `packages/ui` before another site uses it. Topics follow as numbered rows in the supporting text style, each offering two entry points and a link to browse the corresponding topic. The archive keeps one reading column with search, compact format and topic filters, and a continuously loaded list of articles and notes. Each entry's date sits in a narrow column to the left of its title, in the supporting text style; the result count sits once beneath the archive heading. Keep search, filters, sort and loaded batches in the URL so returning from a piece preserves the list. Provide a keyboard-accessible load-more control. Place format and reading time together beneath each description, leaving the right margin clear. Descriptions use body size in supporting ink. Keep the format line at the smaller supporting size. Avoid tag clouds, sidebars and repeated counts. Groves keep clear ground around landmarks; show writing details on interaction rather than covering the scene with labels.

Thinking notes keep the reading outline in a collapsed Contents disclosure above the prose. On wide screens, notes with five or more sections put the outline beside the article, leaving the body column free for evidence. Outbound note links and backlinks sit below the prose, grouped by direction.

Thinking notes center the title and description above the reading column. On wide screens they can use more width than the prose. Date, reading time, stage and topic links share the same type size. Separators group the metadata. Topic links use muted hashtags. Use optional `heroArt` frontmatter with `src`, `alt`, `width` and `height` for full-bleed original abstract line art above the title. Prose, tables, comparisons and evidence figures share the same column edges. A lead comparison uses one rounded frame with a shared divider. Use captions for evidence and disclosures for optional detail.

Portfolio main section pages open with abstract line-art stories. Work gathers independent paths into a system; Art creates monumental light forms; Thinking branches; Projects layers structures; Library layers pages; Contact brings two paths together. Choreography runs autonomously; never respond to cursor, hover or scroll position. Set a quiet title below the artwork at every width. Art links directly to its first installation from the section introduction. Share title scale, gutters and action placement across all six pages. Keep copy readable, with no eyebrow text, invented slogans or repeated navigation. Travelling light fades in and out along its line through a gradient aimed from tail to head; never draw it as a hard-ended dash. Start currents at path endpoints, choose either direction, and use irregular quiet intervals with at most two sources and two reactions active. Pause motion offscreen for efficiency and show the complete still composition under reduced motion. Keep installation photographs unique in the content below. Article and note reading columns remain centered and use compact headings, with dates beneath the title and description. Keep the artwork stages, reading surfaces and navigation on the same neutral canvas. Animate color in the artwork itself.

Hero light follows each page's structure: Work carries signals through planes, Art illuminates arches and reflections, Thinking spreads through a connected canopy, Projects passes light through offset layers, and Library traces page edges. Each current gets a fresh travel time and quiet interval rather than replaying a synchronized loop. Keep travel steady and ease the fade separately. Crossings pass light to other strands, with fading, bounded chains of reactions. Contact's two forms stay joined without a center marker. Frame each motif for equal visual weight within its available stage. Every base line uses the same 1px non-scaling stroke with opaque ink mixed at 40% against the canvas, so crossings do not compound. Color currents share a 1.5px non-scaling stroke and reach full opacity during their travel.

Thinking is the vertical-alignment exception: its tree grows from the bottom edge of the first viewport. Anchor the roots to the hero floor while other motifs remain centered between navigation and copy.

Work uses translucent SVG panes in the shared full-height opening stage. Keep the title, introduction, and Liquid Glass résumé button together below it. Show experience in compact cards with ordinary headings and dates. Use two columns where space permits.

Extend each motif naturally beyond its frame: Work currents and Art ripples reach the sides, Projects' central thread passes through the top and bottom, Library's bundled page edges continue downward, and Contact's two forms connect outward. Clip extensions at the hero boundary and keep text legible with a flat canvas-colored backing directly behind the copy.

The homepage uses 28 crisp 1.05px non-scaling SVG strands across the opening viewport, sharing the section artwork's neutral ink and color system. One ribbon folds through a broad loop and opens into a flowing sweep, with clear spacing between strands. Smooth SVG joins connect every curve, and tangent extensions keep both ends far outside the viewport. Existing shared navigation floats above the artwork; the visible introduction and links stay readable independently of the artwork.

The homepage is one parametric 3D ribbon: a cubic centerline carries a perpendicular width frame and local twist. Keep its frontal view steady and its projected width open so the strands never collapse edge-on. The bend radius must exceed the half-width; regression tests guard projected spacing and prevent inner strands from doubling back. Three continuous SVG paths draw the strands, the foreground surface and its strands. The raised outgoing sweep covers the incoming tail at the only crossing. This fixed overlap order is valid for the frontal camera; camera rotation requires proper surface clipping first. Home has a small dedicated clock with visibility and reduced-motion handling, and imports no section collision/light engine, WebGL scene or model dependency. Preserve the full base composition before hydration and with reduced motion.

The homepage opens with neutral ink and a dark canvas, then develops full color within three seconds. Keep the ribbon shape steady. Six sparse luminous currents travel one way along its strands, with matching material phase through the covered crossing. Animate only the native SVG dash offset at 60fps; generate geometry once. Four paired harmonies cycle over 32 seconds: ice blue/midnight violet, warm coral/deep teal, amber/indigo and seafoam/plum. Derive these local roles from the existing semantic colors. Keep the ink luminous with a small neutral tint. Each resolved harmony holds for two seconds before a smooth six-second transition. Keep the foreground surface matched to the background so the overlap stays seamless. There are no echo ribbons, background pulses or camera drift. Keep navigation outside the artwork's effects. Pause motion offscreen or in hidden tabs; reduced motion shows the static neutral composition. If native path metrics are unavailable, retain the complete ribbon without currents.

The sparse moving currents carry a complementary accent against the dominant ribbon: amber on ice blue, turquoise on coral, lavender on gold and peach on seafoam. Keep their visual dosage small and their lightness high against the dark ground. The accent enters with the primary color, shares its transition timing and returns to neutral under reduced motion. Derive every accent from existing semantic colors; add no extra drawing layers.

Crop the homepage's fixed-aspect landscape to the opening viewport. Rotate and anchor the compact crop at the fold, with open space around the wordmark, introduction and links. On tablets, use the width to limit how far the fold drops on tall screens.

Keep descriptions short and let them wrap naturally. Place the résumé and contact links next to the section introduction, below the artwork.

Use each section's abstract artwork once, in its hero. Content follows directly without repeated illustrations, sticky artwork columns, or empty space reserved for them. Projects retain useful product specimens, and Art photographs extend to the viewport edges with captions aligned to the shared content gutters. Artwork never sits behind readable text or controls. Hero scenes pause offscreen, and reduced motion retains the still composition.

Projects uses one repeated layout: title, purpose, description and actions on the left, with a supporting specimen on the right. Compact screens keep that reading order in a single column. Use the same title scale, spacing and separators for each project; specimens remain content-sized, and diagrams have a bounded width rather than growing to fill a screen.

Article graphics explain the adjacent argument. Keep each figure with a descriptive caption, visible source links and useful alt text. Distinguish original conceptual diagrams from measured charts and reproduced images. Use a single supporting text style for captions, reserve the image dimensions, and let readers open detailed graphics at full size. Record reuse rights for third-party assets; a citation alone is not permission.

Original diagrams stay in SVG format and follow the surrounding page's color scheme. Generate embedded light/dark palettes from the shared theme; an SVG loaded as an image cannot inherit page custom properties. Keep photographs in their original colors.

Use selective Further reading previews after an article: publisher, linked title and a short explanation of its value. Keep them flat and within the reading column, using existing type and spacing. Do not turn every citation into a card or load remote thumbnails without verified reuse rights.

- Keep the portfolio footer unruled. Group contact, support, and GitHub together. Place the legal links in their own group. Match Subscribe to the footer links while keeping its dialog behavior. Reading pages retain their own related-content navigation. Experience entries use content-driven heights.
- Work’s introduction, experience and education share the page’s left edge, with the resume link next to the introduction. Each role is a full-screen chapter: the company name at display size, the role beneath it, the story as a short lead, and the period large and dim at the lower right. Where the browser supports scroll-driven animation, scroll holds each chapter in place, brings it in from below and lets it recede. This is the one place content responds to scroll; reduced motion and other browsers get the same chapters as plain full-height sections, fully readable without scripts.
- Contact leads with the email address as a large underlined link, with LinkedIn as a plain link beneath it. Compact navigation aligns its identity and menu content to the same responsive gutters.
- The portfolio's compact header stays transparent when scrolled and when the menu is open. The menu opens beneath the trigger in a bounded panel, with two columns on tablets and one on phones.
- In compact headers, separate the current section from the name with a short, muted slash.
- A cold load paints immediately. No sliding page transitions, staggered text or reveal observers hiding content. After a same-site navigation, the transparent header appears immediately and the arriving page's content fades in over about 280ms, on every route including notes and articles. The fade runs on the live page with opacity only, so nothing is drawn over the navigation. The artwork animates with opacity and scale. An arriving section holds its artwork until its scene is running, so static fills never flash, then settles outward to rest; the animation ends on the resting state. Never intercept or delay a navigation to animate it, and never animate individual paths for a page change. Reduced motion swaps documents directly.
- Establish canvas, theme and navigation colors before first paint. Server output and client theme state must agree; test both saved preferences and system preference where supported.
- Clicking to a different page starts at the top. Explicit anchor links go to their targets. Preserve browser Back scroll restoration.
- Give controls visible keyboard focus and usable touch targets. Expose selected state for real controls, not decorative navigation that scrolls away.
- Use functional motion sparingly and respect reduced motion. Demonstrations must use the actual documented API.

## Review

Section hero color follows the existing semantic palette with local harmonies: cyan and gold for Work, green and gold for Thinking, cyan and coral for Art and Contact, and gold and coral for Library. Projects retains the full four-color spectrum. Use these same local roles for currents, reflections, echoes and ambient light. Quiet structural edges retain a trace of the scene hue; Work planes and Library pages retain translucent material color between passages. Reduced motion and server-rendered artwork keep structural color and Projects face shading without animation. Reading surfaces, controls and navigation keep their shared neutral theme.

UI documentation groups live semantic swatches by purpose (surfaces, text and borders, status). Typography specimens render shared type roles; compact comparison layouts preserve interactive examples and code. These are documentation layouts, not new application control styles.

Check the rendered result at narrow mobile, intermediate and desktop widths, in every supported theme. Look for overwritten spacing, doubled headers, code overflow, misleading active states and footer inconsistencies. Test a cold load and navigation from a scrolled page. Shared changes require checking relevant consumers, not only the UI showcase.

See [STYLE.md](STYLE.md) for implementation rules and [the architecture guide](docs/workspace/design-system.md) for package entry points and setup.
