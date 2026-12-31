// The green that pours over the brinks beside a stair: it hangs from an edge,
// follows the wall, keeps off the walk, and only grows where there is scanned rock.
import assert from "node:assert/strict";
import { cliffHouse } from "../../src/places/scogliera.mjs";
import { sakuraStreet } from "../../src/places/sakura.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { gridSampler } from "../../src/land/populate.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { plate } from "../../src/land/plate.mjs";
import { onStairs } from "../../src/streets/stairs.mjs";
import { curtains } from "../../src/plants/curtains.mjs";
import { STRIDE } from "../../src/plants/scrub.mjs";

const groundOf = (s) => {
  const p = plate(s);
  return gridSampler(
    Float32Array.from({ length: p.size }, (_, k) =>
      elevation(s, p.x(k % p.nx), p.z(Math.floor(k / p.nx))),
    ),
    p,
  );
};
const s = readState(cliffHouse()),
  ground = groundOf(s);
// The scans stand in tall blocks; steps of three metres do the same here.
const stand = (x, z) => ground(x, z) + (Math.floor(x / 4) % 2 ? 3 : 0);
const rows = curtains(s, stand),
  walk = onStairs(s.stairs);
assert.ok(rows?.length > 60 * STRIDE, "a curtain at least");
assert.ok(rows.length < 9000 * STRIDE);
assert.deepEqual(curtains(s, stand), rows, "the same every time");
for (let i = 0; i < rows.length; i += STRIDE) {
  const [x, y, z, turn, wide, tall, , , kind] = rows.subarray(i, i + STRIDE);
  assert.ok([x, y, z, turn, wide, tall].every(Number.isFinite));
  assert.ok(!walk(x, z, 0.2), "hangs over the steps");
  assert.ok(y > s.level + 1.5, "hangs in the waves");
  assert.ok(kind >= 0 && kind < 8);
}
assert.equal(curtains({ ...s, growth: 0 }, stand), null);
const v = readState(sakuraStreet());
assert.equal(curtains(v, groundOf(v)), null);
