import assert from "node:assert/strict";
import { gpuProbe } from "../support/gpu-probe.mjs";
// Prism on a card. Sample the contact at known world distances; compare
// to the same image without obscurance, including background coverage.
const measure = await gpuProbe(
  'export * as three from "three";export {nearShade} from "/src/render/ambient.js";',
  async () => {
    const { three: T, nearShade } = await import("/measure.js");
    const r = new T.WebGLRenderer({ alpha: true, antialias: false });
    const base = new T.WebGLRenderTarget(1, 1, {
      depthTexture: new T.DepthTexture(1, 1),
    });
    const ao = nearShade(base);
    const scene = new T.Scene(),
      eye = new T.PerspectiveCamera(24, 1, 1, 520);
    const white = new T.MeshBasicMaterial({ color: 0xbdbdbd });
    const card = new T.Mesh(
      new T.PlaneGeometry(7.5, 6.1).rotateX(-Math.PI / 2),
      white,
    );
    const wall = new T.Mesh(new T.BoxGeometry(1.7, 1, 0.6), white);
    wall.position.set(0, 0.5, -0.3);
    scene.add(card, wall);
    // This measures contact alone: no light of the scene to redistribute.
    const lit = new T.DepthTexture(1, 1);
    lit.compareFunction = T.LessEqualCompare;
    lit.needsUpdate = true;
    const quiet = Object.fromEntries(
      Object.entries({
        plateSpan: new T.Vector4(64, 64, 64, 64),
        plateGrid: new T.Vector4(1, 1, 1, 1),
        plateSky: new T.Vector2(1, 1),
        probeCells: new T.Vector3(1, 1, 1),
        probeRise: new T.Vector2(0, 1),
        probeOpen: null,
        probeWarm: null,
        probeLean: null,
        probePower: 0,
        crownDepth: lit,
        crownMatrix: new T.Matrix4(),
        canopyPower: 0,
        solarDepth: lit,
        solarMatrix: new T.Matrix4(),
        keyLight: new T.Color(0),
        skyAbove: new T.Color(0),
        skyBelow: new T.Color(0),
        sun: new T.Vector3(0, 1, 0),
      }).map(([k, value]) => [k, { value }]),
    );
    const all = [];
    try {
      for (const [w, h, angle, arm, edges] of [
        [960, 540, 19, 10, 0],
        [960, 540, 43, 10, 4],
        [777, 483, 68, 12, 0],
        [960, 540, 47, 38, 4],
        [1280, 720, 22, 82, 0],
      ]) {
        const t = (angle * Math.PI) / 180;
        eye.aspect = w / h;
        eye.position.set(0, arm * Math.sin(t), arm * Math.cos(t));
        eye.lookAt(0, 0, 0);
        eye.updateProjectionMatrix();
        eye.updateMatrixWorld();
        if (base.samples !== edges) {
          base.dispose();
          base.samples = edges;
        }
        base.setSize(w, h);
        r.setRenderTarget(base);
        r.render(scene, eye);
        const prev = new Uint8Array(w * h * 4),
          next = prev.slice();
        const bypass = ao(r, quiet, eye, 0) === base.texture;
        r.readRenderTargetPixels(base, 0, 0, w, h, prev);
        ao(r, quiet, eye, 0.82);
        // The shaded picture is half float, the input here is 8 bit.
        const halves = new Uint16Array(next.length);
        r.readRenderTargetPixels(r.getRenderTarget(), 0, 0, w, h, halves);
        for (let i = 0; i < next.length; i++)
          next[i] = Math.round(255 * T.DataUtils.fromHalfFloat(halves[i]));
        let er = 0,
          negative = 0,
          background = 0,
          flat = 0,
          avg = 0,
          near = 0,
          n = 0,
          edge = 0;
        for (let i = 0; i < prev.length; i += 4) {
          if (prev[i + 3] !== next[i + 3]) er++;
          if (next[i] > prev[i]) negative++;
          if (prev[i + 3] === 0 && next[i] !== prev[i]) background++;
        }
        const test = (x, z) => {
          const p = new T.Vector3(x, 0, z).project(eye);
          if (Math.abs(p.x) > 0.996 || Math.abs(p.y) > 0.996) return null;
          const i =
            4 *
            (Math.floor(((p.y + 1) * h) / 2) * w +
              Math.floor(((p.x + 1) * w) / 2));
          if (prev[i + 3] !== 255) return null;
          return prev[i] - next[i];
        };
        for (let x = -0.74; x <= 0.74; x += 0.02) {
          for (let d = 0.05; d < 0.28; d += 0.02) {
            const q = test(x, d);
            if (q !== null) {
              near += q;
              n++;
            }
          }
          for (let d = 1.98; d < 2.8; d += 0.02) {
            const q = test(x, d);
            if (q !== null) {
              avg += q * q;
              flat++;
            }
          }
          edge = Math.max(edge, test(x, 2.95));
        }
        all.push({
          w,
          h,
          angle,
          arm,
          edges,
          bypass,
          er,
          negative,
          background,
          near: +(near / n).toFixed(2),
          rms: +Math.sqrt(avg / flat).toFixed(2),
          edge,
          flat,
        });
      }
      return all;
    } finally {
      ao.dispose();
      base.dispose();
      lit.dispose();
      white.dispose();
      card.geometry.dispose();
      wall.geometry.dispose();
      r.dispose();
    }
  },
);
console.table(measure);
for (const v of measure) {
  assert(v.bypass, "Ombre disattivate");
  assert.equal(v.er + v.negative + v.background, 0, "Alfa o sfondo modificati");
  assert(v.flat > 200 && v.rms < 1.6, "Sfumatura sulla carta libera");
  assert(v.near > 3.5, "Manca il contatto");
}
