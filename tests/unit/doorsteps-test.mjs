// What people leave at their doors finds its own room: it stands in no pot, no
// door, no shutter and no neighbour, measured on the real models.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readState } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";
import { buildDistrict } from "../../src/buildings/architecture.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { riomaggiore } from "../../src/places/riomaggiore.mjs";
import { sets, unpackSet } from "../../src/props/props.mjs";
import { loose } from "../../src/props/things.mjs";
import { deck } from "../../src/streets/quay.mjs";

const { min, max, sin, cos, PI } = Math;
const TOUCH = 0.05;

const boxes = new Map();
for (const set in sets) {
  const b = readFileSync(
    new URL(`../../src/props/${set}.bin`, import.meta.url),
  );
  const shapes = unpackSet(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
  );
  for (const [name, { position }] of Object.entries(shapes)) {
    const low = [1e9, 1e9, 1e9],
      high = [-1e9, -1e9, -1e9];
    position.forEach((v, i) => {
      low[i % 3] = min(low[i % 3], v);
      high[i % 3] = max(high[i % 3], v);
    });
    boxes.set(name, [low, high]);
  }
}
const solid = (name, x, y, z, turn, scale, of) => {
  const [low, high] = boxes.get(name),
    c = cos(turn),
    s = sin(turn),
    corners = [];
  for (const u of [low[0], high[0]])
    for (const v of [low[2], high[2]])
      corners.push([x + scale * (u * c + v * s), z + scale * (v * c - u * s)]);
  const axes = [
    [c, -s],
    [s, c],
  ];
  return {
    name,
    of,
    low: y + scale * low[1],
    high: y + scale * high[1],
    corners,
    axes,
  };
};
// How deep two boxes stand in each other; each is turned only about the vertical.
function depth(a, b) {
  let least = min(a.high, b.high) - max(a.low, b.low);
  for (const [ax, az] of [...a.axes, ...b.axes]) {
    const along = ({ corners }) => corners.map(([x, z]) => x * ax + z * az),
      p = along(a),
      q = along(b);
    least = min(least, min(max(...p), max(...q)) - max(min(...p), min(...q)));
    if (least <= 0) return 0;
  }
  return least;
}

const s = readState({ ...initial, ...riomaggiore() }),
  soil = (x, z) => elevation(s, x, z),
  floor = (x, z) => max(soil(x, z), deck(s.quays, x, z));
const standing = loose(s, soil).map(([name, x, y, z, turn, scale]) =>
  solid(name, x, y, z, turn, scale, "street"),
);
buildDistrict(s.houses, s.level, floor, () => {}).forEach((built, i) => {
  const h = s.houses[i],
    a = (h.angle * PI) / 180;
  for (const [name, x, y, z, turn = 0, scale = 1] of built?.mesh?.objects ?? [])
    standing.push(
      solid(
        name,
        h.x + x * cos(a) + z * sin(a),
        built.y + y,
        h.z + z * cos(a) - x * sin(a),
        a + turn,
        scale,
        "house " + i,
      ),
    );
});

const left = standing.filter(
  ({ name, of }) => of === "street" && sets.doorstep.includes(name),
);
assert(left.length > 15);
for (const a of left)
  for (const b of standing) {
    if (a === b) continue;
    // The cat sleeps on the bench.
    if (/bench|asleep/.test(a.name) && /bench|asleep/.test(b.name)) continue;
    const deep = depth(a, b);
    assert(
      deep < TOUCH,
      `${a.name} stands ${deep.toFixed(2)} m in ${b.name} of the ${b.of}`,
    );
  }
console.log(`Doorsteps: ${left.length} things, each in its own room`);
