// Where the crickets of a dry coast sit: a few in the beds along a stair, the
// others in the scrub of the hill around the house, all well apart. The ground
// is the one scrub.mjs and props.mjs grow on, seen more coarsely.
import { plate } from "../land/plate.mjs";
import { hashCell } from "../land/landform.mjs";
import { onStairs } from "../streets/stairs.mjs";
import { inCave } from "../land/cave.mjs";
import { rockOf } from "../land/lithology.mjs";
const { hypot, min, floor } = Math;
const CELL = 1.5,
  // Farther than this from every house nobody would tell one from another.
  FAR = 27;

export function thickets(s, height, houses, pools, beds = 3, hill = 6) {
  if (!(s.growth ?? 74)) return [];
  const p = plate(s),
    stair = onStairs(s.stairs),
    bed = [],
    slope = [];
  for (let i = floor(-p.hx / CELL); i * CELL < p.hx; i++)
    for (let j = floor(-p.hz / CELL); j * CELL < p.hz; j++) {
      const x = CELL * i + (hashCell(i, j, s.seed + 5) % 100) / 100,
        z = CELL * j + (hashCell(i, j, s.seed + 6) % 100) / 100;
      if (p.margin(x, z) < 1 || stair(x, z, 0.4)) continue;
      const y = height(x, z);
      if (y < s.level + 2.5) continue;
      if (houses.some(({ box }) => box.covers(x, z, 1))) continue;
      if (pools.some((q) => hypot(q.x - x, q.z - z) < 2.5)) continue;
      const steep = hypot(
          height(x + 0.4, z) - height(x - 0.4, z),
          height(x, z + 0.4) - height(x, z - 0.4),
        ),
        near = stair(x, z, 2.2);
      if (steep > (near ? 2.6 : 1.1)) continue;
      if (near) bed.push({ x, y, z });
      else if (houses.some(({ box }) => hypot(box.x - x, box.z - z) < FAR))
        slope.push({ x, y, z });
    }
  const out = [];
  // Each takes the spot farthest from those already singing.
  for (const list of [bed, slope])
    for (let n = 0; n < (list === bed ? beds : hill); n++) {
      let best = null,
        most = 3;
      for (const q of list) {
        const d = min(99, ...out.map((o) => hypot(o.x - q.x, o.z - q.z)));
        if (d > most) [best, most] = [q, d];
      }
      if (!best) break;
      // Tree crickets sing from the twigs, field crickets from the ground.
      const field = list === slope && n % 3 === 1;
      out.push({ ...best, y: best.y + (field ? 0.08 : 0.5), field });
    }
  return out;
}

// The wet forest of a volcanic island, as jungle.mjs grows it, seen more coarsely:
// crowns on ground that is high, not too steep and not a clearing. What stands on the
// roof of a cave is left out: its height is not in the grid.
export function canopy(s, height, apart = 4.5) {
  if (!rockOf(s)?.jungle || !(s.growth ?? 74)) return [];
  const p = plate(s),
    out = [];
  for (let i = 0; i < 900; i++) {
    const x = ((i * 0.754878) % 1) * (p.width - 3) - p.hx + 1.5,
      z = ((i * 0.56984) % 1) * (p.length - 3) - p.hz + 1.5,
      y = height(x, z);
    if (y < s.level + 2.6 || inCave(s, x, z)) continue;
    if (
      hypot(
        height(x + 0.9, z) - height(x - 0.9, z),
        height(x, z + 0.9) - height(x, z - 0.9),
      ) > 4.1
    )
      continue;
    if ((s.glades ?? []).some(([a, b, r]) => hypot(x - a, z - b) < r)) continue;
    if (out.some((q) => hypot(q.x - x, q.z - z) < apart)) continue;
    out.push({ x, y: y + 4, z });
  }
  return out;
}

// Who sings in it after dusk, each on a band of its own so that none covers another:
// [song, pitch, seconds between two calls, level, metres over the ground].
const voices = [
  ["tree", 0.93, 0.74, 0.03, 1.4],
  ["field", 1.02, 0.62, 0.016, 0.1],
  ["rasp", 1, 3.4, 0.02, 3],
  ["tree", 1.38, 0.57, 0.024, 2],
  ["field", 1.3, 0.83, 0.012, 0.1],
  ["rasp", 0.86, 4.7, 0.018, 4],
  ["tree", 1.16, 0.66, 0.024, 1],
];
// No frogs: Isla del Coco has none of its own.
export function chorus(s, height, crowns) {
  const c = s.glades?.length
      ? [s.glades[0], ...s.glades]
          .reduce((a, [x, z]) => [a[0] + x, a[1] + z], [0, 0])
          .map((v) => v / (s.glades.length + 1))
      : [0, 0],
    // The edge of the wood, where somebody is there to hear them.
    edge = [...crowns].sort(
      (a, b) => hypot(a.x - c[0], a.z - c[1]) - hypot(b.x - c[0], b.z - c[1]),
    ),
    out = [];
  const seat = (list, all) => {
    let k = 0;
    for (const [song, pitch, every, gain, up] of list) {
      while (
        k < all.length &&
        out.some((o) => hypot(o.x - all[k].x, o.z - all[k].z) < 5)
      )
        k++;
      if (k >= all.length) return;
      const { x, z } = all[k];
      out.push({
        x,
        y: height(x, z) + up,
        z,
        voice: { song, pitch, every, gain },
      });
    }
  };
  seat(voices, edge);
  return out;
}
