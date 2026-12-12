import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

test("the shared package contains only reusable code and its manifest", async () => {
  const root = new URL("../packages/core/", import.meta.url);
  const manifest = JSON.parse(await readFile(new URL("package.json", root)));
  const allowed = ["package.json", "media.mjs", "motion.mjs", "motion.d.mts", "projects.mjs",
    "projects.d.mts", "reader.mjs", "reader.d.mts", "segments.mjs"];
  assert.deepEqual((await readdir(root)).sort(), allowed.sort());
  for (const file of Object.values(manifest.exports)) {
    assert.ok(allowed.includes(file.slice(2)));
    await import(new URL(file, root));
  }
  const lock = JSON.parse(await readFile(new URL("../package-lock.json", import.meta.url)));
  assert.equal(lock.packages["packages/core"].version, manifest.version);
});
