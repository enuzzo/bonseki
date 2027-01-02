import { RECIPES } from "../air/smoke.mjs";
import { faceLimit, rocks } from "../land/lithology.mjs";
import { initial, springLimit } from "./setup.mjs";
import { distances, pitches, plate, sides } from "../land/plate.mjs";
import { home } from "../streets/lot.mjs";
import { stairLimit } from "../streets/stairs.mjs";
import { archLimit, fromLine } from "../streets/railway.mjs";
import { quayLimit } from "../streets/quay.mjs";
import { vehicles } from "../streets/vehicles.mjs";
import { carried, figures } from "../people/people.mjs";
import { kindOf } from "../props/props.mjs";
import { hues } from "../props/things.mjs";
import { films } from "../render/film.mjs";
import { schoolLimit, species } from "../life/schools.mjs";
import { snowpack } from "../weather/snowpack.mjs";
import { distance } from "../streets/ways.mjs";
import { stand, closest, macroStart } from "../render/optics.mjs";
export const maxBytes = 6 * 1024 * 1024;
const invalid = (field) => {
  throw new Error("Dati non validi per " + field + ".");
};
const check = (condition, field) => {
  if (!condition) invalid(field);
};
const object = (o) => o && typeof o === "object" && !Array.isArray(o);
const number = (n, lo, hi, name, integer = false) => {
  check(
    Number.isFinite(n) &&
      n >= lo &&
      n <= hi &&
      (!integer || Number.isInteger(n)),
    name,
  );
  return n;
};
const tuple = (a, n, lo, hi, name) => {
  check(Array.isArray(a) && a.length === n, name);
  return a.map((x) => number(x, lo, hi, name));
};
const list = (a, count, name) => {
  check(Array.isArray(a), name);
  if (a.length > count)
    throw new Error(
      "Il file supera il limite di " + count + " elementi per " + name + ".",
    );
  return a;
};
// What may differ between day and night, see app/daybreak.mjs.
const otherHalf = [
  "weather",
  "rainfall",
  "cloud",
  "direct",
  "sunTurn",
  "sunLift",
  "theme",
  "film",
  "litRooms",
  "lanterns",
  "wind",
  "tide",
];
const rules = {
  width: sides,
  length: sides,
  pitch: [0, pitches.at(-1)],
  type: [0, 4, true],
  bed: [0, 5, true],
  tide: [0, 4, true],
  season: [0, 4, true],
  weather: [0, 5, true],
  shutter: [0, 2, true],
  film: [0, films.length - 1, true],
  edges: [0, 2, true],
  theme: [-1, 9, true],
  stage: [0, 6, true],
  rock: [0, rocks.length - 1, true],
  cut: [0, 1, true],
  boardSeed: [0, 99999, true],
  landform: [0, 8, true],
  offset: [-100, 100],
  islands: [0, 2, true],
  treeKind: [0, 5, true],
  specimen: [0, 11, true],
  fish: [0, 2, true],
  reef: [0, 4, true],
  boatMode: [0, 2, true],
  livery: [0, 3, true],
  ink: [0, 4, true],
  seed: [0, 2147483647, true],
  fishCount: [1, 32, true],
  fishSize: [65, 135],
  depth: [3, 18],
  level: [-3, 3],
  wind: [0, 24],
  angle: [0, 360],
  waveHeight: [25, 170],
  current: [0.2, 3],
  hour: [0, 23.999],
  sunTurn: [-180, 180],
  sunLift: [-25, 40],
  swing: [-8.5, 8.5],
  iris: [0, 22],
  focus: [-85, 85],
  slice: [0.5, 6],
  relief: [0, 12],
  treeSize: [45, 155],
  plantSize: [40, 165],
  spacing: [1.25, 8],
  plot: [0.45, 3.8],
  clearing: [0.6, 7],
  brush: [0.5, 12],
  power: [1, 100],
  alt: [-18, 12],
  knots: [1, 9],
  voyage: [0, 1, true],
  litRooms: [0, 140],
  twilight: [0, 100],
};
function house(v, p, template = false) {
  check(object(v), "casa");
  const h = home(v);
  if (Object.hasOwn(v, "corner"))
    check(h.corner !== undefined && v.corner === h.corner, "casa · angolo");
  if (Object.hasOwn(v, "shop"))
    check(v.shop === (h.shop ?? 0), "casa · negozio");
  if (Object.hasOwn(v, "guests"))
    check(
      JSON.stringify(v.guests) === JSON.stringify(h.guests),
      "casa · clienti",
    );
  for (const k of Object.keys(h)) {
    if (template && ["x", "z", "id"].includes(k)) {
      delete h[k];
      continue;
    }
    if (k === "guests") continue;
    check(v[k] === h[k], "casa · " + k);
  }
  if (!template) {
    number(h.id, 1, 1e10, "casa", true);
    number(h.x, -p.hx, p.hx, "casa");
    number(h.z, -p.hz, p.hz, "casa");
  }
  return h;
}
function paving(t) {
  check(object(t), "percorso");
  return {
    width: number(t.width, 0.85, 3.55, "larghezza"),
    paving: number(t.paving, 0, 4, "pavimento", true),
    bridge: number(t.bridge, 0, 3, "ponte", true),
    rail: number(t.rail, 0, 1, "parapetto", true),
    rise: number(t.rise, 0, 100, "arco"),
  };
}
// Saved points are rounded, so they may cross the cut by a millimetre.
const within = (n, half, name) => number(n, -half - 0.001, half + 0.001, name);
function soil(mark, p) {
  const n = mark?.length;
  check(Array.isArray(mark) && n >= 4 && n <= 10, "terreno");
  const [x, z, r, d, t = 1, f = 0.48, s = 0.72, h = 0, ink = 0, water = 0] =
    mark;
  return [
    within(x, p.hx, "terreno"),
    within(z, p.hz, "terreno"),
    number(r, 0.05, 12, "pennello"),
    number(d, -7, 4, "quota"),
    number(t, 1, 6, "strumento", true),
    number(f, 0, 1, "forza"),
    number(s, 0, 1, "sfumatura"),
    number(h, -18, 12, "piano"),
    number(ink, 0, 4, "materiale", true),
    number(water, -3, 3, "livello"),
  ].slice(0, n);
}
function flight(f, p) {
  check(object(f), "scala");
  const points = list(f.points, 64, "pianerottoli").map((v) => {
    check(Array.isArray(v) && v.length === 3, "scala");
    return [
      within(v[0], p.hx, "scala"),
      number(v[1], -60, 120, "scala"),
      within(v[2], p.hz, "scala"),
    ];
  });
  check(points.length >= 2, "scala");
  for (let i = 1; i < points.length; i++) {
    const [a, , b] = points[i - 1],
      [c, , d] = points[i];
    check(Math.hypot(c - a, d - b) > 0.5, "scala");
  }
  return {
    width: number(f.width, 0.6, 6, "scala"),
    foot: number(f.foot ?? f.width, 0.6, 12, "scala"),
    lit: number(f.lit ?? 1, 0, 1, "scala", true),
    // Stone steps of an old village, where others are cast in concrete.
    ...(f.stone ? { stone: 1 } : {}),
    points,
  };
}
function railway(f, p) {
  check(object(f), "ferrovia");
  const of = (v, half) =>
      f.turn
        ? number(v, -2 * half, 2 * half, "ferrovia")
        : within(v, half, "ferrovia"),
    size = number(f.size ?? 1, 0.4, 1, "ferrovia");
  const line = {
    y: number(f.y, 1, 60, "ferrovia"),
    from: of(f.from, p.hx),
    to: of(f.to, p.hx),
    front: of(f.front, p.hz),
    back: of(f.back, p.hz),
    foot: number(f.foot, -30, 60, "ferrovia"),
    tracks: list(f.tracks, 2, "ferrovia").map((z) => of(z, p.hz)),
    arches: list(f.arches ?? [], archLimit, "ferrovia").map((a) => {
      check(Array.isArray(a) && (a.length === 3 || a.length === 4), "ferrovia");
      return [
        of(a[0], p.hx),
        number(a[1], 0.5, 15, "ferrovia"),
        number(a[2], -30, 60, "ferrovia"),
        ...a.slice(3).map((rise) => number(rise, 0.5, 15, "ferrovia")),
      ];
    }),
  };
  check(line.to - line.from >= 10 && line.tracks.length, "ferrovia");
  for (const z of line.tracks)
    check(z < line.front - 2 * size && z > line.back + 2 * size, "ferrovia");
  for (const [x, half, spring, rise = half] of line.arches)
    check(
      x - half > line.from && x + half < line.to && spring + rise < line.y,
      "ferrovia",
    );
  if (size !== 1) line.size = size;
  if (f.nose) line.nose = number(f.nose, 0, 1, "ferrovia", true);
  if (f.bore) line.bore = tuple(f.bore, 2, 0, 400, "ferrovia");
  if (f.turn) {
    line.turn = number(f.turn, -180, 180, "ferrovia");
    // A turned line says how long its tunnels are, and its corners are on the plate.
    check(line.bore, "ferrovia");
    for (const x of [line.from, line.to])
      for (const z of [line.front, line.back]) {
        const [a, b] = fromLine(line, x, z);
        within(a, p.hx, "ferrovia");
        within(b, p.hz, "ferrovia");
      }
  }
  if (f.train) {
    check(Array.isArray(f.train) && f.train.length === 3, "ferrovia");
    line.train = [
      number(f.train[0], 0, line.tracks.length - 1, "ferrovia", true),
      of(f.train[1], p.hx),
      number(f.train[2], 0, 1, "ferrovia", true),
    ];
  }
  if (f.through) {
    // The train waits inside the hill, and something has to hide it there.
    check(line.bore && line.tracks.length === 1, "ferrovia");
    line.through = 1;
    line.bend = tuple(f.bend ?? [18, 18], 2, 6, 60, "ferrovia");
  }
  return line;
}
function slipway(f, p) {
  check(object(f), "scivolo");
  const [top, toe] = [f.top, f.toe].map((v) => {
    check(Array.isArray(v) && v.length === 3, "scivolo");
    return [
      within(v[0], p.hx, "scivolo"),
      number(v[1], -30, 60, "scivolo"),
      within(v[2], p.hz, "scivolo"),
    ];
  });
  check(
    Math.hypot(toe[0] - top[0], toe[2] - top[2]) > 2 && top[1] > toe[1],
    "scivolo",
  );
  return { top, toe, width: number(f.width, 1.5, 20, "scivolo") };
}
function quay(f, p) {
  const name = "banchina";
  check(object(f) && Array.isArray(f.at) && f.at.length === 4, name);
  const at = f.at.map((v) => {
    check(Array.isArray(v) && v.length === 3, name);
    return [
      within(v[0], p.hx, name),
      number(v[1], -30, 90, name),
      within(v[2], p.hz, name),
    ];
  });
  // Convex, and in the right order.
  for (let i = 0; i < 4; i++) {
    const [a, b, c] = [0, 1, 2].map((k) => at[(i + k) % 4]);
    check(
      (b[0] - a[0]) * (c[2] - b[2]) - (b[2] - a[2]) * (c[0] - b[0]) < -0.01,
      name,
    );
  }
  check(Array.isArray(f.walls) && f.walls.length === 4, name);
  return {
    at,
    tile: number(f.tile ?? 1.1, 0.3, 4, name),
    ...(f.rough ? { rough: number(f.rough, 1, 2, name, true) } : {}),
    walls: f.walls.map((w) =>
      w
        ? {
            foot: number(w.foot, -30, 90, name),
            top: number(w.top ?? 0, 0, 2, name, true),
            rail: number(w.rail ?? 0, 0, 1, name, true),
            deep: number(w.deep ?? 4, 0.5, 30, name),
            arches: list(w.arches ?? [], archLimit, name).map((a) => [
              ...tuple(a, 3, -30, 90, name),
            ]),
          }
        : null,
    ),
  };
}
function thing(f, p) {
  check(Array.isArray(f) && f.length >= 4 && f.length <= 9, "oggetti");
  check(kindOf.has(f[0]), "oggetti");
  return [
    f[0],
    within(f[1], p.hx, "oggetti"),
    within(f[2], p.hz, "oggetti"),
    number(f[3], -360, 360, "oggetti"),
    number(f[4] ?? 0, -30, 90, "oggetti"),
    number(f[5] ?? 1, 0.2, 3, "oggetti"),
    number(f[6] ?? 0, 0, hues.length - 1, "oggetti", true),
    number(f[7] ?? 0, -3, 3, "oggetti"),
    number(f[8] ?? 0, -3, 3, "oggetti"),
  ];
}
function rock(f, p) {
  check(Array.isArray(f) && f.length === 6, "roccia");
  return [
    number(f[0], 0, 6, "roccia", true),
    within(f[1], p.hx, "roccia"),
    within(f[2], p.hz, "roccia"),
    number(f[3], -360, 360, "roccia"),
    number(f[4], 0.2, 4, "roccia"),
    number(f[5], -1, 4, "roccia"),
  ];
}
function plant(v, p) {
  check(Array.isArray(v) && v.length === 6, "pianta");
  return [
    number(v[0], 0, 11, "specie", true),
    within(v[1], p.hx, "posa"),
    within(v[2], p.hz, "posa"),
    number(v[3], 0.4, 1.65, "taglia"),
    v[0] === 10
      ? number(v[4], 0.45, 3.8, "corte")
      : number(v[4], 0.01, 7, "raggio"),
    number(v[5], 0, 4294967295, "seme", true),
  ];
}
function unique(a) {
  check(new Set(a.map((v) => v.id)).size === a.length, "identificativi");
  return a;
}
// Eyes and targets are bounded by how far the lens stands from the plate.
export function readFrame(p, table = plate()) {
  if (p == null) return null;
  check(object(p), "inquadratura");
  const k = distances(table),
    eye = tuple(p.eye, 3, -380 * k, 380 * k, "camera"),
    target = tuple(p.target, 3, -96 * k, 96 * k, "mira");
  const d = Math.hypot(...eye.map((n, i) => n - target[i]));
  check(
    d >= closest - 0.02 &&
      d <= (stand / 0.65) * k + 0.02 &&
      eye[1] >= target[1] - 0.01,
    "distanza della camera",
  );
  return {
    eye,
    target,
    anchor: tuple(p.anchor, 2, 0, 1, "punto di mira"),
    pin: p.pin == null ? null : tuple(p.pin, 3, -96 * k, 96 * k, "fuoco"),
  };
}
// A 15.0 project can already contain a very close camera without
// the new extension. Reopen that exact frame, including after import.
export function restoreLegacy(state, raw, pose) {
  // Before bank relief, sculpting started on an unbroken base. Keep that
  // survey rather than moving the ground below an existing house or road.
  if (raw && raw.bankRelief == null) state = { ...state, bankRelief: 0 };
  if (
    pose &&
    raw?.macro == null &&
    Math.hypot(...pose.eye.map((v, i) => v - pose.target[i])) < macroStart
  )
    return { ...state, macro: 0 };
  return state;
}
function table(s) {
  try {
    return plate(s);
  } catch {
    invalid("misure della tavola");
  }
}
const place = (v, p, name) => {
  const [x, z] = tuple(v, 2, -sides[1], sides[1], name);
  return [number(x, -p.hx, p.hx, name), number(z, -p.hz, p.hz, name)];
};
export function readState(src) {
  check(
    object(src) && Object.hasOwn(src, "type") && Object.hasOwn(src, "seed"),
    "paesaggio",
  );
  const out = { ...initial };
  for (const name of Object.keys(initial)) {
    if (!Object.hasOwn(src, name) || typeof initial[name] !== "number")
      continue;
    const [lo, hi, int] = rules[name] || [0, 100];
    out[name] = number(src[name], lo, hi, name, int);
  }
  // Projects from before the panoramas keep the colour they were made on.
  if (!Object.hasOwn(src, "stage")) out.stage = 0;
  if (src.other != null) {
    check(object(src.other), "altra metà del giorno");
    out.other = {};
    for (const [name, v] of Object.entries(src.other)) {
      check(otherHalf.includes(name), "altra metà del giorno");
      const [lo, hi, int] = rules[name] || [0, 100];
      out.other[name] = number(v, lo, hi, name, int);
    }
  }
  const p = table(out);
  // Larger places may hold more, never less than before.
  const room = (count) => Math.ceil(count * Math.max(1, p.share));
  for (const name of ["opticalDepth", "autoSwing"])
    if (Object.hasOwn(src, name)) {
      check(typeof src[name] === "boolean", name);
      out[name] = src[name];
    }
  if (src.template) out.template = house(src.template, p, true);
  if (src.wayStyle) out.wayStyle = paving(src.wayStyle);
  if (src.school != null) out.school = place(src.school, p, "banco di pesci");
  out.springs = list(src.springs ?? [], springLimit, "sorgenti").map((v) => {
    check(Array.isArray(v) && v.length === 3, "sorgente");
    return [
      number(v[0], -p.hx, p.hx, "sorgente"),
      number(v[1], -p.hz, p.hz, "sorgente"),
      number(v[2], 10, 5000, "portata", true),
    ];
  });
  if (src.mooring != null) {
    const [x, z, theta] = tuple(src.mooring, 3, -1e3, 1e3, "ormeggio");
    check(p.margin(x, z) >= 0, "ormeggio");
    out.mooring = [x, z, theta];
  } else if (out.mooring && p.margin(...out.mooring) < 4)
    out.mooring = [0, 0, 0];
  out.caves = list(src.caves ?? [], 3, "grotta").map((c) => {
    check(Array.isArray(c) && c.length === 6, "grotta");
    return [
      within(c[0], p.hx, "grotta"),
      within(c[1], p.hz, "grotta"),
      number(c[2], -360, 360, "grotta"),
      number(c[3], 3, 30, "grotta"),
      number(c[4], 3, 40, "grotta"),
      number(c[5], 2, 20, "grotta"),
    ];
  });
  out.cascades = list(src.cascades ?? [], 6, "cascata").map((c) => {
    check(Array.isArray(c) && c.length === 7, "cascata");
    return [
      within(c[0], p.hx, "cascata"),
      within(c[1], p.hz, "cascata"),
      number(c[2], -360, 360, "cascata"),
      number(c[3], 0.2, 8, "cascata"),
      number(c[4], c[5] + 0.5, 60, "cascata"),
      number(c[5], -5, 60, "cascata"),
      number(c[6], 0, 1, "cascata"),
    ];
  });
  out.smokes = list(src.smokes ?? [], 24, "fumo").map((f) => {
    check(Array.isArray(f) && f.length === 5 && f[0] in RECIPES, "fumo");
    return [
      f[0],
      within(f[1], p.hx, "fumo"),
      within(f[2], p.hz, "fumo"),
      number(f[3], -5, 30, "fumo"),
      number(f[4], 0.2, 5, "fumo"),
    ];
  });
  out.faces = list(src.faces ?? [], faceLimit, "roccia").map((f) => rock(f, p));
  out.marks = list(src.marks ?? [], 24000, "terreno").map((m) => soil(m, p));
  out.garden = list(src.garden ?? [], room(3500), "giardino").map((v) =>
    plant(v, p),
  );
  out.houses = unique(
    list(src.houses ?? [], room(64), "edifici").map((h) => house(h, p)),
  );
  out.stairs = list(src.stairs ?? [], stairLimit, "scale").map((f) =>
    flight(f, p),
  );
  out.glades = list(src.glades ?? [], 24, "radure").map((f) => {
    const [x, z, r] = tuple(f, 3, -200, 200, "radure");
    return [x, z, number(r, 0, 30, "radure")];
  });
  out.railway = src.railway ? railway(src.railway, p) : null;
  out.fields = src.fields
    ? {
        from: number(src.fields.from, 1, 100, "terrazze"),
        tall: number(src.fields.tall, 1, 4, "terrazze"),
        ...(src.fields.share === undefined
          ? {}
          : { share: number(src.fields.share, 0, 1, "terrazze") }),
      }
    : null;
  out.breakwater = src.breakwater
    ? {
        at: list(src.breakwater.at, 12, "scogliera").map((t) => {
          const [x, z] = tuple(t, 2, -sides[1], sides[1], "scogliera");
          return [within(x, p.hx, "scogliera"), within(z, p.hz, "scogliera")];
        }),
        top: number(src.breakwater.top, 0.2, 4, "scogliera"),
        half: number(src.breakwater.half, 0.3, 8, "scogliera"),
      }
    : null;
  check(!out.breakwater || out.breakwater.at.length > 1, "scogliera");
  out.snowpack = src.snowpack
    ? snowpack(src.snowpack, p, { number, list, tuple })
    : null;
  let swimming = 0;
  out.schools = list(src.schools ?? [], 12, "banchi di pesci").map((f) => {
    check(Array.isArray(f) && f.length === 7 && f[0] in species, "pesci");
    swimming += f[1];
    return [
      f[0],
      number(f[1], 1, schoolLimit, "pesci", true),
      within(f[2], p.hx, "pesci"),
      within(f[3], p.hz, "pesci"),
      number(f[4], 1, sides[1], "pesci"),
      number(f[5], 1, sides[1], "pesci"),
      number(f[6], -60, 20, "pesci"),
    ];
  });
  check(swimming <= schoolLimit, "pesci");
  out.slipway = src.slipway ? slipway(src.slipway, p) : null;
  out.quays = list(src.quays ?? [], quayLimit, "banchine").map((f) =>
    quay(f, p),
  );
  out.things = list(src.things ?? [], room(300), "oggetti").map((f) =>
    thing(f, p),
  );
  out.parked = list(src.parked ?? [], 24, "veicoli").map((v) => {
    check(Array.isArray(v) && vehicles.includes(v[0]), "veicolo");
    const [x, z, turn] = tuple(v.slice(1), 3, -1e3, 1e3, "veicolo");
    check(p.margin(x, z) >= 0, "veicolo");
    return [v[0], x, z, turn];
  });
  out.people = list(src.people ?? [], 8, "persone").map((v) => {
    check(Array.isArray(v) && v.length === 6, "persona");
    const [who, x, z, turn, wet, dry] = v;
    check(
      figures.includes(who) && carried.includes(wet) && carried.includes(dry),
      "persona",
    );
    tuple([x, z, turn], 3, -1e3, 1e3, "persona");
    check(p.margin(x, z) >= 0, "persona");
    return [who, x, z, turn, wet, dry];
  });
  let length = 0;
  out.paths = unique(
    list(src.paths ?? [], room(96), "percorsi").map((way) => {
      const route = paving(way);
      const points = list(way.points, 2048, "punti").map((t) => {
        const [x, z] = tuple(t, 2, -sides[1], sides[1], "punto");
        return [within(x, p.hx, "punto"), within(z, p.hz, "punto")];
      });
      check(points.length >= 2, "sentiero");
      let l = 0;
      for (let i = 1; i < points.length; i++)
        l += distance(points[i - 1], points[i]);
      check(l > 0.1, "sentiero");
      length += l;
      return {
        id: number(way.id, 1, 1e10, "percorso", true),
        ...route,
        points,
      };
    }),
  );
  check(length <= room(1800), "lunghezza totale dei sentieri");
  return out;
}
export function titleFor(text) {
  return (
    Array.from(
      String(text || "")
        .replace(/[\u0000-\u001f\u007f]+/g, " ")
        .replace(/\s+/gu, " ")
        .trim(),
    )
      .slice(0, 50)
      .join("") || "Senza nome"
  );
}
export function encodeProject(name, state, pose) {
  return JSON.stringify({
    format: "isola",
    version: 1,
    name: titleFor(name),
    state,
    pose,
  });
}
export function decodeProject(json) {
  if (typeof json !== "string" || json.length > maxBytes)
    throw new Error("Il file supera i 6 MiB.");
  let o;
  try {
    o = JSON.parse(json);
  } catch {
    throw new Error("Il file non è un JSON leggibile.");
  }
  if (
    !object(o) ||
    o.format !== "isola" ||
    o.version !== 1 ||
    typeof o.name !== "string"
  )
    throw new Error("Scegli un file .isola.json della versione 1.");
  const state = readState(o.state),
    pose = readFrame(o.pose, plate(state));
  return {
    name: titleFor(o.name),
    state: restoreLegacy(state, o.state, pose),
    pose,
  };
}
