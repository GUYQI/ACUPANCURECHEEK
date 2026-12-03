/* A 3D block of tissue under CA-5, cut open: skin, fat with the superficial temporal artery and vein,
   fascia, temporalis muscle, and the bone of the zygomatic arch root (book p. 41), with a nerve and its
   endings around the needle. Units are arbitrary (block 320 wide). */
(function () {
  function canvasTex(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const LAYERS = [ // name, top, bottom, colour, texture painter
    ["skin", 0, -9, "#e8b49c", (g, w, h, R) => { g.fillStyle = "#e8b49c"; g.fillRect(0, 0, w, h); g.fillStyle = "#f3cdb8"; g.fillRect(0, 0, w, h * .28); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(160,80,70,${.08 + R() * .1})`; g.fillRect(R() * w, h * .3 + R() * h * .7, 2, 2); } }],
    ["dermis", -9, -34, "#d9907c", (g, w, h, R) => { g.fillStyle = "#d48b77"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(240,190,170,.35)"; g.lineWidth = 2; for (let i = 0; i < 70; i++) { g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); g.bezierCurveTo(x + 20, y - 8, x + 40, y + 8, x + 60, y); g.stroke(); } }],
    ["fat", -34, -84, "#f1d07e", (g, w, h, R) => { g.fillStyle = "#e9c46a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { const x = R() * w, y = R() * h, r = 10 + R() * 16; const gr = g.createRadialGradient(x - r * .3, y - r * .3, 1, x, y, r); gr.addColorStop(0, "#fff1c2"); gr.addColorStop(.8, "#f2d488"); gr.addColorStop(1, "#c99b45"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }],
    ["fascia", -84, -90, "#f4efe6", (g, w, h) => { g.fillStyle = "#f1ece2"; g.fillRect(0, 0, w, h); }],
    ["muscle", -90, -190, "#b23c37", (g, w, h, R) => { g.fillStyle = "#a83833"; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const y = R() * h; g.strokeStyle = R() < .5 ? "rgba(90,20,22,.55)" : "rgba(220,110,100,.45)"; g.lineWidth = 2 + R() * 4; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + (R() - .5) * 30, w * .7, y + (R() - .5) * 30, w, y + (R() - .5) * 20); g.stroke(); } }],
    ["bone", -190, -250, "#efe2c6", (g, w, h, R) => { g.fillStyle = "#eadbbb"; g.fillRect(0, 0, w, h); g.fillStyle = "#f7efdc"; g.fillRect(0, 0, w, h * .16); for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(170,140,95,${.25 + R() * .3})`; g.beginPath(); g.ellipse(R() * w, h * .2 + R() * h * .8, 2 + R() * 6, 1.5 + R() * 4, R() * 3, 0, 7); g.fill(); } }],
  ];
  const W = 340, D = 240;

  function build() {
    const scene = new THREE.Scene();
    const R = rng(11);
    scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x1b2228, .9));
    const key = new THREE.DirectionalLight(0xfff3e8, 2.0); key.position.set(-200, 500, 380); scene.add(key);
    const rim = new THREE.DirectionalLight(0x7fe8ff, 1.2); rim.position.set(300, 200, -400); scene.add(rim);
    const block = new THREE.Group(); scene.add(block);
    for (const [name, top, bot, col, paint] of LAYERS) {
      const h = top - bot;
      const side = new THREE.MeshStandardMaterial({ map: canvasTex(512, Math.max(32, Math.round(h * 4)), (g, w, hh) => paint(g, w, hh, R)), roughness: .75 });
      const plain = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: .7 });
      const topM = name === "skin" ? new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#e7b39a"), roughness: .55, clearcoat: .2, sheen: .4, sheenColor: new THREE.Color("#ffd9c7") }) : plain;
      const m = new THREE.Mesh(new THREE.BoxGeometry(W, h, D), [side, side, topM, plain, side, side]);
      m.position.y = (top + bot) / 2; block.add(m);
    }
    // everything below lies on the front cut face (z = D/2), where the block is opened along the needle
    const Z = D / 2 + 1.5;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const tube = (pts, r, mat) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, r, 16, false), mat); block.add(m); return m; };
    // superficial temporal artery and vein, cut across (book p. 41)
    for (const [x, y, r, col] of [[112, -57, 9, 0xc5262f], [140, -63, 10.5, 0x3e57b0]]) {
      const v = new THREE.Mesh(new THREE.CylinderGeometry(r, r, D + 3, 32), new THREE.MeshPhysicalMaterial({ color: col, roughness: .35, clearcoat: .6 }));
      v.rotation.x = Math.PI / 2; v.position.set(x, y, 0); block.add(v);
      const lumen = new THREE.Mesh(new THREE.CircleGeometry(r * .55, 32), new THREE.MeshStandardMaterial({ color: col === 0xc5262f ? 0x6e0f16 : 0x1d2a62, roughness: .6 }));
      lumen.position.set(x, y, D / 2 + 1.7); block.add(lumen);
    }
    // the nerve and its endings, glowing
    const nerveMat = new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffc93a, emissiveIntensity: .35, roughness: .4 });
    const trunk = [V(175, -44, Z), V(95, -40, Z), V(40, -30, Z), V(10, -24, Z)];
    tube(trunk, 6, nerveMat);
    const ends = [];
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * .95 + i / 8 * Math.PI * .9 + (R() - .5) * .2, r = 26 + R() * 30;
      const end = V(10 + Math.cos(a) * r * 1.3, -24 + Math.sin(a) * r * .55 - 4, Z);
      const mid = V((10 + end.x) / 2 + (R() - .5) * 8, (-24 + end.y) / 2 + (R() - .5) * 6, Z);
      tube([V(10, -24, Z), mid, end], 1.9, nerveMat);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 10), nerveMat); tip.position.copy(end); block.add(tip); ends.push(tip);
    }
    // signal pulses along the trunk
    const curve = new THREE.CatmullRomCurve3(trunk.slice().reverse());
    const glowTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,235,1)"); gr.addColorStop(.25, "rgba(255,225,110,.75)"); gr.addColorStop(1, "rgba(255,200,80,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
    const pulses = [];
    for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthTest: false, transparent: true })); s.scale.set(26, 26, 1); block.add(s); pulses.push(s); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthTest: false, transparent: true }));
    halo.position.set(0, -60, Z + 2); block.add(halo);
    // needle: steel shaft and copper handle
    const steel = new THREE.MeshPhysicalMaterial({ color: 0xe8edf0, metalness: 1, roughness: .18 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 260, 16), steel); shaft.position.z = D / 2 + 3; block.add(shaft);
    const handleTex = canvasTex(64, 256, (g, w, h) => { g.fillStyle = "#c98a45"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = "#7a4a1e"; g.fillRect(0, y, w, 3); g.fillStyle = "#f4c98a"; g.fillRect(0, y + 4, w, 1.5); } });
    handleTex.wrapS = handleTex.wrapT = THREE.RepeatWrapping;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 90, 24), new THREE.MeshPhysicalMaterial({ map: handleTex, metalness: .9, roughness: .3 })); handle.position.z = D / 2 + 3; block.add(handle);
    // a dimple ring on the skin around the needle
    const ring = new THREE.Mesh(new THREE.RingGeometry(10, 13, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .0, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, .6, D / 2 + 3); block.add(ring);
    const cam = new THREE.PerspectiveCamera(30, 1080 / 1920, 10, 5000);
    return { scene, cam, block, shaft, handle, ends, pulses, halo, curve, ring, nerveMat, D };
  }

  // u: 0..1 through the scene
  const ease = (k) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  function update(T, u, time) {
    // camera orbits and settles
    const az = .62 - u * .42, el = .5 - u * .14, dist = 1650 - 260 * ease(u);
    T.cam.position.set(Math.sin(az) * Math.cos(el) * dist, -80 + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
    T.cam.lookAt(10, -40 - 30 * ease(u), 30);
    // needle slides in
    const depth = Math.min(1, u / .22); const e = 1 - Math.pow(1 - depth, 3);
    const tipY = 90 - e * (90 + 125);
    T.shaft.position.y = tipY + 130; T.handle.position.y = tipY + 260 + 45;
    T.handle.rotation.y = time * 2.2;
    T.ring.material.opacity = depth > .3 ? .7 * (1 - Math.min(1, (u - .1) / .3)) : 0;
    T.ring.scale.setScalar(1 + 2.5 * Math.min(1, Math.max(0, (u - .07) / .3)));
    // endings light up when the tip arrives
    const on = Math.max(0, Math.min(1, (u - .2) / .08));
    T.nerveMat.emissiveIntensity = .35 + 1.6 * on * (.75 + .25 * Math.sin(time * 9));
    for (const s of T.ends) s.scale.setScalar(1 + .8 * on);
    T.halo.position.y = tipY; T.halo.material.opacity = on * (.55 + .3 * Math.sin(time * 6)); T.halo.scale.setScalar(30 + 26 * on);
    T.pulses.forEach((p, i) => { const k = ((time * .55 + i / T.pulses.length) % 1); p.position.copy(T.curve.getPoint(k)); p.material.opacity = on * Math.sin(Math.PI * k); });
  }

  // screen positions of the layer labels
  function labels(T) {
    const z = T.D / 2; const pts = { skin: [ -120, -5, z ], fat: [ -110, -58, z ], muscle: [ -110, -140, z ], bone: [ -110, -222, z ], nerve: [ 150, -26, z ] };
    const out = {};
    for (const k in pts) { const v = new THREE.Vector3(...pts[k]).project(T.cam); out[k] = [(v.x + 1) / 2 * 1080, (1 - v.y) / 2 * 1920]; }
    return out;
  }

  window.TISSUE3D = { build, update, labels };
})();
