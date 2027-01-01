// Who is out in the street. A place lists them in `people`:
// [who, x, z, turn, umbrella in the rain, umbrella in the dry], with the face
// towards +z when the turn is 0. "none" means that in that weather they have
// stayed at home: nobody stands there with a closed fist and nothing in it.
// Who sits at a bar belongs to the house: `guests` in src/streets/lot.mjs.
import { kinds } from "./umbrellas.mjs";

export const figures = ["woman", "man"];
export const carried = [...Object.keys(kinds), "none"];

export const held = ([, , , , wet, dry], raining) => (raining ? wet : dry);

// A figure as tools/people.py writes it. What each joint does to the resting
// shape comes out as three rows of a matrix, ready to be a picture.
export function unpackFigure(buffer) {
  const size = new DataView(buffer).getUint32(0, true),
    about = JSON.parse(
      new TextDecoder().decode(new Uint8Array(buffer, 4, size)),
    ),
    { count: n, solid, hair, joints, frames, span } = about;
  let at = 4 + size;
  const take = (Kind, length) => {
    const a = new Kind(buffer, at, length);
    at += Math.ceil(a.byteLength / 4) * 4;
    return a;
  };
  const place = Float32Array.from(take(Int16Array, 3 * n), (v) => v / 1e4),
    uv = take(Uint16Array, 2 * n),
    normal = take(Int8Array, 4 * n),
    joint = take(Uint8Array, 4 * n),
    weight = take(Uint8Array, 4 * n),
    index = take(Uint16Array, solid + hair),
    turns = take(Int16Array, 4 * joints * frames),
    steps = take(Int16Array, 3 * joints * frames),
    motion = new Float32Array(12 * joints * frames);
  for (let i = 0; i < joints * frames; i++) {
    let [x, y, z, w] = turns.subarray(4 * i, 4 * i + 4);
    const l = Math.hypot(x, y, z, w);
    ((x /= l), (y /= l), (z /= l), (w /= l));
    const [a, b, c] = steps.subarray(3 * i, 3 * i + 3),
      k = span / 32767;
    motion.set(
      [
        1 - 2 * (y * y + z * z),
        2 * (x * y - z * w),
        2 * (x * z + y * w),
        a * k,
        2 * (x * y + z * w),
        1 - 2 * (x * x + z * z),
        2 * (y * z - x * w),
        b * k,
        2 * (x * z - y * w),
        2 * (y * z + x * w),
        1 - 2 * (x * x + y * y),
        c * k,
      ],
      12 * i,
    );
  }
  return { ...about, place, uv, normal, joint, weight, index, motion };
}

// Where a point of the shape stands at a given frame: what the graphics card
// does, for the shadow, the rain and the tests.
export function posed(f, frame, place, joint, weight) {
  const out = new Float32Array(place.length),
    row = 12 * f.joints * frame;
  for (let i = 0; i < place.length / 3; i++) {
    const [x, y, z] = place.subarray(3 * i, 3 * i + 3);
    for (let k = 0; k < 4; k++) {
      const w = weight ? weight[4 * i + k] / 255 : k ? 0 : 1;
      if (!w) continue;
      const m = row + 12 * (joint ? joint[4 * i + k] : f.joints - 1);
      for (let c = 0; c < 3; c++)
        out[3 * i + c] +=
          w *
          (f.motion[m + 4 * c] * x +
            f.motion[m + 4 * c + 1] * y +
            f.motion[m + 4 * c + 2] * z +
            f.motion[m + 4 * c + 3]);
    }
  }
  return out;
}

// Cloth is woven along the body: the thread is laid from the side each part
// looks at. Turns of the weave per metre, and how deep it is.
const WEAVE = [
  [1, 0],
  [9, 1],
  [6, 0.45],
];
export function woven({ place, normal, count, index, solid }) {
  const out = new Float32Array(3 * count);
  for (let i = 0; i < count; i++) {
    const side = Math.abs(normal[4 * i]) > Math.abs(normal[4 * i + 2]),
      [turns, deep] = WEAVE[normal[4 * i + 3]];
    out.set(
      [place[3 * i + (side ? 2 : 0)] * turns, place[3 * i + 1] * turns, deep],
      3 * i,
    );
  }
  // A lock of hair is no cloth, and below nothing says that it has two sides.
  for (let i = solid; i < index.length; i++) out[3 * index[i] + 2] = -1;
  return out;
}

// The soles: where the ground is dark under somebody who stands.
export function soles(place) {
  const feet = [-1, 1].map(() => [0, 0, 0]);
  for (let i = 0; i < place.length; i += 3) {
    if (place[i + 1] > 0.03) continue;
    const f = feet[place[i] > 0 ? 1 : 0];
    f[0] += place[i];
    f[1] += place[i + 2];
    f[2]++;
  }
  return feet.map(([x, z, n]) => [x / n, z / n]);
}
