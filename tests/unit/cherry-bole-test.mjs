// The bole of a cherry is one skin, wide at the foot, without holes or thorns.
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { bole } from "../../src/plants/cherry-bole.mjs";
import { treeGeometry } from "../../src/plants/tree.mjs";
import { formsPerSpecies } from "../../src/plants/arboretum.mjs";

let seed = 7;
const draw = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const nodes = [-0.07, 0, 0.07, 0.14, 0.3, 0.5, 0.71].map(
  (y, i) => new Vector3(0.004 * i * i, y, 0.003 * i),
);
const wood = bole(nodes, 0.041, 0.004, [[0.3, 1, 0.026]], draw);
const { skin, sides, rings } = wood;
assert.equal(skin.length, (sides + 1) * (rings + 1));
const girth = (ring) => {
  let l = 0;
  for (let k = 0; k < sides; k++)
    l += skin[ring * (sides + 1) + k].p.distanceTo(
      skin[ring * (sides + 1) + k + 1].p,
    );
  return l / (2 * Math.PI);
};
const level = (y) =>
  Array.from({ length: rings }, (_, i) => i).find(
    (i) => skin[i * (sides + 1)].y >= y,
  );
const foot = girth(level(0)),
  breast = girth(level(0.18));
assert.ok(foot > breast * 1.45 && foot < breast * 3.5, `${foot} over ${breast}`);
assert.ok(breast > 0.026 && breast < 0.05, `girth ${breast}`);
for (const { p, n, hollow } of skin) {
  assert.ok(Number.isFinite(p.x + p.y + p.z + n.x + n.y + n.z));
  assert.ok(Math.abs(n.length() - 1) < 1e-6 && hollow >= 0 && hollow <= 1);
}
// The first and the last side of every ring are the same place.
for (let i = 0; i <= rings; i++) {
  const a = skin[i * (sides + 1)],
    b = skin[i * (sides + 1) + sides];
  assert.ok(a.p.distanceTo(b.p) < 1e-9 && a.n.distanceTo(b.n) < 1e-9);
}
for (let form = 3 * formsPerSpecies; form < 4 * formsPerSpecies; form++) {
  const g = treeGeometry(form),
    again = treeGeometry(form);
  assert.deepEqual(
    g.attributes.position.array,
    again.attributes.position.array,
  );
  assert.equal(g.userData.shoots.length / 16, 715, "the crown is the old one");
}
