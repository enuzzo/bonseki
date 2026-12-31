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
| `src/sound/thickets.mjs`           | Where crickets sit on a dry coast: beds along a stair, scrub of the hill, at least three metres apart.                                                                                                    |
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
lake waves, the inside of a sailing boat, blows on wood, a breeze in leaves, and the birds and crickets of our own game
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

## Next

- The villa, by ear: do the synthetic crickets pass for real, is the swell a sea or a wind, does it survive small speakers
  (its weight is at 92 Hz, with some at 235 Hz). CC0 recordings that could replace them, not downloaded, are listed in
  `$PAYLOAD_DIR/suoni/big-sur/STUDIO.md`.
- The other places still use the old crickets, one at a time from a tree: give them the singers.

- Footsteps, once one can walk: wood on the bridges, gravel, wet stone.
- Echo under a bridge and inside a gorge, from the walls the survey already knows.
- Snow: everything shorter, duller and closer.
- A river bed that changes the voice of the water: gravel, boulders, a weir.
