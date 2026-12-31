import assert from "node:assert/strict";
import { courtLevel, dryBed } from "../../src/buildings/court-site.mjs";
import {
  gardenLayout,
  fitsPlant,
  plantMark,
  hedgerow,
} from "../../src/plants/garden.mjs";
import { courtPacket, courtyardSites } from "../../src/buildings/courtyard.mjs";
import { MAT } from "../../src/buildings/joinery.mjs";
import { oldPlace } from "../support/old-places.mjs";
import {
  readFrame,
  readState,
  encodeProject,
  decodeProject,
} from "../../src/app/project-file.mjs";
import { pathObstacles } from "../../src/streets/ways.mjs";
import { streetViews } from "../../src/places/street-views.mjs";

const { state, pose } = oldPlace("tokyo");
const nil = () => {},
  flat = () => 1.02,
  clear = () => false;
const make = (x, z, r = 1.5, id = 42, h = 1) => [dryBed, x, z, h, r, id];
const parcel = make(2, -3);
const active = {
  ...state,
  specimen: dryBed,
  plot: 1.5,
  plantSize: 107,
  garden: [],
};
assert.deepEqual(
  plantMark(active, { x: 2, z: -3 }).slice(0, 5),
  [10, 2, -3, 1.07, 1.5],
);
assert(fitsPlant(parcel, 0, flat));
for (const [x, z, r] of [
  [31.5, -4, 1.1],
  [0, -31, 1.6],
  [0, 0, 0.2],
  [0, 0, 4],
])
  assert(!fitsPlant(make(x, z, r), 0, flat));
assert(!fitsPlant(parcel, 0.91, flat));
assert(!fitsPlant(parcel, 0, (x, z) => 1 + x * 0.041));
assert(
  !fitsPlant(parcel, 0, (x, z) =>
    Math.hypot(x - 1, z + 2.5) < 0.277 ? 0.13 : 1,
  ),
);
assert(!fitsPlant(parcel, 0, flat, (x, z, r) => x + r > 3.575));
assert(courtLevel(parcel, 0, (x, z) => flat() + x * 0.01, clear) > 1.099);
const diagonal = {
  id: 1,
  points: [
    [-24, -24],
    [24, 24],
  ],
  width: 1.3,
  paving: 3,
};
const layout = (garden, paths = [], houses = [], level = 0) =>
  gardenLayout({ level, garden }, flat, pathObstacles({ paths, houses }));
const dry = make(2, 2);
assert.equal(layout([dry], [diagonal]).courts.length, 0);
assert.equal(
  layout([dry], [], [{ ...state.houses[0], x: 2, z: 3 }]).courts.length,
  0,
);
assert.equal(layout([dry], [], [], 1).courts.length, 0);
const tree = [3, 1.4, 2, 1, 1.9, 27];
const meadow = [8, 2, 2, 1, 1.2, 28];
assert.equal(layout([dry, tree]).courts.length, 0);
assert.equal(layout([tree, dry]).emit(nil, nil), 0);
let tufts = 0;
layout([dry, meadow]).emit(() => tufts++, nil);
assert.equal(tufts, 0);
assert.equal(layout([dry, [0, 1.7, 2, 1, 0.6, 1]]).courts.length, 0);
assert.equal(layout([[0, 1.7, 2, 1, 0.6, 1], dry]).courts.length, 1);
assert.deepEqual(
  layout([dry, make(4, 2)]).courts.map((c) => c.mark),
  [make(4, 2)],
);
assert.equal(layout([dry, make(5.1, 2)]).courts.length, 2);
function drag(n) {
  const garden = [];
  const put = hedgerow(active, flat, (m) => garden.push(m));
  for (let k = 0; k <= n; k++) put({ x: -10 + (20 * k) / n, z: 0.73 });
  return garden;
}
assert.deepEqual(drag(1), drag(150));
assert.equal(layout(drag(1)).courts.length, 7);
for (const [k, v] of [
  [0, 99],
  [4, 9],
  [4, 0.3],
  [3, 2],
]) {
  const bad = parcel.slice();
  bad[k] = v;
  assert.throws(() => readState({ ...active, garden: [bad] }));
}
const saved = { ...active, garden: [parcel] };
assert.deepEqual(
  decodeProject(encodeProject("Gli scogli", saved, pose)).state,
  readState(saved),
);
assert(!courtPacket([], [], null, nil));
const current = layout(state.garden, state.paths, state.houses, state.level);
const packet = courtPacket(current.courts, state.paths, null, nil);
assert.equal(packet.sites.length, 9);
assert.equal(packet.sites.filter((c) => c.open).length, 5);
const list = streetViews(state, [], packet.sites).slice(-4);
assert.deepEqual(
  list.map((t) => t.name),
  ["Corte zen", "Muschio e quarzo", "Il rastrello", "Giardino di casa"],
);
const contacts = [];
const cached = courtPacket(current.courts, state.paths, packet, (...k) =>
  contacts.push(k),
);
assert.deepEqual(contacts, packet.contacts);
assert(cached.cached && !cached.mesh);
const gate = layout([parcel]);
const first = courtPacket(gate.courts, [], null, nil);
assert.equal(first.sites[0].phi, 0);
const moved = courtPacket(gate.courts, [diagonal], first, nil);
assert(!moved.cached);
assert(Math.abs(moved.sites[0].phi + Math.PI / 4) < 0.00001);
const far = courtPacket(
  layout([parcel, make(-12, 10)]).courts,
  [diagonal],
  moved,
  nil,
);
assert.deepEqual(
  moved.mesh.vertices,
  far.mesh.vertices.slice(0, moved.mesh.vertices.length),
);
const common = { ...state, houses: [], paths: [] };
const cameras = (views) => {
  for (const t of views) {
    readFrame(t);
    assert(Math.max(Math.abs(t.target[0]), Math.abs(t.target[2])) <= 33);
    assert(Math.abs(t.target[1]) < 14.19);
    assert(Math.hypot(...t.eye.map((v, i) => v - t.pin[i])) > 0.81);
  }
};
cameras(list);
let seeds = 0;
for (const r of [0.45, 0.604, 1, 1.526, 1.8, 2.38, 2.66, 3.8]) {
  const set = [];
  for (let i = 0; i < 8; i++) {
    const id = (seeds++ * 9829173) >>> 0;
    const h = i % 2 ? 0.4 : 1.65;
    set.push({ mark: make(0, 0, r, id, h), y: 1.067 });
    const sites = courtyardSites(
      [
        {
          mark: make((i % 2 ? 1 : -1) * 27, (i % 3 ? 1 : -1) * 27, r, id, h),
          y: 1.067,
        },
      ],
      [diagonal],
    );
    cameras(streetViews(common, [], sites));
  }
  const { vertices: M, indices: I } = courtPacket(
    set,
    [diagonal],
    null,
    nil,
  ).mesh;
  for (let j = 0; j < M.length; j += 13) {
    const distance = Math.hypot(M[j], M[j + 2]);
    assert(distance < r + 0.001);
    const length = Math.hypot(M[j + 3], M[j + 4], M[j + 5]);
    assert(Math.abs(length - 1) < 0.0001);
    if (M[j + 11] === MAT.rake) {
      assert(Math.abs(M[j + 1] - 1.067) < 0.00001);
      assert(M[j + 4] > 0.999);
      assert(M[j + 6] > 0 && M[j + 6] < 1);
    }
  }
  assert(M.every(Number.isFinite));
  assert(I.every((n) => n < M.length / 13));
}

// Branches can cross eaves even with all vertices outside the roof.
// Test the separating axes, including a rotation and a narrow miss.
import {
  treeClearance,
  treeOutline,
  crownBoxes,
} from "../../src/plants/tree-envelope.mjs";
import { frame, eave } from "../../src/streets/lot.mjs";
import {
  treeStart,
  treeForms,
  wildTrees,
} from "../../src/plants/arboretum.mjs";
import { treeGeometry } from "../../src/plants/tree.mjs";
import { gardenShade } from "../../src/plants/shade-trees.mjs";
const outline = [
  [-6, -0.25],
  [6, -0.25],
  [6, 0.25],
  [-6, 0.25],
];
const crossHouse = { ...state.houses[0], x: 0, z: 0, w: 4, d: 4, angle: 0 };
const fit = treeClearance([crossHouse], [[0, 0, 0, 0, 0, 0, outline]]);
const billet = { form: 0, size: 6, wide: 1, h: 1, depth: 1, angle: 0 };
assert(!fit(billet)(0, 0));
assert(fit(billet)(0, 3.2));
assert(!fit({ ...billet, angle: Math.PI * 0.5 })(0, 3.2));
assert(!fit(billet)(26, 0)); // tip beyond the table
assert(fit({ ...billet, angle: Math.PI * 0.25 })(3.1, 3.1));
assert(!fit({ ...billet, angle: -Math.PI * 0.25 })(3.1, 3.1));
const extents = [],
  templates = [];
for (let i = 0; i < treeForms; i++) {
  const shape = treeGeometry(i);
  templates[treeStart + i] = shape;
  const outline = treeOutline(shape);
  assert(outline.length >= 3 && outline.length < 128);
  extents[treeStart + i] = [
    ...shape.boundingBox.min.toArray(),
    ...shape.boundingBox.max.toArray(),
    outline,
  ];
}

// After planting a crown between the eye and the first rock the view
// moves to another angle. A branch above the same sight line is harmless.
const view = list.find((v) => v.name === "Muschio e quarzo");
const midpoint = view.pin.map((v, k) => (v + view.eye[k]) / 2);
const nearby = (dy) => [
  ...midpoint.map((v, k) => v + (k === 1 ? dy : 0) - 0.285),
  ...midpoint.map((v, k) => v + (k === 1 ? dy : 0) + 0.285),
];
const choose = (dy) =>
  streetViews(state, [], packet.sites, [nearby(dy)]).find(
    (v) => v.name === view.name,
  );
assert.deepEqual(choose(7), view);
assert(choose(0));
assert.notDeepEqual(choose(0).eye, view.eye);
const specimen = extents[treeStart];
const matrix = new Float32Array([
  0, 0, -1.7, 0, 0, 2, 0, 0, 1.5, 0, 0, 0, -2, 0.75, 1, 1,
]);
const [box, stem] = crownBoxes([{ matrices: matrix }], [specimen], 0);
for (const [x, z] of specimen[6]) {
  const u = -2 + 1.5 * z,
    v = 1 - 1.7 * x;
  assert(box[0] < u && box[2] < v && box[3] > u && box[5] > v);
}
assert(stem[0] < -2 && stem[3] > -2 && stem[2] < 1 && stem[5] > 1);
function newRoots(s, at = flat) {
  const blocked = pathObstacles(s);
  const garden = gardenLayout(s, at, blocked);
  const sites = courtyardSites(garden.courts, s.paths);
  const wild = wildTrees(s, at);
  const kept = wild.filter(
    (t) =>
      !garden.reserved(t.x, t.z) &&
      !blocked(t.x, t.z, Math.min(0.9, 0.26 * t.wide)),
  );
  const planted = gardenShade(
    s,
    sites,
    wild,
    kept,
    garden,
    at,
    blocked,
    extents,
  );
  assert(planted.length + kept.length <= 96);
  const houses = s.houses.map((h) => frame(h, eave(h)));
  for (const { form, x, z, angle, wide, depth } of planted) {
    assert(!blocked(x, z));
    assert(!garden.reserved(x, z));
    const g = templates[form],
      p = g.attributes.position;
    const c = Math.cos(angle),
      sn = Math.sin(angle);
    const stem = (a, b) => {
      const u = x + c * a * wide + sn * b * depth,
        v = z - sn * a * wide + c * b * depth;
      assert(Math.max(Math.abs(u), Math.abs(v)) < 32);
      for (const f of houses) assert(!f.covers(u, v));
    };
    for (const [a, , b] of g.userData.buds) stem(a, b);
    for (let i = 0; i < p.count; i++) stem(p.getX(i), p.getZ(i));
  }
  return planted;
}
const roots = newRoots(state);
assert(roots.length >= 5);
assert.deepEqual(roots, newRoots(state));
assert.deepEqual(newRoots({ ...state, garden: [] }), []);
assert.deepEqual(newRoots({ ...state, growth: 0 }), []);
assert.deepEqual(
  newRoots(state, () => state.level - 0.1),
  [],
);
for (const t of roots) {
  const next = newRoots({
    ...state,
    garden: [...state.garden, [0, t.x, t.z, 1, 0.46, 78]],
  });
  assert(!next.some((q) => Math.hypot(q.x - t.x, q.z - t.z) < 0.46));
}
for (let i = 0; i < 12; i++)
  newRoots({
    ...state,
    treeKind: 1 + (i % (treeForms / 3)),
    treeSize: 45 + i * 10,
    growth: 10 + i * 7,
    seed: i * 8821,
  });
console.log(
  "Chiome ·",
  roots.length,
  "alberi · sagome, gronde, rotazioni e radura controllate",
);

// Apply one and many gardens. None may recolour or move a blade on
// untouched soil, including hand-planted flowers and watery grass.
import { sedgeDetail } from "../../src/plants/undergrowth.mjs";
import { populate } from "../../src/land/populate.mjs";
const bounds = Array.from({ length: treeStart }, () => [
  -1, -1, -1, 1, 1, 1,
]).concat(extents.slice(treeStart));
let inspected = 0,
  cut = 0;
function patches(s, grid) {
  const collection = populate({ s, grid, extents: bounds }).packets;
  const map = new Map();
  for (const kind of [1, 2, 9, 11, 13, 14]) {
    const p = collection[kind];
    if (!p) continue;
    for (let i = 0; i < p.matrices.length; i += 16) {
      const m = p.matrices.slice(i, i + 16);
      const key = [kind, m[12], m[14]].join("/");
      const threshold =
        kind === 9 ? (p.thresholds?.[i / 16] ?? sedgeDetail(i / 16)) : -1;
      map.set(key, [
        m,
        p.colors.slice((3 * i) / 16, (3 * i) / 16 + 3),
        threshold,
      ]);
    }
  }
  return map;
}
for (const seed of [17, 19903, 885118]) {
  const grid = new Float32Array(161 * 161).fill(1.02);
  const planted = [
    [8, 4, 0, 0.8, 1.3, 1],
    [7, 4.55, 0, 0.6, 0.87, 2],
    [8, 11, 1, 0.75, 1, 3],
    [6, 14, 2, 0.75, 2, 4],
  ];
  const s = { ...common, seed, garden: planted, growth: 43, marks: [] };
  const before = patches(s, grid);
  const cuts = [make(4, 0, 1.7), make(-19, -8, 3, 399), make(-10, 5, 2.4, 8)];
  const after = patches({ ...s, garden: [...s.garden, ...cuts] }, grid);
  for (const [key, [m, c, threshold]] of before) {
    const covered = cuts.some(
      ([, x, z, , r]) => Math.hypot(m[12] - x, m[14] - z) <= r,
    );
    if (covered) {
      assert(!after.has(key), key);
      cut++;
      continue;
    }
    assert.deepEqual(after.get(key), [m, c, threshold], key);
    inspected++;
  }
  assert(after.size > 80);
  for (const key of after.keys()) assert(before.has(key), key);
}
assert(cut > 20);
console.log(
  "Prato ·",
  inspected,
  "radici con matrice, tinta e soglia invariate,",
  cut,
  "rimosse solo sulla ghiaia",
);

const tight = Array.from({ length: 220 }, (_, i) =>
  make((i % 20) - 10, Math.floor(i / 20) - 8, 0.45, i),
);
const batch = courtPacket(layout(tight).courts, [], null, nil);
assert.equal(batch.sites.length, 220);
assert(batch.mesh.indices.length / 3 < 220 * 112);
console.log(
  "Corti zen",
  packet.mesh.indices.length / 3,
  "triangoli ·",
  seeds,
  "forme · raggio, pendenza, alberi, radura, file e inquadrature verificati",
);
