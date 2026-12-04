// Isometric insert for the reel: how cheek acupuncture works, as a small instrument bench.
// A needle in a guide tube presses into the middle of a skin-coloured cheek pad; a pulse runs along a
// cable channel to a neck-and-shoulders column, where two tension springs (the upper trapezius) hold a
// shoulder bar up. When the pulse arrives the springs let go, the bar settles onto its stops, the dial
// gauge resting on the bar swings from the red zone to the green, and the head on top turns freely.
// node tools/reel3/insert/build.mjs   ->  insert.html (1080x1920, renderAt(t), 4.8 s)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL = "/root/.claude/skills/synced/9bce513d-4ea8-4818-8675-9db8dc19f871_bb26830f-fae6-4ec0-84da-13db12bdd3d7/anatomy";
const KIT = readFileSync(join(SKILL, "kit/iso-kit.mjs"), "utf8");
const kitScript = KIT.replace(/^export /gm, "");
const ISO_CSS = (await import(join(SKILL, "kit/iso-kit.mjs"))).ISO_CSS;

// a warm light theme that sits with the clinic clips (cream walls, golden light, wood)
const WARM = `
.iso[data-theme="warm"]{
  --anatomy-page:#f4ece0;--anatomy-card:#fbf5ec;--anatomy-text:#6b5a4a;--anatomy-strong:#2e2119;--anatomy-muted:#a08b76;
  --anatomy-paper:#fffaf3;--anatomy-face:#fffdf8;--anatomy-top:#fffaf3;
  --anatomy-shade-0:#e3d3bd;--anatomy-shade-1:#ecdfcc;--anatomy-shade-2:#f3e9da;--anatomy-shade-3:#f8f1e6;
  --anatomy-lit-top:#fffdf8;--anatomy-lit-shade:#f3e7d6;
  --anatomy-hi:#3a2a20;--anatomy-mid:#9c8670;--anatomy-lo:#c8b49d;--anatomy-faint:#e2d4c0;--anatomy-lit:#2a1a10;
  --anatomy-halo:#8a6a48;--anatomy-halo-opacity:.28;--anatomy-dot:#4a3626;
  --anatomy-red:#d6453d;--anatomy-green:#2f9e6e;--anatomy-blue:#3e63dd;--anatomy-weight:1.1px;
}
.skin>.iso-fill{fill:#f1c7a5}.skin>.iso-top{fill:#f6d3b5}.skin>.iso-shade[data-shade="0"]{fill:#d9a07c}.skin>.iso-shade[data-shade="1"]{fill:#e2ad8a}.skin>.iso-shade[data-shade="2"]{fill:#eab996}.skin>.iso-shade[data-shade="3"]{fill:#efc3a2}
.copper>.iso-fill{fill:#c98a45}.copper>.iso-top{fill:#f0c58a}.copper>.iso-shade[data-shade="0"]{fill:#8a5527}.copper>.iso-shade[data-shade="1"]{fill:#a8692f}.copper>.iso-shade[data-shade="2"]{fill:#c07c3c}.copper>.iso-shade[data-shade="3"]{fill:#d8995a}
.glass>.iso-fill{fill:#e9f4f6;fill-opacity:.55}.glass>.iso-top{fill:#ffffff;fill-opacity:.6}.glass>.iso-shade{fill:#cfe3e8;fill-opacity:.55}
.wood>.iso-fill{fill:#d9b48a}.wood>.iso-top{fill:#e9c9a0}.wood>.iso-shade[data-shade="0"]{fill:#a87b52}.wood>.iso-shade[data-shade="1"]{fill:#b98b60}.wood>.iso-shade[data-shade="2"]{fill:#c99b6e}.wood>.iso-shade[data-shade="3"]{fill:#d6aa7d}
`;

const PAGE = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>insert</title>
<style>${ISO_CSS}${WARM}
@font-face{font-family:Heebo;font-weight:700;src:url(../../neck-film/fonts/heebo-hebrew-700-normal.woff2) format("woff2")}
@font-face{font-family:Heebo;font-weight:900;src:url(../../neck-film/fonts/heebo-hebrew-900-normal.woff2) format("woff2")}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden}
body{background:var(--anatomy-page);font-family:Heebo,sans-serif}
#plate{position:absolute;left:48px;top:430px;width:984px;height:1150px;border-radius:44px;background:var(--anatomy-card);box-shadow:var(--anatomy-lift),0 30px 80px rgba(120,80,40,.12)}
#plate .c{position:absolute;font:600 26px/1 ui-monospace,Menlo,monospace;color:var(--anatomy-muted);letter-spacing:.04em;direction:ltr}
#svg{position:absolute;left:48px;top:470px;width:984px;height:1070px}
#title{position:absolute;left:0;right:0;top:190px;text-align:center;font-weight:900;font-size:86px;color:var(--anatomy-strong)}
#steps{position:absolute;left:60px;right:60px;top:1610px;text-align:center}
.step{display:inline-block;font-weight:700;font-size:44px;color:var(--anatomy-strong);padding:14px 34px;border-radius:999px;background:#fffaf3;box-shadow:0 0 0 2px #e6d6c0 inset;opacity:0}
.step b{color:#c06a2b}
</style></head>
<body class="iso" data-theme="warm"><div id="stage" style="position:relative;width:1080px;height:1920px;overflow:hidden;background:var(--anatomy-page)">
<div id="title">איך זה עובד?</div>
<div id="plate"><span class="c" style="left:36px;top:30px">Fig 1</span><span class="c" style="right:36px;top:30px;font-family:Heebo;font-weight:700">דיקור הלחי</span>
<span class="c" style="left:36px;bottom:30px" id="ro">tension ▮▮▮▮▮</span><span class="c" style="right:36px;bottom:30px;font-family:Heebo;font-weight:700">לחי → צוואר וכתפיים</span></div>
<svg id="svg" class="iso-svg" viewBox="0 0 984 1070"></svg>
<div id="steps"><span class="step" id="s1">נקודה <b>במרכז הלחי</b></span><span class="step" id="s2">אות <b>לצוואר ולכתפיים</b></span><span class="step" id="s3">השרירים <b>משתחררים</b></span><span class="step" id="s4">הצוואר <b>זז בחופשיות</b></span></div></div>
<script>
${kitScript.replace(/<\/(script)/gi, "<\\/$1")}
${readFileSync(join(HERE, "scene.js"), "utf8")}
</script></body></html>`;
writeFileSync(join(HERE, "insert.html"), PAGE);
console.log("wrote insert.html");
