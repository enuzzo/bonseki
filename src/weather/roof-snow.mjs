import * as T from "three";
// Corners come from the builder itself. This is a shallow rolled sheet over
// each pitch, with a tighter radius at its lower lip and a closed underside.
export function snowSheet(pitches) {
  const pos = [],
    ripples = [],
    faces = [];
  const samples = (length) => {
    const cols = Math.ceil(length / 0.37);
    const xs = [0, 0.024, 0.067];
    for (let i = 0; i <= cols; i++)
      xs.push(0.116 + ((length - 0.232) * i) / cols);
    xs.push(length - 0.067, length - 0.024, length);
    return xs;
  };
  for (const [A, B, C, load, rolls = 0] of pitches) {
    const W = Math.hypot(...B.map((v, i) => v - A[i]));
    const D = Math.hypot(...C.map((v, i) => v - A[i]));
    // Reuse the actual tile count. Only the exposed porch band needs
    // extra samples over each convex rib and the channel beside it.
    const xs = rolls ? Array.from({ length: rolls * 4 + 1 }, (_, i) =>
      W * (Math.floor(i / 4) + [0, 0.14, 0.32, 0.64][i % 4]) / rolls,
    ) : samples(W),
      zs = samples(D);
    const w = xs.length;
    const j0 = pos.length / 3;
    for (let k = 0; k < zs.length; k++) {
      for (let i = 0; i < w; i++) {
        const j = pos.length / 3;
        const x = xs[i],
          z = zs[k];
        const e = Math.min(x, W - x, z, D - z);
        const t = Math.max(0, 1 - e / 0.116);
        const jiggle =
          0.4 +
          0.2 * Math.sin(x * 5 + 0.68 * z) +
          0.27 * Math.cos(z * 4.4 - 1.42 * x) +
          0.13 * Math.sin((x - z) * 10.71);
        // On a narrow sheltered awning melt cuts into the upper edge
        // and leaves thicker pockets near the exposed lip.
        const awning = rolls > 0;
        const shelter = awning ? (z / D) ** 2 * (0.49 + 0.26 * jiggle) : 0;
        const drift = 0.54 + 0.23 * Math.sin(x * 13 + z * 3) +
          0.18 * Math.sin(24 * x - 7 * z);
        const cap = (0.985 - 0.17 * jiggle - (0.59 - 0.19 * drift) * t * t)
          * load * (1 - shelter);
        // Full height is stored in winterLift. The shader
        // moves it downwards in partial cover, revealing the ceramic ribs.
        const rib = awning ? [0.012, 0.049, 0.015, 0][i % 4] : 0;
        const h = 0.231 * cap + rib * (1 - 0.65 * z / D);
        const retreat = awning ? z * (0.78 + 0.32 * drift) : z;
        const align = (v, a) => v + ((B[a] - v) * x) / W + ((C[a] - v) * retreat) / D;
        pos.push(
          align(A[0], 0),
          align(A[1], 1) + h - 0.012 * t,
          align(A[2], 2),
        );
        ripples.push(h);
        if (k && i) faces.push(j - w - 1, j - w, j, j - w - 1, j, j - 1);
      }
    }
    const edge = [];
    for (let i = 0; i < w; i++) edge.push(j0 + i);
    for (let k = 1; k < zs.length; k++) edge.push(j0 + k * w + w - 1);
    for (let i = w - 2; i >= 0; i--) edge.push(j0 + (zs.length - 1) * w + i);
    for (let k = zs.length - 2; k > 0; k--) edge.push(j0 + k * w);
    const base = pos.length / 3;
    for (const [i, idx] of edge.entries()) {
      pos.push(
        pos[idx * 3],
        pos[idx * 3 + 1] - ripples[idx] - 0.03,
        pos[idx * 3 + 2],
      );
      ripples.push(0);
      const n = (i + 1) % edge.length;
      faces.push(idx, base + i, base + n, idx, base + n, edge[n]);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("winterLift", new T.Float32BufferAttribute(ripples, 1));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}
export function blanketMaterial(un) {
  const mat = new T.MeshStandardMaterial({ color: 0xe9f1fb, roughness: 0.93 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.snow = un.snow;
    shader.uniforms.patina = un.noiseMap;
    shader.vertexShader =
      "attribute float winterLift; uniform float snow; varying vec3 sheetP;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        transformed.y-=winterLift*(1.-smoothstep(.085,1.,snow));
        sheetP=transformed;`,
      );
    shader.fragmentShader =
      "varying vec3 sheetP; uniform sampler2D patina;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 face=sheetP.xz+sheetP.y*vec2(.51,-.85);
        float salt=texture2D(patina,face*.153).g-.5;
        float lump=texture2D(patina,face*.014).r-.5;
        diffuseColor.rgb*=1.+.13*salt+.15*lump;`,
      ).replace(
        "#include <opaque_fragment>",
        `// Soft shoulder for snow lit by both sun and sky.
        vec3 peak=max(outgoingLight-.54,vec3(0.));
        outgoingLight=min(outgoingLight,vec3(.54))+.46*peak/(.46+peak);
        #include <opaque_fragment>`,
      );
  };
  return mat;
}
