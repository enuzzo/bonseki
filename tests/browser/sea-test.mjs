import { strict as assert } from "node:assert";
import { gpuProbe } from "../support/gpu-probe.mjs";
const cases = [
  ["Specchio", 0, 0, 9],
  ["Placida", 0, 1, 9],
  ["Brezza", 0, 2, 9],
  ["Caraibi lunga", 0, 3, 9],
  ["Caraibi forte", 0, 4, 9],
  ["Laguna forte", 1, 4, 4],
  ["Oceano lunga", 2, 3, 14],
  ["Oceano forte", 2, 4, 14],
  ["Lago forte", 3, 4, 10],
  ["Lago lungo", 3, 3, 10],
  ["Teso a 24 m/s", 0, 4, 6, 24, 142],
  ["Brezza 50%", 0, 2, 9, 6, 35, 50],
  ["Brezza 150%", 0, 2, 9, 6, 35, 150],
  ["Forte 2 m", 2, 4, 2],
];
const results = await gpuProbe(
  'export * as three from "three";export {OceanSim} from "/src/ultra/water/OceanSim.js";export {wavePoint} from "/src/render/material.js";export {seaState} from "/src/water/seaState.mjs";export {plateUniforms} from "/src/land/plate.mjs";',
  async ({ cases, steps }) => {
    const {
      three: T,
      OceanSim,
      wavePoint,
      seaState,
      plateUniforms,
    } = await import("/measure.js");
    const r = new T.WebGLRenderer();
    try {
      const sim = new OceanSim(r);
      const side = 64,
        n = side * side;
      const field = new T.DataTexture(
        new Float32Array(2 * 4),
        2,
        1,
        T.RGBAFormat,
        T.FloatType,
      );
      const blank = new T.DataTexture(
        new Float32Array(4),
        1,
        1,
        T.RGBAFormat,
        T.FloatType,
      );
      blank.needsUpdate = true;
      const u = { ...plateUniforms() };
      for (const [k, value] of Object.entries({
        shore: field,
        travel: blank,
        modes: blank,
        d0: blank,
        d1: blank,
        d2: blank,
        river: 0,
        sea: 0,
        amp: 1,
        roughSea: 0,
        time: 0,
        breeze: new T.Vector2(),
        gale: 0,
      }))
        u[k] = { value };
      const geo = new T.BufferGeometry();
      geo.setAttribute(
        "position",
        new T.BufferAttribute(new Float32Array(n * 3), 3),
      );
      const mat = new T.ShaderMaterial({
        uniforms: u,
        depthTest: false,
        depthWrite: false,
        vertexShader: [
          "uniform sampler2D shore,travel,d0,d1,d2;uniform vec2 breeze;",
          "uniform float time,amp,sea,roughSea,river,gale; varying vec4 sampleWater;",
          wavePoint,
          "void main(){float crest; vec2 p=vec2(gl_VertexID%64,gl_VertexID/64)+.5;",
          "vec2 q=p-32.;vec2 w=breeze*.46;",
          "float raw=texture2D(d0,q/600.).y+texture2D(d1,q/85.).y+texture2D(d2,q/12.).y;",
          "sampleWater=vec4(wavePoint(q,crest).y,wavePoint(q+w,crest).y,wavePoint(q-w,crest).y,raw*amp);",
          "gl_Position=vec4(q/32.,0.,1.);gl_PointSize=1.;}",
        ].join("\n"),
        fragmentShader:
          "varying vec4 sampleWater;void main(){gl_FragColor=sampleWater;}",
      });
      const batch = new T.Points(geo, mat);
      batch.frustumCulled = false;
      const cam = new T.Camera(),
        target = new T.WebGLRenderTarget(side, side, {
          type: T.FloatType,
          depthBuffer: false,
        });
      const frame = new Float32Array(4 * n),
        after = new Float32Array(4 * n);
      function grab(t, dt, output) {
        sim.time = t - dt;
        sim.update(dt);
        for (let j = 0; j < 3; j++) u["d" + j].value = sim.displacement[j];
        u.time.value = t;
        r.setRenderTarget(target);
        r.render(batch, cam);
        r.readRenderTargetPixels(target, 0, 0, side, side, output);
      }
      const rows = [];
      for (const [
        title,
        type,
        tide,
        depth,
        wind = [0, 2, 6, 12, 19][tide],
        angle = 35,
        height = 100,
      ] of cases) {
        const state = seaState({
          type,
          tide,
          depth,
          wind,
          angle,
          waveHeight: height,
        });
        field.image.data.set([-depth, 0, 0, 0, -2, 0, 0, 0]);
        field.needsUpdate = true;
        u.breeze.value.set(
          Math.cos((angle * Math.PI) / 180),
          Math.sin((angle * Math.PI) / 180),
        );
        u.amp.value = state.amp;
        u.roughSea.value = state.open;
        u.gale.value = state.gale ?? 0;
        Object.assign(sim.params, state.params);
        sim.dirty = true;
        let mean = 0,
          ms = 0,
          raw = 0,
          k = 0,
          min = Infinity,
          max = -Infinity,
          trough = Infinity,
          crest = -Infinity,
          down = 0,
          up = 0;
        // 1,792 points in each half, sampled across one loop. Offset
        // the 2 m shoal outside the comparison used for wave direction.
        for (let j = 0; j < steps; j++) {
          const t = 3.411 + j * (289.33 / steps);
          grab(t, 1.8, frame);
          grab(t + 0.098, 0.098, after);
          for (let m = 0; m < n; m++) {
            const idx = m * 4,
              i = m % side,
              h = frame[idx];
            if (i >= 2 && i < 30) {
              mean += h;
              ms += h * h;
              raw += frame[idx + 3] ** 2;
              k++;
              max = Math.max(h, max);
              min = Math.min(h, min);
              down += (after[idx + 1] - h) ** 2;
              up += (after[idx + 2] - h) ** 2;
            } else if (i > 33 && i < 62) {
              trough = Math.min(trough, h);
              crest = Math.max(crest, h);
            }
          }
        }
        const fix = (v) => +v.toFixed(3);
        rows.push({
          title,
          depth,
          raw: fix(4 * Math.sqrt(raw / k)),
          Hs: fix(4 * Math.sqrt(Math.max(0, ms / k - (mean / k) ** 2))),
          mean: fix(mean / k),
          min: fix(min),
          max: fix(max),
          shoal: fix(crest - trough),
          direction: fix((up - down) / Math.max(1e-10, up + down)),
        });
      }
      return rows;
    } finally {
      r.dispose();
    }
  },
  { cases, steps: Number(process.env.SAMPLES || 36) },
);
console.table(results);
for (const row of results) {
  assert(
    Object.entries(row).every(
      ([key, v]) => key === "title" || Number.isFinite(v),
    ),
  );
}
assert.equal(results[0].Hs, 0);
// These are regression envelopes for the authored presets, not buoy data.
for (const row of results.slice(1)) {
  assert(row.direction > 0.12, row.title + " · fronte contro vento");
  assert(row.shoal <= 1.421, row.title + " · limite del basso fondale");
  assert(
    row.max < row.depth * 0.356 && row.min > -row.depth * 0.356,
    row.title + " · cavo o cresta",
  );
}
for (const [i, min, max] of [
  [1, 0.01, 0.065],
  [2, 0.31, 0.65],
  [3, 1.01, 2.1],
  [4, 2, 3.4],
  [5, 0.56, 1.27],
  [6, 1.65, 3.2],
  [7, 2.72, 4.7],
  [8, 0.89, 1.8],
  [9, 0.33, 0.79],
  [13, 0.75, 1.41],
]) {
  const row = results[i];
  assert(
    row.Hs >= min && row.Hs <= max,
    row.title + " · altezza significativa",
  );
}
assert(Math.abs(results[11].Hs / results[2].Hs - 0.5) < 0.05);
assert(Math.abs(results[12].Hs / results[2].Hs - 1.5) < 0.05);
