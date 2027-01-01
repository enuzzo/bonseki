// What a wet or polished surface sends back of the lamps of a street. They reach
// it as a flux and a mean direction, not one by one: the less they agree on the
// direction, the wider the lobe. Against dark paint this is most of what one sees
// of a lamp at night, several times the colour it gives the paint.
export const gleamGLSL = `
// n, v and l have length one; agree: 0 light from all around, 1 from one point.
// The result multiplies a flux that lights a white wall to its own value.
float gleam(vec3 n,vec3 v,vec3 l,float rough,float agree,float f0){
  float a=clamp(rough*rough+.3*(1.-agree),.02,1.);
  vec3 h=normalize(v+l+vec3(0.,1e-4,0.));
  float nh=max(0.,dot(n,h)),nl=max(0.,dot(n,l)),nv=max(.08,abs(dot(n,v)));
  float a2=a*a,d=nh*nh*(a2-1.)+1.;
  float lobe=a2/(d*d);
  float k=.5*a;
  float hidden=1./((nl*(1.-k)+k)*(nv*(1.-k)+k));
  float f=f0+(1.-f0)*pow(1.-max(0.,dot(v,h)),5.);
  return min(6.,.25*lobe*hidden*f*nl);
}
`;
