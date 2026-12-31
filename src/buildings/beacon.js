import { plateGLSL } from "../land/plate.mjs";
import * as T from "three";
import { dimensionsOf } from "../streets/lot.mjs";

// Draw the scattering in the air with the water and moving foliage. The
// opaque plate and the panes don't have to be redrawn as the optic turns.
export function beacons(root, uniforms) {
  const centers = new T.InstancedBufferAttribute(new Float32Array(64 * 4), 4);
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], 3),
  );
  geometry.setIndex([0, 1, 2, 1, 3, 2]);
  geometry.setAttribute("origin", centers);
  const beams = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthWrite: false,
      vertexShader: `
      attribute vec4 origin;
      uniform float time,day,cloud,litRooms,lanterns;
      varying vec3 local;
      varying vec2 world;
      void main(){
        float azimuth=.63*time-origin.w;
        vec3 axis=vec3(cos(azimuth),0.,sin(azimuth));
        vec3 eye=normalize(cameraPosition-origin.xyz);
        vec3 width=normalize(cross(axis,eye)+vec3(0.,.0001,0.));
        float run=position.x;
        vec3 p=origin.xyz+axis*(.32+run*18.)+width*(.43+run*1.6)*position.y;
        float dusk=1.-smoothstep(.06,.73,day);
        float forwardLight=pow(max(0.,dot(eye,axis)),12.);
        local=vec3(run,position.y,dusk*litRooms*lanterns*(.14+.15*cloud+.22*forwardLight));
        world=p.xz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `${plateGLSL}
      varying vec3 local;
      varying vec2 world;
      void main(){
        float core=exp(-5.*local.y*local.y);
        float edge=smoothstep(0.,2.,plateMargin(world));
        float air=local.z*core*edge*pow(max(0.,1.-local.x),2.)*smoothstep(.0,.049,local.x);
        gl_FragColor=vec4(1.,.79,.49,air);
        #include <colorspace_fragment>
      }`,
    }),
  );
  beams.raycast = () => {};
  beams.layers.set(1);
  beams.renderOrder = 4;
  beams.frustumCulled = false;
  beams.visible = false;
  root.add(beams);
  return (entries) => {
    let n = 0;
    for (const { h, y } of entries)
      if (h.style === 3)
        centers.setXYZW(
          n++,
          h.x,
          y + dimensionsOf(h).walls + 1.4,
          h.z,
          (h.angle * Math.PI) / 180,
        );
    geometry.instanceCount = n;
    beams.visible = n > 0;
    if (n) centers.needsUpdate = true;
  };
}
