#!/usr/bin/env node
// Put a new sound mix on a finished export without drawing the frames again (after a change to the bed or the levels).
//   node tools/remix.mjs <piece> <in.mp4> [out.mp4]   -> keeps the video stream, rebuilds the audio from voice + bed
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mixAudio, lufsOf } from './mix.mjs';
const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), FFMPEG = process.env.FFMPEG || 'ffmpeg';
const [pieceArg, inArg, outArg] = process.argv.slice(2);
if (!pieceArg || !inArg) { console.error('usage: node tools/remix.mjs <piece> <in.mp4> [out.mp4]'); process.exit(2); }
const pieceDir = path.resolve(pieceArg), input = path.resolve(inArg), PIECE = JSON.parse(fs.readFileSync(path.join(pieceDir, 'piece.json'), 'utf8'));
const out = path.resolve(outArg || input.replace(/\.mp4$/i, '') + '-remix.mp4'), wav = path.join(pieceDir, 'renders', 'audio-remix.wav');
const pr = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'format=duration', '-of', 'csv=p=0', input], { encoding: 'utf8' });
const dur = Number((pr.stdout || '').trim()); if (!(dur > 0)) { console.error('could not read the length of', input); process.exit(1); }
fs.mkdirSync(path.join(pieceDir, 'renders'), { recursive: true });
if (!mixAudio({ skill: SKILL, pieceDir, piece: PIECE, dur: dur.toFixed(3), out: wav })) process.exit(1);
const r = spawnSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-i', input, '-i', wav, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-aac_pns', '0', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
if (r.status !== 0) { console.error('mux failed'); process.exit(1); }
const m = lufsOf(out); console.log(`wrote ${out} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB, ${m.I} LUFS, peak ${m.tp} dB)`);
