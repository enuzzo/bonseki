// Leaves made of photographed branches (tools/scrub.py makes the sheets). Low
// scrub, placed by scrub.mjs: a plant is a dome of branches that leave the ground
// at one point; it is lit as a dome, not card by card, and light passes through
// it. Ivy, placed by embankment.mjs: strands that hang over the edge of a wall.
import * as T from "three";
import branchesURL from "./scrub/branches.webp";
import liguriaURL from "./scrub/liguria.webp";
import ivyURL from "./scrub/ivy.webp";
import jungleURL from "./scrub/jungle.webp";
import canopyURL from "./scrub/canopy.webp";
import { winter, seasons } from "../weather/winter";
import { plateGLSL, plateInto } from "../land/plate.mjs";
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

// One strand: it comes over the coping, bows out and hangs, with a narrower one
// turned aside on either hand to give it a body.
function strand() {
  const P = [],
    N = [],
    U = [],
    I = [];
  for (const [turn, wide, from, long, out] of [
    [0, 0.5, 0, 1, 0],
    [0.75, 0.34, 0.16, 0.8, 0.05],
    [-0.8, 0.36, 0.3, 0.66, 0.07],
  ]) {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      base = P.length / 3;
    for (let j = 0; j < 6; j++) {
      const t = j / 5,
        y = -from - long * t,
        z = out + 0.13 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.95 * t));
      for (const e of [-1, 1]) {
        P.push(e * wide * c, y, z + e * wide * s * 0.5);
        const m = [0.75 * e * c + 0.5 * s, 0.32, 0.9],
          q = 1 / Math.hypot(...m);
        N.push(m[0] * q, m[1] * q, m[2] * q);
        U.push(0.5 + 0.5 * e, t);
      }
      if (j) {
        const v = base + 2 * j;
        I.push(v - 2, v, v + 1, v - 2, v + 1, v - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

// A patch of creeper: sprays laid one over the other like tiles, tips downhill. Its
// own up is the way out of the ground, +z runs down the slope.
function mat() {
  const P = [],
    N = [],
    U = [],
    I = [];
  const wave = (k) => Math.sin(12.9898 * k) * 0.5 + 0.5;
  for (let k = 0; k < 14; k++) {
    const row = Math.floor(k / 3),
      z0 = -0.62 + 0.22 * row + 0.1 * wave(k),
      x0 =
        ((k % 3) - 1) * 0.36 + 0.16 * (row % 2) + 0.16 * (wave(k + 31) - 0.5),
      turn = 2.2 * (wave(k + 7) - 0.5),
      long = 0.42 + 0.36 * wave(k + 3),
      wide = 0.21 + 0.07 * wave(k + 11),
      lift = 0.04 + 0.2 * wave(k + 19) ** 2,
      c = Math.cos(turn),
      s = Math.sin(turn),
      base = P.length / 3;
    for (let j = 0; j < 4; j++) {
      const t = j / 3,
        y =
          0.03 +
          lift * Math.sin(Math.PI * Math.min(1, 0.1 + 0.85 * t)) +
          0.012 * row;
      for (const e of [-1, 1]) {
        P.push(
          x0 + s * long * t + c * e * wide,
          y - 0.035 * Math.abs(e) + 0.05 * e * (wave(k + 23) - 0.5),
          z0 + c * long * t - s * e * wide,
        );
        const m = [0.35 * (c * e + s * (t - 0.4)), 1, 0.5 * (t - 0.35)],
          q = 1 / Math.hypot(...m);
        N.push(m[0] * q, m[1] * q, m[2] * q);
        U.push(0.5 + 0.5 * e * (wave(k + 41) < 0.5 ? -1 : 1), 1 - t);
      }
      if (j) {
        const v = base + 2 * j;
        I.push(v - 2, v, v + 1, v - 2, v + 1, v - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

// The crown of a broad tree: cushions of leaves laid over a cap like tiles, each
// facing outwards and bent over what is under it, so that from above, from a drone
// or from a cliff, one looks at leaves and never at the edge of a card.
function cap() {
  const P = [],
    N = [],
    U = [],
    I = [],
    count = 30,
    wave = (k) => Math.sin(12.9898 * k + 4.1) * 0.5 + 0.5;
  const out = new T.Vector3(),
    side = new T.Vector3(),
    rise = new T.Vector3(),
    at = new T.Vector3(),
    spin = new T.Quaternion();
  for (let k = 0; k < count; k++) {
    // From the top down to a little under the widest point.
    const high = 1 - (1.22 * (k + 0.35)) / count,
      a = 2.39996 * k + 0.5 * wave(k),
      flat = Math.sqrt(1 - high * high),
      deep = 0.5 + 0.42 * wave(k + 5) ** 1.3,
      half = 0.24 + 0.15 * wave(k + 13);
    out.set(
      flat * Math.cos(a) + 0.8 * (wave(k + 29) - 0.5),
      high + 0.25,
      flat * Math.sin(a) + 0.8 * (wave(k + 37) - 0.5),
    );
    out.normalize();
    side.set(0, 1, 0).cross(out);
    if (side.lengthSq() < 0.02) side.set(1, 0, 0);
    side
      .normalize()
      .applyQuaternion(spin.setFromAxisAngle(out, 1.5 * (wave(k + 3) - 0.5)));
    rise.copy(out).cross(side);
    const base = P.length / 3,
      mirrored = wave(k + 47) < 0.5;
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++) {
        const u = i - 1,
          v = j - 1;
        at.set(flat * Math.cos(a), high, flat * Math.sin(a))
          .multiplyScalar(deep)
          .addScaledVector(side, half * u)
          .addScaledVector(rise, half * v)
          .addScaledVector(out, -0.17 * (u * u + v * v) * half * 2);
        P.push(at.x, at.y, at.z);
        const m = at
          .clone()
          .setY(at.y + 0.35)
          .normalize()
          .lerp(out, 0.35);
        m.normalize();
        N.push(m.x, m.y, m.z);
        U.push(mirrored ? 1 - i / 2 : i / 2, 1 - j / 2);
      }
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        const v = base + 3 * j + i;
        I.push(v, v + 1, v + 4, v, v + 4, v + 3);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

const looks = {
  scrub: {
    url: branchesURL,
    shape: dome,
    colour: `vec3 dry=vec3(dot(frond.rgb,vec3(.3,.55,.15)))*vec3(1.35,1.02,.62);
        float patchy=texture2D(noiseMap,leafP.xz*.043).r;
        // A photograph lit in a studio is paler than a hill in the sun.
        vec3 leafColour=mix(frond.rgb,dry,clamp(.2+.35*leafTone+.5*(patchy-.5),0.,.6))*(.62+.3*leafTone);
        // Inside the dome the branches shade one another.
        float inner=mix(.2,1.,smoothstep(.12,.95,leafDeep));`,
  },
  // Forest: the same dome is a fern on the ground and a bough of a crown (jungle.mjs).
  jungle: {
    url: jungleURL,
    shape: dome,
    colour: `float patchy=texture2D(noiseMap,leafP.xz*.05).r;
        // No two crowns of a forest are the same green: bluish, olive, yellowing.
        vec3 dull=vec3(dot(frond.rgb,vec3(.3,.55,.15)))*vec3(1.02,1.06,.72);
        vec3 leafColour=mix(frond.rgb,dull,.34)*(.34+.44*leafTone)*mix(vec3(.74,.93,.86),vec3(1.12,1.,.74),smoothstep(.25,.75,.6*patchy+.4*fract(leafTone*7.)));
        float inner=mix(.13,1.,smoothstep(.2,.98,leafDeep));`,
  },
  canopy: {
    url: canopyURL,
    shape: cap,
    // No crown is a ball: limbs push some of it out and leave hollows, and since the
    // push is measured in the place no two are alike.
    bend: `
  vec3 limb=leafP*vec3(1.9,2.3,2.1);
  float push=sin(limb.x+1.7*sin(limb.y))*sin(limb.z+1.3*sin(limb.x*.7))+.5*sin(2.3*limb.x-limb.y)*sin(2.7*limb.z);
  transformed*=1.+.3*push; leafUp+=.45*push;
  leafP=(instanceMatrix*vec4(transformed,1.)).xyz;`,
    colour: `float patchy=texture2D(noiseMap,leafP.xz*.05).r;
        vec3 dull=vec3(dot(frond.rgb,vec3(.3,.55,.15)))*vec3(1.02,1.06,.72);
        vec3 leafColour=mix(frond.rgb,dull,.22)*(.5+.42*leafTone)*mix(vec3(.8,.95,.86),vec3(1.1,1.,.78),smoothstep(.25,.75,.6*patchy+.4*fract(leafTone*7.)));
        float inner=mix(.14,1.,smoothstep(-.15,.95,leafUp));`,
  },
  creeper: {
    url: jungleURL,
    shape: mat,
    colour: `float patchy=texture2D(noiseMap,leafP.xz*.07+leafP.y*.05).r;
        vec3 dull=vec3(dot(frond.rgb,vec3(.3,.55,.15)))*vec3(1.05,1.06,.66);
        vec3 leafColour=mix(frond.rgb,dull,.42)*(.26+.34*leafTone)*mix(vec3(.66,.92,.78),vec3(1.06,1.,.7),smoothstep(.3,.7,patchy));
        float inner=mix(.4,1.,smoothstep(.95,.35,leafAt.y));`,
  },
  // The wet, green scrub of the Ligurian coast.
  maquis: {
    url: liguriaURL,
    shape: dome,
    colour: `float patchy=texture2D(noiseMap,leafP.xz*.043).r;
        // Dark in the dips, olive where it is dry; by July the grass is straw.
        vec3 leafColour=frond.rgb*mix(vec3(.5,.62,.56),vec3(.92,.8,.58),smoothstep(.3,.75,patchy))*(.6+.4*leafTone);
        float straw=step(5.5,leafKind)*step(leafKind,6.5);
        leafColour=mix(leafColour,dot(frond.rgb,vec3(.35,.5,.15))*vec3(1.5,1.16,.56),straw*(.45+.5*leafTone));
        // Samphire and the like, on bare rock: fleshy, grey with salt.
        leafColour=mix(leafColour,dot(frond.rgb,vec3(.3,.5,.2))*vec3(.78,.84,.6),.72*(1.-smoothstep(.2,.24,leafTone))*(1.-straw));
        float inner=mix(.24,1.,smoothstep(.12,.9,leafDeep));`,
  },
  ivy: {
    url: ivyURL,
    // What the lanterns of a street send into the air, as the blossom takes it.
    needs: `uniform highp sampler3D streetGlow; uniform float streetDay,streetRooms,streetPaper,streetSea;\n`,
    lamps: `if(streetDay<.81&&textureSize(streetGlow,0).z>1){
          float cells=.5*float(textureSize(streetGlow,0).z),h=leafP.y-streetSea;
          vec3 at=vec3(plateUV(leafP.xz),.5*clamp(h,.5,cells-.5)/cells);
          vec3 flux=texture(streetGlow,at).rgb;
          vec3 from=(texture(streetGlow,at+vec3(0.,0.,.5)).rgb*255.-128.)/127.;
          vec3 way=inverseTransformDirection(normal,viewMatrix);
          float dusk=streetRooms*streetPaper*(1.-smoothstep(.05,.81,streetDay))*(1.-smoothstep(cells-1.5,cells,h));
          reflectedLight.indirectDiffuse+=diffuseColor.rgb*(flux*.6+dot(flux,vec3(.16,.22,.1)))
            *(.3+.7*max(0.,dot(way,from)))*(.5+.9*sqrt(max(flux.r,max(flux.g,flux.b))))*dusk;
        }`,
    shape: strand,
    colour: `float patchy=texture2D(noiseMap,leafP.xz*.09+leafP.y*.05).r;
        vec3 leafColour=frond.rgb*(.62+.34*leafTone)*(coast>2.5?vec3(.62,.58,.5):vec3(1.))*mix(vec3(.6,.97,.86),vec3(.92,1.,.7),smoothstep(.45,.85,patchy));
        // Under the leaves that come over the edge it is darker.
        float inner=mix(.5,1.,smoothstep(.05,.5,leafDeep));`,
  },
};

const head = `attribute float kind; varying vec2 leafAt; flat varying float leafKind,leafTone; varying float leafDeep,leafUp; varying vec3 leafP;\n`;
const body = `#include <begin_vertex>
  leafAt=uv; leafKind=floor(kind); leafTone=fract(kind); leafDeep=clamp(length(position*vec3(1.,.9,1.)),0.,1.); leafUp=position.y;
  leafP=(instanceMatrix*vec4(position,1.)).xyz;`;
const cut = `
uniform highp sampler2DArray branches; varying vec2 leafAt; flat varying float leafKind,leafTone;
// Small leaves dissolve with distance unless what is left of them counts more.
vec4 leafRead(){
  vec4 c=texture(branches,vec3(leafAt,leafKind));
  vec2 d=max(abs(dFdx(leafAt)),abs(dFdy(leafAt)))*vec2(textureSize(branches,0).xy);
  c.a*=1.+.32*max(0.,log2(max(d.x,d.y)));
  return c;
}\n`;

export function foliage(scene, un, dress, repaint, name) {
  const look = looks[name];
  const branches = { value: stack(new Uint8Array(4 * LAYERS), 1, 1) };
  let asked = false,
    mesh = null;
  async function fetchSheet() {
    asked = true;
    const im = new Image();
    im.src = look.url;
    try {
      await im.decode();
    } catch (e) {
      console.warn("Fronde non caricate", name, e);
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
  leaf.customProgramCacheKey = () => name;
  leaf.onBeforeCompile = (s) => {
    seasons(s.uniforms, un);
    s.uniforms.branches = branches;
    s.uniforms.noiseMap = un.noiseMap;
    s.uniforms.coast = un.coast;
    if (look.needs) {
      s.uniforms.streetGlow = un.streetGlow;
      s.uniforms.streetDay = un.lampHour ?? un.day;
      s.uniforms.streetRooms = un.litRooms;
      s.uniforms.streetPaper = un.lanterns;
      s.uniforms.streetSea = un.sea;
      plateInto(s.uniforms, un);
    }
    s.vertexShader =
      head +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        body + (look.bend ?? ""),
      );
    s.fragmentShader =
      winter +
      cut +
      (look.needs ? plateGLSL + look.needs : "") +
      "varying float leafDeep,leafUp; varying vec3 leafP; uniform sampler2D noiseMap; uniform float coast;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        vec4 frond=leafRead();
        if(frond.a<.42) discard;
        ${look.colour}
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
        #endif
        ${look.lamps ?? ""}`,
        );
  };
  dress(leaf);
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  });
  depth.customProgramCacheKey = () => name + "-depth";
  depth.onBeforeCompile = (s) => {
    s.uniforms.branches = branches;
    s.vertexShader =
      head +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        body + (look.bend ?? ""),
      );
    s.fragmentShader =
      cut +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        "#include <map_fragment>\nif(leafRead().a<.42) discard;",
      );
  };

  const shape = look.shape();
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
