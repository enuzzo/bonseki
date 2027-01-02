import { plateGLSL } from "../land/plate.mjs";
import * as T from "three";
import { treeStart, formsPerSpecies } from "./arboretum.mjs";
import { hashCell } from "../land/landform.mjs";
import { surfaceDrift } from "../water/eddy.mjs";
import { wavePoint } from "../render/material";

// Each emitter lives on the last bud of a real shoot. The packed pose
// handed to the GPU and this CPU list share their opening rank.
const capacity = 8192;
function crownSites(g) {
  return g.userData.buds;
}
function seeds(forms, forest, season, origins, samples, density, cache) {
  let total = 0;
  const first = treeStart + formsPerSpecies * (season === 1 ? 3 : 1);
  // Alder through cherry. Neither conifer sheds leaves or petals here.
  const end = Math.min(forms.length, treeStart + formsPerSpecies * 4);
  for (let i = first; i < end; i++) total += forest[i]?.count || 0;
  if (!total) return 0;
  const per = Math.max(
    1,
    Math.min(season === 1 ? 116 : 79, Math.floor(capacity / total)),
  );
  let n = 0;
  for (let i = first; i < end; i++) {
    const layer = forest[i];
    if (!layer?.count) continue;
    const species = Math.floor((i - treeStart) / formsPerSpecies) + 1;
    const sites = (cache[i] ??= crownSites(forms[i]));
    if (!sites.length) continue;
    const m = layer.instanceMatrix.array;
    for (let j = 0; j < layer.count; j++) {
      const b = j * 16;
      let id = hashCell(
        Math.round(m[b + 12] * 303),
        Math.round(m[b + 14] * 303),
        i,
      );
      const next = () =>
        (id = (Math.imul(id, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (let f = 0; f < per && n < capacity; f++, n++) {
        const [x, y, z, rank] = sites[Math.floor(next() * sites.length)];
        for (let l = 0; l < 3; l++)
          origins.setComponent(
            n,
            l,
            m[b + 12 + l] + m[b + l] * x + m[b + 4 + l] * y + m[b + 8 + l] * z,
          );
        const site = m[b + 12] * 0.33242 + m[b + 14] * 0.81557;
        const weight = rank * 5.783 + (site - Math.floor(site)) * 0.82;
        density.setX(n, weight - Math.floor(weight));
        origins.setW(
          n,
          season === 1
            ? 0.82 * rank + 0.18 * (site - Math.floor(site))
            : species,
        );
        samples.setXYZW(n, next(), (f + next()) / per, next(), next());
      }
    }
  }
  return n;
}
export function annualFall(scene, un, canvas) {
  const g = new T.InstancedBufferGeometry();
  // A folded blade with a central crease. Vertex orientation changes in 3D,
  // rather than keeping the receiving face towards the camera.
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        0, 0, -1, -0.51, 0.14, -0.27, 0, -0.22, 0.04, 0.57, 0.13, -0.31, -0.49,
        0.117, 0.55, 0.44, 0.132, 0.52, 0, 0.05, 1,
      ],
      3,
    ),
  );
  g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 5, 3, 4, 6, 2, 2, 6, 5]);
  const origins = new T.InstancedBufferAttribute(
    new Float32Array(4 * capacity),
    4,
  );
  const samples = new T.InstancedBufferAttribute(
    new Float32Array(4 * capacity),
    4,
  );
  const density = new T.InstancedBufferAttribute(new Float32Array(capacity), 1);
  for (const a of [origins, samples, density]) a.setUsage(T.DynamicDrawUsage);
  g.setAttribute("densityRank", density);
  g.setAttribute("treeTip", origins);
  g.setAttribute("fate", samples);
  const mat = new T.ShaderMaterial({
    uniforms: un,
    side: T.DoubleSide,
    vertexShader:
      `
    precision highp sampler3D;
    uniform sampler2D shore,travel,d0,d1,d2,snowMap,flow;
    uniform sampler3D streetGlow;
    uniform vec2 breeze;
    uniform float sea,season,falling,windSpeed,time,amp,roughSea,river,flowPhase,speed,day,blossom,litRooms,lanterns;
    attribute vec4 treeTip,fate;
    attribute float densityRank;
    uniform float leafMass;
    varying vec3 hue;
    ` +
      surfaceDrift +
      wavePoint +
      `${plateGLSL}
    vec2 spin(vec2 a,float theta){
      float c=cos(theta),s=sin(theta);
      return mat2(c,s,-s,c)*a;
    }
    float solid(vec2 q){
      return roofAt(snowMap,plateUV(vec2(q.x,-q.y)));
    }
    vec2 fly(float t,float rate,float ph,vec2 axis){
      float crosswind=.38*sin(2.78*t+ph)+.23*cos(1.63*t+ph);
      vec2 slip=axis*(t*rate+.125*(sin(ph+1.54*t)-sin(ph)));
      return slip+vec2(-axis.y,axis.x)*crosswind*smoothstep(0.,.91,t);
    }
    void main(){
      if(densityRank>=leafMass || fate.y>=falling || (season==1. && treeTip.w>=blossom)){
        gl_Position=vec4(0.,0.,2.,1.);return;
      }
      bool petals=season==1.;
      float phase=fate.z*6.2831853;
      float terminal=(petals?.488:.79)*(.73+.64*fate.z);
      float gust=min(windSpeed,12.)*(.09+.172*fate.w);
      vec2 axis=spin(breeze,.65*(fate.x-.5));
      float air=max(.2,treeTip.y-max(sea,solid(treeTip.xz)))/terminal;
      vec2 impact=treeTip.xz+fly(air,gust,phase,axis);
      float bed=solid(impact);
      float span=clamp(air+(max(sea,solid(treeTip.xz))-max(sea,bed))/terminal,.2,21.);
      float hang=5.+11.*fate.w;
      float progress=fract(time/(span+hang)+fate.x);
      float elapsed=(span+hang)*progress;
      float t=min(span,elapsed);
      vec2 q=treeTip.xz+fly(t,gust,phase,axis);
      float rest=elapsed-t;
      float soil=solid(q);
      if(soil<sea && rest>.0){
        vec2 drift=breeze*min(.17,.013*windSpeed);
        if(river>.5){
          vec2 uv=nodeUV(q);
          drift+=speed*threadVelocity(q,texture2D(flow,uv).xy,texture2D(shore,uv).ba,flowPhase);
        }
        // Stop on a spit of gravel rather than sweeping up the hillside.
        vec2 outQ=q+rest*drift;
        vec2 midQ=mix(q,outQ,.5);
        if(solid(midQ)<sea+.03 && solid(outQ)<sea+.035) q=outQ;
        else {
          // Bisect the candidate drift from its first contact with shore.
          vec2 b=solid(midQ)<sea+.03?outQ:midQ;
          for(int i=0;i<6;i++) {
             vec2 check=mix(q,b,.5);
             if(solid(check)<sea+.014)q=check;
             else b=check;
          }
        }
        soil=solid(q);
      }
      float high=treeTip.y-terminal*t+.061*(sin(4.5*t+phase)-sin(phase));
      float floorY=soil;
      if(soil<sea+.03) {
        float crest;
        vec3 pierce=wavePoint(q,crest);
        floorY=max(soil,pierce.y);
        q+=.72*(pierce.xz-q)*(1.-smoothstep(.0,.06,high-floorY));
      }
      high=mix(high,floorY, smoothstep(.72,1.,t/span));
      float inAir=smoothstep(.0,.18,high-floorY);
      float open=smoothstep(0.,.074,progress)*(1.-smoothstep(.877,1.,progress));
      open*=smoothstep(.0,.33,plateMargin(q));
      // A petal is a centimetre and a half long. From afar it would be less than a
      // pixel: there it stands for the few that fall around it.
      float far=smoothstep(2.,15.,distance(cameraPosition,vec3(q.x,high,q.y)));
      float s=(petals?mix(.011,.033,far):.062)*(.72+.56*fate.w)*open;
      vec3 blade=position*s;
      float roll=t*(3.25+3.1*fate.w)+phase;
      blade.xy=spin(blade.xy,inAir*(.83*roll+sin(2.17*t+phase)));
      blade.yz=spin(blade.yz,inAir*(.6*cos(roll)-.27));
      blade.xz=spin(blade.xz,inAir*roll*.42+phase+(soil<sea?rest*(.045+.125*fate.z):0.));
      vec3 core=vec3(q.x,max(high,floorY+(petals?mix(.006,.022,far):.022)),q.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(core+blade,1.);
      vec3 tint=petals?mix(vec3(.882,.235,.284),vec3(1.,.839,.786),fate.z):
        mix(vec3(.553,.038,.007),vec3(.99,.52,.021),clamp(fate.z-.17*step(2.5,treeTip.w),0.,1.));
      // By night the moon lights it, or in a town the lamps around it.
      vec3 light=mix(vec3(.086,.148,.295),vec3(1.),day);
      float night=1.-smoothstep(.05,.84,day);
      if(night>0.&&textureSize(streetGlow,0).z>1){
        float cells=.5*float(textureSize(streetGlow,0).z),h=core.y-sea;
        vec3 flux=texture(streetGlow,vec3(plateUV(core.xz),.5*clamp(h,.5,cells-.5)/cells)).rgb;
        light=mix(light,vec3(.05,.045,.05)+.75*flux*litRooms*lanterns
          *(1.-smoothstep(cells-1.5,cells+2.,h)),night);
        // Under warm lamps the deep pink ones would glow like embers.
        if(petals)tint=mix(tint,vec3(.94,.78,.76),.7*night);
      }
      hue=light*tint*
         (.82+.33*position.x+.27*inAir*.5*(1.+cos(roll)));
    }`,
    fragmentShader: `
     varying vec3 hue;
     void main(){
       gl_FragColor=vec4(hue,1.);
       #include <colorspace_fragment>
     }`,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.layers.set(1);
  scene.add(mesh);
  const cache = [];
  let saved = -1;
  return (forms, forest, season, id, active) => {
    if (
      !active ||
      !(season === 1 || season === 3) ||
      un.falling.value <= 0 ||
      un.leafMass.value <= 0 ||
      (season === 1 && un.blossom.value <= 0)
    ) {
      if (mesh.visible) canvas.dataset.petals = "0";
      mesh.visible = false;
      return false;
    }
    const key = id * 8 + season;
    if (saved !== key) {
      g.instanceCount = seeds(
        forms,
        forest,
        season,
        origins,
        samples,
        density,
        cache,
      );
      for (const a of [origins, samples, density]) {
        a.clearUpdateRanges();
        if (g.instanceCount) a.addUpdateRange(0, a.itemSize * g.instanceCount);
        a.needsUpdate = true;
      }
      saved = key;
    }
    mesh.visible = g.instanceCount > 0;
    const count = String(g.instanceCount);
    if (canvas.dataset.petals !== count) canvas.dataset.petals = count;
    return mesh.visible;
  };
}
