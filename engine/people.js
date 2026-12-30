// block-town people: blocky toy figures with painted faces, chunky hair and real clothes, plus a dog.
// kit.blocky({...}) makes a person about 2.1 units tall, feet at y = 0, facing +z. Everything is drawn or built in code.
export function addPeople(kit) {
  const { T, scene, mesh, box, rbox, cyl, group, at, canvasTex, shade } = kit;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  kit.people = [];

  // ---- faces: painted once per skin and expression, then shared. draw(kind) swaps the picture.
  // smile happy laugh proud sad worried cry shock scared curious determined angry grit flat sly sleepy
  const INK = '#17171d', cache = new Map(), FACE = 512;
  const OPEN = new Set(['smile', 'sad', 'worried', 'cry', 'curious', 'determined', 'angry', 'grit', 'flat', 'sly']);
  function paint(x, kind, skin, o, blink) {
    x.save(); x.scale(FACE / 256, FACE / 256); x.fillStyle = skin; x.fillRect(0, 0, 256, 256);
    x.lineCap = x.lineJoin = 'round'; const hair = o.brow ?? shade(o.hairColor ?? '#3a2a20', -0.06), L = 84, R = 172, EY = 112;
    const line = (w, c, ...p) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
    const arc = (w, c, cx, cy, r, a, b) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, a * Math.PI, b * Math.PI); x.stroke(); };
    const dot = (cx, cy, rx, ry, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); };
    if (o.cheeks || kind === 'laugh' || kind === 'proud' || kind === 'happy') for (const s of [-1, 1]) dot(128 + s * 80, 160, 20, 14, o.cheeks ? 'rgba(236,96,96,0.42)' : 'rgba(236,96,96,0.20)');
    // eyes
    const open = (cx, k = 1) => { dot(cx, EY, 17 * k, 25 * k, INK); dot(cx + 5, EY - 10 * k, 7 * k, 8 * k, '#ffffff'); dot(cx - 6, EY + 10 * k, 3.2, 3.4, 'rgba(255,255,255,0.75)'); if (o.lashes) line(6, INK, cx + (cx < 128 ? -14 : 14), EY - 20, cx + (cx < 128 ? -27 : 27), EY - 30); };
    const lid = (cx, y, slope = 0) => { x.fillStyle = skin; x.beginPath(); x.moveTo(cx - 26, EY - 34); x.lineTo(cx + 26, EY - 34); x.lineTo(cx + 26, y + slope); x.lineTo(cx - 26, y - slope); x.closePath(); x.fill(); line(9, INK, cx - 21, y - slope * 0.8, cx + 21, y + slope * 0.8); };
    if (blink) for (const cx of [L, R]) line(11, INK, cx - 18, EY + 5, cx, EY + 9, cx + 18, EY + 5);
    else if (kind === 'happy' || kind === 'laugh') for (const cx of [L, R]) arc(13, INK, cx, EY + 14, 21, 1.12, 1.88);
    else if (kind === 'proud' || kind === 'sleepy') for (const cx of [L, R]) arc(12, INK, cx, EY - 6, 20, 0.14, 0.86);
    else if (kind === 'shock' || kind === 'scared') for (const cx of [L, R]) { dot(cx, EY, 34, 36, INK); dot(cx, EY, 27, 29, '#ffffff'); dot(cx, EY + 1, 11, 12, INK); dot(cx + 4, EY - 4, 3.6, 3.6, '#ffffff'); }
    else { open(L); open(R); if (kind === 'sly') { lid(L, EY - 4, 0); lid(R, EY - 4, 0); } if (kind === 'angry' || kind === 'grit') { lid(L, EY - 14, 9); lid(R, EY - 14, -9); } if (kind === 'determined') { lid(L, EY - 17, 6); lid(R, EY - 17, -6); } }
    if (kind === 'cry') for (const cx of [L, R]) { x.fillStyle = '#6cc5ff'; x.beginPath(); x.moveTo(cx - 9, EY + 26); x.quadraticCurveTo(cx - 15, EY + 74, cx, EY + 78); x.quadraticCurveTo(cx + 15, EY + 74, cx + 9, EY + 26); x.fill(); }
    // brows: how high they sit and how they tilt say most of the feeling
    const B = { smile: [0, 0], happy: [-8, -3], laugh: [-9, -3], proud: [-6, -5], sad: [-2, -11], worried: [-7, -12], cry: [-2, -12], shock: [-16, 0], scared: [-14, -12], curious: [-4, 0, -15], determined: [9, 10], angry: [10, 13], grit: [8, 12], flat: [5, 0], sly: [6, 6, -5], sleepy: [2, -4] }[kind] ?? [0, 0];
    [L, R].forEach((cx, i) => { const s = i ? -1 : 1, y = EY - 44 + B[0] + (i && B[2] ? B[2] : 0), tl = B[1] * s; line(11, hair, cx - 21, y - tl * 0.9, cx + 21, y + tl * 0.9); });
    // mouth
    const M = 180, big = (w, h) => { x.fillStyle = INK; x.beginPath(); x.moveTo(128 - w, M - 14); x.quadraticCurveTo(128, M - 6, 128 + w, M - 14); x.quadraticCurveTo(128 + w * 0.86, M + h, 128, M + h); x.quadraticCurveTo(128 - w * 0.86, M + h, 128 - w, M - 14); x.closePath(); x.fill(); x.save(); x.clip(); x.fillStyle = '#ffffff'; x.fillRect(128 - w, M - 18, w * 2, 15); dot(128, M + h + 2, w * 0.6, h * 0.62, '#e8596b'); x.restore(); };
    if (kind === 'laugh') big(48, 42); else if (kind === 'happy') big(38, 26);
    else if (kind === 'shock' || kind === 'scared') { dot(128, M + 6, 19, 25, INK); dot(128, M + 17, 11, 10, '#e8596b'); }
    else if (kind === 'curious') dot(128, M + 2, 12, 14, INK);
    else if (kind === 'sad' || kind === 'cry') arc(12, INK, 128, M + 32, 30, 1.18, 1.82);
    else if (kind === 'worried') { x.strokeStyle = INK; x.lineWidth = 11; x.beginPath(); x.moveTo(92, M + 2); for (let i = 0; i < 6; i++) x.quadraticCurveTo(98 + i * 12, M + (i % 2 ? 15 : -11), 104 + i * 12, M + 2); x.stroke(); }
    else if (kind === 'grit') { x.fillStyle = '#ffffff'; x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.roundRect(86, M - 14, 84, 34, 12); x.fill(); x.stroke(); x.lineWidth = 5; for (const mx of [107, 128, 149]) { x.beginPath(); x.moveTo(mx, M - 12); x.lineTo(mx, M + 18); x.stroke(); } line(5, INK, 90, M + 3, 166, M + 3); }
    else if (kind === 'angry') arc(12, INK, 128, M + 36, 34, 1.24, 1.76);
    else if (kind === 'determined') line(12, INK, 104, M + 4, 154, M - 1);
    else if (kind === 'flat' || kind === 'sleepy') line(11, INK, 106, M + 2, 150, M + 2);
    else if (kind === 'sly') { x.strokeStyle = INK; x.lineWidth = 11; x.beginPath(); x.moveTo(98, M + 1); x.quadraticCurveTo(134, M + 18, 164, M - 11); x.stroke(); }
    else arc(12, INK, 128, M - 28, 42, 0.2, 0.8); // smile, proud
    // hair on the face, glasses
    if (o.beard) { x.fillStyle = o.beard; x.beginPath(); x.moveTo(0, 150); x.lineTo(34, 150); x.quadraticCurveTo(52, 206, 96, 206); x.lineTo(160, 206); x.quadraticCurveTo(204, 206, 222, 150); x.lineTo(256, 150); x.lineTo(256, 256); x.lineTo(0, 256); x.closePath(); x.fill(); }
    if (o.moustache) { x.fillStyle = o.moustache; x.beginPath(); x.moveTo(128, 152); x.quadraticCurveTo(100, 142, 74, 164); x.quadraticCurveTo(102, 176, 128, 164); x.quadraticCurveTo(154, 176, 182, 164); x.quadraticCurveTo(156, 142, 128, 152); x.fill(); }
    if (o.glasses) { for (const cx of [L, R]) { x.lineWidth = 8; x.strokeStyle = '#3a2a1a'; x.beginPath(); x.roundRect(cx - 34, EY - 32, 68, 62, 22); x.stroke(); x.fillStyle = 'rgba(255,255,255,0.16)'; x.fill(); } line(8, '#3a2a1a', L + 34, EY - 4, R - 34, EY - 4); }
    x.restore();
  }
  function faceTex(skin, kind, o, blink) {
    const key = [skin, kind, blink ? 1 : 0, o.brow ?? o.hairColor ?? '', o.glasses ? 1 : 0, o.cheeks ? 1 : 0, o.lashes ? 1 : 0, o.beard ?? '', o.moustache ?? ''].join('|');
    let t = cache.get(key); if (!t) { t = canvasTex(FACE, FACE, (x) => paint(x, kind, skin, o, blink)); cache.set(key, t); } return t;
  }

  // ---- shirt prints: plain shapes only
  const PRINT = {
    bolt: (x) => { x.beginPath(); for (const [i, p] of [[142, 26], [70, 140], [122, 140], [104, 232], [188, 104], [134, 104]].entries()) i ? x.lineTo(...p) : x.moveTo(...p); x.closePath(); x.fill(); },
    star: (x) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 44 : 104; x.lineTo(128 + Math.cos(a) * r, 134 + Math.sin(a) * r); } x.closePath(); x.fill(); },
    heart: (x) => { x.beginPath(); x.moveTo(128, 216); x.bezierCurveTo(20, 140, 44, 40, 128, 88); x.bezierCurveTo(212, 40, 236, 140, 128, 216); x.fill(); },
    stripes: (x) => { for (const y of [40, 108, 176]) x.fillRect(0, y, 256, 34); },
    sun: (x) => { x.beginPath(); x.arc(128, 128, 54, 0, 7); x.fill(); for (let i = 0; i < 8; i++) { x.save(); x.translate(128, 128); x.rotate(i * Math.PI / 4); x.fillRect(-9, -112, 18, 40); x.restore(); } },
    mountain: (x) => { x.beginPath(); x.moveTo(20, 210); x.lineTo(100, 60); x.lineTo(140, 130); x.lineTo(168, 88); x.lineTo(238, 210); x.closePath(); x.fill(); }
  };
  function printTex(name, color) { const key = 'print|' + name + '|' + color; let t = cache.get(key); if (!t) { t = canvasTex(256, 256, (x) => { x.fillStyle = color; if (PRINT[name]) PRINT[name](x); else { let px = 210; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${px}px Poppins, Arial`; const w = x.measureText(name).width; if (w > 236) { px = px * 236 / w; x.font = `800 ${px}px Poppins, Arial`; } x.fillText(name, 128, 138); } }); cache.set(key, t); } return t; }

  const plastic = new Map(), skinMat = (c) => { const k = 's' + c; if (!plastic.has(k)) { const m = new T.MeshStandardMaterial({ color: c, roughness: 0.62, emissive: c, emissiveIntensity: 0.06 }); m.userData.skin = true; plastic.set(k, m); } return plastic.get(k); };
  const cloth = (c) => { if (!plastic.has(c)) plastic.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.6 })); return plastic.get(c); };
  kit.skinGlow = (v) => { for (const m of plastic.values()) if (m.userData.skin) m.emissiveIntensity = v; for (const p of kit.people) p.faceMat.emissiveIntensity = v * 1.15; };

  // ---- hair: chunky low-poly tufts. short, spiky, messy, side, curly, long, bob, bun, ponytail (or none)
  // lid = something is worn on top (cap, pakol, pagri, helmet, hat): only the hair that would show under it is drawn
  function hairOn(g, kind, c, lid = false) {
    const m = new T.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true }), m2 = new T.MeshStandardMaterial({ color: shade(c, 0.045), roughness: 0.75, flatShading: true });
    const b = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, mm = m) => { if (lid && y > 0.6) return null; const q = rbox(w, h, d, mm, g, { r: 0.018 }); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); return q; };
    const tuft = (x, y, z, s, rx, rz, mm = m) => { if (lid) return; const q = new T.Mesh(new T.ConeGeometry(0.11 * s, 0.26 * s, 4, 1), mm); q.position.set(x, y, z); q.rotation.set(rx, 0.78, rz); q.castShadow = true; g.add(q); };
    const base = () => { if (lid) b(0.54, 0.1, 0.52, 0, 0.49, -0.01); else b(0.61, 0.16, 0.58, 0, 0.555, -0.01); b(0.61, 0.4, 0.13, 0, 0.36, -0.245); for (const s of [-1, 1]) b(0.07, 0.22, 0.46, s * 0.298, 0.43, -0.05); };
    if (kind === 'curly') { for (const [x, y, z, r] of [[0, 0.6, 0, 0.24], [0.2, 0.55, 0.08, 0.17], [-0.2, 0.55, 0.08, 0.17], [0.24, 0.42, -0.14, 0.17], [-0.24, 0.42, -0.14, 0.17], [0, 0.45, -0.25, 0.2], [0.1, 0.62, 0.18, 0.13], [-0.12, 0.61, 0.19, 0.13]]) { if (lid && y > 0.5) continue; const q = new T.Mesh(new T.IcosahedronGeometry(r, 0), r > 0.18 ? m : m2); q.position.set(x, y, z); q.castShadow = true; g.add(q); } return; }
    base();
    if (kind === 'short' || kind === 'side') { b(0.24, 0.1, 0.07, -0.17, 0.5, 0.265, 0.1, 0, 0.12, m2); b(0.22, 0.12, 0.07, 0.04, 0.505, 0.27, 0.12, 0, -0.1); b(0.16, 0.09, 0.07, 0.21, 0.5, 0.262, 0.08, 0, 0.16, m2); b(0.42, 0.09, 0.4, 0.05, 0.655, -0.02, 0, 0.12, 0.05, m2); }
    if (kind === 'side') b(0.5, 0.13, 0.34, -0.06, 0.66, 0.06, 0.05, -0.1, 0.18);
    if (kind === 'spiky') { for (const [x, z, s, rx, rz, k] of [[-0.18, 0.16, 1.1, 0.55, 0.35, 0], [0.02, 0.2, 1.25, 0.7, 0.05, 1], [0.2, 0.14, 1.1, 0.5, -0.4, 0], [-0.2, -0.05, 1.15, 0.05, 0.45, 1], [0.0, 0.0, 1.45, 0.1, 0.06, 0], [0.2, -0.06, 1.15, -0.05, -0.45, 1], [-0.1, -0.2, 1.1, -0.5, 0.25, 0], [0.12, -0.21, 1.1, -0.5, -0.2, 1]]) tuft(x, 0.7, z, s, rx, rz, k ? m2 : m); b(0.2, 0.1, 0.07, -0.14, 0.505, 0.265, 0.1, 0, 0.2, m2); b(0.2, 0.1, 0.07, 0.1, 0.505, 0.265, 0.1, 0, -0.18); }
    if (kind === 'messy') for (const [w, h, d, x, y, z, rx, ry, rz, k] of [[0.26, 0.16, 0.24, -0.16, 0.66, 0.12, 0.25, 0.3, 0.35, 1], [0.28, 0.18, 0.26, 0.08, 0.7, 0.08, 0.1, 0.5, -0.12, 0], [0.24, 0.15, 0.24, 0.22, 0.65, -0.04, 0, 0.2, -0.45, 1], [0.26, 0.17, 0.26, -0.12, 0.67, -0.16, -0.3, 0.4, 0.3, 0], [0.22, 0.13, 0.1, -0.12, 0.52, 0.27, 0.15, 0.1, 0.32, 0], [0.2, 0.12, 0.1, 0.12, 0.53, 0.275, 0.15, 0, -0.2, 1]]) b(w, h, d, x, y, z, rx, ry, rz, k ? m2 : m);
    if (kind === 'long' || kind === 'bob' || kind === 'ponytail' || kind === 'bun') { b(0.3, 0.11, 0.07, -0.13, 0.5, 0.265, 0.06, 0, 0.1, m2); b(0.3, 0.11, 0.07, 0.15, 0.5, 0.265, 0.06, 0, -0.1); }
    if (kind === 'long') { b(0.63, 0.74, 0.15, 0, 0.1, -0.265); for (const s of [-1, 1]) b(0.09, 0.62, 0.2, s * 0.305, 0.16, -0.1, 0, 0, 0, m2); }
    if (kind === 'bob') { b(0.65, 0.5, 0.16, 0, 0.24, -0.25); for (const s of [-1, 1]) b(0.1, 0.46, 0.36, s * 0.31, 0.26, -0.03, 0, 0, 0, m2); }
    if (kind === 'ponytail') { b(0.16, 0.16, 0.14, 0, 0.5, -0.36, 0, 0, 0, m2); b(0.17, 0.52, 0.15, 0, 0.24, -0.43, -0.18); }
    if (kind === 'bun' && !lid) { const q = new T.Mesh(new T.IcosahedronGeometry(0.19, 0), m2); q.position.set(0, 0.74, -0.14); q.castShadow = true; g.add(q); }
  }

  // ---- the person. Joints: body (pivot at the belly, for flying and falling), hips, spine, head, arms and legs.
  // Looks: skin, shirt, sleeve (colour) or sleeves: 'short', pants, shoes, hair + hairColor, cap, face, print + printColor
  // (bolt star heart stripes sun mountain, or a short text), jacket, tie, belt, backpack, glasses, cheeks, lashes, moustache, beard
  // South Asian clothes: kameez (colour: the long shirt), waistcoat, dupatta, shawl, pakol (a round wool cap), pagri
  // (+ jewel), scarf, apron. Cricket: helmet, pads, gloves, hat. Stories: crown.  scale: 0.86 = a kid
  function person(o = {}) {
    const skin = o.skin ?? '#f2c393', top = o.kameez ?? o.shirt ?? '#2f6fed', pants = o.pants ?? (o.kameez ? shade(o.kameez, 0.06) : '#2b3a67'), hs = o.headScale ?? 1.24;
    const root = group(scene), body = group(root, 0, 1.0, 0), hips = group(body, 0, -0.2, 0), spine = group(hips); root.scale.setScalar(o.scale ?? 1);
    at(rbox(0.82, 0.82, 0.42, cloth(top), spine), 0, 0.41, 0);
    if (o.print) { const pm = new T.Mesh(new T.PlaneGeometry(0.44, 0.44), new T.MeshStandardMaterial({ map: printTex(o.print, o.printColor ?? '#ffffff'), transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 })); pm.position.set(0, 0.46, 0.213); pm.receiveShadow = true; spine.add(pm); }
    if (o.tie) { at(rbox(0.13, 0.5, 0.04, cloth(o.tie), spine, { r: 0.015 }), 0, 0.46, 0.225); at(rbox(0.17, 0.11, 0.06, cloth(shade(o.tie, 0.05)), spine, { r: 0.02 }), 0, 0.74, 0.225); }
    if (o.jacket) for (const s of [-1, 1]) at(rbox(0.29, 0.84, 0.47, cloth(o.jacket), spine), s * 0.285, 0.41, 0.005);
    if (o.waistcoat) { for (const s of [-1, 1]) at(rbox(0.33, 0.7, 0.475, cloth(o.waistcoat), spine), s * 0.262, 0.46, 0.003); for (const y of [0.62, 0.46, 0.3]) at(box(0.035, 0.035, 0.02, '#f3e3b0', spine, { cast: false }), 0.115, y, 0.245); }
    if (o.backpack) { at(rbox(0.6, 0.64, 0.27, cloth(o.backpack), spine), 0, 0.45, -0.34); at(rbox(0.42, 0.26, 0.1, cloth(shade(o.backpack, -0.08)), spine), 0, 0.33, -0.49); for (const s of [-1, 1]) at(box(0.09, 0.7, 0.03, cloth(shade(o.backpack, -0.1)), spine), s * 0.27, 0.46, 0.222); }
    if (o.belt) at(box(0.84, 0.1, 0.44, cloth(o.belt), spine), 0, 0.05, 0);
    // the long shirt: a front and a back panel that swing with the legs
    let kf = null, kb = null; if (o.kameez) { kf = group(hips, 0, 0.04, 0.17); at(rbox(0.86, 0.6, 0.12, cloth(top), kf, { r: 0.03 }), 0, -0.26, 0.0); kb = group(hips, 0, 0.04, -0.17); at(rbox(0.86, 0.6, 0.12, cloth(top), kb, { r: 0.03 }), 0, -0.26, 0.0); for (const s of [-1, 1]) at(rbox(0.09, 0.4, 0.26, cloth(top), hips, { r: 0.03 }), s * 0.385, -0.13, 0); at(box(0.05, 0.36, 0.012, cloth(shade(top, -0.09)), spine, { cast: false }), 0, 0.62, 0.213); }
    const headG = group(spine, 0, 0.84, 0); headG.scale.setScalar(hs);
    const sm = skinMat(skin), fm = new T.MeshStandardMaterial({ map: null, roughness: 0.66, emissive: '#ffffff', emissiveIntensity: 0.07 });
    const head = new T.Mesh(kit.rboxGeo(0.56, 0.52, 0.52, 0.055), [sm, sm, sm, sm, fm, sm]); head.position.y = 0.27; head.castShadow = head.receiveShadow = true; headG.add(head);
    const fo = { hairColor: o.hairColor, brow: o.brow, glasses: o.glasses, cheeks: o.cheeks, lashes: o.lashes, beard: o.beard, moustache: o.moustache };
    const face = { kind: null, blinking: false, get tex() { return fm.map; }, draw(kind) { if (kind === this.kind && !this.blinking) return; this.kind = kind; this.blinking = false; fm.map = fm.emissiveMap = faceTex(skin, kind, fo, false); if (!fm.userData.ready) { fm.userData.ready = true; fm.needsUpdate = true; } }, blink(on) { on = on && OPEN.has(this.kind); if (on === this.blinking) return; this.blinking = on; fm.map = fm.emissiveMap = faceTex(skin, this.kind, fo, on); } };
    face.draw(o.face ?? 'smile');
    if (o.beard) at(rbox(0.5, 0.2, 0.12, cloth(o.beard), headG, { r: 0.04 }), 0, 0.02, 0.235);
    if (o.hair && o.hair !== 'none') hairOn(headG, o.hair, o.hairColor ?? '#4a3326', !!(o.cap || o.pakol || o.pagri || o.helmet || o.hat));
    if (o.cap) { const cm = cloth(o.cap); at(rbox(0.63, 0.23, 0.6, cm, headG, { r: 0.07 }), 0, 0.585, -0.01); at(rbox(0.56, 0.05, 0.34, cm, headG, { r: 0.02 }), 0, 0.505, 0.42); at(rbox(0.09, 0.05, 0.09, cloth(shade(o.cap, -0.08)), headG, { r: 0.02 }), 0, 0.71, -0.01); }
    if (o.pakol) { const pm = cloth(o.pakol), pd = cloth(shade(o.pakol, -0.05)); at(cyl(0.375, 0.12, pd, headG, { seg: 20 }), 0, 0.53, -0.01); at(cyl(0.33, 0.1, pm, headG, { seg: 20 }), 0, 0.62, -0.01); }
    if (o.helmet) { const cm = cloth(o.helmet); at(rbox(0.66, 0.34, 0.64, cm, headG, { r: 0.12 }), 0, 0.52, -0.01); at(rbox(0.6, 0.05, 0.24, cm, headG, { r: 0.02 }), 0, 0.4, 0.38); for (const s of [-1, 1]) at(rbox(0.06, 0.34, 0.36, cm, headG, { r: 0.02 }), s * 0.31, 0.24, -0.02); for (const y of [0.09, 0.0]) at(box(0.62, 0.025, 0.025, '#cfd6de', headG, { cast: false }), 0, y, 0.4); for (const s of [-1, 1]) { const g = at(box(0.025, 0.14, 0.025, '#cfd6de', headG, { cast: false }), s * 0.3, 0.05, 0.4); g.rotation.x = 0; at(box(0.025, 0.025, 0.42, '#cfd6de', headG, { cast: false }), s * 0.31, 0.09, 0.2); } }
    if (o.hat) { const cm = cloth(o.hat); at(cyl(0.52, 0.05, cm, headG, { seg: 20 }), 0, 0.52, 0); at(rbox(0.6, 0.24, 0.58, cm, headG, { r: 0.1 }), 0, 0.63, 0); at(rbox(0.61, 0.07, 0.59, cloth(shade(o.hat, -0.4)), headG, { r: 0.02 }), 0, 0.56, 0); }
    if (o.pagri) { const cm = cloth(o.pagri), cd = cloth(shade(o.pagri, -0.06)); for (const [y, r, m, t] of [[0.5, 0.4, cm, 0.05], [0.6, 0.43, cd, -0.07], [0.7, 0.4, cm, 0.06], [0.79, 0.31, cd, -0.05]]) { const q = at(cyl(r, 0.13, m, headG, { seg: 14 }), 0, y, -0.01); q.rotation.z = t; } if (o.jewel) { at(rbox(0.13, 0.17, 0.06, '#ffd23f', headG, { r: 0.03 }), 0, 0.68, 0.4); at(rbox(0.07, 0.1, 0.05, o.jewel, headG, { r: 0.02 }), 0, 0.68, 0.43); at(rbox(0.06, 0.3, 0.03, '#ffffff', headG, { r: 0.02 }), 0, 0.88, 0.36); } }
    if (o.tikka) { at(rbox(0.06, 0.05, 0.03, '#ffd23f', headG, { r: 0.012, cast: false }), 0, 0.51, 0.3); at(rbox(0.1, 0.12, 0.03, '#ffd23f', headG, { r: 0.03, cast: false }), 0, 0.42, 0.275); at(rbox(0.05, 0.06, 0.02, '#e63946', headG, { r: 0.015, cast: false }), 0, 0.42, 0.295); }
    if (o.crown) { const cm = new T.MeshStandardMaterial({ color: o.crown, roughness: 0.3, metalness: 0.35 }); at(rbox(0.64, 0.12, 0.62, cm, headG, { r: 0.03 }), 0, 0.56, 0); for (let i = 0; i < 5; i++) { const t = at(mesh(new T.ConeGeometry(0.075, 0.2, 4), cm, headG), -0.24 + i * 0.12, 0.7, 0.26); t.rotation.y = 0.78; } at(rbox(0.09, 0.09, 0.04, '#e63946', headG, { r: 0.02 }), 0, 0.56, 0.32); }
    if (o.apron) { const d = cloth(o.apron); at(rbox(0.62, 0.62, 0.04, d, spine, { r: 0.015 }), 0, 0.4, 0.236); at(rbox(0.7, 0.44, 0.04, d, hips, { r: 0.015 }), 0, -0.2, 0.262); }
    if (o.dupatta) { const d = cloth(o.dupatta); at(rbox(0.96, 0.12, 0.54, d, spine, { r: 0.04 }), 0, 0.83, 0); at(rbox(0.24, 0.84, 0.06, d, spine, { r: 0.02 }), -0.27, 0.42, 0.235); at(rbox(0.24, 0.92, 0.06, d, spine, { r: 0.02 }), 0.27, 0.38, -0.235); }
    if (o.shawl) { const d = cloth(o.shawl), e = cloth(shade(o.shawl, -0.1)); at(rbox(0.98, 0.5, 0.52, d, spine, { r: 0.06 }), 0, 0.62, -0.005); at(rbox(0.4, 0.76, 0.07, d, spine, { r: 0.02 }), -0.2, 0.36, 0.25); at(box(0.4, 0.07, 0.075, e, spine, { cast: false }), -0.2, 0.02, 0.252); at(box(0.985, 0.06, 0.525, e, spine, { cast: false }), 0, 0.4, -0.005); }
    if (o.scarf) { const d = cloth(o.scarf); at(rbox(0.62, 0.16, 0.5, d, spine, { r: 0.06 }), 0, 0.86, 0); at(rbox(0.17, 0.42, 0.07, d, spine, { r: 0.02 }), 0.16, 0.62, 0.235); }
    const limb = (side, isArm) => {
      const a = group(isArm ? spine : hips, side * (isArm ? 0.61 : 0.205), isArm ? 0.74 : 0, 0), sl = cloth(o.sleeve ?? o.jacket ?? top), w = isArm ? 0.38 : 0.4;
      if (isArm) { const bare = o.sleeves === 'short'; if (bare) { at(rbox(0.38, 0.4, 0.38, sl, a), 0, -0.12, 0); at(rbox(0.33, 0.52, 0.33, sm, a), 0, -0.52, 0); } else { at(rbox(0.38, 0.82, 0.38, sl, a), 0, -0.33, 0); } at(rbox(0.33, 0.17, 0.33, o.gloves ? cloth(o.gloves) : sm, a), 0, -0.785, 0); if (o.gloves) at(rbox(0.37, 0.12, 0.37, cloth(shade(o.gloves, -0.08)), a), 0, -0.67, 0); }
      else { if (o.kameez) { at(rbox(0.34, 0.56, 0.35, cloth(pants), a), 0, -0.27, 0); at(rbox(0.39, 0.2, 0.41, cloth(pants), a), 0, -0.57, 0); } else at(rbox(w, 0.68, w + 0.02, cloth(pants), a), 0, -0.33, 0); /* under a long shirt the trousers are narrower, or they come out at its sides */ at(rbox(0.43, 0.2, 0.6, cloth(o.shoes ?? '#2b2b33'), a, { r: 0.06 }), 0, -0.69, 0.07); at(rbox(0.42, 0.06, 0.58, cloth(o.soles ?? shade(o.shoes ?? '#2b2b33', -0.1)), a, { cast: false, r: 0.025 }), 0, -0.768, 0.07); }
      if (o.pads && !isArm) { const pm = cloth(o.pads); for (let i = 0; i < 3; i++) at(rbox(0.13, 0.58, 0.1, pm, a, { r: 0.03 }), -0.135 + i * 0.135, -0.36, 0.23); at(rbox(0.44, 0.17, 0.13, pm, a, { r: 0.05 }), 0, -0.12, 0.24); }
      return a;
    };
    const armL = limb(-1, true), armR = limb(1, true), legL = limb(-1, false), legR = limb(1, false);
    const hand = group(armR, 0, -0.85, 0), handL = group(armL, 0, -0.85, 0), phase = kit.people.length * 1.37 % 3.3;
    const api = { skin,
      root, body, hips, spine, headG, head, armL, armR, legL, legR, hand, handL, face, faceMat: fm, phase, base: o.scale ?? 1,
      show(v = true) { root.visible = v; return api; },
      place(x, z, yaw = 0, y = 0) { root.visible = true; root.position.set(x, y, z); root.rotation.set(0, yaw, 0); body.rotation.set(0, 0, 0); body.position.set(0, 1.0, 0); return api; },
      // swing > 0 moves a limb forward; spread > 0 lifts it out to the side
      pose(p = {}) {
        const lim = (L, v, side) => { L.rotation.set(-(v?.[0] ?? 0), 0, side * (v?.[1] ?? 0)); };
        lim(armL, p.armL, -1); lim(armR, p.armR, 1); lim(legL, p.legL, -1); lim(legR, p.legR, 1);
        spine.rotation.set(p.lean ?? 0, p.twist ?? 0, p.tilt ?? 0); headG.rotation.set(p.nod ?? 0, p.look ?? 0, p.cock ?? 0); hips.position.y = -0.2 - (p.drop ?? 0);
        if (kf) { const a = p.legL?.[0] ?? 0, b = p.legR?.[0] ?? 0; kf.rotation.x = -Math.max(0, a, b) * 0.9; kb.rotation.x = -Math.min(0, a, b) * 0.9; }
        if (p.face) face.draw(p.face);
        return api;
      },
      stand(t = 0, face) { const b = Math.sin(t * 1.9 + phase); return api.pose({ armL: [0.05 + 0.02 * b, 0.07 + 0.025 * b], armR: [0.05 - 0.02 * b, 0.07 + 0.025 * b], legL: [0, 0.03], legR: [0, 0.03], nod: 0.025 * b, look: 0.06 * Math.sin(t * 0.8 + phase * 2), lean: 0.012 * b, face }); },
      run(ph, face = 'determined', k = 1) { const s = Math.sin(ph); api.pose({ legL: [s * 0.95 * k, 0], legR: [-s * 0.95 * k, 0], armL: [-s * 1.05 * k, 0.1], armR: [s * 1.05 * k, 0.1], lean: 0.2 * k, twist: 0.1 * s * k, nod: -0.12 * k, look: -0.08 * s * k, face }); body.position.y = 1.0 + Math.abs(Math.cos(ph)) * 0.13 * k; return api; },
      walk(ph, face) { const s = Math.sin(ph); api.pose({ legL: [s * 0.5, 0], legR: [-s * 0.5, 0], armL: [-s * 0.45, 0.06], armR: [s * 0.45, 0.06], twist: 0.05 * s, tilt: 0.025 * s, face }); body.position.y = 1.0 + Math.abs(Math.cos(ph)) * 0.055; return api; },
      // fly: the body tips forward until it is flat, arms reach ahead, legs trail and flutter
      fly(t, face = 'happy', o2 = {}) { body.rotation.x = o2.tilt ?? 1.32; const f = Math.sin(t * 9) * 0.08; api.pose({ armL: o2.armL ?? [2.9, 0.12], armR: o2.armR ?? [2.95, -0.05], legL: [f, 0.05], legR: [-f, 0.05], nod: -0.9, face }); body.position.y = 1.0; return api; },
      tumble(t, face = 'shock', spin = 1) { body.rotation.set(t * 5.5 * spin, t * 2.1, t * 3.3 * spin); api.pose({ armL: [2.4 + Math.sin(t * 13) * 0.6, 0.6], armR: [2.4 + Math.cos(t * 12) * 0.6, 0.6], legL: [0.6 + Math.sin(t * 11) * 0.5, 0.3], legR: [-0.4 + Math.cos(t * 10) * 0.5, 0.3], face }); return api; },
      cheer(t, face = 'laugh') { api.pose({ armL: [0.3, 2.7 + 0.15 * Math.sin(t * 9)], armR: [0.3, 2.7 + 0.15 * Math.cos(t * 9)], legL: [0, 0.08], legR: [0, 0.08], face }); body.position.y = 1.0 + Math.abs(Math.sin(t * 7)) * 0.25; return api; },
      laugh(t, face = 'laugh') { api.pose({ armL: [0.9, 0.2], armR: [1.4 + 0.15 * Math.sin(t * 14), 0.1], legL: [0, 0.04], legR: [0, 0.04], lean: -0.15 + 0.1 * Math.sin(t * 14), nod: -0.25 + 0.12 * Math.sin(t * 14), face }); return api; },
      point(t, face = 'laugh') { api.pose({ armL: [0.4, 0.25], armR: [1.55, 0.05], legL: [0, 0.04], legR: [0, 0.04], lean: -0.1 + 0.08 * Math.sin(t * 15), nod: -0.2 + 0.1 * Math.sin(t * 15), face }); return api; },
      wave(t, face = 'happy') { api.pose({ armL: [0.05, 0.08], armR: [0.2, 2.45 + 0.35 * Math.sin(t * 11)], legL: [0, 0.04], legR: [0, 0.04], cock: 0.08 * Math.sin(t * 5), face }); return api; },
      shrug(t, face = 'worried') { api.pose({ armL: [0.75, 0.75], armR: [0.75, 0.75], legL: [0, 0.03], legR: [0, 0.03], cock: 0.12, nod: 0.04 * Math.sin(t * 5), face }); return api; },
      think(t, face = 'curious') { api.pose({ armL: [0.7, -0.1], armR: [1.9, -0.32], legL: [0, 0.03], legR: [0, 0.03], cock: 0.12 + 0.03 * Math.sin(t * 2), nod: -0.08, face }); return api; },
      talk(t, face) { api.pose({ armL: [0.45 + 0.18 * Math.sin(t * 6.1), 0.2], armR: [0.7 + 0.25 * Math.sin(t * 7.3 + 1), 0.15], legL: [0, 0.03], legR: [0, 0.03], nod: 0.07 * Math.sin(t * 9), look: 0.05 * Math.sin(t * 3.1), face }); return api; },
      hold(t, face, up = 1.35) { api.pose({ armL: [up, -0.12], armR: [up, -0.12], legL: [0, 0.03], legR: [0, 0.03], nod: 0.03 * Math.sin(t * 2), face }); return api; }, // both hands in front, for a box, a tray, a book
      lie(t, face = 'shock') { body.rotation.set(-1.45, 0, 0); body.position.y = 0.3; api.pose({ armL: [0.3, 1.1 + 0.1 * Math.sin(t * 4)], armR: [0.3, 1.0], legL: [0.1, 0.25], legR: [-0.1, 0.25], nod: 0.2, face }); return api; },
      sleep(t, face = 'sleepy') { body.rotation.set(-1.5, 0, 0); body.position.y = 0.32; api.pose({ armL: [0.1, 0.12], armR: [0.1, 0.12], legL: [0, 0.06], legR: [0, 0.06], lean: 0.02 * Math.sin(t * 2.2), face }); return api; },
      sit(t, face = 'shock') { body.position.y = 0.55; api.pose({ armL: [0.5, 1.3 + 0.2 * Math.sin(t * 8)], armR: [0.5, 1.4 + 0.2 * Math.cos(t * 8)], legL: [1.5, 0.12], legR: [1.5, 0.12], face }); return api; },
      rest(t, face = 'smile') { body.position.y = 0.55; api.pose({ armL: [0.62, 0.05], armR: [0.62, 0.05], legL: [1.5, 0.08], legR: [1.5, 0.08], nod: 0.03 * Math.sin(t * 1.8 + phase), face }); return api; }, // sitting calmly, hands on the knees
      // sit on something: top = the height of the seat; sitAt takes a seat like [x, y, z, yaw] from a chair, sofa or table
      sitOn(top, t = 0, face = 'smile') { root.position.y = top - 0.14 * api.base; return api.rest(t, face); },
      sitAt(s, t = 0, face = 'smile') { api.place(s[0], s[2], s[3] ?? 0); return api.sitOn(s[1], t, face); },
      stretch(t, face = 'determined') { api.pose({ armL: [0.15, 2.9 + 0.1 * Math.sin(t * 3)], armR: [0.15, 2.9 + 0.1 * Math.sin(t * 3)], legL: [0, 0.1], legR: [0, 0.1], lean: -0.06, face }); return api; },
      push(ph, face = 'grit') { const s = Math.sin(ph); api.pose({ armL: [1.5, 0.05], armR: [1.5, 0.05], legL: [0.25 + s * 0.6, 0], legR: [0.25 - s * 0.6, 0], lean: 0.5, nod: -0.3, face }); return api; } // leaning into something heavy
    };
    if (o.hidden) root.visible = false;
    kit.people.push(api); return api;
  }

  // ---- a blocky dog, facing +z
  function dog(o = {}) {
    const root = group(scene), body = group(root, 0, 0.55, 0), c = o.color ?? '#c98a4b', B = (w, h, d, col, p, r = 0.04) => rbox(w, h, d, cloth(col), p, { r });
    at(B(0.46, 0.42, 0.9, c, body), 0, 0, 0); const head = group(body, 0, 0.28, 0.52); at(B(0.46, 0.42, 0.42, c, head), 0, 0, 0); at(B(0.24, 0.17, 0.18, '#f1d2a8', head), 0, -0.08, 0.27);
    at(B(0.11, 0.08, 0.05, '#1a1a1a', head, 0.02), 0, -0.03, 0.37); for (const s of [-1, 1]) { at(B(0.075, 0.1, 0.03, '#1a1a1a', head, 0.015), s * 0.115, 0.07, 0.215); at(box(0.025, 0.03, 0.01, '#ffffff', head, { cast: false }), s * 0.115 + 0.015, 0.095, 0.233); at(B(0.11, 0.24, 0.13, o.ear ?? '#7a4a28', head), s * 0.255, 0.08, -0.02); }
    if (o.collar) at(B(0.5, 0.09, 0.44, o.collar, head, 0.03), 0, -0.23, -0.06);
    const legs = []; for (const [x, z] of [[-0.15, 0.3], [0.15, 0.3], [-0.15, -0.3], [0.15, -0.3]]) { const l = group(body, x, -0.18, z); at(B(0.14, 0.4, 0.14, c, l, 0.03), 0, -0.18, 0); legs.push(l); }
    const tail = group(body, 0, 0.12, -0.45); at(B(0.09, 0.09, 0.36, c, tail, 0.03), 0, 0.05, -0.16);
    return { root, body, head, legs, tail, place(x, z, yaw = 0, y = 0) { root.visible = true; root.position.set(x, y, z); root.rotation.set(0, yaw, 0); return this; },
      paddle(t) { legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 16 + i * 1.6) * 0.7)); tail.rotation.y = Math.sin(t * 14) * 0.6; head.rotation.x = Math.sin(t * 5) * 0.1; return this; },
      wag(t) { legs.forEach((l) => (l.rotation.x = 0)); tail.rotation.y = Math.sin(t * 16) * 0.7; head.rotation.z = Math.sin(t * 3) * 0.12; return this; } };
  }

  // idle life, once per frame: everybody blinks on their own clock
  function blinkAll(t) { for (const p of kit.people) if (p.root.visible) p.face.blink((t + p.phase) % 3.3 < 0.12); }
  return Object.assign(kit, { blocky: person, dog, cloth, blinkAll, printTex });
}
