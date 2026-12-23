// Sound effects for the mix, all made in code (no samples). Two kinds of cues:
//   automatic  every "huss, huss, huss" line gets soft running steps and a breath in time with the words
//              (piece.json "autoSfx": false turns this off)
//   by hand    piece.json, on a shot:  "sfx": [["pop", 0.2], ["thud", "w3"], ["cheer", "w-1", -4]]
//              [name, when, dB]: when = seconds after the shot starts, or "w3" = when word 3 of the line starts
//              ("w-1" = the last word). dB is optional (0 = normal, -6 = softer).
// names: pop whoosh boing thud ding sparkle step breath cheer splash slurp glug pour plop ring horn truckhorn bell bat stumps dhol tick
//        sneak (tiptoe on strings) rip (paper tears) coins print (a bill machine) chirp (a cricket at night)
//        clockbell (a big tower bell, one strike) rocket (a firework going up) firework (the bang and its crackle)
//        pages (a thumb over a calendar) windup (the key of a wind-up clock) rain (one and a half seconds)
//        hic (one hiccup) achoo (breath in, the sneeze itself comes 0.36 s after the start) baa (a goat)
//   usage: node tools/sfx.mjs <piece>   writes <piece>/renders/sfx.wav (mix.mjs does this on its own)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const SR = 48000, TAU = Math.PI * 2;
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
// a state-variable band filter over noise, its centre moving with time
function noiseBand(b, f0, q, gain, seed = 1) { const r = rng(seed); let lo = 0, bp = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, f = 2 * Math.sin(Math.PI * Math.min(0.24, f0(t) / SR)), n = r() * 2 - 1; lo += f * bp; const hi = n - lo - bp / q; bp += f * hi; b[i] += bp * gain(t); } return b; }
function tone(b, f, gain, shape = Math.sin) { let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; ph += (TAU * f(t)) / SR; b[i] += shape(ph) * gain(t); } return b; }
const saw = (p) => { let v = 0; for (let k = 1; k <= 7; k++) v += Math.sin(p * k) / k; return v * 0.55; };
const add = (b, s, at, g = 1) => { const o = Math.round(at * SR); for (let i = 0; i < s.length && o + i < b.length; i++) if (o + i >= 0) b[o + i] += s[i] * g; return b; };
// the same band filter over a sound that is already there: two of these make a vowel
function band(src, f0, q, gain = () => 1) { const b = new Float32Array(src.length); let lo = 0, bp = 0; for (let i = 0; i < src.length; i++) { const t = i / SR, f = 2 * Math.sin(Math.PI * Math.min(0.24, f0(t) / SR)); lo += f * bp; const hi = src[i] - lo - bp / q; bp += f * hi; b[i] = (bp / q) * gain(t); } return b; }
const MAKE = {
  pop: () => tone(buf(0.12), (t) => 380 + 5200 * t, (t) => env(t, 0.003, 0.028)),
  whoosh: () => noiseBand(buf(0.42), (t) => 500 + 2300 * Math.sin(Math.min(1, t / 0.36) * Math.PI), 1.6, (t) => 0.8 * Math.sin(Math.min(1, t / 0.4) * Math.PI) ** 2, 3),
  boing: () => tone(buf(0.5), (t) => 210 + 150 * Math.exp(-t * 5) * Math.sin(t * 58) + 130 * t, (t) => env(t, 0.004, 0.14), (p) => Math.sin(p) + 0.35 * Math.sin(2 * p) + 0.15 * Math.sin(3 * p)),
  thud: () => noiseBand(tone(buf(0.4), (t) => 48 + 100 * Math.exp(-t * 26), (t) => env(t, 0.002, 0.09)), () => 700, 0.8, (t) => 0.5 * env(t, 0.001, 0.018), 5),
  ding: () => { const b = buf(1.3); for (const [k, g, d] of [[1, 1, 0.42], [2.01, 0.5, 0.25], [2.98, 0.28, 0.16], [4.2, 0.14, 0.08]]) tone(b, () => 1318.5 * k, (t) => g * env(t, 0.002, d)); return b; },
  sparkle: () => { const b = buf(1.0); [1568, 1976, 2349, 3136].forEach((f, i) => add(b, tone(buf(0.5), () => f, (t) => 0.7 * env(t, 0.003, 0.12)), i * 0.07)); return b; },
  step: () => noiseBand(tone(buf(0.12), (t) => 70 + 60 * Math.exp(-t * 60), (t) => 0.7 * env(t, 0.002, 0.026)), () => 950, 0.9, (t) => 0.55 * env(t, 0.002, 0.017), 7),
  breath: () => noiseBand(buf(0.2), (t) => 1500 + 900 * Math.sin((t / 0.2) * Math.PI), 1.1, (t) => 0.5 * Math.sin((Math.min(t, 0.2) / 0.2) * Math.PI) ** 1.5, 11),
  cheer: () => { const b = buf(2.0), r = rng(21), g = (t) => Math.min(1, t / 0.18) * (t > 1.1 ? Math.max(0, 1 - (t - 1.1) / 0.9) : 1); for (let v = 0; v < 26; v++) { const f = 210 + r() * 330, w = 3 + r() * 4, p = r() * 6, d = r() * 0.25; tone(b, (t) => f * (1 + 0.06 * Math.sin(t * w + p) + 0.12 * Math.min(1, t * 2)), (t) => (t < d ? 0 : 0.045 * g(t) * (0.6 + 0.4 * Math.sin(t * (9 + w) + p))), saw); } noiseBand(b, () => 1700, 0.7, (t) => 0.3 * g(t), 23); return b; },
  splash: () => { const b = noiseBand(buf(0.9), (t) => 3400 - 2300 * Math.min(1, t * 2), 0.8, (t) => env(t, 0.006, 0.16), 31), r = rng(8); for (let i = 0; i < 9; i++) add(b, tone(buf(0.08), (t) => 500 + r() * 60 + 4000 * t, (t) => 0.22 * env(t, 0.003, 0.02)), 0.12 + r() * 0.5); return b; },
  slurp: () => noiseBand(buf(0.42), (t) => 600 + 3200 * (t / 0.42) ** 2, 5, (t) => 0.55 * Math.sin((Math.min(t, 0.42) / 0.42) * Math.PI) * (0.65 + 0.35 * Math.sin(t * 190)), 41),
  // drinking: one gulp, tea or water poured into a glass, something small dropped into it; and an old telephone
  glug: () => noiseBand(tone(buf(0.28), (t) => 185 + 420 * t + 1700 * t * t, (t) => env(t, 0.016, 0.06), (p) => Math.sin(p) + 0.28 * Math.sin(2 * p)), (t) => 420 + 900 * t, 3, (t) => 0.2 * env(t, 0.012, 0.045), 43),
  pour: () => noiseBand(buf(0.8), (t) => 1000 + 1100 * t + 240 * Math.sin(t * 47), 2.4, (t) => 0.5 * Math.min(1, t / 0.05) * Math.min(1, (0.8 - t) / 0.12) * (0.7 + 0.3 * Math.sin(t * 61)), 45),
  plop: () => noiseBand(tone(buf(0.22), (t) => 330 + 480 * t + 2800 * t * t, (t) => env(t, 0.004, 0.036)), () => 2600, 0.9, (t) => 0.22 * env(t, 0.001, 0.018), 47),
  ring: () => { const b = buf(0.95); for (const at of [0, 0.46]) { const s = buf(0.36), g = (t) => Math.min(1, t / 0.01) * Math.min(1, Math.max(0, 0.36 - t) / 0.05) * (0.6 + 0.4 * Math.sin(t * TAU * 22)); for (const [f, k] of [[1180, 0.5], [1490, 0.4], [2950, 0.14]]) tone(s, () => f, (t) => k * g(t)); add(b, s, at); } return b; },
  horn: () => { const b = buf(0.5); for (const at of [0, 0.2]) { const s = buf(0.15), g = (t) => Math.min(1, t / 0.008) * Math.min(1, (0.15 - t) / 0.02); tone(s, () => 430, (t) => 0.5 * g(t), saw); tone(s, () => 542, (t) => 0.4 * g(t), saw); add(b, s, at); } return b; },
  truckhorn: () => { const b = buf(1.5); [[0, 440, 0.13], [0.15, 554, 0.13], [0.3, 659, 0.13], [0.45, 880, 0.2], [0.68, 659, 0.13], [0.83, 880, 0.42]].forEach(([at, f, d]) => { const s = buf(d + 0.03), g = (t) => Math.min(1, t / 0.012) * Math.min(1, Math.max(0, d - t) / 0.03); tone(s, () => f, (t) => 0.45 * g(t), saw); tone(s, () => f * 1.26, (t) => 0.25 * g(t), saw); add(b, s, at); }); return b; },
  bell: () => { const b = buf(0.9); for (const at of [0, 0.13]) { const s = buf(0.6); for (const [f, g, d] of [[2620, 0.7, 0.16], [3910, 0.5, 0.11], [5480, 0.3, 0.06]]) tone(s, () => f, (t) => g * env(t, 0.001, d)); add(b, s, at, 0.8); } return b; },
  bat: () => { const b = noiseBand(buf(0.2), () => 2600, 0.8, (t) => 0.9 * env(t, 0.0005, 0.006), 51); for (const [f, g, d] of [[620, 1, 0.03], [1240, 0.6, 0.02], [2150, 0.35, 0.012]]) tone(b, () => f, (t) => g * env(t, 0.0005, d)); return b; },
  stumps: () => { const b = buf(0.8), r = rng(61); for (let i = 0; i < 6; i++) { const f = 760 + r() * 640, s = buf(0.14); tone(s, () => f, (t) => env(t, 0.0006, 0.022)); tone(s, () => f * 2.4, (t) => 0.4 * env(t, 0.0006, 0.011)); add(b, s, [0, 0.035, 0.09, 0.2, 0.31, 0.46][i], [1, 0.8, 0.7, 0.45, 0.35, 0.22][i]); } return b; },
  dhol: () => { const b = buf(1.3); [[0, 1, 0], [0.18, 0.5, 1], [0.3, 0.5, 1], [0.42, 0.9, 0], [0.6, 0.5, 1], [0.72, 1, 0], [0.84, 0.6, 1]].forEach(([at, g, hi]) => { const s = buf(0.34); if (hi) { tone(s, () => 420, (t) => 0.7 * env(t, 0.001, 0.03)); noiseBand(s, () => 2400, 1, (t) => 0.4 * env(t, 0.001, 0.012), 71); } else { tone(s, (t) => 78 + 60 * Math.exp(-t * 40), (t) => env(t, 0.002, 0.09)); noiseBand(s, () => 600, 1, (t) => 0.4 * env(t, 0.001, 0.014), 73); } add(b, s, at, g); }); return b; },
  // tiptoe on plucked strings, a sheet of paper tearing, coins on a counter, a bill machine printing, a cricket at night
  sneak: () => { const b = buf(1.15); [196, 233.1, 196, 246.9].forEach((f, i) => { const s = buf(0.3); for (let k = 1; k <= 5; k++) tone(s, () => f * k * (1 + 0.0006 * k * k), (t) => (0.9 / k) * env(t, 0.002, 0.07 / Math.sqrt(k))); add(b, s, i * 0.24, i % 2 ? 0.8 : 1); }); return b; },
  rip: () => { const r = rng(83), g = Array.from({ length: 40 }, () => 0.35 + 0.65 * r()); return noiseBand(buf(0.5), (t) => 2300 + 3600 * (t / 0.5), 1.1, (t) => g[Math.min(39, Math.floor(t * 80))] * Math.min(1, t / 0.02) * Math.min(1, (0.5 - t) / 0.1), 85); },
  coins: () => { const b = buf(0.9), r = rng(23); for (let i = 0; i < 9; i++) { const f = 3300 + r() * 2300, s = buf(0.26); for (const [k, g, d] of [[1, 1, 0.05], [1.51, 0.6, 0.035], [2.38, 0.35, 0.02]]) tone(s, () => f * k, (t) => g * env(t, 0.0006, d)); add(b, s, (i / 9) ** 0.8 * 0.55 + r() * 0.03, 1 - i * 0.075); } return b; },
  print: () => { const b = buf(0.85); for (let i = 0; i < 7; i++) { const s = buf(0.09), g = (t) => Math.min(1, t / 0.004) * Math.min(1, Math.max(0, 0.085 - t) / 0.01); tone(s, () => 236 + (i % 2) * 18, (t) => 0.5 * g(t), saw); noiseBand(s, () => 2900, 1.4, (t) => 0.45 * g(t), 87 + i); add(b, s, i * 0.115); } return b; },
  chirp: () => { const b = buf(0.8); for (const at of [0, 0.42]) for (let i = 0; i < 4; i++) { const s = buf(0.05); tone(s, () => 4350, (t) => Math.sin(Math.min(1, t / 0.045) * Math.PI) ** 1.2); tone(s, () => 8700, (t) => 0.12 * Math.sin(Math.min(1, t / 0.045) * Math.PI)); add(b, s, at + i * 0.058, 0.7 + 0.1 * i); } return b; },
  // a voice made of a buzz and two vowel bands: one hiccup, a sneeze (breath in, then the burst), a goat
  hic: () => { const n = 0.3, src = tone(buf(n), (t) => 330 + 330 * Math.min(1, t / 0.1) ** 1.5, (t) => (t < 0.11 ? Math.min(1, t / 0.012) : Math.exp(-(t - 0.11) / 0.006)), saw), b = band(src, () => 480, 3, () => 1.2), i = band(src, () => 2250, 5, () => 1.1); add(b, i, 0); noiseBand(b, () => 1500, 1.2, (t) => 0.22 * env(t, 0.004, 0.018), 211); const k = noiseBand(buf(0.05), () => 1900, 1.3, (t) => env(t, 0.0008, 0.008), 213); add(b, k, 0.135, 0.55); return add(b, tone(buf(0.1), (t) => 120 - 300 * t, (t) => env(t, 0.002, 0.025)), 0.13, 0.4); },
  achoo: () => { const b = buf(0.95), at = 0.36; const inh = tone(buf(at), (t) => 250 + 210 * (t / at) ** 1.6, (t) => 0.5 * (t / at) ** 1.3 * Math.min(1, (at - t) / 0.03), saw); add(b, band(inh, (t) => 760 + 200 * t, 3), 0, 0.8); add(b, noiseBand(buf(at), (t) => 900 + 2600 * (t / at), 1.3, (t) => 0.3 * (t / at) ** 1.6 * Math.min(1, (at - t) / 0.03), 221), 0); add(b, noiseBand(buf(0.5), (t) => 3600 * Math.exp(-t * 3.2) + 700, 0.8, (t) => env(t, 0.003, 0.095), 223), at, 1.25); const oo = tone(buf(0.5), (t) => 470 * Math.exp(-t * 2.1), (t) => Math.min(1, Math.max(0, t - 0.035) / 0.02) * Math.exp(-Math.max(0, t - 0.1) / 0.085), saw); add(b, band(oo, () => 420, 2.5), at, 1.1); add(b, band(oo, () => 980, 4), at, 0.7); return b; },
  baa: () => { const n = 0.72, wob = (t) => Math.sin(TAU * 10.5 * t + 1.5 * Math.sin(t * 9)), src = tone(buf(n), (t) => 395 + 45 * Math.sin(Math.min(1, t / 0.5) * Math.PI) - 60 * Math.max(0, t - 0.45) + 22 * wob(t), (t) => Math.min(1, t / 0.03) * Math.min(1, (n - t) / 0.16) * (0.62 + 0.38 * wob(t)), saw), b = band(src, (t) => 820 + 260 * Math.min(1, t / 0.12), 3.2, () => 1.2); add(b, band(src, () => 1750, 5), 0, 0.9); add(b, band(src, () => 2900, 5), 0, 0.5); return add(b, band(tone(buf(0.06), () => 330, (t) => Math.sin((t / 0.06) * Math.PI), saw), () => 300, 2), 0, 0.8); },
  tick: () => tone(buf(0.05), () => 1900, (t) => env(t, 0.0008, 0.007)),
  // one strike of a tower bell: the partials of a real bell (hum, prime, minor third, fifth, octave) that die away at their own speed
  clockbell: () => { const b = buf(3.4), f0 = 174; for (const [r, g, d] of [[0.5, 0.5, 1.3], [1, 1, 1.0], [1.19, 0.6, 0.8], [1.5, 0.3, 0.6], [2, 0.8, 0.65], [2.52, 0.32, 0.4], [3.01, 0.28, 0.3], [4.1, 0.18, 0.18], [5.4, 0.1, 0.1]]) { tone(b, () => f0 * r, (t) => g * env(t, 0.003, d)); tone(b, () => f0 * r * 1.0035, (t) => 0.4 * g * env(t, 0.003, d)); } return noiseBand(b, () => 1700, 1.1, (t) => 0.9 * env(t, 0.0008, 0.016), 81); },
  rocket: () => { const g = (t) => (t > 0.9 ? 0 : Math.sin((t / 0.9) * Math.PI) ** 0.7), b = tone(buf(0.95), (t) => 640 + 2300 * (t / 0.9) ** 1.4 + 40 * Math.sin(t * 92), (t) => 0.5 * g(t)); return noiseBand(b, (t) => 1900 + 2600 * t, 2, (t) => 0.4 * g(t), 91); },
  firework: () => { const b = noiseBand(tone(buf(1.9), (t) => 46 + 74 * Math.exp(-t * 15), (t) => env(t, 0.002, 0.2)), (t) => 1500 - 1000 * Math.min(1, t * 3), 0.7, (t) => 0.9 * env(t, 0.001, 0.1), 95), r = rng(97); for (let i = 0; i < 44; i++) { const f = 3600 + r() * 3200, at = 0.26 + r() ** 0.8 * 1.3; add(b, noiseBand(buf(0.03), () => f, 1.4, (t) => env(t, 0.0004, 0.004), 100 + i), at, 0.34 * (1 - (at - 0.26) / 1.7)); } return b; },
  // a thumb running over a calendar: paper ticks that come faster and faster, then one flap
  pages: () => { const b = buf(0.6), r = rng(131); let at = 0; for (let i = 0; i < 15; i++) { const f = 1900 + 95 * i + r() * 450; add(b, noiseBand(buf(0.035), () => f, 0.9, (t) => env(t, 0.0015, 0.0075), 140 + i), at, 0.45 + 0.035 * i); at += 0.033 - 0.0011 * i; } add(b, noiseBand(buf(0.2), (t) => 1500 - 3200 * t, 0.8, (t) => env(t, 0.008, 0.04), 171), at + 0.01, 1); return b; },
  // the key of a wind-up clock: a ratchet that gets tighter
  windup: () => { const b = buf(0.8); for (let i = 0; i < 9; i++) { const s = buf(0.06), f = 760 + i * 85; tone(s, () => f, (t) => env(t, 0.0006, 0.007)); noiseBand(s, () => 2900, 1.2, (t) => 0.55 * env(t, 0.0004, 0.004), 180 + i); add(b, s, i * 0.078, 0.55 + i * 0.05); } return b; },
  // rain, a little over a second, soft at both ends
  rain: () => { const b = noiseBand(buf(1.5), () => 2600, 0.5, (t) => 0.35 * Math.min(1, t / 0.12) * Math.min(1, (1.5 - t) / 0.35), 191), r = rng(193); for (let i = 0; i < 70; i++) { const f = 1500 + r() * 2600, at = r() * 1.35; add(b, noiseBand(buf(0.02), () => f, 2, (t) => env(t, 0.0004, 0.003), 200 + i), at, 0.5 * Math.min(1, at / 0.12) * Math.min(1, (1.45 - at) / 0.3)); } return b; }
};
const BASE = { sneak: -4, rip: -4, coins: -6, print: -7, chirp: -11, step: -9, breath: -15, whoosh: -5, cheer: -3, dhol: -2, tick: -6, clockbell: -2, rocket: -13, firework: -3, pages: -5, windup: -8, rain: -9, hic: -4, achoo: -2, baa: -4 }; // how loud each one sits before the mix
export const SFX_NAMES = Object.keys(MAKE);
const cache = {};
export function sound(name) { if (!MAKE[name]) throw new Error(`no sound effect called "${name}" (have: ${SFX_NAMES.join(', ')})`); return (cache[name] ??= (() => { const b = MAKE[name](); let pk = 0; for (const v of b) pk = Math.max(pk, Math.abs(v)); const k = 10 ** ((BASE[name] ?? 0) / 20) / (pk || 1), n = b.length, f = Math.min(240, n >> 2); for (let i = 0; i < n; i++) b[i] *= k * Math.min(1, (n - i) / f); return b; })()); }
// cue list [{ t, name, db, from }] in absolute seconds, from piece.json + voice.json
export function cueList(piece, voice) {
  const L = new Map(voice.lines.map((l) => [l.id, l])), lead = piece.cutLead ?? 0.06, out = [];
  for (const [i, b] of piece.shots.entries()) {
    const l = L.get(b.line); if (!l) continue; const t0 = i ? Math.max(0, l.t0 - lead) : 0, W = l.words ?? [], words = W.map((w) => w.w.toLowerCase().replace(/[^a-z]/g, ''));
    if (piece.autoSfx !== false && b.autoSfx !== false && words.length && words.every((w) => w === 'huss')) { W.forEach((w, k) => out.push({ t: w.t0 + 0.02, name: 'breath', db: 0, from: 'huss' })); const step = 0.24, end = W[W.length - 1].t1 + 0.12; for (let t = Math.max(0, W[0].t0 - 0.04), k = 0; t < end; t += step, k++) out.push({ t, name: 'step', db: k % 2 ? -1.5 : 0, from: 'huss' }); }
    for (const c of b.sfx ?? []) { const [name, when = 0, db = 0] = Array.isArray(c) ? c : [c]; let t; if (typeof when === 'string') { const n = parseInt(when.replace(/^w/, ''), 10), w = W[n < 0 ? W.length + n : n]; if (!w) throw new Error(`piece.json shot "${b.line}": sfx ["${name}", "${when}"] names a word that is not there (the line has ${W.length} words, w0 to w${W.length - 1})`); t = w.t0; } else t = t0 + Number(when); sound(name); out.push({ t, name, db, from: b.line }); }
  }
  return out.sort((a, b) => a.t - b.t);
}
export function writeWav(file, x) { const n = x.length, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2); fs.writeFileSync(file, b); }
// writes <piece>/renders/sfx.wav (dur seconds, mono) and returns the cues; returns [] and writes nothing without cues
export function renderSfx({ pieceDir, piece, dur }) {
  const voice = JSON.parse(fs.readFileSync(path.join(pieceDir, 'voice.json'), 'utf8')), cues = cueList(piece, voice); if (!cues.length) return [];
  const x = buf(Number(dur)); for (const c of cues) add(x, sound(c.name), c.t, 0.5 * 10 ** (c.db / 20));
  fs.mkdirSync(path.join(pieceDir, 'renders'), { recursive: true }); writeWav(path.join(pieceDir, 'renders', 'sfx.wav'), x); return cues;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const d = path.resolve(process.argv[2] ?? '.'); if (process.argv[2] === '--demo') { let t = 0.2; const x = buf(SFX_NAMES.length * 1.6 + 1); for (const n of SFX_NAMES) { add(x, sound(n), t, 0.8); console.log(`${t.toFixed(1)}s ${n}`); t += 1.6; } writeWav(path.resolve(process.argv[3] ?? 'sfx-demo.wav'), x); process.exit(0); }
  const V = JSON.parse(fs.readFileSync(path.join(d, 'voice.json'), 'utf8')), P = JSON.parse(fs.readFileSync(path.join(d, 'piece.json'), 'utf8')); const c = renderSfx({ pieceDir: d, piece: P, dur: V.duration }); console.log(`${c.length} cues`); for (const q of c) console.log(`  ${q.t.toFixed(2)}s ${q.name} (${q.from})`);
}
