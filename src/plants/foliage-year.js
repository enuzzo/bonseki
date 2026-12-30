// Local shoot coordinates are independent of the lens. One matrix for a
// whole tree is divided across hundreds of terminal instances. All passes
// use the same stem, growth rank and wind.
const timing = `
uniform float season, snow, blossom, leafMass;
`;
const rig = `
attribute vec3 shootLayout;
attribute float shootStart;
attribute float order;
uniform highp sampler2D shootFrames;
`;
const attach = `
int frameID = int(shootStart) + gl_InstanceID % int(shootLayout.y);
ivec2 cell = ivec2((frameID & 255)*4, int(shootLayout.x)*3 + (frameID>>8));
vec4 origin = texelFetch(shootFrames,cell,0);
vec4 lengthCurve = texelFetch(shootFrames,cell + ivec2(1,0),0);
vec4 rightScale = texelFetch(shootFrames,cell + ivec2(2,0),0);
vec4 lightKind = texelFetch(shootFrames,cell + ivec2(3,0),0);
vec2 phenology = vec2(lightKind.w,origin.w);
float tBud=bud<0.?-1.-bud:bud;
vec3 stalk=normalize(lengthCurve.xyz);
mat3 around=mat3(rightScale.xyz,cross(stalk,rightScale.xyz),stalk);
vec3 treeP=origin.xyz+lengthCurve.xyz*tBud+around*position*rightScale.w;
// Interpolate the axis of the actual woody segments. Evaluating a
// continuous parabola at the sockets would detach them on tight curves.
float segments=shootLayout.z;
float sub=fract(tBud*segments);
float arc=4.*(tBud*(1.-tBud)-sub*(1.-sub)/(segments*segments));
treeP.y+=lengthCurve.w*arc;
treeP+=rightScale.xyz*((origin.w-.5)*rightScale.w*.18*arc);
vec3 treeN=around*normal;
if(bud>=0.) {
  vec3 radial=vec3(treeP.x,treeP.y-.49,treeP.z);
  treeN=normalize(treeN*.635+radial*.88+stalk*.22+vec3(0.,.32,.0));
}
`;
const spring = `
#include <uv_vertex>
float species=phenology.x;
float population=fract(dot(instanceMatrix[3].xz,vec2(.33242,.81557)));
float phase=phenology.y*.71+.29*population;
bool deciduous=bud>=0.&&species>1.&&species<5.;
bool closed=season==1. && species==4. && (.82*phenology.y+.18*population)>=blossom;
bool bare=deciduous && (closed || season==4. || (season==3.&&phase<.26));
`;
const cull = `
// Vary density by whole shoot. No partially missing petal or floating
// shadow on a bare branch. The terminals remain when winter arrives.
bool shed=species>1. && species<5. && (closed || season==4. || (season==3.&&phase<.26));
if (order>=0. && (shed || fract(origin.w*5.783+population*.82)>=leafMass)) {
  gl_Position=vec4(0.,0.,2.,1.); return;
}
`;
const tint = `
vec3 baseTint=bud>=0. ? lightKind.rgb*color : vec3(.129,.066,.038)*color;
vColor.rgb *= bud>=0. ? lightKind.rgb : vec3(.129,.066,.038);
`;
const climate = `
#include <color_vertex>
if(deciduous && season>0.){
  float lit=species==2.?4.1*baseTint.g:species==3.?1.6*baseTint.r:baseTint.r;
  float hue=clamp(.27*phenology.y+.40*population+.41*position.y,0.,1.);
  if(bare) {
    vColor.rgb=mix(vec3(.085,.041,.023),vec3(.25,.189,.144),hue)*lit;
  } else if(season==1. && species==4.) {
    vColor.rgb*=mix(vec3(.78,.68,.735),vec3(.98,1.03,1.04),hue);
  } else if(season==3.) {
    vec3 fall=species==2.?mix(vec3(.07,.135,.023),vec3(.54,.329,.037),hue):
      species==3.?mix(vec3(.49,.019,.009),vec3(.94,.48,.025),hue*hue*hue):
      mix(vec3(.24,.041,.011),vec3(.89,.375,.047),hue);
    vColor.rgb=fall*lit;
  } else {
    vec3 green=mix(vec3(.026,.092,.026),vec3(.143,.308,.038),hue);
    if(season==1.)green*=vec3(1.48,1.24,.92);
    if(species==3.)green=mix(green,vec3(.216,.026,.014),smoothstep(.72,.93,population));
    if(species==4.)green*=vec3(.86,1.,1.24);
    vColor.rgb=green*lit;
  }
}
if(snow>0.) {
  float needles=step(0.,bud)*(species==1.||species==5.?1.:.0);
  float support=needles>.5?clamp(.41+.5*position.y+.22*(phenology.y-.5)-.28*bud,0.,1.):.53*normal.y;
  float cap=smoothstep(.88,1.24,.81*snow+support)*smoothstep(.04,.44,snow);
  if(bare)cap*=.62;
  vColor.rgb=mix(vColor.rgb,vec3(.725,.815,.909)*(.77+.27*position.y),cap);
}
`;
const stems = `
#include <color_vertex>
if(season>=3.) {
  float lum=dot(vColor.rgb,vec3(.332,.60,.068));
  vec3 stalk=vec3(1.15,.88,.462)*lum;
  vColor.rgb=mix(vColor.rgb,stalk,(season>3.? .89:.5));
}
if(snow>0.){
  float lateral=fract(dot(instanceMatrix[3].xz,vec2(3.622,2.371)));
  float dust=smoothstep(.42,.89,snow+.35*(lateral-.5)+.19*normal.y-.11*position.y);
  vColor.rgb=mix(vColor.rgb,vec3(.614,.721,.84)*(.84+.18*lateral),dust);
}
`;
export function seasonOfPlant(shader, u, mode, depth) {
  shader.uniforms.season = u.season;
  shader.uniforms.blossom = u.blossom;
  shader.uniforms.snow = u.snow;
  shader.uniforms.leafMass = u.leafMass;
  let v = timing + shader.vertexShader;
  if (mode === "tree" || mode === "shoot") {
    const growing = mode === "shoot";
    if (growing) shader.uniforms.shootFrames = u.shootFrames;
    const wood = "vec3 treeP=position, treeN=normal;\n";
    v =
      (growing ? rig : "attribute vec2 phenology;\n") +
      v.replace(
        "#include <uv_vertex>",
        (growing ? attach : wood) + spring + (growing ? cull : ""),
      );
    if (!depth) {
      const col = climate
        .replace(
          "#include <color_vertex>",
          "#include <color_vertex>\n" +
            (growing ? tint : "vec3 baseTint=color;\n"),
        )
        .replaceAll("position.y", "treeP.y")
        .replaceAll("normal.y", "treeN.y");
      v = v
        .replace("#include <color_vertex>", col)
        .replace(
          "#include <beginnormal_vertex>",
          "#include <beginnormal_vertex>\n objectNormal=treeN;",
        );
    }
    v = v.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n transformed=treeP;",
    );
  }
  if (mode === "grass") {
    if (!depth) v = v.replace("#include <color_vertex>", stems);
    v = v.replace(
      "#include <project_vertex>",
      `
      // The first centimetres vanish in fresh snow. Blades lower as
      // snow piles up, but a fraction of the tufts remain upright.
      transformed.y*=1.-.83*snow*smoothstep(.18,.92,snow+.22*fract(dot(site.xz,vec2(.203,.754))));
      #include <project_vertex>
    `,
    );
  }
  shader.vertexShader = v;
}
