// A rock face photographed on a real cliff: its colour, its relief and its own
// crevices (land/scans.mjs). What a scan cannot know is added here: soil and moss
// where they can stay, lichen in the sun, the dark band the sea keeps wet.
import * as T from "three";
import graniteColour from "../land/scans/granite-colour.webp";
import graniteDetail from "../land/scans/granite-detail.webp";
import basaltColour from "../land/scans/basalt-colour.webp";
import basaltDetail from "../land/scans/basalt-detail.webp";
import macignoColour from "../land/scans/macigno-colour.webp";
import macignoDetail from "../land/scans/macigno-detail.webp";
import { tactile, rockStage } from "./material.js";
import { winter, seasons } from "../weather/winter";
import { skin } from "./surfaces.js";

// The photographs of each rock, and how its scans reach the colour of the site.
const rocks = {
  // From the brown of Namaqualand to a grey granite with rose and ochre in it.
  granite: {
    pictures: [graniteColour, graniteDetail],
    faces: 2,
    tone: "mix(vec3(grey)*vec3(.99,1.,1.02),stone,.38)*2.05",
  },
  // Lava: dark, with the rose of old iron where it is dry.
  basalt: {
    pictures: [basaltColour, basaltDetail],
    faces: 2,
    tone: "mix(vec3(grey)*vec3(1.07,.97,.93),stone,.25)*1.25",
  },
  // Sandstone: grey where rain runs, ochre where the sun has baked it.
  macigno: {
    pictures: [macignoColour, macignoDetail],
    faces: 3,
    // Darker towards the sea, where salt and lichen have blackened it.
    tone: "mix(mix(vec3(grey)*vec3(.97,1.,1.03),stone,.35),stone*vec3(1.2,1.03,.72),smoothstep(.4,.64,broad.b+.22*(wide.b-.5)+.16*(grey/.19-1.)+.3*(.72-cavity)))*mix(.62,1.28,smoothstep(.5,6.,rise+4.*(wide.g-.5)))",
    // Read in two directions, see land/strata.mjs.
    beds: true,
  },
};
function sheet(data, side, faces, beds) {
  const t = new T.DataArrayTexture(data, side, side, 2 * faces);
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 8;
  if (beds) {
    t.wrapS = T.RepeatWrapping;
    t.wrapT = T.MirroredRepeatWrapping;
  }
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
async function pixels(url, side, faces) {
  const im = new Image();
  im.src = url;
  await im.decode();
  const c = document.createElement("canvas");
  c.width = side;
  c.height = side * faces;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  g.drawImage(im, 0, 0, c.width, c.height);
  return g.getImageData(0, 0, c.width, c.height).data;
}

export function scannedRock(u, arrived, name = "granite") {
  const {
    pictures: [colourURL, detailURL],
    faces,
    tone,
    beds,
  } = rocks[name];
  // Grey stone, flat and open, until the photographs are here.
  const even = new Uint8Array(4 * 2 * faces).fill(128);
  for (let i = 4 * faces + 2; i < even.length; i += 4) even[i] = 255;
  const scan = { value: sheet(even, 1, faces) };
  const side = matchMedia("(pointer: coarse)").matches ? 1024 : 2048;
  Promise.all([pixels(colourURL, side, faces), pixels(detailURL, side, faces)])
    .then(([colour, detail]) => {
      const all = new Uint8Array(colour.length + detail.length);
      all.set(colour);
      all.set(detail, colour.length);
      scan.value.dispose();
      scan.value = sheet(all, side, faces, beds);
      arrived?.();
    })
    .catch((e) => console.warn("Fotografie della roccia non caricate", e));

  const m = new T.MeshStandardMaterial({ roughness: 0.9 });
  m.onBeforeCompile = (s) => {
    seasons(s.uniforms, u);
    for (const k of [
      "sea",
      "noiseMap",
      "rain",
      "grainPower",
      "greenBed",
      "rockForm",
      "spillMap",
    ])
      s.uniforms[k] = u[k];
    s.uniforms.naturalLight = u.lampHour ?? u.day;
    s.uniforms.rooms = u.litRooms;
    s.uniforms.scan = scan;
    s.uniforms.skins = u.skins ?? { value: null };
    s.uniforms.skinned = u.skinned ?? { value: 0 };
    s.vertexShader =
      `attribute vec4 wear; attribute vec2 tone; varying vec4 worn; varying vec2 sheetUV; ${beds ? "" : "flat "}varying float faceKind; varying float faceTone; varying vec3 rockP;\n` +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nworn=wear; sheetUV=uv; faceKind=tone.x; faceTone=tone.y; rockP=position;",
      );
    s.fragmentShader =
      winter +
      tactile +
      skin +
      `uniform sampler2D noiseMap,spillMap; uniform float naturalLight,rooms; uniform highp sampler2DArray scan; uniform float sea,rain,rockForm;
       varying vec4 worn; varying vec2 sheetUV; ${beds ? "" : "flat "}varying float faceKind; varying float faceTone; varying vec3 rockP;
       // The baked relief, in the axes the photograph has on this triangle.
       vec3 scannedNormal(vec3 p,vec3 N,vec2 uv,vec2 lean){
         vec3 a=dFdx(p),b=dFdy(p); vec2 c=dFdx(uv),d=dFdy(uv);
         vec3 r=cross(b,N),t=cross(N,a);
         vec3 e=r*c.x+t*d.x,f=r*c.y+t*d.y;
         float l=max(dot(e,e),dot(f,f));
         if(l<=0.) return N;
         float unit=inversesqrt(l);
         float up=sqrt(max(.05,1.-dot(lean,lean)));
         return normalize(e*unit*lean.x+f*unit*lean.y+N*up);
       }
      ` +
      rockStage(s, u) +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        vec3 faceNormal=inverseTransformDirection(normalize(vNormal),viewMatrix);
        float mist,sky=worn.w;
        float stage=waterline(rockP,mist),rise=rockP.y-stage;
        // The image starts at its top row, the coordinates of a scan at the bottom.
        ${
          beds
            ? `vec2 at=sheetUV,joint=vec2(faceTone,sheetUV.y);
        vec3 stone=texture(scan,vec3(at,mod(floor(at.x),${faces}.))).rgb,detail=texture(scan,vec3(at,mod(floor(at.x),${faces}.)+${faces}.)).rgb;
        vec3 stone2=texture(scan,vec3(joint,mod(floor(joint.x),${faces}.))).rgb,detail2=texture(scan,vec3(joint,mod(floor(joint.x),${faces}.)+${faces}.)).rgb;
        // Where the two meet, what stands higher covers what lies deeper.
        float turned=smoothstep(.34,.66,faceKind+.24*(detail2.z-detail.z)*(1.-abs(2.*faceKind-1.)));
        stone=pow(mix(stone,stone2,turned),vec3(2.2));
        detail=mix(detail,detail2,turned);
        vec2 lean=detail.xy*2.-1.;
        // Every other square of beds is the picture seen in a mirror.
        lean.y*=mod(floor(sheetUV.y),2.)*2.-1.;
        // A scan stops at four millimetres. Rock is made alike at every size, so from
        // near the same walls are read again, five times smaller, along the same beds.
        float fine=1.-smoothstep(.0035,.014,length(fwidth(rockP)));
        vec2 tight=(turned>.5?joint:sheetUV)*5.+vec2(.37,.21);
        vec2 tx=dFdx(sheetUV)*5.,ty=dFdy(sheetUV)*5.;
        if(turned>.5){tx=dFdx(joint)*5.;ty=dFdy(joint)*5.;}
        float leaf=mod(floor(tight.x)+1.,${faces}.);
        vec3 tiny=textureGrad(scan,vec3(tight,leaf),tx,ty).rgb,tinyDetail=textureGrad(scan,vec3(tight,leaf+${faces}.),tx,ty).rgb;
        tiny=pow(tiny,vec3(2.2))/vec3(.235,.2,.15);
        stone*=mix(vec3(1.),clamp(tiny,.35,2.1),.62*fine);
        vec2 tinyLean=tinyDetail.xy*2.-1.;
        tinyLean.y*=mod(floor(tight.y),2.)*2.-1.;
        lean+=.75*fine*tinyLean;
        detail.z*=mix(1.,smoothstep(-.1,.8,tinyDetail.z),.6*fine);`
            : `vec2 at=vec2(sheetUV.x,1.-sheetUV.y);
        vec3 stone=pow(texture(scan,vec3(at,faceKind)).rgb,vec3(2.2));
        vec3 detail=texture(scan,vec3(at,faceKind+${faces}.)).rgb;
        vec2 lean=detail.xy*2.-1.;
        float fine=0.;`
        }
        float cavity=detail.z;
        vec3 w=pow(abs(faceNormal),vec3(4.)); w/=w.x+w.y+w.z;
        #define ROUND(q) (texture2D(noiseMap,(q).zy).rgb*w.x+texture2D(noiseMap,(q).xz).gbr*w.y+texture2D(noiseMap,(q).xy).brg*w.z)
        vec3 wide=ROUND(rockP*.031),hand=ROUND(rockP*.23),grain=ROUND(rockP*2.1),broad=ROUND(rockP*.0062+.31);
        float grey=dot(stone,vec3(.3,.55,.15));
        vec3 rock=${tone};
        rock*=mix(vec3(.97,.99,1.02),vec3(1.09,.99,.9),smoothstep(.34,.68,wide.r));
        rock*=mix(.84,1.1,smoothstep(.32,.66,wide.g))*${beds ? "1." : "(.93+.14*faceTone)"};
        float salt=smoothstep(.56,.7,grain.r),pepper=smoothstep(.6,.74,grain.g);
        rock*=1.+(.16*salt-.26*pepper)*(1.-fine);
        // The scan stops at a centimetre. Nearer, a photograph of stone goes on.
        vec4 close=skinRound(rockP*1.7,faceNormal,6);
        rock*=mix(vec3(1.),close.rgb,.6);
        float level=faceNormal.y+.25*(hand.b-.5);
        // Iron and lichen: thin, in patches, never under the reach of the spray.
        float dry=smoothstep(1.2,3.6,rise+2.*(wide.b-.5));
        float lichen=dry*smoothstep(.5,.78,hand.r+.55*(grain.b-.5)+.3*(ROUND(rockP*.9).r-.5))*smoothstep(.44,.62,${beds ? "broad" : "wide"}.b+.12*level);
        rock=mix(rock,vec3(.44,.25,.07)*(.6+.8*grain.r),${beds ? ".2" : ".42"}*lichen);
        float pale=dry*smoothstep(.52,.8,hand.g+.55*(grain.r-.5)+.3*(ROUND(rockP*.9).g-.5))*(1.-lichen);
        rock=mix(rock,vec3(.44,.45,.4),.26*pale);
        // Soil gathers in what is hollow, level or close to the ground around it.
        float low=(1.-smoothstep(.0,.75,worn.x+.5*(hand.g-.5)))${beds ? "*.35" : ""};
        float hollow=smoothstep(.72,.3,cavity+.35*(grain.b-.5));
        float hold=smoothstep(.34,.82,level);
        float bank=smoothstep(.46,.66,.62*hold+.5*low+.45*hollow*smoothstep(-.1,.5,level)+.55*(hand.b-.5)+.4*(wide.r-.5)-.12-.42*worn.y*smoothstep(.35,.7,cavity))*smoothstep(${beds ? "4.2,7.5" : ".9,2.4"},rise+hand.r);
        vec3 soil=vec3(.12,.072,.04)*(.55+.9*grain.b)+vec3(.05,.035,.02)*salt;
        vec3 moss=mix(vec3(.062,.085,.016),vec3(.14,.15,.03),grain.r)*(.7+.7*hand.g);
        float green=smoothstep(.4,.6,hand.g+.3*(1.-sky)+.25*(wide.g-.5));
        rock=mix(rock,mix(soil,moss,green),.93*bank);
        // A green shadow where water lingers, on faces that see little sky.
        rock=mix(rock,moss*.9,.5*(1.-bank)*smoothstep(.62,.3,sky)*smoothstep(.45,.65,hand.r)*dry);
        // The tide: black below, then a pale crust of barnacles, then dry stone.
        float edge=rise+.5*(hand.r-.5)+.7*(wide.b-.5);
        float black=smoothstep(.75,.1,edge),crust=smoothstep(.45,.75,edge)*smoothstep(1.35,.85,edge)*smoothstep(.45,.6,grain.g+.4*(hand.b-.5));
        rock=mix(rock,rock*vec3(.3,.31,.28),black);
        rock=mix(rock,vec3(.42,.4,.35),.45*crust);
        float wet=clamp(max(max(smoothstep(.55,.05,edge),mist),.7*rain*smoothstep(.0,.5,faceNormal.y+.3)),0.,1.);
        rock*=mix(1.,.62,wet*(1.-black));
        float faceHeight=${beds ? "" : "(.004*salt-.003*pepper)+"}${beds ? ".8*(1.-.75*fine)*(1.-.8*smoothstep(.004,.013,length(fwidth(rockP))))" : ".8"}*close.a+bank*(.01*grain.r+.012*hand.b);
        rock=mix(rock,vec3(.2),step(.5,rockForm));
        lean*=mix(1.,.45,bank);
        float shade=mix(.34,1.,sky)*mix(.35,1.,cavity);
        diffuseColor.rgb=rock*mix(1.,shade,.8);
        if(snow>0.){
          vec2 clump=texture2D(noiseMap,rockP.xz*.016).gb;
          float cap=driftCover(rockP,faceNormal.y,clump.r,clump.g,stage)*(1.-smoothstep(.0,.45,mist));
          diffuseColor.rgb=mix(diffuseColor.rgb,firn(clump.r,clump.g),cap);
          faceHeight*=1.-.82*cap; lean*=1.-.75*cap;
        }`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          normal=scannedNormal(-vViewPosition,normal,${beds ? "turned>.5?joint:sheetUV" : "sheetUV"},lean);
          normal=tactileNormal(-vViewPosition,normal,faceHeight,.7);`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          // Windows light the ledge in front of them, as they do the ground.
          if(naturalLight<.84&&rooms>0.){
            float lux=rooms*(1.-smoothstep(.05,.84,naturalLight))*texture2D(spillMap,plateUV(rockP.xz)).r*smoothstep(.15,.7,faceNormal.y);
            totalEmissiveRadiance+=(diffuseColor.rgb*.76+.01)*vec3(1.,.47,.169)*lux;
          }`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          roughnessFactor=mix(mix(.88,1.,bank),.34,wet);`,
        );
  };
  m.customProgramCacheKey = () => "scanned-rock-" + name;
  return m;
}
