import { optics } from "./optics.mjs";
import * as T from "three";
import { filmShader, filmUniforms } from "./film.mjs";
import { air } from "./air.js";

// Convert the hardware depth to inverse axial distance once. This is linear
// in the stored value. The tilted plane is linear in screen Y in that space.
const focusVertex = `
uniform sampler2D distances,support;
uniform vec4 plane,optic,lensRange;
uniform vec2 anchor,res;
uniform vec4 pin;
uniform mat4 worldToClip;
varying vec3 coc;
float inv(float d){return mix(1./lensRange.x,1./lensRange.y,d);}
float median(float a,float b,float c){return max(min(a,b),min(max(a,b),c));}
void main(){
  gl_Position=vec4(position.xy,0.,1.);
  vec2 stepX=vec2(1.35/res.x,0.),stepY=vec2(0.,1.35/res.y);
  float fd=texture2D(distances,anchor).r;
  // A thin rail or a gap between leaves should not pull focus across the bay.
  vec2 x=vec2(texture2D(distances,anchor+stepX).r,texture2D(distances,anchor-stepX).r);
  vec2 y=vec2(texture2D(distances,anchor+stepY).r,texture2D(distances,anchor-stepY).r);
  // Median of five. Sort each pair and throw away the two extremes.
  fd=median(max(min(x.x,x.y),min(y.x,y.y)),min(max(x.x,x.y),max(y.x,y.y)),fd);
  float focus=plane.x;
  float axis=0.;
  if(plane.w!=0.)focus-=(texture2D(support,vec2(.5)).x-optic.w)*plane.w;
  else if(fd<.999999){focus=1./inv(fd);axis=anchor.y-.5;}
  if(pin.w>.5){
    vec4 p=worldToClip*pin;
    if(p.w>lensRange.x){
      // Ease back to AF only after the pin leaves the frame.
      float keep=1.-smoothstep(1.,1.24,max(abs(p.x),abs(p.y))/p.w);
      focus=mix(focus,p.w,keep);
      axis=mix(axis,.5*p.y/p.w,keep);
    }
  }
  // The thin-lens equation has no real image at or inside f.
  focus=max(max(2.,1.04*optic.y),focus+plane.y);
  float scale=optic.x/(1.-optic.y/focus);
  coc=vec3((1./focus-optic.z*(.5+axis))*scale,optic.z*scale,scale);
}`;
const shared = `
uniform sampler2D distances,film;
// One undefined or infinite sample must not grow into a white square.
vec4 shot(vec2 uv){
  vec4 c=texture2D(film,uv);
  if(c.r<64.&&c.g<64.&&c.b<64.&&c.r>=0.&&c.g>=0.&&c.b>=0.)return vec4(min(c.rgb,vec3(12.)),c.a);
  c=texture2D(film,uv+vec2(2.5/float(textureSize(film,0).x),0.));
  return vec4(clamp(c.rgb,0.,1.),1.);
}
uniform vec2 res;
uniform vec4 plane,lensRange;
varying vec3 coc;
float radiusAt(vec2 uv) {
  float d=texture2D(distances,uv).r;
  float defocus=mix(1./lensRange.x,1./lensRange.y,d)*coc.z-(coc.x+coc.y*uv.y);
  // Projected disc radius, positive on the near side. Protect subpixel detail.
  return clamp(defocus,-plane.z,plane.z);
}
`;
// How far the blur of something near can spill, gathered on a coarse grid so
// that a sharp pixel knows about a wide disc that covers it from the side.
const spill =
  shared +
  `
void main(){
  vec2 uv=gl_FragCoord.xy*8./res;
  float near=0.,far=0.;
  for(int j=0;j<7;j++)for(int i=0;i<7;i++){
    vec2 at=(vec2(float(i),float(j))-3.)/3.;
    float r=radiusAt(uv+at*plane.z/res);
    near=max(near,r*step(length(at)*plane.z-6.,r));
    far=max(far,-r);
  }
  gl_FragColor=vec4(near,far,0.,1.);
}`;
// Half-resolution near coverage and far colour have different visibility rules.
// Each near sample spreads by its OWN radius. Behind it we reconstruct the
// background, rejecting sharper foreground occluders. All blending is linear.
// The taps lie on a sunflower, so a bright window opens into an even disc.
const taps = 52;
const layers =
  shared +
  `
uniform sampler2D spilled;
layout(location=1) out vec4 foreground;
void main(){
  vec2 uv=gl_FragCoord.xy*2./res;
  float r=radiusAt(uv);
  float nearest=texture2D(spilled,uv).r;
  float disk=max(1.45,-r);
  float wide=max(disk,nearest);
  if(abs(r)<1.55 && nearest<1.8){
    gl_FragColor=shot(uv);
    foreground=vec4(0.);
    return;
  }
  vec4 farSum=shot(uv)*.6;
  float total=.6;
  vec3 front=vec3(0.);
  float coverage=0.;
  float cell=wide*wide/${taps}.;
  float gap=max(.82,.62*sqrt(cell));
  float turn=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<${taps};i++){
    float dist=sqrt((float(i)+.5)/${taps}.)*wide;
    float a=float(i)*2.39996323+turn*.12;
    vec2 tap=uv+vec2(cos(a),sin(a))*dist/res;
    float t=radiusAt(tap);
    vec4 rgba=shot(tap);
    float nearWeight=smoothstep(dist-gap,dist+gap,t)*smoothstep(1.5,2.4,t)
                        *cell/max(2.25,t*t);
    front+=nearWeight*rgba.rgb;
    coverage+=nearWeight*rgba.a;
    // Far light reaches this pixel only if its own disc is wide enough.
    float visible=(1.-smoothstep(.42,1.64,t-min(0.,r)))*mix(1.,smoothstep(dist-gap-1.,dist+gap,-t),.75);
    float farWeight=visible*smoothstep(dist-gap,dist+gap,disk);
    farSum+=rgba*farWeight;
    total+=farWeight;
  }
  foreground=vec4(front/max(1.,coverage),min(1.,coverage));
  gl_FragColor=farSum/total;
}`;
const composite =
  filmShader +
  shared +
  `
uniform sampler2D background,foreground,stray,meter;
uniform vec3 metering; // the level it aims at in stops, how far, the most
uniform float guide,veil;
uniform vec3 reticle;
void main(){
  vec2 uv=gl_FragCoord.xy/res;
  vec4 pixel=shot(uv);
  float r=radiusAt(uv),size=abs(r);
  if(size<2.6 && pixel.a>.95){
    // Compact optical footprint. A focused pixel keeps almost all its contrast.
    vec2 f=vec2(clamp(.41*size,.35,.92))/res;
    vec2 g=vec2(f.x,-f.y);
    vec3 a=shot(uv+f).rgb,b=shot(uv-f).rgb;
    vec3 c=shot(uv+g).rgb,e=shot(uv-g).rgb;
    vec3 span=max(max(a,b),max(c,e))-min(min(a,b),min(c,e));
    float aa=.63*smoothstep(.045,.20,max(max(span.x,span.y),span.z));
    pixel.rgb=mix(pixel.rgb,.25*(a+b+c+e),mix(aa,.92,smoothstep(.62,1.95,size)));
  }
  if(plane.z>0.){
    vec2 layerUV=gl_FragCoord.xy/(2.*ceil(res*.5));
    vec4 fg=texture2D(foreground,layerUV);
    vec4 bg=texture2D(background,layerUV);
    pixel=mix(pixel,bg,smoothstep(1.58,2.6,size));
    pixel=fg+pixel*(1.-fg.a);
  }
  // Some light always strays in the glass. It carries no threshold: only what
  // is far brighter than the rest is seen to glow.
  if(guide<.5)pixel=mix(pixel,texture2D(stray,uv),veil);
  if(guide>.5 && pixel.a>.8){
    float band=1.-smoothstep(.5,1.2,size);
    float l=dot(pixel.rgb,vec3(.2126,.7152,.0722));
    pixel.rgb=mix(vec3(l*.41),pixel.rgb*.79+vec3(.04,.25,.147),band);
    // Mark the measured point only in the focus assistant, never in the photo.
    vec2 delta=abs(gl_FragCoord.xy-reticle.xy)/reticle.z;
    float sides=abs(max(delta.x,delta.y)-10.);
    float corners=smoothstep(3.,4.,min(delta.x,delta.y));
    pixel.rgb=mix(pixel.rgb,vec3(.012),corners*(1.-smoothstep(1.,2.,sides)));
    pixel.rgb=mix(pixel.rgb,vec3(1.),corners*(1.-smoothstep(.38,1.15,sides)));
  }
  // Coverage is premultiplied in linear light. Convert the colour alone,
  // then restore premultiplication for the browser's transparent canvas.
  vec3 light=pixel.rgb/max(.0001,pixel.a);
  if(guide<.5){
    float stops=(metering.x-texture2D(meter,vec2(.5)).r)*metering.y;
    light=develop(light*exp2(clamp(stops,-.7,metering.z)),gl_FragCoord.xy);
  }
  gl_FragColor=vec4(light,pixel.a);
  #include <colorspace_fragment>
  gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(1.))*pixel.a;
}`;

export function miniatureLens(renderer, un) {
  const film = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    type: T.HalfFloatType,
  });
  const blur = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    count: 2,
    type: T.HalfFloatType,
  });
  const spot = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    type: T.FloatType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  const reach = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    type: T.HalfFloatType,
  });
  const uniforms = {
    film: { value: film.texture },
    spilled: { value: reach.texture },
    stray: { value: null },
    veil: { value: 0.045 },
    meter: { value: null },
    metering: { value: new T.Vector3(-2.6, 0.6, 1.5) },
    distances: { value: film.depthTexture },
    support: un.support,
    res: un.res,
    lensRange: un.lensRange,
    plane: { value: new T.Vector4() },
    optic: { value: new T.Vector4() },
    anchor: { value: new T.Vector2() },
    pin: { value: new T.Vector4(0, 0, 0, 0) },
    reticle: { value: new T.Vector3(-100, -100, 1) },
    clipToWorld: { value: new T.Matrix4() },
    worldToClip: { value: new T.Matrix4() },
    background: { value: blur.textures[0] },
    foreground: { value: blur.textures[1] },
    guide: { value: 0 },
    ...filmUniforms(),
  };
  // Water blurs its own reflections: it needs the same lens.
  un.mirrorLens = { value: new T.Vector4() };
  un.mirrorAim = { value: new T.Vector4() };
  const camera = new T.Camera();
  const geometry = new T.PlaneGeometry(2, 2);
  function pass(fragmentShader, vertexShader = focusVertex) {
    const quad = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms,
        vertexShader,
        fragmentShader,
      }),
    );
    quad.frustumCulled = false;
    return quad;
  }
  const atmosphere = air(renderer, un, {
    distances: uniforms.distances,
    clipToWorld: { value: new T.Matrix4() },
    lensRange: uniforms.lensRange,
    plane: uniforms.plane,
    optic: uniforms.optic,
    res: un.res,
    ...un.backdrop,
  });
  const collect = pass(spill),
    gather = pass(layers),
    resolve = pass(composite);
  // Pin a point on the visible surface, not a screen coordinate. Only one
  // pixel is drawn per tap and the CPU never waits for a depth readback.
  const pick = pass(
    `
    uniform sampler2D distances;
    uniform mat4 clipToWorld;
    uniform vec2 anchor;
    void main(){
      float d=texture2D(distances,anchor).r;
      vec4 p=clipToWorld*vec4(vec3(anchor,d)*2.-1.,1.);
      gl_FragColor=vec4(p.xyz/p.w,1.-step(.999999,d));
    }`,
    "void main(){gl_Position=vec4(position.xy,0.,1.);}",
  );
  let generation = 0,
    canPick = false;
  const projected = new T.Vector4();
  function render(
    scene,
    view,
    center,
    state,
    following,
    reveal,
    anchor,
    guide = false,
  ) {
    if (reveal) {
      canPick = false;
      renderer.render(scene, view);
      return;
    }
    const distance = view.position.distanceTo(center);
    const { focal, scale, gradient, offset, tanHalf } = optics(
      view.aspect,
      distance,
      state,
      un.eye.value.y,
      view.position.y - state.level,
    );
    const { x, y } = un.res.value;
    film.setSize(x, y);
    blur.setSize(Math.ceil(x / 2), Math.ceil(y / 2));
    reach.setSize(Math.ceil(x / 8), Math.ceil(y / 8));
    uniforms.guide.value = Number(guide);
    uniforms.plane.value.set(
      distance,
      offset,
      scale ? y * 0.017 : 0,
      following && un.drive.value.x >= 0 ? un.eye.value.y : 0,
    );
    uniforms.optic.value.set(
      y * scale,
      focal / 10,
      gradient * 2 * tanHalf,
      state.level,
    );
    un.mirrorLens.value.set(
      y * scale,
      focal / 10,
      gradient * 2 * tanHalf,
      distance,
    );
    const pinned = render.pinnedDepth();
    const aimed = pinned ? 0.5 + (0.5 * projected.y) / pinned : anchor.y;
    un.mirrorAim.value.set(anchor.x, aimed, pinned, offset);
    renderer.setRenderTarget(film);
    renderer.render(scene, view);
    uniforms.worldToClip.value.multiplyMatrices(
      view.projectionMatrix,
      view.matrixWorldInverse,
    );
    canPick = true;
    atmosphere.uniforms.clipToWorld.value
      .copy(uniforms.worldToClip.value)
      .invert();
    const breathed = atmosphere.develop(film, view, x, y);
    uniforms.film.value = breathed.film;
    uniforms.stray.value = breathed.stray;
    uniforms.meter.value = breathed.meter;
    if (guide) {
      const cursor = uniforms.reticle.value;
      cursor.set(anchor.x * x, anchor.y * y, renderer.getPixelRatio());
      if (uniforms.pin.value.w > 0.5) {
        projected
          .copy(uniforms.pin.value)
          .applyMatrix4(uniforms.worldToClip.value);
        if (
          projected.w > view.near &&
          Math.max(Math.abs(projected.x), Math.abs(projected.y)) <= projected.w
        ) {
          cursor.x = (projected.x / projected.w + 1) * x * 0.5;
          cursor.y = (projected.y / projected.w + 1) * y * 0.5;
        }
      }
    }
    uniforms.anchor.value.copy(anchor);
    if (scale) {
      renderer.setRenderTarget(reach);
      renderer.render(collect, camera);
      renderer.setRenderTarget(blur);
      renderer.render(gather, camera);
    }
    renderer.setRenderTarget(null);
    renderer.render(resolve, camera);
    if (!guide) atmosphere.float(view, center);
  }
  render.film = uniforms;
  render.air = atmosphere.uniforms;
  render.edges = (samples) => {
    if (film.samples === samples) return;
    film.dispose();
    film.samples = samples;
  };
  // Read only the single picked pixel, asynchronously. Sample the film and
  // matrix of the image that the user tapped (the next pose may have changed).
  // Superseded requests cannot re-lock a point after reset or a second tap.
  // The same subject should travel by the number of pixels dragged.
  // Its clip w is the axial camera distance in a perspective projection.
  render.pinnedDepth = () => {
    if (!canPick || uniforms.pin.value.w < 0.5) return 0;
    projected.copy(uniforms.pin.value).applyMatrix4(uniforms.worldToClip.value);
    return Math.max(Math.abs(projected.x), Math.abs(projected.y)) <= projected.w
      ? projected.w
      : 0;
  };
  // A click can lie between two CSS pixels. Lock a nearby wheel event
  // to the actual subject to avoid multiplying this error in macro.
  render.lockOn = (anchor, radius = 7) => {
    if (!render.pinnedDepth()) return false;
    const x = (projected.x / projected.w + 1) * 0.5;
    const y = (projected.y / projected.w + 1) * 0.5;
    if (
      Math.hypot((anchor.x - x) * innerWidth, (anchor.y - y) * innerHeight) >
      radius
    )
      return false;
    anchor.set(x, y);
    return true;
  };
  render.subject = () =>
    uniforms.pin.value.w > 0.5
      ? uniforms.pin.value.toArray().slice(0, 3)
      : null;
  render.restore = (p) => {
    generation++;
    uniforms.pin.value.set(p[0], p[1], p[2], 1);
  };
  render.pin = (point, confirm) => {
    const id = ++generation;
    if (!point) {
      uniforms.pin.value.w = 0;
      return;
    }
    if (!canPick) return confirm(false);
    const previous = renderer.getRenderTarget();
    uniforms.anchor.value.copy(point);
    uniforms.clipToWorld.value.copy(uniforms.worldToClip.value).invert();
    try {
      renderer.setRenderTarget(spot);
      renderer.render(pick, camera);
      renderer
        .readRenderTargetPixelsAsync(spot, 0, 0, 1, 1, new Float32Array(4))
        .then(
          (pixel) => {
            if (generation !== id) return;
            const valid = pixel?.[3] > 0.5 && pixel.every(Number.isFinite);
            if (valid) uniforms.pin.value.fromArray(pixel);
            confirm(valid);
          },
          () => {
            if (generation === id) confirm(false);
          },
        );
    } finally {
      renderer.setRenderTarget(previous);
    }
  };
  return render;
}
