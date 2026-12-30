import { strict as assert } from "node:assert";
import { gpuProbe } from "../support/gpu-probe.mjs";

// Inject isolated sinusoids into both GPU attachments. Their exact inverse
// is known in closed form, independent of the order of the GPU passes.
const result = await gpuProbe(
  'export * as three from "three";export {OceanSim,N} from "/src/ultra/water/OceanSim.js";',
  async () => {
    const { three: T, OceanSim, N } = await import("/measure.js");
    const renderer = new T.WebGLRenderer();
    try {
      const sea = new OceanSim(renderer);
      const input = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        depthWrite: false,
        depthTest: false,
        vertexShader:
          "in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `precision highp float;precision highp int;
          layout(location=0)out vec4 a;layout(location=1)out vec4 b;
          void main(){
            ivec2 uv=ivec2(gl_FragCoord.xy);
            int k=uv.y/${N};
            uv.y=uv.y%${N};
            float onMode=uv==ivec2(17*k+1, 11+k*7)?1.:0.;
            float second=uv==ivec2(${N}-3, ${N}-19)?1.:0.;
            a=onMode*vec4(.5,.25,0.,-1.)+second*vec4(-.125,0.,.25,.25);
            b=onMode*vec4(-1.,0.,.125,.75)+second*vec4(0.,-.25,-.25,0.);
          }`,
      });
      sea.quad.material = input;
      sea.quad.render(renderer, sea.ping);
      renderer.info.autoReset = false;
      renderer.info.reset();
      const out = sea.inverseTransform();
      const calls = renderer.info.render.calls;
      renderer.setRenderTarget(null);
      let err = 0,
        max = 0,
        count = 0;
      for (let channel = 0; channel < 2; channel++) {
        const pixels = new Uint16Array(N * N * 16);
        renderer.readRenderTargetPixels(
          out,
          0,
          0,
          N,
          4 * N,
          pixels,
          undefined,
          channel,
        );
        for (let j = 0; j < N * 4; j++)
          for (let i = 0; i < N; i++) {
            const k = Math.floor(j / N),
              y = j % N;
            const phi =
              (Math.PI * 2 * (i * (17 * k + 1) + y * (11 + k * 7))) / N;
            const theta = (Math.PI * 2 * (-3 * i - 19 * y)) / N;
            const a = channel ? [-1, 0, 0.125, 0.75] : [0.5, 0.25, 0, -1];
            const b = channel ? [0, -0.25, -0.25, 0] : [-0.125, 0, 0.25, 0.25];
            for (let c = 0; c < 4; c++) {
              const value = (p, a) =>
                Math.cos(a) * p[c] + (c % 2 ? 1 : -1) * Math.sin(a) * p[c ^ 1];
              const reference = value(a, phi) + value(b, theta);
              const v = T.DataUtils.fromHalfFloat(pixels[4 * (j * N + i) + c]);
              const d = Math.abs(v - reference);
              max = Math.max(max, d);
              err += d * d;
              count++;
            }
          }
      }
      input.dispose();
      return { count, max, rms: Math.sqrt(err / count), calls };
    } finally {
      renderer.dispose();
    }
  },
);
console.log(result);
assert(result.rms < 0.001 && result.max < 0.004);
assert.equal(result.calls, 8);
