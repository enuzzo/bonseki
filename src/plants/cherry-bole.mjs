// The bole of an old Somei Yoshino, after photographs of the rows along
// Japanese canals: a foot that widens into buttresses, folds that climb and
// turn slowly round the trunk, a swelling wherever a limb leaves, and the
// healed lips of the limbs cut long ago. One skin from the soil to the crown.
import { Vector3 as V, CatmullRomCurve3 } from "three";
const { sin, cos, exp, max, min, pow, round, abs, PI } = Math;

export const sides = 26;
const rings = 40;
const turn = (a) => a - 2 * PI * round(a / (2 * PI));
const bell = (x) => exp(-x * x);

// nodes: the spine, the first one under the ground. limbs: [y, angle, girth].
// draw: a random number of its own, so that the crown does not change.
export function bole(nodes, base, end, limbs, draw) {
  const spine = new CatmullRomCurve3(nodes, false, "centripetal");
  const twist = (draw() < 0.5 ? -1 : 1) * (3 + 4 * draw());
  const count = 5 + (draw() < 0.4 ? 1 : 0);
  const toes = Array.from({ length: count }, (_, k) => ({
    a: (2 * PI * (k + 0.6 * (draw() - 0.5))) / count,
    wide: 0.24 + 0.16 * draw(),
    far: 0.6 + 0.75 * draw(),
    high: 0.03 + 0.03 * draw(),
  }));
  const scars = Array.from({ length: 3 }, (_, k) => ({
    a: 2 * PI * draw(),
    y: 0.13 + 0.075 * k + 0.04 * draw(),
    r: 0.013 + 0.008 * draw(),
  }));
  const drift = 6 * draw();

  const girth = (a, y, h) => {
    const low = max(0, y);
    let r = end + (base - end) * pow(1 - h, 1.27);
    const around = a - twist * low;
    let k = 1 + 0.14 * exp(-low / 0.05);
    for (const t of toes) {
      const d = turn(around - t.a) / t.wide;
      // A buttress at the foot, a fold of the trunk higher up.
      k +=
        t.far * bell(d) * exp(-low / t.high) +
        0.24 * bell(d * 1.1) * exp(-low / 0.2);
    }
    k -= 0.09;
    k +=
      0.028 * sin(2 * a + 23 * y + drift) +
      0.016 * sin(5 * around - 31 * y) +
      0.01 * sin(9 * around + 57 * y + drift);
    for (const [at, angle, thick] of limbs) {
      const d = turn(a - angle) / 0.85,
        v = (y - at + 0.006) / (0.012 + thick * 0.9);
      k += min(0.42, (9 * thick * base) / r / 0.55) * bell(d) * bell(v);
    }
    for (const s of scars) {
      const d = ((turn(a - s.a) * r) ** 2 + (y - s.y) ** 2) / (s.r * s.r);
      k += 0.2 * exp(-d * 0.8) - 0.27 * exp(-d * 5);
    }
    return r * k;
  };

  // Rings crowd where the foot spreads and thin out inside the crown.
  const at = (i) => pow(i / rings, 1.55);
  let axis = null;
  const grid = [],
    heart = [],
    lie = [];
  for (let i = 0; i <= rings; i++) {
    const h = at(i),
      p = spine.getPointAt(h),
      t = spine.getTangentAt(h);
    axis ??= new V(1, 0, 0);
    axis.addScaledVector(t, -axis.dot(t)).normalize();
    // Angles are those of the ground plan, like the limbs'.
    const across = new V().crossVectors(axis, t).normalize();
    lie.push([axis.clone(), across]);
    heart.push(p);
    grid.push(
      Array.from({ length: sides }, (_, k) =>
        girth((2 * PI * k) / sides, p.y, h),
      ),
    );
  }
  const place = (i, k) => {
    const j = ((k % sides) + sides) % sides,
      a = (2 * PI * j) / sides,
      [u, w] = lie[i];
    return heart[i]
      .clone()
      .addScaledVector(u, grid[i][j] * cos(a))
      .addScaledVector(w, grid[i][j] * sin(a));
  };
  const skin = grid.map((_, i) =>
    Array.from({ length: sides }, (_, k) => place(i, k)),
  );
  const out = [];
  for (let i = 0; i <= rings; i++)
    for (let k = 0; k <= sides; k++) {
      const j = k % sides,
        up = min(rings, i + 1),
        down = max(0, i - 1),
        normal = new V()
          .crossVectors(
            skin[up][j].clone().sub(skin[down][j]),
            skin[i][(j + 1) % sides]
              .clone()
              .sub(skin[i][(j + sides - 1) % sides]),
          )
          .normalize();
      if (normal.dot(skin[i][j].clone().sub(heart[i])) < 0) normal.negate();
      // How deep this point lies between its neighbours: folds stay dark.
      let about = 0;
      for (const d of [-3, -2, -1, 1, 2, 3])
        about += grid[i][(j + d + sides) % sides] / 6;
      about = 0.7 * about + 0.15 * (grid[up][j] + grid[down][j]);
      const y = heart[i].y,
        hollow =
          max(0, about / grid[i][j] - 1) * 7 + 0.5 * exp(-max(0, y) / 0.007);
      out.push({ p: skin[i][j], n: normal, hollow: min(1, hollow), y });
    }
  // Where the thickest roots break the ground, for whoever draws them.
  const roots = toes.map((t) => ({
    a: t.a,
    reach: base * (1 + 0.14 + t.far),
    girth: base * (0.2 + 0.24 * t.far),
  }));
  return { skin: out, rings, sides, roots, spread: abs(twist) };
}
