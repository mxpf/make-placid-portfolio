import { flattenSegments } from "@make-placid/core/segments";
import { fileURLToPath } from "node:url";

if (process.argv[2] && process.argv[2] !== "out") throw new Error("Only the out directory can be processed");
await flattenSegments(fileURLToPath(new URL("../out/", import.meta.url)));
