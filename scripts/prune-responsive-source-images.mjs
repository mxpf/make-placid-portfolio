import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { pruneImages } from "@make-placid/core/media";

if (process.argv[2] && process.argv[2] !== "out") throw new Error("Only the out directory can be processed");
const root = fileURLToPath(new URL("../", import.meta.url));
const site = parse(await readFile(new URL("../content/site.yml", import.meta.url), "utf8"));
// A root preview still uses the configured publication URL for absolute social images.
const canonical = new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || site.url);
await pruneImages(root, { basePath: process.env.NEXT_PUBLIC_BASE_PATH?.trim() || canonical.pathname, projectCards: true });
