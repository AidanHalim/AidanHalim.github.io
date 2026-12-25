# CLAUDE.md

Context for future sessions working on this repo: Aidan Halim's video editing portfolio, built with Astro and deployed to GitHub Pages.

## Design goals

Dark and clean, with the footage supplying the colour — no UI framework, no web fonts, no visual clutter. Specifics:

- **Palette** (`src/styles/global.css` `:root`): background `#0b0c0e`, surface `#15171a`, border `#26282c`, text `#e8e9eb`, muted text `#9a9ca1`, single accent `#5ee0c4` (soft teal). Only one accent color is used anywhere on the site — resist adding a second.
- **Typography**: system font stack only (`-apple-system, Segoe UI, Roboto, ...`). Deliberate choice to avoid a web-font network request; the content (video thumbnails) carries the visual weight, not the chrome.
- **Styling approach**: shared tokens live once in `src/styles/global.css` as CSS custom properties; each component (`Nav.astro`, `Footer.astro`, `HeroMonitor.astro`, `SkillsTimeline.astro`, `CareerTimeline.astro`, `YouTubeEmbed.astro`, `VideoCard.astro`, `VideoLightbox.astro`) has its own scoped `<style>` block for layout specifics. Don't introduce Tailwind or a CSS-in-JS library — this split is intentional and sufficient for a site this size.

## Page structure

Every page is wrapped in `src/layouts/BaseLayout.astro`, which renders `<Nav />` and `<Footer />` (from `src/components/`) around a `<slot />`, plus the `<head>` (title, meta description, canonical link, Open Graph + Twitter card tags using `Astro.site` to produce absolute URLs). **Nav and footer changes only ever need to happen in those two component files** — never duplicate nav/footer markup into a page.

Routes:
- `/` (`src/pages/index.astro`) — hero, featured work, skills timeline (see "Homepage" below).
- `/experience` (`src/pages/experience.astro`) — two real past roles (PowerSwing Jakarta, CISSA), see "Experience page" below.
- `/work` (`src/pages/work.astro`) — categorized editing portfolio with real content, see below.

Site title is set per-page as `"Aidan Halim, Video Editor"` (home) / `"Aidan Halim, Video Editor — Experience"` / `"— Work"`. `astro.config.mjs` sets `site: 'https://aidanhalim.github.io'` with no `base` (repo is `AidanHalim.github.io`, deploys at the domain root).

## Homepage

Three sections, with the page's own layout styles scoped in `index.astro`:

- **Hero**: name, role, positioning line, "View work" button, and `HeroMonitor.astro`, a video-monitor panel that cuts between stills from the `reel` list in `work.ts`. The blurred glow behind it is a copy of the live still. It has a pause button (required for auto-playing content), pauses off-screen, starts paused under `prefers-reduced-motion`, and links to the current video's category on `/work`. It stands in for a real hero clip: when there is one, a muted looping `<video>` replaces the stills.
- **Featured work**: `VideoCard`s from the `featured` list in `work.ts`; the first gets the large `lead` layout. `reel` and `featured` deliberately don't overlap.
- **Skills timeline** (`SkillsTimeline.astro`): skills as clips on an editing timeline, grouped into Concept / Shoot / Edit / Finish. Scroll position drives the playhead and lights clips as it passes. Below 860px it becomes a vertical list with a progress rail. Without JS or with reduced motion, all clips are simply lit. The Tools row uses generic icons on purpose, since software makers restrict use of their logos.

Every page fades its sections in once as they're reached, by passing a selector to `reveal()` in `src/scripts/reveal.ts` (styles in `global.css`). Anything on the first screen is left alone so it never waits, and it's off for reduced motion, print and no JS.

The page background (accent glow plus film grain) is on `body` in `global.css`, so it applies to every page.

## Experience page

`CareerTimeline.astro` draws the roles as clips on a shared time axis, placed from each role's `start`/`end` months, and links to each role below. Each role has a sticky side column (title, place, dates, tags) and a main column (headline stats, short bullets, three related videos chosen with `pick()` from `work.ts`). Stats must be backed by real facts: they come from the role's own description and the captions in `work.ts`.

## Tier & category system (Work page)

`src/data/work.ts` exports `tiers: Tier[]`. Each `Tier` has a `slug`, `name`, and `categories: Category[]`; each `Category` has a `slug`, `name`, and `videos: Video[]` (`{ id, title, caption, views?, noHd? }`: `id` is the YouTube video ID; `caption` is the full blurb, whose **first sentence** is the short description on `/work`; `views` is a rounded count shown as a badge; `noHd` marks videos without a 1280px still). `src/pages/work.astro` only ever iterates `tiers` → `category` → `videos` — no tier or category name is hardcoded anywhere in the template.

**Filters**: the category chips are plain `#slug` links, so they work without JS. With it, picking one hides the other categories, and the URL hash is the state (`/work#trailers` is shareable and the homepage monitor links to these). **Layout**: a category with three videos shows the first one large, so order matters; otherwise videos sit in an even row. On phones each category is a swipeable row, and a filtered category stacks.

Current structure: two tiers, three categories each.
- **Professional Work**: Cinematics, Performance Films, Event & Promotional.
- **Personal & Creative Work**: Narrative Film, Video Essays, Trailers.

**To add a category** to an existing tier: append one object to that tier's `categories` array. **To add a new tier**: append one object to the top-level `tiers` array. Neither requires touching `work.astro` or any component.

All videos in `work.ts` are real (CISSA event work, performance edits, narrative shorts, video essays, fan trailers) — this file is no longer placeholder content.

## YouTube embeds (click-to-load lightbox)

`src/components/YouTubeEmbed.astro` is pure presentation: a thumbnail (`srcset` picks YouTube's 480px or 1280px still by displayed size) behind a play button, no iframe. Hovering or tabbing to it cuts through three frames from inside the video (`hq1.jpg`–`hq3.jpg`, or `maxres1`–`3` on large cards), which YouTube generates for every upload; they load on first hover, and it's off for touch and reduced motion.

`src/components/VideoCard.astro` wraps it and stamps the surrounding `<figure class="video-card">` with `data-video-id` / `data-title` / `data-caption` — that's the data the lightbox reads. It also renders `title` and `caption` as visible heading/paragraph beneath the thumbnail. This is the component pages should use whenever a video needs visible context. It takes the whole `video` object; `text` sets how much of the caption is printed (`full`, `summary`, `none`), while the lightbox always gets all of it.

`src/components/VideoLightbox.astro` is rendered exactly once, from `BaseLayout.astro`, so every page gets one overlay regardless of how many videos it has. Its script listens for clicks on `.yt-embed__trigger` via delegation on `document` (catches every `VideoCard` on the page, however many there are), builds the navigable video list from every visible `.video-card` on the page in DOM order (so a filtered `/work` only steps through that category), and opens the clicked video full-size over a blurred backdrop with title/caption, a close button, and Prev/Next arrows (also wired to ←/→ and Escape). The iframe is only created when the lightbox opens and is fully torn down (`replaceChildren()`) on close or when navigating, so playback always stops and nothing loads until a thumbnail is actually clicked. While it's open, every other child of `<body>` is set `inert` so keyboard focus can't reach the page behind it; this relies on the lightbox staying a direct child of `<body>`.

Because there's only ever one `VideoLightbox` instance per page, none of this depends on Astro's inline-script dedup behavior (unlike the old in-place iframe-swap this replaced) — it's a single component with a single script, guarded by the same `dataset.wired` idempotency pattern used elsewhere on the site.

## Deployment

`.github/workflows/deploy.yml` builds with Node 22 and deploys to GitHub Pages via `actions/configure-pages` → `actions/upload-pages-artifact` → `actions/deploy-pages`, triggered on every push to `main`.

**One-time manual step required** (not done by the workflow): in the repo's GitHub Settings → Pages, set **Source** to "GitHub Actions" (it defaults to "Deploy from a branch"). Until that's changed, the workflow will fail at the deploy step.

## Social preview image

`public/og-image.png` (1200×630) is the Open Graph / Twitter card image for every page, set as the default `ogImage` in `BaseLayout.astro`. It uses the site palette with Roboto (from the font stack), and all text sits in the central 630px square so platforms that crop to a square don't cut it off. Keep any replacement a PNG or JPG at the same size: many platforms don't render SVG previews, and the `og:image:width`/`height` tags are fixed at 1200×630. Platforms cache previews by URL, so use a new filename when changing it.

## Content status

No placeholders remain: `src/data/work.ts`, `src/pages/experience.astro`, and `src/pages/index.astro` all hold real content.
