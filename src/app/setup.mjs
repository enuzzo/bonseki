import { roadDefaults } from "../streets/ways.mjs";
import { defaultHome } from "../streets/lot.mjs";
export const defaults = [0, 1, 4, 3, 7];
export const springLimit = 32;
export const initial = {
  // Sides of the plate and pitch of its grid, in metres. 0: chosen by plate().
  width: 64,
  length: 64,
  pitch: 0,
  paths: [],
  wayStyle: roadDefaults,
  type: 0,
  bed: 0,
  depth: 9,
  level: 0,
  tide: 2,
  wind: 6,
  waveHeight: 100,
  angle: 35,
  current: 1.25,
  springs: [],
  vortices: 74,
  hour: 15,
  direct: 50,
  sunTurn: 0,
  sunLift: 0,
  amber: 0,
  caustics: 75,
  weather: 0,
  rainfall: 64,
  shutter: 1,
  season: 0,
  blossom: 84,
  snow: 0,
  leafFall: 61,
  flakes: 64,
  cloud: 12,
  // The film the place is shot on, see render/film.mjs.
  film: 0,
  tilt: 56,
  // How much a place seen from above looks like a model on a table: 50 is the
  // look enuzzo chose. 0 for projects saved before it existed.
  miniature: 0,
  macro: 100,
  focus: 0,
  swing: 1.2,
  iris: 0,
  edges: 0,
  shade: 68,
  slice: 1.6,
  contact: 82,
  wear: 61,
  grain: 68,
  bankRelief: 74,
  turf: 77,
  roots: 74,
  theme: -1,
  // What stands behind the model, see render/backdrop.js.
  stage: 1,
  // How much air there is between the lens and the things, 40 a clear day.
  haze: 26,
  boardSeed: 0,
  cut: 0,
  figure: 74,
  islands: 2,
  landform: 0,
  // How far a landform that has its own metres stands from the middle of the plate.
  offset: 0,
  rockiness: 64,
  // Which rock the steep ground is made of (src/land/lithology.mjs); 0 is the
  // ground of the first releases, with blocks dropped on it.
  rock: 0,
  // Scanned faces laid on the ground, for a rock that has them:
  // [which, x, z, turn, scale, metres sunk].
  faces: [],
  // Caves cut into the hill by the sea, see src/land/cave.mjs:
  // [x, z, turn, width, depth, height].
  caves: [],
  relief: 4,
  clarity: 84,
  polarizer: 0,
  seed: 1,
  density: 61,
  growth: 74,
  garden: [],
  houses: [],
  // Flights of steps down a slope, see src/streets/stairs.mjs.
  stairs: [],
  // Objects set down one by one, see src/props/things.mjs.
  things: [],
  // Tall falls (water/tall-fall.js): [x, z, turn, width, top, foot, broken].
  cascades: [],
  // Smoke that belongs to no house: [recipe, x, z, lift, size].
  smokes: [],
  // Circles without trees in a forest: [x, z, radius].
  glades: [],
  // A railway between two tunnels, see src/streets/railway.mjs.
  railway: null,
  fields: null,
  // Blocks heaped in the sea, see src/land/breakwater.mjs.
  breakwater: null,
  // Snow with its thickness, see src/weather/snowpack.mjs.
  snowpack: null,
  schools: [],
  // Where boats are pulled out of the water, see src/streets/slipway.mjs.
  slipway: null,
  // Places levelled by hand: lanes, terraces, belvederes, see
  // src/streets/quay.mjs.
  quays: [],
  // What stands parked in the streets, see src/streets/vehicles.mjs.
  parked: [],
  // Who is out in the streets, see src/people/people.mjs.
  people: [],
  template: defaultHome,
  litRooms: 85,
  lanterns: 85,
  twilight: 0,
  specimen: 4,
  plantSize: 93,
  spacing: 3.75,
  plot: 1.65,
  clearing: 2.4,
  bloom: 52,
  treeKind: 0,
  treeSize: 100,
  leafMass: 91,
  sway: 70,
  strand: 65,
  spume: 60,
  opticalDepth: true,
  fish: 0,
  fishCount: 12,
  fishSize: 100,
  activity: 66,
  school: null,
  reef: 0,
  colony: 78,
  round: 75,
  reeds: 67,
  lilies: 0,
  brush: 4,
  power: 48,
  soft: 72,
  alt: -1,
  ink: 0,
  marks: [],
  boatMode: 1,
  knots: 5,
  voyage: 0,
  wake: 78,
  mooring: [-3, 9, -0.22],
  livery: 0,
  glassTint: 34,
  cabinLight: 82,
};
