# Sound

Read this before touching anything under `src/sound/`, and add to it what you learn. It is the memory of whoever looks
after the sound of Bonseki.

## What it must feel like

You are standing where the camera is. Every sound comes from the thing that makes it, grows as you approach, passes to
the other ear as you turn, and goes dull behind a house. Most of a quiet place is silence with small events in it.

- **One metre rule** (enuzzo, 2026-12-31). A river has its full level one metre from its surface and fades from there.
  Nothing gets louder than that by adding shoreline.
- **Slow water does not hiss.** A continuous band of noise reads as a waterfall. Under a current of about 0.85 water is
  only ripples against stone, each at its own point of the bank. Via Sakura must stay gentle and sweet.
- **Nothing all at once.** A sound without a place needs a reason; there are two (the breeze and the hum of a town), both
  barely audible.
- **Boats speak wood.** Water along the planks, slaps, creaks, the strain of the mooring, a pole. A wooden boat creaks
  more than a painted one, and a moving hull has more water than a moored one.
- **A night has crickets, never a wall of them** (enuzzo, 2026-12-31). Each is one animal with its own bush, pitch and
  pace; it rests as long as it sings, and hushes when the camera comes within three metres. Silent by day and in rain.
- **The ocean under a cliff is weight, not hiss** (enuzzo, 2026-12-31: "the distant sound of the ocean"). It becomes surf
  only on the way down to the rocks.
- **Real recordings for gestures, synthesis for what lasts.** Never loop a recording audibly.

## The chain

| File                               | What it does                                                                                                                                                                                              |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/sound/score.mjs`              | `survey` finds the points of a place: banks, falls, trees, kitchens, roofs, walls. `score` says who sounds, where, how loud, how often. `reach` holds distance and falloff of every family. No Web Audio. |
| `src/sound/thickets.mjs`           | The wet forest (`canopy`) and who sings in it after dusk (`chorus`); where crickets sit on a dry coast: beds along a stair, scrub of the hill, at least three metres apart.                               |
| `src/sound/hollow.mjs`             | Caves: the way sound takes round by the mouth, the drips, and the answer of the room.                                                                                                                     |
| `src/sound/ears.mjs`               | The camera as two ears: gain, level and arrival of each ear, treble lost to air, to the back of the head and to walls.                                                                                    |
| `src/sound/desk.mjs`               | Plays the score: a strip per source, six groups with a fader each, one short room, makeup for faint places, limiter.                                                                                      |
| `src/sound/acoustic-gestures.mjs`  | Gestures made on the device: `~name` in a score.                                                                                                                                                          |
| `src/sound/takes.mp3`, `takes.mjs` | Recorded gestures in one file, and where each begins. Written by `tools/takes.py`.                                                                                                                        |
| `src/app/listening.mjs`            | The button, the browser's rules on audio, the position of the boat.                                                                                                                                       |

Loudness in a score: `rms` of the finished noise for a band, linear gain for a take (the loudest 200 ms of every take are
at -16 dBFS, textures at -20). `near` is where a source has the level written; `roll` is 1 for a point (6 dB per
doubling), about 0.75 for a bank or a wood.

A bed with `song` is a singer: `every` is its pace in seconds, `pitch` its voice, `gain` its level. The desk keeps one strip
for each and writes the chirps in it, so a chorus costs a few nodes and no voices.

A quiet place opens the ears by up to 13 dB, slowly, so that a valley seen from a hundred metres is faint and not mute.

## Where the recordings come from

Only CC0, or ours. The originals and their credits are in `$PAYLOAD_DIR/suoni/` (`CREDITI.md`): water at a stone bank,
lake waves, the inside of a sailing boat, a creaking fishing ship, blows on wood, a breeze in leaves, and the birds and crickets of our own game
One Square Metre, rendered from its synthesis. A new source needs its licence written there before its first commit.
Stock licensed for one film stays in that film.

## Judging a change

1. `node tests/unit/sound-test.mjs`: sides, distances, the one metre rule, no roar at Via Sakura.
2. Render every place offline, old and new, same camera, plus three walks: down to a river, a full turn on a bank, a full
   turn beside the boat. The script is `$PAYLOAD_DIR/suoni/strumenti/rendi.mjs`.
3. Measure (`misura.py`): loudness, true peak, how far the level moves between its quiet and its loud moments (a hiss
   stays under 3 dB), balance of the two ears during the turn. Look at the spectrogram: gestures are separate marks, a
   roar is a wall.
4. A number never proves that a sound is beautiful. Put old and new side by side on a page with players and let enuzzo
   choose, on headphones.

## Levels on 2026-12-31

Integrated loudness, before and after the desk. Opening view unless noted.

| Place                                  | Before     | After      |
| -------------------------------------- | ---------- | ---------- |
| Via Sakura                             | -29.0 LUFS | -32.0 LUFS |
| Village on the river                   | -26.5 LUFS | -36.6 LUFS |
| Lake house                             | -31.5 LUFS | -37.9 LUFS |
| Coral point                            | -27.8 LUFS | -36.0 LUFS |
| Gorge                                  | -24.4 LUFS | -33.8 LUFS |
| Lighthouse                             | -23.4 LUFS | -31.3 LUFS |
| Neon alleys, rain                      | -26.5 LUFS | -35.7 LUFS |
| Village, walking down from 40 m to 1 m | -23.5 LUFS | -27.4 LUFS |
| Via Sakura, 3 m from the boat          | -26.6 LUFS | -29.8 LUFS |

## The villa over the ocean

A place of type 2 whose rock is a scanned one (`sites.cliff` in the survey) gets this voice; no other place changed. The study,
the players and a renderer that needs no 3D engine (`rendi-villa.mjs`, seconds instead of minutes) are in
`$PAYLOAD_DIR/suoni/big-sur/`.

- Before, every position sounded the same, terrace and sixty metres away within half a decibel: leaves in a wind of 13 m/s
  covered everything, and lake waves lapped at the foot of the cliff. The wind of the state is the one that raised the sea;
  on the land behind a cliff it counts for an eighth.
- The sea is four bands: `swell` and `boom` fall slowly with distance, `surf` and `foam` are at their level one metre from the
  water. A swell every eleven seconds, almost together along the coast: with a phase of its own for each quarter the waves
  filled each other's silences and it was a hiss again.
- Tree crickets at 2.4 kHz in the shrubs, a few field crickets at 4.5 kHz in the grass, about one chirp a second, as on a
  night of 15 degrees. They begin at 17.6 and are all there at 18.5.
- The pool laps within a few metres (gone at seven), the fire breathes from 16.2 on and is gone at four metres. Both heights come
  from `foundation()`: the ground under a villa on the brink is a metre lower than its floor.

| Villa, before and after       | 17.1                     | 21.0                     |
| ----------------------------- | ------------------------ | ------------------------ |
| Terrace                       | -30.5 LUFS to -33.8 LUFS | -30.6 LUFS to -33.9 LUFS |
| Beside the pool               | -30.4 LUFS to -33.8 LUFS | -30.6 LUFS to -33.8 LUFS |
| Foot of the stair             | -27.9 LUFS to -30.5 LUFS | -28.5 LUFS to -30.2 LUFS |
| Sixty metres away             | -30.9 LUFS to -36.2 LUFS | -31.0 LUFS to -36.5 LUFS |
| On the rocks, one metre above | -25.9 LUFS to -27.8 LUFS |                          |

Alone on the terrace at 21.0 the crickets are at -40.6 LUFS. On the terrace the 2.5 to 8 kHz band went from 9 dB to 11 dB
under the whole, and 20 to 150 Hz rose from -13 dB to -7 dB. Nobody has listened to it yet.

## The pirates' island

What a place sets down in its state now sounds by itself, in any place: `cascades` (at the foot, from height and width),
the brook of `springs` under them, `smokes` (`campfire` burns, `hearth` only ticks), the things `ship`, `kettle`, `tarpot`,
`awning_*` and `tent_*`, `caves`, the forest of a rock with `jungle`, and the sand of landform 8. Move the thing and its sound
follows. All of it keeps the rule of one metre (`near` of 1 or less).

- **A cave is a place for the ears.** A source on the other side of the rock is heard from the nearest point of the mouth,
  by the length of that way and duller the sharper the turn (`route`). Inside, it also feeds a room whose ring comes from
  the size of the cave (Sabine: 1.9 s here); from outside that ring leaves by the mouth. Made only where there is a cave.
- A rule that changes at a threshold is heard as a click. The test walks through the mouth in two hundred steps and found
  two such jumps: the rock hid the camp all at once on the sill, and the way round changed side beside the headland.
- The room listens to the source, not to what reaches the ears: in a cave the echo is as loud at the back as in front. At
  -11 dB it made the cave the loudest spot of the island (-23 LUFS); it stands at -15 dB.
- **A tall thin fall is middle and treble**, with little weight: only large flows have bass. A steady level was a hiss (1.1 dB
  between quiet and loud), and from the fire it covered everything else. It comes in gusts and falls off almost as a point.
- Leaves at full level from 3.5 m were the loudest thing at the camp; the crowns of the forest start from one metre.
- Small waves come one at a time, 7.4 s apart: they curl, run up, drain. Real lake waves lie over them.
- No blackbird on a Pacific island. The cuckoo, the finch and the flycatcher follow written descriptions of their songs; their
  pitches are our choice, and no one has compared them with a recording. Isla del Coco has no native frogs, so its
  brook has none.
- `timber` in the takes is real: six creaks of a wooden fishing ship (Jamo48, freesound 732345, CC0), freed of sea and
  wind. They were joined to `takes.mp3` by copying MP3 frames (ffmpeg, `concat` with `-c copy`), so the older takes decode
  to the same samples. `tools/takes.py` makes them from `legni/` in the payload, and encodes everything again.
- To prove that the other places did not change, compare scores (480 of them, identical) and renders: two runs of the same
  code already differ at -140 dB, so look for that figure and not for equal bytes.

| Island, without and with its own voices | 10.4                     | 21.5                     |
| --------------------------------------- | ------------------------ | ------------------------ |
| Opening view                            | -35.7 LUFS to -37.2 LUFS | -38.4 LUFS to -40.1 LUFS |
| At the fire                             | -28.9 LUFS to -32.2 LUFS | -24.8 LUFS to -32.5 LUFS |
| On the sand                             | -26.1 LUFS to -29.6 LUFS | -20.8 LUFS to -31.6 LUFS |
| Inside the cave                         | -27.5 LUFS to -27.6 LUFS | -23.1 LUFS to -28.2 LUFS |
| Four metres from the tall fall          | -27.6 LUFS to -29.4 LUFS |                          |
| Beside the ship                         | -28.1 LUFS to -31.6 LUFS |                          |

Rendered offline, 30 s, without a 3D engine. Nobody has listened to it yet.

## Next

- The island, by ear: do the falls sound like water or like wind, is the fire dry enough, do the three birds pass for birds, is the
  cave a cave or a bathroom. A real fall, a real wood fire and a real tropical night would help most (CC0, with a yes first).
- The brow of a cliff hides nothing yet outside a cave: only houses and caves stand between a source and the ears.
- The villa, by ear: do the synthetic crickets pass for real, is the swell a sea or a wind, does it survive small speakers
  (its weight is at 92 Hz, with some at 235 Hz). CC0 recordings that could replace them, not downloaded, are listed in
  `$PAYLOAD_DIR/suoni/big-sur/STUDIO.md`.
- The other places still use the old crickets, one at a time from a tree: give them the singers.

- Footsteps, once one can walk: wood on the bridges, gravel, wet stone.
- Echo under a bridge and inside a gorge, from the walls the survey already knows.
- Snow: everything shorter, duller and closer.
- A river bed that changes the voice of the water: gravel, boulders, a weir.
