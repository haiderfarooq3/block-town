// block-town runtime: one timeline of shots in a blocky 3D town, one shot per voice line (a line may cut inside),
// one bold word on screen at a time on its spoken time, in capitals with a thick dark outline.
import * as T from 'three';
import { makeKit } from './kit3d.js';
import { addBlocky } from './blocky.js';

const P = await (await fetch('/piece/piece.json')).json();
const V = await (await fetch('/piece/voice.json')).json();
const story = await import('/piece/story.js');
const W = P.width ?? 1080, H = P.height ?? 1920, FPS = P.fps ?? 30, U = W / 1080;
const c = document.getElementById('c'); c.width = W; c.height = H;
const ctx = c.getContext('2d', { willReadFrequently: false });
await Promise.all([document.fonts.load('700 40px Poppins'), document.fonts.load('800 40px Poppins')]);

const lineOf = (id) => { const L = V.lines.find((l) => l.id === id); if (!L) throw new Error('piece.json names voice line "' + id + '" but voice.json has no such line (run voice again)'); return L; };
const beats = P.shots.map((b) => ({ ...b }));
beats.forEach((b, i) => { b.L = lineOf(b.line); b.t0 = i ? Math.max(0, b.L.t0 - (P.cutLead ?? 0.06)) : 0; });
beats.forEach((b, i) => { b.t1 = i + 1 < beats.length ? beats[i + 1].t0 : V.duration; b.i = i; });

// caption look. The default follows the trend: capitals, yellow, the key words of a line in green, at 66% of the height.
// A piece that sets its own "accent" (the first pieces did) keeps white words with the key words in that colour.
const OWN = P.accent != null && P.captionStyle !== 'trend', CAP = { base: OWN ? '#ffffff' : P.captionColor ?? '#ffe53d', key: OWN ? P.accent : P.captionKey ?? '#5dff4f', caps: P.captionCaps ?? !OWN, px: P.captionPx ?? (OWN ? 124 : 116), y: P.captionY ?? (OWN ? 0.6 : 0.66) };

const kit = addBlocky(makeKit(T, W, H, { ss: Math.min(P.ss ?? 1.35, 1.35), sunSide: P.sunSide, sunHeight: P.sunHeight, post: { ao: P.ao } }));
// for stories: word('l04', 2) = when word 2 of that line is spoken (-1 = the last word), line('l04') = the line itself
const word = (id, i = 0) => { const w = lineOf(id).words; return w[Math.max(0, Math.min(w.length - 1, i < 0 ? w.length + i : i))].t0; };
const frame = story.build(T, kit, { P, V, beats, word, line: lineOf }); window.KIT = kit;
const boxes = [];
const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9%]/g, '');
const ease = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const uOf = (b, t) => Math.min(1, Math.max(0, (t - b.t0) / (b.t1 - b.t0)));
const pose = (b, t) => { kit.begin(); frame(t, b, uOf(b, t)); };

// the cuts: where the camera jumps, inside a beat too. The key light is fixed to the camera of each cut (faces stay lit,
// shadows never crawl), and a shot whose camera stands still gets a slow push in, so nothing on screen is ever frozen.
const cuts = [];
for (const b of beats) {
  let p = null, q = null, cur = null; const N = Math.max(3, Math.ceil((b.t1 - b.t0) / 0.1));
  for (let i = 0; i < N; i++) {
    const t = b.t0 + ((i + 0.02) * (b.t1 - b.t0)) / N; pose(b, t); const cp = kit.camera.position.clone(), cq = kit.camera.quaternion.clone();
    if (!p || cp.distanceTo(p) > 2.6 || cq.angleTo(q) > 0.55) { if (cur) cur.t1 = t; cur = { t0: i ? t : b.t0, t1: b.t1, yaw: kit.camYaw(), beat: b.i, path: 0, turn: 0, fov: kit.camera.fov }; cuts.push(cur); } else { cur.path += cp.distanceTo(p); cur.turn += cq.angleTo(q) + Math.abs(kit.camera.fov - cur.lastFov) * 0.02; }
    cur.lastFov = kit.camera.fov; p = cp; q = cq;
  }
}
// tighten each inside cut to the frame it really happens on
for (const k of cuts) { const b = beats[k.beat]; if (k.t0 === b.t0) continue; let lo = k.t0 - (b.t1 - b.t0) / Math.max(3, Math.ceil((b.t1 - b.t0) / 0.1)), hi = k.t0; pose(b, hi); const ref = kit.camera.position.clone(); for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; pose(b, mid); if (kit.camera.position.distanceTo(ref) < 1.6) hi = mid; else lo = mid; } k.t0 = hi; const prev = cuts[cuts.indexOf(k) - 1]; if (prev) prev.t1 = hi; }
for (const k of cuts) k.still = k.path < 0.12 && k.turn < 0.03;

function outlined(text, x, y, px, fill, align = 'center') {
  ctx.save(); ctx.font = `800 ${Math.round(px)}px Poppins, Arial, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 16 * U; ctx.shadowOffsetY = 6 * U;
  ctx.strokeStyle = '#0d0d12'; ctx.lineWidth = px * 0.25; ctx.strokeText(text, x, y);
  ctx.shadowColor = 'transparent'; ctx.fillStyle = fill; ctx.fillText(text, x, y);
  const w = ctx.measureText(text).width; ctx.restore(); return w;
}

function draw(b, t) {
  let k = cuts[0]; for (const q of cuts) if (q.t0 <= t + 1e-6) k = q;
  pose(b, t); kit.setSunYaw(k.yaw);
  if (k.still && P.push !== false) { kit.camera.fov *= 1 - 0.045 * ease((t - k.t0) / Math.max(0.4, k.t1 - k.t0)); kit.camera.updateProjectionMatrix(); }
  kit.end(t); kit.render();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(kit.canvas, 0, 0, W, H);
  // captions: one word at a time, on its spoken time; key words of the line in the accent colour
  let cur = b === beats[0] ? b.L.words[0] : null; for (const w of b.L.words) if (w.t0 <= t + 0.02) cur = w; // the very first word is up from frame 1
  const lastWord = b.L.words[b.L.words.length - 1];
  if (cur && !(cur === lastWord && t > cur.t1 + (b.captionTail ?? (b.i + 1 < beats.length ? 0.45 : Infinity)))) {
    const a = cur === beats[0].L.words[0] ? 1 : ease((t - cur.t0) / 0.08), base = CAP.px * U, key = (b.key ?? []).some((q) => norm(q) === norm(cur.w));
    let text = cur.w.replace(/[.,!?;:]+$/, ''); if (CAP.caps) text = text.toUpperCase();
    ctx.save(); ctx.font = `800 ${Math.round(base)}px Poppins, Arial, sans-serif`; const cy = b.captionY ?? CAP.y, lim = H * cy + 0.2 * base > H * 0.45 ? 0.74 : 0.88; // the safe zone width, with a little margin (the button column sits on the right of the lower half)
    const fit = Math.min(1, (W * lim) / 1.18 / Math.max(1, ctx.measureText(text).width)); ctx.restore(); // 1.18 = the pop-in scale on a word's first frames
    const px = base * fit * (1 + 0.18 * (1 - a)), y = H * cy;
    const w = outlined(text, W / 2, y, px, key ? CAP.key : CAP.base); boxes.push({ kind: 'caption', text, word: cur.w, x: W / 2 - w / 2, y: y - px, w, h: px * 1.2 });
  }
}

window.renderFrame = (t) => {
  t = Math.min(V.duration - 1e-4, Math.max(0, t)); boxes.length = 0;
  let b = beats[0]; for (const q of beats) if (q.t0 <= t) b = q;
  draw(b, t); return b;
};
window.textBoxes = (t) => { window.renderFrame(t); return boxes.map((b) => ({ ...b })); };
// for `check`: the words and the heads on screen at t, and how bright the skin of the biggest face is. Only skin-like
// pixels of the lower half of the head count, so hair, a cap or something in front of the face is not mistaken for a
// dark face, and brown skin is judged against its own colour.
window.look = (t) => {
  const b = window.renderFrame(t), heads = kit.heads().slice(0, 6), f = heads.find((h) => h.facing > 0.3 && !h.covered); let luma = null, dim = false;
  if (f && f.h > 0.05) { const x = Math.max(0, Math.round((f.x + f.w * 0.2) * W)), y = Math.max(0, Math.round((f.y + f.h * 0.42) * H)), w = Math.min(W - x, Math.round(f.w * 0.6 * W)), h = Math.min(H - y, Math.round(f.h * 0.46 * H)); if (w > 4 && h > 4) { const d = ctx.getImageData(x, y, w, h).data; const L = []; let n = 0; const lum = (r, g, q) => 0.2126 * r + 0.7152 * g + 0.0722 * q; for (let i = 0; i < d.length; i += 28) { const r = d[i], g = d[i + 1], q = d[i + 2]; n++; if (r >= g && g >= q * 0.9 && r < g * 2 && r - q > 5) L.push(lum(r, g, q)); }
    if (L.length > n * 0.2) { L.sort((p, q) => p - q); luma = L[Math.floor(L.length * 0.7)]; const c = parseInt(String(f.skin ?? '#f2c393').slice(1), 16); dim = luma < Math.min(62, 0.55 * lum(c >> 16, (c >> 8) & 255, c & 255)); } } }
  return { line: b.line, faceOff: !!b.faceOff, captions: boxes.map((q) => ({ ...q })), heads, luma, dim };
};
window.TIMELINE = { width: W, height: H, fps: FPS, duration: V.duration, frames: Math.ceil(V.duration * FPS), captionStyle: OWN ? 'own' : 'trend', cuts: cuts.map((k) => ({ t0: k.t0, t1: k.t1, line: beats[k.beat].line })),
  words: beats.flatMap((b) => b.L.words.map((w) => ({ w: w.w, t0: w.t0, t1: w.t1, line: b.line, est: !!w.est }))),
  shots: beats.map((b) => ({ key: b.line, t0: b.t0, t1: b.t1, type: b.shot ?? '' })), estimated: V.lines.flatMap((l) => l.words).filter((w) => w.est).length > V.lines.flatMap((l) => l.words).length * 0.35 };
const ts = (s) => { const ms = Math.round(s * 1000), p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
window.captionsSrt = () => V.lines.map((l, i) => `${i + 1}\n${ts(l.t0)} --> ${ts(l.t1)}\n${l.text}\n`).join('\n');
window.renderFrame(0);
window.READY = true;
