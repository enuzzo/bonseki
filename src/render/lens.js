import { optics } from "./optics.mjs";
import * as T from "three";
import { filmShader, filmUniforms } from "./film.mjs";
import { air } from "./air.js";

const corner = "void main(){gl_Position=vec4(position.xy,0.,1.);}";
// The hand on the focus ring. One texel remembers what the lens is focused on,
// as an inverse distance (blur is linear in it, so a pull looks even) taken at
// the bottom edge of the frame. What slides along with the camera is followed
// without delay. What jumps is first given time to go away again, a rail or a
// twig crossing the picture, and then reached like a focus puller would.
// x subject, y how far the ring still is from it, z its speed, w how long
// something else has been in front.
const pulling = `
uniform sampler2D distances,support,before;
uniform vec4 plane,optic,lensRange;
uniform vec2 anchor,res;
uniform vec4 pin;
uniform mat4 worldToClip;
uniform float beat;
float inv(float d){return mix(1./lensRange.x,1./lensRange.y,d);}
void main(){
  vec2 stepX=vec2(max(1.35,.005*res.y)/res.x,0.),stepY=vec2(0.,max(1.35/res.y,.005));
  float fd=texture2D(distances,anchor).r;
  // A thin rail or a gap between leaves should not pull focus across the bay.
  vec2 x=vec2(texture2D(distances,anchor+stepX).r,texture2D(distances,anchor-stepX).r);
  vec2 y=vec2(texture2D(distances,anchor+stepY).r,texture2D(distances,anchor-stepY).r);
  // Median of five. Sort each pair and throw away the two extremes.
  float low=max(min(x.x,x.y),min(y.x,y.y)),high=min(max(x.x,x.y),max(y.x,y.y));
  fd=max(min(low,high),min(max(low,high),fd));
  float focus=plane.x;
  float at=.5;
  bool free=true;
  if(plane.w!=0.){focus-=(texture2D(support,vec2(.5)).x-optic.w)*plane.w;free=false;}
  else if(fd<.999999){focus=1./inv(fd);at=anchor.y;}
  if(pin.w>.5){
    vec4 p=worldToClip*pin;
    if(p.w>lensRange.x){
      // Ease back to AF only after the pin leaves the frame.
      float keep=1.-smoothstep(1.,1.24,max(abs(p.x),abs(p.y))/p.w);
      focus=mix(focus,p.w,keep);
      at=mix(at,.5+.5*p.y/p.w,keep);
      free=free&&keep<.5;
    }
  }
  // Anything the camera sees can be focused, like a macro lens with its groups
  // moving inside: the frame keeps its angle, the glass does the rest.
  focus=max(lensRange.x,focus+plane.y);
  float subject=1./focus-optic.z*at;
  vec4 was=texture2D(before,vec2(.5));
  if(beat<=0.){gl_FragColor=vec4(subject,0.,0.,0.);return;}
  float gap=was.y,speed=was.z,waited=0.;
  if(abs(subject-was.x)*optic.x>.0024*res.y){
    if(free&&was.w<.14){subject=was.x;waited=was.w+beat;}
    else gap+=was.x-subject;
  }
  // A critically damped spring, exact for any frame time: no overshoot.
  float stiff=1.3863/.15;
  float push=speed+gap*stiff,fade=exp(-stiff*beat);
  gap=fade*(gap+push*beat);
  speed=fade*(speed-push*stiff*beat);
  gl_FragColor=vec4(subject,gap,speed,waited);
}`;
// Blur grows linearly in inverse distance. The tilted plane is linear in
// screen Y in that space.
const focusVertex = `
uniform sampler2D focusing;
uniform vec4 optic,plane;
varying vec3 coc;
void main(){
  gl_Position=vec4(position.xy,0.,1.);
  vec4 ring=texture2D(focusing,vec2(.5));
  float at=ring.x+ring.y;
  // How far the image plane stands is set by the framing, so by the target of
  // the orbit. A subject in front of it does not push it out any further: past
  // the focal length that would blur the whole picture, subject included.
  float scale=optic.x/(1.-optic.y*min(at+.5*optic.z,1./max(plane.x,1.04*optic.y)));
  coc=vec3(at,optic.z,1.)*scale;
}`;
const shared = `
uniform sampler2D distances,film;
// One undefined or infinite sample must not grow into a white square.
vec4 shot(vec2 uv){
  vec4 c=texture2D(film,uv);
  if(c.r<64.&&c.g<64.&&c.b<64.&&c.r>=0.&&c.g>=0.&&c.b>=0.)return vec4(min(c.rgb,vec3(24.)),c.a);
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
// The iris seen through the barrel. Away from the centre of the picture the
// front of the lens hides a side of it: discs become cat's eyes and the
// corners lose the light that is hidden, both together, both gone when the
// iris closes. Everything in units of the iris radius.
const glass = `
uniform vec2 barrel; // radius of the barrel, its shift at the corner
vec2 field(vec2 uv){
  vec2 frame=vec2(res.x/res.y,1.);
  return (uv-.5)*frame/(.5*length(frame));
}
float opening(vec2 h){
  float d=barrel.y*length(h),b=barrel.x;
  if(d<=b-1.)return 1.;
  float one=acos(clamp((d*d+1.-b*b)/(2.*d),-1.,1.));
  float two=acos(clamp((d*d+b*b-1.)/(2.*d*b),-1.,1.));
  float kite=.5*sqrt(max(0.,(1.+b-d)*(d+1.-b)*(d-1.+b)*(d+1.+b)));
  return max(.2,(one+b*b*two-kite)/3.14159265);
}
`;
// How far the blur of something near can spill, gathered on a coarse grid so
// that a sharp pixel knows about a wide disc that covers it from the side.
const spill =
  shared +
  `
void main(){
  vec2 uv=gl_FragCoord.xy*8./res;
  float near=0.;
  for(int j=0;j<7;j++)for(int i=0;i<7;i++){
    vec2 at=(vec2(float(i),float(j))-3.)/3.;
    float r=radiusAt(uv+at*plane.z/res);
    near=max(near,r*step((length(at)-.34)*plane.z,r));
  }
  gl_FragColor=vec4(near,0.,0.,1.);
}`;
// Half size, sorted by what each point does. What lies in front and what does
// not are kept apart, each multiplied by its own weight, so that smaller
// copies of them can be read without the colour of one leaking in the other.
// A disc then always finds the small lamp that lights it.
const sorting =
  shared +
  `
layout(location=1) out vec4 ahead;
layout(location=2) out vec4 extent;
void main(){
  vec2 uv=gl_FragCoord.xy*2./res;
  vec4 back=vec4(0.),front=vec4(0.),more=vec4(0.);
  for(int i=0;i<4;i++){
    vec2 at=uv+(vec2(float(i&1),float(i>>1))-.5)/res;
    vec4 c=shot(at);
    float r=radiusAt(at);
    float n=smoothstep(1.,2.4,r);
    // Something sharp hardly counts beside something blurred.
    float f=(1.-n)*mix(.03,1.,smoothstep(.5,1.7,-r));
    back+=vec4(c.rgb,1.)*f;
    front+=vec4(c.rgb,1.)*n;
    more+=vec4(max(0.,-r)*f,r*n,c.a*f,c.a*n);
  }
  gl_FragColor=.25*back;
  ahead=.25*front;
  extent=.25*more;
}`;
// Each near sample spreads by its OWN radius over whatever is behind it.
// Behind, far light reaches a pixel only if its own disc is wide enough.
// The taps lie on a sunflower, so a bright window opens into an even disc.
const taps = 44;
const layers =
  shared +
  glass +
  `
uniform sampler2D spilled,backs,fronts,extents;
layout(location=1) out vec4 foreground;
const float N=${taps}.;
vec2 leaf(int i,float turn){
  float a=float(i)*2.39996323+turn;
  return vec2(cos(a),sin(a))*sqrt((float(i)+.5)/N);
}
void main(){
  vec2 uv=gl_FragCoord.xy*2./res;
  float r=radiusAt(uv);
  float nearest=texture2D(spilled,uv).r;
  vec2 h=field(uv)*barrel.y;
  float turn=.75*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec4 own=textureLod(backs,uv,0.);
  float cover=textureLod(extents,uv,0.).b;
  gl_FragColor=own.a>1e-4?vec4(own.rgb,cover)/own.a:shot(uv);
  foreground=vec4(0.);
  float wide=r>1.5?max(r,nearest):-r;
  if(wide>.9){
    float gap=max(.8,1.1*wide/sqrt(N));
    float level=max(0.,log2(.9*wide/sqrt(N)));
    vec4 sum=vec4(own.rgb,cover)*(r>1.5?0.:.35);
    float total=own.a*(r>1.5?0.:.35);
    for(int i=0;i<${taps};i++){
      vec2 a=leaf(i,turn);
      vec2 at=uv+a*wide/res;
      vec4 c=textureLod(backs,at,level);
      vec4 e=textureLod(extents,at,level);
      float w=1.;
      if(r<=1.5){
        float t=e.r/max(1e-4,c.a),dist=length(a)*wide;
        float rho=min(1.,dist/max(t,.5));
        w=mix(.05,1.,smoothstep(dist-gap,dist+gap,t))*(1.2-.4*rho*rho);
        w*=1.-smoothstep(barrel.x-.07,barrel.x+.07,length(a-h));
      }
      sum+=w*vec4(c.rgb,e.b);
      total+=w*c.a;
    }
    if(total>1e-4)gl_FragColor=sum/total;
  }
  if(nearest>1.6){
    float gap=max(.8,1.1*nearest/sqrt(N));
    float level=max(0.,log2(.9*nearest/sqrt(N)));
    float cell=nearest*nearest/N/opening(field(uv));
    vec4 front=vec4(0.);
    float covered=0.;
    for(int i=0;i<${taps};i++){
      vec2 a=leaf(i,turn);
      vec2 at=uv+a*nearest/res;
      vec4 c=textureLod(fronts,at,level);
      if(c.a<1e-3)continue;
      vec4 e=textureLod(extents,at,level);
      float t=e.g/c.a,dist=length(a)*nearest;
      float rho=min(1.,dist/max(t,.5));
      float w=smoothstep(dist-gap,dist+gap,t)*cell/max(2.25,t*t)*(.8+.4*rho*rho);
      w*=1.-smoothstep(barrel.x-.07,barrel.x+.07,length(a*nearest/max(t,.5)+h));
      front+=w*vec4(c.rgb,e.a);
      covered+=w*c.a;
    }
    // Colour and the share of the background it hides.
    foreground=vec4(front.rgb,covered)/max(1.,covered);
  }
}`;
// Still light, not yet a picture: dust and stray light come after.
const composite =
  shared +
  `
uniform sampler2D background,foreground;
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
    pixel=mix(pixel,bg,smoothstep(1.3,2.3,size));
    pixel=vec4(fg.rgb,fg.a)+pixel*(1.-fg.a);
  }
  gl_FragColor=pixel;
}`;
const printing =
  filmShader +
  shared +
  glass +
  `
uniform sampler2D whole,stray,near,meter;
uniform vec3 metering; // the level it aims at in stops, how far, the most
uniform float guide,veil,falloff,slant;
uniform vec3 reticle;
float aimed(){
  return clamp((metering.x-texture2D(meter,vec2(.5)).r)*metering.y,-.7,metering.z);
}
void main(){
  vec2 uv=gl_FragCoord.xy/res;
  vec4 pixel=texture2D(whole,uv);
  if(guide<.5){
    // Some light always strays in the glass. It carries no threshold: only
    // what is far brighter than the rest is seen to glow.
    pixel=mix(pixel,texture2D(stray,uv),veil);
    // Around what is far brighter than white the emulsion itself glows red.
    vec3 burnt=max(texture2D(near,uv).rgb*exp2(aimed())-.55,0.)*exp2(-aimed());
    pixel.rgb+=burnt*emulsion.x*vec3(1.,.27,.06);
    // The corners look at the iris from the side and through the barrel.
    vec2 off=(uv-.5)*vec2(res.x/res.y,1.)*slant;
    float natural=1./(1.+dot(off,off));
    pixel.rgb*=mix(1.,natural*natural*opening(field(uv)),falloff);
  }
  if(guide>.5 && pixel.a>.8){
    float band=1.-smoothstep(.5,1.2,abs(radiusAt(uv)));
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
    light=develop(light*exp2(aimed()),gl_FragCoord.xy);
  }
  gl_FragColor=vec4(light,pixel.a);
  #include <colorspace_fragment>
  gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(1.))*pixel.a;
}`;

// The widest disc, as a share of the height of the picture.
const widest = 0.03;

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
  const sorted = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    count: 3,
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const whole = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    type: T.HalfFloatType,
  });
  const texel = () =>
    new T.WebGLRenderTarget(1, 1, {
      depthBuffer: false,
      type: T.FloatType,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    });
  let ring = texel(),
    earlier = texel(),
    clock = 0,
    cut = true;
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
    backs: { value: sorted.textures[0] },
    fronts: { value: sorted.textures[1] },
    extents: { value: sorted.textures[2] },
    whole: { value: whole.texture },
    before: { value: null },
    beat: { value: 0 },
    barrel: { value: new T.Vector2(9, 0) },
    falloff: { value: 0.65 },
    slant: { value: 0 },
    stray: { value: null },
    near: { value: null },
    veil: { value: 0.02 },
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
  un.focusing = { value: ring.texture };
  uniforms.focusing = un.focusing;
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
    focusing: un.focusing,
    res: un.res,
    ...un.backdrop,
  });
  const aim = pass(pulling, corner),
    collect = pass(spill),
    sort = pass(sorting),
    gather = pass(layers),
    resolve = pass(composite),
    print = pass(printing);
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
    corner,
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
    const { focal, scale, gradient, offset, tanHalf, iris } = optics(
      view.aspect,
      distance,
      state,
      un.eye.value.y,
      view.position.y - state.level,
    );
    const { x, y } = un.res.value;
    film.setSize(x, y);
    blur.setSize(Math.ceil(x / 2), Math.ceil(y / 2));
    sorted.setSize(blur.width, blur.height);
    reach.setSize(Math.ceil(x / 8), Math.ceil(y / 8));
    whole.setSize(x, y);
    uniforms.barrel.value.set(iris / 2.6, (0.675 * iris) / 2.6);
    uniforms.slant.value = 2 * tanHalf;
    uniforms.guide.value = Number(guide);
    uniforms.plane.value.set(
      distance,
      offset,
      scale ? y * widest : 0,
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
    uniforms.film.value = atmosphere.breathe(film, view, x, y);
    uniforms.anchor.value.copy(anchor);
    const now = un.time.value;
    uniforms.beat.value = cut || now - clock > 0.5 ? 0 : now - clock;
    clock = now;
    cut = false;
    [ring, earlier] = [earlier, ring];
    uniforms.before.value = earlier.texture;
    draw(aim, ring);
    un.focusing.value = ring.texture;
    if (scale) {
      draw(collect, reach);
      draw(sort, sorted);
      draw(gather, blur);
    }
    draw(resolve, whole);
    if (!guide) atmosphere.float(view, center, whole);
    const glare = atmosphere.glare(whole, x, y);
    uniforms.stray.value = glare.stray;
    uniforms.near.value = glare.near;
    // Wet air spreads the lamps, and the grain is new at every exposure.
    uniforms.veil.value = 0.02 + 0.03 * (un.rain?.value ?? 0);
    uniforms.emulsion.value.z = Math.floor(un.time.value * 24) % 977;
    uniforms.meter.value = glare.meter;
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
    draw(print, null);
  }
  function draw(quad, to) {
    renderer.setRenderTarget(to);
    renderer.render(quad, camera);
  }
  // Another view, not a movement of the same one: focus is simply there.
  render.cut = () => {
    cut = true;
  };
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
