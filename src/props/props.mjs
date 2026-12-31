// Objects modelled one by one and set down by hand: what is in a set, how its
// file is read, and where each thing stands. tools/props.py makes the files.
import { lamps } from "./lamplight.mjs";
import { frame } from "../streets/lot.mjs";
import { onStairs, pieces } from "../streets/stairs.mjs";
import { hashCell } from "../land/landform.mjs";
import { plate } from "../land/plate.mjs";
import { rockOf } from "../land/lithology.mjs";
import { belongings, reach } from "../buildings/coast-house.mjs";
const { PI, atan2, floor, hypot, max } = Math;

export const sets = {
  terrace: [
    "cushion",
    "dining_chair",
    "dining_table",
    "fire_table",
    "lantern",
    "lounger",
    "side_table",
    "sofa_corner",
    "sofa_middle",
    "throw",
    "tray",
  ],
  garden: [
    "agave_americana",
    "agave_attenuata",
    "aloe",
    "bowl_large",
    "bowl_small",
    "echium",
    "grass",
    "olive",
    "pumice",
    "rosemary",
  ],
};
const order = Object.entries(sets).flatMap(([set, names]) =>
  names.map((name) => ({ set, name })),
);
export const kindOf = new Map(order.map(({ name }, i) => [name, i]));
export const thing = (k) => order[k];
// Kind, x, y, z, turn, scale, how far it leans along x and z, chance.
export const STRIDE = 9;

// A file of tools/props.py: arrays that point into the buffer.
export function unpackSet(buffer) {
  const size = new Uint32Array(buffer, 0, 1)[0],
    { names, sizes } = JSON.parse(
      new TextDecoder().decode(new Uint8Array(buffer, 4, size)),
    );
  let at = 4 + size;
  const take = (Kind, n) => {
    const a = new Kind(buffer, at, n);
    at += (a.byteLength + 3) & ~3;
    return a;
  };
  return Object.fromEntries(
    sizes.map(([n, m], i) => [
      names[i],
      {
        position: Float32Array.from(take(Int16Array, 3 * n), (v) => v * 1e-4),
        uv: take(Uint16Array, 2 * n),
        normal: take(Int8Array, 4 * n),
        index: take(Uint16Array, m),
      },
    ]),
  );
}

// What somebody plants around a stair on a dry coast: size, and half its width.
const bed = [
  ["agave_americana", 0.75, 0.55],
  ["agave_attenuata", 0.8, 0.5],
  ["aloe", 0.85, 0.5],
  ["echium", 0.9, 0.5],
  ["rosemary", 0.8, 0.55],
  ["grass", 1, 0.35],
];

const at = (world, x, y, z) => {
  const [a, b] = world(x, z);
  return [a, y, b];
};

export function setOut(s, district, surfaceAt, foot) {
  const out = [],
    light = lamps();
  const put = (name, x, y, z, turn, scale = 1, ex = 0, ez = 0, chance = 0.5) =>
    out.push(kindOf.get(name), x, y, z, turn, scale, ex, ez, chance);
  for (const { h, y } of district) {
    if (h.stair || h.style !== 6) continue;
    const { world } = frame(h),
      [cx, cz] = world(0, 0),
      [ax, az] = world(0, 1),
      yaw = atan2(ax - cx, az - cz);
    belongings(h).forEach(([name, x, up, z, turn = 0, scale = 1], i) => {
      const [a, b] = world(x, z);
      if (name === "lantern") light.put("lantern", a, y + up + 0.2, b);
      if (name === "fire_table")
        for (const u of [-0.5, 0, 0.5])
          light.put("fire", ...at(world, x + u, y + up + 0.62, z));
      if (name === "olive" || name === "agave_attenuata")
        light.put("spot", ...at(world, x - 0.1, y + up + 0.12, z + 0.34));
      put(
        name,
        a,
        y + up,
        b,
        yaw + turn,
        scale,
        0,
        0,
        (hashCell(i, h.id, 5) % 1000) / 1000,
      );
    });
  }
  // Beds along a stair, in the pockets of the rock.
  const scan = rockOf(s)?.scan,
    amount = (s.growth ?? 0) / 100;
  if (scan && amount > 0.02) {
    const p = plate(s),
      on = onStairs(s.stairs),
      taken = [],
      shrubs = [],
      homes = (s.houses ?? []).map((h) => ({ h, q: frame(h) }));
    // Walls, terrace and the shade under the pool.
    const built = (x, z, r) =>
      homes.some(({ h, q }) => {
        const [a, b] = q.local(x, z);
        return (
          (Math.abs(a) < h.w / 2 + r && Math.abs(b) < h.d / 2 + r) ||
          (h.style === 6 &&
            a > reach[0] - r &&
            a < reach[1] + r &&
            b > reach[2] - r &&
            b < reach[3] + r)
        );
      });
    const edge = (axis, way) =>
      way *
      max(
        ...s.stairs.flatMap(({ points }) => points.map((q) => way * q[axis])),
      );
    const cell = 0.62,
      far = 5.5;
    if (s.stairs?.length)
      for (
        let i = floor((edge(0, -1) - far) / cell);
        i * cell < edge(0, 1) + far;
        i++
      )
        for (
          let j = floor((edge(2, -1) - far) / cell);
          j * cell < edge(2, 1) + far;
          j++
        ) {
          const r = (q) => (hashCell(i, j, s.seed + 31 * q) % 1000) / 1000,
            x = (i + r(0)) * cell,
            z = (j + r(1)) * cell;
          if (!on(x, z, far) || p.margin(x, z) < 0.6) continue;
          const near = on(x, z, 2.4);
          if (r(2) > (near ? 0.95 : 0.55) * amount) continue;
          const y = surfaceAt(x, z),
            e = 0.25,
            ex = (surfaceAt(x + e, z) - surfaceAt(x - e, z)) / (2 * e),
            ez = (surfaceAt(x, z + e) - surfaceAt(x, z - e)) / (2 * e),
            steep = hypot(ex, ez);
          if (steep > 3.3 || y < s.level + 2.2) continue;
          if (steep > 1.25 && r(3) > 0.4) continue;
          // One kind to a patch of three metres, with a guest here and there.
          const patch =
            hashCell(floor((x + z) / 3), floor((x - z) / 3), s.seed + 7) %
            bed.length;
          let [name, size, wide] =
            bed[r(4) < 0.7 ? patch : floor(bed.length * r(5))];
          // On a wall only what hangs or holds on.
          if (steep > 1.25) name = ["rosemary", "aloe", "grass"][patch % 3];
          const scale = size * (0.6 + 0.6 * r(6) * r(6) + (near ? 0.1 : 0)),
            radius = wide * scale;
          if (on(x, z, 0.7 * radius) || built(x, z, 0.3)) continue;
          if (
            taken.some(([a, b, c]) => hypot(a - x, b - z) < 0.62 * (c + radius))
          )
            continue;
          taken.push([x, z, radius]);
          // Rosemary falls downhill; the others turn as they like.
          const turn = name === "rosemary" ? atan2(-ex, -ez) : 2 * PI * r(7),
            lean = (v) => max(-0.5, Math.min(0.5, -0.35 * v));
          put(
            name,
            x,
            y - (0.07 + 0.13 * steep) * scale,
            z,
            turn,
            scale,
            lean(ex),
            lean(ez),
            r(8),
          );
          foot?.(x, z, 0.2 + 0.8 * radius, 0.7);
          if (near && radius > 0.27 && name !== "grass")
            shrubs.push([x, y, z, radius]);
        }
    // A spot at the foot of the finest shrubs, on the side of the steps.
    const lit = [];
    for (const [x, y, z, r] of shrubs.sort((a, b) => b[3] - a[3])) {
      if (lit.length >= 16) break;
      if (lit.some(([a, b]) => hypot(a - x, b - z) < 2.1)) continue;
      lit.push([x, z]);
      let best = null;
      for (const p of s.stairs.flatMap(pieces)) {
        const d = hypot(p.x - x, p.z - z);
        if (!best || d < best.d) best = { d, p };
      }
      const e = (0.75 * r + 0.12) / max(0.1, best.d),
        a = x + e * (best.p.x - x),
        b = z + e * (best.p.z - z);
      light.put("spot", a, max(surfaceAt(a, b), y) + 0.14, b);
    }
  }
  for (const stair of s.stairs ?? [])
    if (stair.lit !== 0)
      for (const p of pieces(stair))
        if (p.steps)
          for (const u of [-0.55, 0.55])
            light.put(
              "step",
              p.x + p.ux * u * p.half,
              (p.y0 + p.y1) / 2 + ((p.y1 - p.y0) / 2) * u + 0.3,
              p.z + p.uz * u * p.half,
            );
  return {
    props: out.length ? new Float32Array(out) : null,
    lamps: light.data,
  };
}
