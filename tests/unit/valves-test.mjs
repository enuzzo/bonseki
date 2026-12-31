import assert from "node:assert/strict";
import { findPlace } from "../../src/places/places.mjs";
import {
  populate,
  populationBuffers,
  gridSampler,
} from "../../src/land/populate.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { surveyForms } from "../support/sondaglio.mjs";
import { shellBeds } from "../../src/reef/strand-shells.mjs";
import { valveShape } from "../../src/reef/valve-shape.mjs";
import { stride } from "../../src/plants/riparian.mjs";
const { floor, min, max, cos, sin, hypot } = Math;
const fract = (v) => v - floor(v);
const c = findPlace("corallo").state;
const kinds = ["fans", "tellins"];

// On each growing surface the triangles must cover the footprint once,
// including beside the hinge. Exclude the solid lip and the captured grit.
function geometry(kind, coarse) {
  const g = valveShape(kind, coarse);
  const { position: p, growth: q, normal } = g.attributes;
  for (const a of [p, q, normal]) assert(a.array.every(Number.isFinite));
  for (let k = 0; k < g.index.count; k += 3) {
    const [a, b, d] = g.index.array.subarray(k, k + 3);
    const v = p.getY(b) - p.getY(a),
      w = p.getY(d) - p.getY(a);
    const s = p.getZ(b) - p.getZ(a),
      t = p.getZ(d) - p.getZ(a);
    const m = p.getX(b) - p.getX(a),
      n = p.getX(d) - p.getX(a);
    const facing = s * n - m * t;
    assert(
      hypot(facing, v * t - s * w, m * w - n * v) > 1e-10,
      "Triangolo nullo",
    );
    if (Math.abs(q.getZ(a)) === 1)
      assert(facing * q.getZ(a) > 0, "Ripiegamento alla cerniera");
  }
  return g;
}
const detailed = kinds.map((k) => geometry(k, false));
for (const [i, name] of kinds.entries()) {
  const coarse = geometry(name, true);
  assert(coarse.index.count < detailed[i].index.count * 0.27);
}

// Verify the final positions independently from the placement estimator.
// A concave shell touches the sand on its outer face only. The lip of a
// convex one may be partly under the sand, as in the actual tide line.
let count = 0,
  inverted = 0;
function contacts(packet, at) {
  for (const [j, key] of kinds.entries()) {
    const m = packet.bank[key].sites;
    assert(m.every(Number.isFinite));
    const { position: a, growth: q } = detailed[j].attributes;
    for (let i = 0; i < m.length; i += stride) {
      const [x, y, z, phi, w, u, v, r] = m.subarray(i, i + stride);
      const side = Math.sign(r),
        s = sin(phi),
        b = cos(phi);
      const bias = fract(x * 0.839 + z * 2.073);
      const aspect = 0.9 + 0.19 * fract(bias * 3.1),
        inflation = 0.91 + 0.19 * bias;
      let gap = Infinity,
        top = Infinity,
        visible = 0,
        all = 0;
      for (let k = 0; k < a.count; k++) {
        if (q.getZ(k) < -1.5) continue;
        const d = a.getZ(k) * aspect,
          ax = a.getX(k) * side;
        const h =
          inflation * (a.getY(k) * side + (side < 0 ? (j ? 0.178 : 0.217) : 0));
        const X = w * (ax * b - d * s),
          Z = w * (s * ax + b * d);
        const above = (y + u * X + v * Z + w * h - at(x + X, z + Z)) / w;
        gap = min(gap, above);
        if (q.getZ(k) * side > 0) {
          all++;
          if (above > 0) visible++;
          top = min(top, above);
        }
      }
      assert(gap < 0 && gap > -0.14, "Appoggio sul terreno");
      assert(visible > 0.7 * all, "Valva sepolta");
      if (side < 0) {
        assert(top > 0, "Sabbia attraverso la superficie interna");
        inverted++;
      }
      count++;
    }
  }
}
for (let seed = 1; seed <= 32; seed++) {
  const s = { ...c, seed };
  const grid = Float32Array.from({ length: 161 ** 2 }, (_, i) =>
    elevation(s, (i % 161) * 0.4 - 32, floor(i / 161) * 0.4 - 32),
  );
  const packet = populate({ s, grid, extents: surveyForms(s).extents });
  contacts(packet, gridSampler(grid));
  const transfer = populationBuffers(packet);
  for (let key of kinds)
    for (let arr of ["bounds", "sites"])
      assert.equal(
        transfer.filter((b) => packet.bank[key][arr].buffer === b).length,
        1,
      );
}
assert(count > 1000 && inverted > 100);
const gravel = { sites: new Float32Array() };
const bed = new Float32Array(161 ** 2);
const at = gridSampler(bed);
function beach(extra = {}) {
  const out = [];
  const receive = {
    put(x, y, z, ...args) {
      assert(x > 0 && z > 0, "Strada o radura ignorata");
      out.push([x, y, z, ...args]);
    },
  };
  shellBeds(
    { ...c, ...extra },
    bed,
    at,
    (x) => x <= 0,
    [],
    gravel,
    (_, z, r) => z <= r,
    receive,
    receive,
  );
  return out;
}
bed.fill(0.31);
const spring = beach();
assert(spring.length > 100);
assert.deepEqual(beach({ level: c.level + 0.8 }), spring);
assert.deepEqual(beach({ roots: 0, turf: 0 }), spring);
assert.notDeepEqual(beach({ seed: c.seed + 1 }), spring);
assert.equal(beach({ density: 0 }).length, 0);
assert.equal(beach({ bed: 4 }).length, 0);
bed.fill(2);
assert.equal(beach().length, 0);
console.log(
  "Valve · 32 semi,",
  count,
  "gusci di cui",
  inverted,
  "rovesciati. Appoggi, versanti, risacca, ostacoli e trasferimenti verificati.",
);
