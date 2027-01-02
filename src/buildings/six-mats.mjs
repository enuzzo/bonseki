// The rented rooms over the shops: six mats, a low table, a lamp in the middle,
// and everything its tenant owns along the walls. Who lives there changes with
// the house and the storey. Same frame as `apartment` in architecture.mjs:
// open towards +z and -z, W wide and D deep, floor at zero.
import { MAT } from "./joinery.mjs";

const { deck, lining, wood } = MAT;
const MAT_W = 0.9,
  MAT_L = 1.8,
  HEAD = 2.6;
// The wall that parts the two rooms, as a share of half the depth.
const PARTING = -0.25;
// Where the lamp hangs, for whoever throws its light: along the depth.
export const lampDepth = (D) => ((1 + PARTING) * D) / 4;

const tenants = [
  // An old couple after supper.
  {
    middle: "chabudai",
    cushions: 2,
    wall: ["tansu", "tv_stand"],
    lamp: "lamp_wood",
    walls: "bcab",
  },
  // A student, late with everything.
  {
    middle: "kotatsu",
    cushions: 1,
    wall: ["books", "desk"],
    lamp: "lamp_cloth",
    walls: "caba",
    clothes: true,
  },
  // A tailor who takes work home.
  {
    middle: "chabudai",
    cushions: 1,
    wall: ["sewing", "tansu"],
    lamp: "lamp_wood",
    walls: "acbb",
    clothes: true,
  },
  // Somebody who gets up at four for the fish market.
  {
    middle: "futon",
    cushions: 0,
    wall: ["tv_stand", "books"],
    lamp: "lamp_cloth",
    walls: "bbac",
    fan: true,
  },
];
const width = {
  tansu: 0.92,
  tv_stand: 0.75,
  books: 1.1,
  desk: 0.95,
  sewing: 1,
};

export function sixMats(g, W, D, sign, variant, storey, lit) {
  const B = D / 2,
    parting = PARTING * B,
    front = B - parting,
    who = tenants[(variant + storey * 3) % tenants.length];
  g.box(0, 0.026, 0, W, 0.05, D, deck, 0x6b4b34);
  g.box(0, 2.733, 0, W, 0.048, D, wood, 0x5f4630);
  g.box(0, 1.37, parting - 0.06, W, 2.68, 0.07, lining, 0x9a8260);
  // As many whole mats as fit; what is left is the board walk by the window.
  const across = Math.floor((W - 0.06) / MAT_W),
    rows = Math.floor((front - 0.05) / MAT_L);
  for (let i = 0; i < across; i++)
    for (let j = 0; j < rows; j++)
      g.object(
        "tatami",
        (i + 0.5 - across / 2) * MAT_W,
        0.03,
        parting + 0.03 + (j + 0.5) * MAT_L,
        Math.PI * ((i + j) % 2),
        1,
        g.random(),
      );
  for (let i = 0; i < across; i++)
    for (const s of [1, -1])
      g.object(
        "tatami_wall_" + who.walls[(i + (s < 0 ? 2 : 0)) % 4],
        s * (i + 0.5 - across / 2) * MAT_W,
        0.05,
        parting + (s > 0 ? -0.02 : -0.1),
        s > 0 ? 0 : Math.PI,
      );
  const floor = 0.08,
    middle = lampDepth(D) * 1.02;
  // Along the wall, from one corner.
  let x = (-sign * W) / 2;
  for (const name of who.wall) {
    const w = width[name];
    x += sign * (w / 2 + 0.06 + 0.1 * g.random());
    if (Math.abs(x) + w / 2 > W / 2) break;
    g.object(name, x, floor, parting + 0.3, 0.05 * (g.random() - 0.5));
    if (name === "tv_stand")
      g.source(x, 0.85, parting + 0.85, 0x9cc4ff, lit ? 0.7 : 1.9, 1.9);
    if (name === "desk" && lit)
      g.source(x, 0.72, parting + 0.6, 0xffd9a0, 0.8, 1);
    x += (sign * w) / 2;
  }
  if (who.clothes)
    g.object("clothes_rail", sign * (W / 2 - 0.62), 1.82, parting + 0.1);
  g.object(
    who.middle,
    0.08 * sign,
    floor,
    middle + (who.middle === "futon" ? 0.1 : 0.15),
    who.middle === "futon" ? 0 : 0.3 * (g.random() - 0.5),
    1,
    g.random(),
  );
  for (let i = 0; i < who.cushions; i++)
    g.object(
      "zabuton",
      0.08 * sign + (i ? -1 : 1) * 0.74,
      floor,
      middle + 0.2,
      1.4 + 0.5 * g.random(),
      1,
      g.random(),
    );
  if (who.fan)
    g.object("fan", -sign * (W / 2 - 0.4), floor, B - 0.75, -sign * 2.2);
  if (lit) g.object(who.lamp, 0, HEAD + 0.11, lampDepth(D), 0.2 * sign);
  for (const s of [-1, 1])
    g.object("curtain", s * (W / 2 - 0.33), 2.42, B - 0.14, 0, 1, g.random());
  // The kitchen is behind the wall, towards the yard.
  g.object("kitchenette", sign * (W / 2 - 0.85), 0.05, parting - 0.42, Math.PI);
}
