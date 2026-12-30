import * as T from "three";
import { itinerary } from "./itinerary.mjs";
import { wavePoint, hullWater } from "../render/material";

// This mesh belongs only to the technical view. The mirror, terrain,
// surface texture budget and shadow passes stay unchanged.
const vertex = `
uniform sampler2D shore,travel,d0,d1,d2;
uniform vec2 breeze;
uniform float time,amp,sea,river,roughSea,cssHeight;
attribute vec4 strand;
varying vec4 vLine;
varying float vUnit;
${wavePoint}
${hullWater}
void main() {
  vec2 q=position.xz;
  float depth=max(.01,-(viewMatrix*vec4(q.x,sea,q.y,1.)).z);
  float unit=clamp(2.*depth/(cssHeight*projectionMatrix[1][1]),.014,.18);
  float offset=position.y*7.5;
  vec2 n=vec2(-sin(strand.y),cos(strand.y))*strand.z;
  vec3 ray=normalize(cameraPosition-vec3(q.x,sea,q.y));
  float projection=dot(ray.xz,vec2(n.y,-n.x));
  float shortening=sqrt(max(.20,1.-projection*projection));
  // Keep the stroke legible at a low angle. Cap at 1.65 m on
  // each side in a distant view to avoid crossing a tight bend.
  float width=min(.22,unit*min(2.85,shortening/max(.12,abs(ray.y))));
  q+=n*(offset*width);
  // Undo the horizontal displacement so bends stay over the planned
  // coordinates. In a river the simulation displaces only the height.
  float crest;
  vec3 p=wavePoint(q,crest);
  if(river<.5) p=wavePoint(2.*q-p.xz,crest);
  p.xz=q;
  vec2 slope=vec2(0.);
  contactWithHull(p,slope);
  p.y+=.038;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  vLine=vec4(strand.x, offset, strand.zw);
  vUnit=min(.192,unit/shortening);
}`;
const fragment = `
uniform float gap,passed;
varying vec4 vLine;
varying float vUnit;
void main(){
  float along=vLine.x;
  float crossway=abs(vLine.y);
  float u=mod(along-passed+gap*.5,gap)-gap*.5;
  float arrow=max(abs(u/vUnit+.98*crossway)-1.12,crossway-4.9);
  float tooth=gap*.25;
  float dash=abs(mod(u+tooth*.5,tooth)-.5*tooth)-tooth*.265;
  float space=max(6.9*vUnit,tooth*.50)-abs(u);
  float trail=max(crossway-1.08,max(dash,space)/vUnit);
  float d=min(trail,arrow);
  float aa=clamp(fwidth(d),.55,1.9);
  float inside=1.-smoothstep(-.5*aa,.5*aa,d);
  float alpha=1.-smoothstep(1.-.5*aa,1.+.5*aa,d);
  if (vLine.w < .5) alpha*=smoothstep(.0,.48,along-passed);
  if(alpha<.005) discard;
  vec3 ink=vLine.z<0.?vec3(1.,.39,.025):vec3(.76,1.,.95);
  vec3 shade=mix(vec3(.006,.068,.075),ink,inside);
  gl_FragColor=vec4(shade,.91*alpha);
  #include <colorspace_fragment>
}`;

export function courseOverlay(scene, un, renderer) {
  let previous,
    strip,
    begun = 0;
  const gap = { value: 1 },
    passed = { value: 0 },
    cssHeight = { value: 1 };
  const paint = new T.ShaderMaterial({
    uniforms: { ...un, gap, passed, cssHeight },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  });
  return function show(state) {
    if (!state) {
      if (strip) strip.visible = false;
      return;
    }
    const { plan, distance } = state;
    if (plan !== previous) {
      previous = plan;
      const path = itinerary(plan);
      const geometry = new T.BufferGeometry();
      geometry.setAttribute(
        "position",
        new T.BufferAttribute(path.positions, 3),
      );
      geometry.setAttribute("strand", new T.BufferAttribute(path.strands, 4));
      geometry.setIndex(new T.BufferAttribute(path.indices, 1));
      if (strip) {
        strip.geometry.dispose();
        strip.geometry = geometry;
      } else {
        strip = new T.Mesh(geometry, paint);
        strip.frustumCulled = false;
        strip.layers.set(1);
        strip.renderOrder = 3;
        scene.add(strip);
      }
      gap.value = path.gap;
      begun = path.approach;
    }
    strip.visible = true;
    cssHeight.value = Math.max(1, renderer.domElement.clientHeight);
    passed.value = distance - begun;
  };
}
