import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true })
  .filter(
    (x) =>
      /\.(html|js|css|svg|webp|woff|png|webmanifest)$/.test(x) &&
      x !== "sw.js" &&
      !x.startsWith("art/"),
  )
  .map((x) => "/" + x)
  .sort();
const digest = createHash("sha256");
const sw = readFileSync("public/sw.js", "utf8");
for (const f of files) digest.update(f).update(readFileSync("dist" + f));
writeFileSync(
  "dist/sw.js",
  sw
    .replace("__SHELL__", JSON.stringify(files))
    .replace("__VERSION__", digest.update(sw).digest("hex").slice(0, 16)),
);
