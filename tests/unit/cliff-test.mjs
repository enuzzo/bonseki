import assert from "node:assert/strict";
import { places } from "../../src/places/places.mjs";
import { initial } from "../../src/app/setup.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { plate } from "../../src/land/plate.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { meshHeight } from "../../src/render/ground-ray.mjs";
import { cliff, triangleLimit } from "../../src/land/cliff.mjs";
import { granodiorite } from "../../src/land/lithology.mjs";
import { pathObstacles } from "../../src/streets/ways.mjs";
import { populate, populationBuffers } from "../../src/land/populate.mjs";
import { surveyForms } from "../support/sondaglio.mjs";
const { abs, floor, hypot, max, min, tan, PI } = Math;

const heights = (s) => {
  const p = plate(s);
  return Float32Array.from({ length: p.size }, (_, k) =>
    elevation(s, p.x(k % p.nx), p.z(floor(k / p.nx))),
  );
};
const over = (s, g) => meshHeight((k) => g[k], plate(s));

// The rock is a key of the project. Without it a file is an older one, and
// opens on the ground it was saved with.
const vetro = { ...initial, ...places.find((q) => q.id === "vetro").state };
assert.equal(vetro.rock, 1);
assert.equal(readState(vetro).rock, 1);
const { rock, ...older } = vetro;
assert.equal(readState(older).rock, 0);
assert.throws(() => readState({ ...vetro, rock: 9 }));
assert.throws(() => readState({ ...vetro, rock: 0.5 }));
{
  const g = heights(vetro);
  assert.equal(cliff({ ...vetro, rock: 0 }, over(vetro, g)).mesh, null);
  assert.equal(cliff({ ...vetro, rockiness: 0 }, over(vetro, g)).mesh, null);
  const flat = new Float32Array(g.length).fill(vetro.level + 1);
  assert.equal(
    cliff(vetro, over(vetro, flat)).mesh,
    null,
    "no rock on flat ground",
  );
}

function check(name, s, g, blocked) {
  const p = plate(s),
    at = over(s, g);
  const start = performance.now();
  const c = cliff(s, at, blocked);
  const ms = performance.now() - start;
  if (!c.mesh) return { c, ms };
  const { position: P, normal: N, wear, tone, index: I } = c.mesh;
  const n = P.length / 3;
  assert(I.length / 3 <= triangleLimit, name + " triangles " + I.length / 3);
  assert.equal(N.length, P.length);
  assert.equal(wear.length, 4 * n);
  assert.equal(tone.length, 2 * n);
  for (const a of [P, N, wear, tone])
    for (const v of a) assert(Number.isFinite(v), name);
  for (const i of I) assert(i < n);
  for (let i = 0; i < n; i++) {
    assert(
      abs(P[3 * i]) <= p.hx + 1e-4 && abs(P[3 * i + 2]) <= p.hz + 1e-4,
      name + " off the plate",
    );
    assert(abs(hypot(N[3 * i], N[3 * i + 1], N[3 * i + 2]) - 1) < 1e-4);
  }
  assert.equal(c.sink.length, 2 * p.size);
  for (const v of c.sink) assert(v >= 0 && Number.isFinite(v));
  // Each block of the wall has stone or ground under most of its base.
  const { leafIn, toWorld } = c.joints;
  for (const { lo, hi, cut, rim } of c.blocks) {
    if (cut || rim) continue;
    let held = 0;
    for (let i = 0; i < 9; i++) {
      const q = [
        lo[0] + (hi[0] - lo[0]) * (0.17 + 0.33 * (i % 3)),
        lo[1] + (hi[1] - lo[1]) * (0.17 + 0.33 * floor(i / 3)),
        lo[2] - 0.04,
      ];
      const leaf = leafIn(q),
        [x, y, z] = toWorld(...q);
      if (
        leaf.stands ||
        y < at(max(-p.hx, min(p.hx, x)), max(-p.hz, min(p.hz, z)))
      )
        held++;
    }
    assert(held > 4, name + " floating block, held " + held);
  }
  // What fell lies where rubble can lie, within the plate and off the roads.
  const steepest = tan((granodiorite.rubble.angle * PI) / 180) + 1e-6;
  for (const r of c.rubble) {
    assert(hypot(r.a, r.b) <= steepest, name + " rubble on a slope");
    assert(
      r.y - r.h / 2 <= r.floor + 1e-6 && r.y + r.h / 2 > r.floor,
      name + " rubble in the air",
    );
    assert(p.margin(r.x, r.z) > 0);
    assert(!blocked?.(r.x, r.z));
  }
  return { c, ms };
}

// The lake house: solid, repeatable, and rough in the way of the real rock.
const g = heights(vetro),
  lots = pathObstacles(vetro);
const { c, ms } = check("vetro", vetro, g, lots);
{
  const again = cliff(vetro, over(vetro, g), lots);
  assert.deepEqual(again.mesh, c.mesh);
  assert.deepEqual(again.sink, c.sink);
  assert.notDeepEqual(
    cliff({ ...vetro, seed: vetro.seed + 1 }, over(vetro, g), lots).mesh
      .position,
    c.mesh.position,
  );
  const size = c.blocks.map(({ lo, hi }) =>
    Math.cbrt((hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2])),
  );
  size.sort((a, b) => a - b);
  const part = (q) => size[floor(q * (size.length - 1))];
  assert(part(0.97) > 2.6 * part(0.1), "blocks are all alike");
  assert(c.rubble.length > 60);
  console.log(
    "vetro",
    c.stats,
    "blocks",
    size.length,
    "rubble",
    c.rubble.length,
    ms.toFixed(0) + " ms",
  );
  console.log(
    "block size 10/50/97%",
    [0.1, 0.5, 0.97].map((q) => part(q).toFixed(2)).join(" "),
  );
}

// A brush changes the blocks it touches. Seven metres away nothing moves.
{
  const p = plate(vetro),
    [x, z] = [10, -4],
    r = 3;
  const next = g.map((y, k) => {
    const d = hypot(p.x(k % p.nx) - x, p.z(floor(k / p.nx)) - z) / r;
    return d < 1 ? y + 1.2 * (1 - d * d) : y;
  });
  const { c: edited } = check("brush", vetro, next, lots);
  const names = (q) =>
    new Set(
      q.blocks
        .filter(({ centre: [a, , b] }) => hypot(a - x, b - z) > r + 7)
        .map((l) => l.key + ":" + l.stands),
    );
  assert.deepEqual(names(edited), names(c));
  assert.notDeepEqual(edited.mesh.position, c.mesh.position);
}

// Every size of plate, with the slopes of the lake house on it.
for (const [width, length] of [
  [64, 64],
  [10, 10],
  [20, 20],
  [46, 64],
  [120, 120],
  [240, 60],
  [60, 250],
]) {
  const s = { ...vetro, width, length, marks: [], garden: [] };
  const { c, ms } = check(width + " x " + length, s, heights(s));
  console.log(
    width + " x " + length,
    c.mesh ? c.mesh.index.length / 3 + " triangles" : "no rock",
    ms.toFixed(0) + " ms",
  );
}

// In the population: plants stand on the rock, the old blocks are gone, and
// the packet can be handed over whole.
{
  const { extents } = surveyForms(vetro);
  const packet = populate({ s: vetro, grid: g, extents });
  for (let id = 15; id < 21; id++)
    assert(!packet.packets[id]?.matrices?.length, "dropped block " + id);
  const buffers = populationBuffers(packet);
  assert.equal(new Set(buffers).size, buffers.length);
  assert(buffers.includes(packet.cliff.mesh.position.buffer));
  assert.equal(
    populate({ s: { ...vetro, rock: 0 }, grid: g, extents }).cliff,
    null,
  );
}
