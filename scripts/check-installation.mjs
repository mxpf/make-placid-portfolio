import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const json = file => JSON.parse(readFileSync(file, "utf8"));
const instance = realpathSync(process.argv[2] || ".");
const source = resolve(root, "packages/core");
const { name, version } = json(resolve(source, "package.json"));
const run = (cwd, ...args) => execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, stdio: "inherit" });

if (instance === realpathSync(root)) throw new Error("Supply the separate portfolio checkout");
const installed = resolve(instance, "node_modules", name);
const pin = json(resolve(instance, "package-lock.json")).packages["node_modules/" + name];
if (pin?.version !== version || !pin.integrity?.startsWith("sha512-")) {
  throw new Error("Install the reviewed archive and lock its integrity first");
}

run(instance, "ci");
const normalized = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
for (const file of readdirSync(source)) {
  if (normalized(resolve(source, file)) !== normalized(resolve(installed, file))) {
    throw new Error("Installed core differs from the candidate in " + file);
  }
}
run(root, "run", "check");
run(instance, "run", "check:release");
console.log("Template and portfolio both passed with " + name + " " + version);
