import { strict as assert } from "node:assert";
import { apparentDepth, waterIndex as n } from "../../src/water/refraction.mjs";
// Reconstruct independently the two angles at the point where a ray
// crosses the unperturbed sea. This checks metre and index conventions.
let worst = 0,
  cases = 0;
for (const camera of [0.55, 1.3, 4, 8.2, 14.33, 26, 58, 97, 145]) {
  for (const depth of [0.06, 0.7, 1.8, 4, 10, 14, 18, 21]) {
    assert(Math.abs(apparentDepth(depth, camera, 19, 1) - depth) < 1e-12);
    let last = Infinity;
    for (let range = 0; range <= 240; range += 0.5) {
      const result = apparentDepth(depth, camera, range);
      const incident = Math.atan2(range, camera + result);
      const offset = result * Math.tan(incident);
      const transmitted = Math.atan2(offset, depth);
      const err = Math.abs(Math.sin(incident) - n * Math.sin(transmitted));
      assert(result <= last + 1e-8 && result > 0);
      if (!range) assert(Math.abs(result - depth / n) < 1e-12);
      assert(err < 0.00003);
      last = result;
      worst = Math.max(worst, err);
      cases++;
    }
  }
}
console.log("OK · Snell su un piano", cases, "casi · residuo massimo", worst);
