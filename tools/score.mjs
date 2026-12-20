#!/usr/bin/env node
// The bed: a light, bouncy loop written in code (no samples, no library): soft kick, off-beat tick, marimba-like plucks
// over a four-chord loop, a round bass. Shots marked "wind": true in piece.json get a wind swell under them.
//   node tools/score.mjs <piece>   -> <piece>/renders/score.wav (48 kHz stereo)
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(process.argv[2]), P = JSON.parse(fs.readFileSync(path.join(ROOT, 'piece.json'), 'utf8')), V = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice.json'), 'utf8'));
const SR = 48000, N = Math.ceil(V.duration * SR), Lb = new Float32Array(N), Rb = new Float32Array(N);
const line = (id) => V.lines.find((l) => l.id === id);
const shots = P.shots.map((b) => ({ ...b, t0: Math.max(0, line(b.line).t0 - 0.06) })); shots[0].t0 = 0; shots.forEach((b, i) => (b.t1 = i + 1 < shots.length ? shots[i + 1].t0 : V.duration));
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 5; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { Lb[i] += v * (1 - pan) * 0.5; Rb[i] += v * (1 + pan) * 0.5; } };
function tone(t0, dur, midi, amp, o = {}) { const a = o.attack ?? 0.005, r = o.release ?? 0.15, f = hz(midi), s0 = Math.floor(t0 * SR), n = Math.floor((dur + r) * SR);
  for (let i = 0; i < n; i++) { const t = i / SR, env = Math.min(1, t / a) * (t > dur ? Math.max(0, 1 - (t - dur) / r) : 1) * (o.decay ? Math.exp(-t * o.decay) : 1);
    add(s0 + i, (Math.sin(2 * Math.PI * f * t) + (o.h2 ?? 0.3) * Math.sin(4 * Math.PI * f * t) + (o.h4 ?? 0.12) * Math.sin(8 * Math.PI * f * t)) * env * amp, o.pan ?? 0); } }
function kick(t0, amp = 0.5) { const s0 = Math.floor(t0 * SR), n = Math.floor(0.28 * SR); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = 45 + 95 * Math.exp(-t * 28); ph += (2 * Math.PI * f) / SR; add(s0 + i, Math.sin(ph) * Math.exp(-t * 11) * amp); } }
function tick(t0, amp = 0.05, pan = 0) { const s0 = Math.floor(t0 * SR), n = Math.floor(0.05 * SR); let prev = 0; for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1, hp = w - prev; prev = w; add(s0 + i, hp * Math.exp(-i / SR * 90) * amp, pan); } }
const bpm = P.bpm ?? 112, beat = 60 / bpm, bars = [[48, [0, 4, 7]], [43, [0, 4, 7]], [45, [0, 3, 7]], [41, [0, 4, 7]]];
const quiet = (t) => shots.some((s) => s.quiet && t >= s.t0 && t < s.t1);
for (let k = 0, t = 0; t < V.duration; k++, t = k * beat / 2) {
  const bi = Math.floor(k / 8) % 4, [root, ch] = bars[bi], b8 = k % 8; if (quiet(t)) continue;
  if (b8 === 0 || b8 === 4) kick(t, 0.42);
  if (b8 % 2 === 1) tick(t, 0.06, b8 % 4 === 1 ? -0.3 : 0.3);
  if (b8 === 0) tone(t, beat * 3.6, root - 12, 0.16, { attack: 0.01, release: 0.2, h2: 0.5, h4: 0 });
  const arp = [0, 1, 2, 1, 2, 0, 1, 2][b8], oct = b8 >= 4 ? 24 : 12;
  tone(t, 0.04, root + ch[arp] + oct, 0.085, { decay: 9, release: 0.25, pan: b8 % 2 ? 0.35 : -0.35, h2: 0.15, h4: 0.25 });
}
// wind under the storm shots: noise through a slow one-pole low-pass, swelling in and out
for (const s of shots.filter((q) => q.wind)) { const s0 = Math.floor(s.t0 * SR), n = Math.floor((s.t1 - s.t0 + 0.4) * SR); let lp = 0, lp2 = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, k = 0.02 + 0.03 * (0.5 + 0.5 * Math.sin(t * 2.3)); lp += (rnd() * 2 - 1 - lp) * k; lp2 += (lp - lp2) * k; const env = Math.min(1, t / 0.3) * Math.min(1, (n / SR - t) / 0.4); add(s0 + i, lp2 * 2.6 * env, Math.sin(t * 0.9) * 0.4); } }
const out = Buffer.alloc(44 + N * 4); out.write('RIFF', 0); out.writeUInt32LE(36 + N * 4, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22); out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Lb[i])) * 32000), 44 + i * 4); out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Rb[i])) * 32000), 46 + i * 4); }
fs.mkdirSync(path.join(ROOT, 'renders'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'renders', 'score.wav'), out); console.log(`score: ${V.duration.toFixed(2)}s, ${shots.length} shots, ${bpm} bpm`);
