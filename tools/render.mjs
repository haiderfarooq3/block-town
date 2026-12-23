#!/usr/bin/env node
// block-town renderer (headless Chromium, one page, one render at a time).
//   node tools/render.mjs still  <piece> <t1,t2,..|shots> <out.jpg> [--scale 0.25] [--cols 8]
//   node tools/render.mjs check  <piece> [export.mp4]     the piece, then the finished file (PASS or FAIL, exit code 0 or 1)
//   node tools/render.mjs export <piece> [out.mp4]        check, render, mix, encode, check the file, contact sheet
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './server.mjs';
import { mixAudio } from './mix.mjs';
import { qaVideo, printRows, findSources, plain, checkWords, quoted } from './qa.mjs';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(SKILL, 'package.json'));
const { chromium } = require('playwright');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const GPU = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] : process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist'];
const argv = process.argv.slice(2), cmd = argv[0];
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const flag = (k) => argv.includes('--' + k);
const VAL = new Set(['--scale', '--cols']); const pos = [];
for (let i = 0; i < argv.length; i++) { if (VAL.has(argv[i])) { i++; continue; } if (!argv[i].startsWith('--')) pos.push(argv[i]); }
const PIECE_DIR = path.resolve(pos[1] || '.');
if (!fs.existsSync(path.join(PIECE_DIR, 'piece.json'))) { console.error(`no piece.json in ${PIECE_DIR}`); process.exit(2); }
const PIECE = JSON.parse(fs.readFileSync(path.join(PIECE_DIR, 'piece.json'), 'utf8'));

async function start() {
  const srv = await serve({ '/engine/': path.join(SKILL, 'engine'), '/piece/': PIECE_DIR, '/three/': path.join(SKILL, 'node_modules', 'three') });
  const browser = await chromium.launch({ args: flag('cpu') ? [] : GPU });
  const open = async () => {
    const page = await (await browser.newContext({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 })).newPage();
    page.on('console', (m) => { if (m.type() === 'error') console.log(`  [page error] ${m.text()}`); });
    page.on('pageerror', (e) => console.log('  [page error]', e.message));
    await page.goto(`http://127.0.0.1:${srv.port}/engine/page.html`);
    await page.waitForFunction(() => window.READY || window.LOAD_ERROR, null, { timeout: 120000 });
    const err = await page.evaluate(() => window.LOAD_ERROR || null); if (err) throw new Error('page failed to load: ' + err);
    return page;
  };
  return { open, done: async () => { await browser.close(); await srv.close(); } };
}
const gpuName = (page) => page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return 'none'; const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); });
const frameB64 = (page, t, q = 0.95) => page.evaluate(([tt, qq]) => { window.renderFrame(tt); return document.getElementById('c').toDataURL('image/jpeg', qq).split(',')[1]; }, [t, q]);

if (cmd === 'still') {
  const E = await start(), page = await E.open(), meta = await page.evaluate(() => window.TIMELINE);
  const spec = String(pos[2] || 'shots'), out = path.resolve(pos[3] || path.join(PIECE_DIR, 'sheet.jpg')), scale = Number(opt('scale', '0.25')), cols0 = Number(opt('cols', '0'));
  const times = spec === 'shots' ? meta.shots.map((s) => +(s.t0 + (s.t1 - s.t0) * 0.72).toFixed(2)) : spec.split(',').map(Number);
  const labels = times.map((t) => { const s = meta.shots.filter((q) => q.t0 <= t).pop(); return `${t.toFixed(2)}s ${s ? s.key : ''}`; });
  console.log(`gpu: ${await gpuName(page)} | ${meta.width}x${meta.height} ${meta.duration.toFixed(2)}s, ${meta.shots.length} shots`);
  const b64 = await page.evaluate(([ts, sc, cols, labels]) => {
    const src = document.getElementById('c'), w = Math.round(src.width * sc), h = Math.round(src.height * sc), pad = 8, rows = Math.ceil(ts.length / cols);
    const strip = document.createElement('canvas'); strip.width = cols * (w + pad) + pad; strip.height = rows * (h + pad + 30) + pad; const x = strip.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, strip.width, strip.height); x.font = '600 18px Arial'; x.fillStyle = '#222'; x.imageSmoothingQuality = 'high';
    ts.forEach((t, i) => { const cx = pad + (i % cols) * (w + pad), cy = pad + Math.floor(i / cols) * (h + pad + 30); window.renderFrame(t); x.drawImage(src, cx, cy, w, h); x.fillText(labels[i], cx + 4, cy + h + 21); });
    return strip.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, [times, scale, cols0 || times.length, labels]);
  fs.writeFileSync(out, Buffer.from(b64, 'base64')); console.log('wrote', out); await E.done();
} else if (cmd === 'check') {
  const E = await start(), page = await E.open(), a = await checkPiece(page); await E.done();
  const given = pos[2] ? path.resolve(pos[2]) : null, last = path.join(PIECE_DIR, 'renders', 'final-9x16.mp4'), mt = (f) => (fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0), fresh = mt(last) > Math.max(...['piece.json', 'story.js', 'voice.json'].map((f) => mt(path.join(PIECE_DIR, f))));
  const file = given ?? (fresh ? last : null); let b = null; if (file) b = checkFile(file, a.meta); else console.log('the file: no export newer than the piece yet (export checks it too)');
  verdict(a, b);
} else if (cmd === 'export') {
  const RENDERS = path.join(PIECE_DIR, 'renders'); fs.mkdirSync(RENDERS, { recursive: true });
  const E = await start(), page = await E.open(), a = await checkPiece(page), meta = a.meta, N = meta.frames, t0 = Date.now(), final = path.join(RENDERS, 'final-9x16.mp4'), wav = path.join(RENDERS, 'audio.wav'), part = path.join(RENDERS, 'encoding.mp4');
  if (!a.ok && !flag('force')) { console.log('not exported: fix the FAIL lines first (or add --force to look at it anyway)'); await E.done(); verdict(a, null); }
  if (!mixAudio({ skill: SKILL, pieceDir: PIECE_DIR, piece: PIECE, dur: (N / meta.fps).toFixed(3), out: wav })) { await E.done(); process.exit(1); }
  console.log(`${meta.width}x${meta.height}, ${N} frames at ${meta.fps} fps (${meta.duration.toFixed(2)} s)`);
  // frames go straight into the encoder, nothing is written to disk in between
  const ff = spawn(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(meta.fps), '-i', '-', '-i', wav, '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '320k', '-aac_pns', '0', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', PIECE.preset ?? 'medium', '-crf', String(PIECE.crf ?? 15), '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-r', String(meta.fps), '-frames:v', String(N), '-movflags', '+faststart', part], { stdio: ['pipe', 'inherit', 'inherit'] });
  let died = null; const ended = new Promise((r) => ff.on('close', (c) => { died = c; r(c); })); ff.stdin.on('error', () => {});
  for (let i = 0; i < N; i++) { if (died !== null) break; const b = Buffer.from(await frameB64(page, i / meta.fps), 'base64'); if (!ff.stdin.write(b)) await Promise.race([new Promise((r) => ff.stdin.once('drain', r)), ended]); if ((i + 1) % 150 === 0) console.log(`  ${i + 1}/${N} frames, ${((Date.now() - t0) / (i + 1)).toFixed(0)} ms per frame`); }
  const srt = await page.evaluate(() => window.captionsSrt()); await E.done(); ff.stdin.end(); if ((await ended) !== 0) { console.error('encode failed'); process.exit(1); }
  fs.rmSync(final, { force: true }); fs.renameSync(part, final); fs.writeFileSync(path.join(RENDERS, 'captions.srt'), srt); let out = final;
  if (pos[2]) { out = path.resolve(pos[2]); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.copyFileSync(final, out); fs.writeFileSync(out.replace(/\.mp4$/i, '') + '.srt', srt); }
  console.log(`wrote ${out} (${(fs.statSync(final).size / 1e6).toFixed(1)} MB) and its .srt in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  verdict(a, checkFile(out, meta));
} else console.log('usage: render.mjs still|check|export <piece> ...');

// ---- the checks. Part one looks at the piece in the browser, before anything is rendered.
async function checkPiece(page) {
  const meta = await page.evaluate(() => window.TIMELINE), W = meta.width, H = meta.height, rows = [], notes = [], add = (name, ok, detail) => rows.push({ name, ok, detail });
  const sj = path.join(PIECE_DIR, 'voice', 'script.json'), S = fs.existsSync(sj) ? JSON.parse(fs.readFileSync(sj, 'utf8')) : null, V = JSON.parse(fs.readFileSync(path.join(PIECE_DIR, 'voice.json'), 'utf8'));
  console.log(`gpu: ${await gpuName(page)} | ${W}x${H} ${meta.duration.toFixed(2)} s, ${meta.shots.length} beats, ${meta.cuts.length} camera shots, captions: ${meta.captionStyle}`);
  add('size', W === 1080 && H === 1920, `${W}x${H}`);
  // captions: the words on screen are the script, and every beat of the script has a shot
  if (S) { const want = S.lines.map((l) => plain(l.text)).join(' '), got = V.lines.map((l) => plain(l.text)).join(' '), used = new Set(meta.shots.map((s) => s.key)), miss = V.lines.filter((l) => !used.has(l.id)).map((l) => l.id); add('script', want === got && !miss.length, want !== got ? 'voice/script.json changed after the voice step: run voice again' : miss.length ? `no shot for line ${miss.join(', ')}` : `${V.lines.length} lines, ${meta.words.length} words, all on screen`); }
  const txt = (f) => { try { return fs.readFileSync(path.join(PIECE_DIR, f), 'utf8'); } catch { return ''; } }; add('words', ...Object.values(checkWords([['piece.json (title)', PIECE.title], ...(S ?? V).lines.map((l) => [`line ${l.id}`, l.text]), ['story.js (a sign, board or bubble)', quoted(txt('story.js'))]], PIECE.allow)));
  const heard = V.heard; add('word times', !meta.estimated, meta.estimated ? 'mostly guessed: run voice (whisper.cpp times the words)' : heard ? `${heard.words} of ${heard.of} words recognised by ear (${Math.round(heard.share * 100)}%)` : 'from the voice'); if (heard && heard.share < 0.7) notes.push(`only ${Math.round(heard.share * 100)}% of the words were recognised: listen to the voice, and use "say" for names and local words`);
  // safe zone: top 8%, bottom 20%, 5% sides, and the button column on the right of the lower half; no text on text
  const issues = new Set(); let n = 0, faces = 0, hidden = 0, dark = []; const seenDark = new Set();
  for (let t = 0.05; t < meta.duration; t += 0.2) { const q = await page.evaluate((tt) => window.look(tt), t), bx = q.captions; n++;
    for (const b of bx) { const x1 = b.y + b.h > H * 0.45 ? W * 0.88 : W * 0.95; if (b.x < W * 0.05 || b.x + b.w > x1 || b.y < H * 0.07 || b.y + b.h > H * 0.8) issues.add(`"${b.text}" outside the safe zone`); }
    for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { const p = bx[i], b = bx[j]; if (p.x < b.x + b.w && b.x < p.x + p.w && p.y < b.y + b.h && b.y < p.y + p.h) issues.add(`"${p.text}" overlaps "${b.text}"`); }
    const f = q.heads.find((h) => h.facing > 0.3 && !h.covered && h.h > 0.05); if (f) { faces++; const y0 = f.y * H, y1 = (f.y + f.h) * H, c = bx[0]; if (c && c.y < y1 - (y1 - y0) * 0.25 && c.y + c.h * 0.85 > y0 + (y1 - y0) * 0.2 && c.x < (f.x + f.w) * W && c.x + c.w > f.x * W) hidden++; if (q.dim && !seenDark.has(q.line)) { seenDark.add(q.line); dark.push(`${q.line} (${t.toFixed(1)} s)`); } } }
  add('text', !issues.size, issues.size ? [...issues].slice(0, 6).join('; ') : `inside the safe zone, ${n} samples`);
  add('faces', faces > n * 0.25 && hidden <= faces * 0.12 && dark.length <= 2, `${Math.round((100 * faces) / n)}% of the time a face is in view${hidden ? `, a caption sits on it ${Math.round((100 * hidden) / Math.max(1, faces))}% of that` : ''}${dark.length ? `, dark face in ${dark.join(', ')}` : ''}${faces <= n * 0.25 ? ' (show people: closeUp, follow, twoShot)' : ''}${hidden > faces * 0.12 ? ' (aim the head higher: s 0.3 to 0.4)' : ''}`);
  // the hook: something to read at once, moving at once, a short first line; and a clean, short ending
  const h = await page.evaluate(() => { const c = document.getElementById('c'), x = c.getContext('2d'), grab = (t) => { window.renderFrame(t); return x.getImageData(0, 0, c.width, c.height).data; }, a = grab(0), b = grab(0.4); let d = 0, k = 0; for (let i = 0; i < a.length; i += 4 * 97) { d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); k += 3; } return { diff: d / k, cap: window.textBoxes(0.3).length }; }), l0 = V.lines[0], lead = l0.words[0]?.t0 ?? l0.t0;
  add('hook', h.cap > 0 && h.diff > 0.8 && lead < 0.4, `first word at ${lead.toFixed(2)} s, first line ends at ${l0.t1.toFixed(1)} s, ${h.diff > 0.8 ? 'the picture moves at once' : 'the picture stands still at the start'}${h.cap ? '' : ', no caption in the first 0.3 s'}`); if (l0.t1 > 3.6) notes.push(`the first line is long (${l0.t1.toFixed(1)} s): say the rule in under 3 s`);
  const tail = meta.duration - V.lines[V.lines.length - 1].t1; add('ending', tail >= 0.25 && tail <= 2, `${tail.toFixed(2)} s after the last word${tail < 0.25 ? ' (too sudden: "tail": 0.6 or more in script.json)' : tail > 2 ? ' (too long: people swipe; "tail": 0.6 to 1.3)' : ''}`);
  const long = meta.cuts.filter((k) => k.t1 - k.t0 > 4.2); if (long.length) notes.push(`long shots: ${long.map((k) => `${k.line} ${(k.t1 - k.t0).toFixed(1)} s`).join(', ')} (cut inside the line, or move the camera)`);
  // every beat must have crisp edges and a full range from dark to light
  const soft = [];
  for (const s of meta.shots) { const t = s.t0 + (s.t1 - s.t0) * 0.7; const r = await page.evaluate((tt) => { window.renderFrame(tt); const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, Math.round(c.height * 0.08), c.width, Math.round(c.height * 0.6)).data, w = c.width, h = Math.round(c.height * 0.6); let mx = 0, lo = 255, hi = 0; const hist = new Uint32Array(256); for (let y = 0; y < h; y += 2) for (let x = 0; x < w - 1; x += 2) { const i = (y * w + x) * 4, a = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2], b = 0.2126 * d[i + 4] + 0.7152 * d[i + 5] + 0.0722 * d[i + 6]; hist[Math.min(255, Math.round(Math.abs(a - b)))]++; if (a < lo) lo = a; if (a > hi) hi = a; } let tot = 0, cnt = hist.reduce((p, q) => p + q, 0); for (let k = 255; k >= 0; k--) { tot += hist[k]; if (tot > cnt * 0.0008) { mx = k; break; } } return { edge: mx, range: hi - lo }; }, t);
    if (r.edge < 40 || r.range < 150) soft.push(`${s.key} at ${t.toFixed(2)} s: edge ${r.edge}, range ${Math.round(r.range)}`); }
  add('crisp', !soft.length, soft.length ? `${soft.slice(0, 5).join('; ')} (need edge 40+, range 150+)` : `${meta.shots.length} beats`);
  console.log('the piece:'); printRows(rows); for (const q of notes) console.log(`  note  ${q}`);
  return { ok: rows.every((q) => q.ok), rows, meta };
}
// Part two looks at the finished file (tools/qa.mjs) and saves a contact sheet next to it: one still per beat.
function checkFile(file, meta) {
  const S = JSON.parse(fs.readFileSync(path.join(PIECE_DIR, 'voice', 'script.json'), 'utf8')), own = file.replace(/\.mp4$/i, '') + '.srt', sheet = file.replace(/\.mp4$/i, '') + '-sheet.jpg';
  const r = qaVideo(file, { w: 1080, h: 1920, fps: meta.fps, minDur: 15, maxDur: 60, freeze: 1.2, script: S.lines.map((l) => l.text), srt: fs.existsSync(own) ? own : path.join(PIECE_DIR, 'renders', 'captions.srt'), sources: findSources(path.dirname(file), PIECE_DIR), facts: PIECE.facts, sheet, times: meta.shots.map((s) => s.t0 + (s.t1 - s.t0) * 0.72) });
  // the texts that go up with it, when they are there: title, description, caption, tags, pinned comment
  const T = ['title.txt', 'description.txt', 'caption.txt', 'tags.txt', 'pinned-comment.txt'].map((f) => [f, path.join(path.dirname(file), f)]).filter(([, p]) => fs.existsSync(p)).map(([f, p]) => [f, fs.readFileSync(p, 'utf8')]);
  if (T.length) { r.rows.splice(-1, 0, { name: 'post texts', ...checkWords(T, PIECE.allow) }); r.ok = r.rows.every((q) => q.ok); }
  console.log(`the file: ${file}`); printRows(r.rows); return r;
}
function verdict(a, b) { const bad = [...a.rows, ...(b?.rows ?? [])].filter((q) => !q.ok).map((q) => q.name); console.log(bad.length ? `CHECK: FAIL (${bad.join(', ')})` : b ? 'CHECK: PASS' : 'CHECK: PASS (the piece only, not exported yet)'); process.exit(bad.length ? 1 : 0); }
