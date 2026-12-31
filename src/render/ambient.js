import * as T from "three";
// Local sky visibility from the depth of the opaque plate. Work in metres,
// and cache the result with the geometry: ripples and moving crowns should
// not re-run the estimator on a stationary camera.
const full = `void main(){gl_Position=vec4(position.xy,0.,1.);}`;
const z = `
uniform highp sampler2D plane;
uniform vec2 size;
uniform vec4 glass;
float dist(float z){return glass.z*glass.w/(glass.w+(glass.z-glass.w)*z);}
float zread(ivec2 p) {return texelFetch(plane,clamp(p,ivec2(0),ivec2(size)-1),0).r;}
`;
const estimate =
  z +
  `
uniform float localOcclusion;
// Use the shorter of the one-sided derivatives to avoid tilting the
// normal at a silhouette. UVs, the eye and the projection use one basis.
vec3 slope(ivec2 p,ivec2 d,vec3 ray,vec2 pitch,float o){
 float a=dist(zread(p+d)), b=dist(zread(p-d));
 // On the edge use the in-frame derivative. The duplicated pixel
 // outside the lens must not compete with the true surface.
 bool left=any(greaterThanEqual(p+d,ivec2(size)))||
   (all(greaterThanEqual(p-d,ivec2(0)))&&abs(a-o)>abs(b-o));
 float h=left?b:a;
 return ray*((h-o)*(left?-1.:1.))+vec3(pitch*h*vec2(d),0.);
}
void main() {
 ivec2 p=ivec2(gl_FragCoord.xy);
 float Z=zread(p);
 gl_FragColor=vec4(0.);
 if(Z>=.999999)return;
 vec2 pitch=glass.xy*2./size;
 vec3 ray=vec3(gl_FragCoord.xy*pitch-glass.xy,-1.);
 float o=dist(Z);
 vec3 a=slope(p,ivec2(1,0),ray,pitch,o);
 vec3 b=slope(p,ivec2(0,1),ray,pitch,o);
 vec3 normal=normalize(cross(a,b));
 float metres=pitch.y*o;
 float radius=min(86.,mix(1.27,1.03,localOcclusion)/metres);
 // A fixed subpixel phase per pixel and no temporal history. The fine
 // root of the spiral survives when the plate fits entirely on screen.
 float phase=fract(52.982*.9987*fract(dot(vec2(p),vec2(.06711056,.00583715))));
 vec2 sp=vec2(cos(6.2831853*phase),sin(6.2831853*phase));
 float shade=0.;
 // Interleave the radial strata between adjacent pixels. Each pair
 // covers the original sixteen radii, with independent azimuths. Keep
 // full-resolution geometry, receiver normals and bilateral rejection.
 float alternate=float((p.x+p.y)&1);
 for(int i=0;i<8;i++){
   float f=(float(i)*2.+.51+alternate)/16.;
   vec2 offset=clamp(round(sp*(1.+radius*f*f)),-vec2(p),size-vec2(p)-1.);
   float sampleZ=dist(texelFetch(plane,p+ivec2(offset),0).r);
   vec3 path=ray*(sampleZ-o)+vec3(pitch*offset*sampleZ,0.);
   float d2=dot(path,path);
   float vis=clamp(1.-d2*.408,0.,1.);
   float angle=(dot(normal,path)-.16*metres)*inversesqrt(d2+.000046);
   shade+=max(0.,angle-.067)*vis*vis;
   sp=mat2(-.737368879,.675490294,-.675490294,-.737368879)*sp;
 }
 gl_FragColor=vec4(min(1.,shade*.275),0.,0.,1.);
}
`;
const apply =
  z +
  `
uniform sampler2D lit,shade;
uniform float power, localOcclusion;
float neighbor(ivec2 p,ivec2 d,float self,float z,float metric){
 ivec2 x=clamp(p+d,ivec2(0),ivec2(size)-1);
 float q=abs(dist(zread(x))-z)*metric;
 float k=1./(1.+q*q);
 return (texelFetch(shade,x,0).r-self)*k;
}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);
 vec4 colour=texelFetch(lit,p,0);
 float depth=zread(p);
 if(depth<.999999){
   float center=texelFetch(shade,p,0).r;
   float z=dist(depth),metric=.51/(glass.y*2.*z/size.y);
   float sum=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      if(i!=0||j!=0)sum+=neighbor(p,ivec2(i,j),center,z,metric);
   }
   float recessed=center+sum*.10;
   if(localOcclusion>.5)recessed=clamp(1.22*recessed,.0,.86);
   // Let very bright lamps stay emissive. Sky/background alpha and the
   // resolved depth must stay exact for Snell, occlusion picks and focus.
   float luminous=smoothstep(.72,1.,dot(colour.rgb,vec3(.32,.55,.13)));
   colour.rgb*=1.-power*(1.-.86*luminous)*vec3(.868,.898,.92)*recessed;
 }
 gl_FragColor=colour;
}
`;
export function nearShade(target) {
  const film = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    type: T.HalfFloatType,
  });
  const visibility = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    format: T.RedFormat,
  });
  const shared = {
    plane: { value: target.depthTexture },
    size: { value: new T.Vector2() },
    glass: { value: new T.Vector4() },
    lit: { value: target.texture },
    shade: { value: visibility.texture },
    localOcclusion: { value: 0 },
    power: { value: 1 },
  };
  const screen = new T.PlaneGeometry(2, 2);
  const surface = (fragmentShader) => {
    const mesh = new T.Mesh(
      screen,
      new T.ShaderMaterial({
        vertexShader: full,
        fragmentShader,
        uniforms: shared,
        depthWrite: false,
        depthTest: false,
      }),
    );
    mesh.frustumCulled = false;
    return mesh;
  };
  const project = surface(estimate),
    resolve = surface(apply);
  function paint(renderer, view, amount, urban = false) {
    shared.localOcclusion.value = urban ? 1 : 0;
    if (!(amount > 0)) return target.texture;
    const w = target.width,
      h = target.height,
      k = view.projectionMatrix.elements;
    visibility.setSize(w, h);
    film.setSize(w, h);
    shared.size.value.set(w, h);
    shared.glass.value.set(1 / k[0], 1 / k[5], view.near, view.far);
    shared.power.value = amount;
    renderer.setRenderTarget(visibility);
    renderer.render(project, view);
    renderer.setRenderTarget(film);
    renderer.render(resolve, view);
    return film.texture;
  }
  paint.dispose = () => {
    film.dispose();
    visibility.dispose();
    screen.dispose();
    project.material.dispose();
    resolve.material.dispose();
  };
  return paint;
}
