import assert from "node:assert/strict";
import { Vector3, Matrix4, MathUtils } from "three";
import { places } from "../../src/places/places.mjs";
import { readState, encodeProject, decodeProject } from "../../src/app/project-file.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { gridSampler } from "../../src/land/populate.mjs";
import { treeOutline, treeClearance } from "../../src/plants/tree-envelope.mjs";
import { gardenShade } from "../../src/plants/shade-trees.mjs";
import { courtyardSites } from "../../src/buildings/courtyard.mjs";
import {
  treeStart,
  createTree,
  wildTrees,
  formsPerSpecies,
} from "../../src/plants/arboretum.mjs";
import { treeGeometry } from "../../src/plants/tree.mjs";
import { twigShape } from "../../src/plants/sprout.mjs";
import { pathObstacles } from "../../src/streets/ways.mjs";
import {
  blackPine,
  plantMark,
  gardenLayout,
  isSapling,
  fitsPlant,
} from "../../src/plants/garden.mjs";

const { state, pose } = places.find((p) => p.id === "tokyo");
const s = readState({ ...state, specimen: blackPine });
const sample = plantMark({ ...s, plantSize: 100 }, { x: 1, z: 1 });
assert.equal(sample[0], 11);
assert(isSapling(blackPine));
assert(isSapling(5)); // Palm stays at brush 5 in old projects.
assert(!isSapling(10));
assert.deepEqual(
  decodeProject(encodeProject("Il pino nero", s, pose)).state,
  s,
);
assert.throws(() => readState({ ...s, treeKind: 6 }));
assert.throws(() => readState({ ...s, specimen: 12 }));
assert.throws(() => readState({ ...s, garden: [[12, 0, 0, 1, 1, 1]] }));
const grid = Float32Array.from({ length: 161 * 161 }, (_, i) =>
  elevation(s, (i % 161) * 0.4 - 32, Math.floor(i / 161) * 0.4 - 32),
);
// Include the grading stamps of the streets. Use exactly the spacing
// of the population grid when measuring headroom under an arch.
for (const [x, z, r, , tool, strength, soft, y] of s.marks)
  if (tool === 4)
    for (let k = 0; k < grid.length; k++) {
      const d =
        Math.hypot(
          (k % 161) * 0.4 - 32 - x,
          Math.floor(k / 161) * 0.4 - 32 - z,
        ) / r;
      if (d < 1)
        grid[k] +=
          strength * (y - grid[k]) * (1 - MathUtils.smoothstep(d, 1 - soft, 1));
    }
const bed = gridSampler(grid);
const blocked = pathObstacles(s),
  road = pathObstacles({ ...s, houses: [] });
const layout = gardenLayout(s, bed, blocked);
const sites = layout.saplings.filter(([k]) => k === blackPine);
assert.equal(sites.length, 20);
assert.equal(layout.courts.length, 9);
const forms = [],
  extents = [];
for (let i = 0; i < 5 * formsPerSpecies; i++) {
  const g = treeGeometry(i);
  if (i >= 4 * formsPerSpecies) forms.push(g);
  extents[treeStart + i] = [
    ...g.boundingBox.min.toArray(),
    ...g.boundingBox.max.toArray(),
    treeOutline(g),
  ];
  if (i >= 4 * formsPerSpecies) assert.equal(g.userData.buds.length, 729);
  else g.dispose();
}
// The new planting must leave the existing maples in place. Moving a
// single one across the block would also change its spring colour.
const wild = wildTrees(s, bed);
function census(project) {
  const plots = gardenLayout(project, bed, blocked);
  const free = wild.filter(
    (t) =>
      !plots.reserved(t.x, t.z) &&
      !blocked(t.x, t.z, Math.min(0.9, 0.26 * t.wide)),
  );
  const cs = courtyardSites(plots.courts, project.paths);
  return free.concat(
    gardenShade(project, cs, wild, free, plots, bed, blocked, extents),
  );
}
const prior = { ...s, garden: s.garden.filter(([k]) => k !== blackPine) };
const trees = census(s);
assert(trees.length > 0);
assert.deepEqual(trees, census(prior));
assert.deepEqual(
  layout.saplings.filter(([k]) => k !== blackPine),
  gardenLayout(prior, bed, blocked).saplings,
);
console.log(
  "Tokyo · alberi spontanei e trapiantati nelle stesse posizioni",
  trees.length,
);
const free = treeClearance(s.houses, extents);
const levels = [0, 1, 2, 3].map((l) => twigShape(5, l));
const right = new Vector3(),
  up = new Vector3(),
  forward = new Vector3(),
  q = new Vector3();
const basis = new Matrix4();
let headroom = Infinity,
  visited = 0,
  over = 0;
const used = new Set();
for (const mark of sites) {
  const [, x, z, t, , id] = mark;
  const tree = createTree(5, x, bed(x, z), z, id, t);
  const g = forms[id % formsPerSpecies];
  const c = Math.cos(tree.angle),
    sn = Math.sin(tree.angle);
  used.add(tree.form);
  assert(fitsPlant(mark, s.level, bed, blocked));
  assert(free(tree)(x, z));
  const point = (u, v, w) => {
    const X = x + tree.wide * u * c + tree.depth * w * sn,
      Z = z + tree.depth * w * c - tree.wide * u * sn;
    const Y = tree.y + (v - 0.016) * tree.h;
    visited++;
    if (Math.max(Math.abs(X), Math.abs(Z)) > 31.985)
      assert.fail("chioma oltre il bordo");
    if (road(X, Z, 0.067)) {
      headroom = Math.min(headroom, Y - bed(X, Z));
      over++;
    }
  };
  const p = g.attributes.position;
  for (let j = 0; j < p.count; j++) point(p.getX(j), p.getY(j), p.getZ(j));
  const a = g.userData.shoots;
  for (let i = 0; i < a.length; i += 16) {
    right.fromArray(a, i + 8);
    forward.fromArray(a, i + 4).normalize();
    up.crossVectors(forward, right);
    basis.makeBasis(right, up, forward);
    for (let l = 0; l < levels.length; l++) {
      const v = levels[l].attributes,
        segments = l === 1 ? 1 : l === 3 ? 4 : 2;
      for (let j = 0; j < v.bud.count; j++) {
        const b = v.bud.getX(j),
          u = b < 0 ? -1 - b : b;
        const f = (segments * u) % 1;
        const arch = 4 * (u * (1 - u) - (f * (1 - f)) / (segments * segments));
        q.fromBufferAttribute(v.position, j)
          .applyMatrix4(basis)
          .multiplyScalar(a[i + 11]);
        q.addScaledVector(right, (a[i + 3] - 0.5) * a[i + 11] * 0.18 * arch);
        point(
          a[i] + a[i + 4] * u + q.x,
          a[i + 1] + a[i + 5] * u + q.y + a[i + 7] * arch,
          a[i + 2] + a[i + 6] * u + q.z,
        );
      }
    }
  }
}
assert.equal(used.size, 3);
assert(over > 0);
console.log(
  "Tokyo · pini, forme, vertici, sopra la via, luce sotto il ramo",
  sites.length,
  used.size,
  visited,
  over,
  headroom,
);
assert(headroom > 2.35);
for (const g of [...levels, ...forms]) g.dispose();
