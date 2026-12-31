// Low scrub made of photographed branches (scrub.mjs says where, tools/scrub.py
// made the sheet). A plant is a dome of branches that leave the ground at one
// point; it is lit as a dome, not card by card, and light passes through it.
import * as T from "three";
import sheetURL from "./scrub/branches.webp";
import { winter, seasons } from "../weather/winter";
import { STRIDE } from "./scrub.mjs";

const LAYERS = 8;
function stack(data, w, h) {
  const t = new T.DataArrayTexture(data, w, h, LAYERS);
  t.colorSpace = T.SRGBColorSpace;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// One dome: rings of branches, from upright in the middle to nearly flat at the
// rim. Each is a strip bent twice, so that it arches like wood under a load.
function dome() {
  const P = [],
    N = [],
    U = [],
    I = [];
  const rings = [
    [3, 0.12, 1.02],
    [6, 0.55, 0.98],
    [8, 0.98, 0.94],
    [8, 1.34, 0.9],
  ];
  let k = 0;
  for (const [n, tilt, long] of rings)
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.37 * k) / n) * 2 * Math.PI + 0.5 * Math.sin(7.3 * k),
        lean = tilt + 0.13 * Math.sin(11.1 * k + i),
        l = long * (0.92 + 0.12 * Math.sin(5.7 * k)),
        twist = 0.7 * Math.sin(3.1 * k + 2 * i);
      const out = [Math.cos(a), 0, Math.sin(a)],
        side = [
          -Math.sin(a) * Math.cos(twist),
          Math.sin(twist),
          Math.cos(a) * Math.cos(twist),
        ],
        base = P.length / 3;
      let r = 0,
        y = 0;
      for (let j = 0; j < 4; j++) {
        const t = j / 3,
          bow = lean * (0.55 + 0.62 * t);
        if (j) {
          r += (l / 3) * Math.sin(bow);
          y += (l / 3) * Math.cos(bow);
        }
        for (const s of [-1, 1]) {
          const w = 0.3 * s,
            p = [
              out[0] * r + side[0] * w,
              y + side[1] * w * t,
              out[2] * r + side[2] * w,
            ];
          P.push(...p);
          const m = [p[0], 0.35 + 0.8 * p[1], p[2]],
            q = 1 / Math.hypot(...m);
          N.push(m[0] * q, m[1] * q, m[2] * q);
          U.push(0.5 + 0.5 * s, 1 - t);
        }
        if (j) {
          const v = base + 2 * j;
          I.push(v - 2, v - 1, v + 1, v - 2, v + 1, v);
        }
      }
      k++;
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

const head = `attribute float kind; varying vec2 leafAt; flat varying float leafKind,leafTone; varying float leafDeep; varying vec3 leafP;\n`;
const body = `#include <begin_vertex>
  leafAt=uv; leafKind=floor(kind); leafTone=fract(kind); leafDeep=clamp(length(position*vec3(1.,.9,1.)),0.,1.);
  leafP=(instanceMatrix*vec4(position,1.)).xyz;`;
const cut = `
uniform highp sampler2DArray branches; varying vec2 leafAt; flat varying float leafKind,leafTone;
// Small leaves dissolve with distance unless what is left of them counts more.
vec4 leafRead(){
  vec4 c=texture(branches,vec3(leafAt,leafKind));
  vec2 d=max(abs(dFdx(leafAt)),abs(dFdy(leafAt)))*vec2(320.,640.);
  c.a*=1.+.32*max(0.,log2(max(d.x,d.y)));
  return c;
}\n`;

export function scrub(scene, un, dress, repaint) {
  const branches = { value: stack(new Uint8Array(4 * LAYERS), 1, 1) };
  let asked = false,
    mesh = null;
  async function fetchSheet() {
    asked = true;
    const im = new Image();
    im.src = sheetURL;
    try {
      await im.decode();
    } catch (e) {
      console.warn("Fronde della macchia non caricate", e);
      return;
    }
    const w = im.naturalWidth,
      h = im.naturalHeight;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(im, 0, 0);
    branches.value.dispose();
    branches.value = stack(
      new Uint8Array(g.getImageData(0, 0, w, h).data.buffer),
      w,
      h / LAYERS,
    );
    repaint?.();
  }

  const leaf = new T.MeshStandardMaterial({
    roughness: 0.82,
    side: T.DoubleSide,
  });
  leaf.customProgramCacheKey = () => "scrub";
  leaf.onBeforeCompile = (s) => {
    seasons(s.uniforms, un);
    s.uniforms.branches = branches;
    s.uniforms.noiseMap = un.noiseMap;
    s.vertexShader =
      head + s.vertexShader.replace("#include <begin_vertex>", body);
    s.fragmentShader =
      winter +
      cut +
      "varying float leafDeep; varying vec3 leafP; uniform sampler2D noiseMap;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        vec4 frond=leafRead();
        if(frond.a<.42) discard;
        vec3 dry=vec3(dot(frond.rgb,vec3(.3,.55,.15)))*vec3(1.35,1.02,.62);
        float patchy=texture2D(noiseMap,leafP.xz*.043).r;
        // A photograph lit in a studio is paler than a hill in the sun.
        vec3 leafColour=mix(frond.rgb,dry,clamp(.2+.35*leafTone+.5*(patchy-.5),0.,.6))*(.62+.3*leafTone);
        // Inside the dome the branches shade one another.
        float inner=mix(.2,1.,smoothstep(.12,.95,leafDeep));
        diffuseColor.rgb=leafColour*inner;
        if(snow>0.) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),snow*smoothstep(.5,.95,leafDeep)*.8);`,
        )
        .replace(
          "#include <normal_fragment_begin>",
          `#include <normal_fragment_begin>
        // Lit as part of a round plant whichever side of the card is seen.
        normal=normalize(vNormal);`,
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          vec3 from=directionalLights[0].direction;
          float rear=max(0.,dot(-normalize(vViewPosition),from));
          reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.,.93,.55)*(.05+.3*rear*rear*rear)*smoothstep(.45,1.,leafDeep);
        #endif`,
        );
  };
  dress(leaf);
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  });
  depth.customProgramCacheKey = () => "scrub-depth";
  depth.onBeforeCompile = (s) => {
    s.uniforms.branches = branches;
    s.vertexShader =
      head + s.vertexShader.replace("#include <begin_vertex>", body);
    s.fragmentShader =
      cut +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        "#include <map_fragment>\nif(leafRead().a<.42) discard;",
      );
  };

  const shape = dome();
  return {
    set(plants) {
      if (mesh) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.dispose();
        mesh = null;
      }
      const n = (plants?.length ?? 0) / STRIDE;
      if (!n) return 0;
      if (!asked) fetchSheet();
      const g = new T.BufferGeometry();
      g.index = shape.index;
      for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k]);
      const kind = new Float32Array(n);
      mesh = new T.InstancedMesh(g, leaf, n);
      const o = new T.Object3D(),
        up = new T.Vector3(0, 1, 0),
        way = new T.Vector3(),
        spin = new T.Quaternion();
      for (let i = 0; i < n; i++) {
        const [x, y, z, turn, w, h, ex, ez, k] = plants.subarray(
          i * STRIDE,
          (i + 1) * STRIDE,
        );
        o.position.set(x, y, z);
        o.quaternion.setFromUnitVectors(up, way.set(ex, 1, ez).normalize());
        o.quaternion.multiply(spin.setFromAxisAngle(up, turn));
        o.scale.set(w, h, w);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        kind[i] = k;
      }
      g.setAttribute("kind", new T.InstancedBufferAttribute(kind, 1));
      mesh.customDepthMaterial = depth;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.raycast = () => {};
      scene.add(mesh);
      return n;
    },
  };
}
