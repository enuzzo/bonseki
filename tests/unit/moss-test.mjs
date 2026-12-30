import * as T from "three";
import assert from "node:assert/strict";
import { tips, minimum, limit, selectTufts } from "../../src/plants/moss.mjs";
import { pebble } from "../../src/reef/reef.mjs";
const v = new T.Vector3(),
  p = new T.Vector3(),
  inside = new T.Vector3();
for (const seed of [1, 2, 3]) {
  const body = pebble(seed),
    leaves = tips(seed),
    copy = tips(seed);
  const surface = body.attributes.position;
  const triangles = [];
  for (let i = 0; i < surface.count; i += 3)
    triangles.push(
      new T.Triangle().setFromAttributeAndIndices(surface, i, i + 1, i + 2),
    );
  for (const [key, a] of Object.entries(leaves.attributes)) {
    assert.equal(a.count, leaves.attributes.position.count);
    assert(a.array.every(Number.isFinite));
    assert.deepEqual(a.array, copy.attributes[key].array);
  }
  const { origin, position, normal } = leaves.attributes;
  assert.equal(position.count % 9, 0);
  assert(position.count / 3 > 1800 && position.count / 3 < 3000);
  for (let i = 0; i < position.count; i++) {
    if (i % 9 === 0) {
      inside.fromBufferAttribute(origin, i);
      v.copy(inside).multiplyScalar(1 / 0.982);
      assert(
        triangles.some(
          (t) => t.closestPointToPoint(v, p).distanceToSquared(v) < 1e-12,
        ),
      );
    }
    assert(inside.equals(p.fromBufferAttribute(origin, i)));
    assert(Math.abs(p.fromBufferAttribute(normal, i).lengthSq() - 1) < 1e-6);
    assert(p.fromBufferAttribute(position, i).length() < 0.86);
    if (i % 3 === 2) assert(p.distanceTo(inside) > 0.012);
  }
  console.log(
    "Muschio",
    seed,
    "·",
    position.count / 9,
    "germogli su",
    triangles.length,
    "facce, tre foglioline per radice.",
  );
  body.dispose();
  leaves.dispose();
  copy.dispose();
}
const camera = new T.PerspectiveCamera(60, 1, 0.1, 100);
camera.updateMatrixWorld();
const view = camera.matrixWorldInverse;
const frustum = new T.Frustum().setFromProjectionMatrix(
  camera.projectionMatrix,
);
const site = (width, z = -10, x = 0) => ({
  width,
  bound: new T.Sphere(new T.Vector3(x, 0, z), width * 0.86),
});
const near = site(1),
  far = site(1, -80),
  behind = site(1, 10),
  side = site(1, -10, 12),
  edge = site(2, -10, 5.67),
  outside = site(2, -10, 5.98);
const chosen = [];
const accept = (sites, k = 800) => {
  const screen = new T.Vector2(1, 1).multiplyScalar(
    (2 * k) / camera.projectionMatrix.elements[5],
  );
  return selectTufts(sites, chosen, view, frustum, k, screen);
};
assert.equal(accept([near, far, behind, side, edge]), minimum);
assert.deepEqual(chosen, [near, edge]);
assert(near.growth > 0 && near.growth < 1);
assert.equal(accept([outside, edge], 600), minimum);
assert.deepEqual(chosen, [edge]);
assert(edge.growth > 0 && edge.growth < 0.15);
assert.equal(accept([near], 10 * minimum), minimum);
assert.equal(chosen.length, 0);
assert.equal(accept([near], 10 * minimum + 1), minimum);
assert(near.growth < 0.0001);
assert.deepEqual(chosen, [near]);
accept([near], 1000);
assert.equal(near.growth, 1);
const crowded = Array.from({ length: 36 }, (_, i) => site(1 + i / 36));
const cut = accept(crowded);
assert.equal(chosen.length, limit);
assert.equal(limit * 3, 48);
assert.equal(chosen[0], crowded.at(-1));
assert.equal(cut, crowded.at(-limit - 1).score);
assert(chosen.every((s) => s.score > cut));
const original = chosen.slice();
assert.equal(accept(crowded.reverse()), cut);
assert.deepEqual(chosen, original);
assert.equal(accept([]), minimum);
assert.deepEqual(chosen, []);
console.log(
  "Muschio · orlo del campo, soglia a 60 pixel, distanza, esclusione dietro la camera e limite di 48 cuscini.",
);
