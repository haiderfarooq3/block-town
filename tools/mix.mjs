// The audio mix shared by export and remix: the voice (cleaned up: rumble out, a little less mud, a little more
// clarity, even level), the sound effects (tools/sfx.mjs), and the bed (tools/score.mjs: the music track set by "music"
// in piece.json or BLOCK_TOWN_MUSIC, or the code-written bed). The bed sits "musicUnder" LU under the voice (10 by
// default, measured on both tracks, so it is just as audible on every piece) or at a fixed "musicDb" when a piece sets
// one, and ducks a little under the voice. Then the whole mix is set to -14 LUFS with its true peak under -1 dBTP.
//   "music": "none"  no bed at all, voice and effects only (same as the older "music": false + "musicDb": -99)
//   "sfxDb": 0       the effects as a whole, louder or softer      "sfx": false  no effects at all
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
import { renderSfx } from './sfx.mjs';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

export const lufsOf = (f, pre = '') => {
  const r = spawnSync(FFMPEG, ['-nostats', '-hide_banner', '-i', f, '-map', '0:a:0', '-af', `${pre}ebur128=peak=true:framelog=quiet`, '-f', 'null', '-'], { encoding: 'utf8' });
  const I = /I:\s+(-?[\d.]+) LUFS/.exec(r.stderr || ''), Pk = /Peak:\s+(-?[\d.]+) dBFS/.exec(r.stderr || '');
  return { I: I ? +I[1] : NaN, tp: Pk ? +Pk[1] : NaN };
};
export const VOICE = 'highpass=f=95,equalizer=f=270:t=q:w=1.1:g=-2,equalizer=f=3300:t=q:w=1.1:g=1.8,acompressor=threshold=0.1:ratio=2.5:attack=5:release=90:makeup=1.5';

// writes <out> (48 kHz stereo wav, `dur` seconds); returns false on any failure
export function mixAudio({ skill, pieceDir, piece, dur, out }) {
  const voice = path.join(pieceDir, 'voice', 'voice.wav'), score = path.join(pieceDir, 'renders', 'score.wav'), stereo = 'aresample=48000,aformat=channel_layouts=stereo,', D = Number(dur);
  const none = piece.music === 'none' || (piece.musicDb != null && piece.musicDb <= -60); fs.mkdirSync(path.join(pieceDir, 'renders'), { recursive: true });
  let cues = []; if (piece.sfx !== false) { try { cues = renderSfx({ pieceDir, piece, dur: D }); } catch (e) { console.error(`sound effects: ${e.message}`); return false; } }
  const inputs = ['-i', voice], parts = [`[0:a]${stereo}${VOICE},apad${none ? '[v]' : ',asplit=2[v][k]'}`], sum = ['[v]']; let n = 1;
  if (none) { console.log('  bed none (voice and effects only)'); }
  else {
    const sc = spawnSync(process.execPath, [path.join(skill, 'tools', 'score.mjs'), pieceDir], { stdio: 'inherit' }); if (sc.status !== 0) return false;
    const under = piece.musicUnder ?? 10, mus = piece.musicDb ?? +(lufsOf(voice, stereo + VOICE + ',').I - lufsOf(score, stereo).I - under).toFixed(2); if (!Number.isFinite(mus)) { console.error('could not measure the voice or the bed'); return false; }
    const duck = piece.score === 'bounce' ? 'threshold=0.03:ratio=3:attack=30:release=400' : 'threshold=0.06:ratio=2:attack=40:release=500', track = piece.music === false ? null : piece.music ? path.resolve(pieceDir, piece.music) : process.env.BLOCK_TOWN_MUSIC || null;
    inputs.push('-i', score); parts.push(`[${n}:a]${stereo}volume=${mus}dB[s];[s][k]sidechaincompress=${duck}[bed]`); sum.push('[bed]'); n++;
    console.log(`  bed ${track ? `track ${path.basename(track)}` : piece.score ?? 'story'} at ${mus} dB (${piece.musicDb != null ? 'musicDb' : `${under} LU under the voice`})`);
  }
  if (cues.length) { inputs.push('-i', path.join(pieceDir, 'renders', 'sfx.wav')); parts.push(`[${n}:a]${stereo}volume=${(piece.sfxDb ?? 0) - 4}dB[fx]`); sum.push('[fx]'); n++; const by = {}; for (const c of cues) by[c.name] = (by[c.name] ?? 0) + 1; console.log(`  effects ${Object.entries(by).map(([k, v]) => `${k} x${v}`).join(', ')}`); }
  // the limiter works at 192 kHz so peaks between samples are caught too; short fades keep the start and the cut clean
  const mix = (gain, limit) => spawnSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', ...inputs, '-filter_complex', `${parts.join(';')};${sum.join('')}amix=inputs=${sum.length}:normalize=0:duration=longest,atrim=0:${D},volume=${gain}dB,aresample=192000,alimiter=limit=${limit}:attack=2:release=50:level=0,aresample=48000,afade=t=in:st=0:d=0.01,afade=t=out:st=${(D - 0.22).toFixed(3)}:d=0.22[o]`, '-map', '[o]', '-ar', '48000', '-t', String(D), out], { stdio: 'inherit', timeout: 180000 }).status;
  let gain = 6, m; for (let k = 0; k < 6; k++) { if (mix(gain.toFixed(2), 0.8) !== 0) { console.error('audio mix failed'); return false; } m = lufsOf(out); if (Math.abs(m.I + 14) <= 0.25) break; gain += Math.max(-8, Math.min(8, (-14 - m.I) * 1.15)); }
  console.log(`  mix at ${m.I} LUFS, true peak ${m.tp} dBTP (gain ${gain.toFixed(1)} dB)`); if (Math.abs(m.I + 14) > 1) { console.error('the mix did not reach -14 LUFS'); return false; }
  return true;
}
