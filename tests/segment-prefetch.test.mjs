import assert from "node:assert/strict";
import { access, readdir } from "node:fs/promises";
import test from "node:test";

// The client router prefetches each route segment from a dot-joined file name
// (`/about/__next.about.__PAGE__.txt`). Next writes nested folders instead when
// it builds on Windows; scripts/flatten-segment-prefetch-files.mjs fixes that.

const out = new URL("../out/", import.meta.url);

test("publishes the dot-joined prefetch file for the About page", async () => {
  await access(new URL("about/__next.about.__PAGE__.txt", out));
});

test("leaves no nested __next.* segment folders in the export", async () => {
  const nested = (await readdir(out, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && entry.name.startsWith("__next."))
    .map((entry) => entry.name);
  assert.deepEqual(nested, []);
});
