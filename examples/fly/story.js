// fly: "In this world, everybody can fly. Except me." A blocky town, one runner, a windy race day.
// build(T, kit) makes the town and the people once and returns frame(t, beat, u), which stages the shot for beat.line.
export function build(T, kit) {
  const { box, cyl, group, at, mesh, scene, camera } = kit;
  const lerp = (a, b, u) => a + (b - a) * u, ease = kit.ease, cl = (u) => Math.min(1, Math.max(0, u));
  const V3 = (x, y, z) => new T.Vector3(x, y, z), L3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  // aim: camera at pos, turned so target sits in the middle across and s of the way down the frame (0 = top).
  // Faces go at s 0.36-0.42 so the caption (at 0.6) never covers them.
  function aim(pos, target, fov = 46, s = 0.4) {
    camera.up.set(0, 1, 0); camera.position.set(pos[0], pos[1], pos[2]); camera.fov = fov; camera.updateProjectionMatrix();
    const d = V3(target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]).normalize(), r = d.clone().cross(V3(0, 1, 0)).normalize(), up = r.clone().cross(d).normalize();
    const a = Math.atan((0.5 - s) * 2 * Math.tan((fov * Math.PI) / 360)), look = d.multiplyScalar(Math.cos(a)).addScaledVector(up, -Math.sin(a));
    camera.lookAt(pos[0] + look.x * 10, pos[1] + look.y * 10, pos[2] + look.z * 10);
  }
  const moonAt = (x, y, z) => { kit.moon.position.set(x, y, z); kit.halo.position.set(x, y, z); };

  // ---------------- the town
  kit.ground('#6cbf55', 900);
  kit.road(-3, 3, -110, 52);
  kit.patch(24, 30, '#cfcfd2', 0, 62, 0.025); // plaza in front of the karate school
  const palette = [['#efe2c2', '#c4513d'], ['#d8e8f2', '#3f6fa8'], ['#f3d9d2', '#8a5a44'], ['#e6f0d0', '#5d8a3a'], ['#f5e7a8', '#b5553c'], ['#e3dcf3', '#6a4fa3']];
  let hi = 0;
  for (let z = -90; z <= 40; z += 10) for (const s of [-1, 1]) { const [wall, roof] = palette[hi++ % palette.length]; kit.house(s * 10.5, z, { yaw: -s * Math.PI / 2, wall, roof }); }
  for (let z = -96; z <= 44; z += 14) for (const s of [-1, 1]) if (!(s === 1 && z === 2)) kit.lamp(s * 4.7, z);
  const trees = [];
  for (let z = -95; z <= 45; z += 10) for (const s of [-1, 1]) trees.push(kit.btree(s * (16 + (Math.abs(z) % 3)), z + 5, 1.1 + (Math.abs(z * 7) % 5) * 0.08));
  for (const [x, z, s] of [[-30, 10, 1.6], [-34, -50, 1.8], [32, 30, 1.7], [36, -60, 1.5], [-24, 60, 1.6], [26, 66, 1.8], [-40, -90, 2], [44, -100, 1.9]]) trees.push(kit.btree(x, z, s));
  trees.push(kit.btree(-16, 46, 2.4)); // Leo's tree
  const school = kit.building(-24, -104, { w: 16, h: 8, d: 10, wall: '#c8553d', rows: 2, cols: 5, sign: 'SCHOOL', signFg: '#c8553d', roof: '#8e3b2b' });
  at(box(3, 5, 3, '#c8553d', school), 0, 10.5, -1); at(box(3.6, 0.5, 3.6, '#8e3b2b', school), 0, 13.2, -1);
  kit.building(22, -106, { w: 9, h: 26, d: 9, wall: '#5f7fa8', rows: 10, cols: 3, y0: 2.2, dy: 2.4, ww: 1.8, wh: 1.3, sign: 'OFFICE', signFg: '#2b4c7e', signY: 27.2, signW: 7, signH: 1.6, roof: '#3d5a80' });
  kit.building(0, 76, { yaw: Math.PI, w: 15, h: 7, d: 9, wall: '#7b2cbf', rows: 1, cols: 4, sign: 'KARATE', signBg: '#ffd23f', signFg: '#7b2cbf', roof: '#5a189a' });
  kit.hill(-62, -30, 30, '#5fae4e'); kit.hill(-95, 20, 34, '#63b257'); kit.hill(90, -70, 40, '#63b257');
  const hillY = (x, z) => { const d = Math.hypot(x + 62, z + 30); return d > 30 ? 0 : -3.6 + 0.42 * Math.sqrt(900 - d * d); };
  // the lake and its path
  const lake = mesh(new T.CircleGeometry(14, 48), new T.MeshStandardMaterial({ color: '#3f9de0', roughness: 0.25, metalness: 0.05 }), scene, { cast: false }); lake.rotation.x = -Math.PI / 2; lake.position.set(55, 0.04, -20);
  const ring = mesh(new T.RingGeometry(15, 17.2, 64), '#e3cf9a', scene, { cast: false }); ring.rotation.x = -Math.PI / 2; ring.position.set(55, 0.03, -20);
  // a backyard pool
  at(box(7, 0.5, 0.5, '#f4f4f4'), 19, 0.25, 9.75); at(box(7, 0.5, 0.5, '#f4f4f4'), 19, 0.25, 14.25); at(box(0.5, 0.5, 5, '#f4f4f4'), 15.75, 0.25, 12); at(box(0.5, 0.5, 5, '#f4f4f4'), 22.25, 0.25, 12);
  const water = mesh(new T.PlaneGeometry(6, 4), new T.MeshStandardMaterial({ color: '#39b6f2', emissive: '#1a7fc0', emissiveIntensity: 0.35, roughness: 0.15 }), scene, { cast: false }); water.rotation.x = -Math.PI / 2; water.position.set(19, 0.32, 12);
  // the race banner (faces -z) and the finish tape
  for (const s of [-1, 1]) at(cyl(0.14, 5.6, '#ececec'), s * 3.3, 2.8, -20);
  const banner = kit.sign('THE GREAT RACE', 6.4, 1.4, { bg: '#ffd23f', fg: '#d62828', border: '#d62828', w: 2048, h: 448 }); banner.position.set(0, 4.95, -20); banner.rotation.y = Math.PI;
  const tapeL = group(scene, -3.2, 1.15, -20), tapeR = group(scene, 3.2, 1.15, -20);
  at(box(3.2, 0.12, 0.04, '#e63946', tapeL), 1.6, 0, 0); at(box(3.2, 0.12, 0.04, '#e63946', tapeR), -1.6, 0, 0);
  // the kitchen, far from town
  const KX = 300;
  kit.patch(13, 11, '#c99a63', KX, -0.5, 0.02);
  at(box(13, 6, 0.3, '#f3e3c3'), KX, 3, -5.2); at(box(0.3, 6, 11, '#efd9b0'), KX - 6.5, 3, -0.5); at(box(0.3, 6, 11, '#efd9b0'), KX + 6.5, 3, -0.5);
  const kwin = new T.Mesh(new T.BoxGeometry(3, 2, 0.1), kit.glowMat('#bfe3ff', '#8cc6f4', 0.6)); kwin.position.set(KX - 1, 3.6, -5.0); scene.add(kwin); at(box(3.3, 0.2, 0.25, '#ffffff'), KX - 1, 2.55, -4.95);
  const couch = group(scene, KX - 3.8, 0, -3.2); at(box(3.6, 0.8, 1.5, '#3a6ea5', couch), 0, 0.6, 0); at(box(3.6, 1.2, 0.4, '#335f8f', couch), 0, 1.2, -0.6); for (const s of [-1, 1]) at(box(0.4, 1.0, 1.5, '#335f8f', couch), s * 1.8, 0.7, 0);
  const fridge = group(scene, KX + 4, 0, -4.2); at(box(1.7, 3.4, 1.4, '#f2f4f6', fridge), 0, 1.7, 0);
  const fdoor = group(fridge, 0.85, 0, 0.72); at(box(1.7, 3.3, 0.12, '#e8ebee', fdoor), -0.85, 1.7, 0); at(box(0.12, 1.0, 0.14, '#9aa3ad', fdoor), -1.55, 2.0, 0.1);
  const fbox = new T.Mesh(new T.BoxGeometry(1.4, 3.0, 0.05), kit.glowMat('#fffbe8', '#fff2c0', 0.9)); fbox.position.set(0, 1.7, 0.705); fridge.add(fbox);
  at(box(2.2, 0.12, 1.2, '#8a5a3b'), KX + 0.6, 1.5, -3.4); for (const s of [-1, 1]) at(box(0.12, 1.5, 0.12, '#8a5a3b'), KX + 0.6 + s * 0.95, 0.75, -3.4);

  // ---------------- the people
  const P = kit.blocky;
  const hero = P({ shirt: '#2fbf71', pants: '#26408b', cap: '#e63946', shoes: '#ff7b00', face: 'determined' });
  const leo = P({ shirt: '#ff9f1c', pants: '#3d405b', hair: 'short', hairColor: '#e9c46a', skin: '#ffd9b3', face: 'happy' });
  const nb = P({ shirt: '#9b5de5', pants: '#9b5de5', hair: 'long', hairColor: '#5a3825', skin: '#d9a066', shoes: '#ffffff' });
  const gma = P({ shirt: '#c8b6e2', pants: '#6c6a80', hair: 'bun', hairColor: '#dedee4', glasses: true, cheeks: true, skin: '#f1c9a5', shoes: '#7d5a50' });
  const piz = P({ shirt: '#d62828', pants: '#2b2d42', cap: '#d62828', skin: '#a86b3c' });
  const dad = P({ shirt: '#f1f1f1', tie: '#1d3557', pants: '#3a3a46', hair: 'short', hairColor: '#2a1d14', skin: '#e0ac69', shoes: '#1b1b1b' });
  const kidC = [['#4cc9f0', '#ffbe0b', '#6b4226', '#f2c393'], ['#f72585', '#3a86ff', '#1b1b1b', '#7a4a2a'], ['#b5e48c', '#fb5607', '#e9c46a', '#ffd9b3']];
  const kids = kidC.map(([shirt, backpack, hairColor, skin], i) => P({ shirt, backpack, hair: 'short', hairColor, skin, pants: '#34495e', shoes: ['#e63946', '#ffbe0b', '#3a86ff'][i] }));
  const crowdShirts = ['#e76f51', '#2a9d8f', '#e9c46a', '#264653', '#f4a261', '#8ecae6', '#ff006e', '#8338ec', '#06d6a0', '#ef476f', '#118ab2', '#ffd166', '#90be6d', '#f94144', '#577590', '#f8961e'];
  const skins = ['#f2c393', '#d9a066', '#a86b3c', '#7a4a2a', '#ffe0bd', '#e0ac69'], hairs = ['short', 'long', 'short', 'bun', 'short'], hairCs = ['#2a1d14', '#5a3825', '#e9c46a', '#1b1b1b', '#b5651d'];
  const crowd = crowdShirts.map((shirt, i) => P({ shirt, pants: ['#2b2d42', '#3d405b', '#5c677d', '#1d3557'][i % 4], skin: skins[i % 6], hair: hairs[i % 5], hairColor: hairCs[(i * 3) % 5], cap: i % 7 === 3 ? '#1d3557' : undefined, shoes: ['#2b2b33', '#e63946', '#f4f4f0', '#3a86ff'][i % 4] }));
  const pup = kit.dog();
  const people = [hero, leo, nb, gma, piz, dad, ...kids, ...crowd]; kit.cast = { hero, leo, nb, gma, piz, dad, kids, crowd, pup };
  // props held in hands
  const pizza = group(piz.hand); at(box(0.95, 0.14, 0.95, '#f5e6c8', pizza), 0, -0.05, 0.25); const pzTop = kit.sign('PIZZA', 0.85, 0.85, { bg: '#f5e6c8', fg: '#d62828', w: 256, h: 256, px: 70 }, pizza); pzTop.rotation.x = -Math.PI / 2; pzTop.position.set(0, 0.025, 0.25);
  const brief = group(dad.handL); at(box(0.7, 0.5, 0.18, '#6b4226', brief), 0, -0.28, 0); at(box(0.3, 0.08, 0.06, '#3b2416', brief), 0, -0.01, 0);
  const bag = group(gma.handL); at(box(0.5, 0.42, 0.2, '#b5179e', bag), 0, -0.25, 0); at(box(0.06, 0.25, 0.06, '#7a0f6b', bag), 0, 0.02, 0);
  const leaf = group(leo.headG); at(box(0.34, 0.05, 0.22, '#3fa34d', leaf), 0.1, 0.66, 0.05); leaf.visible = false;
  const leash = mesh(new T.CylinderGeometry(0.03, 0.03, 1, 6), '#b5179e', scene, { cast: false });
  function rope(m, a, b) { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.visible = true; }
  // loose bits: leaves in the wind, splash drops, confetti
  let sd = 3; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const leaves = Array.from({ length: 70 }, (_, i) => { const m = box(0.3, 0.06, 0.2, ['#3fa34d', '#7cc14a', '#e9c46a'][i % 3]); m.userData = { a: rnd(), b: rnd(), c: rnd() }; return m; });
  const drops = Array.from({ length: 34 }, (_, i) => { const m = box(0.22, 0.22, 0.22, i % 3 ? '#bfe8ff' : '#ffffff'); m.userData = { vx: (rnd() - 0.5) * 7, vy: 5 + rnd() * 6, vz: (rnd() - 0.5) * 7 }; return m; });
  const confetti = Array.from({ length: 60 }, (_, i) => { const m = box(0.22, 0.04, 0.14, ['#ffd23f', '#e63946', '#3a86ff', '#06d6a0', '#ff006e'][i % 5]); m.userData = { vx: (rnd() - 0.5) * 8, vy: 6 + rnd() * 7, vz: (rnd() - 0.5) * 5, r: rnd() * 9 }; return m; });
  const loose = [...leaves, ...drops, ...confetti, leash];

  function hideAll() { for (const p of people) p.root.visible = false; pup.root.visible = false; for (const m of loose) m.visible = false; leaf.visible = false; fdoor.rotation.y = 0; tapeL.rotation.y = tapeR.rotation.y = 0; for (const tr of trees) tr.userData.crown.rotation.set(0, 0, 0); moonAt(0, 62, -260); }
  function wind(t, cx, cy, cz, span = 40, k = 1) {
    leaves.forEach((m, i) => { const d = m.userData, x = ((d.a * span + t * (16 + d.b * 10) * k) % span) - span / 2; m.position.set(cx + x, cy + d.b * 9 + Math.sin(t * 3 + i) * 0.8, cz + (d.c - 0.5) * 18); m.rotation.set(t * 7 + i, t * 5, t * 3 + i); m.visible = true; });
    for (const tr of trees) { const c = tr.userData.crown; c.rotation.z = -0.12 * k - 0.1 * k * Math.sin(t * 7 + tr.position.x); c.rotation.x = 0.04 * Math.sin(t * 5 + tr.position.z); }
  }
  function burst(list, t, t0, o) { const dt = t - t0; list.forEach((m) => { if (dt < 0 || dt > (o.life ?? 1.2)) { m.visible = false; return; } const d = m.userData; m.visible = true; m.position.set(o.x + d.vx * dt, Math.max(0.1, o.y + d.vy * dt - 9.8 * 0.5 * dt * dt * (o.g ?? 1)), o.z + d.vz * dt); m.rotation.set(dt * (d.r ?? 6), dt * 4, dt * 3); }); }
  // flying from A to B: faces the way it moves, bobs a little
  function flyAB(p, t, A, B, u, face = 'happy', o = {}) { const x = lerp(A[0], B[0], u), y = lerp(A[1], B[1], u) + Math.sin(t * 3 + (o.ph ?? 0)) * 0.25, z = lerp(A[2], B[2], u); p.place(x, z, Math.atan2(B[0] - A[0], B[2] - A[2]), y).fly(t + (o.ph ?? 0), face, o); return [x, y, z]; }
  const cam = kit.shot, light = kit.light;

  // ---------------- the shots, one per line
  const S = {
    l01(t, u) { kit.sky('night'); moonAt(0, 236, -250); light([0, 0, 12], 40);
      const fl = [[leo, 9.5, 19, -9, 15], [crowd[0], 13, 12, -13, 17], [crowd[1], 16, 6, -4, 14], [kids[0], 8.5, 14, -16, 16], [crowd[2], 10, 20, -2, 13], [crowd[3], 15, 16, -20, 18], [crowd[4], 18, 2, -12, 16]];
      fl.forEach(([p, y, z, x0, d], i) => flyAB(p, t, [x0, y, z], [x0 + d, y + 1, z - 2], u, 'happy', { ph: i * 1.7 }));
      cam({ pos: [0, 1.6, 30], look: [0, 12.5, 6], fov: 54 }, { pos: [0, 1.7, 28.5], look: [0, 12.8, 6], fov: 54 }, u); },
    l02(t, u) { kit.sky('night'); moonAt(-40, 70, -250); light([0, 0, 18], 20);
      hero.place(0, 20, 0).stand(t, 'sad'); hero.pose({ armL: [0.04, 0.08], armR: [0.04, 0.08], nod: 0.3 + 0.04 * Math.sin(t * 2), face: 'sad' });
      [[crowd[5], 6.2, 12, -9, 18], [kids[1], 5.0, 9, -12, 16]].forEach(([p, y, z, x0, d], i) => flyAB(p, t, [x0, y, z], [x0 + d, y + 0.6, z - 1], u, 'happy', { ph: i * 2 }));
      aim(L3([1.7, 1.5, 26.2], [1.4, 1.5, 25.4], ease(u)), [0, 1.95, 20], 44, 0.36); },
    l03(t, u) { kit.sky('night'); moonAt(30, 60, -250); const z = lerp(2, 10, u); light([0, 0, z], 16);
      hero.place(0, z, 0).run(t * 13, 'determined');
      aim([1.1, 1.45, z + 5.4], [0, 1.95, z], 44, 0.36); },
    l04(t, u) { kit.sky('day'); const c = L3([-4, 10, -42], [-17, 11.5, -86], u); light([c[0], 0, c[2] - 6], 24);
      const off = [[0, 0, 0], [-1.3, 0.5, 1.3], [1.2, 0.8, 1.6]];
      kids.forEach((k, i) => { const p = [c[0] + off[i][0], c[1] + off[i][1], c[2] + off[i][2]]; flyAB(k, t, p, [p[0] - 13, p[1] + 2, p[2] - 44], 0, 'happy', { ph: i * 1.3 }); });
      aim([c[0] + 7.5, c[1] + 2.0, c[2] + 9.5], [c[0] - 0.2, c[1] + 1.1, c[2] + 0.6], 46, 0.42); },
    l05(t, u) { kit.sky('day'); const d = L3([4, 8.5, -78], [14, 16, -94], ease(u)); light([d[0], 0, d[2]], 26);
      flyAB(dad, t, d, [d[0] + 10, d[1] + 9.5, d[2] - 15], 0, 'happy');
      aim([d[0] - 4.2, d[1] + 2.2, d[2] + 4.6], [d[0], d[1] + 1.0, d[2]], 46, 0.45); },
    l06(t, u) { kit.sky('day'); light([3, 0, 8], 18);
      // a curve: down the street, then a turn into the window (quadratic Bezier, so the turn is smooth)
      const W0 = [7.47, 2.67, 2.03], A = [3.2, 6.0, 24], B = [3.6, 3.2, 1.0], C = [8.4, 2.45, 2.03], k = cl(u / 0.92), s = ease(k);
      const bz = (q) => [0, 1, 2].map((j) => (1 - q) * (1 - q) * A[j] + 2 * (1 - q) * q * B[j] + q * q * C[j]), p = bz(s), p2 = bz(Math.min(1, s + 0.02));
      if (k < 1 && p[0] < 7.3) flyAB(piz, t, p, [p[0] + (p2[0] - p[0]) * 50, p[1] + (p2[1] - p[1]) * 50, p[2] + (p2[2] - p[2]) * 50 - (s >= 0.98 ? 0.01 : 0)], 0, 'happy');
      const lead = [p[0] + (p2[0] - p[0]) * 1.2, p[1] + 1.0, p[2] + (p2[2] - p[2]) * 1.2];
      aim([-3.2, 3.6, Math.max(p[2], 2.6) + 1.6], L3(lead, [W0[0], W0[1] + 0.3, W0[2]], ease(cl((k - 0.72) / 0.28))), 52, 0.42); },
    l07(t, u) { kit.sky('day'); light([KX, 0, -2], 12);
      const k = ease(cl(u / 0.85)), p = [lerp(KX - 3.8, KX + 3.0, k), lerp(0.35, 1.0, k), lerp(-2.6, -1.9, k)];
      leo.place(p[0], p[2], Math.PI / 2, p[1]).fly(t * 0.5, 'happy', { tilt: 1.45 }); leo.pose({ armL: [3.0, 0.3], armR: [0.4, 0.4], legL: [0.1, 0], legR: [-0.1, 0], nod: -1.1, face: 'happy' });
      fdoor.rotation.y = -1.7 * ease(cl((u - 0.72) / 0.25));
      aim(L3([KX - 2.6, 2.6, 5.4], [KX + 1.0, 2.6, 5.6], ease(u)), [p[0] + 0.4, p[1] + 1.0, p[2] - 0.6], 54, 0.4); },
    l08(t, u) { kit.sky('day'); const nx = lerp(-9, 5, u); light([nx, 0, 6], 20);
      flyAB(nb, t, [nx, 4.6, 6], [nx + 14, 4.9, 6], 0, 'smile', { armL: [0.25, 0.25] });
      pup.place(nx - 1.9, 6.1, Math.PI / 2, 3.5 + Math.sin(t * 4) * 0.25).paddle(t); pup.body.rotation.z = 0.1 * Math.sin(t * 6);
      scene.updateMatrixWorld(true); rope(leash, nb.handL.getWorldPosition(V3()), pup.head.getWorldPosition(V3()).add(V3(0, -0.25, 0)));
      aim([nx - 1.6, 4.4, 15.2], [nx - 0.8, 4.8, 6], 46, 0.42); },
    l09(t, u) { kit.sky('day');
      if (u < 0.55) { const k = u / 0.55, g = [lerp(1.5, 1.2, k), lerp(3.4, 3.9, k), lerp(30, 40, k)]; light([g[0], 0, g[2]], 16);
        flyAB(gma, t, g, [g[0] - 0.3, g[1] + 0.5, g[2] + 10], 0, 'happy', { armL: [0.6, 0.35] });
        aim([g[0] - 2.4, g[1] + 0.7, g[2] + 5.6], [g[0], g[1] + 1.1, g[2] + 0.9], 46, 0.4); }
      else { const k = (u - 0.55) / 0.45, g = [lerp(1.5, 1.0, k), lerp(2.3, 2.7, k), lerp(56, 64, k)]; light([0, 0, 64], 22);
        flyAB(gma, t, g, [g[0] - 0.4, g[1] + 0.6, g[2] + 8], 0, 'happy', { armL: [0.6, 0.35] });
        cam({ pos: [3.0, 3.0, 47], look: [0, 5.0, 72], fov: 46 }, { pos: [2.6, 3.2, 48.5], look: [0, 5.0, 72], fov: 46 }, k); } },
    l10(t, u) { kit.sky('dawn'); light([0, 0, 30], 16);
      hero.place(0, 30, Math.PI).stretch(t, 'determined');
      aim(L3([0.9, 1.7, 24.8], [0.6, 1.7, 25.6], ease(u)), [0, 1.95, 30], 44, 0.38); },
    l11(t, u) { kit.sky('dawn'); const x = lerp(-36, -50, u), y = hillY(x, -30); light([x, y, -30], 16);
      hero.place(x, -30, -Math.PI / 2, y).run(t * 13, 'determined', 1.1);
      const cx = x - 3.4; aim([cx, hillY(cx, -24.8) + 1.3, -24.8], [x, y + 1.95, -30], 46, 0.4); },
    l12(t, u) {
      if (u < 0.34) { kit.sky('dawn'); const k = u / 0.34, x = lerp(-54, -60, k), y = hillY(x, -30); light([x, y, -30], 16);
        hero.place(x, -30, -Math.PI / 2, y).run(t * 12, 'determined');
        const cx = x - 3.4; aim([cx, hillY(cx, -25.8) + 1.4, -25.8], [x, y + 1.95, -30], 46, 0.4); }
      else if (u < 0.67) { kit.sky('day'); const k = (u - 0.34) / 0.33, a = -0.6 + k * 1.2, x = 55 + Math.cos(a) * 16.1, z = -20 + Math.sin(a) * 16.1; light([x, 0, z], 18);
        hero.place(x, z, Math.atan2(-Math.sin(a), Math.cos(a))).run(t * 13, 'determined');
        aim([x + Math.cos(a) * 7, 5.5, z + Math.sin(a) * 7], [x, 1.6, z], 48, 0.36); }
      else { kit.sky('night'); moonAt(-50, 70, -200); const k = (u - 0.67) / 0.33, z = lerp(12, 20, k); light([-4.5, 0, z], 14);
        hero.place(-4.0, z, 0).run(t * 13, 'determined');
        aim([-1.6, 1.5, z + 4.6], [-4.0, 1.95, z], 46, 0.38); } },
    l13(t, u) { kit.sky('day'); light([0, 0, -16], 22);
      const spots = [[-3, -14.5, 1.6], [-1.2, -15.5, 2.4], [1.8, -14.2, 1.3], [3.0, -15.2, 2.8], [-2.2, -12.2, 3.2], [0.2, -12.5, 2.1], [2.2, -11.8, 3.6], [-3.4, -10.5, 2.5], [-0.8, -10.2, 4.0], [1.4, -9.8, 3.0], [3.4, -9.5, 2.2]];
      spots.forEach(([x, z, y], i) => { const p = crowd[i]; p.place(x, z, Math.PI, y + Math.sin(t * 2.5 + i) * 0.2).fly(t + i, 'happy', { tilt: 0.25 }); p.pose({ legL: [0.15 * Math.sin(t * 4 + i), 0.05], legR: [-0.15 * Math.sin(t * 4 + i), 0.05], armL: [0.2, 0.45], armR: [0.2, 0.45], face: 'happy' }); });
      leo.place(-1.8, -16.6, Math.PI, 1.4 + Math.sin(t * 2.5) * 0.2).fly(t, 'happy', { tilt: 0.25 }); leo.pose({ armL: [0.2, 0.5], armR: [0.2, 0.5], face: 'happy' });
      hero.place(0.6, -17.0, Math.PI).stand(t, 'determined');
      aim(L3([0.4, 3.4, -33.5], [0.4, 3.2, -32], ease(u)), [0.4, 2.2, -17], 54, 0.42); },
    l14(t, u) { kit.sky('day'); light([0, 0, -16], 18);
      hero.place(0.6, -17.0, Math.PI).stand(t, 'determined');
      if (u >= 0.55) aim(L3([0.25, 0.75, -19.9], [0.3, 0.72, -19.6], (u - 0.55) / 0.45), [0.6, 0.11, -17.1], 40, 0.4);
      else { hero.place(0.6, -17.0, 0).stand(t, 'sad'); [[crowd[0], -2.6, -14.2, 1.4], [crowd[1], -0.6, -14.8, 2.2], [crowd[2], 1.4, -13.8, 1.2], [crowd[3], 3.3, -14.6, 2.0], [leo, -1.6, -12.4, 2.6]].forEach(([p, x, z, y], i) => { p.place(x, z, Math.PI, y + Math.sin(t * 2.5 + i) * 0.15); (i % 2 ? p.point(t + i) : p.laugh(t + i)); });
        aim(L3([2.4, 2.8, -22.4], [2.3, 2.8, -21.9], u / 0.55), [0.3, 3.3, -14.0], 54, 0.4); } },
    l15(t, u) { kit.sky('storm'); light([0, 0, 2], 26); wind(t, 0, 3, 8, 40, 1.2);
      [[crowd[5], -4.5, 9.5, -2], [crowd[6], 2.5, 12.5, -4], [kids[2], -1.0, 7.4, 3], [crowd[7], 3.6, 9.0, 1], [gma, -2.2, 6.6, 6], [leo, 1.8, 6.8, 5]].forEach(([p, x, y, z], i) => { p.place(x + Math.sin(t * 2 + i) * 0.6, z, Math.PI / 2, y + Math.sin(t * 6 + i) * 0.5).fly(t + i, 'shock'); p.body.rotation.z = Math.sin(t * 7 + i) * 0.55; });
      cam({ pos: [0, 2.6, 16], look: [0, 8, 0], fov: 54 }, { pos: [0, 2.8, 14.8], look: [0, 8.2, 0], fov: 54 }, u); },
    l16(t, u) { kit.sky('storm'); light([0, 0, -4], 24); wind(t, 0, 4, -2, 40, 1.3);
      [[crowd[8], -4.5, 14, -5, 1], [crowd[9], 2, 16, -8, -1], [crowd[10], -1, 12.5, -3, 1], [kids[0], 4, 13.5, -6, -1], [crowd[11], -6, 17, -10, 1], [dad, 5.5, 15.5, -10, -1]].forEach(([p, x, y, z, s], i) => p.place(x + u * 3, z, 0, y - u * 8).tumble(t + i, 'shock', s));
      cam({ pos: [0, 1.4, 10], look: [0, 10, -5], fov: 56 }, { pos: [0, 1.4, 9], look: [0, 8.8, -5], fov: 56 }, u); },
    l17(t, u) { kit.sky('storm'); light([-15, 0, 47], 16); wind(t, -15, 3, 50, 30, 1.0);
      leo.place(-14.2, 47.6, Math.PI, 2.6); leo.body.rotation.set(Math.PI, 0, 0.12 * Math.sin(t * 3));
      leo.pose({ armL: [3.0 + 0.12 * Math.sin(t * 5), 0.25], armR: [2.9 + 0.12 * Math.cos(t * 5), 0.25], legL: [0.3 * Math.sin(t * 9), 0.1], legR: [-0.3 * Math.sin(t * 9), 0.1], face: 'shock' });
      aim(L3([-12.0, 1.4, 53.4], [-12.4, 1.5, 52.4], ease(u)), [-14.2, 2.4, 47.6], 54, 0.4); },
    l18(t, u) { kit.sky('storm'); light([19, 0, 12], 14); wind(t, 19, 1, 14, 30, 0.8);
      const ti = 0.32, k = cl(u / ti);
      if (u < ti) gma.place(19 - 4 * (1 - k), 12, 0, lerp(9, 0.2, k * k)).tumble(t, 'shock', 1);
      else { gma.place(19, 12, -0.5, -0.75).sit(t, 'shock'); gma.pose({ armL: [0.4, 2.6], armR: [0.6, 1.2 + 0.2 * Math.sin(t * 9)], legL: [1.5, 0.12], legR: [1.5, 0.12], face: 'shock' }); }
      const t0 = kit._beatT0 + ti * kit._beatLen; burst(drops, t, t0, { x: 19, y: 0.4, z: 12, life: 1.1 });
      aim(L3([14.6, 2.7, 18.4], [15.3, 2.5, 17.6], ease(u)), [19, 0.7, 12], 46, 0.36); },
    l19(t, u) { kit.sky('storm'); light([0, 0, 4], 12); wind(t, 0, 1, 6, 24, 1.0);
      hero.place(0, 4, 0).stand(t, 'happy'); hero.pose({ armL: [0.05, 0.1], armR: [0.05, 0.1], lean: 0.08, nod: 0.05 * Math.sin(t * 3), face: 'happy' });
      aim(L3([0.7, 1.9, 8.1], [0.45, 1.9, 7.4], ease(u)), [0, 1.95, 4], 40, 0.36); },
    l20(t, u) { kit.sky('storm'); const z = lerp(-4, 6, u); light([0, 0, z], 14); wind(t, 0, 0.5, z + 4, 26, 1.4);
      hero.place(0, z, 0).run(t * 14, 'determined', 1.15); hero.spine.rotation.x = 0.38;
      aim([-2.0, 1.15, z + 4.6], [0, 1.85, z], 46, 0.38); },
    l21(t, u) { kit.sky('day'); light([0, 0, -20], 16);
      const z = u < 0.75 ? lerp(-11, -22, u / 0.75) : -22 - (u - 0.75) * 2, cross = z < -20, k = cross ? cl((-20 - z) / 1.6) : 0;
      tapeL.rotation.y = -1.2 * ease(k); tapeR.rotation.y = 1.2 * ease(k);
      if (u < 0.75) hero.place(0, z, Math.PI).run(t * 13, 'determined'); else hero.place(0, z, Math.PI).cheer(t, 'laugh');
      const tc = kit._beatT0 + (9 / 11) * 0.75 * kit._beatLen; burst(confetti, t, tc, { x: 0, y: 3.5, z: -20, life: 2.2, g: 0.35 });
      aim([1.0, 1.7, -32.5], [0, 1.95, z], 54, 0.42); },
    l22(t, u) { kit.sky('day'); light([0, 0, -12], 30);
      hero.place(0, -23, Math.PI).cheer(t, 'laugh');
      [[crowd[8], -5, -10, 0.4], [crowd[9], 2.5, -6, 2.1], [crowd[10], -1.5, -2, 4.0], [kids[0], 6, -12, 1.0], [crowd[11], -7.5, -15, 5.5], [dad, 1, 2, 0.8], [crowd[5], 9, -4, 2.6], [crowd[6], -10, 0, 3.7]].forEach(([p, x, z, yaw], i) => p.place(x, z, yaw, 0).lie(t + i, i % 2 ? 'shock' : 'sad'));
      cam({ pos: [9, 15, -38], look: [0, 0, -12], fov: 48 }, { pos: [7, 17, -37], look: [0, 0, -11], fov: 48 }, u); },
    l23(t, u) { kit.sky('day'); light([0, 0, -26], 12);
      hero.place(-1.25, -26, Math.PI / 2).stand(t, 'happy'); leo.place(1.25, -26, -Math.PI / 2).stand(t, 'curious'); leaf.visible = true; leo.pose({ armL: [0.05, 0.1], armR: [0.2, 0.15], nod: 0.05, look: 0.1, face: 'curious' });
      aim(L3([-3.4, 2.3, -24.2], [-3.2, 2.25, -24.4], ease(u)), [1.25, 1.95, -26], 48, 0.36); },
    l24(t, u) {
      if (u < 0.55) { kit.sky('day'); light([0, 0, -26], 12); hero.place(-1.25, -26, Math.PI / 2).stand(t, 'determined'); hero.pose({ armL: [0.05, 0.1], armR: [0.6, 0.1], nod: 0.04 * Math.sin(t * 4), face: 'determined' }); leo.place(1.25, -26, -Math.PI / 2).stand(t, 'curious'); leaf.visible = true;
        aim(L3([3.7, 2.3, -28.2], [3.5, 2.25, -27.9], u / 0.55), [-1.25, 1.95, -26], 42, 0.36); }
      else { kit.sky('dawn'); const k = (u - 0.55) / 0.45, x = lerp(-40, -48, k), y = hillY(x, -30); light([x, y, -30], 14); hero.place(x, -30, -Math.PI / 2, y).run(t * 13, 'determined', 1.1);
        const cx = x - 4.5; aim([cx, hillY(cx, -26.5) + 1.0, -26.5], [x, y + 1.95, -30], 44, 0.4); } },
    l25(t, u) { kit.sky('dawn'); light([-5, 0, 1], 16);
      if (u < 0.62) hero.place(-6.6, 0.2, Math.PI / 2).stretch(t, 'happy'); else { hero.place(-6.6, 0.2, Math.PI / 2).stand(t, 'shock'); hero.pose({ armL: [0.1, 0.25], armR: [0.1, 0.25], lean: -0.08, face: 'shock' }); }
      aim(L3([-1.0, 1.9, -2.6], [-1.4, 1.9, -2.2], ease(u)), [-6.6, 2.1, 0.2], 44, 0.38); },
    l26(t, u) { kit.sky('day'); light([0, 0, 4], 30);
      const runners = [...crowd, ...kids, dad, nb, piz, gma, leo];
      runners.forEach((p, i) => { const col = i % 5, row = Math.floor(i / 5), z = -2 + row * 3.2 - u * 7 + (col % 2) * 0.8; p.place(-3.4 + col * 1.7, z, Math.PI).run(t * 12 + i * 0.7, 'determined', 0.9); });
      pup.place(4.2, -1 - u * 7, Math.PI, 0).paddle(t);
      cam({ pos: [0, 7.5, -22], look: [0, 1.5, 2], fov: 48 }, { pos: [0, 6.8, -21], look: [0, 1.6, 1], fov: 48 }, u); },
    l27(t, u) { kit.sky('day'); const z = lerp(0, -5, u); light([0, 0, z], 14);
      [[hero, 0, 0], [leo, -1.7, 1.2], [gma, 1.7, 1.0], [crowd[0], -3.2, 3.2], [crowd[1], 0.2, 3.6], [crowd[2], 3.0, 3.0], [dad, -1.4, 5.2], [kids[1], 1.6, 5.4]].forEach(([p, x, dz], i) => p.place(x, z + dz, Math.PI).run(t * 13 + i, 'determined', 1));
      aim([0.4, 1.35, z - 5.3], [0, 1.95, z], 50, 0.36); },
    l28(t, u) { kit.sky('day'); light([0, 0, -10], 45);
      const runners = [hero, leo, gma, ...crowd, ...kids, dad, nb, piz];
      runners.forEach((p, i) => { const col = i % 5, row = Math.floor(i / 5), z = -6 + row * 3 - u * 9 + (col % 2) * 0.8; p.place(-3.4 + col * 1.7, z, Math.PI).run(t * 12 + i * 0.7, 'determined', 0.9); });
      cam({ pos: [0, 3.2, -18], look: [0, 2.0, 0], fov: 50 }, { pos: [10, 34, -46], look: [0, 0, -6], fov: 52 }, ease(u)); }
  };

  return function frame(t, beat, u) {
    hideAll(); kit._beatT0 = beat.t0; kit._beatLen = beat.t1 - beat.t0;
    (S[beat.line] ?? S.l01)(t, u);
  };
}
