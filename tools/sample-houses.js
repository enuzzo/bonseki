import * as T from "three";
import { home, dimensions, foundation } from "../src/streets/lot.mjs";
import { buildHome } from "../src/buildings/architecture.mjs";
import { asGeometry, facade, windows, attachWindows } from "../src/buildings/village";
export function makeSamples() {
  const size = 128;
  const r = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  r.setSize(size * 3, size * 3);
  const scene = new T.Scene(),
    v = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 95);
  const sheet = document.createElement("canvas");
  sheet.width = size * 3;
  sheet.height = size;
  const ctx = sheet.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  const fill = new T.HemisphereLight(0xfffaff, 0xffdb9c, 1.94);
  const light = new T.DirectionalLight(0xfff4de, 2.77);
  light.position.set(-5, 9, 3);
  scene.add(fill, light);
  const texture = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  texture.needsUpdate = true;
  const un = {};
  for (const [name, value] of Object.entries({
    noiseMap: texture,
    footMap: texture,
    shore: texture,
    sky: new T.Color(0x71bad2),
    sun: light.position.clone().normalize(),
    cloud: 0.05,
    day: 0.73,
    beam: 1,
    sea: -1,
    water: new T.Color(0x6bb2cd),
    litRooms: 1,
  }))
    un[name] = { value };
  const m = facade(un),
    glass = windows(un);
  for (let i = 0; i < 3; i++) {
    const [w, d] = dimensions[i],
      h = home({ style: i, floors: 2, w, d, variant: 1 }, 0, 0, i + 1);
    const mesh = buildHome(
      h,
      foundation(h, () => 0.15, -3),
    );
    const obj = new T.Mesh(asGeometry(mesh), m);
    attachWindows(obj, mesh, glass);
    scene.add(obj);
    const bounds = new T.Box3().setFromObject(obj),
      mid = bounds.getCenter(new T.Vector3());
    v.position.copy(mid).add(new T.Vector3(12, 9, 21));
    v.lookAt(mid);
    v.updateMatrixWorld();
    const points = obj.geometry.attributes.position,
      b = new T.Box3(),
      pt = new T.Vector3();
    for (let k = 0; k < points.count; k++)
      b.expandByPoint(
        pt.fromBufferAttribute(points, k).applyMatrix4(v.matrixWorldInverse),
      );
    v.zoom = 1.899 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y);
    v.translateX((b.min.x + b.max.x) / 2);
    v.translateY((b.min.y + b.max.y) / 2);
    v.updateProjectionMatrix();
    r.render(scene, v);
    ctx.drawImage(r.domElement, i * size, 0, size, size);
    obj.traverse((child) => child.geometry.dispose());
    scene.remove(obj);
  }
  m.dispose();
  glass.dispose();
  texture.dispose();
  r.dispose();
  return sheet.toDataURL("image/png");
}
