import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { release, releaseLabel } from "../../src/app/release.mjs";
import { numbered, stampOf } from "../../tools/rilascio.mjs";

const source = await readFile(
  new URL("../../src/app/release.mjs", import.meta.url),
  "utf8",
);
const when = new Date(2027, 0, 5, 9, 7);
assert.equal(stampOf(when), "20270105-0907");
assert.match(release.stamp, /^20\d{6}-\d{4}$/);
assert.equal(releaseLabel, `v${release.number} · ${release.stamp}`);
// Without a number online the count starts after the fourteen before it.
assert.match(numbered(source, "", when), /number: 15, stamp: "20270105-0907"/);
// Trying again before the push keeps the same number.
const once = numbered(source, source, when);
assert.equal(numbered(once, source, when), once);
assert.match(once, new RegExp(`number: ${release.number + 1},`));
assert.throws(() => numbered("", source, when));
