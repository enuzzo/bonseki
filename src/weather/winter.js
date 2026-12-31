import {
  plate,
  zenith,
  plateGLSL,
  plateInto,
  plateIn,
} from "../land/plate.mjs";
import * as T from "three";

// The snow column sees physical positions, never the positions bent through
// the water for the viewer. Draw this map only for a new set or a new roof.
export function snowSurvey(renderer, scene, u, cover) {
  let target,
    laid,
    top,
    depth,
    stale = true;
  u.snowMap = { value: null };
  return (changed, enabled) => {
    stale ||= changed;
    const p = plateIn(u);
    if (laid !== p) stale = true;
    if (!enabled || !stale) return;
    if (!target) {
      const [size] = plate().map(1536);
      top = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      top.position.y = 1;
      top.up.set(0, 0, -1);
      top.lookAt(0, 0, 0);
      depth = new T.MeshDepthMaterial({
        side: T.DoubleSide,
        colorWrite: false,
      });
      target = new T.WebGLRenderTarget(size, size, {
        format: T.RedFormat,
        depthTexture: new T.DepthTexture(size, size, T.UnsignedIntType),
      });
    }
    if (laid !== p) {
      laid = p;
      top.left = -(top.right = p.hx);
      top.bottom = -(top.top = p.hz);
      [top.position.y, top.far] = zenith(p);
      top.updateMatrixWorld();
      top.updateProjectionMatrix();
      target.setSize(...p.map(1536, 4096));
    }
    const original = scene.overrideMaterial,
      old = renderer.getRenderTarget();
    const update = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    try {
      cover(false);
      scene.overrideMaterial = depth;
      renderer.setRenderTarget(target);
      renderer.render(scene, top);
      u.snowMap.value = target.depthTexture;
      stale = false;
    } finally {
      cover(true);
      scene.overrideMaterial = original;
      renderer.setRenderTarget(old);
      renderer.shadowMap.needsUpdate = update;
    }
  };
}

export function seasons(uniforms, u) {
  uniforms.season = u.season || { value: 0 };
  uniforms.snow = u.snow || { value: 0 };
  uniforms.snowMap = u.snowMap || { value: null };
  plateInto(uniforms, u);
}
export const winter = `${plateGLSL}
uniform sampler2D snowMap;
uniform float season, snow;
float exposedSnow(vec2 uv, float limit){
 return step(limit,texture2D(snowMap,uv).r);
}
float settle(vec3 p,float y,float fleck,float mottling,float level,bool ground){
  if(snow<.002 || p.y<=level || y<.15)return 0.;
  // The roof may be 20 cm above a sill. A simple slope mask would also
  // coat the floors, the windowsills under the eave and furniture inside.
  vec2 uv=plateUV(vec2(p.x,-p.z));
  float drop=roofAt(snowMap,uv)-p.y;
  float clear=1.-smoothstep(.055,.105,drop);
  if(ground){
    // Wind and melt break the dead-straight silhouette projected by an
    // overhang. Keep the terrace itself sheltered, sample only the ground.
    vec2 gust=vec2(.285,.116)*(.38+snow);
    vec2 spread=gust*plateSpan.zw;
    vec2 across=vec2(-gust.y,gust.x)*plateSpan.zw;
    vec2 q=uv+.27*vec2(fleck-.5,mottling-.5)*plateSpan.zw;
    float limit=(plateSky.x-p.y-.34)/plateSky.y;
    float open=exposedSnow(q+spread,limit)+exposedSnow(q-spread,limit)+
               exposedSnow(q+across,limit)+exposedSnow(q-across,limit)+
               exposedSnow(q+spread+across,limit)+exposedSnow(q-spread-across,limit)+
               exposedSnow(q+spread-across,limit)+exposedSnow(q-spread+across,limit);
    clear=mix(clear,open*.125,.85);
    clear=smoothstep(.04,.91,clear+(.13+.27*(1.-snow))*(mottling-.5));
  }
  float dry=smoothstep(.02,.23,p.y-level+.085*(mottling-.5));
  float threshold=.23+.47*(1.-y)+.34*(mottling-.5)+.19*(fleck-.5);
  return clear*dry*smoothstep(.26,.65,y+.09*(fleck-.5))*
    smoothstep(0.,.12,snow)*smoothstep(threshold-.16,threshold+.14,snow);
}
float driftCover(vec3 p,float y,float fleck,float mottling,float level){
  return settle(p,y,fleck,mottling,level,false);
}
vec3 firn(float fleck,float mottling){
 return mix(vec3(.693,.756,.827),vec3(.895,.928,.967),.63*mottling+.37*fleck);
}
`;
