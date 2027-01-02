// Steam and smoke, by numbers. A recipe says what rises and how; plumes.js draws
// it. Whoever needs some writes `g.smoke(x, y, z, "broth")`, or changes what is
// different here: `g.smoke(x, y, z, "chimney", { height: 4, throw: 1.5 })`.

// Each solved by tools/steam_sim.py: how much of the picture its mouth takes up.
export const PLUMES = {
  pot: 0.26, // wide, in patches, soft
  bowl: 0.265, // a few thin threads that curl
  plume: 0.15, // one strong jet that billows
};

// What can be asked for: [least, most, usual, what it is].
export const RANGES = {
  amount: [
    0,
    3,
    1,
    "how much rises: above 1, more plumes one inside the other",
  ],
  density: [0.05, 6, 1, "how thick it is: what stands behind shows less"],
  clear: [0, 1, 0.3, "how soon the air drinks it: high for thin, torn steam"],
  mouth: [0.02, 3, 0.3, "metres across, where it comes out"],
  height: [0.05, 20, 1, "metres it climbs before it is gone"],
  spread: [0.3, 3, 1, "how much it opens as it climbs"],
  throw: [0, 12, 0, "metres its own push carries it sideways"],
  towards: [0, 360, 0, "degrees, which way it is thrown"],
  sway: [0, 3, 1, "how much the wind of the place bends it"],
  pace: [0.1, 3, 1, "how fast it climbs"],
  gap: [
    0,
    0.5,
    0.06,
    "clear air over the mouth, where it is still too hot to show",
  ],
  soot: [0, 1, 0, "0 is white steam, 1 the smoke of a bad fire"],
  shelter: [0, 1, 0, "1 under a roof, where neither sun nor sky arrives"],
};

export const RECIPES = {
  // The stockpot of a ramen shop, always on the boil.
  broth: {
    plume: "pot",
    amount: 1.4,
    density: 1.5,
    clear: 0.25,
    mouth: 0.3,
    height: 1.2,
    gap: 0.07,
    sway: 0.2,
    shelter: 0.8,
  },
  bowl: {
    plume: "bowl",
    density: 2.2,
    clear: 0.3,
    mouth: 0.11,
    height: 0.42,
    gap: 0.05,
    sway: 0.2,
    shelter: 0.8,
  },
  coffee: {
    plume: "bowl",
    density: 1.4,
    clear: 0.4,
    mouth: 0.05,
    height: 0.24,
    sway: 0.15,
    pace: 0.8,
    shelter: 1,
  },
  // Beans or skewers over a fire: a little blue, never quite gone.
  roast: {
    plume: "pot",
    density: 0.9,
    clear: 0.2,
    mouth: 0.2,
    height: 0.95,
    soot: 0.3,
    sway: 0.2,
    shelter: 1,
  },
  // Steam from under a street at night.
  manhole: {
    plume: "pot",
    amount: 2,
    density: 2.2,
    clear: 0.3,
    mouth: 0.7,
    height: 3,
    spread: 1.25,
    throw: 0.4,
    gap: 0,
    sway: 1.4,
    pace: 0.7,
  },
  // A boiler on a cold morning: white, dense, soon gone.
  chimney: {
    plume: "plume",
    density: 2,
    clear: 0.3,
    mouth: 0.3,
    height: 3.2,
    gap: 0.03,
    sway: 1.6,
    pace: 0.6,
  },
  // What hangs at the foot of a tall fall: cold, heavy, torn by its own wind.
  fallmist: {
    plume: "pot",
    amount: 2,
    density: 0.42,
    clear: 0.2,
    mouth: 1.6,
    height: 2.4,
    spread: 1.5,
    gap: 0,
    sway: 0.3,
    pace: 0.45,
  },
  // Wood burning on a beach.
  campfire: {
    plume: "plume",
    density: 0.9,
    clear: 0.12,
    mouth: 0.3,
    height: 4.5,
    spread: 1.3,
    gap: 0.05,
    soot: 0.5,
    sway: 1.5,
    pace: 0.5,
  },
  // A wood stove: it does not dry up, it thins out.
  hearth: {
    plume: "plume",
    density: 1.1,
    clear: 0.05,
    mouth: 0.26,
    height: 4,
    spread: 1.2,
    gap: 0,
    soot: 0.45,
    sway: 1.8,
    pace: 0.45,
  },
};

export function smoke(recipe, changes = {}) {
  const base = RECIPES[recipe];
  if (!base) throw new Error(`no smoke called ${recipe}`);
  const asked = { ...base, ...changes },
    row = { plume: asked.plume };
  if (!PLUMES[row.plume]) throw new Error(`no plume called ${row.plume}`);
  for (const k of Object.keys(asked))
    if (k !== "plume" && !RANGES[k]) throw new Error(`smoke has no ${k}`);
  for (const [k, [least, most, usual]] of Object.entries(RANGES)) {
    const v = asked[k] ?? usual;
    if (!Number.isFinite(v)) throw new Error(`${k} of smoke is ${v}`);
    row[k] = Math.min(most, Math.max(least, v));
  }
  return row;
}

// The light that reaches a point from six sides (+x -x +y -y +z -z, three colours
// each), gathered from fixtures: x, y, z, red, green, blue, 1 / reach².
export function lightAround(x, y, z, fixtures, out = new Float32Array(18)) {
  for (const [u, v, w, r, g, b, inverse] of fixtures) {
    const dx = u - x,
      dy = v - y,
      dz = w - z,
      d = dx * dx + dy * dy + dz * dz,
      rim = 1 - d * inverse;
    if (rim <= 0) continue;
    const a = (rim * rim) / (0.32 + d),
      // A lamp is not a point: some of it comes from everywhere.
      n = 0.84 / (d + 1e-4);
    [dx, dy, dz].forEach((c, k) => {
      for (const s of [0, 1]) {
        const part = a * (0.03 + (s ? c < 0 : c > 0) * c * c * n),
          i = (2 * k + s) * 3;
        out[i] += part * r;
        out[i + 1] += part * g;
        out[i + 2] += part * b;
      }
    });
  }
  return out;
}
