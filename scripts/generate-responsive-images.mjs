import { generateImages } from "@make-placid/core/media";
import { fileURLToPath } from "node:url";

await generateImages(fileURLToPath(new URL("../", import.meta.url)), { gifStills: false });
