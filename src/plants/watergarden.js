import { submergedPart } from "./petiole";
import * as T from "three";
import { plateGLSL, plateIn } from "../land/plate.mjs";
import { wavePoint, hullWater } from "../render/material";
import { canopyShade } from "../render/canopyLight";

// Evaluate the nodes of the plate once. Each petal then interpolates the *triangle*
// below it, rather than inventing a second wave shape on a finer grid.
function waveGrid(un) {
  const target = new T.WebGLRenderTarget(161, 161, {
    type: T.HalfFloatType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthBuffer: false,
  });
  const sample = new T.ShaderMaterial({
    uniforms: un,
    depthTest: false,
    depthWrite: false,
    vertexShader: `void main(){gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
    uniform sampler2D shore,travel,d0,d1,d2;
    uniform vec2 breeze;
    uniform float sea,time,amp,roughSea,river;
    ${plateGLSL}${wavePoint}
    ${hullWater}
    void main(){
       vec2 q=(gl_FragCoord.xy-.5*plateGrid.zw)/(plateGrid.xy*plateGrid.zw);
       float crest;
       vec2 slope=vec2(0.);
       vec3 P=wavePoint(q,crest);
       contactWithHull(P,slope);
       gl_FragColor=vec4(P-vec3(q.x,sea,q.y),1.);
    }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), sample),
    view = new T.Camera();
  quad.frustumCulled = false;
  function draw(r) {
    const previous = r.getRenderTarget();
    try {
      const { nx, nz } = plateIn(un);
      target.setSize(nx, nz);
      r.setRenderTarget(target);
      r.render(quad, view);
    } finally {
      r.setRenderTarget(previous);
    }
  }
  return { draw, texture: target.texture };
}
const vs = `
  uniform float sea,opening,season,time;
  uniform sampler2D waves;
  attribute vec4 siteP,tintP;
  attribute vec3 closing;
  varying vec3 worldN,worldP,colour;
  varying vec2 local;
  void main(){
    vec3 p=position;
    #ifdef BLOOM
      float unfold=clamp(opening*(1.+.117*sin(83.*siteP.x+siteP.y)),0.,1.);
      p=mix(closing,p,unfold);
    #endif
    float a=-siteP.w+.065*sin(time*.45+siteP.y);
    float c=cos(a),s=sin(a);
    mat2 R=mat2(c,s,-s,c);
    float span=siteP.z;
    #ifndef BLOOM
      if(season==1.)span*=.82;
      if(season==4.)span*=.54;
    #endif
    #ifndef BLOOM
       float gene=sin(siteP.w*13.+siteP.x);
       p.xz*=vec2(1.+.14*gene,1.-.065*gene);
       p.y+=.023*sin(p.z*7.+siteP.w)*dot(p.xz,p.xz);
       p.z+=.08*gene*max(0.,p.x)*sign(p.z);
    #endif
    vec2 q=siteP.xy+R*p.xz*span;
    vec2 uv=clamp(q*2.5+80.,vec2(.0),vec2(159.9999));
    ivec2 ij=ivec2(uv);
    vec2 f=fract(uv);
    int h=1;
    if(f.x+f.y>1.){
       ij+=ivec2(1);
       f=vec2(1.)-f;
       h=-1;
    }
    vec3 A=texelFetch(waves,ij,0).xyz;
    vec3 B=texelFetch(waves,ij+ivec2(h,0),0).xyz-A;
    vec3 C=texelFetch(waves,ij+ivec2(0,h),0).xyz-A;
    worldP=vec3(q.x,sea+.004+p.y*span,q.y)+A+B*f.x+C*f.y;
    vec3 U=normalize(vec3(.4,.0,.0)+float(h)*B);
    vec3 V=normalize(vec3(.0,.0,.4)+float(h)*C);
    vec3 N=normalize(cross(V,U));
    vec2 xz=R*normal.xz;
    worldN=normalize(xz.x*U+xz.y*V+normal.y*N);
    colour=color*tintP.rgb;
    local=p.xz;
    #ifndef BLOOM
       float age=sin(siteP.w*13.+siteP.x);
       if(season==3.)colour=mix(colour,vec3(.41,.172,.028),.53+.31*age);
       if(season==4.)colour=vec3(.123,.091,.028)*(1.+age*.25);
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
  }
`;
const fs = `
  ${canopyShade}
  uniform vec3 light,sun;
  uniform float day,cloud,beam;
  varying vec3 worldN,worldP,colour;
  varying vec2 local;
  void main(){
    vec3 normalW=normalize(worldN);
    vec3 V=normalize(cameraPosition-worldP);
    if(dot(V,normalW)<0.)normalW=-normalW;
    float shade=canopyPower>0.?canopyPower*underLeaves(worldP,1.):0.;
    float direct=beam*(.14+.92*day)*(1.-.83*cloud)*(1.-.91*shade);
    float NdotL=max(0.,dot(normalW,sun));
    vec3 c=colour;
    float wet=1.;
    #ifdef BLOOM
       c*=.93+.37*beam*max(-dot(normalW,sun),0.);
       wet=.086;
    #else
       float r=length(local);
       float a=atan(local.y,local.x+.0001);
       float aa=fwidth(local.x)+fwidth(local.y);
       float vein=abs(sin(a*6.5+.43*r*sin(a)));
       float lines=(1.-smoothstep(.025,.123+.37*aa,vein))*(1.-smoothstep(.03,.24,aa));
       c*=1.+.255*lines*smoothstep(.03,.31,r)*(1.-smoothstep(.67,.89,r));
       c*=.79+.21*smoothstep(.05,.41,r);
       c*=1.-.34*smoothstep(.78,.97,r);
       c*=.93+.055*cos(13.*a+1.15*sin(7.*r+a))+.067*sin(4.*r+2.*a);
       c+=.047*vec3(.71,.91,.58)*smoothstep(.91,1.,r);
    #endif
    float highlight=pow(max(0.,dot(normalW,normalize(V+sun))),86.)*.42*wet;
    float edge=.26*pow(1.-clamp(dot(V,normalW),.0,1.),3.)*wet;
    vec3 ambient=mix(vec3(.031,.061,.14),vec3(.38,.433,.497),day);
    vec3 radiance=ambient*(1.+.27*(1.-beam))*(c+edge)+light*direct*(highlight+.85*c*NdotL);
    gl_FragColor=vec4(radiance,1.);
    #include <colorspace_fragment>
  }
`;
function batch(scene, base, un, flower) {
  const geometry = new T.InstancedBufferGeometry();
  geometry.index = base.index;
  for (const [name, attr] of Object.entries(base.attributes))
    geometry.setAttribute(name, attr);
  const make = () =>
    new T.InstancedBufferAttribute(
      new Float32Array(4 * (flower ? 100 : 1024)),
      4,
    ).setUsage(T.DynamicDrawUsage);
  const site = make(),
    tint = make();
  const root = new T.InstancedBufferAttribute(
    new Float32Array(3 * (flower ? 100 : 1024)),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const below = submergedPart(
    un,
    { siteP: site, tintP: tint, rootP: root },
    flower,
  );
  geometry.setAttribute("siteP", site);
  geometry.setAttribute("tintP", tint);
  const mat = new T.ShaderMaterial({
    uniforms: un,
    defines: flower ? { BLOOM: 1 } : {},
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: vs,
    fragmentShader: fs,
  });
  const item = new T.Mesh(geometry, mat);
  item.frustumCulled = false;
  item.layers.set(1);
  item.visible = false;
  geometry.instanceCount = 0;
  scene.add(item);
  function set(data) {
    const count = data.length / 11;
    for (let j = 0; j < count; j++) {
      const i = 11 * j;
      root.setXYZ(j, data[i + 8], data[i + 9], data[i + 10]);
      site.setXYZW(j, data[i], data[i + 1], data[i + 2], data[i + 3]);
      tint.setXYZW(j, data[i + 4], data[i + 5], data[i + 6], data[i + 7]);
    }
    for (const a of [site, tint, root]) {
      a.clearUpdateRanges();
      if (count) a.addUpdateRange(0, a.itemSize * count);
      a.needsUpdate = true;
    }
    geometry.instanceCount = count;
    for (const m of below.children) m.geometry.instanceCount = count;
  }
  function show(active) {
    below.visible = item.visible = active && geometry.instanceCount > 0;
    return item.visible;
  }
  return { set, show, below };
}
export function floatingGarden(scene, un, canvas, forms) {
  const grid = waveGrid(un);
  const uniforms = {
    ...un,
    waves: { value: grid.texture },
    opening: { value: 1 },
  };
  const pads = batch(scene, forms[0], uniforms, false);
  const flowers = batch(scene, forms[1], uniforms, true);
  const below = new T.Group();
  below.visible = false;
  below.add(pads.below, flowers.below);
  function set(a, b) {
    pads.set(a);
    flowers.set(b);
    canvas.dataset.pads = String(a.length / 11);
    canvas.dataset.flowers = String(b.length / 11);
  }
  function draw(r, s, active) {
    const alive = active && s.type >= 3;
    const a = pads.show(alive),
      b = flowers.show(alive && s.season !== 4);
    below.visible = a || b;
    // Impacts and lilies must agree on the displaced skin, down to the
    // same triangle, even on a basin without flowering plants.
    if (!below.visible && !(active && un.rain.value > 0)) return;
    const { smoothstep } = T.MathUtils;
    const solar = smoothstep(s.hour, 7, 10) * (1 - smoothstep(s.hour, 14, 18));
    uniforms.opening.value =
      solar * (s.season === 3 ? 0.18 : s.season === 1 ? 0.71 : 1);
    grid.draw(r);
  }
  return { set, draw, below, waves: grid.texture };
}
