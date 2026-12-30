import * as T from "three";
const { sin, cos, hypot, exp } = Math;
export function coast(x, z) {
  function stack(a, b, r, h) {
    const d =
      hypot(x - a, z - b) +
      0.09 * sin(5 * x + z) * cos(4 * z) +
      0.045 * sin(z * 13 + x * 7);
    return h / (1 + exp((d - r) * 6)) + 0.63 * exp((-d * d) / 6);
  }
  return (
    -2.72 +
    0.12 * sin(x * 2 + z) * cos(z * 2) +
    stack(-3.35, -1.7, 1.94, 4.46) +
    stack(2.28, -2.14, 1.65, 3.8)
  );
}
const noise = `
float hash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
 vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 vec2 k=vec2(1.,0.);
 return mix(mix(mix(hash(i),hash(i+k.xyy),u.x),mix(hash(i+k.yxy),hash(i+k.xxy),u.x),u.y),mix(mix(hash(i+k.yyx),hash(i+k.xyx),u.x),mix(hash(i+k.yxx),hash(i+1.),u.x),u.y),u.z);
}`;
export function optics(scene, renderer, camera, land, water, orbit) {
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
  });
  const time = { value: 0 },
    resolution = { value: new T.Vector2() },
    dir = { value: new T.Vector3() };
  land.material.flatShading = false;
  land.material.onBeforeCompile = (s) => {
    s.uniforms.clock = time;
    s.vertexShader =
      "varying vec3 pos;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n pos=position;",
      );
    s.fragmentShader =
      "varying vec3 pos;uniform float clock;\n" +
      noise +
      "\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 float a=noise(pos*3.1),b=noise(pos*12.),c=noise(pos*47.);
 float strata=sin(21.*pos.y+3.*a+1.6*b+pos.x);
 float shade=.43+.53*a+.36*b+.4*(c-.5)-.28*smoothstep(.72,1.,strata);
 diffuseColor.rgb*=shade;
 diffuseColor.rgb*=mix(vec3(.18,.58,.64),vec3(1.),smoothstep(-2.8,.24,pos.y));
 vec2 p=pos.xz*4.+pos.y;
 float l=sin(p.x+sin(1.7*p.y+clock))+cos(1.43*p.y+sin(p.x+clock*.7));
 diffuseColor.rgb+=vec3(.11,.23,.18)*exp(-9.*abs(l))*smoothstep(.0,1.,-pos.y);
 `,
      );
  };
  const state = { value: new T.Vector4(0.1, 1, 1, 0) };
  const uniforms = {
    state,
    t: { value: target.texture },
    depth: { value: target.depthTexture },
    clock: time,
    res: resolution,
    eye: dir,
  };
  const material = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
 uniform float clock;uniform vec4 state;attribute vec2 basin;varying vec3 p;varying vec2 hydro;varying float crest;
 void main(){p=position;hydro=basin;
 vec2 q=p.xz;
 float t=clock*state.y;
 float w=.56*sin(dot(q,vec2(.72,2.1))+t*1.7)+.27*sin(dot(q,vec2(-1.6,2.7))+t*2.15)+.15*sin(dot(q,vec2(2.4,4.6))+t*2.9)+.06*sin(dot(q,vec2(-4.3,6.1))+t*3.1);
 crest=w+.24*w*w;
 float fade=smoothstep(0.,.66,basin.x)*smoothstep(0.,.46,6.-max(abs(q.x),abs(q.y)));
 p.y+=state.x*crest*fade*mix(.27,1.,basin.y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:
      `
 uniform vec4 state; varying vec2 hydro;varying float crest; uniform sampler2D t,depth;uniform float clock;uniform vec2 res;uniform vec3 eye;varying vec3 p;
 ` +
      noise +
      `
 void main(){
 if(hydro.x<.001)discard;
 vec2 uv=gl_FragCoord.xy/res;
 float d=max(0.,texture2D(depth,uv).r-gl_FragCoord.z)*120.;
 vec2 q=p.xz;
 float a=noise(vec3(q*1.44,.24*clock)),b=noise(vec3(q*4.4,.4*clock));
 vec2 slope=vec2(cos(q.x*2.+q.y*1.6+clock),cos(q.y*3.-clock*.8+q.x))*.075+vec2(a-.5,b-.5)*.24;
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 if(n.y<0.)n=-n;
 slope*=min(1.,state.x*6.);
 n=normalize(n+vec3(-slope.x,0.,-slope.y)*.45);
 slope-=n.xz*.43;
 vec2 off=slope*.043*min(1.,d);
 vec2 sampleUV=uv+off;
 if(texture2D(depth,sampleUV).r<gl_FragCoord.z)sampleUV=uv;
 vec3 sand=texture2D(t,sampleUV).rgb;
 vec3 refl=reflect(-eye,n);
 float fres=.03+.97*pow(1.-abs(dot(eye,n)),5.);
 vec3 sky=mix(vec3(.018,.048,.095),vec3(.43,.64,.77),smoothstep(.08,.74,refl.y));
 sky+=vec3(.9,.84,.64)*pow(max(0.,dot(refl,normalize(vec3(-.6,.46,-.7)))),66.);
 float tropic=state.z*smoothstep(.15,.85,hydro.y);
 vec3 absorb=exp(-mix(vec3(.18,.08,.14),vec3(.55,.14,.08),tropic)*d);
 sky*=1.-state.w*.72;
 vec3 deep=mix(vec3(.007,.13,.115),vec3(.001,.22,.27),tropic);
 vec3 col=mix(deep*(1.-state.w*.84),sand*(1.-state.w*.63),absorb);
 col*=mix(vec3(1.),vec3(.56,1.34,1.26),tropic);
 float detail=noise(vec3(q*23.+slope*2.,clock*.6));
 float fine=noise(vec3(q*71.,clock*.9));
 float streak=abs(sin(q.y*32.+q.x*8.+a*10.+detail*4.+clock*3.));
 float foam=smoothstep(.48,1.08,crest+(b-.5)*.54)*smoothstep(.1,.45,state.x);
 foam*=.11+.73*smoothstep(.43,.78,.42*detail+.36*fine+.22*streak);
 foam+=.11*state.w*smoothstep(.62,.85,b)*fine;

 foam+=exp(-hydro.x*3.)*smoothstep(.21,.76,b+.25*sin(14.*hydro.x-clock*1.8))*min(1.,state.x*8.);
 col=mix(col,vec3(.8,.94,.93),clamp(foam,0.,.86));
 col=mix(col,sky,fres);
 col+=min(1.,state.x*9.)*vec3(.6,.81,.76)*(1.-smoothstep(.01,.19,d))*(.2+.8*b);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
  });
  water.material = material;
  const edge = new T.Mesh(
    new T.BoxGeometry(12, 3, 12),
    new T.MeshBasicMaterial({
      color: 0x08777b,
      transparent: true,
      opacity: 0.32,
      side: T.FrontSide,
      depthWrite: false,
    }),
  );
  edge.geometry.clearGroups();
  for (let i of [0, 1, 4, 5]) edge.geometry.addGroup(i * 6, 6, 0);
  edge.material = [edge.material];
  edge.position.y = -1.5;
  scene.add(edge);
  const tower = new T.Group();
  scene.add(tower);
  function cyl(r1, r2, h, y, c, glow = false) {
    let mesh = new T.Mesh(
      new T.CylinderGeometry(r1, r2, h, 40),
      glow
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({ color: c }),
    );
    mesh.position.y = y;
    mesh.castShadow = true;
    tower.add(mesh);
    return mesh;
  }
  const iron = 0x34302a;
  cyl(0.37, 0.54, 2.1, 0.94, 0xeee4cc);
  cyl(0.55, 0.6, 0.22, 0.07, 0x776b56);
  cyl(0.54, 0.42, 0.16, 2, iron);
  cyl(0.36, 0.36, 0.45, 2.28, 0xffefb5, true);
  cyl(0.03, 0.46, 0.29, 2.65, iron);
  cyl(0.025, 0.025, 0.32, 2.87, iron);
  for (let i = 0; i < 16; i++) {
    let a = (i * Math.PI) / 8;
    let bar = cyl(0.012, 0.012, 0.31, 2.22, iron);
    bar.position.x = 0.51 * cos(a);
    bar.position.z = 0.51 * sin(a);
    if (i % 2 === 0) {
      bar = cyl(0.015, 0.015, 0.48, 2.29, iron);
      bar.position.x = 0.36 * cos(a);
      bar.position.z = 0.36 * sin(a);
    }
  }
  let rail = new T.Mesh(
    new T.TorusGeometry(0.51, 0.018, 6, 48),
    new T.MeshStandardMaterial({ color: iron }),
  );
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 2.37;
  tower.add(rail);
  const light = new T.PointLight(0xffbf57, 4, 4);
  light.position.y = 2.37;
  tower.add(light);
  const beam = new T.Mesh(
    new T.ConeGeometry(0.68, 5, 32, 1, true)
      .rotateZ(Math.PI / 2)
      .translate(2.5, 0, 0),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        "varying float x;void main(){x=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying float x;void main(){gl_FragColor=vec4(1.,.78,.44,.24*pow(max(0.,1.-x*.2),1.6));}",
    }),
  );
  beam.position.y = 2.26;
  tower.add(beam);
  // Reuse the opaque pass including depth. Animated elements render on top.
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthFunc: T.AlwaysDepth,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `uniform sampler2D t,depth;uniform vec2 res;void main(){vec2 uv=gl_FragCoord.xy/res;gl_FragDepth=texture2D(depth,uv).r;gl_FragColor=texture2D(t,uv);
 #include <colorspace_fragment>
 }`,
    }),
  );
  backdrop.renderOrder = -99;
  backdrop.frustumCulled = false;
  scene.add(backdrop);
  for (const m of [water, beam, edge, backdrop]) m.layers.set(1);
  let changed = true;
  orbit.addEventListener("change", () => (changed = true));
  return {
    profile(name) {
      const modes = {
        Specchio: [0, 0, 0.4, 0],
        Placida: [0.035, 0.52, 0.45, 0],
        Alpina: [0.055, 0.66, 0, 0],
        Caraibi: [0.145, 1, 1, 0],
        Oceano: [0.28, 1.2, 0.7, 0.52],
        "Grandi onde": [0.76, 1.24, 0.75, 0.38],
        Tempesta: [0.68, 1.87, 0.5, 0.92],
        Temporale: [0.54, 1.61, 0.6, 1],
      };
      state.value.fromArray(modes[name] || modes.Caraibi);
      changed = true;
    },
    place(h) {
      tower.position.set(2.28, h, -2.14);
      tower.visible = h > 0.1;
      changed = true;
    },
    render(ms) {
      time.value = ms * 0.001;
      beam.rotation.y = ms * 0.0004 + 2.6;
      renderer.getDrawingBufferSize(resolution.value);
      const { x, y } = resolution.value;
      if (x !== target.width || y !== target.height) {
        target.setSize(x, y);
        changed = true;
      }
      if (changed) {
        dir.value.copy(camera.position).sub(orbit.target).normalize();
        camera.layers.set(0);
        renderer.setClearColor(0x101d27, 1);
        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        camera.layers.set(1);
        changed = false;
      }
      renderer.render(scene, camera);
    },
  };
}
