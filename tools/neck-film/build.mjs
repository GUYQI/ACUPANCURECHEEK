// Builds film.html (v1) and film2.html (v2): inlines fonts, the cut-out head, three.js and the scene scripts.
// node tools/neck-film/build.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const rd = (p) => readFileSync(join(here, p));
const b64 = (p) => rd(p).toString("base64");
const head = "data:image/png;base64," + b64("head-cut.png");
for (const [src, out] of [["film.src.html", "film.html"], ["film2.src.html", "film2.html"]]) {
  if (!existsSync(join(here, src))) continue;
  let html = rd(src).toString("utf8");
  const rep = { __F400__: b64("fonts/heebo-hebrew-400-normal.woff2"), __F700__: b64("fonts/heebo-hebrew-700-normal.woff2"), __F900__: b64("fonts/heebo-hebrew-900-normal.woff2"),
    __L400__: b64("fonts/heebo-latin-400-normal.woff2"), __L700__: b64("fonts/heebo-latin-700-normal.woff2"), __L900__: b64("fonts/heebo-latin-900-normal.woff2"),
    __HEAD__: head, __THREE__: () => rd("vendor/three.min.js").toString("utf8"), __PERSON__: () => rd("src/person.js").toString("utf8"),
    __HAND__: () => rd("src/hand3d.js").toString("utf8"), __TISSUE__: () => rd("src/tissue3d.js").toString("utf8") };
  for (const [k, v] of Object.entries(rep)) if (html.includes(k)) html = html.split(k).join(typeof v === "function" ? v().replace(/<\/(script)/gi, "<\\/$1") : v);
  writeFileSync(join(here, out), html);
  console.log(out, (html.length / 1024).toFixed(0) + " KB");
}
