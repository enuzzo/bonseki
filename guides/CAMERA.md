# Camera

Read this before touching the lens, the focus, the moves of the camera or the development of the picture, and add to it
what you learn. It is the memory of whoever looks after photography in Bonseki.

## What it must feel like

A photographer standing in front of a physical miniature, with a real lens. The eye believes the scale from depth of
field, the hand from how the camera starts and stops, the memory from how film treats light. Anything a viewer notices as
an effect is too strong.

## The camera we simulate

One metre of the model is ten millimetres. A 24 mm high sensor, about 58 mm of focal length, thin lens, a plane of focus
that can be swung, an iris that closes by itself from f/3.2 to f/22. `src/render/lens.js` blurs, `src/render/air.js`
develops, `src/render/film.mjs` holds the stocks, `src/water/reflection.mjs` blurs what the water mirrors.

## Rules

- **Blur has a size, in per cent of the height of the frame.** A miniature shows at least 1.4 at the top and the bottom;
  under 0.3 nobody sees it. Real macro reaches 5. Say the number when you propose a change.
- **Focus is pulled, not switched.** It moves in 1/distance, along an S, in 0.45 to 1.1 s, and never overshoots.
- **One focus for everything.** Lens, water and dust read the same distance. A reflection is as far as the path of its
  light: camera to water plus water to object.
- **Vignetting belongs to the glass.** In linear light, before the film curve, and tied to the iris: wide open it is there
  (cos^4 plus the barrel, about 1.5 EV in the corners), by f/8 it is almost gone. Never a black oval on top.
- **Highlights out of focus take the shape of the barrel.** Round in the centre, cat's eye at the edges, round
  everywhere from f/5.6.
- **Stop a camera that stops.** No drift, no breathing of the frame at rest. Starts and arrivals are eased.
- **Grain lives in the mid-tones**, fades in white and black, and moves.
- **Closer means less in focus**, down to the diffraction floor: keep N(1+m) under 32.
- Left out on purpose: distortion, coloured fringes, anamorphic streaks, dirt on the glass. They say "filter".

## Known defects, most visible first

1. Near and far share one blur, so sharp edges bleed into what is behind them.
2. The gather has no prefilter: small bright points sparkle while the camera moves.
3. Autofocus has no memory: it jumps.
4. Water measures its own focus and blurs what the lens blurs again.
5. Dust is drawn after the film curve and focuses on the centre of the orbit.
6. No vignetting and no cat's eye.
7. A still photograph could converge over many samples of the lens; it is one frame like the others.

Strike one out when it is solved, with the commit.

## Judging a change

- Frames from the engine, same pose and light, before and after, and in motion: a slow orbit, an approach to 30 cm, a
  change of subject. `localStorage["isola.render"] = "1"` pins the resolution.
- Frame time with device, size, quality and p95. Budget for the whole lens: 1.5 ms on an M4 Max at 1440 x 900.
- Shader stages have 16 texture units and they are all taken: count before adding one.
- enuzzo chooses on a page with pictures side by side.

The studies behind these numbers, with sources, are in `$PAYLOAD_DIR/studi-camera/`: real optics, and techniques for
real-time rendering. New studies go there; their conclusions come here.
