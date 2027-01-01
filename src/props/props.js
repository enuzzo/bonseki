// Draws the objects that props.mjs sets down. Every set has one material, made
// of photographs, and every object is drawn once for all its copies.
import { hues } from "./things.mjs";
import * as T from "three";
import { winter, seasons } from "../weather/winter";
import { plateGLSL } from "../land/plate.mjs";
import {
  kindOf,
  nearOf,
  sets,
  STRIDE,
  thing,
  twinOf,
  unpackSet,
} from "./props.mjs";
import { tube } from "./flicker.mjs";
import {
  photograph,
  roomAt,
  mirrorUniforms,
  mirrorGLSL,
  beadGLSL,
} from "./showroom.js";
import azaleasColour from "./azaleas-colour.webp";
import azaleasRelief from "./azaleas-relief.webp";
import balconiesColour from "./balconies-colour.webp";
import balconiesRelief from "./balconies-relief.webp";
import bloomsColour from "./blooms-colour.webp";
import bloomsRelief from "./blooms-relief.webp";
import joineryColour from "./joinery-colour.webp";
import joineryRelief from "./joinery-relief.webp";
import winterhouseColour from "./winterhouse-colour.webp";
import winterhouseRelief from "./winterhouse-relief.webp";
import winterlaneColour from "./winterlane-colour.webp";
import winterlaneRelief from "./winterlane-relief.webp";
import wintertreesColour from "./wintertrees-colour.webp";
import wintertreesRelief from "./wintertrees-relief.webp";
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
import vendingColour from "./vending-colour.webp";
import vendingRelief from "./vending-relief.webp";
import clothsColour from "./cloths-colour.webp";
import clothsRelief from "./cloths-relief.webp";
import dairyColour from "./dairy-colour.webp";
import dairyRelief from "./dairy-relief.webp";
import fasciasColour from "./fascias-colour.webp";
import fasciasRelief from "./fascias-relief.webp";
import signsColour from "./signs-colour.webp";
import signsRelief from "./signs-relief.webp";
import taxiColour from "./taxi-colour.webp";
import taxiRelief from "./taxi-relief.webp";
import scooterColour from "./scooter-colour.webp";
import scooterRelief from "./scooter-relief.webp";
import lanesColour from "./lanes-colour.webp";
import lanesRelief from "./lanes-relief.webp";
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
import stonepinesColour from "./stonepines-colour.webp";
import stonepinesRelief from "./stonepines-relief.webp";
import trattoriaColour from "./trattoria-colour.webp";
import trattoriaRelief from "./trattoria-relief.webp";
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
    // Of a flat-sided one the bulb hangs in the middle, 0.36 m under the hook.
    lamps: "paperLamp(.5+.8*exp(-pow((propUp+.36)/.2,2.)),normalize(vNormal))",
    // Where the bamboo runs round the others: first row of the atlas, rows, turns.
    winds: {
      chochin_red: [8.5, 599, 45],
      chochin_white: [8.5, 649, 45],
      chochin_round: [8.5, 594, 36],
      chochin_old: [8.5, 589, 45],
      chochin_red_small: [682.5, 364, 30],
    },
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
  vending: {
    shapes: new URL("./vending.bin", import.meta.url),
    colour: vendingColour,
    relief: vendingRelief,
    lamps: ".8",
    glow: ".97,.98,.96",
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
    // A tube that goes out darkens the pane, never the box around it: a tint
    // under this mark is how bright the tube is, and the paint keeps its own.
    lamps: "1.1*spark",
    tired: 0.85,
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
  // `mirror`: painted, chromed and glazed. Its relief says what is bare metal, and
  // what it reflects is photographed where it stands (showroom.js).
  taxi: {
    shapes: new URL("./taxi.bin", import.meta.url),
    colour: taxiColour,
    relief: taxiRelief,
    mirror: true,
    glass: "taxi_glass",
    // The bulb is white and strong, the reflector round it and the red glass less.
    lamps:
      "mix(.75,.16+1.25*pow(max(diffuseColor.b*1.15,0.),4.),smoothstep(.12,.3,diffuseColor.b))",
    glow: "1.,.95,.86",
  },
  scooter: {
    shapes: new URL("./scooter.bin", import.meta.url),
    colour: scooterColour,
    relief: scooterRelief,
    mirror: true,
  },
  lanes: {
    shapes: new URL("./lanes.bin", import.meta.url),
    colour: lanesColour,
    relief: lanesRelief,
    mirror: true,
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
  stonepines: {
    shapes: new URL("./stonepines.bin", import.meta.url),
    colour: stonepinesColour,
    relief: stonepinesRelief,
    leaves: true,
    near: 60,
  },
  trattoria: {
    shapes: new URL("./trattoria.bin", import.meta.url),
    colour: trattoriaColour,
    relief: trattoriaRelief,
    cut: true,
    // The string of bulbs and the candles.
    lamps: "1.5",
    glow: "1.,.7,.36",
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
    // White cloth in the atlas: the curtains of whoever is at home.
    cloth: [0.203, 0.602, 0.304, 1],
  },
  winterhouse: {
    shapes: new URL("./winterhouse.bin", import.meta.url),
    colour: winterhouseColour,
    relief: winterhouseRelief,
    near: 30,
    lamps: "1.2",
    glow: "1.,.8,.5",
  },
  winterlane: {
    shapes: new URL("./winterlane.bin", import.meta.url),
    colour: winterlaneColour,
    relief: winterlaneRelief,
    near: 30,
    // The bowl of the street lamp, and the candle in its lantern.
    lamps: "6.",
    glow: "1.,.56,.2",
  },
  wintertrees: {
    shapes: new URL("./wintertrees.bin", import.meta.url),
    colour: wintertreesColour,
    relief: wintertreesRelief,
    leaves: true,
    frost: true,
    near: 45,
  },
  train: {
    shapes: new URL("./train.bin", import.meta.url),
    colour: trainColour,
    relief: trainRelief,
    lamps: "1.3",
    glow: "1.,.88,.66",
  },
};

// A lantern of paper wound on bamboo. Its bulb is seen best where the paper faces
// the eye; towards the rim the light crosses it aslant and turns deeper, which is
// what makes a ball of it and not a disc. Every turn of the bamboo is a dark line
// against the light; every third one carries the shape and is seen from farther.
const paperGLSL = `varying vec3 wound;
vec3 paperLamp(float flat_,vec3 N){
  if(wound.z<.5)return vec3(flat_);
  float turns=(vMapUv.y*2048.-wound.x)/wound.y*wound.z,v=turns/wound.z;
  float facing=abs(dot(N,normalize(vViewPosition)));
  float px=fwidth(turns);
  float fine=.5-abs(fract(turns)-.5),wide=3.*(.5-abs(fract(turns/3.)-.5));
  float hoop=(1.-smoothstep(.07,.2+px,fine))*(1.-smoothstep(.45,1.1,px));
  float main_=(1.-smoothstep(.12,.3+px,wide))*(1.-smoothstep(1.3,3.2,px));
  // Between two turns the paper sinks, and its lower half looks at the bulb.
  float sag=1.+.16*sin(6.2832*fract(turns))*(1.-smoothstep(.3,.9,px));
  float bulb=exp(-pow((v-.54)/.27,2.));
  float body=(.12+1.13*pow(facing,1.7))*(.42+.78*bulb);
  return body*sag*(1.-.45*hoop)*(1.-.34*main_)*mix(vec3(1.,.66,.42),vec3(1.05,1.03,1.),smoothstep(.25,.95,facing)*(.4+.6*bulb));
}
`;

// The flash of lightning over the shop of the man who repairs radios.
const STUTTERS = "fascia_icon_bolt";

async function picture(url, space) {
  const t = await new T.TextureLoader().loadAsync(url);
  t.colorSpace = space;
  t.flipY = false;
  t.anisotropy = 8;
  return t;
}

// `prepare` hands pictures and meshes to the graphics card before a camera sees them.
export function showProps(scene, un, dress, repaint, prepare) {
  const known = {};
  let meshes = [],
    pairs = [],
    tired = [],
    eye = null,
    current = null,
    houses = [];

  // `f`: how the set is made; the people of src/people bring their own.
  function material(name, f = files[name]) {
    const {
        leaves,
        frost,
        lamps,
        winds,
        tired: mark,
        glow = "1.,.8,.55",
        mirror,
        cloth,
        cut = leaves,
      } = f,
      relief = { value: null },
      room = mirror ? mirrorUniforms() : null;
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
      if (room) Object.assign(s.uniforms, room);
      s.uniforms.paperLit = un.lanterns;
      s.uniforms.sea = un.sea;
      s.uniforms.naturalLight = un.lampHour ?? un.day;
      s.uniforms.rooms = un.litRooms;
      s.vertexShader =
        `varying vec3 propP; varying float propUp;${winds ? " attribute vec3 winds; varying vec3 wound;" : ""}\n` +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\n${winds ? "wound=winds;" : ""}propUp=position.y; propP=(instanceMatrix*vec4(position,1.)).xyz;`,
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
        (room ? beadGLSL : "") +
        s.fragmentShader
          .replace(
            "#include <envmap_physical_pars_fragment>",
            room ? mirrorGLSL : "#include <envmap_physical_pars_fragment>",
          )
          .replace(
            "#include <clipping_planes_pars_fragment>",
            `#include <clipping_planes_pars_fragment>\n${winds ? paperGLSL : ""}`,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            `vec4 fine=texture2D(relief,vMapUv);
          // Water fills the scratches of a painted thing and leaves it like glass.
          float roughnessFactor=${mirror ? "mix(fine.b,min(fine.b,.07+.3*fine.b),.8*rain)" : "mix(fine.b,.3,.6*rain)"};
          ${mark ? `float spark=vColor.g<${mark}?vColor.g:1.; diffuseColor.rgb/=spark;` : ""}
          vec3 upright=inverseTransformDirection(normalize(vNormal)*(gl_FrontFacing?1.:-1.),viewMatrix);
          diffuseColor.rgb*=1.-.3*rain;
          ${
            f.sea
              ? `float above=propP.y-sea+.22*(fine.r-.5)+.12*sin(propP.x*1.7+propP.z*2.3);
          // A black band that the waves keep wet, weed just below it.
          diffuseColor.rgb*=mix(vec3(.3,.31,.26),vec3(1.),smoothstep(.02,.85,above));
          diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.5,1.9,1.2),diffuseColor.rgb,smoothstep(-.9,-.1,above));
          roughnessFactor=mix(.34,roughnessFactor,smoothstep(.05,.5,above));`
              : ""
          }
          if(snow>0.) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),snow*smoothstep(.35,.75,upright.y));`,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
          normal=reliefNormal(-vViewPosition,normal,vMapUv,fine.rg*2.-1.);
          ${
            mirror
              ? `if(rain>0.&&fine.b<.7){
            vec3 along,across,bead=beads(propP,upright,.75*rain*smoothstep(-.3,.1,upright.y),along,across);
            normal=normalize(normal+(viewMatrix*vec4(along*bead.x+across*bead.y,0.)).xyz*bead.z*.55);
            roughnessFactor=mix(roughnessFactor,.04,bead.z);
          }`
              : ""
          }`,
          )
          .replace(
            "#include <lights_physical_fragment>",
            `#include <lights_physical_fragment>
          ${mirror ? "// Lacquer over the paint sends back more than bare paint does.\n          material.specularColor=max(material.specularColor,vec3(.085*(1.-smoothstep(.25,.5,fine.b))));" : ""}`,
          )
          .replace(
            "#include <metalnessmap_fragment>",
            mirror
              ? "float metalnessFactor=clamp(2.*(1.-fine.a),0.,1.);"
              : "#include <metalnessmap_fragment>",
          )
          .replace(
            "#include <lights_fragment_end>",
            `#include <lights_fragment_end>
          ${
            leaves
              ? `#if NUM_DIR_LIGHTS > 0
            // Leaves let the sun through, and give it their colour. Snow does not.
            float rear=max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction));
            reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*${frost ? "vec3(.9,.96,1.)*(.03+.1*rear*rear*rear)" : "vec3(1.,.95,.5)*(.04+.22*rear*rear*rear)"};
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
          // Bare metal keeps none of the light that falls on it: it only mirrors.
          vec3 matter=diffuseColor.rgb*(1.-.62*metalnessFactor);
          if(naturalLight<.84&&rooms>0.){
            float lux=rooms*(1.-smoothstep(.05,.84,naturalLight))*(texture2D(spillMap,plateUV(propP.xz)).r*(.25+.5*smoothstep(-.4,.7,upright.y))+.03);
            totalEmissiveRadiance+=matter*vec3(1.,.47,.169)*lux;
            // What the lanterns and the signs of a street send through the air:
            // colour in the lower half of the volume, where it comes from above.
            if(textureSize(streetGlow,0).z>1){
              float cells=.5*float(textureSize(streetGlow,0).z),h=propP.y-sea;
              vec3 cell=vec3(plateUV(propP.xz),.5*clamp(h,.5,cells-.5)/cells);
              vec3 flux=texture(streetGlow,cell).rgb;
              vec3 from=(texture(streetGlow,cell+vec3(0.,0.,.5)).rgb*255.-128.)/127.;
              vec3 way=inverseTransformDirection(normal,viewMatrix);
              totalEmissiveRadiance+=matter*(flux*.75+dot(flux,vec3(.12,.17,.07)))
                *(.3+.7*max(0.,dot(way,from)))*(.5+.9*sqrt(max(flux.r,max(flux.g,flux.b))))
                *rooms*paperLit*(1.-smoothstep(.05,.84,naturalLight))*(1.-smoothstep(cells-1.5,cells,h));
            }
            // The glass and the paper of a lamp, lit from inside.
            ${lamps ? "" : "//"}totalEmissiveRadiance+=(${lamps})*diffuseColor.rgb*vec3(${glow})*smoothstep(.965,.99,fine.b)*min(paperLit,1.)*rooms*(1.-smoothstep(.05,.84,naturalLight))*1.5;
            ${
              cloth
                ? `vec2 weave=step(vec2(${cloth.slice(0, 2)}),vMapUv)*step(vMapUv,vec2(${cloth.slice(2)}));
            totalEmissiveRadiance+=weave.x*weave.y*step(1.025*vColor.r,vColor.b)*diffuseColor.rgb*vec3(1.5,.78,.3)*rooms*(1.-smoothstep(.05,.84,naturalLight));`
                : ""
            }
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
    return { m, depth, relief, room };
  }

  // Panes: what is behind them stays visible, what is in front lies on top of it,
  // more of it the more aslant one looks. Every drop is a small lens that holds
  // the street upside down.
  function panes(room) {
    const m = new T.MeshStandardMaterial({
      color: 0x000000,
      roughness: 0.05,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
    });
    m.customProgramCacheKey = () => "props-glass";
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, room, { rain: un.rain });
      s.vertexShader =
        "varying vec3 propP;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\npropP=(instanceMatrix*vec4(position,1.)).xyz;",
        );
      s.fragmentShader =
        "varying vec3 propP; uniform float rain;\n" +
        beadGLSL +
        s.fragmentShader
          .replace("#include <envmap_physical_pars_fragment>", mirrorGLSL)
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
          vec3 along,across,upright=inverseTransformDirection(normal,viewMatrix);
          vec3 bead=beads(propP,upright,.8*rain,along,across);
          normal=normalize(normal+(viewMatrix*vec4(along*bead.x+across*bead.y,0.)).xyz*bead.z*.5);`,
          )
          .replace(
            "#include <opaque_fragment>",
            `float facing=abs(dot(normal,normalize(vViewPosition)));
          // Both faces of the pane send light back.
          float back=min(1.,2.*(.04+.96*pow(1.-facing,5.)));
          vec3 through=inverseTransformDirection(-normalize(vViewPosition),viewMatrix);
          vec3 lens=roomLight(normalize(through-1.5*(along*bead.x+across*bead.y)),.12);
          gl_FragColor=vec4(totalSpecular*1.8+lens*bead.z*.62,clamp(.16+.84*back+.5*bead.z,0.,1.));`,
          );
    };
    dress(m);
    return m;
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
      if (f.winds)
        // One value for the whole shape, whatever the number of copies.
        g.setAttribute(
          "winds",
          new T.InstancedBufferAttribute(
            new Float32Array(f.winds[k] ?? 3),
            3,
            false,
            1e6,
          ),
        );
      g.setIndex(new T.BufferAttribute(a.index, 1));
      forms[k] = g;
    }
    return { ...look, forms, panes: f.glass ? panes(look.room) : null };
  }

  function draw() {
    for (const m of meshes) {
      scene.remove(m);
      m.dispose();
    }
    meshes = [];
    pairs = [];
    tired = [];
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
      const glass = name === files[set].glass,
        mesh = new T.InstancedMesh(
          kit.forms[name],
          glass ? kit.panes : kit.m,
          rows.length,
        );
      // One street for the whole set: the one where its first thing stands.
      const first = sets[set][0];
      if (kit.room && (name === first || !by.has(kindOf.get(first)))) {
        const [, x, y, z] = current.subarray(rows[0], rows[0] + 4),
          room = roomAt(x, y, z, houses);
        kit.where = room;
        kit.room.mirrorAt.value.copy(room.at);
        kit.room.mirrorLow.value.copy(room.low);
        kit.room.mirrorHigh.value.copy(room.high);
      }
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
        mesh.castShadow = mesh.receiveShadow = !glass;
        mesh.userData.set = set;
        mesh.raycast = () => {};
        // Wet asphalt mirrors what shines.
        if (files[set].lamps) mesh.layers.enable(3);
        scene.add(mesh);
        meshes.push(mesh);
      };
      show(mesh);
      if (name === STUTTERS)
        for (let i = 0; i < rows.length; i++)
          tired.push({
            mesh,
            i,
            seed: 1 + i,
            level: 1,
            hue: mesh.instanceColor.array.slice(3 * i, 3 * i + 3),
            at: new T.Vector3().setFromMatrixPosition(
              o.matrix.fromArray(mesh.instanceMatrix.array, 16 * i),
            ),
          });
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
        reach: files[set].near ?? nearOf(name),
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
        // A large picture takes some hundredths of a second to go up. Done here,
        // and not when its first thing comes into view in the middle of a turn.
        prepare?.(
          [kit.m.map, kit.relief.value],
          meshes.filter((m) => m.userData.set === name),
        );
        repaint?.();
        return kit;
      }),
    };
    return known[name].asked;
  }

  // True when a sign near the camera has changed and the scene must be painted
  // again: a few frames, a few times a minute.
  function stutter(time, camera) {
    let changed = false;
    for (const s of tired) {
      const level =
        s.at.distanceTo(camera.position) < 40 ? tube(time, s.seed) : 1;
      if (level === s.level) continue;
      s.level = level;
      for (let k = 0; k < 3; k++)
        s.mesh.instanceColor.array[3 * s.i + k] = s.hue[k] * level;
      s.mesh.instanceColor.needsUpdate = changed = true;
    }
    return changed;
  }

  // Photographs the street for what shines, when its light has changed and has
  // then been still for a moment. True when the scene must be painted again.
  let asked = "",
    since = 0;
  function mirror(r, light, now) {
    const shiny = Object.entries(known).filter(
      ([set, k]) =>
        k.ready?.where && meshes.some((m) => m.userData.set === set),
    );
    if (!shiny.length) return false;
    const wanted = light + shiny.map(([set]) => set);
    if (wanted !== asked) {
      asked = wanted;
      since = now;
    }
    if (now - since < 350) return false;
    let changed = false;
    for (const [set, { ready }] of shiny) {
      const key = light + ready.where.at.toArray();
      if (ready.shot === key) continue;
      ready.shot = key;
      const old = ready.picture;
      ready.picture = photograph(
        r,
        scene,
        ready.where,
        meshes.filter((m) => m.userData.set === set),
      );
      for (const m of [ready.m, ready.panes]) {
        if (!m) continue;
        if (!m.envMap) m.needsUpdate = true;
        m.envMap = ready.picture.texture;
        m.envMapIntensity = 2.1;
      }
      ready.room.mirrorReady.value = 1;
      old?.dispose();
      changed = true;
    }
    return changed;
  }

  return {
    matter: material,
    select,
    kit: ask,
    stutter,
    mirror,
    set(list, homes = []) {
      current = list ?? null;
      houses = homes;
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
