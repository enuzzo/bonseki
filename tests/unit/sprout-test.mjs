import { strict as assert } from "node:assert";
import { Vector3, Matrix4 } from "three";
import { treeGeometry } from "../../src/plants/tree.mjs";
import { treeForms, formsPerSpecies } from "../../src/plants/arboretum.mjs";
import {
  branchBounds,
  twigShape,
  shootsOf,
  speciesOf,
  sampleTwigs,
} from "../../src/plants/sprout.mjs";

// Exercise the transport independently of WebGL. In particular a bad
// stride can put one tree's last bunch on another crown after a rotation.
const x = new Vector3(),
  y = new Vector3(),
  z = new Vector3(),
  q = new Vector3(),
  m = new Matrix4();
const tris = [],
  catalogue = new Map();
let shoots = 0,
  bounds = 0,
  checked = 0;
for (let form = 0; form < treeForms; form++) {
  const kind = speciesOf(form);
  const tree = treeGeometry(form);
  const a = tree.userData.shoots;
  assert.deepEqual(treeGeometry(form).userData.shoots, a);
  const pack = branchBounds(tree, form);
  const n = shootsOf(tree);
  assert(n <= 768 && n > 390);
  assert.equal(n, tree.userData.buds.length);
  assert.equal(pack.width * pack.bounds.length, n);
  shoots += n;
  bounds += pack.bounds.length;
  const test = sampleTwigs(tree, form);
  for (let i = 0; i < n; i++) {
    const k = i * 16;
    x.fromArray(a, k + 8);
    z.fromArray(a, k + 4).normalize();
    y.crossVectors(z, x);
    assert(Math.abs(x.length() - 1) < 1e-5 && Math.abs(y.length() - 1) < 1e-5);
    assert(Math.abs(z.dot(x)) < 1e-5);
    assert(a[k + 3] >= 0 && a[k + 3] < 1 && a[k + 11] > 0);
    assert.equal(a[k + 15], kind);
    const p = tree.userData.buds[i];
    for (let c = 0; c < 3; c++)
      assert(Math.abs(p[c] - a[k + c] - a[k + 4 + c]) < 1e-5);
    assert(Math.abs(p[3] - a[k + 3]) < 1e-6);
    m.makeBasis(x, y, z);
    for (let l = 0; l <= (kind === 4 ? 4 : 3); l++) {
      const key = kind * 5 + l;
      if (!catalogue.has(key)) catalogue.set(key, twigShape(kind, l));
      const g = catalogue.get(key),
        v = g.attributes;
      const sphere = pack.bounds[Math.floor(i / pack.width)];
      const segments = l === 1 ? 1 : l >= 3 ? 4 : 2;
      for (let j = 0; j < v.bud.count; j += l === 0 ? 1 : 13) {
        const b = v.bud.getX(j),
          t = b < 0 ? -1 - b : b;
        const segment = Math.min(segments - 1, Math.floor(t * segments));
        const u = segment / segments,
          w = (segment + 1) / segments;
        const arch =
          4 *
          ((1 - (t - u) * segments) * u * (1 - u) +
            (t - u) * segments * w * (1 - w));
        q.fromBufferAttribute(v.position, j)
          .applyMatrix4(m)
          .multiplyScalar(a[k + 11]);
        q.addScaledVector(x, (a[k + 3] - 0.5) * a[k + 11] * 0.18 * arch);
        q.x += a[k] + t * a[k + 4];
        q.y += a[k + 1] + t * a[k + 5] + a[k + 7] * arch;
        q.z += a[k + 2] + t * a[k + 6];
        assert(sphere.containsPoint(q));
        if (!l) {
          const index = i * v.bud.count + j;
          assert(Math.abs(q.x - test.attributes.position.getX(index)) < 1e-5);
          assert(Math.abs(q.y - test.attributes.position.getY(index)) < 1e-5);
          assert(Math.abs(q.z - test.attributes.position.getZ(index)) < 1e-5);
        }
        checked++;
      }
    }
  }
  test.dispose();
  tree.dispose();
}
for (let kind = 1; kind <= treeForms / formsPerSpecies; kind++)
  for (const summer of kind === 4 ? [true, false] : [false]) {
    const row = [];
    for (let l = 0; l <= (kind === 4 && !summer ? 4 : 3); l++) {
      const g = twigShape(kind, l, summer),
        v = g.attributes;
      row.push(g.index.count / 3);
      for (const a of Object.values(v)) {
        assert(a.array.every(Number.isFinite));
        assert.equal(a.count, v.position.count);
      }
      assert(g.index.array.every((j) => j < v.position.count));
      assert(v.uv.array.every((v) => v >= 0 && v <= 1));
      assert.equal(g.userData.woodEnd === 0, l === 0);
      for (let i = 0; i < g.index.count; i++) {
        const j = g.index.getX(i);
        assert.equal(v.order.getX(j) < 0, i < g.userData.woodEnd);
        assert(
          Math.abs(x.fromBufferAttribute(v.normal, j).length() - 1) < 1e-5,
        );
      }
      // A photograph along any of the three axes must retain the spread.
      g.computeBoundingBox();
      const span = g.boundingBox.getSize(q);
      assert(Math.min(span.x, span.y) > 0.075);
      if (kind === 4 && !summer && l === 3) {
        const sockets = [...v.bud.array].filter(
          (b, j) => b >= 0 && Math.abs(((v.uv.getY(j) * 4) % 1) - 0.5) < 1e-4,
        );
        assert(sockets.length >= 20);
        assert(row.at(-1) * 715 < 310000);
      }
      if (l === 4) {
        const cell = (i) =>
          Math.floor(v.uv.getX(i) * 4) + 4 * Math.floor((1 - v.uv.getY(i)) * 4);
        const tally = new Uint32Array(16);
        for (let i = 0; i < g.index.count; i += 3)
          tally[cell(g.index.getX(i))]++;
        assert.equal(tally[13], 23 * 5 * 5);
        assert.equal(tally[14], 23 * 9);
        assert(row.at(-1) < 1000);
      }
      g.dispose();
    }
    for (let l = 1; l < row.length; l++) assert(row[l] > row[l - 1]);
    tris.push(row);
  }
assert.equal(shootsOf(treeGeometry(10)), 715);
console.log(
  "Chiome · strutture, getti, gruppi, vertici campionati",
  treeForms,
  shoots,
  bounds,
  checked,
  tris,
);
