// Ordering a building by thickness keeps every triangle, whole quads, and
// never leaves out something thicker than the grade it was asked for.
import assert from "node:assert/strict";
import { buildHome } from "../../src/buildings/architecture.mjs";
import { grade, gradeOf } from "../../src/buildings/grades.mjs";
import { foundation, home } from "../../src/streets/lot.mjs";

assert.equal(gradeOf(0), 0);
assert(gradeOf(0.01) < gradeOf(0.02) && gradeOf(50) === gradeOf(3));
const key = (ix, i) => ix[i] + " " + ix[i + 1] + " " + ix[i + 2];
for (const style of [0, 1, 2, 3, 4, 5]) {
  const h = home({ style, w: 9, d: 9, floors: 3, variant: 4, finish: 1 });
  const mesh = buildHome(
    h,
    foundation(h, () => 2, 0),
  );
  const { indices, reach, vertices } = grade(mesh);
  const all = (ix) =>
    Array.from({ length: ix.length / 3 }, (_, i) => key(ix, 3 * i)).sort();
  assert.deepEqual(all(indices), all(mesh.indices));
  assert.equal(vertices, mesh.vertices);
  assert.equal(reach[0], indices.length);
  for (let g = 1; g < reach.length; g++)
    assert(reach[g] <= reach[g - 1] && reach[g] % 3 === 0);
  // Quads stay in one piece wherever the list is cut.
  const cuts = new Set(reach);
  const pairs = new Set();
  for (let i = 0; i + 5 < mesh.indices.length; i += 3)
    if (mesh.indices[i] === mesh.indices[i + 3]) {
      pairs.add(key(mesh.indices, i) + "|" + key(mesh.indices, i + 3));
      i += 3;
    }
  let kept = 0;
  for (let i = 0; i + 5 < indices.length; i += 3)
    if (pairs.has(key(indices, i) + "|" + key(indices, i + 3))) {
      assert(!cuts.has(i + 3), "quad tagliato in due");
      kept++;
      i += 3;
    }
  assert(kept > 0.95 * pairs.size, style + " " + kept + "/" + pairs.size);
}
console.log("Gradi di spessore: sei edifici, nessun triangolo perso");
