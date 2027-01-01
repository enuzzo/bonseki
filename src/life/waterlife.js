import { plateGLSL } from "../land/plate.mjs";
import * as T from "three";
import { throughWater } from "../water/refraction.mjs";
import { shoal, fishLimit } from "./fish.mjs";
import { anatomy } from "./fish-shape.mjs";
import { schools, schoolLimit } from "./schools.mjs";

// Instance data is small enough for each fish to have a different gait.
// Bend around a curved centre line. The tail follows the head through a turn.
const vertex = `
attribute vec4 site, bearing, pulse, genes;
attribute vec3 mark;
varying vec3 localPoint,skin,worldN,worldPoint;
varying vec4 traits;
void main(){
 float s=.39-position.x;
 float u=position.x;
 float amount=pulse.w*1.52;
 float b=u*amount;
 float wave=pulse.x-5.7*s;
 float power=pulse.y;
 float sway=(.004+.137*power)*s*s;
 float arc=abs(amount)>.001?(1.-cos(b))/amount:0.;
 float lengthX=abs(amount)>.001?sin(b)/amount:u;
 float tip=arc+sway*sin(wave);
 float tangent=b+5.7*sway*cos(wave)-2.*s*(.004+.137*power)*sin(wave);
 float side=position.z,high=position.y;
 // A passing wave flexes each ray of the tail and fans the dorsal.
 if(mark.x==1.)side+=mark.z*(.011+.025*power)*sin(wave+mark.y*2.7+.3);
 if(mark.x==2.)side+=mark.z*(.017+.017*power)*sin(wave+.64*mark.y);
 if(mark.x>2.5&&mark.x<4.5){
    float angle=pulse.z+.19*sign(position.z)+.68*mark.y;
    high+=mark.z*(.027+.011*power)*sin(angle);
    side*=1.+.133*mark.z*cos(angle);
    lengthX+=.031*mark.z*cos(angle+.52);
 }
 float z=tip+side*cos(tangent);
 float x=(lengthX-side*sin(tangent))*(1.-.048*power*s*s);
 vec2 direction=bearing.xy;
 vec3 across=vec3(-direction.y,0.,direction.x);
 vec3 forward=vec3(direction.x*cos(bearing.z),sin(bearing.z),direction.y*cos(bearing.z));
 vec3 up=cross(across,forward);
 float bank=-pulse.w*.33+.039*cos(pulse.x);
 mat3 basis=mat3(forward,up*cos(bank)+across*sin(bank),across*cos(bank)-up*sin(bank));
 vec3 transformed=site.xyz+site.w*(basis*vec3(x,high,z));
 worldN=basis*vec3(normal.x*cos(tangent)-normal.z*sin(tangent),normal.y,normal.z*cos(tangent)+normal.x*sin(tangent));
 worldPoint=transformed; localPoint=position; skin=mark; traits=genes;
 #include <project_vertex>
}`;

const fragment = `
uniform vec3 sun,light;
uniform float day,cloud,beam;
uniform sampler2D zbuf,noiseMap;
uniform vec2 res;
varying vec3 localPoint,skin,worldN,worldPoint;
varying vec4 traits;
float speckle(vec2 p){return texture2D(noiseMap,p/256.).x;}
float spot(vec2 p,float seed){
 vec2 cell=floor(p);
 vec2 j=.44*texture2D(noiseMap,(cell+seed+vec2(.5))/256.).zw+.28;
 return 1.-smoothstep(.15,.26,length(fract(p)-j));
}
void main(){
 if(texture2D(zbuf,gl_FragCoord.xy/res).r<gl_FragCoord.z)discard;
 float s=.39-localPoint.x;
 float h=localPoint.y;
 float kind=traits.x;
 float seed=traits.y;
 float variation=traits.z;
 float edge=skin.x;
 vec3 N=normalize(worldN+vec3(.00001));
 vec3 E=normalize(cameraPosition-worldPoint);
 vec3 L=normalize(vec3(.69*sun.x,max(.48,sun.y),.69*sun.z));
 vec2 q=vec2(s+.11*h,localPoint.z-.6*h);
 vec3 ivory=vec3(.97,.872,.69);
 vec3 lacquer=vec3(.022,.021,.029);
 vec3 ochre=vec3(.95,.477,.042);
 vec3 skinColor=ivory;
 float silver=.19;
 float detail=1.-smoothstep(.016,.047,fwidth(s));
 if(kind<.5){
   // Separate asymmetric pigments wrap around an off-white belly.
   vec2 st=q*vec2(6.7,9.3)+vec2(31.,107.)*seed;
   float broken=speckle(st*3.47);
   float red=.77*speckle(st)+.23*broken;
   float black=.76*speckle(st*1.53+31.25)+.24*speckle(st*5.31);
   float face=1.-smoothstep(.132,.223,s);
   float mask=smoothstep(-.093,-.012,h+.029*broken);
   vec3 cinnabar=mix(vec3(.75,.027,.009),vec3(1.,.181,.016),broken);
   if(variation<.53){
     float cover=smoothstep(.444,.507,red+.18*(.54-seed));
     skinColor=mix(ivory,cinnabar,cover*mask);
     if(variation>.29)skinColor=mix(skinColor,lacquer,smoothstep(.575,.653,black)*mask);
   }else if(variation<.69){
     skinColor=mix(ochre*.77,vec3(1.,.73,.18),.18+.79*red);
     silver=.36;
   }else if(variation<.82)skinColor=mix(ivory,lacquer,mask*smoothstep(.419,.498,black));
   else if(variation<.925)skinColor=mix(ivory,cinnabar,1.-smoothstep(.054,.065,length(vec2(s-.125,q.y+.036))));
   else skinColor=mix(vec3(.177,.214,.295),vec3(.55,.64,.76),red);
   if(edge>.5&&edge<4.5){
     skinColor=mix(ivory*.8,skinColor,1.-smoothstep(.0,.84,skin.z));
     if(variation>.53&&variation<.69)skinColor=mix(skinColor,ochre,.59);
   }
   skinColor*=1.-.29*face*(1.-smoothstep(-.024,.017,h));
 }else if(kind<1.5){
   float back=smoothstep(-.058,.064,h);
   vec3 body=mix(vec3(.905,.795,.52),vec3(.088,.103,.057),back);
   skinColor=mix(body,vec3(.305,.247,.097),.31*sin(3.14*back));
   vec2 p=q*vec2(23.,28.);
   float bloom=spot(p,seed*71.);
   skinColor=mix(skinColor,vec3(.035,.024,.014),bloom*.91*detail);
   skinColor=mix(skinColor,vec3(.58,.066,.007),spot(p*.6+6.84,seed*64.)*smoothstep(.016,.058,.067-h)*detail);
   if(edge>.5)skinColor=vec3(.41,.211,.059);
 }else if(kind<2.5){
   float young=step(variation,.25);
   vec3 lemon=vec3(.99,.702,.0094);
   skinColor=mix(vec3(.02,.111,.52),vec3(.019,.317,.802),.5+.48*sin(92.*h+s*4.3));
   skinColor=mix(skinColor,lemon,max(young,step(.75,s)*step(variation,.57)));
   if(edge>.5)skinColor*=.64+.41*skin.z;
 }else if(kind>4.5){
   // Damselfish: almost black from afar, violet and cobalt when the sun finds it.
   float gleam=.5+.5*sin(70.*h+9.*s);
   skinColor=mix(vec3(.012,.014,.05),vec3(.05,.075,.42),.35*gleam+.3*seed);
   if(edge>.5)skinColor=mix(vec3(.01,.012,.04),vec3(.03,.06,.5),skin.z);
   silver=.3;
 }else if(kind>3.5){
   // Sea bream: silver, a gold brow, a dark saddle at the root of the tail.
   float back=smoothstep(.0,.13,h);
   skinColor=mix(vec3(.9,.91,.88),vec3(.36,.43,.46),back);
   skinColor*=1.-.2*smoothstep(.2,.9,sin(46.*s+.8))*smoothstep(-.06,.05,h)*(1.-smoothstep(.55,.7,s));
   skinColor=mix(skinColor,vec3(.95,.66,.1),.7*(1.-smoothstep(.012,.04,abs(s-.1)))*smoothstep(.02,.07,h));
   skinColor=mix(skinColor,vec3(.02,.024,.03),smoothstep(.66,.69,s)*(1.-smoothstep(.75,.78,s)));
   if(edge>.5&&edge<4.5)skinColor=mix(skinColor,vec3(.12,.14,.15),.35+.5*skin.z);
   silver=.72;
 }else{
   float band=sin(120.*s+2.*sin(88.*localPoint.z)+sin(13.*s));
   float stripes=smoothstep(.0,.45,band)*detail;
   float back=smoothstep(-.025,.036,h);
   skinColor=mix(vec3(.83,.864,.899),mix(vec3(.046,.249,.257),vec3(.005,.046,.069),stripes),back);
   silver=.9;
 }
 if(edge<.5){
   // Stagger the short scale arcs. Fade them before a pixel can no
   // longer resolve a pair. The head and cornea remain smooth.
   vec2 sq=q*vec2(34.,39.);
   sq.x+=.48*mod(floor(sq.y),2.);
   float rim=1.-smoothstep(.035,.162,abs(length(fract(sq)-vec2(.32,.5))-.46));
   float scale=detail*smoothstep(.155,.24,s);
   skinColor*=1.+scale*(.118-.214*rim);
   silver+=.21*rim*scale;
   skinColor*=1.-.16*exp(-abs(s-.174+.25*h)*119.);
 }else if(edge<4.5){
   float ribs=sin(80.*skin.y);
   skinColor*=.9+.08*ribs*(1.-smoothstep(.016,.09,fwidth(skin.y)));
   N*=sign(dot(N,E)+.0001);
 }else{
   skinColor=mix(vec3(.42,.27,.11),vec3(.006,.009,.012),smoothstep(.19,.62,skin.y));
   silver=1.3;
 }
 float diffuse=max(0.,dot(N,L));
 if(edge>.5&&edge<4.5) diffuse=mix(diffuse,.49+.38*abs(dot(N,L)),.69);
 vec3 ambient=vec3(.236,.252,.281)*(.86+.48*N.y);
 float glint=pow(max(0.,dot(normalize(E+L),N)),33.);
 vec3 lit=skinColor*(ambient*(.14+.92*day)*(1.+.39*(1.-beam))+.895*light*sqrt(beam)*diffuse*day*(1.-cloud*.66))
         +silver*(vec3(.8,.88,.92)*glint*beam+.039)*day*(1.-.8*cloud);
 float cover=(edge>.5&&edge<4.5?1.-skin.z*.47:1.);
 gl_FragColor=vec4(lit,cover*traits.w);
}`;

// A soft contact follows the light under water. Fragments are accepted only
// where the same ray reaches the local bed. Its small alpha codes shadow.
const shadowVertex = `${plateGLSL}
attribute vec4 site,bearing;
uniform vec3 sun;
uniform float cloud,day,sea,beam;
uniform sampler2D shore;
varying vec2 q;
varying float shade;
void main(){
 vec2 d=bearing.xy;
 float dist=max(.0,site.y-bearing.w);
 vec2 foot=site.xz-sun.xz*dist*.51;
 vec2 p=foot+site.w*(d*(position.x*.57-.014)+vec2(-d.y,d.x)*position.y*.228)*(1.+.28*dist);
 float bed=texture2D(shore,nodeUV(p)).r+sea;
 vec3 transformed=vec3(p.x,bed+.018,p.y);
 q=position.xy;
 shade=.275*day*min(1.,beam)*(1.-cloud)*exp(-1.28*dist)*(1.-smoothstep(-.09,.0,bed-sea));
 #include <project_vertex>
}`;

const shadowFragment = `
uniform vec2 res;
uniform sampler2D zbuf;
varying vec2 q;
varying float shade;
void main(){
 float strength=shade*(1.-smoothstep(.14,1.,dot(q,q)));
 if(strength<.004||texture2D(zbuf,gl_FragCoord.xy/res).r<gl_FragCoord.z-.00004)discard;
 gl_FragColor=vec4(0.,0.,0.,strength);
}`;

export function swimmers(renderer, u, canvas, height, blocked, pond, readTops) {
  const model = shoal(height, blocked);
  u.shoalActive = { value: 0 };
  u.shoalImage = { value: null };
  u.shoalDepth = { value: null };
  let target,
    body,
    shade,
    kind = -1,
    last,
    population = -1;
  const tank = new T.Scene();
  tank.add(pond.below);
  function buffer() {
    return new T.InstancedBufferAttribute(
      new Float32Array(fishLimit * 4),
      4,
    ).setUsage(T.DynamicDrawUsage);
  }
  const site = buffer(),
    bearing = buffer(),
    pulse = buffer(),
    genes = buffer();
  function part(g, vertexShader, fragmentShader, own) {
    const mat = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: u,
      side: T.DoubleSide,
    });
    throughWater(mat, u);
    const mesh = new T.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.layers.set(1);
    if (!own) {
      g.setAttribute("site", site);
      g.setAttribute("bearing", bearing);
    }
    tank.add(mesh);
    return mesh;
  }
  function fill(live) {
    const k = model.kind;
    if (!target) {
      target = new T.WebGLRenderTarget(1, 1, {
        depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
      });
      const g = new T.InstancedBufferGeometry().copy(
        new T.PlaneGeometry(2, 2, 4, 3),
      );
      shade = part(g, shadowVertex, shadowFragment);
      shade.renderOrder = -2;
    }
    shade.visible = live;
    if (body) body.visible = live;
    if (!live) return;
    if (k !== kind) {
      if (body) {
        tank.remove(body);
        body.geometry.dispose();
        body.material.dispose();
      }
      body = part(anatomy(k), vertex, fragment);
      body.geometry.setAttribute("pulse", pulse);
      body.geometry.setAttribute("genes", genes);
      kind = k;
    }
    const school = model.fish,
      count = school.length;
    body.geometry.instanceCount = shade.geometry.instanceCount = count;
    for (let i = 0; i < count; i++) {
      const f = school[i];
      site.setXYZW(i, f.x, f.y, f.z, f.length);
      bearing.setXYZW(i, Math.cos(f.dir), Math.sin(f.dir), f.pitch, f.floor);
      pulse.setXYZW(i, f.phase, f.bend ?? 0.3, f.fins, f.turn);
      genes.setXYZW(i, k, f.seed, ((f.id * 17 + 2) % 31) / 31, f.fade);
    }
    site.needsUpdate =
      bearing.needsUpdate =
      pulse.needsUpdate =
      genes.needsUpdate =
        true;
  }
  // The schools of the open sea: one mesh a species, with its own numbers.
  const banks = new Map();
  let company = [],
    clock = 0;
  function bank(k) {
    const g = anatomy(k),
      own = ["site", "bearing", "pulse", "genes"].map((name) => {
        const a = new T.InstancedBufferAttribute(
          new Float32Array(schoolLimit * 4),
          4,
        ).setUsage(T.DynamicDrawUsage);
        g.setAttribute(name, a);
        return a;
      }),
      mesh = part(g, vertex, fragment, own);
    return { mesh, own, count: 0 };
  }
  function gather(s) {
    company = s?.schools?.length
      ? schools(s.schools, s.seed, height, s.level, clock, company)
      : [];
    canvas.dataset.schools = String(company.length);
  }
  function fillBanks() {
    for (const b of banks.values()) b.count = 0;
    for (const f of company) {
      let b = banks.get(f.kind);
      if (!b) banks.set(f.kind, (b = bank(f.kind)));
      const i = b.count++,
        [place, way, beat, looks] = b.own;
      place.setXYZW(i, f.x, f.y, f.z, f.length);
      way.setXYZW(i, Math.cos(f.dir), Math.sin(f.dir), f.pitch, f.floor);
      beat.setXYZW(i, f.phase, f.bend, f.fins, f.turn);
      looks.setXYZW(i, f.kind, f.seed, f.shade, 1);
    }
    for (const b of banks.values()) {
      b.mesh.visible = b.count > 0;
      b.mesh.geometry.instanceCount = b.count;
      if (b.count) for (const a of b.own) a.needsUpdate = true;
    }
  }
  function sync(s, grove, terrain = false) {
    const changed = grove !== population;
    if (changed || last !== s || terrain) {
      population = grove;
      model.populate(s, readTops());
      last = s;
      canvas.dataset.fish = String(model.fish.length);
      canvas.dataset.schoolOrigin = model.fish.length
        ? [model.fish[0].x, model.fish[0].z].map((n) => n.toFixed(2)).join(",")
        : "";
      const notice = document.querySelector("#fish-note");
      if (notice)
        notice.textContent = !s.fish
          ? ""
          : !model.fish.length
            ? "Serve acqua più profonda."
            : model.fish.length < s.fishCount
              ? "Qui c’è spazio per " + model.fish.length + " pesci."
              : "";
    }
  }
  function advance(dt, s, grove, terrain) {
    u.shoalActive.value = 0;
    clock += dt;
    gather(s);
    if (!s.fish) {
      if (last?.fish) {
        model.populate(s, null);
        canvas.dataset.fish = "0";
        last = null;
        population = -1;
      }
      if (
        !pond.below.visible &&
        !company.length &&
        target &&
        target.width > 1
      ) {
        target.setSize(1, 1);
        u.shoalDepth.value = u.shoalImage.value = null;
      }
      return;
    }
    sync(s, grove, terrain);
    if (model.fish.length)
      model.advance(
        dt,
        s,
        s.type === 4 ? u.flow.value.image.data : null,
        u.drive.value.x >= 0 ? u.vessel.value : null,
      );
  }
  function draw(camera, hidden) {
    const live = Boolean(last?.fish && model.fish.length);
    if (hidden || (!live && !company.length && !pond.below.visible)) return;
    fill(live);
    fillBanks();
    target.setSize(u.res.value.x, u.res.value.y);
    const old = renderer.getRenderTarget(),
      shadow = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    try {
      renderer.setRenderTarget(target);
      renderer.render(tank, camera);
      u.shoalActive.value = 1;
      u.shoalImage.value = target.texture;
      u.shoalDepth.value = target.depthTexture;
    } finally {
      renderer.setRenderTarget(old);
      renderer.shadowMap.needsUpdate = shadow;
    }
  }
  return {
    advance,
    draw,
    clear: model.clear,
    center: () => model.fish.length && model.anchor,
  };
}
