// Where the crickets of a dry coast sit: a few in the beds along a stair, the
// others in the scrub of the hill around the house, all well apart. The ground
// is the one scrub.mjs and props.mjs grow on, seen more coarsely.
import { plate } from "../land/plate.mjs";
import { hashCell } from "../land/landform.mjs";
import { onStairs } from "../streets/stairs.mjs";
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
