// Who is out in the street is whole, stands still on the soles, holds the
// umbrella in the fist, has room around, and survives a saved project.
import assert from "node:assert/strict";
import fs from "node:fs";
import { neonQuarter } from "../../src/places/yokocho.mjs";
import { frame } from "../../src/streets/lot.mjs";
import {
  carried,
  figures,
  held,
  posed,
  soles,
  unpackFigure,
  woven,
} from "../../src/people/people.mjs";
import { GRIP, kinds, umbrella } from "../../src/people/umbrellas.mjs";
import { decodeProject, encodeProject } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";

for (const who of figures) {
  const file = fs.readFileSync(
      new URL(`../../src/people/${who}.bin`, import.meta.url),
    ),
    f = unpackFigure(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
    );
  assert.equal(f.index.length % 3, 0);
  assert(f.index.every((i) => i < f.count));
  assert(f.joint.every((j) => j < f.joints - 1));
  for (let i = 0; i < f.count; i++)
    assert.equal(
      f.weight.subarray(4 * i, 4 * i + 4).reduce((a, b) => a + b),
      255,
    );
  assert(f.motion.every(Number.isFinite));
  assert.equal(woven(f).length, 3 * f.count);
  // The clip closes on itself, and the feet never leave their place.
  const shape = (k) => posed(f, k, f.place, f.joint, f.weight),
    first = shape(0),
    step = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
  const usual = Math.max(
    ...[1, 40, 90].map((k) => step(shape(k), shape(k + 1))),
  );
  assert(step(shape(f.frames - 1), first) < 1.5 * usual + 0.004, who);
  for (const k of [30, 75, 120])
    soles(shape(k)).forEach(([x, z], i) => {
      const [a, b] = soles(first)[i];
      assert(Math.hypot(x - a, z - b) < 0.02, `${who} slides`);
    });
  const low = Math.min(...first.filter((_, i) => i % 3 === 1));
  assert(Math.abs(low) < 0.01, `${who} stands at ${low}`);
  // Fingers close around the shaft all the way through.
  for (const k of [0, 50, 100]) {
    const [x, y, z] = posed(f, k, Float32Array.of(0, -GRIP, 0)),
      body = shape(k);
    let near = 0;
    for (let i = 0; i < body.length; i += 3)
      if (Math.hypot(body[i] - x, body[i + 1] - y, body[i + 2] - z) < 0.05)
        near++;
    assert(near > 60, `${who} holds nothing at ${k}`);
  }
}
for (const kind of Object.keys(kinds)) {
  const { cover, parts } = umbrella(kind);
  for (const g of [cover, ...parts]) {
    assert([...g.attributes.position.array].every(Number.isFinite));
    assert(
      [...g.attributes.uv.array].every((v) => v >= 0 && v <= 1),
      kind,
    );
  }
}

const place = neonQuarter();
assert.equal(place.people.length, 2);
for (const row of place.people) {
  const [who, x, z] = row;
  assert(figures.includes(who));
  assert(
    carried.includes(held(row, true)) && carried.includes(held(row, false)),
  );
  for (const h of place.houses)
    assert(!frame(h).covers(x, z, 0.3), `${who} stands in house ${h.id}`);
}
const again = (people) =>
  decodeProject(encodeProject("vicoli", { ...initial, ...place, people }, null))
    .state.people;
assert.deepEqual(again(place.people), place.people);
for (const bad of [
  [["cat", 0, 0, 0, "clear", "paper"]],
  [["man", 0, 0, 0, "sword", "none"]],
  [["man", 0, null, 0, "cloth", "none"]],
  [["man", 900, 0, 0, "cloth", "none"]],
])
  assert.throws(() => again(bad), /persona/);
console.log("people:", place.people.map(([w]) => w).join(", "));
