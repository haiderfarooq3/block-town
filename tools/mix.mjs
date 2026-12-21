// The audio mix shared by export and remix. The bed (tools/score.mjs: the code-written bed, or the music track set by
// "music" in piece.json or BLOCK_TOWN_MUSIC) sits "musicUnder" LU under the voice (10 by
// default, measured on both tracks, so it is just as audible on every piece) or at a fixed "musicDb" when a piece sets
// one. It ducks a little under the voice, then the mix is set to about -14 LUFS under -1 dBTP.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

export const lufsOf = (f, pre = '') => {
  const r = spawnSync(FFMPEG, ['-nostats', '-hide_banner', '-i', f, '-af', `${pre}ebur128=peak=true:framelog=quiet`, '-f', 'null', '-'], { encoding: 'utf8' });
  const I = /I:\s+(-?[\d.]+) LUFS/.exec(r.stderr || ''), Pk = /Peak:\s+(-?[\d.]+) dBFS/.exec(r.stderr || '');
  return { I: I ? +I[1] : NaN, tp: Pk ? +Pk[1] : NaN };
};

// writes <out> (48 kHz stereo wav, `dur` seconds); returns false on any failure
export function mixAudio({ skill, pieceDir, piece, dur, out }) {
  const voice = path.join(pieceDir, 'voice', 'voice.wav'), score = path.join(pieceDir, 'renders', 'score.wav');
  const sc = spawnSync(process.execPath, [path.join(skill, 'tools', 'score.mjs'), pieceDir], { stdio: 'inherit' }); if (sc.status !== 0) return false;
  const bounce = piece.score === 'bounce', under = piece.musicUnder ?? 10, stereo = 'aresample=48000,aformat=channel_layouts=stereo,';
  const mus = piece.musicDb ?? +(lufsOf(voice, stereo).I - lufsOf(score, stereo).I - under).toFixed(2);
  if (!Number.isFinite(mus)) { console.error('could not measure the voice or the bed'); return false; }
  const duck = bounce ? 'threshold=0.03:ratio=3:attack=30:release=400' : 'threshold=0.06:ratio=2:attack=40:release=500';
  const mix = (gain) => spawnSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-i', score, '-i', voice, '-filter_complex', `[1:a]${stereo}apad,asplit=2[v][k];[0:a]${stereo}volume=${mus}dB[s];[s][k]sidechaincompress=${duck}[d];[d][v]amix=inputs=2:normalize=0:duration=first,volume=${gain}dB,alimiter=limit=0.8:attack=2:release=40:level=0[o]`, '-map', '[o]', '-ar', '48000', '-t', String(dur), out], { stdio: 'inherit' }).status;
  const track = piece.music === false ? null : piece.music ? path.resolve(pieceDir, piece.music) : process.env.BLOCK_TOWN_MUSIC || null;
  console.log(`  bed ${track ? `track ${path.basename(track)}` : piece.score ?? 'story'} at ${mus} dB (${piece.musicDb != null ? 'musicDb' : `${under} LU under the voice`})`);
  let gain = 9; for (let k = 0; k < 5; k++) { if (mix(gain.toFixed(2)) !== 0) { console.error('audio mix failed'); return false; } const m = lufsOf(out); console.log(`  audio gain ${gain.toFixed(2)} dB -> ${m.I} LUFS, peak ${m.tp} dB`); if (Math.abs(m.I + 14) <= 0.4) break; gain += Math.max(-3, Math.min(3, (-14 - m.I) * 1.3)); }
  return true;
}
