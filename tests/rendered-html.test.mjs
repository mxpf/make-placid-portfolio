import { parse } from "yaml";
import { renderInlineMarkdown } from "../lib/markdown.ts";
import { parseProjectFile } from "@make-placid/core/projects";

import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import test from "node:test";

const settings = parse(await readFile(new URL("../content/site.yml", import.meta.url), "utf8"));
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || settings.url).replace(/\/+$/, "");
const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#x27;");
const templateRoot = new URL("../", import.meta.url);
const previewRoot = new URL("../app/_sites-preview/", import.meta.url);

async function render(pathname = "/") {
  const relativePath = pathname === "/"
    ? "index.html"
    : pathname.includes(".")
      ? pathname.replace(/^\/+/, "")
      : `${pathname.replace(/^\/+|\/+$/g, "")}/index.html`;
  const body = await readFile(new URL(`../out/${relativePath}`, import.meta.url), "utf8");
  const contentType = pathname.endsWith(".xml")
    ? "application/xml"
    : pathname.endsWith(".txt")
      ? "text/plain"
      : "text/html";
  return new Response(body, { status: 200, headers: { "content-type": contentType } });
}

async function collectFiles(directory, extension) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const target = new URL(entry.name, directory);
    if (entry.isDirectory()) {
      target.pathname += "/";
      files.push(...await collectFiles(target, extension));
    } else if (entry.name.endsWith(extension)) {
      files.push(target);
    }
  }

  return files;
}

// The stylesheet is split across app/styles/; tests read it in cascade order.
async function readStyles(file = new URL("../app/globals.css", import.meta.url)) {
  const css = await readFile(file, "utf8");
  const parts = await Promise.all([...css.matchAll(/@import "(\.[^"]+)";/g)].map(([statement, target]) =>
    readStyles(new URL(target, file)).then((inlined) => [statement, inlined]),
  ));
  return parts.reduce((result, [statement, inlined]) => result.replace(statement, inlined), css);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getMetaContent(html, attribute, value) {
  const match = html.match(new RegExp(
    `<meta (?=[^>]*\\b${attribute}="${escapeRegExp(value)}")(?=[^>]*\\bcontent="([^"]*)")[^>]*>`,
    "i",
  ));
  assert.ok(match, `Missing ${attribute}="${value}" metadata`);
  return match[1];
}

test("server-renders the portfolio home page", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.ok(html.includes(`<title>${escape(settings.name)}</title>`));
  assert.ok(html.includes(`>${escape(settings.name)}</a>`));
  assert.ok(html.includes(`>${escape(settings.aboutLabel)}</a>`));
  assert.equal((html.match(/href="\/projects\/project-\d{2}\/"/g) ?? []).length, 3);
  assert.match(html, /srcSet="\/images\/responsive\/unsplash\//);
  if (settings.homepageTitle || settings.homepageIntro) assert.ok(html.includes(`id="home-intro-title">${escape(settings.homepageTitle ?? settings.name)}</h1>`));
  if (settings.homepageIntro) assert.ok(html.includes(renderInlineMarkdown(settings.homepageIntro)));
  assert.match(html, /class="home-project home-project--lead"/);
  assert.doesNotMatch(html, /class="home-project[^"]*"[^>]*data-reveal/);
  assert.equal((html.match(/class="home-project-label"/g) ?? []).length, settings.showProjectLabels ? 3 : 0);
  assert.equal((html.match(/class="home-project-subtitle"/g) ?? []).length, settings.showProjectLabels ? 3 : 0);
  assert.equal((html.match(/class="home-project-image home-project-image--rollover"/g) ?? []).length, 1);
  assert.match(html, /rel="icon"/);
  assert.ok(html.includes(`<html lang="${escape(settings.language ?? "en")}"`));
  const rootClasses = html.match(/<html lang="[^"]+" class="([^"]+)" data-theme="light">/)?.[1].split(/\s+/);
  assert.ok(rootClasses, "The document applies a font class");
  const stylesheets = [...html.matchAll(/<link rel="stylesheet" href="(\/_next\/static\/[^"?#]+\.css)"/g)];
  const compiledStyles = await Promise.all(stylesheets.map(([, href]) =>
    readFile(new URL(`out${href}`, templateRoot), "utf8"),
  ));
  assert.ok(rootClasses.some(className => compiledStyles.some(css =>
    new RegExp(`\\.${escapeRegExp(className)}\\s*\\{\\s*--font-instrument-sans\\s*:`).test(css),
  )), "A class applied to the document defines the exported Instrument Sans variable");
  assert.match(html, /<link rel="preload" href="\/_next\/static\/media\/[^"]+\.woff2" as="font" crossorigin="" type="font\/woff2"\/>/);
  assert.match(html, /property="og:image"/);
  if (settings.homepageTitle || settings.homepageIntro) assert.match(html, /<section class="home-intro" aria-labelledby="home-intro-title">/);
  assert.doesNotMatch(html, /<section class="home-intro"[^>]*data-reveal/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("server-renders project, about, and not-found routes", async () => {
  const [projectResponse, fallbackSocialResponse, aboutResponse, notFoundResponse] = await Promise.all([
    render("/projects/project-03"),
    render("/projects/project-02"),
    render("/about"),
    render("/404.html"),
  ]);

  assert.equal(projectResponse.status, 200);
  assert.equal(fallbackSocialResponse.status, 200);
  assert.equal(aboutResponse.status, 200);
  assert.equal(notFoundResponse.status, 200);

  const [projectHtml, fallbackSocialHtml, aboutHtml, notFoundHtml] = await Promise.all([
    projectResponse.text(),
    fallbackSocialResponse.text(),
    aboutResponse.text(),
    notFoundResponse.text(),
  ]);

  assert.match(projectHtml, /Project 03 — Complete Case Study/);
  assert.match(projectHtml, /class="video-poster"/);
  assert.match(projectHtml, /eRsGyueVLvQ/);
  assert.match(projectHtml, /\/images\/unsplash\/xVyR9Tkl23c\.jpg/);
  assert.match(projectHtml, /<h2>Project information<\/h2>/);
  assert.match(projectHtml, /<blockquote>/);
  assert.match(projectHtml, /href="https:\/\/example\.com"/);
  assert.match(projectHtml, /class="project-evidence"/);
  assert.match(projectHtml, /class="media-frame image-row/);
  assert.match(projectHtml, /accessible playback controls/);
  assert.match(projectHtml, /selected detail views/);
  assert.match(projectHtml, /href="\/projects\/project-02\/"[^>]*>Previous/);
  assert.doesNotMatch(projectHtml, /Next —/);
  assert.match(fallbackSocialHtml, /href="\/projects\/project-01\/"[^>]*>Previous/);
  assert.match(fallbackSocialHtml, /href="\/projects\/project-03\/"[^>]*>Next/);
  assert.equal(
    getMetaContent(projectHtml, "property", "og:image"),
    siteUrl + "/social/projects/project-03.png",
  );
  assert.equal(getMetaContent(projectHtml, "property", "og:image:width"), "1200");
  assert.equal(getMetaContent(projectHtml, "property", "og:image:height"), "630");
  assert.equal(getMetaContent(projectHtml, "name", "twitter:image"), siteUrl + "/social/projects/project-03.png");
  assert.equal(getMetaContent(projectHtml, "name", "twitter:image:width"), "1200");
  assert.equal(getMetaContent(projectHtml, "name", "twitter:image:height"), "630");
  assert.equal(
    getMetaContent(fallbackSocialHtml, "property", "og:image"),
    siteUrl + "/og.png",
  );
  assert.equal(getMetaContent(fallbackSocialHtml, "property", "og:image:width"), "1200");
  assert.equal(getMetaContent(fallbackSocialHtml, "property", "og:image:height"), "630");
  assert.equal(getMetaContent(fallbackSocialHtml, "name", "twitter:image"), siteUrl + "/og.png");
  assert.match(projectHtml, /aria-label="Play Sintel, an open movie by the Blender Foundation"/);
  assert.doesNotMatch(projectHtml, /youtube-nocookie\.com\/embed/);
  assert.doesNotMatch(projectHtml, /M7lc1UVf-VE|Google Developers/);
  assert.ok(aboutHtml.includes(`<button id="site-about-close" class="site-link" type="button">${escape(settings.closeLabel)}</button>`));
  assert.match(aboutHtml, /portfolio template for designers, artists, photographers, architects, and creative practices/);
  assert.match(aboutHtml, /<span class="hanging-quote">“<\/span>/);
  assert.ok(aboutHtml.includes(`<h1 class="visually-hidden">${escape(settings.aboutLabel)}</h1>`));
  assert.match(notFoundHtml, /404 — Page not found\./);
  assert.match(notFoundHtml, /Return home\./);
});

test("ships reusable, accessible media interaction configuration", async () => {
  const [html, component, videoPlayer, schema, contentLibrary, styles, tokens, readme] = await Promise.all([
    render("/projects/project-03").then((response) => response.text()),
    readFile(new URL("../components/ProjectExperience.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/VideoPlayer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../lib/content-schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/content.ts", import.meta.url), "utf8"),
    readStyles(),
    readFile(new URL("../app/styles/tokens.css", import.meta.url), "utf8"),
    readFile(new URL("../docs/content.md", import.meta.url), "utf8"),
  ]);

  assert.match(html, /role="region" aria-roledescription="carousel" aria-label="Selected detail views"/);
  assert.match(html, /aria-label="Open detail view: Elevated train crossing a steel bridge"/);
  assert.match(html, /<video[^>]*role="button"[^>]*tabindex="0"[^>]*aria-label="Play Mixed row motion study"/);
  assert.match(schema, /playbackRate: z\.number\(\)\.min\(0\.0625\)\.max\(16\)\.optional\(\)/);
  assert.match(schema, /mobileGalleryLabel: z\.string\(\)\.min\(1\)\.optional\(\)/);
  assert.match(contentLibrary, /playbackRate\?: number/);
  assert.match(videoPlayer, /event\.currentTarget\.playbackRate = media\.playbackRate \?\? 1/);
  assert.match(component, /media\.kind === "media-row"[\s\S]*?item\.kind === "image" && item\.detail === true/);
  assert.match(videoPlayer, /role=\{surfaceControlsPlayback \? "button" : undefined\}/);
  assert.match(videoPlayer, /preload="none"/);
  assert.match(videoPlayer, /useMotionPreference\(\)/);
  assert.match(html, /<video[^>]*preload="none"/);
  assert.doesNotMatch(html, /<video[^>]*\ssrc="https:\/\/interactive-examples/);
  assert.match(styles, /-webkit-tap-highlight-color: var\(--tap-highlight\)/);
  assert.match(styles, /\.mobile-swipe-gallery \.image-row-track\s*\{[^}]*width: auto;[^}]*margin-inline-end: calc\(-1 \* var\(--page-gutter\)\);[^}]*overflow-x: auto;/s);
  assert.match(styles, /\.autoplay-video video\[role="button"\]:focus-visible/);
  assert.match(tokens, /--tap-highlight: color-mix\(in srgb, var\(--faint-ink\) 18%, transparent\)/);
  assert.match(readme, /mobileGalleryLabel/);
  assert.match(readme, /playbackRate/);
});

test("publishes search-engine discovery routes", async () => {
  const [robotsResponse, sitemapResponse] = await Promise.all([
    render("/robots.txt"),
    render("/sitemap.xml"),
  ]);

  assert.equal(robotsResponse.status, 200);
  assert.equal(sitemapResponse.status, 200);

  const [robots, sitemap] = await Promise.all([
    robotsResponse.text(),
    sitemapResponse.text(),
  ]);

  assert.ok(robots.includes("Sitemap: " + siteUrl + "/sitemap.xml"));
  assert.ok(sitemap.includes(`<loc>${siteUrl}/projects/project-03</loc>`));
  assert.ok(sitemap.includes(`<loc>${siteUrl}/projects/project-01</loc>`));
});

test("ships a verified and maintainable publication path", async () => {
  const [packageJson, config, basePath, verifier, pruner, publishWorkflow, auditWorkflow, qualityWorkflow, schema, markdown, changelog, transitionLink, keyboardNavigation] = await Promise.all([
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../next.config.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/base-path.ts", import.meta.url), "utf8"),
    readFile(new URL("../scripts/verify-static-export.mjs", import.meta.url), "utf8"),
    readFile(new URL("../packages/core/media.mjs", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/dependency-audit.yml", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/quality.yml", import.meta.url), "utf8"),
    readFile(new URL("../lib/content-schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/markdown.ts", import.meta.url), "utf8"),
    readFile(new URL("../CHANGELOG.md", import.meta.url), "utf8"),
    readFile(new URL("../components/TransitionLink.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/useProjectKeyboardNavigation.ts", import.meta.url), "utf8"),
  ]);

  assert.match(packageJson, /"version": "2\.0\.0"/);
  assert.match(packageJson, /"verify:export": "node scripts\/verify-static-export\.mjs"/);
  assert.match(packageJson, /"audit:production"/);
  assert.match(config, /NEXT_PUBLIC_BASE_PATH/);
  assert.match(basePath, /withBasePath/);
  assert.match(verifier, /missing local links or assets/);
  assert.match(verifier, /\(\?:href\|src\|poster\)/);
  assert.match(pruner, /\(\?:content\|poster\)/);
  assert.match(publishWorkflow, /actions\/checkout@v7/);
  assert.match(publishWorkflow, /actions\/setup-node@v7/);
  assert.match(publishWorkflow, /actions\/configure-pages@v6/);
  assert.match(publishWorkflow, /actions\/upload-pages-artifact@v5/);
  assert.match(publishWorkflow, /actions\/deploy-pages@v5/);
  // Forks publish to their own Pages address without editing the workflow.
  assert.match(publishWorkflow, /NEXT_PUBLIC_BASE_PATH: \$\{\{ vars\.SITE_BASE_PATH \|\| steps\.pages\.outputs\.base_path \}\}/);
  assert.match(publishWorkflow, /NEXT_PUBLIC_SITE_URL: \$\{\{ vars\.SITE_URL \|\| steps\.pages\.outputs\.base_url \}\}/);
  assert.doesNotMatch(publishWorkflow, /maxpfennig\.haus|make-placid-portfolio/);
  assert.match(auditWorkflow, /schedule:/);
  assert.doesNotMatch(auditWorkflow, /continue-on-error/);
  assert.match(qualityWorkflow, /pull_request:/);
  assert.match(qualityWorkflow, /npm run test:e2e/);
  assert.match(schema, /z\.strictObject/);
  assert.match(schema, /ratio values must be greater than zero/);
  assert.match(markdown, /sanitizeHtml/);
  assert.match(markdown, /allowedSchemes/);
  assert.match(changelog, /1\.0\.0 — 2026-08-14/);
  assert.match(transitionLink, /href=\{href\}/);
  assert.doesNotMatch(transitionLink, /href=\{renderedHref\}/);
  assert.doesNotMatch(keyboardNavigation, /router\.push\(withBasePath/);
  // The Thinkinghaus palette belongs to maxpfennig.haus, not to the template.
  await assert.rejects(access(new URL("../packages/core/thinkinghaus-v0.6.css", import.meta.url)));
  await access(new URL("../public/.nojekyll", import.meta.url));
});

test("keeps configured local media and responsive-image metadata valid", async () => {
  const [projectFiles, manifestSource] = await Promise.all([
    collectFiles(new URL("../content/projects/", import.meta.url), ".md"),
    readFile(new URL("../public/images/responsive/manifest.json", import.meta.url), "utf8"),
  ]);
  const manifest = JSON.parse(manifestSource);

  for (const projectFile of projectFiles) {
    const source = await readFile(projectFile, "utf8");
    if (!parseProjectFile(source).data.published) continue;
    const mediaPaths = [...source.matchAll(/(?:src|hoverSrc|poster|socialImage):\s*"(\/[^"]+)"/g)]
      .map((match) => match[1]);
    const socialImagePaths = [...source.matchAll(/socialImage:\s*"(\/[^"]+)"/g)]
      .map((match) => match[1]);

    for (const mediaPath of mediaPaths) {
      await access(new URL("../public" + mediaPath, import.meta.url));
      if (mediaPath.startsWith("/images/") && /\.(?:jpe?g|png)$/i.test(mediaPath)) {
        assert.ok(manifest[mediaPath], mediaPath + " should have responsive variants");
      }
    }

    for (const socialImagePath of socialImagePaths) {
      const card = await readFile(new URL("../public" + socialImagePath, import.meta.url));
      assert.deepEqual(await readFile(new URL("../out" + socialImagePath, import.meta.url)), card);
      assert.equal(card.readUInt32BE(16), 1200, socialImagePath + " should be 1200px wide");
      assert.equal(card.readUInt32BE(20), 630, socialImagePath + " should be 630px tall");
    }
  }

  for (const [source, entry] of Object.entries(manifest)) {
    assert.match(entry.sourceHash, /^[a-f0-9]{64}$/, source + " should record its source hash");
    assert.ok(entry.sources.length > 0, source + " should have responsive candidates");
  }

  const htmlFiles = await collectFiles(new URL("../out/", import.meta.url), ".html");
  const posterReferences = new Set();
  for (const htmlFile of htmlFiles) {
    const html = await readFile(htmlFile, "utf8");
    for (const match of html.matchAll(/poster="([^"]+)"/g)) {
      const posterPath = match[1].split(/[?#]/, 1)[0];
      if (posterPath.startsWith("/")) posterReferences.add(posterPath);
    }
  }

  assert.ok(posterReferences.has("/images/unsplash/h2coDswHOAw.jpg"), "export should keep hosted-video poster sources");
  for (const posterPath of posterReferences) {
    await access(new URL("../out" + posterPath, import.meta.url));
  }
});

test("keeps identity copy in the content layer", async () => {
  const [page, projectPage, layout, chrome, transitionLink, scrollReveal, projectExperience, videoPlayer, styles, coreTokens, siteConfig, contentLibrary, packageJson, gitignore, envExample, manifest, license, notices] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/projects/[slug]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/SiteChrome.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/TransitionLink.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/ScrollReveal.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/ProjectExperience.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/VideoPlayer.tsx", import.meta.url), "utf8"),
    readStyles(),
    readFile(new URL("../app/styles/tokens.css", import.meta.url), "utf8"),
    readFile(new URL("../content/site.yml", import.meta.url), "utf8"),
    readFile(new URL("../lib/content.ts", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../.gitignore", import.meta.url), "utf8"),
    readFile(new URL("../.env.example", import.meta.url), "utf8"),
    readFile(new URL("../public/images/responsive/manifest.json", import.meta.url), "utf8"),
    readFile(new URL("../LICENSE", import.meta.url), "utf8"),
    readFile(new URL("../THIRD_PARTY_NOTICES.md", import.meta.url), "utf8"),
  ]);

  assert.match(page, /getCuratedProjects\(\)/);
  assert.match(projectPage, /getCuratedProjects\(\)/);
  assert.doesNotMatch(`${page}${projectPage}`, /getFeaturedProjects\(\)/);
  assert.match(layout, /getSiteConfig\(\)/);
  assert.ok(parse(siteConfig).name.trim());
  assert.equal(typeof (settings.homepageTitle ?? ""), "string");
  assert.equal(typeof (settings.homepageIntro ?? ""), "string");
  assert.ok(renderInlineMarkdown(settings.homepageIntro ?? "").length || !settings.homepageIntro);
  assert.equal(typeof (settings.showProjectLabels ?? false), "boolean");
  assert.equal(typeof (settings.socialImageAlt ?? ""), "string");
  assert.doesNotMatch(`${page}${layout}${chrome}`, /Make Placid/);
  assert.match(transitionLink, /router\.push\(href\)/);
  assert.match(contentLibrary, /getCuratedProjects/);
  assert.match(contentLibrary, /homepageIntroHtml:/);
  assert.doesNotMatch(`${transitionLink}${chrome}`, /location\.assign|window\.location\.assign|history\.back/);
  assert.match(page, /<section className="home-intro" aria-labelledby="home-intro-title">/);
  assert.doesNotMatch(page, /className="home-intro"[^>]*data-reveal/);
  assert.doesNotMatch(page, /dataReveal=/);
  for (const role of ["ground", "surface", "surface-raised", "ink", "body-ink", "quiet-ink", "faint-ink", "link", "focus", "divider", "divider-strong", "control-border", "selection"]) {
    assert.match(coreTokens, new RegExp(String.raw`:root\[data-theme="light"\] \{[^}]*--${role}: #[0-9a-f]{6};`, "s"), `light theme defines --${role}`);
    assert.match(coreTokens, new RegExp(String.raw`:root\[data-theme="dark"\] \{[^}]*--${role}: #[0-9a-f]{6};`, "s"), `dark theme defines --${role}`);
  }
  assert.doesNotMatch(coreTokens, /--th-/);
  assert.match(coreTokens, /--font-body: var\(--font-instrument-sans\)/);
  assert.match(coreTokens, /--font-display: var\(--font-instrument-serif\)/);
  assert.match(styles, /::selection\s*\{[^}]*background: var\(--selection\)/s);
  assert.match(styles, /outline: 1px solid var\(--focus\)/);
  assert.match(styles, /\.home-grid\s*\{[^}]*padding: var\(--header-height\) var\(--page-gutter\) var\(--rail-height\)/s);
  assert.match(styles, /\.home-intro\s*\{[^}]*position: sticky[^}]*grid-column: 1/s);
  assert.match(styles, /\.home-project-list\s*\{[^}]*grid-column: 2[^}]*padding-top: var\(--homepage-project-start\)/s);
  assert.match(styles, /\.home-project--has-rollover:hover/s);
  assert.match(styles, /\.home-project-media img\s*\{[^}]*opacity: 1[^}]*transition:\s*filter 480ms ease,\s*transform 520ms cubic-bezier\(0\.22, 1, 0\.36, 1\),\s*opacity 420ms ease/s);
  assert.match(styles, /\.home-project:hover \.home-project-media img,\s*\.home-project:focus-visible \.home-project-media img\s*\{[^}]*opacity: var\(--homepage-thumbnail-hover-opacity\)[^}]*transform: scale\(1\.025\)[^}]*transition-duration: 240ms, 360ms, 240ms/s);
  assert.match(styles, /\.home-project-subtitle\s*\{[^}]*transition: color 360ms ease/s);
  assert.match(styles, /@media \(hover: none\), \(pointer: coarse\)\s*\{[\s\S]*?\.home-project img,[\s\S]*?\.home-project-media img\s*\{[^}]*filter: none[^}]*opacity: 1/s);
  assert.doesNotMatch(styles, /\.home-project:hover \.home-project-media img\s*\{[^}]*opacity: 0\.9/s);
  assert.match(styles, /--homepage-project-start: calc\(54dvh - var\(--header-height\)\)/);
  assert.doesNotMatch(styles, /--homepage-content-opacity/);
  assert.doesNotMatch(scrollReveal, /homepage-content-opacity|window\.scrollY/);
  assert.match(styles, /--reveal-distance: 4px/);
  assert.match(styles, /--reveal-opacity-duration: 180ms/);
  assert.match(styles, /--reveal-movement-duration: 180ms/);
  assert.match(styles, /--reveal-stagger: 20ms/);
  assert.match(scrollReveal, /getPropertyValue\("--reveal-stagger"\)\) \|\| 20/);
  assert.match(styles, /@keyframes homepage-intro-entry-reveal\s*\{[\s\S]*?opacity: 0[\s\S]*?transform: translateY\(var\(--reveal-distance\)\)[\s\S]*?opacity: 1[\s\S]*?transform: translateY\(0\)/s);
  assert.match(styles, /@media \(prefers-reduced-motion: no-preference\)\s*\{[\s\S]*?\.home-intro h1,\s*\.home-intro p\s*\{[^}]*animation: homepage-intro-entry-reveal var\(--reveal-opacity-duration\) ease-out both/s);
  assert.match(styles, /\.home-intro p\s*\{[^}]*animation-delay: var\(--reveal-stagger\)/s);
  assert.match(styles, /--homepage-lead-opacity-rest: 1/);
  assert.match(styles, /--homepage-lead-reveal-delay: 120ms/);
  assert.match(styles, /--homepage-lead-reveal-opacity-duration: 480ms/);
  assert.match(styles, /--homepage-lead-reveal-movement-duration: 650ms/);
  assert.match(styles, /\.home-project--lead\s*\{[^}]*will-change: opacity, transform[^}]*homepage-lead-opacity-in[^}]*homepage-lead-movement-in/s);
  assert.doesNotMatch(styles, /\.home-project--lead \.home-project-media\s*\{[^}]*homepage-lead-movement-in/s);
  assert.match(styles, /\.site-header\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\) max-content[^}]*gap: var\(--spacing-1\)/s);
  assert.match(styles, /\.site-name,\s*\.site-action\s*\{[^}]*min-width: 0/s);
  assert.match(styles, /\.project-layout\s*\{[^}]*animation: project-page-in/s);
  assert.match(styles, /\.project-layout\s*\{[^}]*padding: var\(--header-height\) var\(--page-gutter\) 0/s);
  assert.match(styles, /\.project-summary\s*\{[^}]*bottom: 0[^}]*max-height: calc\(100dvh - var\(--header-height\)\)[^}]*padding-bottom: var\(--spacing-2\)/s);
  assert.match(styles, /\.project-summary\[data-scrollable="true"\]\[data-scroll-end="false"\]::after\s*\{[^}]*opacity: 1/s);
  assert.match(projectExperience, /summary\.dataset\.scrollable = String\(scrollable\)/);
  assert.match(styles, /body:has\(\.project-layout\) \.bottom-rail\s*\{[^}]*display: none/s);
  assert.equal((styles.match(/\.project-layout\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\)[^}]*grid-auto-rows: min-content[^}]*row-gap: var\(--spacing-3\)/gs) ?? []).length, 2);
  assert.equal((styles.match(/\.project-media-column > \.project-lead-media\s*\{[^}]*order: 2[^}]*margin-bottom: 0/gs) ?? []).length, 2);
  assert.equal((styles.match(/\.project-evidence\s*\{[^}]*order: 3[^}]*margin: 0/gs) ?? []).length, 2);
  assert.equal((styles.match(/\.project-summary-body\s*\{[^}]*order: 4[^}]*text-wrap: pretty/gs) ?? []).length, 2);
  assert.match(styles, /\.project-navigation\s*\{/);
  assert.match(styles, /\.image-grid\s*\{/);
  assert.match(styles, /\.image-row-track\s*\{/);
  assert.match(styles, /\.html5-banner-frame\s*\{/);
  assert.match(styles, /\.reveal-ready \[data-reveal\]/);
  assert.match(styles, /html:has\(body\.detail-open\),\s*body\.detail-open\s*\{[^}]*overscroll-behavior: none/s);
  assert.match(styles, /\.detail-layer\s*\{[^}]*inset: var\(--header-height\) 0 0[^}]*overscroll-behavior: none/s);
  assert.match(styles, /\.detail-layer:focus\s*\{[^}]*outline: none/s);
  assert.match(styles, /\.detail-navigation\s*\{/);
  assert.doesNotMatch(styles, /\.detail-layer\s*\{[^}]*display: none/s);
  assert.match(styles, /\.project-summary a:visited,[\s\S]*?\.home-intro a:visited\s*\{[^}]*color: var\(--link\)[^}]*text-decoration-line: underline/s);
  assert.match(styles, /\.home-intro a:hover\s*\{[^}]*color: var\(--link-hover\)/s);
  assert.match(styles, /\.not-found-link:visited\s*\{[^}]*color: var\(--link\)/s);
  assert.match(styles, /--nested-list-parent-gap: 4px/);
  assert.match(styles, /--nested-list-sibling-gap: 6px/);
  assert.match(styles, /--nested-list-following-gap: 18px/);
  assert.match(styles, /li > :is\(ul, ol\)[\s\S]*?margin-top: var\(--nested-list-parent-gap\)[^}]*margin-bottom: 0/s);
  assert.match(styles, /li > :is\(ul, ol\) > li \+ li[\s\S]*?margin-top: var\(--nested-list-sibling-gap\)/s);
  assert.match(styles, /li:has\(> :is\(ul, ol\)\) \+ li[\s\S]*?margin-top: var\(--nested-list-following-gap\)/s);
  assert.match(styles, /\.project-navigation a\s*\{[^}]*text-decoration-color: transparent[^}]*text-decoration-color 180ms ease/s);
  assert.match(styles, /\.project-navigation a:hover\s*\{[^}]*text-decoration-color: color-mix\(in srgb, currentColor 45%, transparent\)/s);
  assert.doesNotMatch(styles, /\.project-navigation a\s*\{[^}]*transform:/s);
  assert.match(layout, /import localFont from "next\/font\/local"/);
  assert.match(layout, /const instrumentSans = localFont/);
  assert.match(layout, /path: "\.\/fonts\/InstrumentSans-Variable\.woff2"/);
  assert.match(layout, /weight: "400 700"/);
  assert.match(layout, /path: "\.\/fonts\/InstrumentSerif-Regular\.woff2"/);
  assert.match(layout, /variable: "--font-instrument-serif"/);
  assert.match(layout, /variable: "--font-instrument-sans"/);
  assert.match(layout, /fallback: \["Arial", "Helvetica"\]/);
  assert.match(layout, /adjustFontFallback: "Arial"/);
  assert.match(layout, /display: "swap"/);
  assert.match(layout, /preload: true/);
  assert.match(layout, /instrumentSans\.variable/);
  assert.match(layout, /className=\{htmlClassName\}/);
  assert.match(layout, /withBasePath\("\/fonts\/portfolio-custom\.woff2"\)/);
  assert.match(styles, /html\s*\{[^}]*font-family: var\(--font-body\)/s);
  assert.match(styles, /\.site-name\s*\{[^}]*font-family: var\(--font-display\)/s);
  assert.match(styles, /html\.custom-font\s*\{[^}]*--font-body: "Portfolio Custom", var\(--font-instrument-sans\)/s);
  assert.doesNotMatch(styles, /font-family: "Instrument Sans";[\s\S]*?InstrumentSans-Regular\.woff2/s);
  assert.match(videoPlayer, /function VideoControls/);
  assert.equal((videoPlayer.match(/<VideoControls/g) ?? []).length, 1);
  assert.equal((videoPlayer.match(/className="video-control-group"/g) ?? []).length, 1);
  assert.match(layout, /id="motion-preference-bootstrap"/);
  assert.match(styles, /html\[data-motion="off"\] \*/);
  assert.match(layout, /NEXT_PUBLIC_PORTFOLIO_CUSTOM_FONT/);
  assert.match(gitignore, /public\/fonts\/portfolio-custom\.woff2/);
  assert.match(gitignore, /\/tmp\//);
  assert.match(envExample, /NEXT_PUBLIC_PORTFOLIO_CUSTOM_FONT=false/);
  assert.match(envExample, /NEXT_PUBLIC_SHOW_PROJECT_LABELS=false/);
  assert.match(manifest, /\/images\/responsive\/unsplash\//);
  assert.match(manifest, /"sourceHash": "[a-f0-9]{64}"/);
  assert.match(license, /MIT License/);
  assert.match(notices, /SIL Open Font License 1\.1/);
  assert.match(packageJson, /"images": "node scripts\/generate-responsive-images\.mjs"/);
  assert.match(packageJson, /mxpf-write-placid-core-1\.6\.0\.tgz/);
  assert.doesNotMatch(styles, /@mxpf\/write-placid-core\/article-layout\.css/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);

  await access(new URL("../app/fonts/InstrumentSans-Variable.woff2", import.meta.url));
  await access(new URL("../app/fonts/InstrumentSerif-Regular.woff2", import.meta.url));
  await access(new URL("../app/fonts/OFL-InstrumentSans.txt", import.meta.url));
  await access(new URL("../app/fonts/OFL-InstrumentSerif.txt", import.meta.url));
  await assert.rejects(access(new URL("../public/fonts/UntitledSansWeb-Regular.woff2", import.meta.url)));
  await assert.rejects(access(new URL("SkeletonPreview.tsx", previewRoot)));
  await assert.rejects(access(new URL("preview.css", previewRoot)));
  await assert.rejects(access(new URL("public/_sites-preview", templateRoot)));
});
