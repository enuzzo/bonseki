import assert from "node:assert/strict";
import { Matrix4, Ray, Vector3 } from "three";
import { reef } from "../../src/reef/reef.mjs";
import { reefSlots, ledgeSlot, formReef } from "../../src/reef/reef-sites.mjs";
import { reefSkin, skinSide } from "../../src/reef/reef-skin.mjs";
import { populate } from "../../src/land/populate.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";
import { surveyForms } from "../support/sondaglio.mjs";
import { shoalTops } from "../../src/water/soundings.mjs";

// A gap in a strip leaves two triangles touching the same directed edge.
// Check the open rims separately from the winding of the internal edges.
let triangles = 0;
for (const [kind, seed] of [2, 3, 1, 4, 5].entries()) {
  const g = reef(kind, seed);
  const a = g.attributes,
    p = a.position;
  const v = (i) => new Vector3().fromBufferAttribute(p, i);
  const edges = new Set(),
    t = g.index.array;
  for (let i = 0; i < t.length; i += 3) {
    const [x, y, z] = t.subarray(i, i + 3);
    const area = v(y)
      .sub(v(x))
      .cross(v(z).sub(v(x)))
      .length();
    assert(area > 1e-8, "area " + kind);
    for (const [a, b] of [
      [x, y],
      [y, z],
      [z, x],
    ]) {
      const edge = a * p.count + b;
      assert(!edges.has(edge), "diagonale ripetuta " + kind + " " + edge);
      edges.add(edge);
    }
    triangles++;
  }
  // The smallest features share an indexed geometry with the colony.
  // Keep the four individual families below 1,800 triangles apiece.
  assert(t.length / 3 <= [1799, 1799, 850, 1250, 326][kind]);
  if (kind === 2) {
    // One closed sphere topology. No separate patches on the saddles.
    for (const edge of edges) {
      const reverse = (edge % p.count) * p.count + Math.floor(edge / p.count);
      assert(edges.has(reverse), "bordo aperto sulla cupola");
    }
    assert.equal(p.count - edges.size / 2 + t.length / 3, 2);
  }
  assert.equal(p.count, a.corallite.count);
  for (const attr of Object.values(a))
    assert(attr.array.every(Number.isFinite));
  for (let j = 0; j < p.count; j++)
    assert(
      Math.abs(new Vector3().fromBufferAttribute(a.normal, j).length() - 1) <
        1e-5,
    );
  assert.deepEqual(p.array, reef(kind, seed).attributes.position.array);
  g.dispose();
}
assert(triangles <= 6000);
const pixels = reefSkin();
assert.equal(pixels.length, 4 * skinSide ** 2);
assert.deepEqual(pixels, reefSkin());
assert.notDeepEqual(pixels, reefSkin(8422));
let ridge = 0,
  switches = 0,
  mouths = 0,
  teeth = 0,
  valley = 0,
  crest = 0;
for (let i = 0; i < pixels.length; i += 4) {
  ridge += Number(pixels[i] > 127);
  switches += Number(pixels[i] > 127 !== pixels[(i + 4) % pixels.length] > 127);
  mouths += Number(pixels[i + 2] < 81);
  teeth += Number(pixels[i + 2] > 186);
  if (pixels[i] > 127) crest += pixels[i + 3];
  else valley += pixels[i + 3];
}
assert(Math.abs(ridge / skinSide ** 2 - 0.5) < 0.055);
assert(switches > skinSide * 10 && switches < skinSide * 30);
assert(mouths > skinSide ** 2 * 0.01 && teeth > skinSide ** 2 * 0.03);
assert(
  valley / (skinSide ** 2 - ridge) > crest / ridge + 95,
  "le valli hanno ombre più profonde delle creste",
);
// All four families must intersect the limestone without breaking the
// mean water plane. Old explicit choices 1..3 retain their meaning.
const flat = {
  ...initial,
  seed: 4981,
  bed: 0,
  type: 0,
  depth: 4,
  level: 0,
  density: 88,
  islands: 0,
  growth: 0,
  boatMode: 0,
};
const grid = new Float32Array(161 * 161).fill(-1.48);
const { extents, solids } = surveyForms(flat);
// Check the actual support mesh, including the smallest growth setting.
// A bounding box can reach into the ledge where the rock itself does not.
const rock = solids[ledgeSlot];
const down = new Ray(new Vector3(), new Vector3(0, -1, 0));
function anchored(slot, crown, ledge) {
  const { points } = solids[slot];
  const local = ledge.invert().multiply(crown);
  const point = new Vector3(),
    hit = new Vector3();
  const corner = (i) =>
    new Vector3().fromArray(rock.points, 3 * rock.indices[i]);
  for (let k = 0; k < points.length; k += 3) {
    if (points[k + 1] > 0) continue;
    point.fromArray(points, k).applyMatrix4(local);
    down.origin.set(point.x, 1, point.z);
    for (let i = 0; i < rock.indices.length; i += 3) {
      if (
        down.intersectTriangle(
          corner(i),
          corner(i + 1),
          corner(i + 2),
          false,
          hit,
        ) &&
        hit.y > point.y + 0.001
      )
        return true;
    }
  }
  return false;
}
for (const colony of [1, 35, 100]) {
  for (let reef = 1; reef <= 4; reef++) {
    const { packets } = populate({
      s: { ...flat, reef, colony },
      extents,
      grid,
    });
    const slot = reefSlots[reef - 1];
    for (let i = 0; i < packets[slot].matrices.length; i += 16)
      assert(
        anchored(
          slot,
          new Matrix4().fromArray(packets[slot].matrices, i),
          new Matrix4().fromArray(packets[ledgeSlot].matrices, i),
        ),
        "innesto sospeso",
      );
  }
}
const run = (reef, colony) =>
  populate({ s: { ...flat, reef, colony }, extents, grid }).packets;
const original = run(0, 0);
const foundation = original[ledgeSlot];
assert(foundation.colors.length > 3 * 60);
for (const i of reefSlots) assert(!original[i]);
const base = shoalTops(original, solids);
const amounts = [];
for (let reef = 0; reef <= 4; reef++) {
  const full = run(reef, 100);
  assert.deepEqual(full[ledgeSlot], foundation);
  const tally = reefSlots.map((i) => full[i]?.matrices.length / 16 || 0);
  assert.equal(
    tally.reduce((a, b) => a + b),
    foundation.matrices.length / 16,
  );
  if (reef) assert(tally[reef - 1] === foundation.matrices.length / 16);
  else assert(tally.every((n) => n > 0));
  const tops = shoalTops(full, solids);
  assert(tops.some((h, i) => h > base[i] + 0.13));
  assert(tops.every((h, i) => h >= base[i] && h < -0.13));
  amounts.push(tally);
}
assert.deepEqual(original, run(4, 0));
assert(
  !runWithNoReef().some((p, i) => p && [...reefSlots, ledgeSlot].includes(i)),
);
function runWithNoReef() {
  return populate({ s: { ...flat, density: 0 }, grid, extents }).packets;
}
for (const depth of [1.451, 1.58, 2, 2.4, 2.8, 3.8, 4, 5, 11]) {
  for (const reef of [1, 2, 3, 4]) {
    for (let i = 1; i < 40; i++) {
      const width = Math.min(depth * 0.62, 0.81 + (i / 40) * 1.35);
      const add = (id, c, x, y, z, w, h, d, az, bend = 0) => {
        const bounds = extents[id];
        if (!reefSlots.includes(id)) return;
        const top =
          y +
          Math.cos(bend) * h * bounds[4] +
          Math.sin(bend) * w * (bend >= 0 ? bounds[3] : bounds[0]);
        assert(top < -0.108, "distanza dal pelo " + top);
        assert(
          y + h * bounds[1] < -depth + 0.68 * 0.463 * width,
          "colonia sospesa",
        );
      };
      formReef(
        add,
        { ...flat, reef, colony: 100 },
        () => 0.57,
        i,
        0,
        -depth,
        0,
        width,
        depth,
        Math.imul(i, 1549527) >>> 0,
        () => -depth,
      );
    }
  }
}
assert.equal(readState({ seed: 1, type: 0, reef: 4, colony: 9 }).colony, 9);
assert.equal(readState({ seed: 1, type: 0, reef: 3 }).reef, 3);
assert.throws(() => readState({ seed: 1, type: 0, reef: 5 }));
assert.throws(() => readState({ seed: 1, type: 0, colony: 101 }));
console.log(
  "Barriera ·",
  triangles,
  "triangoli nel catalogo, miscela",
  amounts[0],
  "0/100, quattro forme, creste e distanze OK",
);
