// The path of a tall fall, shared by the water (tall-fall.js) and by the line
// drawing of the entrance (visit/tratti.mjs). A row of `cascades` is
// [x, z, turn, width, top, foot, broken]: turn in degrees from +z towards +x,
// heights over the sea, `broken` from 0 (a full veil) to 1 (threads).
const { cos, sin, sqrt, PI } = Math;
export const GRAVITY = 9.81;

// Which way it leaps, and how many seconds it stays in the air.
export function leap([, , turn, , top, foot]) {
  const e = (turn * PI) / 180;
  return {
    ux: sin(e),
    uz: cos(e),
    long: sqrt((2 * (top - foot)) / GRAVITY),
  };
}
// It opens as it falls. `t` from 0 at the lip to 1 at the foot.
export const opening = (t, chance = 0.5) => 1 + 0.95 * t * (0.7 + 0.5 * chance);

// Its silhouette as one strip of triangles.
export function silhouette(row, rows = 16) {
  const [x, z, , width, top] = row,
    { ux, uz, long } = leap(row),
    points = [],
    indices = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows,
      age = long * t,
      out = 1.2 * age,
      half = 0.5 * width * opening(t),
      y = top - 0.5 * GRAVITY * age * age;
    for (const b of [-half, half])
      points.push(x + ux * out + uz * b, y, z + uz * out - ux * b);
    if (j) {
      const v = 2 * j;
      indices.push(v - 2, v, v + 1, v - 2, v + 1, v - 1);
    }
  }
  return { points, indices };
}
