/* A gloved practitioner's hand in three.js, pinching the needle handle.
   The hand is one smooth surface: a signed distance field (tapered capsules joined with a smooth minimum)
   meshed with naive surface nets, normals from the field's gradient.
   Units: millimetres. Local frame: +Y runs along the needle, outward from the skin; the pinch point is the origin. */
(function () {
  const V = (x, y, z) => [x, y, z];

  // finger chains (points, radii)
  const POSE = {
    index:  { p: [V(42, 66, 2), V(11, 57, 4), V(-8.5, 35, 3), V(-8.5, 10, 1.5)], r: [10.4, 9.6, 8.8, 7.9] },
    middle: { p: [V(50, 76, -14), V(22, 66, -18), V(5, 46, -17), V(3, 27, -13)], r: [10.6, 9.8, 9.0, 8.1] },
    ring:   { p: [V(56, 82, -30), V(35, 66, -35), V(28, 48, -33), V(33, 37, -28)], r: [10.1, 9.4, 8.6, 7.8] },
    pinky:  { p: [V(60, 86, -44), V(45, 73, -48), V(40, 61, -46), V(44, 54, -41)], r: [8.9, 8.2, 7.5, 6.8] },
    thumb:  { p: [V(72, 40, 14), V(42, 12, 20), V(20, 1, 13), V(8, 1.5, 3)], r: [15, 12.4, 10.6, 9.0] },
  };
  const WRIST = V(112, 132, -20), FORE = V(160, 190, -24);

  function segs() {
    const S = [];
    const add = (a, b, r1, r2, k) => S.push({ a, b, r1, r2, k });
    for (const n in POSE) { const f = POSE[n]; for (let i = 0; i < 3; i++) add(f.p[i], f.p[i + 1], f.r[i], f.r[i + 1], 3); }
    // metacarpals fan to the wrist: they melt into a palm
    const base = { index: V(100, 122, -2), middle: V(104, 126, -14), ring: V(108, 128, -26), pinky: V(112, 128, -36) };
    for (const n of ["index", "middle", "ring", "pinky"]) add(POSE[n].p[0], base[n], POSE[n].r[0] + 2, 13, 14);
    add(POSE.thumb.p[0], V(100, 118, -6), 17, 19, 14); // thenar
    add(V(66, 70, -18), V(98, 112, -22), 22, 20, 16);   // palm body
    add(WRIST, FORE, 24, 26, 12);
    return S;
  }

  function sdfOf(S) {
    return (x, y, z) => {
      let d = 1e9;
      for (const s of S) {
        const ax = s.a[0], ay = s.a[1], az = s.a[2];
        const bx = s.b[0] - ax, by = s.b[1] - ay, bz = s.b[2] - az;
        const px = x - ax, py = y - ay, pz = z - az;
        const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
        const qx = px - bx * t, qy = py - by * t, qz = pz - bz * t;
        const e = Math.sqrt(qx * qx + qy * qy + qz * qz) - (s.r1 + (s.r2 - s.r1) * t);
        // smooth minimum (polynomial), per-part softness
        const k = s.k, h = Math.max(k - Math.abs(d - e), 0) / k;
        d = Math.min(d, e) - h * h * k * .25;
      }
      return d;
    };
  }

  // naive surface nets
  function mesh(f, lo, hi, h) {
    const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
    const F = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[I(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
    const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [];
    const C = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
    const E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
    const g = 0.5;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const v = C.map((c) => F[I(i + c[0], j + c[1], k + c[2])]);
      let neg = 0; for (const x of v) if (x < 0) neg++;
      if (neg === 0 || neg === 8) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b] of E) {
        if ((v[a] < 0) === (v[b] < 0)) continue;
        const t = v[a] / (v[a] - v[b]);
        sx += C[a][0] + (C[b][0] - C[a][0]) * t; sy += C[a][1] + (C[b][1] - C[a][1]) * t; sz += C[a][2] + (C[b][2] - C[a][2]) * t; n++;
      }
      const x = lo[0] + (i + sx / n) * h, y = lo[1] + (j + sy / n) * h, z = lo[2] + (k + sz / n) * h;
      vid[I(i, j, k)] = pos.length / 3; pos.push(x, y, z);
      const gx = f(x + g, y, z) - f(x - g, y, z), gy = f(x, y + g, z) - f(x, y - g, z), gz = f(x, y, z + g) - f(x, y, z - g);
      const l = Math.hypot(gx, gy, gz) || 1; nor.push(gx / l, gy / l, gz / l);
    }
    const idx = [];
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s0 = F[I(i, j, k)] < 0;
      if (s0 !== (F[I(i + 1, j, k)] < 0)) quad(vid[I(i, j - 1, k - 1)], vid[I(i, j, k - 1)], vid[I(i, j, k)], vid[I(i, j - 1, k)], !s0);
      if (s0 !== (F[I(i, j + 1, k)] < 0)) quad(vid[I(i - 1, j, k - 1)], vid[I(i - 1, j, k)], vid[I(i, j, k)], vid[I(i, j, k - 1)], !s0);
      if (s0 !== (F[I(i, j, k + 1)] < 0)) quad(vid[I(i - 1, j - 1, k)], vid[I(i, j - 1, k)], vid[I(i, j, k)], vid[I(i - 1, j, k)], !s0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setIndex(idx);
    return geo;
  }

  function build(opts = {}) {
    const root = new THREE.Group(), hand = new THREE.Group(); root.add(hand);
    const glove = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(opts.glove || 0x5577c8), roughness: .52, clearcoat: .22, clearcoatRoughness: .5, sheen: .35, sheenRoughness: .6, sheenColor: new THREE.Color(0xa8c0ff) });
    const S = segs();
    const geo = mesh(sdfOf(S), [-30, -20, -75], [190, 215, 40], opts.res || 1.25);
    const m = new THREE.Mesh(geo, glove); m.castShadow = true; hand.add(m);
    // rolled cuff and white-coat sleeve
    const dir = new THREE.Vector3(FORE[0] - WRIST[0], FORE[1] - WRIST[1], FORE[2] - WRIST[2]).normalize();
    const cuffAt = new THREE.Vector3(...WRIST).addScaledVector(dir, 46);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(26.5, 4.2, 20, 64), glove);
    cuff.position.copy(cuffAt); cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); cuff.castShadow = true; hand.add(cuff);
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xeef1f4, roughness: .9 });
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(46, 38, 320, 48, 1, false), sleeveMat);
    sl.position.copy(cuffAt).addScaledVector(dir, 175); sl.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); sl.castShadow = true; hand.add(sl);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(38, 3, 14, 64), sleeveMat);
    hem.position.copy(cuffAt).addScaledVector(dir, 16); hem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); hand.add(hem);
    root.userData.hand = hand;
    return root;
  }

  function makeStage(canvas, W, H) {
    THREE.ColorManagement.legacyMode = false;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(0, W, 0, -H, -6000, 6000); cam.position.z = 3000;
    scene.add(new THREE.HemisphereLight(0xe6f2ff, 0x202a33, .9));
    const key = new THREE.DirectionalLight(0xfff6ee, 2.2); key.position.set(-500, 800, 900); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 12; key.shadow.bias = -.002;
    Object.assign(key.shadow.camera, { left: -1600, right: 1600, top: 1600, bottom: -1600, near: 10, far: 8000 });
    scene.add(key); scene.add(key.target);
    const rim = new THREE.DirectionalLight(0x9fe8ff, 1.4); rim.position.set(700, 300, -600); scene.add(rim);
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.ShadowMaterial({ opacity: .32 }));
    catcher.receiveShadow = true; scene.add(catcher);
    return { renderer, scene, cam, key, catcher };
  }

  window.HAND3D = { build, makeStage };
})();
