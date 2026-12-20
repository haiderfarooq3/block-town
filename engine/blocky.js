// block-town kit: blocky avatars with painted faces, a low-poly town, day / dawn / storm / night skies, signs.
// Everything is built from boxes and simple solids in code. addBlocky(kit) adds these helpers to the metaphor-reel kit.
export function addBlocky(kit) {
  const { T, scene, mesh, box, cyl, group, at } = kit;
  const hemi = scene.children.find((c) => c.isHemisphereLight);

  // ---- materials that change with the time of day
  const glowMats = [];
  const glowMat = (color, emissive, k = 1) => { const m = new T.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.3, roughness: 0.5 }); m.userData.k = k; glowMats.push(m); return m; };
  const winMat = glowMat('#ffe3a0', '#ffb84d', 1);
  const lampMat = glowMat('#fff3c4', '#ffd36b', 1.6);
  const flat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: o.rough ?? 0.85, metalness: 0, flatShading: !!o.flat });

  // ---- skies
  const skyTex = (stops) => { const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); for (const [p, col] of stops) g.addColorStop(p, col); x.fillStyle = g; x.fillRect(0, 0, 4, 512); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const SKIES = {
    day: { tex: skyTex([[0, '#2f86e0'], [0.55, '#8cc6f4'], [1, '#e6f3fb']]), hemi: 1.15, sun: 2.7, sunC: 0xfff1da, hs: 0xdcecff, hg: 0xa79a7c, exp: 1.12, glow: 0.12 },
    dawn: { tex: skyTex([[0, '#3d58b8'], [0.45, '#f08a6c'], [0.8, '#ffc98f'], [1, '#ffe7b8']]), hemi: 0.95, sun: 2.3, sunC: 0xffc390, hs: 0xffd0b0, hg: 0x8a7468, exp: 1.12, glow: 0.45 },
    storm: { tex: skyTex([[0, '#4a5466'], [0.6, '#7d8899'], [1, '#aab3bf']]), hemi: 1.0, sun: 1.6, sunC: 0xdfe6f0, hs: 0xc8d2e0, hg: 0x7d7a70, exp: 1.15, glow: 0.25 },
    night: { tex: skyTex([[0, '#060a22'], [0.55, '#16204e'], [1, '#2b3872']]), hemi: 0.78, sun: 1.0, sunC: 0x9fb4ff, hs: 0x7f8fd0, hg: 0x2c2c44, exp: 1.3, glow: 1.6 }
  };
  // stars and a moon (night only)
  const starGeo = new T.BufferGeometry(), sp = []; let seed = 11; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 700; i++) { const a = rnd() * Math.PI * 2, e = 0.08 + rnd() * 1.3, r = 380; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  starGeo.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
  const stars = new T.Points(starGeo, new T.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false })); scene.add(stars);
  const moon = new T.Mesh(new T.SphereGeometry(20, 32, 20), new T.MeshBasicMaterial({ color: 0xfff4d6 })); moon.position.set(0, 62, -260); scene.add(moon);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,244,214,0.55)'); g.addColorStop(0.35, 'rgba(255,236,190,0.18)'); g.addColorStop(1, 'rgba(255,236,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, depthWrite: false })); halo.scale.set(150, 150, 1); halo.position.copy(moon.position); scene.add(halo);
  let skyNow = null;
  function sky(name) {
    if (skyNow === name) return; skyNow = name; const s = SKIES[name];
    scene.background = s.tex; kit.renderer.toneMappingExposure = s.exp;
    if (hemi) { hemi.intensity = s.hemi; hemi.color.setHex(s.hs); hemi.groundColor.setHex(s.hg); }
    kit.sun.intensity = s.sun; kit.sun.color.setHex(s.sunC);
    for (const m of glowMats) m.emissiveIntensity = s.glow * m.userData.k;
    stars.visible = moon.visible = halo.visible = name === 'night';
  }

  // ---- text on a canvas (signs, labels)
  function textTex(text, o = {}) {
    const c = document.createElement('canvas'); c.width = o.w ?? 1024; c.height = o.h ?? 256; const x = c.getContext('2d');
    x.fillStyle = o.bg ?? '#ffffff'; x.fillRect(0, 0, c.width, c.height);
    if (o.border) { x.strokeStyle = o.border; x.lineWidth = c.height * 0.08; x.strokeRect(0, 0, c.width, c.height); }
    x.fillStyle = o.fg ?? '#1b1b22'; let px = o.px ?? Math.round(c.height * 0.62); x.font = `800 ${px}px Poppins, Arial, sans-serif`; const mw = x.measureText(text).width; if (mw > c.width * 0.88) { px = Math.floor((px * c.width * 0.88) / mw); x.font = `800 ${px}px Poppins, Arial, sans-serif`; } x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, c.width / 2, c.height * 0.54);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function sign(text, w, h, o = {}, parent = scene) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: textTex(text, o), roughness: 0.7, side: o.double ? T.DoubleSide : T.FrontSide }));
    m.castShadow = false; m.receiveShadow = true; parent.add(m); return m;
  }

  // ---- town pieces
  function road(x0, x1, z0, z1, o = {}) {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    kit.patch(w, d, o.color ?? '#4a4d57', cx, cz, 0.02);
    if (o.walk !== false) { kit.patch(1.6, d, '#cfcfd2', x0 - 0.8, cz, 0.03); kit.patch(1.6, d, '#cfcfd2', x1 + 0.8, cz, 0.03); }
    if (o.dash !== false) for (let z = z0 + 1; z < z1; z += 4) kit.patch(0.22, 2, '#f4d35e', cx, z + 1, 0.035);
  }
  function house(x, z, o = {}) {
    const q = group(scene, x, 0, z); q.rotation.y = o.yaw ?? 0;
    const W = o.w ?? 7, H = o.h ?? 4.6, D = o.d ?? 6;
    at(box(W, H, D, o.wall ?? '#efe2c2', q), 0, H / 2, 0);
    const r = (D / 2 + 0.5) / 0.866, roof = mesh(new T.CylinderGeometry(r, r, W + 0.7, 3, 1, false, Math.PI / 2), o.roof ?? '#c4513d', q);
    roof.rotation.z = Math.PI / 2; roof.scale.set(0.5, 1, 1); roof.position.y = H + 0.5 * r * 0.5;
    const door = at(box(1.3, 2.3, 0.12, o.door ?? '#7a4a2f', q), 0, 1.15, D / 2 + 0.04); door.userData.door = true;
    for (const s of [-1, 1]) { const wn = new T.Mesh(new T.BoxGeometry(1.25, 1.25, 0.1), winMat); wn.position.set(s * W * 0.29, H * 0.58, D / 2 + 0.03); q.add(wn); at(box(1.45, 0.16, 0.18, '#ffffff', q), s * W * 0.29, H * 0.58 - 0.7, D / 2 + 0.06); }
    if (o.chimney !== false) at(box(0.7, 1.6, 0.7, '#9c6b53', q), W * 0.28, H + 1.0, -D * 0.12);
    return q;
  }
  function tree(x, z, s = 1, o = {}) {
    const q = group(scene, x, 0, z); q.scale.setScalar(s);
    at(box(0.45, 2.0, 0.45, o.trunk ?? '#7b5234', q), 0, 1.0, 0);
    const crown = group(q, 0, 2.0, 0);
    const leaf = new T.MeshStandardMaterial({ color: o.leaf ?? '#3fa34d', roughness: 0.85, flatShading: true });
    for (const [a, b, c, r] of [[0, 1.0, 0, 1.35], [0.7, 0.6, 0.2, 0.95], [-0.65, 0.7, -0.2, 0.9], [0.1, 1.8, 0.1, 0.85]]) { const m = new T.Mesh(new T.IcosahedronGeometry(r, 0), leaf); m.position.set(a, b, c); m.castShadow = m.receiveShadow = true; crown.add(m); }
    q.userData.crown = crown; return q;
  }
  function lamp(x, z) { const q = group(scene, x, 0, z); at(cyl(0.09, 4.2, '#3a3d48', q), 0, 2.1, 0); const h = new T.Mesh(new T.BoxGeometry(0.5, 0.35, 0.5), lampMat); h.position.y = 4.3; q.add(h); return q; }
  function building(x, z, o = {}) {
    const q = group(scene, x, 0, z); q.rotation.y = o.yaw ?? 0; const W = o.w ?? 10, H = o.h ?? 6, D = o.d ?? 8;
    at(box(W, H, D, o.wall ?? '#c0533a', q), 0, H / 2, 0);
    if (o.rows) for (let r = 0; r < o.rows; r++) for (let c = 0; c < (o.cols ?? 3); c++) { const wn = new T.Mesh(new T.BoxGeometry(o.ww ?? 1.2, o.wh ?? 1.2, 0.1), winMat); wn.position.set(-W / 2 + (c + 0.5) * (W / (o.cols ?? 3)), (o.y0 ?? 1.8) + r * (o.dy ?? 2.4), D / 2 + 0.03); q.add(wn); }
    if (o.sign) { const sg = sign(o.sign, o.signW ?? W * 0.7, o.signH ?? 1.4, { bg: o.signBg ?? '#ffffff', fg: o.signFg ?? '#c0392b' }, q); sg.position.set(0, o.signY ?? H + 0.85, D / 2 + 0.06); if (!o.signY) at(box(o.signW ?? W * 0.7, 0.3, 0.3, '#5a5a66', q), 0, H + 0.08, D / 2 - 0.1); }
    if (o.roof) at(box(W + 0.6, 0.4, D + 0.6, o.roof, q), 0, H + 0.2, 0);
    return q;
  }

  // ---- a painted face on a canvas, redrawn when the expression changes
  function faceCanvas(skin, o = {}) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    let cur = null;
    function draw(kind) {
      if (kind === cur) return; cur = kind;
      x.fillStyle = skin; x.fillRect(0, 0, 256, 256); x.fillStyle = '#16161c'; x.strokeStyle = '#16161c'; x.lineCap = 'round'; x.lineWidth = 12;
      const eye = (ex, ey) => { if (kind === 'laugh' || kind === 'happy') { x.beginPath(); x.arc(ex, ey + 8, 16, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } else if (kind === 'shock') { x.beginPath(); x.ellipse(ex, ey, 15, 21, 0, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ex + 4, ey - 6, 5, 0, 7); x.fill(); x.fillStyle = '#16161c'; } else { x.beginPath(); x.roundRect(ex - 11, ey - 19, 22, 38, 11); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ex + 3, ey - 8, 4.5, 0, 7); x.fill(); x.fillStyle = '#16161c'; } };
      eye(92, 112); eye(164, 112);
      if (kind === 'determined' || kind === 'angry') { x.lineWidth = 11; x.beginPath(); x.moveTo(70, 74); x.lineTo(110, 86); x.moveTo(186, 74); x.lineTo(146, 86); x.stroke(); }
      if (kind === 'sad') { x.lineWidth = 9; x.beginPath(); x.moveTo(72, 84); x.lineTo(108, 74); x.moveTo(184, 84); x.lineTo(148, 74); x.stroke(); }
      x.lineWidth = 11;
      if (kind === 'laugh') { x.beginPath(); x.moveTo(84, 160); x.quadraticCurveTo(128, 236, 172, 160); x.closePath(); x.fill(); x.fillStyle = '#e65a6a'; x.beginPath(); x.ellipse(128, 194, 20, 10, 0, 0, 7); x.fill(); }
      else if (kind === 'shock' || kind === 'curious') { x.beginPath(); x.ellipse(128, 178, kind === 'shock' ? 18 : 12, kind === 'shock' ? 24 : 14, 0, 0, 7); x.fill(); }
      else if (kind === 'sad') { x.beginPath(); x.arc(128, 196, 30, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
      else if (kind === 'determined' || kind === 'flat') { x.beginPath(); x.moveTo(104, 172); x.lineTo(152, 168); x.stroke(); }
      else { x.beginPath(); x.arc(128, 150, 40, Math.PI * 0.18, Math.PI * 0.82); x.stroke(); }
      if (o.glasses) { x.lineWidth = 7; x.strokeStyle = '#3a2a1a'; for (const ex of [92, 164]) { x.beginPath(); x.arc(ex, 112, 30, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(122, 110); x.lineTo(134, 110); x.stroke(); }
      if (o.cheeks) { x.fillStyle = 'rgba(240,110,110,0.35)'; x.beginPath(); x.arc(60, 160, 18, 0, 7); x.arc(196, 160, 18, 0, 7); x.fill(); }
      tex.needsUpdate = true;
    }
    draw(o.face ?? 'smile'); return { tex, draw };
  }

  // ---- a blocky person, about 2.1 units tall, feet at y = 0, facing +z.
  // Joints: body (pivot at the belly, for flying and falling), spine, head, arms and legs (swing forward, spread sideways).
  function person(o = {}) {
    const skin = o.skin ?? '#f2c393', shirt = o.shirt ?? '#2f6fed', pants = o.pants ?? '#2b3a67';
    const root = group(scene), body = group(root, 0, 1.0, 0), hips = group(body, 0, -0.2, 0), spine = group(hips);
    at(box(0.82, 0.82, 0.42, shirt, spine), 0, 0.41, 0);
    if (o.tie) at(box(0.14, 0.5, 0.04, o.tie, spine), 0, 0.5, 0.23);
    if (o.backpack) at(box(0.6, 0.62, 0.26, o.backpack, spine), 0, 0.45, -0.34);
    if (o.belt) at(box(0.84, 0.1, 0.44, o.belt, spine), 0, 0.05, 0);
    const headG = group(spine, 0, 0.84, 0), face = faceCanvas(skin, o);
    const sm = flat(skin), fm = new T.MeshStandardMaterial({ map: face.tex, roughness: 0.8 });
    const head = new T.Mesh(new T.BoxGeometry(0.56, 0.52, 0.52), [sm, sm, sm, sm, fm, sm]); head.position.y = 0.27; head.castShadow = head.receiveShadow = true; headG.add(head);
    const hair = o.hair, hc = o.hairColor ?? '#4a3326';
    if (hair === 'short' || hair === 'long' || hair === 'bun') { at(box(0.6, 0.14, 0.56, hc, headG), 0, 0.56, -0.01); at(box(0.6, 0.38, 0.12, hc, headG), 0, 0.36, -0.25); for (const s of [-1, 1]) at(box(0.08, 0.2, 0.5, hc, headG), s * 0.3, 0.44, -0.02); }
    if (hair === 'long') at(box(0.62, 0.62, 0.14, hc, headG), 0, 0.12, -0.26);
    if (hair === 'bun') at(box(0.28, 0.24, 0.28, hc, headG), 0, 0.72, -0.12);
    if (o.cap) { at(box(0.62, 0.2, 0.58, o.cap, headG), 0, 0.6, -0.01); at(box(0.58, 0.05, 0.32, o.cap, headG), 0, 0.52, 0.4); }
    const limb = (side, isArm) => {
      const a = group(isArm ? spine : hips, side * (isArm ? 0.61 : 0.2), isArm ? 0.74 : 0, 0);
      at(box(isArm ? 0.38 : 0.4, isArm ? 0.82 : 0.66, isArm ? 0.38 : 0.42, isArm ? (o.sleeve ?? shirt) : pants, a), 0, isArm ? -0.33 : -0.33, 0);
      if (isArm) at(box(0.34, 0.16, 0.34, skin, a), 0, -0.78, 0); else at(box(0.44, 0.22, 0.6, o.shoes ?? '#2b2b33', a), 0, -0.69, 0.07);
      return a;
    };
    const armL = limb(-1, true), armR = limb(1, true), legL = limb(-1, false), legR = limb(1, false);
    const hand = group(armR, 0, -0.85, 0), handL = group(armL, 0, -0.85, 0);
    const api = {
      root, body, hips, spine, headG, armL, armR, legL, legR, hand, handL, face,
      show(v = true) { root.visible = v; return api; },
      place(x, z, yaw = 0, y = 0) { root.visible = true; root.position.set(x, y, z); root.rotation.set(0, yaw, 0); body.rotation.set(0, 0, 0); body.position.set(0, 1.0, 0); return api; },
      // swing > 0 moves a limb forward; spread > 0 lifts it out to the side
      pose(p = {}) {
        const lim = (L, v, side) => { L.rotation.set(-(v?.[0] ?? 0), 0, side * (v?.[1] ?? 0)); };
        lim(armL, p.armL, -1); lim(armR, p.armR, 1); lim(legL, p.legL, -1); lim(legR, p.legR, 1);
        spine.rotation.set(p.lean ?? 0, p.twist ?? 0, 0); headG.rotation.set(p.nod ?? 0, p.look ?? 0, 0); hips.position.y = -0.2 - (p.drop ?? 0);
        if (p.face) face.draw(p.face);
        return api;
      },
      stand(t = 0, face) { return api.pose({ armL: [0.04, 0.06 + 0.02 * Math.sin(t * 1.7)], armR: [0.04, 0.06], legL: [0, 0.03], legR: [0, 0.03], face }); },
      run(ph, face = 'determined', k = 1) { const s = Math.sin(ph); api.pose({ legL: [s * 0.85 * k, 0], legR: [-s * 0.85 * k, 0], armL: [-s * 0.95 * k, 0.08], armR: [s * 0.95 * k, 0.08], lean: 0.2 * k, nod: -0.12 * k, face }); body.position.y = 1.0 + Math.abs(Math.cos(ph)) * 0.12 * k; return api; },
      walk(ph, face) { const s = Math.sin(ph); api.pose({ legL: [s * 0.45, 0], legR: [-s * 0.45, 0], armL: [-s * 0.4, 0.05], armR: [s * 0.4, 0.05], face }); body.position.y = 1.0 + Math.abs(Math.cos(ph)) * 0.05; return api; },
      // fly: the body tips forward until it is flat, arms reach ahead, legs trail and flutter
      fly(t, face = 'happy', o2 = {}) { body.rotation.x = o2.tilt ?? 1.32; const f = Math.sin(t * 9) * 0.08; api.pose({ armL: o2.armL ?? [2.9, 0.12], armR: o2.armR ?? [2.95, -0.05], legL: [f, 0.05], legR: [-f, 0.05], nod: -0.9, face }); body.position.y = 1.0; return api; },
      tumble(t, face = 'shock', spin = 1) { body.rotation.set(t * 5.5 * spin, t * 2.1, t * 3.3 * spin); api.pose({ armL: [2.4 + Math.sin(t * 13) * 0.6, 0.6], armR: [2.4 + Math.cos(t * 12) * 0.6, 0.6], legL: [0.6 + Math.sin(t * 11) * 0.5, 0.3], legR: [-0.4 + Math.cos(t * 10) * 0.5, 0.3], face }); return api; },
      cheer(t, face = 'laugh') { api.pose({ armL: [0.3, 2.7 + 0.15 * Math.sin(t * 9)], armR: [0.3, 2.7 + 0.15 * Math.cos(t * 9)], legL: [0, 0.08], legR: [0, 0.08], face }); body.position.y = 1.0 + Math.abs(Math.sin(t * 7)) * 0.25; return api; },
      laugh(t, face = 'laugh') { api.pose({ armL: [0.9, 0.2], armR: [1.4 + 0.15 * Math.sin(t * 14), 0.1], legL: [0, 0.04], legR: [0, 0.04], lean: -0.15 + 0.1 * Math.sin(t * 14), nod: -0.25 + 0.12 * Math.sin(t * 14), face }); return api; },
      point(t, face = 'laugh') { api.pose({ armL: [0.4, 0.25], armR: [1.55, 0.05], legL: [0, 0.04], legR: [0, 0.04], lean: -0.1 + 0.08 * Math.sin(t * 15), nod: -0.2 + 0.1 * Math.sin(t * 15), face }); return api; },
      lie(t, face = 'shock') { body.rotation.set(-1.45, 0, 0); body.position.y = 0.3; api.pose({ armL: [0.3, 1.1 + 0.1 * Math.sin(t * 4)], armR: [0.3, 1.0], legL: [0.1, 0.25], legR: [-0.1, 0.25], nod: 0.2, face }); return api; },
      sit(t, face = 'shock') { body.position.y = 0.55; api.pose({ armL: [0.5, 1.3 + 0.2 * Math.sin(t * 8)], armR: [0.5, 1.4 + 0.2 * Math.cos(t * 8)], legL: [1.5, 0.12], legR: [1.5, 0.12], face }); return api; },
      stretch(t, face = 'determined') { api.pose({ armL: [0.15, 2.9 + 0.1 * Math.sin(t * 3)], armR: [0.15, 2.9 + 0.1 * Math.sin(t * 3)], legL: [0, 0.1], legR: [0, 0.1], lean: -0.06, face }); return api; }
    };
    if (o.hidden) root.visible = false;
    return api;
  }

  // ---- a blocky dog, facing +z
  function dog(o = {}) {
    const root = group(scene), body = group(root, 0, 0.55, 0), c = o.color ?? '#c98a4b';
    at(box(0.46, 0.42, 0.9, c, body), 0, 0, 0); const head = group(body, 0, 0.28, 0.52); at(box(0.44, 0.4, 0.4, c, head), 0, 0, 0); at(box(0.22, 0.16, 0.18, '#f1d2a8', head), 0, -0.08, 0.26);
    at(box(0.1, 0.08, 0.04, '#1a1a1a', head), 0, -0.03, 0.36); for (const s of [-1, 1]) { at(box(0.07, 0.09, 0.03, '#1a1a1a', head), s * 0.11, 0.07, 0.21); at(box(0.1, 0.22, 0.12, o.ear ?? '#7a4a28', head), s * 0.25, 0.08, -0.02); }
    const legs = []; for (const [x, z] of [[-0.15, 0.3], [0.15, 0.3], [-0.15, -0.3], [0.15, -0.3]]) { const l = group(body, x, -0.18, z); at(box(0.13, 0.4, 0.13, c, l), 0, -0.18, 0); legs.push(l); }
    const tail = group(body, 0, 0.12, -0.45); at(box(0.08, 0.08, 0.36, c, tail), 0, 0.05, -0.16);
    return { root, body, head, legs, tail, place(x, z, yaw = 0, y = 0) { root.visible = true; root.position.set(x, y, z); root.rotation.set(0, yaw, 0); return this; },
      paddle(t) { legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 16 + i * 1.6) * 0.7)); tail.rotation.y = Math.sin(t * 14) * 0.6; head.rotation.x = Math.sin(t * 5) * 0.1; return this; } };
  }

  return Object.assign(kit, { sky, sign, textTex, road, house, btree: tree, lamp, building, blocky: person, dog, winMat, lampMat, glowMat, stars, moon, halo });
}
