import assert from "node:assert/strict";
import { gpuProbe } from "../support/gpu-probe.mjs";
import { inspectSet } from "../support/inspect-set.mjs";
const data = await gpuProbe(
  'export * as three from "three";export {reflectionLaw} from "/src/water/reflection.mjs";export {setLensRange} from "/src/render/optics.mjs";',
  async () => {
    const {
      three: T,
      reflectionLaw,
      setLensRange,
    } = await import("/measure.js");
    const r = new T.WebGLRenderer();
    const target = new T.WebGLRenderTarget(1, 1, {
      depthBuffer: false,
      type: T.FloatType,
    });
    const eye = new T.PerspectiveCamera(33, 1.56, 1, 520);
    const other = eye.clone();
    const u = Object.fromEntries(
      ["v", "up", "ray", "start", "hit", "film"].map((name) => [
        name,
        { value: new T.Vector3() },
      ]),
    );
    u.lensRange = { value: setLensRange(new T.Vector4(), eye) };
    u.film.value.set(
      eye.projectionMatrix.elements[0],
      eye.projectionMatrix.elements[5],
      0,
    );
    const card = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: u,
        depthTest: false,
        vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader:
          reflectionLaw +
          `
     uniform vec3 v,up,ray,start,hit,film;
     void main(){
       vec3 n=vec3(0.,1.,0.);
       float a=airToWater(n,v,up,0.).x;
       float b=airToWater(n,v,up,1.).x;
       vec2 p=mix(start.xy,mirrorDirection(ray,mat3(viewMatrix),film.xy),mirrorLever(start.z,hit.z));
       gl_FragColor=vec4(a,b,p);
     }`,
      }),
    );
    try {
      r.setRenderTarget(target);
      const rows = [];
      const pixel = new Float32Array(4);
      // Hit the mirror both at full depth and on the low macro rig.
      for (const front of [1, 0.125, 0.3625]) {
        eye.near = other.near = front;
        eye.updateProjectionMatrix();
        other.updateProjectionMatrix();
        setLensRange(u.lensRange.value, eye);
        for (const deg of [
          0,
          10,
          35,
          (Math.atan(1.333) * 180) / Math.PI,
          55,
          70,
          80,
          88,
          89.7,
        ]) {
          const theta = (deg * Math.PI) / 180;
          const v = new T.Vector3(Math.sin(theta), Math.cos(theta), 0);
          u.v.value.copy(v);
          u.up.value.set(-Math.cos(theta), Math.sin(theta), 0);
          for (const yaw of [0, 0.5, 1.8, 4.7]) {
            eye.position.set(17 * Math.sin(yaw), 7, 17 * Math.cos(yaw));
            eye.lookAt(0, 0, 0);
            eye.updateMatrixWorld();
            other.position.copy(eye.position);
            other.position.y *= -1;
            other.lookAt(0, 0, 0);
            other.updateMatrixWorld();
            const p = new T.Vector3(0.12, 0.029, -0.91);
            const t = p.clone().project(other);
            u.start.value.set(
              t.x * 0.5 + 0.5,
              t.y * 0.5 + 0.5,
              -p.clone().applyMatrix4(other.matrixWorldInverse).z,
            );
            const normal = new T.Vector3(0.04, 1, -0.027).normalize();
            const reflected = p
              .clone()
              .sub(eye.position)
              .normalize()
              .reflect(normal);
            u.ray.value.copy(reflected);
            let worst = 0;
            for (const d of [0, 0.01, 1.8, 5, 14]) {
              const hit = p
                .clone()
                .addScaledVector(reflected, d)
                .project(other)
                .multiplyScalar(0.5)
                .addScalar(0.5);
              u.hit.value.copy(hit);
              r.render(card, eye);
              r.readRenderTargetPixels(target, 0, 0, 1, 1, pixel);
              worst = Math.max(
                worst,
                Math.hypot(
                  (pixel[2] - hit.x) * 2064,
                  (pixel[3] - hit.y) * 1495,
                ),
              );
            }
            rows.push({
              front,
              deg,
              yaw,
              plain: pixel[0],
              filtered: pixel[1],
              worst,
            });
          }
        }
      }
      return rows;
    } finally {
      card.material.dispose();
      card.geometry.dispose();
      target.dispose();
      r.dispose();
    }
  },
);
// Independent trigonometric form, not the GLSL amplitudes.
for (const { deg, plain, filtered, worst } of data) {
  const i = (deg * Math.PI) / 180;
  const t = Math.asin(Math.sin(i) / 1.333);
  const normal = ((1.333 - 1) / (1.333 + 1)) ** 2;
  const s = i ? (Math.sin(i - t) / Math.sin(i + t)) ** 2 : normal;
  const p = i ? (Math.tan(i - t) / Math.tan(i + t)) ** 2 : normal;
  assert(Math.abs((p + s) / 2 - plain) < 0.000003, "Fresnel " + deg);
  assert(Math.abs(p - filtered) < 0.000003, "Brewster " + deg);
  assert(worst < 0.01, "impronta " + worst + " px");
}
console.table(
  data
    .filter((m) => m.yaw === 0 && m.front === 1)
    .map(({ deg, plain, filtered }) => ({
      deg: +deg.toFixed(2),
      plain: +(plain * 100).toFixed(3),
      filtered: +(filtered * 100).toFixed(3),
    })),
);
console.log(
  "Proiezione, " + data.length * 5 + " raggi. Errore massimo",
  Math.max(...data.map((x) => x.worst)).toFixed(5),
  "px",
);

await inspectSet(
  {
    pose: {
      eye: [9.42, 11.02, -40.32],
      target: [-4.1, 0.23, -13.6],
      pin: [-5.65, 0.18, -13.4],
    },
    areas: {
      house: [105, 59, 61, 24],
      sky: [713, 536, 167, 61],
      eaves: [234, 514, 96, 41],
      bridge: [634, 202, 48, 22],
    },
  },
  async ({ p, slider, sample, ready }) => {
    const panel = p.locator("aside button").first();
    const base = await sample();
    await panel.click();
    const knob = slider("Polarizzatore");
    assert.equal(await knob.inputValue(), "0");
    await knob.fill("50");
    const half = await sample();
    await knob.press("End");
    const full = await sample();
    await knob.press("Home");
    const restore = await sample();
    console.table({ base, half, full, restore });
    assert(base.sky > half.sky && half.sky > full.sky + 1);
    // The light meter opens a little when the water loses its glare.
    for (const k of ["bridge", "house"])
      assert(Math.abs(base[k] - full[k]) < 4);
    assert(Math.abs(base.sky - restore.sky) < 0.8);
    assert.equal(base.gen, full.gen);
    await knob.fill("62");
    await p.waitForFunction(
      () => JSON.parse(localStorage["isola.lab1"]).polarizer === 62,
    );
    await p.reload();
    await ready();
    await p.setViewportSize({ width: 375, height: 720 });
    await panel.tap();
    assert.equal(await knob.getAttribute("aria-valuetext"), "62%");
    await knob.scrollIntoViewIfNeeded();
    const rect = await knob.boundingBox();
    assert(
      rect &&
        rect.x >= 0 &&
        rect.y >= 0 &&
        rect.x + rect.width <= 375 &&
        rect.y + rect.height <= 720,
    );
    await knob.tap({
      position: { x: rect.width * 0.19, y: rect.height * 0.5 },
    });
    assert(+(await knob.inputValue()) < 28);
    console.log(
      "Polarizzatore · angolo, impronta, effetto selettivo, ripristino, tocco e tastiera.",
    );
  },
);
