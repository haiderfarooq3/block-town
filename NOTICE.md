# Notices

block-town is MIT licensed (see LICENSE). Its 3D base comes from metaphor-reel, and its voice, alignment and server tools from twist-toon and paper-reel
(MIT, Haider Farooq, the same author). It uses, but does not include, these open source projects:

- three.js (MIT), installed by `npm install`, draws the town and the people.
- Playwright (Apache-2.0), installed by `npm install`, drives headless Chromium.
- Phonon, installed separately, for the voice: the `phonon-31m-en` model and its voices by Gradium (Apache-2.0, https://huggingface.co/gradium/phonon-31m-en and https://huggingface.co/gradium/phonon-voices) and the `ptts` package that runs them (MIT or Apache-2.0, https://github.com/gradium-ai/xn-ptts). Only this English 31m model: Gradium's other sizes are CC BY-NC.
- Kokoro (kokoro-onnx, MIT; Kokoro-82M weights, Apache-2.0), installed separately, only for `--engine kokoro`.
- whisper.cpp (MIT), installed separately, for word timing.
- ffmpeg (LGPL/GPL builds), installed separately, for encoding.

Bundled fonts, under the SIL Open Font License 1.1, with their licence file next to them in `engine/fonts/`:

- `Poppins-Bold.ttf`, `Poppins-ExtraBold.ttf`: Poppins, Copyright 2020 The Poppins Project Authors
  (https://github.com/itfoundry/Poppins). Licence: `OFL-Poppins.txt`.

`tools/voice.mjs` was adapted from the MIT-licensed animate skill by cth9191 (https://github.com/cth9191/animate),
Copyright (c) 2026 cth9191.

No footage, images, characters or music from anyone else are used: every frame is drawn in code, the characters and
scenes are original, and the music is synthesized at render time. The example (`examples/fly`) is a made-up story,
so it has no facts to source.
