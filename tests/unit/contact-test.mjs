import { strict as assert } from "node:assert";
import { contactField } from "../../src/render/contact.mjs";
const { data, size, put } = contactField();
const at = (u, v) => data[(size / 2 + v) * size + size / 2 + u];
put(0, 0, 0.4, 0.8, 0.165);
assert(at(0, 0) > 174 && at(0, 0) < 205);
assert(at(2, 0) > at(0, 2));
assert.equal(at(0, -1), at(-1, 0));
assert.equal(at(0, -1), at(0, 0));
const a = at(0, 0),
  b = at(2, 0);
put(0, 0, 0.4, 0.8, 0.165);
assert(at(0, 0) > a && at(0, 0) < 255);
data.fill(0);
put(0, 0, 0.4, 0.8, 0.165, Math.PI / 2);
assert.equal(at(0, 2), b);
data.fill(0);
put(-32, -32, 0.29, 0.85);
assert(
  data[0] > 175 &&
    !data[size - 1] &&
    !data[size * size - 1] &&
    !data[size * (size - 1)],
);
for (let i = 0; i < 200; i++) put(31.99, 31.99, 2, 0.98);
assert.equal(data.at(-1), 255);
console.log("OK · ombre di contatto, assi, sovrapposizioni e angoli");
