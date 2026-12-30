import assert from "node:assert/strict";
import { gpuProbe } from "../support/gpu-probe.mjs";

// A neutral card must stay constant under a parallel light, even when it
// casts onto itself. The test cube must still shadow it immediately at the foot.
const report = await gpuProbe(
  'export * as three from "three";export {litPlane} from "/src/render/lit-plane.js";export {solarDepth,cacheSunFraction} from "/src/render/canopyLight.js";export {palmStem} from "/src/plants/canopy.mjs";',
  async () => {
    const {
      three: T,
      litPlane,
      solarDepth,
      cacheSunFraction,
      palmStem,
    } = await import("/measure.js");
    const stem = palmStem();
    if (
      stem.index.count / 3 > 1740 ||
      !stem.attributes.palmSurface ||
      Object.values(stem.attributes).some(
        (a) => !a.array.every(Number.isFinite),
      )
    )
      throw Error("Fusto o coordinate non validi");
    stem.dispose();
    const r = new T.WebGLRenderer({ antialias: false });
    try {
      const w = 780,
        h = 320;
      r.setSize(w, h);
      r.shadowMap.enabled = true;
      r.shadowMap.type = T.PCFShadowMap;
      const gl = r.getContext();
      const scene = new T.Scene(),
        camera = new T.OrthographicCamera(-3.9, 3.9, 1.6, -1.6, 0.1, 80);
      camera.position.set(0, 14, 0);
      camera.up.set(0, 0, -1);
      camera.lookAt(0, 0, 0);
      const card = new T.Mesh(
        new T.PlaneGeometry(95, 95).rotateX(-Math.PI / 2),
      );
      card.receiveShadow = card.castShadow = true;
      const cube = new T.Mesh(
        new T.BoxGeometry(0.8, 2, 0.8),
        new T.MeshBasicMaterial({ color: 0x666666 }),
      );
      cube.position.y = 1;
      cube.castShadow = true;
      const light = new T.DirectionalLight(0xffffff, 2.4);
      light.castShadow = true;
      light.shadow.mapSize.set(2048, 2048);
      Object.assign(light.shadow.camera, {
        left: -45,
        right: 45,
        bottom: -45,
        top: 45,
        near: 0.5,
        far: 170,
      });
      light.shadow.normalBias = 0.025;
      light.shadow.bias = -0.000098;
      light.shadow.radius = 1.26;
      scene.add(light, card, cube, new T.AmbientLight(0xffffff, 0.34));
      const paper = () =>
        new T.MeshStandardMaterial({
          color: 0xadaaad,
          roughness: 1,
          shadowSide: T.DoubleSide,
        });
      const old = paper(),
        next = litPlane(paper()),
        native = litPlane(paper(), solarDepth(light));
      const pixels = new Uint8Array(w * h * 4);
      const runs = [];
      for (const angle of [12, 25, 39, 54, 67, 81]) {
        const a = (angle * Math.PI) / 180;
        light.position.set(Math.cos(a) * 70, Math.sin(a) * 70, 0);
        const row = [];
        for (const mat of [old, next, native]) {
          card.material = mat;
          // Both versions see the front of the blocker. Only change the receiver.
          cube.material.shadowSide = T.DoubleSide;
          r.render(scene, camera);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          const value = (x, y) => pixels[(y * w + x) * 4];
          let total = 0,
            square = 0,
            base = 0,
            n = 0;
          for (let y = 50; y < h - 50; y++) {
            for (let x = 500; x < w - 30; x++) {
              const v = value(x, y);
              total += v;
              square += v * v;
              n++;
            }
            if (Math.abs(y - h / 2) < 20) base += value(w / 2 - 44, y) / 39;
          }
          const avg = total / n;
          row.push({
            mean: +avg.toFixed(2),
            rms: +Math.sqrt(Math.max(0, square / n - avg * avg)).toFixed(3),
            base: +base.toFixed(2),
          });
        }
        runs.push([angle, ...row]);
      }
      // Isola uses the alpha channel on the cached dry plate to record
      // the share of direct sunlight. A solid object blocks that share.
      const beam = { value: true };
      const inspect = cacheSunFraction(
        litPlane(paper(), { value: light.shadow.map.depthTexture }),
        beam,
      );
      const plate = new T.WebGLRenderTarget(w, h);
      card.material = inspect;
      light.position.set(45, 45, 0);
      const under = (w / 2 - 100 + (h / 2) * w) * 4;
      const clear = (w / 2 + 100 + (h / 2) * w) * 4;
      const sample = () => {
        r.setRenderTarget(plate);
        r.render(scene, camera);
        r.readRenderTargetPixels(plate, 0, 0, w, h, pixels);
        return [
          pixels[under],
          pixels[clear],
          pixels[under + 3],
          pixels[clear + 3],
        ];
      };
      const [dark, lit, blocked, open] = sample();
      beam.value = false;
      const [D, L, a, b] = sample();
      if (
        Math.abs(blocked - 197) > 1 ||
        open < 220 ||
        open > 251 ||
        a !== 255 ||
        b !== 255 ||
        dark !== D ||
        lit !== L ||
        Math.abs(lit * (1 - (open - 197) / 54) - dark) > 2
      )
        throw Error(
          "Luce diretta incoerente " +
            [dark, lit, blocked, open, D, L, a, b].join(","),
        );
      r.setRenderTarget(null);
      plate.dispose();
      return runs;
    } finally {
      r.dispose();
    }
  },
);
for (const [angle, old, next, native] of report)
  console.log(angle, old, next, native);
for (const [angle, old, next, native] of report) {
  assert.deepEqual(native, next);
  assert(next.rms < 0.52, "Il cartoncino ha una rigatura");
  assert(next.base < 0.78 * next.mean, "Ombra staccata dal piede");
}
assert(report.some(([, old, next]) => old.rms - next.rms > 1.8));
