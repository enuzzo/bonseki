import * as T from "three";
import { throughWater } from "../water/refraction.mjs";
import { litPlane } from "../render/lit-plane";
import { cacheSunFraction } from "../render/canopyLight";
import { fadeStart } from "../plants/riparian.mjs";
import { ribs } from "./valve-profile.mjs";
export { valveShape } from "./valve-shape.mjs";

export function valveFinish(kind, u) {
  const fan = kind === "fans";
  const mat = new T.MeshLambertMaterial();
  mat.customProgramCacheKey = () => "valve-" + kind;
  mat.onBeforeCompile = (s) => {
    const shared = `
   varying vec3 calcite, shellPoint, surface;
   varying float biasShell,submerged,closeUp;
   `;
    s.uniforms.res = u.res;
    s.uniforms.sea = u.sea;
    s.uniforms.noiseMap = u.noiseMap;
    s.vertexShader =
      shared +
      `
    attribute vec4 site,aspectTint;
    attribute vec3 growth;
    uniform vec2 res;
    uniform float sea;
   ` +
      s.vertexShader
        .replace(
          "#include <beginnormal_vertex>",
          `
     float c=cos(site.w), sn=sin(site.w);
     mat2 rot=mat2(c,sn,-sn,c);
     vec2 gradient=aspectTint.yz;
     float width=aspectTint.x;
     float side=sign(aspectTint.w);
     float reach=width*.5*res.y*abs(projectionMatrix[1].y)/max(.1,-(viewMatrix*vec4(site.xyz,1.)).z);
     float reveal=smoothstep(${fadeStart[kind]},5.2,reach);
     closeUp=smoothstep(6.,43.,reach);
     biasShell=fract(dot(site.xz,vec2(.839,2.073)));
     float aspect=.90+.19*fract(biasShell*3.1);
     float inflation=.91+.19*biasShell;
     vec3 shape=vec3(side,side*inflation,aspect);
     vec3 objectNormal=normal/shape;
     objectNormal.xz=rot*objectNormal.xz-gradient*objectNormal.y;
     objectNormal=normalize(objectNormal);
     shellPoint=position;
     surface=growth;
     calcite=pow(mod(floor(abs(aspectTint.w)/vec3(65536.,256.,1.)),256.)/255.,vec3(2.2));
   `,
        )
        .replace(
          "#include <begin_vertex>",
          `
     vec3 p=position*shape;
     if(side<0.)p.y+=${fan ? ".217" : ".178"}*inflation;
     if(growth.z< -1.5 && (side>0.||reach<61.||growth.x>.61+.40*biasShell))p=vec3(0.);
     p.y-=.302*(1.-reveal);
     p.xz=rot*p.xz;
     p.y+=dot(gradient,p.xz);
     vec3 transformed=site.xyz+width*p;
     submerged=1.-smoothstep(-.012,.269,transformed.y-sea);
   `,
        );
    s.fragmentShader =
      shared +
      `
     uniform sampler2D noiseMap;
     float bandpass(float phase){
       float scale=fwidth(phase);
       return sin(phase)*(1.-smoothstep(.75,3.8,scale));
     }
   ` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
     #include <color_fragment>
     vec2 shellPlane=shellPoint.xz+shellPoint.y*vec2(.36,.22);
     vec3 mottling=texture2D(noiseMap,shellPlane*.085+biasShell).rgb;
     vec3 shellCoarse=texture2D(noiseMap,shellPlane*.243+biasShell).rgb;
     vec3 shellFine=texture2D(noiseMap,shellPlane*1.14+biasShell).rgb;
     float inner=clamp(-surface.z,0.,1.);
     float exposed=min(abs(surface.z),1.);
     float t=surface.y;
     float u=surface.x;
     float lobe=bandpass(u*${(ribs * 2 * Math.PI).toFixed(6)}-1.5708);
     float arc=t+.013*mottling.g+.002*shellCoarse.r;
     float stepA=bandpass(arc*98.+3.3*mottling.r+7.*biasShell);
     float stepB=bandpass(arc*337.+25.*biasShell);
     float stepC=bandpass(arc*695.+38.*biasShell);
     float discolour=bandpass(arc*26.+6.*biasShell+2.*mottling.g);
     vec3 ivory=vec3(.923,.788,.613);
     vec3 flesh=calcite;
     ${
       fan
         ? `
       float channel=.5+.5*lobe;
       float hair=bandpass(u*501.+t*2.);
       float stripes=.46+.48*channel+.15*stepA-.092*discolour+.043*hair;
       float scuff=smoothstep(.70,.93,.8*shellCoarse.g+.2*shellFine.b);
       flesh*=vec3(1.,.845,.76)*(.65+.44*mottling.b+.35*stripes);
       flesh=mix(flesh,ivory,.26*pow(channel,2.)+.33*scuff+.12*smoothstep(.52,.9,mottling.r));
       flesh*=.66+.47*channel+.195*discolour;
       float flame=smoothstep(.43,.86,mottling.r*.62+shellCoarse.g*.38)*(.5+.5*bandpass(arc*19.+biasShell*4.));
       flesh=mix(flesh,vec3(.53,.113,.039)*(.28+.55*channel),.72*flame);
       flesh=mix(flesh,ivory*(.64+.32*shellCoarse.r),1.-smoothstep(.006,.245,t));
     `
         : `
       float lip=smoothstep(.77,1.,arc);
       flesh=mix(mix(calcite*calcite*1.08,ivory,.18),ivory*vec3(1.,.89,.59),lip);
       flesh*=1.+.17*discolour+.085*stepA;
     `
     }
     vec3 lining=mix(vec3(.85,.796,.70),calcite,.13+.4*pow(t,4.));
     lining=mix(lining,vec3(.72,.544,.495),smoothstep(.53,1.,mottling.b)*.6);
     lining*=.72+.24*t+.022*stepA;
     lining*=mix(vec3(1.,.844,.759),vec3(.92,.958,1.08),.5+.48*sin(6.283*(u+arc*.66+biasShell)));
     lining=mix(lining,vec3(.32,.147,.079),.29*pow(t,4.));
     vec3 shellLip=vec3(1.09,.934,.758)*(.84+.17*shellCoarse.g);
     lining=mix(lining,shellLip,smoothstep(.86,.99,t));
     lining=mix(lining,vec3(.39,.231,.135),.23*(1.-t)+.19*pow(1.-t,4.));
     flesh=mix(flesh,lining,inner);
     flesh=mix(ivory*.8,flesh,exposed);
     flesh*=.78+.28*shellCoarse.b+.22*shellFine.g+
                 (.064*stepA+.11*stepB+.071*stepC)*closeUp*(1.-.68*inner);
     flesh=mix(flesh,vec3(.91,.814,.70),.62*smoothstep(.974,1.005,t));
     float catchment=inner+smoothstep(.75,1.,t);
     float grain=smoothstep(.75,.86,.54*shellFine.r+.46*shellCoarse.b);
     flesh=mix(flesh,vec3(.81,.683,.53)*(.6+.65*shellFine.g),min(1.,grain*catchment));
     float hinge=${fan ? "0." : "1.-smoothstep(.2,1.,length((vec2(u,t)-vec2(.544,.97))*vec2(25.,11.)))"};
     flesh=mix(flesh,vec3(.22,.122,.034)*(.57+shellCoarse.g),hinge);
     if(surface.z< -1.5)flesh=vec3(.784,.612,.404)*surface.y;
     diffuseColor.rgb=flesh*(1.-.18*submerged);
   `,
        )
        .replace(
          "#include <lights_fragment_end>",
          `
     #include <lights_fragment_end>
     #if NUM_DIR_LIGHTS > 0
       vec3 halfVector=directionalLights[0].direction+normalize(vViewPosition);
       float sheen=pow(max(0.,dot(normal,halfVector*inversesqrt(max(.00001,dot(halfVector,halfVector))))),mix(56.,122.,submerged));
       float rimlight=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       vec3 glint=mix(vec3(1.),vec3(.92,.97,1.2),rimlight*inner);
       float glaze=1.-.92*step(1.5,-surface.z);
       float soft=pow(max(0.,dot(normal,halfVector*inversesqrt(max(.00001,dot(halfVector,halfVector))))),15.);
       reflectedLight.directDiffuse+=directionalLights[0].color*glaze*vec3(.13,.129,.124)*soft*inner;
       reflectedLight.directDiffuse+=directionalLights[0].color*glaze*glint*sheen*(.111+.131*submerged+.245*inner)*(.24+1.16*shellFine.r);
     #endif
   `,
        );
  };
  cacheSunFraction(mat, u.cacheBeam);
  throughWater(litPlane(mat, u.solarDepth), u);
  return mat;
}
