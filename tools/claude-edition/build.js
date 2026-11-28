// Builds the claude.ai edition of the atlas (the site + the Claude chat of js/ask.js):
//   node tools/claude-edition/build.js <outDir>
// The artifact host wraps the page in its own <html>/<head>/<body>, so the page is written
// without them: head elements first, then the body content. Files keep their relative paths.
// Publish <outDir>/index.html to https://claude.ai/artifact/4CqVXSMg554mNuS3ERfoNH with the other
// files of <outDir> and capabilities {sample: {}}.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "..");
const out = path.resolve(process.argv[2] || path.join(root, "dist", "claude-edition"));
const src = fs.readFileSync(path.join(root, "index.html"), "utf8");
const head = src.slice(src.indexOf("<head>") + 6, src.indexOf("</head>"));
let body = src.slice(src.indexOf("<body>") + 6, src.lastIndexOf("</body>"));
const keep = head.split("\n").filter((l) => /<link (rel="preconnect"|href="https:\/\/fonts|rel="stylesheet")/.test(l)).join("\n");
// YouTube thumbnails are blocked inside claude.ai; the cards still link to the videos.
body = body.replace(/<img src="https:\/\/i\.ytimg\.com[^>]*>/g, "");
// the artifact serves files by path; drop the cache-busting query strings the site uses
body = body.replace(/((?:src|href)="(?:css|js|data)\/[^"?]+)\?v=[^"]*"/g, '$1"');
const keepNoV = (h) => h.replace(/(href="css\/app\.css)\?v=[^"]*"/, '$1"');
const page = `<title>אטלס דיקור הלחי</title>
${keepNoV(keep)}
<script>document.documentElement.lang = "he"; document.documentElement.dir = "rtl";</script>
${body}`;
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "index.html"), page);
const files = ["css/app.css", "js/atlas-data.js", "js/atlas.js", "js/knowledge.js", "js/app.js", "js/ask.js",
  "data/book-content.js", "data/book-cases.js", "assets/head-model.jpg", "assets/reference-map.jpg"];
for (const f of files) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.copyFileSync(path.join(root, f), path.join(out, f)); }
console.log(out, (page.length / 1024).toFixed(0) + " KB page +", files.length, "files");
