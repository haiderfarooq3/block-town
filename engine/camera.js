// Camera helpers. They keep faces where a viewer can read them: big enough for a phone, above the caption, in the light.
// Every helper takes u (0 to 1, the progress of the shot) and moves in a little on its own. Call it last in a shot.
export function addCamera(kit) {
  const { T, camera } = kit, ease = kit.ease, lerp = kit.lerp, cl = (v) => Math.min(1, Math.max(0, v));
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), vec = (a) => (Array.isArray(a) ? V(...a) : a.isVector3 ? a.clone() : a.root ? headOf(a).c : a.getWorldPosition(V()));

  // camera at pos, turned so target sits in the middle across and s of the way down the frame (0 = top, 1 = bottom)
  function aim(pos, target, fov = 46, s = 0.4) {
    camera.up.set(0, 1, 0); camera.position.set(pos[0], pos[1], pos[2]); camera.fov = fov; camera.updateProjectionMatrix();
    const d = V(target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]).normalize(), r = d.clone().cross(V(0, 1, 0)).normalize(), up = r.clone().cross(d).normalize();
    const a = Math.atan((0.5 - s) * 2 * Math.tan((fov * Math.PI) / 360)), look = d.multiplyScalar(Math.cos(a)).addScaledVector(up, -Math.sin(a));
    camera.lookAt(pos[0] + look.x * 10, pos[1] + look.y * 10, pos[2] + look.z * 10);
  }
  // a head in world space: centre, width, and the way the face points
  function headOf(p) {
    p.headG.updateWorldMatrix(true, false); const m = p.headG.matrixWorld;
    return { c: V(0, 0.27, 0).applyMatrix4(m), w: 0.56 * V().setFromMatrixScale(m).x, f: V(0, 0, 1).transformDirection(m) };
  }
  const distFor = (width, size, fov) => width / (size * 2 * Math.tan((fov * Math.PI) / 360) * camera.aspect);

  // closeUp(person, u): the face fills `size` of the frame width. yaw turns the camera around the head (0 = straight on,
  // 0.35 = a light three-quarter view, negative = the other side); push is how much closer it gets during the shot.
  function closeUp(p, u = 0, o = {}) {
    const h = headOf(p), fov = o.fov ?? 34, d = distFor(h.w, o.size ?? 0.42, fov) * (1 - (o.push ?? 0.08) * ease(cl(u))), a = Math.atan2(h.f.x, h.f.z) + (o.yaw ?? 0.35), e = o.pitch ?? 0.03;
    aim([h.c.x + Math.sin(a) * Math.cos(e) * d, h.c.y + Math.sin(e) * d, h.c.z + Math.cos(a) * Math.cos(e) * d], h.c.toArray(), fov, o.s ?? 0.4);
  }
  // follow(person, u): moves with a running or walking person without copying the bounce. yaw 0 = in front, 1.57 = from
  // the side, 3.14 = from behind; dist and h (height above the head) in units.
  function follow(p, u = 0, o = {}) {
    p.root.updateWorldMatrix(true, false); const c = p.root.getWorldPosition(V()), k = p.root.scale.y, f = V(0, 0, 1).transformDirection(p.root.matrixWorld);
    const a = Math.atan2(f.x, f.z) + (o.yaw ?? 0.45), d = (o.dist ?? 4.6) * (1 - (o.push ?? 0.06) * ease(cl(u))), y = c.y + 1.97 * k;
    aim([c.x + Math.sin(a) * d, y + (o.h ?? 0.15), c.z + Math.cos(a) * d], [c.x, y, c.z], o.fov ?? 44, o.s ?? 0.39);
  }
  // twoShot(a, b, u): both faces in the frame, seen from the side; side picks which side, yaw swings it towards b
  function twoShot(a, b, u = 0, o = {}) {
    const A = vec(a), B = vec(b), mid = A.clone().add(B).multiplyScalar(0.5), ab = B.clone().sub(A), L = Math.hypot(ab.x, ab.z), fov = o.fov ?? 38;
    const n = Math.atan2(ab.x, ab.z) + (o.side ?? 1) * Math.PI / 2 + (o.yaw ?? 0), d = Math.max(2.6, distFor(L * Math.abs(Math.cos(o.yaw ?? 0)) + (o.room ?? 1.25), 1, fov)) * (1 - (o.push ?? 0.06) * ease(cl(u)));
    aim([mid.x + Math.sin(n) * d, mid.y + (o.h ?? 0.12), mid.z + Math.cos(n) * d], mid.toArray(), fov, o.s ?? 0.4);
  }
  // over(near, far, u): over the near person's shoulder to the far person's face; side = which shoulder. The camera
  // steps out sideways just far enough that the near head stays at the edge and never covers the far face.
  function over(near, far, u = 0, o = {}) {
    const A = vec(near), B = vec(far), d = A.clone().sub(B); d.y = 0; const L = Math.max(0.8, d.length()); d.normalize(); const r = V(d.z, 0, -d.x), back = o.back ?? 1.5, need = 0.5 + (0.36 * back) / (L + back), sd = (o.side ?? 1) * Math.max(o.out ?? 0, (need * Math.hypot(L + back, need * 1.6)) / L);
    const pos = A.clone().addScaledVector(d, back * (1 - (o.push ?? 0.12) * ease(cl(u)))).addScaledVector(r, sd); pos.y = Math.max(A.y, B.y) + (o.h ?? 0.18);
    aim(pos.toArray(), B.toArray(), o.fov ?? 36, o.s ?? 0.4);
  }
  // insert(object, u): one thing fills the frame (a sign, a shoe, a cup). size = share of the frame width it takes
  function insert(obj, u = 0, o = {}) {
    let c, w, hh; if (Array.isArray(obj)) { c = V(...obj); w = o.w ?? 1; hh = o.hgt ?? w; } else { obj.updateWorldMatrix(true, true); const b = new T.Box3().setFromObject(obj), q = b.getSize(V()); c = b.getCenter(V()); w = o.w ?? Math.max(q.x, q.z); hh = o.hgt ?? q.y; }
    const fov = o.fov ?? 34, d = Math.max(distFor(w, o.size ?? 0.62, fov), distFor(hh, (o.size ?? 0.62) / camera.aspect, fov) ) * (1 - (o.push ?? 0.08) * ease(cl(u))), a = o.yaw ?? 0, e = o.pitch ?? 0.25;
    aim([c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d], c.toArray(), fov, o.s ?? 0.4);
  }
  // wide([x, y, z], u): a place, seen from yaw at dist and height h; to: { yaw, dist, h } is where the move ends
  function wide(target, u = 0, o = {}) {
    const c = vec(target), e = ease(cl(u)), t = o.to ?? {}, yaw = lerp(o.yaw ?? 0, t.yaw ?? o.yaw ?? 0, e), dist = lerp(o.dist ?? 16, t.dist ?? (o.dist ?? 16) * 0.93, e), h = lerp(o.h ?? 3, t.h ?? o.h ?? 3, e);
    aim([c.x + Math.sin(yaw) * dist, c.y + h, c.z + Math.cos(yaw) * dist], c.toArray(), o.fov ?? 46, o.s ?? 0.42);
  }
  // after a camera call: a knock (something heavy lands) or a quick punch in (a key word)
  function shake(t, t0, amp = 0.1, dur = 0.35) { const k = (t - t0) / dur; if (k < 0 || k > 1) return; const a = amp * (1 - k) ** 2; camera.position.x += Math.sin(t * 91) * a; camera.position.y += Math.cos(t * 77) * a; camera.rotateZ(Math.sin(t * 63) * a * 0.12); }
  function punch(t, t0, k = 0.12, dur = 0.16) { const q = cl((t - t0) / dur); if (q <= 0) return; camera.fov *= 1 - k * (1 - (1 - q) ** 3); camera.updateProjectionMatrix(); }

  // for `check`: every head on screen (box in 0..1 of the frame, how far it turns to the camera, whether something covers it)
  const ray = new T.Raycaster();
  function heads(withBlocker = false) {
    camera.updateMatrixWorld(); const out = [], cam = camera.getWorldPosition(V());
    for (const p of kit.people ?? []) {
      let v = true; for (let q = p.root; q; q = q.parent) if (!q.visible) { v = false; break; } if (!v) continue;
      const h = headOf(p), n = h.c.clone().project(camera); if (n.z > 1 || n.z < -1) continue; const to = cam.clone().sub(h.c), d = to.length(), hh = h.w / (2 * d * Math.tan((camera.fov * Math.PI) / 360)), hw = hh / camera.aspect, x = (n.x + 1) / 2, y = (1 - n.y) / 2;
      if (hh < 0.02 || x < -hw / 2 || x > 1 + hw / 2 || y < -hh / 2 || y > 1 + hh / 2) continue;
      const facing = h.f.dot(to.clone().divideScalar(d)); let covered = false, by = null;
      if (hh > 0.05) { const face = h.c.clone().addScaledVector(h.f, h.w * 0.52); ray.set(cam, face.clone().sub(cam).normalize()); ray.camera = camera; ray.far = face.distanceTo(cam) - 0.06; const hit = ray.intersectObjects(kit.scene.children, true).find((q) => { if (q.object.isSprite || q.object.isPoints || q.object.material?.transparent) return false; for (let g = q.object; g; g = g.parent) if (!g.visible || g === p.headG) return false; return true; }); covered = !!hit; by = hit?.object; }
      out.push({ x: x - hw / 2, y: y - hh / 2, w: hw, h: hh, facing, covered, skin: p.skin, face: p.face?.kind, ...(withBlocker ? { by } : {}) });
    }
    return out.sort((a, b) => b.h - a.h);
  }
  return Object.assign(kit, { aim, headOf, closeUp, follow, twoShot, over, insert, wide, shake, punch, heads });
}
