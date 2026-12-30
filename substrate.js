import * as T from "three";
// Tileable 3D field of irregular mineral cells. One MiB, built just once.
// R = distance to core, G = thickness to joint, B = tint, A = face gradient.
export function substrate() {
  const size = 64,
    cells = 6;
  const buf = new Uint8Array(size ** 3 * 4);
  let key = 337;
  const centers = Float32Array.from({ length: cells ** 3 * 4 }, () => {
    key = (Math.imul(key, 1664525) + 1013904223) >>> 0;
    return key / 4294967296;
  });
  const coord = (i) => ((i + 0.5) * cells) / size;
  const wrap = (i) => (i + cells) % cells;
  let cursor = 0;
  for (let k = 0; k < size; k++)
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const x = coord(i),
          y = coord(j),
          z = coord(k);
        const u = Math.floor(x),
          v = Math.floor(y),
          w = Math.floor(z);
        let near = 9,
          second = 9,
          tint = 0,
          face = 0;
        for (let c = w - 1; c <= w + 1; c++)
          for (let b = v - 1; b <= v + 1; b++) {
            const row = cells * (wrap(b) + cells * wrap(c));
            for (let a = u - 1; a <= u + 1; a++) {
              const idx = 4 * (row + wrap(a));
              const dx = x - a - 0.12 - 0.76 * centers[idx];
              const dy = y - b - 0.12 - 0.76 * centers[idx + 1];
              const dz = z - c - 0.12 - 0.76 * centers[idx + 2];
              const d = dx * dx + dy * dy + dz * dz;
              if (d < near) {
                second = near;
                near = d;
                tint = centers[idx + 3];
                face = 0.5 + dy * 0.46 - dx * 0.18 + dz * 0.13;
              } else if (d < second) second = d;
            }
          }
        buf[cursor++] = Math.min(255, Math.sqrt(near) * 255);
        buf[cursor++] = Math.min(
          255,
          Math.max(0, Math.sqrt(second) - Math.sqrt(near)) * 510,
        );
        buf[cursor++] = tint * 255;
        buf[cursor++] = Math.min(255, Math.max(0, face * 255));
      }
  const t = new T.Data3DTexture(buf, size, size, size);
  t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export const matrixField = `
uniform highp sampler3D mineralField;
uniform float seed;
vec3 mineralCoord(vec3 p){
 vec3 v=p+vec3(seed*1.72,seed*.45,-seed*.38);
 // Oblique axes keep each face of the slab distinct.
 return vec3(.8*v.x+.6*v.z,v.y*1.52,.8*v.z-.6*v.x);
}
vec4 mineralSample(vec3 v){
 vec3 warp=texture(mineralField,v.zxy*.039).brg-.5;
 return texture(mineralField,v*.093+warp*.072);
}
float fractureLight(vec4 v){
 return (.56+.62*v.b+.35*(v.a-.5))*(.61+.39*smoothstep(.03,.31,v.g));
}
`;
