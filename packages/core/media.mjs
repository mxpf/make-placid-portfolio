import { createHash } from "node:crypto";
import { access, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseProjectFile } from "./projects.mjs";
import sharp from "sharp";

const scannedDirectories = ["content", "app", "components", "lib"];
const scannedExtensions = new Set([".md", ".yml", ".yaml", ".ts", ".tsx", ".css", ".mjs", ".json"]);
export const imageReferencePattern = /\/images\/[^\s"'`()<>\\,]+?\.(?:png|jpe?g|webp|gif|svg|avif|mp4|webm|mov)/gi;

async function referenceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true }).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  const files = [];
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await referenceFiles(absolute));
    else if (scannedExtensions.has(path.extname(entry.name).toLowerCase())) files.push(absolute);
  }
  return files;
}

/** @returns {Promise<Set<string>>} site paths beginning with "/images/" */
export async function collectReferencedImages(root) {
  const references = new Set();
  for (const directory of scannedDirectories) {
    for (const file of await referenceFiles(path.join(root, directory))) {
      const source = await readFile(file, "utf8");
      if (file.startsWith(path.join(root, "content", "projects") + path.sep)) {
        // Side notes and unpublished manuscripts cannot authorize media for publication.
        if (path.basename(file) !== "project.md") continue;
        if (parseProjectFile(source).data?.published !== true) continue;
      }
      for (const match of source.matchAll(imageReferencePattern)) {
        if (!match[0].startsWith("/images/responsive/")) references.add(match[0]);
      }
    }
  }
  return references;
}

export async function generateImages(root, { gifStills = false } = {}) {
  const imagesRoot = path.join(root, "public", "images");
  const outputRoot = path.join(imagesRoot, "responsive");
  const widths = [480, 960, 1440];
  const supported = new Set([".jpg", ".jpeg", ".png"]);
  if (gifStills) supported.add(".gif");

  async function collectImages(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (absolute !== outputRoot) files.push(...await collectImages(absolute));
      } else if (supported.has(path.extname(entry.name).toLowerCase())) {
        files.push(absolute);
      }
    }

    return files;
  }

  async function exists(filePath) {
    try {
      await access(filePath);
      return true;
    } catch (error) {
      if (error.code === "ENOENT") return false;
      throw error;
    }
  }

  async function hashFile(filePath) {
    const contents = await readFile(filePath);
    return createHash("sha256").update(contents).digest("hex");
  }

  async function collectGeneratedImages(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        files.push(...await collectGeneratedImages(absolute));
      } else if (entry.name.endsWith(".webp")) {
        files.push(absolute);
      }
    }

    return files;
  }

  await mkdir(outputRoot, { recursive: true });

  const manifestPath = path.join(outputRoot, "manifest.json");
  const previousManifest = await readFile(manifestPath, "utf8")
    .then(JSON.parse)
    .catch((error) => {
      if (error.code === "ENOENT") return {};
      throw error;
    });
  const manifest = {};
  const referencedImages = await collectReferencedImages(root);
  const allImages = await collectImages(imagesRoot);
  // Archive images that no content or code names stay in the repository but get
  // no responsive variants and no manifest entry, so they are never published.
  const images = allImages.filter((sourcePath) =>
    referencedImages.has(`/images/${path.relative(imagesRoot, sourcePath).split(path.sep).join("/")}`));
  const expectedOutputs = new Set();
  let generated = 0;
  let reused = 0;

  const stems = new Set();
  for (const file of images) {
    const stem = file.slice(0, -path.extname(file).length).normalize("NFC").toLowerCase();
    if (stems.has(stem)) throw new Error("Two source images map to " + stem);
    stems.add(stem);
  }

  for (const sourcePath of images) {
    const original = await sharp(sourcePath).metadata();
    const metadata = original.autoOrient ?? original;
    if (!metadata.width || !metadata.height) continue;

    const relative = path.relative(imagesRoot, sourcePath);
    const parsed = path.parse(relative);
    const sourceUrl = `/images/${relative.split(path.sep).join("/")}`;
    const targetDirectory = path.join(outputRoot, parsed.dir);
    await mkdir(targetDirectory, { recursive: true });

    // GIFs can begin with a blank frame. Keep one full-size still from the middle
    // for reduced motion, and leave the original animation unchanged.
    const gif = parsed.ext.toLowerCase() === ".gif";
    const candidates = gif ? [metadata.width] : widths.filter((width) => width <= metadata.width);
    const largestTarget = widths.at(-1);
    if (
      largestTarget &&
      metadata.width < largestTarget &&
      !candidates.includes(metadata.width)
    ) {
      candidates.push(metadata.width);
    }
    if (candidates.length === 0) candidates.push(metadata.width);
    const sources = candidates.map((width) => {
      const outputName = `${parsed.name}-${width}.webp`;
      const outputPath = path.join(targetDirectory, outputName);
      const outputRelative = path.relative(imagesRoot, outputPath).split(path.sep).join("/");
      if (expectedOutputs.has(outputPath)) throw new Error("Two source images map to " + outputName);
      expectedOutputs.add(outputPath);
      return { src: `/images/${outputRelative}`, width, outputPath };
    });
    const sourceHash = await hashFile(sourcePath);
    const previous = previousManifest[sourceUrl];
    const outputsExist = await Promise.all(sources.map(({ outputPath }) => exists(outputPath)));
    const sameCandidates = previous?.sources?.length === sources.length && sources.every(
      ({ src, width }, index) =>
        previous.sources[index]?.src === src && previous.sources[index]?.width === width,
    );
    const canReuse = (!original.orientation || original.orientation === 1) && sameCandidates && outputsExist.every(Boolean) &&
      previous.sourceHash === sourceHash;

    if (canReuse) {
      reused += 1;
    } else {
      for (const { width, outputPath } of sources) {
        await sharp(sourcePath, gif ? { page: Math.floor((original.pages ?? 1) / 2) } : {})
          .autoOrient()
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: 82, effort: 4 })
          .toFile(outputPath);
      }
      generated += 1;
    }

    manifest[sourceUrl] = {
      width: metadata.width,
      height: metadata.height,
      sourceHash,
      sources: sources.map(({ src, width }) => ({ src, width })),
    };
  }

  const generatedImages = await collectGeneratedImages(outputRoot);
  await Promise.all(
    generatedImages
      .filter((filePath) => !expectedOutputs.has(filePath))
      .map((filePath) => rm(filePath, { force: true })),
  );

  await writeFile(
    manifestPath,
    `${JSON.stringify(Object.fromEntries(Object.keys(manifest).sort().map(key => [key, manifest[key]])), null, 2)}\n`,
  );

  console.log(
    `Responsive images ready: ${generated} regenerated, ${reused} reused, ${images.length} published (${allImages.length - images.length} archive-only).`,
  );
}

export async function pruneImages(root, { basePath = "", projectCards = false } = {}) {
  const clientRoot = path.join(root, "out");
  const imageManifest = JSON.parse(await readFile(path.join(root, "public/images/responsive/manifest.json"), "utf8"));
  const base = basePath.trim().replace(/^\/+|\/+$/g, "");
  const withoutBase = url => base && url.startsWith("/" + base + "/") ? url.slice(base.length + 1) : url;
  const imagesRoot = path.join(clientRoot, "images");
  const toSitePath = (absolute) => `/${path.relative(clientRoot, absolute).split(path.sep).join("/")}`;

  async function collectFiles(directory, predicate = () => true) {
    const entries = await readdir(directory, { withFileTypes: true }).catch((error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    });
    const files = [];
    for (const entry of entries) {
      const target = path.join(directory, entry.name);
      if (entry.isDirectory()) files.push(...await collectFiles(target, predicate));
      else if (predicate(entry.name)) files.push(target);
    }
    return files;
  }

  // Originals that have responsive variants are dropped unless a page's
  // metadata (og:image, poster) names them directly.
  const preservedSources = new Set(
    Object.entries(imageManifest)
      .filter(([sourceUrl, entry]) => entry.sources.some((source) => source.src === sourceUrl))
      .map(([sourceUrl]) => sourceUrl),
  );
  const builtText = await collectFiles(clientRoot, (name) => /\.(?:html|css|txt)$/.test(name));
  const builtReferences = new Set();
  for (const file of builtText) {
    const text = await readFile(file, "utf8");
    for (const match of text.matchAll(/(?:content|poster)="([^"]+)"/g)) {
      try {
        const pathname = withoutBase(new URL(match[1], "https://portfolio.local").pathname);
        if (imageManifest[pathname] || pathname.startsWith("/social/projects/")) preservedSources.add(pathname);
      } catch {
        // Ignore metadata values that are not URLs.
      }
    }
    if (file.endsWith(".css")) {
      for (const match of text.matchAll(imageReferencePattern)) builtReferences.add(match[0]);
    }
  }

  const published = new Set([...await collectReferencedImages(root), ...builtReferences]);
  for (const [sourceUrl, entry] of Object.entries(imageManifest)) {
    if (!published.has(sourceUrl)) continue; // A stale manifest cannot republish withdrawn work.
    entry.sources.forEach((source) => published.add(source.src));
    if (!preservedSources.has(sourceUrl) && !/\.gif$/i.test(sourceUrl)) published.delete(sourceUrl);
  }

  let removed = 0;
  for (const file of await collectFiles(imagesRoot)) {
    if (published.has(toSitePath(file))) continue;
    await rm(file, { force: true });
    removed += 1;
  }

  if (projectCards) {
    for (const file of await collectFiles(path.join(clientRoot, "social", "projects"))) {
      if (!preservedSources.has(toSitePath(file))) await rm(file, { force: true });
    }
  }

  await Promise.all(
    (await collectFiles(clientRoot, (name) => name === ".DS_Store")).map((file) => rm(file, { force: true })),
  );

  console.log(`Pruned ${removed} unpublished or superseded files from ${path.relative(root, imagesRoot)}; kept ${preservedSources.size} metadata originals.`);
}
