// The bare rock of a place, walls and rubble in one mesh, built by the
// population worker (src/land/cliff.mjs). The ground keeps the heights somebody
// modelled; only its drawing sinks behind the rock.
import * as T from "three";
import { rocks } from "../land/lithology.mjs";
import { tactile, rockStage } from "./material.js";
import { skin } from "./surfaces.js";
import { winter, seasons } from "../weather/winter";

function granite(u) {
  const m = new T.MeshStandardMaterial({ roughness: 0.86 });
  const { tones } = rocks[1];
  const vec = ([a, b, c]) => `vec3(${a},${b},${c})`;
  m.onBeforeCompile = (s) => {
    seasons(s.uniforms, u);
    for (const k of ["sea", "noiseMap", "rain", "grainPower", "greenBed", "rockForm"])
      s.uniforms[k] = u[k];
    s.uniforms.skins = u.skins ?? { value: null };
    s.uniforms.skinned = u.skinned ?? { value: 0 };
    s.vertexShader =
      "attribute vec4 wear; attribute float tone; varying vec4 worn; varying float blockTone; varying vec3 rockP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nworn=wear; blockTone=tone; rockP=position;",
      );
    s.fragmentShader =
      winter +
      tactile +
      skin +
      "uniform sampler2D noiseMap; uniform float sea,rain,rockForm; varying vec4 worn; varying float blockTone; varying vec3 rockP;\n" +
      rockStage(s, u) +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        vec3 faceNormal=inverseTransformDirection(normalize(vNormal),viewMatrix);
        float mist,sky=worn.w,shut=min(worn.x,min(worn.y,worn.z));
        float stage=waterline(rockP,mist);
        float rise=rockP.y-stage;
        vec3 w=pow(abs(faceNormal),vec3(4.));
        w/=w.x+w.y+w.z;
        // Three readings of one noise: stains of metres, hands and grains.
        #define ROUND(q) (texture2D(noiseMap,(q).zy).rgb*w.x+texture2D(noiseMap,(q).xz).gbr*w.y+texture2D(noiseMap,(q).xy).brg*w.z)
        vec3 wide=ROUND(rockP*.031),hand=ROUND(rockP*.23),grain=ROUND(rockP*2.1);
        vec4 photo=skinRound(rockP,faceNormal,6),far=skinRound(rockP.zxy*.27+.4,faceNormal.zxy,6);
        float joint=(1.-smoothstep(.0,.018+.05*hand.r*hand.r,shut))*smoothstep(.3,.5,hand.g+.3*wide.r);
        float near=1.-smoothstep(.02,.42,shut+.3*(hand.g-.5));
        float flatTop=smoothstep(.62,.9,faceNormal.y+.16*(hand.b-.5));
        // Weather greys and yellows the skin. A block that broke off lately is
        // paler, and iron bleeds out of the joints.
        float old=smoothstep(.12,.42,blockTone+.5*(wide.r-.5));
        vec3 rock=mix(${vec(tones.fresh)},${vec(tones.weathered)},old*(.7+.3*hand.r));
        rock*=.86+.28*blockTone;
        rock=mix(rock,${vec(tones.stain)},.55*near*smoothstep(.45,.75,wide.g+.35*(hand.r-.5)));
        // Water that runs down from the ledges leaves darker, algal streaks.
        float run=texture2D(noiseMap,vec2(dot(rockP.xz,vec2(.8,-.6))*.045,rockP.y*.006)).g;
        rock*=1.-.24*(1.-flatTop)*smoothstep(.5,.8,run+.3*(wide.b-.5)+.12*(hand.b-.5));
        // Quartz, feldspar and mica, up to a centimetre each.
        float salt=smoothstep(.56,.7,grain.r),pepper=smoothstep(.6,.74,grain.g);
        rock*=1.+.2*salt-.38*pepper;
        rock*=mix(vec3(1.),photo.rgb,.75)*mix(vec3(1.),far.rgb,.55);
        // The lake falls in summer and leaves a pale band; the line it touches
        // now is dark.
        float edge=rise+.12*(hand.r-.5);
        rock=mix(rock,rock*1.12+vec3(.035,.034,.03),smoothstep(1.5,1.1,edge)*smoothstep(.12,.2,edge));
        float wet=max((1.-smoothstep(.03,.13,edge))*smoothstep(-.6,-.02,rise)+step(rise,-.02),mist);
        wet=clamp(max(wet,.7*rain*smoothstep(.0,.5,faceNormal.y+.3)),0.,1.);
        // Soil and needles stay where they cannot slide, moss at their edge.
        float litter=flatTop*smoothstep(.42,.78,.5*wide.b+.45*hand.r+.3*(grain.b-.5)+.95*(1.-sky))*smoothstep(.5,.9,rise);
        vec3 soil=2.2*${vec(tones.soil)}*(.6+.9*grain.b)+vec3(.05,.03,.012)*salt;
        vec3 moss=2.2*vec3(.075,.095,.018)*(.55+.9*grain.r);
        float green=greenBed*smoothstep(.42,.62,hand.b+.25*(1.-sky));
        rock=mix(rock,mix(soil,moss,green),litter);
        rock=mix(rock,moss,.65*green*(1.-litter)*smoothstep(.5,.2,sky)*smoothstep(.4,1.,rise));
        rock*=mix(1.,.5,wet);
        rock*=1.-.72*joint*(1.-.5*flatTop);
        float faceHeight=1.4*photo.a+5.*far.a+.004*salt-.003*pepper+.012*litter*grain.r;
        rock=mix(rock*.7,vec3(.2),step(.5,rockForm));
        faceHeight*=1.-step(.5,rockForm);
        // Little sky reaches a corner or the foot of a wall.
        float shade=mix(.3,1.,sky);
        diffuseColor.rgb=rock*mix(1.,shade,.8);
        if(snow>0.){
          vec2 clump=texture2D(noiseMap,rockP.xz*.016).gb;
          float cap=driftCover(rockP,faceNormal.y,clump.r,clump.g,stage)*(1.-smoothstep(.0,.45,mist));
          diffuseColor.rgb=mix(diffuseColor.rgb,firn(clump.r,clump.g),cap);
          faceHeight*=1.-.82*cap;
        }`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          normal=tactileNormal(-vViewPosition,normal,faceHeight,.7);`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,.42,wet);`,
        );
  };
  return m;
}

// Wherever the ground is drawn it is lowered by the same amount, shadows
// included, or the rock would stand in the shade of ground nobody sees.
function sunken(material) {
  const modify = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "|sunken";
  material.onBeforeCompile = (shader, renderer) => {
    modify.call(material, shader, renderer);
    shader.vertexShader =
      "attribute float sink;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed.y-=sink;",
      );
  };
  return material;
}

export function rockFace(scene, un, bed, dress) {
  un.rockForm ??= { value: 0 };
  const root = new T.Group();
  scene.add(root);
  sunken(bed.material);
  bed.customDepthMaterial = sunken(
    new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      side: T.DoubleSide,
    }),
  );
  let mesh = null;
  const still = (g) =>
    g.attributes.sink ??
    (g.setAttribute(
      "sink",
      new T.BufferAttribute(new Float32Array(g.attributes.position.count), 1),
    ),
    g.attributes.sink);
  still(bed.geometry);
  return {
    root,
    // A new plate brings a new slab, which starts from level ground.
    level: () => still(bed.geometry),
    set(rock) {
      const sink = still(bed.geometry);
      if (rock) sink.array.set(rock.sink);
      else sink.array.fill(0);
      sink.needsUpdate = true;
      if (!rock) {
        if (mesh) mesh.visible = false;
        return;
      }
      if (!mesh) {
        const material = granite(un);
        dress(material);
        mesh = new T.Mesh(new T.BufferGeometry(), material);
        mesh.castShadow = mesh.receiveShadow = true;
        root.add(mesh);
      }
      mesh.geometry.dispose();
      const g = (mesh.geometry = new T.BufferGeometry());
      const { position, normal, wear, tone, index } = rock.mesh;
      g.setAttribute("position", new T.BufferAttribute(position, 3));
      g.setAttribute("normal", new T.BufferAttribute(normal, 3));
      g.setAttribute("wear", new T.BufferAttribute(wear, 4));
      g.setAttribute("tone", new T.BufferAttribute(tone, 1));
      g.setIndex(new T.BufferAttribute(index, 1));
      g.computeBoundingSphere();
      mesh.visible = true;
    },
  };
}
