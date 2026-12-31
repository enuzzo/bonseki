import {
  near,
  setLensRange,
  nearPlane,
  far,
  stand,
  closest,
  optics,
  macroStart,
  angleAt,
  zoomDistance,
  lateralStep,
} from "../../src/render/optics.mjs";
import { PerspectiveCamera, Vector3, Vector4 } from "three";
import assert from "node:assert/strict";

// Shortened near plane on the table. Recovery must agree for the focus,
// refraction, reflected ray and point selected from a 24-bit depth buffer.
const packed = new Vector4();
for (const x of [-35, -32.4, -15, 0, 29, 32, 33.25, 38]) {
  let prev = 0;
  for (let i = 0; i <= 144; i++) {
    const y = 0.1 + i * 0.025;
    const n = nearPlane({ x, y: y + 3, z: 1.8 }, 3);
    assert(n >= 0.125 && n <= near && n >= prev);
    if (i) assert(n - prev <= 0.01250000001);
    prev = n;
    if (Math.abs(x) >= 34 || y >= 2) assert.equal(n, near);
    if (Math.abs(x) <= 32 && y >= 0.5 && y <= 2)
      assert(Math.abs(n - y / 2) < 1e-14);
    const eye = new PerspectiveCamera(12, 1.5, n, far);
    const { x: a, y: b, z: range, w: product } = setLensRange(packed, eye);
    for (const z of [1.01 * n, 2, 6, 14, 45, 80]) {
      const p = new Vector3(0.06 * z, 0.035 * z, -z).project(eye);
      assert(Math.abs(p.z) < 1);
      const d = Math.round(((p.z + 1) / 2) * 16777215) / 16777215;
      const inverse = (b - range * d) / product;
      const tolerance = (z * z) / (n * 16777215);
      assert(Math.abs(1 / inverse - z) < tolerance);
      assert(Math.abs((1 - d) / a + d / b - inverse) < 1e-13);
      p.z = d * 2 - 1;
      assert(Math.abs(p.unproject(eye).z + z) < tolerance);
    }
  }
}
console.log(
  "Primo piano · 1 160 posizioni, obiettivo e profondità sul tavolo e ai bordi OK",
);
for (const aspect of [1.6, 1.37, 0.48])
  for (const zoom of [0.65, 1, 2.4, 4, 6, 8.2, 10, 14, 18, 22]) {
    const d = stand / zoom;
    const { tanHalf, iris, focal, gradient } = optics(aspect, d, { focus: 0 });
    const c = new PerspectiveCamera(
      (2 * Math.atan(tanHalf) * 180) / Math.PI,
      aspect,
      near,
      far,
    );
    for (const z of [d, d + 1, d - 8, d + 53]) {
      const depth = (new Vector3(0, 0, -z).project(c).z + 1) / 2;
      assert.ok(
        Math.abs((near * far) / (far - (far - near) * depth) - z) < 1e-8,
      );
    }
    for (const y of [-0.29, 0, 0.24]) {
      // Points on the inclined plane must remain in focus at any distance.
      const z = 1 / (1 / d + gradient * y * 2 * tanHalf);
      const worldY = y * z * 2 * tanHalf;
      assert.ok(Math.abs(z / d + gradient * worldY - 1) < 1e-9);
      const p = new Vector3(0.13 * z, worldY, -z);
      const a = p.clone().project(c);
      c.position.copy(p).multiplyScalar(0.22);
      c.updateMatrixWorld();
      const b = p.project(c);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-9);
      c.position.set(0, 0, 0);
      c.updateMatrixWorld();
    }
    assert.ok(iris >= 2.4 && iris <= 22 && focal > 0);
  }
console.log(
  "OK · profondità, basculaggio e punto fuori asse su 30 inquadrature",
);

// Independent geometric oracle. A horizontal sheet has points at different
// distances. The correct tilt for this sheet puts both near and far rays in focus.
for (const [aspect, pitch, distance] of [
  [1.38, 0.55, stand],
  [1.6, 0.7, 120],
  [0.5, 0.51, 90],
]) {
  const k = optics(aspect, distance, {}, pitch);
  const f = k.focal / 10;
  const horizon = Math.sqrt(1 - pitch * pitch);
  const fullTilt =
    (Math.asin((f * horizon) / (pitch * distance)) * 180) / Math.PI;
  const flat = optics(
    aspect,
    distance,
    { swing: fullTilt, autoSwing: false },
    pitch,
  );
  const reverse = optics(
    aspect,
    distance,
    { swing: -fullTilt, autoSwing: false },
    pitch,
  );
  for (const ray of [-0.09, 0.11]) {
    const z = (pitch * distance) / (pitch - ray * horizon);
    const blur = (o) => Math.abs(1 / z - (1 / distance + o.gradient * ray));
    assert(blur(flat) < 1e-10);
    assert(blur(k) < Math.abs(1 / z - 1 / distance));
    assert(blur(k) < blur(reverse));
  }
}
for (const pitch of [0.01, 0.33, 0.72, 1])
  for (const z of [1, 2.4, 4, 6, 8.2, 10, 14, 18, 22]) {
    const o = optics(1.38, stand / z, {}, pitch);
    assert(o.swing >= 0 && o.swing <= 8.501 && Number.isFinite(o.scale));
    assert.equal(optics(1.38, stand / z, { iris: 8, tilt: 0 }, pitch).scale, 0);
    assert.equal(optics(1.38, stand / z, { iris: 8 }, pitch).iris, 8);
    assert.equal(optics(1.38, stand / z, { swing: -3 }, pitch).swing, -3);
  }
console.log(
  "OK · piano orizzontale, verso del basculaggio, diaframma e fuoco manuale",
);
// The eye may orbit a target displaced vertically from the water (a cabin,
// an island or a control point). Two such orbits at the same camera height
// and pitch must have the same automatic slope.
for (const pitch of [0.01, 0.33, 0.51, 0.87, 1]) {
  const first = optics(1.38, stand, {}, pitch, 73);
  const last = optics(1.38, stand * 0.42, {}, pitch, 73);
  const sea = optics(1.38, stand * 0.42, {}, pitch, 4);
  assert(Math.abs(first.swing - last.swing) < 1e-8);
  assert(first.swing <= sea.swing && Number.isFinite(sea.iris));
  const expected = (0.6 * Math.sqrt(1 - pitch * pitch)) / 73;
  assert(Math.abs(expected + last.gradient) < 1e-7);
}
console.log("OK · altezza della camera e bersaglio indipendenti");

for (const aspect of [0.46, 0.93, 1.3, 1.78, 2.4]) {
  const old = angleAt(aspect, stand, 0);
  const u = closest * 10;
  const focal = 12 / old;
  const v = 1 / (1 / focal - 1 / u);
  assert(Math.abs(angleAt(aspect, closest) - 12 / v) < 1e-10);
  assert.equal(angleAt(aspect, macroStart), old);
  assert.equal(angleAt(aspect, stand), old);
  assert.equal(angleAt(aspect, closest, 0), old);
  for (const macro of [0, 25, 60, 100]) {
    let prev = 0;
    for (let i = 0; i < 240; i++) {
      const d = closest + ((1.35 * macroStart - closest) * i) / 240;
      const t = angleAt(aspect, d, macro);
      const h = t * d;
      assert(h > prev);
      prev = h;
      const k = 1.066;
      const next = zoomDistance(aspect, d, k, macro, stand);
      assert(Math.abs(next * angleAt(aspect, next, macro) - k * h) < 3e-7);
      assert(
        Math.abs(zoomDistance(aspect, next, 1 / k, macro, stand) - d) <
          0.000002,
      );
      const delta = d - next;
      const t0 = angleAt(aspect, next, macro);
      const depth = next + 0.93;
      const point = new Vector3(
        0.411 * aspect * depth * t0,
        -0.23 * depth * t0,
        -depth,
      );
      const cam = new PerspectiveCamera(
        (2 * Math.atan(t) * 180) / Math.PI,
        aspect,
        near,
        far,
      );
      const shift = lateralStep(depth, delta, t0, t);
      cam.position.set(0.411 * aspect * shift, -0.23 * shift, delta);
      cam.updateMatrixWorld();
      point.project(cam);
      assert(Math.hypot(point.x - 0.411, point.y + 0.23) < 1e-8);
    }
  }
}
console.log(
  "Macro · 4 800 prove fuori asse, inversione della rotella e tiraggio OK",
);

// The model look belongs to a table seen from above. It must leave alone the
// projects saved before it, a street, a close-up and a lens set by hand.
{
  const at = (settings, share, up = 0.4) =>
    optics(1.6, stand * share, { tilt: 30, ...settings }, up);
  const plain = at({}, 0.5),
    model = at({ miniature: 50 }, 0.5);
  assert.equal(model.swing, -5);
  assert(model.scale > 0 && model.gradient > 0 && plain.gradient < 0);
  for (const [share, up] of [
    [0.1, 0.4],
    [0.5, 0.05],
  ])
    assert.deepEqual(at({ miniature: 50 }, share, up), at({}, share, up));
  const hand = { swing: 2, autoSwing: false };
  assert.deepEqual(at({ ...hand, miniature: 50 }, 0.5), at(hand, 0.5));
  assert.equal(at({ tilt: 0, miniature: 50 }, 0.5).scale, 0);
  // A garden of ten metres is a table too, from six times nearer.
  assert.equal(at({ miniature: 50, width: 10, length: 10 }, 0.08).swing, -5);
  // Pulling back never makes the plane of focus jump.
  let last = at({ miniature: 50 }, 0.1).swing;
  for (let share = 0.1; share < 0.6; share += 0.002) {
    const { swing } = at({ miniature: 50 }, share);
    assert(Math.abs(swing - last) < 0.25);
    last = swing;
  }
}
console.log("OK · effetto modellino solo dall'alto, senza salti");
