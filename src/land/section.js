import { plateGLSL } from "./plate.mjs";
import * as T from "three";
import { matrixField } from "./substrate";

// A cut is two different surfaces that meet at the edited bank. The solid
// part joins the opaque/depth cache. The moving part stops at the same nodes.
export function cutMaterial(uniforms, tactile) {
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: `${plateGLSL}
      attribute vec4 edgePaint;
      uniform sampler2D shore;
      uniform float sea, base;
      varying vec3 face, p;
      varying vec4 paint;
      varying float crest;
      void main() {
        vec2 q=position.xz;
        crest=texture2D(shore,nodeUV(q)).r+sea;
        p=vec3(q.x,mix(crest,base,-position.y),q.y);
        face=normal;
        paint=edgePaint;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:
      matrixField +
      tactile +
      `${plateGLSL}
      uniform sampler2D noiseMap,gravelMap,trackMap;
      uniform float showTrack;
      uniform float sea,biome,day,cloud,base,beam;
      uniform vec3 light,sun;
      varying vec3 face,p;
      varying vec4 paint;
      varying float crest;

      vec4 field(vec2 pt) {return texture2D(noiseMap,(pt+.5)/256.);}
      void main(){
        float z=max(0.,crest-p.y);
        vec3 n=normalize(face);
        vec3 v=mineralCoord(p);
        vec2 a=vec2(dot(p.xz,vec2(.79,-.67))+seed*4.1,p.y+.13*dot(p.xz,vec2(.7,.5)));
        // One run around the four faces. The fault lines, pockets and
        // folds themselves are continuous functions in world coordinates.
        float turn=plateSpan.x+plateSpan.y;
        float run=n.z>.5?p.x:n.x>.5?turn-p.z:n.z<-.5?2.*turn-p.x:3.*turn+p.z;
        vec2 s=vec2(run+seed*3.,p.y);
        bool lime=biome<1.5||biome>4.5;
        bool river=biome>3.5&&biome<4.5;
        vec4 mass=field(v.xz*.09);
        vec4 b=field(a*.56);
        vec4 d=field(a*2.39);
        vec4 grit=field(s*vec2(15.,18.));
        vec4 dust=field(s*vec2(57.,49.));
        float fine=(dust.r-.5)*.49+(dust.g-.5)*.51;
        vec2 bedding=a+.31*(b.xy-.5)+.092*(d.zw-.5);
        vec4 band=field(bedding*vec2(.38,1.34));
        float tongue=.46*mass.r+.34*mass.b+.2*b.r;
        float chute=.75*smoothstep(.15,.83,tongue)+.25*b.g;
        float bend=.25*(d.x-.5)+.18*(grit.g-.5)+.084*fine;
        float grade=crest-z*.07;
        float scour=.74-3.59*chute+.85*(b.b-.5);
        // Erosional fill cuts across older deposits. Coarse fragments
        // concentrate locally in the pockets, with fines between them.
        float lens=p.y-mix(scour,grade-2.3*chute,.26)+bend+.12*(band.r-.5);
        if(!river) lens-=min(0.,crest)+.93*mass.g;
        float fill=smoothstep(-.09,.049,lens);
        float pocket=1.-smoothstep(.0,.29+.82*b.g,abs(lens-.06));
        vec4 gravel=texture2D(gravelMap,s/4.+.036*(d.yz-.5));
        vec4 aggregate=texture(mineralField,v*vec3(.39,.46,.39)+.025*vec3(d.rg,b.b));
        vec4 coarse=texture(mineralField,v*vec3(.18,.22,.21)+.026*vec3(b.g,d.b,d.r));
        float dry=smoothstep(-.36,.98,crest-sea+.46*(b.a-.5));
        float rockPatches=smoothstep(.26,.69,.46*b.b+.35*mass.g+.19*d.g+.35*pocket);
        float clast=1.-smoothstep(.17+.16*aggregate.b,.25+.16*aggregate.b,aggregate.r+.037*fine);
        float inclusion=1.-smoothstep(.13+.21*coarse.b,.19+.21*coarse.b,coarse.r+.024*fine);
        float blocks=smoothstep(.38,.76,.58*mass.g+.18*grit.b+.24*b.b+.18*pocket);
        float basal=1.-smoothstep(.11,.54,p.y-base);
        vec3 silt=lime?vec3(.47,.32,.153):river?vec3(.251,.109,.041):vec3(.139,.102,.071);
        vec3 sand=lime?vec3(.65,.48,.28):river?vec3(.42,.239,.123):vec3(.242,.16,.098);
        vec3 slate=lime?vec3(.43,.375,.302):vec3(.156,.146,.131);
        vec3 earth=mix(silt,sand,.51*mass.a+.29*d.b+.2*grit.r);
        vec3 alluvium=mix(earth,slate,.24+.35*mass.b);
        alluvium*=.34+.91*gravel.r+.18*d.a+.23*grit.g;
        alluvium*=mix(vec3(1.),vec3(.69,.72,.83),smoothstep(.37,.84,band.a+.26*grit.a));
        earth*=.68+.56*band.a+.15*grit.g;
        float trace=abs(lens+.14+.25*b.a+.14*d.b+.063*fine);
        float ledge=(1.-smoothstep(.011,.09,trace))*smoothstep(.15,.65,band.r);
        float fracture=(1.-smoothstep(.02,.094,coarse.g+.04*fine))*smoothstep(.29,.64,band.g);
        float ravel=(1.-smoothstep(.0,.25,abs(aggregate.g)))*smoothstep(.35,.91,b.r);
        vec3 pebble=mix(slate*.53,sand*1.55,aggregate.b);
        alluvium*=1.-.44*ravel;
        alluvium=mix(alluvium,pebble*(.68+.54*aggregate.a),clast*rockPatches);
        alluvium=mix(alluvium,mix(slate*.6,vec3(.44,.384,.296),coarse.b)*(.68+.62*coarse.a),inclusion*blocks);
        float fold=.29*mass.b+.32*(b.g-.5)+.34*d.g+.17*grit.b+.18*pocket;
        vec3 mixSoil=mix(earth*(.64+.53*d.g+.18*grit.g),alluvium,.27+.63*fill);
        mixSoil*=1.-.33*pocket-.49*ledge-.18*fracture;
        // Fissures, mineral rinds and partial veins change direction. Keep
        // the exposed parent rock in patches instead of outlining each cell.
        vec4 seam=texture(mineralField,v*vec3(.042,.057,.04)+.051*vec3(b.r,d.b,b.a)+.014*(grit.rgb-.5));
        vec4 faults=texture(mineralField,vec3(v.z+.31*v.y,.38*v.x+v.y,v.x)*vec3(.047,.16,.067)+.022*d.rgb);
        float plates=smoothstep(.18,.64,fold+.24*seam.b);
        float joint=(1.-smoothstep(.002,.145,seam.g+.018*fine))*plates;
        float hair=(1.-smoothstep(.0,.079,faults.g+.036*fine))*(1.-.46*plates);
        float lode=smoothstep(.63,.91,.51*b.x+.26*grit.x+.23*d.b+.18*seam.b);
        vec3 rock=mix(slate*vec3(.72,.76,.85),slate*vec3(1.47,1.42,1.29),.43*d.g+.32*seam.b+.25*b.a);
        rock*=.39+.42*seam.a+.23*grit.g+.35*faults.b+.22*band.r;
        rock+=lode*vec3(.119,.094,.069);
        rock*=max(.15,1.-.77*joint-.59*hair-.17*fracture);
        float bedrock=smoothstep(.08,.38, .85*(mass.g-.5)+.64*(b.g-.5)+.18*(d.a-.5)-.16*fill+.15*min(3.,z)+.12*fine);
        if(river) bedrock*=.87*(1.-.81*fill)*(1.-.68*pocket);
        if(lime) bedrock*=.63;
        vec3 c=mix(mixSoil,rock,bedrock);
        float opening=smoothstep(.55,.78,.62*b.a+.23*d.b+.39*mass.g);
        float crevice=smoothstep(.0,.069,abs(seam.g+.036*(grit.b-.47)));
        c*=1.-opening*(1.-crevice)*.63;
        c*=mix(1.,.53+.68*band.a+.16*grit.g,.65*fill);
        // The narrow organic seam follows the actual profile. It vanishes
        // on drowned shelves. Brush colours continue over the very top.
        float cover=.027+.36*dry*b.a+.24*d.b+.16*grit.b+.074*fine;
        float fringe=1.-smoothstep(.0,max(.065,cover),z);
        vec3 cap=mix(sand*1.09,mix(silt*.38,vec3(.074,.042,.019),d.x),dry);
        if(river)cap=mix(cap,slate*(.53+.74*gravel.r),.35+.44*b.a);
        if(lime)cap=mix(vec3(.71,.605,.431),cap,dry*smoothstep(.5,.91,b.r));
        c=mix(c,mix(cap,paint.rgb,paint.a),fringe);
        c*=.97+.39*fine+.32*(grit.g-.5)+.15*(d.a-.5);
        c*=1.-.33*basal;
        float relief=.045*gravel.b+.032*clast*rockPatches+.056*inclusion*blocks;
        relief=mix(relief,.026*seam.a-.044*joint-.031*hair,bedrock);
        relief+=.003*fine+.009*grit.r+.022*d.x-.056*ledge-.022*fracture;
        relief-=.052*opening*(1.-crevice);
        // Cut the wearing course and its compacted base where the same
        // road field meets the top rim. Use metre depth from the edited
        // crest, including the pavement, never the underwater bridge bed.
        if(showTrack>1.1 && crest>sea+.08 && z<.52){
          vec4 lane=textureLod(trackMap,plateUV(p.xz),0.);
          float margin=4.6*(lane.g-.5);
          float inset=smoothstep(-1.09,-.91,margin)*smoothstep(.03,.07,lane.g);
          float flags=smoothstep(.81,.95,lane.a);
          float blocks=1.-smoothstep(.01,.05,abs(fract(run*6.2)-.5));
          float skin=mix(.073,.134,max(flags,1.-smoothstep(-.01,.04,margin)));
          float coat=1.-smoothstep(skin-.012,skin+.012,z+.018*(grit.b-.5));
          float packed=1.-smoothstep(.174,.237,z+.043*(d.g-.5));
          vec3 tile=mix(vec3(.054,.056,.069),vec3(.275,.246,.214),max(flags,step(margin,.0)));
          tile*=1.-.4*blocks*max(flags,step(margin,.0));
          vec3 gravelBed=mix(vec3(.152,.136,.11),vec3(.314,.287,.242),packed)*(.55+.89*gravel.r);
          float foundation=inset*(1.-smoothstep(.285,.38,z+.086*(grit.r-.5)));
          c=mix(c,mix(gravelBed,tile,coat),foundation);
          relief=mix(relief,.006*grit.b+.009*(1.-coat)*gravel.r-.006*coat*blocks,foundation);
        }
        vec3 N=tactileNormal(p,n,relief,.72);
        float direct=max(0.,dot(N,sun));
        vec3 sky=mix(vec3(.068,.095,.154),vec3(.46,.51,.56),day);
        vec3 key=light*beam*(.12+.92*day)*(1.-.73*cloud);
        c*=sky*(1.+.32*(1.-beam))*(.94+.49*N.y-.135*N.x)+key*direct;
        gl_FragColor=vec4(c,1.);
      }
    `,
  });
}
