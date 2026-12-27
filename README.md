# block-town

A free Claude Code skill that makes vertical story Shorts in code: **"In this world, everybody can fly. Except me."**
Blocky people with painted faces in a bright low-poly 3D town, a quick, slightly high narrator, one bold word on screen
at a time, and a running "huss, huss, huss" gag. There is also a full Pakistan set (a gali, a bazaar, chai stalls,
rickshaws, painted trucks, street cricket, a wedding tent with a dhol, a mountain valley, old brick cities). The characters, the places, the script,
the voice and the sound effects are all made here; the music is a track you have the rights to, or a bed written in code.
Every export is checked and ends in PASS or FAIL.

![34 Pakistani scenes, people and props, each with its name](docs/pakistan-scenes.jpg)

Demo Short: https://youtube.com/shorts/8uIZYmpllsg

Write-up: https://haiderfarooq.dev/blog/block-town-in-this-world-story-shorts-in-code

## How it works

- three.js + Canvas 2D in headless Chromium draw the town and the people, one shot per line of the script
- Phonon (a small local voice model, runs on the CPU) reads the lines, then the take is sped up x1.3 with the pitch going up
  with it (the trick behind the quick, slightly high narrators of these stories); whisper.cpp times every word for the captions.
  The first stories used Kokoro, and `--engine kokoro` still does
- background music: point `"music"` in piece.json (or `BLOCK_TOWN_MUSIC`) at a track you have the rights to, e.g. one
  from the YouTube Audio Library, and it plays under the story; without one, a warm storytime bed written in code (pad,
  bell-piano tune, bass, soft beat). Either way it sits 10 LU under the voice so it is heard on a phone, mixed to about
  -14 LUFS with ffmpeg. No track is shipped in this repo.
- captions: one word at a time, capitals, yellow with a dark outline, the key word of a line in green
- sound effects made in code: soft running steps under every `huss, huss, huss`, and pops, whooshes, bells and splashes you
  place on a shot
- `dry` runs the whole story in Node in about a second and reports crashes and hidden faces before anything is drawn
- `export` ends with a check of the finished file: size, frame rate, length, no black or frozen frames, loudness (-14 LUFS,
  peak under -1 dBTP), captions inside the safe zone and word for word the script, no gambling, betting or crypto words and no game names (in the
  lines, on signs and in the title and description next to it), a sources file, and it saves a contact
  sheet of stills next to the video. The last line is `CHECK: PASS` or `CHECK: FAIL`.

## Install

1. Clone into `~/.claude/skills/block-town` (or a project's `.claude/skills/`), then run `npm install` and
   `npx playwright install chromium` in that folder.
2. Node 18+ and ffmpeg on PATH.
3. The voice: `node bin/block-town.mjs voice --setup` installs the narrator, Phonon, once (free, about 100 MB with its model; it
   needs Python 3.9 or newer). The model and its voices are [Apache 2.0](https://huggingface.co/gradium/phonon-31m-en), so paid work is fine.
   Only for the older voice and lines that aren't in English (`--engine kokoro`): `pip install kokoro-onnx soundfile`, put `kokoro-v1.0.onnx` and
   `voices-v1.0.bin` in `~/.cache/kokoro/models` and `~/.cache/kokoro/voices` (or set `KOKORO_DIR`), and set `KOKORO_PY`.
4. whisper.cpp: `whisper-cli` and `ggml-base.en.bin` in `~/.cache/whisper/` (or set `WHISPER_CLI` and `WHISPER_MODEL`).
5. `node bin/block-town.mjs doctor` lists anything still missing.

## Use

```
node bin/block-town.mjs new my-piece --from fly                # or --from flying-rickshaw for a Pakistani street
node bin/block-town.mjs voice my-piece
node bin/block-town.mjs dry my-piece                          # a one-second test, nothing is drawn
node bin/block-town.mjs still my-piece shots sheet.jpg
node bin/block-town.mjs export my-piece out.mp4               # render, mix, check, out-sheet.jpg and out.srt
node bin/block-town.mjs check my-piece out.mp4                # the checks again on a finished file
node bin/block-town.mjs remix my-piece out.mp4 out-new-mix.mp4   # new music mix, same frames
```

A piece is four files: `voice/script.json` (the lines), `piece.json` (one shot per line), `story.js` (the town, the
people and one function per shot) and `sources.md`. Or ask Claude Code for "a block-town story where everybody can
___" and it follows SKILL.md: the story shape, the look, the framing rules and the sound.

Tested on Windows 11: with a GTX 1650 a 40 second story exports, mixes and checks in about a minute, with an Intel
Iris Xe in about three. macOS and Linux are untested.

## The voice

The narrator is `Miles` at speed 1.2, then x1.3 faster and higher. Pick another one with `voice my-piece --voice Juniper`:

- `Miles`: drops low and comes back up. For stories, twists, how things work
- `Preston`: low, steady, clear. For facts, numbers, news, documentary
- `Juniper`: a warm woman's voice. For gentle and personal stories
- `Sterling`: a showman. For old newsreels, ads
- `Micah`: bright and quick. For light, funny videos

They read English only. A line in another language goes to Kokoro, the older voice.

## Licence

MIT (see LICENSE). Credits for the tools and fonts are in NOTICE.md. Not affiliated with any game; no game footage,
art or audio is used.

Want one made for your product or channel instead? [Pick a style and say what it's for](https://haiderfarooq.dev/content?style=block-town#start). Or ask for [a style of your own](https://haiderfarooq.dev/content?style=own#start), as finished videos or as a skill like this one.
