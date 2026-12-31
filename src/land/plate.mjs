// The square a place stands on. Its sides and the pitch of its height grid
// are part of the state, so nothing else may assume a size. A state without
// them is a project saved when every plate was 64 m wide.
import { highest } from "../streets/stature.mjs";
const { abs, floor, hypot, max, min, round, sqrt } = Math;

export const standard = { width: 64, length: 64 };
export const sides = [4, 400];
export const pitches = [0.05, 0.1, 0.2, 0.4, 0.8, 1.6];
// Nodes given to a place that does not ask for a pitch of its own, and the
// most that any place can have.
const usual = 41000,
  most = 262144;

// Metres of air over the plate, in steps, so that adding a floor seldom lays a
// new one. The first holds everything up to a ten-floor block on a hill.
export const skies = [44, 90, 170, 330];
const headroom = (s) =>
  skies.find((air) => air >= highest(s.houses) + 8) ?? skies.at(-1);

const known = new Map();

export function plate(s = standard) {
  const width = s.width ?? standard.width,
    length = s.length ?? standard.length;
  const air = headroom(s);
  const key = width + " " + length + " " + (s.pitch ?? 0) + " " + air;
  let p = known.get(key);
  if (!p) known.set(key, (p = survey(width, length, s.pitch, air)));
  return p;
}

const nodes = (side, pitch) => 2 * max(1, round(side / (2 * pitch))) + 1;
const count = (w, l, pitch) => nodes(w, pitch) * nodes(l, pitch);

function survey(w, l, asked, air) {
  for (const side of [w, l])
    if (!(side >= sides[0] && side <= sides[1]))
      throw RangeError("Lato della tavola non valido");
  const pitch = asked
    ? asked
    : (pitches.find((p) => count(w, l, p) <= usual) ?? pitches.at(-1));
  if (!pitches.includes(pitch) || count(w, l, pitch) > most)
    throw RangeError("Passo della tavola non valido");
  // An even number of cells keeps a node on both axes. The sides follow the
  // grid, so the cut always runs through nodes.
  const nx = nodes(w, pitch),
    nz = nodes(l, pitch);
  // Decimal steps are kept as cells per metre: x * 2.5 is exact, x / 0.4 is not.
  const density = 1 / pitch;
  const width = (nx - 1) / density,
    length = (nz - 1) / density;
  const hx = width / 2,
    hz = length / 2;
  return Object.freeze({
    width,
    length,
    hx,
    hz,
    pitch,
    density,
    nx,
    nz,
    size: nx * nz,
    air,
    // Fractional grid coordinates of a point in metres, and back.
    u: (x) => (x + hx) * density,
    v: (z) => (z + hz) * density,
    x: (i) => i * pitch - hx,
    z: (j) => j * pitch - hz,
    // Nearest node. Points outside the plate belong to its edge.
    node: (x, z) =>
      min(nz - 1, max(0, round((z + hz) * density))) * nx +
      min(nx - 1, max(0, round((x + hx) * density))),
    // Metres left before the edge, negative outside.
    margin: (x, z) => min(hx - abs(x), hz - abs(z)),
    // Things scattered over the ground keep their number per square metre.
    share: (width * length) / (standard.width * standard.length),
    // A map of the plate, named by the side it has on the standard one. A
    // small plate spends the same texels on less ground, so it gets finer.
    // A large one keeps the grain until it meets the largest side allowed.
    map(side, limit = 4 * side) {
      const grain =
        (side / standard.width) *
        max(1, sqrt((standard.width * standard.length) / (width * length)));
      const k = min(grain, limit / max(width, length));
      return [max(1, floor(width * k)), max(1, floor(length * k))];
    },
  });
}

// Texels along the square in which the arrival of the waves is traced.
export const travelSize = (p) =>
  min(512, max(64, 2 * round(max(p.width, p.length))));

// Half the side of the square seen by the sun, with room for what stands on
// the plate, and how far back lights and lenses stand compared with 64 m.
// Among towers the sun aims at the middle of the air, not at the ground.
export const sunAim = (p) => (p.air - skies[0]) / 2;
export const sunReach = (p) => {
  const r = hypot(p.hx, p.hz);
  return hypot(max((45 * r) / hypot(32, 32), min(45, r + 12)), sunAim(p));
};
export const distances = (p) =>
  max(1, max(p.width, p.length, p.air > skies[0] ? p.air : 0) / standard.width);

// Air above the plate that is surveyed from the zenith, for snow, rain and
// falling petals: the height of the eye and the depth it sees below it.
export const zenith = (p) => [p.air + 12, p.air + 52];

// The same facts for the shaders. All materials of a scene share these
// objects, so laying another plate reaches every one of them at once.
export function plateUniforms(p = plate()) {
  return layPlate({ plateSpan: {}, plateGrid: {}, plateSky: {} }, p);
}
export function layPlate(u, p) {
  u.plateSpan.plate = p;
  u.plateSpan.value = [p.hx, p.hz, 1 / p.width, 1 / p.length];
  u.plateGrid.value = [p.density / p.nx, p.density / p.nz, p.nx, p.nz];
  u.plateSky.value = zenith(p);
  return u;
}
export const plateIn = (u) => u.plateSpan.plate;
const bare = plateUniforms();

// Every material that reads a map of the plate goes through these functions.
// Snippets that use them include each other, so the declarations guard
// themselves.
export const plateGLSL = `
#ifndef PLATE
#define PLATE
uniform vec4 plateSpan,plateGrid;
uniform vec2 plateSky;
vec2 plateUV(vec2 q){return q*plateSpan.zw+.5;}
// The arrival of the waves is traced on a square over the longer side.
vec2 travelUV(vec2 q){return q*min(plateSpan.z,plateSpan.w)+.5;}
vec2 nodeUV(vec2 q){return q*plateGrid.xy+.5;}
float plateMargin(vec2 q){return min(plateSpan.x-abs(q.x),plateSpan.y-abs(q.y));}
// How much taller than usual the column of falling rain and snow is.
float fallHeight(){return clamp((plateSky.x-12.)/44.,1.,3.);}
float roofAt(sampler2D survey,vec2 uv){return plateSky.x-plateSky.y*texture2D(survey,uv).r;}
#endif
`;

// For three's own materials, whose shaders are amended when they compile.
export function plateInto(uniforms, u) {
  for (const k in bare) uniforms[k] = u[k] ?? bare[k];
}
export function onPlate(shader, u) {
  plateInto(shader.uniforms, u);
  shader.vertexShader = plateGLSL + shader.vertexShader;
  shader.fragmentShader = plateGLSL + shader.fragmentShader;
}
