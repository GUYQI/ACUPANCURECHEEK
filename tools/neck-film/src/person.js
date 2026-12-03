/* The patient: a hologram figure in side view, facing left, with joints.
   World units are pixels of head-model.jpg (about 2.63 px per mm). Angles in degrees, measured from
   straight down; positive swings forward (toward -x). */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const rad = (d) => d * Math.PI / 180;
  const dirOf = (a) => [-Math.sin(rad(a)), Math.cos(rad(a))];

  const HIP = [650, 2420], SHO = [652, 985], PIVOT = [630, 640];
  const L = { upper: 860, fore: 680, hand: 290, thigh: 990, shin: 1090 };

  // torso silhouette (fixed to the hips), from the neck under the photo down to the hips
  const TORSO = [[470,640],[478,700],[492,780],[500,860],[470,930],[420,1020],[385,1150],[378,1280],[395,1400],[418,1560],[428,1760],[436,1960],[452,2160],[476,2340],[500,2470],[560,2560],[680,2590],[790,2560],[842,2420],[806,2260],[762,2120],[746,1960],[762,1760],[800,1560],[836,1360],[852,1160],[836,1010],[790,920],[748,850],[730,760],[724,660],[700,620],[500,620]];

  function smooth(pts, closed) {
    const n = pts.length, P = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return closed ? d + "Z" : d;
  }
  // tapered capsule between a and b
  function taper(a, b, r1, r2) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-3, ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
    const s = Math.max(-.95, Math.min(.95, (r1 - r2) / l)), c = Math.sqrt(1 - s * s);
    const p = (o, r, sg) => [o[0] + r * (ux * s + sg * nx * c), o[1] + r * (uy * s + sg * ny * c)];
    const a1 = p(a, r1, 1), b1 = p(b, r2, 1), b2 = p(b, r2, -1), a2 = p(a, r1, -1);
    const f = (q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
    return `M${f(a1)} L${f(b1)} A${r2.toFixed(1)} ${r2.toFixed(1)} 0 1 0 ${f(b2)} L${f(a2)} A${r1.toFixed(1)} ${r1.toFixed(1)} 0 1 0 ${f(a1)}Z`;
  }

  function create(root) {
    const g = {};
    g.back = el("g", { filter: "url(#holoFar)" }, root);
    g.farArm = [el("path", { fill: "#fff" }, g.back), el("path", { fill: "#fff" }, g.back), el("path", { fill: "#fff" }, g.back)];
    g.farLeg = [el("path", { fill: "#fff" }, g.back), el("path", { fill: "#fff" }, g.back), el("path", { fill: "#fff" }, g.back)];
    g.body = el("g", { filter: "url(#holoBody)" }, root);
    g.torso = el("path", { fill: "#fff", d: smooth(TORSO, true) }, g.body);
    g.nearLeg = [el("path", { fill: "#fff" }, g.body), el("path", { fill: "#fff" }, g.body), el("path", { fill: "#fff" }, g.body)];
    g.inner = el("g", {}, root); // spine etc. drawn by the film
    g.front = el("g", { filter: "url(#holoBody)" }, root);
    g.nearArm = [el("path", { fill: "#fff" }, g.front), el("path", { fill: "#fff" }, g.front), el("path", { fill: "#fff" }, g.front)];
    return g;
  }

  function armPts(S, a, k) {
    const E = add(S, dirOf(a[0]), L.upper * k[0]);
    const W = add(E, dirOf(a[0] + a[1]), L.fore * k[1]);
    const F = add(W, dirOf(a[0] + a[1] + a[2]), L.hand * k[2]);
    return [S, E, W, F];
  }
  function legPts(H, a) {
    const K = add(H, dirOf(a[0]), L.thigh);
    const A = add(K, dirOf(a[0] - a[1]), L.shin);
    const fa = a[2]; // foot angle from horizontal-forward, positive toes up
    const T = [A[0] - 250 * Math.cos(rad(fa)), A[1] + 110 - 250 * Math.sin(rad(fa))];
    const Hl = [A[0] + 60 * Math.cos(rad(fa)), A[1] + 125 + 60 * Math.sin(rad(fa))];
    return [H, K, A, T, Hl];
  }
  const add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];

  // P: { x, y, lean, shrug, head, nArm:[a,a,a], nArmK:[k,k,k], fArm, fArmK, nLeg:[hip,knee,foot], fLeg }
  function pose(g, P) {
    const T = `translate(${P.x.toFixed(1)} ${P.y.toFixed(1)}) rotate(${P.lean.toFixed(2)} ${HIP[0]} ${HIP[1]})`;
    for (const k of ["back", "body", "inner", "front"]) g[k].setAttribute("transform", T);
    const S = [SHO[0], SHO[1] - P.shrug];
    const arm = (parts, a, k, w) => { const p = armPts(S, a, k);
      parts[0].setAttribute("d", taper(p[0], p[1], 86 * w, 64 * w)); parts[1].setAttribute("d", taper(p[1], p[2], 62 * w, 44 * w)); parts[2].setAttribute("d", taper(p[2], p[3], 46 * w, 34 * w)); return p; };
    const leg = (parts, a) => { const p = legPts(HIP, a);
      parts[0].setAttribute("d", taper(p[0], p[1], 160, 92)); parts[1].setAttribute("d", taper(p[1], p[2], 86, 50));
      parts[2].setAttribute("d", smooth([p[4], [p[2][0] + 30, p[2][1] - 20], [p[2][0] - 70, p[2][1] + 40], [p[3][0] + 40, p[3][1] - 26], p[3], [p[3][0] + 10, p[3][1] + 16], [p[4][0] - 20, p[4][1] + 14]], true)); return p; };
    g.joints = { near: arm(g.nearArm, P.nArm, P.nArmK || [1, 1, 1], 1), far: arm(g.farArm, P.fArm, P.fArmK || [1, 1, 1], .96) };
    g.legs = { near: leg(g.nearLeg, P.nLeg), far: leg(g.farLeg, P.fLeg) };
  }

  // poses
  const REST = { x: 0, y: 0, lean: 0, shrug: 0, head: 0, nArm: [4, 8, 2], fArm: [-2, 10, 2], nLeg: [0, 0, 0], fLeg: [2, 2, 0] };
  const NECK = { x: 0, y: 0, lean: 1.5, shrug: 34, head: 4, nArm: [25, 175.9, 13.6], nArmK: [.8, 1.03, .67], fArm: [-4, 14, 2], nLeg: [0, 0, 0], fLeg: [3, 3, 0] };
  const TENSE = { x: 0, y: 0, lean: 1.5, shrug: 30, head: 4, nArm: [6, 12, 2], fArm: [-2, 14, 2], nLeg: [0, 0, 0], fLeg: [3, 3, 0] };
  const JAW = { x: 0, y: 0, lean: 2, shrug: 18, head: -3, nArm: [15, 168, -17], nArmK: [.58, 1.03, .57], fArm: [-4, 14, 2], nLeg: [0, 0, 0], fLeg: [3, 3, 0] };

  function walk(phi, amp = 1, limp = 0) {
    const s = Math.sin(phi), c = Math.cos(phi);
    const legA = (ph, a) => { const s1 = Math.sin(ph), c1 = Math.cos(ph); return [22 * a * s1, 6 + 48 * a * Math.max(0, c1) ** 2, 8 * a * c1]; };
    return { x: 0, y: -22 * amp * Math.cos(2 * phi) + limp * 30 * Math.max(0, -s), lean: 2 * amp + limp * 2.5 * Math.max(0, -s), shrug: 0, head: 1.5 * amp * Math.sin(2 * phi),
      nLeg: legA(phi, amp * (1 - .45 * limp)), fLeg: legA(phi + Math.PI, amp),
      nArm: [-17 * amp * s, 14 + 10 * amp * Math.max(0, -s), 3], fArm: [17 * amp * s, 14 + 10 * amp * Math.max(0, s), 3] };
  }
  function mix(A, B, k) {
    const o = {};
    for (const key of new Set([...Object.keys(A), ...Object.keys(B)])) {
      const a = A[key] ?? (Array.isArray(B[key]) ? B[key].map(() => key.endsWith("K") ? 1 : 0) : 0), b = B[key] ?? (Array.isArray(a) ? a.map(() => key.endsWith("K") ? 1 : 0) : 0);
      o[key] = Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
    }
    return o;
  }

  window.PERSON = { create, pose, walk, mix, smooth, taper, REST, NECK, TENSE, JAW, HIP, SHO, PIVOT };
})();
