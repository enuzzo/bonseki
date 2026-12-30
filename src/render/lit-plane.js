import { ShaderChunk, DoubleSide } from "three";

// The sun is orthographic. Across a triangle z is affine in the light's
// (u,v) coordinates. Transport depth to each texel before the visibility test,
// rather than querying sixteen neighbours with the depth under the eye.
const transport = `
  vec3 dx=dFdx(vec3(shadowCoord.xy*shadowMapSize,shadowCoord.z));
  vec3 dy=dFdy(vec3(shadowCoord.xy*shadowMapSize,shadowCoord.z));
  float det=dx.x*dy.y-dx.y*dy.x;
  vec2 slope=vec2(dx.z*dy.y-dy.z*dx.y,dx.x*dy.z-dy.x*dx.z)
              *(sign(det)/max(1.e-9,abs(det)));
  // A nearly edge-on triangle is a poor predictor of the distant face.
  slope*=min(1.,.0018/max(1.e-7,max(abs(slope.x),abs(slope.y))));
`;
const weights = `
  // Smooth, compact footprint with no step at a texel boundary.
  vec2 center=shadowCoord.xy*shadowMapSize-.5;
  vec2 anchor=floor(center);
  vec2 f=center-anchor;
  vec2 reach=clamp(vec2(shadowRadius*1.41),vec2(1.05),vec2(1.999));
  vec2 spread=vec2(1.)/reach;
  vec4 grid=vec4(-1.,0.,1.,2.);
  vec4 xw=max(vec4(0.),1.-(grid-f.x)*(grid-f.x)*spread.x*spread.x);
  vec4 yw=max(vec4(0.),1.-(grid-f.y)*(grid-f.y)*spread.y*spread.y);
  xw*=xw;yw*=yw;
  float sum=0.;
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){
    vec2 k=vec2(float(i)-1.,float(j)-1.);
    float d=shadowCoord.z+dot(k-f,slope);
    #ifdef NATIVE_SHADOW
      sum+=xw[i]*yw[j]*texture(solarDepth,vec3((anchor+.5+k)/shadowMapSize,d));
    #else
      sum+=xw[i]*yw[j]*texture2DCompare(shadowMap,(anchor+.5+k)/shadowMapSize,d);
    #endif
  }
  shadow=sum/(dot(xw,vec4(1.))*dot(yw,vec4(1.)));
`;
function planeSource() {
  const source = ShaderChunk.shadowmap_pars_fragment;
  const signature = source.indexOf("float getShadow(");
  const offset = source.indexOf("shadowCoord.z += shadowBias;", signature);
  const pcf = source.indexOf("#if defined( SHADOWMAP_TYPE_PCF )", offset);
  const start = source.indexOf("\n", pcf);
  const end = source.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )", start);
  if (Math.min(signature, offset, pcf, start, end) < 0)
    throw new Error("Verificare il filtro ombre con questa versione di Three.");
  // Derivatives must be evaluated before the potentially divergent frustum test.
  return (
    source.slice(0, offset) +
    transport +
    source
      .slice(offset, start)
      .replace("+= shadowBias;", "+= .36*shadowBias;") +
    weights +
    source.slice(end)
  );
}
const light = planeSource();
const coordinates = ShaderChunk.shadowmap_vertex.replace(
  "shadowWorldNormal * directionalLightShadows",
  "shadowWorldNormal * .23 * directionalLightShadows",
);
export function litPlane(mat, solar) {
  // At grazing incidence the rear face alone can detach the cast shadow
  // from the front edge of a block. Use its actual nearest intersection.
  mat.shadowSide = DoubleSide;
  const amend = mat.onBeforeCompile,
    key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + (solar ? "|depth-pcf" : "|plane-pcf");
  mat.onBeforeCompile = function (shader, renderer) {
    amend.call(mat, shader, renderer);
    if (solar) {
      shader.uniforms.solarDepth = solar;
      shader.fragmentShader =
        "#define NATIVE_SHADOW\nuniform highp sampler2DShadow solarDepth;\n" +
        shader.fragmentShader;
    }
    shader.vertexShader = shader.vertexShader.replace(
      "#include <shadowmap_vertex>",
      coordinates,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <shadowmap_pars_fragment>",
      light,
    );
  };
  return mat;
}
