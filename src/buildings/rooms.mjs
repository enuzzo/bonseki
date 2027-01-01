// Which room stands behind a pane, and where the pane sits in its front wall.
// Pure numbers: rooms.js draws them. The order is that of tools/rooms.py.
const { max, min, round, floor } = Math;

export const ROOMS = [
  "salotto",
  "biblioteca",
  "cucina",
  "pranzo",
  "camera",
  "atelier",
  "serra",
  "bambini",
  "ufficio",
  "riunioni",
  "direzione",
  "corridoio",
  "tatami",
  "monolocale",
  "caffe",
  "bottega",
  // Other households behind the same plans: some with little, some with a lot,
  // one that has not been touched since the seventies.
  "salotto-modesto",
  "salotto-ricco",
  "cucina-vecchia",
  "cucina-moderna",
  "pranzo-semplice",
  "camera-modesta",
  "camera-elegante",
  "monolocale-studente",
];
const at = (...names) => names.map((n) => ROOMS.indexOf(n));
// Repeats weigh the draw: small flats are mostly one room.
export const USES = {
  home: at(
    "salotto",
    "salotto-modesto",
    "salotto-ricco",
    "biblioteca",
    "cucina",
    "cucina-vecchia",
    "cucina-moderna",
    "pranzo",
    "pranzo-semplice",
    "camera",
    "camera-modesta",
    "camera-elegante",
    "atelier",
    "serra",
    "bambini",
    "monolocale",
  ),
  // A wooden house in the north: books, old kitchens, nothing tropical.
  talo: at(
    "salotto",
    "salotto-modesto",
    "biblioteca",
    "cucina-vecchia",
    "pranzo-semplice",
    "pranzo",
    "camera-modesta",
    "camera",
    "bambini",
    "biblioteca",
    "cucina-vecchia",
  ),
  flat: at(
    "monolocale",
    "monolocale",
    "monolocale-studente",
    "monolocale-studente",
    "salotto-modesto",
    "salotto",
    "cucina-vecchia",
    "cucina-moderna",
    "camera-modesta",
    "camera",
    "pranzo-semplice",
    "tatami",
    "tatami",
    "bambini",
  ),
  office: at(
    "ufficio",
    "ufficio",
    "ufficio",
    "ufficio",
    "riunioni",
    "direzione",
    "corridoio",
  ),
  shop: at("caffe", "bottega", "bottega", "biblioteca"),
  // An old village on the Ligurian coast.
  coast: at(
    "cucina-vecchia",
    "salotto-modesto",
    "pranzo-semplice",
    "cucina",
    "camera-elegante",
    "pranzo",
    "cucina-vecchia",
    "salotto-modesto",
    "camera-modesta",
  ),
  villa: at(
    "salotto-ricco",
    "cucina-moderna",
    "salotto",
    "salotto-ricco",
    "biblioteca",
    "pranzo",
  ),
};

// A draw that leaves the generator's own sequence alone: changing the rooms
// never moves a balcony.
export function scatter(...n) {
  let h = 2166136261;
  for (const v of n) {
    h = Math.imul(h ^ round(v * 1000), 16777619);
    h ^= h >>> 15;
  }
  return (Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0) / 4294967296;
}

// Split `n` openings `bay` wide into rooms. Calls back with the first opening
// of each room and how many it takes; no two neighbours alike.
export function rooms(n, bay, use, dice, fn, wide = 4.4) {
  const list = USES[use];
  let last = -1;
  for (let i = 0, k = 0; i < n; k++) {
    const want = max(1, round((wide * (0.8 + 0.6 * dice(k, 1))) / bay));
    const span = n - i - want < want / 2 ? min(n - i, want * 2) : want;
    let layer = list[floor(dice(k, 2) * list.length)];
    if (layer === last)
      layer = list[(list.lastIndexOf(layer) + 1) % list.length];
    last = layer;
    fn(i, span, { layer, width: span * bay, seed: dice(k, 3) });
    i += span;
  }
}

// What a pane carries to the shader, in the four numbers glass has to spare.
// x is measured from the middle of the room, y from its floor, in metres. An
// `open` window has real curtains, or none: the shader draws nothing before it.
export function packed(room, wide, tall, id) {
  const {
    layer = USES.home[floor(scatter(id, 7) * USES.home.length)],
    width = max(4.2, wide + 0.5),
  } = room ?? {};
  const x = (room?.x ?? 0) - wide / 2,
    y = room?.y ?? (tall > 1.9 ? 0.05 : 0.9);
  const size = min(1023, round(wide * 50)) + 1024 * min(1023, round(tall * 50));
  const kind =
    layer +
    32 * min(255, round(width * 10)) +
    (room?.open ? 8192 : 0) +
    0.998 * min(1, max(0, room?.seed ?? id));
  return { x, y, size, kind };
}
export function unpacked(size, kind) {
  const whole = floor(kind) % 8192;
  return {
    wide: (size % 1024) / 50,
    tall: floor(size / 1024) / 50,
    layer: whole % 32,
    width: floor(whole / 32) / 10,
    open: kind >= 8192,
    seed: (kind - floor(kind)) / 0.998,
  };
}
