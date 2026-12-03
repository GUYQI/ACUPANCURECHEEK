// "מה קורה מתחת למחט" – a cross-section of the cheek at CA-4 on a lab stand, with a needle on a carriage.
// Build: node tools/needle-figure/build.mjs <out.html>   (writes the artifact page: no <html>/<head>/<body>)
// The front face of the tissue block is the anatomical cut; the needle runs in that plane.
// Layer order and the CA-4 layers come from the book (p. 41); thicknesses are approximate (marked on the page).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || join(HERE, "needle-figure.html");
const KIT = readFileSync(join(HERE, "kit", "iso-kit.mjs"), "utf8").replace(/^export /gm, "");

const W = 640, H = 470;
const MM = 4.4;                         // world units per millimetre
const BX0 = -80, BX1 = 80, BY0 = -30, Y0 = 0;   // tissue block; Y0 = the cut face
const TRAY_Z = 4;
// top → bottom (mm). Epidermis is drawn 3× thicker than life so it can be seen.
const LAYERS = [
  { id: "epi", mm: 0.35, he: "אפידרמיס" },
  { id: "derm", mm: 1.6, he: "דרמיס" },
  { id: "sub", mm: 3.4, he: "פאשיה שטחית ושומן" },
  { id: "bfp", mm: 2.6, he: "כרית השומן של הלחי" },
  { id: "fas", mm: 0.5, he: "פאשיה עמוקה" },
  { id: "mas", mm: 9.0, he: "שריר הלעיסה" },
  { id: "bone", mm: 3.5, he: "ענף הלסת" },
];
let z = TRAY_Z + LAYERS.reduce((s, l) => s + l.mm, 0) * MM;
const TOP = z;
for (const l of LAYERS) { l.top = z; z -= l.mm * MM; l.bot = z; }
const L = Object.fromEntries(LAYERS.map((l) => [l.id, l]));
const NX = 2;                     // needle x on the cut face
const SHAFT = 13 * MM, HANDLE = 22, HANDLE_R = 2.3;
const POST = [-104, -8], POST_TOP = TOP + SHAFT + HANDLE + 46;
const PLATE = { x: -128, y: -56, w: 236, d: 74, r: 7 };

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -14, 0), [POST[0], POST[1], POST_TOP + 4], [BX1, Y0, TOP], [BX1, BY0, TOP], [NX, Y0, TOP + SHAFT + HANDLE + 30]],
  W, H, { pad: 26, azimuth: 58, elevation: 26 },
);
const at = (p) => k.iso(p, P);
const F = (x, zz) => at([x, Y0, zz]);                 // a point on the cut face
const pts = (list) => list.map(([x, zz]) => F(x, zz).map((v) => v.toFixed(1)).join(" "));
const poly = (list) => "M" + pts(list).join(" L") + "Z";
const line = (list) => "M" + pts(list).join(" L");
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const quad = (a, b, c, d) => "M" + [a, b, c, d].map((p) => at(p).map((v) => v.toFixed(1)).join(" ")).join(" L") + "Z";
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/* ---------------- the stand ---------------- */
function stand() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -14, 14, P)}"/>`];
  for (const [x, y] of k.corners(PLATE, 16).sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P))) {
    out.push(S(k.cylinder(x, y, 6.5, -14, 1.6, P, 24), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5, -12.4, 4.4, P, 24), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -8, 8, P, 8, 1.2), { tone: "mid" }));
  out.push(Ln(k.planOutline(k.insetPlan(PLATE, 4.5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 9);
  out.push(Ln(screws.map(([x, y]) => k.ring(x, y, 2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // label plate with three rule lines (front-right)
  const lab = { x: 84, y: 4, w: 18, d: 10, r: 1 };
  out.push(S(k.slabOf(lab, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  out.push(Ln([2.5, 5, 7.5].map((yy) => k.lineOnTop([lab.x + 2.5, lab.y + yy], [lab.x + lab.w - 2.5, lab.y + yy], 0.6, P)).join(""), { tone: "faint", free: true }));
  // glass tray under the specimen
  const tray = { x: BX0 - 6, y: BY0 - 6, w: BX1 - BX0 + 12, d: Y0 - BY0 + 12, r: 2 };
  out.push(S(k.slabOf(tray, 0, TRAY_Z, P, 4, 0.6), { tone: "lo" }));
  out.push(D(k.corners(tray, 3).map(([x, y]) => at([x, y, TRAY_Z])), { size: 0.4 }));
  return out.join("");
}

function postAndRuler() {
  const out = [];
  const [px, py] = POST;
  out.push(S(k.cylinder(px, py, 9, 0, 5, P, 32, 0.6), { tone: "mid" }));
  out.push(D([0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + 0.4; return at([px + Math.cos(a) * 6.8, py + Math.sin(a) * 6.8, 5]); }), { size: 0.45 }));
  out.push(S(k.cylinder(px, py, 3.4, 5, POST_TOP - 5, P, 28), { tone: "mid", crease: "none" }));
  out.push(Ln([30, 60, 90, 120].map((zz) => k.sideArc(px, py, 3.4, zz, P, 14)).join(""), { tone: "faint" }));
  out.push(S(k.cylinder(px, py, 4.2, POST_TOP, 2.4, P, 28), { tone: "mid" }));
  // depth ruler standing at the front-left corner of the specimen, zero at the skin
  const R = { x: BX0 - 13, y: Y0 - 5, w: 6, d: 5, r: 0.8 };
  out.push(S(k.slabOf(R, TRAY_Z, TOP + 8 - TRAY_Z, P, 3, 0.4), { tone: "mid" }));
  const minor = [], major = [];
  for (let mm = 0; mm <= 20; mm++) {
    const zz = TOP - mm * MM;
    const long = mm % 5 === 0;
    (long ? major : minor).push(k.segment([R.x + R.w - (long ? 4.2 : 2.4), R.y + R.d, zz], [R.x + R.w, R.y + R.d, zz], P));
  }
  out.push(Ln(minor.join(""), { tone: "lo" }), Ln(major.join(""), { tone: "hi" }));
  out.push(k.faceTextSvg(k.sideMatrix([R.x + 1.4, R.y + R.d, TOP + 3.2], 0, P, "left"), "0", { size: 2.6, tone: "mid" }));
  out.push(k.faceTextSvg(k.sideMatrix([R.x + 1.4, R.y + R.d, TOP - 10 * MM + 1.2], 0, P, "left"), "10", { size: 2.6, tone: "mid" }));
  out.push(k.faceTextSvg(k.sideMatrix([R.x + 1.4, R.y + R.d, TOP - 20 * MM + 1.2], 0, P, "left"), "20", { size: 2.6, tone: "mid" }));
  out.push(D([at([R.x + 3, R.y + R.d, TOP + 6.5])], { size: 0.4 }));
  return out.join("");
}

/* carriage + arm + needle, built with the needle tip at the skin; moved as one group */
function needleRig() {
  const out = [];
  const [px, py] = POST;
  const armZ = TOP + SHAFT + HANDLE + 4;
  const car = { x: px - 6.5, y: py - 6.5, w: 13, d: 13, r: 2.2 };
  out.push(S(k.slabOf(car, armZ - 9, 16, P, 4, 0.6), { tone: "mid" }));
  out.push(Ln(k.sideSeam(car, armZ - 1, P, 4), { tone: "faint" }));
  const knob = [px - 8.5, py + 9];
  out.push(S(k.slabOf({ x: knob[0] - 1.2, y: car.y + car.d - 0.5, w: 2.4, d: 3, r: 0.6 }, armZ - 4, 3, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(knob[0], knob[1] + 1, 3.4, armZ - 6, 7, P, 22), { tone: "mid" }));
  out.push(Ln(k.knurl(knob[0], knob[1] + 1, 3.4, armZ - 6, armZ + 1, 20, P), { tone: "lo" }));
  const arm = { x: px + 6, y: Y0 - 3, w: NX - px - 6 + 4, d: 6, r: 1.6 };
  out.push(S(k.slabOf(arm, armZ, 5, P, 4, 0.5), { tone: "mid" }));
  out.push(D([at([arm.x + 5, Y0, armZ + 5]), at([arm.x + arm.w - 9, Y0, armZ + 5])], { size: 0.45 }));
  // chuck around the handle top
  out.push(S(k.cylinder(NX, Y0, 3.6, armZ - 3, 3, P, 24), { tone: "mid" }));
  // handle: wire-wound, as on a real acupuncture needle
  const h0 = TOP + SHAFT, h1 = h0 + HANDLE;
  out.push(S(k.cylinder(NX, Y0, 1.1, h0 - 1.6, 1.6, P, 16), { tone: "hi" }));
  out.push(S(k.cylinder(NX, Y0, HANDLE_R, h0, HANDLE - 3, P, 24), { tone: "hi", lit: true }));
  out.push(Ln(Array.from({ length: 16 }, (_, i) => k.sideArc(NX, Y0, HANDLE_R, h0 + 1 + i * ((HANDLE - 5) / 15), P, 12)).join(""), { tone: "lo" }));
  out.push(S(k.cylinder(NX, Y0, HANDLE_R + 0.5, h1 - 3, 3, P, 24), { tone: "hi" }));
  // shaft (0.16 mm in life; drawn as a fine bright line)
  out.push(`<path class="nd-shaft" d="M${at([NX, Y0, h0 - 1.6]).join(" ")} L${at([NX, Y0, TOP]).join(" ")}"/>`);
  out.push(D([at([NX, Y0, TOP])], { size: 0.55, tone: "hi" }));
  return out.join("");
}

/* ---------------- the specimen ---------------- */
function specimen() {
  const out = [`<path class="iso-halo" d="${k.haloOf({ x: BX0, y: BY0, w: BX1 - BX0, d: Y0 - BY0, r: 1 }, TRAY_Z, 2, P)}" style="opacity:.45"/>`];
  // right side face and front cut face, per layer
  for (const l of LAYERS) {
    out.push(`<path class="tx tx-${l.id} tx-side" d="${quad([BX1, Y0, l.bot], [BX1, BY0, l.bot], [BX1, BY0, l.top], [BX1, Y0, l.top])}"/>`);
    out.push(`<path class="tx tx-${l.id}" d="${quad([BX0, Y0, l.bot], [BX1, Y0, l.bot], [BX1, Y0, l.top], [BX0, Y0, l.top])}"/>`);
  }
  out.push(`<path class="tx tx-epi tx-topface" d="${quad([BX0, BY0, TOP], [BX1, BY0, TOP], [BX1, Y0, TOP], [BX0, Y0, TOP])}"/>`);
  // skin pores on the top
  seed = 3;
  out.push(D(Array.from({ length: 34 }, () => at([BX0 + 6 + rnd() * (BX1 - BX0 - 12), BY0 + 3 + rnd() * (Y0 - BY0 - 6), TOP])), { size: 0.35, tone: "lo" }));

  const cut = [];
  // epidermis/dermis junction (rete ridges)
  const ridge = []; for (let x = BX0; x <= BX1; x += 2) ridge.push([x, L.epi.bot + Math.sin(x * 0.5) * 0.9]);
  cut.push(`<path class="tx-line" d="${line(ridge)}"/>`);
  cut.push(`<path class="tx-line tx-strong" d="${line([[BX0, TOP - 0.35], [BX1, TOP - 0.35]])}"/>`);
  // fat lobules in the subcutis and the buccal fat pad
  seed = 11;
  const blob = (cx, cz, r) => { const p = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r * 0.82]); } return poly(p); };
  for (const [lay, rr] of [[L.sub, 3.1], [L.bfp, 4.2]]) {
    for (let x = BX0 + rr + 1; x < BX1 - rr; x += rr * 2.05) for (let zz = lay.bot + rr; zz < lay.top - rr * 0.8; zz += rr * 1.75) {
      cut.push(`<path class="tx-fat" d="${blob(x + (rnd() - 0.5) * 1.4, zz + (rnd() - 0.5) * 1.2, rr * (0.82 + rnd() * 0.16))}"/>`);
    }
  }
  // septa of the buccal fat pad capsule
  cut.push(`<path class="tx-line" d="${line([[BX0, L.bfp.top - 0.4], [BX1, L.bfp.top - 0.4]])}"/>`);
  // masseter: fascicles (oblique fibres) and perimysium
  for (let x = BX0 - 40; x < BX1; x += 2.6) cut.push(`<path class="tx-fiber" d="${line([[x, L.mas.top - 0.6], [x + 22, L.mas.bot + 0.6]].map(([xx, zz]) => [Math.max(BX0, Math.min(BX1, xx)), zz]))}"/>`);
  for (let x = BX0 - 30; x < BX1; x += 17) cut.push(`<path class="tx-line" d="${line([[x, L.mas.top - 0.6], [x + 22, L.mas.bot + 0.6]].map(([xx, zz]) => [Math.max(BX0, Math.min(BX1, xx)), zz]))}"/>`);
  // bone: cortex band and cancellous dots
  cut.push(`<path class="tx-cortex" d="${poly([[BX0, L.bone.top], [BX1, L.bone.top], [BX1, L.bone.top - 3.4], [BX0, L.bone.top - 3.4]])}"/>`);
  seed = 21;
  cut.push(D(Array.from({ length: 70 }, () => F(BX0 + 2 + rnd() * (BX1 - BX0 - 4), L.bone.bot + 1.5 + rnd() * (L.bone.top - L.bone.bot - 6))), { size: 0.55, tone: "lo" }));
  // facial nerve, buccal branch (book: superficial layer of CA-4) – runs across the cut
  const fx = -30, fz = (L.sub.top + L.sub.bot) / 2 - 2;
  cut.push(`<path class="nv-motor" d="${blob(fx, fz, 2.6)}"/>`, D([F(fx - 0.8, fz + 0.4), F(fx + 0.9, fz - 0.3), F(fx, fz - 0.9)], { size: 0.35, tone: "lo" }));
  // deep vessels crossing the cut (artery and vein of the masseteric region), in the fat pad
  return { out: out.join(""), cut: cut.join(""), facial: [fx, fz] };
}

/* paths for the live layer (world x, z on the cut face) */
const Z = Object.fromEntries(LAYERS.map((l) => [l.id, { top: +l.top.toFixed(2), bot: +l.bot.toFixed(2) }]));
const plexusZ = L.derm.bot + 1.6;
const ART = [44, (L.bfp.top + L.bfp.bot) / 2 + 0.6], VEIN = [56, (L.bfp.top + L.bfp.bot) / 2 - 0.4];
const PATHS = {
  // sensory (trigeminal) fibre: from the skin near the needle, down through the subcutis, out to the right edge
  sensory: [[-2, L.epi.bot - 0.4], [-3, L.derm.bot + 0.8], [6, L.sub.top - 1.4], [22, L.sub.bot + 2.4], [48, L.sub.bot + 1.6], [BX1, L.sub.bot + 2.2]],
  endings: [
    [[-3, L.derm.bot + 0.8], [-9, L.derm.top - 2.6], [-12, L.epi.bot - 0.2]],
    [[-3, L.derm.bot + 0.8], [3.5, L.derm.top - 2.8], [7, L.epi.bot - 0.3]],
    [[22, L.sub.bot + 2.4], [18, L.sub.top - 1], [20, L.epi.bot - 0.2]],
    [[6, L.sub.top - 1.4], [10, L.fas.top + 0.2], [9, L.mas.top - 3]],
  ],
  axon: [[22, L.sub.bot + 2.4], [28, L.sub.top - 2.6], [31, plexusZ + 0.4]],
  plexus: [[BX0, plexusZ], [-50, plexusZ + 0.5], [-20, plexusZ - 0.4], [10, plexusZ + 0.3], [40, plexusZ - 0.3], [BX1, plexusZ]],
  loops: [-56, -30, -12, 18, 34, 62].map((x) => [[x - 2.2, plexusZ], [x - 1.6, L.epi.bot - 1.2], [x + 1.6, L.epi.bot - 1.2], [x + 2.2, plexusZ]]),
  feeder: [[ART[0], ART[1] + 2], [38, L.sub.bot + 0.6], [30, L.sub.top - 1.2], [24, plexusZ]],
};

const spec = specimen();
const svg = k.figureSvg({
  width: W, height: H,
  label: "חתך של רקמת הלחי בנקודה CA-4 על מעמד מעבדה, עם מחט דיקור על עגלה. החזית של הגוש היא החתך האנטומי: עור, פאשיה שטחית ושומן, כרית השומן של הלחי, פאשיה עמוקה, שריר הלעיסה וענף הלסת. המחט יורדת לעומק של כ-8.6 מילימטר, והאנימציה מראה תגובה עצבית, שחרור מתווכים, זרימת דם והחלמה.",
  body: [
    stand(),
    postAndRuler(),
    spec.out,
    `<clipPath id="cutClip"><path d="${quad([BX0, Y0, L.bone.bot], [BX1, Y0, L.bone.bot], [BX1, Y0, TOP], [BX0, Y0, TOP])}"/></clipPath>`,
    `<g clip-path="url(#cutClip)">${spec.cut}<g id="live"></g></g>`,
    // block edges
    Ln("M" + [[BX0, Y0, L.bone.bot], [BX1, Y0, L.bone.bot], [BX1, BY0, L.bone.bot], [BX1, BY0, TOP], [BX0, BY0, TOP], [BX0, Y0, TOP], [BX0, Y0, L.bone.bot]].map((p) => at(p).join(" ")).join(" L") + `M${at([BX1, Y0, L.bone.bot]).join(" ")} L${at([BX1, Y0, TOP]).join(" ")} L${at([BX1, BY0, TOP]).join(" ")}M${at([BX1, Y0, TOP]).join(" ")} L${at([BX0, Y0, TOP]).join(" ")}`, { tone: "hi" }),
    `<g id="topLive"></g>`,
    `<g id="rig">${needleRig()}</g>`,
  ],
});

/* ---------------- copy ---------------- */
const STEPS = [
  { t: "השכבות בנקודה CA-4", depth: -6, src: ["ספר עמ' 41"], lines: [
    "CA-4 (המחמם התחתון) נמצאת בשוליים הקדמיים של הזווית הפנימית של הלסת התחתונה.",
    "מתחת לעור, לפי הספר: פאשיה שטחית וענף הלחי של עצב הפנים, ואז כרית השומן של הלחי, פאשיה עמוקה, שריר הלעיסה והחלק האמצעי של ענף הלסת.",
    "עור הפנים דק ועשיר בכלי דם, וורידי הפנים מתקשרים לתוך הגולגולת – לכן חיטוי קפדני (ספר עמ' 154–155)."] },
  { t: "חדירה לעור", depth: 1.2, src: ["ספר עמ' 12, 155", "מחקר"], lines: [
    "המחט (0.14–0.20 מ\"מ) חוצה את האפידרמיס והדרמיס. הספר ממליץ על החדרה מהירה וללא כאב – דיקור מעופף או דרך צינורית.",
    "קצות עצב חופשיים בעור (סיבי Aδ ו-C) ומכנורצפטורים מגיבים למגע ולחדירה.",
    "בפנים התחושה עוברת בעצב הטריגמינוס; הספר רואה בטריגמינוס (תחושה) ובעצב הפנים (תנועה) את הבסיס האנטומי של השיטה."] },
  { t: "השכבה השטחית", depth: 4.2, src: ["ספר עמ' 41"], lines: [
    "המחט עוברת בפאשיה השטחית ובשומן התת-עורי.",
    "באזור עובר ענף הלחי של עצב הפנים – עצב תנועה (העיגול הצהוב-כתום בחתך). המחט עוברת לידו ולא דרכו.",
    "מתחת לעור יש רשת כלי דם עדינה (מקלעת תת-עורית) עם לולאות נימים אל העור."] },
  { t: "השכבה העמוקה – הגעת הצ'י", depth: 8.6, src: ["ספר עמ' 41, 155", "מחקר"], lines: [
    "המחט חוצה את כרית השומן ואת הפאשיה העמוקה ומגיעה לשריר הלעיסה – כ-8.6 מ\"מ, בטווח הדיקור הישר של הספר (0.2–0.5 צון).",
    "בשיטה הזו הגעת הצ'י נקבעת לפי ההשפעה ולא לפי תחושת מחט: \"כשהצ'י מגיע – יש יעילות\".",
    "סיבוב המחט כורך סביבה סיבי רקמת חיבור (\"אחיזת המחט\") – Langevin ועמיתים, 2001."] },
  { t: "תגובה עצבית מקומית", depth: 8.6, src: ["מחקר"], lines: [
    "קולטנים בעור, בפאשיה ובשריר שולחים אותות לאורך הסיב החושי – בפנים, אל גרעיני הטריגמינוס בגזע המוח.",
    "באותו סיב האות יכול לחזור בענפים צדדיים אל הרקמה הסמוכה – \"רפלקס אקסון\" – בלי לעבור דרך המוח."] },
  { t: "שחרור מתווכים", depth: 8.6, src: ["מחקר"], lines: [
    "מקצות העצב משתחררים נוירופפטידים – CGRP וחומר P (סגול) – שמרחיבים כלי דם קטנים.",
    "סביב המחט נמדדה עלייה מקומית באדנוזין (תכלת) שהפחיתה כאב דרך קולטני A1 – בניסויים בעכברים (Goldman ועמיתים, 2010)."] },
  { t: "זרימת דם", depth: 8.6, src: ["מחקר", "ספר עמ' 155"], lines: [
    "העורקיקים מתרחבים והזרימה בנימים מואצת – זו האדמומיות הקלה שנראית לפעמים סביב המחט.",
    "המחטים נשארות 20–40 דקות; אפשר לכוונן לפי התגובה (ספר עמ' 155)."] },
  { t: "הוצאה והחלמה", depth: -10, src: ["ספר עמ' 155", "השערה"], lines: [
    "בהוצאה לוחצים קצרות בכדור צמר גפן יבש ונמנעים מעיסוי (ספר עמ' 155).",
    "המחט משאירה תעלה זעירה שנסגרת במהירות: טסיות ורקמת חיבור אוטמות אותה.",
    "יש השערות שהמיקרו-פגיעה עצמה מעוררת תהליכי ריפוי מקומיים – זה עדיין לא הוכח."] },
];

const live = `
const P = ${JSON.stringify(P)};
const Z = ${JSON.stringify(Z)}, TOP = ${TOP}, MM = ${MM}, NX = ${NX}, Y0 = ${Y0}, BX0 = ${BX0}, BX1 = ${BX1}, BY0 = ${BY0};
const PATHS = ${JSON.stringify(PATHS)};
const ART = ${JSON.stringify(ART)}, VEIN = ${JSON.stringify(VEIN)};
const STEPS = ${JSON.stringify(STEPS)};
const NS = "http://www.w3.org/2000/svg";
const $ = (s) => document.querySelector(s);
const root = $("#atlasRoot");
const syncTheme = () => { const h = document.documentElement.dataset.theme; root.dataset.theme = h === "dark" || h === "light" ? h : (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"); };
syncTheme(); matchMedia("(prefers-color-scheme: light)").addEventListener("change", syncTheme);
new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

const F = (x, z) => iso([x, Y0, z], P);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const liveG = $("#live"), topG = $("#topLive"), rig = $("#rig"), readout = $("[data-readout]");
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || liveG).appendChild(e); return e; };
const pathD = (list) => "M" + list.map(([x, z]) => F(x, z).map((v) => v.toFixed(1)).join(" ")).join(" L");
const lenOf = (list) => { let s = 0; for (let i = 1; i < list.length; i++) s += Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]); return s; };
const along = (list, t) => { let want = t * lenOf(list); for (let i = 1; i < list.length; i++) { const [ax, az] = list[i - 1], [bx, bz] = list[i]; const l = Math.hypot(bx - ax, bz - az); if (want <= l) { const u = l ? want / l : 0; return [ax + (bx - ax) * u, az + (bz - az) * u]; } want -= l; } return list[list.length - 1]; };

/* static-in-shape live elements (their style changes with the stage) */
const vessels = [];
const plexus = el("path", { class: "bv-art", d: pathD(PATHS.plexus) });
const loops = PATHS.loops.map((l) => el("path", { class: "bv-cap", d: pathD(l) }));
const feeder = el("path", { class: "bv-art", d: pathD(PATHS.feeder) });
const circle = (c, r, cls) => { const p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; p.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * 0.85]); } return el("path", { class: cls, d: pathD(p) + "Z" }); };
const artC = circle(ART, 2.4, "bv-art-x"), veinC = circle(VEIN, 3, "bv-vein-x");
const sensory = el("path", { class: "nv-sense", d: pathD(PATHS.sensory) });
const endings = PATHS.endings.map((l) => el("path", { class: "nv-sense nv-end", d: pathD(l) }));
const axon = el("path", { class: "nv-sense nv-axon", d: pathD(PATHS.axon) });
// collagen of the deep fascia (re-shaped when the needle turns)
const fasLines = [0.15, 0.5, 0.85].map((f) => ({ z: Z.fas.bot + (Z.fas.top - Z.fas.bot) * f, e: el("path", { class: "fas-line" }) }));
const track = el("path", { class: "nd-track" });
const flare = el("path", { class: "flare" }, topG);
const halo = el("path", { class: "nd-halo" });

/* particle pools */
const pool = (n, cls, r) => Array.from({ length: n }, () => el("circle", { r, class: cls, cx: -999, cy: -999 }));
const blood = pool(46, "pt-blood", 0.9);
const pulses = pool(10, "pt-pulse", 1.15);
const neuro = pool(26, "pt-neuro", 0.85);
const adeno = pool(40, "pt-adeno", 0.75);
const plate = pool(24, "pt-plate", 0.8);
const bloodPaths = [PATHS.plexus, PATHS.feeder.slice().reverse(), ...PATHS.loops];
blood.forEach((p, i) => { p.path = bloodPaths[i % bloodPaths.length]; p.t = (i * 0.137) % 1; p.rate = 0.05 + (i % 5) * 0.01; });
neuro.forEach((p, i) => { p.seed = i; });
adeno.forEach((p, i) => { p.a = (i / adeno.length) * Math.PI * 2; p.seed = (i * 0.61803) % 1; });
plate.forEach((p, i) => { p.seed = (i * 0.38197) % 1; });

/* stage state, eased */
let step = 0, touring = !still.matches, idle = 0, tourClock = 0;
const S = { depth: STEPS[0].depth, sense: 0, signal: 0, mediators: 0, adeno: 0, flow: 0, whorl: 0, heal: 0, out: 0 };
const targetFor = (i) => ({
  depth: STEPS[i].depth,
  sense: i >= 1 && i <= 6 ? 1 : 0,
  signal: i >= 4 && i <= 6 ? 1 : 0,
  mediators: i >= 5 && i <= 6 ? 1 : 0,
  adeno: i >= 5 && i <= 6 ? 1 : 0,
  flow: i === 6 ? 1 : i === 7 ? 0.4 : i === 5 ? 0.35 : 0,
  whorl: i >= 3 && i <= 6 ? 1 : 0,
  heal: i === 7 ? 1 : 0,
  out: i === 7 ? 1 : 0,
});
let T = targetFor(0);

/* caption panel */
const chips = $("#steps"), cap = $("#cap");
STEPS.forEach((s, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "st"; b.textContent = (i + 1) + ". " + s.t; b.onclick = () => go(i, true); chips.appendChild(b); });
function renderCaption() {
  const s = STEPS[step];
  cap.innerHTML = "";
  const h = document.createElement("h3"); h.textContent = s.t; cap.appendChild(h);
  s.lines.forEach((line, i) => { const p = document.createElement("p"); p.textContent = line; p.style.animationDelay = (still.matches ? 0 : 0.25 + i * 0.55) + "s"; cap.appendChild(p); });
  const src = document.createElement("div"); src.className = "srcs";
  s.src.forEach((t) => { const b = document.createElement("span"); b.className = "src " + (t.startsWith("ספר") ? "book" : t === "מחקר" ? "res" : "hyp"); b.textContent = t.startsWith("ספר") ? "📖 " + t : t === "מחקר" ? "🔬 מחקר – לא מהספר" : "❓ השערה"; src.appendChild(b); });
  cap.appendChild(src);
  [...chips.children].forEach((b, i) => b.setAttribute("aria-pressed", i === step ? "true" : "false"));
}
function go(i, byUser) {
  step = (i + STEPS.length) % STEPS.length; T = targetFor(step); renderCaption();
  if (byUser) { touring = false; clearTimeout(idle); if (!still.matches) idle = setTimeout(() => { touring = true; tourClock = 0; }, 14000); }
  run();
}
$("#prev").onclick = () => go(step - 1, true);
$("#next").onclick = () => go(step + 1, true);
$("#play").onclick = () => { touring = !touring; tourClock = 0; $("#play").textContent = touring ? "⏸ עצור" : "▶ סיור"; run(); };
document.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") go(step + 1, true); if (e.key === "ArrowRight") go(step - 1, true); });

/* camera: the whole instrument on step 1, then a close-up of the cut around the needle */
const svgEl = document.querySelector(".iso-stage svg");
const FULL = svgEl.getAttribute("viewBox").split(" ").map(Number);
function boxFor(x0, x1, z0, z1) {
  const c = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => F(x, z));
  let [a, b, cx, d] = [Math.min(...c.map((p) => p[0])), Math.min(...c.map((p) => p[1])), Math.max(...c.map((p) => p[0])), Math.max(...c.map((p) => p[1]))];
  const pad = 6; a -= pad; b -= pad; cx += pad; d += pad;
  let w = cx - a, h = d - b; const ar = FULL[2] / FULL[3];
  if (w / h > ar) { const nh = w / ar; b -= (nh - h) / 2; h = nh; } else { const nw = h * ar; a -= (nw - w) / 2; w = nw; }
  return [a, b, w, h];
}
const ZOOM = [FULL, boxFor(-30, 42, Z.sub.bot + 2, TOP + 5), boxFor(-44, 58, Z.bfp.bot - 2, TOP + 6),
  boxFor(-44, 80, Z.mas.top - 14, TOP + 7), boxFor(-44, 80, Z.mas.top - 14, TOP + 7), boxFor(-44, 80, Z.mas.top - 14, TOP + 7),
  boxFor(-50, 80, Z.mas.top - 10, TOP + 8), boxFor(-40, 62, Z.mas.top - 8, TOP + 10)];
let VB = FULL.slice();
const ease = (v, t, dt, sec) => (still.matches ? t : v + (t - v) * (1 - Math.exp(-dt / sec)));
let clock = 0, last = 0, frame = 0, visible = true;
function draw() {
  const depth = S.depth;
  rig.setAttribute("transform", translateAlong(P, [0, 0, -depth * MM]));
  const tipZ = TOP - depth * MM;
  // needle track (after removal) and halo at the tip
  track.setAttribute("d", pathD([[NX, TOP], [NX, TOP - 8.6 * MM]]));
  track.style.opacity = (S.heal * (1 - Math.min(1, Math.max(0, (clock % 9) / 9) * 0.0))).toFixed(2);
  const inTissue = depth > 0;
  halo.setAttribute("d", inTissue ? pathD(ringPts(NX, tipZ, 2.4 + Math.sin(clock * 3) * 0.4)) + "Z" : "");
  halo.style.opacity = (inTissue ? 0.12 + 0.3 * S.whorl : 0).toFixed(2);
  svgEl.setAttribute("viewBox", VB.map((v) => v.toFixed(2)).join(" "));
  // vessels widen with flow
  const w = 1 + S.flow * 0.75;
  plexus.style.strokeWidth = (1.3 * w).toFixed(2); feeder.style.strokeWidth = (1.5 * w).toFixed(2);
  loops.forEach((l) => (l.style.strokeWidth = (0.7 * w).toFixed(2)));
  artC.setAttribute("d", pathD(ringR(ART, 2.4 * (1 + S.flow * 0.35))) + "Z");
  flare.setAttribute("d", topEllipse(NX, Y0 - 9, 26, 9));
  flare.style.opacity = (S.flow * 0.55).toFixed(2);
  // nerves glow when they carry signals
  sensory.style.opacity = endings[0].style.opacity = (0.55 + 0.45 * Math.max(S.sense * 0.6, S.signal)).toFixed(2);
  endings.forEach((e, i) => { const near = i < 2 ? S.sense : S.signal; e.style.opacity = (0.45 + 0.55 * near).toFixed(2); e.classList.toggle("on", near > 0.5); });
  axon.style.opacity = (0.3 + 0.7 * S.signal).toFixed(2);
  // collagen whorl around the needle
  fasLines.forEach(({ z, e }, j) => {
    const pts = [];
    for (let x = BX0; x <= BX1; x += 1.5) {
      const dx = x - NX, g = Math.exp(-(dx * dx) / 160) * S.whorl * (inTissue ? 1 : 0);
      const wave = Math.sin(x * 0.45 + j) * 0.35;
      pts.push([x - Math.sign(dx) * g * 3.2 * Math.min(1, Math.abs(dx) / 3), z + wave + g * Math.sin(dx * 0.9 + clock * 2) * 0.9]);
    }
    e.setAttribute("d", pathD(pts));
  });
  // particles
  blood.forEach((p) => { const [x, z] = along(p.path, p.t); const [sx, sy] = F(x, z); p.setAttribute("cx", sx.toFixed(1)); p.setAttribute("cy", sy.toFixed(1)); });
  pulses.forEach((p, i) => {
    const on = S.signal; const path = i < 7 ? PATHS.sensory : PATHS.axon; const phase = ((clock * (i < 7 ? 0.42 : 0.55)) + i / 7) % 1;
    const [x, z] = along(path, phase); const [sx, sy] = F(x, z);
    p.setAttribute("cx", sx.toFixed(1)); p.setAttribute("cy", sy.toFixed(1)); p.style.opacity = (on * Math.sin(Math.PI * phase)).toFixed(2);
  });
  neuro.forEach((p, i) => {
    const src = i % 2 ? PATHS.axon[PATHS.axon.length - 1] : PATHS.endings[i % 4 === 0 ? 0 : 1][2];
    const life = (clock * 0.35 + p.seed * 0.137) % 1;
    const ang = p.seed * 2.4 + life; const r = life * 7;
    const [sx, sy] = F(src[0] + Math.cos(ang) * r, src[1] - 0.5 + Math.sin(ang) * r * 0.5);
    p.setAttribute("cx", sx.toFixed(1)); p.setAttribute("cy", sy.toFixed(1)); p.style.opacity = (S.mediators * (1 - life)).toFixed(2);
  });
  adeno.forEach((p) => {
    const life = (clock * 0.22 + p.seed) % 1; const r = 2 + life * 15;
    const [sx, sy] = F(NX + Math.cos(p.a) * r, tipZ + 4 + Math.sin(p.a) * r * 0.55);
    p.setAttribute("cx", sx.toFixed(1)); p.setAttribute("cy", sy.toFixed(1)); p.style.opacity = (S.adeno * inTissue * (1 - life) * 0.95).toFixed(2);
  });
  plate.forEach((p) => {
    const z = TOP - p.seed * 8.6 * MM; const side = p.seed * 13 % 1 < 0.5 ? -1 : 1;
    const pull = Math.min(1, S.heal * 1.4); const x = NX + side * (6 - pull * 5.2) * (0.6 + 0.4 * Math.sin(p.seed * 9 + clock));
    const [sx, sy] = F(x, z); p.setAttribute("cx", sx.toFixed(1)); p.setAttribute("cy", sy.toFixed(1)); p.style.opacity = (S.heal * 0.9).toFixed(2);
  });
  const mm = Math.max(0, depth);
  const text = "שלב " + (step + 1) + "/" + STEPS.length + " · עומק " + mm.toFixed(1) + " מ\\"מ" + (mm > 0 ? " (≈" + (mm / 20).toFixed(2) + " צון)" : "");
  if (readout.textContent !== text) readout.textContent = text;
}
const ringR = (c, r) => ringPts(c[0], c[1], r);
function ringPts(cx, cz, r) { const p = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r * 0.85]); } return p; }
function topEllipse(cx, cy, rx, ry) { let d = ""; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2; const [sx, sy] = iso([cx + Math.cos(a) * rx, Math.min(Y0, cy + Math.sin(a) * ry), TOP], P); d += (i ? " L" : "M") + sx.toFixed(1) + " " + sy.toFixed(1); } return d + "Z"; }
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60; last = now;
  if (!still.matches) clock += dt;
  if (touring) { tourClock += dt; if (tourClock > 7.5) { tourClock = 0; go(step + 1, false); } }
  for (const key in S) S[key] = ease(S[key], T[key], dt, key === "depth" ? (step === 7 ? 0.9 : 1.1) : 0.8);
  VB = VB.map((v, i) => ease(v, ZOOM[step][i], dt, 0.75));
  const speed = 0.35 + S.flow * 1.4;
  blood.forEach((p) => (p.t = (p.t + p.rate * speed * dt * (p.path.length > 4 ? 1 : 2.4)) % 1));
  draw();
  frame = visible ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((en) => { visible = en[en.length - 1].isIntersecting; if (visible) run(); }).observe($(".iso-stage"));
$("#play").textContent = touring ? "⏸ עצור" : "▶ סיור";
renderCaption(); draw(); run();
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
/* tissues */
.iso{--t-epi:#d7a98e;--t-derm:#c98b7d;--t-sub:#d8bd7c;--t-bfp:#e0c27a;--t-fas:#cfc8b8;--t-mas:#9e4a46;--t-bone:#d9d0bd;--t-line:#00000033;--t-fat:#ffffff3a;--t-fiber:#ffffff1f;
  --c-art:#e5484d;--c-vein:#5b7bd6;--c-cap:#ff7a7f;--c-sense:#f3d34a;--c-motor:#f0a23b;--c-pulse:#fff6c8;--c-neuro:#b779f2;--c-adeno:#46d1e0;--c-plate:#f4eee6;--c-shaft:#e8e8ea;--side:.30}
.iso[data-theme="light"]{--t-line:#0000002a;--t-fat:#ffffff59;--t-fiber:#ffffff26;--c-pulse:#b8860b;--c-plate:#8a7f72;--c-shaft:#4a4a50;--side:.16}
.tx{stroke:none} .tx-epi{fill:var(--t-epi)} .tx-derm{fill:var(--t-derm)} .tx-sub{fill:var(--t-sub)} .tx-bfp{fill:var(--t-bfp)} .tx-fas{fill:var(--t-fas)} .tx-mas{fill:var(--t-mas)} .tx-bone{fill:var(--t-bone)}
.tx-side{filter:brightness(calc(1 - var(--side)))} .tx-topface{filter:brightness(1.07)}
.tx-line{fill:none;stroke:var(--t-line);stroke-width:.5} .tx-strong{stroke-width:.7}
.tx-fat{fill:none;stroke:var(--t-fat);stroke-width:.45} .tx-fiber{fill:none;stroke:var(--t-fiber);stroke-width:.4}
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
/* controls + caption */
.ctl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:12px}
.ctl .nav{display:flex;gap:6px;margin-inline-start:auto}
.st,.ctl button{font:inherit;font-size:.8rem;border:1px solid var(--anatomy-faint);background:var(--anatomy-card);color:var(--anatomy-text);border-radius:999px;padding:4px 10px;cursor:pointer}
.st[aria-pressed="true"]{background:var(--anatomy-strong);color:var(--anatomy-card);border-color:var(--anatomy-strong);font-weight:600}
.st:focus-visible,.ctl button:focus-visible{outline:2px solid var(--c-sense);outline-offset:2px}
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
  ["var(--c-sense)", "סיב חושי (טריגמינוס) וקצות עצב"], ["var(--c-motor)", "ענף הלחי של עצב הפנים"], ["var(--c-art)", "עורקיקים ונימים"],
  ["var(--c-vein)", "וריד"], ["var(--c-pulse)", "אות עצבי"], ["var(--c-neuro)", "CGRP / חומר P"], ["var(--c-adeno)", "אדנוזין"], ["var(--c-plate)", "טסיות"],
].map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join("");
const layerKey = LAYERS.map((l) => `<span><i style="background:var(--t-${l.id});border-radius:2px"></i>${l.he}</span>`).join("");

const plate = k.plateHtml({
  fig: "איור 1",
  title: "מה קורה מתחת למחט · CA-4",
  hint: "שלבים: לחצו או חיצים",
  readout: "שלב 1/8 · עומק 0.0 מ\"מ",
  keys: [],
  caption: "",
  body: `<div class="iso-stage" tabindex="0" aria-label="חתך רקמת הלחי בנקודה CA-4 עם מחט דיקור">${svg}</div>`,
});

const page = `<title>מה קורה מתחת למחט</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>${k.ISO_CSS}${CSS}</style>
<div id="atlasRoot" class="iso" data-theme="dark">
<main class="iso-page">
  <header class="intro"><h1>מה קורה מתחת למחט</h1><p>חתך של הלחי בנקודה CA-4 (המחמם התחתון): השכבות לפי הספר, והתהליכים שמחקר הפיזיולוגיה מתאר סביב מחט דיקור.</p></header>
  ${plate}
  <div class="ctl"><div id="steps" role="group" aria-label="שלבים"></div>
    <div class="nav"><button type="button" id="prev" aria-label="שלב קודם">→</button><button type="button" id="play">⏸ עצור</button><button type="button" id="next" aria-label="שלב הבא">←</button></div></div>
  <section id="cap" aria-live="polite"></section>
  <div class="legend2">${layerKey}</div>
  <div class="legend2">${legend}</div>
  <p class="fine">המחשה לימודית, לא ייעוץ רפואי. סדר השכבות ב-CA-4 לפי הספר (עמ' 41); העוביים משוערים ומשתנים בין מטופלים, והאפידרמיס מוגדל כדי שייראה. המרה לצון לפי צון ≈ 20 מ"מ (רוחב אגודל). תהליכים שמסומנים "מחקר" אינם מהספר.</p>
</main></div>
<script>${(KIT + "\n" + live).replace(/<\/(script)/gi, "<\\/$1")}</script>`;
writeFileSync(OUT, page);
console.log("wrote", OUT, (page.length / 1024).toFixed(0) + " KB");
