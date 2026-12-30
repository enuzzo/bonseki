import { cameraHand } from "../app/panning";
import { flood } from "../water/hydro.mjs";
import { coast, optics } from "./cala.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const cala = location.search.includes("cala"),
  key = cala ? "cala1" : "isola2";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const { sin, cos, hypot, exp, max, min, PI, floor } = Math,
  N = 80,
  D = 12 / N;
function grid(fn) {
  return Array.from({ length: (N + 1) ** 2 }, (_, i) =>
    fn((i % (N + 1)) * D - 6, floor(i / (N + 1)) * D - 6, i),
  );
}
function start(empty = false) {
  if (cala && !empty)
    return { h: grid(coast), items: [], v: ["Estate", "Sereno", "Medioevo"] };
  const h = grid((x, z) => {
    let d = x + 1.6 - 0.39 * z - 0.42 * sin(z * 1.1);
    return empty
      ? 0.32
      : 0.76 +
          1.72 * exp(-((x + 4) ** 2 + (z + 3) ** 2) / 6) +
          0.76 * exp(-((x - 2) ** 2 + (z + 4) ** 2) / 7) +
          0.13 * sin(x * 2 + z) * cos(z * 2) -
          (1.63 + 1.24 * exp(-((z + 3) ** 2) / 4)) *
            exp((-d * d) / (1.3 + 0.36 * max(0, z) ** 2)) -
          0.43 * exp(-((z - 4) ** 2 + (x - 3) ** 2) / 4);
  });
  const items = [];
  function add(t, coords) {
    for (const [x, z, r = 0] of coords) items.push({ t, x, z, r });
  }
  if (!empty) {
    add(4, [
      [0.25, -2.8],
      [1.8, -2.8],
      [3.3, -2.65],
      [1.2, -1.25],
      [2.8, -1],
      [1.55, 0.38],
      [3.22, 0.65],
      [4.72, 0.35],
      [2, -4.4],
    ]);
    add(5, [
      [-4.7, -3.3],
      [-4, -4.4],
      [-5.3, -1],
      [-3.4, -1.2],
      [-4.7, 2],
      [-4.2, 2.4],
      [-2.8, 4.4],
      [-1, -3.7],
      [-0.65, -4.3],
      [0.4, -4.7],
      [4.5, -3],
      [5, -2.5],
      [5, 1.8],
      [4.6, 4],
      [4.3, 4.5],
      [3.8, -4.7],
      [-3.2, -3.9],
    ]);
    add(6, [
      [-4, 3.4],
      [-3.8, 0.4],
      [-4.6, -2.3],
      [4, 2],
      [5, 3],
      [2.9, 1.75],
      [0.05, -1.3],
      [4.6, -1.25],
    ]);
    add(8, [[1.75, 3.2]]);
  }
  return { h, items, v: ["Estate", "Sereno", "Medioevo"] };
}
export function studio(update, notify) {
  const canvas = document.querySelector("canvas"),
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
  renderer.setPixelRatio(min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 120),
    orbit = new OrbitControls(camera, canvas);
  orbit.minZoom = 0.65;
  orbit.maxZoom = 5;
  const api = { tool: 0 };
  function reset() {
    cala ? camera.position.set(12, 11, 26) : camera.position.set(17, 15, 22);
    camera.zoom = 1;
    orbit.target.set(0, cala ? -0.55 : 0.34, 0);
    camera.updateProjectionMatrix();
    orbit.update();
  }
  function resize() {
    let w = innerWidth,
      h = innerHeight,
      a = w / h,
      f = max(7.45, 9.1 / a);
    camera.top = f;
    camera.bottom = -f;
    camera.left = -f * a;
    camera.right = f * a;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener("resize", resize);
  resize();
  reset();
  const sun = new T.DirectionalLight(0xffedcd, 2.45),
    sky = new T.HemisphereLight(0xfffaff, 0xf1c5bf, 1.85);
  sun.position.set(7, 10, -1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -10,
    right: 10,
    top: 10,
    bottom: -10,
    near: 0.1,
    far: 32,
  });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00015;
  scene.add(sun, sky);
  const base = new T.Mesh(
    new T.PlaneGeometry(90, 90),
    new T.ShadowMaterial({ opacity: 0.24, color: 0x104858 }),
  );
  base.rotation.x = -PI / 2;
  base.position.y = cala ? -3.12 : -1.24;
  base.receiveShadow = true;
  scene.add(base);
  let data = JSON.parse(localStorage.getItem(key) || "null") || start(),
    past = [],
    future = [];
  const at = (i, j) => data.h[max(0, min(N, j)) * (N + 1) + max(0, min(N, i))];
  function height(x, z) {
    const u = (x + 6) / D,
      v = (z + 6) / D,
      i = floor(u),
      j = floor(v);
    return T.MathUtils.lerp(
      T.MathUtils.lerp(at(i, j), at(i + 1, j), u - i),
      T.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), u - i),
      v - j,
    );
  }
  const land = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      side: T.DoubleSide,
    }),
  );
  land.castShadow = land.receiveShadow = true;
  scene.add(land);
  const water = new T.Mesh(
    new T.PlaneGeometry(12, 12, cala ? N : 100, cala ? N : 100).rotateX(
      -PI / 2,
    ),
    new T.MeshPhongMaterial({
      vertexColors: true,
      specular: 0x88eaea,
      shininess: 65,
      flatShading: true,
      side: T.DoubleSide,
    }),
  );
  water.receiveShadow = true;
  scene.add(water);
  const sea = cala ? optics(scene, renderer, camera, land, water, orbit) : null;
  const wp = water.geometry.attributes.position;
  const shapes = [
    new T.BoxGeometry(),
    new T.DodecahedronGeometry(0.5, 0),
    new T.IcosahedronGeometry(0.5, 1),
    new T.CylinderGeometry(0.5, 0.5, 1, 9),
    new T.CylinderGeometry(0.17, 0.5, 1, 9),
  ];
  const batches = [],
    mat = new T.MeshStandardMaterial({ flatShading: true }),
    obj = new T.Object3D();
  let seed;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function part(k, c, x, y, z, w, h, d, rz = 0, ry = 0) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(0, ry, rz, "YXZ");
    obj.updateMatrix();
    batches[k].push([obj.matrix.clone(), new T.Color(c), currentItem]);
  }
  const box = (...a) => part(0, ...a),
    rock = (...a) => part(1, ...a);
  const meshes = [];
  let currentItem = null;
  const weatherGeo = new T.BufferGeometry(),
    drops = new Float32Array(1800);
  for (let i = 0; i < drops.length; i++)
    drops[i] = Math.random() * 12 - (i % 3 === 1 ? 1 : 6);
  weatherGeo.setAttribute("position", new T.BufferAttribute(drops, 3));
  const weather = new T.Points(
    weatherGeo,
    new T.PointsMaterial({ color: 0xffffff, size: 0.08 }),
  );
  scene.add(weather);
  function build() {
    seed = 123;
    shapes.forEach((_, i) => (batches[i] = []));
    const [season, climate, era] = data.v,
      winter = season === "Inverno",
      snow = winter || climate === "Neve",
      fall = season === "Autunno",
      spring = season === "Primavera",
      jp = era === "Giappone",
      modern = era === "Futuro";
    const grass = snow
      ? 0xf3faff
      : fall
        ? 0xbc913b
        : spring
          ? 0x93c852
          : 0x9cad37;
    const foliage = snow
      ? [0xeffaff, 0xb6d5de]
      : fall
        ? [0xd55420, 0xf3a235]
        : spring
          ? [0xffaebf, 0xfdd3db]
          : [0x718b23, 0xacc539];
    const rain = climate === "Pioggia",
      fog = climate === "Nebbia";
    weather.visible = rain || climate === "Neve";
    weather.material.size = rain ? 0.044 : 0.09;
    sun.intensity = rain || fog ? 0.9 : 2.38;
    scene.fog = fog ? new T.Fog(0xdce9ea, 23, 44) : null;
    canvas.style.background = fog
      ? "#dce9ea"
      : rain
        ? "#a6c2ce"
        : snow
          ? "#d7e9f4"
          : "#c9eff1";
    if (cala) {
      canvas.style.background = "#101d27";
      const hyd = flood(data.h, N + 1);
      const params = new Float32Array(wp.count * 2);
      for (let i = 0; i < wp.count; i++) {
        let d = hyd.depth[i],
          alt = hyd.level[i],
          salt = hyd.salt[i];
        if (!d) {
          alt = 0;
          for (let j of [i - 1, i + 1, i - N - 1, i + N + 1])
            if (hyd.depth[j] > 0 && hyd.level[j] <= data.h[i]) {
              alt = hyd.level[j];
              salt = hyd.salt[j];
              break;
            }
        }
        wp.setY(i, alt);
        params[2 * i] = d || Math.min(-0.02, alt - data.h[i]);
        params[2 * i + 1] = salt;
      }
      wp.needsUpdate = true;
      water.geometry.computeBoundingSphere();
      water.geometry.setAttribute("basin", new T.BufferAttribute(params, 2));
      sea.place(height(2.28, -2.14));

      sun.position.set(-6, 9, 5);
      sun.color.set(0xffe6bc);
      sky.color.set(0xb2cbe1);
      sky.groundColor.set(0x567078);
    }
    const positions = [],
      colors = [],
      idx = [];
    function vertex(x, y, z, c) {
      positions.push(x, y, z);
      colors.push(
        ...new T.Color(c).multiplyScalar(0.88 + 0.21 * rnd()).toArray(),
      );
    }
    grid((x, z, i) => {
      const y = data.h[i],
        a = i % (N + 1),
        b = floor(i / (N + 1)),
        s = hypot(at(a + 1, b) - at(a - 1, b), at(a, b + 1) - at(a, b - 1));
      vertex(
        x + (a && a < N ? (rnd() - 0.5) * 0.09 : 0),
        y,
        z + (b && b < N ? (rnd() - 0.5) * 0.09 : 0),
        cala
          ? s > 0.16
            ? 0xb7ae96
            : y < 0
              ? 0xc1ba92
              : snow
                ? grass
                : 0x687349
          : y < 0.08
            ? 0xdec594
            : s > 0.38
              ? 0xab9381
              : grass,
      );
      if (a < N && b < N)
        idx.push(i, i + N + 1, i + 1, i + 1, i + N + 1, i + N + 2);
    });
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i <= N; i++) {
        let u = i * D - 6,
          x = side < 2 ? u : side === 2 ? -6 : 6,
          z = side >= 2 ? u : side === 0 ? -6 : 6,
          y = height(x, z),
          j = positions.length / 3;
        vertex(x, cala ? y : max(y, 0), z, y < 0 ? 0x35c9ba : grass);
        vertex(x, y - 0.07, z, y < 0 ? 0x137983 : 0xa68b69);
        vertex(x, cala ? -3 : -1.05 + rnd() * 0.06, z, 0x947563);
        vertex(x, cala ? -3.1 : -1.23, z, 0x745546);
        if (i)
          for (let k = j; k < j + 3; k++)
            idx.push(k - 4, k, k + 1, k - 4, k + 1, k - 3);
      }
    }
    land.geometry.dispose();
    land.geometry = new T.BufferGeometry();
    for (const [name, arr] of [
      ["position", positions],
      ["color", colors],
    ])
      land.geometry.setAttribute(name, new T.Float32BufferAttribute(arr, 3));
    land.geometry.setIndex(idx);
    land.geometry.computeVertexNormals();

    box(0x735850, 0, cala ? -3.095 : -1.225, 0, 12, 0.02, 12);
    if (cala) {
      for (let i = 0; i < 850; i++) {
        let x = rnd() * 11.4 - 5.7,
          z = rnd() * 11.4 - 5.7,
          y = height(x, z);
        let scale = 0.08 + rnd() ** 3 * 0.62;
        if (y < -0.4) {
          if (i < 220)
            rock(
              rnd() < 0.5 ? 0x315557 : 0x607067,
              x,
              y,
              z,
              scale,
              scale * 0.79,
              scale,
              rnd(),
              rnd(),
            );
          if (i % 5 === 0)
            for (let k = 0; k < 11; k++) {
              let a = rnd() * 6.28,
                l = 0.19 + rnd() * 0.65;
              part(
                4,
                k % 2 ? 0x24695c : 0x368682,
                x + 0.08 * cos(a),
                y + l * 0.33,
                z + 0.08 * sin(a),
                0.068,
                l,
                0.028,
                rnd() - 0.5,
                a,
              );
            }
        } else if (y > 0.2 && hypot(x - 2.28, z + 2.14) > 0.7) {
          rock(0x6a7444, x, y, z, 0.58, 0.48, 0.54, rnd(), rnd());
          for (let j = 0; j < 20; j++)
            part(
              2,
              rnd() < 0.45 ? 0x3c5635 : 0x7d8d39,
              x + rnd() * 0.56 - 0.28,
              y + rnd() * 0.45,
              z + rnd() * 0.56 - 0.28,
              0.115,
              0.26,
              0.12,
              rnd(),
              rnd() * 6,
            );
        }
      }
      for (let i = 0; i < 140; i++) {
        let a = rnd() * 6.28,
          r = i % 2 ? 1.77 : 1.55,
          x = (i % 2 ? -3.35 : 2.28) + cos(a) * r,
          z = (i % 2 ? -1.7 : -2.14) + sin(a) * r;
        let h = height(x, z);
        if (h > -0.9)
          rock(
            0x9a927f,
            x,
            h - 0.43,
            z,
            0.33 + rnd() * 0.45,
            1.4 + rnd(),
            0.54,
            rnd() * 0.3,
            a,
          );
      }
    } else {
      const wc = [];
      for (let i = 0; i < wp.count; i++) {
        let x = wp.getX(i),
          z = wp.getZ(i),
          depth = -height(x, z);
        let color = new T.Color(depth < 0.047 ? 0xe1fff0 : 0x34d6bd).lerp(
          new T.Color(0x006a83),
          min(1, max(0, depth * 1.15)),
        );
        wc.push(...color.multiplyScalar(0.83 + rnd() * 0.32).toArray());
      }
      water.geometry.setAttribute("color", new T.Float32BufferAttribute(wc, 3));
      for (let i = 0; i < 175; i++) {
        let x = rnd() * 11.5 - 5.75,
          z = rnd() * 11.5 - 5.75;
        if (height(x, z) < -0.12)
          box(0xadfff2, x, 0.027, z, 0.06 + rnd() * 0.21, 0.007, 0.019);
      }
      for (let i = 0; i < 1200; i++) {
        let x = rnd() * 11.6 - 5.8,
          z = rnd() * 11.6 - 5.8,
          y = height(x, z),
          s = 0.1 + rnd() * 0.52;
        if (y > -0.19 && y < 0.24)
          rock(
            rnd() < 0.5 ? 0xc2aa92 : 0x96857a,
            x,
            y,
            z,
            s,
            s * 0.83,
            s * 0.86,
            rnd(),
            rnd(),
          );
        else if (y > 0.2 && rnd() < 0.44) {
          for (let j = 0; j < 3; j++)
            rock(
              snow ? 0xffffff : rnd() < 0.5 ? 0xffdc54 : 0xffffff,
              x + 0.09 * rnd(),
              y + 0.04,
              z + 0.1 * rnd(),
              0.052,
              0.085,
              0.052,
            );
        }
      }
    }
    for (const item of data.items) {
      currentItem = item;
      const { x, z, t, r } = item;
      seed = ((x + 7) * 17312 + (z + 7) * 3214) | 0;
      let y = height(x, z);
      if (t === 8) {
        if (height(x, z - 0.9) < 0 || height(x, z + 0.9) > 0) continue;
        for (let j = 0; j < 14; j++)
          box(0xb57947, x, 0.23, z - 0.85 + j * 0.145, 0.71, 0.085, 0.134);
        for (let j of [-0.7, 0.1, 0.95])
          for (let a of [-0.31, 0.31])
            part(3, 0x765034, x + a, -0.21, z + j, 0.11, 1.3, 0.11);
        continue;
      }
      if (y < 0.03) continue;
      if (t === 5) {
        const s = 0.68 + rnd() * 0.52;
        part(3, 0x69402a, x, y + 0.48 * s, z, 0.16, 1.45 * s, 0.16);
        if (rnd() < 0.48 && !jp) {
          for (let j = 0; j < 6; j++)
            rock(
              snow ? 0xb5cfc7 : j % 2 ? 0x365427 : 0x455f27,
              x,
              y + (0.64 + j * 0.26) * s,
              z,
              (0.58 - j * 0.062) * s,
              0.98 * s,
              (0.58 - j * 0.062) * s,
              0,
              rnd(),
            );
        } else
          for (let j = 0; j < 15; j++) {
            let a = j * 2.4,
              d = rnd() * 0.48 * s,
              b = (0.49 + rnd() * 0.48) * s;
            part(
              2,
              foliage[j % 2],
              x + cos(a) * d,
              y + 1.43 * s - d * 0.59 + rnd() * 0.32,
              z + sin(a) * d,
              b,
              b * 0.91,
              b,
              rnd(),
              rnd(),
            );
          }
      }
      if (t === 6) {
        for (let j = 0; j < 54; j++) {
          let a = j * 2.4,
            d = rnd() * 0.65,
            u = x + d * cos(a),
            v = z + d * sin(a),
            h = height(u, v);
          if (h < 0.05) continue;
          rock(snow ? 0xeafaff : 0x4c772b, u, h + 0.085, v, 0.24, 0.31, 0.23);
          rock(
            snow ? 0xffffff : [0xf94c76, 0xffcb22, 0xffeff2][j % 3],
            u,
            h + 0.23 + rnd() * 0.11,
            v,
            0.11,
            0.11,
            0.11,
          );
        }
      }
      if (t !== 4) continue;
      const tower = !r && z < -4 && !modern && !jp,
        H = tower ? 2.36 : (r || 1 + floor(rnd() * 2)) * 0.78,
        wall = modern
          ? 0xf9fcff
          : jp
            ? 0xffeed9
            : tower
              ? 0xd4b394
              : [0xffdcab, 0xffedcd, 0xffbf89][floor(rnd() * 3)];
      const roof = snow ? 0xf7fbff : jp ? 0x364052 : 0xc55330,
        wood = jp ? 0x692d23 : 0x764331;
      box(0xb39c86, x, y - 0.53, z, 1.27, 1.22, 1.21);
      y += 0.08;
      box(wall, x, y + H / 2, z, 1.12, H, 1.05);
      for (let side = 0; side < 4; side++) {
        function local(c, a, b, d, w, h, l) {
          let angle = (side * PI) / 2;
          part(
            0,
            c,
            x + cos(angle) * a + sin(angle) * d,
            y + b,
            z + cos(angle) * d - sin(angle) * a,
            w,
            h,
            l,
            0,
            angle,
          );
        }
        let depth = side % 2 ? 0.565 : 0.53;
        for (let level = 0; level < H - 0.2; level += 0.78) {
          if (modern) {
            local(0x235867, 0, level + 0.44, depth, 1, 0.54, 0.035);
            for (let a of [-0.3, 0, 0.3])
              local(0x96d4d8, a, level + 0.44, depth + 0.025, 0.02, 0.54, 0.03);
            local(0xffffff, 0, level + 0.78, depth, 1.42, 0.09, 0.38);
            continue;
          }
          if (jp) {
            local(wood, 0, level + 0.76, depth, 1.16, 0.09, 0.09);
            for (let a of [-0.49, 0.49])
              local(wood, a, level + 0.39, depth, 0.07, 0.78, 0.055);
          }
          for (let a of tower ? [0] : [-0.27, 0.27]) {
            let door = level === 0 && side === 0 && a <= 0;
            local(
              wood,
              a,
              level + (door ? 0.29 : 0.43),
              depth,
              door ? 0.32 : 0.245,
              door ? 0.58 : 0.35,
              0.048,
            );
            if (door) {
              local(0xe6b557, a + 0.1, 0.28, depth + 0.04, 0.04, 0.04, 0.04);
              continue;
            }
            local(
              jp ? 0xffc674 : 0x234349,
              a,
              level + 0.43,
              depth + 0.03,
              0.19,
              0.3,
              0.03,
            );
            local(wall, a, level + 0.43, depth + 0.052, 0.018, 0.3, 0.013);
            local(wall, a, level + 0.26, depth + 0.04, 0.32, 0.045, 0.1);
            if (!tower)
              for (let k of [-1, 1])
                local(
                  jp ? wood : 0x286555,
                  a + k * 0.174,
                  level + 0.43,
                  depth + 0.038,
                  0.094,
                  0.32,
                  0.04,
                );
          }
        }
        if (tower)
          for (let j of [-0.45, -0.15, 0.15, 0.45])
            local(wall, j, H + 0.14, depth, 0.17, 0.28, 0.16);
      }
      if (tower) {
        part(3, wood, x, y + H + 0.46, z, 0.042, 1.08, 0.042);
        box(0xf64622, x + 0.28, y + H + 0.88, z, 0.56, 0.27, 0.04);
      } else if (modern) {
        box(0xffffff, x, y + H, z, 1.48, 0.13, 1.46);
        box(0x578245, x, y + H + 0.08, z, 1, 0.12, 0.87);
      } else {
        const top = y + H;
        if (!snow && !jp && rnd() < 0.7) {
          for (let j = 0; j < 20; j++) {
            let a = rnd() * 0.52 - 0.52,
              b = rnd() * 0.13;
            rock(
              j % 3 ? 0xb72653 : 0x406427,
              x + a,
              y + 0.68 + b,
              z + 0.63,
              0.13,
              0.14,
              0.15,
            );
          }
        }

        for (let j = 0; j < 14; j++)
          box(wall, x, top + 0.015 * j, z, 1.12 - j * 0.079, 0.032, 1.05);
        for (let k of [-1, 1]) {
          box(roof, x + k * 0.35, top + 0.1, z, 0.8, 0.105, 1.34, -k * 0.36);
          for (let j = 0; j < 16; j++)
            part(
              3,
              roof,
              x + k * 0.35,
              top + 0.16,
              z - 0.64 + j * 0.085,
              0.067,
              0.79,
              0.067,
              PI / 2 - k * 0.36,
            );
          if (jp)
            box(
              roof,
              x + k * 0.73,
              top + 0.045,
              z,
              0.21,
              0.115,
              1.42,
              k * 0.24,
            );
        }
        if (!jp) {
          box(wall, x + 0.36, top + 0.29, z - 0.28, 0.2, 0.57, 0.22);
          box(roof, x + 0.36, top + 0.6, z - 0.28, 0.26, 0.085, 0.28);
        } else box(roof, x, top + 0.33, z, 0.14, 0.12, 1.5);
      }
    }
    currentItem = null;
    shapes.forEach((shape, i) => {
      let mesh = meshes[i],
        list = batches[i];
      if (!mesh || mesh.instanceMatrix.count < list.length) {
        if (mesh) {
          scene.remove(mesh);
          mesh.dispose();
        }
        mesh = meshes[i] = new T.InstancedMesh(shape, mat, list.length + 300);
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
      }
      mesh.userData.items = list.map((a) => a[2]);
      mesh.count = list.length;
      list.forEach(([matrix, c], j) => {
        mesh.setMatrixAt(j, matrix);
        mesh.setColorAt(j, c);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.boundingSphere = null;
    });
    renderer.shadowMap.needsUpdate = true;
  }
  function save() {
    localStorage.setItem(key, JSON.stringify(data));
    update([...data.v], past.length, future.length);
  }
  function remember() {
    past.push(structuredClone(data));
    if (past.length > 45) past.shift();
    future = [];
  }
  api.change = (i, v) => {
    remember();
    data.v[i] = v;
    build();
    save();
  };
  api.action = (i) => {
    if (i === 4) return reset();
    if (i === 3) {
      ring.visible = false;
      renderer.setClearColor(canvas.style.background, 1);
      if (sea) sea.render(performance.now());
      else renderer.render(scene, camera);
      const a = document.createElement("a");
      a.download = "Isola.png";
      a.href = canvas.toDataURL();
      a.click();
      renderer.setClearColor(0, 0);
      return;
    }
    if (i === 5) {
      remember();
      data = start();
    } else if (i === 2) {
      remember();
      data = { ...start(true), v: data.v };
      notify("Terreno vuoto · Annulla per tornare al borgo");
    } else {
      const [a, b] = i ? [future, past] : [past, future];
      if (!a.length) return;
      b.push(data);
      data = a.pop();
    }
    build();
    save();
  };
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      api.action(e.shiftKey ? 1 : 0);
    }
  });
  const ray = new T.Raycaster(),
    ring = new T.Mesh(
      new T.RingGeometry(0.95, 1, 72).rotateX(-PI / 2),
      new T.MeshBasicMaterial({
        color: 0xffffff,
        depthTest: false,
        transparent: true,
        side: T.DoubleSide,
      }),
    );
  ring.renderOrder = 10;
  ring.visible = false;
  scene.add(ring);
  if (cala) {
    ring.layers.set(1);
    weather.layers.set(1);
    ray.layers.enable(1);
  }
  let drawing = false,
    last = null,
    dirty = false;
  function point(e) {
    ray.setFromCamera(
      {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
      },
      camera,
    );
    const hit = ray.intersectObjects([land, water]).find((a) => {
      if (!cala || a.object === land) return true;
      const basin = water.geometry.attributes.basin;
      const { a: i, b: j, c: k } = a.face;
      return basin.getX(i) > 0 || basin.getX(j) > 0 || basin.getX(k) > 0;
    });
    let p = hit?.point;
    if (api.tool === 7 || api.tool === 4) {
      const target = ray
        .intersectObjects(meshes)
        .find(
          (a) =>
            a.distance < (hit?.distance ?? Infinity) &&
            a.object.userData.items[a.instanceId],
        );
      if (target) {
        const o = target.object.userData.items[target.instanceId];
        p = new T.Vector3(o.x, target.point.y, o.z);
      }
    }
    ring.visible = !!p && !!api.tool;
    if (p) {
      ring.position.copy(p);
      ring.scale.setScalar(api.tool <= 3 ? 0.95 : 0.57);
    }
    return p;
  }
  function paint(p) {
    const t = api.tool,
      { x, z } = p;
    if (last && hypot(last.x - x, last.z - z) < (t <= 3 ? 0.24 : 0.56)) return;
    last = p;
    if (t <= 3)
      data.h = grid((u, v, i) => {
        const f = max(0, 1 - ((u - x) ** 2 + (v - z) ** 2) / 1.44) ** 2,
          h = data.h[i];
        return t === 3
          ? h - max(h + 0.6, 0) * f
          : min(4, max(cala ? -2.89 : -0.95, h + (t === 1 ? 0.36 : -0.36) * f));
      });
    else {
      const near = data.items.findIndex(
        (o) =>
          hypot(o.x - x, o.z - z) < (t === 7 ? 0.86 : t === 4 ? 1.12 : 0.52),
      );
      if (t === 7) {
        if (near >= 0) data.items.splice(near, 1);
      } else if (height(x, z) < 0.06)
        notify("Alza il terreno per costruire qui");
      else if (near >= 0 && t === 4 && data.items[near].t === 4) {
        let a = data.items[near];
        a.r = ((a.r || 2) % 4) + 1;
      } else if (near < 0 && max(Math.abs(x), Math.abs(z)) < 5.55)
        data.items.push({ x, z, t, r: t === 4 ? 1 : 0 });
      else notify("Scegli uno spazio libero");
    }
    dirty = true;
  }
  api.hand = cameraHand(orbit, {
    hide: () => (ring.visible = false),
    bounds: () => [6.8, 0],
    painting: () => drawing,
  });
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (api.hand.active || !api.tool || e.button !== 0) return;
      let p = point(e);
      if (!p) return;
      e.stopImmediatePropagation();
      canvas.setPointerCapture(e.pointerId);
      drawing = true;
      remember();
      paint(p);
    },
    true,
  );
  canvas.addEventListener("pointermove", (e) => {
    if (!api.hand.active && api.tool) {
      let p = point(e);
      if (p && drawing) paint(p);
    } else ring.visible = false;
  });
  function end() {
    if (drawing) {
      drawing = false;
      last = null;
      save();
    }
  }
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("pointerleave", () => (ring.visible = false));
  build();
  save();
  if (cala)
    new GLTFLoader().load("./stone.glb", (g) => {
      shapes[1] = meshes[1].geometry = g.scene.children[0].geometry;
      build();
      canvas.dataset.stone = "ready";
    });
  if (sea) {
    api.profile = value => {
      sea.profile(value);
      localStorage.setItem("profilo",value);
      if (value === "Temporale") api.change(1, "Pioggia");
      else if (data.v[1] === "Pioggia") api.change(1, "Sereno");
    };
    sea.profile(localStorage.getItem("profilo") || "Caraibi");
  }
  let prev = 0;
  let frameStart = 0,
    frames = 0;
  const fps = document.querySelector("#fps");

  renderer.setAnimationLoop((time) => {
    if (dirty) {
      build();
      dirty = false;
    }
    if (time - prev > 32) {
      let dt = min(0.1, (time - prev) / 1000);
      prev = time;
      if (!cala) {
        for (let i = 0; i < wp.count; i++)
          wp.setY(
            i,
            0.014 * sin(wp.getX(i) * 6 + time * 0.0017 + sin(wp.getZ(i) * 9)) +
              0.009 * cos(wp.getZ(i) * 14 - time * 0.002),
          );
        wp.needsUpdate = true;
        water.geometry.computeVertexNormals();
      }
      if (weather.visible) {
        for (let i = 1; i < drops.length; i += 3) {
          drops[i] -= dt * (data.v[1] === "Pioggia" ? 8 : 1.2);
          if (drops[i] < 0) drops[i] += 11;
        }
        weatherGeo.attributes.position.needsUpdate = true;
      }
    }
    base.visible = camera.position.y > 0;
    if (fps) {
      frames++;
      if (time - frameStart > 1000) {
        fps.textContent =
          Math.round((1000 * frames) / (time - frameStart)) + " fps";
        frames = 0;
        frameStart = time;
      }
    }
    if (sea) return sea.render(time);

    renderer.render(scene, camera);
  });
  return api;
}
