// What stands along the walls of a street of shops, modelled one by one: the
// functions keep the measures the builders of the houses count on.
const { PI, floor } = Math;
const pick = (g, list) => list[floor(g.random() * list.length)];

// y is the middle of the unit, as it hangs; w its width.
export function condenser(g, x, y, z, w = 0.89, wall = false) {
  if (wall) {
    g.object("condenser_wall", x, y, z, 0, w / 0.8, g.random());
    return;
  }
  const scale = w / 0.8;
  g.object(
    pick(g, ["condenser_a", "condenser_b", "condenser_a"]),
    x,
    y - w * 0.329 - 0.07,
    z,
    0,
    scale,
    g.random(),
  );
}

// A drinks machine: its window is a lamp for the pavement in front.
export function drinks(g, x, y, z, blue) {
  g.pad(x, y, z, 0.98, 0.7, 0.95);
  g.at(x, y, z, 0, () => {
    g.object(
      blue ? "vending_white" : "vending_red",
      0,
      0,
      0,
      0,
      0.93,
      g.random(),
    );
    g.source(0, 1.26, 0.78, 0xe4f1ff, 1.17, 2.14);
    g.source(0, 0.18, 0.86, 0xd8ecff, 0.48, 1.6);
  });
}

export function crate(g, x, y, z, colour) {
  g.pad(x, y, z, 0.44, 0.38, 0.91);
  g.object(
    colour === "stack" ? "crates_stack" : `crate_${colour}`,
    x,
    y,
    z,
    0.24 * (g.random() - 0.5),
    1,
    g.random(),
  );
}

export function cycle(g, x, y, z, angle) {
  g.pad(x, y, z, 1.5, 0.3, 0.5);
  g.object(
    pick(g, ["bicycle_a", "bicycle_b"]),
    x,
    y,
    z,
    angle + (g.random() < 0.5 ? PI : 0),
    1,
    g.random(),
  );
}

// The lit boxes that stand out from the fronts, two words to a trade, with the
// colour each sends into the street.
const blades = [
  [
    ["blade_yakitori", 0xff4a30],
    ["blade_izakaya", 0xffe2b0],
  ],
  [
    ["blade_denki", 0x5cc6ff],
    ["blade_shuri", 0x58d39a],
  ],
  [
    ["blade_coffee", 0xffb070],
    ["blade_kissa", 0xffac38],
  ],
  [
    ["blade_record", 0x9b6cff],
    ["blade_ongaku", 0xffd23a],
  ],
  [
    ["blade_ramen", 0xffe0cc],
    ["blade_chuka", 0xff4a2c],
  ],
  [
    ["blade_photo", 0xffcf30],
    ["blade_camera", 0x4a90ff],
  ],
  [
    ["blade_yoichi", 0x3fd0b0],
    ["blade_shokuhin", 0xe4ffe0],
  ],
];
// Hung from the wall at (x, y), as tall as it is asked to be within reason.
export function blade(g, trade, second, x, y, height) {
  const kind = blades[trade]?.[Number(second)];
  if (!kind) return false;
  const [name, glow] = kind,
    scale = Math.min(1.35, height / 1.3);
  g.object(name, x, y, 0, 0, scale, g.random());
  g.at(x, y, 0.42 * scale, PI / 2, () =>
    g.panelLight(0, 0, 0, glow, 4.25, 3.78, 0.5 * scale, 1.3 * scale, true),
  );
  return true;
}
// A low house has a round one, if its trade does.
export function disc(g, trade, x, y) {
  const name = { 0: "round_bar", 2: "round_cafe" }[trade];
  if (!name) return false;
  const glow = trade ? 0xffe0b0 : 0xff4a30;
  g.object(name, x, y, 0, 0, 1.05, g.random());
  g.at(x, y, 0.42, PI / 2, () =>
    g.panelLight(0, 0, 0, glow, 2.6, 2.6, 0.6, 0.6, true),
  );
  return true;
}

// What tells the pavement that the shop is open.
export function board(g, x, y, z, trade, angle = 0) {
  const kind =
    trade === 0 ? "floor_box_a" : g.random() < 0.5 ? "floor_box_b" : "a_board";
  g.pad(x, y, z, 0.5, 0.42, 0.6);
  g.object(kind, x, y, z, angle, 1, g.random());
  if (kind !== "a_board")
    g.at(x, y, z, angle, () =>
      g.source(0, 0.6, 0.35, trade ? 0xff6a50 : 0xffdcb0, 0.8, 1.7),
    );
}
