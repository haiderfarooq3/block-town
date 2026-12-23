---
name: block-town
description: >-
  Make a 30 to 50 second vertical "In this world, everybody..." story Short in code: blocky people with painted faces in a
  low-poly 3D town, a fast pitched-up narrator, one bold caption word on screen at a time, and a running "huss, huss, huss"
  sound gag. Use for underdog stories where one rule everybody follows is broken by the narrator, and the narrator wins.
  Has a full Pakistan set (gali, bazaar, chai stall, rickshaws, painted trucks, street and stadium cricket, a northern
  valley, old brick cities and forts, animals, clothes). Every export is checked and ends in PASS or FAIL.
  Original characters and places, no game assets. Free and local (three.js, Phonon, whisper.cpp, ffmpeg).
---

# block-town

A storytime Short in a toy town. The format: one rule that everybody in the world follows, a narrator who can't (or won't),
a training montage, a big day where the rule suddenly fails everybody else, the narrator wins, and the town copies the
narrator. The whole thing is told by a quick, slightly high narrator, one word on screen at a time.

Run everything through the CLI (`BT` = `node <skill>/bin/block-town.mjs`):

```
BT doctor                          every dependency, with the fix for anything missing
BT new <piece-dir> [--from fly]    copy an example to start from: fly (a town) or flying-rickshaw (Pakistan)
BT voice <piece>                   Phonon takes (Miles, speed 1.2, then x1.3 faster and higher), word times from whisper.cpp; --only l03 = one line again, voice --setup installs Phonon, --engine kokoro = the old voice
BT dry <piece>                     a one-second test without drawing: crashes, a camera under the ground, faces that are hidden
BT still <piece> shots s.jpg       a contact sheet, one frame per shot. Look at it, every time
BT still <piece> 4.6,7.2 s.jpg     frames at chosen times (use for the inside of a shot)
BT export <piece> [out.mp4]        checks the piece, renders, mixes, checks the file, saves out.srt and out-sheet.jpg
BT check <piece> [out.mp4]         the same checks on their own. The last line is CHECK: PASS or CHECK: FAIL (...)
BT remix <piece> <in.mp4> [out]    a new sound mix on a finished export (after a change to the music or the levels), frames untouched
```

A piece is four files: `voice/script.json` (the lines), `piece.json` (one shot per line), `story.js` (the places, the people
and one function per shot) and `sources.md` (next to the piece or next to the export). One render at a time.

New since 23 December 2026 (nothing was removed, older pieces still render and simply get the new light, faces and sound):
`export` first checks the piece and stops there with `CHECK: FAIL` when something is wrong (`--force` renders it anyway), then
checks the finished file; `dry` is new; `sources.md` is now required; new pieces should leave `accent`, `captionY` and
`captionPx` out of piece.json to get the trend captions.

## The check: only post a piece that says CHECK: PASS

`BT export` runs it by itself. `BT check <piece> <out.mp4>` runs it again, for example after adding `sources.md`. The exit
code is 0 for PASS and 1 for FAIL, and every line says what to fix. It looks at:

| the piece, before rendering | the finished file |
|---|---|
| script: every script line has a shot, and the words on screen are the script | size 1080x1920, frame rate, H.264, length 15 to 60 s |
| word times come from the real voice | no black frames, no picture that stands still for over 1.2 s |
| text: every caption inside the Shorts safe zone, nothing overlaps | loudness -15 to -13 LUFS, true peak at or under -1 dBTP |
| faces: in view, lit, not under the caption | sound starts at once, is not cut off at the end, no clicks |
| hook: a word on screen and movement in the first 0.4 s | captions: the .srt is the script, word for word, in time |
| ending: 0.25 to 2 s after the last word | sources: see below |
| crisp: sharp edges and a full range of light in every beat | a contact sheet is saved next to the export |
| words: nothing about gambling, betting or crypto and no game's name, in the lines, the title or on a sign | the same for title.txt, description.txt, caption.txt, tags.txt and pinned-comment.txt next to it |

Then **look at the sheet** (`<out>-sheet.jpg`: the first frame, one still per beat, the last frame). A person would stop on:
a face you can't read, a prop floating or sticking through something, a wrong word on a sign, a joke that isn't visible.

The word check stops things like a bingo hall, a lottery ticket or the name of a game: the list is in `tools/words.mjs`, in
English and Urdu. A story really about a game can let its name through with `"allow": ["Minecraft"]` in piece.json.
Gambling, betting and crypto can never be allowed: use other words.

`sources.md`: a made-up story needs the line `No facts to check: a made-up story ...`. A story that states facts (history,
a place, a record) needs `"facts": true` in piece.json, at least 2 source links, and the date they were checked
("Checked: 2026-12-23"). No sources file, or a fact piece with fewer than 2 links or no date, is a FAIL.

## 1. The story shape (24 to 28 lines, 38 to 48 seconds)

1. **The rule** (line 1, under 3 seconds): "In this world, everybody can ___." Then "Except me." Then the gag ("Huss, huss, huss.").
   The first frame already shows the rule, big and moving: that is the hook.
2. **The rule everywhere** (3 to 6 short lines): show the rule in funny everyday places. Kids fly to school. Dads fly to
   work. Grandma flies to karate. Each line is one picture and one joke. The last one is the biggest.
3. **"But not me."** The narrator does the hard thing instead (running, climbing, swimming). The gag again.
4. **The montage** (one line, three cuts): "Up the hill. Around the lake. Day by day." Dawn, day, night.
5. **The big day** (1 or 2 lines): a named event, and everybody laughs at the narrator.
6. **The twist** (4 to 5 lines): something breaks the rule for everybody (wind, fog, a power cut). Short, physical,
   funny falls. Then "And me?" and the gag.
7. **The win** (1 or 2 lines): a number and a place. "Nobody else even finished."
8. **The lesson in one line**: someone asks how. The answer is a mirror: "You know the sky. I know the streets."
9. **The flip** (2 or 3 lines): next morning, the whole town does the narrator's thing.
10. **The callback**: the first line again with the flip, and the last joke. End on the same picture as the first frame
    ("Except the goat." and the goat flies over the same street), so the Short loops without a seam.

Rules for the copy: short lines (2 to 8 words), plain words, no names of real people, games or brands. The gag is spelled
`Huss, huss, huss.` in script.json. When a word is said differently from how it is written, add `"say"`:
`{ "text": "The whole gali laughed.", "say": "The whole gully laughed." }`. The caption always shows `text`. Handy ones:
gali = gully, wala = wahla, Ammi = Ummi, chappal = chuppal, 150 = one fifty.

Order of work: write the script and the shots, `BT voice`, `BT dry` until it passes (it also says which faces a prop covers),
`BT still ... shots` and look, fix, then `BT export`.

## 2. Writing story.js

`build(T, kit, { word, line, V, P, beats })` makes the places and the people once and returns `(t, beat, u) => {...}`,
which stages one line: `beat.line` is its id, `u` runs 0 to 1 over the shot, `t` is the time in seconds. `word('l04', 2)`
is the moment word 2 of that line is spoken (-1 = the last word): time the joke on the word. Frames are drawn in any
order, so set every position from `t` and `u`, and hide everybody at the start of each frame. Copy the pattern in
`examples/flying-rickshaw/story.js`: a `SHOT` table with one short function per line.

- **Several places**: `kit.stage('bazaar', () => { ...build it... })`, then `kit.show('bazaar')` at the start of a shot.
- **People**: `kit.blocky({ shirt, pants, hair, hairColor, cap, skin, print, glasses, ... })`; the full list of looks is at the
  top of `person` in `engine/people.js`. Hair: short, spiky, messy, side, curly, long, bob, bun, ponytail. Faces: smile
  happy laugh proud sad worried cry shock scared curious determined angry grit flat sly sleepy. They blink on their own.
- **Poses**: stand walk run fly tumble cheer laugh point wave shrug think talk hold lie sleep sit rest stretch push, or
  `pose({ armL: [forward, out], legR: [...], lean, nod, look, face })`. `place(x, z, yaw, y)` first; people face +z.
- **Town**: road, house, btree, lamp, building (with `sign`), fence, bush, bench, scatter('grass' | 'flowers', ...), sign.
- **Sky**: `kit.sky('day' | 'dawn' | 'storm' | 'night' | 'snow' | 'fog')` in each shot. `kit.light([x, y, z], span)` = where the
  shadows are drawn (the subject, 7 to 12 for people, 16 to 20 for a street).
- **Effects** (call them inside a shot): dust, steps (running feet), confetti, streak, smoke (steam: color '#ffffff'),
  splash (color, color2), `bubble(person, 'PIZZA!', t0)` = a thought bubble that pops up, `bubble(person, { board: '150' }, t0)` = a board.
  Fireworks: `const SHOW = kit.fireworkShow({ from: 0, to: 4 })` once, then in a shot `const f = kit.fireworks(t, SHOW); kit.flash(f.k, f.color)`
  (the flash lights the town with every burst). Put them in open sky: a tower or a roof in front hides them.

### The camera: call one of these last

| helper | what it is for |
|---|---|
| `closeUp(person, u, { size: 0.42, yaw: 0.35 })` | a face, `size` of the frame width; it moves in a little |
| `follow(person, u, { yaw: 0.4, dist: 4.6 })` | moves with a running person; yaw 0 = in front, 1.57 = from the side |
| `twoShot(a, b, u)` and `over(near, far, u)` | two people talking, and over one shoulder to the other face |
| `insert(object, u, { size: 0.6 })` | one thing fills the frame: a sign, a cup, a shoe |
| `wide([x, y, z], u, { yaw, dist, h, to })` | a place; `to` is where the move ends |
| `aim(pos, target, fov, s)` | full control: target sits in the middle, `s` of the way down (0 = top) |
| `shake(t, t0)` and `punch(t, t0)` | after a camera call: a knock, or a quick push in on a key word |

- Keep faces at 30% to 45% of the height (`s` 0.3 to 0.45): the caption sits at 66%.
- Cut inside a long line. No single camera shot over 4 seconds; most are 1 to 2.
- A gali is narrow (walls at x = 3.6): film it from the front or the back. For side views use a road or a square.
- Flying things read best from a 3/4 chase or the side, 7 to 12 units away; closer, and you mostly see the undersides.
  Over houses, fly them above the roofs (y 9 and up).
- Someone sitting behind a driver: film from their side (`yaw` + for a passenger on the right, - on the left), or the driver's
  head covers them. `still` shows it; the check only warns when no face in a shot can be read.
- The key light always comes from over the camera's shoulder, set once per cut, so faces are lit from every angle. A camera
  that stands still gets a slow push in by itself (`"push": false` in piece.json turns that off).
- Two people talking: keep the near head off the line from the camera to the far face (that is what `over` does).

## 3. The Pakistan set (`kit.pk`)

For stories set in Pakistan: everyday life, history, hidden places, the north and its folk tales, street cricket and PSL
nights. All of it is built in code. **See all of it first: `docs/pakistan-scenes.jpg`** (34 scenes, the name under each one;
the code for each, with a camera that works, is in `examples/pakistan-room/story.js`). `BT new <dir> --from flying-rickshaw`
gives a full story that uses most of it.

- **Streets**: `pk.gali({ seed })` (a narrow street of flat roofs, balconies, water tanks, washing, wires), `pk.home(x, z, { floors,
  balcony: 1, yaw })`, `pk.wires`, `pk.bunting(a, b)`, `pk.lights(a, b)`, `pk.charpai`, `pk.stool`, `pk.haveli` (carved wooden balconies).
- **Shops**: `pk.bazaar({ seed, names })`, `pk.shop(x, z, { name, kind })` with kind fruit, spice, cloth, sweets, pots, bangles,
  books or cricket, `pk.chai(x, z)` (returns `keeper` = where the chai wala stands, and `steam(t)`), `pk.cart(x, z, { kind: 'mango' | 'orange'
  | 'corn' | 'gola' | 'balloons' })`.
- **Vehicles**: `pk.rickshaw`, `pk.truck` (painted panels, crown, chains; `slogan` on the back), `pk.jeep`, `pk.motorbike`, `pk.cycle({ milk: true })`.
  `v.place(x, z, yaw, y).drive(distance, t)` turns the wheels; `pk.seat(person, v, 'driver' | 'back' | ..., t)` sits someone in it;
  `pk.wings(v).flap(t)` makes it fly.
- **Cricket**: `pk.stumps(x, z)` (`userData.hit(t, t0)` makes them fly), `pk.bat(person.spine, { y: 0.42, z: 0.45 })`, `pk.tapeBall()`, `pk.hardBall()`,
  `pk.pitch`, `pk.stadium({ colors: ['#0f9d58', '#1d5fd1'] })` with `crowd(t, level)` and `score('NEED 6\nOFF 1 BALL')`.
- **The north**: `pk.valley({ blossom })` (snow peaks, turquoise lake and river, pines, stone huts, terraces, a rope bridge; `water(t)`,
  `bridge.at(u)`), or its parts `pk.peak`, `pk.pines`, `pk.hut`, `pk.bridge`, `pk.boulder`.
- **A wedding (the party only, never the ceremony)**: `const v = kit.stage('shaadi', () => pk.shaadi())` builds a lawn with a shamiana
  tent, a lit gate (`name: 'KHUSH AMDEED'`), string lights, flowers, a stage with a sofa, four round tables and big pots of food.
  It returns `sofa` and `tables` (seats), `floor` (the dance floor), `clock` and `fire(t)`. Best at `kit.sky('night')`. The parts also work
  alone: `pk.shamiana(x, z)`, `pk.gate`, `pk.garland(a, b)`, `pk.lights(a, b, { colors: true })`, `pk.lightCurtain(x, z, w, h, { yaw })` (lights down
  the front of a wedding house), `pk.table`, `pk.chair`, `pk.deg` (a food pot), `pk.car(x, z)` (flowers and ribbons; `deco: false` for a plain car),
  `pk.dholwala()` then `.place(...).drum(t)`, `pk.dance(person.place(...), t, { style: 'bhangra' | 'luddi' })`, `pk.haar(person)` (a garland), and for a
  story about time `pk.clock(parent, { r: 0.7 }).set(20, 5)`, `pk.watch(person)`, `pk.invite(person.hand, { time: '8:00 PM' })`.
- **Folk tales and hidden places**: `pk.who('fairy')` + `pk.fairyWings(person).flap(t)`, `pk.campfire(x, z)` (`userData.fire(t)`, it lights the faces),
  `pk.boat(x, z)` for a lake (`.float(t)`, seats driver, left, right, front), `pk.cave`, `pk.glacier`, `pk.lantern(person.hand)`.
- **Old places**: `pk.brickCity()` (straight lanes of baked brick, drains, a well), `pk.bath()`, `pk.fort()`.
- **Animals**: `pk.animal('goat' | 'markhor' | 'buffalo' | 'camel' | 'donkey' | 'yak' | 'leopard')` with stand, eat, walk and run.
- **People**: `pk.who('kid' | 'boy' | 'girl' | 'ammi' | 'abbu' | 'aunty' | 'uncle' | 'dada' | 'dadi' | 'chaiwala' | 'driver' | 'shopkeeper' | 'student' |
  'northman' | 'northkid' | 'northgirl' | 'bowler' | 'batter' | 'fielder' | 'umpire' | 'king' | 'queen' | 'villager' | 'ancient' | 'bride' | 'groom' |
  'guest' | 'dholwala' | 'cook' | 'waiter' | 'fairy' | 'prince' | 'trader', { ...changes })`, `pk.crowd(n)` for extras.
- **Sitting down**: `person.sitAt(seat, t, 'happy')` with a seat from `v.sofa`, `v.tables`, `pk.charpai(x, z).userData.seats` or `pk.stool(x, z).userData.seats`;
  or `person.place(x, z, yaw).sitOn(0.56, t)` with the height of the seat. In a vehicle use `pk.seat`.
- **Food and small things**: kettle, cup, plate('samosa' | 'jalebi' | 'paratha'), mangoes, matka, chappal; to hold up to the camera: `pk.trophy`, `pk.seal`
  (an old Indus clay seal), `pk.scroll(parent, { lines: ['MEET ME', 'AT THE LAKE'] })`. Put them in a hand with `parent = person.hand`.

Keep it kind and safe: no religious buildings or symbols, no party flags or politics, nothing military, no real brands, team
names on shirts, crests or player faces, no betting. A legend is told as a legend ("people here say"). A history story
states only what its sources say.

## 4. The look

- Toy plastic people with rounded edges, big heads and painted faces; soft, bright light; clean colours; block clouds.
- Captions follow the trend: capitals, yellow with a thick dark outline, the key words of a line (piece.json `key`) in green,
  116 px at 66% of the height, one word at a time on its spoken time. `captionColor`, `captionKey`, `captionPx`, `captionY` and
  `captionCaps` change it. A piece that sets `accent` (the first ones did) keeps the older look: white words, key words in the
  accent colour, at 60%. `"captionY": 0.72` on one shot in piece.json moves the caption for that shot only, for example off a
  name plate or a sign (keep it between 0.45 and 0.76, clear of the face and of the app's buttons).
  `"captionTail": 0.45` on the last shot takes the last word away that many seconds after it is spoken (for an ending that
  runs back into the first picture).
- `kit.sign(text, w, h, { bg, fg, border })` for text in the world. It shrinks to fit. `double: true` = readable from both sides
  (a signpost, a banner over the street). Read every sign on the sheet.

## 5. Sound

- **The narrator**: Phonon `Miles` at speed 1.2, then an `asetrate` step of x1.3, so pitch and pace go up together,
  the way a clip sounds when it is sped up with "keep pitch" off. `--speed` and `--pitch` change it; `--pitch 1` turns the
  step off. Other voices: `--voice Preston` (low, steady: facts, numbers, news), `Juniper` (a warm woman's voice: gentle, personal stories), `Sterling` (a showman: old newsreels, ads) or `Micah` (bright and quick: light, funny videos). Phonon reads a year the way people say it (1849 is "eighteen forty-nine"); for a count, write 1,849 with the comma. No Phonon yet? `BT voice --setup` installs it once (free, Python 3.9 or newer). `voice <piece> --only l03,l07` takes
  single lines again in the voice the piece already has; add `--seed 1` for another reading of a line. Phonon speaks English
  only: a line in another language goes to Kokoro, and so does everything when Phonon isn't installed. The voice of the first stories is still there: `--engine kokoro`, or a Kokoro name such as `--voice am_michael` (1.05, x1.45). The lines are evened
  out in level, and the mix takes out rumble and adds a little clarity.
- **Music**: set `"music"` in piece.json (a path to an audio file, relative to the piece) or the `BLOCK_TOWN_MUSIC` environment
  variable, and that track plays 10 LU under the voice (`musicUnder`). Only use music you have the rights to (for YouTube: a
  track from the Audio Library in YouTube Studio, credited in the description if it asks for that) and never commit it.
  `"musicStart"` skips into the track, shots marked `"quiet": true` dip it 12 dB. `"music": "none"` = voice and effects only (for
  a platform where you add a sound from its own library; the older `"music": false` + `"musicDb": -99` still works). Without a
  track, a storytime bed written in code plays (`tools/score.mjs`; `"score": "bounce"` is a lighter one, `"wind": true` on a shot
  adds a wind swell). `"musicDb"` sets a fixed level instead of `musicUnder`.
- **Effects**, made in code (`tools/sfx.mjs`): every "huss, huss, huss" line gets soft running steps and a breath by itself
  (`"autoSfx": false` turns that off). Add more on a shot: `"sfx": [["whoosh", 0.1], ["thud", "w3"], ["cheer", "w-1", -4]]` = the name, when
  (seconds into the shot, or a word of the line), and dB. Names: pop whoosh boing thud ding sparkle step breath cheer splash
  slurp glug pour plop ring horn truckhorn bell clockbell rocket firework sneak rip coins print chirp hic achoo baa woof moo meow squawk coo babble shutter pages windup rain genset gensetdie bat stumps dhol tick. One or two per joke is plenty; `"sfx": false` in piece.json turns all of them off.
- The mix is set to -14 LUFS with the true peak under -1 dBTP, with a short fade at the end so the loop is clean.

## 6. What is ours

The format (a rule, a narrator who breaks it, a twist, a flip) is a common storytelling shape. Everything in a piece is
made here: the characters, the places, the script, the voice, the effects and the code-written bed. A music track is only used
under a licence you hold. Never use footage, audio, captions, logos or interface art from a game or from someone else's
video, and never rip a song out of someone else's video.

## Files

- `engine/kit3d.js` (renderer, light, materials, solids), `engine/post.js` (contact shadows, colour), `engine/people.js`, `engine/town.js`,
  `engine/camera.js`, `engine/pakistan.js` (vehicles, painting), `engine/pakistan-places.js` (streets, shops, cricket, mountains, animals,
  clothes), `engine/pakistan-shaadi.js` (the wedding), `engine/pakistan-tales.js` (folk tales, history props), `engine/runtime.js` (timeline, cuts, captions, SRT).
- `tools/render.mjs` (still, check, export), `tools/qa.mjs` (the checks on a finished file; `node tools/qa.mjs any.mp4` works too),
  `tools/mix.mjs`, `tools/sfx.mjs`, `tools/score.mjs`, `tools/voice.mjs`, `tools/align.mjs`, `tools/phonon_lines.py` (the voice), `tools/kokoro_lines.py` (the older one).
- `examples/fly/` ("everybody can fly"), `examples/flying-rickshaw/` ("every rickshaw can fly. Except mine.") and
  `examples/pakistan-room/` (one still of every Pakistani scene, `docs/pakistan-scenes.jpg`).
