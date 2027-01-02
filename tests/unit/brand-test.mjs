// The mark is one drawing used everywhere. It must stay a plain vector: no
// typeface, no request, and ids that do not clash when it is drawn twice.
import assert from "node:assert/strict";
import { icon, kit, word } from "../../src/brand/sprue.mjs";

for (const svg of [word(), icon(), kit(), kit({ filling: true })]) {
  assert.doesNotMatch(svg, /NaN|undefined|<text|font|href|<script/);
  const box = svg
    .match(/viewBox="([^"]+)"/)[1]
    .split(" ")
    .map(Number);
  assert.equal(box.length, 4);
  assert.ok(box[2] > 0 && box[3] > 0);
  const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g))
    assert.ok(ids.includes(id), id);
}
// Seven letters in the word, and nothing of the sprue around them.
assert.equal(word().match(/<g transform/g).length, 7);

// Full means full: at 1 every piece has finished, and none starts before 0.
const waits = [
  ...kit({ filling: true }).matchAll(
    /--q:clamp\(0,\(var\(--bk-full\) - ([\d.]+)\)\/([\d.]+),1\)/g,
  ),
].map(([, from, lasts]) => [Number(from), Number(lasts)]);
assert.ok(waits.length > 40);
for (const [from, lasts] of waits)
  assert.ok(
    from >= 0 && lasts > 0 && from + lasts <= 1.011,
    from + " " + lasts,
  );
// A still mark waits for nothing.
assert.doesNotMatch(kit(), /--bk-full/);
