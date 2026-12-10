# Make Placid

Make Placid is a portfolio template for designers, art directors and small studios. I built it to publish my own work at [maxpfennig.haus](https://maxpfennig.haus), and this is the open version: the same structure, with neutral type and colour and three demo projects.

**[See the demo](https://maxpfennig.haus/make-placid-portfolio/)** · **[See it in use](https://maxpfennig.haus)** · **[Use this template](https://github.com/new?template_name=make-placid-portfolio&template_owner=mxpf)**

![The Make Placid demo homepage: the name in Instrument Serif, a short introduction, and the first project thumbnail](docs/preview.png)

Each project gets a page with a short description beside the work: images, rows and grids, video, YouTube films and HTML5 banners. On a phone it all falls into one column. You write in plain text files, and the result is a static site you can host for free on GitHub Pages.

It suits people who would rather edit a few text files than run a content system, and who are comfortable with a terminal for setup. There's no admin screen and no database.

## Quick start

1. Select **[Use this template](https://github.com/new?template_name=make-placid-portfolio&template_owner=mxpf)** to make your own repository, then clone it and run `npm ci` and `npm run dev`.
2. Put your name and contact details in `content/site.yml` and your biography in `content/about.md`.
3. Make a folder in `content/projects/` for each project, and put its images in `public/images/`.
4. In your repository's **Settings → Pages**, choose **GitHub Actions** as the source, then push to `main`.

The site publishes at your Pages address with nothing else to configure. [Getting started](docs/getting-started.md) goes step by step.

## Making it yours

- **Fonts.** Text is set in Instrument Sans and your name in Instrument Serif. Swap either for your own files or a font kit such as Adobe Fonts with three lines in `site.yml`.
- **Colours.** Thirteen colour roles, each with a light and a dark value, in one file.
- **Projects.** Order, captions, crops, greyscale or colour, and pages you share by direct link only.

[Customizing](docs/customizing.md) covers type, colour and layout. [Content](docs/content.md) lists every field. [Publishing](docs/publishing.md) covers custom domains and other hosts.

## What's included

- Homepage, project pages and an About page
- Enlarged image views, swipe galleries on phones, and keyboard navigation throughout
- Light and dark themes, and a Motion switch that respects reduced-motion settings
- Videos that load only when someone is about to watch them
- WebP images in several sizes, made at build time
- Content checks that name the file and field when something is wrong
- Browser and accessibility tests, and a GitHub Pages workflow

## Licence

The code is under the [MIT License](LICENSE). Instrument Sans and Instrument Serif are under the [SIL Open Font License](app/fonts/OFL-InstrumentSans.txt). The demo photographs and films have their own terms, listed in the [third-party notices](THIRD_PARTY_NOTICES.md) and [image credits](content/image-credits.md). Replace them before you publish.

The projects, writing and fonts on maxpfennig.haus are mine or licensed to me, and aren't part of the template.

Changes are in the [changelog](CHANGELOG.md). This is a 2.0 alpha, so content fields may still change.
