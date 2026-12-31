// Rock faces photographed on real cliffs (Poly Haven, CC0), made light by
// tools/scans.py. Each lies flat in its own axes: x along the hill, y up the
// slope, z out of it, in metres. `rim` is the distance from its torn border,
// `twin` joins the vertices that a seam of the photograph has split.
const known = new Map();

export function unpack(buffer) {
  const count = new Uint32Array(buffer, 0, 1)[0],
    sizes = new Uint32Array(buffer, 4, 2 * count);
  let at = 4 + 8 * count;
  const take = (Kind, n) => {
    const a = new Kind(buffer, at, n);
    at += n * 2;
    return a;
  };
  return Array.from({ length: count }, (_, i) => {
    const n = sizes[2 * i],
      m = sizes[2 * i + 1];
    const face = {
      position: Float32Array.from(take(Int16Array, 3 * n), (v) => v / 1000),
      uv: Float32Array.from(take(Uint16Array, 2 * n), (v) => v / 65535),
      rim: Float32Array.from(take(Uint16Array, n), (v) => v / 1000),
      twin: take(Uint16Array, n),
      index: take(Uint16Array, m),
    };
    at += 2 * (m % 2);
    return face;
  });
}

export const facesOf = (name) => known.get(name);
export const learnFaces = (name, buffer) =>
  known.set(name, unpack(buffer)).get(name);
