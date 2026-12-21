---
name: block-town
description: >-
  Make a 35 to 50 second vertical "In this world, everybody..." story Short in code: blocky people with painted faces in a
  low-poly 3D town, a fast pitched-up narrator, one bold caption word on screen at a time, and a running "huss, huss, huss"
  sound gag. Use for underdog stories where one rule everybody follows is broken by the narrator, and the narrator wins.
  Original characters and town, no game assets. Free and local (three.js, Kokoro, whisper.cpp, ffmpeg).
---

# block-town

A storytime Short in a toy town. The format: one rule that everybody in the world follows, a narrator who can't (or won't),
a training montage, a big day where the rule suddenly fails everybody else, the narrator wins, and the town copies the
narrator. The whole thing is told by a quick, slightly high narrator, one word on screen at a time.

Run everything through the CLI (`BT` = `node <skill>/bin/block-town.mjs`):

```
BT doctor                          every dependency, with the fix for anything missing
BT new <piece-dir> [--from fly]    copy the example piece to start from
BT voice <piece>                   Kokoro takes (am_michael, speed 1.05, then x1.45 faster and higher), word times from whisper.cpp
BT still <piece> shots s.jpg       a contact sheet, one frame per shot. Look at it, every time
BT still <piece> 4.6,7.2 s.jpg     frames at chosen times (use for the inside of a shot)
BT check <piece>                   size, caption safe zone and overlaps, crisp frames. Must be all PASS
BT export <piece> [out.mp4]        1080x1920 H.264, voice + music (your track, or the code-written bed) at about -14 LUFS, captions.srt
BT remix <piece> <in.mp4> [out]    a new sound mix on a finished export (after a change to the music or the levels), frames untouched
```

A piece is four files: `voice/script.json` (the lines), `piece.json` (one shot per line), `story.js` (the town, the people
and one function per shot) and `sources.md` (where the idea came from, and what is ours). One render at a time.

## 1. The story shape (about 28 lines, 45 seconds)

1. **The rule** (line 1): "In this world, everybody can ___." Then "Except me." Then the sound gag ("Huss, huss, huss.").
2. **The rule everywhere** (5 to 6 short lines): show the rule in funny everyday places. Kids fly to school. Dads fly to
   work. Grandma flies to bingo. Each line is one picture and one joke. The last one is the biggest.
3. **"But not me."** The narrator does the hard thing instead (running, climbing, swimming). The sound gag again.
4. **The montage** (one line, three cuts): "Up the hill. Around the lake. Day by day." Dawn, day, night.
5. **The big day** (2 lines): a named event, and everybody laughs at the narrator's gear.
6. **The twist** (4 to 5 lines): something breaks the rule for everybody (wind, a power cut, a flood). Short, physical,
   funny falls. Then "And me?" and the sound gag.
7. **The win** (2 lines): a number and a place. "Nobody else even finished."
8. **The lesson in one line**: someone asks how. The answer is a mirror: "While you were flying, I was running."
9. **The flip** (3 lines): next morning, the whole town does the narrator's thing. The sound gag one last time.
10. **The callback**: the first line again, with the flip. "In this world, everybody can fly. Now nobody wants to."

Rules for the copy: short lines (2 to 8 words), plain words, no names of real people, games or brands. The gag sound is
spelled `Huss, huss, huss.` in script.json (Kokoro reads it well; whisper hears "Huzz" or "Husk", which is fine because
the captions come from the script, not from whisper).

## 2. The look

- People are built from boxes: a big head with a painted face (eyes and mouth drawn on a canvas, redrawn per expression:
  happy, laugh, smile, sad, shock, curious, determined, flat), a box torso, box arms and legs, box shoes, optional hair,
  cap, tie, backpack, glasses, cheeks. Poses: stand, walk, run, fly, tumble, cheer, laugh, point, lie, sit, stretch.
- The town is boxes and simple solids: houses with gable roofs and glowing windows, lamps, low-poly trees whose crowns
  sway in the wind, buildings with a sign (`kit.building(..., { sign: 'SCHOOL' })`), hills, a road with dashes.
- Skies: `kit.sky('day' | 'dawn' | 'storm' | 'night')` sets the gradient, the light and the window glow. Night adds stars
  and a moon (`kit.moon`, `kit.halo`; move both together).
- Text in the world (signs, a banner, a pizza box) uses `kit.sign(text, w, h, { bg, fg, border })`. The text shrinks to
  fit, so long words never run off the edge.
- Captions: one word at a time on its spoken time, 128 px Poppins ExtraBold, white with a thick dark outline, at 60% of
  the height. The key words of each line (piece.json `key`) are in the accent colour.

## 3. Framing (the part that takes the time)

- Faces sit at 36% to 42% of the height so the caption at 60% never covers them. Use the story's `aim(pos, target, fov, s)`
  helper: it puts the camera at `pos` and turns it so `target` lands in the middle across and `s` of the way down.
- Flying people look best from a 3/4 chase or from the side, 7 to 12 units away. Closer than 6 and they fill the frame
  with shoe soles. Fly them above the roofs (y 9 and up) when the camera chases them over houses.
- A person in a tree hangs upside down with the legs inside the crown and the head below it, facing the camera.
- Watch for lamp posts and house walls between the camera and the subject (the camera can end up inside a house: houses
  are 6 x 7 boxes at x = +-10.5).
- Two people talking: never put the near person's head on the line from the camera to the far face. Move the camera
  1.5 to 2 units sideways so the near shoulder sits at the edge of the frame and the speaker's face is clear.
- Every shot gets a still. Look at the sheet, fix, look again. Then `check`.

## 4. Sound

- The narrator: Kokoro `am_michael` at speed 1.05, then an `asetrate` step of x1.45, so pitch and pace go up together,
  the way a clip sounds when it is sped up with "keep pitch" off. That is the trick behind the quick, slightly high
  narrators of these stories. In the example it lands at a median of about 180 Hz (am_michael is about 120 Hz at
  speed 1) and 3.3 to 5 words a second per line, and whisper.cpp still hears about 90% of the words. `--speed` and
  `--pitch` change it per piece; `--pitch 1` turns the step off.
- Music track: these stories usually run on a light, bouncy track under the narrator. Set `"music"` in piece.json (a
  path to an audio file, relative to the piece) or the `BLOCK_TOWN_MUSIC` environment variable, and that track is the
  bed. Only use music you have the rights to (for YouTube: a track from the Audio Library in YouTube Studio, credited in
  the description if it asks for that) and never commit it with the skill. `"musicStart"` skips into the track
  (seconds, e.g. past a silent intro), it loops when the story is longer, and shots marked `"quiet": true` dip it 12 dB.
  `"music": false`, or no track set, uses the code-written bed below.
- Without a track, the background music is written in code (`tools/score.mjs`), nothing sampled. The default `"score": "story"`
  is a warm storytime bed made to be heard on a phone speaker: a soft pad on every chord, a bell-piano tune, a bass with
  upper harmonics, a soft clap on 2 and 4 and shaker ticks, I-V-vi-IV at `bpm` 96 in `key` 0 (semitones above C).
  `"score": "bounce"` is the first, lighter bed (kick, ticks, plucks at 112 bpm). Shots marked `"quiet": true` keep only
  the pad, shots marked `"wind": true` get a wind swell, and the last 0.8 s fades so the loop back to the start is clean.
- export (and remix) measure the voice and the bed and set the bed `musicUnder` LU under the voice (10 by default), duck
  it a little while the narrator talks, then set the mix to about -14 LUFS. A piece can pin a fixed `musicDb` instead.
  At 10 LU under, the music is clearly there between lines and whisper.cpp still hears the same words as on the dry
  voice (134 of 146 on the example). Do not go back to a bed you can only hear on headphones: most people watch on a phone,
  and a phone speaker drops everything under about 150 Hz, so kick and bass alone read as no music at all.

## 5. What is ours

The format (a rule, a narrator who breaks it, a twist, a flip) is a common storytelling shape. Everything in a piece is
made here: the characters, the town, the script, the voice and the code-written bed. A music track is only used under a
licence you hold (section 4). Never use footage, audio, captions, logos or interface art from a game or from someone
else's video, and never rip a song out of someone else's video.

## Files

- `engine/kit3d.js`: the three.js base (renderer, sun that follows the shot, materials, primitives, camera moves).
- `engine/blocky.js`: people, faces, poses, dog, houses, trees, lamps, buildings, signs, skies.
- `engine/runtime.js`: the timeline (one shot per voice line), captions, SRT.
- `tools/render.mjs`: still / check / export in headless Chromium. `tools/score.mjs`: the bed. `tools/voice.mjs`,
  `tools/align.mjs`, `tools/kokoro_lines.py`: the voice and word times.
- `examples/fly/`: the first piece ("In this world, everybody can fly").
