import { strict as assert } from "node:assert";
import { Vector3, Matrix3 } from "three";
import { OBB } from "three/addons/math/OBB.js";
import { meshHeight } from "../../src/render/ground-ray.mjs";
import { snowSheet } from "../../src/weather/roof-snow.mjs";
import { joinery, MAT } from "../../src/buildings/joinery.mjs";
import { profile, tileSheet } from "../../src/buildings/kawara.mjs";
import {
  home,
  frame,
  collide,
  dimensionsOf,
  dimensions,
  foundation,
  obstacle,
  estimate,
  stretch,
  defaultHome,
  eave,
} from "../../src/streets/lot.mjs";
import { buildHome, buildDistrict } from "../../src/buildings/architecture.mjs";
let state = 14;
function r() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 4294967296;
}
function shape() {
  return home({
    x: (r() - 0.5) * 24,
    z: (r() - 0.5) * 24,
    w: r() * 14,
    d: r() * 14,
    style: r() * 3,
    floors: r() * 4,
    finish: r() * 5,
    variant: r() * 99,
    angle: r() * 360,
  });
}
function obb(h) {
  const phi = (h.angle * Math.PI) / 180;
  const c = Math.cos(phi),
    s = Math.sin(phi),
    p = eave(h);
  return new OBB(
    new Vector3(h.x, 0, h.z),
    new Vector3(h.w / 2 + p, 0.5, h.d / 2 + p),
    new Matrix3().set(c, 0, s, 0, 1, 0, -s, 0, c),
  );
}
let hits = 0,
  miss = 0;
for (let i = 0; i < 6000; i++) {
  const a = shape(),
    b = shape(),
    f = frame(a, eave(a)),
    g = frame(b, eave(b));
  const actual = collide(f, g);
  assert.equal(actual, obb(a).intersectsOBB(obb(b)));
  if (actual) hits++;
  else miss++;
  const [x, z] = f.world(-7, 1),
    [u, v] = f.local(x, z);
  assert(Math.abs(u + 7) < 1e-6 && Math.abs(v - 1) < 1e-6);
  let d = stretch(a, { x, z }, a);
  assert.equal(d.w, 7);
  assert.equal(d.d, 4);
  assert.equal(d.angle, a.angle);
}
const h = home(defaultHome);
assert(obstacle(home(h, 30, 0), []) === "edge");
assert(obstacle(h, [h]) === "occupied" && !obstacle(h, [h], h.id));
console.log("Impronte", { hits, miss });
const grid = Float32Array.from({ length: 161 ** 2 }, () => r() * 9 - 4);
const at = meshHeight((i) => grid[i]);
let samples = 0;
for (let i = 0; i < 220; i++) {
  const shape1 = shape(),
    f = frame(shape1);
  const { lo, hi, base } = estimate(shape1, at, 0);
  assert(base >= hi + 0.229999);
  for (let j = 0; j <= 50; j++)
    for (let k = 0; k <= 50; k++) {
      const [x, z] = f.world(f.a * (j / 25 - 1), f.b * (k / 25 - 1));
      const y = at(x, z);
      assert(y >= lo - 1e-5 && y <= hi + 1e-5);
      samples++;
    }
}
let triangles = 0,
  vv = 0;
for (let style = 0; style < 3; style++) {
  for (let i = 0; i < 14; i++) {
    const h = home({
      ...shape(),
      style,
      floors: 1 + (i % 4),
      w: i === 0 ? 4 : i === 1 ? 14 : 4 + 10 * r(),
      d: i === 0 ? 4 : i === 1 ? 14 : 4 + 10 * r(),
    });
    const incline = (x, z) =>
      i % 3 === 0 ? -3 : i % 3 === 1 ? 1.5 : 1 + x * 0.5 + z * 0.16;
    const site = foundation(h, incline, 0),
      f = frame(h);
    for (const [x, z, y] of site.piers)
      assert(Math.abs(y + site.base - incline(...f.world(x, z))) < 0.003);
    const {
      vertices: v,
      indices: t,
      panes,
      pitches,
      lamps,
      objects,
    } = buildHome(h, site);
    assert.equal(
      lamps.length,
      style === 1 ? 2 : style === 0 && h.w - 0.49 > 4.5 ? 1 : 0,
    );
    assert(
      lamps.every(
        ([x, y, z, a]) =>
          a > 0 &&
          Math.abs(x) < h.w / 2 &&
          z > 0 &&
          z < h.d / 2 + 0.1 &&
          y > 1.8 &&
          y < 2.1,
      ),
    );
    assert(pitches.length >= 1 && pitches.flat(2).every(Number.isFinite));
    const blanket = snowSheet(pitches);
    try {
      for (const attr of Object.values(blanket.attributes))
        assert(attr.array.every(Number.isFinite));
      assert(
        blanket.index.array.every((i) => i < blanket.attributes.position.count),
      );
      assert(blanket.attributes.winterLift.array.every((h) => h >= 0));
      for (const [a, b, , , rolls] of pitches) {
        if (!rolls) continue;
        const width = Math.hypot(...b.map((v, j) => v - a[j]));
        assert.equal(rolls, Math.round(width / 0.273));
      }
    } finally {
      blanket.dispose();
    }
    assert(v.every(Number.isFinite));
    assert.equal(panes.length > 0, style === 2);
    assert(panes.every(Number.isFinite) && panes.length % 36 === 0);
    for (const [x, z, w, d, y, low] of site.treads) {
      assert(
        y < 0 &&
          Number.isFinite(low) &&
          Math.abs(x) + w / 2 <= h.w / 2 + 0.001 &&
          z + d / 2 <= h.d / 2 + eave(h),
      );
      assert(low + site.base <= incline(...f.world(x, z)) + 0.003);
    }
    assert(t.every((vtx) => vtx < v.length / 13));
    assert(t.length % 3 === 0);
    let max = -Infinity,
      rad = 0;
    for (let j = 0; j < v.length; j += 13) {
      assert(Math.abs(Math.hypot(v[j + 3], v[j + 4], v[j + 5]) - 1) < 0.00001);
      max = Math.max(max, v[j + 1]);
      rad = Math.max(
        rad,
        Math.abs(v[j]) - h.w / 2,
        Math.abs(v[j + 2]) - h.d / 2,
      );
    }
    assert(max > dimensionsOf(h).peak - 0.1);
    assert(rad <= eave(h) + 0.002, "Sporge dal lotto " + style + " " + rad);
    triangles += t.length / 3;
    vv += v.length / 13;
    if (!i)
      assert.deepEqual(
        {
          vertices: v,
          indices: t,
          panes,
          pitches,
          lamps,
          ...(objects && { objects }),
        },
        buildHome(h, site),
      );
  }
}
// Full range of storeys and finishes, narrowest and widest plots, rock
// and piers. The beam origin must remain inside the ring of eight panes.
let maxTowerTriangles = 0;
const towerLots = [dimensions[3], [4, 4], [14, 14], [4, 14], [11.5, 6]];
for (const floors of [1, 2, 3, 4])
  for (const [finish, [w, d]] of towerLots.entries()) {
    const tower = home({
      style: 3,
      w,
      d,
      floors,
      variant: 1 + floors,
      finish,
    });
    const site = foundation(tower, () => (floors % 2 ? -1 : 2), 0);
    const mesh = buildHome(tower, site);
    const { vertices, panes, indices, lamps } = mesh;
    assert.equal(dimensionsOf(tower).peak, 4 * floors + 4);
    assert.deepEqual(lamps, [[0, 4 * floors + 1.4, 0, 1.08]]);
    assert.equal(panes.length, 8 * 36);
    assert(panes.every(Number.isFinite));
    for (let i = 0; i < panes.length; i += 6) {
      const [x, y, z, nx, ny, nz] = panes.subarray(i, i + 6);
      assert(nx * x + nz * z > 0.7 && Math.abs(ny) < 1e-6);
      assert(y > 4 * floors && y < 4 * floors + 2.3);
    }
    assert(vertices.every(Number.isFinite));
    assert(indices.every((i) => i < vertices.length / 13));
    let peak = 0,
      lights = 0,
      windows = 0;
    for (let i = 0; i < vertices.length; i += 13) {
      const [x, y, z, u, v, w] = vertices.subarray(i, i + 6);
      assert(Math.abs(Math.hypot(u, v, w) - 1) < 1e-5);
      assert(Math.abs(x) <= tower.w / 2 + eave(tower) + 0.002);
      assert(Math.abs(z) <= tower.d / 2 + eave(tower) + 0.002);
      peak = Math.max(peak, y);
      if (vertices[i + 11] === MAT.lamp) lights++;
      if (vertices[i + 11] === MAT.glass) windows++;
    }
    assert(lights > 0);
    assert.equal(windows, 4 * floors);
    assert.equal(peak, dimensionsOf(tower).peak);
    assert(indices.length / 3 < 11000);
    maxTowerTriangles = Math.max(maxTowerTriangles, indices.length / 3);
    if (w === 5.5) assert.deepEqual(buildHome(tower, site), mesh);
  }
console.log(
  "Faro · 20 lotti, campate vetrate, ottica e pennone",
  maxTowerTriangles,
);
const [first] = buildDistrict(
    [h],
    0,
    () => 2,
    () => {},
    {},
  ),
  [next] = buildDistrict(
    [h],
    0,
    () => 2,
    () => {},
    { [h.id]: first.key },
  );
assert(first.mesh && !next.mesh);
console.log("Architetture", { samples, triangles, vertices: vv });

// The upper water map is relative to the sea. The guide and the worker
// must make the same decision even for an oblique house on a raised pool.
{
  const hut = home({ w: 4, d: 4, x: -0.25, z: -5.5, angle: 75 });
  const sea = -0.3;
  const bed = (x, z) => 0.35 + (x + 0.25) * 0.054 + (z + 5.5) * 0.026;
  const stage = () => 2.091;
  const dry = foundation(hut, bed, sea);
  const wet = foundation(hut, bed, sea, stage);
  assert(!dry.piles && !dry.dock && dry.treads.length);
  assert(wet.piles && wet.dock && !wet.treads.length);
  assert.equal(wet.base, 2.72);
  assert.equal(estimate(hut, bed, sea, stage).base, wet.base);
  const f = frame(hut);
  assert.equal(wet.piers.length, 9);
  for (const [x, z, y] of wet.piers)
    assert(Math.abs(y + wet.base - bed(...f.world(x, z))) < 0.002);
  const [old] = buildDistrict([hut], sea, bed, () => {});
  const [raised] = buildDistrict(
    [hut],
    sea,
    bed,
    () => {},
    { [hut.id]: old.key },
    null,
    stage,
  );
  assert.equal(raised.y, wet.base);
  assert(raised.mesh && raised.key !== old.key);
  // Ignore a support vertex at or less than 1 mm above its dry bank.
  const apron = (x, z) => bed(x, z) - sea + 0.0009;
  assert.deepEqual(foundation(hut, bed, sea, apron), dry);
  const landwardDoor = (x, z) => (f.local(x, z)[1] > f.b ? 0 : stage());
  assert.equal(foundation(hut, bed, sea, landwardDoor).dock, false);
  const wetStep = (x, z) => (f.local(x, z)[1] > f.b + 0.1 ? stage() : 0);
  assert(foundation(hut, bed, sea, wetStep).dock);
  // A single wet node inside the plot but away from its centre must
  // raise the floor even when all corners and the entrance are dry.
  const patch = meshHeight((i) => (i === 66 * 161 + 82 ? 2.091 : 0));
  assert.equal(patch(hut.x, hut.z), 0);
  assert.equal(estimate(hut, bed, sea, patch).base, wet.base);
  console.log(
    "Casa in quota · base, pali, accesso, anello asciutto e nuova mesh OK",
  );
}

// The rolled and hollow parts must meet in height. Increasing roof
// depth changes the number of courses, not the topology of the shell.
for (const u of [0, 0.28]) {
  assert(Math.abs(profile(u, true)[0] - profile(u || 1, false)[0]) < 1e-8);
}
assert(profile(0.64, false)[0] < profile(0.14, true)[0] - 0.074);
for (const width of [3.6, 6.11, 9.23, 14.4]) {
  let size = 0;
  for (const run of [1.097, 3.8, 7.3]) {
    const j = joinery(218);
    const n = tileSheet(j, width, run, 0, 0.2, run * 0.45, 0x444344);
    assert(width / n > 0.23 && width / n < 0.312);
    const { vertices: v, indices: t } = j.finish();
    assert(v.every(Number.isFinite));
    size ||= t.length;
    assert.equal(size, t.length);
    let touches = 0;
    for (let i = 0; i < v.length; i += 13) {
      if (v[i + 11] !== MAT.slate) continue;
      assert(Math.abs(Math.hypot(v[i + 3], v[i + 4], v[i + 5]) - 1) < 1e-5);
      assert(v[i + 4] > 0 && v[i + 5] > 0);
      if (v[i + 10] === 0) touches++;
    }
    assert(touches >= 12 * n);
  }
}
console.log(
  "Tegole · quote, orientamento, tre pendenze su quattro luci e costo geometrico.",
);

// Towers of the three families on the smallest, a square and the longest lot,
// from eight floors to seventy: closed at the declared height, inside the lot,
// cheap enough for a whole street of them.
{
  let most = 0;
  for (const [w, d] of [
    [10, 10],
    [20, 20],
    [40, 16],
  ])
    for (const floors of [8, 13, 29, 70])
      for (const variant of [3, 4, 5]) {
        const h = home({
          style: 5,
          w,
          d,
          floors,
          variant,
          finish: variant - 1,
        });
        const site = foundation(h, () => 2, 0),
          { vertices: v, indices } = buildHome(h, site);
        let top = 0,
          out = 0;
        for (let i = 0; i < v.length; i += 13) {
          assert(Number.isFinite(v[i] + v[i + 1] + v[i + 2]));
          top = Math.max(top, v[i + 1]);
          out = Math.max(
            out,
            Math.abs(v[i]) - w / 2,
            Math.abs(v[i + 2]) - d / 2,
          );
        }
        assert(Math.abs(top - dimensionsOf(h).peak) < 0.01);
        assert(out <= eave(h));
        most = Math.max(most, indices.length / 3);
      }
  assert(most < 30000, "torre troppo pesante " + most);
  const low = home({ style: 5, w: 4, d: 99, floors: 1 });
  assert.deepEqual([low.w, low.d, low.floors], [10, 40, 8]);
  assert.equal(home({ style: 4, w: 40, d: 40, floors: 70 }).floors, 10);
}
