import { smoke as rising } from "../air/smoke.mjs";
import { Color } from "three";
import { packed } from "./rooms.mjs";

// Geometry in the builder's frame. Solids share an indexed draw. Thin clear
// panes are composited after the opaque interior. Units for solid faces are
// metres; a pane carries its place in the room behind it (rooms.mjs).
export const MAT = {
  plaster: 0,
  wood: 1,
  stone: 2,
  tile: 3,
  ridge: 4,
  glass: 5,
  shoji: 6,
  metal: 7,
  brick: 8,
  lamp: 9,
  concrete: 10,
  slate: 11,
  blind: 12,
  moss: 13,
  deck: 14,
  clear: 15,
  lining: 16,
  ashlar: 17,
  cloth: 18,
  marineTimber: 19,
  flagstone: 20,
  sign: 21,
  tube: 22,
  paper: 23,
  print: 24,
  filament: 25,
  roofPaver: 26,
  steel: 27,
  glaze: 28,
  vinyl: 29,
  counter: 30,
  towel: 31,
  kerb: 32,
  marking: 33,
  castIron: 34,
  crt: 35,
  groove: 36,
  pearl: 37,
  exposedGlass: 38,
  selector: 39,
  varnish: 40,
  maple: 41,
  clay: 42,
  cutStone: 43,
  terracotta: 44,
  petal: 45,
  pinna: 46,
  rake: 47,
  cleft: 48,
  cushion: 49,
  leaf: 50,
  bamboo: 51,
  porcelain: 52,
  sauce: 53,
  nori: 54,
  topping: 55,
  broth: 56,
  menu: 57,
  mesh: 58,
  marinade: 59,
  ceramicTrim: 60,
  stock: 61,
  beans: 62,
  dial: 63,
  tea: 64,
  asphalt: 65,
  coping: 66,
  signCase: 67,
  washi: 68,
  soffit: 69,
  glow: 70,
  step: 72,
  quay: 73,
  boarded: 74,
  boardwalk: 75,
  // Finishes of a wall, laid by `wall`.
  stucco: 76,
  charred: 77,
  corrugated: 78,
  tiled: 79,
  cedar: 80,
  // Floors of a shop, laid by `floor`, and the slats of a closed one.
  floorboards: 81,
  terrazzo: 82,
  mosaic: 83,
  slats: 84,
  // Sheet iron of a roof, painted once and rusting since.
  tin: 85,
  // A village on the Ligurian coast: plaster, mortared stone, two roofs.
  riviera: 86,
  masonry: 87,
  slates: 88,
  pantile: 89,
  // Painted boards of a wooden house in the north.
  siding: 90,
};
const { cos, sin, hypot, PI } = Math;
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a) => {
  const f = 1 / hypot(...a);
  return [a[0] * f, a[1] * f, a[2] * f];
};
const add = (a, b, t) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
const palette = new Map();
export function joinery(seed = 1, detail = false) {
  const bevel = detail ? [] : null;
  const pitches = [],
    pads = [];
  // Radii in this horizontal support plane. For polished surfaces,
  // keep the height interval of the feature reflected below the joint.
  function pad(
    x,
    y,
    z,
    rx,
    rz = rx,
    shade = 0.66,
    height = 0,
    base = 0,
    lamp = 0,
    pigment = 0xffb762,
  ) {
    if (!detail || !(rx > 0 && rz > 0)) return;
    const tint = lamp ? colour(pigment) : null;
    pads.push([
      ...put([x, y, z]),
      rx,
      rz,
      c,
      s,
      shade,
      height,
      base,
      tint ? tint.r * lamp : 0,
      tint ? tint.g * lamp : 0,
      tint ? tint.b * lamp : 0,
    ]);
  }
  const sources = [],
    steam = [],
    games = [],
    guests = [];
  // Steam or smoke from a mouth: a recipe of src/air/smoke.mjs, and what is
  // different here.
  function smoke(x, y, z, recipe, changes) {
    steam.push([...put([x, y, z]), rising(recipe, changes)]);
  }
  // A game on the tube of a cabinet: its middle, which way is right, and which one.
  function game(x, y, z, kind) {
    const [a, b, d] = put([x, y, z]),
      [e, , f] = put([x + 1, y, z]);
    games.push([a, b, d, e - a, f - d, kind]);
  }
  // Somebody of src/people/ who sits here, the face towards `turn`.
  function guest(x, y, z, turn, who) {
    const [a, b, d] = put([x, y, z]),
      [e, , f] = put([x + Math.sin(turn), y, z + Math.cos(turn)]);
    guests.push([a, b, d, Math.atan2(e - a, f - d), who]);
  }
  // Optional opaque surface under a lamp, in the same frame and metres
  // as the fitting. Only the CPU bake needs the intercept, never pack it
  // into the array used for street lights or send it to the renderer.
  const stops = [];
  // A diffuser illuminates a finite rectangle. Keep its axis and size in
  // builder space for the vertex bake only. The ground and cache still
  // see one seven-number fixture regardless of the number of faces.
  const emitters = [];
  function panelLight(
    x,
    y,
    z,
    color,
    power,
    radius,
    width,
    height,
    both = false,
  ) {
    emitters[sources.length] = {
      c,
      s,
      halfX: width * 0.5,
      halfY: height * 0.5,
      both,
    };
    source(x, y, z, color, power, radius);
  }
  function source(x, y, z, color, power, radius, shield = null) {
    if (shield) {
      const { centre, halfWidth, halfDepth } = shield;
      stops[sources.length] = {
        point: put(centre),
        cos: c,
        sin: s,
        halfWidth,
        halfDepth,
      };
    }
    const light = colour(color);
    sources.push([
      ...put([x, y, z]),
      light.r * power,
      light.g * power,
      light.b * power,
      1 / (radius * radius),
    ]);
  }
  // Diffuse bounce for the static built-in fixtures. No per-light draw,
  // and a moved building keeps the bake fixed to its local coordinates.
  function irradiance() {
    if (!sources.length) return;
    const length = vertices.length,
      out = new Uint8Array((length / 13) * 3);
    const incoming = new Int8Array((length / 13) * 4);
    if (bevel)
      for (const start of bevel)
        for (let k = 0; k < 4; k++) incoming[4 * (start + k) + 3] = 1 + k;
    for (let i = 0, k = 0; i < length; i += 13, k += 3) {
      const x = vertices[i],
        y = vertices[i + 1],
        z = vertices[i + 2];
      let r = 0,
        g = 0,
        b = 0,
        dx = 0,
        dy = 0,
        dz = 0;
      for (let j = 0; j < sources.length; j++) {
        const s = sources[j],
          u = s[0] - x,
          v = s[1] - y,
          w = s[2] - z;
        const d = u * u + v * v + w * w,
          rim = 1 - d * s[6];
        if (rim <= 0) continue;
        // Use the nearest part of the central half of the luminous face
        // for the incident direction. This keeps highlights attached to
        // the panel at grazing angles without a cluster of point lights.
        let lx = u,
          ly = v,
          lz = w;
        let strength = 1;
        const light = emitters[j];
        if (light) {
          const { c, s, halfX, halfY, both } = light;
          const along = u * c - w * s;
          const du = Math.min(halfX, Math.max(-halfX, along)) * 0.56;
          const dv = Math.min(halfY, Math.max(-halfY, v)) * 0.56;
          lx -= c * du;
          lz += s * du;
          ly -= dv;
          const normal = -u * s - w * c;
          const forward = both ? Math.abs(normal) : normal;
          // Finite edge, opaque back and a small amount of room bounce.
          const breadth = Math.min(halfX, halfY) * 0.63;
          const incidence =
            Math.max(0, forward + breadth) /
            Math.sqrt(d + breadth * breadth + 0.02);
          strength = 0.12 + 1.12 * Math.min(1, incidence);
        }
        const atten = 1 / Math.sqrt(lx * lx + ly * ly + lz * lz + 0.011);
        const cos =
          (vertices[i + 3] * lx + vertices[i + 4] * ly + vertices[i + 5] * lz) *
          atten;
        let a =
          (strength * ((0.135 + 0.86 * Math.max(0, cos)) * rim * rim)) /
          (0.32 + d);
        const stop = stops[j];
        if (stop && y < stop.point[1] && v > 0) {
          const t = (stop.point[1] - y) / v;
          if (t < 1) {
            const sx = x + t * u - stop.point[0],
              sz = z + t * w - stop.point[2];
            const ex = Math.abs(sx * stop.cos - sz * stop.sin) - stop.halfWidth;
            const ez = Math.abs(sz * stop.cos + sx * stop.sin) - stop.halfDepth;
            // Black at the contact, open out towards the lit edge as
            // the visible fraction of the finite shade grows.
            const width = 0.002 + 0.051 * t;
            const f = Math.max(
              0,
              Math.min(1, 0.5 + (0.5 * Math.max(ex, ez)) / width),
            );
            a *= 0.034 + 0.966 * f * f * (3 - 2 * f);
          }
        }
        r += a * s[3];
        g += a * s[4];
        b += a * s[5];
        const e = a * (s[3] + s[4] + s[5]) * atten;
        dx += lx * e;
        dy += ly * e;
        dz += lz * e;
      }
      const idx = (i / 13) * 4,
        f = 127 / (0.028 + r + g + b);
      incoming[idx] = Math.round(dx * f);
      incoming[idx + 1] = Math.round(dy * f);
      incoming[idx + 2] = Math.round(dz * f);
      out[k] = Math.min(255, Math.round(100 * Math.sqrt(r)));
      out[k + 1] = Math.min(255, Math.round(100 * Math.sqrt(g)));
      out[k + 2] = Math.min(255, Math.round(100 * Math.sqrt(b)));
    }
    return { flux: out, incoming };
  }
  // Things modelled one by one, in the rows of props.mjs: the builder says what
  // stands or hangs here, and src/props draws it.
  const objects = [];
  // `lean` is how much the ground falls along x and z where the thing stands.
  function object(
    name,
    x,
    y,
    z,
    yaw = 0,
    scale = 1,
    chance = 0.5,
    long = 1,
    lean = [0, 0],
  ) {
    objects.push([
      name,
      ...put([x, y, z]),
      Math.atan2(s, c) + yaw,
      scale,
      lean[0] * c + lean[1] * s,
      lean[1] * c - lean[0] * s,
      chance,
      long,
    ]);
  }
  // One that is drawn out between two points: `metres` is how long it was made.
  function span(name, a, b, metres) {
    const p = put(a),
      q = put(b),
      [dx, dy, dz] = q.map((v, i) => v - p[i]),
      far = Math.hypot(dx, dz),
      rise = dy / (far * far);
    objects.push([
      name,
      ...p.map((v, i) => (v + q[i]) / 2),
      Math.atan2(-dz, dx),
      1,
      -rise * dx,
      -rise * dz,
      0.5,
      Math.hypot(far, dy) / metres,
    ]);
  }
  // The same for a piece that must meet the next: it leans like a parallelogram
  // and its uprights stay upright. A negative length says so to props.js.
  function bay(name, a, b, metres) {
    const p = put(a),
      q = put(b),
      [dx, dy, dz] = q.map((v, i) => v - p[i]),
      far = Math.hypot(dx, dz);
    objects.push([
      name,
      ...p.map((v, i) => (v + q[i]) / 2),
      Math.atan2(-dz, dx),
      1,
      dy / far,
      0,
      Math.abs(p[0] * 3.7 + p[2] * 5.3) % 1,
      -far / metres,
    ]);
  }
  const lamps = [];
  function lantern(x, y, z, height) {
    lamps.push([...put([x, y, z]), height]);
  }
  function pitch(A, B, C, amount = 1, rolls = 0) {
    pitches.push([put(A), put(B), put(C), amount, rolls]);
  }
  let vertices = [],
    indices = [],
    panes = [],
    count = 0;
  let c = 1,
    s = 0,
    ox = 0,
    oy = 0,
    oz = 0;
  function put([x, y, z]) {
    return [ox + x * c + z * s, oy + y, oz - x * s + z * c];
  }
  function at(x, y, z, yaw, fn) {
    const C = c,
      S = s,
      X = ox,
      Y = oy,
      Z = oz;
    [ox, oy, oz] = put([x, y, z]);
    c = C * cos(yaw) - S * sin(yaw);
    s = S * cos(yaw) + C * sin(yaw);
    fn();
    ox = X;
    oy = Y;
    oz = Z;
    c = C;
    s = S;
  }
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  // A variable-detail fitting must not change the furniture, the
  // floor above or the lighting when its tessellation changes.
  function isolated(draws, build) {
    const saved = seed;
    try {
      return build();
    } finally {
      seed = saved;
      for (let j = 0; j < draws; j++) random();
    }
  }
  function colour(t) {
    let v = palette.get(t);
    if (!v) {
      v = new Color(t);
      palette.set(t, v);
    }
    return v;
  }
  function face(A, B, C, D, m, col, options) {
    const a = put(A),
      b = put(B),
      p = put(C),
      d = D ? put(D) : p;
    const ab = sub(b, a),
      ad = sub(d, a);
    const n = cross(ab, ad);
    let len = hypot(...n);
    if (len < 0.0000001) return;
    n[0] /= len;
    n[1] /= len;
    n[2] /= len;
    if (m === MAT.clear || m === MAT.exposedGlass) {
      for (const pt of [a, b, p, a, p, d]) {
        panes.push(...pt, ...n);
        if (detail)
          panes.push(m === MAT.exposedGlass ? (options?.rain ?? 1) : 0);
      }
      return;
    }
    const glass = m === MAT.glass || m === MAT.shoji || m === MAT.blind;
    const paper = glass && m !== MAT.glass;
    const width = options?.width ?? (paper ? 1 : hypot(...ab)),
      height = options?.height ?? (paper ? 1 : hypot(...ad));
    const swap =
      (m === MAT.wood || m === MAT.marineTimber || m === MAT.varnish) &&
      height > width;
    const r0 = options?.id ?? random();
    // A pane carries its place in the room behind it instead of a tint.
    const pane =
      m === MAT.glass
        ? packed(options?.room, hypot(...ab), hypot(...ad), r0)
        : null;
    const V = pane
      ? { r: pane.x, g: pane.y, b: pane.size }
      : (options?.channels ?? colour(col));
    const r = pane ? pane.kind : r0,
      light = pane ? 1 : (options?.shade ?? 1);
    const u0 = pane?.x ?? options?.u ?? 0,
      v0 = pane?.y ?? options?.v ?? 0;
    function vertex(pt, u, v, local, corner) {
      const st = options?.mapAt?.[corner];
      const smooth =
        options?.normals?.[v ? (u ? 2 : 3) : u ? 1 : 0] ??
        options?.slope?.[u ? 1 : 0];
      vertices.push(
        pt[0],
        pt[1],
        pt[2],
        smooth ? c * smooth[0] + s * smooth[2] : n[0],
        smooth ? smooth[1] : n[1],
        smooth ? -s * smooth[0] + c * smooth[2] : n[2],
        V.r * light,
        V.g * light,
        V.b * light,
        options?.groundUV ? local[0] : (st?.[0] ?? u0 + (swap ? v : u)),
        options?.groundUV ? -local[2] : (st?.[1] ?? v0 + (swap ? u : v)),
        m,
        r,
      );
    }
    if (bevel && options?.box) bevel.push(count);
    vertex(a, 0, 0, A, 0);
    vertex(b, width, 0, B, 1);
    if (!D) {
      vertex(
        p,
        sub(p, a).reduce((sum, t, i) => sum + t * ab[i], 0) / width,
        len / width,
        C,
        2,
      );
      indices.push(count, count + 1, count + 2);
      count += 3;
      return;
    }
    vertex(p, width, height, C, 2);
    vertex(d, 0, height, D, 3);
    indices.push(count, count + 1, count + 2, count, count + 2, count + 3);
    count += 4;
  }
  // A long ledge with only four corner samples smears a light over the
  // next tenant. Subdivide only the four exposed strips and fascia.
  // One seed for the slab. The cap carries the true distance to its rim.
  function ledge(x, y, z, w, h, d, m, col) {
    const id = random();
    const a = w / 2,
      b = d / 2,
      t = y + h * 0.5,
      l = y - h * 0.5;
    const inset = Math.min(0.74, a * 0.45, b * 0.45);
    for (let i = 0; i < 4; i++) {
      const along = i % 2 ? b : a,
        outward = i % 2 ? a : b;
      const segments = Math.ceil((2 * along) / 0.42);
      at(x, 0, z, i * Math.PI * 0.5, () => {
        for (let j = 0; j < segments; j++) {
          const u = j / segments,
            v = (j + 1) / segments;
          const flank = (t0, depth, alt) => [
            (2 * t0 - 1) * (along - depth),
            alt,
            outward - depth,
          ];
          const p = flank(u, 0, t),
            q = flank(v, 0, t);
          // Rain leaves the edge of a slab first: a cast one wears its runs.
          const cast = m === MAT.concrete;
          face(
            flank(u, 0, l),
            flank(v, 0, l),
            q,
            p,
            cast ? MAT.stucco : m,
            col,
            { id: cast ? h + 100 : id, u: u * 2 * along + i * 7.3 },
          );
          // Mitred corners meet on the diagonal. Irradiance follows the
          // nearest sign instead of interpolating through the whole shop.
          face(p, q, flank(v, inset, t), flank(u, inset, t), MAT.coping, col, {
            id,
            u: u * 2 * along,
            height: inset,
          });
        }
      });
    }
    const a0 = a - inset,
      b0 = b - inset;
    face(
      [x - a0, t, z + b0],
      [x + a0, t, z + b0],
      [x + a0, t, z - b0],
      [x - a0, t, z - b0],
      MAT.coping,
      col,
      { id, v: inset },
    );
    face(
      [x - a, l, z - b],
      [x + a, l, z - b],
      [x + a, l, z + b],
      [x - a, l, z + b],
      m,
      col,
      { id, box: detail },
    );
  }
  // `chart` gives a point its place on a picture larger than the block.
  function box(x, y, z, w, h, d, m, col, shade = 1, chart = null, tag) {
    if (w < 0.00001 || d < 0.00001 || h < 0.00001) return;
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2,
      k = z - d / 2,
      f = z + d / 2;
    const r0 = random();
    const opts = { id: tag ?? r0, shade, box: detail };
    const side = (...at) =>
      face(...at, m, col, chart ? { ...opts, mapAt: at.map(chart) } : opts);
    const a = [l, b, f],
      b1 = [r, b, f],
      c1 = [r, t, f],
      d1 = [l, t, f];
    const e = [l, b, k],
      g = [r, b, k],
      i = [r, t, k],
      j = [l, t, k];
    side(a, b1, c1, d1);
    side(g, e, j, i);
    side(b1, g, i, c1);
    side(e, a, d1, j);
    side(d1, c1, i, j);
    side(e, g, b1, a);
  }
  // A block of a wall that wears one of the finishes above. It knows where the
  // wall begins and ends, because rain runs down from the top and damp climbs
  // from the street; a wall of an upper floor has no street.
  function wall(x, y, z, w, h, d, m, col, { foot, top, street = true } = {}) {
    const low = foot ?? y - h / 2,
      tall = (top ?? y + h / 2) - low,
      shift = 40 + 3.71 * x + 5.13 * z;
    box(
      x,
      y,
      z,
      w,
      h,
      d,
      m,
      col,
      1,
      ([u, v, t]) => [shift + u - t, v - low],
      tall + (street ? 0 : 100),
    );
  }
  function rod(a, b, w, m, col, sides = 4, ratio = 1) {
    const dir = unit(sub(b, a));
    const u = unit(cross(Math.abs(dir[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], dir));
    const v = cross(dir, u);
    const factor = (0.5 * w) / (sides === 4 ? Math.SQRT1_2 : 1);
    let lower = [],
      upper = [];
    for (let i = 0; i < sides; i++) {
      const phase = ((i + (sides === 4 ? 0.5 : 0)) * 2 * PI) / sides;
      const du = cos(phase) * factor,
        dv = sin(phase) * factor;
      lower.push(add(add(a, u, du), v, dv));
      upper.push(add(add(b, u, du * ratio), v, dv * ratio));
    }
    const id = random();
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      face(lower[i], lower[j], upper[j], upper[i], m, col, { id });
    }
    for (let i = 2; i < sides; i++) {
      face(upper[0], upper[i - 1], upper[i], null, m, col, { id });
      face(lower[0], lower[i], lower[i - 1], null, m, col, { id });
    }
  }
  function finish() {
    return {
      ...(pads.length ? { pads } : {}),
      ...(steam.length ? { steam } : {}),
      ...(games.length ? { games } : {}),
      ...(guests.length ? { guests } : {}),
      ...(objects.length ? { objects } : {}),
      ...(sources.length ? { ...irradiance(), fixtures: sources } : {}),
      pitches,
      lamps,
      vertices: new Float32Array(vertices),
      panes: new Float32Array(panes),
      ...(detail && panes.length ? { paneStride: 7 } : {}),
      indices:
        count < 65536 ? new Uint16Array(indices) : new Uint32Array(indices),
    };
  }
  return {
    smoke,
    guest,
    game,
    source,
    panelLight,
    ledge,
    wall,
    pitch,
    at,
    box,
    rod,
    face,
    random,
    isolated,
    pad,
    finish,
    lantern,
    object,
    span,
    bay,
  };
}
