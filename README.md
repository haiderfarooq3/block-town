# block-town

A free Claude Code skill that makes vertical story Shorts in code: **"In this world, everybody can fly. Except me."**
Blocky people with painted faces in a low-poly 3D town, a quick, slightly high narrator, one bold word on screen at a
time, and a running "huss, huss, huss" gag. The characters, the town, the script and the voice are all made here; the
music is a track you have the rights to, or a bed written in code.

Demo Short: https://youtube.com/shorts/8uIZYmpllsg

Write-up: https://haiderfarooq.dev/blog/block-town-in-this-world-story-shorts-in-code

## How it works

- three.js + Canvas 2D in headless Chromium draw the town and the people, one shot per line of the script
- Kokoro (local) reads the lines, then the take is sped up x1.45 with the pitch going up with it (the trick behind the
  quick, slightly high narrators of these stories); whisper.cpp times every word for the captions
- background music: point `"music"` in piece.json (or `BLOCK_TOWN_MUSIC`) at a track you have the rights to, e.g. one
  from the YouTube Audio Library, and it plays under the story; without one, a warm storytime bed written in code (pad,
  bell-piano tune, bass, soft beat). Either way it sits 10 LU under the voice so it is heard on a phone, mixed to about
  -14 LUFS with ffmpeg. No track is shipped in this repo.
- `check` fails on captions outside the safe zone, overlapping text and blurry frames

## Install

1. Clone into `~/.claude/skills/block-town` (or a project's `.claude/skills/`), then run `npm install` and
   `npx playwright install chromium` in that folder.
2. Node 18+ and ffmpeg on PATH.
3. Kokoro: `pip install kokoro-onnx soundfile`, put `kokoro-v1.0.onnx` and `voices-v1.0.bin` in
   `~/.cache/kokoro/models` and `~/.cache/kokoro/voices` (or set `KOKORO_DIR`), and set `KOKORO_PY` to that Python.
4. whisper.cpp: `whisper-cli` and `ggml-base.en.bin` in `~/.cache/whisper/` (or set `WHISPER_CLI` and `WHISPER_MODEL`).
5. `node bin/block-town.mjs doctor` lists anything still missing.

## Use

```
node bin/block-town.mjs new my-piece --from fly
node bin/block-town.mjs voice my-piece
node bin/block-town.mjs still my-piece shots sheet.jpg
node bin/block-town.mjs check my-piece
node bin/block-town.mjs export my-piece out.mp4
node bin/block-town.mjs remix my-piece out.mp4 out-new-mix.mp4   # new music mix, same frames
```

A piece is four files: `voice/script.json` (the lines), `piece.json` (one shot per line), `story.js` (the town, the
people and one function per shot) and `sources.md`. Or ask Claude Code for "a block-town story where everybody can
___" and it follows SKILL.md: the story shape, the look, the framing rules and the sound.

Tested on Windows 11 with an Intel Iris Xe GPU: the 41 second example exports in about 100 seconds. macOS and Linux
are untested.

## Licence

MIT (see LICENSE). Credits for the tools and fonts are in NOTICE.md. Not affiliated with any game; no game footage,
art or audio is used.