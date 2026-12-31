import { plate } from "../../src/land/plate.mjs";
import assert from "node:assert/strict";
import * as T from "three";
import {
  pebbleCells,
  columns,
  coast,
  pebbleIndex,
  radius,
} from "../../src/land/pebble-index.mjs";
import { pebbleTexture } from "../../src/land/pebble-light.mjs";
import { populate, populationBuffers } from "../../src/land/populate.mjs";
import { surveyForms } from "../support/sondaglio.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { findPlace } from "../../src/places/places.mjs";
import { bankShape } from "../../src/land/bank-shapes.mjs";
import { pebble } from "../../src/reef/reef.mjs";

const [cellCount] = pebbleCells(plate());
const sea = { type: 0, level: 0, bed: 1 };
const rock = new T.Matrix4().compose(
  new T.Vector3(-0.003, 0.13, -12.995),
  new T.Quaternion().setFromEuler(new T.Euler(0.24, -0.78, 0.31)),
  new T.Vector3(0.213, 0.15, 0.142),
);
const packet = { 3: { matrices: new Float32Array(rock.elements) } };
function links(data, x, z) {
  const cell = (p) =>
    Math.max(
      0,
      Math.min(cellCount - 1, Math.floor(((p + 32) * cellCount) / 64)),
    );
  const at = (cell(z) * cellCount + cell(x)) * 2;
  return data.subarray(data[at], data[at + 1]);
}
const data = pebbleIndex(sea, packet);
assert.equal(data.length % (columns * 4), 0);
assert.deepEqual(links(data, 0, -13), links(data, -0.05, -12.99));
const first = cellCount ** 2 / 2;
assert.deepEqual([...links(data, 0.01, -13.02)], [first]);
assert.equal(links(data, 3, -13.02).length, 0);
function decode(data, i, p) {
  const o = Math.abs(i) * 4;
  const q = p
    .clone()
    .sub(new T.Vector3(data[o + 3], data[o + 7], data[o + 11]));
  return [0, 4, 8].map((k) => q.dot(new T.Vector3().fromArray(data, o + k)));
}
function close(a, b) {
  for (let k = 0; k < 3; k++)
    assert(Math.abs(a[k] - b[k]) < 0.00003, JSON.stringify({ a, b }));
}
for (let j = 0; j < 90; j++) {
  const t = [
    Math.sin(j * 0.73),
    Math.cos(j * 0.73) * Math.cos(0.55 * j),
    Math.cos(j * 0.73) * Math.sin(0.55 * j),
  ];
  const p = new T.Vector3(
    t[0] * 0.5,
    t[1] * 0.48,
    t[2] * 0.5 * (0.78 + 0.12 * Math.cos(1)),
  ).applyMatrix4(rock);
  close(decode(data, first, p), t);
  const c = new T.Vector3().setFromMatrixPosition(rock);
  const edge = p.sub(c).multiplyScalar(radius).add(c);
  assert(links(data, edge.x, edge.z).includes(first));
}
const m = new Float32Array([
  31.94, 0.04, 0.5, 0.443, 0.071, 0.032, 0.046, 0xe1dfd2,
]);
const fine = pebbleIndex(sea, packet, { gravel: { sites: m } });
const link = links(fine, 31.995, 0.51)[0];
assert.equal(link, -(first + 3));
const fract = (x) => x - Math.floor(x);
const phase = fract(0.389 * m[0] + 4.156 * m[2]);
const v = new T.Vector3(
  (-0.11 + 0.33 * (0.39 * phase - 0.2)) * m[4],
  0.33 * (0.87 + 0.35 * fract(17.37 * phase)) * m[5],
  0.26 * m[6],
);
v.applyAxisAngle(new T.Vector3(0, 1, 0), -m[3]).add(
  new T.Vector3().fromArray(m),
);
close(decode(fine, link, v), [-0.22, 0.33 / 0.46, 0.52]);
assert.equal(pebbleIndex(sea, []), null);
assert.equal(pebbleIndex({ ...sea, level: 3 }, packet), null);
assert.equal(
  pebbleIndex({ ...sea, type: 4 }, packet, { gravel: { sites: m } }),
  null,
);
assert.equal(pebbleIndex({ ...sea, bed: 3 }, packet), null);
assert.equal(pebbleIndex(sea, { 3: { matrices: new Float32Array(16) } }), null);

// Survey and rendering use one wear grade and the same three solids.
const inland = { ...sea, type: 4, bed: 3, round: 0 };
const shore = surveyForms(sea);
assert.notEqual(surveyForms(inland), shore);
assert.equal(surveyForms(sea), shore);
for (let id = 1; id <= 3; id++) {
  const g = pebble(id, 3, 0.54);
  g.computeBoundingBox();
  assert.deepEqual(shore.extents[id + 2], [
    ...g.boundingBox.min.toArray(),
    ...g.boundingBox.max.toArray(),
  ]);
  assert.equal(shore.solids[id + 2].indices.length, 320 * 3);
  assert.equal(surveyForms(inland).solids[id + 2].indices.length, 320 * 3);
  g.dispose();
}
for (const worn of [false, true]) {
  const g = bankShape("gravel", worn);
  assert.equal(g.index.count, (worn ? 72 : 28) * 3);
  const a = g.attributes.position;
  assert(g.index.array.every((i) => i < a.count));
  for (let k = 0; k < a.count; k++) {
    const n = new T.Vector3().fromBufferAttribute(g.attributes.normal, k);
    assert(n.dot(new T.Vector3().fromBufferAttribute(a, k)) > 0.15);
  }
  g.dispose();
}
const { map, update } = pebbleTexture();
let disposals = 0;
map.addEventListener("dispose", () => disposals++);
assert.equal(map.image.width, 1);
update(fine);
assert.equal(map.image.width, columns);
const version = map.version;
update(fine);
assert.equal(map.version, version);
update(fine.slice());
assert.equal(disposals, 1);
update(null);
assert.equal(map.image.width, 1);
assert.equal(map.image.data.length, 4);
assert.equal(disposals, 2);
map.dispose();
const place = findPlace("corallo").state;
assert(coast(place));
let peak = 0,
  longest = 0;
for (const seed of [place.seed, 1, 77, 319, 523, 1525]) {
  const s = { ...place, seed };
  const grid = Float32Array.from({ length: 161 ** 2 }, (_, i) =>
    elevation(s, (i % 161) * 0.4 - 32, Math.floor(i / 161) * 0.4 - 32),
  );
  const packet = populate({ s, grid, extents: shore.extents });
  const field = packet.clasts;
  assert(field.every(Number.isFinite));
  assert.deepEqual(field, pebbleIndex(s, packet.packets, packet.bank));
  const rows = field.length / columns / 4;
  assert(Number.isInteger(rows) && rows <= 2048);
  peak = Math.max(peak, field.byteLength);
  for (let i = 0; i < cellCount ** 2 * 2; i += 2) {
    const from = field[i],
      to = field[i + 1];
    if (!to) continue;
    assert(to > from && to <= field.length);
    longest = Math.max(longest, to - from);
    for (let k = from; k < to; k++) {
      const address = Math.abs(field[k]);
      assert(
        address >= first &&
          4 * address + 12 <= from &&
          (address - first) % 3 === 0,
      );
    }
  }
  const transfer = populationBuffers(packet);
  assert.equal(transfer.filter((b) => b === field.buffer).length, 1);
  const delivered = structuredClone(packet, { transfer });
  assert.equal(field.byteLength, 0);
  assert(delivered.clasts.byteLength > 0);
}
console.log(
  "Piedi dei ciottoli · 6 semi, byte massimi",
  peak,
  "lista più lunga",
  longest,
);
