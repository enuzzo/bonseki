# Bonseki

Miniature landscapes generated in the browser, to explore and to reshape. For anyone who opens the
[public visit](https://enuzzo.github.io/bonseki/). It has succeeded when a scene passes for a photograph of a physical
miniature, from the whole plate down to a pebble, and still moves at 60 fps while the camera turns.

## Foundations first, then magical places

enuzzo asked to start from primitives (water, earth, stones, plants, houses, roads) so that they become the constitution on
which magical corners of the world are built. The six places of today are trials of those primitives, not the
destination, and he finds them few and not varied enough. So improve the primitive, in its folder under `src/`, instead of
patching one place; and judge a primitive by the new places it makes possible.

Every place starts from a real one that people already find enchanting, studied on photographs before anything is modelled
(enuzzo, 2026-12-31, about a red bridge that led from a doorstep across a corner of water one could walk around). Each
object needs its reason to be there: a bridge joins two streets, a path leads somewhere, a house faces its street or its
river. "A random house with a random bridge" is a failure even when it is beautifully lit. The first place made
this way is Via Sakura (`src/places/sakura.mjs`), after the Meguro river in Tokyo; its study is in
`$PAYLOAD_DIR/traguardi/canale-ciliegi/`. It took over from two older places, whose links still open it (`formerly`), and
Tokyo stays at two: this one and the alleys at night. Its palette is the owner's: the sweetest cherry pink, emerald ivy
falling down the canal walls, petals on the water, the blue of some railings.

Real photographs come first, for every scene and every part of it (enuzzo, 2026-12-31, after a cliff built from written
geology alone came out looking like a quarry). Search Google Images with several queries, open the good ones and follow the
similar pictures beside them; look at each one yourself. Archive the best with source and author, choose one real site,
and show it to him before modelling. Then put engine and photograph side by side at the same angle: what differs is the
list of work. A study whose photographs nobody has looked at is not a study.

Before modelling a natural thing by hand, look at Poly Haven (enuzzo, 2026-12-31): real rocks, cliffs, ground and plants,
scanned, CC0, so they may go into the engine itself. Only pieces that match the chosen site's rock are used.

The house on the rock stands by the sea, no longer by a lake (enuzzo, 2026-12-31): Big Sur, `src/places/scogliera.mjs`.
Its granite is the model for the rock of the other places: real scans laid over the ground by `src/land/cladding.mjs`
(faces listed in the place, made light by `tools/scans.py`), never blocks invented by a rule. Rocks do not hug a house: its
front stays walkable, on rock levelled or filled with concrete, and natural boulders remain on the brink, as at Partington
Point. Moss and earth sit in the cracks.

Riomaggiore (`src/places/riomaggiore.mjs`) is a small caricature of the real layout (enuzzo, 2027-01-01), not a survey: few
houses, each after a real one with its real colour (`paint`, `trim`), and the key things in their place: the red house with
white corners, the slipway with its boats, the belvedere with its stair, the bare rocks where people bathe. On the left of the
town only rocks; on the right a tiny station over one single arch, where the train is swallowed by the hill at both ends. Its
mood is an order too: "it shines and it really is saturated, realistic but very alive", emerald and cobalt, joy everywhere;
one step less loud than the first vivid version, which was "even too much". From the sea the village opens in a V and a street
goes in between two rows of houses: nothing may stand across it. Up the slopes stand small houses, not blocks, and
only where a lane or a stair reaches them: cottages scattered on the hill were refused, "they would make no sense". A drop in
front of a door has an iron rail (`rail` of a wall in `quays`). The hill is rough, scrub, straw and bare earth, with a few terraces only (`fields.share`). Photographs that set the colours are in `$PAYLOAD_DIR/traguardi/riomaggiore-colori/`.

- Fronts (`src/buildings/riviera.mjs`) were refused once as "3D sketches": what made them real is photographs of Via Colombo
  (`traguardi/riomaggiore-facciate/`), two pictures of whole walls over the paint (surface layers 34 and 35, `fronted`; where the
  paint is gone their alpha says so), and three sets by Codex: `balconies`, `blooms`, `joinery`. `wear` says how poor a house is,
  `plinth` gives it a foot of grey render. Nothing that hangs may reach the house next door: `riviera-test` checks it.
- Everything there must hold up from a metre away, flowers first (enuzzo, 2027-01-01). Lanes are laid with `rough: 2` of a quay:
  courses of uneven stones and a gutter on edge. A door over a sloping lane gets its own steps. Behind its windows are the
  photographed rooms (`USES.coast`); `open: true` tells `rooms.js` that the curtains are modelled, so it draws none.
- Ground in `src/land/harbour.mjs`. `fields` cuts a hill into terraces with dry-stone walls, some fallen
  (`src/streets/drystone.mjs`); `src/plants/vineyard.mjs` plants vines and trees on them (`src/props/trees`).
- The tongue of blocks that shelters the harbour is `breakwater` (`src/land/breakwater.mjs`): a line, a ridge of ground under it
  and thirteen scanned boulders of Poly Haven (`src/props/boulders`, `tools/boulders.py`). Use it for any heap of quarried stone.
- Rock: three scanned cliffs of Poly Haven on beds standing upright (`src/land/strata.mjs`, sheet made by `tools/strata.py`).
  enuzzo refused the version drawn from photographs: the texture was not credible. Use scans.
- Sea: a rock with `lush` gets emerald shallows, pale sand and seagrass. `schools` are shoals of fish worked out from the clock
  (`src/life/schools.mjs`), larger than life on purpose. Where there are schools, the cut side of the plate
  does not refract like the surface (`src/water/refraction.mjs`, `openSide`), or nothing that swims would be seen through it.
  Not yet for the reef: a coral near the edge stretches at middle heights, until the bed is drawn twice.
- The line, the slipway and the terraces of stone are primitives (`src/streets/railway.mjs`, `slipway.mjs`, `quay.mjs`). The
  train is the blue regional one of the Cinque Terre (enuzzo chose it on 2027-01-01), set `train` by Codex: locomotive, coach and
  driving trailer, cars shorter than real ones, at 0.64 (`size`), with two noses to choose from (`nose`). It runs on the timetable of
  `src/streets/shuttle.mjs` and is drawn by `src/props/train.js` over the picture of the village, which is not redrawn. `tests/unit/shuttle-test.mjs` walks the
  whole line, so no house can stand in its way. `things` sets single objects down by hand (`src/props/things.mjs`).
- Its evening is the blue hour: `twilight` in the state (`blueHour` in `src/render/daylight.mjs`) keeps the sky blue while the lamps
  burn, and `other` lets the wind drop, so that the water holds the lights. Hand lanterns (`lantern_a`), platform lamps and the
  cellars behind the arches give real light: 43 lamps of the 48 the shader takes (`most` in `lamps.js`).
  Photographs in `traguardi/riomaggiore-notte/`.
- Walls and cement of a harbour are dirty (enuzzo, 2027-01-01: "a little too clean to be credible"): mended stones, patches of
  render, runs from the coping, weed at the water line, all in `src/buildings/village.js`; bushes in the cracks are
  `src/plants/crevices.mjs`.
- After dark the lanes give back their light: a lamp of a street (reach over 10 m) also lights the fronts from below, faintly and less red
  than itself (`src/render/lamps.js`), or roofs float in the dark. Raised above .2 it drowns the blue. Two white floodlights rake the
  wall under the red house, as in the photographs; a window with somebody home glows through its curtains (`awake` in `things.mjs`).
- A scan seen from a metre is read a second time, five times smaller, and fades into the first with distance
  (`src/render/scanned-rock.js`). Ochre and lichen come from broad noise: small spots look like a leopard.
- Blocks of a breakwater are checked: none hangs in the air (`breakwater-test`).
- Stone pines (set `stonepines`) are cushions of short sprays that point outwards, each card with its front away from the heart. Cards
  wrapped round a cushion look like boxes, and a card turned the wrong way is black. The table of a bar is the set `trattoria`.
- Boats and gear (sets `boats` and `quayside`) are worn like the walls, and no two boats that lie side by side are alike: `ashore`
  in the place puts one on its cradles. What floats needs its outline in `src/water/hulls.mjs`, or the sea is drawn inside it.
- What people leave at their doors (set `doorstep`) is the table `doorsteps` of the place: house, thing, metres along its front and out from
  it. `tests/unit/doorsteps-test.mjs` measures the real models, so nothing stands in a pot or a shutter. Long things want level ground: the
  street climbs 20 cm a metre.

Kotikatu (`src/places/kotikatu.mjs`, 2027-01-01) is the street at night in the snow that enuzzo has dreamt of "all my life": one lamp, little
light, soft snow, peace. He chose a Finnish neighbourhood: three wooden houses of the years after the war (`src/buildings/talo.mjs`), 30 x 40 m, so that a
car can come out of the dark and go back into it. The lamp is the stage and darkness is part of the picture; orange stays rare; one slow event at a time.
His words are in `traguardi/strada-neve/TRAGUARDO.md`, the photographs in `studio-20270101/` beside it. The car, then the man who lights a cigarette, come next.

- Lying snow is a height field of 2.5 cm (`src/weather/snowpack.mjs`, drawn by `snowpack.js`): `snowpack` in a place lists how deep it is,
  lanes the plough has opened, paths, trails of boots. It makes banks, lumps, hollows round whatever stands in it and wheel tracks worn to wet asphalt.
  `tests/unit/snowpack-test.mjs` checks that every door can be reached and nothing stands on the lane. Roofs wear `roof-blanket.js`.
- After dark the strongest lamp with a reach over 14 m borrows the shadow map of the sun (`lampShadow` in `src/render/lamps.js`): one key
  lamp a place, with its hood, true shadows and lit flakes. The others throw none.
- A camera can never look upwards, so an opening keeps its eye at least as high as its target.
- While snow or rain falls the picture keeps its full rate for three minutes without a touch (`due` in `src/app/governor.mjs`): watching is the point.
- Objects are three sets by Codex: `winterhouse`, `winterlane`, `wintertrees` (`frost`: snow on a branch does not turn yellow against the sun).

The house at Big Sur is a villa with a pool that hangs over the sea ("Costa", `src/buildings/coast-house.mjs`), after real ones
studied in the payload; enuzzo asked for it (2026-12-31) because the glass octagon of Partington Point looked like a hut. The water
is traced ray by ray inside its box (`src/buildings/pool.js`) and is drawn in every frame, on layer 1; the rock under and
beside the basin is cut away in `cladding.mjs` (`reach`). The hill wears scrub made of photographed branches
(`src/plants/scrub.mjs`, `tools/scrub.py`; pictures in `$PAYLOAD_DIR/macchia/`), wherever the rock is a scanned one.

The pirates' island (`src/places/isola.mjs`, 2027-01-02) took over from Punta Corallo and the gorge, whose links open it and whose
recipes stay in `tests/support/`. It is after Chatham Bay on Isla del Coco, Costa Rica: one dark basalt from real scans, cloud forest,
two falls, a small ship being careened, a camp, and a den behind the second fall. What is true of that island decides: sailors carved
their names into its boulders, and it has no frogs. Study, mockups, recipes and sheets: `$PAYLOAD_DIR/traguardi/isola-dei-pirati/`.

- A crown of the forest is cushions of photographed canopy, seen from above and facing outwards (`canopy` in `src/plants/scrub.js`), pushed
  out of round by its place in the world. Branches seen from the side, fanned into a dome, looked like brush strokes.
- Steep ground on lava is the photographed rock on three sides, never moss laid from above, which runs down a wall like cloth. Real scans
  (`faces`) stand wherever a camera looks straight at a wall.
- `tools/haven.py` makes a set out of finished Poly Haven models; `laid` puts photographs of ours on the empty part of its atlas, and a
  shader lays them in metres: the bottom of the ship tells how far the cleaning has come (`hullGLSL` in `props.js`).
- Whoever comes near finds the names cut in a boulder, a chest half dug out (`pit` in `src/land/bay.mjs` lowers the ground under it), a
  letter in a bottle, a card game. Its crabs, turtle and macaw stood up to the photographs; the sea birds looked like toys and stayed out
  (`without` in `tools/props.py`).
- Things out of doors are rows of `things` in a place (`src/props/things.mjs`); `caves`, `cascades`, `smokes` and `glades` are its other fields.
  Sound reads the same rows, so a thing that moves takes its voice along.

A place opens on its most decorated point, at its best (enuzzo, 2026-12-31). The alleys of Tokyo are the exception: they
open on the whole plate by night, and people find the rest by coming near (enuzzo, 2027-01-01). Photographs studied for a place are archived
with their credits in its folder in the payload, never only on one Mac.

## Two specialists

Photography and sound each have a guide and an agent of their own (enuzzo, 2026-12-31): `guides/CAMERA.md` with
`bonseki-camera`, `guides/SOUND.md` with `bonseki-sound` (`.claude/agents/`). Read the guide before touching the subject,
study before inventing, and finish by writing there what you learned.

Whatever Codex makes (objects, surfaces, signs, interiors, mockups) goes through `guides/CODEX.md`: how to write a brief, launch it
with `tools/codex.mjs`, judge the previews and bring a set into the engine.

## The mark

Bonseki is a model kit: its letters still hang from their sprue, with the parts of its places beside them (enuzzo,
2027-01-02, over three other directions). Dark blue and yellow plastic, day and night.

- `src/brand/sprue.mjs` draws it, and is the only place that does: the bare word, the b on its sprue (icon), the whole kit
  (entry screen, link card). Never a typeface for the name, never a copy of the paths elsewhere.
- Colours and typefaces of the interface are the `--bk-…` properties of `src/brand/brand.css`. Yellow marks what is chosen or
  the main thing to press, one per bar.
- While a place loads, plastic runs from the sprue into the letters (`--bk-full`, 0 to 1): it is the progress bar, moved by
  the real stages in `src/visit/ingresso.mjs`. Behind it the place is drawn in pale blue, like an instruction sheet.
- The sign opens the places, so its button is still called "Luoghi" for whoever listens, and in the tests.
- `node tools/marchio.mjs <frame>` makes the two pictures that must be files, `icona.png` and `anteprima.jpg`.

## The picture we are after

enuzzo, 2026-12-30: looking at a scene should feel like looking at real life, suspended halfway between a hyper-realistic
photograph or film frame and a tilt-shift miniature made of real, physical objects.

- No tilt-shift look (enuzzo, 2026-12-31): photographs of real dioramas are sharp from front to back, and only what stands
  behind the model is soft. Real, hand-built dioramas are references for new places too, each with maker and source;
  pictures made by AI are not, however beautiful.
- Lenses are to be mastered: focal length, aperture, focus, and true macro when the camera comes near. Everything must
  hold up close, down to the pebbles of a river bed.
- Colour carries the mood: exposure, HDR, film stocks and LUTs are ours to choose, and are judged on whole scenes.
- Plates need not share one size, height or zoom (enuzzo, 2026-12-31): from a 10 x 10 m garden to a 250 m street of
  skyscrapers. Each place states `width`, `length` and, if it needs one, the `pitch` of its height grid; without them it
  is the 64 x 64 m of the first projects. `src/land/plate.mjs` holds the rest: pass its `plate(state)` on, because a
  function called without it silently works on 64 m. `tests/unit/sizes-test.mjs` grows every primitive on every size.
- Buildings go up to seventy floors (`src/buildings/skyscraper.mjs`). Their heights live in `src/streets/stature.mjs`,
  and the plate takes its `air` from the tallest one: sun, shadows, sky survey, lens and falling weather read it from
  there. The towers were modelled from knowledge, without a photo study: a New York place needs one first.
- Each building draws only the pieces a camera can resolve (`src/buildings/grades.mjs`, `src/render/farDetail.js`).
  Streets, plants and stones are not simplified with distance yet.
- Behind every pane there is a photographed room (`src/buildings/rooms.js`), twenty-four of them in four layers. To add or
  change one: model it in `tools/rooms.py`, have Codex photograph it, empty it, cut out its furniture and paint its object
  map, then `tools/rooms_layers.py`. Pictures and prompts are in `$PAYLOAD_DIR/stanze/`. Homes differ on purpose
  (enuzzo, 2026-12-31): rich and poor, tidy and not, each with its own lamps, some lit by day when it rains.
- Good textures everywhere are a dogma (enuzzo, 2026-12-31): no surface that a camera can come near stays a plain colour.
- Surfaces are photographs too: `tools/surfaces.py` makes the forty-two layers of `src/render/surfaces/` from the pictures
  and scans in `$PAYLOAD_DIR/materia/`. They carry only what departs from the average, so the colour still comes from the
  place. All live in one array: a new layer costs memory, never a texture unit. Twenty-seven scans already chosen for Tokyo,
  the desert, the river village and Liguria wait in `materia/libreria/`.
- A street is asphalt, never stone (enuzzo, 2027-01-01, after ours read as granite): fine quiet chips drowned in dark
  mortar, and no cloudy patches from noise. What varies is its history: cracks, tar joints, trenches closed with fresher
  asphalt (`material.js`). Road paint stays white to the last and wears through in small hard holes, never to grey; wet, it
  stays pale while the signs reflect in the black between the stripes. Stripes and gaps of a Japanese crossing are 45 cm.
  Photographs and what they teach: `$PAYLOAD_DIR/reference/asfalto/`, pictures and prompts in `materia/strada/`.
- Splashes of rain stand between two mistakes (enuzzo, 2027-01-02): crowns with a drawn rim look fake, beads alone look as
  if the rain never touched the ground. A soft ring, a low torn veil of spray, a few fine beads (`src/weather/splashes.js`).
  Study: `$PAYLOAD_DIR/reference/pioggia-schizzi/`.
- At night a wet or polished thing shows the lamps more than its own paint: `src/render/gleam.mjs`, for walls and objects.
- Under clouds the night of a town is mauve and grey, never navy: its own lamps light the sky (`glow` in `oceanLab.js`).
  Nothing may carry a night colour of its own: petals painted moonlight blue were specks on the pavement.
- Who looks from above sees lights out of focus behind the model; who walks in an alley sees the street go on, one
  photograph at the four ends (`lane` in `src/render/backdrop.js`, picture and prompt in `$PAYLOAD_DIR/cieli/`).
- The taxi is a body, glass, wipers and four wheels set down apart, put together in `$PAYLOAD_DIR/oggetti/taxi-montato/`.
  Paint has a clear coat (`lacquer` in `showroom.js`); the glare of its lamps (`src/streets/glare.js`) sits on the measured
  centre of each: a new body needs new numbers there and in `vehicles.mjs`.
- Between two houses stands what nobody shows: gas bottles, sinks, buckets, hoods that steam (`passage` in
  `src/shops/wall-things.mjs`), by trade, deep things on one wall only so that one can still walk. Every gap has a lamp.
- Things are lit by the lamps of their own house (2027-01-02): `src/props/houselight.mjs` gathers them into one light per
  thing, which stops at floors and walls and passes an open front. Until then goods and rooms were dark whatever lamp hung
  there. So a shelf that looks dull needs a `g.source` near it, never a brighter atlas.
- A general store is full to the edge, with a price by hand under every 40 cm (sets `groceries` in `src/shops/retail.mjs`).
  Over the shops people live on mats, four different tenants (`src/buildings/six-mats.mjs`): a low table, a television,
  clothes on a rail. Study: `$PAYLOAD_DIR/reference/stanza-tatami/` and `emporio-tetti/`.
- Roofs wear old skylights, amber and brightest in the middle, tarpaulins, turbines; blind side walls wear small frosted
  windows, pipes and hoods (`side-walls.mjs`, set `highup`). `lean` in `g.object` lays a thing on a slope.
- The radio repairer's shop is crammed to the ceiling, as real ones are (set `radios`, `repair` in `src/shops/retail.mjs`):
  dark cases are read against a pale board, and a few screens and dials are lit. What is small is not drawn from afar
  (`goneOf` in `props.mjs`).
- A wet street is not one mirror (enuzzo, 2027-01-01): metres of it drink the rain and stay a dull grey, others hold it and
  reflect with a clear edge (`heldWater` in `src/water/swash.js`). A single stone never takes the red of a sign: it glints
  almost white.
- Over the alleys the roofs are low slopes of patched sheet iron, after Golden Gai (`src/buildings/tin-roof.mjs`, chosen by
  enuzzo 2027-01-01); only the few terraces with plants and tables stay flat.
- A wall is set with `g.wall`: it knows its foot and its top, so rain runs from the coping and damp climbs from the street.
  Every shop is dressed for its trade in `src/shops/dress.mjs` (enuzzo, 2026-12-31: "each one is special"): boards, iron,
  stucco or glazed tiles outside, cedar inside wherever people sit and eat, and a floor of its own (`under`).
- Behind the model stands a photographed horizon, out of focus (`src/render/backdrop.js`; pictures in `$PAYLOAD_DIR/cieli/`,
  made by `tools/skies.py`). A sky with a sun in it is turned until that sun stands where ours does. Glass and water mirror it through a uniform array, because their shaders have no free
  texture unit: count the samplers before adding one, the limit is 16.
- The picture has a light meter: a brighter lamp darkens the rest a little. Browser checks that compare zones allow for it.
- A place can keep two sets of light, for day and for night: `other` in its state (`src/app/daybreak.mjs`).
- Under a leaden sky a town is lit at noon (enuzzo, 2027-01-01: otherwise it looks abandoned). Lamps, signs, windows and
  lanterns read `lampHour`, the day as a lamp sees it, never `day`: clouds darken it wherever there is asphalt.
- Each place is shot on its own film: `film` in its state, looks in `src/render/film.mjs`.
- A place can be small. Fifty metres of one quiet street, done completely, are worth more than a district. The first such
  goal was the street in the snow: see Kotikatu above.

## Real things, placed by rules

enuzzo, 2026-12-31: rules alone never give real variety. Water, terrain and the growth of plants stay procedural; walls,
street furniture, signs, lanterns, bridges and furniture become real objects, modelled one by one with photographed
materials. Rules only decide where a thing stands, how many there are, how it is turned, tinted and worn.

- One object repeated forty times looks as false as a generated one: three to five true variants of whatever repeats.
- Codex models them in Blender, one closed job per set, never in its persistent mode: a brief with names, sizes, triangle
  limits and photographs of the real thing, a list of what gets an object rejected, two passes, stop. Whoever leads opens
  every preview beside the photographs and sends back what fails. Sources and briefs are archived in the payload.
- `tools/props.py` turns a set (GLB and atlas) into `src/props/`; `src/props/props.mjs` places it, `props.js` draws it.
  Sets load after the scene is on screen. What lands goes up to the graphics card at once (`prepare` in
  `oceanLab.js`): a picture first seen in the middle of a turn cost 150 ms. A `tone.json` beside a set calms the colour of single objects without touching
  the atlas. Next step: textures that stay compressed on the graphics card (KTX2), nearest things first.
- Buildings and streets set objects down through the builder (`src/buildings/joinery.mjs`): `g.object` for a thing,
  `g.span` for a cable, `g.bay` for a length that repeats along a line, such as a railing or a hedge.
- What gives light carries an `emissive.png` in its set: `tools/props.py` turns it into a mark in the atlas, and `lamps` and
  `glow` beside the set in `props.js` say how strong and of what colour. The light it throws on the street is separate
  (`g.panelLight`, `g.source`). What stands at the walls and hangs from the fronts of the alleys is in
  `src/shops/wall-things.mjs`; every character of a sign is read before it goes in.
- Three signs of a dairy hide in the gaps between the shops of the alleys: the studio's emblem worn like a family crest, an
  Easter egg of enuzzo's (2027-01-01). `dairy` in a house says which one hangs on its side wall. Keep them hard to find.
- Seven vending machines, no two alike (`machineFor` in `src/shops/wall-things.mjs`): each trade has its own, and the one
  out of order stands before the radio repairer, who never finds the time.
- Vehicles stand where a place lists them in `parked` (`src/streets/vehicles.mjs`): a taxi and a soup delivery motorbike,
  chosen by enuzzo (2027-01-01), the taxi after the green ones of Tokyo. Their sets are made with
  `tools/props.py <folder> <name> metal`, which keeps the bare metal apart, and carry `mirror` in `props.js`: paint, chrome
  and glass reflect one photograph of the street taken where they stand (`src/props/showroom.js`), so the two of a kind
  must stand close together. Under a taxi the road stays dry, and its lamps light the rain in front (`src/water/swash.js`).
  The set `lanes` (2027-01-01) holds what stands in the inner alleys: a green moped, one under its rain cover, a sack truck
  with beer. A set has one mirror, taken where its first thing stands. Before placing one, look along the alley: a machine
  and a menu board hide a whole moped.
- People stand where a place lists them in `people` (`src/people/people.mjs`): one woman and one man in kimono, chosen by
  enuzzo (2027-01-01), few on purpose, so that one discovers them by coming near. Each row says which umbrella they hold in
  the rain and which in the dry. `tools/people.py` packs a rigged GLB with its clip; the graphics card moves it on layer 1,
  and a still twin on layer 0 gives shadow and stops the rain. A face by night needs a real lamp: in the inner alleys it is
  nearly black. Their licences ask for credit: `public/people-LICENSES.txt`. The sources are outside git.
- Whoever sits belongs to the house (enuzzo, 2027-01-01): `guests: [[seat, who]]` in a shop with a counter. `kitchen`
  (`src/shops/serving.mjs`) seats them through the builder (`g.guest`), and the one who eats needs a bowl in front. What they
  hold (chopsticks, noodles, phone, cup) is packed with them as joints of its own. A black suit is a hole at night: charcoal
  at least. Cropped hair needs no locks, the picture of the head has it.
- Where somebody eats noodles somebody cooks them (enuzzo, 2027-01-01): `cooks` and `cook` in `src/shops/serving.mjs`. His round
  of 30 seconds (he stirs, drains high above his head, fills the bowl, pours, looks at his guests) was made for the exact places
  of pot, bowl and duckboard in `COOK`: move one and the clip must be made again. The best view is from the corner street.
- A tool is held as in the photographs (enuzzo, 2027-01-01, after a cook whose grip looked wrong): the handle crosses the palm
  aslant, the fist closes on it, the wrist stays in line with the forearm, and the arm turns, never the tool inside the hand.
- Whoever is inside a house is lit by that house's own lamps, from six sides (`indoors` in `people.js`, the light the steam
  gets): without it a face over a counter was nearly black.
- Animals are perfect or absent (enuzzo, 2027-01-02, about a cat whose paws did not touch its body): never built from shapes
  in code. Search for real scans and models, several queries and languages, put the best side by side, take the finest or let
  him vote. Still is fine; moving only with excellent animation.
- An object called `name_a` wears `name_far_a`, when the set has one, beyond `NEAR` metres from the camera. Ask for the
  light version in the brief of whatever repeats a hundred times.
- A cherry of the canal has the foot of an old tree (`src/plants/cherry-bole.mjs`) and stands in a bed of clipped azaleas
  (`src/streets/canal-bed.mjs`), as along the Meguro: no trunk comes straight out of paving.
- Small things that live reward who comes near (enuzzo, 2027-01-01): five games that play themselves on the cabinets
  (`src/shops/arcade-games.mjs`), steam over the broth, a lightning sign that stutters now and then (`src/props/flicker.mjs`).
  The solid scene is painted only when something changes: what moves without pause goes on layer 1, like the steam; what
  changes seldom asks for a repaint.
- Steam and smoke come from one tool (enuzzo, 2027-01-01: "more than realistic", and tunable for every occasion):
  `g.smoke(x, y, z, "broth", { height: 2 })`, with recipes and ranges in `src/air/smoke.mjs`. What moves is a real fluid,
  solved once in Blender and lit from five sides (`tools/steam.py`), so the lamps of the place light it. Tune it by eye at
  `/src/air/bench.html` on the development server. It fades on what stands still by reading the solid scene, and hides behind people through
  the depth of the frame: it needs both. Photographs and what they teach: `$PAYLOAD_DIR/vapore/`.
- A paper lantern is a volume, not a disc: brightest where the paper faces the eye, with its bamboo dark against the light
  (`paperLamp` in `props.js`).
- `src/render/lamps.js` holds the small lamps (spots, lanterns, fires), each with a place in space, forty-eight at most.

## Goals for later

- Places to come (enuzzo, 2026-12-31): a petrol station in the middle of nowhere, in the desert, and new houses for the
  village on the river. Each starts from a real, hand-built diorama, chosen and archived with maker and source: its
  quality and its composition have already been proved by someone. No hurry: few things, done well.
- A street lamp in falling snow is kept for later (enuzzo, 2027-01-01, "bellissima"): `traguardi/neve-ginzan/` in the payload, next to
  `strada-neve/`. The candidates for the third place, with their mood pictures, are in `traguardi/terzo-luogo/`.
- Weather leaves traces (enuzzo, 2026-12-31). Rain now bounces on whatever is open to the sky and drips from every edge
  (`src/weather/splashes.js`, around the camera; the survey from above tells what is open). The rest of the chain is missing:
  rain should gather on roofs and
  run off the eaves and down the gutters, make rivulets and puddles in the street, ring the water it falls on, and leave
  things wet for a while; snow should settle, slide and melt into drips. One chain of cause and effect, not separate
  effects.

## Mandate

enuzzo, 2026-12-30: whoever leads this project may review, refactor or rewrite everything. Code, assets, technology and
earlier decisions are drafts, open to question. The one dogma is to keep raising the ambition. Order of work: a tidy
repository first, then the art.

- Photorealism and fluidity come before download size. Ready-made textures and extra weight are welcome when they look
  better or save work per frame.
- Close-ups are the weakest point today. For camera, close-range detail and textures, start from the studies in the
  sibling repository `../ignota` (its `AGENTS.md`, `docs/` and `src/render/`), where that work is furthest ahead.
- Cars, then people, are the last refinements.
- One place, one geology (enuzzo, 2026-12-31): a cliff, its blocks and the rubble at its foot are the same rock, cut by the
  same joints, taken from a real site. No stone grows out of another, and fallen ones lie at the bottom. The study, with a
  real site for every place, is in `$PAYLOAD_DIR/rocce/`.
- Pictures are made by Codex, not faked in code (enuzzo, 2026-12-31): room interiors, signs, prints, mockups, any graphic
  asset. Never a hand-drawn SVG or a procedural stand-in where a photorealistic picture can go. Whoever leads directs:
  ask for the asset in layers (background plate, cut-outs with real alpha), give the exact camera as a render of our own
  3D layout, and attach a board that shows where the asset will be used and how the engine reads it. Skill
  `netmilk-camera-oscura`; the prompts are archived with the results in the payload.
- GPT (Codex) may be used for anything that helps, above all sound, which it can listen to and time against the picture,
  and sketchbooks of reference images for an asset.

## Things the code does not say

- This repository is public and GitHub Pages serves `docs/` from `main`: a push to `main` is a release.
- Study material, names of reference authors, private notes and the pre-publication history never enter it. `.gitignore`
  therefore ignores everything that is not listed, and `npm run verifica` has its own list: a new kind of file needs
  a line in both.
- The payload (references, renders, judged comparisons, working notes) is outside git. `PAYLOAD_DIR` in `.env` says
  where; its `index.html` is the way in and `INVENTARIO.json` lists every file with its SHA-256. It weighs over 10 GB and may be
  online-only: read single files, never walk or download all of it.
- The working notes are in `$PAYLOAD_DIR/quaderno/`. They were written before the sources moved into folders, so they name
  files without a path: `git ls-files | grep <name>` finds them. They stay in Dropbox, with no second repository
  (enuzzo, 2026-12-31): edit them from one Mac at a time.
- `isola` is the prototype's name. It survives in storage keys and in the `.isola.json` format: people have saved
  projects, so old files must keep opening.
- `docs/` is generated. Change the sources and run `npm run sito`.
- Every release carries a number and a time (enuzzo, 2026-12-31), shown at the bottom right as `v15 · 20261231-1434`: run
  `npm run rilascio` right before a push he approved, once. It reads the number that is online, stamps the next and rebuilds.
- `src/legacy/` is the first editor. Only the development server opens it, at `/`; the current app is at `/?acqua`.
- `src/ultra/` is third-party code with its own licence in `public/ultra/`.

## Proving a change

- `npm test`: every model test, about 10 seconds. `npm test -- reef fish` runs only the names that match.
- `npm run verifica`, after staging: rebuilds the site and compares it with `docs/` byte for byte. A pure refactor must leave
  it green without running `npm run sito`.
- Run `npm run build` before any browser test: most of them read `dist/`, and with a stale one they pass without having
  seen the change (2026-12-31: a whole evening of green checks on an old build).
- `tests/browser/` opens a real Chrome through `tests/support/browser-test.mjs`, which owns and removes its profile. One at
  a time: they share the GPU. Some expect the development server on port 5186 (`grep -l 5186 tests/browser/*`).
- A change to the look is judged on frames from the engine, same pose and light, before and after, in motion too. State
  device, size and quality with every frame time, with p95 and not only the average.

## What needs a yes

enuzzo decides on: pushing, because it publishes; paid services and purchases; deleting anything from the payload or from
saved projects; making private material public. Local commits, one per coherent verified change, are welcome. A choice
about how something looks is put to him as pictures on a page, not in words.

## To be decided

- Whether the payload stays where it is, and what happens to its exact duplicates (more than half of its weight).

Last visit: 2026-12-31
