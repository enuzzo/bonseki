// A slipway where boats are pulled up by hand, as in the harbour of Riomaggiore:
// a concrete slope that goes on under the water, crossed by timbers a keel can
// slide on, green where the tide wets it, with a kerb and a stone wall on the side
// of the sea. It runs straight from `top` to `toe`, both [x, y, z].
import { joinery, MAT } from "../buildings/joinery.mjs";
const { abs, atan2, ceil, hypot, max, min, round } = Math;

const cast = 0x938b7e,
  stone = 0x9a9284,
  timber = 0x6d5c48,
  weed = 0x45492f;
const axis = ({ top, toe }) => {
  const dx = toe[0] - top[0],
    dz = toe[2] - top[2],
    long = hypot(dx, dz);
  return { ux: dx / long, uz: dz / long, long };
};
// Along the slope and across it, in metres from the head.
function place(slip, x, z) {
  const { ux, uz, long } = axis(slip),
    dx = x - slip.top[0],
    dz = z - slip.top[2];
  return [dx * ux + dz * uz, dx * -uz + dz * ux, long];
}
export function rampHeight(slip, along) {
  const { long } = axis(slip),
    t = min(1, max(0, along / long));
  return slip.top[1] + (slip.toe[1] - slip.top[1]) * t;
}
export function dredged(slip, x, z, y) {
  if (!slip) return y;
  const [a, b, long] = place(slip, x, z),
    off = hypot(max(0, -a, a - long), max(0, abs(b) - slip.width / 2));
  return off > 5
    ? y
    : min(y, rampHeight(slip, a) - 0.35 + 3 * max(0, off - 0.2));
}
export const overSlip = (slip, x, z) => dredged(slip, x, z, Infinity);
export const onSlipway = (slip) =>
  slip
    ? (x, z, r = 0) => {
        const [a, b, long] = place(slip, x, z);
        return a > -r && a < long + r && abs(b) < slip.width / 2 + r;
      }
    : () => false;

function build(slip, ground, level) {
  const g = joinery(6151),
    { ux, uz, long } = axis(slip),
    { top, width } = slip,
    half = width / 2,
    yaw = atan2(-uz, ux);
  const under = (u, v) =>
    ground(top[0] + ux * u - uz * v, top[2] + uz * u + ux * v);
  g.at(top[0], 0, top[2], yaw, () => {
    const y = (u) => rampHeight(slip, u),
      // A bay is what was cast in one day.
      n = max(1, ceil(long / 1.3)),
      run = long / n;
    // The head goes on level under the paving, which seldom meets it square:
    // otherwise a wedge of nothing opens between the two.
    g.face(
      [-1.2, top[1] - 0.015, half],
      [0, top[1] - 0.015, half],
      [0, top[1] - 0.015, -half],
      [-1.2, top[1] - 0.015, -half],
      MAT.coping,
      cast,
      { shade: 0.95 },
    );
    for (let i = 0; i < n; i++) {
      const a = i * run,
        b = a + run - 0.015,
        mid = (a + b) / 2,
        // Weed climbs as far as the swell, never in a straight line.
        tide = (u) =>
          max(
            0,
            min(1, (level + 0.9 - y(u)) / 1.1 + 0.25 * (g.random() - 0.5)),
          ),
        wet = tide(mid),
        colour = blend(cast, weed, 0.75 * wet);
      // Cast by hand, patched ever since: no two squares are of one colour.
      const m = 2 * round(width / 2.2);
      for (let j = 0; j < m; j++) {
        const v0 = -half + (width * j) / m,
          v1 = v0 + width / m - (j === m / 2 - 1 ? 0.016 : 0);
        g.face(
          [a, y(a), v1],
          [b, y(b), v1],
          [b, y(b), v0],
          [a, y(a), v0],
          MAT.coping,
          blend(cast, weed, 0.85 * tide(mid)),
          { shade: 0.8 + 0.26 * g.random(), u: 9 * g.random() },
        );
      }
      g.rod(
        [a, y(a) + 0.02, -half + 0.35],
        [a, y(a) + 0.02, half - 0.35],
        0.1 + 0.04 * g.random(),
        MAT.marineTimber,
        blend(timber, weed, 0.5 * wet),
      );
      // The flanks, down to what they stand on.
      for (const s of [-1, 1]) {
        const v = s * half,
          soil = min(under(a, v + 0.3 * s), under(b, v + 0.3 * s)) - 0.5;
        if (soil > min(y(a), y(b)) - 0.1) continue;
        const q = [
          [a, soil, v],
          [b + 0.015, soil, v],
          [b + 0.015, y(b), v],
          [a, y(a), v],
        ];
        g.face(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), MAT.masonry, stone, {
          id: 1,
          mapAt: (s > 0 ? q : [q[1], q[0], q[3], q[2]]).map(([u, h]) => [
            70 + u,
            h - slip.toe[1],
          ]),
        });
        g.face(
          [a, y(a) + 0.16, v + 0.14],
          [b, y(b) + 0.16, v + 0.14],
          [b, y(b) + 0.16, v - 0.14],
          [a, y(a) + 0.16, v - 0.14],
          MAT.coping,
          colour,
          { shade: 0.94 },
        );
        for (const e of [-0.14, 0.14]) {
          const k = [
            [a, y(a) - 0.1, v + e],
            [b, y(b) - 0.1, v + e],
            [b, y(b) + 0.16, v + e],
            [a, y(a) + 0.16, v + e],
          ];
          g.face(
            ...(e > 0 ? k : [k[1], k[0], k[3], k[2]]),
            MAT.coping,
            colour,
            { shade: 0.86 },
          );
        }
      }
    }
  });
  return g.finish();
}
function blend(a, b, t) {
  const c = (k) =>
    round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t) << k;
  return c(16) | c(8) | c(0);
}

export function castSlipway(slip, ground, level, known, shade) {
  if (!slip) return [];
  const id = "scivolo",
    { ux, uz, long } = axis(slip),
    at = (t) => [slip.top[0] + ux * long * t, slip.top[2] + uz * long * t],
    key = JSON.stringify([
      slip,
      level,
      [0, 0.25, 0.5, 0.75, 1].map((t) => round(20 * ground(...at(t)))),
    ]);
  shade?.(...at(0.5), long / 2, 0.3, slip.width / 2, atan2(-uz, ux));
  return [
    {
      h: { id, x: 0, z: 0, angle: 0, w: 1, d: 1, stair: true },
      y: 0,
      key,
      mesh: known?.[id] === key ? null : build(slip, ground, level),
    },
  ];
}
