import { strict as assert } from "node:assert";
import { places } from "../../src/places/places.mjs";
import {
  readFrame,
  readState,
  encodeProject,
  decodeProject,
  titleFor,
  maxBytes,
} from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";
import { plate } from "../../src/land/plate.mjs";
import { obstacle, dimensions, styles } from "../../src/streets/lot.mjs";
import { stand, closest } from "../../src/render/optics.mjs";
const ids = new Set();
for (const p of places) {
  assert(!ids.has(p.id));
  ids.add(p.id);
  for (const h of p.state.houses)
    assert.equal(
      obstacle(h, p.state.houses, h.id, plate(p.state)),
      "",
      p.id + " " + h.id,
    );
  assert.deepEqual(decodeProject(encodeProject(p.name, p.state, p.pose)), {
    name: p.name,
    state: p.state,
    pose: p.pose,
  });
  assert.deepEqual(readFrame(p.pose, plate(p.state)), p.pose);
  assert.deepEqual(readState(p.state), p.state);
}
const extreme = {
  ...initial,
  season: 4,
  alt: -18,
  relief: 12,
  power: 1,
  tilt: 100,
  autoSwing: false,
  litRooms: 140,
  level: -3,
  depth: 18,
  theme: 9,
  iris: 22,
  boardSeed: 99999,
  mooring: [7, -5, -0.88],
  school: [-28, 28],
  springs: [
    [-32, 32, 10],
    [6.921, -11.2, 5000],
  ],
  garden: [
    [0, -0.8, 29, 1, 7, 4294967295],
    [9, 27, -29, 1.65, 3.8, 0],
  ],
  marks: [
    [-32, 30, 12, -6.25, 3, 1, 0.75, -18, 4, 0],
    [0.82, -0.5, 0.5, -1.2],
  ],
  paths: [
    {
      id: 1,
      width: 3.55,
      paving: 2,
      bridge: 2,
      rail: 1,
      rise: 100,
      points: [
        [15, 13],
        [25, 28],
      ],
    },
  ],
};
assert.deepEqual(readState(extreme), extreme);
assert.deepEqual(
  decodeProject(encodeProject("Cascata", extreme, null)).state,
  extreme,
);
const legacy = { ...extreme };
delete legacy.springs;
assert.deepEqual(
  decodeProject(encodeProject("Senza sorgenti", legacy, null)).state,
  { ...legacy, springs: [] },
);
assert.deepEqual(
  readState({ type: 0, seed: 1, extra: true, inline: "garbage" }),
  // Made before the panoramas: it keeps the plain colour it was made on.
  { ...initial, stage: 0 },
);
assert.equal(titleFor("  Alice\n e   Bruno \r"), "Alice e Bruno");
assert.equal(Array.from(titleFor("🌸".repeat(90))).length, 50);
assert.equal(titleFor(" "), "Senza nome");
const test = (x) => readState({ ...initial, ...x });
// Both the selected tool and the placed object retain their own dimensions
// and orientation, just as in files containing only the first three styles.
assert.equal(styles[3], "Faro");
const [width, depth] = dimensions[3];
const tower = { ...initial.template, style: 3, w: width, d: depth };
const coast = {
  ...initial,
  template: tower,
  houses: [
    {
      ...tower,
      id: 8,
      x: -3.25,
      z: 7.5,
      angle: 322,
      w: 6,
      d: 7.5,
      floors: 4,
      variant: 99,
      finish: 4,
    },
  ],
};
const lookout = places[0].pose;
assert.deepEqual(decodeProject(encodeProject("Il faro", coast, lookout)), {
  name: "Il faro",
  state: coast,
  pose: lookout,
});
const way = extreme.paths[0],
  h = places[0].state.houses[0];
const cases = [
  { type: 5 },
  { type: 2.6 },
  { mooring: ["4", -3, 0] },
  { springs: [[32.01, 0, 500]] },
  { springs: [[1, -32.01, 500]] },
  { springs: [[1, 0, 9]] },
  { springs: [[0, 0, 5001]] },
  { springs: [[0, 0, 51.5]] },
  { springs: [[0, 0]] },
  { springs: [null] },
  { springs: Array(33).fill([0, 0, 1000]) },
  { boatMode: 3 },
  { seed: 1e90 },
  { level: Infinity },
  { tilt: NaN },
  { figure: "76" },
  { density: -1 },
  { islands: 4 },
  { paths: [way, way] },
  { paths: [{ ...way, points: [[-32, 32]] }] },
  {
    paths: [
      {
        ...way,
        points: Array.from({ length: 350 }, (_, i) => [
          i % 2 === 0 ? 32 : -32,
          0,
        ]),
      },
    ],
  },
  { paths: [{ ...way, bridge: -1 }] },
  { paths: [{ ...way, width: 0 }] },
  { garden: [[9, 1, 1, 0, 5, 8]] },
  { garden: Array(3501).fill(extreme.garden[1]) },
  { school: [3, 7, 8] },
  { fishCount: 90 },
  { houses: [h, h] },
  { houses: [{ ...h, style: 13 }] },
  { template: { ...tower, style: 5 } },
  { template: { ...tower, floors: 5 } },
  { template: { ...tower, style: 4, floors: 11 } },
  { houses: [{ ...h, angle: -0.5 }] },
  { houses: [{ ...h, w: 34 }] },
  { template: { name: "unexpected" } },
  { marks: [[2, 1, -1, 0]] },
  { marks: [null] },
  { marks: [[0, 0, 1, -1, 8]] },
  { marks: Array(24001).fill([0, 0, 3, 1]) },
  { autoSwing: "false" },
  { litRooms: 142 },
  { shutter: 3 },
  { shutter: 1.5 },
  { rainfall: 101 },
  { rainfall: -1 },
  { leafMass: 101 },
  { leafMass: -1 },
];
for (const c of cases) assert.throws(() => test(c));
for (const file of [
  "",
  "{",
  "[]",
  "bad",
  "null",
  JSON.stringify({ format: "isola", version: 2, name: "Test", state: initial }),
  " ".repeat(maxBytes + 1),
])
  assert.throws(() => decodeProject(file));
const pose = {
  eye: [0, stand / 2, -stand / 2],
  target: [0, 0, 0],
  anchor: [0.5, 0.5],
  pin: null,
};
const detail = { ...pose, eye: [0, closest, 0] };
assert.deepEqual(readFrame(detail), detail);
assert.throws(() => readFrame({ ...pose, eye: [0, closest - 0.1, 0] }));
for (const patch of [
  { eye: [0, 0, 0] },
  { target: [-12, 32] },
  { eye: [10, -12, 56] },
  { anchor: [0.55, 7] },
  { pin: [0.2, 0, -1e9] },
])
  assert.throws(() => readFrame({ ...pose, ...patch }));
console.log(
  "Luoghi ·",
  ids.size,
  "scene, tetti separati, importazione ripetibile, limiti e",
  cases.length + 12,
  "casi non validi respinti.",
);

{
  const nearPose = {
    ...places[0].pose,
    eye: [0, 1.2, closest],
    target: [0, 1.2, 0],
  };
  const raw = JSON.parse(encodeProject("Vicino", initial, nearPose));
  delete raw.state.macro;
  const open = () => decodeProject(JSON.stringify(raw)).state.macro;
  assert.equal(open(), 0);
  raw.pose = places[0].pose;
  assert.equal(open(), 100);
  raw.pose = nearPose;
  raw.state.macro = 73;
  assert.equal(open(), 73);
  raw.state.macro = 101;
  assert.throws(open);
  console.log("Macro · campo precedente e nuovo nelle fotografie riaperte OK");
}

{
  const raw = JSON.parse(
    encodeProject("Argine", places[0].state, places[0].pose),
  );
  const read = () => decodeProject(JSON.stringify(raw)).state;
  delete raw.state.bankRelief;
  assert.equal(read().bankRelief, 0);
  raw.state.bankRelief = 59;
  raw.state.turf = 96;
  assert.equal(read().bankRelief, 59);
  assert.equal(read().turf, 96);
  raw.state.turf = -1;
  assert.throws(read);
  console.log("Greto · quote dei vecchi paesaggi, cursori e limiti OK");
}

// The film belongs to the place, and a project saved before films is natural.
{
  const { film, ...older } = initial;
  assert.equal(readState(older).film, 0);
  assert.equal(readState({ ...initial, film: 1 }).film, 1);
  assert.throws(() => readState({ ...initial, film: films.length }));
  const on = (id) => places.find((p) => p.id === id).state.film;
  assert.deepEqual([on("sakura"), on("neon"), on("borgo")], [1, 1, 0]);
}
