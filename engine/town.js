// block-town kit: skies with block clouds, a low-poly town, signs, and small effects (bubbles, dust, confetti, streaks,
// smoke, splashes). Everything is built from boxes and simple solids in code. addTown(kit) adds these helpers to the kit.
export function addTown(kit) {
  const { T, scene, camera, mesh, box, rbox, cyl, group, at, tri, canvasTex, shade, sun, rim, hemi } = kit;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

  // ---- materials that change with the time of day
  const glowMats = [];
  const glowMat = (color, emissive, k = 1) => { const m = new T.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.3, roughness: 0.5 }); m.userData.k = k; glowMats.push(m); return m; };
  const winMat = glowMat('#ffe3a0', '#ffb84d', 1), lampMat = glowMat('#fff3c4', '#ffd36b', 1.6); winMat.roughness = 0.25;

  // ---- skies: a dome with a real horizon, block clouds that drift, a light and a mood for each time of day
  const skyTex = (stops) => canvasTex(4, 1024, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); for (const [p, col] of stops) g.addColorStop(p, col); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  // stops run from the ground (0) over the horizon (0.5) to straight up (1)
  const SKIES = {
    day: { tex: skyTex([[0, '#d9efff'], [0.5, '#d9efff'], [0.545, '#a6d8ff'], [0.64, '#5fb0fb'], [1, '#2b86ee']]), hemi: 2.1, hs: 0xf2f8ff, hg: 0xd8cdb8, sun: 2.2, sunC: 0xfff3dc, rim: 0.45, glow: 0.12, win: '#b5e0f7', cloud: ['#ffffff', 0.45], fog: '#d3eaff', skin: 0.06 },
    dawn: { tex: skyTex([[0, '#ffe0b0'], [0.5, '#ffe0b0'], [0.54, '#ffbf8e'], [0.6, '#f28e86'], [0.7, '#9c7fc4'], [1, '#4f63bd']]), hemi: 1.75, hs: 0xffe2d0, hg: 0xcbab94, sun: 2.3, sunC: 0xffc48e, rim: 0.8, glow: 0.55, win: '#ffe3a0', cloud: ['#ffcfc4', 0.4], fog: '#ffd8b0', skin: 0.08 },
    storm: { tex: skyTex([[0, '#c2cad4'], [0.5, '#c2cad4'], [0.56, '#98a4b5'], [0.68, '#6d7a90'], [1, '#4c586e']]), hemi: 1.8, hs: 0xe0e8f2, hg: 0xaeaba0, sun: 1.0, sunC: 0xe6edf6, rim: 0.5, glow: 0.4, win: '#ffe3a0', cloud: ['#7d899e', 0.2], fog: '#b8c1cc', skin: 0.08 },
    night: { tex: skyTex([[0, '#46569f'], [0.5, '#46569f'], [0.56, '#33428a'], [0.68, '#1c2866'], [1, '#0b1140']]), hemi: 1.35, hs: 0xaebfff, hg: 0x7270aa, sun: 1.55, sunC: 0xbecbff, rim: 1.1, glow: 1.7, win: '#ffe3a0', cloud: ['#4a57a0', 0.22], fog: '#3f4f98', skin: 0.2 },
    // thick winter fog: things fade out after about 30 steps, lamps and headlights glow
    fog: { tex: skyTex([[0, '#cbd2d8'], [0.5, '#cbd2d8'], [0.62, '#d5dbe0'], [1, '#dfe4e8']]), hemi: 2.0, hs: 0xf0f4f8, hg: 0xc6c6c2, sun: 0.7, sunC: 0xf4f7fb, rim: 0.4, glow: 1.3, win: '#ffe3a0', cloud: null, fog: '#cbd2d8', near: 7, far: 46, skin: 0.08 },
    // an overcast or snowy day in the mountains: white light, pale sky
    snow: { tex: skyTex([[0, '#eef4fa'], [0.5, '#eef4fa'], [0.56, '#cfe0f0'], [0.7, '#9fc0e2'], [1, '#6f9ed4']]), hemi: 2.2, hs: 0xf6faff, hg: 0xdfe6ee, sun: 1.8, sunC: 0xfffaf0, rim: 0.45, glow: 0.25, win: '#ffe3a0', cloud: ['#ffffff', 0.4], fog: '#e6eff8', skin: 0.06 }
  };
  const dome = new T.Mesh(new T.SphereGeometry(620, 24, 48), new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false, fog: false })); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome); scene.background = null;
  scene.fog = new T.Fog('#d3eaff', 110, 560);
  const starGeo = new T.BufferGeometry(), sp = []; let seed = 11; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 700; i++) { const a = rnd() * Math.PI * 2, e = 0.08 + rnd() * 1.3, r = 420; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  starGeo.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
  const stars = new T.Points(starGeo, new T.PointsMaterial({ color: 0xffffff, size: 2.6, sizeAttenuation: false, fog: false })); scene.add(stars);
  const moon = new T.Mesh(new T.SphereGeometry(20, 32, 20), new T.MeshBasicMaterial({ color: 0xfff4d6, fog: false })); moon.position.set(0, 62, -260); scene.add(moon);
  const glowTex = canvasTex(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,244,214,0.6)'); g.addColorStop(0.35, 'rgba(255,236,190,0.18)'); g.addColorStop(1, 'rgba(255,236,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, depthWrite: false, fog: false })); halo.scale.set(150, 150, 1); halo.position.copy(moon.position); scene.add(halo);
  // block clouds in a ring far outside the town
  const cloudMat = new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.45, roughness: 1, fog: false }), clouds = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), cloudMat, 230); clouds.castShadow = clouds.receiveShadow = false; clouds.frustumCulled = false; scene.add(clouds);
  { const m = new T.Matrix4(), q = new T.Quaternion(); let n = 0; const put = (x, y, z, w, h, d, yaw) => { if (n < 230) clouds.setMatrixAt(n++, m.compose(V(x, y, z), q.setFromAxisAngle(V(0, 1, 0), yaw), V(w, h, d))); };
    for (let i = 0; i < 38; i++) { const a = (i / 38) * Math.PI * 2 + (rnd() - 0.5) * 0.12, r = 250 + rnd() * 90, y = 38 + rnd() * rnd() * 120, k = 0.8 + rnd() * 0.9, x = Math.cos(a) * r, z = Math.sin(a) * r, yaw = -a + Math.PI / 2, tx = -Math.sin(a), tz = Math.cos(a);
      put(x, y, z, 34 * k, 6 * k, 14 * k, yaw); for (let j = 0; j < 5; j++) { const o = (rnd() - 0.5) * 24 * k, w = (8 + rnd() * 10) * k; put(x + tx * o, y + (j < 3 ? 4.5 : -3.5) * k, z + tz * o, w, (5 + rnd() * 4) * k, (8 + rnd() * 5) * k, yaw); } }
    clouds.count = n; }
  let skyNow = null;
  function sky(name) {
    const s = SKIES[name] ?? SKIES.day; scene.fog.near = s.near ?? 110; scene.fog.far = s.far ?? 560; if (skyNow === name) return; skyNow = name;
    dome.material.map = s.tex; dome.material.needsUpdate = true; scene.fog.color.set(s.fog); clouds.visible = !!s.cloud;
    hemi.intensity = s.hemi; hemi.color.setHex(s.hs); hemi.groundColor.setHex(s.hg); sun.intensity = s.sun; sun.color.setHex(s.sunC); rim.intensity = s.rim;
    for (const m of glowMats) m.emissiveIntensity = s.glow * m.userData.k; winMat.color.set(s.win); winMat.emissive.set(name === 'day' ? '#6fbfe8' : '#ffb84d');
    if (s.cloud) { cloudMat.color.set(s.cloud[0]); cloudMat.emissive.set(s.cloud[0]); cloudMat.emissiveIntensity = s.cloud[1]; }
    stars.visible = moon.visible = halo.visible = name === 'night'; for (const g of lampGlows) g.visible = s.glow > 0.5; kit.skinGlow?.(s.skin);
  }
  const lampGlows = [];

  // ---- text on a canvas (signs, labels). The text shrinks to fit, so long words never run off the edge.
  function textTex(text, o = {}) {
    return canvasTex(o.w ?? 1024, o.h ?? 256, (x, w, h) => {
      x.fillStyle = o.bg ?? '#ffffff'; x.fillRect(0, 0, w, h);
      if (o.border) { x.strokeStyle = o.border; x.lineWidth = h * 0.08; x.strokeRect(0, 0, w, h); }
      const font = o.font ?? 'Poppins, "Segoe UI", Tahoma, Arial, sans-serif', lines = String(text).split('\n'), n = lines.length; let px = o.px ?? Math.round((h * (n > 1 ? 0.8 : 0.62)) / n);
      x.font = `800 ${px}px ${font}`; const mw = Math.max(...lines.map((l) => x.measureText(l).width)); if (mw > w * 0.88) { px = Math.floor((px * w * 0.88) / mw); x.font = `800 ${px}px ${font}`; }
      x.fillStyle = o.fg ?? '#1b1b22'; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, w / 2, h * (n > 1 ? 0.5 : 0.54) + (i - (n - 1) / 2) * px * 1.12));
    });
  }
  // a sign keeps its painted colours in any light (it glows a little), so it is readable at night and in the shade
  function sign(text, w, h, o = {}, parent = scene) {
    const map = textTex(text, { h: o.w ? undefined : Math.round(Math.min(1024, Math.max(128, (1024 * h) / w))), ...o }), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: o.glow ?? 0.32, roughness: 0.7 }));
    m.castShadow = false; m.receiveShadow = true; parent.add(m);
    // two sides: a second face turned around, so the words are never mirrored from behind
    if (o.double) { const back = new T.Mesh(m.geometry, m.material); back.rotation.y = Math.PI; back.position.z = -0.01; back.castShadow = false; back.receiveShadow = true; m.add(back); }
    return m;
  }

  // ---- town pieces
  function road(x0, x1, z0, z1, o = {}) {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    kit.patch(w, d, o.color ?? '#5b5f6b', cx, cz, 0.02);
    if (o.walk !== false) for (const s of [-1, 1]) { const px = s < 0 ? x0 : x1; kit.patch(1.6, d, o.walkColor ?? '#dcd9d2', px + s * 0.8, cz, 0.06); at(box(0.2, 0.12, d, '#f1efe9', scene, { cast: false }), px + s * 0.08, 0.03, cz); }
    if (o.walk !== false) { const n = Math.min(120, Math.floor(d / 2.4)), im = new T.InstancedMesh(new T.PlaneGeometry(1.4, 0.05), new T.MeshStandardMaterial({ color: '#bdb9b0', roughness: 1 }), n * 2), m4 = new T.Matrix4(), q = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2); for (let i = 0; i < n; i++) for (const s of [0, 1]) im.setMatrixAt(i * 2 + s, m4.compose(V(s ? x1 + 0.9 : x0 - 0.9, 0.068, z0 + (i + 0.5) * (d / n)), q, V(1, 1, 1))); im.receiveShadow = true; scene.add(im); }
    if (o.dash !== false) for (let z = z0 + 1; z < z1; z += 4) kit.patch(0.22, 2, '#ffd95e', cx, z + 1, 0.035);
  }
  // a window: frame, glass, a cross bar and a sill
  function pane(parent, x, y, z, w = 1.25, h = 1.25, o = {}) {
    const g = group(parent, x, y, z); g.rotation.y = o.yaw ?? 0; at(box(w + 0.2, h + 0.2, 0.08, o.frame ?? '#ffffff', g), 0, 0, 0); const gl = new T.Mesh(new T.BoxGeometry(w, h, 0.05), winMat); gl.position.z = 0.03; gl.receiveShadow = true; g.add(gl);
    if (o.bars !== false) { at(box(0.07, h, 0.05, o.frame ?? '#ffffff', g, { cast: false }), 0, 0, 0.05); at(box(w, 0.07, 0.05, o.frame ?? '#ffffff', g, { cast: false }), 0, 0, 0.05); }
    at(box(w + 0.34, 0.12, 0.24, o.frame ?? '#ffffff', g), 0, -h / 2 - 0.12, 0.08); return g;
  }
  function house(x, z, o = {}) {
    const q = group(scene, x, 0, z); q.rotation.y = o.yaw ?? 0;
    const W = o.w ?? 7, H = o.h ?? 4.6, D = o.d ?? 6, wall = o.wall ?? '#efe2c2', roof = o.roof ?? '#c4513d';
    at(box(W, H, D, wall, q), 0, H / 2, 0); at(box(W + 0.12, 0.5, D + 0.12, shade(wall, -0.16), q), 0, 0.25, 0);
    for (const s of [-1, 1]) for (const e of [-1, 1]) at(box(0.22, H - 0.5, 0.22, '#ffffff', q, { cast: false }), s * (W / 2 - 0.08), H / 2 + 0.25, e * (D / 2 - 0.08));
    // a gable roof: two slabs and two gable walls, so every face has one clean colour
    const run = D / 2 + 0.55, rise = (D / 2 + 0.5) * 0.866, L = Math.hypot(run, rise), ang = Math.atan2(rise, run), rm = kit.mat(roof), rd = kit.mat(shade(roof, -0.07));
    at(tri(D / 2, rise * (D / 2) / run + 0.02, W - 0.02, wall, q), 0, H - 0.01, 0).rotation.y = Math.PI / 2;
    for (const s of [-1, 1]) { const sl = at(box(W + 0.9, 0.2, L + 0.1, s > 0 ? rm : rd, q), 0, H + rise / 2 - 0.02, s * run / 2); sl.rotation.x = s * ang; for (const e of [-1, 1]) { const f = at(box(0.1, 0.3, L + 0.12, '#ffffff', q, { cast: false }), e * (W / 2 + 0.46), H + rise / 2 - 0.02, s * run / 2); f.rotation.x = s * ang; } }
    at(box(W + 0.94, 0.2, 0.34, shade(roof, -0.1), q), 0, H + rise + 0.06, 0);
    const dc = o.door ?? '#7a4a2f'; at(box(1.62, 2.52, 0.1, '#ffffff', q), 0, 1.26, D / 2 + 0.03); const door = at(box(1.3, 2.3, 0.12, dc, q), 0, 1.15, D / 2 + 0.06); door.userData.door = true;
    at(box(0.12, 0.12, 0.1, '#ffd34d', q, { cast: false }), 0.44, 1.1, D / 2 + 0.16); at(box(0.8, 0.5, 0.03, shade(dc, 0.08), q, { cast: false }), 0, 1.75, D / 2 + 0.125); at(box(1.9, 0.16, 0.8, '#d8d4cb', q), 0, 0.08, D / 2 + 0.45);
    for (const s of [-1, 1]) { pane(q, s * W * 0.29, H * 0.58, D / 2 + 0.03); at(box(1.4, 0.26, 0.3, '#8a5a3b', q), s * W * 0.29, H * 0.58 - 0.98, D / 2 + 0.2); for (const [fx, c] of [[-0.42, '#ff5d73'], [-0.14, '#ffd34d'], [0.14, '#ff8fb1'], [0.42, '#ffffff']]) at(box(0.2, 0.22, 0.2, c, q, { cast: false }), s * W * 0.29 + fx, H * 0.58 - 0.76, D / 2 + 0.2); }
    if (o.chimney !== false) { at(box(0.7, 1.9, 0.7, '#a8745a', q), W * 0.28, H + rise * 0.72, -D * 0.12); at(box(0.86, 0.2, 0.86, '#7d5240', q), W * 0.28, H + rise * 0.72 + 1.0, -D * 0.12); }
    return q;
  }
  function tree(x, z, s = 1, o = {}) {
    const q = group(scene, x, 0, z); q.scale.setScalar(s);
    at(rbox(0.45, 2.1, 0.45, kit.mat(o.trunk ?? '#8a5c3b'), q), 0, 1.0, 0);
    const crown = group(q, 0, 2.0, 0), leaf = o.leaf ?? '#46b354', A = new T.MeshStandardMaterial({ color: leaf, roughness: 0.85, flatShading: true }), B = new T.MeshStandardMaterial({ color: shade(leaf, 0.06), roughness: 0.85, flatShading: true });
    for (const [a, b, c, r, k] of [[0, 1.0, 0, 1.35, 0], [0.75, 0.6, 0.25, 0.95, 0], [-0.7, 0.7, -0.2, 0.9, 0], [0.1, 1.85, 0.1, 0.88, 1], [-0.35, 1.3, 0.75, 0.6, 1]]) { const m = new T.Mesh(new T.IcosahedronGeometry(r, 0), k ? B : A); m.position.set(a, b, c); m.rotation.set(r * 3, a * 4, b); m.castShadow = m.receiveShadow = true; crown.add(m); }
    if (o.fruit) for (const [a, b, c] of [[0.9, 0.3, 0.9], [-0.7, 0.4, 0.95], [0.3, 0.9, 1.25], [-1.1, 0.8, 0.3], [1.2, 0.9, 0.2]]) { const m = new T.Mesh(new T.IcosahedronGeometry(0.15, 1), kit.mat(o.fruit)); m.position.set(a, b, c); m.castShadow = true; crown.add(m); }
    q.userData.crown = crown; return q;
  }
  function lamp(x, z) { const q = group(scene, x, 0, z); at(box(0.44, 0.3, 0.44, '#4a4e5c', q), 0, 0.15, 0); at(cyl(0.09, 4.2, '#4a4e5c', q), 0, 2.1, 0); at(box(0.66, 0.12, 0.66, '#4a4e5c', q), 0, 4.56, 0); const h = new T.Mesh(new T.BoxGeometry(0.5, 0.38, 0.5), lampMat); h.position.y = 4.32; q.add(h);
    const g = new T.Sprite(new T.SpriteMaterial({ map: glowTex, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.7 })); g.scale.setScalar(3.6); g.position.y = 4.3; g.visible = false; q.add(g); lampGlows.push(g); return q; }
  function building(x, z, o = {}) {
    const q = group(scene, x, 0, z); q.rotation.y = o.yaw ?? 0; const W = o.w ?? 10, H = o.h ?? 6, D = o.d ?? 8, wall = o.wall ?? '#c0533a';
    at(box(W, H, D, wall, q), 0, H / 2, 0); at(box(W + 0.16, 0.55, D + 0.16, shade(wall, -0.12), q), 0, 0.27, 0); at(box(W + 0.24, 0.24, D + 0.24, shade(wall, 0.1), q), 0, H - 0.14, 0);
    if (o.rows) for (let r = 0; r < o.rows; r++) for (let c = 0; c < (o.cols ?? 3); c++) pane(q, -W / 2 + (c + 0.5) * (W / (o.cols ?? 3)), (o.y0 ?? 1.8) + r * (o.dy ?? 2.4), D / 2 + 0.02, o.ww ?? 1.2, o.wh ?? 1.2, { frame: o.frame });
    if (o.sign) { const sg = sign(o.sign, o.signW ?? W * 0.7, o.signH ?? 1.4, { bg: o.signBg ?? '#ffffff', fg: o.signFg ?? '#c0392b' }, q); sg.position.set(0, o.signY ?? H + 0.85, D / 2 + 0.14); at(box((o.signW ?? W * 0.7) + 0.16, (o.signH ?? 1.4) + 0.16, 0.12, shade(o.signFg ?? '#c0392b', -0.06), q), 0, o.signY ?? H + 0.85, D / 2 + 0.06); if (!o.signY) at(box(o.signW ?? W * 0.7, 0.3, 0.3, '#5a5a66', q), 0, H + 0.08, D / 2 - 0.1); }
    if (o.roof) at(box(W + 0.6, 0.4, D + 0.6, o.roof, q), 0, H + 0.2, 0);
    return q;
  }
  // a white picket fence from (x0, z0) to (x1, z1)
  function fence(x0, z0, x1, z1, o = {}) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.34)), a = Math.atan2(x1 - x0, z1 - z0), H = o.h ?? 0.95, q = group(scene, (x0 + x1) / 2, 0, (z0 + z1) / 2); q.rotation.y = a + Math.PI / 2; const m = kit.mat(o.color ?? '#ffffff');
    const im = new T.InstancedMesh(new T.BoxGeometry(0.17, H, 0.07), m, n + 1), tp = new T.InstancedMesh(new T.ConeGeometry(0.12, 0.14, 4), m, n + 1), M = new T.Matrix4(), Q0 = new T.Quaternion(), Q1 = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 4);
    for (let i = 0; i <= n; i++) { const x = -L / 2 + (i * L) / n; im.setMatrixAt(i, M.compose(V(x, H / 2 + 0.05, 0), Q0, V(1, 1, 1))); tp.setMatrixAt(i, M.compose(V(x, H + 0.11, 0), Q1, V(1, 1, 0.45))); }
    for (const i of [im, tp]) { i.castShadow = i.receiveShadow = true; q.add(i); } for (const y of [0.32, 0.72]) at(box(L, 0.09, 0.05, m, q), 0, y * H / 0.95, -0.05); return q;
  }
  const leafMat = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true });
  function bush(x, z, s = 1, color = '#4caf50') { const q = group(scene, x, 0, z), A = leafMat(color), B = leafMat(shade(color, 0.06)); q.scale.setScalar(s); for (const [a, b, c, r, k] of [[0, 0.42, 0, 0.62, 0], [0.55, 0.34, 0.1, 0.46, 1], [-0.52, 0.32, 0.08, 0.44, 0], [0.1, 0.72, -0.05, 0.4, 1]]) { const m = new T.Mesh(new T.IcosahedronGeometry(r, 0), k ? B : A); m.position.set(a, b, c); m.rotation.set(a * 3, b * 5, c); m.castShadow = m.receiveShadow = true; q.add(m); } return q; }
  // many small things on the ground in one go: grass tufts ('grass') or flowers ('flowers') inside a rectangle
  function scatter(kind, x0, x1, z0, z1, n, o = {}) {
    let sd = o.seed ?? 5; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
    const add = (geo, col, f) => { const im = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true }), n); sd = o.seed ?? 5; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), k = 0.7 + r() * 0.7, y = r() * 6.28; f(im, i, x, z, k, y); im.setColorAt(i, new T.Color(Array.isArray(col) ? col[i % col.length] : col)); } im.receiveShadow = true; scene.add(im); return im; };
    if (kind === 'grass') add(new T.ConeGeometry(0.12, 0.34, 4), o.color ?? ['#5fbf52', '#7ad06a', '#4fae49'], (im, i, x, z, k, y) => im.setMatrixAt(i, M.compose(V(x, 0.12 * k, z), Q.setFromEuler(E.set(0.2, y, 0.15)), V(k, k, k * 0.6))));
    else { add(new T.BoxGeometry(0.05, 0.3, 0.05), '#4fae49', (im, i, x, z, k) => im.setMatrixAt(i, M.compose(V(x, 0.15 * k, z), Q.identity(), V(k, k, k)))); add(new T.BoxGeometry(0.2, 0.12, 0.2), o.color ?? ['#ff5d73', '#ffd34d', '#ffffff', '#ff8fb1', '#b388ff'], (im, i, x, z, k, y) => im.setMatrixAt(i, M.compose(V(x, 0.34 * k, z), Q.setFromEuler(E.set(0, y, 0)), V(k, k, k)))); }
  }
  function bench(x, z, yaw = 0) { const q = group(scene, x, 0, z); q.rotation.y = yaw; for (const y of [0.55]) for (const d of [-0.2, 0, 0.2]) at(box(2.0, 0.08, 0.17, '#b0733f', q), 0, y, d); for (const y of [0.85, 1.05]) at(box(2.0, 0.15, 0.07, '#b0733f', q), 0, y, -0.32); for (const s of [-1, 1]) { at(box(0.1, 0.55, 0.5, '#4a4e5c', q), s * 0.85, 0.27, 0); at(box(0.1, 0.65, 0.08, '#4a4e5c', q), s * 0.85, 0.85, -0.36); } return q; }

  // ---- effects: call them inside a shot; they are cleared before every frame. Times are absolute seconds.
  const pool = {}; let used = {};
  const take = (key, make) => { const P = (pool[key] ??= []), i = (used[key] = (used[key] ?? 0) + 1) - 1; if (i >= P.length) { const m = make(); m.castShadow = false; m.receiveShadow = false; scene.add(m); P.push(m); } P[i].visible = true; return P[i]; };
  const basic = (c, o = {}) => new T.MeshBasicMaterial({ color: c, ...o }), unit = new T.BoxGeometry(1, 1, 1), hash = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const cubes = (key, mats) => take(key, () => new T.Mesh(unit, mats));
  const lit = {}; const litMat = (c) => (lit[c] ??= new T.MeshStandardMaterial({ color: c, roughness: 0.9, emissive: c, emissiveIntensity: 0.25 }));
  // a puff of dust (a landing, a skid, a sudden start)
  function dust(t, t0, [x, y, z], o = {}) { const k = (t - t0) / (o.life ?? 0.55); if (k < 0 || k > 1) return; const n = o.n ?? 9, s = o.s ?? 0.3; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + hash(i, 1), r = (0.25 + hash(i, 2)) * (o.r ?? 1.1) * (1 - (1 - k) ** 2), m = cubes('dust' + (o.color ?? ''), litMat(o.color ?? '#e9dcc3')); m.position.set(x + Math.cos(a) * r, y + 0.1 + k * (0.3 + hash(i, 3) * 0.6), z + Math.sin(a) * r); m.rotation.set(a, k * 3 + i, 0); m.scale.setScalar(s * (0.5 + hash(i, 4)) * (1 - k)); } }
  // footsteps of a running person: small puffs behind the feet, in time with run(phase)
  function steps(p, t, rate = 13, o = {}) { const c = p.root.getWorldPosition(V()), f = V(0, 0, 1).transformDirection(p.root.matrixWorld); const per = Math.PI / rate, i0 = Math.floor(t / per); for (let j = 0; j < 3; j++) { const t0 = (i0 - j) * per, back = (t - t0) * (o.speed ?? 5); dust(t, t0, [c.x - f.x * (back + 0.3), c.y, c.z - f.z * (back + 0.3)], { n: 4, s: 0.2, r: 0.45, life: 0.42, color: o.color, ...o }); } }
  const CONF = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ff9f1c', '#ffffff'].map((c) => basic(c));
  function confetti(t, [x, y, z], o = {}) { const n = o.n ?? 70, w = o.w ?? 7, h = o.h ?? 6.5; for (let i = 0; i < n; i++) { const q = (t * (0.45 + hash(i, 1) * 0.35) + hash(i, 2)) % 1, m = cubes('conf' + (i % 6), CONF[i % 6]); m.position.set(x + (hash(i, 3) - 0.5) * w + Math.sin(t * 3 + i) * 0.3, y + h * (1 - q), z + (hash(i, 4) - 0.5) * (o.d ?? 4)); m.rotation.set(t * 5 + i, t * 3, i); m.scale.set(0.2, 0.02, 0.12); } }
  // a streak behind something fast, from a to b
  const streakMat = basic('#ffffff', { transparent: true, opacity: 0.55, depthWrite: false }), up = V(0, 1, 0);
  function streak(a, b, r = 0.08) { const A = V(...a), d = V(...b).sub(A), L = d.length(); if (L < 0.05) return; const m = take('streak', () => new T.Mesh(new T.CylinderGeometry(1, 0.12, 1, 10, 1, true), streakMat)); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(up, d.normalize()); m.scale.set(r, L, r); }
  // smoke or steam rising from a point (steam: color '#ffffff')
  function smoke(t, [x, y, z], o = {}) { const n = o.n ?? 10, mat = (lit['smoke' + (o.color ?? '')] ??= new T.MeshStandardMaterial({ color: o.color ?? '#9aa0aa', transparent: true, opacity: o.opacity ?? 0.5, depthWrite: false, roughness: 1, emissive: o.color ?? '#9aa0aa', emissiveIntensity: 0.3 })); for (let i = 0; i < n; i++) { const q = (t * (o.speed ?? 0.5) + i / n) % 1, m = cubes('smoke' + (o.color ?? ''), mat); m.position.set(x + Math.sin(i * 2.4 + t * 1.3) * 0.12 * (1 + q * 2), y + q * (o.h ?? 1.4), z + Math.cos(i * 1.7 + t) * 0.1 * (1 + q * 2)); m.rotation.set(i + t, i * 2 + t * 0.7, 0); m.scale.setScalar((o.s ?? 0.16) * (0.5 + q) * Math.sin(Math.PI * Math.min(1, q * 1.05 + 0.05))); } }
  function splash(t, t0, [x, y, z], o = {}) { const k = t - t0; if (k < 0 || k > 1.1) return; for (let i = 0; i < (o.n ?? 26); i++) { const a = hash(i, 5) * 6.28, v = 1 + hash(i, 6) * 2.4, h = y + (4 + hash(i, 7) * 4.5) * k - 9.8 * k * k; if (h < y - 0.1) continue; const c = i % 2 ? o.color2 ?? '#bfe8ff' : o.color ?? '#6cc5ff', m = cubes('drop' + c, litMat(c)); m.position.set(x + Math.cos(a) * v * k, h, z + Math.sin(a) * v * k); m.scale.setScalar(0.16 * (1 - k * 0.6)); m.rotation.set(i, t * 4, 0); } }

  // fireworks(t, shots): every rocket in the air at t, with a climb, a ball of sparks with short tails, and a fade. A shot is
  // { t0: when it bursts, at: [x, y, z], r: 4, color, color2, kind: 'ball' | 'ring' | 'willow', s: size of the sparks }.
  // It gives back how bright the sky is right now, so a burst can light the town:  const f = kit.fireworks(t, SHOW); kit.flash(f.k, f.color);
  // fireworkShow({ from, to, every, x: [a, b], y: [a, b], z: [a, b] }) makes a list of shots (the same one every time).
  const SPARKS = 6000, FW = ['#ff5470', '#ffd23f', '#4be39a', '#58c8ff', '#ff8fe0', '#ffa03c', '#b18cff'], fwC = {}, fwCol = (c) => (fwC[c] ??= new T.Color(c)), spM = new T.Matrix4(), spC = new T.Color(); let sparks = null, ns = 0;
  const spark = (x, y, z, s, c, k) => { if (ns >= SPARKS || s <= 0 || k <= 0.01) return; sparks.setMatrixAt(ns, spM.makeScale(s, s, s).setPosition(x, y, z)); sparks.setColorAt(ns++, spC.copy(c).multiplyScalar(k)); };
  function fireworkShow(o = {}) { const { from = 0, to = 4, every = 0.35, x = [-14, 14], y = [13, 21], z = [-46, -40], seed = 1, colors = FW } = o, out = [], pickR = (r, i, k) => r[0] + (r[1] - r[0]) * hash(i + seed * 17, k); for (let i = 0, q = from; q < to; i++, q += every * (0.6 + 0.8 * hash(i, seed + 3))) out.push({ t0: q, at: [pickR(x, i, 11), pickR(y, i, 12), pickR(z, i, 13)], r: (o.r ?? 4) * (0.75 + 0.5 * hash(i, seed + 4)), color: colors[Math.floor(hash(i, seed + 5) * colors.length)], color2: hash(i, seed + 6) > 0.55 ? '#ffffff' : colors[Math.floor(hash(i, seed + 7) * colors.length)], kind: ['ball', 'ball', 'willow', 'ring', 'ball'][Math.floor(hash(i, seed + 8) * 5)], s: o.s ?? 1, seed: i + seed * 31 }); return out; }
  function fireworks(t, shots) {
    if (!sparks) { sparks = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), SPARKS); sparks.frustumCulled = false; sparks.renderOrder = 3; scene.add(sparks); }
    let k = 0; const col = new T.Color(0, 0, 0), W1 = fwCol('#ffffff'), G1 = fwCol('#ffdf9a');
    shots.forEach((f, i) => {
      const a = t - f.t0, rise = f.rise ?? 0.9, will = f.kind === 'willow', life = f.life ?? (will ? 2.5 : 1.8), r = f.r ?? 4, [x, y, z] = f.at, sd = f.seed ?? i, s0 = 0.17 * Math.sqrt(r / 4) * (f.s ?? 1); if (a < -rise || a > life) return;
      const c1 = fwCol(will ? '#ffc861' : f.color ?? FW[sd % 7]), c2 = fwCol(f.color2 ?? f.color ?? FW[(sd + 3) % 7]);
      if (a < 0) { for (let j = 0; j < 9; j++) { const v = 1 + a / rise - j * 0.02; if (v < 0) break; spark(x + Math.sin(v * 21 + sd) * 0.14 * (1 - v), y - (f.climb ?? 15) * (1 - v) ** 2, z, s0 * (1 - j / 10), G1, 1.8 * (1 - j / 9)); } return; }
      const fl = Math.exp(-a * 5) * Math.min(1.4, r / 4); k += fl; col.r += c1.r * fl; col.g += c1.g * fl; col.b += c1.b * fl; if (a < 0.28) spark(x, y, z, r * (0.18 + a * 0.9), c1, 0.75 * (1 - a / 0.28));
      const n = f.n ?? (f.kind === 'ring' ? 40 : 90), R = (q) => r * (1 - Math.exp(-q * (will ? 2 : 3.1))), g = will ? 1.25 : 0.7, tl = 0.4 + sd;
      for (let m = 0; m < n; m++) {
        let dx, dy, dz; if (f.kind === 'ring') { const w = (m / n) * 6.2832; dx = Math.cos(w); dy = Math.sin(w) * Math.cos(tl); dz = Math.sin(w) * Math.sin(tl); } else { dy = 1 - (2 * (m + 0.5)) / n; const q = Math.sqrt(1 - dy * dy), w = m * 2.399963 + sd; dx = Math.cos(w) * q; dz = Math.sin(w) * q; }
        const inner = !will && f.kind !== 'ring' && m % 3 === 0, sp = (inner ? 0.55 : 1) * (0.88 + 0.24 * hash(m, sd + 1)), c = inner ? c2 : c1, fade = (1 - a / life) ** 1.25 * (a > life * 0.4 ? 0.55 + 0.45 * Math.sin(t * 43 + m * 7) : 1);
        for (let j = 0; j < (will ? 6 : 4); j++) { const q = a - j * 0.045; if (q < 0) break; const d = R(q) * sp; spark(x + dx * d, y + dy * d - g * q * q, z + dz * d, s0 * (1 - j * 0.15), a < 0.1 && !j ? W1 : c, (j ? 0.95 : 2.1) * fade * (1 - j * 0.15)); }
      }
    });
    sparks.count = ns; sparks.visible = ns > 0; sparks.instanceMatrix.needsUpdate = true; if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
    return { k: Math.min(1.6, k), color: k > 0 ? col.multiplyScalar(1 / k) : W1.clone() };
  }
  // flash(k, color): for this frame only, the light is stronger and tinted (a firework, lightning)
  let lit0 = null; function flash(k, color = '#ffffff') { if (!(k > 0)) return; lit0 ??= { h: hemi.intensity, s: sun.intensity, hc: hemi.color.clone(), sc: sun.color.clone() }; const c = new T.Color(color); hemi.intensity = lit0.h * (1 + 0.5 * k); sun.intensity = lit0.s * (1 + 0.7 * k); hemi.color.copy(lit0.hc).lerp(c, Math.min(0.5, k * 0.45)); sun.color.copy(lit0.sc).lerp(c, Math.min(0.6, k * 0.5)); }

  // bubble(who, what, t0): a thought bubble (or a board) that pops up over a head and always faces the camera.
  // what: a short text, or { board: 'text' } for a dark number board (o.color is its frame). o: s size, left, up, t1
  const popK = (dt) => { if (dt <= 0) return 0; if (dt >= 0.22) return 1; const v = dt / 0.22 - 1, c1 = 1.70158; return 1 + (c1 + 1) * v ** 3 + c1 * v * v; }, bubTex = {}, wants = [];
  function bubbleTex(what, left, o) {
    const board = typeof what === 'object', text = board ? what.board : what, key = JSON.stringify([what, left, o.color, o.fg]);
    return (bubTex[key] ??= canvasTex(640, 520, (x) => {
      const fit = (px, max) => { x.font = `800 ${px}px Poppins, "Segoe UI", Arial, sans-serif`; const w = x.measureText(text).width; if (w > max) { px = (px * max) / w; x.font = `800 ${px}px Poppins, "Segoe UI", Arial, sans-serif`; } }; x.textAlign = 'center'; x.textBaseline = 'middle';
      if (board) { x.beginPath(); x.roundRect(30, 70, 580, 330, 54); x.fillStyle = '#14161c'; x.fill(); x.lineWidth = 22; x.strokeStyle = o.color ?? '#ffd23f'; x.stroke(); x.fillStyle = o.fg ?? '#ffffff'; fit(210, 500); x.fillText(text, 320, 246); return; }
      const bumps = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; bumps.push([320 + Math.cos(a) * 212, 212 + Math.sin(a) * 112, 78 + 12 * Math.sin(i * 2.3)]); } const tail = left ? [[452, 408, 34], [516, 474, 22]] : [[188, 408, 34], [124, 474, 22]];
      const shapes = (fn) => { x.beginPath(); x.ellipse(320, 212, 244, 142, 0, 0, 7); fn(); for (const [bx, by, r] of bumps) { x.beginPath(); x.arc(bx, by, r, 0, 7); fn(); } }; x.strokeStyle = '#1d2433'; x.lineWidth = 24; shapes(() => x.stroke()); x.fillStyle = '#ffffff'; shapes(() => x.fill()); for (const [tx, ty, r] of tail) { x.beginPath(); x.arc(tx, ty, r, 0, 7); x.lineWidth = 14; x.stroke(); x.fill(); }
      x.fillStyle = o.fg ?? '#1d2433'; fit(text.length <= 2 ? 240 : 170, 410); x.fillText(text, 320, 222);
    }));
  }
  const bubGeo = new T.PlaneGeometry(1.7, 1.38), bubMats = {};
  function bubble(who, what, t0, o = {}) { wants.push({ who, what, t0, o }); }
  function placeBubbles(t) {
    if (!wants.length) return; camera.updateMatrixWorld(); const R = V(1, 0, 0).applyQuaternion(camera.quaternion), U = V(0, 1, 0).applyQuaternion(camera.quaternion);
    for (const { who, what, t0, o } of wants) { const dt = t - t0; if (dt < 0 || (o.t1 && t > o.t1)) continue; const left = !!o.left, tex = bubbleTex(what, left, o), s = o.s ?? 1, m = take('bub' + tex.id, () => { const q = new T.Mesh(bubGeo, (bubMats[tex.id] ??= new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: o.front !== false ? false : true, fog: false }))); q.renderOrder = 20; return q; });
      let base; if (Array.isArray(who)) base = V(...who); else { const h = kit.headOf(who); base = h.c.clone().add(V(0, h.w * 0.62, 0)); }
      const flat = typeof what === 'object'; m.position.copy(base).addScaledVector(R, (flat ? 0 : left ? -0.74 : 0.74) * s).addScaledVector(U, (o.up ?? (flat ? 0.75 : 0.86)) * s); m.scale.setScalar(Math.max(0.001, s * popK(dt))); m.quaternion.copy(camera.quaternion); }
    wants.length = 0;
  }
  // stage('bazaar', () => { ...build it... }) keeps one place in its own group, so a story can have several places at the
  // same spot; show('bazaar') in a shot shows that one and hides the others. Build people outside, they walk between places.
  const stages = {};
  function stage(name, fn) { const had = new Set(scene.children), out = fn(); const g = new T.Group(); g.name = name; for (const c of [...scene.children]) if (!had.has(c)) g.add(c); scene.add(g); g.visible = false; stages[name] = g; return out; }
  function show(name) { if (!stages[name]) throw new Error(`show('${name}'): no stage with that name (have: ${Object.keys(stages).join(', ')})`); for (const [k, g] of Object.entries(stages)) g.visible = k === name; }
  // called by the runtime around every frame
  function begin() { for (const P of Object.values(pool)) for (const m of P) m.visible = false; used = {}; wants.length = 0; ns = 0; if (sparks) sparks.visible = false; if (lit0) { hemi.intensity = lit0.h; sun.intensity = lit0.s; hemi.color.copy(lit0.hc); sun.color.copy(lit0.sc); lit0 = null; } }
  function end(t) { placeBubbles(t); clouds.rotation.y = t * 0.0035; dome.position.copy(camera.position); kit.blinkAll?.(t); }
  return Object.assign(kit, { sky, sign, textTex, road, house, btree: tree, lamp, building, pane, fence, bush, scatter, bench, winMat, lampMat, glowMat, leafMat, stars, moon, halo, clouds, dust, steps, confetti, streak, smoke, splash, fireworks, fireworkShow, flash, bubble, stage, show, stages, begin, end });
}
