import { plateGLSL } from "../land/plate.mjs";
import { hullMotion } from "./response.mjs";
import { helm } from "./helm.mjs";
import * as T from "three";
import { hull } from "./hull.mjs";
import { wasen } from "./wasen.mjs";
import { wavePoint } from "../render/material";
import { rigVertex, rigShadow, rigShadows, seaGlass } from "./marine";
import { airInRain } from "../water/swash";
import { courseOverlay } from "./course";

// All vertices sample the same five locations. No CPU readback from OceanSim.
// A single texel gives the water and both hull passes the same support plane.
const floatShader =
  `
uniform sampler2D shore,travel,d0,d1,d2;
uniform vec2 breeze;
uniform float time,amp,sea,river,roughSea;
uniform vec3 drive;
uniform vec4 vessel;
` +
  wavePoint +
  `${plateGLSL}
uniform vec3 riverSupport;
float heightAt(vec2 q){
 float crest;
 vec2 guess=q;
 for(int i=0;i<3;i++)guess+=.74*(q-wavePoint(guess,crest).xz);
 return wavePoint(guess,crest).y;
}
void main(){
 vec2 q=vessel.xy,f=vessel.zw,r=vec2(-f.y,f.x);
 if(river>.5 && (hasCascade<.5 || texture2D(cascades,nodeUV(q)).r<.001)){
   gl_FragColor=vec4(vec3(sea,0.,drive.z)+riverHeight*riverSupport,1.);
   return;
 }
 float mid=heightAt(q),bow=heightAt(q+f*2.35),stern=heightAt(q-f*2.35);
 float left=heightAt(q-r*.96),right=heightAt(q+r*.96);
 float h=(mid*2.+bow+stern+left+right)/6.;
 vec2 slope=vec2(clamp((bow-stern)/4.7,-.54,.54),clamp((right-left)/1.92,-.62,.62));
 gl_FragColor=vec4(h,slope+vec2(.0,drive.z),1.);
}`;
const vertex =
  rigVertex +
  `
uniform sampler2D support;
uniform vec3 observer;
uniform vec4 vessel;
uniform vec3 hullColor;
attribute vec3 pigment;
attribute float kind;
varying vec3 tint,norm,local,viewDelta;
varying float lamp;
void main(){
 vec2 q=vessel.xy,f=vessel.zw,r=vec2(-f.y,f.x);
 vec3 waterline=texture2D(support,vec2(.5)).xyz;
 float h=waterline.x;
 vec3 X=normalize(vec3(f.x,waterline.y,f.y));
 vec3 Y=normalize(cross(vec3(r.x,waterline.z,r.y),X));
 mat3 basis=mat3(X,Y,cross(X,Y));
 vec3 off=basis*position;
 sunChart=projectRig(off);
 deckP=vec3(q.x,h,q.y)+off;
 #ifdef LIGHT_PASS
 gl_Position=vec4(sunChart,1.);
 return;
 #endif
 norm=basis*normal;
 local=position;
 lamp=kind;
 tint=kind==1.?hullColor:pigment;
 #ifdef MIRROR
 // Intersect the ray from the reflected eye with the moving hull's
 // tangent plane. Projection and paint must follow the actual camera,
 // including when the boat is away from the optical axis.
 vec3 cam=observer-vec3(q.x,h,q.y);
 float above=max(.145*length(cam),dot(cam,Y));
 vec3 virtualEye=cam-Y*(above+dot(cam,Y));
 float w=max(above+local.y,.1);
 vec2 proj=(off.xz*above+virtualEye.xz*local.y)/w;
 viewDelta=virtualEye-off;
 gl_Position=vec4(proj/9.,-dot(off,normalize(virtualEye))*.12,1.)*w;
 #else
 viewDelta=observer-vec3(q.x,h,q.y)-off;
 gl_Position=projectionMatrix*viewMatrix*vec4(vec3(q.x,h,q.y)+off,1.);
 #endif
}`;
const fragment =
  `
uniform vec3 sun,light,sky,water;
uniform vec4 vessel;
uniform float day,cloud,time,amp,beam;
varying vec3 tint,norm,local,viewDelta;
varying float lamp;
` +
  rigShadow +
  seaGlass +
  airInRain +
  `
void main(){
 vec3 v=normalize(viewDelta),n=normalize(norm);
 float facing=dot(v,n);
 float visible=onDeck();
 float board=local.z*8.15+local.y*6.6;
 float foot=max(.006,fwidth(board));
 #ifdef MIRROR
 if(local.y<-.062)discard;
 #endif
 #ifdef PANE
 // The panes form a convex shell. Traverse its back then front surfaces
 // even in the mirror camera, whose projected winding can be reversed.
 #ifdef FAR_PANE
 if(facing>=0.)discard;
 #else
 if(facing<0.)discard;
 #endif
 #endif
 if(facing<0.)n=-n;
 float lit=max(dot(sun,n),0.)*(1.-cloud)*visible*beam;
 float cosine=clamp(dot(v,n),0.,1.);
 vec3 reflected=reflect(-v,n);
 float spec=clamp(dot(reflected,sun),0.,1.);
 float edge=pow(1.-cosine,5.);
 float alpha=1.;
 vec3 bounce=vec3(1.,.425,.119);
 float litCabin=(1.-.955*smoothstep(.0,.69,day))*nightCabin;
 float lampFalloff=1./(.15+dot(local-vec3(.11,1.91,.02),local-vec3(.11,1.91,.02)));
 vec3 c;
 #ifdef PANE
 float visor=1.-.70*smoothstep(1.805,1.99,local.y);
 float front=smoothstep(.69,1.20,local.x);
 float stain=.018+pow(glazing,1.27)*mix(1.29,.49,front);
 vec4 slab=marineGlass(cosine,stain);
 vec3 outside=cabinWorld(reflected,deckP,visor);
 vec3 insideReflection=.069*day*vec3(.31,.43,.45)+bounce*(.077+.11*lampFalloff)*litCabin;
 vec3 mirror=facing>0.?outside:insideReflection;
 // Trace deposits along the foot of the glazing, clear in its centre.
 vec2 panePoint=vec2(local.x+.87*local.z,local.y);
 float deposit=grainAt(panePoint*241.);
 float salt=wear*(.017*smoothstep(.68,.92,deposit)+.045*exp(-37.*abs(local.y-1.177))*deposit);
 vec3 glint=light*beam*(1.-cloud)*visible*day*pow(spec,315.)*1.8;
 vec3 rim=slab.z*vec3(.006,.023,.023)*day;
 alpha=1.-slab.y;
 c=(slab.x*(mirror+glint)+rim+salt*day)/max(.001,alpha);
 #else
 float inside=(1.-smoothstep(.72,.86,abs(local.z)))*(1.-smoothstep(.95,1.34,abs(local.x-.15)))*step(1.13,local.y)*(1.-step(1.99,local.y));
 vec3 fill=mix(vec3(.052,.085,.168),vec3(.304,.36,.408),day)*(.82+.41*n.y);
 fill*=(.94+.28*cloud)*(1.+.31*(1.-beam));
 vec3 paint=tint;
 float wood=step(tint.g*1.49,tint.r)*step(tint.b*1.31,tint.g)*step(lamp,.5)*step(.052,tint.g);
 if(wood>.5){
   float base=grainAt(vec2(local.x*2.7,floor(board)*11.3));
   float vein=grainAt(vec2(local.x*7.9,board*13.+.55*base));
   float grain=grainAt(vec2(local.x*16.1,board*43.+.7*vein));
   float seam=(1.-smoothstep(.008,.021+.46*foot,abs(fract(board)-.5)))*(.033/(.033+.33*foot));
   paint*=.74+.28*base+.20*vein+.26*(grain-.5)-.69*seam;
   paint=mix(paint,vec3(.29,.211,.152),.32*wear*grain);
 }
 vec2 grainQ=vec2(local.x-.26*local.z,local.y+local.z*.82);
 float fleck=grainAt(grainQ*107.);
 float uneven=grainAt(grainQ*7.34);
 paint*=1.+wear*(.081*(fleck-.5)+.043*(uneven-.5));
 c=paint*(fill+light*(.17+.913*day)*lit);
 if(lamp>.5 && lamp<1.5){
   // Gelcoat has a colder lower edge. The wavelets throw strips of light
   // along the waterline, occluded behind each hanging fender.
   float belt=local.y/(1.+(.166*pow(abs(local.x/3.45),2.)+.035*local.x)/.84);
   float wet=1.-smoothstep(.025,.61,belt);
   float lip=smoothstep(.543,.62,belt);
   vec2 q=vec2(local.x-.26*local.z,belt);
   float line=sin(5.3*q.x+10.*q.y+.73*sin(4.5*q.x+time*1.6)+time*.57);
   line+=.64*cos(q.x*2.35-q.y*14.-time*2.11)+.24*sin(19.*q.x-8.6*q.y+time);
   // Broken caustic crests, filtered when they narrow to a pixel.
   float width=.075+min(.62,fwidth(line));
   float glint=(.18+.82*smoothstep(.22,.74,uneven))*width/(width*width+line*line);
   glint*=.31*day*beam*(1.-cloud)*min(1.,amp*2.);
   float fender=min(abs(local.x-1.08),abs(local.x+1.52));
   float ao=1.-.38*exp(-fender*8.)*(1.-smoothstep(.57,.74,belt));
   c*=vec3(1.-.39*wet,1.-.24*wet,1.-.19*wet)*ao*(1.-.184*lip);
   c+=wet*day*(.042+.41*glint)*mix(water,vec3(.62,.85,.96),.55);
   c*=1.-wear*exp(-8.*max(.0,belt-.05))*(.13+.28*uneven+.17*fleck);
 }
 c*=boatOcclusion(local,inside);
 vec3 toBulb=normalize(vec3(.11,1.91,.02)-local);
 float sideLight=.17+.83*max(.0,dot(n,
    vec3(vessel.z*toBulb.x-vessel.w*toBulb.z,toBulb.y,vessel.w*toBulb.x+vessel.z*toBulb.z)));
 c+=bounce*litCabin*lampFalloff*(.019+inside*(.049+.78*tint.r)*sideLight);
 if(local.y<1.13){
    float shadow=1.-smoothstep(.81,1.26,max(abs(local.z),.83*abs(local.x-.31)));
    c*=.77+.23*smoothstep(.0,.63,local.y)-.35*shadow;
    c+=vec3(.007,.031,.034)*day*exp(-local.y*local.y*8.);
 }
 if(lamp>3.5){
   // A narrow reflection of the horizon and the deck on stainless rails.
   float band=reflected.y;
   float strip=exp(-33.*abs(band-.088));
   vec3 steel=mix(water*.19+vec3(.038,.048,.045),sky*1.18+vec3(.29,.31,.32),smoothstep(-.014,.14,band));
   steel+=vec3(.35,.29,.24)*exp(-9.*abs(band+.48));
   steel+=light*beam*(3.25*pow(spec,76.)+.58*strip)*visible*(1.-cloud);
   steel=mix(steel,vec3(dot(steel,vec3(.27,.64,.09))),.54);
   c=c*.09+steel*(.068+.841*day)*(.43+.57*visible);
   c+=bounce*.062*lampFalloff*litCabin;
 }else if(lamp>2.5){
   float power=local.y<2.?litCabin:1.-.91*day;
   c=mix(c,tint*(.61+power*3.1),clamp(power*2.,.0,1.));
 }else{
   float clearCoat=step(.49,tint.g)+.3*wood;
   float glass=step(2.19,local.y)*step(abs(local.x+.3),.404)*step(abs(local.z),.472);
   vec3 reflection=mix(water*.28,sky, smoothstep(-.22,.63,reflected.y));
   c+=reflection*day*(.041*clearCoat+.141*edge+.1*glass);
   c+=light*lit*(.096+clearCoat*.58+.71*glass)*pow(spec,106.);
 }
 #endif
 c=mix(c,.75+.25*(1.-exp(-4.*max(vec3(0.),c-.75))),step(.75,c));
 #ifndef MIRROR
 c=throughRain(c,deckP,rain,day,cloud,sea);
 #endif
 gl_FragColor=vec4(c,alpha);
 #ifndef MIRROR
 #include <colorspace_fragment>
 #endif
}`;

export function launch(scene, un, renderer, occupied, submit, depths) {
  const pilot = helm(submit, depths, occupied);
  const mirror = new T.WebGLRenderTarget(192, 192, {
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    }),
    reflected = new T.Scene();
  const camera = new T.Camera();
  const support = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    type: T.HalfFloatType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  const probe = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: un,
      depthTest: false,
      depthWrite: false,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: floatShader,
    }),
  );
  probe.frustumCulled = false;
  Object.assign(un, {
    support: { value: support.texture },
    riverSupport: { value: new T.Vector3() },
    vessel: { value: new T.Vector4() },
    sternLine: { value: pilot.history },
    wash: { value: 0.78 },
    drive: { value: new T.Vector3() },
    hullColor: { value: new T.Color() },
    wooden: { value: 0 },
    glazing: { value: 0.34 },
    nightCabin: { value: 1 },
    reflectionMap: { value: mirror.texture },
  });
  const [geo, panes] = hull();
  const drawRig = rigShadows(geo, un, vertex);
  const bodies = [],
    glazed = [];
  let shell = geo,
    barge;
  function mesh(reflect, glass = false, far = false) {
    const m = new T.Mesh(
      glass ? panes : geo,
      new T.ShaderMaterial({
        uniforms: un,
        defines: {
          ...(reflect ? { MIRROR: 1 } : {}),
          ...(glass ? { PANE: 1 } : {}),
          ...(far ? { FAR_PANE: 1 } : {}),
        },
        vertexShader: vertex,
        fragmentShader: fragment,
        side: T.DoubleSide,
        transparent: glass,
        depthWrite: !glass,
        forceSinglePass: true,
      }),
    );
    m.frustumCulled = false;
    (glass ? glazed : bodies).push(m);
    m.renderOrder = glass ? (far ? 1 : 2) : 0;
    return m;
  }
  const boat = mesh(false);
  boat.layers.set(1);
  const glass = mesh(false, true);
  glass.layers.set(1);
  const farGlass = mesh(false, true, true);
  farGlass.layers.set(1);
  scene.add(boat, farGlass, glass);
  reflected.add(mesh(true), mesh(true, true, true), mesh(true, true));
  const motion = hullMotion();
  let overlay;
  function update(dt, state, hidden, stream, coast, editing) {
    const { mooring, livery } = state;
    un.drive.value.set(-1, 0, 0);
    farGlass.visible = glass.visible = boat.visible = false;
    const nav = pilot.tick(hidden ? 0 : dt, state, coast, editing);
    if (hidden || !nav.active) return nav;
    const { x, z, a, power, count, roll } = nav;
    farGlass.visible = glass.visible = boat.visible = true;
    un.vessel.value.set(x, z, Math.cos(a), Math.sin(a));
    un.drive.value.set(power, count, roll);
    un.wash.value = (state.wake ?? 78) * 0.01;
    un.glazing.value = (state.glassTint ?? 34) * 0.01;
    un.nightCabin.value = (state.cabinLight ?? 82) / 82;
    un.hullColor.value.set([0xfff9ec, 0xba3620, 0x126c77, 0x8a6040][livery]);
    const timber = livery === 3;
    un.wooden.value = Number(timber);
    const wanted = timber ? (barge ??= wasen()) : geo;
    if (shell !== wanted) {
      shell = wanted;
      for (const m of bodies) m.geometry = shell;
    }
    for (const m of glazed) m.visible = !timber;
    if (un.river.value) {
      un.riverSupport.value.set(...motion(stream, mooring, dt, x, z, a));
    }
    renderer.setRenderTarget(support);
    renderer.render(probe, camera);
    drawRig(renderer, shell);
    renderer.setRenderTarget(mirror);
    renderer.render(reflected, camera);
    renderer.setRenderTarget(null);
    return nav;
  }
  return {
    update,
    route(active) {
      if (active) overlay ??= courseOverlay(scene, un, renderer);
      overlay?.(active ? pilot.passage() : null);
    },
    clear: pilot.clear,
    location: pilot.location,
    travel: pilot.travel,
    receive: pilot.receive,
  };
}
