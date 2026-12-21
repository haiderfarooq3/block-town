#!/usr/bin/env node
// The music bed, written in code (no samples, no library). Pick the style with "score" in piece.json:
//   "story" (default): a warm storytime bed that still reads on a phone speaker: a soft pad on every chord, a bell-piano
//     tune, a bass with upper harmonics, a soft clap on 2 and 4, shaker ticks and a light kick. I-V-vi-IV in "key"
//     (semitones above C, default 0) at "bpm" (96 by default). The tune is ours: chord arpeggios, two 4-bar halves.
//   "bounce": the first bed (soft kick, off-beat ticks, a four-chord pluck loop, a round bass at 112 bpm).
// Shots marked "quiet": true keep only the pad; shots marked "wind": true get a wind swell. The last 0.8 s fades out.
//   node tools/score.mjs <piece>   -> <piece>/renders/score.wav (48 kHz stereo)
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const ROOT = path.resolve(process.argv[2]), P = JSON.parse(fs.readFileSync(path.join(ROOT, 'piece.json'), 'utf8')), V = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice.json'), 'utf8'));
const SR = 48000, N = Math.ceil(V.duration * SR), Lb = new Float32Array(N), Rb = new Float32Array(N);
const line = (id) => V.lines.find((l) => l.id === id);
const shots = P.shots.map((b) => ({ ...b, t0: Math.max(0, line(b.line).t0 - 0.06) })); shots[0].t0 = 0; shots.forEach((b, i) => (b.t1 = i + 1 < shots.length ? shots[i + 1].t0 : V.duration));
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 5; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { Lb[i] += v * (1 - pan) * 0.5; Rb[i] += v * (1 + pan) * 0.5; } };
const quiet = (t) => shots.some((s) => s.quiet && t >= s.t0 && t < s.t1);
const STYLE = P.score ?? 'story';

// a note: sum of harmonics, each with its own decay (higher ones die sooner), attack + release
function note(t0, dur, midi, amp, o = {}) {
  const a = o.attack ?? 0.005, r = o.release ?? 0.15, f = hz(midi) * (1 + (o.cents ?? 0) / 1731), s0 = Math.floor(t0 * SR), n = Math.floor((dur + r) * SR), H = o.h ?? [1, 0.3, 0, 0.12], dec = o.decay ?? 0;
  for (let i = 0; i < n; i++) { const t = i / SR, env = Math.min(1, t / a) * (t > dur ? Math.max(0, 1 - (t - dur) / r) : 1); if (env <= 0) continue; let v = 0;
    for (let k = 0; k < H.length; k++) if (H[k]) v += H[k] * Math.sin(2 * Math.PI * f * (k + 1) * t) * (dec ? Math.exp(-t * dec * (1 + 0.7 * k)) : 1);
    add(s0 + i, v * env * amp, o.pan ?? 0); } }
function kick(t0, amp = 0.5) { const s0 = Math.floor(t0 * SR), n = Math.floor(0.28 * SR); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = 45 + 95 * Math.exp(-t * 28); ph += (2 * Math.PI * f) / SR; add(s0 + i, Math.sin(ph) * Math.exp(-t * 11) * amp); } }
function tick(t0, amp = 0.05, pan = 0, len = 0.05, rate = 90) { const s0 = Math.floor(t0 * SR), n = Math.floor(len * SR); let prev = 0; for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1, hp = w - prev; prev = w; add(s0 + i, hp * Math.min(1, i / (0.004 * SR)) * Math.exp(-i / SR * rate) * amp, pan); } }
// a soft clap: three quick noise bursts through a band-pass (two one-pole filters), then a short tail
function clap(t0, amp = 0.2) { const s0 = Math.floor(t0 * SR), n = Math.floor(0.2 * SR); let lo = 0, lo2 = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, w = rnd() * 2 - 1; lo += (w - lo) * 0.45; lo2 += (lo - lo2) * 0.08; const bp = lo - lo2;
    const env = (t < 0.03 ? 0.6 + 0.4 * Math.cos(t * 2 * Math.PI / 0.01) : 1) * Math.exp(-t * (t < 0.03 ? 30 : 22)); add(s0 + i, bp * env * amp, 0.05); } }

// A music track instead of the code-written bed: "music" in piece.json (a path, relative to the piece folder) or the
// BLOCK_TOWN_MUSIC environment variable. Only use a track you have the rights to (for YouTube: the Audio Library in
// YouTube Studio); never commit it with the skill. "musicStart" skips into the track (seconds), the track loops when the
// story is longer, shots marked "quiet" dip it 12 dB, and "music": false keeps the code-written bed.
const TRACK = P.music === false ? null : P.music ? path.resolve(ROOT, P.music) : process.env.BLOCK_TOWN_MUSIC || null;
if (TRACK) {
  if (!fs.existsSync(TRACK)) { console.error(`music file not found: ${TRACK}`); process.exit(1); }
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-stream_loop', '-1', '-ss', String(P.musicStart ?? 0), '-i', TRACK, '-t', V.duration.toFixed(3), '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0 || !r.stdout?.length) { console.error(`could not read the music file: ${TRACK}`); process.exit(1); }
  const f = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 4)), dip = 10 ** (-12 / 20), ramp = 0.25, hush = shots.filter((s) => s.quiet);
  for (let i = 0; i < N && 2 * i + 1 < f.length; i++) {
    const t = i / SR; let g = Math.min(1, i / (0.05 * SR));
    for (const s of hush) { const a = Math.max(0, Math.min(1, (t - s.t0 + ramp) / ramp, (s.t1 + ramp - t) / ramp)); g *= 1 - (1 - dip) * a; }
    Lb[i] = f[2 * i] * g; Rb[i] = f[2 * i + 1] * g;
  }
} else if (STYLE === 'bounce') {
  const bpm = P.bpm ?? 112, beat = 60 / bpm, bars = [[48, [0, 4, 7]], [43, [0, 4, 7]], [45, [0, 3, 7]], [41, [0, 4, 7]]];
  for (let k = 0, t = 0; t < V.duration; k++, t = k * beat / 2) {
    const bi = Math.floor(k / 8) % 4, [root, ch] = bars[bi], b8 = k % 8; if (quiet(t)) continue;
    if (b8 === 0 || b8 === 4) kick(t, 0.42);
    if (b8 % 2 === 1) tick(t, 0.06, b8 % 4 === 1 ? -0.3 : 0.3);
    if (b8 === 0) note(t, beat * 3.6, root - 12, 0.16, { attack: 0.01, release: 0.2, h: [1, 0.5] });
    const arp = [0, 1, 2, 1, 2, 0, 1, 2][b8], oct = b8 >= 4 ? 24 : 12;
    note(t, 0.04, root + ch[arp] + oct, 0.085, { decay: 9, release: 0.25, pan: b8 % 2 ? 0.35 : -0.35, h: [1, 0.15, 0, 0.25] });
  }
} else {
  const bpm = P.bpm ?? 96, beat = 60 / bpm, bar = beat * 4, key = P.key ?? 0;
  // I - V - vi - IV: pad voicings close together around middle C, bass roots, and the tune on an 8th-note grid (null = rest)
  const pads = [[60, 64, 67], [59, 62, 67], [60, 64, 69], [60, 65, 69]], bass = [36, 43, 45, 41];
  const tune = [
    [76, null, 79, null, 84, null, 83, 79], [74, null, 79, null, 83, null, 81, 79], [72, null, 76, null, 81, null, 79, 76], [77, null, 81, null, 84, null, null, null],
    [84, null, 83, 79, 76, null, 79, null], [83, null, 81, 79, 74, null, 79, null], [81, null, 79, 76, 72, null, 76, null], [77, null, 79, null, 81, null, 79, 77]];
  const bell = { attack: 0.004, release: 0.35, decay: 2.4, h: [1, 0.42, 0.16, 0.08] };
  for (let b = 0, t = 0; t < V.duration; b++, t = b * bar) {
    const c = b % 4, hush = quiet(t);
    // pad: two slightly detuned voices per chord tone, slow attack, held through the bar
    for (const [j, m] of pads[c].entries()) for (const cents of [-5, 5]) note(t, bar - 0.05, m + key, hush ? 0.022 : 0.034, { attack: 0.25, release: 0.6, h: [1, 0.32, 0.1], cents, pan: (j - 1) * 0.35 + cents * 0.02 });
    if (hush) continue;
    // bass: beat 1, an 8th pickup into beat 3, beat 3; upper harmonics so a phone speaker still carries it
    for (const [off, len] of [[0, beat * 1.4], [beat * 1.5, beat * 0.4], [beat * 2, beat * 1.7]]) note(t + off, len, bass[c] + key, 0.1, { attack: 0.008, release: 0.12, decay: 0.8, h: [1, 0.7, 0.45, 0.25, 0.12] });
    // the tune (bell-piano), a little to the right
    tune[b % 8].forEach((m, i) => { if (m != null) note(t + i * beat / 2, beat * (tune[b % 8][i + 1] === null ? 0.9 : 0.45), m + key, 0.07, { ...bell, pan: 0.18 }); });
    // drums: light kick on 1 and 3, soft clap on 2 and 4, shaker on the off-beats
    for (let q = 0; q < 4; q++) { if (q % 2 === 0) kick(t + q * beat, 0.3); else clap(t + q * beat, 0.16); tick(t + q * beat + beat / 2, 0.05, q % 2 ? 0.3 : -0.3, 0.06, 70); }
  }
}
// wind under the storm shots: noise through a slow one-pole low-pass, swelling in and out
for (const s of shots.filter((q) => q.wind)) { const s0 = Math.floor(s.t0 * SR), n = Math.floor((s.t1 - s.t0 + 0.4) * SR); let lp = 0, lp2 = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, k = 0.02 + 0.03 * (0.5 + 0.5 * Math.sin(t * 2.3)); lp += (rnd() * 2 - 1 - lp) * k; lp2 += (lp - lp2) * k; const env = Math.min(1, t / 0.3) * Math.min(1, (n / SR - t) / 0.4); add(s0 + i, lp2 * 2.6 * env, Math.sin(t * 0.9) * 0.4); } }
// fade the last 0.8 s so the loop back to the start doesn't click; keep the peak under -1 dBFS
const fade = Math.floor(0.8 * SR); for (let i = Math.max(0, N - fade); i < N; i++) { const g = (N - i) / fade; Lb[i] *= g; Rb[i] *= g; }
let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(Lb[i]), Math.abs(Rb[i])); const norm = pk > 0.89 ? 0.89 / pk : 1;
const out = Buffer.alloc(44 + N * 4); out.write('RIFF', 0); out.writeUInt32LE(36 + N * 4, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22); out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Lb[i] * norm)) * 32000), 44 + i * 4); out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Rb[i] * norm)) * 32000), 46 + i * 4); }
fs.mkdirSync(path.join(ROOT, 'renders'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'renders', 'score.wav'), out);
console.log(`score: ${TRACK ? `track ${path.basename(TRACK)} from ${P.musicStart ?? 0}s` : STYLE}, ${V.duration.toFixed(2)}s, ${shots.length} shots${TRACK ? '' : `, ${P.bpm ?? (STYLE === 'bounce' ? 112 : 96)} bpm`}${norm < 1 ? `, peak trimmed ${(20 * Math.log10(norm)).toFixed(1)} dB` : ''}`);
