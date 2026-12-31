// The house over the sea: whole, on its shelf, with somebody at home and the
// pool out over the drop.
import assert from "node:assert/strict";
import { buildHome } from "../../src/buildings/architecture.mjs";
import { unpacked } from "../../src/buildings/rooms.mjs";
import { MAT } from "../../src/buildings/joinery.mjs";
import { home, foundation, lots } from "../../src/streets/lot.mjs";
import { basin, masses, reach } from "../../src/buildings/coast-house.mjs";
import { ROOMS, USES } from "../../src/buildings/rooms.mjs";
import { dimensionsOf } from "../../src/streets/stature.mjs";

// A shelf two metres above the sea, a hill behind it and a drop in front.
const shelf = (x, z) => (z < -4 ? 12 - (z + 4) : z > 8 ? 12 - 2 * (z - 8) : 12);
for (const [w, d] of [
  [11, 14],
  [12, 14],
  [9, 9],
  [14, 9],
  [9, 14],
])
  for (let variant = 1; variant < 4; variant++) {
    const h = home({ id: 1, x: 0, z: 0, style: 6, w, d, angle: 0, variant });
    assert.equal(h.floors, 3);
    assert(h.w >= lots(6)[0] && h.w <= lots(6)[1]);
    const site = foundation(h, shelf, 0);
    // It stands on the shelf: the hill behind does not lift it, nothing floats.
    assert(site.base > 12.5 && site.base < 13.5, `floor at ${site.base}`);
    assert(!site.piles && !site.treads.length);
    const mesh = buildHome(h, site),
      v = mesh.vertices;
    assert(v.every(Number.isFinite) && mesh.panes.every(Number.isFinite));
    assert(mesh.indices.every((i) => i < v.length / 13));
    let wet = 0;
    let low = Infinity,
      high = -Infinity,
      panes = 0;
    for (let i = 0; i < v.length; i += 13) {
      low = Math.min(low, v[i + 1]);
      high = Math.max(high, v[i + 1]);
      // Nothing stands in the water, and nothing hides it from above but a slab.
      if (
        v[i] > basin.x0 + 0.01 &&
        v[i] < basin.x1 - 0.01 &&
        v[i + 2] > basin.z0 + 0.01 &&
        v[i + 2] < basin.z1 - 0.01 &&
        v[i + 1] > basin.y - basin.deep + 0.01 &&
        v[i + 1] < 2
      )
        wet++;
      if (v[i + 11] !== MAT.glass) continue;
      panes++;
      // Nobody draws a curtain on the ocean.
      const { seed, wide } = unpacked(v[i + 8], v[i + 12]);
      assert(seed > 0.26 && seed < 0.84 && wide > 0.3);
    }
    assert(panes > 100, `${panes} corners of glass`);
    assert.equal(wet, 0, "the basin is clear");
    assert(low + site.base < 12, "the footing reaches the rock");
    assert(high < dimensionsOf(h).peak + 0.2, `chimney at ${high}`);
    assert(mesh.indices.length / 3 < 30000);
  }
assert(reach[0] < basin.x0 && reach[1] >= basin.x1 && reach[3] > basin.z1);
for (const [a, b, c, d, e, f] of masses) assert(a < b && c < d && e < f);
assert(
  USES.villa.length > 3 && USES.villa.every((i) => i >= 0 && i < ROOMS.length),
);
console.log("Casa sulla costa: base, vetri, vasca e camino al loro posto");
