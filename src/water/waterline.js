import * as T from "three";
import { plateIn } from "../land/plate.mjs";
import { valveShape, valveFinish } from "../reef/valves.js";
import { bankShape } from "../land/bank-shapes.mjs";
import { stride, plotStride, fadeStart } from "../plants/riparian.mjs";
import { litPlane } from "../render/lit-plane";
import { throughWater } from "./refraction.mjs";
import { canopyShade, cacheSunFraction } from "../render/canopyLight";

// Expand the compact plot records on the GPU. The nearest patches have
// their full silhouette. As a detail shrinks it recedes into the ground
// before its plot is culled. The soil colour and contact remain at all scales.
function finish(kind, u) {
  const green = kind === "shoots",
    root = kind === "wood";
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: green || root ? T.DoubleSide : T.FrontSide,
  });
  mat.customProgramCacheKey = () => "shore-patch-" + kind;
  mat.onBeforeCompile = (s) => {
    for (const k of [
      "time",
      "sea",
      "hasCascade",
      "cascades",
      "airForce",
      "beach",
      "breeze",
      "res",
      "season",
      "snow",
      "noiseMap",
      "crownMatrix",
      "crownDepth",
      "canopyPower",
    ])
      s.uniforms[k] = u[k];
    s.vertexShader =
      `attribute vec4 site,aspectTint;
      uniform float time,airForce,sea,season,snow;
      uniform float hasCascade;
      uniform sampler2D cascades;
      varying float stage;
      uniform vec2 breeze,res;
      varying vec3 siteWorld;
    ` +
      s.vertexShader
        .replace(
          "#include <color_vertex>",
          `
      #include <color_vertex>
      vec3 dims=aspectTint.xyz;
      float c=cos(site.w),s=sin(site.w);
      mat2 rot=mat2(c,s,-s,c);
      vec3 p=position;
      float axial=-dot(viewMatrix*vec4(site.xyz,1.),vec4(0.,0.,1.,0.));
      float size=res.y*.5*abs(projectionMatrix[1].y)/max(.1,axial);
      float fade=smoothstep(${fadeStart[kind]},${green ? "14.,dims.y" : root ? "4.,dims.z" : "5.2,dims.x"}*size);
      vec3 pigment=mod(floor(aspectTint.w/vec3(65536.,256.,1.)),256.)/255.;
      float phase=fract(dot(site.xz,vec2(.389,4.156)));
      pigment=pow(pigment,vec3(2.2));
      stage=sea+(hasCascade>.5?texture2D(cascades,nodeUV(site.xz)).r:0.);
      float wet=1.-smoothstep(-.04,.26,site.y-stage);
      ${
        green
          ? `
      float bend=max(.0,p.y);
      float breezePhase=dot(site.xz,breeze)*.68-time*2.7;
      float drag=.74+.25*sin(breezePhase)+.16*sin(time*6.8+position.x*5.7);
      p.y*=fade*(1.-.86*snow);
      float scatter=.68+.41*phase+.33*dot(position.xz,vec2(c,s));
      p.y*=scatter;
      p.xz+=bend*vec2(.14*(phase-.5),.087*c);
      p*=dims;
      p.xz=rot*p.xz+.29*breeze*airForce*drag*bend*bend*dims.y;
      if(season>=3.)pigment=mix(pigment,vec3(1.1,.847,.449)*pigment.g,season==3.?.51:.86);
      pigment*=.73+.45*phase;
      `
          : root
            ? `
      float slender=1.-smoothstep(.021,.038,dims.z);
      float leaf=slender*smoothstep(-.044,-.01,dims.y);
      float bow=sin(3.141592*clamp(position.x,0.,1.));
      float curve=bow*dims.x*slender*(phase-.5)*.49;
      // Collapse the cross section, not the endpoints. Flattening only
      // the height left a little blade across the slope at the LOD cut.
      p=vec3(position.x*dims.x,
          position.x*dims.y+fade*dims.z*(position.y-.18*slender
          +bow*slender*(.39-leaf*.33)),
          fade*(position.z*dims.z*(1.+leaf*.73)+curve));
      p.xz=rot*p.xz;
      pigment*=.7+.51*phase;
      pigment*=1.-slender*.31*(1.-bow);
      dims.y=dims.z;
      `
            : `
      p.x += (.39*phase-.2)*p.y;
      p.y *= .87+.35*fract(17.37*phase);
      p*=dims; p.xz=rot*p.xz;
      p.y-=.81*dims.y*(1.-fade);
      pigment*=mix(vec3(.79+.51*phase),vec3(.362,.38,.375),wet);
      `
      }
      float snowy=smoothstep(.57,1.08,snow+.2*normal.y+.18*phase)*(1.-wet);
      vColor.rgb*=mix(pigment,vec3(.82,.87,.96),snowy);
      siteWorld=site.xyz+p;
    `,
        )
        .replace(
          "#include <beginnormal_vertex>",
          `
      #include <beginnormal_vertex>
      objectNormal=normalize(objectNormal/max(vec3(.01),dims));
      objectNormal.xz=rot*objectNormal.xz;
      ${green ? "objectNormal=normalize(vec3(objectNormal.x,.78+.3*abs(objectNormal.y),objectNormal.z));" : ""}
    `,
        )
        .replace("#include <begin_vertex>", "vec3 transformed=siteWorld;");
    s.fragmentShader =
      (green ? canopyShade : "") +
      `
      varying vec3 siteWorld;
      uniform sampler2D noiseMap;
      varying float stage;
      uniform float sea,beach;
    ` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      ${
        green
          ? ""
          : `
        vec2 st=(siteWorld.xz+siteWorld.y*vec2(.51,.89));
        vec3 fleck=texture2D(noiseMap,st*vec2(.39,.48)).rgb;
        diffuseColor.rgb*=.41+.74*fleck.g+.41*fleck.r;
        diffuseColor.rgb+=vec3(.076,.056,.029)*smoothstep(.77,.94,.33*fleck.b+.67*fleck.g);
        ${
          root
            ? ""
            : `
        if(beach>0.){
          vec3 mineral=texture2D(noiseMap,st*3.47+siteWorld.yz*1.52).rgb;
          float quartz=smoothstep(.72,.93,.66*mineral.g+.34*mineral.b);
          diffuseColor.rgb*=.57+.52*mineral.b+.37*mineral.r;
          diffuseColor.rgb+=vec3(.21,.178,.14)*quartz;
        }`
        }
      `
      }
    `,
        )
        .replace(
          "#include <lights_fragment_end>",
          `
      #include <lights_fragment_end>
      ${
        green
          ? `
        float beneath=canopyPower>0.?underLeaves(siteWorld,.91):0.;
        reflectedLight.directDiffuse*=1.-.93*beneath;
        reflectedLight.indirectDiffuse*=1.-.22*beneath;
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse+=.054*(1.-beneath)*diffuseColor.rgb*directionalLights[0].color;
        #endif`
          : root
            ? ""
            : `
          #if NUM_DIR_LIGHTS > 0
            vec3 halfway=directionalLights[0].direction+normalize(vViewPosition);
            halfway*=inversesqrt(max(.00001,dot(halfway,halfway)));
            float film=1.-smoothstep(-.06,.22,siteWorld.y-stage);
            float glimmer=pow(max(0.,dot(normal,halfway)),57.);
            reflectedLight.directDiffuse+=directionalLights[0].color*.082*glimmer*film;
          #endif`
      }
    `,
        );
  };
  // Only blades move and need leaf visibility in this pass. The cached
  // wood and gravel receive the projected moving canopy during composition.
  if (!green) cacheSunFraction(mat, u.cacheBeam);
  throughWater(litPlane(mat, u.solarDepth), u);
  return mat;
}
function scatter(kind, scene, u, coarse = false) {
  const blade = kind === "shoots";
  const valve = kind === "fans" || kind === "tellins";
  const mat = valve ? valveFinish(kind, u) : finish(kind, u);
  let geom, mesh, plane, survey, dirty;
  let capacity = 0;
  let shown = new Uint8Array(0);
  function reserve(count) {
    if (capacity >= count) return;
    if (mesh) {
      scene.remove(mesh);
      geom.dispose();
    }
    geom = valve ? valveShape(kind, coarse) : bankShape(kind, washed);
    capacity = Math.ceil((1.21 * count) / 256) * 256;
    plane = new T.InstancedInterleavedBuffer(
      new Float32Array(stride * capacity),
      stride,
    );
    plane.setUsage(T.DynamicDrawUsage);
    geom.setAttribute("site", new T.InterleavedBufferAttribute(plane, 4, 0));
    geom.setAttribute(
      "aspectTint",
      new T.InterleavedBufferAttribute(plane, 4, 4),
    );
    mesh = new T.Mesh(geom, mat);
    if (blade) mesh.layers.set(1);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.visible = false;
    scene.add(mesh);
  }
  const sphere = new T.Sphere();
  let washed = false;
  function set(data) {
    const rolled = kind === "gravel" && !!u.beach.value;
    if (rolled !== washed) {
      washed = rolled;
      capacity = 0;
    }
    survey = data;
    dirty = true;
    shown = new Uint8Array((data?.bounds.length ?? 0) / plotStride);
    if (mesh) mesh.visible = false;
  }
  function select(frustum, view, focal, active) {
    if (!survey || !active) {
      if (mesh) mesh.visible = false;
      return 0;
    }
    const { bounds, sites } = survey;
    let length = 0;
    for (let i = 0, k = 0; i < bounds.length; i += plotStride, k++) {
      const range = focal * bounds[i + 6];
      const centre = sphere.center.fromArray(bounds, i);
      sphere.radius = bounds[i + 3];
      const z = -(
        view[2] * centre.x +
        view[6] * centre.y +
        view[10] * centre.z +
        view[14]
      );
      // Every valve in a plot must project to less than 18 px before
      // its coarse mesh can replace the full profile. Never draw both.
      const small = valve && z > range * (fadeStart[kind] / 18) + sphere.radius;
      const visible = Number(
        small === coarse &&
          z < range + sphere.radius &&
          frustum.intersectsSphere(sphere),
      );
      if (shown[k] !== visible) dirty = true;
      shown[k] = visible;
      if (visible) length += bounds[i + 5] - bounds[i + 4];
    }
    if (mesh) mesh.visible = !!length;
    if (!length) {
      // Prepare the program and its reflection variant on the first frame
      // with data. An extreme edge of a plot can enter during an orbit.
      // Three sets up these bindings but issues no GL draw for zero instances.
      if (!mesh && sites.length) {
        reserve(1);
        geom.instanceCount = 0;
        mesh.visible = true;
      }
      return 0;
    }
    if (dirty) {
      reserve(length / stride);
      mesh.visible = true;
      let j = 0;
      for (let k = 0; k < shown.length; k++) {
        if (!shown[k]) continue;
        const a = bounds[k * plotStride + 4],
          b = bounds[k * plotStride + 5];
        plane.array.set(sites.subarray(a, b), j);
        j += b - a;
      }
      plane.clearUpdateRanges();
      plane.addUpdateRange(0, length);
      plane.needsUpdate = true;
      geom.instanceCount = length / stride;
      dirty = false;
    }
    return length / stride;
  }
  function settled() {
    if (mesh?.visible && geom.instanceCount === 0) mesh.visible = false;
  }
  return { set, select, settled };
}
export function bankDetails(scene, u, canvas) {
  const names = [
    "gravel",
    "shoots",
    "wood",
    "fans",
    "tellins",
    "fans",
    "tellins",
  ];
  const kinds = names.map((k, i) => scatter(k, scene, u, i >= 5));
  const shot = new T.Matrix4(),
    frustum = new T.Frustum();
  const field = u.rootMat.value;
  const empty = field.image.data;
  function set(data) {
    const [width, height] = data?.mass ? plateIn(u).map(256) : [256, 256];
    if (field.image.width !== width || field.image.height !== height)
      field.dispose();
    field.image = { data: data?.mass ?? empty, width, height };
    field.needsUpdate = true;
    for (let i = 0; i < names.length; i++) kinds[i].set(data?.[names[i]]);
  }
  function select(camera, active) {
    camera.updateMatrixWorld();
    shot.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(shot);
    const focal = 0.5 * u.res.value.y * camera.projectionMatrix.elements[5];
    const visible = kinds.map((k) =>
      k.select(frustum, camera.matrixWorldInverse.elements, focal, active),
    );
    canvas.dataset.margin = visible.slice(0, 3).join(",");
    canvas.dataset.valves = visible.slice(3).join(",");
  }
  function settled() {
    for (const k of kinds) k.settled();
  }
  return { set, select, settled };
}
