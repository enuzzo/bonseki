import * as T from "three";

// Ambient ramps in the local horizontal plane of each support. The
// geometry is a screen mask only. Reject pixels with a different depth
// so a chair casts on its own terrace, never on a shop across the alley.
export function footShadows(target, patina) {
  let obj,
    stamps = [];
  let priorSize = 0;
  const depth = { value: target.depthTexture },
    amount = { value: 0 };
  const dims = new T.Vector2(),
    frustum = new T.Vector2();
  const wet = { value: 0 },
    glow = { value: 0 };
  const surface = () =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
      uniforms: {
        plate: depth,
        patina: { value: patina },
        size: { value: dims },
        clip: { value: frustum },
        amount,
        wet,
        glow,
      },
      vertexShader: `
    attribute vec4 here,axes;
    attribute vec2 feature;
    attribute vec3 tint;
    varying vec3 pigment;
    varying vec2 ground;
    uniform float wet;
    varying vec2 offset;
    varying vec3 profile,segment;
    void main(){
      mat2 spin=mat2(axes.z,-axes.w,axes.w,axes.z);
      vec3 eye=cameraPosition-here.xyz;
      vec2 relative=eye.xz*spin;
      // Specular image between the support and the viewer is the
      // intersection of the ray to the mirrored feature with the slab.
      float lift=feature.x*smoothstep(.04,.31,eye.y)*step(.001,wet);
      float reach=lift/max(.115,eye.y+lift);
      float distanceLimit=dot(tint,tint)>.0?4.8:1.26;
      vec2 end=relative*min(reach,distanceLimit/max(.01,length(relative)))/axes.xy;
      float bottom=feature.y/max(.115,eye.y+feature.y);
      segment=vec3(end,clamp(bottom/max(.0001,reach),0.,1.));
      offset=.5*end+position.xy*(vec2(1.)+.5*abs(end));
      vec2 point=here.xz+spin*(offset*axes.xy);
      vec4 d=modelViewMatrix*vec4(point.x,here.y,point.y,1.);
      gl_Position=projectionMatrix*d;
      profile=vec3(-d.z,here.w,clamp(dot(tint,vec3(100.)),0.,1.));
      pigment=tint;
      ground=point;
    }
    `,
      fragmentShader: `
    uniform highp sampler2D plate;
    uniform sampler2D patina;
    varying vec3 pigment;
    varying vec2 ground;
    uniform vec2 size,clip;
    uniform float amount,wet,glow;
    varying vec2 offset;
    varying vec3 profile,segment;
    void main(){
      // The image of each light falls on the slab between its vertical
      // projection and the camera. Two scales of roughness break the
      // light into streaks and little glints in world coordinates.
      vec2 q=offset;
      float grain=1.;
      if(profile.z>.0){
        vec3 fleck=texture2D(patina,ground*.78).rgb-.5;
        vec3 rough=texture2D(patina,ground*.111).rgb-.5;
        q+=.46*rough.xy+.64*fleck.xy;
        grain=clamp(.219+1.47*rough.b+1.54*fleck.r+.97*fleck.b,0.,1.63);
      }
      float r2=dot(offset,offset);
      float along=clamp(dot(q,segment.xy)/max(.0001,dot(segment.xy,segment.xy)),segment.z,1.);
      vec2 path=q-along*segment.xy;
      float err=dot(path,path);
      if(min(r2,err)>=1.)discard;
      float z=texelFetch(plate,clamp(ivec2(gl_FragCoord.xy),ivec2(0),ivec2(size)-1),0).r;
      float depth=clip.x*clip.y/(clip.y+(clip.x-clip.y)*z);
      float e=clamp(.015+profile.x*.00065,.015,.057);
      float lit=1.-smoothstep(.26*e,e,abs(profile.x-depth));
      float shape=max(0.,1.-r2);
      float alpha=shape*shape*profile.y;
      float energy=smoothstep(.001,.12,dot(segment.xy,segment.xy))*wet;
      float falloff=max(0.,1.-err);
      float refl=falloff*falloff*energy;
      alpha+=.52*refl*profile.y*(1.-alpha)*(1.-.56*along);
      vec3 lamp=pigment*refl*(.36+falloff*falloff)*grain*glow;
      gl_FragColor=lit*vec4(lamp,amount*alpha);
    }
    `,
    });
  const point = new T.Vector3();
  function update(plots) {
    stamps.length = 0;
    for (const shop of plots.values()) {
      const list = shop.userData.pads;
      if (!list) continue;
      const theta = shop.rotation.y,
        c = Math.cos(theta),
        s = Math.sin(theta);
      for (const [
        x,
        y,
        z,
        rx,
        rz,
        a,
        b,
        shade,
        height,
        base,
        red,
        green,
        blue,
      ] of list) {
        point.set(x, y, z).applyMatrix4(shop.matrixWorld);
        stamps.push(
          point.x,
          point.y,
          point.z,
          shade,
          rx,
          rz,
          a * c - b * s,
          a * s + b * c,
          height,
          base,
          red,
          green,
          blue,
        );
      }
    }
    if (!stamps.length) {
      dispose();
      return;
    }
    const size = stamps.length / 13;
    if (!obj || size > priorSize) {
      dispose();
      const mesh = new T.InstancedBufferGeometry();
      mesh.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
          3,
        ),
      );
      mesh.setIndex([0, 2, 1, 0, 3, 2]);
      priorSize = T.MathUtils.ceilPowerOfTwo(size);
      const data = new T.InstancedInterleavedBuffer(
        new Float32Array(priorSize * 13),
        13,
      );
      mesh.setAttribute("here", new T.InterleavedBufferAttribute(data, 4, 0));
      mesh.setAttribute("axes", new T.InterleavedBufferAttribute(data, 4, 4));
      mesh.setAttribute(
        "feature",
        new T.InterleavedBufferAttribute(data, 2, 8),
      );
      mesh.setAttribute("tint", new T.InterleavedBufferAttribute(data, 3, 10));
      obj = new T.Mesh(mesh, surface());
      obj.frustumCulled = false;
    }
    obj.geometry.instanceCount = size;
    const bundle = obj.geometry.attributes.here.data;
    bundle.array.set(stamps);
    bundle.needsUpdate = true;
  }
  function draw(r, view, k, rain, day, rooms) {
    wet.value = rain;
    glow.value = rooms * (1 - T.MathUtils.smoothstep(day, 0.01, 0.76));
    if (!obj || (!k && !(rain && glow.value))) return;
    const clear = r.autoClear;
    amount.value = k;
    frustum.set(view.near, view.far);
    dims.set(target.width, target.height);
    try {
      r.autoClear = false;
      r.render(obj, view);
    } finally {
      r.autoClear = clear;
    }
  }
  function dispose() {
    if (!obj) return;
    obj.geometry.dispose();
    obj.material.dispose();
    priorSize = 0;
    obj = null;
  }
  return { draw, update, dispose };
}
