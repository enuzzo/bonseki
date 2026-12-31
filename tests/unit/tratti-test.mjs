import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { Vector3 } from "three";
import { initial } from "../../src/app/setup.mjs";
import { home } from "../../src/streets/lot.mjs";
import { places } from "../../src/places/places.mjs";
import { angleAt } from "../../src/render/optics.mjs";
import { tratti } from "../../src/visit/tratti.mjs";

// Leggi i dati prodotti come SVG. Ogni tratto comincia con un punto
// assoluto e prosegue con una o più coppie relative di coordinate.
function read(d) {
  assert.match(d, /^M[-.\d Ml]+$/);
  let length = 0;
  const segments = [];
  for (const path of d.slice(1).split("M")) {
    const parts = path.split("l");
    assert.equal(parts.length, 2);
    const start = parts[0].split(" ").map(Number);
    assert.equal(start.length, 2);
    let [x, y] = start;
    const pairs = parts[1].split(" ").map(Number);
    assert(pairs.length >= 2 && pairs.length % 2 === 0);
    for (let i = 0; i < pairs.length; i += 2) {
      const dx = pairs[i],
        dy = pairs[i + 1];
      assert(dx || dy);
      segments.push([x, y, dx, dy]);
      x += dx;
      y += dy;
      length += Math.hypot(dx, dy);
      assert(x >= -425 && x <= 1425 && y >= -350 && y <= 1600);
    }
  }
  return { length, segments };
}

// Confronto indipendente della camera. In una vasca piana devono essere
// leggibili i quattro angoli del livello marino, anche dopo averlo alzato.
const plain = {
  ...initial,
  bed: 5,
  type: 3,
  islands: 0,
  depth: 3,
  level: 1.75,
  boatMode: 0,
  growth: 0,
  density: 0,
  rockiness: 0,
  seed: 15793,
};
const pose = { eye: [64, 97, -144], target: [1.2, -2.33, -1.7] };
const basin = tratti({ state: plain, pose });
assert.deepEqual(
  basin.layers.map((l) => l.name),
  ["terra"],
);
const borders = basin.layers[0].paths.flatMap((d) => read(d).segments);
const eye = new Vector3(...pose.eye);
const forward = new Vector3(...pose.target).sub(eye);
const pixels = 388 / angleAt(1000 / 776, forward.length());
forward.normalize();
const right = forward
  .clone()
  .cross(new Vector3(0, 1, 0))
  .normalize();
const up = right.clone().cross(forward);
for (const x of [-32, 32])
  for (const z of [-32, 32]) {
    const d = new Vector3(x, plain.level, z).sub(eye);
    const u = 500 + (pixels * d.dot(right)) / d.dot(forward);
    const v = 388 - (pixels * d.dot(up)) / d.dot(forward);
    const error = Math.min(
      ...borders.map(([a, b, dx, dy]) => {
        const t = Math.max(
          0,
          Math.min(1, ((u - a) * dx + (v - b) * dy) / (dx * dx + dy * dy)),
        );
        return Math.hypot(a + dx * t - u, b + dy * t - v);
      }),
    );
    assert(error < 2, "Scarto al bordo del tavolo " + error);
  }

// Il secondo volume sta dietro il primo. La posa radente ne nasconde
// anche le fondamenta. Spostandolo lateralmente deve tornare visibile.
const large = home({ id: 1, x: 0, z: -5, w: 12, d: 8, floors: 4 });
const small = home({ id: 2, x: 0, z: 8, w: 4, d: 4, floors: 1 });
function view(houses) {
  return tratti({
    state: {
      ...plain,
      level: 0,
      marks: [[0, 0, 31, 0, 4, 1, 0.25, 1.3]],
      houses,
    },
    pose: { eye: [0, 5, -86], target: [0, 5, 0] },
  });
}
const alone = view([large]);
assert(alone.layers.find((l) => l.name === "case"));
assert.deepEqual(view([large, small]), alone);
assert.notDeepEqual(view([large, { ...small, x: 13 }]), alone);

const all = ["terra", "strade", "case", "particolari", "alberi"];
const before = structuredClone(places);
const results = new Set();
for (const place of places) {
  const scene = tratti(place);
  const ids = scene.layers.map((l) => l.name);
  const raw = JSON.stringify(scene);
  const compressed = gzipSync(raw).length;
  results.add(raw);
  assert.deepEqual(
    ids,
    all.filter((name) => ids.includes(name)),
  );
  // From the water of the canal the walls hide the ground and the houses.
  const sunken = place.state.landform === 5;
  assert(ids.includes("terra") || sunken);
  assert.equal(ids.includes("strade"), place.state.paths.length > 0);
  assert(ids.includes("case") === place.state.houses.length > 0 || sunken);
  if (place.state.springs.length || place.state.boatMode === 1)
    assert(ids.includes("particolari"));
  const parts = scene.layers.flatMap((layer) => {
    assert(layer.paths.length);
    return layer.paths.map((d) => {
      const { length } = read(d);
      assert(
        length > 0 && length < 1500,
        place.id + " · " + layer.name + " · " + length,
      );
      if (layer.paths.length > 1) assert(length >= 300);
      return length;
    });
  });
  assert(parts.length < 160);
  assert(compressed <= 40 * 1024);
  console.log(place.id, parts.length, "gruppi,", compressed, "byte gzip");
}
assert.deepEqual(places, before);
assert.equal(results.size, places.length);
console.log(
  "Camera, occlusione, tracciati SVG e integrità delle ricette verificati",
);
