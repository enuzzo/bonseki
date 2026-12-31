// What stands far behind the model, out of focus, as when a real one is
// photographed in a garden, by a lake or above a city. A panorama is looked up
// by the direction of the ray, so it turns with the camera, brightens the
// blurred edges of the model and strays in the glass like everything else.
import * as T from "three";
import { skyline } from "./weather.mjs";
import meadow from "./skies/meadow.webp";
import lake from "./skies/lake.webp";
import evening from "./skies/evening.webp";
import sea from "./skies/sea.webp";
import moonlit from "./skies/moonlit.webp";
import roofs from "./skies/roofs.webp";
import city from "./skies/city.webp";
import workshop from "./skies/workshop.webp";

// Each horizon by day, with a low sun and at night, and how bright it stands
// next to the model. Number 0 is the plain colour of the page.
const horizons = [
  null,
  { day: [meadow, 0.85], gold: [lake, 0.7], night: [evening, 0.5] },
  { day: [sea, 0.8], gold: [lake, 0.7], night: [moonlit, 0.5] },
  { day: [roofs, 0.4], gold: [lake, 0.7], night: [city, 0.8] },
  { day: [workshop, 1.25], gold: [workshop, 0.7], night: [workshop, 0.035] },
];
export const stages = [
  "Tinta unita",
  "Giardino",
  "Mare",
  "Città",
  "Laboratorio",
];

export const behind = `
uniform sampler2D skyA,skyB;
uniform vec4 skyMix; // share of the second, light of each, overcast
uniform float staged;
vec3 lit(vec3 v){
  // The picture stops at white; the place it was taken in did not.
  v=pow(v,vec3(2.2));
  float y=max(v.r,max(v.g,v.b));
  return v*(1.+3.*y*y*y*y*y*y);
}
vec3 backdrop(vec3 way,float turn){
  vec2 uv=vec2(atan(way.z,way.x)/6.2831853+turn,.5+asin(clamp(way.y,-1.,1.))/3.1415927);
  // The seam of the angle is not a seam of the picture: no derivatives there.
  vec3 a=lit(textureLod(skyA,uv,0.).rgb)*skyMix.y;
  if(skyMix.x>.001)a=mix(a,lit(textureLod(skyB,uv,0.).rgb)*skyMix.z,skyMix.x);
  float y=dot(a,vec3(.3,.55,.15));
  return mix(a,vec3(.9,.97,1.05)*mix(y,.62*skyMix.y,.55),.8*skyMix.w);
}
`;

export function backdrop(repaint) {
  const loaded = {};
  const blank = new T.DataTexture(new Uint8Array([90, 100, 110, 255]), 1, 1);
  blank.needsUpdate = true;
  const load = (url) => {
    if (loaded[url]) return loaded[url];
    const texture = new T.TextureLoader().load(url, repaint);
    texture.wrapS = T.RepeatWrapping;
    texture.generateMipmaps = false;
    texture.minFilter = T.LinearFilter;
    return (loaded[url] = texture);
  };
  const uniforms = {
    skyA: { value: blank },
    skyB: { value: blank },
    skyMix: { value: new T.Vector4(0, 1, 1, 0) },
    staged: { value: 0 },
  };
  return {
    uniforms,
    set(stage, light) {
      const horizon = horizons[stage];
      uniforms.staged.value = horizon ? 1 : 0;
      if (!horizon) return;
      const share = skyline(light);
      const [a, b] = ["day", "gold", "night"].sort(
        (x, y) => share[y] - share[x],
      );
      uniforms.skyA.value = load(horizon[a][0]);
      const both = share[b] > 0.001;
      if (both) uniforms.skyB.value = load(horizon[b][0]);
      uniforms.skyMix.value.set(
        both ? share[b] / (share[a] + share[b]) : 0,
        horizon[a][1],
        horizon[b][1],
        // Clouds pass over a landscape, not over a room.
        stage === 4 || share.night > 0.5 ? 0 : light.cloud,
      );
    },
  };
}
