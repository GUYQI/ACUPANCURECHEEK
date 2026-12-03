// "מה קורה מתחת למחט" – a cross-section of the face at a cheek-acupuncture point, on a lab stand,
// with a needle on a carriage. Three points: CA-4, CA-14, CA-1 – each with its own layers from the book.
// Build: node tools/needle-figure/build.mjs <out.html>   (writes the artifact page: no <html>/<head>/<body>)
// The front face of each tissue block is the anatomical cut; the needle runs in that plane.
// Layer order per point comes from the book (CA-4 p. 41, CA-14 pp. 45–46, CA-1 pp. 39–40); thicknesses are
// approximate (the page says so). Research findings and hypotheses are marked as not from the book.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || join(HERE, "needle-figure.html");
const KIT = readFileSync(join(HERE, "kit", "iso-kit.mjs"), "utf8").replace(/^export /gm, "");

const W = 640, H = 470;
const MM = 4.4;                                   // world units per millimetre
const BX0 = -80, BX1 = 80, BY0 = -30, Y0 = 0;     // tissue block; Y0 = the cut face
const TRAY_Z = 4;
const NX = 2;                                     // needle x on the cut face
const SHAFT = 13 * MM, HANDLE = 22, HANDLE_R = 2.3;
const PLATE = { x: -128, y: -56, w: 236, d: 74, r: 7 };
const POST = [-104, -8];

/* ---------------- the three points (layers top → bottom, mm; epidermis drawn ~3× life) ---------------- */
const NAMES = { epi: "אפידרמיס", derm: "דרמיס", sub: "פאשיה שטחית ושומן", bfp: "כרית השומן של הלחי", fas: "פאשיה עמוקה", mas: "שריר הלעיסה", tem: "שריר הרקה", bone: "עצם" };
const POINTS = [
  { code: "CA-4", he: "המחמם התחתון", page: "41", depth: 8.6, bone: "ענף הלסת", nerve: "ענף הלחי של עצב הפנים", facialX: -30,
    layers: [["epi", 0.35], ["derm", 1.6], ["sub", 3.4], ["bfp", 2.6], ["fas", 0.5], ["mas", 9.0], ["bone", 3.5]],
    vessels: { art: [44, "bfp", 0.62, 2.4], vein: [56, "bfp", 0.38, 3] } },
  { code: "CA-14", he: "הברך", page: "45–46", depth: 6.4, bone: "גוף הלסת התחתונה", nerve: "ענף הלחי של עצב הפנים", facialX: -36,
    layers: [["epi", 0.35], ["derm", 1.6], ["sub", 3.0], ["fas", 0.5], ["mas", 4.2], ["bone", 7.5]],
    masFrom: NX - 3,                                // the needle sits at the anterior border of the masseter
    vessels: { art: [NX - 7.5, "sub", 0.38, 5.2], vein: [NX + 14, "sub", 0.42, 5.8] } },
  { code: "CA-1", he: "הראש", page: "39–40", depth: 6.2, bone: "עצם הרקה", nerve: "ענף רקתי של עצב הפנים", facialX: -28,
    layers: [["epi", 0.35], ["derm", 1.4], ["sub", 2.2], ["fas", 1.0], ["tem", 7.0], ["bone", 3.0]],
    vessels: { art: [20, "sub", 0.48, 2.6], vein: [30, "sub", 0.5, 3.0] } },
];
for (const pt of POINTS) {
  const total = pt.layers.reduce((s, [, mm]) => s + mm, 0);
  pt.TOP = TRAY_Z + total * MM;
  let z = pt.TOP;
  pt.L = {};
  for (const [id, mm] of pt.layers) { pt.L[id] = { id, mm, top: z, bot: z - mm * MM }; z -= mm * MM; }
  pt.mus = pt.L.mas || pt.L.tem;
}
const TOP_REF = Math.max(...POINTS.map((p) => p.TOP));
const POST_TOP = TOP_REF + SHAFT + HANDLE + 46;

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -14, 0), [POST[0], POST[1], POST_TOP + 4], [BX1, Y0, TOP_REF], [BX1, BY0, TOP_REF], [NX, Y0, TOP_REF + SHAFT + HANDLE + 30]],
  W, H, { pad: 26, azimuth: 58, elevation: 26 },
);
const at = (p) => k.iso(p, P);
const F = (x, zz) => at([x, Y0, zz]);
const fmt = (p) => p.map((v) => v.toFixed(1)).join(" ");
const poly = (list) => "M" + list.map(([x, zz]) => fmt(F(x, zz))).join(" L") + "Z";
const line = (list) => "M" + list.map(([x, zz]) => fmt(F(x, zz))).join(" L");
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const quad = (a, b, c, d) => "M" + [a, b, c, d].map((p) => fmt(at(p))).join(" L") + "Z";
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const byDepth = (list) => [...list].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

/* ---------------- the stand ---------------- */
const LAB = { x: 84, y: 4, w: 20, d: 10, r: 1 };
function stand() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -14, 14, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 16))) {
    out.push(S(k.cylinder(x, y, 6.5, -14, 1.6, P, 24), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5, -12.4, 4.4, P, 24), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -8, 8, P, 8, 1.2), { tone: "mid" }));
  out.push(Ln(k.planOutline(k.insetPlan(PLATE, 4.5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 9);
  out.push(Ln(screws.map(([x, y]) => k.ring(x, y, 2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  out.push(S(k.slabOf(LAB, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  out.push(D(k.corners(LAB, 1.6).map(([x, y]) => at([x, y, 0.6])), { size: 0.35 }));
  // glass tray
  const tray = { x: BX0 - 15, y: BY0 - 6, w: BX1 - BX0 + 27, d: Y0 - BY0 + 12, r: 2 };
  out.push(S(k.slabOf(tray, 0, TRAY_Z, P, 4, 0.6), { tone: "lo" }));
  out.push(Ln(k.planOutline(k.insetPlan(tray, 2.4), TRAY_Z, P, 4), { tone: "faint" }));
  out.push(D(k.corners(tray, 3).map(([x, y]) => at([x, y, TRAY_Z])), { size: 0.4 }));
  return out.join("");
}

// specimen clamps on the tray: a jaw at each end of the block, with a knurled screw on the near one
function clamp(x0, near) {
  const out = [];
  const jaw = { x: x0, y: BY0 - 3, w: 6, d: Y0 - BY0 + 6, r: 1 };
  out.push(S(k.slabOf(jaw, TRAY_Z, 12, P, 3, 0.5), { tone: "mid" }));
  out.push(D([at([x0 + 3, BY0 + 2, TRAY_Z + 12]), at([x0 + 3, Y0 - 2, TRAY_Z + 12])], { size: 0.45 }));
  if (near) {
    const sx = x0 + 6, cy = (BY0 + Y0) / 2;
    out.push(S(k.slabOf({ x: sx, y: cy - 1.6, w: 3, d: 3.2, r: 0.6 }, TRAY_Z + 4, 3.2, P, 2), { tone: "mid", crease: "none" }));
    out.push(S(k.cylinder(sx + 6, cy, 3.4, TRAY_Z + 2.2, 7, P, 22), { tone: "mid" }));
    out.push(Ln(k.knurl(sx + 6, cy, 3.4, TRAY_Z + 2.2, TRAY_Z + 9.2, 20, P), { tone: "lo" }));
    out.push(D([at([sx + 6, cy, TRAY_Z + 9.2])], { size: 0.45, tone: "hi" }));
  }
  return out.join("");
}

function post() {
  const out = [];
  const [px, py] = POST;
  out.push(S(k.cylinder(px, py, 9, 0, 5, P, 32, 0.6), { tone: "mid" }));
  out.push(D([0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + 0.4; return at([px + Math.cos(a) * 6.8, py + Math.sin(a) * 6.8, 5]); }), { size: 0.45 }));
  out.push(S(k.cylinder(px, py, 4.6, 5, 4, P, 28), { tone: "mid" }));
  out.push(S(k.cylinder(px, py, 3.4, 9, POST_TOP - 9, P, 28), { tone: "mid", crease: "none" }));
  out.push(Ln([40, 80, 120, 160].map((zz) => k.sideArc(px, py, 3.4, zz, P, 14)).join(""), { tone: "faint" }));
  out.push(S(k.cylinder(px, py, 4.2, POST_TOP, 2.4, P, 28), { tone: "mid" }));
  return out.join("");
}

/* carriage + arm + needle, built with the needle tip at TOP_REF; moved as one group */
function needleRig() {
  const out = [];
  const [px, py] = POST;
  const armZ = TOP_REF + SHAFT + HANDLE + 4;
  // bushings above and below the carriage
  out.push(S(k.cylinder(px, py, 4.8, armZ - 12, 3, P, 24), { tone: "lo" }));
  const car = { x: px - 6.5, y: py - 6.5, w: 13, d: 13, r: 2.2 };
  out.push(S(k.slabOf(car, armZ - 9, 16, P, 4, 0.6), { tone: "mid" }));
  out.push(Ln(k.sideSeam(car, armZ - 1, P, 4), { tone: "faint" }));
  out.push(S(k.cylinder(px, py, 4.8, armZ + 7, 3, P, 24), { tone: "lo" }));
  out.push(D([at([car.x + car.w, py - 3, armZ + 3]), at([car.x + car.w, py + 3, armZ + 3])], { size: 0.4 }));
  // knurled lock knob
  const knob = [px - 8.5, py + 9];
  out.push(S(k.slabOf({ x: knob[0] - 1.2, y: car.y + car.d - 0.5, w: 2.4, d: 3, r: 0.6 }, armZ - 4, 3, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(knob[0], knob[1] + 1, 3.4, armZ - 6, 7, P, 22), { tone: "mid" }));
  out.push(Ln(k.knurl(knob[0], knob[1] + 1, 3.4, armZ - 6, armZ + 1, 20, P), { tone: "lo" }));
  out.push(D([at([knob[0], knob[1] + 1, armZ + 1])], { size: 0.45, tone: "hi" }));
  // arm with an end block that holds the chuck
  const arm = { x: px + 6, y: Y0 - 3, w: NX - px - 6 - 3, d: 6, r: 1.6 };
  out.push(S(k.slabOf(arm, armZ, 5, P, 4, 0.5), { tone: "mid" }));
  out.push(D([at([arm.x + 5, Y0, armZ + 5]), at([arm.x + arm.w - 6, Y0, armZ + 5])], { size: 0.45 }));
  const endB = { x: NX - 5, y: Y0 - 4.5, w: 10, d: 9, r: 1.6 };
  out.push(S(k.slabOf(endB, armZ - 1, 7, P, 4, 0.5), { tone: "mid" }));
  out.push(D([at([endB.x + 2, endB.y + 2, armZ + 6]), at([endB.x + endB.w - 2, endB.y + endB.d - 2, armZ + 6])], { size: 0.4 }));
  out.push(S(k.cylinder(NX, Y0, 3.4, armZ - 4, 3, P, 24), { tone: "mid" }));
  // handle: wire-wound, as on a real acupuncture needle
  const h0 = TOP_REF + SHAFT, h1 = h0 + HANDLE;
  out.push(S(k.cylinder(NX, Y0, 1.1, h0 - 1.6, 1.6, P, 16), { tone: "hi" }));
  out.push(S(k.cylinder(NX, Y0, HANDLE_R, h0, HANDLE - 4, P, 24), { tone: "hi", lit: true }));
  out.push(Ln(Array.from({ length: 16 }, (_, i) => k.sideArc(NX, Y0, HANDLE_R, h0 + 1 + i * ((HANDLE - 6) / 15), P, 12)).join(""), { tone: "lo" }));
  out.push(S(k.cylinder(NX, Y0, HANDLE_R + 0.5, h1 - 4, 2.4, P, 24), { tone: "hi" }));
  out.push(`<path class="nd-shaft" d="M${fmt(at([NX, Y0, h0 - 1.6]))} L${fmt(at([NX, Y0, TOP_REF]))}"/>`);
  out.push(D([at([NX, Y0, TOP_REF])], { size: 0.55, tone: "hi" }));
  return out.join("");
}

/* ---------------- one specimen per point ---------------- */
function specimen(pt, i) {
  const { L, TOP } = pt;
  const layers = Object.values(L);
  const mus = pt.mus;
  const out = [`<path class="iso-halo" d="${k.haloOf({ x: BX0, y: BY0, w: BX1 - BX0, d: Y0 - BY0, r: 1 }, TRAY_Z, 2, P)}" style="opacity:.45"/>`];
  for (const l of layers) {
    out.push(`<path class="tx tx-${l.id} tx-side" d="${quad([BX1, Y0, l.bot], [BX1, BY0, l.bot], [BX1, BY0, l.top], [BX1, Y0, l.top])}"/>`);
    if (pt.masFrom && l === mus) {
      out.push(`<path class="tx tx-sub" d="${quad([BX0, Y0, l.bot], [pt.masFrom, Y0, l.bot], [pt.masFrom + 3, Y0, l.top], [BX0, Y0, l.top])}"/>`);
      out.push(`<path class="tx tx-${l.id}" d="${quad([pt.masFrom, Y0, l.bot], [BX1, Y0, l.bot], [BX1, Y0, l.top], [pt.masFrom + 3, Y0, l.top])}"/>`);
    } else out.push(`<path class="tx tx-${l.id}" d="${quad([BX0, Y0, l.bot], [BX1, Y0, l.bot], [BX1, Y0, l.top], [BX0, Y0, l.top])}"/>`);
  }
  out.push(`<path class="tx tx-epi tx-topface" d="${quad([BX0, BY0, TOP], [BX1, BY0, TOP], [BX1, Y0, TOP], [BX0, Y0, TOP])}"/>`);
  seed = 3 + i;
  out.push(D(Array.from({ length: 34 }, () => at([BX0 + 6 + rnd() * (BX1 - BX0 - 12), BY0 + 3 + rnd() * (Y0 - BY0 - 6), TOP])), { size: 0.35, tone: "lo" }));
  // side-face textures: fat cells, fibres seen end-on, bone dots
  const side = (x, zz) => fmt(at([BX1, x, zz]));
  seed = 40 + i;
  const sideBits = [];
  for (const l of layers) {
    if (l.id === "sub" || l.id === "bfp") for (let n = 0; n < 9; n++) { const yy = BY0 + 3 + rnd() * (Y0 - BY0 - 6), zz = l.bot + 1.6 + rnd() * Math.max(0.2, l.top - l.bot - 3.2); sideBits.push(`<circle class="tx-fat-dot" cx="${at([BX1, yy, zz])[0].toFixed(1)}" cy="${at([BX1, yy, zz])[1].toFixed(1)}" r="1"/>`); }
    if (l === mus) for (let n = 0; n < 26; n++) { const yy = BY0 + 2 + rnd() * (Y0 - BY0 - 4), zz = l.bot + 1 + rnd() * (l.top - l.bot - 2); const [sx, sy] = at([BX1, yy, zz]); sideBits.push(`<circle class="tx-fib-dot" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r=".55"/>`); }
  }
  out.push(sideBits.join(""));

  const cut = [];
  const ridge = []; for (let x = BX0; x <= BX1; x += 2) ridge.push([x, L.epi.bot + Math.sin(x * 0.5) * 0.9]);
  cut.push(`<path class="tx-line" d="${line(ridge)}"/>`, `<path class="tx-line tx-strong" d="${line([[BX0, TOP - 0.35], [BX1, TOP - 0.35]])}"/>`);
  seed = 11 + i;
  const blob = (cx, cz, r) => { const p = []; for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r * 0.82]); } return poly(p); };
  const fatZones = [[L.sub, 3.1, BX0, BX1]];
  if (L.bfp) fatZones.push([L.bfp, 4.2, BX0, BX1]);
  if (pt.masFrom) fatZones.push([mus, 3.4, BX0, pt.masFrom]);
  for (const [lay, rr, x0, x1] of fatZones) {
    for (let x = x0 + rr + 1; x < x1 - rr; x += rr * 2.05) for (let zz = lay.bot + rr; zz < lay.top - rr * 0.8; zz += rr * 1.75) {
      cut.push(`<path class="tx-fat" d="${blob(x + (rnd() - 0.5) * 1.4, zz + (rnd() - 0.5) * 1.2, rr * (0.82 + rnd() * 0.16))}"/>`);
    }
  }
  if (L.bfp) cut.push(`<path class="tx-line" d="${line([[BX0, L.bfp.top - 0.4], [BX1, L.bfp.top - 0.4]])}"/>`);
  // muscle fibres: masseter oblique, temporalis nearly vertical (a fan)
  const mx0 = pt.masFrom ?? BX0;
  const clampX = (xx) => Math.max(mx0, Math.min(BX1, xx));
  const slant = mus.id === "tem" ? 5 : 22;
  for (let x = mx0 - 40; x < BX1; x += 2.6) cut.push(`<path class="tx-fiber" d="${line([[clampX(x), mus.top - 0.6], [clampX(x + slant), mus.bot + 0.6]])}"/>`);
  for (let x = mx0 - 30; x < BX1; x += 17) cut.push(`<path class="tx-line" d="${line([[clampX(x), mus.top - 0.6], [clampX(x + slant), mus.bot + 0.6]])}"/>`);
  if (pt.masFrom) cut.push(`<path class="tx-line tx-strong" d="${line([[pt.masFrom, mus.bot], [pt.masFrom + 3, mus.top]])}"/>`);
  // bone: cortex and cancellous dots (the temporal squama is thin, cortex on both sides)
  const B = L.bone;
  cut.push(`<path class="tx-cortex" d="${poly([[BX0, B.top], [BX1, B.top], [BX1, B.top - 3.4], [BX0, B.top - 3.4]])}"/>`);
  if (mus.id === "tem") cut.push(`<path class="tx-cortex" d="${poly([[BX0, B.bot + 3], [BX1, B.bot + 3], [BX1, B.bot], [BX0, B.bot]])}"/>`);
  seed = 21 + i;
  const nDots = Math.round((B.top - B.bot) * 6);
  cut.push(D(Array.from({ length: nDots }, () => F(BX0 + 2 + rnd() * (BX1 - BX0 - 4), B.bot + 1.5 + rnd() * Math.max(0.5, B.top - B.bot - 6))), { size: 0.55, tone: "lo" }));
  // facial nerve branch (motor) crossing the cut, in the superficial layer
  const fz = (L.sub.top + L.sub.bot) / 2 - 1.5;
  cut.push(`<path class="nv-motor" d="${blob(pt.facialX, fz, 2.4)}"/>`, D([F(pt.facialX - 0.8, fz + 0.4), F(pt.facialX + 0.9, fz - 0.3), F(pt.facialX, fz - 0.9)], { size: 0.35, tone: "lo" }));
  const clipD = quad([BX0, Y0, B.bot], [BX1, Y0, B.bot], [BX1, Y0, TOP], [BX0, Y0, TOP]);
  const edges = Ln("M" + [[BX0, Y0, B.bot], [BX1, Y0, B.bot], [BX1, BY0, B.bot], [BX1, BY0, TOP], [BX0, BY0, TOP], [BX0, Y0, TOP], [BX0, Y0, B.bot]].map((p) => fmt(at(p))).join(" L") +
    `M${fmt(at([BX1, Y0, B.bot]))} L${fmt(at([BX1, Y0, TOP]))} L${fmt(at([BX1, BY0, TOP]))}M${fmt(at([BX1, Y0, TOP]))} L${fmt(at([BX0, Y0, TOP]))}`, { tone: "hi" });
  // depth ruler at the front-left corner, zero at this skin
  const R = { x: BX0 - 13, y: Y0 - 5, w: 6, d: 5, r: 0.8 };
  const ruler = [S(k.slabOf(R, TRAY_Z, TOP + 8 - TRAY_Z, P, 3, 0.4), { tone: "mid" })];
  const minor = [], major = [];
  for (let mm = 0; TOP - mm * MM > TRAY_Z + 1; mm++) {
    const zz = TOP - mm * MM, long = mm % 5 === 0;
    const spine = R.x + R.w - 1;
    (long ? major : minor).push(k.segment([spine - (long ? 3.4 : 1.8), R.y + R.d, zz], [spine, R.y + R.d, zz], P));
  }
  // the scale line the ticks grow from; it runs from the strip's bottom edge to its top edge
  ruler.push(Ln(k.segment([R.x + R.w - 1, R.y + R.d, TRAY_Z], [R.x + R.w - 1, R.y + R.d, TOP + 8], P), { tone: "lo" }));
  ruler.push(Ln(minor.join(""), { tone: "lo" }), Ln(major.join(""), { tone: "hi" }));
  for (const mm of [0, 10, 20]) if (TOP - mm * MM > TRAY_Z + 4) ruler.push(k.faceTextSvg(k.sideMatrix([R.x + 1.2, R.y + R.d, TOP - mm * MM + (mm ? 1.2 : 3.2)], 0, P, "left"), String(mm), { size: 2.6, tone: "mid" }));
  ruler.push(D([at([R.x + 3, R.y + R.d, TOP + 6.5])], { size: 0.4 }));
  const label = k.faceTextSvg(k.topMatrix([LAB.x + LAB.w / 2, LAB.y + LAB.d / 2 + 1], 0.6, P, "x"), pt.code, { size: 3.4, tone: "mid", anchor: "middle" });
  return `<g data-point="${i}"${i ? ' style="display:none"' : ""}>${ruler.join("")}${clamp(BX0 - 6, false)}${out.join("")}<clipPath id="cut${i}"><path d="${clipD}"/></clipPath><g clip-path="url(#cut${i})">${cut.join("")}</g>${edges}${clamp(BX1, true)}${label}</g>`;
}

/* live paths per point (world x, z on the cut face) */
function livePaths(pt) {
  const { L } = pt, mus = pt.mus, under = L.bfp || L.fas;
  const plexusZ = L.derm.bot + 1.6;
  const v = (key) => { const [x, lay, f, r] = pt.vessels[key]; const l = L[lay]; return [x, l.bot + (l.top - l.bot) * f, r]; };
  const ART = v("art"), VEIN = v("vein");
  const PATHS = {
    sensory: [[-2, L.epi.bot - 0.4], [-3, L.derm.bot + 0.8], [6, L.sub.top - 1.4], [22, L.sub.bot + 2.4], [48, L.sub.bot + 1.6], [BX1, L.sub.bot + 2.2]],
    endings: [
      [[-3, L.derm.bot + 0.8], [-9, L.derm.top - 2.6], [-12, L.epi.bot - 0.2]],
      [[-3, L.derm.bot + 0.8], [3.5, L.derm.top - 2.8], [7, L.epi.bot - 0.3]],
      [[22, L.sub.bot + 2.4], [18, L.sub.top - 1], [20, L.epi.bot - 0.2]],
      [[6, L.sub.top - 1.4], [10, L.fas.top + 0.2], [9, mus.top - 3]],
    ],
    axon: [[22, L.sub.bot + 2.4], [28, L.sub.top - 2.6], [31, plexusZ + 0.4]],
    plexus: [[BX0, plexusZ], [-50, plexusZ + 0.5], [-20, plexusZ - 0.4], [10, plexusZ + 0.3], [40, plexusZ - 0.3], [BX1, plexusZ]],
    loops: [-56, -30, -12, 18, 34, 62].map((x) => [[x - 2.2, plexusZ], [x - 1.6, L.epi.bot - 1.2], [x + 1.6, L.epi.bot - 1.2], [x + 2.2, plexusZ]]),
    feeder: ART[0] < NX
      ? [[ART[0] - 1, ART[1] + ART[2] * 0.8], [ART[0] - 4, L.sub.top - 1.2], [-14, plexusZ]]
      : [[ART[0], ART[1] + ART[2] * 0.8], [ART[0] - 6, (ART[1] + L.sub.top) / 2], [ART[0] - 12, L.sub.top - 1.2], [ART[0] - 18, plexusZ]],
  };
  const Z = Object.fromEntries(Object.values(L).map((l) => [l.id, { top: +l.top.toFixed(2), bot: +l.bot.toFixed(2) }]));
  Z.mus = Z[mus.id]; Z.under = Z[under.id];
  return { code: pt.code, TOP: pt.TOP, depth: pt.depth, Z, PATHS, ART, VEIN };
}

const svg = k.figureSvg({
  width: W, height: H,
  label: "חתך של רקמת הפנים בנקודת דיקור לחי על מעמד מעבדה, עם מחט דיקור על עגלה. החזית של הגוש היא החתך האנטומי, לפי השכבות שהספר נותן לנקודה. המחט יורדת לעומק של כ-6 עד 9 מילימטר, והאנימציה מראה תגובה עצבית, שחרור מתווכים, זרימת דם והחלמה.",
  body: [
    stand(), post(),
    ...POINTS.map(specimen),
    `<clipPath id="cutLive"><path id="cutLivePath" d=""/></clipPath>`,
    `<g clip-path="url(#cutLive)"><g id="live"></g></g>`,
    `<g id="topLive"></g>`,
    `<g id="rig">${needleRig()}</g>`,
  ],
});

/* ---------------- copy ---------------- */
const BOOK_DEPTH = "בטווח הדיקור הישר של הספר (0.2–0.5 צון)";
const PER = {
  "CA-4": {
    0: ["CA-4 (המחמם התחתון) נמצאת בשוליים הקדמיים של הזווית הפנימית של הלסת התחתונה.",
        "מתחת לעור, לפי הספר: פאשיה שטחית וענף הלחי של עצב הפנים; ובשכבה העמוקה – כרית השומן של הלחי, פאשיה עמוקה, שריר הלעיסה והחלק האמצעי של ענף הלסת."],
    2: ["המחט עוברת בפאשיה השטחית ובשומן התת-עורי.",
        "באזור עובר ענף הלחי של עצב הפנים – עצב תנועה (העיגול הכתום בחתך). המחט עוברת לידו ולא דרכו.",
        "מתחת לעור יש רשת כלי דם עדינה (מקלעת תת-עורית) עם לולאות נימים אל העור."],
    3: ["המחט חוצה את כרית השומן ואת הפאשיה העמוקה ומגיעה לשריר הלעיסה – כ-8.6 מ\"מ, " + BOOK_DEPTH + "."] },
  "CA-14": {
    0: ["CA-14 (הברך) נמצאת באמצע הקו בין זווית הלסת התחתונה לנקודת צ'נג-ג'יאנג (CV-24).",
        "מתחת לעור, לפי הספר: פאשיה שטחית, ענף הלחי של עצב הפנים והשוליים האחוריים של עורק הפנים; ובשכבה העמוקה – פאשיה עמוקה, השוליים הקדמיים של שריר הלעיסה וגוף הלסת התחתונה."],
    2: ["המחט עוברת בפאשיה השטחית ובשומן התת-עורי.",
        "כאן עובר עורק הפנים (העיגול האדום הגדול), והספר ממקם את הנקודה בשוליים האחוריים שלו – ממששים את הדופק ודוקרים לידו, לא עליו. הווריד (כחול) עובר מאחור.",
        "ענף הלחי של עצב הפנים (עיגול כתום) עובר באותה שכבה."],
    3: ["המחט חוצה את הפאשיה העמוקה ומגיעה לשוליים הקדמיים של שריר הלעיסה – כ-6.4 מ\"מ, " + BOOK_DEPTH + ". משמאל לגבול השריר יש שומן, ומתחת – גוף הלסת."] },
  "CA-1": {
    0: ["CA-1 (הראש) נמצאת צון אחד מעל אמצע הגבול העליון של קשת הלחי, ברקה.",
        "מתחת לעור, לפי הספר: פאשיה שטחית, ענף רקתי של עצב הפנים וענפי העורק והווריד הרקתיים השטחיים; ובשכבה העמוקה – פאשיה עמוקה, שריר הרקה וגומת הרקה."],
    2: ["המחט עוברת בפאשיה השטחית – ברקה היא דקה יותר מאשר בלחי.",
        "בשכבה הזו עוברים ענפי העורק והווריד הרקתיים השטחיים (אדום וכחול) וענף רקתי של עצב הפנים (עיגול כתום).",
        "מתחת לעור יש רשת כלי דם עדינה (מקלעת תת-עורית) עם לולאות נימים אל העור."],
    3: ["המחט חוצה את הפאשיה העמוקה (פאשיית הרקה) ונכנסת לשריר הרקה – כ-6.2 מ\"מ, " + BOOK_DEPTH + ". מתחת לשריר – עצם הרקה."] },
};
const SKIN = "עור הפנים דק ועשיר בכלי דם, וורידי הפנים מתקשרים לתוך הגולגולת – לכן חיטוי קפדני (ספר עמ' 154–155).";
const DEQI = ["בשיטה הזו הגעת הצ'י נקבעת לפי ההשפעה ולא לפי תחושת מחט: \"כשהצ'י מגיע – יש יעילות\".", "סיבוב המחט כורך סביבה סיבי רקמת חיבור (\"אחיזת המחט\") – Langevin ועמיתים, 2001."];
const BASE_STEPS = [
  { t: "השכבות בנקודה", src: ["ספר"], lines: [] },
  { t: "חדירה לעור", src: ["ספר עמ' 12, 155", "מחקר"], lines: [
    "המחט (0.14–0.20 מ\"מ) חוצה את האפידרמיס והדרמיס. הספר ממליץ על החדרה מהירה וללא כאב – דיקור מעופף או דרך צינורית.",
    "קצות עצב חופשיים בעור (סיבי Aδ ו-C) ומכנורצפטורים מגיבים למגע ולחדירה.",
    "בפנים התחושה עוברת בעצב הטריגמינוס; הספר רואה בטריגמינוס (תחושה) ובעצב הפנים (תנועה) את הבסיס האנטומי של השיטה."] },
  { t: "השכבה השטחית", src: ["ספר"], lines: [] },
  { t: "השכבה העמוקה – הגעת הצ'י", src: ["ספר 155", "מחקר"], lines: [] },
  { t: "תגובה עצבית מקומית", src: ["מחקר"], lines: [
    "קולטנים בעור, בפאשיה ובשריר שולחים אותות לאורך הסיב החושי – בפנים, אל גרעיני הטריגמינוס בגזע המוח.",
    "באותו סיב האות יכול לחזור בענפים צדדיים אל הרקמה הסמוכה – \"רפלקס אקסון\" – בלי לעבור דרך המוח."] },
  { t: "שחרור מתווכים", src: ["מחקר"], lines: [
    "מקצות העצב משתחררים נוירופפטידים – CGRP וחומר P (סגול) – שמרחיבים כלי דם קטנים.",
    "סביב המחט נמדדה עלייה מקומית באדנוזין (תכלת) שהפחיתה כאב דרך קולטני A1 – בניסויים בעכברים (Goldman ועמיתים, 2010)."] },
  { t: "זרימת דם", src: ["מחקר", "ספר עמ' 155"], lines: [
    "העורקיקים מתרחבים והזרימה בנימים מואצת – זו האדמומיות הקלה שנראית לפעמים סביב המחט.",
    "המחטים נשארות 20–40 דקות; אפשר לכוונן לפי התגובה (ספר עמ' 155)."] },
  { t: "הוצאה והחלמה", src: ["ספר עמ' 155", "השערה"], lines: [
    "בהוצאה לוחצים קצרות בכדור צמר גפן יבש ונמנעים מעיסוי (ספר עמ' 155).",
    "המחט משאירה תעלה זעירה שנסגרת במהירות: טסיות ורקמת חיבור אוטמות אותה.",
    "יש השערות שהמיקרו-פגיעה עצמה מעוררת תהליכי ריפוי מקומיים – זה עדיין לא הוכח."] },
];
const COPY = POINTS.map((pt) => BASE_STEPS.map((s, i) => {
  const per = PER[pt.code];
  const lines = i === 0 ? [...per[0], SKIN] : i === 2 ? per[2] : i === 3 ? [...per[3], ...DEQI] : s.lines;
  const src = i === 0 || i === 2 ? [`ספר עמ' ${pt.page}`] : i === 3 ? [`ספר עמ' ${pt.page}, 155`, "מחקר"] : s.src;
  return { t: i === 0 ? `השכבות בנקודה ${pt.code}` : s.t, lines, src };
}));

const live = `
const P = ${JSON.stringify(P)};
const MM = ${MM}, NX = ${NX}, Y0 = ${Y0}, BX0 = ${BX0}, BX1 = ${BX1}, BY0 = ${BY0}, TOP_REF = ${TOP_REF};
const PTS = ${JSON.stringify(POINTS.map(livePaths))};
const COPY = ${JSON.stringify(COPY)};
const NS = "http://www.w3.org/2000/svg";
const $ = (s) => document.querySelector(s);
const root = $("#atlasRoot");
const syncTheme = () => { const h = document.documentElement.dataset.theme; root.dataset.theme = h === "dark" || h === "light" ? h : (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"); };
syncTheme(); matchMedia("(prefers-color-scheme: light)").addEventListener("change", syncTheme);
new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

const F = (x, z) => iso([x, Y0, z], P);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const liveG = $("#live"), topG = $("#topLive"), rig = $("#rig"), readout = $("[data-readout]");
const svgEl = document.querySelector(".iso-stage svg");
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || liveG).appendChild(e); return e; };
const pathD = (list) => "M" + list.map(([x, z]) => F(x, z).map((v) => v.toFixed(1)).join(" ")).join(" L");
const lenOf = (list) => { let s = 0; for (let i = 1; i < list.length; i++) s += Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]); return s; };
const along = (list, t) => { let want = t * lenOf(list); for (let i = 1; i < list.length; i++) { const [ax, az] = list[i - 1], [bx, bz] = list[i]; const l = Math.hypot(bx - ax, bz - az); if (want <= l) { const u = l ? want / l : 0; return [ax + (bx - ax) * u, az + (bz - az) * u]; } want -= l; } return list[list.length - 1]; };
function ringPts(cx, cz, r) { const p = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r * 0.85]); } return p; }
function topEllipse(cx, cy, rx, ry, top) { let d = ""; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2; const [sx, sy] = iso([cx + Math.cos(a) * rx, Math.min(Y0, cy + Math.sin(a) * ry), top], P); d += (i ? " L" : "M") + sx.toFixed(1) + " " + sy.toFixed(1); } return d + "Z"; }

/* camera: the whole instrument on step 1, then a close-up of the cut around the needle */
const FULL = svgEl.getAttribute("viewBox").split(" ").map(Number);
function boxFor(x0, x1, z0, z1) {
  const c = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => F(x, z));
  let a = Math.min(...c.map((p) => p[0])), b = Math.min(...c.map((p) => p[1])), cx = Math.max(...c.map((p) => p[0])), d = Math.max(...c.map((p) => p[1]));
  const pad = 6; a -= pad; b -= pad; cx += pad; d += pad;
  let w = cx - a, h = d - b; const ar = FULL[2] / FULL[3];
  if (w / h > ar) { const nh = w / ar; b -= (nh - h) / 2; h = nh; } else { const nw = h * ar; a -= (nw - w) / 2; w = nw; }
  return [a, b, w, h];
}

/* per-point live scene */
let pi = 0, pt = PTS[0], E = null, ZOOM = null;
function buildScene() {
  liveG.innerHTML = ""; topG.innerHTML = "";
  const Z = pt.Z, PATHS = pt.PATHS;
  $("#cutLivePath").setAttribute("d", "M" + [[BX0, Z.bone.bot], [BX1, Z.bone.bot], [BX1, pt.TOP], [BX0, pt.TOP]].map(([x, z]) => F(x, z).join(" ")).join(" L") + "Z");
  const circle = (c, cls) => el("path", { class: cls, d: pathD(ringPts(c[0], c[1], c[2])) + "Z" });
  E = {
    plexus: el("path", { class: "bv-art", d: pathD(PATHS.plexus) }),
    loops: PATHS.loops.map((l) => el("path", { class: "bv-cap", d: pathD(l) })),
    feeder: el("path", { class: "bv-art", d: pathD(PATHS.feeder) }),
    artC: circle(pt.ART, "bv-art-x"), veinC: circle(pt.VEIN, "bv-vein-x"),
    sensory: el("path", { class: "nv-sense", d: pathD(PATHS.sensory) }),
    endings: PATHS.endings.map((l) => el("path", { class: "nv-sense nv-end", d: pathD(l) })),
    axon: el("path", { class: "nv-sense nv-axon", d: pathD(PATHS.axon) }),
    fas: [0.2, 0.5, 0.8].map((f) => ({ z: Z.fas.bot + (Z.fas.top - Z.fas.bot) * f, e: el("path", { class: "fas-line" }) })),
    track: el("path", { class: "nd-track" }),
    flare: el("path", { class: "flare" }, topG),
    halo: el("path", { class: "nd-halo" }),
  };
  const pool = (n, cls, r) => Array.from({ length: n }, () => el("circle", { r, class: cls, cx: -999, cy: -999 }));
  E.blood = pool(46, "pt-blood", 0.9); E.pulses = pool(10, "pt-pulse", 1.15); E.neuro = pool(26, "pt-neuro", 0.85); E.adeno = pool(40, "pt-adeno", 0.75); E.plate = pool(24, "pt-plate", 0.8);
  const bloodPaths = [PATHS.plexus, PATHS.feeder.slice().reverse(), ...PATHS.loops];
  E.blood.forEach((p, i) => { p.path = bloodPaths[i % bloodPaths.length]; p.t = (i * 0.137) % 1; p.rate = 0.05 + (i % 5) * 0.01; });
  E.neuro.forEach((p, i) => { p.seed = i; });
  E.adeno.forEach((p, i) => { p.a = (i / E.adeno.length) * Math.PI * 2; p.seed = (i * 0.61803) % 1; });
  E.plate.forEach((p, i) => { p.seed = (i * 0.38197) % 1; });
  const d = pt.depth, deep = Z.mus.top - 14;
  ZOOM = [FULL, boxFor(-30, 42, Z.sub.bot + 2, pt.TOP + 5), boxFor(-44, 58, Z.under.bot - 2, pt.TOP + 6),
    boxFor(-44, 80, deep, pt.TOP + 7), boxFor(-44, 80, deep, pt.TOP + 7), boxFor(-44, 80, deep, pt.TOP + 7),
    boxFor(-50, 80, Z.mus.top - 10, pt.TOP + 8), boxFor(-40, 62, Z.mus.top - 8, pt.TOP + 10)];
}

/* stage state, eased */
let step = 0, touring = !still.matches, idle = 0, tourClock = 0;
const DEPTHS = (i) => [-6, 1.2, Math.min(4.2, (pt.Z.sub.top - pt.Z.sub.bot) / MM * 0.7 + (pt.TOP - pt.Z.sub.top) / MM), pt.depth, pt.depth, pt.depth, pt.depth, -10][i];
const S = { depth: -6, sense: 0, signal: 0, mediators: 0, adeno: 0, flow: 0, whorl: 0, heal: 0 };
const targetFor = (i) => ({
  depth: DEPTHS(i),
  sense: i >= 1 && i <= 6 ? 1 : 0,
  signal: i >= 4 && i <= 6 ? 1 : 0,
  mediators: i >= 5 && i <= 6 ? 1 : 0,
  adeno: i >= 5 && i <= 6 ? 1 : 0,
  flow: i === 6 ? 1 : i === 7 ? 0.4 : i === 5 ? 0.35 : 0,
  whorl: i >= 3 && i <= 6 ? 1 : 0,
  heal: i === 7 ? 1 : 0,
});
let T = targetFor(0);

/* point selector, step chips, caption */
const chips = $("#steps"), cap = $("#cap"), pick = $("#points");
PTS.forEach((p, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "pt-b"; b.textContent = p.code + " · " + ["המחמם התחתון", "הברך", "הראש"][i]; b.onclick = () => setPoint(i); pick.appendChild(b); });
COPY[0].forEach((s, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "st"; b.onclick = () => go(i, true); chips.appendChild(b); });
function renderCaption() {
  const s = COPY[pi][step];
  [...chips.children].forEach((b, i) => { b.textContent = (i + 1) + ". " + (i === 0 ? "השכבות" : COPY[pi][i].t); b.setAttribute("aria-pressed", i === step ? "true" : "false"); });
  [...pick.children].forEach((b, i) => b.setAttribute("aria-pressed", i === pi ? "true" : "false"));
  cap.innerHTML = "";
  const h = document.createElement("h3"); h.textContent = s.t; cap.appendChild(h);
  s.lines.forEach((line, i) => { const p = document.createElement("p"); p.textContent = line; p.style.animationDelay = (still.matches ? 0 : 0.25 + i * 0.55) + "s"; cap.appendChild(p); });
  const src = document.createElement("div"); src.className = "srcs";
  s.src.forEach((t) => { const b = document.createElement("span"); b.className = "src " + (t.startsWith("ספר") ? "book" : t === "מחקר" ? "res" : "hyp"); b.textContent = t.startsWith("ספר") ? "📖 " + t : t === "מחקר" ? "🔬 מחקר – לא מהספר" : "❓ השערה"; src.appendChild(b); });
  cap.appendChild(src);
}
function setPoint(i) {
  pi = i; pt = PTS[i];
  document.querySelectorAll("[data-point]").forEach((g) => (g.style.display = +g.dataset.point === i ? "" : "none"));
  buildScene();
  S.depth = -6; for (const key in S) if (key !== "depth") S[key] = 0;
  go(step, true);
}
function go(i, byUser) {
  step = (i + COPY[pi].length) % COPY[pi].length; T = targetFor(step); renderCaption();
  if (byUser) { touring = false; $("#play").textContent = "▶ סיור"; clearTimeout(idle); if (!still.matches) idle = setTimeout(() => { touring = true; tourClock = 0; $("#play").textContent = "⏸ עצור"; }, 14000); }
  run();
}
$("#prev").onclick = () => go(step - 1, true);
$("#next").onclick = () => go(step + 1, true);
$("#play").onclick = () => { touring = !touring; tourClock = 0; $("#play").textContent = touring ? "⏸ עצור" : "▶ סיור"; run(); };
document.addEventListener("keydown", (e) => { if (e.target.closest && e.target.closest("button") && e.key === " ") return; if (e.key === "ArrowLeft") go(step + 1, true); if (e.key === "ArrowRight") go(step - 1, true); });

const ease = (v, t, dt, sec) => (still.matches ? t : v + (t - v) * (1 - Math.exp(-dt / sec)));
let clock = 0, last = 0, frame = 0, visible = true, VB = FULL.slice();
function draw() {
  const depth = S.depth, Z = pt.Z, PATHS = pt.PATHS;
  rig.setAttribute("transform", translateAlong(P, [0, 0, pt.TOP - TOP_REF - depth * MM]));
  svgEl.setAttribute("viewBox", VB.map((v) => v.toFixed(2)).join(" "));
  const tipZ = pt.TOP - depth * MM, inTissue = depth > 0 ? 1 : 0;
  E.track.setAttribute("d", pathD([[NX, pt.TOP], [NX, pt.TOP - pt.depth * MM]]));
  E.track.style.opacity = S.heal.toFixed(2);
  E.halo.setAttribute("d", inTissue ? pathD(ringPts(NX, tipZ, 2.4 + Math.sin(clock * 3) * 0.4)) + "Z" : "");
  E.halo.style.opacity = (inTissue ? 0.12 + 0.3 * S.whorl : 0).toFixed(2);
  const w = 1 + S.flow * 0.75;
  E.plexus.style.strokeWidth = (1.3 * w).toFixed(2); E.feeder.style.strokeWidth = (1.5 * w).toFixed(2);
  E.loops.forEach((l) => (l.style.strokeWidth = (0.7 * w).toFixed(2)));
  E.artC.setAttribute("d", pathD(ringPts(pt.ART[0], pt.ART[1], pt.ART[2] * (1 + S.flow * 0.3))) + "Z");
  E.flare.setAttribute("d", topEllipse(NX, Y0 - 9, 26, 9, pt.TOP));
  E.flare.style.opacity = (S.flow * 0.55).toFixed(2);
  E.sensory.style.opacity = (0.55 + 0.45 * Math.max(S.sense * 0.6, S.signal)).toFixed(2);
  E.endings.forEach((e, i) => { const near = i < 2 ? S.sense : S.signal; e.style.opacity = (0.45 + 0.55 * near).toFixed(2); e.classList.toggle("on", near > 0.5); });
  E.axon.style.opacity = (0.3 + 0.7 * S.signal).toFixed(2);
  E.fas.forEach(({ z, e }, j) => {
    const pts = [];
    for (let x = BX0; x <= BX1; x += 1.5) {
      const dx = x - NX, g = Math.exp(-(dx * dx) / 160) * S.whorl * inTissue;
      pts.push([x - Math.sign(dx) * g * 3.2 * Math.min(1, Math.abs(dx) / 3), z + Math.sin(x * 0.45 + j) * 0.3 + g * Math.sin(dx * 0.9 + clock * 2) * 0.9]);
    }
    e.setAttribute("d", pathD(pts));
  });
  const put = (p, x, z) => { const [sx, sy] = F(x, z); p.setAttribute("cx", sx.toFixed(1)); p.setAttribute("cy", sy.toFixed(1)); };
  E.blood.forEach((p) => { const [x, z] = along(p.path, p.t); put(p, x, z); });
  E.pulses.forEach((p, i) => {
    const path = i < 7 ? PATHS.sensory : PATHS.axon, phase = (clock * (i < 7 ? 0.42 : 0.55) + i / 7) % 1;
    const [x, z] = along(path, phase); put(p, x, z); p.style.opacity = (S.signal * Math.sin(Math.PI * phase)).toFixed(2);
  });
  E.neuro.forEach((p, i) => {
    const src = i % 2 ? PATHS.axon[PATHS.axon.length - 1] : PATHS.endings[i % 4 === 0 ? 0 : 1][2];
    const life = (clock * 0.35 + p.seed * 0.137) % 1, ang = p.seed * 2.4 + life, r = life * 7;
    put(p, src[0] + Math.cos(ang) * r, src[1] - 0.5 + Math.sin(ang) * r * 0.5); p.style.opacity = (S.mediators * (1 - life)).toFixed(2);
  });
  E.adeno.forEach((p) => {
    const life = (clock * 0.22 + p.seed) % 1, r = 2 + life * 15;
    put(p, NX + Math.cos(p.a) * r, tipZ + 4 + Math.sin(p.a) * r * 0.55); p.style.opacity = (S.adeno * inTissue * (1 - life) * 0.95).toFixed(2);
  });
  E.plate.forEach((p) => {
    const z = pt.TOP - p.seed * pt.depth * MM, side = (p.seed * 13) % 1 < 0.5 ? -1 : 1;
    const pull = Math.min(1, S.heal * 1.4), x = NX + side * (6 - pull * 5.2) * (0.6 + 0.4 * Math.sin(p.seed * 9 + clock));
    put(p, x, z); p.style.opacity = (S.heal * 0.9).toFixed(2);
  });
  const mm = Math.max(0, depth);
  const text = pt.code + " · שלב " + (step + 1) + "/8 · עומק " + mm.toFixed(1) + " מ\\"מ" + (mm > 0.05 ? " (≈" + (mm / 20).toFixed(2) + " צון)" : "");
  if (readout.textContent !== text) readout.textContent = text;
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60; last = now;
  if (!still.matches) clock += dt;
  if (touring) { tourClock += dt; if (tourClock > 7.5) { tourClock = 0; go(step + 1, false); } }
  for (const key in S) S[key] = ease(S[key], T[key], dt, key === "depth" ? (step === 7 ? 0.9 : 1.1) : 0.8);
  VB = VB.map((v, i) => ease(v, ZOOM[step][i], dt, 0.75));
  const speed = 0.35 + S.flow * 1.4;
  E.blood.forEach((p) => (p.t = (p.t + p.rate * speed * dt * (p.path.length > 4 ? 1 : 2.4)) % 1));
  draw();
  frame = visible ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((en) => { visible = en[en.length - 1].isIntersecting; if (visible) run(); }).observe($(".iso-stage"));
$("#play").textContent = touring ? "⏸ עצור" : "▶ סיור";
buildScene(); renderCaption(); draw(); run();
`;

const CSS = `
:root{--pg:#0b0b0b}
@media (prefers-color-scheme: light){:root:not([data-theme="dark"]){--pg:#f2f2ef}}
:root[data-theme="light"]{--pg:#f2f2ef} :root[data-theme="dark"]{--pg:#0b0b0b}
body{background:var(--pg)}
#atlasRoot{background:var(--anatomy-page);color:var(--anatomy-text);min-height:100vh;font:14px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;direction:rtl}
.iso-page{width:min(720px,100% - 32px);margin:28px auto 64px}
.iso-plate-corner{direction:rtl}
.iso-plate-corner[data-corner="readout"]{font-variant-numeric:tabular-nums}
.iso-stage{direction:ltr;overflow:hidden} .iso-stage svg{overflow:hidden}
.intro{margin:0 0 14px} .intro h1{margin:0;font-size:1.5rem;color:var(--anatomy-strong);text-wrap:balance} .intro p{margin:4px 0 0;color:var(--anatomy-text)}
.iso{--t-epi:#d7a98e;--t-derm:#c98b7d;--t-sub:#d8bd7c;--t-bfp:#e0c27a;--t-fas:#cfc8b8;--t-mas:#9e4a46;--t-tem:#97494a;--t-bone:#d9d0bd;--t-line:#00000033;--t-fat:#ffffff3a;--t-fiber:#ffffff1f;
  --c-art:#e5484d;--c-vein:#5b7bd6;--c-cap:#ff7a7f;--c-sense:#f3d34a;--c-motor:#f0a23b;--c-pulse:#fff6c8;--c-neuro:#b779f2;--c-adeno:#46d1e0;--c-plate:#f4eee6;--c-shaft:#e8e8ea;--side:.30}
.iso[data-theme="light"]{--t-line:#0000002a;--t-fat:#ffffff59;--t-fiber:#ffffff26;--c-pulse:#b8860b;--c-plate:#8a7f72;--c-shaft:#4a4a50;--side:.16}
.tx{stroke:none} .tx-epi{fill:var(--t-epi)} .tx-derm{fill:var(--t-derm)} .tx-sub{fill:var(--t-sub)} .tx-bfp{fill:var(--t-bfp)} .tx-fas{fill:var(--t-fas)} .tx-mas{fill:var(--t-mas)} .tx-tem{fill:var(--t-tem)} .tx-bone{fill:var(--t-bone)}
.tx-side{filter:brightness(calc(1 - var(--side)))} .tx-topface{filter:brightness(1.07)}
.tx-line{fill:none;stroke:var(--t-line);stroke-width:.5} .tx-strong{stroke-width:.7}
.tx-fat{fill:none;stroke:var(--t-fat);stroke-width:.45} .tx-fiber{fill:none;stroke:var(--t-fiber);stroke-width:.4}
.tx-fat-dot{fill:none;stroke:#00000026;stroke-width:.4} .tx-fib-dot{fill:#00000030}
.tx-cortex{fill:#f3ecdd;opacity:.75} .iso[data-theme="light"] .tx-cortex{fill:#fffaf0}
.fas-line{fill:none;stroke:#ffffff8c;stroke-width:.5} .iso[data-theme="light"] .fas-line{stroke:#8f8775}
.bv-art{fill:none;stroke:var(--c-art);stroke-linecap:round;opacity:.9} .bv-cap{fill:none;stroke:var(--c-cap);stroke-linecap:round;opacity:.75}
.bv-art-x{fill:var(--c-art);stroke:#00000055;stroke-width:.5} .bv-vein-x{fill:var(--c-vein);stroke:#00000055;stroke-width:.5}
.nv-sense{fill:none;stroke:var(--c-sense);stroke-width:.9;stroke-linecap:round;transition:opacity .4s} .nv-end{stroke-width:.6} .nv-end.on{filter:drop-shadow(0 0 1.6px var(--c-sense))}
.nv-axon{stroke-dasharray:1.6 1.2}
.nv-motor{fill:var(--c-motor);stroke:#00000066;stroke-width:.5}
.nd-shaft{stroke:var(--c-shaft);stroke-width:.75;stroke-linecap:round}
.nd-track{fill:none;stroke:#7a1f22;stroke-width:1.1;stroke-dasharray:.8 1;opacity:0} .iso[data-theme="light"] .nd-track{stroke:#a1373a}
.nd-halo{fill:#ffffff;opacity:0;mix-blend-mode:soft-light} .iso[data-theme="light"] .nd-halo{fill:#000}
.flare{fill:#ff5a5f;opacity:0;mix-blend-mode:multiply;filter:blur(2.5px)} .iso[data-theme="dark"] .flare{mix-blend-mode:screen;fill:#ff6b6b}
.pt-blood{fill:#ffd3d4;opacity:.85} .iso[data-theme="light"] .pt-blood{fill:#7d0f14}
.pt-pulse{fill:var(--c-pulse);filter:drop-shadow(0 0 2px var(--c-sense))}
.pt-neuro{fill:var(--c-neuro)} .pt-adeno{fill:var(--c-adeno)} .pt-plate{fill:var(--c-plate)}
.ctl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:12px}
.ctl .nav{display:flex;gap:6px;margin-inline-start:auto}
#points{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.pt-b{font:inherit;font-size:.82rem;font-weight:600;border:1px solid var(--anatomy-faint);background:var(--anatomy-card);color:var(--anatomy-text);border-radius:8px;padding:5px 12px;cursor:pointer}
.pt-b[aria-pressed="true"]{border-color:var(--c-sense);color:var(--anatomy-strong);box-shadow:inset 0 -2px 0 var(--c-sense)}
.st,.ctl button{font:inherit;font-size:.8rem;border:1px solid var(--anatomy-faint);background:var(--anatomy-card);color:var(--anatomy-text);border-radius:999px;padding:4px 10px;cursor:pointer}
.st[aria-pressed="true"]{background:var(--anatomy-strong);color:var(--anatomy-card);border-color:var(--anatomy-strong);font-weight:600}
.st:focus-visible,.ctl button:focus-visible,.pt-b:focus-visible{outline:2px solid var(--c-sense);outline-offset:2px}
#steps{display:flex;flex-wrap:wrap;gap:6px}
#cap{margin-top:12px;min-height:9.5em} #cap h3{margin:0 0 6px;color:var(--anatomy-strong);font-size:1.08rem}
#cap p{margin:0 0 6px;opacity:0;transform:translateY(4px);animation:rise .6s var(--anatomy-ease) forwards;max-width:65ch}
@keyframes rise{to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){#cap p{animation:none;opacity:1;transform:none}}
.srcs{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.src{font-size:.74rem;border-radius:6px;padding:1px 8px;border:1px solid}
.src.book{color:#3fb68b;border-color:#3fb68b55} .src.res{color:#6b9bff;border-color:#6b9bff55} .src.hyp{color:#e0a43a;border-color:#e0a43a55}
.legend2{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;font-size:.78rem}
.legend2 i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-inline-end:5px;vertical-align:-1px}
.fine{font-size:.74rem;color:var(--anatomy-muted);margin-top:10px}
`;

const legend = [
  ["var(--c-sense)", "סיב חושי (טריגמינוס) וקצות עצב"], ["var(--c-motor)", "ענף של עצב הפנים"], ["var(--c-art)", "עורקים, עורקיקים ונימים"],
  ["var(--c-vein)", "וריד"], ["var(--c-pulse)", "אות עצבי"], ["var(--c-neuro)", "CGRP / חומר P"], ["var(--c-adeno)", "אדנוזין"], ["var(--c-plate)", "טסיות"],
].map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join("");
const layerKey = ["epi", "derm", "sub", "bfp", "fas", "mas", "tem", "bone"].map((id) => `<span><i style="background:var(--t-${id});border-radius:2px"></i>${NAMES[id]}</span>`).join("");

const plate = k.plateHtml({
  fig: "איור 1", title: "מה קורה מתחת למחט", hint: "שלבים: לחצו או חיצים",
  readout: "CA-4 · שלב 1/8 · עומק 0.0 מ\"מ", keys: [], caption: "",
  body: `<div class="iso-stage" tabindex="0" aria-label="חתך רקמת הפנים בנקודת דיקור לחי עם מחט דיקור">${svg}</div>`,
});

const page = `<title>מה קורה מתחת למחט</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>${k.ISO_CSS}${CSS}</style>
<div id="atlasRoot" class="iso" data-theme="dark">
<main class="iso-page">
  <header class="intro"><h1>מה קורה מתחת למחט</h1><p>חתך של הפנים בשלוש נקודות דיקור לחי: השכבות לפי הספר, והתהליכים שמחקר הפיזיולוגיה מתאר סביב מחט דיקור.</p></header>
  ${plate}
  <div id="points" role="group" aria-label="נקודה"></div>
  <div class="ctl"><div id="steps" role="group" aria-label="שלבים"></div>
    <div class="nav"><button type="button" id="prev" aria-label="שלב קודם">→</button><button type="button" id="play">⏸ עצור</button><button type="button" id="next" aria-label="שלב הבא">←</button></div></div>
  <section id="cap" aria-live="polite"></section>
  <div class="legend2">${layerKey}</div>
  <div class="legend2">${legend}</div>
  <p class="fine">המחשה לימודית, לא ייעוץ רפואי. סדר השכבות בכל נקודה לפי הספר (CA-4 עמ' 41, CA-14 עמ' 45–46, CA-1 עמ' 39–40); העוביים משוערים ומשתנים בין מטופלים, והאפידרמיס מוגדל כדי שייראה. המרה לצון לפי צון ≈ 20 מ"מ (רוחב אגודל). תהליכים שמסומנים "מחקר" אינם מהספר.</p>
</main></div>
<script>${(KIT + "\n" + live).replace(/<\/(script)/gi, "<\\/$1")}</script>`;
writeFileSync(OUT, page);
console.log("wrote", OUT, (page.length / 1024).toFixed(0) + " KB");
