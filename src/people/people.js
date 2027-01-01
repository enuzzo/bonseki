// Draws who is out in the street. The body, its clothes and the umbrella move
// on the graphics card, from a picture that holds what every joint does. They
// live on layer 1, in every frame; a still twin that nobody sees throws their
// shadow on the solid scene and stops the rain, so that drops land on the
// umbrella and fall from its edge without being told.
import * as T from "three";
import { unpackFigure, posed, woven, soles, held } from "./people.mjs";
import { umbrella } from "./umbrellas.mjs";
import { lightAround } from "../air/smoke.mjs";
import { beadGLSL } from "../props/showroom.js";
import { plateGLSL, plateInto } from "../land/plate.mjs";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import womanColour from "./woman-colour.webp";
import womanRelief from "./woman-relief.webp";
import manColour from "./man-colour.webp";
import manRelief from "./man-relief.webp";
import salarymanColour from "./salaryman-colour.webp";
import salarymanRelief from "./salaryman-relief.webp";
import readerColour from "./reader-colour.webp";
import readerRelief from "./reader-relief.webp";
import elderColour from "./elder-colour.webp";
import elderRelief from "./elder-relief.webp";
import cookColour from "./cook-colour.webp";
import cookRelief from "./cook-relief.webp";
import overColour from "./umbrellas-colour.webp";
import overRelief from "./umbrellas-relief.webp";
import weave from "./weave.webp";

const files = {
  woman: [new URL("./woman.bin", import.meta.url), womanColour, womanRelief],
  man: [new URL("./man.bin", import.meta.url), manColour, manRelief],
  salaryman: [
    new URL("./salaryman.bin", import.meta.url),
    salarymanColour,
    salarymanRelief,
  ],
  reader: [
    new URL("./reader.bin", import.meta.url),
    readerColour,
    readerRelief,
  ],
  elder: [new URL("./elder.bin", import.meta.url), elderColour, elderRelief],
  cook: [new URL("./cook.bin", import.meta.url), cookColour, cookRelief],
};

const moving = `
uniform sampler2D motion; uniform float beat;
#ifndef CARRIED
attribute vec4 joint,weight;
#endif
attribute vec3 woven; varying vec3 vWoven;
vec4 doing(int j,int r,ivec2 f,float k){
  return mix(texelFetch(motion,ivec2(3*j+r,f.x),0),texelFetch(motion,ivec2(3*j+r,f.y),0),k);
}
mat3 turned; vec3 stepped;
void move(){
  ivec2 size=textureSize(motion,0);
  float n=floor(beat); ivec2 f=ivec2(int(n)%size.y,(int(n)+1)%size.y); float k=beat-n;
  vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);
  #ifdef CARRIED
  int j=size.x/3-1;
  a=doing(j,0,f,k);b=doing(j,1,f,k);c=doing(j,2,f,k);
  #else
  for(int i=0;i<4;i++){
    if(weight[i]<=0.)continue;
    int j=int(joint[i]+.5);
    a+=weight[i]*doing(j,0,f,k);b+=weight[i]*doing(j,1,f,k);c+=weight[i]*doing(j,2,f,k);
  }
  #endif
  turned=transpose(mat3(a.xyz,b.xyz,c.xyz)); stepped=vec3(a.w,b.w,c.w);
}
`;

// The light of the street at a point, as the splashes of rain see it.
const streetLight = `
vec3 streetLight(vec3 p,out vec3 from){
  from=vec3(0.,1.,0.);
  vec3 all=mix(vec3(.035,.045,.07),vec3(.62,.7,.78),day);
  float night=1.-smoothstep(.05,.84,lampHour);
  if(night>0.&&textureSize(streetGlow,0).z>1){
    float cells=.5*float(textureSize(streetGlow,0).z),h=p.y-sea;
    vec3 cell=vec3(plateUV(p.xz),.5*clamp(h,.5,cells-.5)/cells);
    from=normalize((texture(streetGlow,cell+vec3(0.,0.,.5)).rgb*255.-128.)/127.+vec3(0.,1e-3,0.));
    all+=texture(streetGlow,cell).rgb*litRooms*lanterns*night*2.2*(1.-smoothstep(cells-1.5,cells+2.,h));
  }
  return all;
}
`;

const still = { value: 0 };
// The lamps of a house light whoever is inside it, from six sides, as they light
// the steam. Taken where the face and the hands are, this high above the floor.
const LIT_AT = 1.3;
const unlit = new Float32Array(18);

export function crowd(scene, un, dress, matter, redraw) {
  const loader = new T.TextureLoader(),
    known = {},
    shared = { weave: { value: null } };
  let drawn = [],
    rows = [],
    seated = [],
    wet = null,
    ask = 0;

  async function picture(url, space, repeat) {
    const t = await loader.loadAsync(url);
    t.colorSpace = space;
    t.flipY = false;
    t.anisotropy = 8;
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  const sheets = ([, colour, relief]) =>
    Promise.all([
      picture(colour, T.SRGBColorSpace),
      picture(relief, T.NoColorSpace),
    ]);

  async function fetchFigure(who) {
    const [buffer, [colour, relief]] = await Promise.all([
      fetch(files[who][0]).then((r) => {
        if (!r.ok) throw Error(r.status);
        return r.arrayBuffer();
      }),
      sheets(files[who]),
    ]);
    const f = unpackFigure(buffer),
      motion = new T.DataTexture(
        f.motion,
        3 * f.joints,
        f.frames,
        T.RGBAFormat,
        T.FloatType,
      );
    motion.needsUpdate = true;
    const body = new T.BufferGeometry();
    body.setAttribute("position", new T.BufferAttribute(f.place, 3));
    body.setAttribute("uv", new T.BufferAttribute(f.uv, 2, true));
    body.setAttribute("normal", new T.BufferAttribute(f.normal, 4, true));
    body.setAttribute("joint", new T.BufferAttribute(f.joint, 4));
    body.setAttribute("weight", new T.BufferAttribute(f.weight, 4, true));
    body.setAttribute("woven", new T.BufferAttribute(woven(f), 3));
    body.setIndex(new T.BufferAttribute(f.index, 1));
    const resting = posed(f, 0, f.place, f.joint, f.weight),
      shade = new T.BufferGeometry();
    shade.setAttribute("position", new T.BufferAttribute(resting, 3));
    shade.setIndex(new T.BufferAttribute(f.index, 1));
    shade.computeVertexNormals();
    return { f, motion, body, shade, colour, relief, soles: soles(resting) };
  }
  function shapes(kind) {
    const { cover, parts } = umbrella(kind),
      clear = kind === "clear",
      solid = mergeGeometries(clear ? parts : [cover, ...parts]),
      whole = mergeGeometries([cover, ...parts]);
    for (const g of [cover, solid]) {
      // Only the blue cover is woven; the rest keeps its own surface.
      const own = new Float32Array(3 * g.attributes.position.count);
      if (kind === "cloth" && g === solid)
        for (let i = 0; i < cover.attributes.position.count; i++)
          own.set(
            [
              14 * cover.attributes.position.getX(i),
              14 * cover.attributes.position.getZ(i),
              0.6,
            ],
            3 * i,
          );
      g.setAttribute("woven", new T.BufferAttribute(own, 3));
    }
    return {
      solid,
      film: clear ? cover : null,
      whole,
    };
  }
  const once = (k, make) => (known[k] ??= make());

  // The matter of the objects, moved by joints, with the weave of its cloth.
  function surface(figure, [colour, relief], carried, through = 0) {
    const { m, depth, relief: own } = matter("people", { cut: !carried });
    depth.dispose();
    m.map = colour;
    own.value = relief;
    if (!carried) {
      m.alphaTest = 0.3;
      m.alphaToCoverage = true;
      // What a lock leaves half covered keeps the opacity of what is behind it:
      // otherwise the air would paint the horizon there, a bright dotted line.
      m.blending = T.CustomBlending;
      m.blendSrc = T.OneFactor;
      m.blendDst = T.ZeroFactor;
      m.blendSrcAlpha = T.OneFactor;
      m.blendDstAlpha = T.OneMinusSrcAlphaFactor;
    }
    if (carried) m.defines = { ...m.defines, CARRIED: 1 };
    const amend = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + "|moving" + carried;
    m.onBeforeCompile = (s, renderer) => {
      amend.call(m, s, renderer);
      Object.assign(s.uniforms, {
        motion: { value: figure.motion },
        beat: figure.beat,
        weave: shared.weave,
        through: { value: through },
        indoors: { value: figure.indoors },
      });
      // Who is under an umbrella stays dry, and gathers no snow.
      if (!carried) s.uniforms.rain = s.uniforms.snow = still;
      s.vertexShader =
        moving +
        s.vertexShader
          .replace(
            "#include <beginnormal_vertex>",
            "move(); vWoven=woven; vec3 objectNormal=normalize(turned*normal);",
          )
          .replace(
            "#include <begin_vertex>",
            "vec3 posed_=turned*position+stepped; vec3 transformed=posed_;",
          )
          .replace("propUp=position.y", "propUp=posed_.y")
          .replace("vec4(position,1.)", "vec4(posed_,1.)");
      s.fragmentShader =
        "varying vec3 vWoven; uniform sampler2D weave; uniform float through; uniform vec3 indoors[6];\n" +
        s.fragmentShader
          // A lock seen from behind is lit like the rest of the head.
          .replace(
            "#include <normal_fragment_begin>",
            T.ShaderChunk.normal_fragment_begin.replace(
              "gl_FrontFacing ?",
              "gl_FrontFacing || vWoven.z < 0.0 ?",
            ),
          )
          .replace(
            "normal=reliefNormal(-vViewPosition,normal,vMapUv,fine.rg*2.-1.);",
            `normal=reliefNormal(-vViewPosition,normal,vMapUv,fine.rg*2.-1.);
            if(vWoven.z>0.)normal=reliefNormal(-vViewPosition,normal,vWoven.xy,(texture2D(weave,vWoven.xy).rg*2.-1.)*min(1.,vWoven.z));`,
          )
          .replace(
            "// The glass and the paper of a lamp, lit from inside.",
            `vec3 side=inverseTransformDirection(normal,viewMatrix),share=side*side;
            totalEmissiveRadiance+=matter*(share.x*indoors[side.x>0.?0:1]+share.y*indoors[side.y>0.?2:3]+share.z*indoors[side.z>0.?4:5])
              *rooms*(1.-smoothstep(.05,.84,naturalLight));
            // Oiled paper lets through half of what falls on its other side.
            if(through>0.&&textureSize(streetGlow,0).z>1){
              float cells=.5*float(textureSize(streetGlow,0).z);
              vec3 flux=texture(streetGlow,vec3(plateUV(propP.xz),.5*clamp(propP.y-sea,.5,cells-.5)/cells)).rgb;
              totalEmissiveRadiance+=through*matter*(flux+dot(flux,vec3(.2,.3,.1)))*rooms*paperLit*(1.-smoothstep(.05,.84,naturalLight));
            }
            `,
          )
          .replace(
            "#include <lights_fragment_end>",
            `#include <lights_fragment_end>
            #if NUM_DIR_LIGHTS > 0
            reflectedLight.directDiffuse+=through*.5*directionalLights[0].color*diffuseColor.rgb*max(0.,dot(-normal,directionalLights[0].direction));
            #endif`,
          );
    };
    return m;
  }

  // Clear vinyl: almost nothing where one looks straight through it, milky where
  // it turns away, and every bead of rain holds a lamp of the street.
  function film(figure) {
    const own = {};
    plateInto(own, un);
    return new T.ShaderMaterial({
      uniforms: {
        ...Object.fromEntries(
          [
            "streetGlow",
            "sea",
            "day",
            "litRooms",
            "lanterns",
            "rain",
            "inspect",
          ].map((k) => [k, un[k] ?? still]),
        ),
        ...own,
        lampHour: un.lampHour ?? un.day,
        motion: { value: figure.motion },
        beat: figure.beat,
      },
      defines: { CARRIED: 1 },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader:
        moving +
        `varying vec3 own,place_,face;
        void main(){
          move(); vWoven=woven; own=position;
          vec4 p=modelMatrix*vec4(turned*position+stepped,1.);
          place_=p.xyz; face=mat3(modelMatrix)*(turned*normal);
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:
        plateGLSL +
        `precision highp sampler3D;
        uniform sampler3D streetGlow; uniform float sea,day,lampHour,litRooms,lanterns,rain;
        varying vec3 own,place_,face;
        ${beadGLSL}${streetLight}
        void main(){
          vec3 V=normalize(cameraPosition-place_),N=normalize(face);
          if(dot(N,V)<0.)N=-N;
          vec3 from,light=streetLight(place_,from),along,across;
          vec3 bead=beads(own,vec3(0.,1.,0.),.8*rain,along,across);
          float edge=1.-abs(dot(N,V)),mean=dot(light,vec3(.3,.5,.2));
          // A weld runs along each rib, and a hem closes the film.
          float rim=length(own.xz);
          vec3 R=reflect(-V,N);
          float gloss=pow(max(0.,dot(R,from)),26.);
          float milk=.045+.34*edge*edge*edge+.16*smoothstep(.462,.474,rim);
          vec3 c=light*milk*.75+light*gloss*.55;
          float drop=bead.z*(.35+.65*smoothstep(-.2,.9,dot(normalize(vec3(bead.x,.6,bead.y)),from)));
          c+=(.5*light+.5*mean)*drop*.85;
          gl_FragColor=vec4(c,clamp(milk+.3*gloss+.22*bead.z,0.,.9));
          #include <colorspace_fragment>
        }`,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
    });
  }

  const ghost = new T.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    shadow = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      side: T.DoubleSide,
    });
  const ground = new T.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2);
  const underfoot = (feet) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: { feet: { value: new T.Vector4(...feet.flat()) } },
      vertexShader:
        "varying vec2 at;void main(){at=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 at;uniform vec4 feet;
        float sole(vec2 f){vec2 d=(at-f)*vec2(1.,.46);return exp(-dot(d,d)*330.);}
        void main(){
          float wide=exp(-dot(at,at)*11.)*(1.-smoothstep(.4,.54,length(at)));
          gl_FragColor=vec4(0.,0.,0.,1.-(1.-.42*wide)*(1.-.72*sole(feet.xy))*(1.-.72*sole(feet.zw)));
        }`,
    });

  function clear() {
    for (const { group, materials } of drawn) {
      scene.remove(group);
      for (const m of materials) m.dispose();
    }
    drawn = [];
  }

  async function draw() {
    const mine = ++ask,
      present = [
        ...rows
          .filter((row) => held(row, wet) !== "none")
          .map((row) => ({
            who: row[0],
            kind: held(row, wet),
            at: new T.Matrix4()
              .makeRotationY(row[3])
              .setPosition(row[1], row.y, row[2]),
          })),
        ...seated,
      ];
    if (!present.length) {
      const had = drawn.length;
      clear();
      if (had) redraw();
      return;
    }
    const [thread, own, ...kits] = await Promise.all([
      once("weave", () => picture(weave, T.NoColorSpace, true)),
      once("sheet", () => sheets([null, overColour, overRelief])),
      ...present.map(({ who }) => once(who, () => fetchFigure(who))),
    ]);
    if (mine !== ask) return;
    shared.weave.value = thread;
    clear();
    present.forEach((row, i) => {
      const { kind, at } = row,
        kit = kits[i],
        over = kind && once("over-" + kind, () => shapes(kind)),
        // No two breathe together.
        figure = {
          motion: kit.motion,
          beat: { value: 0 },
          lag: 37.7 * i,
          indoors: row.indoors ?? unlit,
        },
        world = new T.Group(),
        materials = [];
      const show = (geometry, material) => {
        const mesh = new T.InstancedMesh(geometry, material, 1);
        mesh.setMatrixAt(0, at);
        mesh.frustumCulled = false;
        mesh.receiveShadow = true;
        mesh.raycast = () => {};
        // Every frame, and in the mirror of a wet street.
        mesh.layers.set(1);
        mesh.layers.enable(3);
        materials.push(material);
        world.add(mesh);
        return mesh;
      };
      // Body and umbrella are single instances: the matter of the objects reads
      // where a thing stands from there.
      show(kit.body, surface(figure, [kit.colour, kit.relief], false));
      if (over)
        show(
          over.solid,
          surface(figure, own, true, kind === "paper" ? 0.9 : 0),
        );
      const put = (mesh) => {
        mesh.applyMatrix4(at);
        mesh.raycast = () => {};
        world.add(mesh);
        return mesh;
      };
      if (over?.film) {
        const m = film(figure),
          skin = put(new T.Mesh(over.film, m));
        materials.push(m);
        skin.frustumCulled = false;
        skin.layers.set(1);
        skin.layers.enable(3);
        skin.renderOrder = 4;
      }
      // The twin that stops the sun and the rain.
      const still = [[kit.shade, true]];
      if (over) {
        const dark = underfoot(kit.soles),
          pad = put(new T.Mesh(ground, dark));
        materials.push(dark);
        pad.position.y += 0.012;
        pad.layers.set(1);
        pad.renderOrder = -1;
        const cover = new T.BufferGeometry();
        cover.setAttribute(
          "position",
          new T.BufferAttribute(
            posed(kit.f, 0, over.whole.attributes.position.array),
            3,
          ),
        );
        cover.setIndex(over.whole.index);
        still.push([cover, kind !== "clear"]);
      }
      for (const [g, casts] of still) {
        const twin = put(new T.Mesh(g, ghost));
        twin.customDepthMaterial = shadow;
        twin.castShadow = casts;
      }
      scene.add(world);
      drawn.push({
        group: world,
        materials,
        figure,
        rate: kit.f.rate,
        frames: kit.f.frames,
      });
    });
    redraw();
  }

  const again = () =>
    draw().catch((e) => console.warn("Persone non caricate", e));
  return {
    // Who sits in the houses, each in the frame of its own house.
    seat(plots) {
      const next = [];
      for (const obj of plots.values()) {
        const { guests, fixtures } = obj.userData;
        if (!guests) continue;
        const spot = new T.Vector3(),
          lamps = (fixtures ?? []).map(([x, y, z, ...rest]) => [
            ...spot.set(x, y, z).applyMatrix4(obj.matrixWorld),
            ...rest,
          ]);
        for (const [x, y, z, turn, who] of guests) {
          const at = new T.Matrix4()
            .makeRotationY(turn)
            .setPosition(x, y, z)
            .premultiply(obj.matrixWorld);
          spot.setFromMatrixPosition(at);
          next.push({
            who,
            at,
            indoors: lightAround(spot.x, spot.y + LIT_AT, spot.z, lamps),
          });
        }
      }
      const same =
        next.length === seated.length &&
        next.every(
          (g, i) =>
            g.who === seated[i].who &&
            g.at.equals(seated[i].at) &&
            g.indoors.every((v, k) => v === seated[i].indoors[k]),
        );
      if (!same) {
        seated = next;
        again();
      }
      return seated.length;
    },
    // `ground(x, z)`: how high the street is.
    set(list, ground) {
      rows = (list ?? []).map((row) =>
        Object.assign([...row], { y: ground(row[1], row[2]) }),
      );
      again();
      return rows.length;
    },
    // Called in every frame.
    live(time, raining, visible) {
      if (raining !== wet) {
        wet = raining;
        if (rows.length) again();
      }
      for (const { group, figure, rate, frames } of drawn) {
        group.visible = visible;
        figure.beat.value = (time * rate + figure.lag) % frames;
      }
    },
  };
}
