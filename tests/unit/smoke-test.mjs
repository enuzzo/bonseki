// Smoke by numbers: recipes stay inside their ranges, mistakes are refused, and
// a plume is lit from the side where the lamp stands.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  lightAround,
  PLUMES,
  RANGES,
  RECIPES,
  smoke,
} from "../../src/air/smoke.mjs";

for (const [name, recipe] of Object.entries(RECIPES)) {
  const row = smoke(name);
  assert(PLUMES[row.plume]);
  for (const [k, [least, most, usual, what]] of Object.entries(RANGES)) {
    assert(least < most && usual >= least && usual <= most && what.length > 9);
    assert(row[k] >= least && row[k] <= most, `${name}: ${k} is ${row[k]}`);
    assert.equal(row[k], recipe[k] ?? usual, `${name}: ${k} was cut`);
  }
}
assert.equal(smoke("broth", { height: 3 }).height, 3);
assert.equal(smoke("broth", { density: 99 }).density, RANGES.density[1]);
assert.equal(RECIPES.broth.height, smoke("broth").height, "recipes are kept");
assert.throws(() => smoke("soup"));
assert.throws(() => smoke("broth", { tall: 3 }));
assert.throws(() => smoke("broth", { height: NaN }));
assert.throws(() => smoke("broth", { plume: "volcano" }));

// A red lamp to the right, out of reach of a blue one.
const light = lightAround(0, 1, 0, [
  [1, 1, 0, 1, 0, 0, 1 / 9],
  [0, 30, 0, 0, 0, 1, 1 / 9],
]);
assert(light[0] > 10 * light[3] && light[3] > 0, "lit from the right");
assert(light.every((v, i) => (i % 3 === 0 ? v > 0 : v === 0)));
assert(lightAround(0, 0, 0, []).every((v) => v === 0));

for (const plume of Object.keys(PLUMES))
  for (const sheet of ["body", "sides", "flow"])
    assert(
      existsSync(
        new URL(`../../src/air/plumes/${plume}-${sheet}.webp`, import.meta.url),
      ),
    );
console.log("smoke:", Object.keys(RECIPES).join(", "));
