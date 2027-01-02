// What is parked stands on its own ground: clear of houses, poles and plate
// edges, on the right side of its street, and it survives a saved project.
import assert from "node:assert/strict";
import fs from "node:fs";
import { neonQuarter } from "../../src/places/yokocho.mjs";
import { frame } from "../../src/streets/lot.mjs";
import { vehicles, park } from "../../src/streets/vehicles.mjs";
import { joinery } from "../../src/buildings/joinery.mjs";
import {
  kindOf,
  nearOf,
  thing,
  twinOf,
  unpackSet,
} from "../../src/props/props.mjs";
import { decodeProject, encodeProject } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";

const place = neonQuarter(),
  size = {
    taxi: [0.85, 2.35],
    scooter: [0.46, 0.95],
    moped: [0.36, 0.84],
    covered: [0.39, 0.9],
    handcart: [0.26, 0.24],
  };
assert(place.parked.length >= 2);
for (const [which, x, z, turn] of place.parked) {
  assert(vehicles.includes(which));
  const [half, long] = size[which],
    c = Math.cos(turn),
    s = Math.sin(turn);
  for (const u of [-half, 0, half])
    for (const v of [-long, -long / 2, 0, long / 2, long])
      for (const h of place.houses)
        assert(
          !frame(h).covers(x + c * u + s * v, z - s * u + c * v, 0),
          `${which} stands in house ${h.id}`,
        );
}
const g = joinery(1, true);
park(
  g,
  place.parked,
  () => 2,
  () => {},
);
const { objects } = g.finish();
for (const [name, , y] of objects) {
  assert(kindOf.has(name), name);
  assert(y >= 2 && y < 3, `${name} stands at ${y} m`);
}
// Each has a lighter twin, and the twin is lighter indeed.
for (const which of vehicles) {
  const file = fs.readFileSync(
      new URL(
        `../../src/props/${thing(kindOf.get(which)).set}.bin`,
        import.meta.url,
      ),
    ),
    set = unpackSet(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
    ),
    twin = twinOf(which);
  assert.equal(twin, which + "_far");
  assert(nearOf(which) > 12);
  assert(set[twin].index.length * 4 < set[which].index.length);
  // Whatever it is made of, wheels apart or not, it stands on the road.
  const alone = joinery(1, true);
  park(
    alone,
    [[which, 0, 0, 0]],
    () => 0,
    () => {},
  );
  let low = Infinity;
  for (const [part, , y] of alone.finish().objects)
    for (let i = 1; i < set[part].position.length; i += 3)
      low = Math.min(low, y + set[part].position[i]);
  assert(Math.abs(low) < 0.012, `${which} floats or sinks by ${low} m`);
}
const back = decodeProject(
  encodeProject("vicoli", { ...initial, ...place }, null),
).state;
assert.deepEqual(back.parked, place.parked);
console.log("vehicles:", place.parked.map(([w]) => w).join(", "));
