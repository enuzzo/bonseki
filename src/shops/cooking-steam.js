import * as T from "three";

// A tiny bounded volume per boiling pot, cup or grill. March from the
// front of the box to the first solid surface or back of the box. All
// burners share one draw, including when a cookhouse moves or rotates.
export function cookingSteam(root, un) {
  let jet;
  const cube = new T.BoxGeometry(1, 1, 1),
    geometry = new T.InstancedBufferGeometry();
  geometry.setIndex(cube.index);
  geometry.setAttribute("position", cube.getAttribute("position"));
  const capacity = 64 * 11;
  const source = new T.InstancedBufferAttribute(
    new Float32Array(3 * capacity),
    3,
  );
  const span = new T.InstancedBufferAttribute(
    new Float32Array(3 * capacity),
    3,
  );
  geometry.setAttribute("outlet", source);
  geometry.setAttribute("sizeSeed", span);
  geometry.instanceCount = 0;
  const surface = new T.ShaderMaterial({
    uniforms: un,
    depthWrite: false,
    depthTest: false,
    side: T.BackSide,
    transparent: true,
    vertexShader: `
    attribute vec3 outlet, sizeSeed;
    varying vec3 localP,origin,scaleSeed;
    void main(){
      scaleSeed=sizeSeed;
      localP=position+vec3(0.,.5,0.);
      origin=outlet;
      vec3 world=outlet+localP*sizeSeed.xyx;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader: `
    uniform sampler2D noiseMap,zbuf;
    uniform mat4 clipToGround;
    uniform float time,windSpeed,litRooms,day,inspect;
    uniform vec2 breeze,res;
    varying vec3 localP,origin,scaleSeed;
    void main(){
      vec3 box=scaleSeed.xyx;
      vec3 x=origin+localP*box;
      vec3 ray=x-cameraPosition;
      float farFade=1.-smoothstep(15.,26.,length(ray));
      if(inspect>.5||farFade<=.0)discard;
      vec2 uv=gl_FragCoord.xy/res;
      vec4 Q=clipToGround*vec4(vec3(uv,texture2D(zbuf,uv).r)*2.-1.,1.);
      vec3 dist=Q.xyz/Q.w-x;
      // Integrate backwards from the exit face. The near plane often
      // cuts through a small plume when looking down over the counter.
      // An entry-face mesh would leave a triangular hole at that cut.
      vec3 d=normalize(ray);
      vec3 dir=d/box;
      vec3 inv=sign(dir)/max(abs(dir),vec3(1.e-7));
      vec3 t=(localP-vec3(0.,.5,0.))*inv+.5/max(abs(dir),vec3(1.e-7));
      float back=max(0.,-dot(dist,d));
      float front=min(length(ray),min(t.x,min(t.y,t.z)));
      float endT=front-back;
      if(endT<=0.)discard;
      vec3 entry=localP-dir*front;
      float ds=endT/10.;
      float phase=scaleSeed.z;
      float birth=time*(.73+.15*sin(phase))+phase;
      vec2 wind=breeze*min(.158,.018*windSpeed);
      float mass=0.;
      for(int i=0;i<10;i++){
        vec3 s=entry+dir*((float(i)+.5)*ds);
        float h=s.y;
        vec2 st=s.xz-wind*h*h;
        vec2 flow=vec2(4.3*st.x+3.1*st.y+phase*6.,8.34*h-5.7*birth);
        vec3 fold=textureLod(noiseMap,flow/256.,0.).rgb-.5;
        st-=(vec2(.107*sin(8.7*h-birth*3.23),.064*sin(12.3*h-birth*4.74))+fold.rg*.343)*(.15+h);
        float width=.049+.12*h;
        float density=exp(-dot(st,st)/(width*width));
        float wisp=textureLod(noiseMap,(1.98*flow+fold.rg*2.7+vec2(st.y*13.,.6*birth))/256.,0.).r;
        mass+=density*(.36+1.35*wisp+.91*fold.b)
          *smoothstep(.0,.117,h)*(1.-smoothstep(.34,1.,h));
      }
      float alpha=(1.-exp(-mass*ds*3.2/box.x))*farFade;
      // By night the lamps over the counter shine through it: paler than the
      // amber wall behind, or nobody would see it.
      vec3 hue=mix(vec3(1.,.87,.7)*litRooms,vec3(.764,.765,.813),day);
      gl_FragColor=vec4(hue,alpha);
    }`,
  });
  const P = new T.Vector3();
  return function refresh(plots) {
    let i = 0;
    for (const obj of plots.values())
      for (const [x, y, z, w, h] of obj.userData.steam ?? []) {
        if (i >= capacity) break;
        P.set(x, y, z).applyMatrix4(obj.matrixWorld);
        source.setXYZ(i, P.x, P.y, P.z);
        span.setXYZ(i, w * 2.8, h, 19.72 * x + 3.71 * z + obj.userData.h.id);
        i++;
      }
    if (!jet && i) {
      jet = new T.Mesh(geometry, surface);
      jet.layers.set(1);
      jet.frustumCulled = false;
      jet.renderOrder = 5;
      jet.raycast = () => {};
      root.add(jet);
    }
    if (jet) {
      jet.visible = i > 0;
      if (!i && geometry.instanceCount) {
        geometry.dispose();
        surface.dispose();
      }
    }
    if (i) {
      source.needsUpdate = span.needsUpdate = true;
    }
    geometry.instanceCount = i;
  };
}
