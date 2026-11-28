// Builds tools/ask-atlas/atlas-data.json — everything the "Ask the atlas" page searches:
// the 16 points (site + book + Table 1 + bony landmarks), the 101 clinical cases from chapter 11,
// and the other book sections (theories, principles, needling, diagnosis, glossary…), flattened to text.
// Run: node tools/ask-atlas/build-data.js   (re-run after editing js/atlas-data.js or data/*.js)
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..", "..");
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ["data/book-content.js", "data/book-cases.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(root, "js/atlas-data.js"), "utf8") +
  ";window.__atlas={cheekPoints,cheekMuscles,studyTable,boneLandmarks,protocolConfigs};", ctx);
const B = ctx.window.CA_BOOK, CASES = ctx.window.CA_BOOK_CASES, A = ctx.window.__atlas;

const strings = (v, skip = new Set(["id", "color", "pts", "points", "figure", "tag"])) => {
  if (v == null) return [];
  if (typeof v === "string") return [v];
  if (typeof v === "number") return [];
  if (Array.isArray(v)) return v.flatMap((x) => strings(x, skip));
  return Object.entries(v).filter(([k]) => !skip.has(k)).flatMap(([, x]) => strings(x, skip));
};
const pageOf = (v) => (v && (v.page || v.selectionPage)) || "";

const points = A.cheekPoints.map((p) => {
  const b = B.points[p.code] || {}, s = A.studyTable[p.code] || {};
  return {
    code: p.code, nameHe: p.nameHe, nameCn: p.nameCn, pinyin: p.pinyin, group: p.category,
    book: { location: b.location, superficial: b.superficial, deep: b.deep, indications: b.indications, page: b.page, figure: b.figure,
            notes: (b.notes || []).map((n) => ({ text: n.text, page: n.page })) },
    table1: { location: s.loc, indications: s.ind, usedIn: s.use },
    site: { location: p.location, palpation: p.palpation, needle: p.needle, sideTime: p.sideTime, indications: p.indications,
            note: "שדות 'site' נכתבו לאתר ואינם מהספר (עומק מחט, זמנים, התוויות נוספות)." },
    bones: A.boneLandmarks.filter((x) => x.points.includes(p.code)).map((x) => `${x.nameHe} – ${x.note}`),
    muscles: A.cheekMuscles.filter((m) => m.relatedPoints.includes(p.code)).map((m) => m.nameHe),
    cases: CASES.filter((c) => c.points.includes(p.code)).map((c) => c.figure),
  };
});

const cases = CASES.map((c) => ({ id: c.figure, title: c.title, page: c.page, layer: c.layerName, region: c.region,
  diagnosis: c.diagnosis, treatment: c.treatment, points: c.points, text: c.text }));

const TITLES = { discovery: "גילוי השיטה", definition: "הגדרת דיקור הלחי", theories: "יסודות תאורטיים", layers: "שלושת רובדי ההתוויות",
  layersNote: "רובדי ההתוויות – הערה", application: "יישום נקודות היסוד", selection: "שיטות בחירת נקודות", special: "נקודות ייחודיות",
  principles: "עקרונות הטיפול", pain: "כאב – שלבים", needling: "טכניקת הדיקור", contraindications: "התוויות נגד ובטיחות",
  diagnosis: "אבחון: שרירים ובטן", casesIntro: "מבוא למקרים", muscles: "שרירים ומבנים (לפי הספר)" };
const sections = [];
for (const [k, title] of Object.entries(TITLES)) {
  const v = B[k]; if (!v) continue;
  if (Array.isArray(v) && k !== "selection" && k !== "application") {
    v.forEach((item, i) => sections.push({ id: `${k}-${item.id || i + 1}`, title: item.title ? `${title}: ${item.title}` : title,
      page: item.page || "", text: strings(item).join("\n") }));
  } else {
    sections.push({ id: k, title, page: pageOf(v) || (k === "selection" ? B.selectionPage : ""), text: strings(v).join("\n") });
  }
}
B.glossary.forEach((g) => sections.push({ id: `glossary-${g.id}`, title: `מונח: ${g.term} (${g.cn})`, page: g.page, text: g.def }));
B.discrepancies.forEach((d, i) => sections.push({ id: `gap-${i + 1}`, title: `פער בין האתר לספר: ${d.topic}`, page: "",
  text: [d.site, d.book, "המלצה: " + d.action].join("\n") }));
A.cheekMuscles.forEach((m) => sections.push({ id: `atlas-muscle-${m.id}`, title: `שריר באטלס: ${m.nameHe}`, page: "",
  text: [m.anatomy, m.palpation, m.pointsDesc, "נקודות: " + m.relatedPoints.join(", ")].join("\n") }));
A.boneLandmarks.forEach((b) => sections.push({ id: `bone-${b.id}`, title: `ציון דרך גרמי: ${b.nameHe} (${b.nameEn})`, page: "14–16",
  text: [b.note, "נקודות: " + b.points.join(", ")].join("\n") }));
Object.entries(A.protocolConfigs).filter(([, v]) => v).forEach(([k, v]) => sections.push({ id: `protocol-${k}`,
  title: `פרוטוקול באתר (לא מהספר): ${v.title}`, page: "", text: strings(v).join("\n") }));

const out = { meta: { source: B.meta, built: new Date().toISOString().slice(0, 10) }, points, cases, sections };
fs.writeFileSync(path.join(__dirname, "atlas-data.json"), JSON.stringify(out));
console.log(`points ${points.length}, cases ${cases.length}, sections ${sections.length}, ${(fs.statSync(path.join(__dirname, "atlas-data.json")).size / 1024).toFixed(0)} KB`);
