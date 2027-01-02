import { plateGLSL } from "../land/plate.mjs";
import { fallenPetal, petalFilm, petalLitter } from "../water/petal-film.mjs";
import { seaLookups, foamOptics } from "../water/foam-film.mjs";
import { foothold } from "../land/pebble-light.mjs";
import { littoral } from "../land/littoral";
import { fans } from "../streets/fan-paving";
import { skin } from "./surfaces.js";
import { mirrored } from "./backdrop.js";
import { microRelief } from "../land/striation";
import { winter, seasons } from "../weather/winter";
import { trace } from "../water/trace";
import { surfaceDrift } from "../water/eddy.mjs";
import { swash, airInRain } from "../water/swash";
import { coverageGLSL } from "./canopyLight";
import { waterIndex } from "../water/refraction.mjs";
import { span, planes, limit } from "./lightfield.mjs";
import { reflectionLaw, projectedMirror } from "../water/reflection.mjs";
import { matrixField } from "../land/substrate";
import { wake } from "../boat/wake";
import * as T from "three";
const noise = `
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`;
// Height is in metres. Convert its two screen derivatives into a surface
// gradient in the tangent plane without constructing UVs for alluvial meshes.
// Saturate the slope smoothly at silhouettes and suppress subpixel relief.
export const tactile = `
uniform float grainPower, greenBed;
vec3 tactileNormal(vec3 p, vec3 N, float height, float limit) {
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec3 r=cross(dy,N),t=cross(N,dx);
  float unit=dot(dx,r);
  vec3 g=(r*dFdx(height)+t*dFdy(height))*sign(unit)/max(1.e-7,abs(unit));
  float atten=grainPower*(1.-smoothstep(.085,.29,max(length(dx),length(dy))));
  return normalize(N-atten*g*inversesqrt(1.+dot(g,g)/(limit*limit)));
}
`;
// Weathering shares the bedding orientation of the rock, while capillary
// staining follows the horizontal shore. Filter seams smaller than a pixel.
const rockEdge = `
void rockEdge(inout vec3 stone, inout float height, vec3 local,
              float wetY, vec3 matrix, vec3 grains, vec2 continuity) {
   vec2 cuts=vec2(dot(local,vec3(.69,.045,.36)),dot(local,vec3(-.57,.58,.67)));
   cuts+=vec2(.042,-.16)+.051*(matrix.xy-.5)+.011*(grains.xy-.5);
   vec2 pix=max(vec2(.0001),fwidth(cuts));
   vec2 crevice=.013/(.013+.36*pix)*(1.-smoothstep(vec2(.0),.014+.46*pix,abs(cuts)));
   crevice*=continuity;
   float split=min(1.,crevice.x+.84*crevice.y*smoothstep(-.2,.11,local.x));
   float seam=smoothstep(.70,.93,matrix.r+.33*(grains.r-.5));
   float crust=smoothstep(.6,.81,grains.g+.56*(matrix.g-.53));
   float stain=wetY+.32*(matrix.z-.5)+.12*(grains.b-.5);
   float band=greenBed*(1.-smoothstep(.067,.37,stain))*smoothstep(-.42,-.19,wetY);
   float moss=band*smoothstep(.23,.66,matrix.b+.46*(grains.g-.5));
   float salt=greenBed*max(.0,1.-abs(wetY-.24)*2.1)*crust;
   stone*=mix(vec3(.71,.81,.93),vec3(1.02,.92,.78),matrix.b);
   stone+=vec3(.14,.11,.08)*seam+vec3(.17,.138,.074)*salt;
   stone=mix(stone,vec3(.092,.127,.013)*(.24+.78*grains.g+.65*crust),moss);
   stone*=(1.-.81*split)*(1.-.77*band*(1.-.73*moss));
   height+=.011*seam-.034*split+.018*moss+.012*salt;
}
`;
// Tumbled river stones, shaded in world coordinates to vary repeated meshes.
// Stones can span the last wet cell. Sample at the physical surface, not
// at the object origin or the apparent position shifted by refraction.
export function rockStage(shader, u) {
  shader.uniforms.cascades = u.cascades;
  shader.uniforms.hasCascade = u.hasCascade;
  return `${plateGLSL}
    uniform sampler2D cascades;
    uniform float hasCascade;
    // The stone is fixed. Wetness and snow follow the live surface
    // and the aerated plume, including the space below the sill.
    float waterline(vec3 p, out float mist) {
      vec4 stream=hasCascade>.5?texture2D(cascades,nodeUV(p.xz)):vec4(0.);
      float stage=sea+stream.r;
      mist=smoothstep(.04,.44,stream.a)*(1.-smoothstep(.42,2.7,p.y-stage));
      return stage;
    }
  `;
}

// Wet mineral faces darken near the waterline and reflect more of the sky.
export function cobbles(u) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.86 });
  mat.onBeforeCompile = (s) => {
    seasons(s.uniforms, u);
    s.uniforms.slopes = u.slopes;
    s.uniforms.greenBed = u.greenBed;
    s.uniforms.sea = u.sea;
    s.uniforms.tropicalSand = u.biome;
    s.uniforms.beach = u.beach;
    s.uniforms.mineralField = u.mineralField;
    s.uniforms.noiseMap = u.noiseMap;
    s.uniforms.skins = u.skins ?? { value: null };
    s.uniforms.skinned = u.skinned ?? { value: 0 };
    s.uniforms.grainPower = u.grainPower;
    s.vertexShader =
      "attribute float cushion; varying float isMoss; varying vec3 stoneP;varying vec3 stoneLocal;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      stoneP=(instanceMatrix*vec4(position,1.)).xyz;stoneLocal=position; isMoss=cushion;`,
      );
    s.fragmentShader =
      winter +
      tactile +
      skin +
      microRelief +
      "varying float isMoss; uniform highp sampler3D mineralField; uniform float sea,tropicalSand,beach;uniform sampler2D noiseMap;varying vec3 stoneP;varying vec3 stoneLocal;\n" +
      rockStage(s, u) +
      rockEdge +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
      vec3 baseHue=diffuseColor.rgb;
      vec2 p=stoneP.xz+stoneP.y*vec2(.78,-.45);
      vec2 q=stoneP.yz+stoneP.x*vec2(.94,.31);
      vec3 dust=mix(texture2D(noiseMap,p*(47./256.)).rgb,texture2D(noiseMap,q*(36./256.)).rgb,.52);
      vec3 strata=mix(texture2D(noiseMap,p*(6.1/256.)).rgb,texture2D(noiseMap,q*(5.6/256.)).rgb,.43);
      vec4 fleck=texture(mineralField,stoneP*.79+strata*.039);
      float veinlets=(1.-smoothstep(.0,.11,fleck.g))*smoothstep(.43,.88,strata.g);
      float lichen=smoothstep(.55,.74,strata.b+.51*(fleck.b-.5))*smoothstep(-.05,.34,stoneLocal.y);
      float mist;
      float stage=waterline(stoneP,mist);
      float wet=max(mist,1.-smoothstep(-.05,.31,stoneP.y-stage+.11*(strata.r-.5)));
      float quartz=smoothstep(.72,.93,strata.g*.74+dust.b*.26);
      vec3 mineralUV=stoneP*vec3(1.7,2.4,.91);
      float vein=abs(sin(dot(mineralUV,vec3(3.21,4.78,-1.45))+.51*strata.r+.18*dust.g));
      float calcite=smoothstep(.55,.88,strata.g)*(1.-smoothstep(.03,.24,vein));
      float topFace=inverseTransformDirection(normalize(vNormal),viewMatrix).y;
      diffuseColor.rgb*= (.51+.52*strata.b+.40*dust.g+.47*quartz)*(1.-.49*wet);
      diffuseColor.rgb+=calcite*vec3(.11,.091,.074)+vec3(.032,.026,.021)*veinlets;
      diffuseColor.rgb*=mix(vec3(.81+.33*fleck.b),vec3(.71,.81,.53),lichen*(1.-wet)*.61);
      if(greenBed>.0) {
        float rise=stoneP.y-stage;
        float belt=smoothstep(-2.2,-.63,rise)*(1.-smoothstep(-.06,.23,rise+.08*dust.g));
        float tuft=smoothstep(.35,.68,.44*strata.b+.31*fleck.b+.25*dust.g);
        float hold=clamp(.17+.86*topFace,.0,1.)*.48+.52;
        float spray=min(1.,greenBed*belt*hold*(.41+1.23*tuft)*(season==1.?1.18:1.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.113,.143,.046)*(.43+.69*strata.r+.42*dust.g),spray);
      }
      float film=.0;
      if(greenBed>.0)rockEdge(diffuseColor.rgb,film,stoneLocal,stoneP.y-stage,strata,dust,vec2(1.));
      if(snow>0.) {
        float cap=driftCover(stoneP,topFace,dust.r,strata.b,stage)*(1.-smoothstep(.0,.45,mist));
        diffuseColor.rgb=mix(diffuseColor.rgb,firn(dust.b,strata.g),cap);
      }
      diffuseColor.rgb*=(.73+.27*smoothstep(-.64,.75,topFace))*(.48+.52*smoothstep(-.28,.19,stoneLocal.y));
      float pit=smoothstep(.57,.84,dust.g+.43*(strata.r-.5)-.28*(fleck.g-.5));
      float tooth=smoothstep(.49,.75,dust.r+.29*(dust.b-.5))*smoothstep(.42,.63,strata.g);
      diffuseColor.rgb*=max(.29,.83+.27*dust.b+.23*strata.r-.4*pit);
      diffuseColor.rgb+=vec3(.057,.045,.028)*tooth;
      vec4 split=skinRound(stoneP,inverseTransformDirection(normalize(vNormal),viewMatrix),6);
      diffuseColor.rgb*=mix(vec3(1.),split.rgb,.85);
      float quartzHeight=1.6*split.a+film+.019*strata.b+.0024*dust.g+.0038*calcite+.0022*fleck.y-.0022*veinlets-.008*pit;
      if(tropicalSand<1.5){
        vec4 coralDust=texture(slopes,stoneP*1.48+fleck.xyz*.031);
        vec4 porous=texture(slopes,stoneP*.67+dust.xyz*.016);
        float pitMask=smoothstep(.64,.86,porous.a*.94+coralDust.a*.32);
        diffuseColor.rgb*=max(.15,1.+.88*(coralDust.g-.5)+.85*(porous.a-.5)-.92*pitMask);
        quartzHeight+=.009*porous.b+.005*coralDust.r-.008*pitMask;
      }
      // In calcarenite the pores are millimetres across. At ordinary
      // viewing distances they merge into the patina of the same pebble.
      vec3 ddxStone=dFdx(stoneP),ddyStone=dFdy(stoneP);
      float metre=max(length(ddxStone),length(ddyStone));
      float polish=beach*grainPower*(1.-smoothstep(.004,.023,metre));
      if(polish>0.){
        vec4 grit=textureGrad(slopes,stoneP*5.7,ddxStone*5.7,ddyStone*5.7);
        vec4 sand=textureGrad(slopes,stoneP*13.9,ddxStone*13.9,ddyStone*13.9);
        vec4 feldspar=textureGrad(mineralField,stoneP*4.6,ddxStone*4.6,ddyStone*4.6);
        float pore=smoothstep(.67,.84,grit.a+.56*(feldspar.b-.5)+.19*(dust.r-.5));
        float shell=smoothstep(.69,.86,sand.a+.31*(dust.b-.5)+.23*(feldspar.a-.5));
        // A fracture filled with calcite crosses a few of the clasts.
        // Object coordinates keep one seam on the same stone during orbit.
        float fold=stoneLocal.z+.43*stoneLocal.x-.31*stoneLocal.y;
        float offset=1.46*(strata.r-.5)+.54*(strata.g-.5);
        float stripe=abs(fold+offset+.095*(dust.b-.5)+.053*(grit.a-.5));
        float seam=(1.-smoothstep(.004,.026+metre*1.14,stripe))*smoothstep(.37,.71,fleck.a);
        float base=1.-smoothstep(.0,.21,stoneLocal.y+.031*(grit.a-.5));
        vec3 hue=diffuseColor.rgb;
        float contrast=clamp(.98+.71*(grit.a-.5)+1.16*(sand.a-.5)-.21*pore,.19,1.66);
        // The big inclusions soften under abrasion.
        vec3 patina=baseHue*(.73+.27*smoothstep(-.64,.75,topFace))*(.48+.52*smoothstep(-.28,.19,stoneLocal.y))*(1.-.49*wet);
        vec3 crystal=mix(hue,patina,.41)*contrast+vec3(.28,.25,.21)*shell+vec3(.165,.148,.118)*seam;
        diffuseColor.rgb=mix(hue,crystal*(1.-.29*base)*(1.+.28*wet),polish);
        quartzHeight=mix(quartzHeight,.36*quartzHeight+.0017*grit.b+.0008*sand.g+.00085*shell-.0012*pore+.00048*seam,polish);
      }
      if(isMoss>.5){
        vec3 granite=diffuseColor.rgb;
        float bed=quartzHeight;
        // A coat of fine stems turns into a mineral patina in projection.
        float px=max(length(dFdx(stoneLocal)),length(dFdy(stoneLocal)));
        float detail=1.-smoothstep(.005,.017,px);
        vec4 mat=texture(slopes,stoneP*vec3(.73,.65,.82));
        vec4 crop=texture(slopes,stoneP*vec3(3.21,1.15,3.54)+.026*(mat.rgb-.5));
        vec3 green=.5*texture2D(noiseMap,stoneP.xz*1.21+stoneP.y*vec2(.31,-.42)+.012*mat.gb).gbr
                    +.5*texture2D(noiseMap,stoneP.yz*1.46+stoneP.x*vec2(-.73,.27)+.013*crop.gb).rgb;
        float fibres=smoothstep(.33,.68,.58*green.g+.41*crop.a+.1*(mat.a-.5));
        float crown=smoothstep(-.29,.40,stoneLocal.y+.45*(mat.a-.5)+.19*(crop.b-.5));
        float bud=smoothstep(.503,.774,.65*green.b+.35*crop.g);
        float value=max(.17,.61+1.12*green.r+1.79*(crop.a-.51)+1.76*(mat.a-.55)+.32*bud);
        vec3 growth=mix(baseHue*vec3(.36,.29,.19),baseHue*vec3(.92,1.04,.55),
          clamp(.27+.66*crown+.37*fibres,0.,1.));
        diffuseColor.rgb=(growth*value+vec3(.14,.155,.035)*bud*crown)*(.46+.62*crown)*(1.-.41*wet);
        quartzHeight=.016*mat.a+.011*crop.b+.006*fibres;
        if(snow>0.) {
          float cover=driftCover(stoneP,topFace,dust.r,strata.b,stage)*(1.-smoothstep(.0,.45,mist));
          diffuseColor.rgb=mix(diffuseColor.rgb,firn(dust.b,strata.g),cover);
          quartzHeight*=1.-.83*cover;
        }
        diffuseColor.rgb=mix(granite,diffuseColor.rgb,detail);
        quartzHeight=mix(bed,quartzHeight,detail);
      }
    `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          normal=tactileNormal(-vViewPosition,normal,quartzHeight,.39);
          normal=mineralNormal(stoneP,normal,1.43-.41*wet);
    `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.36+.17*dust.r,wet);
      roughnessFactor=mix(roughnessFactor,.48+.16*dust.r-.21*wet,polish);
      roughnessFactor=mix(roughnessFactor,.58,1.-smoothstep(-.32,-.05,stoneP.y-sea));`,
        );
  };
  return mat;
}
// The same metre-scale bedding and weathering cross the edge between the
// displacement mesh and the blocks. Do not outline every Voronoi cell.
const lithic = `
vec3 rockSurface(vec3 P, vec3 N, vec3 tint, float stage, out float relief, out float wetness) {
  vec3 v=mineralCoord(P);
  vec2 U=v.xz+v.y*vec2(.31,-.42);
  vec2 V=vec2(v.z+.47*v.x,v.y+.2*v.x);
  vec3 base=texture2D(noiseMap,(U*.86+.5)/256.).bgr;
  vec3 eroded=texture2D(noiseMap,V*vec2(1.71,.69)/256.).rgb;
  vec3 mid=.51*texture2D(noiseMap,U*vec2(6.6,4.2)/256.).rgb+
           .49*texture2D(noiseMap,V*vec2(4.1,7.2)/256.).brg;
  vec3 granules=.45*texture2D(noiseMap,(U+.16*V)*.185).rgb+
                .55*texture2D(noiseMap,(V-.21*U)*.15).rgb;
  vec4 veins=texture(mineralField,v*vec3(.058,.115,.064)+.026*(base-.5)+.011*(mid-.5));
  float exposed=smoothstep(.33,.75,eroded.b*.48+base.r*.52+.32*(mid.g-.5));
  // Interrupted fissures. Filter the narrowest lines by projected footprint
  // so distant faces do not flash as a dot in a moving shot.
  float a1=.138*v.x+.314*v.z-.047*v.y+.17*(eroded.b-.5)+.028*(mid.r-.5);
  float a2=v.y*.29+.08*v.z-.112*v.x+.133*(base.b-.5)+.023*(mid.b-.5);
  vec2 thickness=vec2(.017,.013);
  vec2 pixel=max(vec2(.001),fwidth(vec2(a1,a2)));
  vec2 dist=abs(fract(vec2(a1,a2))-.5);
  vec2 crack=thickness/(thickness+.57*pixel)*(1.-smoothstep(vec2(.0),thickness+.53*pixel,dist));
  float slit=crack.x*smoothstep(.35,.76,.51*base.g+.27*mid.r+.26*eroded.g)
            +crack.y*smoothstep(.4,.8,.39*eroded.g+.18*granules.r+.43*base.r);
  float fissure=min(1.,.51*(1.-smoothstep(.014,.157,veins.g))*exposed+.9*slit);
  float mineralFlow=texture2D(noiseMap,vec2(v.x*.86+v.z*.61+.2*base.r,v.y+.13*base.b)*vec2(.019,.0093)).r;
  float axial=dot(v,vec3(-.292,.79,.146))+.22*(base.b-.5)+.092*(mid.r-.5);
  float calcite=(1.-smoothstep(.004,.086,abs(fract(axial*.72)-.5)))*
                smoothstep(.47,.67,mid.g*.36+eroded.r*.38+base.g*.26);
  float shine=smoothstep(.66,.88,.64*granules.b+.36*mid.g);
  float oxide=smoothstep(.37,.79,eroded.r*.47+base.b*.35+mid.g*.18);
  float wet=1.-smoothstep(.04,.65,P.y-stage+.46*(base.r-.55)+.13*(mid.b-.5));
  wetness=max(wet,.88*rain);
  vec3 C=tint*mix(vec3(.86,.95,1.05),vec3(1.18,.95,.75),oxide);
  C*=.51+.23*veins.b+.34*mid.g+.21*base.g+.27*granules.r+.24*eroded.g;
  C+=vec3(.135,.119,.086)*(calcite+.64*shine);
  float moss=smoothstep(.56,.74,.51*base.r+.21*mid.r+.28*eroded.g+.24*(granules.g-.5))*
              smoothstep(-.17,.57,N.y)*smoothstep(.16,1.55,P.y);
  C=mix(C,vec3(.125,.153,.033)*(.53+.96*granules.g),.84*moss);
  C*=(1.-.64*fissure)*(.71+.34*smoothstep(-.35,.76,N.y))*(.62+.49*mineralFlow+.18*base.b);
  // Intertidal lichens and a dark band of saturated rock.
  float belt=1.-smoothstep(.04,.42,abs(P.y-.24+.26*(base.g-.5)+.17*mid.r));
  C*=(1.-.51*wet-.19*rain*(1.-wet))*(1.-.28*belt);
  relief=.095*base.b+.050*eroded.g+.046*mid.b+.018*granules.r+.033*mineralFlow+
         .011*calcite+.046*veins.a-.059*fissure+.023*moss;
  return C;
}
`;
export function blockMaterial(u) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.84 });
  mat.onBeforeCompile = (s) => {
    seasons(s.uniforms, u);
    s.uniforms.slopes = u.slopes;
    s.uniforms.greenBed = u.greenBed;
    for (const k of [
      "sea",
      "mineralField",
      "seed",
      "noiseMap",
      "rain",
      "grainPower",
    ])
      s.uniforms[k] = u[k];
    s.uniforms.skins = u.skins ?? { value: null };
    s.uniforms.skinned = u.skinned ?? { value: 0 };
    s.vertexShader =
      "varying vec3 blockP; varying vec3 localP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      blockP=(instanceMatrix*vec4(position,1.)).xyz;
      // Fractures tilt within each block. Keep their origin fixed in the
      // stone when the camera or the water moves, and y for the foot shadow.
      vec3 drift=fract(instanceMatrix[3].zxy*vec3(.437,.618,.713))-.5;
      localP=position;
      localP.xz+=drift.xy*.136+position.y*drift.zx*.395;`,
      );
    s.fragmentShader =
      winter +
      tactile +
      skin +
      microRelief +
      matrixField +
      "uniform sampler2D noiseMap; uniform float sea,rain; varying vec3 blockP; varying vec3 localP;\n" +
      rockStage(s, u) +
      rockEdge +
      lithic +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        float faceHeight, faceWet;
        vec3 faceNormal=inverseTransformDirection(normalize(vNormal),viewMatrix);
        float mist;
        float stage=waterline(blockP,mist);
        diffuseColor.rgb=rockSurface(blockP,faceNormal,diffuseColor.rgb,stage,faceHeight,faceWet);
        // The large joint planes are much too far apart for a one-metre
        // boulder. Reopen a few thin, chipped seams at the scale of a hand.
        vec3 stoneGrid=mineralCoord(blockP);
        // Bedding belongs to the whole outcrop. The individual grains
        // inside it have no preferred direction. Blend their projections
        // on the unperturbed face so even a grazing view keeps sharp grains.
        const mat3 fabric=mat3(.36,.8,-.48,-.48,.6,.64,.8,.0,.6);
        vec4 lobe=texture(slopes,blockP*.35);
        vec4 layer=texture(slopes,(fabric*blockP)*vec3(.15,.83,.21)+.026*(lobe.abr-.5));
        vec3 w=faceNormal*faceNormal;
        w*=w;
        w/=dot(w,vec3(1.));
        mat2 diag=mat2(.8,-.6,.6,.8);
        vec3 p=blockP*.55+.006*(layer.rgb-.5);
        vec3 grit=texture2D(noiseMap,diag*p.yz).rgb*w.x+
                  texture2D(noiseMap,diag*p.zx).gbr*w.y+
                  texture2D(noiseMap,diag*p.xy).brg*w.z;
        vec3 crystal=texture2D(noiseMap,diag*p.zy*2.35).rgb*w.x+
                     texture2D(noiseMap,diag*p.xz*2.35).gbr*w.y+
                     texture2D(noiseMap,diag*p.yx*2.35).brg*w.z;
        vec4 quartz=texture(mineralField,stoneGrid*.31+.008*(grit-.5));
        float coarse=.53*quartz.b+.33*quartz.a+.14*grit.b;
        float chink=(1.-smoothstep(.014,.177,quartz.g))*smoothstep(.32,.68,.67*coarse+.33*grit.r);
        float blemish=smoothstep(.68,.86,.46*quartz.b+.57*grit.g);
        float dull=smoothstep(.43,.88,.57*grit.b+.43*grit.r);
        vec3 coat=vec3(.098,.076,.049)*(blemish+.33*dull);
        diffuseColor.rgb*=max(.14,.46+.38*grit.r+.52*coarse+.19*grit.g-.63*chink);
        diffuseColor.rgb+=coat*(1.-.52*faceWet);
        float rust=smoothstep(.52,.72,.68*layer.a+.32*quartz.b);
        vec3 band=mix(vec3(.932,.98,1.065),vec3(1.155,.96,.80),rust);
        float mica=smoothstep(.545,.755,.49*crystal.x+.33*grit.g+.18*layer.r);
        float glint=smoothstep(.59,.87,.61*crystal.z+.39*grit.r);
        diffuseColor.rgb*=band*max(.15,.908+.55*(grit.b-.42)+1.03*(crystal.r-.46)-.72*mica+1.71*(layer.a-.5)+.44*(lobe.g-.5));
        diffuseColor.rgb+=glint*vec3(.354,.345,.317)*(1.-.75*chink)*(1.-.59*faceWet);
        vec4 split=skinRound(blockP,faceNormal,6);
        diffuseColor.rgb*=split.rgb;
        faceHeight+=1.5*split.a+.027*(coarse-.5)-.028*chink+.008*blemish+.005*grit.b+.003*crystal.g+.024*layer.a;
        if(greenBed>0.){
          float rise=blockP.y-stage;
          vec3 sprig=clamp(.5+1.54*(lobe.agb-.5)+.55*(layer.gbr-.5),0.,1.);
          float stain=smoothstep(-1.6,-.52,rise)*(1.-smoothstep(.09,.47,rise+.33*(sprig.g-.5)+.22*(grit.b-.5)));
          float shade=clamp(.52+.28*faceNormal.y+.45*sprig.r,.0,1.);
          float mats=smoothstep(.29,.63,sprig.r+.37*(grit.g-.5)+.29*chink);
          vec3 moss=vec3(.084,.102,.016)*(.38+.81*sprig.b+.33*grit.r)*(1.-.56*chink);
          diffuseColor.rgb=mix(diffuseColor.rgb,moss,stain*greenBed*shade*(.31+.69*mats));
          diffuseColor.rgb*=.57+.43*smoothstep(-.04,.39,rise+.21*(sprig.g-.5));
          faceHeight+=.031*stain*mats;
          // Taper both fissures where the layer becomes continuous.
          vec2 opening=.24+.76*smoothstep(vec2(.34),vec2(.57),
                              .42*quartz.ab+.58*lobe.ar);
          rockEdge(diffuseColor.rgb,faceHeight,localP,rise,sprig,grit,opening);
        }
        diffuseColor.rgb*=1.-mist*.60;
        faceWet=max(faceWet,mist);
        if(snow>0.) {
          vec2 clump=texture2D(noiseMap,blockP.xz*.016).gb;
          float cap=driftCover(blockP, faceNormal.y,clump.r,clump.g,stage)*(1.-smoothstep(.0,.45,mist));
          diffuseColor.rgb=mix(diffuseColor.rgb,firn(clump.r,clump.g),cap);
          faceHeight*=1.-.82*cap;
        }
        diffuseColor.rgb*=.39+.71*smoothstep(-.51,.21,localP.y);`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          normal=tactileNormal(-vViewPosition,normal,faceHeight*.68,.56);
          normal=mineralNormal(blockP,normal,1.47-.23*faceWet);`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor, .375+.17*(1.-smoothstep(-.5,.04,blockP.y-sea)),faceWet);`,
        );
  };
  return mat;
}
export function stone(u) {
  const m = new T.MeshStandardMaterial({ roughness: 0.89, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    seasons(s.uniforms, u);
    s.uniforms.slopes = u.slopes;
    s.uniforms.greenBed = u.greenBed;
    s.uniforms.mineralField = u.mineralField;
    s.uniforms.seed = u.seed;
    s.uniforms.sea = u.sea;
    s.uniforms.biome = u.biome;
    s.uniforms.noiseMap = u.noiseMap;
    s.uniforms.skins = u.skins ?? { value: null };
    s.uniforms.skinned = u.skinned ?? { value: 0 };
    s.uniforms.grainPower = u.grainPower;
    s.uniforms.rain = u.rain;
    s.uniforms.footMap = u.footMap;
    s.uniforms.rootMat = u.rootMat;
    s.uniforms.trackMap = u.trackMap;
    s.uniforms.petalFilm = u.petalFilm;
    s.uniforms.hiddenSetts = u.hiddenSetts;
    s.uniforms.showTrack = u.showTrack;
    s.uniforms.spillMap = u.spillMap;
    s.uniforms.naturalLight = u.day;
    s.uniforms.lampHour = u.lampHour ?? u.day;
    s.uniforms.rooms = u.litRooms;
    s.uniforms.gravelMap = u.gravelMap;
    s.uniforms.beach = u.beach;
    s.uniforms.coast = u.coast;
    s.uniforms.den = u.den ?? { value: new T.Vector4() };
    s.uniforms.denSize = u.denSize ?? { value: new T.Vector3() };
    s.uniforms.sandSun = u.sun;
    s.uniforms.clasts = u.clasts;
    s.uniforms.clastSize = u.res;
    s.uniforms.sandWind = u.breeze;
    s.uniforms.sedimentMap = u.sedimentMap;
    s.uniforms.occlude = u.occlude;
    s.uniforms.cascades = u.cascades;
    s.uniforms.hasCascade = u.hasCascade;
    s.vertexShader =
      "uniform vec2 clastSize; varying float clastFocal; uniform sampler2D cascades; uniform float hasCascade; attribute float channelWear;varying float eroded,reachHeight;attribute vec4 pigment; varying vec4 paint;varying vec3 worldP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nclastFocal=clastSize.y*.5*abs(projectionMatrix[1].y);worldP=position;paint=pigment;eroded=channelWear;reachHeight=hasCascade>.5?texture2D(cascades,nodeUV(position.xz)).r:0.;",
      );
    s.fragmentShader =
      winter +
      tactile +
      skin +
      microRelief +
      "uniform float hasCascade;varying float eroded,reachHeight;uniform sampler2D trackMap,footMap,rootMat,gravelMap,spillMap; uniform vec4 den;uniform vec3 denSize;uniform float coast,showTrack,occlude,naturalLight,lampHour,rooms; varying vec4 paint;varying vec3 worldP;uniform float sea,biome,rain;uniform sampler2D noiseMap;\n" +
      fallenPetal +
      petalLitter +
      noise +
      fans +
      matrixField +
      lithic +
      littoral +
      foothold +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
 vec2 q=worldP.xz;
 float h=worldP.y-sea;
 float occlusion=texture2D(footMap,plateUV(q)).r;
 vec3 landNormal=inverseTransformDirection(normalize(vNormal),viewMatrix);
 float detailHeight=0.;
 // Shared spatial noise. Mip selection suppresses crawling grains on long shots.
 float a=texture2D(noiseMap,(q*.45+.5)/256.).r;
 float b=texture2D(noiseMap,(q*3.+.5)/256.).g;
 float c=texture2D(noiseMap,(q*15.+.5)/256.).a;
 vec3 grains=texture2D(noiseMap,q*(42./256.)).rgb;
 vec3 sand=mix(vec3(.58,.42,.24),vec3(.99,.88,.68),a*.46+b*.22+c*.32);
 float wash=h+.17*(a-.5)+.086*(b-.5);
 sand*=.56+.44*smoothstep(.19,.62,wash);
 sand*=mix(vec3(.91,.97,1.),vec3(1.),smoothstep(.0,.56,wash));
 vec3 grass=mix(vec3(.065,.13,.024),vec3(.33,.4,.065),b*.5+a*.38+c*.12);
 float detail=grains.r;
 float stoneHeight,stoneDamp;
 vec3 stoneColor=rockSurface(worldP,landNormal,
   biome<1.5?vec3(.416,.359,.281):vec3(.282,.255,.221),sea+reachHeight,stoneHeight,stoneDamp);
 float mineralLight=1.+.16*(a-.5)+.14*(grains.r-.5);
 sand*=mix(1.,mineralLight,.16);
 if(biome<1.5){
   // Lime sand. Opaque land is cached, so only the water surface animates
   // over the tide mark. Mip-filter the grains when the camera backs away.
   vec3 dune=texture2D(noiseMap,(q*vec2(1.34,.83)+.39*a)/256.).rgb;
   float wet=1.-smoothstep(.085,.45,wash+.12*(dune.r-.5)+.035*(c-.5));
   float stain=1.-smoothstep(.045,.23,abs(wash-.39+.14*(dune.r-.5)));
   float fleck=smoothstep(.74,.97,.56*grains.g+.44*grains.b);
   float lum=.966+.19*(grains.r-.5)+.105*(c-.43)-.45*fleck;
   vec3 pale=mix(vec3(.74,.58,.38),vec3(.99,.936,.797),.35+.25*a+.35*dune.b);
   vec3 moist=vec3(.53,.386,.239)*(.78+.18*a+.29*dune.g-.15*rain);
   sand=mix(pale*(1.-.085*rain),moist,wet)*lum*(1.-stain*(.037+.098*b));
   sand*=.94+.08*mineralLight;
   if(biome<.5) {
     // Shell grit tends to collect in sheltered pockets against the
     // limestone. Preserve light, open tongues of sand between heads.
     vec4 shell=texture2D(gravelMap,mat2(.31,-.27,.27,.31)*q+.047*vec2(a,b));
     float deep=1.-smoothstep(-1.3,-.25,h);
     float debris=smoothstep(.22,.69,.43*b+.37*c+.32*grains.b-.14);
     float grit=deep*(.16+debris*.35+.45*smoothstep(.07,.62,occlusion));
     vec3 beachRock=mix(vec3(.32,.23,.087),vec3(.69,.58,.35),shell.g)*(shell.r*1.05+.078);
     sand=mix(sand*mix(vec3(1.),vec3(.86,.95,1.02),deep),beachRock,grit);
     detailHeight+=.034*grit*shell.b;
   }
   grass=mix(vec3(.047,.079,.018),vec3(.31,.37,.09),.18*b+.29*a+.45*dune.g+.08*c);
   grass*=.79+.41*grains.b;
 }
 if(biome>1.5&&biome<4.5)sand=mix(stoneColor,vec3(.18,.21,.115),.23*a);
 if(biome>3.5&&biome<4.5){
   float datum=worldP.y;
   float bank=(1.-smoothstep(.44,1.58,abs(datum-.18)))*smoothstep(.12,.67,a+.21*b);
   // Two overlapping gravel populations, with different depositional axes.
   vec2 gravelUV=q/4.5;
   vec2 drape=gravelUV+.037*vec2(a,b);
   vec4 grainsA=texture2D(gravelMap,mat2(.91,-.41,.41,.91)*drape);
   vec4 grainsB=texture2D(gravelMap,mat2(.88,1.31,-1.31,.88)*drape.yx+.21);
   float braid=smoothstep(.31,.77,.31*b+.58*a+.17*c);
   vec4 packedRock=mix(grainsB,grainsA,braid);
   vec3 tint=mix(vec3(.8,.86,.88),vec3(1.09,.92,.72),packedRock.g);
   vec3 gravel=tint*(.027+.69*packedRock.r)*(.84+.23*a+.17*c);
   sand=mix(sand,gravel,bank);
   detailHeight=.059*bank*packedRock.b;
   float damp=.47+.53*smoothstep(-.05,.41,wash);
   sand*=damp;
   stoneColor*=.69+.31*damp;
 }
 if(biome>2.5&&biome<3.5){
   // Pebble bars give way to a finer, darker bed. Use the same deposits on
   // either side of the waterline, covering rock only where slopes allow.
   vec2 beachUV=q/4.5+.021*vec2(a,b);
   vec4 big=texture2D(gravelMap,mat2(.71,-.32,.32,.71)*beachUV);
   vec4 small=texture2D(gravelMap,mat2(1.71,.97,-.97,1.71)*beachUV.yx+.53);
   float lens=smoothstep(.28,.81,.63*a+.27*b+.18*c);
   vec4 pea=mix(small,big,lens);
   float gravel=smoothstep(.66,.944,landNormal.y)*(1.-smoothstep(.59,1.21,h+.37*(a-.5)))*(.55+.42*lens);
   vec3 tint=mix(vec3(.71,.8,.83),vec3(1.,.877,.64),pea.g);
   vec3 pebble=tint*(.031+.67*pea.r)*(.84+.23*a+.17*c);
   sand=mix(sand,pebble,gravel);
   float fresh=1.-smoothstep(-.16,.22,wash);
   float submerged=1.-smoothstep(-.11,.02,h);
   float turf=greenBed*smoothstep(-3.,-.56,h)*(1.-smoothstep(.0,.14,wash))*smoothstep(.4,.69,.32*b+.25*c+.33*a+.24*big.r);
   sand=mix(sand,vec3(.096,.126,.041)*(.51+.86*pea.r+.32*grains.g),turf*.8);
   sand*=mix(vec3(1.),vec3(.57,.61,.58),fresh);
   sand*=mix(vec3(1.),vec3(.87,.99,.96),submerged);
   detailHeight+=.034*gravel*pea.b;
 }
 float slope=1.-abs(landNormal.y);
 // Steep ground is the same rock as the blocks that stand on it: the same
 // photograph, seen from the side it faces instead of draped from above.
 float bare=smoothstep(.10,.34,slope);
 vec4 cleft=skinRound(coast>2.5?worldP*.8:worldP,landNormal,6);
 stoneColor*=mix(vec3(1.),cleft.rgb,bare);
 detailHeight+=bare*1.5*cleft.a;
 if(coast>2.5){
   // A forest on lava: dark stone, and under the leaves damp litter and moss.
   // Nothing laid from above: on a wall it would run down like cloth.
   vec4 massive=skinRound(worldP.zxy*.21+.3,landNormal.zxy,6);
   stoneColor=vec3(.105,.096,.09)*pow(cleft.rgb*massive.rgb,vec3(1.7));
   detailHeight+=bare*26.*massive.a;
   grass=mix(vec3(.045,.03,.017),vec3(.14,.095,.05),.5*b+.5*grains.g);
   grass=mix(grass,vec3(.055,.08,.016)*(.7+.9*grains.r),smoothstep(.42,.64,.6*c+.4*a));
   // Above the spray even a wall is green with moss and damp.
   float mossy=smoothstep(1.1,3.2,h+1.6*(b-.5))*smoothstep(.72,1.02,.55*cleft.g+.45*massive.g);
   stoneColor=mix(stoneColor,mix(vec3(.03,.026,.017),vec3(.036,.05,.012),smoothstep(.8,1.15,massive.g))*(.3+1.2*cleft.g),.62*mossy);
 }
 sand=mix(sand,stoneColor,biome<1.5?smoothstep(.19,.42,slope+.08*(b-.5)):smoothstep(.12,.39,slope));
 grass=mix(grass,stoneColor,smoothstep(.07,.38,slope));
 float sward=smoothstep(1.02,1.97,(biome>3.5&&biome<4.5?worldP.y:h)+.68*(b-.5)+.37*a);
 if(biome<1.5){
   vec4 grit=texture2D(gravelMap,mat2(.49,.83,-.83,.49)*q+.014*vec2(c,b));
   vec3 shell=texture2D(noiseMap,q*vec2(.73,.65)).rgb;
   float rooted=texture2D(rootMat,plateUV(q)+vec2(b-.5,c-.5)*.0024).r;
   float base=smoothstep(.07,.38,h);
   float salt=smoothstep(.71,.954,.64*shell.y+.36*shell.z);
   float speck=smoothstep(.68,.95,.45*grains.r+.48*shell.g+.07*grit.b);
   float turf=smoothstep(.30,.73,.68*rooted+.24*c+.20*grains.r);
   float shoulder=h+.66*(b-.5)+.82*(a-.5)+.46*(c-.5)+.29*(grains.b-.5);
   sward=smoothstep(1.05,1.61,shoulder+.32*turf);
   vec3 lining=mix(vec3(.101,.051,.023),vec3(.31,.27,.12),grit.g);
   sand=mix(sand,lining,base*clamp(.65*turf+.61*speck+.21*rooted,0.,.77));
   sand*=1.+base*(.54*(shell.r-.5)+.26*salt+.22*(grit.b-.47)
                      +salt*(shell.r-.47)*1.03);
   grass*=.72+.54*grains.r+.47*(grit.b-.5)+.32*(shell.g-.5);
   detailHeight+=base*(.0028*shell.r+.002*salt+.0038*grit.b-.0023*speck);
 }
 if(biome>2.5&&biome<4.5){
   // At the shoreline a fringe of moss and fine roots grows out from
   // each stand, leaving gaps of darker soil among smaller gravel.
   float rooted=texture2D(rootMat,plateUV(q)+vec2(b-.5,c-.5)*.0022).r;
   float bank=smoothstep(-.02,.16,h)*(1.-smoothstep(.096,.33,slope));
   float mottling=.57*(b-.5)+.59*(c-.5)+.29*(grains.r-.5);
   float toes=smoothstep(.095,.66,h+mottling*.58);
   float cushion=bank*smoothstep(.13,.73,rooted*(1.12+mottling)+.26*mottling);
   float margin=bank*smoothstep(.15,.87,h+.48*(b-.5)+.31*(c-.5));
   float humus=clamp(.51*margin+.54*cushion,0.,1.);
   vec3 earth=mix(vec3(.025,.013,.008),vec3(.222,.15,.082),clamp(.37*b+.35*grains.g+.28*c+.46*mottling,0.,1.));
   sand*=.71+.28*grains.b+.19*c;
   sand=mix(sand,earth,humus*(1.-sward));
   grass=mix(grass,vec3(.081,.095,.013)*(.32+1.24*b+.57*c),cushion*.86);
   grass*=.48+.65*grains.b+.32*c;
   sward=max(sward,cushion*(.071+.59*toes));
   detailHeight+=cushion*(.055*c+.019*grains.g+.091*b);
   // Fine interstitial grit and moss sit on the same relief, following the
   // wet fringe below and above the water surface. All taps use mipmaps.
   vec2 litterUV=q*mat2(.498,-.255,.255,.498)+.1+.043*vec2(a,b);
   vec4 grit=texture2D(gravelMap,litterUV);
   vec3 fines=texture2D(noiseMap,mat2(.751,-.36,.36,.751)*q).rgb;
   float damp=1.-smoothstep(.02,.22,wash+.021*(grit.r-.5));
   float fraction=smoothstep(.21,.57,grit.r+.26*(fines.g-.5)+.14*(grains.b-.5));
   float minerals=.53+.44*grit.g+.49*fines.r;
   float clods=smoothstep(.06,.32,grit.b+.14*(fines.r-.54));
   vec3 soilMatrix=mix(vec3(.051,.031,.013),vec3(.231,.205,.157),.61*b+.23*a+.16*c);
   vec3 pieces=mix(vec3(.056,.076,.088),vec3(.268,.197,.126),grit.g)*(.41+1.57*grit.r)*minerals;
   // Loose grains lie where they can rest. Past the angle of repose the bank
   // is bare: laid from above, its pebbles would run down it like bristles.
   float rests=1.-smoothstep(.11,.24,slope);
   float reach=(1.-smoothstep(1.35,2.4,h))*smoothstep(-1.27,-.093,h)*rests;
   float field=reach*(1.-.27*cushion);
   sand=mix(sand,mix(soilMatrix,pieces,clamp(fraction*.71+.71*clods,.0,1.)),field*.64);
   float fineMask=clamp(1.17-.53*cushion+.56*(grit.b-.3),.33,1.34);
   sand*=mix(1.,(.19+.28*grains.r+.74*fines.r+.81*fraction)*(1.-.58*damp)*fineMask,reach);
   grass*=mix(1.,.51+.91*fines.b+.38*(grit.r-.5),reach);
   detailHeight+=field*(.036*grit.b+.009*fines.r+.013*fraction+.003*grit.g);
   // The steep apron of a damp bank retains dark organic matter and
   // tiny pockets of moss even where tall sedges cannot take root.
   float edge=greenBed*reach*smoothstep(-.05,.15,h)*smoothstep(.035,.18,slope);
   float pocket=smoothstep(.22,.74,.66*b+.29*c+.16*(fines.b-.5)+.46*mottling);
   float baseDew=1.-smoothstep(-.015,.15,h+.07*(grit.b-.42));
   vec3 peat=mix(earth,vec3(.083,.098,.021)*(.38+fines.b+.32*c),pocket);
   sand=mix(sand,peat*(.43+.58*grit.r+.35*grains.g),edge);
   sand*=1.-greenBed*reach*baseDew*.49;
   detailHeight+=edge*(.036*pocket+.017*fines.g);
 }
 if(season>0. && biome>1.5){
   if(season==1.)grass*=vec3(1.09,1.14,1.08);
   if(season==2.)grass*=vec3(.70,.886,.92);
   vec3 straw=mix(vec3(.118,.071,.029),vec3(.39,.29,.12),.51*a+.49*b);
   if(season>=3.)grass=mix(grass,straw,(1.-smoothstep(.15,.43,slope))*(season==4.?.84:.25+.58*c));
 }
 vec2 beachDx=dFdx(q),beachDy=dFdy(q);
 float litSand=1., sandGlaze=0.;
 if(beach>.5 && grainPower>0.){
   float band=smoothstep(-.43,-.04,h)*(1.-sward)*(1.-smoothstep(.056,.25,slope));
   float wetSand=1.-smoothstep(.08,.47,wash);
   limestone(worldP,landNormal,beachDx,beachDy,wetSand,band*(1.-paint.a),
             vec3(a,b,c),occlusion,sand,detailHeight,litSand,sandGlaze);
 }
 if(denSize.x>0.){
   // The floor of a cave: no grass, wet dark sand, and less of the sky the farther in.
   vec2 e=worldP.xz-den.xy;
   vec2 in_=vec2(dot(e,den.zw),dot(e,vec2(-den.w,den.z)));
   float inside=smoothstep(-.8,1.2,in_.x)*smoothstep(denSize.y+.9,denSize.y-.1,in_.x)
     *smoothstep(denSize.x+.9,denSize.x-.1,abs(in_.y))*step(h,denSize.z);
   sward*=1.-inside;
   // Trodden sand on the level, with grit and shell in it; stone where it falls away.
   float stony=smoothstep(.2,.34,slope+.1*(b-.5)+.05*(c-.5));
   vec4 shingle=texture2D(gravelMap,mat2(.83,.41,-.41,.83)*q*.53);
   float strewn=smoothstep(.5,.72,.5*a+.35*b+.3*shingle.g);
   vec3 wetFloor=mix(mix(sand,vec3(dot(sand,vec3(.3,.55,.15)))*vec3(1.02,1.,.93),.5)*mix(.5,.3+.5*shingle.r,strewn),stoneColor*.8,stony);
   detailHeight+=inside*(1.-stony)*strewn*.03*shingle.b;
   sand=mix(sand,wetFloor/(1.+pow(max(0.,in_.x)/(.5*denSize.y),2.)),inside);
 }
 diffuseColor.rgb=mix(sand,grass,sward);
 if(coast>.5&&coast<2.5){
   // Between the rocks of a headland: thin brown earth and grit, mats of low
   // green and rusty leaves, and bare wet stone where the waves reach.
   vec4 crumbs=texture2D(gravelMap,mat2(.83,.41,-.41,.83)*q*.61+.03*vec2(a,b));
   vec3 broad=texture2D(noiseMap,q*.021).rgb,mats=texture2D(noiseMap,q*.19).rgb;
   vec3 earth=mix(vec3(.062,.04,.024),vec3(.225,.155,.092),.45*b+.35*grains.g+.2*c)*(.6+.8*crumbs.r);
   // Dry grass, sand and dead leaves, photographed from above.
   vec4 turf=skinFlat(q,dFdx(q),dFdy(q),8,a);
   vec4 broader=skinFlat(q.yx*.31+9.,dFdx(q.yx)*.31,dFdy(q.yx)*.31,8,b);
   earth=mix(vec3(.25,.175,.095),vec3(.36,.27,.14),smoothstep(.3,.7,broad.g))*turf.rgb*mix(vec3(1.),broader.rgb,.45)*(.86+.28*crumbs.r);
   detailHeight+=turf.a;
   float cover=smoothstep(.4,.62,mats.g+.45*(broad.r-.5)+.22*(c-.5)+.1*(grains.r-.5)+.08*smoothstep(.25,.6,slope));
   vec3 leaf=mix(vec3(.05,.068,.02),vec3(.17,.185,.055),.5*c+.5*grains.b);
   leaf=mix(leaf,vec3(.19,.06,.03)*(.5+grains.r),smoothstep(.56,.7,mats.b+.3*(broad.g-.5))*.7);
   vec3 shoreRock=stoneColor*.32;
   vec3 ground=mix(earth,leaf*turf.rgb,.4*cover);
   // Soil does not hold on a wall: what shows between the blocks is stone.
   ground=mix(ground,stoneColor*.62,.85*smoothstep(.24,.46,slope+.12*(c-.5)));
   diffuseColor.rgb=mix(shoreRock,ground,smoothstep(.9,2.6,h+(a-.5)*1.6));
   detailHeight+=.02*crumbs.b+cover*(.03*c+.02*grains.g);
   sward*=.35*cover;
   if(coast>1.5){
     // A dry hill over the sea: short grass, straw in July, pale earth showing.
     vec3 blade=mix(vec3(.034,.07,.018),vec3(.115,.16,.045),.45*c+.35*grains.b+.2*b);
     blade=mix(blade,vec3(.3,.235,.085),smoothstep(.5,.72,broad.r+.25*(mats.r-.5)));
     vec3 field=mix(earth*1.1,blade*(.55+.6*turf.g+.25*crumbs.r),smoothstep(.34,.56,mats.g+.3*(c-.5)+.1));
     // A bank too steep to mow shows its earth and its stones.
     field=mix(field,mix(earth*.8,stoneColor*.8,smoothstep(.3,.7,crumbs.r)),.75*smoothstep(.3,.55,slope+.2*(c-.5)));
     diffuseColor.rgb=mix(diffuseColor.rgb,field,smoothstep(7.,11.,h+(a-.5)*2.));
     // Under water: pale sand and broken shells, with dark meadows of seagrass.
     vec3 shoal=mix(vec3(.26,.25,.18),vec3(.47,.44,.34),.4*b+.4*grains.g+.3*crumbs.r);
     float weed=smoothstep(.52,.64,broad.g+.22*(mats.r-.5)+.1*(c-.5))*smoothstep(-2.2,-4.,h);
     shoal=mix(shoal,vec3(.035,.085,.03)*(.5+grains.r),.85*weed);
     shoal=mix(shoal,stoneColor*.7,smoothstep(.45,.75,slope));
     diffuseColor.rgb=mix(shoal,diffuseColor.rgb,smoothstep(-1.1,-.2,h+.4*(a-.5)));
   }
 }
 diffuseColor.rgb=mix(diffuseColor.rgb,paint.rgb*(.62+.38*b+.23*c),paint.a);
 // An oblique section through clasts and finer inclusions in the cliff.
 // A thin layer of spray wets the surface but leaves light in the gaps.
 if(hasCascade>.5){
   float cliff=smoothstep(.10,.51,slope)*smoothstep(.06,.68,eroded);
   // A footprint painted horizontally below a stone should not run
   // the full height of the vertical cliff behind it.
   occlusion*=1.-.39*cliff;
   vec3 axis=vec3(.8*worldP.x+.6*worldP.z,1.3*worldP.y-.48*worldP.x-.31*worldP.z,.8*worldP.z-.6*worldP.x);
   vec4 scale=texture(slopes,axis*.16);
   vec3 core=axis*.155+.092*(scale.rgb-.5);
   // Trace across a depth of rock along the ray into the wall.
   vec3 view=normalize(cameraPosition-worldP);
   vec3 lateral=view-landNormal*dot(view,landNormal);
   vec3 reliefAxis=vec3(.8*lateral.x+.6*lateral.z,1.3*lateral.y-.48*lateral.x-.31*lateral.z,.8*lateral.z-.6*lateral.x);
   float lift=.023*cliff/(.58+max(.0,dot(view,landNormal)));
   vec3 stride=lift*reliefAxis;
   vec4 plates=texture(mineralField,core+stride);
   float facet=1.-.94*smoothstep(.22,.91,.65*plates.g+.4*plates.a);
   plates=texture(mineralField,core+stride*(1.-1.55*facet));
   float seam=smoothstep(.01,.28,plates.g);
   float face=clamp(.19+.38*seam+.72*(plates.a-.5),0.,1.);
   plates=texture(mineralField,core+stride*(face-.65*facet));
   axis+=stride*(face-.65*facet)/.155;
   vec4 cut=texture(mineralField,axis*.518+.051*(scale.bgr-.5));
   vec4 grit=texture(slopes,worldP*1.41);
   float dark=1.-smoothstep(.019,.194,plates.g);
   float chip=1.-smoothstep(.011,.176,cut.g);
   float shelf=smoothstep(.17,.79,plates.b+.27*(cut.b-.5));
   float crack=clamp(.79*dark+.49*chip*(.19+shelf),.0,1.);
   float lichen=smoothstep(.56,.72,.56*plates.a+.32*scale.g+.12*grit.b+.14*(cut.b-.5));
   vec3 rock=mix(vec3(.107,.108,.103),vec3(.32,.273,.197),shelf);
   rock=mix(rock,vec3(.068,.086,.029),lichen*.76);
   float salt=smoothstep(.51,.68,.71*grit.b+.29*cut.a);
   rock=mix(rock,stoneColor,.31)*(.41+.71*grit.b+.62*scale.a+.43*cut.a)*(1.-.73*crack);
   rock+=salt*vec3(.082,.069,.059)*(1.-.64*crack);
   rock*=mix(vec3(1.),.24+2.36*paint.rgb,paint.a);
   // Keep the existing diffuse bounce in the deepest recesses.
   float shade=smoothstep(.22,.96,occlusion);
   rock*=1.-.23*stoneDamp;
   float mottling=.44*grit.b+.38*cut.a+.18*grit.a;
   rock=mix(rock,diffuseColor.rgb*(.51+.97*mottling)+.027*salt,.54*shade);
   rock+=vec3(.039,.035,.027)*(1.-crack)*(.28+.72*salt);
   diffuseColor.rgb=mix(diffuseColor.rgb,rock,cliff);
   detailHeight+=cliff*(.071*plates.a-.064*dark+.029*cut.a-.026*chip+.007*grit.b);
 }
 if(reachHeight>.002){
    float above=h-reachHeight;
    float bank=smoothstep(.0,.33,reachHeight)*(1.-smoothstep(.17,.79,above));
    vec2 face=vec2(q.x*.64+q.y*.77,worldP.y-.15*q.x);
    vec3 chips=texture2D(noiseMap,face*10./256.).rgb;
    float dark=1.-smoothstep(-.21,.38,above+.26*(chips.x-.5));
    float lichen=smoothstep(.42,.82,.39*b+.34*chips.g+.27*grains.b)*smoothstep(-.2,.31,above);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.37,.45,.42)*(.76+.46*chips.r),dark*bank);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.048,.078,.012)*(.35+chips.g),lichen*bank);
    detailHeight+=bank*(.034*chips.x+.019*chips.b);
 }
 float outcrop=smoothstep(.07,.38,slope);
 float blade=sward*(1.-outcrop);
 detailHeight+=.0024*grains.b+.006*c+.016*b+blade*(.008*grains.g+.031*c+.048*b)
   +outcrop*stoneHeight;
 float gutter=0.,tarmac=0.;
 if(showTrack>.5){
   vec4 pathData=texture2D(trackMap,plateUV(q));
   float belt=pathData.r;
   float worn=smoothstep(.15,.43,belt+.138*(c-.5)+.165*(grains.g-.5))*smoothstep(-.13,.37,h);
   // Lose the track before the pier, where the path cannot continue
   // vertically into the water below the wooden deck.
   worn*=1.-smoothstep(.046,.22,slope)*smoothstep(.0,.56,.67-h);
   vec4 grit=texture2D(gravelMap,q*.274);
   vec3 path=mix(vec3(.267,.164,.094),vec3(.523,.398,.265),.19+.45*a+.24*grains.g+.12*c);
   path*=.77+.22*b+.17*grains.r+.14*grit.b;
   float fleck=smoothstep(.58,.78,grit.g)*smoothstep(.2,.52,grains.b);
   path=mix(path,vec3(.59,.514,.39)*(.75+.43*grit.b),fleck*(1.-.62*belt));
   path*=1.-.26*rain-.16*(1.-smoothstep(.0,.63,h));
   diffuseColor.rgb=mix(diffuseColor.rgb,path,worn);
   detailHeight=mix(detailHeight,.012*grit.b+.003*grains.g+.035*b,worn);
   litSand=mix(litSand,1.,worn);
   sandGlaze*=1.-worn;
   blade*=1.-worn;
   if(showTrack>1.1 && pathData.g>.034 && pathData.a>.81){
      float margin=4.6*(pathData.g-.5);
      float theta=(pathData.b-.5)*6.2831853;
      float station=dot(q,vec2(cos(theta),sin(theta)));
      float coverage=smoothstep(-1.09,-.89,margin)*smoothstep(-.05,.23,h)*(1.-smoothstep(.083,.24,slope));
      vec4 granite=fanPaving(q,margin,grains.rgb,grit.rgb,rain,station);
      diffuseColor.rgb=mix(diffuseColor.rgb,granite.rgb,coverage);
      detailHeight=mix(detailHeight,granite.a,coverage);
      litSand=mix(litSand,1.,coverage);
      sandGlaze*=1.-coverage;
      blade*=1.-coverage;
   } else if(showTrack>1.5 && pathData.g>.034){
      float margin=4.6*(pathData.g-.5);
      float surface=smoothstep(-1.48,-1.23,margin)*smoothstep(-.05,.23,h)*(1.-smoothstep(.083,.24,slope));
      float theta=(pathData.b-.5)*6.2831853;
      float station=dot(q,vec2(cos(theta),sin(theta)));
      float large=smoothstep(.372,.479,pathData.a);
      float px=clamp(fwidth(margin),.007,.14);
      float line=(1.-smoothstep(.032,.052+px,abs(margin-.184)))*large;
      float kerb=1.-smoothstep(.082,.106+px,abs(margin+.031));
      float edge=(1.-smoothstep(.016,.039+px,abs(abs(margin+.031)-.103)));
      float sidewalk=1.-smoothstep(-.128,-.106+px,margin);
      vec2 along=vec2(cos(theta),sin(theta)),across=vec2(-along.y,along.x);
      float odd;
      vec4 paved=slabs(vec2(station,margin+.128),vec2(dot(beachDx,along),dot(beachDx,across)),vec2(dot(beachDy,along),dot(beachDy,across)),odd);
      float film=.33*grit.b+.39*grains.g+.18*c+.1*a;
      // Asphalt is even: small stones lost in dark mortar. What tells one
      // metre from the next is its history: a trench closed with fresher
      // asphalt, cracks, the lane where feet and wheels have polished it.
      vec3 binder=texture2D(noiseMap,q*.372).rgb;
      vec4 tar=skinFlat(q,beachDx,beachDy,4,a);
      vec4 rough=skinFlat(q,beachDx,beachDy,27,b);
      vec4 broken=skinFlat(q.yx,beachDx.yx,beachDy.yx,25,c);
      vec4 slab=skinFlat(q,beachDx,beachDy,5,b);
      // Which side of the road: a trench must not be mirrored on the other.
      float flank=sign(dFdx(margin)*dot(beachDx,across)+dFdy(margin)*dot(beachDy,across));
      float plot=floor(station/5.3),within=station-5.3*plot;
      vec4 deed=texelFetch(noiseMap,ivec2(mod(vec2(plot*7.+31.+flank*13.,plot*3.+floor(theta*9.)+40.),256.)),0);
      vec2 cutLow=vec2(.6+1.6*deed.r,.34+.9*deed.g),cutHigh=min(cutLow+vec2(.7+2.2*deed.b,.55+1.3*deed.a),vec2(9.,1.62));
      vec2 inCut=min(vec2(within,margin)-cutLow,cutHigh-vec2(within,margin));
      float depthIn=min(inCut.x,inCut.y)+.012*(grit.b-.5);
      float trench=step(.42,deed.g)*smoothstep(-px*.5,px*.5,depthIn);
      float seam=step(.42,deed.g)*(1.-smoothstep(.006,.016+px,abs(depthIn)));
      float bitten=smoothstep(.35,.65,a*.6+b*.4);
      vec3 road=vec3(.074,.0735,.0725)*tar.rgb*mix(vec3(1.),broken.rgb,.25+.75*bitten);
      road=mix(road,vec3(.047,.047,.048)*rough.rgb,trench);
      road=mix(road,vec3(.018),seam*.8);
      road*=.94+.12*smoothstep(.3,.9,margin);
      float wear=mix(1.,.75+.57*binder.g,sidewalk);
      float cracks=1.-smoothstep(.0,.027+px*.017,abs(fract(.68*station+.094*grit.b+.158*b)-.5));
      road=mix(road,road*vec3(1.25,1.2,1.12)+.008,min(1.,petalFilm)*naturalLight);
      vec4 coat=skinFlat(vec2(margin,station),vec2(dot(beachDx,across),dot(beachDx,along)),vec2(dot(beachDy,across),dot(beachDy,along)),24,b);
      coat.a=texture(skins,vec3(margin,station,24.)).a;
      road=mix(road,vec3(.64,.65,.64)*(1.+.7*rain)*coat.rgb,line*coat.a);
      road=mix(road,vec3(.2,.186,.166)*(.72+.42*film)*(.88+.24*odd),sidewalk);
      road=mix(road,vec3(.24,.24,.25)*(.62+.76*film),kerb);
      road*=mix(mix(vec3(1.),slab.rgb,kerb),paved.rgb,sidewalk);
      road*=1.-.71*edge;
      road*=wear*(1.-.32*cracks*kerb)*(1.-.48*rain);
      tarmac=surface*(1.-sidewalk)*(1.-kerb);
      diffuseColor.rgb=mix(diffuseColor.rgb,road,surface);
      gutter=surface*(1.-smoothstep(.06,.62,margin))*smoothstep(-.3,.1,margin);
      detailHeight=mix(detailHeight,mix(.009*film+.003*binder.r,.004*trench-.003*seam,(1.-sidewalk)*(1.-kerb))-.014*edge+.014*kerb+.019*sidewalk
        +1.6*mix(mix(mix(tar.a+broken.a*bitten,rough.a,trench),slab.a,kerb),paved.a,sidewalk),surface);
      litSand=mix(litSand,1.,surface);
      sandGlaze*=1.-surface;
      blade*=1.-surface;
   }
 }
 if(petalFilm>0. && h>.2){
   vec4 fallen=petalsOnGround(q,gutter,max(length(dFdx(q)),length(dFdy(q))));
   diffuseColor.rgb=mix(diffuseColor.rgb,fallen.rgb,fallen.a*.92);
 }
 float flake=0.;
 if(snow>0.){
    flake=settle(worldP,landNormal.y,grains.r,.32*a+.39*b+.29*c,sea+reachHeight,true);
    flake*=1.-.62*smoothstep(.57,1.,occlusion);
    diffuseColor.rgb=mix(diffuseColor.rgb,firn(grains.b,b),flake);
    detailHeight=mix(detailHeight,.0014*grains.b+.023*b+.006*c,flake);
 }
 float footprint=max(length(beachDx),length(beachDy));
 float resolution=1.-smoothstep(.013,.052,footprint);
 vec2 lightAtFoot=clastLight(worldP,sandSun,footprint,
    beach*occlude*resolution*(1.-smoothstep(.95,1.39,abs(h))));
 diffuseColor.rgb*=1.-occlude*pow(max(0.,occlusion),.87)*.965;
 diffuseColor.rgb*=mix(.79+.16*detail+.135*a+.106*c,.99,max(tarmac,flake*.95));
 diffuseColor.rgb*=1.-blade*(1.-flake)*(.33*(1.-grains.g)+.22*rain);
 `,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
           if(lampHour<.84 && rooms>.0){
             vec4 reachLight=texture2D(spillMap,plateUV(q));
             float spill=reachLight.r;
             float lux=rooms*(1.-smoothstep(.05,.84,lampHour))*spill*smoothstep(-.31,.43,h);
             vec3 lamps=(diffuseColor.rgb*.76+.023)*vec3(1.,.47,.169)*lux;
             if(showTrack>1.5){
                float wetEdge=rooms*(1.-smoothstep(.05,.81,lampHour))*smoothstep(-.19,.26,h);
                lamps=lamps*.26+reachLight.gba*(.039+diffuseColor.rgb*.865)*wetEdge;
             }
             totalEmissiveRadiance+=lamps;
           }`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
      float dampFace=1.-smoothstep(-.11,.36,wash);
      roughnessFactor=mix(roughnessFactor,.41+.14*b,mix(max(.57*rain,dampFace)*(1.-blade),stoneDamp,outcrop));
      roughnessFactor=mix(roughnessFactor,.24+.19*(1.-dampFace),sandGlaze*(1.-flake));`,
        )
        .replace(
          "#include <lights_fragment_begin>",
          `#include <lights_fragment_begin>
           float lightGrain=mix(litSand,1.,flake)*lightAtFoot.x;
           reflectedLight.directDiffuse*=lightGrain;
           reflectedLight.directSpecular*=lightGrain;`,
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
           reflectedLight.indirectDiffuse*=lightAtFoot.y;
           reflectedLight.indirectSpecular*=lightAtFoot.y;`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
        normal=tactileNormal(-vViewPosition,normal,detailHeight*.82,(biome>2.5&&biome<4.5)?.71:.47);
        normal=mineralNormal(worldP,normal,(.38+.53*outcrop+.46*blade)*(1.-.72*flake)*(1.-.9*tarmac));`,
        );
  };
  return m;
}
const shared = `
uniform sampler2D reflectedLand,hydroField,froth,rainMap;uniform float inspect,roughSea,speed,flowPhase,beach;uniform vec2 breeze;uniform float golden;
uniform float shoalActive; uniform sampler2D shoalImage,shoalDepth;
uniform sampler2D shore,travel,d0,d1,d2,s0,s1,s2,s3,opaque,zbuf;
uniform vec3 eye,sun,light,sky,water,absorb,shallows;
uniform float amber,beam,flux;
uniform mat4 clipToGround;
uniform vec2 res;
uniform float time,amp,sea,day,cloud,rain,river,lake,shelter,base,spume,refractBed,polarizer;
varying vec3 mirroredClip;
varying vec4 reach;
varying vec2 basinGradient;
varying vec3 pos;
varying float surf,sideDepth;
varying vec2 riverSlope;
${mirrored}
`;
export const wavePoint = `${plateGLSL}
uniform sampler2D cascades;
uniform float hasCascade;
uniform sampler2D modes;
uniform float riverHeight;uniform vec4 waveMix;
${swash}
vec3 wavePoint(vec2 q,out float crest){
 vec2 node=nodeUV(q);
 float h=texture2D(shore,node).r;
 if(hasCascade>.5){
   vec4 c=texture2D(cascades,node);
   if(c.r>.001){
     float depth=max(0.,c.r-h);
     crest=sin(5.1*q.x+3.4*q.y-4.3*time)+.63*sin(7.5*q.y-3.1*q.x-6.1*time);
     float wobble=min(depth*.16,.006+.042*c.a)*crest;
     return vec3(q.x,sea+c.r+wobble-.002,q.y);
   }
 }
 if(river>.5){
   vec4 m=texture2D(modes,node);
   crest=dot(m,waveMix);
   return vec3(q.x,sea+riverHeight*crest,q.y);
 }
 vec4 tr=texture2D(travel,travelUV(q));
 vec3 d=texture2D(d0,q/600.).xyz+texture2D(d1,q/85.).xyz+texture2D(d2,q/12.).xyz;
 float depth=max(0.,-h);
 float wavePhase=beachPhase(q,tr.r,time);
 float edge=smoothstep(0.,1.4,plateMargin(q));
 crest=sin(wavePhase)*min(1.6,tr.a)*exp(-depth*.26);
 // The depth-limited envelope acts on the combined train, including
 // the refracted component. Never expose the bed with a deep-water trough.
 float limit=.355*depth;
 float incident=d.y*amp*smoothstep(.04,2.35,depth)+crest*min(.24*amp,depth*.23);
 float H=limit*tanh(incident/max(.035,limit));
 // Short uprush, slower withdrawal. Move the contact line over the terrain.
 H+=uprush(h,tr,amp,wavePhase);
 vec3 pos=vec3(q.x,sea+H,q.y);
 pos.xz+=d.xz*edge*min(amp,roughSea>.5?.41:.72)*smoothstep(.5,6.,depth);
 return pos;
}
`;
// A single contact correction for the water and everything riding it.
export const hullWater = `
 uniform sampler2D support;
 uniform vec4 vessel;
 uniform vec3 drive;
 void contactWithHull(inout vec3 pos,inout vec2 riverSlope){
 if(drive.x>=0.){
   vec2 v=pos.xz-vessel.xy;
   vec2 local=vec2(dot(v,vessel.zw),dot(v,vec2(-vessel.w,vessel.z)));
   float d=length(local/vec2(3.21,1.23));
   if(d<1.65){
     vec3 line=texture2D(support,vec2(.5)).xyz;
     // Keep a wet contact patch at the hull. Away from the hull leave FFT waves intact.
     float h=line.x+dot(line.yz,local);
     float contact=.92*(1.-smoothstep(.78,1.65,d));
     riverSlope=mix(riverSlope,line.y*vessel.zw+line.z*vec2(-vessel.w,vessel.z),contact);
     pos.y=mix(pos.y,h,contact);
     pos.y+=.13*drive.x*exp(-19.*abs(d-1.12))*smoothstep(-1.,2.,local.x);
   }
 }
 }
`;
export function surface(uniforms, side) {
  return new T.ShaderMaterial({
    uniforms,
    defines: side ? { WALL: 1 } : {},
    side: side ? T.FrontSide : T.DoubleSide,
    vertexShader:
      shared +
      wavePoint +
      (side ? "" : hullWater) +
      `${plateGLSL}
 uniform vec4 lensRange,mirrorLens;
 uniform sampler2D focusing;
 varying vec3 mirrorBlur;
 void main(){
 vec2 q=position.xz;
 pos=wavePoint(q,surf);
 reach=vec4(0.);
 basinGradient=vec2(0.);
 if(hasCascade>.5){
   vec2 tc=nodeUV(q);
   reach=texture2D(cascades,tc);
   if(reach.r>.0){
     vec4 e=vec4(1./plateGrid.z,0.,0.,1./plateGrid.w);
     vec4 heights=vec4(texture2D(cascades,tc+e.xy).r,texture2D(cascades,tc-e.xy).r,texture2D(cascades,tc+e.zw).r,texture2D(cascades,tc-e.zw).r);
     heights=mix(vec4(reach.r),heights,step(vec4(.001),heights));
     basinGradient=vec2(heights.x-heights.y,heights.z-heights.w)*(.5*plateGrid.xy*plateGrid.zw);
   }
 }
 sideDepth=0.;
 riverSlope=vec2(0.);
 #ifndef WALL
 if(river>.5){
   vec2 tc=nodeUV(q);
   vec4 dx=vec4(1./plateGrid.z,0.,0.,1./plateGrid.w);
   vec4 weights=riverHeight*waveMix;
   riverSlope=vec2(dot(weights,texture2D(modes,tc+dx.xy)-texture2D(modes,tc-dx.xy)),
                   dot(weights,texture2D(modes,tc+dx.zw)-texture2D(modes,tc-dx.zw)))*(.5*plateGrid.xy*plateGrid.zw);
 }
 #endif
 #ifdef WALL
 sideDepth=-position.y;
 float bank=texture2D(shore,nodeUV(q)).r+sea;
 pos.y=mix(max(bank,pos.y),bank,sideDepth);
 #else
 contactWithHull(pos,riverSlope);
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 // Reflect the actual displaced surface in the still water plane, then
 // project it into the flipped camera. A screen-space Y flip alone drifts.
 vec4 reflectedPos=gl_Position+projectionMatrix*viewMatrix[1]*(2.*(sea-pos.y));
 mirroredClip=vec3(reflectedPos.x,-reflectedPos.y,reflectedPos.w);
 // The same thin lens as the photograph: what it focuses on, and how fast
 // things blur away from there.
 vec4 ring=texture2D(focusing,vec2(.5));
 float at=ring.x+ring.y;
 float strength=mirrorLens.x/(1.-mirrorLens.y*min(at+.5*mirrorLens.z,1./max(mirrorLens.w,1.04*mirrorLens.y)))/res.y;
 mirrorBlur=vec3(at,mirrorLens.z,1.)*strength;
 }`,
    fragmentShader:
      shared +
      airInRain +
      coverageGLSL +
      swash +
      noise +
      surfaceDrift +
      trace +
      reflectionLaw +
      seaLookups +
      (side ? "" : projectedMirror + wake + foamOptics + petalFilm) +
      `${plateGLSL}
 void main(){
 vec2 uv=gl_FragCoord.xy/res;
 vec3 sight=normalize(cameraPosition-pos);
 vec2 q=pos.xz;
 vec4 sh=texture2D(shore,nodeUV(q));
 float bed=sh.r+sea;
 float inland=smoothstep(.002,.07,reach.r);
 float depth=max(.0,pos.y-bed);
 {
 vec4 channel=vec4(0.);
 if(river>.5){
   channel=texture2D(hydroField,nodeUV(q));
   channel.xy=threadVelocity(q,channel.xy,sh.ba,flowPhase);
 }
 vec2 velocity=mix(channel.xy*speed,reach.gb,inland);
 vec2 x=q;
 #ifndef WALL
 if(inspect>.5){
   vec4 baseColor=texture2D(opaque,uv);
   float height=pos.y-sea;
   if(inspect>3.5){
     // The mirror is never rendered in this view. Reuse its sampler.
     vec3 field=river>.5?texture2D(reflectedLand,plateUV(q)).rgb:crestTraces(q,height);
     gl_FragColor=vec4(mix(baseColor.rgb*.57,field,.57+.4*smoothstep(.04,1.8,depth)),1.);
   }else if(inspect>2.5){
     vec2 grid=q/.8;
     vec2 d=abs(fract(grid+.5)-.5)/max(vec2(.001),fwidth(grid));
     float line=1.-smoothstep(.0,.97,min(d.x,d.y));
     vec3 thread=mix(vec3(.035,.36,.53),vec3(.37,1.,.86),.5+.47*sin(height*4.+time));
     gl_FragColor=vec4(mix(baseColor.rgb,thread,.045+.74*line),1.);
   }
   else if(inspect>1.5){
     float band=height*3.1+.36*time;
     float line=1.-smoothstep(.015,.04+fwidth(band),abs(fract(band)-.5));
     gl_FragColor=vec4(mix(baseColor.rgb,vec3(.25,.96,1.),.06+.35*line),1.);
   }else{
     float ca=sin(q.x*1.78+1.83*sin(q.y*1.9+time)+time)+cos(q.y*2.2+sin(q.x*1.63-time)+surf);
     gl_FragColor=vec4(baseColor.rgb*(.94+.49*exp(-9.*abs(ca)))+vec3(.0,.04,.055),1.);
   }
   #include <colorspace_fragment>
   return;
 }
 #endif
 vec2 slope=vec2(0.);
 float unresolved=0.;
 if(river<.5 && amp>.0){
 // Mean slope and its second moment are both filtered by the
 // mip chain. Restore only the unresolved variance in the specular lobe.
 vec4 a=texture2D(s0,x/600.);
 vec4 b=texture2D(s1,x/85.);
 vec4 c=texture2D(s2,x/12.);
 vec4 d=texture2D(s3,x/2.1);
 slope=(a.xy+b.xy+c.xy+.64*d.xy)*amp;
 // On a lake the long fetch is sheltered. Small ripples still break
 // reflections in a light breeze, including near the edge of the water.
 slope+=lake*(1.-smoothstep(.22,.69,amp))*amp*(1.9*c.xy+1.23*d.xy);
 vec2 v=a.zw-a.xy*a.xy+b.zw-b.xy*b.xy+c.zw-c.xy*c.xy+.41*(d.zw-d.xy*d.xy);
 unresolved=clamp((v.x+v.y)*amp*amp,0.,.04);
 // Filter large waves around the moving contact without damping
 // the fine ripples everywhere.
 float flatten=smoothstep(.43,1.,abs(pos.y-sea)/max(.07,.355*abs(sh.r)));
 slope*=1.24-.58*flatten;
 }
 float footprint=length(fwidth(q));
 // In a sheltered basin a few short wave trains cross the reflected
 // buildings. Their direction follows the wind, never the camera.
 if(shelter>0.){
   vec2 across=vec2(-breeze.y,breeze.x);
   vec2 frame=vec2(dot(q,breeze),dot(q,across));
   vec4 patchLight=seaNoise((frame*vec2(.84,1.18)-time*vec2(.27,.036))/256.);
   vec3 drift=seaNoise((frame*vec2(2.7,1.2)-vec2(.84,-.093)*time)/256.).rgb-.5;
   // Gravity waves of length .31, .19 and .12 m. Screen derivatives
   // reject frequencies above the pixel footprint before they sparkle.
   vec3 k=vec3(20.3,32.9,51.8);
   vec3 crest=frame.x*k+frame.y*vec3(4.,-10.4,8.2);
   vec3 phase=crest-time*vec3(14.25,18.42,22.7)+5.2*drift+patchLight.wxy*4.3;
   vec3 resolved=1.-smoothstep(vec3(1.05),vec3(3.12),fwidth(crest));
   float gust=.25+.75*smoothstep(.2,.72,patchLight.x*.7+patchLight.y*.3);
   vec3 wave=cos(phase)*resolved*gust;
   vec2 ripple=breeze*dot(wave,vec3(.0102,.0073,.005))
              +across*dot(wave,vec3(.002,-.0023,.0008));
   float keep=1.-shelter*(.92-.19*gust);
   slope=slope*keep+ripple*shelter;
   unresolved*=keep*keep;
 }
 float driftingGrain=.5,filament=.5;
 if(river>.5){
   // Two overlapping, bounded traces follow local bank shear without stretching forever.
   float tick=flowPhase/1.37+.24*n(q*.16);
   float a=fract(tick), k=floor(tick);
   vec2 drift=channel.xy*1.37;
   vec2 A=q-drift*a+vec2(17.,31.)*mod(k,64.);
   vec2 B=q+drift*(1.-a)+vec2(17.,31.)*mod(k+1.,64.);
   vec2 scale=vec2(1.38,2.13)/256.;
   // Tile offsets jump by design at a crossfade boundary. Derive LOD from
   // physical footprint, so hardware derivatives cannot expose those seams.
   float lod=max(0.,log2(footprint*2.1));
   vec4 rip=mix(seaNoise(A*scale,lod),seaNoise(B*scale,lod),smoothstep(0.,1.,a))-.5;
   vec2 ripple=rip.xy+.35*rip.zw;
   float fine=rip.z;
   // Fine aeration at changing seams. The grains themselves follow the current.
   vec2 fleckScale=vec2(8.7,5.6)/256.;
   float feather=max(0.,log2(footprint*5.7));
   vec4 fleck=mix(seaNoise(A*fleckScale,feather),seaNoise(B*fleckScale,feather),smoothstep(0.,1.,a));
   driftingGrain=fleck.x*.74+.26*fleck.y;
   if(speed>1.5){
     // Stretch flecks parallel to the main axis of the reach.
     filament=mix(seaNoise(vec2(A.x*1.8,A.y*.39)/256.,lod).w,
                  seaNoise(vec2(B.x*1.8,B.y*.39)/256.,lod).w,smoothstep(0.,1.,a));
   }
   float drive=amp*min(1.35,sqrt(length(velocity)));
   float band=1.-smoothstep(.15,.43,footprint);
   float swirl=smoothstep(.03,.46,length(sh.ba)*vortices);
   float wake=1.+.55*sh.g+.16*exp(-channel.z)+.68*swirl;
   // Swells alone cut a reflection into oily islands. A river carries short
   // ripples on top, in patches: ruffled where threads meet, glass over the
   // boils between them. What a pixel cannot resolve widens its reflection.
   float ruffled=mix(.25,1.,smoothstep(-.10,.16,rip.w+.4*rip.y));
   vec2 chop=(fleck.xy-.5+.6*(fleck.zw-.5))*ruffled;
   float seen=1.-smoothstep(.045,.17,footprint);
   slope=riverSlope*1.28+drive*wake*(ripple*.074*band+chop*.13*seen+vec2(.014,.032)*fine*(1.-smoothstep(.055,.20,footprint)));
   unresolved=.0011*drive*drive*wake*ruffled*(1.35-seen);
 }
 // Short overlapping backtraces reset before the flow can stretch
 // a ripple across an entire bend. At the sill use the actual face normal.
 float whitewater=0., plunge=0.;

 if(inland>.0){
    float age=fract(time*1.72);
    vec2 shift=reach.gb*.58;
    float lod=log2(max(1.,footprint*11.));
    vec4 r=mix(seaNoise((q-shift*age)*7./256.,lod),
               seaNoise((q-shift*(age-1.))*7./256.,lod),smoothstep(.0,1.,age));
    // A rapid is mostly clear water between slim tongues of foam.
    vec2 distorted=q+(.5-r.xy)*.076;
    vec2 uvA=distorted-shift*age,uvB=distorted-shift*(age-1.);
    vec3 cells=mix(seaNoise(uvA*29./256.,lod),
                   seaNoise(uvB*29./256.,lod),smoothstep(.0,1.,age)).rgb;
    float bubbles=seaNoise((distorted*91.+cells.xy*1.7)/256.,lod+.22).z;
    float churn=reach.a;
    vec2 incline=basinGradient;
    vec2 ripple=(r.xy-.5)*(.14+.88*churn)+.042*(r.zw-.5);
    slope=mix(slope,clamp(incline,vec2(-.83),vec2(.83))*.62+ripple,inland);
    plunge=smoothstep(.73,2.,length(incline))*inland;
    float vein=1.-smoothstep(.018,.126,abs(.58*r.w+.27*cells.g+.15*bubbles-.54));
    float lace=smoothstep(.41,.72,.36*r.z+.36*cells.r+.28*bubbles);
    float foamMask=smoothstep(.13,.74,churn+.5*(r.x-.51)+.25*(cells.b-.51));
    whitewater=foamMask*(.09+.84*vein*lace+.31*lace+.65*smoothstep(.63,.91,bubbles)*cells.b);
    whitewater*=1.-.83*plunge;
    slope+=inland*(.041+.35*churn)*(cells.xy-.5);
 }
 #ifndef WALL
 if(rain>.0){
   // A footprint can cover more than one crest. Integrate small ripples
   // into unresolved slope energy rather than drawing a bright outline.
   vec4 impact=texture2D(rainMap,plateUV(q));
   vec2 slopeRain=impact.xy-impact.zw;
   float resolved=1.-smoothstep(.028,.102,footprint);
   float impactStrength=1.-smoothstep(.26,1.14,amp)*.7;
   slope+=impactStrength*(slopeRain*resolved+.033*rain*(1.-smoothstep(.04,.115,footprint))*
        (seaNoise((q*6.37+vec2(4.,-6.)*time)/256.).ba-.5));
   unresolved+=.0018*rain*(1.-.73*resolved);
 }
 if(beach>.5 && depth<.52 && amp>.0 && footprint<.022) {
   // Capillary waves in the wash. A pair of crests travels with the
   // arriving wave, another reflects back. Use their actual normals
   // for both paths through the film and filter at screen resolution.
   vec4 pace=textureLod(hydroField,travelUV(q),0.);
   vec2 axis=pace.gb, along=vec2(-axis.y,axis.x);
   float phase=beachPhase(q,pace.r,time);
   vec2 st=vec2(dot(q,breeze),dot(q,vec2(-breeze.y,breeze.x)));
   vec2 shift=q+.056*axis*sin(phase);
   vec2 rind=seaNoise(shift*13.4/256.,0.).rg-.5;
   float t=st.x+.018*sin(13.*st.y+.95*time)+.012*rind.x;
   float c=cos(113.*t-19.8*time)+.61*cos(163.*(t-.29*st.y)-29.*time);
   float crossways=cos(77.*(st.y*.51+t)+14.4*time+.71*sin(26.*st.x+2.7*time));
   float r=min(1.,amp*2.7)*smoothstep(.0,.015,depth)*(1.-smoothstep(.15,.52,depth));
   float fine=1.-smoothstep(.004,.022,footprint);
   slope+=r*fine*(.069*rind+.018*c*breeze+.015*crossways*(axis+.68*along));
   unresolved+=.00037*r*(1.-fine);
 }
 float propeller=disturbedWater(q,depth,footprint,slope);
 #endif
 slope*=.71*mix(.48,1.,smoothstep(.05,2.1,depth));vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
 vec2 offset=(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xy*vec2(res.y/res.x,1.)
    *min(.18,depth*gl_FragCoord.w*1.53)*refractBed;
 #ifdef WALL
 vec2 cut=step(plateSpan.xy-.01,abs(q))*sign(q);
 N=normalize(vec3(cut.x,.0,cut.y));
 offset=vec2(0.,.006*sight.y);
 #endif
 float bg=lensRange.w/(lensRange.y-lensRange.z*texture2D(zbuf,uv).r);
 float path=clamp((bg-1./gl_FragCoord.w)*length(cameraPosition-pos)*gl_FragCoord.w,0.,45.);
 float apparent=path;
 #ifndef WALL
 float margin=plateMargin(q);
 float coverage=smoothstep(.0,min(10.,.68+depth*1.14),margin)*refractBed;
 // Snell implies L(real) = n * L(apparent) for the mean surface.
 float filmPath=beach*max(.0,pos.y-sea+.16*amp)/max(.09,sight.y);
 path+=max(.0,path-filmPath)*(${waterIndex}-1.)*coverage;
 // A near colony receives a smaller lateral shift than the much
 // deeper sand behind it. The on-axis slope response is (1 - 1/n).
 if(beach>.5) {
   float waterColumn=min(depth,max(.0,path)*max(.23,sight.y));
   offset*=mix(.84,.37,smoothstep(.19,.89,sight.y))*mix(.48,1.,waterColumn/max(.014,depth));
 }
 #endif
 vec2 away=(plateSpan.xy+sign(sight.xz)*q)/max(abs(sight.xz),vec2(.001));
 float exitDistance=min(away.x,away.y);
 vec2 ruv=uv+offset*smoothstep(0.,1.4,path);
 if(beach>.5 && amp>0. && refractBed>.0 && footprint<.02 && depth<.45) {
   // Snell at a rippled interface. In centimetres of water the shift
   // remains small, but is resolved when a pebble fills the frame.
   float down=min(depth,path*max(.18,sight.y));
   float under=smoothstep(.002,.047,down)*(1.-smoothstep(.18,.45,depth));
   float detailGain=under*(1.-smoothstep(.006,.02,footprint));
   ruv+=offset*detailGain*.52*(1.-smoothstep(.0,1.4,path));
 }
 vec4 raw=texture2D(opaque,ruv);
 vec3 receiver=vec3(ruv,texture2D(zbuf,ruv).r);
 if(receiver.z<gl_FragCoord.z||plateCoverage(raw.a)<.5){
    raw=texture2D(opaque,uv);
    receiver=vec3(uv,texture2D(zbuf,uv).r);
 }
 float scaleLight=1.;
 // On covered, solid pixels alpha can carry the direct-light fraction.
 vec3 sand=mix(water*.62,raw.rgb,plateCoverage(raw.a));
 if(shoalActive>.5){
   // A shadow belongs to the stream bed. The surface bends the rays
   // of the shallower fish less, and their light takes a shorter path.
   vec4 onBed=texture2D(shoalImage,ruv);
   if(onBed.a>0. && onBed.a<.32)sand*=1.-onBed.a;
   vec2 skinUV=uv+offset*min(.43,.39/max(.52,depth));
   vec4 animal=texture2D(shoalImage,skinUV);
   if(animal.a>.31){
     float d=texture2D(shoalDepth,skinUV).r;
     float bg2=lensRange.w/(lensRange.y-lensRange.z*d);
     float apparent2=max(.0,(bg2-1./gl_FragCoord.w)*length(cameraPosition-pos)*gl_FragCoord.w);
     float optical=apparent2*mix(1.,${waterIndex},refractBed);
     if(d>gl_FragCoord.z && d<.999999){
       float cover=smoothstep(.31,.82,animal.a);
       scaleLight=1.-.75*cover;
       receiver=mix(receiver,vec3(skinUV,d),cover);
       sand=mix(sand,animal.rgb,cover);
       apparent=mix(apparent,apparent2,cover);
       path=mix(path,min(path,optical),cover);
     }
   }
 }
 if(flux>.0){
   vec4 p=clipToGround*vec4(receiver*2.-1.,1.);
   vec3 stone=p.xyz/p.w;
   float waterDepth=clamp(sea+reach.r-stone.y,0.,12.);
   vec2 tilt=sun.xz*inversesqrt(${waterIndex * waterIndex - 1}+sun.y*sun.y);
   vec2 entry=stone.xz+waterDepth*tilt;
   vec2 gate=clamp(plateUV(entry),.002,.998);
   float lit=textureLod(rainMap,gate,max(.0,log2(footprint*6.))).a;
   lit=mix(lit,1.,smoothstep(-.4,.1,-plateMargin(entry)));
   float contrast;
   if(river>.5){
     // Distortion in a river follows the local velocity and hydraulic
     // gradients. At a bank there is neither marine swell nor ocean phase.
     vec3 lightRay=refract(-sun,N,1./${waterIndex});
     vec2 refracted=lightRay.xz/max(.01,-lightRay.y)+tilt;
     vec2 x=dFdx(q), y=dFdy(q);
     float old=abs(x.x*y.y-x.y*y.x);
     x+=dFdx(refracted)*waterDepth;
     y+=dFdy(refracted)*waterDepth;
     float spread=abs(x.x*y.y-x.y*y.x);
     contrast=clamp(old/max(.000001,spread)-1.,-.51,2.1);
   }else{
     vec2 field=texture2D(rainMap,entry/${span}.).rg*${limit}.;
     float blend=smoothstep(${planes[0]},${planes[1]},waterDepth);
     float exposure=mix(field.x,field.y,blend);
     // Resolve the narrow caustic folds. Avoid a glowing network
     // over the entire bottom where only weak gradients are present.
     contrast=clamp((exposure-1.)*(.92+.84*smoothstep(1.38,3.8,exposure)),-.49,4.1);
   }
   float focus=flux*lit*scaleLight*smoothstep(.048,.83,waterDepth)
              *(1.-smoothstep(4.5,10.,waterDepth));
   vec3 tint=mix(vec3(1.),vec3(1.36,1.,.79),lake*smoothstep(0.,2.,contrast));
   sand*=1.+focus*contrast*light*tint;
   if(beach>.5 && amp>0.) {
     // In a few centimetres of water the distant projection planes
     // cannot resolve the folds. Locally measure the change in area of
     // a bundle of refracted rays. Differentiate on the free surface,
     // not on the rock, so a depth edge cannot focus the sunlight.
     vec3 L=refract(-sun,N,1./${waterIndex});
     vec2 ray=L.xz/max(.01,-L.y);
     float reachDown=min(depth,max(.0,pos.y-stone.y));
     vec2 a=dFdx(q), b=dFdy(q);
     vec2 c=a+dFdx(ray)*reachDown, d=b+dFdy(ray)*reachDown;
     float width=abs(a.x*b.y-a.y*b.x);
     float area=abs(c.x*d.y-c.y*d.x);
     float local=clamp((width-area)/max(width*.55+area*.45,.000000003),-.42,1.35);
     float close=smoothstep(.011,.06,reachDown)*(1.-smoothstep(.14,.41,reachDown));
     float resolved=1.-smoothstep(.004,.016,footprint);
     sand*=1.+local*close*resolved*flux*lit*scaleLight*light*.69;
   }
 }
 vec3 transmit=exp(-absorb*path);
 // Downwelling daylight has already crossed the water before the return
 // trip to the lens. Snell compresses its zenith angle underwater.
 if(lake>.5){
   float down=max(.0,apparent*sight.y)*${waterIndex}/sqrt(${waterIndex * waterIndex - 1}+sun.y*sun.y);
   vec3 incident=exp(-absorb*down);
   sand*=mix(vec3(1.),incident,.35+.21*(1.-cloud)*day);
 }
 float lux=(.21+day*.79)*(1.-cloud*.49);
 // Over a pale shelf the same water is a brighter green than over the deep.
 vec3 body=mix(shallows,water,smoothstep(.5,8.,depth));
 vec3 col=mix(body*lux*(.61+.56*exp(-depth*.19)),sand*mix(vec3(.81,1.18,1.18),vec3(.96,1.,.96),amber),transmit);
 #ifdef WALL
 col=mix(col,water*lux*(.58+.18*n(q+pos.y)),1.-smoothstep(0.,6.,exitDistance));
 vec3 wall=water*lux*(.34+.44*exp(-max(.0,sea-pos.y)*.32))*(.8+.28*n(q*.5+pos.y*.17));
 // Light comes down in shafts where the shallows are brighter than the deep.
 float under=max(.0,sea-pos.y),across=dot(q,vec2(1.,-.35))+.42*under;
 float shafts=.72+.5*smoothstep(.25,.85,n(vec2(across*.3,time*.05)))*(.6+.8*n(vec2(across*.9,7.+time*.08)));
 vec3 gleam=max(shallows,water)-water;
 wall+=(gleam+.5*water*min(1.,8.*gleam.g))*lux*.8*shafts*exp(-under*.28);
 col=mix(col,wall,smoothstep(6.,16.,path));
 col+=.11*lux*exp(-max(.0,sea-pos.y)*3.)*vec3(.48,.86,.92);
 #endif
 vec3 ref=reflect(-sight,N);
 vec2 radiance=airToWater(N,sight,vec3(0.,1.,0.)*mat3(viewMatrix),polarizer);
 float fres=radiance.x;
 vec3 horizon=mix(vec3(.84,.9,.98),light,.37)*(.07+.93*day);
 float spec=max(dot(ref,sun),0.);
 // At sunset only rays near the sun see the warm horizon.
 // The opposite half of the sky remains blue in the same exposure.
 vec3 env;
 vec3 skyDome=mix(sky,vec3(.11,.26,.45)*(.23+.77*day),golden*(1.-smoothstep(.2,.94,spec)));
 if(staged>.5){
   vec3 far=mirroredSky(ref);
   horizon=mix(horizon,far,.6);
   skyDome=mix(skyDome,far,.45);
 }
 float glint=1./(1.+85.*unresolved);
 // Under the crowns the low key light never reaches the canal.
 float roofed=${side ? "1." : "1.-min(1.,petalFilm)*mix(.97,.6,day)"};
 if(roughSea<.5){
 env=mix(horizon,skyDome,smoothstep(.0,.68,ref.y));
 env=mix(env,horizon,(.15+cloud*.73)*smoothstep(.38,.72,n(ref.xz*8.+time*.016)));
 env+=roofed*light*beam*(1.-cloud)*(.22+.78*day)*(1.-.75*golden)*(pow(spec,610.*glint)*14.*glint+pow(spec,32.)*1.08);
 }else{
    float facing=clamp(dot(N,sight),.0,1.);
    float soft=.027+.36*pow(1.-facing,3.);
    fres=min(.64,soft+.13*fres/max(radiance.y,.0001))*radiance.y;
    float crestLight=smoothstep(-.43,1.27,pos.y-sea);
    vec3 sheet=mix(vec3(.005,.042,.078),vec3(.012,.19,.207),crestLight);
    float back=smoothstep(-.28,.6,-dot(N.xz,sun.xz));
    col=mix(col,sheet*lux*(.57+.74*back),.72*smoothstep(.35,6.,depth));
    env=mix(skyDome,horizon*(.62+.23*day),1.-smoothstep(-.05,.72,ref.y));
    env=mix(env,horizon,(.07+.39*cloud)*smoothstep(.34,.67,n(4.*ref.xz+time*.013)));
    col*=.89+.31*max(0.,dot(N,sun));
    env+=light*beam*(1.-cloud)*day*(.29*pow(spec,36.)+7.*glint*pow(spec,520.*glint));
 }
 #ifdef WALL
 fres=.035+.09*fres;
 col*=vec3(.48,.8,.91);
 col=mix(col,env,min(.84,fres));
 #else
 if(river>.5){
   // Broken reflections of the light sky, separated by the darker canopy.
   float gap=n(ref.xz*4.8+.008*time);
   float skyBand=smoothstep(.15,.65,ref.y+.16*(gap-.5));
   vec3 zenith=mix(vec3(.12,.32,.49),vec3(.31,.38,.45),cloud)*(.065+.935*day);
   env=mix(env,mix(horizon*(1.12+.25*gap),zenith,skyBand),.54);
   // Blossom closes most of the sky over a canal.
   float vault=1.-.5*min(1.,petalFilm);
   env+=horizon*(.47+.29*gap)*smoothstep(.07,.17,ref.y)*(1.-smoothstep(.21,.42,ref.y));
   env*=vault*mix(.55,1.,day);
   // Suspended fines attenuate the green bed even over a shallow shelf.
   float silt=smoothstep(.45,.56,absorb.r);
   vec3 body=mix(vec3(.014,.092,.093),vec3(.163,.138,.093),silt);
   col=mix(col,body*lux*(.91+.24*surf),mix(.72*smoothstep(.6,5.,depth),.91*(1.-exp(-2.2*path)),silt));
 }
 if(amp<.7||river>.5){
   vec4 reflected=banks(ref);
   // The reflection pass is premultiplied around fine blades and rocks.
   float shimmer=river>.5?1.:1.-.33*smoothstep(.23,.63,amp);
   // The LDR mirror stores the colours of diffuse surfaces. Preserve
   // the bright tail of daylight at grazing incidence in a clear lake.
   float exposure=lake*day*(1.-cloud)*smoothstep(.16,.88,beam);
   env*=1.+exposure*(.09+1.69*smoothstep(.22,.91,spec));
   if(petalFilm>0.&&day<.8){
     float broken=.35+1.1*n(vec2(q.x*1.1,q.y*4.2-time*.35));
     reflected.rgb+=lampColumns(ref,broken)*vec3(1.05,.5,.55)*(1.-smoothstep(.1,.8,day));
   }
   vec3 mirror=reflected.rgb*(1.+exposure*(.58+2.6*reflected.rgb));
   env+=shimmer*(mirror-reflected.a*env)*(1.-inland);
 }
 if(inland>.0){
   // The sea mirror clips at the datum. In an elevated pool, look for
   // the bank along the reflected ray from the actual local surface.
   float occlusion=0.;
   vec3 bankPoint=pos;
   for(int i=1;i<=5;i++){
     float d=.43*float(i*i);
     vec3 hit=pos+ref*d;
     float bankY=sea+textureLod(shore,nodeUV(hit.xz),0.).r;
     float solid=smoothstep(-.13,.14,bankY-hit.y);
     bankPoint=mix(bankPoint,hit,solid*(1.-occlusion));
     occlusion+=solid*(1.-occlusion);
   }
   vec4 onFilm=projectionMatrix*viewMatrix*vec4(bankPoint,1.);
   vec2 lookup=.5+.5*onFilm.xy/max(.01,onFilm.w);
   vec2 border=abs(lookup-.5);
   float visible=1.-smoothstep(.41,.5,max(border.x,border.y));
   vec3 shoreLight=textureLod(opaque,lookup,0.).rgb;
   vec3 wooded=mix(vec3(.073,.094,.069)*lux,shoreLight,.76*visible);
   env=mix(env,wooded,inland*occlusion);
 }
 if(golden>0.){
   float glow=roofed*beam*pow(max(0.,dot(ref,sun)),16.);
   env+=golden*light*(.005+.27*glow);
   vec2 shift=uv-.5;
   vec2 right=normalize(vec2(sight.z,-sight.x)+.0001);
   float pathX=dot(sun.xz,right);
   float sparkle=exp(-abs(shift.x-pathX*.39+dot(slope,right)*1.44)*24.);
   sparkle*=roofed*(.34+1.26*smoothstep(.15,.83,n(q*vec2(.73,3.)+time*.07)));
   col+=light*golden*sparkle*(.005+glow*1.41)*smoothstep(.0,.44,depth)*radiance.y;
 }
 vec2 grains=seaNoise((q*3.2+slope*3.-breeze*time*.94)/256.).xy;
 float grain=river>.5?driftingGrain:grains.x*.64+.36*grains.y;
 float foam=0.;
 if(roughSea<.5 && river<.5){
 // The offshore crest itself is transparent. Only a narrow
 // breaking front and the air it leaves in the history go white.
 foam=smoothstep(.57,.98,grain+surf*.38)*exp(-depth*.86)*min(1.,amp*1.5);
 foam+=exp(-depth*8.)*(.04+.72*grain)*min(1.,amp*1.6);
 foam*=.46+.47*smoothstep(.48,1.1,amp);
 }
 vec4 history=texture2D(froth,plateUV(q));
 vec2 bubbles=history.rg;

 if(bubbles.r>.004||bubbles.g>.01){
 vec4 passage=vec4(0.);
 if(river<.5)passage=texture2D(hydroField,travelUV(q));
 float washPhase=beachPhase(q,passage.r,time);
 vec2 advection=river>.5?velocity:mix(breeze*.52,passage.gb*(.37+.65*sin(washPhase)),1.-smoothstep(.15,2.,depth));
 float cycle=fract(river>.5?flowPhase:time*.67);
 if(river>.5)advection=channel.xy;
 vec2 turbulent=q+.11*slope;
 float lace=mix(n((turbulent-advection*(cycle-.5))*4.8),n((turbulent-advection*(fract(cycle+.5)-.5))*4.8),abs(2.*cycle-1.));
 lace=.56*lace+.29*grain+.15*n(q*18.+.4*advection);
 float churn=smoothstep(.47,.87,bubbles.r*.75+lace*.7)*smoothstep(.004,.24,bubbles.r);
 float residual=churn+.41*bubbles.g*smoothstep(.24,.74,lace);
 if(river<.5 && amp>.69){
   // White water is torn into discontinuous windrows at gale force.
   vec2 windFrame=vec2(dot(q,breeze),dot(q,vec2(-breeze.y,breeze.x)));
   vec2 rows=vec2(windFrame.x-.76*time,windFrame.y+.39*sin(windFrame.x*.5+time*.15));
   float strand=seaNoise(rows*vec2(.25,2.7)/256.).b;
   float spray=smoothstep(.17,.79,.51*lace+.27*strand+.22*grain);
   float openSea=smoothstep(.04,1.52,depth);
   residual*=mix(.21+.39*spray,.58+.55*spray,openSea);
   // As breakers collapse the lace stretches into thin downwind threads.
   float flying=smoothstep(.18,.95,2.*bubbles.r)*smoothstep(.47,.86,lace+.28*strand);
   residual+=openSea*flying*mix(.24,.62,smoothstep(1.,1.24,amp));
   residual+=smoothstep(.59,.98,strand+.18*grain)*bubbles.r*.49*smoothstep(.65,1.22,amp)*(.24+.76*openSea);
 }
 if(river>.5){
   float pockets=smoothstep(.19,.82,.77*lace+.23*grain);
   residual*=.31+.52*pockets;
   if(speed>1.5){
     // Leave patches of open water between strands.
     residual*=mix(1.,.24+.64*smoothstep(.30,.88,filament),smoothstep(1.5,2.4,speed));
   }
 }
 foam+=residual;
 }
 // No colour discontinuity at zero thickness. Let a broken return fringe
 // run over the visible sand, rather than drawing a white contour everywhere.
 float contactDepth=min(depth,path*max(.45,sight.y));
 float slice=min(depth,apparent*max(.18,sight.y));
 float pitch=length(vec2(dFdx(slice),dFdy(slice)))/max(.000015,footprint*.61);
 float intertidal=1.-smoothstep(.05,.81,contactDepth);
 vec4 shorePores=vec4(0.);
 if(river<.5 && intertidal>0.){
   vec2 poreCoord=(q*vec2(11.9,14.4)+slope*2.-breeze*time*.77)/256.;
   vec4 pores=beach>.5 ? seaNoise(poreCoord,log2(max(1.,footprint*13.))) : seaNoise(poreCoord);
   shorePores=pores;
   float lace=.39*pores.x+.24*pores.y+.37*grain;
   float lip=1.-smoothstep(.012,.10+.08*grain,contactDepth+.051*(pores.z-.5));
   float surge=smoothstep(-.02,.16,pos.y-sea+.075*grain);
   float broken=smoothstep(.34,.75,lace+.14*surge);
   float front=smoothstep(.68,1.16,amp)*surge;
   float sheets=lip*(.29+.75*surge)*mix(broken,.99,front)+smoothstep(.58,.8,lace)*intertidal*.53;
   sheets+=.62*front*(1.-smoothstep(.05,.35,contactDepth))*smoothstep(.20,.64,lace);
   float brokenEdge=.42+.61*smoothstep(.28,.74,lace+.095*grain);
   // Resolve holes in the sheet with the already filtered pore sample.
   float gaps=smoothstep(.26,.64,.65*pores.w+.35*pores.z);
   brokenEdge*=mix(.26,1.14,gaps);
   foam=(foam+min(1.,amp*2.1)*sheets)*mix(1.,spume*brokenEdge,intertidal);
 }
 col+=vec3(.033,.096,.10)*lux*bubbles.r;
 col*=mix(vec3(.68,.77,.94),vec3(1.),day);
 if(amp<.75&&lake<.5)col=mix(col,water*vec3(.98,1.29,1.15)*lux,.18*smoothstep(.11,.71,depth)*(1.-smoothstep(1.,5.,depth)));
 if(intertidal>0.){
   float wet=smoothstep(.0,mix(mix(.25,.125,beach),.085,lake),contactDepth);
   vec3 through=raw.rgb;
   if(beach>.5 && amp>0.){
     // No dry strip at the interface between the receding wash and the wave.
     through*=mix(vec3(1.),vec3(.78,.79,.80),smoothstep(.03,.93,history.a));
     float grazing=pow(1.-clamp(sight.y,0.,1.),4.);
     through=mix(through,sky*(.52+.47*day),(.008+.23*grazing)*history.b);
   }
   col=mix(through,col,wet);
   fres*=(.15+.85*wet);
   // An elevated submerged surface (pile, reef) shortens the optical
   // path but is not a beach. Keep a thin, broken fringe in front of it.
   float solid=smoothstep(.075,.27,depth-contactDepth)*(1.-smoothstep(.08,.38,contactDepth));
   foam*=smoothstep(.0,.032,contactDepth)*(1.-.84*solid);
   col*=1.-.29*solid;
   if(beach>.5 && amp>0. && spume>0. && footprint<.078) {
     vec3 hit=pos-sight*apparent;
     float height=textureLod(shore,nodeUV(hit.xz),0.).x+sea;
     vec4 wave=textureLod(hydroField,travelUV(q),0.);
     float phase=beachPhase(q,wave.r,time);
     float energy=spume*min(1.,amp*2.1);
     beachWash(col,foam,q,sight,footprint,slice,pitch,(1.-smoothstep(.26,.81,contactDepth)),history.b,phase,energy,lux,
        wave.gb,shorePores,grain,hit.y-height);
   }
   if(beach>.5){
     // Against a wall of rock there is no beach for the foam to lie on: the sea
     // rises and falls along it, white only here and there.
     float bed=texture2D(shore,nodeUV(q)).r;
     vec2 rise=vec2(texture2D(shore,nodeUV(q+vec2(.4,0.))).r,texture2D(shore,nodeUV(q+vec2(0.,.4))).r)-bed;
     foam*=1.-smoothstep(.25,.6,length(rise))*(.96-.5*smoothstep(.5,.72,.6*shorePores.x+.4*grain));
   }
   if(lake>.5){
     // At rest or in a breeze, read the dark wet edge and occasional pin
     // glint rather than an unbroken white outline of ocean wash.
     float lip=(1.-smoothstep(.019,.059+.017*grain,contactDepth));
     vec2 micro=seaNoise((q*33.1+slope*1.72)/256.).xy;
     float strip=1.-smoothstep(.002,.011,abs(contactDepth-.016+.009*(micro.y-.5)));
     float bead=smoothstep(.62,.85,.39*grain+.61*micro.x+.22*abs(slope.x));
     col*=1.-.65*lip;
     col+=vec3(.47,.55,.69)*lux*strip*bead*radiance.y;
   }
 }
 if(lake>.5)foam*=mix(.027,1.,smoothstep(.26,1.15,amp));
 if(inland>.0){
   foam=mix(foam,whitewater*spume,inland);
   float green=smoothstep(.01,1.24,path);
   col=mix(col,col*vec3(.65,.85,.58)+vec3(.002,.026,.008)*lux,green*.67*inland);
   col=mix(col,raw.rgb*vec3(.23,.39,.33),plunge*.92);
   float rim=smoothstep(.025,.16,path)*(1.-smoothstep(.16,.76,path));
   col*=1.-.28*rim;
   vec2 bedLight=seaNoise((q*5.7+slope*7.+.24*time)/256.).gb;
   vec2 folds=1.-smoothstep(vec2(.0),vec2(.093),abs(bedLight-.53));
   col+=vec3(.15,.23,.17)*lux*green*dot(folds,folds.yx+.14)*.23*(1.-reach.a);
   col+=vec3(.005,.028,.03)*lux*reach.a;
   fres=mix(fres,min(.32,fres+.018)*(1.-.84*plunge),inland);
   fres*=smoothstep(.002,.12,path);
   col=mix(raw.rgb,col,smoothstep(.003,.14,path));
   foam*=smoothstep(.002,.15,path);
 }
 boatWater(col,env,q,slope,grain,lux,radiance.y,depth,refract(-sight,N,1./${waterIndex}),propeller);
 col=mix(col,env,min(.98,fres));
 if(petalFilm>0.&&river>.5){
   vec4 carpet=petalCarpet(q,channel.xy,flowPhase,footprint,propeller*1.4);
   vec3 lit=lux*(.40+.62*radiance.y)*mix(vec3(.93,.96,1.06),vec3(1.),radiance.y);
   // By lamplight the petals sink into the dark water between the columns.
   float dusk=1.-smoothstep(.1,.8,day);
   lit*=mix(vec3(1.),vec3(.92,.6,.68),dusk);
   col=mix(col,carpet.rgb*lit,carpet.a*(.96-.4*dusk));
 }
 col=mix(col,mix(vec3(.51,.76,.79),vec3(.96,.994,1.),smoothstep(.0,.77,grain))*lux,clamp(foam,0.,1.));
 #endif
 if(inspect<.5)col=throughRain(col,pos,rain,day,cloud,sea);
 gl_FragColor=vec4(col,1.);
 }
 #include <colorspace_fragment>
 }`,
  });
}
