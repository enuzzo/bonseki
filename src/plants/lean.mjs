// A tree on the edge of a canal grows towards the light over the water: the
// trunk leans out and the crown spreads on that side. Same tree, same forms,
// only its stance changes.
import { across, canal, canalCourse } from "../land/canal.mjs";
import { plate } from "../land/plate.mjs";
import { hashCell } from "../land/landform.mjs";
const { abs, atan2, hypot, max, min, round, PI } = Math;

export function waterward(s) {
  if (s?.landform !== 5) return;
  const course = canalCourse(plate(s));
  const off = (x, z) => abs(across(x, z, course));
  return (t) => {
    const d = off(t.x, t.z) - canal.half;
    const near = max(0, min(1, (3.2 - d) / 1.6));
    if (d < 0 || !near) return;
    const h = 0.05;
    const gx = off(t.x + h, t.z) - off(t.x - h, t.z),
      gz = off(t.x, t.z + h) - off(t.x, t.z - h),
      l = hypot(gx, gz) || 1;
    const id = hashCell(round(t.x * 100), round(t.z * 100), 5);
    const a = (id % 1024) / 1024,
      b = ((id >>> 10) % 1024) / 1024,
      flip = id >>> 31;
    return {
      // Local +x falls towards the water, or away from it when flipped.
      angle: atan2(gz / l, -gx / l) + (a - 0.5) * 0.9 + flip * PI,
      tilt: (flip ? 1 : -1) * near * (0.17 + 0.12 * b),
      reach: 1 + near * (0.16 + 0.16 * a),
    };
  };
}
