import {
  Vector3 as V,
  CatmullRomCurve3,
  Color,
  BufferGeometry,
  Float32BufferAttribute,
} from "three";
import { blackPineGeometry } from "./black-pine.mjs";
import { bole } from "./cherry-bole.mjs";
import { formsPerSpecies } from "./arboretum.mjs";
import { hashCell } from "../land/landform.mjs";
const { sin, cos, min, max, pow, sqrt, PI, floor } = Math;
const polar = (a, d, y = 0) => new V(cos(a) * d, y, sin(a) * d);
const vertical = new V(0, 1, 0);
const bark = [0x83684b, 0x765844, 0x806758, 0x816351, 0x5d534f, 0x827262];

// One continuous stem, tapered root buttresses and forks. Coordinates
// are fractions of the mature height, independent of the terrain scale.
export function treeGeometry(form) {
  const kind = 1 + floor(form / formsPerSpecies);
  const conifer = kind === 1;
  let seed = hashCell(form, 234, 895);
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const wobble = () => rand() - 0.5;
  const vertex = [],
    normal = [],
    colour = [],
    uv = [],
    indices = [],
    blade = [],
    grade = [];
  let phase = 0;
  const twig = new Color(bark[kind]);
  function add(p, n, c, brightness, cell, u, v, bend) {
    vertex.push(p.x, p.y, p.z);
    normal.push(n.x, n.y, n.z);
    colour.push(c.r * brightness, c.g * brightness, c.b * brightness);
    const margin = cell === 15 ? 0.085 : 0.012;
    if (cell === 15) u = (kind === 4 ? 0.529 : 0) + u * 0.471;
    uv.push(
      ((cell % 4) + margin + (1 - 2 * margin) * u) * 0.25,
      1 - (floor(cell / 4) + margin + (1 - 2 * margin) * v) * 0.25,
    );
    blade.push(bend);
    // Keep species and branch age on the woody skeleton.
    grade.push(kind, phase);
  }
  function tube(nodes, base, end, sides, tone, foot = false) {
    const pine = kind === 5;
    const curved = pine && nodes.length > 2;
    const collarSize = pine && !foot && base > 0.005 ? 1.19 : 1;
    if (curved) {
      // A centripetal spline keeps each bud attachment exactly on the
      // branch, including very short, irregular apical segments.
      nodes = new CatmullRomCurve3(nodes).getPoints(
        (nodes.length - 1) * (foot ? 4 : 3),
      );
      sides += foot ? 6 : 2;
    }
    let distance = 0;
    for (let i = 1; i < nodes.length; i++)
      distance += nodes[i].distanceTo(nodes[i - 1]);
    // On black pine, the second parameter is the integer number of
    // bark scales around this branch, constant across its seam.
    if (kind === 5)
      phase = Math.max(4, Math.round(14 * Math.pow(base / 0.046, 0.67)));
    // On a cherry it says how deep a fold is; twigs have none.
    if (kind === 4) phase = 0;
    const longitudinal =
      kind === 5
        ? 0.715
        : kind === 4
          ? 0.985 / Math.max(0.018, distance)
          : 1.08;
    let axis = null,
      lift = 0;
    for (let i = 0; i < nodes.length; i++) {
      const point = nodes[i];
      const tangent = nodes[min(i + 1, nodes.length - 1)]
        .clone()
        .sub(nodes[max(0, i - 1)])
        .normalize();
      if (!axis)
        axis =
          absDot(tangent, vertical) > 0.94 ? new V(1, 0, 0) : vertical.clone();
      axis.addScaledVector(tangent, -axis.dot(tangent)).normalize();
      const perpendicular = new V().crossVectors(tangent, axis);
      const h = i / (nodes.length - 1);
      // Taper by distance on cherry forks. The short first section forms
      // the collar without adding rings or moving the flower sockets.
      if (i) lift += point.distanceTo(nodes[i - 1]);
      const lateral = kind === 4 && !foot && nodes.length === 5;
      const along = lateral ? lift / max(1e-6, distance) : h;
      const collar =
        lateral && i === 1
          ? 1.12
          : curved
            ? 1 +
              (collarSize - 1) * Math.exp(-((lift / base - 1.6) ** 2) * 0.75)
            : 1;
      const r =
        collar * (end + (base - end) * pow(1 - along, foot ? 1.27 : 0.95));
      const first = vertex.length / 3;
      for (let k = 0; k <= sides; k++) {
        const a = (2 * PI * (k % sides)) / sides;
        const n = axis
          .clone()
          .multiplyScalar(cos(a))
          .addScaledVector(perpendicular, sin(a));
        const ridge = curved
          ? 0.979 +
            0.038 * sin(5 * a + 11 * lift) +
            0.057 * sin(3 * a - 6 * lift) +
            0.021 * cos(8 * a + lift * 41)
          : 0.98 + 0.116 * sin((k % sides) * 13.97 + i * 0.31);
        const flare = foot
          ? 1 +
            max(0, 1 - 7 * point.y) *
              (pine
                ? 0.022 + 0.263 * sin(3 * a) ** 4
                : 0.18 + 0.62 * sin(3 * a) ** 4)
          : 1;
        const p = point.clone().addScaledVector(n, r * flare * ridge);
        add(
          p,
          n,
          twig,
          tone * ridge * (0.72 + 0.35 * h),
          15,
          k / sides,
          min(0.997, lift * longitudinal),
          -1,
        );
        if (i && k < sides) {
          const j = first + k,
            prior = j - sides - 1;
          indices.push(prior, prior + 1, j, j, prior + 1, j + 1);
        }
      }
    }
  }
  function absDot(a, b) {
    return Math.abs(a.dot(b));
  }
  // One attachment frame per terminal. Four RGBA texels hold all
  // orientations and colours. The same array works for any tree size.
  const shoots = [],
    sites = [],
    crown = [];
  function sprig(root, tip, a, spread, tilt, arch, tint, light) {
    phase = hashCell(shoots.length / 16, form, 947) / 4294967296;
    const turn = rand();
    const axis = tip.clone().sub(root);
    const along = axis.clone().normalize();
    const wing = polar(a + PI / 2, 1);
    wing.addScaledVector(along, -wing.dot(along)).normalize();
    wing.applyAxisAngle(along, conifer ? tilt : tilt + turn * PI * 2);
    const radius =
      kind === 5
        ? (0.365 + 0.18 * rand()) * spread
        : (conifer ? 0.077 : 0.127) *
          (0.86 + 0.28 * rand()) *
          (conifer
            ? min(1.38, 0.54 + spread * 10)
            : min(1.15, 0.62 + spread * 7.7));
    const exposure =
      light * (0.37 + 0.63 * min(1, tip.y + 1.6 * (tip.x ** 2 + tip.z ** 2)));
    shoots.push(
      root.x,
      root.y,
      root.z,
      phase,
      axis.x,
      axis.y,
      axis.z,
      arch,
      wing.x,
      wing.y,
      wing.z,
      radius,
      tint.r * exposure,
      tint.g * exposure,
      tint.b * exposure,
      kind,
    );
    sites.push([tip.x, tip.y, tip.z, phase]);
    crown.push(tip);
  }
  function roots(foot, shoulder) {
    const n = 6 + floor(3 * rand());
    for (let k = 0; k < n; k++) {
      const a = (2 * PI * k) / n + rand() * 0.16,
        b = 0.043 + 0.047 * rand();
      if (kind === 5) {
        // Begin on the actual bent spine, turn above the gravel and
        // end the tapered toe below grade. The roothold keeps the
        // original number of random draws, independent of fine splits.
        const turn = 0.32 * wobble();
        const rise = 0.007 * (1 + sin(a * 3));
        const arch = polar(a + turn, b * 0.89, 0.024 + rise);
        const heel = polar(a - turn * 0.47, b * 1.35, 0.014);
        tube(
          [
            shoulder,
            polar(a, b * 0.47, 0.041).addScaledVector(shoulder, 0.19),
            arch,
            heel,
            polar(a + turn, b * 1.68, -0.004),
            polar(a + turn * 0.42, b * 1.9, -0.088),
          ],
          foot * (0.55 + 0.1 * cos(a)),
          0.0016,
          8,
          1.08,
        );
        if (k % 2 === 0) {
          const out = a + (k % 4 === 0 ? -0.34 : 0.41);
          tube(
            [
              arch,
              polar(out, b * 1.22, 0.016),
              polar(out + turn, b * 1.51, 0.005),
              polar(out, b * 1.65, -0.049),
            ],
            foot * 0.239,
            0.0017,
            6,
            1,
          );
        }
        continue;
      }
      // The same draws as ever, so that the crown above stays the same.
      const veer = wobble();
      if (kind === 4) continue;

      tube(
        [
          new V(0, 0.08, 0),
          polar(a, b * 0.36, 0.02),
          polar(a + 0.18 * veer, b * 0.71, -0.021),
          polar(a, b, -0.124),
        ],
        foot * 0.59,
        0.002,
        5,
        0.86,
      );
    }
  }
  const stem = [];
  function cherryBole(lean) {
    let own = hashCell(form, 71, 402);
    const draw = () =>
      (own = (Math.imul(own, 1664525) + 1013904223) >>> 0) / 4294967296;
    // Upright below the first limbs: it is they that lean over the water.
    for (let i = 0; i < 4; i++) {
      const k = [0.1, 0.2, 0.45, 0.8][i];
      stem[i].x *= k;
      stem[i].z *= k;
    }
    const limbs = Array.from({ length: 11 }, (_, j) => {
      const t = j / 11;
      return [
        stem[1 + floor((0.285 + 0.707 * t) * 10)].y,
        2.4 * j + lean,
        0.026 - 0.014 * t,
      ];
    });
    const old = new Color(0x625e57);
    const wood = bole(stem, 0.041, 0.004, limbs, draw);
    const first = vertex.length / 3;
    for (const [i, { p, n, hollow, y }] of wood.skin.entries()) {
      // Never zero: the shader tells the bole from the limbs by it.
      phase = max(0.02, hollow);
      const k = i % (wood.sides + 1);
      add(p, n, old, 1, 15, k / wood.sides, min(0.997, max(0, y) * 1.08), -1);
      if (i > wood.sides && k < wood.sides) {
        const j = first + i,
          prior = j - wood.sides - 1;
        indices.push(prior, prior + 1, j, j, prior + 1, j + 1);
      }
    }
    phase = 0;
    for (const { a, reach, girth } of wood.roots) {
      const veer = draw() - 0.5,
        // They dive soon: beyond the bed there is a kerb and a lane.
        far = 0.003 + 0.005 * draw();
      tube(
        [
          polar(a, reach * 0.72, 0.004),
          polar(a + 0.1 * veer, reach * 0.9, 0.001),
          polar(a + 0.5 * veer, reach + far * 0.3, -0.005),
          polar(a + 0.7 * veer, reach + far * 0.7, -0.012),
          polar(a + 0.4 * veer, reach + far * 1.1, -0.022),
        ],
        girth * 0.62,
        0.002,
        7,
        1,
      );
    }
  }
  if (kind === 5) {
    blackPineGeometry(form % formsPerSpecies, { tube, roots, sprig, rand });
  } else if (conifer) {
    const h0 = 0.1 + 0.16 * rand(),
      slope = 0.18 * wobble(),
      arc = 0.18 * wobble();
    const stemAt = (t) =>
      new V(t * slope + sin(PI * t) * arc * 0.18, t, t * arc);
    for (let i = -1; i <= 16; i++) stem.push(stemAt(i / 16));
    tube(stem, 0.019, 0.0012, 9, 1.13, true);
    roots(0.022);
    const colour = new Color([0x436745, 0x426756, 0x4d693c][form % 3]);
    const lean = PI * 2 * rand();
    let a = 2 * PI * rand();
    for (let j = 0; j < 14; j++) {
      const whorl = 4 + floor(3.2 * rand());
      for (let k = 0; k < whorl; k++) {
        a += (2 * PI) / whorl + wobble() * 0.35;
        const t = (j + 0.75 * rand()) / 14;
        const root = stemAt(h0 + (0.994 - h0) * t);
        const radius =
          (0.025 + 0.186 * pow(1 - t, 0.83)) *
          (0.64 + 0.56 * rand()) *
          (1 + cos(lean - a) * 0.16);
        const down = (-0.14 + 0.65 * t * t + 0.36 * wobble()) * radius;
        const mid = root
          .clone()
          .add(
            polar(
              a + 0.1 * wobble(),
              0.55 * radius,
              down * 0.55 - 0.058 * radius,
            ),
          );
        const tip = root.clone().add(polar(a, radius, down));
        const width = 0.012 + 0.239 * radius;
        const tint = colour
          .clone()
          .lerp(new Color(0x94a954), 0.17 * rand() + 0.135 * t)
          .multiplyScalar(0.82 + rand() * 0.61);
        if (j < 10)
          tube([root, mid, tip], 0.0068 * (1 - 0.63 * t), 0.001, 3, 0.84);
        sprig(
          root,
          tip,
          a,
          width,
          wobble(),
          -0.035 * radius,
          tint,
          0.76 + 0.42 * t,
        );
        for (let l = 0; l < 5; l++) {
          const f = 0.24 + l * 0.127;
          const base =
            f < 0.55
              ? root.clone().lerp(mid, f / 0.55)
              : mid.clone().lerp(tip, (f - 0.55) / 0.45);
          const turn = (l % 2 ? 1 : -1) * (0.59 + rand() * 0.69);
          const size =
            (0.33 + rand() * 0.28) * (radius + 0.048) * (1 - 0.4 * f);
          const end = base
            .clone()
            .add(polar(a + turn, size, size * (wobble() - 0.32 + 0.53 * t)));
          sprig(
            base,
            end,
            a + turn,
            0.013 + 0.37 * size,
            0.96 * wobble() + 0.21 * turn,
            size * 0.09,
            tint,
            0.79 + 0.37 * t + 0.21 * rand(),
          );
        }
      }
    }
    for (let j = 0; j < 8; j++) {
      const angle = 2.4 * j;
      const root = stemAt(0.918 + 0.04 * rand());
      sprig(
        root,
        root.clone().add(polar(angle, 0.026, 0.067 + rand() * 0.024)),
        angle,
        0.023,
        0.8 * wobble(),
        0,
        colour,
        1.45,
      );
    }
  } else {
    const maple = kind === 3,
      cherry = kind === 4;
    const tone = new Color(
      (maple
        ? [0xdd6027, 0xb93317, 0xc64e1c]
        : cherry
          ? [0xffede9, 0xfff7f2, 0xffe6e7]
          : [0x718744, 0x4a7642, 0x70834a])[form % 3],
    );
    const tall = kind === 2;
    const lean = 2 * PI * rand();
    const axis = tall ? 0.12 : 0.29;
    const top = tall ? 0.83 : 0.71;
    for (let i = -1; i <= 10; i++) {
      const f = i / 10;
      stem.push(
        polar(
          lean + 0.5 * sin(f * 8) + wobble() * 0.24,
          axis * (f * 0.59 + 0.07 * sin(8 * f)),
          f * top,
        ),
      );
    }
    if (cherry) cherryBole(lean);
    else tube(stem, tall ? 0.029 : 0.038, 0.004, 10, 1.12, true);
    roots(tall ? 0.027 : 0.035);
    for (let j = 0; j < 11; j++) {
      const t = j / 11;
      const a = 2.4 * j + lean + wobble() * 0.51;
      const base = stem[1 + floor((0.285 + 0.707 * t) * 10)];
      const reach =
        (tall ? 0.265 : maple ? 0.431 : 0.412) *
        (0.73 + 0.47 * rand()) *
        (1 - 0.31 * t);
      const rise = tall
        ? 0.29 + 0.12 * rand() - 0.24 * t
        : 0.15 + 0.21 * rand() - 0.126 * t;
      const fork = [base];
      for (let l = 1; l <= 4; l++) {
        const f = l / 4;
        const point = polar(
          a + 0.19 * wobble() + 0.116 * sin(f * 3.4 + j),
          reach * pow(f, 1.26),
          rise * (0.42 * f + 0.58 * sqrt(f)) + 0.037 * wobble(),
        );
        fork.push(base.clone().add(point));
      }
      if (cherry) {
        const curve = [fork[0]];
        for (let l = 1; l < fork.length; l++) {
          const u = fork[l - 1],
            v = fork[l],
            prior = fork[Math.max(0, l - 2)],
            next = fork[Math.min(fork.length - 1, l + 1)];
          curve.push(
            u
              .clone()
              .lerp(v, 0.5)
              .multiplyScalar(1.125)
              .addScaledVector(prior, -0.0625)
              .addScaledVector(next, -0.0625)
              .add(
                polar(
                  a + 1.6,
                  0.005 * sin(l + j * 13.4),
                  0.004 * cos(l * 3.4 + j),
                ),
              ),
            v,
          );
        }
        tube(
          curve,
          (0.026 - 0.014 * t) * (1 + 0.33 * wobble()),
          0.0046,
          8,
          1.08,
        );
      } else
        tube(fork, (0.021 - 0.012 * t) * (1 + 0.33 * wobble()), 0.0018, 6, 1);
      for (let k = 0; k < 5; k++) {
        const base = fork[1 + min(3, k)],
          angle =
            a +
            (k % 2 ? 1 : -1) * (0.58 + rand() * 0.96) * (k === 4 ? 0.31 : 1);
        const L = (tall ? 0.111 : 0.18) * (0.64 + 0.81 * rand());
        const end = base
          .clone()
          .add(polar(angle, L, L * (0.23 + 0.71 * rand())));
        const node = base
          .clone()
          .lerp(end, 0.54)
          .add(polar(angle + 1.76, 0.04 * wobble(), -0.02));
        const elbow = cherry
          ? node
              .clone()
              .lerp(end, 0.5)
              .add(
                polar(
                  angle + 1.6,
                  0.0062 * sin(17 * j + 3.1 * k),
                  0.0068 * cos(j * 2.7 + k * 4),
                ),
              )
          : null;
        tube(
          cherry
            ? [
                base,
                base
                  .clone()
                  .lerp(node, 0.32)
                  .add(
                    polar(
                      angle + 1.6,
                      0.004 * cos(j + k * 6),
                      0.003 * sin(j + k),
                    ),
                  ),
                node,
                elbow,
                end,
              ]
            : [base, node, end],
          cherry ? 0.008 : 0.0066,
          cherry ? 0.0025 : 0.0012,
          cherry ? 6 : 4,
          1.19,
        );
        const tint = tone
          .clone()
          .lerp(
            new Color(cherry ? 0xffeee6 : maple ? 0xf9a728 : 0xb6b963),
            0.41 * rand(),
          )
          .multiplyScalar(0.92 + 0.41 * rand());
        const count = cherry ? 13 : 9;
        for (let l = 0; l < count; l++) {
          const r = l / count,
            angle2 = angle + 2.4 * l + wobble() * 0.53;
          const rise = (maple ? 0.058 : 0.077) * (0.12 + 1.38 * r);
          const v =
            (tall ? 0.104 : maple ? 0.124 : 0.123) * (0.56 + 0.76 * rand());
          const ratio =
            l === count - 1
              ? 0.99
              : 0.036 + (0.946 * (l + rand() * 0.73)) / count;
          const origin = !cherry
            ? node.clone().lerp(end, ratio)
            : ratio < 0.5
              ? node.clone().lerp(elbow, ratio * 2)
              : elbow.clone().lerp(end, ratio * 2 - 1);
          const tip = origin
            .clone()
            .add(polar(angle2, v, rise - 0.061 + rand() * 0.05));
          sprig(
            origin,
            tip,
            angle2,
            v * (0.414 + 0.19 * rand()),
            wobble() * 3.08,
            v * (0.059 + 0.39 * wobble()),
            tint,
            (cherry ? 0.91 : 0.93) + 0.19 * r + 0.29 * t,
          );
        }
      }
    }
  }
  // Sample the nearby sky aperture once when building a broadleaf tree.
  // The estimate is local to this prototype. Long shadows use the sun map.
  if (!conifer) {
    for (let i = 0; i < crown.length; i++) {
      const p = crown[i];
      let blocked = 0;
      for (let j = 0; j < crown.length; j++) {
        const q = crown[j],
          dy = q.y - p.y;
        if (dy < -0.03 || dy > 0.32 || i === j) continue;
        const d2 = (p.x - q.x) ** 2 + (p.z - q.z) ** 2;
        const cone = 0.084 + dy * 0.39;
        if (d2 < cone * cone)
          blocked += (1 - d2 / (cone * cone)) * (1 - dy * 2.7);
      }
      const exposure = 0.55 + 0.56 / (1 + blocked * 0.194);
      for (let j = 12; j <= 14; j++) shoots[16 * i + j] *= exposure;
    }
  }
  const g = new BufferGeometry();
  for (const [name, arr, size] of [
    ["position", vertex, 3],
    ["normal", normal, 3],
    ["color", colour, 3],
    ["uv", uv, 2],
    ["bud", blade, 1],
    ["phenology", grade, 2],
  ])
    g.setAttribute(name, new Float32BufferAttribute(arr, size));
  g.setIndex(indices);
  g.userData.shoots = new Float32Array(shoots);
  g.userData.buds = sites;
  g.computeBoundingBox();
  for (const tip of crown) g.boundingBox.expandByPoint(tip);
  // Long leaves and flowering tips extend a little past the last node.
  g.boundingBox.expandByScalar(0.042);
  return g;
}
