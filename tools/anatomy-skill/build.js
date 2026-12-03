// Regenerates the reference files of the "anatomy" skill (.claude/skills/anatomy/references/)
// from the atlas data: js/atlas-data.js, data/book-content.js. Run: node tools/anatomy-skill/build.js
// neighbor-points.md is written once from the book text and is not regenerated here.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..", "..");
const out = path.join(root, ".claude", "skills", "anatomy", "references");
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "data/book-content.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(root, "js/atlas-data.js"), "utf8") +
  ";window.__a={cheekPoints,cheekMuscles,studyTable,boneLandmarks,boneGroups,caLandmarks};", ctx);
const B = ctx.window.CA_BOOK, A = ctx.window.__a;
const TABLE1_EN = {
  "CA-1": "1 inch above the upper edge of middle point of zygomatic arch",
  "CA-2": "The cross of posterior coronoid of mandible and lower edge of zygomatic arch",
  "CA-3": "The middle point of connecting line between upper and lower energizer acupoints",
  "CA-4": "Anterior oblique line of mandible",
  "CA-5": "Top edge of the root of zygomatic arch",
  "CA-6": "The cross of lower edge of zygomatic arch and inferior capsule of temporomandibular joint",
  "CA-7": "The middle of connecting line between dorsal and sacral points",
  "CA-8": "0.5 inch to anterior & superior angle of mandible",
  "CA-9": "The middle point of temporozygomatic sature",
  "CA-10": "The middle point of connecting line between lateral canthus and bottom of zygomatic bone",
  "CA-11": "The point of nasolabial folds at the horizon level of lower edge of nostrils",
  "CA-12": "The middle of connecting line between the middle point of lower edge of nostril and vermilions border",
  "CA-13": "1 inch of anterior & superior of angle of mandible on the masseteric tuberosity",
  "CA-14": "The middle point of connecting line between angle of mandible and chengjiang point",
  "CA-15": "1/3 proximity of connecting line between knee and Chengjiang points",
  "CA-16": "0.5 inch lateral to Chengjiang point",
};
const gen = "<!-- נוצר אוטומטית על ידי tools/anatomy-skill/build.js מנתוני האטלס – אל תערכו ידנית -->\n\n";

// points.md
let p = gen + `# 16 הנקודות – מיקום ושכבות אנטומיות

מקורות: הספר "דיקור הלחי" (וואנג יונגז'ואו), פרק 3 (עמ' 39–48, איורים 3-1-1 עד 3-4-4) וטבלה 2-1-1 (מחקר אנטומי, עמ' 24);
טבלה 1 של Wang & Wu (אנגלית). "מישוש" ו"הערות" מסומנים כמקור האתר כשאינם מהספר.

תוכן: ${A.cheekPoints.map((x) => x.code).join(" · ")}
`;
for (const pt of A.cheekPoints) {
  const b = B.points[pt.code], s = A.studyTable[pt.code] || {};
  const bones = A.boneLandmarks.filter((x) => x.points.includes(pt.code));
  const musc = Object.values(B.muscles).filter((m) => (m.points || []).includes(pt.code) || (m.deepOf || []).includes(pt.code));
  p += `
## ${pt.code} · ${b.nameHe} (${pt.nameCn}, ${pt.pinyin})
- **קבוצה:** ${b.group}
- **מיקום לפי הספר** (עמ' ${b.page}, איור ${b.figure}): ${b.location}
- **טבלה 1 (אנגלית):** ${TABLE1_EN[pt.code]}
- **טבלה 1 (תרגום באתר):** ${s.loc || "–"}
- **שכבה שטחית (ספר):** ${b.superficial}
- **שכבה עמוקה (ספר):** ${b.deep}
- **ציוני דרך גרמיים:** ${bones.map((x) => `${x.nameHe} – ${x.note}`).join(" | ") || "–"}
- **שרירים לפי הספר:** ${musc.map((m) => m.bookName).join(", ") || "–"}
- **מישוש (מהאתר, לא מהספר):** ${pt.palpation}
`;
  if (b.notes && b.notes.length) p += `- **הערות המחבר:** ${b.notes.map((n) => `${n.text} (עמ' ${n.page})`).join(" ")}\n`;
}
fs.writeFileSync(path.join(out, "points.md"), p);

// landmarks.md
let l = gen + `# ציוני דרך גרמיים

מקור: הספר, פרק 2 (עמ' 14–16, איורים 2-1-1 ו-2-1-2): "תקנון נקודות דיקור הלחי צריך להתבסס על סימנים עצמיים כבסיס לאיתור, כגון: זווית הלסת
התחתונה, הזווית הפנימית של הלסת התחתונה, תפר הרקה-לחי, תפר הלחי-לסת עליונה, בליטת הציץ, קשת הלחי וכו'". איור 2-1-1 (מבט צד) מסמן:
עצם הרקה, עצם הלחי, הלסת העליונה, הלסת התחתונה, הגבול העליון של שורש קשת הלחי, מפרק הלסת, תפר הרקה-לחי, בליטת הציץ (הקורונואיד),
תפר הלחי-לסת עליונה, הזווית הפנימית של הלסת התחתונה, זווית הלסת התחתונה.

## הלסת התחתונה (לפי הספר, עמ' 15)
"הלסת התחתונה מחולקת לגוף ולענף עולה... מעל הענף העולה יש שתי בליטות עצם: זו שמאחור נקראת הבליטה הקונדילרית, וזו שמלפנים נקראת
בליטת הציץ (בליטת השריר), והשקע שביניהן נקרא החריץ הסיגמואידי. המפגש בין השוליים האחוריים של הענף העולה לשוליים התחתונים של
הלסת התחתונה נקרא זווית הלסת התחתונה." התעלה של הלסת יוצאת דרך החור הסנטרי, בין שורשי הטוחנת הקטנה הראשונה והשנייה.

**זווית הלסת מול הזווית הפנימית:** זווית הלסת היא הפינה האחורית-תחתונה (מתחת לאוזן) – ממנה נמדדות CA-8 (½ צון), CA-13 (צון אחד)
וקצה הקו של CA-14. הזווית הפנימית היא העיקול של השפה **הקדמית** של הענף אל גוף הלסת, בערך בגובה זווית הפה – שם CA-4
(בטבלה 1: "Anterior oblique line of mandible").

## עצם הלחי וקשת הלחי (עמ' 16)
"עצם הלחי... ממוקמת מתחת לארובת העין ומחוצה לה... נמשכת לאחור ומתחברת עם בליטת הלחי של עצם הרקה ויחד הן יוצרות את קשת הלחי."

## 15 ציוני הדרך באטלס
| אות | ציון דרך | English | נקודות | מה הקשר |
|---|---|---|---|---|
${A.boneLandmarks.map((x) => `| ${x.letter} | ${x.nameHe} | ${x.nameEn} | ${x.points.join(", ")} | ${x.note} |`).join("\n")}

## יחידת המידה
צון (寸) = רוחב אגודל של המטופל (בטבלה 1 באנגלית: "inch"). בספר אין קנה מידה אחר לפנים.
`;
fs.writeFileSync(path.join(out, "landmarks.md"), l);

// muscles.md
let m = gen + `# שרירים ונקודות

## לפי הספר (פרק 2, עמ' 16–18)
`;
for (const x of Object.values(B.muscles)) {
  m += `
### ${x.bookName} (עמ' ${x.page}, איור ${x.figure})
- **אנטומיה:** ${x.anatomy}
- **קשר לנקודות:** ${x.relation}${x.points && x.points.length ? ` (${x.points.join(", ")})` : ""}
${x.deepOf && x.deepOf.length ? `- **מופיע בשכבה העמוקה של:** ${x.deepOf.join(", ")}\n` : ""}`;
}
m += `
## השיוך באטלס (שכבת השרירים במפה – לא מהספר)
${A.cheekMuscles.map((x) => `- **${x.nameHe}:** ${x.relatedPoints.join(", ")}. ${x.pointsDesc}`).join("\n")}

## אבחון לפי קבוצות שרירים בגוף (הספר, פרק 7)
${(B.diagnosis.muscleGroups || []).map((g) => `- ${g.name} ← ${g.pts.join(", ")} (עמ' ${g.page})`).join("\n")}
`;
fs.writeFileSync(path.join(out, "muscles.md"), m);
for (const f of ["points.md", "landmarks.md", "muscles.md"]) console.log(f, fs.readFileSync(path.join(out, f), "utf8").split("\n").length, "lines");
