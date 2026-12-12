import { existsSync } from "node:fs";
import { readdir, rename, rm } from "node:fs/promises";
import path from "node:path";

// Runs after `next build`. With `output: "export"`, Next writes one data file
// per route segment for the client router's prefetcher, named by joining the
// segment path with dots: `/about/__PAGE__` becomes `__next.about.__PAGE__.txt`.
// On Windows, Next 16 builds that name from a backslash path and only swaps
// forward slashes for dots, so the file lands at `__next.about/__PAGE__.txt`
// instead. The client still requests the dot-joined name, gets a 404, and falls
// back to full page loads. This moves every nested segment file to the name the
// client requests, so a Windows build matches a macOS or Linux one. On those
// platforms there is nothing to move and the script does nothing.

const segmentPrefix = "__next.";

async function filesUnder(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesUnder(target));
    else files.push(target);
  }
  return files;
}

async function segmentDirectories(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const target = path.join(directory, entry.name);
    if (entry.name.startsWith(segmentPrefix)) found.push(target);
    else found.push(...await segmentDirectories(target));
  }
  return found;
}

export async function flattenSegments(clientRoot) {
  const directories = await segmentDirectories(clientRoot);
  const moves = new Map();
  for (const directory of directories) {
    for (const file of await filesUnder(directory)) {
      const segments = path.relative(directory, file).split(path.sep);
      const target = path.join(path.dirname(directory), [path.basename(directory), ...segments].join("."));
      if (moves.has(target) || existsSync(target)) throw new Error("Duplicate segment file " + target);
      moves.set(target, file);
    }
  }
  for (const [target, file] of moves) await rename(file, target);
  for (const directory of directories) await rm(directory, { recursive: true, force: true });
  console.log(`Flattened ${moves.size} segment prefetch files from ${directories.length} nested folders.`);
}
