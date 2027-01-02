// What stands parked in a street. A place lists them in `parked`:
// [which, x, z, turn], with the nose towards +z when the turn is 0.
export const vehicles = ["taxi", "scooter", "moped", "covered", "handcart"];

// A lamp that shines through glass lights the road in two pools: a strong one
// close by and a long weak one where the beam comes down.
function taxi(g, shade) {
  for (const part of [
    "taxi",
    "taxi_glass",
    "taxi_wiper_left",
    "taxi_wiper_right",
  ])
    g.object(part, 0, 0, 0, 0, 1, 0.5);
  // Nobody parks with four wheels turned alike: each valve is somewhere else.
  for (const s of [-1, 1])
    for (const z of [1.44, -1.345])
      g.object("roadwheel_a", 0.745 * s, 0.314, z, s > 0 ? 0 : Math.PI, 1, 0.5);
  // The body keeps the sky off the road, the tyres press on it.
  for (const long of [2.9, 2.5]) shade(0, 0, 1.2, 0.86, long);
  for (const x of [-0.72, 0.72])
    for (const z of [-1.3, 1.36]) shade(x, z, 0.3, 0.9, 0.36);
  for (const s of [-1, 1]) {
    g.source(0.45 * s, 0.62, 3.1, 0xffe0b0, 9, 2.5);
    g.source(0.45 * s, 0.6, 5.3, 0xffdcaa, 6, 3.4);
    g.source(0.7 * s, 0.62, -2.8, 0xff2a18, 4, 1.9);
  }
}
function scooter(g, shade) {
  shade(0, 0.1, 0.34, 0.5, 1.05);
  for (const z of [-0.58, 0.62]) shade(0, z, 0.13, 0.9, 0.24);
  g.object("scooter", 0, 0, 0, 0, 1, 0.5);
}
// Two wheels and what hangs low between them.
const wheels = (name, body, base) => (g, shade) => {
  shade(0, 0, body, 0.45, 2.2 * base);
  for (const z of [-base, base]) shade(0, z, 0.12, 0.9, 0.22);
  g.object(name, 0, 0, 0, 0, 1, 0.5);
};
function handcart(g, shade) {
  shade(0, 0, 0.29, 0.8, 0.26);
  g.object("handcart", 0, 0, 0, 0, 1, 0.5);
}
const all = {
  taxi,
  scooter,
  moped: wheels("moped", 0.26, 0.58),
  covered: wheels("covered", 0.36, 0.6),
  handcart,
};

export function park(g, rows, bed, foot) {
  for (const [which, x, z, turn] of rows ?? []) {
    const c = Math.cos(turn),
      s = Math.sin(turn);
    const shade = (u, v, wide, dark, long) =>
      foot(x + c * u + s * v, z - s * u + c * v, wide, dark, long, turn);
    g.at(x, bed(x, z), z, turn, () => all[which](g, shade));
  }
}
