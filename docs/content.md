# Content

Everything a visitor reads lives in [`content/`](../content/). Settings are YAML; writing is Markdown. The build checks every field and stops with the file and field name when something is wrong, so a typo can't publish quietly.

## Site settings

[`content/site.yml`](../content/site.yml) holds the details that appear on every page.

```yaml
name: "Your Name"
description: "Selected design and creative direction."
homepageTitle: "Creative direction and selected work."
homepageIntro: "A short introduction with a [link](https://example.com)."
url: "https://portfolio.example.com"
language: "en"
locale: "en_US"
keywords:
  - "design"
  - "portfolio"
email: "studio@example.com"
location: "City, Country"
aboutLabel: "About & contact"
closeLabel: "Close"
projectsLabel: "Selected projects"
showProjectLabels: true
socialImage: "/og.png"
socialImageAlt: "Your Name — selected work"
favicon: "/favicon.png"
appleTouchIcon: "/apple-touch-icon.png"
```

`homepageIntro` accepts Markdown links. Leave out `homepageTitle` and `homepageIntro` to open the homepage on the project list.

`showProjectLabels` puts each project's label and subtitle under its thumbnail. Set it to `false` for an image-only homepage. To preview labels locally whatever the setting, put `NEXT_PUBLIC_SHOW_PROJECT_LABELS=true` in `.env.local`.

The optional `fonts` block is described in [Customizing](customizing.md#fonts).

## About page

Write [`content/about.md`](../content/about.md) in Markdown. The build replaces `{{name}}`, `{{email}}` and `{{location}}` with the values from `site.yml`.

The About page and project descriptions support paragraphs, headings up to level 3, lists, quotes, links and inline formatting. Captions and `homepageIntro` take inline formatting only: links, bold, italics and code. The build removes scripts, unsafe links and any other HTML.

## Social and icon images

- `public/og.png` is the link-preview image: 1200 × 630 pixels.
- `public/favicon.png` and `public/apple-touch-icon.png` are square.

If you rename them, update the paths in `site.yml`. To give one project its own preview, put a 1200 × 630 image in `public/social/projects/` and set `socialImage: "/social/projects/project-name.png"` in that project.

## Projects

Each project is a folder in `content/projects/` with a `project.md` inside. The folder name becomes the address: `content/projects/exhibition/project.md` is published at `/projects/exhibition/`.

The file starts with settings between `---` lines, then the description in Markdown.

```markdown
---
title: "Exhibition Identity"
homepageLabel: "Exhibition"
homepageSubtitle: "Identity and environmental graphics"
seoDescription: "An exhibition identity across print and space."
socialImage: "/social/projects/exhibition.png"
order: 1
published: true
featured: true
colorMedia: false
thumbnail:
  src: "/images/exhibition/thumbnail.jpg"
  hoverSrc: "/images/exhibition/thumbnail-hover.jpg"
  alt: "Exhibition poster on a concrete wall"
  focalX: 50
  focalY: 42
  fit: "cover"
  scale: 1
evidence:
  role: "Creative direction and design"
  mandate: "Give the exhibition a recognizable identity"
  scale: "Print, digital and environmental applications"
  outcome: "One system for the whole programme"
media:
  - kind: image
    id: "poster"
    src: "/images/exhibition/poster.jpg"
    ratio: "4 / 5"
    alt: "Black-and-white exhibition poster"
    caption: "Poster, **offset lithography**, 2026."
    captionPosition: "below"
    detail: true
---

# Exhibition Identity

A short introduction to the project.

More about the work and how it was made.
```

| Field | Notes |
| --- | --- |
| `order` | The project's place in the sequence. Give each published project its own number. |
| `published` | `false` leaves the project out of the build entirely. |
| `featured` | `false` publishes the page and lists it in the sitemap, but keeps it off the homepage and out of Previous and Next. Use it for work you share by direct link. |
| `colorMedia` | Project media is shown in greyscale unless this is `true`. |
| `homepageLabel`, `homepageSubtitle` | Optional. The homepage falls back to `title`. |
| `seoDescription`, `socialImage` | Optional. Projects use the site-wide description and image otherwise. |
| `evidence` | Optional. A short summary of role, brief, scale and outcome beside the description. |

The first item in `media` leads the page. On a desktop the description sits beside the media. On a phone, a description that starts with a level-one heading and a paragraph shows those first, then the lead media, then the rest.

### Homepage thumbnails

Thumbnails use the `--thumbnail-ratio` token, 1.618 / 1 by default, so they can use a different crop from the project page.

- `focalX` and `focalY` (0–100, centre 50) position a cropped image.
- `fit: "cover"` fills the frame; `fit: "contain"` shows the whole image. `scale` enlarges or reduces it.
- `hoverSrc` swaps in a second image on desktop hover. Touch devices show it by default.

## Media

Each entry under `media` needs an `id` that is unique within the project. Captions accept inline Markdown, and `captionPosition` places them `"above"` or `"below"`.

Paths start after `public/`: `public/images/exhibition/cover.jpg` is written `/images/exhibition/cover.jpg`. JPEG and PNG files under `public/images/` get responsive WebP copies; use sources at least as wide as they'll be shown.

### Image

```yaml
- kind: image
  id: "project-image"
  src: "/images/project/image.jpg"
  ratio: "4 / 5"
  alt: "A short visual description"
  fit: "cover"
  position: "50% 40%"
  scale: 1
  detail: true
  border: false
  caption: "An optional caption with **inline formatting**."
  captionPosition: "below"
```

Single images open in an enlarged view. Set `detail: false` to turn that off.

### Image grid

```yaml
- kind: image-grid
  id: "application-grid"
  ratio: "16 / 10"
  columns: 2
  gap: "2px"
  background: "#f0f0ed"
  border: true
  images:
    - src: "/images/project/application-a.jpg"
      alt: "First application"
    - src: "/images/project/application-b.jpg"
      alt: "Second application"
      fit: "contain"
```

Every cell shares one ratio and the columns are equal. Each image can set its own `fit`, `position` and `scale`.

<a id="mobileGalleryLabel"></a>

### Image row

```yaml
- kind: image-row
  id: "poster-row"
  gap: "24px"
  mobileGalleryLabel: "Poster series"
  caption: "A row of related work."
  images:
    - src: "/images/project/poster-a.jpg"
      alt: "First poster"
      width: 1200
      height: 1600
      detail: true
    - src: "/images/project/poster-b.jpg"
      alt: "Second poster"
      width: 1200
      height: 1600
```

`width` and `height` keep each image's proportions, so mixed shapes line up at one height. On a phone the images stack, unless you set `mobileGalleryLabel`: then they become a swipe gallery with that heading, Previous and Next buttons and keyboard control. The images run to the screen edge while the heading and buttons stay on the page grid.

`detail: true` on an image lets visitors enlarge it.

### Mixed row

```yaml
- kind: media-row
  id: "process-row"
  gap: "24px"
  items:
    - kind: image
      src: "/images/project/storyboard.jpg"
      alt: "Storyboard sequence"
      width: 16
      height: 9
      detail: true
    - kind: video
      src: "/videos/project/motion-test.mp4"
      poster: "placeholder"
      title: "Motion test"
      playbackRate: 0.75
      width: 16
      height: 9
```

A row can mix images, hosted videos and YouTube films. Videos in a row play as silent loops unless you set `autoplay: false`.

<a id="playbackRate"></a>

### Hosted video

```yaml
- kind: video
  id: "hosted-video"
  src: "/videos/project/film.mp4"
  poster: "/images/project/film-poster.jpg"
  ratio: "16 / 9"
  title: "Film title"
  autoplay: false
  controls: true
  audioControls: true
  playbackRate: 1
  caption: "An optional caption."
```

`src` is a file in `public/videos/` or an HTTPS address. `poster` is an image, or `"placeholder"` for a plain play button.

Nothing downloads until a visitor presses play, or until a looping video is about to scroll into view. Videos pause when they leave the screen or the tab is hidden.

| Setting | Result |
| --- | --- |
| *default* | A poster with a play button, then Make Placid's play and pause button. |
| `autoplay: true` | A silent loop with no visible controls. Selecting the video, or pressing Enter or Space on it, pauses and resumes it. |
| `controls: true` | Shows the play and pause button on a loop as well. |
| `controls: false` | Hides the button on any video; the video itself becomes the control. |
| `audioControls: true` | Adds a mute button beside the play button. |
| `playbackRate` | Speed, from `0.0625` to `16`. The default is `1`. |

Loops respect the visitor's reduced-motion setting and the site's Motion switch. If a file fails to load, a link to open it directly takes its place.

### YouTube

```yaml
- kind: youtube
  id: "youtube-video"
  youtubeId: "VIDEO_ID"
  poster: "/images/project/youtube-poster.jpg"
  ratio: "16 / 9"
  title: "Film title"
  caption: "An optional caption."
```

With a `poster`, YouTube's player loads only when a visitor presses play. Without one, the privacy-enhanced embed loads with the page.

### HTML5 banner

```yaml
- kind: html5
  id: "campaign-banner"
  src: "/embeds/project-banner/index.html"
  width: 970
  height: 250
  title: "Animated campaign banner"
```

Keep the banner's HTML and assets together under `public/embeds/`. It scales to the column and runs in an isolated frame that ignores pointer input.

## Responsive images

Each build makes WebP copies of the JPEG and PNG files in `public/images/` at several widths, so a phone doesn't download a desktop image. [`public/images/responsive/manifest.json`](../public/images/responsive/manifest.json) records what has been made; unchanged sources are skipped, changed ones are redone and unused copies are deleted. Commit the manifest and the copies with your images.

Your originals stay in the repository. The published site serves the copies, and leaves an original out of `out/` unless a page still links to it as a poster or share image.

`npm run images` makes the copies without a full build.
