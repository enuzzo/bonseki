// Utilities follow the path survey. Furniture sits on dry, near-level
// sections only, clear of approach ramps, junctions and the whole eave.
import { hashCell } from "../land/landform.mjs";
import { plate } from "../land/plate.mjs";
import { plateOf } from "../render/ground-ray.mjs";
import { hollyFern, azalea } from "../plants/tea-planting.mjs";
import { channels } from "./stone-street.mjs";
import { MAT } from "../buildings/joinery.mjs";
import { streets, along } from "./neighbourhood.mjs";
import { chochin, panel } from "../shops/shop-props.mjs";
const { abs, ceil, round, min, max, hypot, sin, cos, PI, atan2 } = Math;
const { metal, concrete, stone, filament } = MAT;
const black = 0x201e26,
  iron = 0x454451,
  zinc = 0x9a9790,
  gold = 0xb08541;
const feet = (p, w) => [p.x + w * p.dz, p.z - w * p.dx];
const point = (p, w, h) => [p.x + w * p.dz, p.floor + h, p.z - w * p.dx];
const bearing = (p) => atan2(p.dx, p.dz);
// The turn of a thing that stands at the side w and faces the street.
const inward = (p, w) => atan2(-Math.sign(w) * p.dz, Math.sign(w) * p.dx);
const dry = (p) => p.free && !p.wet && !p.lifted && p.hi - p.lo < 0.027;
function dropwire(g, a, b, width, bow, steps = 9) {
  const span = (t) => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * bow,
    a[2] + (b[2] - a[2]) * t,
  ];
  let q = a;
  for (let j = 1; j <= steps; j++) {
    const p = span(j / steps);
    g.rod(q, p, width, metal, black, 4);
    q = p;
  }
  return span;
}
function grate(g, w) {
  g.box(w, -0.016, 0, 0.303, 0.035, 0.524, MAT.castIron, 0x15151c);
  for (const s of [-1, 1])
    g.box(w + 0.143 * s, 0.004, 0, 0.018, 0.009, 0.518, MAT.castIron, iron);
  for (let j = -4; j <= 4; j++)
    g.box(w, 0.005, 0.058 * j, 0.28, 0.009, 0.026, MAT.castIron, 0x655f59);
  g.box(w, 0.005, 0, 0.017, 0.01, 0.508, MAT.castIron, zinc);
}
// A utility pole of src/props/poles, and what the builder adds to it: the light
// of its lamp, and a sign in the alleys. w is how far it stands from the middle.
const SPAN = 6.18, // where the telephone cables are clamped
  WIRE = 8.77, // the grooves of the insulators on the upper arm
  lampOf = {
    // The new lamps of the city are white, the old ones still are not.
    pole_transformer: { up: 5.12, out: 1.21, hue: 0xdce9ff, power: 9.5 },
    pole_lamp: { up: 4.93, out: 1.33, hue: 0xffc27a, power: 8.6 },
  };
function utility(g, p, w, kind, chance, signboard) {
  const [x, z] = feet(p, w),
    t = Math.sign(w);
  // Its front looks at the street.
  g.object(kind, x, p.floor, z, inward(p, t), 1, chance);
  g.at(x, p.floor, z, bearing(p), () => {
    // The meter is read by who walks along the street, and a red box with an
    // extinguisher stands at the foot of one pole in three.
    if (kind !== "pole_transformer")
      g.object("meter_box", 0, 1.56, 0.145, 0, 1, chance);
    if (chance % 0.3 > 0.2)
      g.object("fire_box", 0.02 * t, 0, -0.34, -t * (PI / 2), 1, chance);
    const lamp = lampOf[kind];
    if (lamp) g.source(-t * lamp.out, lamp.up, 0, lamp.hue, lamp.power, 5.7);
    if (!signboard) return;
    for (const y of [2.489, 3.257]) {
      g.box(-0.36 * t, y, 0, 0.6, 0.05, 0.046, metal, iron);
      g.rod([0, y - 0.045, 0], [0, y + 0.045, 0], 0.325, metal, iron, 12);
    }
    panel(g, -0.42 * t, 2.871, 0, 0.488, 0.729, 62, true, true);
    g.panelLight(-0.42 * t, 2.871, 0, 0x74d9ff, 0.67, 1.62, 0.488, 0.729, true);
  });
}
// The lamp of the shopping street: two glass globes on a wine-red post.
const globes = [
  [3.25, 0.87],
  [3.8, 1.46],
];
function streetLamp(g, p, w, chance) {
  const [x, z] = feet(p, w);
  g.object("street_lamp_globes", x, p.floor, z, inward(p, w), 1, chance);
  for (const [up, out] of globes)
    g.source(...point(p, w - Math.sign(w) * out, up), 0xffe3b4, 4.6, 4.9);
}
// From pole to pole: the bundle of the telephones, and higher up, from one arm
// to the next, the three wires of the current.
function lines(g, a, b, arms) {
  const far = hypot(b[0] - a[0], b[2] - a[2]);
  g.span(
    "cable_span",
    [a[0], a[1] + SPAN, a[2]],
    [b[0], b[1] + SPAN, b[2]],
    10,
  );
  for (const [from, to] of arms)
    dropwire(g, from, to, 0.014, 0.0011 * far * far, 14);
}
function lanternString(g, p, r, n, red, arch) {
  const h = arch ? 3.548 : 3.446;
  for (const s of [-1, 1])
    g.object("pole_steel", ...point(p, s * r, 0), bearing(p), h / 4.6);
  // Three equal lamps put equal kinks in the line at their collars.
  // Connecting load points with straight segments keeps every pendant
  // on the cable instead of sampling an unseen smooth curve between rods.
  const c = g.isolated(9, () => {
    const span = dropwire(
      g,
      point(p, -r, h - 0.081),
      point(p, r, h - 0.081),
      arch ? 0.026 : 0.019,
      arch ? 0.11 : 0.258,
      arch ? 9 : n + 1,
    );
    if (!arch)
      g.at(p.x, p.floor, p.z, bearing(p), () => {
        for (const sign of [-1, 1]) {
          const x = r * sign;
          g.rod([x, h - 0.133, 0], [x, h - 0.038, 0], 0.091, metal, iron, 10);
          g.box(
            x - sign * 0.036,
            h - 0.081,
            0,
            0.097,
            0.045,
            0.089,
            metal,
            0x80654a,
          );
          g.rod(
            [x - sign * 0.056, h - 0.081, -0.051],
            [x - sign * 0.056, h - 0.081, 0.051],
            0.024,
            metal,
            zinc,
            6,
          );
        }
      });
    return span;
  });
  if (arch) {
    g.at(p.x, p.floor, p.z, bearing(p), () => {
      g.box(0, h - 0.255, 0, 2 * r, 0.084, 0.093, metal, 0x6f221d);
      g.box(0, h - 0.917, 0, 2 * r, 0.059, 0.085, metal, 0x6f221d);
      panel(g, 0, h - 0.577, 0, 2 * r - 0.087, 0.553, 58, true, true);
      g.source(0, h - 0.544, 0.135, 0xff9f6f, 1.73, 2.113);
      for (let j = -3; j <= 3; j++)
        g.box(
          j * r * 0.256,
          h - 0.935,
          0,
          0.077,
          0.064,
          0.091,
          filament,
          0xffdd94,
        );
    });
  } else {
    for (let i = 1; i <= n; i++) {
      const [x, y, z] = c(i / (n + 1)),
        len = i % 2 ? 0.183 : 0.208;
      g.isolated(1, () => {
        g.rod([x, y, z], [x, y - len, z], 0.012, metal, black, 6);
        g.rod([x, y + 0.016, z], [x, y - 0.027, z], 0.05, metal, 0x65504a, 8);
        g.rod([x, y - 0.027, z], [x, y - 0.035, z], 0.048, metal, gold, 8);
        g.rod(
          [x, y - len + 0.039, z],
          [x, y - len + 0.006, z],
          0.031,
          metal,
          iron,
          6,
        );
      });
      g.at(x, y - len - 0.193, z, bearing(p) + 0.3 * sin(9 * i + p.x), () =>
        chochin(
          g,
          0,
          0,
          0,
          0.134,
          red ? 0xff7a6c : 0xffb052,
          red ? "chochin_red_small" : "chochin_round",
          (i % 5) / 4,
        ),
      );
    }
  }
}

// Cut the stone on the plane of the board rather than square to the
// centreline. Slanted exits have a slightly longer kerb on one side.
function kerbPoint(p, width, offset, plane) {
  const [x, z] = feet(p, width);
  let t = offset;
  if (plane.hx - abs(p.x) <= 0.001 && abs(p.dx) > 0.25)
    t = (Math.sign(p.x) * plane.hx - x) / p.dx;
  else if (plane.hz - abs(p.z) <= 0.001 && abs(p.dz) > 0.25)
    t = (Math.sign(p.z) * plane.hz - z) / p.dz;
  return [
    max(-plane.hx, min(plane.hx, x + t * p.dx)),
    max(-plane.hz, min(plane.hz, z + t * p.dz)),
  ];
}

// Low stones are stopped short of all junctions and approaches.
// The two ends use the actual road tangents and the edited ground.
function curbs(g, q, r, bed, valid, tangents) {
  const count = Math.max(2, round(0.7 / q[1].at));
  const top = r < 1.17 ? 0.031 : 0.053;
  function end(p, s, offset) {
    // Only the first block after the setback is trimmed. Moving a
    // second one would create two superimposed tops at the same grade.
    for (const [at, d, stop] of tangents) {
      const gap = p.at - at;
      if (
        gap * offset > 0 &&
        abs(gap) >= stop &&
        abs(gap) < stop + count * q[1].at
      )
        offset += Math.sign(gap) * d - gap;
    }
    return [
      [-0.039, -0.021],
      [-0.039, top - 0.012],
      [-0.023, top],
      [0.048, top],
      [0.092, 0.014],
      [0.115, -0.022],
    ].map(([u, v]) => {
      const [X, Z] = kerbPoint(p, s * (r + u), offset, plateOf(bed));
      return [X, bed(X, Z) + v, Z];
    });
  }
  g.isolated(0, () => {
    for (let i = 0; i < q.length - 1; i += count) {
      const last = min(i + count, q.length - 1);
      const left = q[i],
        right = q[last];
      const mid = q[(i + last) >> 1];
      if (
        !valid(left, r + 0.119, 0.064) ||
        !valid(right, r + 0.119, 0.064) ||
        !valid(mid, r + 0.119, 0.064)
      )
        continue;
      if (
        abs(right.floor - left.floor) > 0.037 ||
        left.dx * right.dx + left.dz * right.dz < 0.995
      )
        continue;
      for (const s of [-1, 1]) {
        const a = end(left, s, 0.004),
          b = end(right, s, -0.004);
        if (hypot(a[1][0] - b[1][0], a[1][2] - b[1][2]) < 0.084) continue;
        const id = g.random();
        const face = (A, B, C, D, shade) => {
          if (s < 0) [A, C] = [C, A];
          g.face(A, B, C, D, MAT.kerb, 0xa7a093, { id, shade });
        };
        for (let j = 1; j < a.length; j++)
          face(
            a[j - 1],
            b[j - 1],
            b[j],
            a[j],
            j === 2 ? 1.37 : j === 3 ? 0.97 : 0.56,
          );
        for (let j = 2; j < a.length; j++) {
          face(a[0], a[j - 1], a[j], null, 0.414);
          face(b[0], b[j], b[j - 1], null, 0.414);
        }
      }
    }
  });
}

// River walks are attached to the bank, independent of the shops.
// Each side can be cut by a new junction, a pier or a change in grade.
// A view from the open water, composed relative to the last crossing.
// Use only complete lantern strings on the same axis as a through bridge.
// A shortened quay, filled canal or house in the sightline removes it.
function lookout(q, road, points, w, clear, bed, sea, views) {
  if (points.length < 5) return;
  for (const dir of [1, -1]) {
    const outlet = dir > 0 ? q[0] : q.at(-1);
    if (!outlet.outlet) continue;
    const head = dir > 0 ? points[0] : points.at(-1);
    const cross = dir > 0 ? road.cuts[1] : road.cuts.at(-2);
    if (!cross || cross.node.degree !== 4) continue;
    const gap = dir * (head.at - cross.at);
    if (gap <= 0 || gap >= 5.3) continue;
    if (outlet.dx * head.dx + outlet.dz * head.dz < 0.999) continue;
    const approach = abs(cross.at - outlet.at);
    if (approach < 8.6) continue;
    const { x, z } = cross.node;
    const place = (along, side, height) => [
      x + dir * along * head.dx + Math.sign(w) * side * head.dz,
      head.floor + height,
      z + dir * along * head.dz - Math.sign(w) * side * head.dx,
    ];
    const eye = place(-8.55, abs(w) + 2.145, 3.18);
    if (bed(eye[0], eye[2]) >= sea) continue;
    const target = place(6.45, 0.96, 1.08);
    let open = true;
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const u = eye[0] + (target[0] - eye[0]) * t;
      const v = eye[2] + (target[2] - eye[2]) * t;
      if (!clear(u, v, 0.25) || bed(u, v) > head.floor + 0.8) {
        open = false;
        break;
      }
    }
    if (open)
      views.push({
        approach,
        posts: points.length,
        eye,
        target,
        pin: place(4.45, 0.66, 1.08),
      });
  }
}

function quay(g, state, q, r, bed, valid, clear, foot, road, views) {
  function rail(points, w) {
    if (points.length < 3) return;
    lookout(q, road, points, w, clear, bed, state.level, views);
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        pt = (y) => point(p, w, y);
      const high = i % 4 === 0 && (i >= 4 || points.length > 4);
      const [x, , z] = pt(0);
      g.rod(pt(-0.07), pt(0.14), 0.13, concrete, 0x776b62);
      g.rod(
        pt(0.1),
        pt(high ? 2.54 : 0.97),
        high ? 0.072 : 0.053,
        metal,
        0x343338,
        6,
      );
      g.rod(pt(0.94), pt(0.994), 0.08, metal, gold, 6);
      foot(x, z, 0.159, 0.59, 0.117);
      if (i === 0 || i === points.length - 1) {
        // Marker at the two ends of the bank. Leave the post and
        // catenary in place, the cap surrounds the upright.
        g.rod(pt(0.92), pt(0.99), 0.206, metal, iron, 8);
        g.rod(pt(0.974), pt(1.241), 0.158, MAT.paper, 0xffb061, 8, 1.18);
        g.rod(pt(1.234), pt(1.28), 0.227, metal, iron, 8, 0.55);
        g.rod(pt(1.28), pt(1.32), 0.072, metal, gold, 6);
        g.source(...pt(1.102), 0xff9254, 5.3, 4.7);
      }

      if (i === 0) continue;
      for (const h of [0.16, 0.49, 0.89])
        g.rod(
          point(points[i - 1], w, h),
          pt(h),
          h > 0.8 ? 0.065 : 0.032,
          metal,
          h > 0.8 ? 0x77362d : iron,
        );
      if (high) {
        const a = point(points[i - 4], w, 2.5);
        const strand = dropwire(g, a, pt(2.5), 0.016, 0.26, 12);
        for (let j = 1; j <= 4; j++) {
          const [u, v, t] = strand(j / 5);
          const A = (h) => [u, v - h, t];
          g.rod(A(0), A(0.078), 0.016, metal, iron);
          g.rod(A(0.061), A(0.088), 0.273, metal, 0x593a31, 8);
          g.rod(
            A(0.085),
            A(0.408),
            0.272,
            MAT.paper,
            j % 3 ? 0xff6564 : 0xffd284,
            8,
            0.5,
          );
          g.rod(A(0.402), A(0.428), 0.145, metal, black, 8);
          if (j === 1 || j === 3)
            g.source(...A(0.285), j === 3 ? 0xffaf65 : 0xff4340, 3.12, 5.8);
        }
      }
    }
  }
  // Survey again on the water side. A T junction facing inland
  // interrupts the railing but should not open a hole in the quay.
  function revetment(s) {
    const near = s * (r + 1.78),
      far = s * (r + 2.57);
    let start;
    const blocks = [0x787777, 0x806f60, 0x64605a, 0x827b70, 0x626164, 0x817973];
    function endBed(p, direction) {
      // Return the wall into the landing. A low stone and a single pot
      // terminate the walk, always outside the path of a pedestrian.
      const side = s * (r + 1.846),
        t = direction * 0.936;
      const [x, z] = feet(p, side);
      const u = x + p.dx * t,
        v = z + p.dz * t;
      if (
        !clear(u, v, 0.44) ||
        state.garden?.some(([, x, z]) => hypot(u - x, v - z) < 0.88)
      )
        return;
      for (const w of [-0.36, 0, 0.36]) {
        for (const h of [-0.32, 0, 0.32]) {
          if (
            abs(
              bed(u + w * p.dz + h * p.dx, v - w * p.dx + h * p.dz) - p.floor,
            ) > 0.037
          )
            return;
        }
      }
      g.at(u, p.floor, v, bearing(p), () => {
        g.box(0, 0.068, 0, 0.764, 0.212, 0.738, MAT.cutStone, 0x64544c);
        g.box(0, 0.185, 0, 0.798, 0.042, 0.776, MAT.cutStone, 0x786357);
        g.box(0, 0.222, 0, 0.804, 0.048, 0.783, MAT.cutStone, 0xaba091);
        g.at(0, 0.245, 0, PI * 0.48, () => {
          if ((x + z) * direction < 0) azalea(g, 1.08, s > 0);
          else hollyFern(g, 1.23);
        });
      });
      foot(u, v, 0.676, 0.27, 0.39);
    }
    function build(end) {
      if (!start || end.at - start.at < 1.6) return;
      const len = hypot(end.x - start.x, end.z - start.z);
      endBed(start, -1);
      endBed(end, 1);
      g.at(
        start.x,
        start.floor,
        start.z,
        atan2(end.x - start.x, end.z - start.z),
        () => {
          // Dark mortar behind the joints, then courses with staggered beds.
          g.box(
            s * (r + 2.095),
            -0.758,
            len * 0.5,
            0.962,
            1.48,
            len,
            stone,
            0x39362f,
          );
          // A course of setts closes the ground left bare between the slabs of
          // the walk and the coping.
          const setts = max(1, round(len / 0.43));
          for (let j = 0; j < setts; j++)
            g.box(
              s * (r + 1.6),
              -0.02 + 0.004 * sin(j * 7.3),
              ((j + 0.5) * len) / setts,
              0.37,
              0.1,
              len / setts - 0.012,
              MAT.cutStone,
              blocks[(j * 5 + 1) % blocks.length],
              0.86,
            );
          for (let i = 0; i < 5; i++) {
            const cap = !i;
            const depth = cap ? 0.884 : 0.395,
              h = cap ? 0.151 : 0.325;
            const n = max(1, round(len / (cap ? 1.13 : 0.77)));
            const d = len / n;
            const face = far + s * (cap ? 0.092 : 0.03 + 0.064 * (i - 1));
            const y = cap ? -0.025 : -0.101 - (i - 0.5) * h;
            const shift = i % 2 ? 0.5 : 0;
            for (let j = 0; j < n + shift; j++) {
              const l = max(0, (j - shift) * d),
                u = min(len, (j + 1 - shift) * d);
              const c =
                blocks[(i * 3 + j * 5 + round(start.at)) % blocks.length];
              const lip = cap ? 0 : 0.012 * sin(j * 9.17 + i * 2.7);
              g.box(
                face + s * (lip - depth * 0.5),
                y,
                (l + u) * 0.5,
                depth,
                h - 0.009,
                u - l - 0.014,
                MAT.cutStone,
                cap ? 0x858171 : c,
                cap ? 0.89 : 1.04 - i * 0.105,
              );
              if (i === 2 && j % 5 === 3 && u - l > 0.27) {
                // A ceramic outlet with a dark recess in the middle.
                const at = (d) => [face + s * d, y, (l + u) * 0.5];
                g.rod(at(-0.02), at(0.061), 0.14, MAT.castIron, 0x684d39, 8);
                g.rod(at(0.061), at(0.062), 0.102, stone, 0x140e0e, 8);
              }
            }
          }
        },
      );
    }
    for (let i = 0; i <= q.length; i++) {
      const p = q[i],
        onBank =
          p &&
          dry(p) &&
          clear(...feet(p, near), 0.21) &&
          clear(...feet(p, far), 0.24) &&
          abs(bed(...feet(p, near)) - p.floor) < 0.05 &&
          plateOf(bed).margin(...feet(p, far)) > 0.4 &&
          bed(...feet(p, far)) < state.level - 0.15;
      if (
        start &&
        (!onBank ||
          abs(start.floor - p.floor) > 0.018 ||
          p.dx * start.dx + p.dz * start.dz < 0.99999)
      ) {
        build(q[i - 1]);
        start = null;
      }
      if (onBank && !start) start = p;
    }
  }
  for (const s of [-1, 1]) {
    revetment(s);
    let run = [];
    const w = s * (r + 1.24);
    const step = Math.max(1, round(1.48 / q[1].at));
    for (let i = 0; i < q.length; i += step) {
      const p = q[i],
        [x, z] = feet(p, w),
        [a, b] = feet(p, w + 3.45 * s);
      const last = run.at(-1);
      const usable =
        valid(p, 0, 1.51) &&
        clear(x, z, 0.23) &&
        plateOf(bed).margin(a, b) > 0 &&
        abs(bed(x, z) - p.floor) < 0.045 &&
        bed(a, b) < state.level - 0.06;
      if (
        !usable ||
        (last &&
          (p.dx * last.dx + p.dz * last.dz < 0.995 ||
            abs(p.floor - last.floor) > 0.055))
      ) {
        rail(run, w);
        run = [];
      }
      if (usable) run.push(p);
    }
    rail(run, w);
  }
}

// Stripes of a Japanese crossing: 45 cm of paint, 45 of road, two millimetres thick.
function zebra(g, half) {
  const count = Math.floor((2 * half - 0.2 + 0.45) / 0.9);
  for (let j = 0; j < count; j++) {
    const x = (j - (count - 1) * 0.5) * 0.9;
    g.box(x, 0.003, 0, 0.45, 0.004, 2.4, MAT.marking, 0xd2d4d1);
  }
}
// Round the convex footpath, leaving both streets open. Derive a
// local basis from the edited arms. Joint grade and curvature must agree
// before any work on the ground mask, rain or stonework.
function kerbReturns(network, paths, bed, clear, level) {
  const paved = new Set(
    paths
      .filter((p) => p.paving === 3 && !p.bridge && p.width > 2.6)
      .map((p) => p.id),
  );
  const result = [];
  for (const node of network.nodes) {
    if (
      node.degree !== 4 ||
      node.arms.length !== 2 ||
      !node.arms.every((a) => paved.has(a.id))
    )
      continue;
    const floor = bed(node.x, node.z);
    if (floor < level + 0.23) continue;
    const radius = 0.56;
    const axes = node.arms.map((arm, i) => {
      const road = network.roads.get(arm.id);
      const r = node.arms[1 - i].width / 2;
      const d = r + radius + 0.23;
      if (min(arm.at, road.length - arm.at) < d) return;
      const [u, v] = along(road, arm.at + d),
        [a, b] = along(road, arm.at - d);
      if (hypot(u - a, v - b) < 2 * d - 0.0003) return;
      return { x: (u - a) / (2 * d), z: (v - b) / (2 * d), r };
    });
    const [a, b] = axes;
    if (!a || !b || abs(a.x * b.x + a.z * b.z) > 0.0005) continue;
    const corners = [];
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const x = a.x * sx,
          z = a.z * sx,
          u = b.x * sz,
          v = b.z * sz;
        const c = node.x + x * (a.r + radius) + u * (b.r + radius),
          d = node.z + z * (a.r + radius) + v * (b.r + radius);
        const place = (w, h) => [c - w * x - h * u, d - w * z - h * v];
        if (
          [
            [0, 0],
            [radius, 0],
            [0, radius],
            [radius * 0.73, radius * 0.73],
          ].every((o) => {
            const [m, n] = place(...o);
            return clear(m, n, 0.15) && abs(bed(m, n) - floor) < 0.012;
          })
        )
          corners.push({ node, c, d, x, z, u, v, radius, floor, place });
      }
    // Both sides of an approach meet the same setback.
    if (corners.length === 4) result.push(...corners);
  }
  return result;
}
// The last straight kerbstone touches the tangent of four sawn wedges.
// Face normals use the handedness of each corner, including mirror images.
function turnKerb(g, { x, z, u, v, radius: r, floor, place }) {
  const mirror = x * v - z * u < 0;
  const point = (angle, d, h) => {
    const [a, b] = place(d * cos(angle), d * sin(angle));
    return [a, floor + h, b];
  };
  function panel(t0, t1, profile, id, col) {
    for (let i = 1; i < profile.length; i++) {
      const [d, y, shade] = profile[i - 1],
        [e, w] = profile[i];
      let a = point(t0, d, y),
        b = point(t1, d, y),
        c = point(t1, e, w),
        f = point(t0, e, w);
      // Top is wound from smaller to larger radius.
      if (mirror) [b, f] = [f, b];
      g.face(a, b, c, f, MAT.kerb, col, { id, shade });
    }
  }
  for (let i = 0; i < 4; i++) {
    const t = (i * PI) / 8 + 0.006,
      id = g.random();
    const profile = [
      [r - 0.116, -0.024, 0.62],
      [r - 0.116, 0.031, 0.95],
      [r - 0.101, 0.053, 1.14],
      [r + 0.019, 0.053, 1.46],
      [r + 0.04, 0.031, 0.6],
      [r + 0.04, -0.026],
    ];
    for (let j = 0; j < 3; j++)
      panel(
        t + (j * (PI / 8 - 0.012)) / 3,
        t + ((j + 1) * (PI / 8 - 0.012)) / 3,
        profile,
        id,
        i % 3 ? 0xa9a298 : 0x9b9891,
      );
  }
}
function roundCorner(mask, { c, d, x, z, u, v, radius }, plane) {
  const [n, rows] = plane.map(1024),
    scale = n / plane.width;
  const span = radius + 0.41,
    low = (t) => max(0, Math.floor((t - span) * scale)),
    high = (t, count) => min(count, ceil((t + span) * scale));
  // Positive inside the asphalt. The same signed distance drives the
  // road surface, the thin strip of water in its gutter and reflection.
  for (let j = low(d + plane.hz); j < high(d + plane.hz, rows); j++)
    for (let i = low(c + plane.hx); i < high(c + plane.hx, n); i++) {
      const dx = c + plane.hx - (i + 0.5) / scale,
        dz = d + plane.hz - (j + 0.5) / scale;
      const a = dx * x + dz * z,
        b = dx * u + dz * v;
      if (a <= 0 || b <= 0 || a > span || b > span) continue;
      const k = 4 * (i + n * j) + 1;
      const margin = hypot(a, b) - radius;
      const blend = min(1, (span - max(a, b)) / 0.23);
      mask[k] += round(blend * max(0, 255 * (0.5 + margin / 4.6) - mask[k]));
    }
}

export function streetDetails(g, state, bed, plots, foot, mask, views = []) {
  if (!g || !state.paths.some((v) => v.paving >= 3)) return;
  const plane = plate(state);
  const network = streets(state.paths, plane);
  const clear = (x, z, r) =>
    plane.margin(x, z) > r && !plots.some((f) => f.covers(x, z, r));
  const turns = new Map();
  g.isolated(0, () => {
    for (const corner of kerbReturns(
      network,
      state.paths,
      bed,
      clear,
      state.level,
    )) {
      roundCorner(mask, corner, plane);
      turnKerb(g, corner);
      turns.set(corner.node, corner.radius);
    }
  });
  return function furnish(path, q) {
    const road = network.roads.get(path.id);
    if (!road || road.length < 4 || q.length < 2) return;
    const L = road.length,
      r = path.width / 2,
      step = q[1].at;
    const sample = (at) => q[max(0, min(q.length - 1, round(at / step)))];
    const alley = r < 1.17,
      poleLine = r + (alley ? 0.116 : 0.189);
    const valid = (p, width, space, kerb = false) => {
      if (
        !p ||
        !dry(p) ||
        road.cuts.some(
          (c) =>
            !(
              kerb &&
              c.node.degree === 1 &&
              plane.margin(c.node.x, c.node.z) <= 0.001
            ) &&
            abs(c.at - p.at) <
              space + Math.max(...c.node.arms.map((a) => a.width * 0.5)),
        )
      )
        return false;
      for (const w of width ? [width, -width] : [0]) {
        const [x, z] = kerb ? kerbPoint(p, w, 0, plane) : feet(p, w);
        const blocked = kerb
          ? plots.some((f) => f.covers(x, z, 0.11))
          : !clear(x, z, 0.11);
        if (blocked || abs(bed(x, z) - p.floor) > 0.017) return false;
      }
      return true;
    };
    function paint(p, operation) {
      g.at(p.x, p.floor, p.z, bearing(p), operation);
    }
    function spaceFor(p, side) {
      for (const s of side ? [side] : [-1, 1]) {
        const [x, z] = feet(p, poleLine * s);
        if (!clear(x, z, 0.854)) return false;
      }
      return true;
    }
    function post(p, s) {
      const [x, z] = feet(p, poleLine * s);
      foot(x, z, 0.258, 0.645, 0.258);
    }
    const edging = (p, width, space) => valid(p, width, space, true);
    if (path.paving === 4)
      return channels(g, q, r, bed, edging, foot, (p, w) =>
        kerbPoint(p, w, 0, plane),
      );
    const tangents = road.cuts
      .filter((c) => turns.has(c.node))
      .map((c) => [
        c.at,
        turns.get(c.node) +
          c.node.arms.find((a) => a.id !== path.id).width * 0.5,
        0.064 + max(...c.node.arms.map((a) => a.width * 0.5)),
      ]);
    curbs(g, q, r, bed, edging, tangents);
    if (r > 1.3 && path.rail)
      g.isolated(0, () =>
        quay(g, state, q, r, bed, valid, clear, foot, road, views),
      );
    // A turn interrupts the overhead run. No wire may jump a shorter
    // path across an edited block or pass through an existing building.
    let prev = null;
    const side = (path.id % 2 ? 1 : -1) * (alley ? -1 : 1);
    const count = Math.max(2, ceil(L / (alley ? 11.02 : 10.25)));
    for (let i = 0; i < count; i++) {
      // Whoever sets a pole and finds a door there moves a step along.
      const aim = 3.358 + ((L - 6.716) * i) / (count - 1),
        p =
          L >= 10.22 &&
          [0, 1, -1, 2, -2, 3, -3]
            .map((step) => sample(aim + step))
            .find((q) => valid(q, poleLine, 0.924) && spaceFor(q, side));
      const w = poleLine * side;
      if (!p) continue;
      const sign = alley && i % 3 === 2,
        kind = sign
          ? "pole_plain"
          : (i + path.id) % 2
            ? "pole_lamp"
            : "pole_transformer";
      utility(g, p, w, kind, (hashCell(path.id, i, 3) % 1000) / 1000, sign);
      post(p, side);
      if (prev) {
        const [x, z] = feet(p, w),
          [a, b] = feet(prev.p, w);
        const dist = hypot(a - x, b - z);
        let join = dist > 2.66 && dist < 24 && dist > 0.92 * (p.at - prev.p.at);
        for (let j = 0; join && j <= 20; j++) {
          const t = j / 20;
          const u = a + t * (x - a),
            v = b + t * (z - b);
          join =
            clear(u, v, 0.85) && bed(u, v) < min(p.floor, prev.p.floor) + 1.4;
        }
        if (join) {
          const wired = lampOf[kind] && lampOf[prev.kind];
          lines(
            g,
            [a, prev.p.floor, b],
            [x, p.floor, z],
            wired
              ? [0.28, 0.84, 1.5].map((out) => [
                  point(prev.p, w - side * out, WIRE),
                  point(p, w - side * out, WIRE),
                ])
              : [],
          );
        }
      }
      prev = { p, kind };
    }
    // Across from the poles and halfway between them, where there is width.
    if (r > 1.43)
      for (let i = 0; i < count - 1; i += 2) {
        const p = sample(3.358 + ((L - 6.716) * (i + 0.5)) / (count - 1));
        if (!valid(p, poleLine, 0.924) || !spaceFor(p, -side)) continue;
        streetLamp(g, p, -poleLine * side, (i % 10) / 10);
        post(p, -side);
      }
    for (let i = 1; i < road.cuts.length; i++) {
      const a = road.cuts[i - 1].at,
        b = road.cuts[i].at;
      const len = b - a;
      if (len < 5.4) continue;
      if (!alley && r >= 1.43) {
        const p = sample(a + 2.826);
        if (
          len > 13.61 &&
          valid(p, r, 0.842) &&
          [-0.823, 0.823].every((d) => {
            const end = sample(p.at + d);
            return (
              dry(end) &&
              abs(end.floor - p.floor) < 0.006 &&
              p.dx * end.dx + p.dz * end.dz > 0.998
            );
          })
        )
          paint(p, () => zebra(g, r));
      } else if (len > 7.72 && r > 0.56) {
        const p = sample(a + len * (path.id % 2 ? 0.48 : 0.465));
        if (valid(p, poleLine, 1) && spaceFor(p)) {
          const arch = path.id % 2 === 0 && i % 2 === 1;
          lanternString(g, p, poleLine, 3, path.id % 2 === 0, arch);
          post(p, -1);
          post(p, 1);
        }
      }
      const repeat = max(1, round(len / 7.44));
      for (let j = 0; j < repeat; j++) {
        const p = sample(a + (len * (j + 0.609)) / repeat),
          odd = (j + path.id) % 2;
        if (!valid(p, r, 0.32)) continue;
        if (odd && r > 0.46) paint(p, () => g.object("manhole", 0, 0, 0));
        else if (r > 0.32) {
          const w = (i % 2 === 0 ? 1 : -1) * (r - 0.196);
          const [x, z] = feet(p, w);
          const y = bed(x, z);
          if (Math.abs(y - p.floor) < 0.017)
            g.at(x, y, z, bearing(p), () => grate(g, 0));
        }
      }
    }
  };
}
