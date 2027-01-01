# Codex

Read this before asking Codex for anything, and add to it what you learn. Codex is the workshop of Bonseki: it models and it
makes pictures. Whoever leads directs: chooses the photographs, writes the brief, opens every result, sends back what fails.

## What it makes

- **Objects**, modelled in Blender and textured with photographic pictures of its own: street furniture, shutters, boats,
  lanterns, the rolling stock of a railway. One job makes one set: up to about twenty objects, one shared atlas.
- **Surfaces**: a plaster, a worn floor, where no scan fits. Look at Poly Haven first. `tools/surfaces.py` brings them in.
- **Signs and lettering.** Every character is read by us before it goes in. No real brands.
- **Rooms behind the windows**, in layers: shell, furniture cut out with real alpha, object map. `tools/rooms.py` gives the exact
  camera, `tools/rooms_layers.py` takes the layers in.
- **Mockups**, to put a choice in front of enuzzo: a plain render of our own layout goes in, the same view comes out as a
  photograph. They show an intention. They are never a reference to copy, and never go in the engine.

Water, terrain and growth stay procedural. Rocks are scans. One exception: the thin upright beds of Riomaggiore, which no scan has.
Codex photographed them square on, under an even sky, 8 by 8 m to a picture; what is dark there lies deep, so `tools/strata.py`
reads the relief from the same picture and `src/land/strata.mjs` lets it stand out of the coast.

## The brief

One folder per job under `work/codex/` (not in git): `brief.md`, and `rif/` with three to six photographs of the real thing,
looked at one by one. Write in English:

1. **JOB**, two or three sentences: what it is, where it stands in the scene, what our engine builds instead. "The photographs
   are the only standard: copy proportions, colours, wear and habits. They are for study: nothing of them is pasted in."
2. **Assets**, one line each: node name, triangles at most, size in metres, then what makes it that thing and not another of
   its kind. State the origin and the axes, and the plane of the wall for what hangs on one.
3. **Variants.** Three to five true ones of whatever repeats, and a light `name_far_a` of whatever repeats a hundred times.
4. **What is rejected at once**, from the defects of the last job of the same family.
5. What the three previews must show. Choose the view that would expose the likeliest defect.

Say how things are made and hung, not how they should feel. "Sleeves are closed tubes sewn into the arm holes" fixed in one
job what "realistic shirts" had not. For a second try, attach the rejected preview and name what was wrong with it.

Limits that hold: 9,000 triangles for a railway car, 5,000 for a boat, 2,500 for a window with its shutters, 1,500 for what is small.
What lights up gets an `emissive.png`, black elsewhere.

For a picture the brief is a prompt: subject, use, camera as a render of our own layout, light, materials, exact words if there
are any, and what must not change. One proposal per job, always from the originals, never from a picture already generated. The
studio skill `netmilk-camera-oscura` holds the method.

## Launching

    node tools/codex.mjs work/codex/<job>

It sends the house rules below and the brief, attaches what is in `rif/`, and writes `codex.log` in the folder. `CODEX_PYTHON`
in `.env` names a Python with numpy and Pillow. Run it in the background: a set takes 20 to 40 minutes.

- **Closed jobs only**: one brief, two passes, stop. Never its persistent mode, which goes on spending by itself.
- **Three at once at most**, all sessions together; the launcher counts them and refuses a fourth. It stops a job after 45 minutes.
- Each job writes only in its own folder. To build on an earlier set, tell it to copy what it needs.
- It is paid by a weekly allowance. Say at the end of the work what it was used for, and how much is left.

## Judging

Open all three previews at full size beside the photographs, never the report alone. In this order: silhouette, proportion,
colour, wear, then the close-up. Its reports are honest about what is weak: read "Limits", and decide whether a camera at 1.5 m
would see it. Typical failures: cloth as stiff as paper, facets on round things, colours too saturated (terracotta above all), wear
repeated at the same spot, black faces in the renders, which usually come from the preview and not from the object.

- **Good**: bring it in. **Too bright or gaudy**: bring it in with a `tone.json`. **Wrong in form**: a new job, with a better brief.
- Single objects may be dropped. What counts is whether each thing we place passes.
- The last word is a frame of the engine, beside the photograph, at the same angle and light. A good Cycles render proves little.
- When a set is good but not from near, a second closed job does it: give back its own `build.py`, frames of the engine at two
  metres, and a numbered list of defects, with everything else declared approved (the blue train, 2027-01-01: ten minutes).

## Into the engine

    python tools/props.py work/codex/<job> <set>

What repeats a hundred times also needs a light version: `tools/twins.py` makes it in Blender before this step, and renames what
another set already calls by the same name.

It writes `src/props/<set>.bin` and two pictures, `-colour.webp` and `-relief.webp`. Then:

1. list the names in `sets`, in `src/props/props.mjs`, in alphabetical order, as the file holds them;
2. beside the set, `tone.json` calms single objects without touching the atlas: `{"ridge_tiles": [0.7, 0.9]}` is saturation and brightness;
3. what gives light also needs `lamps` and `glow` in `src/props/props.js`;
4. place it through the builder (`g.object`, `g.span`, `g.bay`), by a rule that has a reason;
5. `npm test`, and frame times before and after.

Archive the folder in `$PAYLOAD_DIR/oggetti/<job>/`, with brief, sources, script, previews and report; pictures go to the folder of
their subject (`materia/`, `stanze/`, `cieli/`), with their prompts. Nothing there is ever deleted or overwritten.

Learned on the fronts of Riomaggiore (2027-01-01):

- Glass that should show a room is left out of the set: `panes.json` beside it names the objects and the patch of the atlas, and
  `tools/props.py` drops those triangles. The engine puts its own pane there.
- The light version of an object is `<family>_far_<letter>`. Codex likes to write it elsewhere in the name: check the list first.
- Look at every object of a new set once, close, in the engine: an atlas with its rows upside down still gives a neat preview of
  the whole.
- `scatta.sh` of the image skill runs under zsh, not bash.

Learned on the boats and the gear of the harbour (2027-01-01), after a first set that looked "without soul":

- A swatch of scratches, recoloured for every object, is what makes a thing look like a toy. Ask for islands of their own and for
  wear that has a cause: bake position, curvature and occlusion, then say what happened there (hands, feet, rain under a bolt, sun
  on the ridge, weed at the water line). One job, good at the first try.
- What carries another thing (cradles, trestles) is an object of its own, or it ends up floating in the sea with its boat.
- `tools/props.py <folder> <set> 3072` makes the two pictures smaller than the atlas that came.

## House rules

Everything from here to the end of the file is sent with every brief for objects. It is the acceptance test.

You model real-time assets for Bonseki, a browser scene (three.js) that must pass for a photograph of a physical place.
The camera comes as near as 1.5 m. Work ONLY inside the current folder. No git, no network downloads, no other folders, unless the
brief names one to read.

Tools: Blender headless: `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P build.py`
(CPU Cycles; keep each command under 5 minutes). For photographic textures use your built-in image_gen, then copy the
result here. For numpy and Pillow use the Python named at the top of this message.

Deliver exactly these files:

1. `build.py`: rebuilds everything from the pictures in `tex/`, deterministic.
2. `set.glb`: one mesh node per asset, named as listed in the brief, metres, +Y up, front towards +Z, origin at the
   centre of the footprint on the floor unless the brief says otherwise, transforms applied, triangulated, smooth normals with
   hard edges where real ones are, no unused data, no lights, no cameras. ONE shared material for the whole set.
3. `colour.png` (2048x2048, sRGB, albedo ONLY: no baked light, no baked shadow, no highlights),
   `normal.png` (2048, OpenGL +Y), `orm.png` (2048: R = ambient occlusion, G = roughness, B = metalness).
   One shared atlas, 8 px padding, no visible stretching, texel density at least 500 px per metre on what faces the eye.
4. `preview-1.png`, `preview-2.png`, `preview-3.png` (1600x1000, Cycles, sun 35 degrees high plus sky, neutral floor,
   a real lens of 50 mm): the whole set, then two close-ups at 1.5 m, unless the brief asks for others. Rendered from the
   exported GLB re-imported, never from the high-poly source.
5. `REPORT.md`: a table of asset, triangles, size in metres; what is weak.

What gets an asset rejected: perfect boxes with sharp edges; straight, symmetric, cloned shapes; flat colour; plastic
sheen; details painted where geometry is visible in silhouette; floating or intersecting parts; wrong scale; readable brands;
anything that reads as a video game.

Method: decide, build once, look at the previews with your own eyes, list the defects, fix them in ONE second pass,
deliver, stop. Never more than two passes. Hard limit 40 minutes. If something does not work, deliver what is good and
write what is missing.

No choice page, no server, no browser: whoever leads judges your previews and shows them to the owner. That overrides any
general rule you have read about pages with buttons. When the files and the report are written, stop.
