/* =====================================================================
   "שאל את האטלס" — the Claude chat inside the atlas.
   Inside claude.ai (the Claude edition of the atlas) the page can ask
   Claude through the artifact `sample` capability, on the viewer's own
   account. Claude searches the atlas with page functions and can show a
   point or a bone on the map. Anywhere else (GitHub Pages) the drawer
   offers the same search locally, plus a link to the Claude edition.
   Data: the globals of js/atlas-data.js, data/book-content.js and
   data/book-cases.js — nothing is fetched.
   ===================================================================== */
(() => {
  "use strict";
  const CLAUDE_EDITION = "https://claude.ai/artifact/4CqVXSMg554mNuS3ERfoNH";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- data ---------------- */
  let D = null, DOCS = [];
  const strings = (v, skip = new Set(["id", "color", "pts", "points", "figure", "tag"])) => {
    if (v == null) return [];
    if (typeof v === "string") return [v];
    if (typeof v === "number") return [];
    if (Array.isArray(v)) return v.flatMap((x) => strings(x, skip));
    return Object.entries(v).filter(([k]) => !skip.has(k)).flatMap(([, x]) => strings(x, skip));
  };
  function buildData() {
    const B = window.CA_BOOK, CASES = window.CA_BOOK_CASES || [];
    if (!B || typeof cheekPoints === "undefined") return null;
    const bones = typeof boneLandmarks !== "undefined" ? boneLandmarks : [];
    const points = cheekPoints.map((p) => {
      const b = B.points[p.code] || {}, s = (typeof studyTable !== "undefined" && studyTable[p.code]) || {};
      return {
        code: p.code, nameHe: p.nameHe, nameCn: p.nameCn, pinyin: p.pinyin, group: p.category,
        book: { location: b.location, superficial: b.superficial, deep: b.deep, indications: b.indications, page: b.page, figure: b.figure,
                notes: (b.notes || []).map((n) => ({ text: n.text, page: n.page })) },
        table1: { location: s.loc, indications: s.ind, usedIn: s.use },
        site: { location: p.location, palpation: p.palpation, needle: p.needle, sideTime: p.sideTime, indications: p.indications,
                note: "שדות 'site' נכתבו לאתר ואינם מהספר (עומק מחט, זמנים, התוויות נוספות)." },
        bones: bones.filter((x) => x.points.includes(p.code)).map((x) => `${x.nameHe} (${x.id}) – ${x.note}`),
        muscles: cheekMuscles.filter((m) => m.relatedPoints.includes(p.code)).map((m) => m.nameHe),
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
        v.forEach((item, i) => sections.push({ id: `${k}-${item.id || i + 1}`, title: item.title ? `${title}: ${item.title}` : title, page: item.page || "", text: strings(item).join("\n") }));
      } else {
        sections.push({ id: k, title, page: (v && v.page) || (k === "selection" ? B.selectionPage : ""), text: strings(v).join("\n") });
      }
    }
    (B.glossary || []).forEach((g) => sections.push({ id: `glossary-${g.id}`, title: `מונח: ${g.term} (${g.cn})`, page: g.page, text: g.def }));
    (B.discrepancies || []).forEach((d, i) => sections.push({ id: `gap-${i + 1}`, title: `פער בין האתר לספר: ${d.topic}`, page: "", text: [d.site, d.book, "המלצה: " + d.action].join("\n") }));
    cheekMuscles.forEach((m) => sections.push({ id: `atlas-muscle-${m.id}`, title: `שריר באטלס: ${m.nameHe}`, page: "", text: [m.anatomy, m.palpation, m.pointsDesc, "נקודות: " + m.relatedPoints.join(", ")].join("\n") }));
    bones.forEach((b) => sections.push({ id: `bone-${b.id}`, title: `ציון דרך גרמי: ${b.nameHe} (${b.nameEn})`, page: "14–16", text: [b.note, "נקודות: " + b.points.join(", ")].join("\n") }));
    if (typeof protocolConfigs !== "undefined") Object.entries(protocolConfigs).filter(([, v]) => v).forEach(([k, v]) => sections.push({ id: `protocol-${k}`, title: `פרוטוקול באתר (לא מהספר): ${v.title}`, page: "", text: strings(v).join("\n") }));
    return { points, cases, sections };
  }

  /* ---------------- search ---------------- */
  const norm = (s) => String(s == null ? "" : s).replace(/[֑-ׇ]/g, "").replace(/[׳״'"`’”]/g, "").replace(/ca\s*-?\s*(\d{1,2})/gi, "ca-$1").toLowerCase();
  const PREFIX2 = ["וה", "של", "מה", "בה", "לה", "כש", "שה", "וב", "ול", "ומ"];
  function variants(tok) {
    const v = new Set([tok]);
    if (/^[א-ת]{4,}$/.test(tok)) {
      if ("והבלמשכ".includes(tok[0])) v.add(tok.slice(1));
      if (PREFIX2.includes(tok.slice(0, 2)) && tok.length > 4) v.add(tok.slice(2));
    }
    return [...v];
  }
  const STOP = new Set(["של", "את", "על", "עם", "מה", "מהן", "מהם", "איך", "האם", "יש", "לי", "או", "גם", "זה", "זו", "הוא", "היא", "אילו", "איזה", "איזו", "באילו", "the", "and", "of"]);
  const tokens = (q) => norm(q).split(/[^א-תa-z0-9一-鿿-]+/).filter((t) => t && !STOP.has(t) && (t.length > 1 || /\d/.test(t)));
  const hit = (text, v) => (/^ca-\d{1,2}$/.test(v) ? new RegExp(v + "(?!\\d)").test(text) : text.includes(v));
  function buildDocs(d) {
    const docs = [];
    for (const p of d.points) {
      const t = [p.code, p.nameHe, p.nameCn, p.pinyin].join(" ");
      const body = [p.group, p.book.location, p.book.superficial, p.book.deep, (p.book.indications || []).join(", "), (p.book.notes || []).map((n) => n.text).join(" "),
        p.table1.location, p.table1.indications, p.site.location, p.site.palpation, p.site.indications, p.bones.join(" "), p.muscles.join(" ")].join("\n");
      docs.push({ type: "point", id: p.code, title: `${p.code} · ${p.nameHe}`, page: p.book.page, raw: body, nt: norm(t), nb: norm(body) });
    }
    for (const c of d.cases) {
      const body = [c.region, c.layer, c.treatment, c.points.join(" "), c.text].join("\n");
      docs.push({ type: "case", id: c.id, title: `מקרה ${c.id} · ${c.title}`, page: c.page, raw: c.text, nt: norm(`${c.title} ${c.diagnosis || ""}`), nb: norm(body) });
    }
    for (const s of d.sections) docs.push({ type: "section", id: s.id, title: s.title, page: s.page, raw: s.text, nt: norm(s.title), nb: norm(s.text) });
    return docs;
  }
  function snippet(raw, toks) {
    const n = norm(raw);
    let at = -1;
    for (const t of toks) for (const v of variants(t)) { const i = n.indexOf(v); if (i >= 0 && (at < 0 || i < at)) at = i; }
    const start = Math.max(0, at - 90), s = String(raw).slice(start, start + 240).replace(/\s+/g, " ").trim();
    return (start > 0 ? "…" : "") + s + (start + 240 < raw.length ? "…" : "");
  }
  function search(q, scope = "all", limit = 8) {
    const toks = tokens(q);
    if (!toks.length) return [];
    const out = [];
    for (const d of DOCS) {
      if (scope !== "all" && d.type !== scope) continue;
      let score = 0, matched = 0;
      for (const t of toks) {
        const vs = variants(t), inT = vs.some((v) => hit(d.nt, v)), inB = vs.some((v) => hit(d.nb, v));
        if (inT || inB) matched++;
        score += (inT ? 3 : 0) + (inB ? 1 : 0);
      }
      if (matched) out.push({ d, score: score + matched * 2 + (matched === toks.length ? 4 : 0) });
    }
    out.sort((a, b) => b.score - a.score);
    return out.slice(0, limit).map(({ d }) => ({ type: d.type, id: d.id, title: d.title, page: d.page || "", snippet: snippet(d.raw, toks) }));
  }
  const pointByCode = (code) => D && D.points.find((p) => p.code === String(code).toUpperCase().replace(/^CA-?0?/, "CA-"));
  const caseById = (id) => D && D.cases.find((c) => c.id === String(id).replace(/^מקרה\s*/, "").trim());
  const sectionById = (id) => D && D.sections.find((s) => s.id === String(id));

  /* ---------------- map actions ---------------- */
  const narrow = () => window.matchMedia("(max-width: 899px)").matches;
  function showPointOnMap(code, { scroll = true } = {}) {
    const p = pointByCode(code);
    if (!p || typeof selectPoint !== "function") return false;
    if (typeof boneFocusId !== "undefined" && boneFocusId && typeof focusBone === "function") focusBone(boneFocusId);
    selectPoint(p.code);
    if (scroll) {
      if (narrow()) closeDrawer();
      const atlas = $("atlas");
      if (atlas) atlas.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return true;
  }
  function showBoneOnMap(id, { scroll = true } = {}) {
    const known = typeof boneLandmarks !== "undefined" && (boneLandmarks.some((b) => b.id === id) || (typeof boneGroups !== "undefined" && boneGroups.some((g) => g.id === id)));
    if (!known || typeof focusBone !== "function") return false;
    if (boneFocusId !== id) focusBone(id);
    if (scroll) {
      if (narrow()) closeDrawer();
      const svg = $("cheekSvg");
      if (svg) svg.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    return true;
  }

  /* ---------------- tools offered to Claude ---------------- */
  let progressEl = null;
  const progress = (t) => { if (progressEl) progressEl.textContent = t; };
  const boneIds = () => (typeof boneLandmarks !== "undefined" ? boneLandmarks.map((b) => b.id).concat((typeof boneGroups !== "undefined" ? boneGroups : []).map((g) => g.id)) : []);
  const TOOLS = [
    { name: "search_atlas",
      description: "Full-text search (Hebrew or English) over the cheek-acupuncture atlas: the 16 points, the 101 clinical cases of the book (chapter 11) and the book's other sections (theory, principles, needling, diagnosis, contraindications, glossary, bony landmarks, muscles). Returns up to 8 hits: {type: point|case|section, id, title, page, snippet}. Use short keyword queries; try synonyms or a single word if nothing comes back.",
      inputSchema: { type: "object", properties: { query: { type: "string" }, scope: { type: "string", enum: ["all", "point", "case", "section"] } }, required: ["query"] },
      execute: (i) => { progress(`מחפש באטלס: ${String(i.query || "")}`); const r = search(String(i.query || ""), ["point", "case", "section"].includes(i.scope) ? i.scope : "all"); return r.length ? r : "No results. Try other or fewer words."; } },
    { name: "get_point",
      description: "Full record of one point by code (CA-1 … CA-16): book location (chapter 3, with page), superficial and deep anatomy, book indications and author notes, the Table 1 wording, bony landmarks (with their ids for show_bone) and muscles, the ids of book cases that used it, and the site's own fields (needle/time — NOT from the book).",
      inputSchema: { type: "object", properties: { code: { type: "string" } }, required: ["code"] },
      execute: (i) => { const p = pointByCode(i.code); progress(`קורא את הנקודה ${p ? p.code : i.code}`); if (!p) throw new Error("Unknown point code"); return p; } },
    { name: "get_case",
      description: "Full text of one clinical case from the book by its figure id (e.g. 11-1-1-1), with title, page, diagnosis, treatment and the points used.",
      inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
      execute: (i) => { const c = caseById(i.id); progress(`קורא את מקרה ${i.id}`); if (!c) throw new Error("Unknown case id"); return c; } },
    { name: "get_section",
      description: "Full text of one book or atlas section by the id returned from search_atlas (type 'section').",
      inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
      execute: (i) => { const s = sectionById(i.id); progress(`קורא: ${s ? s.title : i.id}`); if (!s) throw new Error("Unknown section id"); return { ...s, text: s.text.slice(0, 9000) }; } },
    { name: "list_cases_for_point",
      description: "List the book's clinical cases that used a given point: [{id, title, page, diagnosis}].",
      inputSchema: { type: "object", properties: { code: { type: "string" } }, required: ["code"] },
      execute: (i) => { const p = pointByCode(i.code); progress(`מאתר מקרים עם ${p ? p.code : i.code}`); if (!p) throw new Error("Unknown point code"); return D.cases.filter((c) => c.points.includes(p.code)).map((c) => ({ id: c.id, title: c.title, page: c.page, diagnosis: c.diagnosis })); } },
    { name: "show_point",
      description: "Select a point on the atlas map next to the chat, so the viewer sees where it is and its details panel. Use it when the answer is mainly about one point. Returns 'shown'.",
      inputSchema: { type: "object", properties: { code: { type: "string" } }, required: ["code"] },
      execute: (i) => { progress(`מציג במפה: ${i.code}`); if (!showPointOnMap(i.code, { scroll: false })) throw new Error("Unknown point code"); return "shown"; } },
    { name: "show_bone",
      description: "Colour a bone or bony landmark on the atlas map (muscles fade, related points stay lit). Ids: " + "temporal, zygoma, arch, archRoot, tmj, suture, coronoid, notch, zygomaxSuture, maxilla, ramus, innerAngle, angle, body, mental; groups: mandible (all parts of the lower jaw), upper. Returns 'shown'.",
      inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
      execute: (i) => { progress(`מדגיש במפה: ${i.id}`); if (!showBoneOnMap(String(i.id), { scroll: false })) throw new Error("Unknown bone id. Valid: " + boneIds().join(", ")); return "shown"; } },
  ];
  const RULES = `אתה העוזר של "אטלס דיקור הלחי" (颊针), כלי לימוד למטפלים ברפואה סינית. המקור: הספר "דיקור הלחי" של וואנג יונגז'ואו (תרגום עברי), טבלה 1 (Wang & Wu) ותוכן האטלס. השיחה מוצגת ליד מפת האטלס.
כללים:
- ענה בעברית, בקצרה ולעניין (עד כ-200 מילים, אלא אם ביקשו פירוט).
- חפש תמיד בכלים לפני שאתה עונה: search_atlas, ואחר כך get_point / get_case / get_section לפרטים. אל תענה על מיקומים, התוויות או מקרים מהידע הכללי שלך.
- כשהשאלה עוסקת בנקודה אחת – הצג אותה במפה עם show_point. כשהיא עוסקת בעצם או במבנה גרמי – הדגש אותו עם show_bone.
- ציין מקור לכל טענה בסוגריים: (ספר עמ' X), (מקרה 11-1-1-1, עמ' 204), (טבלה 1), או (האתר – לא מהספר) לשדות site ולפרוטוקולים.
- כתוב קודי נקודות בצורה CA-4 ומזהי מקרים בצורה 11-1-1-1, כדי שיהיו לחיצים.
- אם המידע לא נמצא באטלס, אמור זאת במפורש והצע ניסוח אחר לחיפוש.
- אל תיתן ייעוץ רפואי אישי. מותר להשתמש ב"- " לרשימות; בלי כותרות ובלי טבלאות.`;

  /* ---------------- UI ---------------- */
  let drawer, log, input, askBtn, findBtn, stopBtn, stateEl, hintEl, sheet;
  let sample = null, aiOff = false, busy = false, ctl = null;
  const turns = [];

  function linkify(e) {
    return e
      .replace(/\bCA-(\d{1,2})\b/g, (m, n) => (+n >= 1 && +n <= 16 ? `<button type="button" class="ask-ref" data-ask-point="CA-${+n}">CA-${+n}</button>` : m))
      .replace(/\b(1[12](?:-\d{1,2}){2,3})\b/g, (m) => (caseById(m) ? `<button type="button" class="ask-ref" data-ask-case="${m}">${m}</button>` : m))
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }
  function renderAnswer(text) {
    let html = "", list = false;
    for (const raw of String(text).split("\n")) {
      const line = raw.replace(/^#+\s*/, ""), li = line.match(/^\s*[-•*]\s+(.*)$/);
      if (li) { if (!list) { html += "<ul>"; list = true; } html += `<li>${linkify(esc(li[1]))}</li>`; continue; }
      if (list) { html += "</ul>"; list = false; }
      if (line.trim()) html += `<p>${linkify(esc(line))}</p>`;
    }
    return html + (list ? "</ul>" : "");
  }
  function renderResults(q, results) {
    if (!results.length) return `<p>לא נמצאו תוצאות עבור „${esc(q)}”. נסו מילה אחרת או פחות מילים.</p>`;
    return `<p class="ask-label">חיפוש מהיר: ${results.length} תוצאות</p><ul class="ask-results">` + results.map((r) =>
      `<li><button type="button" data-ask-${r.type === "point" ? "point" : r.type === "case" ? "case" : "section"}="${esc(r.id)}"><b>${esc(r.title)}${r.page ? ` · עמ' ${esc(r.page)}` : ""}</b><span>${esc(r.snippet)}</span></button></li>`).join("") + "</ul>";
  }
  function addMsg(kind, html) {
    const el = document.createElement("div");
    el.className = "ask-msg " + kind;
    el.innerHTML = html;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function showSheet(html) {
    sheet.innerHTML = `<button type="button" class="btn btn-ghost btn-sm ask-sheet-back" data-ask-back="1">→ חזרה לשיחה</button>` + html;
    sheet.hidden = false;
    sheet.scrollTop = 0;
    sheet.querySelector("[data-ask-back]").focus();
  }
  function showCase(id) {
    const c = caseById(id); if (!c) return;
    showSheet(`<h4>מקרה ${esc(c.id)} · ${esc(c.title)}</h4><p class="ask-muted">עמ' ${esc(c.page)} · ${esc(c.layer)}${c.region ? " · " + esc(c.region) : ""}</p>
      <p>${c.points.map((p) => `<button type="button" class="ask-ref" data-ask-point="${esc(p)}">${esc(p)}</button>`).join(" ")}</p><p>${esc(c.text)}</p>`);
  }
  function showSection(id) {
    const s = sectionById(id); if (!s) return;
    showSheet(`<h4>${esc(s.title)}</h4>${s.page ? `<p class="ask-muted">עמ' ${esc(s.page)}</p>` : ""}${s.text.split("\n").map((l) => `<p>${linkify(esc(l))}</p>`).join("")}`);
  }

  function setState() {
    const on = !!sample && !aiOff;
    stateEl.textContent = on ? "קלוד מחובר – עונה עם מקורות ומציג במפה" : "חיפוש מהיר באטלס";
    stateEl.classList.toggle("on", on);
    askBtn.hidden = !on || busy;
    hintEl.innerHTML = on
      ? "התשובות מבוססות רק על תוכן האטלס. חומר לימוד למטפלים, לא ייעוץ רפואי."
      : `כדי לשאול את קלוד ולקבל תשובות מנוסחות, פתחו את <a href="${CLAUDE_EDITION}#ask" target="_blank" rel="noopener">גרסת האטלס ב-claude.ai ↗</a>.`;
  }
  function setBusy(on) { busy = on; askBtn.hidden = on || !sample || aiOff; findBtn.disabled = on; stopBtn.hidden = !on; input.disabled = on; }

  const ERR = {
    not_granted: "קלוד לא אושר לדף הזה. 'חפש' עדיין עובד.", sampling_disabled: "קלוד לא זמין בחשבון הזה. 'חפש' עדיין עובד.",
    rate_limited: "הגעתם למגבלת השימוש כרגע. נסו שוב בעוד כמה דקות.", session_expired: "צריך להתחבר מחדש ל-claude.ai.",
    refused: "קלוד לא ענה על השאלה הזו. נסו לנסח אותה אחרת.", empty_completion: "לא התקבלה תשובה. נסו לשאול בקצרה יותר.",
    prompt_too_large: "השיחה התארכה מדי. לחצו 'שיחה חדשה'.", tools_unavailable: "החיפוש של קלוד לא זמין בתצוגה הזו. השתמשו ב'חפש'.",
  };
  const HIDE = new Set(["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed", "tools_unavailable"]);

  function find(text) {
    addMsg("me", esc(text));
    addMsg("bot", renderResults(text, search(text, "all", 10)));
  }
  async function ask(text) {
    if (!sample || aiOff) return find(text);
    addMsg("me", esc(text));
    const bubble = addMsg("bot", `<div class="ask-progress"><span class="ask-spin"></span><span>חושב…</span></div>`);
    progressEl = bubble.querySelector(".ask-progress span:last-child");
    turns.push({ role: "user", content: text });
    while (turns.length > 8) turns.splice(0, 2);
    ctl = new AbortController();
    setBusy(true);
    try {
      const { text: answer, truncated } = await sample([{ role: "user", content: RULES }, ...turns], {
        tools: TOOLS, signal: ctl.signal,
        onText: ({ text: t }) => { bubble.innerHTML = renderAnswer(t); progressEl = null; log.scrollTop = log.scrollHeight; },
      });
      bubble.innerHTML = renderAnswer(answer) + (truncated ? `<p class="ask-muted">התשובה נקטעה. בקשו פחות בפעם אחת.</p>` : "");
      turns.push({ role: "assistant", content: answer });
    } catch (e) {
      const code = e && e.code;
      turns.pop();
      if (code === "cancelled") bubble.innerHTML = (e.text ? renderAnswer(e.text) : "") + `<p class="ask-muted">נעצר.</p>`;
      else {
        bubble.innerHTML = (e && e.text && code !== "refused" ? renderAnswer(e.text) : "") + `<p class="ask-note">${esc(ERR[code] || "התקשורת עם קלוד נכשלה. נסו שוב.")}</p>`;
        if (HIDE.has(code)) { aiOff = true; setState(); }
      }
    } finally {
      progressEl = null; ctl = null; setBusy(false); input.focus(); log.scrollTop = log.scrollHeight;
    }
  }

  function openDrawer(prefill) {
    drawer.hidden = false;
    document.body.classList.add("ask-open");
    $("askFab").setAttribute("aria-expanded", "true");
    if (prefill) { input.value = prefill; autosize(); }
    input.focus();
  }
  function closeDrawer() {
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    document.body.classList.remove("ask-open");
    $("askFab").setAttribute("aria-expanded", "false");
  }
  const autosize = () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 130) + "px"; };

  function mount() {
    const fab = document.createElement("button");
    fab.type = "button"; fab.id = "askFab"; fab.className = "ask-fab";
    fab.setAttribute("aria-controls", "askDrawer"); fab.setAttribute("aria-expanded", "false");
    fab.innerHTML = `<span aria-hidden="true">💬</span><span>שאל את האטלס</span>`;
    document.body.appendChild(fab);

    drawer = document.createElement("aside");
    drawer.id = "askDrawer"; drawer.className = "ask-drawer"; drawer.hidden = true;
    drawer.setAttribute("aria-label", "שאל את האטלס");
    drawer.innerHTML = `
      <div class="ask-head">
        <div><b>שאל את האטלס</b><span class="ask-state" id="askState"></span></div>
        <div class="ask-head-btns"><button type="button" class="btn btn-ghost btn-sm" id="askNew">שיחה חדשה</button><button type="button" class="icon-btn" id="askClose" aria-label="סגירה">✕</button></div>
      </div>
      <div class="ask-log" id="askLog" aria-live="polite">
        <div class="ask-intro">
          <p>שאלו על נקודה, התוויה, מקרה מהספר או מונח. לחיצה על קוד כמו <button type="button" class="ask-ref" data-ask-point="CA-4">CA-4</button> מציגה אותו במפה.</p>
          <div class="ask-examples" id="askExamples">
            <button type="button">על איזו עצם יושבת CA-4 ומה עובר מתחתיה?</button>
            <button type="button">באילו מקרים בספר טיפלו בכאבי מחזור, ובאילו נקודות?</button>
            <button type="button">מה ההבדל בין זווית הלסת לזווית הפנימית של הלסת?</button>
            <button type="button">מהן התוויות הנגד לדיקור לחי לפי הספר?</button>
          </div>
        </div>
      </div>
      <div class="ask-sheet" id="askSheet" hidden></div>
      <form class="ask-bar" id="askForm">
        <label for="askInput" class="sr-only">שאלה</label>
        <textarea id="askInput" rows="1" placeholder="שאלו על נקודה, התוויה, מקרה או מונח…" autocomplete="off"></textarea>
        <div class="ask-actions">
          <button type="button" class="btn btn-ghost btn-sm" id="askFind">חפש</button>
          <button type="submit" class="btn btn-primary btn-sm" id="askSend" hidden>שאל</button>
          <button type="button" class="btn btn-ghost btn-sm" id="askStop" hidden>עצור</button>
        </div>
      </form>
      <p class="ask-hint" id="askHint"></p>`;
    document.body.appendChild(drawer);
    log = $("askLog"); input = $("askInput"); askBtn = $("askSend"); findBtn = $("askFind"); stopBtn = $("askStop");
    stateEl = $("askState"); hintEl = $("askHint"); sheet = $("askSheet");

    fab.addEventListener("click", () => (drawer.hidden ? openDrawer() : closeDrawer()));
    $("askClose").addEventListener("click", closeDrawer);
    $("askNew").addEventListener("click", () => { if (busy) return; turns.length = 0; log.querySelectorAll(".ask-msg").forEach((m) => m.remove()); sheet.hidden = true; input.focus(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !drawer.hidden) { if (!sheet.hidden) sheet.hidden = true; else closeDrawer(); } });
    $("askForm").addEventListener("submit", (e) => { e.preventDefault(); const t = input.value.trim(); if (!t || busy || !D) return; input.value = ""; autosize(); ask(t); });
    findBtn.addEventListener("click", () => { const t = input.value.trim(); if (!t || busy || !D) return; input.value = ""; autosize(); find(t); });
    stopBtn.addEventListener("click", () => ctl && ctl.abort());
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("askForm").requestSubmit(); } });
    input.addEventListener("input", autosize);
    $("askExamples").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || busy || !D) return; (sample && !aiOff ? ask : find)(b.textContent.trim()); });
    drawer.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ask-point],[data-ask-case],[data-ask-section],[data-ask-back]");
      if (!b) return;
      if (b.dataset.askBack) { sheet.hidden = true; input.focus(); }
      else if (b.dataset.askPoint) showPointOnMap(b.dataset.askPoint);
      else if (b.dataset.askCase) showCase(b.dataset.askCase);
      else showSection(b.dataset.askSection);
    });

    // "Ask about this point" in the point inspector
    const row = $("detailCode") && $("detailCode").parentElement;
    if (row) {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "btn btn-ghost btn-sm ask-point-btn";
      btn.innerHTML = `💬 שאל על הנקודה`;
      btn.addEventListener("click", () => {
        const code = typeof selectedPointCode !== "undefined" ? selectedPointCode : "CA-4";
        const p = pointByCode(code);
        openDrawer(`ספר לי על ${code}${p ? " (" + p.nameHe.split(" (")[0] + ")" : ""}: מיקום לפי הספר, מה יש מתחתיה, התוויות ומקרים מהספר.`);
      });
      row.appendChild(btn);
    }
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href="#ask"]');
      if (!a) return;
      e.preventDefault();
      openDrawer();
    });
    setState();
    if (location.hash === "#ask") openDrawer();
  }

  window.addEventListener("DOMContentLoaded", () => {
    D = buildData();
    if (!D) return;
    DOCS = buildDocs(D);
    mount();
    (async () => {
      try {
        const s = window.claude && window.claude.use ? await window.claude.use("sample") : null;
        if (s) { const lim = await s.limits().catch(() => null); sample = lim && !lim.tools ? null : s; }
      } catch { sample = null; }
      setState();
    })();
  });
  window.addEventListener("hashchange", () => { if (location.hash === "#ask" && drawer) openDrawer(); });
})();
