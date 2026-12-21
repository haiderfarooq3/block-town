// block-town runtime: one timeline of shots in a blocky 3D town, one shot per voice line (a line may cut inside),
// one bold word on screen at a time on its spoken time, mid-screen, white with a thick dark outline.
import * as T from 'three';
import { makeKit } from './kit3d.js';
import { addBlocky } from './blocky.js';

const P = await (await fetch('/piece/piece.json')).json();
const V = await (await fetch('/piece/voice.json')).json();
const story = await import('/piece/story.js');
const W = P.width ?? 1080, H = P.height ?? 1920, FPS = P.fps ?? 30, U = W / 1080;
const c = document.getElementById('c'); c.width = W; c.height = H;
const ctx = c.getContext('2d');
await Promise.all([document.fonts.load('700 40px Poppins'), document.fonts.load('800 40px Poppins')]);

const lineOf = (id) => { const L = V.lines.find((l) => l.id === id); if (!L) throw new Error('piece.json names voice line "' + id + '" but voice.json has no such line (run voice again)'); return L; };
const beats = P.shots.map((b) => ({ ...b }));
beats.forEach((b, i) => { b.L = lineOf(b.line); b.t0 = i ? Math.max(0, b.L.t0 - (P.cutLead ?? 0.06)) : 0; });
beats.forEach((b, i) => { b.t1 = i + 1 < beats.length ? beats[i + 1].t0 : V.duration; b.i = i; });

const kit = addBlocky(makeKit(T, W, H, { ss: P.ss ?? 1.6, exposure: P.exposure }));
const frame = story.build(T, kit, { P, V, beats }); window.KIT = kit;
const boxes = [];
const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9%]/g, '');
const ease = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };

function outlined(text, x, y, px, fill, align = 'center') {
  ctx.save(); ctx.font = `800 ${Math.round(px)}px Poppins, Arial, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16 * U; ctx.shadowOffsetY = 6 * U;
  ctx.strokeStyle = '#0d0d12'; ctx.lineWidth = px * 0.24; ctx.strokeText(text, x, y);
  ctx.shadowColor = 'transparent'; ctx.fillStyle = fill; ctx.fillText(text, x, y);
  const w = ctx.measureText(text).width; ctx.restore(); return w;
}

function draw(b, t) {
  const u = Math.min(1, Math.max(0, (t - b.t0) / (b.t1 - b.t0)));
  frame(t, b, u);
  kit.render();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(kit.canvas, 0, 0, W, H);
  // captions: one word at a time, on its spoken time; key words of the line in the accent colour
  let cur = null; for (const w of b.L.words) if (w.t0 <= t + 0.02) cur = w;
  const lastWord = b.L.words[b.L.words.length - 1];
  if (cur && !(cur === lastWord && t > cur.t1 + 0.45 && b.i + 1 < beats.length)) {
    const a = ease((t - cur.t0) / 0.08), base = (P.captionPx ?? 124) * U, key = (b.key ?? []).some((k) => norm(k) === norm(cur.w));
    let text = cur.w.replace(/[.,!?;:]+$/, ''); if (P.captionCaps) text = text.toUpperCase();
    ctx.save(); ctx.font = `800 ${Math.round(base)}px Poppins, Arial, sans-serif`; const lim = H * (P.captionY ?? 0.6) + 0.2 * base > H * 0.45 ? 0.74 : 0.88; // the safe zone width, with a little margin (the button column sits on the right of the lower half)
    const fit = Math.min(1, (W * lim) / 1.18 / Math.max(1, ctx.measureText(text).width)); ctx.restore(); // 1.18 = the pop-in scale on a word's first frames
    const px = base * fit * (1 + 0.18 * (1 - a)), y = H * (P.captionY ?? 0.6);
    const w = outlined(text, W / 2, y, px, key ? (P.accent ?? '#ffd23f') : '#ffffff'); boxes.push({ kind: 'caption', text, x: W / 2 - w / 2, y: y - px, w, h: px * 1.2 });
  }
}

window.renderFrame = (t) => {
  t = Math.min(V.duration - 1e-4, Math.max(0, t)); boxes.length = 0;
  let b = beats[0]; for (const q of beats) if (q.t0 <= t) b = q;
  draw(b, t);
};
window.textBoxes = (t) => { window.renderFrame(t); return boxes.map((b) => ({ ...b })); };
window.TIMELINE = { width: W, height: H, fps: FPS, duration: V.duration, frames: Math.ceil(V.duration * FPS),
  shots: beats.map((b) => ({ key: b.line, t0: b.t0, t1: b.t1, type: b.shot ?? '' })), estimated: V.lines.flatMap((l) => l.words).filter((w) => w.est).length > V.lines.flatMap((l) => l.words).length * 0.15 };
const ts = (s) => { const ms = Math.round(s * 1000), p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
window.captionsSrt = () => V.lines.map((l, i) => `${i + 1}\n${ts(l.t0)} --> ${ts(l.t1)}\n${l.text}\n`).join('\n');
window.renderFrame(0);
window.READY = true;
