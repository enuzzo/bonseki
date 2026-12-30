import { gardenGates, thresholdPlan } from "../streets/stone-street.mjs";
import { macroStart } from "../render/optics.mjs";
import { arcadeWindow } from "../shops/editions.mjs";
import { frame, shopNames } from "../streets/lot.mjs";
import { line } from "../streets/ways.mjs";
const { min, max, abs, hypot } = Math;

// Tangent and normal in world metres. Looking back reverses both axes.
// The camera follows the street or shop even after it has moved. The
// height of the landing is sampled by the renderer at selection time.
function viewpoint(name, eye, target, pin, site = null) {
  return { name, eye, target, anchor: [0.5, 0.5], pin, site };
}
function lane(path, reverse, steps, name) {
  const points = line(path);
  if (points.length < 2) return;
  const [x, z] = reverse ? points.at(-1) : points[0];
  const [a, b] = reverse ? points[0] : points.at(-1);
  const length = hypot(a - x, b - z);
  if (length < 11) return;
  const u = (a - x) / length,
    v = (b - z) / length;
  const coord = ([d, y, t]) => [
    x + d * length * u - t * v,
    y,
    z + d * length * v + t * u,
  ];
  return viewpoint(name, ...steps.map(coord), coord([0.5, 0, 0]));
}
export function storefrontView(h, corner = false) {
  const f = frame(h);
  const toWorld = ([dx, y, dz]) => {
    const [x, z] = f.world(dx, dz + f.b);
    return [x, y, z];
  };
  const n = shopNames[h.shop],
    s = h.corner;
  const pair = h.shop === 4;
  const shots =
    corner && s
      ? pair
        ? [
            [s * (f.a + 8.825), 3.2, 5.205],
            [-s * 1.725, 1.75, -0.335],
            [s * 1.395, 1.69, -0.045],
          ]
        : [
            [s * (f.a + 4.595), 2.52, 2.675],
            [-s * (f.a - 0.475), 1.42, -1.235],
            [s * 0.165, 1.51, -0.075],
          ]
      : [
          [-1.825, 2.62, max(7.38, h.w * 1.32)],
          [1.295, 0.99, -3.95],
          [0.255, 1.41, -0.03],
        ];
  return viewpoint(n, ...shots.map(toWorld), [h.x, 0, h.z]);
}
// Clip the ray from the subject to the lens against every other local
// rectangle, including a margin for the projecting sign and furniture.
// The entrance and the eye stay aligned if the opposite facade is close.
function availableDistance(h, frames, from, to) {
  let fraction = 1;
  for (const other of frames) {
    if (other.x === h.x && other.z === h.z) continue;
    const a = other.local(from[0], from[2]),
      b = other.local(to[0], to[2]);
    let near = 0,
      far = fraction;
    for (const axis of [0, 1]) {
      const size = (axis ? other.b : other.a) + 0.68;
      const delta = b[axis] - a[axis];
      if (Math.abs(delta) < 1e-8) {
        if (abs(a[axis]) > size) {
          far = -1;
          break;
        }
        continue;
      }
      let l = (-size - a[axis]) / delta,
        r = (size - a[axis]) / delta;
      near = max(near, min(l, r));
      far = min(far, max(l, r));
    }
    if (near <= far) fraction = near;
  }
  return fraction;
}

// Compose the close views from each tenant's counter and the two axes of
// the house. An edited lot can face any direction. Never aim through the
// next building when there is another shop with a clearer threshold.
function showcases(shops, frames) {
  const result = [];
  function add(name, group, position) {
    let candidate,
      clearance = 0;
    for (const h of group) {
      const f = frame(h);
      const shot = position(h, f);
      if (!shot) continue;
      const [eye, subject, pin] = shot;
      const convert = ([u, y, v]) => {
        const [x, z] = f.world(u, f.b + v);
        return [x, y, z];
      };
      const start = convert(eye),
        end = convert(subject);
      const fraction = availableDistance(f, frames, end, start);
      if (fraction <= clearance) continue;
      const closer = start.map((c, i) => end[i] + fraction * (c - end[i]));
      if (f.covers(closer[0], closer[2], 0.28)) continue;
      const distance = hypot(...closer.map((c, i) => c - end[i]));
      if (distance < 1.38) continue;
      // Keep the pivot in control range. The focus is the actual fitting.
      const target = closer.map((c, i) => c + (end[i] - c) * (12 / distance));
      candidate = viewpoint(name, closer, target, convert(pin || subject), [
        h.x,
        0,
        h.z,
      ]);
      clearance = fraction;
      if (fraction >= 1) break;
    }
    if (candidate) result.push(candidate);
  }
  const games = shops
    .filter((h) => h.shop === 8)
    .sort((a, b) => Number(!!b.corner) - Number(!!a.corner));
  for (const [kind, name] of [
    [2, "Capsule"],
    [0, "Cabinati"],
  ]) {
    add(
      name,
      games.filter((h) => h.variant % 3 === kind),
      (h, f) => {
        const s = h.corner;
        const d = Math.min(4.44, h.d - 0.39);
        if (arcadeWindow(h)) {
          const z = -arcadeWindow(h);
          return [
            [s * (f.a + (kind ? 4.33 : 3.66)), kind ? 1.36 : 1.67, z],
            [s * (f.a - (kind ? 0.72 : 1.12)), kind ? 1.31 : 1.397, z],
          ];
        }
        return [
          [0.16, 1.52, Math.max(1.87, 6.35 - d)],
          [0, 1.36, 0.8 - d],
        ];
      },
    );
  }
  const outside = (a, b) => hypot(b.x, b.z) - hypot(a.x, a.z);
  add(
    "Distributore",
    shops.filter((h) => h.shop === 7).sort(outside),
    (h, f) => {
      const s = h.corner || (h.variant % 2 ? 1 : -1);
      const x = -s * (f.a - 0.568);
      return [
        [x + s * 1.34, 1.56, 3.346],
        [x, 1.4, 0.51],
        [x, 1.35, 0.67],
      ];
    },
  );
  add(
    "Giradischi",
    shops
      .filter((h) => h.shop === 4)
      .sort((a, b) => b.w - a.w || outside(a, b)),
    (h) => {
      const s = -(h.corner || 1);
      return [
        [-s * 0.53, 2.013, 3.19],
        [s * 0.338, 1.373, -1.13],
        [s * 0.38, 1.35, -1.12],
      ];
    },
  );
  return result;
}
function porticoViews(state, stops) {
  const granite = state.paths.filter(
    (p) => p.paving === 4 && p.points.length >= 2,
  );
  if (!granite.length) return [];
  const views = [
    viewpoint("Quartiere", [39, 33, -66], [-1.2, 3.8, 0], [0.5, 2.1, -0.4]),
  ];
  const fronts = gardenGates(state.houses, state.paths);
  const frames = state.houses.map((h) => frame(h, 0.098));
  const streets = granite
    .slice()
    .sort((a, b) => b.width - a.width || a.id - b.id);
  // A bend must not send the camera through the middle of a block.
  let n = 0;
  for (const p of streets) {
    const shot = lane(
      p,
      n === 1,
      n === 0
        ? [
            [0.135, 2.18, -0.297 * p.width],
            [0.575, 1.38, 0.13 * p.width],
            [0.38, 1.23, -0.187 * p.width],
          ]
        : [
            [0.115, 2.24, 0.317 * p.width],
            [0.635, 1.13, -0.24 * p.width],
            [0.38, 1.46, 0],
          ],
      n ? "La traversa" : "Sotto le gronde",
    );
    if (!shot || availableDistance({}, frames, shot.eye, shot.pin) < 1)
      continue;
    const reach = hypot(...shot.target.map((t, i) => t - shot.eye[i]));
    if (reach < macroStart)
      shot.target = shot.target.map(
        (v, i) => shot.eye[i] + ((v - shot.eye[i]) * macroStart) / reach,
      );
    views.push(shot);
    if (++n === 2) break;
  }
  // Only offer the plant and lantern that actually survived clearance
  // and water level checks in the worker. Use that lot's local frame.
  const items =
    stops ??
    thresholdPlan(state).map(({ h, type, x, z }) => ({ id: h.id, type, x, z }));
  const options = fronts
    .map(({ h, f }) => ({ h, f, items: items.filter((i) => i.id === h.id) }))
    .sort(
      (a, b) =>
        Number(b.h.style === 1) - Number(a.h.style === 1) ||
        b.items.length - a.items.length ||
        hypot(a.h.x, a.h.z) - hypot(b.h.x, b.h.z),
    );
  function detail(name, type, position, traditional = false) {
    let best,
      clear = 0;
    for (const { h, f, items } of options) {
      if (traditional && h.style !== 1) continue;
      const match = items.find((i) => i.type === type);
      if (!match) continue;
      const [eye, subject] = position(match, h, f);
      const convert = ([x, y, z]) => {
        const [a, b] = f.world(x, f.b + z);
        return [a, y, b];
      };
      const from = convert(eye),
        to = convert(subject);
      const fraction = availableDistance(f, frames, to, from);
      if (fraction <= clear) continue;
      const closer = to.map((e, i) => e + fraction * (from[i] - e));
      const d = hypot(...closer.map((e, i) => to[i] - e));
      if (d < 1.46 || f.covers(closer[0], closer[2], 0.281)) continue;
      // Do not accidentally engage macro extension while fitting the
      // facade. This leaves the physical lens settings untouched.
      const pivot = to.map(
        (e, i) => closer[i] + ((e - closer[i]) * macroStart) / d,
      );
      best = viewpoint(name, closer, pivot, to, [h.x, 0, h.z]);
      clear = fraction;
      if (clear === 1) break;
    }
    if (best) views.push(best);
  }
  detail(
    "Il portico",
    "step",
    () => [
      [4.455, 2.19, 4.81],
      [0, 1.491, 0.013],
    ],
    true,
  );
  detail(
    "Due lanterne",
    "step",
    () => [
      [0.785, 2.46, 4.58],
      [0, 1.916, -0.52],
    ],
    true,
  );
  detail(
    "I passi di pietra",
    "step",
    ({ z }) => [
      [2.71, 1.58, 2.66],
      [0.12, 0.346, z - 0.49],
    ],
    true,
  );
  detail("Azalea", "azalea", ({ x, z }) => [
    [x + 1.83, 1.913, z + 3.424],
    [x, 0.603, z],
  ]);
  detail("Felce", "fern", ({ x, z }) => [
    [x + 1.47, 1.491, z + 2.76],
    [x, 0.418, z],
  ]);
  detail("La luce di pietra", "toro", ({ x, z }) => [
    [x - 4.48, 2.36, z + 4.515],
    [x, 0.781, z],
  ]);
  detail("Il selciato", "step", ({ z }) => [
    [3.47, 2.749, 3.963],
    [0.49, 0.018, z + 1.02],
  ]);
  return views;
}
// A high shot can look over a tree. A macro can pass under its branches.
// Clip the whole lens-to-subject segment, not just the camera position.
function blockedView(box, eye, pin) {
  let near = 0,
    far = 1;
  for (let k = 0; k < 3; ++k) {
    const p = pin[k],
      d = eye[k] - p;
    if (abs(d) < 1e-8) {
      if (p < box[k] || p > box[k + 3]) return false;
      continue;
    }
    const a = (box[k] - p) / d,
      b = (box[k + 3] - p) / d;
    near = max(near, min(a, b));
    far = min(far, max(a, b));
    if (near > far) return false;
  }
  return true;
}
// Work from the actual level parcels accepted by the worker. Aim
// along the approach to each one. An uprooted or flooded court leaves
// the list automatically without modifying the saved camera.
function courtViews(sites, houses, level, trees) {
  const result = [];
  if (!sites?.length) return result;
  const frames = houses.map((h) => frame(h, 0.098));
  const sorted = sites.slice().sort((a, b) => b.r - a.r);
  function add(name, list, tripod) {
    for (const site of list)
      for (let j = 0; j <= 16; ++j) {
        const { x, z, y, phi, r } = site;
        const c = Math.cos(phi),
          s = Math.sin(phi);
        const world = ([u, h, v]) => [
          x + r * (c * u + s * v),
          y + r * h,
          z + r * (-s * u + c * v),
        ];
        const [p, pin] = tripod(site).map(world);
        const turn = ((j % 2 ? 1 : -1) * Math.ceil(j / 2) * Math.PI) / 8;
        const dx = p[0] - pin[0],
          dz = p[2] - pin[2];
        const eye = [
          pin[0] + Math.cos(turn) * dx - Math.sin(turn) * dz,
          p[1],
          pin[2] + Math.sin(turn) * dx + Math.cos(turn) * dz,
        ];
        const margin = availableDistance({}, frames, pin, eye);
        if (margin < 0.698) continue;
        const from = eye.map((v, i) => pin[i] + (v - pin[i]) * margin);
        // Respect the camera's terrain clearance before choosing the aim.
        // On a level plot the finished surface sits 47 mm above grade.
        from[1] = max(from[1], y + 1.4, level + 0.55);
        if (trees?.some((box) => blockedView(box, from, pin))) continue;
        const length = hypot(...from.map((v, i) => pin[i] - v));
        if (length < 0.82) continue;
        const target = from.map(
          (v, i) => v + (pin[i] - v) * max(macroStart / length, 1),
        );
        // The orbit target cannot leave the set. Otherwise cameraHand
        // translates the entire rig, hiding a tiny rock in the next plot.
        if (
          Math.max(abs(target[0]), abs(target[2])) > 32.97 ||
          abs(target[1] - level) > 14.16
        )
          continue;
        result.push(viewpoint(name, from, target, pin));
        return;
      }
  }
  add("Corte zen", sorted, () => [
    [-1.126, 1.528, 2.52],
    [0, 0.126, 0],
  ]);
  add("Muschio e quarzo", sorted, ({ a, b, r, stones, size }) => {
    const [u, v, , h] = stones[0],
      x = (u * a) / r,
      z = (v * b) / r;
    return [
      [x + 0.938, 0.331 + 0.162 * size, z + 0.804],
      [x, h * size * 0.426, z],
    ];
  });
  add(
    "Il rastrello",
    sorted
      .filter((t) => t.stones.length > 1)
      .sort((a, b) => Number(b.open) - Number(a.open)),
    () => [
      [0.526, 0.584, 0.388],
      [0, 0.019, 0.016],
    ],
  );
  add(
    "Giardino di casa",
    sorted
      .filter((t) => !t.open && t.r < 2.1)
      .sort((a, b) => Math.abs(a.r - 1.6) - Math.abs(b.r - 1.6)),
    () => [
      [-1.173, 1.076, 2.569],
      [0, 0.167, -0.047],
    ],
  );
  return result;
}
export function streetViews(
  state,
  stops,
  courts = null,
  trees,
  canal,
  waterfront,
) {
  const day = porticoViews(state, stops);
  day.push(...courtViews(courts, state.houses, state.level, trees));
  if (canal && day.length)
    day.push(
      viewpoint("Il riflesso del ponte", canal.eye, canal.target, canal.target),
    );
  const shops = state.houses.filter((h) => h.shop);
  if (!shops.length) return day;
  const alleys = state.paths.filter(
    (p) => p.paving === 3 && p.width < 2 && p.points.length >= 2,
  );
  const stack = [
    viewpoint("Quartiere", [74, 68, -76], [0, 3.52, -0.72], [0, 4, 0.4]),
  ];
  if (waterfront)
    stack.push(
      viewpoint(
        "Lanterne sul canale",
        waterfront.eye,
        waterfront.target,
        waterfront.pin,
      ),
    );
  const paths = alleys
    .map((p) => {
      const points = p.points;
      const da = hypot(...points[0]),
        db = hypot(...points.at(-1));
      return { path: p, reverse: da < db, perimeter: min(da, db) };
    })
    .sort((a, b) => a.perimeter - b.perimeter);
  for (const [i, { path, reverse }] of paths.slice(0, 3).entries()) {
    const shot = lane(
      path,
      i === 2 ? !reverse : reverse,
      [
        [
          [0.11792, 1.91, -0.22],
          [0.93408, 1.75, 0.23],
          [0.5938, 1.96, 0.06],
        ],
        [
          [0.13417, 1.72, -0.33],
          [1.15786, 1.57, 0.23],
          [0.48795, 1.56, -0.16],
        ],
        [
          [0.10566, 3.93, 0.41],
          [0.67224, 0.52, -0.42],
          [0.5, 1.43, 0],
        ],
      ][i],
      ["Tre lanterne", "Sotto l’arco", "La traversa"][i],
    );
    if (shot) stack.push(shot);
  }
  if (paths.length) {
    const { path, reverse } = paths[0];
    for (const [name, steps] of [
      [
        "Sopra le tende",
        [
          [-0.1142, 8.76, -0.26],
          [0.74884, 0.13, 0.31],
          [0.35, 1.59, -0.02],
        ],
      ],
      [
        "A filo d’acqua",
        [
          [0.3974, 0.51, 0.18],
          [1.04318, 0.43, -0.14],
          [0.5947, 0, 0],
        ],
      ],
    ]) {
      const shot = lane(path, reverse, steps, name);
      if (shot) stack.push(shot);
    }
  }
  // Prefer outward-facing shop windows. Reject a camera inside another lot.
  const frames = state.houses.map((h) => frame(h, 0.098));
  for (const id of [5, 4, 3, 1, 7]) {
    const lots = shops
      .filter((h) => h.shop === id)
      .sort(
        (a, b) =>
          Number(!!b.corner) - Number(!!a.corner) ||
          (id === 4 ? b.x - a.x : id === 5 ? a.x - b.x : abs(b.x) - abs(a.x)),
      );
    for (const shop of lots) {
      const shot = storefrontView(shop, true);
      if (frames.some((f) => f.covers(shot.eye[0], shot.eye[2]))) continue;
      stack.push(shot);
      break;
    }
  }
  const counter = shops.find((h) => h.shop === 5 && !h.corner);
  if (counter) {
    const front = storefrontView(counter);
    if (!frames.some((f) => f.covers(front.eye[0], front.eye[2])))
      stack.push({ ...front, name: "Al banco" });
  }
  stack.push(...showcases(shops, frames));
  stack.push(
    viewpoint("Fra i tetti", [-25, 37, 8.5], [-8.3, 4, 2.4], [-8, 10, 3]),
  );
  return stack.concat(
    day
      .filter((shot) => shot.name !== "Quartiere")
      .filter((shot) => !stack.some((v) => v.name === shot.name)),
  );
}
