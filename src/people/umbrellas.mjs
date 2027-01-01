// Three umbrellas of Tokyo: the clear vinyl one that everybody carries, blue
// cloth on sixteen ribs, and the wagasa, oiled paper on forty-four ribs of
// bamboo. The origin is the crown, the shaft runs down the y axis and the fist
// that holds it is 0.7 m below.
import * as T from "three";

export const kinds = {
  clear: { ribs: 8, radius: 0.5, sag: 0.24, bow: 1.32, hem: 0.05 },
  cloth: { ribs: 16, radius: 0.53, sag: 0.225, bow: 1.25, hem: 0.025 },
  paper: { ribs: 44, radius: 0.57, sag: 0.185, bow: 0.55, hem: 0 },
};
export const GRIP = 0.7;

// Where each matter lies on the sheet (tools/people.py), in shares of its side.
const on = (x, y, w, h) => [x / 1024, y / 1024, w / 1024, h / 1024];
const sheet = {
  paper: on(1, 1, 894, 894),
  cloth: on(930, 60, 60, 700),
  bamboo: on(4, 900, 248, 120),
  wood: on(260, 900, 248, 120),
  steel: on(530, 910, 90, 90),
  lacquer: on(658, 910, 90, 90),
  white: on(786, 910, 90, 90),
  black: on(914, 910, 90, 90),
};

const v = (x, y, z) => new T.Vector3(x, y, z);

export function umbrella(kind) {
  const { ribs, radius, sag, bow, hem } = kinds[kind],
    rows = 12,
    across = 6;
  // A point of the rib at angle a, t from the crown to the tip.
  const rib = (a, t) => {
    const out = (radius * Math.sin(t * bow)) / Math.sin(bow);
    return v(
      Math.cos(a) * out,
      (-sag * (1 - Math.cos(t * bow))) / (1 - Math.cos(bow)),
      Math.sin(a) * out,
    );
  };
  const cover = new T.BufferGeometry(),
    place = [],
    uv = [],
    faces = [];
  const [u0, v0, wide, tall] = sheet[kind === "clear" ? "white" : kind];
  for (let k = 0; k < ribs; k++) {
    const a = (k / ribs) * 2 * Math.PI,
      b = ((k + 1) / ribs) * 2 * Math.PI,
      base = place.length / 3;
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= across; j++) {
        const t = i / rows,
          f = j / across,
          m = 4 * f * (1 - f),
          p = rib(a, t).lerp(rib(b, t), f);
        // The hem is cut in a shallow curve from tip to tip; paper sinks a
        // little between two ribs.
        p.multiplyScalar(1 - hem * m * t ** 6);
        if (kind === "paper") p.y -= 0.0035 * m * t;
        place.push(p.x, p.y, p.z);
        uv.push(
          u0 + wide * (0.5 + (0.499 * p.x) / radius),
          v0 + tall * (0.5 + (0.499 * p.z) / radius),
        );
      }
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < across; j++) {
        const q = base + i * (across + 1) + j,
          d = q + across + 1;
        faces.push(q, q + 1, d, q + 1, d + 1, d);
      }
  }
  cover.setAttribute("position", new T.Float32BufferAttribute(place, 3));
  cover.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  cover.setIndex(faces);
  cover.computeVertexNormals();

  const parts = [];
  const add = (g, matter) => {
    const [x, y, w, h] = sheet[matter],
      t = g.attributes.uv;
    for (let i = 0; i < t.count; i++)
      t.setXY(i, x + w * t.getX(i), y + h * t.getY(i));
    parts.push(g);
  };
  const tube = (points, r, matter, long = 24, round = 6) =>
    add(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), long, r, round),
      matter,
    );
  const paper = kind === "paper",
    bone = { clear: "steel", cloth: "black", paper: "bamboo" }[kind],
    thick = paper ? 0.0021 : 0.0016;
  for (let k = 0; k < ribs; k++) {
    const a = (k / ribs) * 2 * Math.PI;
    tube(
      [0.02, 0.25, 0.5, 0.75, 1.01].map((t) =>
        rib(a, t).setY(rib(a, t).y - 0.004),
      ),
      thick,
      bone,
      8,
      4,
    );
    tube(
      [
        v(Math.cos(a) * 0.014, paper ? -0.235 : -0.27, Math.sin(a) * 0.014),
        rib(a, 0.52).multiplyScalar(0.99),
      ],
      thick * 0.85,
      bone,
      1,
      4,
    );
  }
  if (paper) {
    tube([v(0, 0.035, 0), v(0, -0.8, 0)], 0.0088, "bamboo", 4, 12);
    tube([v(0, -0.24, 0), v(0, -0.2, 0)], 0.02, "bamboo", 2, 14);
    // Cord wound where the hand goes.
    for (let i = 0; i < 16; i++)
      add(
        new T.TorusGeometry(0.0108, 0.0034, 6, 14)
          .rotateX(Math.PI / 2)
          .translate(0, -0.63 - i * 0.0068, 0),
        "lacquer",
      );
    add(
      new T.CylinderGeometry(0.012, 0.042, 0.05, 20).translate(0, 0.012, 0),
      "lacquer",
    );
  } else {
    tube([v(0, 0.05, 0), v(0, -0.72, 0)], 0.0055, bone, 4, 10);
    const hook = [v(0, -0.6, 0), v(0, -0.74, 0)];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      hook.push(v(0, -0.77 - 0.034 * Math.sin(a), 0.034 - 0.034 * Math.cos(a)));
    }
    tube(hook, 0.0105, kind === "clear" ? "white" : "wood", 30, 12);
  }
  return { cover, parts };
}
