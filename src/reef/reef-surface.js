import * as T from "three";
import { skinSide } from "./reef-skin.mjs";
import { tactile } from "../render/material";

// Every colony shares the same texture and shader. Model space for the
// growth pattern, world space for encrustation. Both stay on the reef
// as the refracted view moves across the surface.
export function reefSurface(u) {
  const pattern = new T.DataTexture(null, skinSide, skinSide);
  pattern.wrapS = pattern.wrapT = T.RepeatWrapping;
  pattern.magFilter = T.LinearFilter;
  pattern.minFilter = T.LinearMipmapLinearFilter;
  pattern.generateMipmaps = true;
  const material = new T.MeshStandardMaterial({
    roughness: 0.89,
    side: T.DoubleSide,
  });
  material.customProgramCacheKey = () => "coral-limestone-5";
  material.onBeforeCompile = (s) => {
    s.uniforms.growthPattern = { value: pattern };
    s.uniforms.mineralField = u.mineralField;
    s.uniforms.noiseMap = u.noiseMap;
    s.uniforms.grainPower = u.grainPower;
    s.vertexShader =
      `attribute vec4 corallite;
       varying vec4 tissue;
       varying vec4 reefP;\n` +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
       #include <begin_vertex>
       vec3 origin=instanceMatrix[3].xyz;
       tissue=corallite;
       tissue.xy+=origin.xz*vec2(.831,.271);
       reefP=vec4((instanceMatrix*vec4(position,1.)).xyz,position.y);
       `,
      );
    s.fragmentShader =
      tactile +
      `uniform highp sampler3D mineralField;
      uniform sampler2D noiseMap,growthPattern;
      varying vec4 tissue,reefP;\n` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      vec3 pointOnReef=reefP.xyz;
      vec2 rockUV=pointOnReef.xz+pointOnReef.y*vec2(.36,.79);
      vec3 patina=texture2D(noiseMap,rockUV*.176).rgb;
      vec3 dust=texture2D(noiseMap,rockUV*.751).rgb;
      float mode=tissue.z, age=tissue.w;
      vec2 chart=tissue.xy+.008*(patina.rg-.5);
      float polish=0.;
      float calcium=0.;
      float holes=0.;
      if(mode<.5) {
        // Cups follow the sides of each branch. A planar projection
        // alone stretches them into bands on the turning shoots.
        vec3 weight=inverseTransformDirection(vNormal,viewMatrix);
        weight*=weight;
        weight*=weight;
        weight/=dot(weight,vec3(1.));
        vec3 p=pointOnReef*6.18+.051*(patina-.5);
        vec3 pores=vec3(texture2D(growthPattern,p.yz).b,
                        texture2D(growthPattern,p.zx).b,
                        texture2D(growthPattern,p.xy).b);
        float cup=dot(weight,pores);
        float lip=smoothstep(.48,.78,cup);
        float fresh=smoothstep(.826,1.,age+.055*(dust.r-.5));
        vec3 bark=diffuseColor.rgb*vec3(1.78,1.08,.61)*(.59+.94*age);
        diffuseColor.rgb=mix(bark,vec3(1.09,.92,.68),fresh);
        diffuseColor.rgb*=(.68+.46*patina.r+.18*dust.b)*(.23+1.44*cup);
        diffuseColor.rgb+=vec3(.79,.57,.32)*lip*(.64+.26*age);
        calcium=.021*cup+.0031*dust.g;
        polish=.13*lip;
      }else if(mode<1.5) {
        vec4 pores=texture2D(growthPattern,chart*7.9+.49*(patina.rg-.5));
        float bud=smoothstep(.41,.78,pores.b);
        float fringe=age+.11*(patina.g-.5)+.18*(pores.b-.45);
        float rim=smoothstep(.945,1.065,fringe);
        diffuseColor.rgb*=vec3(1.21,.78,.62)*(.17+.5*age+.32*patina.g+.19*dust.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.81,.63),.96*rim);
        diffuseColor.rgb=diffuseColor.rgb*(.27+1.32*pores.b)+vec3(.49,.39,.255)*bud;
        calcium=.022*pores.b+.0044*patina.b+.012*rim;
        polish=.18*rim;
      }else if(mode<2.5) {
        vec4 wall=texture2D(growthPattern,chart*1.05);
        vec4 septa=texture2D(growthPattern,chart*5.05);
        // The narrow trough between adjoining walls is darker than
        // the smaller channel atop a wall. Alpha measures local shelter.
        float rise=smoothstep(.21,.72,wall.r);
        float groove=smoothstep(.693,.879,wall.r);
        float ridge=rise-.28*groove;
        float divide=1.-smoothstep(.0,.213,abs(wall.r-.64));
        float crown=(.13+.92*age)*(.75+.43*patina.r);
        float depth=wall.a*(1.-.64*rise);
        float shelter=1.-.57*smoothstep(.095,.8,depth);
        float tooth=1.-smoothstep(.033,.26,septa.g);
        diffuseColor.rgb*=vec3(1.47,.94,.55)*crown*(.53+.57*ridge+.16*tooth);
        diffuseColor.rgb+=vec3(.132,.093,.042)*divide*crown*(.42+.68*tooth);
        diffuseColor.rgb*=shelter;
        calcium=.032*ridge-.008*depth+.0038*tooth+.0031*septa.b;
        polish=.15*ridge;
      }else if(mode<3.5) {
        float diameter=length(fwidth(tissue.xy));
        float farWeb=smoothstep(.005,.021,diameter);
        vec4 net=texture2D(growthPattern,chart*3.89);
        // Merge the smallest lacunae into larger openings when individual
        // filaments cover less than a pixel. Both grids travel with the fan.
        vec4 mesh=texture2D(growthPattern,chart*1.21);
        vec4 wide=texture2D(growthPattern,chart*.61);
        float gap=mix(net.g,mesh.g,.92*farWeb);
        gap=mix(gap,wide.g,smoothstep(.025,.056,diameter));
        float lace=1.-smoothstep(.047,.285,gap);
        float tip=smoothstep(.8,1.,age);
        float hole=smoothstep(.165,.52,gap+tip*.038+farWeb*.029);
        holes=hole*(1.-smoothstep(.084,.164,diameter));
        diffuseColor.rgb*=vec3(1.09,.91,.97)*(.47+.62*lace+.43*dust.r);
        diffuseColor.rgb+=vec3(.095,.062,.105)*lace+vec3(.29,.169,.093)*tip*max(0.,net.b-.41);
        diffuseColor.rgb*=1.-.64*hole;
        calcium=.0036*lace+.0045*net.b;
        polish=.09*lace;
      }else if(mode<4.5) {
        vec4 slab=texture(mineralField,pointOnReef*1.27+.11*(patina-.5));
        vec4 stone=texture(mineralField,pointOnReef*3.54);
        float hollow=1.-smoothstep(.10,.293,slab.g+.26*(dust.r-.5));
        float moss=smoothstep(.49,.82,slab.r*.39+.38*patina.b+.28*stone.b);
        float chips=smoothstep(.65,.82,.29*stone.r+.49*patina.r+.31*dust.b);
        float encrust=smoothstep(.47,.95,.45*slab.b+.31*dust.g+.24*patina.g);
        float recess=.35+.82*smoothstep(-.075,.26,reefP.w);
        vec3 base=mix(diffuseColor.rgb,vec3(.128,.113,.021),moss*.89);
        base=mix(base,vec3(.32,.058,.021),encrust*.66);
        diffuseColor.rgb=(base*(.17+.79*stone.a+.59*patina.b+.45*dust.b)+vec3(.57,.34,.15)*chips)*recess*(1.-.53*hollow);
        calcium=.024*slab.a-.013*hollow+.014*stone.r+.011*chips+.005*dust.r;
      }else {
        diffuseColor.rgb*=vec3(1.66,.83,.94)*(.56+.72*age+.36*patina.g);
        calcium=.0028*dust.r;
      }
      if(mode<3.5 || mode>4.5) diffuseColor.rgb*=vec3(1.59,1.08,.96);
      if(mode<2.5 || mode>4.5) {
        float crust=(1.-smoothstep(.02,.23,reefP.w))*smoothstep(.22,.67,.59*dust.g+.41*patina.b);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.068,.035)*(.34+dust.r),.72*crust);
        calcium+=.007*crust;
      }
      diffuseColor.rgb*=.66+.4*smoothstep(.045,.28,reefP.w);
      `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
      #include <normal_fragment_maps>
      roughnessFactor-=polish;
      normal=tactileNormal(-vViewPosition,normal,calcium,.81);
      if(holes>.54)discard;
      `,
        );
  };
  return {
    material,
    install(data) {
      pattern.image.data = data;
      pattern.needsUpdate = true;
    },
  };
}
