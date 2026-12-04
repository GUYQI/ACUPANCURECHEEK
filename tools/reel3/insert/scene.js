"use strict";
/* The bench, in world units (about 1 px of the real thing; x and y on the floor, z up). */
const W = 984, H = 1070, DUR = 4.8;
const PLATE = { x: -160, y: -66, w: 330, d: 132, r: 12 }, PLATE_H = 12, FOOT_H = 6;
const PAD_C = [-88, 0], PAD = { x: -122, y: -34, w: 68, d: 68, r: 26 }, PAD_Z = 10, PAD_TOP = 24;
const PED = { x: -128, y: -40, w: 80, d: 80, r: 10 };
const GANTRY_Y = 46, GANTRY_TOP = 104, BAR = { x: -93, y: -50, w: 10, d: 100, r: 2 };
const TUBE_TOP = 58, HANDLE = 12;
const NECK = [82, 0], STOP_Y = 46, YOKE_Z = 92;
const CHANNEL = { from: -52, to: 52, y: 0 };
const GAUGE = [82, -62], GAUGE_Z = 118, GAUGE_R = 15;

const P = fitProjection([...boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [-88, -50, GANTRY_TOP + 8], [-88, 50, GANTRY_TOP + 8], [82, 0, 150], [82, -62, GAUGE_Z + 6]], W, H, { pad: 34, azimuth: 38 });
const at = (p) => iso(p, P);
const S = (paths, style) => solidSvg(paths, style);
const L = (d, style) => lineSvg(d, style);
const D = (pts, style) => dotsSvg(pts, style);
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = (k) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, "0")).join(""); };

/* ---- the model: everything that moves comes from these few quantities ---- */
function model(t) {
  // the tap: the plunger pushes the needle down through the tube until its tip meets the pad
  const press = ease(seg(t, .35, .95)), tipZ = lerp(TUBE_TOP - 16, PAD_TOP, press);
  // the pulse runs the length of the channel
  const pulse = seg(t, 1.05, 2.15);
  // tension: 1 = shoulders held up by tight springs, 0 = springs long, bar resting on its stops
  const r = seg(t, 2.15, 3.15), settle = r <= 0 ? 0 : 1 - Math.exp(-r * 5) * Math.cos(r * 9);
  const tension = 1 - clamp(settle, 0, 1.08);
  const barZ = lerp(58, 70, tension);             // the shoulder bar top
  // the head turns freely once the springs are long
  const turn = t < 3.2 ? 0 : 38 * Math.sin((t - 3.2) * 3.1) * Math.min(1, (t - 3.2) * 2.2);
  return { press, tipZ, pulse, tension, barZ, turn };
}

/* ---- parts ---- */
function base() {
  const o = [`<path class="iso-halo" d="${haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of corners(PLATE, 24).sort((a, b) => depthOf([a[0], a[1], 0], P) - depthOf([b[0], b[1], 0], P))) {
    o.push(S(cylinder(x, y, 8, -PLATE_H - FOOT_H, 2, P, 28), { tone: "lo" }), S(cylinder(x, y, 6, -PLATE_H - FOOT_H + 2, FOOT_H - 2, P, 28), { tone: "mid" }));
  }
  o.push(S(slabOf(PLATE, -PLATE_H, PLATE_H, P, 10, 2), { tone: "mid", className: "wood" }));
  o.push(L(planOutline(insetPlan(PLATE, 6), 0, P), { tone: "lo" }));
  const screws = corners(PLATE, 12);
  o.push(L(screws.map(([x, y]) => ring(x, y, 2.6, 0, P, 18)).join(""), { tone: "lo" }), D(screws.map(([x, y]) => at([x, y, 0])), { size: 1 }));
  // ruler strip along the front edge
  const strip = { x: -140, y: PLATE.y + PLATE.d - 17, w: 290, d: 8, r: 1 };
  o.push(S(slabOf(strip, 0, .8, P, 3), { tone: "lo", crease: "none" }));
  const tk = topTicks(strip.x + 5, strip.x + strip.w - 5, 5, 5, strip.y + 1, .8, [2.4, 4.6], P);
  o.push(L(tk.minor, { tone: "lo" }), L(tk.major, { tone: "mid" }));
  // label plate: three rule lines standing for engraved text
  const lp = { x: -150, y: -60, w: 40, d: 18, r: 2 };
  o.push(S(slabOf(lp, 0, 1, P, 3, .3), { tone: "lo" }));
  for (const yy of [-55, -51, -47]) o.push(L(lineOnTop([lp.x + 5, yy], [lp.x + (yy === -47 ? 22 : 35), yy], 1, P), { tone: "lo", free: true }));
  return o.join("");
}

function channel(m) {
  // a routed groove in the plate with the cable lying in it
  const o = [];
  const g = { x: CHANNEL.from, y: CHANNEL.y - 5, w: CHANNEL.to - CHANNEL.from, d: 10, r: 4 };
  o.push(S(slabOf(g, 0, .4, P, 6), { tone: "lo", crease: "none", flat: true }));
  o.push(L(lineOnTop([CHANNEL.from + 3, CHANNEL.y], [CHANNEL.to - 3, CHANNEL.y], .5, P), { tone: "mid" }));
  o.push(L(lineOnTop([CHANNEL.from + 3, CHANNEL.y + 2.2], [CHANNEL.to - 3, CHANNEL.y + 2.2], .5, P), { tone: "faint" }));
  // clips holding the cable down
  for (const x of [-30, 0, 30]) o.push(S(slabOf({ x: x - 2.5, y: CHANNEL.y - 6, w: 5, d: 12, r: 1 }, .4, 2.2, P, 3, .3), { tone: "mid" }), D([at([x, CHANNEL.y - 4, 2.6]), at([x, CHANNEL.y + 4, 2.6])], { size: .9 }));
  // the pulse: a bright bead that runs from the pad to the neck
  if (m.pulse > 0 && m.pulse < 1) {
    const x = lerp(CHANNEL.from + 3, CHANNEL.to - 3, ease(m.pulse)), p = at([x, CHANNEL.y + 1, 1.5]);
    o.push(`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="26" fill="url(#bead)"/><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5" fill="#fff"/>`);
    const tail = at([lerp(CHANNEL.from + 3, x, .55), CHANNEL.y + 1, 1]);
    o.push(`<path d="M${tail[0].toFixed(1)} ${tail[1].toFixed(1)}L${p[0].toFixed(1)} ${p[1].toFixed(1)}" stroke="url(#tail)" stroke-width="5" stroke-linecap="round" fill="none"/>`);
  }
  return o.join("");
}

function cheekStation(m) {
  const o = [], [cx, cy] = PAD_C;
  o.push(S(slabOf(PED, 0, PAD_Z, P, 8, 1.2), { tone: "mid" }));
  o.push(D([at([PED.x + 6, PED.y + 6, PAD_Z]), at([PED.x + PED.w - 6, PED.y + 6, PAD_Z]), at([PED.x + 6, PED.y + PED.d - 6, PAD_Z])], { size: .9 }));
  // back gantry post
  o.push(S(cylinder(cx, -GANTRY_Y, 6.5, 0, 4, P, 28), { tone: "mid" }), S(cylinder(cx, -GANTRY_Y, 3.6, 4, GANTRY_TOP - 4, P, 28), { tone: "mid", crease: "none" }));
  // tube clamp arm from the back post to the tube
  o.push(S(slabOf({ x: cx - 3, y: -GANTRY_Y, w: 6, d: GANTRY_Y - 5, r: 1.5 }, TUBE_TOP - 18, 4, P, 3, .4), { tone: "mid" }));
  o.push(S(cylinder(cx, -GANTRY_Y, 5, TUBE_TOP - 20, 8, P, 24), { tone: "mid" }));
  o.push(L(knurl(cx, -GANTRY_Y, 5, TUBE_TOP - 20, TUBE_TOP - 12, 22, P), { tone: "lo" }));
  // the cheek pad: skin over a cushion, the one part to watch
  o.push(`<path class="iso-halo" d="${haloOf(insetPlan(PAD, 4), PAD_Z, .1, P)}" style="filter:blur(5px)"/>`);
  o.push(S(slabOf(PAD, PAD_Z, PAD_TOP - PAD_Z, P, 12, 3), { tone: "hi", className: "skin", lit: false }));
  o.push(L(planOutline(insetPlan(PAD, 7), PAD_TOP, P, 12), { tone: "faint" }));
  // a soft target where the needle lands, glowing when it arrives
  const glow = m.press > .95 ? Math.max(0, 1 - (m.pulse > 0 ? m.pulse * 1.3 : 0)) : 0;
  const pc = at([cx, cy, PAD_TOP]);
  if (glow > 0) o.push(`<ellipse cx="${pc[0].toFixed(1)}" cy="${pc[1].toFixed(1)}" rx="${(60 * glow + 20).toFixed(1)}" ry="${(34 * glow + 11).toFixed(1)}" fill="url(#halo)" opacity="${glow.toFixed(2)}"/>`);
  o.push(L(ring(cx, cy, 9, PAD_TOP, P, 32), { tone: "lo" }));
  // guide tube (glass) standing on the pad, held by the clamp collar
  o.push(S(cylinder(cx, cy, 3.4, PAD_TOP, TUBE_TOP - PAD_TOP, P, 24), { tone: "mid", className: "glass" }));
  o.push(S(cylinder(cx, cy, 5.2, TUBE_TOP - 18, 4, P, 24), { tone: "mid" }));
  // needle, handle and the plunger that taps it; the tip stops at the skin
  const lift = m.tipZ - PAD_TOP;
  o.push(S(cylinder(cx, cy, .9, Math.max(PAD_TOP, m.tipZ), TUBE_TOP + 4 - PAD_TOP, P, 12), { tone: "hi", crease: "none", lit: true }));
  const hz = TUBE_TOP + 4 + lift;
  o.push(S(cylinder(cx, cy, 2.3, hz, HANDLE, P, 20), { tone: "hi", className: "copper" }));
  o.push(L([2, 4, 6, 8, 10].map((d) => sideArc(cx, cy, 2.3, hz + d, P, 14)).join(""), { tone: "mid" }));
  o.push(S(cylinder(cx, cy, 1.6, hz + HANDLE, GANTRY_TOP - 8 - hz - HANDLE, P, 16), { tone: "mid", crease: "none" }));
  o.push(S(cylinder(cx, cy, 3.4, hz + HANDLE, 3, P, 20), { tone: "mid" }));
  // front post
  o.push(S(cylinder(cx, GANTRY_Y, 6.5, 0, 4, P, 28), { tone: "mid" }), S(cylinder(cx, GANTRY_Y, 3.6, 4, GANTRY_TOP - 4, P, 28), { tone: "mid", crease: "none" }));
  o.push(L([30, 60].map((z) => sideArc(cx, GANTRY_Y, 3.6, z, P, 16)).join(""), { tone: "faint" }));
  // crossbar and carriage with its thumb knob
  o.push(S(slabOf(BAR, GANTRY_TOP, 7, P, 4, .6), { tone: "mid" }));
  o.push(D([at([cx, -GANTRY_Y, GANTRY_TOP + 7]), at([cx, GANTRY_Y, GANTRY_TOP + 7])], { size: 1 }));
  o.push(S(slabOf({ x: cx - 9, y: -10, w: 18, d: 20, r: 2 }, GANTRY_TOP - 10, 18, P, 4, .6), { tone: "mid" }));
  o.push(L(planOutline({ x: cx - 6, y: -7, w: 12, d: 14, r: 1 }, GANTRY_TOP + 8, P, 3), { tone: "faint" }));
  o.push(S(cylinder(cx + 13, 0, 4, GANTRY_TOP - 4, 6, P, 22), { tone: "mid" }), L(knurl(cx + 13, 0, 4, GANTRY_TOP - 4, GANTRY_TOP + 2, 20, P), { tone: "lo" }));
  return o.join("");
}

// a vertical coil spring from z0 up to z1, its far half drawn behind and near half in front
function spring(x, y, z0, z1, r, turns, color) {
  const back = [], front = [], N = Math.round(turns * 18);
  let run = [], near = null;
  for (let i = 0; i <= N; i++) {
    const a = i / N * turns * Math.PI * 2, z = lerp(z0, z1, i / N);
    const pt = [x + r * Math.cos(a), y + r * Math.sin(a), z], facing = depthOf([Math.cos(a), Math.sin(a), 0], P) > 0, f = at(pt);
    if (near === null) near = facing;
    if (facing !== near) { run.push(f); (near ? front : back).push(pathOf(run)); run = [f]; near = facing; continue; }
    run.push(f);
  }
  if (run.length > 1) (near ? front : back).push(pathOf(run));
  const st = (d, w, o) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
  return { back: st(back.join(""), 2.4, .55), front: st(front.join(""), 3.2, 1) };
}

function neckStation(m) {
  const o = [], [nx, ny] = NECK, tense = m.tension;
  const col = mix("#2f9e6e", "#d6453d", clamp(tense));
  // pedestal
  o.push(`<path class="iso-halo" d="${haloOf({ x: nx - 30, y: ny - 30, w: 60, d: 60, r: 30 }, 0, 9, P)}"/>`);
  o.push(S(cylinder(nx, ny, 30, 0, 9, P, 48, 1), { tone: "mid" }));
  o.push(L(ring(nx, ny, 25, 9, P, 48), { tone: "lo" }), D([0, 1, 2, 3].map((i) => at([nx + 25 * Math.cos(i * 1.571 + .785), ny + 25 * Math.sin(i * 1.571 + .785), 9])), { size: .9 }));
  // gauge post and arm (far side)
  o.push(S(cylinder(GAUGE[0] + 30, GAUGE[1], 5, 0, 4, P, 24), { tone: "mid" }), S(cylinder(GAUGE[0] + 30, GAUGE[1], 3, 4, GAUGE_Z - 8, P, 24), { tone: "mid", crease: "none" }));
  o.push(S(slabOf({ x: GAUGE[0] + 4, y: GAUGE[1] - 3, w: 26, d: 6, r: 2 }, GAUGE_Z - 12, 5, P, 3, .4), { tone: "mid" }));
  // back stop post
  o.push(S(cylinder(nx, -STOP_Y, 5, 0, 52, P, 24), { tone: "mid" }), S(cylinder(nx, -STOP_Y, 6.5, 52, 3, P, 24), { tone: "lo" }));
  // the column: vertebrae with discs between them
  const vb = [];
  for (let i = 0; i < 9; i++) vb.push(10 + i * 9);
  const below = vb.filter((z) => z + 7 <= m.barZ - 8), above = vb.filter((z) => z + 7 > m.barZ - 8);
  const vert = (z) => S(cylinder(nx, ny, 8, z, 7, P, 32, .8), { tone: "mid" }) + S(cylinder(nx, ny, 6.8, z + 7, 2, P, 32), { tone: "lo", crease: "none" });
  below.forEach((z) => o.push(vert(z)));
  // spring back halves first
  const sb = spring(nx, -40, m.barZ, YOKE_Z, 5.5, 7, col), sf = spring(nx, 40, m.barZ, YOKE_Z, 5.5, 7, col);
  o.push(sb.back);
  // shoulder bar on its collar
  o.push(S(cylinder(nx, ny, 11, m.barZ - 8, 8, P, 32, .8), { tone: "mid" }));
  o.push(`<path class="iso-halo" d="${haloOf({ x: nx - 6, y: -58, w: 12, d: 116, r: 4 }, 0, .1, P)}" style="filter:blur(6px);opacity:${(.18 + .18 * (1 - tense)).toFixed(2)}"/>`);
  o.push(S(slabOf({ x: nx - 6, y: -58, w: 12, d: 116, r: 4 }, m.barZ - 6, 6, P, 4, .8), { tone: "hi", lit: true }));
  o.push(D([-50, -40, 40, 50].map((y) => at([nx, y, m.barZ])), { size: 1 }));
  o.push(sb.front);
  above.forEach((z) => o.push(vert(z)));
  // yoke under the skull that the springs hang from
  o.push(S(slabOf({ x: nx - 5, y: -46, w: 10, d: 92, r: 3 }, YOKE_Z, 6, P, 4, .6), { tone: "mid" }));
  o.push(D([at([nx, -40, YOKE_Z + 6]), at([nx, 40, YOKE_Z + 6])], { size: 1 }));
  o.push(sf.back, sf.front);
  // front stop post
  o.push(S(cylinder(nx, STOP_Y, 5, 0, 52, P, 24), { tone: "mid" }), S(cylinder(nx, STOP_Y, 6.5, 52, 3, P, 24), { tone: "lo" }));
  // dial gauge resting on the bar end: plunger, body, face, needle
  const [gx, gy] = GAUGE;
  o.push(S(cylinder(gx, gy + 6, 1.6, m.barZ, GAUGE_Z - 6 - m.barZ, P, 14), { tone: "hi", crease: "none" }));
  o.push(S(cylinder(gx, gy + 6, 2.6, m.barZ, 2, P, 14), { tone: "mid" }));
  o.push(S(cylinder(gx, gy, GAUGE_R, GAUGE_Z - 6, 6, P, 48, .6), { tone: "mid" }));
  o.push(L(knurl(gx, gy, GAUGE_R, GAUGE_Z - 2.4, GAUGE_Z, 60, P, .3), { tone: "lo" }));
  o.push(L(ring(gx, gy, GAUGE_R - 2, GAUGE_Z, P, 48), { tone: "lo" }));
  // red and green zones on the face
  const arc = (a0, a1, rr) => { const pts = []; for (let i = 0; i <= 16; i++) { const a = lerp(a0, a1, i / 16); pts.push(at([gx + rr * Math.cos(a), gy + rr * Math.sin(a), GAUGE_Z])); } return pathOf(pts); };
  o.push(`<path d="${arc(-2.6, -1.4, GAUGE_R - 4)}" stroke="#d6453d" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/><path d="${arc(-.2, 1.0, GAUGE_R - 4)}" stroke="#2f9e6e" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`);
  const tk = radialTicks(gx, gy, GAUGE_R - 3, 40, 5, GAUGE_Z, [1.2, 2.4], P);
  o.push(L(tk.minor, { tone: "lo" }), L(tk.major, { tone: "mid" }));
  const na = lerp(.5, -2.0, clamp(tense, -.1, 1.05));
  o.push(L(pathOf([at([gx - Math.cos(na) * 3, gy - Math.sin(na) * 3, GAUGE_Z + .3]), at([gx + Math.cos(na) * (GAUGE_R - 4), gy + Math.sin(na) * (GAUGE_R - 4), GAUGE_Z + .3])]), { tone: "lit", free: "start" }).replace("/>", ' style="stroke-width:2.6"/>'));
  o.push(D([at([gx, gy, GAUGE_Z + .3])], { size: 2.2, tone: "hi" }));
  // the head: a turned puck on a short neck post, with a nose that shows where it faces
  const hz = YOKE_Z + 6;
  o.push(S(cylinder(nx, ny, 5, hz, 6, P, 24), { tone: "mid" }));
  const head = { z: hz + 6, h: 22, r: 19 };
  o.push(S(cylinder(nx, ny, head.r, head.z, head.h, P, 48, 2.5), { tone: "hi" }));
  o.push(L(sideArc(nx, ny, head.r, head.z + 8, P, 40), { tone: "faint" }));
  const a = m.turn * Math.PI / 180 + Math.PI * .62;   // the face looks out toward the viewer's left
  const face = [nx + Math.cos(a) * head.r, ny + Math.sin(a) * head.r];
  const nose = [nx + Math.cos(a) * (head.r + 5), ny + Math.sin(a) * (head.r + 5)];
  const front = depthOf([Math.cos(a), Math.sin(a), 0], P) > 0;
  const noseSolid = S(slabOf({ x: nose[0] - 3, y: nose[1] - 3, w: 6, d: 6, r: 2.5 }, head.z + 6, 9, P, 4, .5), { tone: "hi", className: "skin" });
  if (!front) o.splice(o.length - 2, 0, noseSolid); else o.push(noseSolid);
  o.push(L(lineOnTop([nx, ny], face, head.z + head.h, P), { tone: "lit" }).replace("/>", ' style="stroke-width:2.2"/>'));
  o.push(D([at([nx, ny, head.z + head.h])], { size: 2, tone: "hi" }));
  return o.join("");
}

const DEFS = `<defs>
<radialGradient id="bead"><stop offset="0" stop-color="#fff6d8"/><stop offset=".35" stop-color="#ffc861" stop-opacity=".85"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#fff1c9" stop-opacity=".95"/><stop offset=".5" stop-color="#ffbf6a" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient>
<linearGradient id="tail" x1="0" x2="1"><stop offset="0" stop-color="#ffc861" stop-opacity="0"/><stop offset="1" stop-color="#ffc861"/></linearGradient>
</defs>`;

function renderAt(t) {
  const m = model(t);
  document.getElementById("svg").innerHTML = DEFS + base() + cheekStation(m) + channel(m) + neckStation(m);
  const steps = [["s1", .3, 1.15], ["s2", 1.15, 2.2], ["s3", 2.2, 3.25], ["s4", 3.25, 9]];
  for (const [id, a, b] of steps) { const e = document.getElementById(id), o = Math.min(easeOut(seg(t, a, a + .25)), 1 - seg(t, b - .15, b));
    e.style.opacity = o.toFixed(3); e.style.position = "absolute"; e.style.left = "50%"; e.style.transform = `translate(-50%, ${((1 - easeOut(seg(t, a, a + .25))) * 24).toFixed(1)}px)`; e.style.whiteSpace = "nowrap"; }
  const bars = Math.round(clamp(m.tension) * 5);
  document.getElementById("ro").textContent = "tension " + "▮".repeat(bars) + "▯".repeat(5 - bars);
  document.getElementById("ro").style.color = mix("#2f9e6e", "#d6453d", clamp(m.tension));
}
window.renderAt = renderAt; window.FILM_DUR = DUR; window.READY = true;
renderAt(/render/.test(location.search) ? 0 : 2);
if (!/render/.test(location.search)) { const t0 = performance.now(); const loop = (n) => { renderAt(((n - t0) / 1000) % DUR); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
