#!/usr/bin/env node
// block-town: 'In this town...' story Shorts with blocky people in a low-poly town, one bold word on screen at a time.
// Free and local (three.js + Canvas 2D in Chromium, Phonon or Kokoro, whisper.cpp, ffmpeg).
//   block-town doctor                          check every dependency
//   block-town new <piece-dir> [--from fly]    copy the example piece into <piece-dir>
//   block-town voice <piece> [--voice Miles] [--speed 1.2] [--pitch 1.3] [--only l03,l07]   Phonon takes, sped up, word times
//   block-town voice <piece> --engine kokoro   the old voice (am_michael, 1.05, 1.45); --only keeps the voice the piece already has
//   (the pitch step raises pitch and pace together, like a clip sped up with 'keep pitch' off; 1 = off)
//   block-town dry <piece>                     a one-second test without drawing: crashes, camera under the ground, hidden faces
//   block-town still <piece> <t1,t2|shots> <out.jpg> [--scale 0.25] [--cols 8]
//   block-town check <piece> [export.mp4]      the piece and the finished file: ends in CHECK: PASS or CHECK: FAIL (exit code 0 or 1)
//   block-town export <piece> [out.mp4]        check, then 1080x1920 H.264 + AAC at -14 LUFS, .srt, contact sheet, check of the file
//   block-town remix <piece> <in.mp4> [out.mp4]   new sound mix (bed + voice) on a finished export, frames untouched
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { fileURLToPath } from 'node:url';
const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), T = path.join(SKILL, 'tools'), HOME = os.homedir(), WIN = process.platform === 'win32';
const argv = process.argv.slice(2), cmd = argv[0] || 'help', rest = argv.slice(1);
const opt = (k, d) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : d; };
const exists = (p) => { try { return fs.existsSync(p); } catch { return false; } }, first = (...ps) => ps.find((p) => p && exists(p));
const whisperDir = path.join(HOME, '.cache', 'whisper');
const WHISPER_CLI = process.env.WHISPER_CLI || first(path.join(whisperDir, WIN ? 'whisper-cli.exe' : 'whisper-cli')) || 'whisper-cli';
const WHISPER_MODEL = process.env.WHISPER_MODEL || path.join(whisperDir, 'ggml-base.en.bin');
const KOKORO_DIR = process.env.KOKORO_DIR || first(path.join(HOME, '.cache', 'kokoro'), path.join(HOME, '.cache', 'hyperframes', 'tts')) || path.join(HOME, '.cache', 'kokoro');
const KOKORO_PY = process.env.KOKORO_PY || (WIN ? 'python' : 'python3');
const PHONON_PY = process.env.PHONON_PY || first(path.join(HOME, '.cache', 'phonon', 'venv', WIN ? 'Scripts/python.exe' : 'bin/python')) || (WIN ? 'python' : 'python3');
const env = { ...process.env, WHISPER_CLI, WHISPER_MODEL, KOKORO_DIR, PYTHONUTF8: '1' }; delete env.PYTHONHOME;
const run = (bin, args) => { const r = spawnSync(bin, args, { stdio: 'inherit', env }); if (r.error) { console.error(`${bin}: ${r.error.message}`); return 1; } return r.status ?? 1; };
const node = (script, args) => run(process.execPath, [path.join(T, script), ...args]);
switch (cmd) {
  case 'doctor': { let ok = true; const line = (g, what, fix) => { console.log(`  ${g ? 'ok     ' : 'MISSING'} ${what}${g ? '' : '  ->  ' + fix}`); if (!g) ok = false; };
    line(+process.versions.node.split('.')[0] >= 18, `node ${process.versions.node}`, 'install Node 18+');
    line(spawnSync(process.env.FFMPEG || 'ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0, 'ffmpeg', 'install ffmpeg or set FFMPEG');
    line(exists(path.join(SKILL, 'node_modules', 'playwright')), 'playwright', `cd "${SKILL}" && npm install && npx playwright install chromium`);
    line(exists(path.join(SKILL, 'node_modules', 'three', 'build', 'three.module.js')), 'three', `cd "${SKILL}" && npm install`);
    line(spawnSync(WHISPER_CLI, ['-h'], { stdio: 'ignore' }).status === 0, `whisper-cli (${WHISPER_CLI})`, 'put whisper.cpp\'s whisper-cli on PATH or set WHISPER_CLI');
    line(exists(WHISPER_MODEL), `whisper model (${WHISPER_MODEL})`, 'download ggml-base.en.bin into ~/.cache/whisper/');
    line(spawnSync(PHONON_PY, ['-c', 'import ptts, soundfile'], { stdio: 'ignore', env }).status === 0, `phonon python (${PHONON_PY})`, 'pip install ptts==0.10.0 soundfile into a venv at ~/.cache/phonon/venv, or set PHONON_PY (the model, 65 MB, downloads itself the first time)');
    if (process.env.KOKORO_PY) { line(spawnSync(KOKORO_PY, ['-c', 'import kokoro_onnx, soundfile'], { stdio: 'ignore', env }).status === 0, `kokoro python (${KOKORO_PY}), only for --engine kokoro`, 'pip install kokoro-onnx soundfile, or set KOKORO_PY');
      line(exists(path.join(KOKORO_DIR, 'models', 'kokoro-v1.0.onnx')), `kokoro model files (${KOKORO_DIR})`, 'download kokoro-v1.0.onnx and voices-v1.0.bin into <KOKORO_DIR>/models and /voices'); }
    console.log(ok ? 'all good' : 'fix the MISSING lines above'); process.exit(ok ? 0 : 1); }
  case 'new': { const dest = path.resolve(rest[0] || ''), from = opt('from', null), srcDir = path.join(SKILL, 'examples', from ?? 'fly');
    if (!rest[0] || exists(dest) || !exists(path.join(srcDir, 'voice', 'script.json'))) { console.error(`usage: block-town new <new-piece-dir> [--from fly]  (the folder must not exist yet; examples: ${fs.readdirSync(path.join(SKILL, 'examples')).filter((d) => exists(path.join(SKILL, 'examples', d, 'voice', 'script.json'))).join(', ')})`); process.exit(2); }
    fs.cpSync(srcDir, dest, { recursive: true, filter: (p) => !/renders|frames|voice\.json$|\.wav$|sources\.md$/.test(path.relative(srcDir, p)) });
    fs.writeFileSync(path.join(dest, 'sources.md'), `# ${path.basename(dest)}: sources\n\nTODO: keep one of these two and delete the rest, this line too. The check says FAIL until then.\n\nNo facts to check: a made-up story about ...\n\nChecked: ${new Date().toLocaleDateString('en-CA')}\n- https://... (what it says)\n- https://... (what it says)\n(and put "facts": true in piece.json)\n`);
    console.log('created', dest, '\nnext: write voice/script.json, piece.json and story.js, and fill in sources.md'); process.exit(0); }
  case 'voice': { const piece = path.resolve(rest[0]), SJ = path.join(piece, 'voice', 'script.json'), only = opt('only', null), S0 = JSON.parse(fs.readFileSync(SJ, 'utf8').replace(/^\uFEFF/, ''));
    // a line taken again (--only) keeps the engine, the voice and the pitch of the other lines; script.json remembers them. Pieces from before Dec 24, 2026 have only a pitch: they are Kokoro ones
    const had = S0.engine ?? (S0.pitch ? 'kokoro' : null), keep = only && had ? S0 : {}, engine = opt('engine', only && had ? had : 'phonon');
    const E = { phonon: { py: PHONON_PY, tool: 'phonon_lines.py', voice: 'Miles', speed: 1.2, pitch: 1.3 }, kokoro: { py: KOKORO_PY, tool: 'kokoro_lines.py', voice: 'am_michael', speed: 1.05, pitch: 1.45 } }[engine];
    if (!E) { console.error('--engine phonon or --engine kokoro'); process.exit(2); }
    if (only && had && had !== engine) { console.error(`the other lines of this piece are ${had} takes: run the whole voice step, or leave --engine away`); process.exit(2); }
    const voice = opt('voice', keep.voice ?? E.voice), speed = String(opt('speed', keep.speed ?? E.speed)), pitch = Number(opt('pitch', keep.pitch ?? E.pitch));
    let s = run(E.py, [path.join(T, E.tool), piece, '--voice', voice, '--speed', speed, ...(opt('seed', null) ? ['--seed', opt('seed')] : []), ...(only ? ['--only', only] : [])]); if (s) process.exit(s);
    if (!only) { const S = JSON.parse(fs.readFileSync(SJ, 'utf8')); Object.assign(S, { engine, voice, speed: Number(speed), pitch }); fs.writeFileSync(SJ, JSON.stringify(S, null, 1)); }
    if (pitch !== 1) { const S = JSON.parse(fs.readFileSync(SJ, 'utf8')); for (const L of S.lines) { const f = path.join(piece, 'voice', L.file ?? L.id + '.wav'), tmp = f.replace(/\.wav$/, '.raw.wav'); if (!exists(f) || (opt('only', null) && !opt('only').split(',').includes(L.id))) continue; fs.renameSync(f, tmp); const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-af', `asetrate=24000*${pitch},aresample=24000`, f]); fs.rmSync(tmp, { force: true }); if (r.status !== 0) { console.error('pitch step failed on', L.id); process.exit(1); } } console.log(`pitch x${pitch} on every line`); }
    s = node('voice.mjs', [piece]); if (s) process.exit(s); process.exit(node('align.mjs', [piece])); }
  case 'dry': process.exit(node('dry.mjs', rest));
  case 'still': case 'check': case 'export': process.exit(node('render.mjs', [cmd, ...rest]));
  case 'remix': process.exit(node('remix.mjs', rest));
  default: console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 12).join('\n'));
}
