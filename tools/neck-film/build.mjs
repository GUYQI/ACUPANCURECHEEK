// Builds film.html: inlines the Heebo fonts and the cut-out head into film.src.html.
// node tools/neck-film/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const b64 = (p) => readFileSync(join(here, p)).toString("base64");
let html = readFileSync(join(here, "film.src.html"), "utf8");
html = html.replace("__F400__", b64("fonts/heebo-hebrew-400-normal.woff2"))
  .replace("__F700__", b64("fonts/heebo-hebrew-700-normal.woff2"))
  .replace("__F900__", b64("fonts/heebo-hebrew-900-normal.woff2"))
  .replaceAll("__HEAD__", "data:image/png;base64," + b64("head-cut.png"));
writeFileSync(join(here, "film.html"), html);
console.log("film.html", (html.length / 1024).toFixed(0) + " KB");
