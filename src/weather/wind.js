import { seasonOfPlant } from "../plants/foliage-year";
import { canopyShade, solarShadow } from "../render/canopyLight";
import * as T from "three";
import { plateGLSL, plateInto } from "../land/plate.mjs";
import { scales, pineNormal } from "../plants/pine-bark";
import { shoots } from "../plants/shoots";
import { skin } from "../render/surfaces";

// One gust field in world space. Apply its displacement back in local
// coordinates so the same motion reaches the film, the mirror and shadows.
// A fixed root, slow crown and much faster terminal foliage.
function air(material, uniforms, mode) {
  material.customProgramCacheKey = () => "branch-wind-" + mode;
  const tree = mode === "tree" || mode === "shoot";
  const palm = mode === "palm";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = uniforms.time;
    shader.uniforms.airDir = uniforms.breeze;
    shader.uniforms.airForce = uniforms.airForce;
    const weight = tree
      ? "float bend=clamp(treeP.y,0.,1.);float flutter=bud<0.?max(0.,-1.-bud):bud;"
      : palm
        ? "float bend=clamp(position.x,0.,1.);float flutter=bend*bend*1.6;"
        : "float bend=clamp(position.y,0.,1.);float flutter=bend*bend*.71;";
    shader.vertexShader =
      (tree ? "attribute float bud; varying float spray;\n" : "") +
      "uniform float seconds,airForce;uniform vec2 airDir;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      ${tree ? "spray=step(0.,bud)*(phenology.x==4. && season<1.5 ? 2.:1.);" : ""}
      ${mode === "tree" ? "if (phenology.x==5.) spray=-phenology.y; else if(phenology.x==4.&&bud<0.) spray=-.12-.36*phenology.y;" : ""}
      ${weight}
      vec3 site = instanceMatrix[3].xyz;
      vec3 branch=(instanceMatrix*vec4(transformed,1.)).xyz;
      vec2 across=vec2(-airDir.y,airDir.x);
      float wave=dot(site.xz,airDir)*.47-seconds*2.7;
      float wisp=dot(site.xz,across)*.53+sin(wave*.37+seconds*.5);
      float gust=.55+.19*sin(wave)+.21*sin(wave*.71+2.2*wisp)+.16*cos(wisp+1.51*wave);
      float movement=sin(9.7*seconds+.58*wave+dot(branch,vec3(3.9,1.3,1.9)));
      float amplitude=airForce*length(instanceMatrix[1].xyz);
      vec2 drift=airDir*(${palm ? ".086" : tree ? ".033" : ".13"}*bend*bend*gust)
                  +across*(.009*bend*bend*sin(wave+wisp)+.004*flutter*movement);
      vec3 offset=amplitude*vec3(drift.x,flutter*${palm ? ".026" : ".006"}*movement,drift.y);
      mat3 invBasis=transpose(mat3(instanceMatrix));
      transformed+=(invBasis*offset)/max(vec3(.0001),vec3(
        dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
        dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),
        dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));`,
      );
    if (!material.isMeshDepthMaterial) {
      for (const k of [
        "canopyPower",
        "crownDepth",
        "crownMatrix",
        "solarDepth",
      ])
        shader.uniforms[k] = uniforms[k];
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <shadowmap_pars_fragment>",
        solarShadow,
      );
      shader.vertexShader =
        "varying vec3 budAt;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "budAt=branch+offset;\n#include <project_vertex>",
        );
      shader.fragmentShader =
        canopyShade +
        "varying vec3 budAt;\n" +
        shader.fragmentShader.replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
           float mass = canopyPower>.0?underLeaves(budAt,.8)*smoothstep(.0,.28,canopyPower):0.;
           reflectedLight.directDiffuse*=1.-mass*.964;
           reflectedLight.indirectDiffuse*=1.-mass*.159;`,
        );
    }
    if (mode === "grass" && !material.isMeshDepthMaterial) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "reflectedLight.indirectDiffuse*=1.-mass*.159;",
        `reflectedLight.indirectDiffuse*=1.-mass*.31;
        #if NUM_DIR_LIGHTS > 0
          vec3 from=directionalLights[0].direction;
          float rear=max(.0,dot(-normalize(vViewPosition),from));
          float turn=clamp(.65-.51*dot(normal,from),.0,1.);
          float transmitted=(.099+.219*rear*rear*rear)*turn*(1.-.94*mass);
          reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*
            vec3(1.,.98,.61)*transmitted;
        #endif`,
      );
    }
    if (tree && !material.isMeshDepthMaterial) {
      shader.uniforms.skins = uniforms.skins ?? { value: null };
      shader.uniforms.skinned = uniforms.skinned ?? { value: 0 };
      shader.uniforms.streetGlow = uniforms.streetGlow;
      shader.uniforms.streetDay = uniforms.day;
      shader.uniforms.streetRooms = uniforms.litRooms;
      shader.uniforms.streetPaper = uniforms.lanterns;
      shader.uniforms.streetRain = uniforms.rain;
      shader.uniforms.streetSea = uniforms.sea;
      plateInto(shader.uniforms, uniforms);
      shader.fragmentShader =
        plateGLSL +
        "uniform highp sampler3D streetGlow; uniform float streetDay,streetRooms,streetPaper,streetSea,streetRain;\n" +
        shader.fragmentShader.replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
           if(streetDay<.81 && textureSize(streetGlow,0).z>1){
             float cells=.5*float(textureSize(streetGlow,0).z);
             float h=budAt.y-streetSea;
             vec3 uvw=vec3(plateUV(budAt.xz),.5*clamp(h,.5,cells-.5)/cells);
             vec3 flux=texture(streetGlow,uvw).rgb;
             vec3 axis=(texture(streetGlow,uvw+vec3(0.,0.,.5)).rgb*255.-128.)/127.;
             float twilight=streetRooms*streetPaper*(1.-smoothstep(.05,.81,streetDay));
             float local=twilight*(1.-smoothstep(cells-1.5,cells,h));
             vec3 nv=inverseTransformDirection(normal,viewMatrix);
             vec3 look=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
             float facing=dot(nv,axis);
             float flower=step(1.5,spray),leaf=step(.5,spray);
             float pass=.108+.065*leaf+.064*flower;
             // Bark is solid: it takes the lanterns as the railings do.
             pass+=.2*(1.-leaf);
             float thin=pass+(.59+.36*(1.-leaf))*max(.0,facing)+(.15+.18*flower)*max(.0,-facing)*leaf;
             float level=max(flux.r,max(flux.g,flux.b));
             float spread=.38+.84*sqrt(level);
             vec3 tint=flux*.405+vec3(dot(flux,vec3(.117,.18,.072)));
             vec3 bounce=diffuseColor.rgb*tint*thin*spread;
             float rim=max(.0,1.-abs(dot(nv,look)));
             vec3 halfway=axis+look;
             float spec=abs(dot(nv,halfway))*inversesqrt(dot(halfway,halfway)+.024);
             // The feathered edge of a translucent petal transmits the
             // lantern colour. Moisture adds a separate grazing highlight.
             float margin=flower*(1.-smoothstep(.28,.72,sampledDiffuseColor.a));
             float specular=.91*pow(spec,22.);
             float sheen=streetRain*(rim*rim*rim*(.028+.168*flower)+specular);
             vec3 glint=sqrt(flux)*sheen*(.18+.65*flower);
             reflectedLight.indirectDiffuse+=(bounce+glint+margin*tint*.306)*local;
           }`,
        );

      shader.fragmentShader =
        "varying float spray;\n" +
        (mode === "tree" ? skin + scales : "") +
        shader.fragmentShader
          .replace(
            "#include <map_fragment>",
            `#include <map_fragment>
          diffuseColor.rgb/=max(.08,diffuseColor.a);
          ${
            mode === "tree"
              ? `
          float plate=0.;
          if(spray<-.5){
            vec4 bark=pineBark(vMapUv,floor(-spray+.5),sampledDiffuseColor.rgb);
            diffuseColor.rgb=bark.rgb;
            plate=bark.a;
          }
          `
              : ""
          }
          float barkRise=0.;
          ${
            mode === "tree"
              ? `
          bool cherry=spray>-.5&&spray<-.1&&skinned>.5;
          if(cherry){
            // Scanned from a real one: satin rings of pores, torn lengthwise.
            // Round the bole they follow its own skin, twice about it; on a
            // limb the sides of the world share the picture.
            vec4 seen=skinRound(budAt,inverseTransformDirection(normalize(vNormal),viewMatrix),11);
            if(spray<-.125){
              vec2 cell=(vec2(vMapUv.x,1.-vMapUv.y)*4.-3.-.085)/.83;
              vec2 q=vec2((cell.x-.529)/.471*2.+cell.y*1.1,cell.y*7.4);
              seen=skinRead(q,11.,cell.y*1.9,dFdx(q),dFdy(q));
              seen=vec4(mix(vec3(1.),seen.rgb*2.,skinned),skinDeep[11]*skinned*(seen.a-.5));
            }
            vec3 out3=inverseTransformDirection(normalize(vNormal),viewMatrix);
            // Grey with age, lichen in patches, moss where rain rests and at
            // the foot; the folds keep their shade and the red of new bark.
            vec3 age=skinRound(budAt*.31+4.,out3,11).rgb,spots=skinRound(budAt*.8+1.7,out3,6).rgb;
            float fold=clamp((-spray-.12)/.36,0.,1.);
            // A scan is lit evenly; pores and splits hold their own shade.
            seen.rgb*=clamp(dot(seen.rgb,vec3(.3,.55,.15))*1.15,.35,1.5);
            float grey=dot(seen.rgb,vec3(.3,.55,.15));
            vec3 wood=mix(vec3(grey),seen.rgb,.72)*mix(vec3(1.12,1.08,1.02),vec3(.8,.8,.82),smoothstep(.8,1.25,age.g));
            float lichen=smoothstep(1.02,1.3,spots.g*age.r)*(1.-fold);
            wood=mix(wood,vec3(2.3,2.55,2.2)*(.55+.45*grey),.5*lichen);
            float damp=smoothstep(.25,.95,out3.y)*smoothstep(.7,1.15,spots.r);
            wood=mix(wood,vec3(.75,1.02,.34)*grey,.6*damp);
            wood*=mix(vec3(1.),vec3(.34,.25,.21),fold);
            diffuseColor.rgb=wood;
            barkRise=seen.a*2.2;
          }
          if(!cherry)`
              : ""
          }
          if(spray<.5 && vMapUv.x>.875) {
            // Dark horizontal cuts and the small sun-facing lip above them.
            // The skeleton spans one atlas cell even on the tallest
            // trunk. Mirror a finer band inside its own padded region.
            vec2 tile=(vMapUv-vec2(.883,.022))*vec2(21.,27.);
            vec2 fineUv=vec2(.884,.023)+abs(fract(tile*.5)*2.-1.)*vec2(.092,.203);
            vec3 grain=texture2D(map,fineUv).rgb;
            diffuseColor.rgb*=clamp((grain-.52)*1.68+1.12,.52,1.88);
          }
          `,
          )
          .replace(
            "reflectedLight.indirectDiffuse*=1.-mass*.159;",
            `if(spray>.5) {
              reflectedLight.indirectDiffuse*=1.-mass*.266;
              #if NUM_DIR_LIGHTS > 0
                vec3 sunDirection=directionalLights[0].direction;
                float rear=max(.0,dot(-normalize(vViewPosition),sunDirection));
                float turn=clamp(.51-.59*dot(normal,sunDirection),0.,1.);
                // Forward scatter in the thin, backlit borders. The
                // primary and canopy shadows still occlude the direct sun.
                float through=(.038+.224*rear*rear*rear)*turn*(1.-mass*.86);
                reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*
                  vec3(1.,.89,.71)*through;
              #endif
            } else reflectedLight.indirectDiffuse*=1.-mass*.159;`,
          )
          .replace(
            "#include <normal_fragment_begin>",
            `#include <normal_fragment_begin>
          if(spray>.5)normal=normalize(vNormal);
          ${mode === "tree" ? pineNormal + "\nif(cherry)normal=bumped(-vViewPosition,normal,vec2(dFdx(barkRise),dFdy(barkRise)));" : ""}`,
          )
          .replace(
            "#include <opaque_fragment>",
            `
          // On an antialiased edge the vertex colour is extrapolated and can
          // fall below zero: the shoulder would turn it into a spark.
          outgoingLight=max(outgoingLight,vec3(0.));
          if(spray>1.5) {
            // Shoulder for sunlit white petals. Preserve detail and hue
            // as direct + transmitted irradiance approaches paper white.
            float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
            const float knee=.49;
            float k=max(peak-knee,0.);
            outgoingLight*=(min(peak,knee)+.495*k/(k+.495))/max(peak,.00001);
          }
          #include <opaque_fragment>`,
          );
    }
    seasonOfPlant(shader, uniforms, mode, material.isMeshDepthMaterial);
  };
  return material;
}
export function movingLeaves(uniforms) {
  const atlas = shoots();
  const settings = { map: atlas, alphaTest: 0.285, side: T.DoubleSide };
  const canopy = air(
    new T.MeshLambertMaterial({ ...settings, vertexColors: true }),
    uniforms,
    "tree",
  );
  function frond(mode) {
    return air(
      new T.MeshStandardMaterial({
        roughness: 0.71,
        side: T.DoubleSide,
        vertexColors: true,
      }),
      uniforms,
      mode,
    );
  }
  function depth(mode, options = {}) {
    return air(
      new T.MeshDepthMaterial({
        colorWrite: false,
        side: T.DoubleSide,
        ...options,
      }),
      uniforms,
      mode,
    );
  }
  return {
    canopy,
    palm: frond("palm"),
    grass: frond("grass"),
    terminals: air(
      new T.MeshLambertMaterial({ ...settings, vertexColors: true }),
      uniforms,
      "shoot",
    ),
    terminalShadow: depth("shoot", settings),
    treeShadow: depth("tree", settings),
    palmShadow: depth("palm"),
    grassShadow: depth("grass"),
  };
}
