# Getting started

## What you need

- [Node.js](https://nodejs.org/) 22.13.0 or newer, which includes npm
- Git
- A GitHub account if you want to publish with GitHub Pages

## Make your copy

Select **[Use this template](https://github.com/new?template_name=make-placid-portfolio&template_owner=mxpf)** to create a repository of your own, then clone it and start the local server.

```bash
git clone --config core.autocrlf=false https://github.com/YOUR-NAME/YOUR-REPOSITORY.git
cd YOUR-REPOSITORY
npm ci
npm run dev
```

Open the address the terminal prints. The page reloads as you edit.

The `core.autocrlf=false` setting keeps line endings as LF on Windows. If the build stops with "Project files must begin with YAML frontmatter", a `project.md` file has picked up CRLF line endings.

## Where things go

| Folder | What it holds |
| --- | --- |
| `content/site.yml` | Your name, address, contact details and labels |
| `content/about.md` | The About page |
| `content/projects/` | One folder per project, each with a `project.md` |
| `public/images/` | Photographs and stills; WebP copies are made at build time |
| `public/videos/`, `public/embeds/` | Hosted video files and HTML5 banners |
| `app/styles/site.css` | Your own style changes |

[Content](content.md) explains every field. [Customizing](customizing.md) covers type, colour and layout.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the local server |
| `npm run images` | Make responsive WebP copies of the images in `public/images/` |
| `npm run build` | Build the static site into `out/` |
| `npm run verify:export` | Check `out/` for missing pages, links and files |
| `npm test` | Build, verify, and check the rendered pages |
| `npm run test:e2e` | Run the browser and accessibility tests against `out/` |
| `npm run test:all` | `npm test`, then the browser tests |
| `npm run lint` | Check the source files |
| `npm run typecheck` | Check the TypeScript |
| `npm run audit:production` | Audit the dependencies the published site uses |
| `npm run audit:full` | Audit every dependency, including development tools |

The browser tests use your installed Chrome locally and Chromium in GitHub Actions. Run them with `NEXT_PUBLIC_BASE_PATH` empty.

## Before you publish

- Replace the sample name, biography, email address and project text.
- Replace the demo photographs and video embeds, and update [`content/image-credits.md`](../content/image-credits.md) for anything you keep.
- Replace `public/og.png`, `public/favicon.png` and `public/apple-touch-icon.png`.
- Set `url`, `language`, `locale`, `keywords` and `socialImageAlt` in `content/site.yml`.
- Give every meaningful image accurate alternative text.
- Run `npm run lint`, `npm run typecheck` and `npm run test:all`.

Then follow [Publishing](publishing.md).
