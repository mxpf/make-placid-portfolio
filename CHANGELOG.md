# Changelog

## 2.0.0 — 2026-12-10

Make Placid 2 is a template you can fork and publish without editing the build. It uses free, openly licensed fonts, keeps its colours in one file, and ships with a three-project demo.

### Security

- Updated cross-spawn to 7.1.2 and minimatch to 11.0.12, both development dependencies, which clears the full dependency audit.

### Type and colour

- Replaced Instrument Sans Regular with the variable Instrument Sans (400–700) for text, and added Instrument Serif for the site name. Both are self-hosted through `next/font` from `app/fonts/` with their OFL licences.
- Added `--font-body` and `--font-display` tokens, and an optional `fonts` block in `content/site.yml` for a hosted font kit. Family lists are validated at build time.
- Replaced the Thinkinghaus palette with neutral light and dark values for thirteen named colour roles in `app/styles/tokens.css`.
- Removed the private `@make-placid/core` workspace package; the tokens now live in the app.

### Styles

- Split `app/globals.css` into `tokens.css`, `base.css`, `layout.css`, one file per component and `motion.css`, without changing the rendered pages.
- Added `app/styles/site.css`, loaded last, for a site's own overrides.

### Media and motion

- Added a Motion switch, stored per browser and applied before first paint. A device's reduced-motion setting always wins. Its label says what pressing it does: "Turn motion off" or "Turn motion on".
- Replaced the hosted-video component with a player that loads nothing until a visitor presses play or a loop nears the screen, pauses when out of view or in a hidden tab, and links to the file if it fails to load.

### Demo

- Cut the demo from eight projects to three.
- Replaced the music-video embed with *Sintel* by the Blender Foundation (CC BY 3.0).
- Rewrote the demo copy in plainer words.
- Removed seven unused Unsplash photographs and their responsive copies.

### Publishing

- Renamed the Pages workflow to `pages.yml`. It now reads the base path and address from GitHub Pages, so a fork publishes without edits. `SITE_BASE_PATH` and `SITE_URL` repository variables override them.
- Sorted the responsive-image manifest so it is identical on every platform.
- Flattened Next.js segment-prefetch files after Windows builds, where they were written to nested folders the browser never requests.
- Served `.txt` route payloads as `text/plain` in the local test server, which fixes full page reloads during client navigation.

### Fixes

- Kept hanging opening quote marks visible in the scrolling project summary, which had clipped them.

### Documentation

- Rewrote the README and moved the reference into `docs/`: getting started, content, customizing and publishing. `TECHNICAL.md` is gone.

### Also in 2.0.0 (first prepared as 2.0.0-alpha.1, never released)

- Added strict content validation with actionable project and field errors.
- Hardened image-detail focus handling and project keyboard navigation.
- Removed scroll-dependent project-media opacity and reduced homepage preload competition.
- Added complete About-page social metadata and aligned dependency security baselines.
- Defined the trusted-Markdown boundary and the supported responsive-image authoring contract.
- Sanitized rendered Markdown and made content schemas reject unknown or malformed authoring fields.
- Added mobile image detail with visible navigation, position announcements, and WCAG-targeted browser coverage.
- Added pull-request quality checks and stricter static-export asset and fragment verification.
- Added a persistent light/dark palette toggle.
- Corrected client navigation so project-subpath deployments apply the base path exactly once.

## 1.0.0 — 2026-08-14

- Added a verified static-export pipeline and automated GitHub Pages demo deployment.
- Added project-subpath support for routes, responsive images, hosted media, icons, and metadata.
- Added scheduled dependency auditing and production-audit checks.
- Documented the template’s deployment, content model, and production lineage.
- Preserved the existing visual system and demonstration content.
