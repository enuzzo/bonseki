import { Raycaster, Mesh, PlaneGeometry, Vector3 } from "three";
import { strict as assert } from "node:assert";
import { hitGround, meshHeight } from "../../src/render/ground-ray.mjs";
import { hashCell } from "../../src/land/landform.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
const bed = new Mesh(new PlaneGeometry(64, 64, 160, 160).rotateX(-Math.PI / 2));
const pos = bed.geometry.attributes.position,
  read = (i) => pos.getY(i),
  at = meshHeight(read);
const raycast = new Raycaster();
let hit = 0,
  miss = 0,
  error = 0,
  ms = 0;
for (const landform of [0, 1, 2, 4]) {
  const s = {
    type: 4,
    bed: 4,
    depth: 8,
    seed: 3,
    landform,
    relief: 12,
    islands: 2,
  };
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, elevation(s, pos.getX(i), pos.getZ(i)));
  bed.geometry.computeBoundingSphere();
  for (let i = 0; i < 163; i++) {
    const rand = (n) => hashCell(i, n, 717) / 4294967296;
    const o = new Vector3(
      (rand(1) - 0.5) * 138,
      5 + rand(2) * 70,
      (rand(3) - 0.5) * 138,
    );
    if (i % 11 === 0) o.z = 0;
    const target = new Vector3(
      (rand(4) - 0.5) * 78,
      rand(6) * 7 - 3,
      (rand(5) - 0.5) * 80,
    );
    if (i % 5 === 0) target.x = o.x;
    if (i % 7 === 0 || i % 11 === 0) target.z = o.z;
    raycast.set(o, target.sub(o).normalize());
    const hits = raycast.intersectObject(bed);
    const start = performance.now(),
      t = hitGround(raycast.ray, read);
    ms += performance.now() - start;
    if (!hits.length) {
      assert.equal(t, null);
      miss++;
      continue;
    }
    hit++;
    assert.notEqual(t, null);
    const p = raycast.ray.at(t, new Vector3());
    assert(Math.abs(p.y - at(p.x, p.z)) < 1e-5);
    error = Math.max(error, Math.abs(hits[0].distance - t));
  }
}
assert(hit > 300 && miss > 80 && error < 0.00015);
console.log("Mira", { hit, miss, error, ms });
