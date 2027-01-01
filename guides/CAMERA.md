# Camera

Read this before touching the lens, the focus, the moves of the camera or the development of the picture, and add to it
what you learn. It is the memory of whoever looks after photography in Bonseki.

## What it must feel like

A photographer standing in front of a physical miniature, with a real lens. The eye believes the scale from materials,
light and detail that hold up everywhere, the hand from how the camera starts and stops, the memory from how film treats light. Anything a viewer notices as
an effect is too strong.

## The camera we simulate

One metre of the model is ten millimetres. A 24 mm high sensor, about 58 mm of focal length, thin lens, a plane of focus
that can be swung, an iris that closes by itself from f/3.2 to f/22. `src/render/lens.js` blurs, `src/render/air.js`
develops, `src/render/film.mjs` holds the stocks, `src/water/reflection.mjs` blurs what the water mirrors.

## Rules

- **The whole model is sharp** (enuzzo, 2026-12-31, comparing our frames with photographs of real dioramas: tilt-shift "is a
  fake effect"). Whoever photographs a model stops down or stacks, so front, middle and back hold; only what stands
  behind the model is soft. `crisp` in `src/render/optics.mjs` gives every place a tenth of the real blur and no
  `miniature`. Sharpness hides nothing: look for the defects that blur used to cover.
- **Blur has a size, in per cent of the height of the frame.** Under 0.3 nobody sees it. Say the number when you propose
  a change.
- **Focus is pulled, not switched.** It moves in 1/distance, along an S, in 0.45 to 1.1 s, and never overshoots.
- **Whatever one clicks comes into focus**, near or far (enuzzo, 2027-01-01, clicking a lantern, then a number plate).
  The 58 mm lens used to stop at its own focal length, six metres of model: nearer things could not be focused, and
  asking for them blurred everything. Now it focuses like a macro lens, whose groups move inside while the frame stays.
  The blur is set by the framing, never by how near the subject is. After any change to lens, orbit, props or glass run
  `node tests/browser/focus-test.mjs`: fourteen clicks on things near, thin, lit, behind others and far. Every new kind of
  thing that people will want to look at closely adds a case there.
- **Clear glass is not in the depth**, so a click on a windscreen focuses on the seats, or on nothing if the sky is behind.
- **One focus for everything.** Lens, water and dust read the same distance. A reflection is as far as the path of its
  light: camera to water plus water to object.
- **Vignetting belongs to the glass.** In linear light, before the film curve, and tied to the iris: wide open it is there
  (cos^4 plus the barrel, about 1.5 EV in the corners), by f/8 it is almost gone. Never a black oval on top.
- **Highlights out of focus take the shape of the barrel.** Round in the centre, cat's eye at the edges, round
  everywhere from f/5.6.
- **Stop a camera that stops.** No drift, no breathing of the frame at rest. Let go while it turns, it runs on like a fluid
  head and halves its speed every 0.11 s (`src/app/coasting.mjs`); held still first, it stays put, and it
  never runs further than a third of the gesture.
- **Grain lives in the mid-tones**, fades in white and black, and moves, 24 times a second (`grain` in `film.mjs`).
- **A lamp is brighter than a white wall.** Every lamp used to stop at white, a leftover of an 8-bit cache, so glow, blur
  and reflections had nothing to work with. `blaze` in `props.js` says how far above white: a bare bulb 5, paper and
  printed panes 1.9. Higher, an orange poster turns pink and white letters melt.
- **The red halo is the film's**, light that bounces off its back around what burns out (`halo`, added in `printing`). It
  has no edge of its own: if one sees a ring, it is too strong. Rain puts more stray light in the air (`veil`).
- **`miniature` is off** in every place. It tilts the lens the other way, 5 degrees, on a table seen from above; enuzzo
  chose it and dropped it the same day, 2026-12-31. It stays as a control, and for projects saved with it.
- **Closer means a little less in focus**, never so much that the thing one came to see goes soft.
- Left out on purpose: distortion, coloured fringes, anamorphic streaks, dirt on the glass. They say "filter".

## How the lens is built

One texel (`pulling`) remembers the focus as an inverse distance. What slides along with the camera is followed at once;
what jumps waits 0.14 s, in case it was only a rail, and is then reached by a critically damped spring. Lens, water and
dust read that texel. `photograph.cut()` puts the focus there at once: call it for another view, never for a movement.

`sorting` splits the half-size picture into what lies in front and what does not, each multiplied by its weight, with
smaller copies. A tap reads the copy as wide as the gap between taps, so a lamp smaller than the gap still fills its disc.
`layers` gathers the two apart. `opening()` is the overlap of iris and barrel: it cuts the discs and darkens the corners
with one number. Dust and stray light are added in linear light; `printing` meters, develops and encodes.

## Known defects, most visible first

1. The water is blurred by its own focus and then again by the lens, at the distance of its surface.
2. A still photograph could converge over many samples of the lens; it is one frame like the others.
3. Solved 2027-01-02: no grain on the film stocks.
4. Zoom arrives eased, but the wheel starts at full speed.
5. A pixel on an edge takes its blur from one sample out of four, so thin bright edges can still twinkle.
6. With the whole model sharp, thin edges flicker more in motion (borgo, slow orbit: 0.54 before, 0.89 now).

Strike one out when it is solved, with the commit.

## Judging a change

- Frames from the engine, same pose and light, before and after, and in motion: a slow orbit, an approach to 30 cm, a
  change of subject. `localStorage["isola.render"] = "1"` pins the resolution.
- Frame time with device, size, quality and p95. Budget for the whole lens: 1.5 ms on an M4 Max at 1440 x 900.
- Shader stages have 16 texture units and they are all taken: count before adding one.
- enuzzo chooses on a page with pictures side by side.

The studies behind these numbers, with sources, are in `$PAYLOAD_DIR/studi-camera/`: real optics, and techniques for
real-time rendering. New studies go there; their conclusions come here.
