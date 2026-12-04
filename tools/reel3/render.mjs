// Renders film.html frame by frame and encodes an MP4 for Instagram Reels (1080x1920, 30 fps, H.264).
// node tools/neck-film/render.mjs [out.mp4] [--from s] [--to s] [--stills t1,t2,...]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { spawn } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { createServer } from "node:http";
// serve tools/ over http so WebGL may read the pictures (file:// counts as cross-origin)
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { html: "text/html", js: "text/javascript", png: "image/png", jpg: "image/jpeg", woff2: "font/woff2" };
const server = createServer((req, res) => { const p = join(root, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(root) || !existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[p.split(".").pop()] || "application/octet-stream" }); res.end(readFileSync(p)); });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const PORT = server.address().port;
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = resolve(args[0] && !args[0].startsWith("--") ? args[0] : join(here, "reel.mp4"));
const FPS = 30;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const page_ = opt("--page", "reel.html"); page.on("pageerror", (e) => console.log("PAGE ERROR", e.message)); page.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text()); });
await page.goto(`http://127.0.0.1:${PORT}/reel3/${page_}?render`);
await page.waitForLoadState("networkidle"); await page.waitForFunction(() => window.READY === true, null, { timeout: 60000 }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
const stage = page.locator("#stage");
const stills = opt("--stills");
if (stills) {
  const dir = resolve(opt("--dir", join(here, "stills"))); mkdirSync(dir, { recursive: true });
  for (const s of stills.split(",")) {
    await page.evaluate((t) => window.renderAt(t), +s);
    await stage.screenshot({ path: join(dir, `t${(+s).toFixed(1)}.jpg`), type: "jpeg", quality: 85 });
  }
  await browser.close(); server.close(); process.exit(0);
}
const dur = await page.evaluate(() => window.FILM_DUR);
const from = +opt("--from", 0), to = +opt("--to", dur);
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-",
  "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.2",
  "-movflags", "+faststart", "-r", String(FPS), out], { stdio: ["pipe", "inherit", "inherit"] });
const n = Math.round((to - from) * FPS);
const t0 = Date.now();
for (let i = 0; i < n; i++) {
  await page.evaluate((t) => window.renderAt(t), from + i / FPS);
  const buf = await stage.screenshot({ type: "jpeg", quality: 94 });
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  if (i % 150 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
await browser.close(); server.close();
console.log("wrote", out);
