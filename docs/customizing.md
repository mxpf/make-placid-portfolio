# Customizing

Make Placid's look comes from a short list of design tokens in [`app/styles/tokens.css`](../app/styles/tokens.css). Components only use those names, so changing a token changes it everywhere.

Put your changes in [`app/styles/site.css`](../app/styles/site.css). It loads last, so it wins over everything else, and keeping your work in one file makes it easier to take later template updates.

```css
/* app/styles/site.css */
:root {
  --font-size-display: 28px;
  --thumbnail-ratio: 4 / 3;
}

:root,
:root[data-theme="light"] {
  --ground: #fffdf8;
  --focus: #b4441f;
}
```

## Fonts

Two tokens set the type:

| Token | Used for | Default |
| --- | --- | --- |
| `--font-body` | All text | [Instrument Sans](https://github.com/Instrument/instrument-sans), a variable font from 400 to 700 |
| `--font-display` | Your name in the header | [Instrument Serif](https://github.com/Instrument/instrument-serif) |

Both are under the SIL Open Font License and ship in [`app/fonts/`](../app/fonts/) with their licences. Next.js serves them from your own site, so there are no requests to a font service.

`--font-size-body`, `--line-height-body` and `--font-size-display` set the sizes.

### Use a font kit

If your fonts come from a web font service such as Adobe Fonts, add its stylesheet and family names to `content/site.yml`:

```yaml
fonts:
  stylesheet: "https://use.typekit.net/your-kit-id.css"
  body: '"your-text-font", var(--font-instrument-sans), sans-serif'
  display: '"your-name-font", var(--font-instrument-serif), serif'
```

The build adds the stylesheet to every page and sets the two tokens. Each part is optional: set only `display` to change just your name. Keep Instrument at the end of each list so text still renders while the kit loads. The stylesheet must be an `https` address, and the family lists may contain only names, quotes, commas and `var(...)`.

### Use a font file you're licensed to self-host

Put a regular-weight WOFF2 file at `public/fonts/portfolio-custom.woff2`, copy [`.env.example`](../.env.example) to `.env.local`, and set:

```dotenv
NEXT_PUBLIC_PORTFOLIO_CUSTOM_FONT=true
```

The file becomes the first choice for `--font-body`. Git ignores both `.env.local` and `portfolio-custom.woff2`, so the font stays off GitHub, but the build still copies it into `out/`. Only publish it if your licence covers web use.

To replace Instrument outright, put your files in `app/fonts/` and change the two `localFont` calls in [`app/layout.tsx`](../app/layout.tsx).

## Colours

There are thirteen colour roles, each with a light and a dark value. Visitors switch themes with the control in the header, and the site remembers their choice.

| Role | Used for |
| --- | --- |
| `--ground` | Page background |
| `--surface` | Image placeholders and quiet panels |
| `--surface-raised` | Controls and raised panels |
| `--ink` | Your name, headings and the strongest text |
| `--body-ink` | Running text |
| `--quiet-ink` | Subtitles, captions and labels |
| `--faint-ink` | Decoration only; too light for text |
| `--link` | Underlined links |
| `--focus` | The keyboard focus ring |
| `--divider` | Rules and borders |
| `--divider-strong` | Rules and borders on hover |
| `--control-border` | Outlines of form and media controls |
| `--selection` | Background of selected text |

Set the light values under `:root, :root[data-theme="light"]` and the dark ones under `:root[data-theme="dark"]`. The browser tests check contrast with axe, so `npm run test:e2e` will tell you if a combination is too faint to read.

## Layout and spacing

On a desktop, the project description takes 38% of the width and the work takes 62%. Spacing moves in steps of 12, 24 and 36 pixels. The tokens for gutters, gaps and the thumbnail shape (`--page-gutter`, `--column-gap`, `--project-gap`, `--thumbnail-ratio`, `--thumbnail-radius`) are at the end of `tokens.css`.

The rest of the styles are split by job in [`app/styles/`](../app/styles/): `base.css` for document defaults, `layout.css` for the page grid, one file per component in `components/`, and `motion.css` for transitions. Each component file holds its own tablet and phone rules.

## Motion

Page transitions, reveals and looping videos follow the visitor's reduced-motion setting. The Motion switch in the homepage introduction and under each project lets visitors turn them off on this site alone, and the choice is remembered. If the device asks for reduced motion, motion stays off and the switch is disabled.

## Projects

Replace the folders in `content/projects/` with your own, and the files in `public/images/` with your media. Organizing media by project keeps things findable:

```text
public/
  images/project-name/
  videos/project-name/
  embeds/project-name/
```

[Content](content.md) lists every project and media field.
