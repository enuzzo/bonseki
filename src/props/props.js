// Draws the objects that props.mjs sets down. Every set has one material, made
// of photographs, and every object is drawn once for all its copies.
import { hues } from "./things.mjs";
import * as T from "three";
import { winter, seasons } from "../weather/winter";
import { plateGLSL } from "../land/plate.mjs";
import { thing, unpackSet, twinOf, NEAR, STRIDE } from "./props.mjs";
import azaleasColour from "./azaleas-colour.webp";
import azaleasRelief from "./azaleas-relief.webp";
import balconiesColour from "./balconies-colour.webp";
import balconiesRelief from "./balconies-relief.webp";
import bloomsColour from "./blooms-colour.webp";
import bloomsRelief from "./blooms-relief.webp";
import joineryColour from "./joinery-colour.webp";
import joineryRelief from "./joinery-relief.webp";
import trainColour from "./train-colour.webp";
import trainRelief from "./train-relief.webp";
import bouldersColour from "./boulders-colour.webp";
import bouldersRelief from "./boulders-relief.webp";
import bridgesColour from "./bridges-colour.webp";
import bridgesRelief from "./bridges-relief.webp";
import lanternsColour from "./lanterns-colour.webp";
import lanternsRelief from "./lanterns-relief.webp";
import polesColour from "./poles-colour.webp";
import polesRelief from "./poles-relief.webp";
import railingsColour from "./railings-colour.webp";
import railingsRelief from "./railings-relief.webp";
import roadsideColour from "./roadside-colour.webp";
import roadsideRelief from "./roadside-relief.webp";
import clothsColour from "./cloths-colour.webp";
import clothsRelief from "./cloths-relief.webp";
import dairyColour from "./dairy-colour.webp";
import dairyRelief from "./dairy-relief.webp";
import fasciasColour from "./fascias-colour.webp";
import fasciasRelief from "./fascias-relief.webp";
import signsColour from "./signs-colour.webp";
import signsRelief from "./signs-relief.webp";
import terraceColour from "./terrace-colour.webp";
import terraceRelief from "./terrace-relief.webp";
import gardenColour from "./garden-colour.webp";
import gardenRelief from "./garden-relief.webp";
import bedsColour from "./beds-colour.webp";
import bedsRelief from "./beds-relief.webp";
import boatsColour from "./boats-colour.webp";
import boatsRelief from "./boats-relief.webp";
import quaysideColour from "./quayside-colour.webp";
import quaysideRelief from "./quayside-relief.webp";
import doorstepColour from "./doorstep-colour.webp";
import doorstepRelief from "./doorstep-relief.webp";
import liguriaColour from "./liguria-colour.webp";
import liguriaRelief from "./liguria-relief.webp";
import linenColour from "./linen-colour.webp";
import linenRelief from "./linen-relief.webp";
import railwayColour from "./railway-colour.webp";
import railwayRelief from "./railway-relief.webp";
import roofsColour from "./roofs-colour.webp";
import roofsRelief from "./roofs-relief.webp";
import treesColour from "./trees-colour.webp";
import treesRelief from "./trees-relief.webp";
import washingColour from "./washing-colour.webp";
import washingRelief from "./washing-relief.webp";

const files = {
  azaleas: {
    shapes: new URL("./azaleas.bin", import.meta.url),
    colour: azaleasColour,
    relief: azaleasRelief,
    leaves: true,
  },
  boulders: {
    shapes: new URL("./boulders.bin", import.meta.url),
    colour: bouldersColour,
    relief: bouldersRelief,
    // They lie in the sea: seen through it, dark and green where it wets them.
    sea: true,
    near: 26,
  },
  bridges: {
    shapes: new URL("./bridges.bin", import.meta.url),
    colour: bridgesColour,
    relief: bridgesRelief,
  },
  lanterns: {
    shapes: new URL("./lanterns.bin", import.meta.url),
    colour: lanternsColour,
    relief: lanternsRelief,
    // The bulb hangs in the middle, 0.36 m under the hook.
    lamps: ".5+.8*exp(-pow((propUp+.36)/.2,2.))",
  },
  poles: {
    shapes: new URL("./poles.bin", import.meta.url),
    colour: polesColour,
    relief: polesRelief,
    lamps: "1.",
  },
  railings: {
    shapes: new URL("./railings.bin", import.meta.url),
    colour: railingsColour,
    relief: railingsRelief,
    cut: true,
  },
  roadside: {
    shapes: new URL("./roadside.bin", import.meta.url),
    colour: roadsideColour,
    relief: roadsideRelief,
    cut: true,
    // The window of a drinks machine: cool, and brighter than any lantern.
    lamps: "1.1",
    glow: ".93,.98,1.",
  },
  cloths: {
    shapes: new URL("./cloths.bin", import.meta.url),
    colour: clothsColour,
    relief: clothsRelief,
  },
  dairy: {
    shapes: new URL("./dairy.bin", import.meta.url),
    colour: dairyColour,
    relief: dairyRelief,
    lamps: "1.15",
    glow: "1.,.92,.78",
  },
  fascias: {
    shapes: new URL("./fascias.bin", import.meta.url),
    colour: fasciasColour,
    relief: fasciasRelief,
    lamps: "1.1",
    glow: "1.,.95,.86",
  },
  signs: {
    shapes: new URL("./signs.bin", import.meta.url),
    colour: signsColour,
    relief: signsRelief,
    // Acrylic in front of tubes: a little brighter between them.
    lamps: "1.15",
    glow: "1.,.95,.86",
  },
  terrace: {
    shapes: new URL("./terrace.bin", import.meta.url),
    colour: terraceColour,
    relief: terraceRelief,
  },
  garden: {
    shapes: new URL("./garden.bin", import.meta.url),
    colour: gardenColour,
    relief: gardenRelief,
    leaves: true,
  },
  beds: {
    shapes: new URL("./beds.bin", import.meta.url),
    colour: bedsColour,
    relief: bedsRelief,
    leaves: true,
  },
  boats: {
    shapes: new URL("./boats.bin", import.meta.url),
    colour: boatsColour,
    relief: boatsRelief,
  },
  quayside: {
    shapes: new URL("./quayside.bin", import.meta.url),
    colour: quaysideColour,
    relief: quaysideRelief,
  },
  doorstep: {
    shapes: new URL("./doorstep.bin", import.meta.url),
    colour: doorstepColour,
    relief: doorstepRelief,
  },
  liguria: {
    shapes: new URL("./liguria.bin", import.meta.url),
    colour: liguriaColour,
    relief: liguriaRelief,
    cut: true,
  },
  linen: {
    shapes: new URL("./linen.bin", import.meta.url),
    colour: linenColour,
    relief: linenRelief,
  },
  railway: {
    shapes: new URL("./railway.bin", import.meta.url),
    colour: railwayColour,
    relief: railwayRelief,
  },
  roofs: {
    shapes: new URL("./roofs.bin", import.meta.url),
    colour: roofsColour,
    relief: roofsRelief,
    cut: true,
  },
  trees: {
    shapes: new URL("./trees.bin", import.meta.url),
    colour: treesColour,
    relief: treesRelief,
    leaves: true,
    // A crown is ten times as wide as a bush: it keeps its leaves for longer.
    near: 45,
  },
  washing: {
    shapes: new URL("./washing.bin", import.meta.url),
    colour: washingColour,
    relief: washingRelief,
  },
  balconies: {
    shapes: new URL("./balconies.bin", import.meta.url),
    colour: balconiesColour,
    relief: balconiesRelief,
    leaves: true,
    near: 30,
  },
  blooms: {
    shapes: new URL("./blooms.bin", import.meta.url),
    colour: bloomsColour,
    relief: bloomsRelief,
    leaves: true,
    near: 30,
  },
  joinery: {
    shapes: new URL("./joinery.bin", import.meta.url),
    colour: joineryColour,
    relief: joineryRelief,
    near: 30,
    // The bulb of the street lantern.
    lamps: "1.1",
  },
  train: {
    shapes: new URL("./train.bin", import.meta.url),
    colour: trainColour,
    relief: trainRelief,
    lamps: "1.3",
    glow: "1.,.88,.66",
  },
};

async function picture(url, space) {
  const t = await new T.TextureLoader().loadAsync(url);
  t.colorSpace = space;
  t.flipY = false;
  t.anisotropy = 8;
  return t;
}

export function showProps(scene, un, dress, repaint) {
  const known = {};
  let meshes = [],
    pairs = [],
    eye = null,
    current = null;

  function material(name) {
    const { leaves, lamps, glow = "1.,.8,.55", cut = leaves } = files[name],
      relief = { value: null };
    const m = new T.MeshStandardMaterial({
      map: new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1),
      side: T.DoubleSide,
      alphaTest: cut ? 0.43 : 0,
    });
    m.customProgramCacheKey = () => "props-" + name;
    m.onBeforeCompile = (s) => {
      seasons(s.uniforms, un);
      s.uniforms.relief = relief;
      for (const k of ["spillMap", "rain", "streetGlow"]) s.uniforms[k] = un[k];
      s.uniforms.paperLit = un.lanterns;
      s.uniforms.sea = un.sea;
      s.uniforms.naturalLight = un.day;
      s.uniforms.rooms = un.litRooms;
      s.vertexShader =
        "varying vec3 propP; varying float propUp;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\npropUp=position.y; propP=(instanceMatrix*vec4(position,1.)).xyz;",
        );
      s.fragmentShader =
        winter +
        plateGLSL +
        `varying vec3 propP; varying float propUp; uniform sampler2D relief,spillMap; uniform highp sampler3D streetGlow; uniform float naturalLight,rooms,rain,paperLit,sea;
        vec3 reliefNormal(vec3 p,vec3 N,vec2 uv,vec2 lean){
          vec3 a=dFdx(p),b=dFdy(p); vec2 c=dFdx(uv),d=dFdy(uv);
          vec3 r=cross(b,N),t=cross(N,a);
          vec3 e=r*c.x+t*d.x,f=r*c.y+t*d.y;
          float l=max(dot(e,e),dot(f,f));
          if(l<=0.) return N;
          float up=sqrt(max(.05,1.-dot(lean,lean)));
          // The atlas counts its rows from the top.
          return normalize((e*lean.x-f*lean.y)*inversesqrt(l)+N*up);
        }\n` +
        s.fragmentShader
          .replace(
            "#include <roughnessmap_fragment>",
            `vec3 fine=texture2D(relief,vMapUv).rgb;
          float roughnessFactor=mix(fine.b,.3,.6*rain);
          vec3 upright=inverseTransformDirection(normalize(vNormal)*(gl_FrontFacing?1.:-1.),viewMatrix);
          diffuseColor.rgb*=1.-.3*rain;
          ${
            files[name].sea
              ? `float above=propP.y-sea+.22*(fine.r-.5)+.12*sin(propP.x*1.7+propP.z*2.3);
          // A black band that the waves keep wet, weed just below it.
          diffuseColor.rgb*=mix(vec3(.3,.31,.26),vec3(1.),smoothstep(.02,.6,above));
          diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.5,1.9,1.2),diffuseColor.rgb,smoothstep(-.9,-.1,above));
          roughnessFactor=mix(.34,roughnessFactor,smoothstep(.05,.5,above));`
              : ""
          }
          if(snow>0.) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),snow*smoothstep(.35,.75,upright.y));`,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
          normal=reliefNormal(-vViewPosition,normal,vMapUv,fine.rg*2.-1.);`,
          )
          .replace(
            "#include <lights_fragment_end>",
            `#include <lights_fragment_end>
          ${
            leaves
              ? `#if NUM_DIR_LIGHTS > 0
            // Leaves let the sun through.
            float rear=max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction));
            reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.,.95,.5)*(.04+.22*rear*rear*rear);
          #endif
          // A card stands for a hundred small leaves, each turned its own way:
          // together they are no mirror for the sky.
          reflectedLight.indirectSpecular*=.3;
          reflectedLight.directSpecular*=.55;`
              : ""
          }`,
          )
          .replace(
            "#include <emissivemap_fragment>",
            `#include <emissivemap_fragment>
          if(naturalLight<.84&&rooms>0.){
            float lux=rooms*(1.-smoothstep(.05,.84,naturalLight))*(texture2D(spillMap,plateUV(propP.xz)).r*(.25+.5*smoothstep(-.4,.7,upright.y))+.03);
            totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.47,.169)*lux;
            // What the lanterns and the signs of a street send through the air:
            // colour in the lower half of the volume, where it comes from above.
            if(textureSize(streetGlow,0).z>1){
              float cells=.5*float(textureSize(streetGlow,0).z),h=propP.y-sea;
              vec3 cell=vec3(plateUV(propP.xz),.5*clamp(h,.5,cells-.5)/cells);
              vec3 flux=texture(streetGlow,cell).rgb;
              vec3 from=(texture(streetGlow,cell+vec3(0.,0.,.5)).rgb*255.-128.)/127.;
              vec3 way=inverseTransformDirection(normal,viewMatrix);
              totalEmissiveRadiance+=diffuseColor.rgb*(flux*.75+dot(flux,vec3(.12,.17,.07)))
                *(.3+.7*max(0.,dot(way,from)))*(.5+.9*sqrt(max(flux.r,max(flux.g,flux.b))))
                *rooms*paperLit*(1.-smoothstep(.05,.84,naturalLight))*(1.-smoothstep(cells-1.5,cells,h));
            }
            // The glass and the paper of a lamp, lit from inside.
            ${lamps ? "" : "//"}totalEmissiveRadiance+=(${lamps})*diffuseColor.rgb*vec3(${glow})*smoothstep(.965,.99,fine.b)*min(paperLit,1.)*rooms*(1.-smoothstep(.05,.84,naturalLight))*1.5;
          }`,
          );
    };
    dress(m);
    const depth = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      side: T.DoubleSide,
      map: cut ? m.map : null,
      alphaTest: cut ? 0.43 : 0,
    });
    return { m, depth, relief };
  }

  async function fetchSet(name) {
    const f = files[name];
    const [buffer, colour, relief] = await Promise.all([
      fetch(f.shapes).then((r) => {
        if (!r.ok) throw Error(r.status);
        return r.arrayBuffer();
      }),
      picture(f.colour, T.SRGBColorSpace),
      picture(f.relief, T.NoColorSpace),
    ]);
    const shapes = unpackSet(buffer),
      look = material(name);
    look.m.map = colour;
    look.m.vertexColors = Object.values(shapes).some((a) => a.tint);
    if (f.leaves || f.cut) look.depth.map = colour;
    look.relief.value = relief;
    const forms = {};
    for (const [k, a] of Object.entries(shapes)) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(a.position, 3));
      g.setAttribute("normal", new T.BufferAttribute(a.normal, 4, true));
      g.setAttribute("uv", new T.BufferAttribute(a.uv, 2, true));
      if (a.tint)
        g.setAttribute("color", new T.BufferAttribute(a.tint, 4, true));
      g.setIndex(new T.BufferAttribute(a.index, 1));
      forms[k] = g;
    }
    return { ...look, forms };
  }

  function draw() {
    for (const m of meshes) {
      scene.remove(m);
      m.dispose();
    }
    meshes = [];
    pairs = [];
    eye = null;
    const by = new Map();
    for (let i = 0; i < (current?.length ?? 0); i += STRIDE) {
      const k = current[i];
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(i);
    }
    const o = new T.Object3D(),
      up = new T.Vector3(0, 1, 0),
      way = new T.Vector3(),
      side = new T.Vector3(),
      spin = new T.Quaternion(),
      tint = new T.Color();
    for (const [k, rows] of by) {
      const { set, name } = thing(k),
        kit = known[set]?.ready;
      if (!kit) continue;
      const mesh = new T.InstancedMesh(kit.forms[name], kit.m, rows.length);
      rows.forEach((at, i) => {
        const [, x, y, z, turn, scale, ex, ez, chance, long] = current.subarray(
          at,
          at + STRIDE,
        );
        if (long < 0) {
          // A bay: along its own x it climbs, its uprights stay upright.
          const c = Math.cos(turn),
            s = Math.sin(turn);
          o.matrix
            .makeBasis(
              way.set(-long * c, -long * ex, long * s),
              up,
              side.set(s, 0, c),
            )
            .setPosition(x, y, z);
        } else {
          o.position.set(x, y, z);
          o.quaternion.setFromUnitVectors(up, way.set(ex, 1, ez).normalize());
          o.quaternion.multiply(spin.setFromAxisAngle(up, turn));
          o.scale.set(scale * long, scale, scale);
          o.updateMatrix();
        }
        mesh.setMatrixAt(i, o.matrix);
        // No two of a kind have weathered alike.
        const luck = chance % 1,
          [r, g, b] = hues[Math.floor(chance)] ?? hues[0],
          v = 0.9 + 0.14 * luck;
        mesh.setColorAt(
          i,
          tint.setRGB(v * r, v * (0.985 + 0.02 * luck) * g, v * b),
        );
      });
      mesh.computeBoundingSphere();
      const show = (mesh) => {
        mesh.customDepthMaterial = kit.depth;
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.raycast = () => {};
        // Wet asphalt mirrors what shines.
        if (files[set].lamps) mesh.layers.enable(3);
        scene.add(mesh);
        meshes.push(mesh);
      };
      show(mesh);
      const twin = kit.forms[twinOf(name)];
      if (!twin) continue;
      const light = new T.InstancedMesh(twin, kit.m, rows.length);
      light.setColorAt(0, tint);
      light.boundingSphere = mesh.boundingSphere;
      light.count = 0;
      show(light);
      pairs.push({
        near: mesh,
        far: light,
        reach: files[set].near ?? NEAR,
        places: mesh.instanceMatrix.array.slice(),
        tints: mesh.instanceColor.array.slice(),
        close: new Uint8Array(rows.length).fill(1),
      });
    }
  }

  // Who stands near the camera wears every leaf, the others their lighter
  // twin. A metre of grace keeps a slow walk from swapping back and forth.
  function select(camera) {
    if (!pairs.length || eye?.distanceToSquared(camera.position) < 0.16) return;
    eye = (eye ?? new T.Vector3()).copy(camera.position);
    for (const { near, far, reach, places, tints, close } of pairs) {
      let changed = near.count + far.count !== close.length;
      for (let i = 0; i < close.length; i++) {
        const d = Math.hypot(
            places[16 * i + 12] - eye.x,
            places[16 * i + 13] - eye.y,
            places[16 * i + 14] - eye.z,
          ),
          now = d < reach + (close[i] ? 1 : 0) ? 1 : 0;
        changed ||= now !== close[i];
        close[i] = now;
      }
      if (!changed) continue;
      near.count = far.count = 0;
      for (let i = 0; i < close.length; i++) {
        const mesh = close[i] ? near : far,
          k = mesh.count++;
        mesh.instanceMatrix.array.set(
          places.subarray(16 * i, 16 * i + 16),
          16 * k,
        );
        mesh.instanceColor.array.set(tints.subarray(3 * i, 3 * i + 3), 3 * k);
      }
      for (const mesh of [near, far])
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
  }

  // The photographs and the shapes of a set, for whoever draws them elsewhere.
  function ask(name) {
    known[name] ??= {
      asked: fetchSet(name).then((kit) => {
        known[name].ready = kit;
        draw();
        repaint?.();
        return kit;
      }),
    };
    return known[name].asked;
  }

  return {
    select,
    kit: ask,
    set(list) {
      current = list ?? null;
      const wanted = new Set();
      for (let i = 0; i < (current?.length ?? 0); i += STRIDE)
        wanted.add(thing(current[i]).set);
      for (const name of wanted)
        ask(name).catch((e) => console.warn("Oggetti non caricati", name, e));
      draw();
      return (current?.length ?? 0) / STRIDE;
    },
  };
}
