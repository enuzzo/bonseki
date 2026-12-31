import { treeStart, treeForms } from "../../src/plants/arboretum.mjs";
import { coast } from "../../src/land/pebble-index.mjs";
import { pebble, riverStone, reef } from "../../src/reef/reef.mjs";
import { fanSlot, ledgeSlot } from "../../src/reef/reef-sites.mjs";
import { rockBlock } from "../../src/land/crag.mjs";
import { solidForms } from "../../src/water/soundings.mjs";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Headless survey of the same rock catalogue. Non-solids do not
// enter this measurement. Their boxes only order the mirror packets.
const catalogue = new Map();
export function surveyForms(s) {
  const grade =
    s.bed === 3 || s.bed === 4 ? Math.round((s.round ?? 75) / 20) : 0;
  const key = coast(s) ? -1 : grade;
  if (catalogue.has(key)) return catalogue.get(key);
  const forms = [
    pebble(10),
    null,
    null,
    ...[1, 2, 3].map((id) => (coast(s) ? pebble(id, 3, 0.54) : riverStone(id))),
    reef(0, 2),
    reef(1, 3),
    reef(2, 1),
  ];
  for (let i = 0; i < 6; i++)
    forms[15 + i] = rockBlock(i, i === 5 ? grade / 5 : 0.2);
  forms[fanSlot] = reef(3, 4);
  forms[ledgeSlot] = reef(4, 5);
  const extents = Array.from({ length: treeStart + treeForms }, (_, i) => {
    let g = forms[i];
    if (!g) return [-0.5, -0.5, -0.5, 0.5, 0.5, 0.5];
    g.deleteAttribute("uv");
    if (!g.index) g = forms[i] = mergeVertices(g, 1e-5);
    g.computeBoundingBox();
    return [...g.boundingBox.min.toArray(), ...g.boundingBox.max.toArray()];
  });
  const result = { extents, solids: solidForms(forms) };
  catalogue.set(key, result);
  return result;
}

import { depthChart, overRock, shoalTops } from "../../src/water/soundings.mjs";
import { populate } from "../../src/land/populate.mjs";

export function surveyWater(s, water) {
  const grid = Float32Array.from(
    { length: 161 * 161 },
    (_, i) => water[4 * i] + s.level,
  );
  const { extents, solids } = surveyForms(s);
  const packet = populate({ s, grid, extents });
  const t = performance.now();
  const tops = overRock(
    shoalTops(packet.packets, solids, packet.ways.piers),
    packet.cliff?.tops,
  );
  const corrected = depthChart()(water, 1, tops, s.level);
  const ms = performance.now() - t;
  let closed = 0;
  for (let i = 0; i < water.length; i += 4)
    if (water[i] <= -0.98 && corrected[i] > -0.98) closed++;
  return { corrected, closed, ms };
}
