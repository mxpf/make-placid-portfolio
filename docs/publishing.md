# Publishing

`npm run build` writes a static site to `out/`. It needs no database or server, so any static host will do. The template includes a GitHub Pages workflow that does the whole job.

## Shared portfolio code

The starter uses the local `@make-placid/core` package in `packages/core`. It owns project visibility and ordering, responsive media, motion preferences, reveal timing and Windows export paths. The app supplies the content, layout, image sizes, motion key and site URL. Update those in the app. Never copy a client portfolio or a private branch into the public template. A draft flag affects the export only. Git history still contains tracked drafts and originals.

For a shared change, increment the core version and update the local lockfile. Run `npm ci` and `npm run check`. Pack only `packages/core` with `npm pack ./packages/core --pack-destination <private-checkout>/vendor`. Install that archive in the consumer and record the source commit. Run `npm run check:installation -- <private-checkout>` here with a disposable trusted checkout. This performs a clean consumer install, checks that the package files match, runs the template checks and requires the portfolio release tests. Public CI needs no access to private source.

Compare the export to the last good build before release. Restore the previous consumer archive, dependency, lockfile and adapters together to roll back. Neither check publishes anything.

## GitHub Pages

1. In your repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Push to `main`.

The [Pages workflow](../.github/workflows/pages.yml) tests the site, builds it for your Pages address and publishes it. You don't need to edit it. It asks GitHub for the address, so the same file works for `your-name.github.io/repository`, for `your-name.github.io`, and for a custom domain.

### A custom domain

Add the domain under **Settings → Pages → Custom domain** and follow GitHub's [DNS instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site). No `CNAME` file is needed. The next push builds the site for the new address.

### Overriding the address

If GitHub's address isn't the one you want in links and share previews, set repository variables under **Settings → Secrets and variables → Actions → Variables**:

| Variable | Example | Use |
| --- | --- | --- |
| `SITE_BASE_PATH` | `/portfolio` | The path the site lives under. Leave it unset at the root of a domain. |
| `SITE_URL` | `https://portfolio.example.com` | The full public address, used for canonical links, the sitemap and share images. |

## Other hosts

Build with the same settings your host will serve, check the result, then upload the contents of `out/`.

```bash
npm run build
npm run verify:export
```

At the root of a domain, set `url` in `content/site.yml` and leave `NEXT_PUBLIC_BASE_PATH` empty. Under a path, set both variables in your shell or your host's build settings before building and verifying.

```dotenv
NEXT_PUBLIC_BASE_PATH=/portfolio
NEXT_PUBLIC_SITE_URL=https://example.com/portfolio
```

`NEXT_PUBLIC_SITE_URL` overrides `url` from `content/site.yml`.

Two hosting details matter for client-side navigation:

- Serve `.txt` files as `text/plain`. Next.js fetches page data from them and treats any other type as a failure, which turns every link into a full page load. Most hosts do this already; `scripts/serve-static.mjs` shows the setting.
- Serve folders with trailing slashes (`/about/` → `/about/index.html`). GitHub Pages, Netlify and Cloudflare Pages do.

## Dependency checks

[`quality.yml`](../.github/workflows/quality.yml) runs lint, type checks, the HTML and browser tests and both audits on every pull request. [`dependency-audit.yml`](../.github/workflows/dependency-audit.yml) audits the dependencies every Monday. Neither publishes anything.
