import { readdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Runs after `next build`. With `output: "export"`, Next writes one data file
// per route segment for the client router's prefetcher, named by joining the
// segment path with dots: `/about/__PAGE__` becomes `__next.about.__PAGE__.txt`.
// On Windows, Next 16 builds that name from a backslash path and only swaps
// forward slashes for dots, so the file lands at `__next.about/__PAGE__.txt`
// instead. The client still requests the dot-joined name, gets a 404, and falls
// back to full page loads. This moves every nested segment file to the name the
// client requests, so a Windows build matches a macOS or Linux one. On those
// platforms there is nothing to move and the script does nothing.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const clientRoot = path.resolve(root, process.argv[2] ?? "out");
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

let moved = 0;
const directories = await segmentDirectories(clientRoot);
for (const directory of directories) {
  for (const file of await filesUnder(directory)) {
    const segments = path.relative(directory, file).split(path.sep);
    const flatName = [path.basename(directory), ...segments].join(".");
    await rename(file, path.join(path.dirname(directory), flatName));
    moved += 1;
  }
  await rm(directory, { recursive: true, force: true });
}

console.log(`Flattened ${moved} segment prefetch files from ${directories.length} nested folders in ${path.relative(root, clientRoot)}.`);
