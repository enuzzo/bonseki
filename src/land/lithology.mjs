// The rocks a place can be made of. A rock is a set of rules, not a texture:
// how it splits, how its corners wear, what falls at its foot and what colour
// it is when fresh, weathered, wet or stained. Lengths are metres, angles
// degrees, colours linear.
//
// joints: two steep families and the sheets that follow the hill. `turn` is
// measured from the direction the hillside faces, `dip` from the vertical for
// the steep families and from the horizontal for the sheets, `gap` is the
// median distance between planes and `spread` its log-normal deviation.
export const granodiorite = {
  name: "Granodiorite",
  joints: [
    { turn: 17, dip: 4, gap: 1.5, spread: 0.45 },
    { turn: 101, dip: -5, gap: 1.7, spread: 0.45 },
    { dip: 16, gap: 1.35, spread: 0.55 },
  ],
  // How far joints stop short of each other: 0 cuts everything at the same
  // spacing, 1 leaves whole faces of several metres beside shattered zones.
  massive: 0.8,
  // Radius of a corner on the wall, and as a part of the block where weather
  // or waves have worked on it longest.
  corner: [0.022, 0.06],
  worn: 0.24,
  rubble: { largest: 3.4, median: 0.8, angle: 34 },
  tones: {
    fresh: [0.42, 0.41, 0.39],
    weathered: [0.31, 0.3, 0.27],
    stain: [0.34, 0.2, 0.105],
    soil: [0.075, 0.056, 0.034],
  },
};

// Rock photographed on a real cliff (land/scans.mjs) and laid by hand, face by
// face, over the ground (land/cladding.mjs). The scans are the weathered granite
// of Namaqualand; the tones bring them to the grey one of Big Sur.
export const coastGranite = {
  name: "Granito di costa",
  scan: "granite",
};

// Lava of an island born of a volcano (Isla del Coco): massive, rough, without beds.
// Dry it is a pinkish grey, wet it is nearly black. `sheets`: on which photograph
// each face of the set is read, where one photograph serves several.
export const islandBasalt = {
  name: "Basalto",
  scan: "basalt",
  sheets: [0, 0, 0, 0, 1, 1, 1],
  // The face wrapped round the walls of a cave.
  lining: 3,
  // Its walls stand straight up: a face climbs them by height, not by plan.
  sheer: true,
  // What grows on it is a wet forest, not the scrub of a dry coast.
  jungle: true,
};

// The sandstone of Riomaggiore: beds a hand or two thick that stand upright and
// run down to the sea like the pages of a book, brown ribs with dark gaps.
export const macigno = {
  name: "Macigno",
  scan: "macigno",
  // Degrees between the beds and the axis of depth, and from the vertical.
  beds: true,
  strike: 12,
  // Tufts take hold between the beds, more than in a wall of granite.
  tufts: 2.4,
  // Rain and sun together: the scrub is green and in flower (plants/scrub.js).
  lush: true,
  lean: 14,
};

// The number kept in a project. 0 is the ground of the first releases, with
// blocks dropped on it.
export const rocks = [null, granodiorite, coastGranite, macigno, islandBasalt];
export const rockOf = (s) =>
  (s.rockiness ?? 64) > 0 && !(s.bed === 5 && !s.islands)
    ? (rocks[s.rock ?? 0] ?? null)
    : null;
// Faces a place may lay: each costs up to 22,000 triangles.
export const faceLimit = 32;
