import assert from "node:assert/strict";
import { access, cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";
import { generateImages, pruneImages } from "@make-placid/core/media";
import { parseProjectFile, publishedProjects, listedProjects } from "@make-placid/core/projects";
import { responsiveSource } from "@make-placid/core/reader";
import { flattenSegments } from "@make-placid/core/segments";

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), "portfolio-"));
  sharp.cache(false);
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 3 }));
  for (const dir of ["public/images", "content/projects/example", "public/social/projects"]) {
    await mkdir(path.join(root, dir), { recursive: true });
  }
  return root;
}

test("project identity, order and visibility survive Windows line endings", () => {
  const source = "---\r\npublished: true\r\n---\r\nCafé\r\n";
  assert.deepEqual(parseProjectFile(source), { data: { published: true }, content: "Café\r\n" });
  assert.throws(() => parseProjectFile("no frontmatter"), /frontmatter/);
  const first = { slug: "one", order: 1, published: true };
  const second = { slug: "two", order: 2, published: true, featured: false };
  const projects = publishedProjects([second, { ...first, published: false }, first]);
  assert.deepEqual(projects, [first, second]);
  assert.deepEqual(listedProjects(projects), [first]);
  assert.throws(() => publishedProjects([first, first]), /Duplicate project order/);
});

test("rotate before sizing, preserve mounted metadata and withhold withdrawn work", async t => {
  const root = await fixture(t);
  const file = path.join(root, "content/projects/example/project.md");
  const source = "---\r\npublished: true\r\nsrc: /images/work.jpg\r\n---\r\n";
  await writeFile(file, source);
  await sharp({ create: { width: 20, height: 40, channels: 3, background: "red" } })
    .jpeg().withMetadata({ orientation: 6 }).toFile(path.join(root, "public/images/work.jpg"));
  await writeFile(path.join(root, "public/images/unlisted.svg"), "private");
  await writeFile(path.join(root, "public/social/projects/draft.png"), "private");
  await generateImages(root);
  const manifest = JSON.parse(await readFile(path.join(root, "public/images/responsive/manifest.json")));
  const entry = manifest["/images/work.jpg"];
  assert.deepEqual([entry.width, entry.height], [40, 20]);
  const image = await sharp(await readFile(path.join(root, "public", entry.sources[0].src))).metadata();
  assert.deepEqual([image.width, image.height], [40, 20]);
  assert.equal(responsiveSource(entry, "", src => "/folio" + src).srcSet, "/folio/images/responsive/work-40.webp 40w");
  await cp(path.join(root, "public"), path.join(root, "out"), { recursive: true });
  await writeFile(path.join(root, "out/index.html"), '<meta content="https://example.com/folio/images/work.jpg">');
  await pruneImages(root, { basePath: "/folio", projectCards: true });
  await access(path.join(root, "out/images/work.jpg"));
  for (const name of ["images/unlisted.svg", "social/projects/draft.png", "images/responsive/manifest.json"]) {
    await assert.rejects(access(path.join(root, "out", name)), { code: "ENOENT" });
  }
  await writeFile(file, source.replace("true", "false"));
  await pruneImages(root, { basePath: "/folio" });
  for (const name of ["images/work.jpg", "images/responsive/work-40.webp"]) {
    await assert.rejects(access(path.join(root, "out", name)), { code: "ENOENT" });
  }
  await access(path.join(root, "public/images/work.jpg"));
});

test("conflicting image and export names stop before overwriting files", async t => {
  const root = await fixture(t);
  await writeFile(path.join(root, "content/projects/example/project.md"),
    "---\npublished: true\n---\n/images/same.jpg /images/same.png");
  for (const ext of ["jpg", "png"]) await writeFile(path.join(root, "public/images/same." + ext), "original");
  await assert.rejects(generateImages(root), /Two source images/);
  await mkdir(path.join(root, "out/__next.about"), { recursive: true });
  const target = path.join(root, "out/__next.about.page.txt");
  await writeFile(target, "previous");
  await writeFile(path.join(root, "out/__next.about/page.txt"), "new");
  await assert.rejects(flattenSegments(path.join(root, "out")), /Duplicate segment/);
  assert.equal(await readFile(target, "utf8"), "previous");
});
