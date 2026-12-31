// Where a canal goes underground: a stone headwall from bank to bank with one
// low arch, dark inside, and a street-level deck behind a railing. City rivers
// really do begin and end like this, and it closes the view along the water.
import { MAT } from "../buildings/joinery.mjs";
import { beside, canal } from "../land/canal.mjs";
const { max, min, abs, ceil, sqrt, atan2 } = Math;

const blocks = [0xaeaba0, 0x9f9a8e, 0xb9b3a6, 0x928f86, 0xa89f8a, 0xc0bbaf];
export const culvert = (p) => ({
  face: p.hz - 2.7,
  end: p.hz - 0.04,
  span: 2.9,
  rise: 1.15,
});

// x of a wall of the canal where it passes a given z.
export function wallAt(side, z, p) {
  const line = beside(side * canal.half, p);
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1],
      [c, d] = line[i];
    if ((b - z) * (d - z) <= 0 && b !== d)
      return a + ((c - a) * (z - b)) / (d - b);
  }
  return line.at(z > 0 === line.at(-1)[1] > 0 ? -1 : 0)[0];
}

// "way" is +1 or -1: which end of the board.
export function headwall(g, way, top, sea, p) {
  const { face, end, span, rise } = culvert(p);
  const walls = [-1, 1]
    .map((s) => (z) => wallAt(s, z * way, p))
    .sort((a, b) => a(face) - b(face));
  const [left, right] = walls;
  const x0 = left(face) - 0.25,
    x1 = right(face) + 0.25,
    mid = (left(face) + right(face)) / 2;
  const foot = sea + canal.bed - 0.2,
    spring = sea + 0.62;
  // Height of the soffit over a point, or the bed outside the opening.
  const soffit = (x) => {
    const t = (x - mid) / span;
    return abs(t) < 1 ? spring + rise * sqrt(1 - t * t) : foot;
  };
  const box = (a, b, y0, y1, from, to, m, c, shade) =>
    b - a > 0.03 &&
    y1 - y0 > 0.03 &&
    g.box(
      (a + b) / 2,
      (y0 + y1) / 2,
      (way * (from + to)) / 2,
      b - a,
      y1 - y0,
      to - from,
      m,
      c,
      shade,
    );
  // Coursed stone, cut to the arch.
  const course = 0.352;
  for (let row = 0; top - 0.16 - row * course > foot; row++) {
    const hi = top - 0.16 - row * course,
      lo = max(foot, hi - course);
    const damp = max(0, min(1, (sea + 1.15 - hi) / 1.1));
    for (let j = -1, x = x0 - (row % 2) * 0.36; x < x1; x += 0.72, j++) {
      const parts = 4;
      const shade = 1.02 * (1 - 0.42 * damp),
        c = blocks[(row * 7 + j * 5 + 11) % 6];
      const from = max(x0, x),
        to = min(x1, x + 0.708);
      const open = (v) => max(lo, soffit(v));
      if (to <= from) continue;
      if (abs(from - mid) > span + 0.72 || lo > spring + rise)
        box(from, to, lo + 0.012, hi, face, face + 0.6, MAT.cutStone, c, shade);
      else
        for (let k = 0; k < parts; k++) {
          const a = from + ((to - from) * k) / parts,
            b = from + ((to - from) * (k + 1)) / parts;
          box(
            a,
            b,
            open((a + b) / 2) + 0.012,
            hi,
            face,
            face + 0.6,
            MAT.cutStone,
            c,
            shade,
          );
        }
    }
  }
  // Voussoirs stand slightly proud and hide the steps behind them.
  const n = 19;
  for (let i = 0; i < n; i++) {
    const at = (k) => {
      const a = (Math.PI * k) / n;
      return [mid - span * Math.cos(a), spring + rise * Math.sin(a)];
    };
    const [ax, ay] = at(i),
      [bx, by] = at(i + 1);
    const l = Math.hypot(bx - ax, by - ay),
      nx = -(by - ay) / l,
      ny = (bx - ax) / l;
    const z = (d) => way * (face - 0.05 + d),
      t = i === (n - 1) / 2 ? 0.52 : 0.4;
    const A = [ax + (bx - ax) * 0.03, ay + (by - ay) * 0.03],
      B = [bx - (bx - ax) * 0.03, by - (by - ay) * 0.03];
    const p = (q, h, d) => [q[0] + nx * h, q[1] + ny * h, z(d)];
    const c = blocks[(i * 5) % 6];
    const quad = (a, b, d, e) =>
      way > 0
        ? g.face(b, a, e, d, MAT.cutStone, c, { shade: 0.96 })
        : g.face(a, b, d, e, MAT.cutStone, c, { shade: 0.96 });
    quad(p(A, 0, 0), p(B, 0, 0), p(B, t, 0), p(A, t, 0));
    quad(p(A, t, 0), p(B, t, 0), p(B, t, 0.1), p(A, t, 0.1));
    quad(p(A, 0, 0.7), p(B, 0, 0.7), p(B, 0, 0), p(A, 0, 0));
  }
  // The dark behind the arch, and the solid mass that carries the street.
  box(x0, x1, foot, top - 0.2, face + 0.62, face + 0.7, MAT.concrete, 0x050506);
  const strips = ceil((end - face - 0.7) / 0.4);
  for (let i = 0; i < strips; i++) {
    const a = face + 0.7 + ((end - face - 0.7) * i) / strips,
      b = face + 0.7 + ((end - face - 0.7) * (i + 1)) / strips;
    box(
      left((a + b) / 2) - 0.3,
      right((a + b) / 2) + 0.3,
      foot,
      top - 0.05,
      a,
      b + 0.004,
      MAT.concrete,
      0x6d6961,
      0.8,
    );
  }
  for (let z = face + 0.2, i = 0; z < end; z += 0.86, i++) {
    const to = min(end, z + 0.85),
      a = left((z + to) / 2) - 0.6,
      b = right((z + to) / 2) + 0.6;
    for (let x = a, j = 0; x < b; x += 1.1, j++)
      box(
        x,
        min(b, x + 1.09),
        top - 0.06,
        top + 0.028,
        z,
        to,
        MAT.cutStone,
        blocks[(j * 7 + i * 3 + 2) % 6],
        0.94,
      );
  }
  for (let x = x0, j = 0; x < x1; x += 1.18, j++)
    box(
      x,
      min(x1, x + 1.17),
      top - 0.16,
      top + 0.07,
      face - 0.075,
      face + 0.45,
      MAT.cutStone,
      blocks[(j * 5) % 6],
      1.13,
    );
  // Stations for the railing, in the frame the walls use.
  const run = [],
    posts = 2 * ceil((x1 - x0) / 2.9);
  for (let i = 0; i <= posts; i++)
    run.push({
      x: x0 + 0.1 + ((x1 - x0 - 0.2) * i) / posts,
      z: way * face,
      dx: 1,
      dz: 0,
    });
  return { run, side: -way };
}
