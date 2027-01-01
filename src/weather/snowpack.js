// Draws the snow that lies (snowpack.mjs): its slopes, its grain, the asphalt
// that shows through where wheels have worn it away.
import * as T from "three";
import { skin } from "../render/surfaces.js";
import { plateGLSL, plateInto } from "../land/plate.mjs";

function matter(un, field) {
  const m = new T.MeshStandardMaterial({ roughness: 0.9 });
  m.onBeforeCompile = (s) => {
    plateInto(s.uniforms, un);
    s.uniforms.packField = field;
    s.uniforms.noiseMap = un.noiseMap;
    s.uniforms.skins = un.skins ?? { value: null };
    s.uniforms.skinned = un.skinned ?? { value: 0 };
    s.vertexShader =
      "attribute float own; varying float keeps; varying vec3 packP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nkeeps=own; packP=position;",
      );
    s.fragmentShader =
      plateGLSL +
      skin +
      `uniform sampler2D packField,noiseMap; varying float keeps; varying vec3 packP;
      float bare,wetness,slush; vec2 packSlope; float ownNormal;\n` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        vec4 pack=texture2D(packField,(packP.xz+plateSpan.xy)/(2.*plateSpan.xy));
        ownNormal=smoothstep(.02,.5,keeps);
        float broken=mix(1.-smoothstep(.0,1.,abs(pack.z-1.)),1.,ownNormal);
        float pressed=smoothstep(1.1,2.,pack.z)*(1.-ownNormal);
        float worn=clamp(pack.z-2.,0.,1.)*(1.-ownNormal);
        vec3 drift=texture2D(noiseMap,packP.xz*.021).rgb,hand=texture2D(noiseMap,packP.xz*.19).rgb;
        vec2 dx=dFdx(packP.xz),dy=dFdy(packP.xz);
        vec3 N=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix));
        vec4 soft=skinFlat(packP.xz,dx,dy,36,drift.r),rough;
        if(ownNormal>.5){ soft=skinRound(packP,N,36); rough=skinRound(packP*1.7,N,37); }
        else rough=skinFlat(packP.xz*1.25+.3,dx*1.25,dy*1.25,37,drift.g);
        vec3 snowy=mix(vec3(.8,.835,.88),vec3(.87,.89,.915),.5*drift.b+.5*hand.r);
        vec3 grain=mix(mix(vec3(1.),soft.rgb,.5),mix(vec3(1.),rough.rgb,.75),max(.75*broken,.45*pressed));
        snowy*=grain;
        // A street takes what falls from tyres: grey, and a little brown.
        snowy=mix(snowy,snowy*vec3(.8,.775,.75),pressed*(.4+.6*hand.g));
        vec4 tar=skinFlat(packP.xz,dx,dy,38,drift.b);
        // First the snow turns to grey slush, then it goes: last from the pores
        // of the asphalt and from whatever lay a little thicker.
        vec3 crumbs=texture2D(noiseMap,packP.xz*1.37).rgb;
        float left=worn+.34*(hand.r-.5)+.3*(crumbs.g-.5)+.3*(1.-rough.r)+.16*(1.-tar.r);
        slush=smoothstep(.3,.72,left);
        bare=smoothstep(.56,.74,left);
        snowy=mix(snowy,vec3(.3,.29,.285)*(.6+.8*crumbs.r)*rough.rgb,slush*.85);
        vec3 road=vec3(.034,.035,.038)*min(tar.rgb,vec3(1.8));
        diffuseColor.rgb=mix(snowy,road,bare)*mix(pack.a,1.,ownNormal);
        float relief=mix(.35*soft.a,rough.a*(.7*broken+.35*pressed),max(broken,pressed))+.3*hand.r*.004;
        relief=mix(relief,tar.a*.5,bare);
        packSlope=vec2(dFdx(relief),dFdy(relief));`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          vec3 lie=mix(normalize(vec3(-pack.x,1.,-pack.y)),N,ownNormal);
          normal=bumped(-vViewPosition,normalize((viewMatrix*vec4(lie,0.)).xyz),packSlope);`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          wetness=max(bare,.5*slush);
          roughnessFactor=mix(mix(.92,.62,pressed),.3+.24*hand.r,wetness);`,
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
          // The lamps lie long on wet asphalt and on ice pressed by tyres.
          if(pressed>.02&&lampCount>0&&lampRooms>0.&&lampDay<.98){
            vec3 V=normalize(vViewPosition),shine=vec3(0.);
            float a=max(.03,roughnessFactor*roughnessFactor),a2=a*a;
            for(int i=0;i<lampCount;i++){
              vec3 way=(viewMatrix*vec4(lampAt[i].xyz,1.)).xyz+vViewPosition;
              float far=dot(way,way);
              if(far>lampAt[i].w*lampAt[i].w)continue;
              float fade=1.-far/(lampAt[i].w*lampAt[i].w);
              vec3 L=way*inversesqrt(far),Hv=normalize(L+V);
              float nh=max(dot(normal,Hv),0.),d=nh*nh*(a2-1.)+1.;
              float fr=.03+.97*pow(1.-max(dot(V,Hv),0.),5.);
              if(i==keyLamp)fade*=sqrt(hooded(dot(L,viewMatrix[1].xyz))*sunSeen);
              shine+=lampHue[i]*(fr*a2/(d*d)*max(dot(normal,L),0.)*fade*fade/(far+.09)/(4.*max(.15,dot(normal,V))));
            }
            // And the blue of the sky, as flat water has it.
            float away=pow(1.-max(dot(normal,V),0.),5.);
            reflectedLight.indirectSpecular+=reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.02))*(.03+.5*away)*wetness;
            reflectedLight.directSpecular+=min(shine,vec3(6.))*pressed*(.25+.75*wetness)*lampRooms*(1.-smoothstep(.55,.98,lampDay));
          }`,
        );
  };
  return m;
}

export function snowpack(scene, un, dress) {
  const field = { value: null };
  let mesh = null;
  // How high the snow lies where nothing has touched it: see bounce.js.
  un.snowTop = { value: null };
  return {
    set(pack) {
      if (!pack) {
        if (mesh) mesh.visible = false;
        un.snowTop.value = null;
        return 0;
      }
      if (!mesh) {
        const snow = matter(un, field);
        dress(snow);
        mesh = new T.Mesh(new T.BufferGeometry(), snow);
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
      }
      const { position, normal, own, index } = pack.mesh;
      mesh.geometry.dispose();
      const g = (mesh.geometry = new T.BufferGeometry());
      g.setAttribute("position", new T.BufferAttribute(position, 3));
      g.setAttribute("normal", new T.BufferAttribute(normal, 3));
      g.setAttribute("own", new T.BufferAttribute(own, 1));
      g.setIndex(new T.BufferAttribute(index, 1));
      g.computeBoundingSphere();
      field.value?.dispose();
      const t = (field.value = new T.DataTexture(
        pack.field,
        ...pack.size,
        T.RGBAFormat,
        T.HalfFloatType,
      ));
      t.minFilter = T.LinearMipmapLinearFilter;
      t.magFilter = T.LinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 8;
      t.needsUpdate = true;
      mesh.visible = true;
      const heights = [];
      for (let i = 1; i < position.length; i += 303) heights.push(position[i]);
      un.snowTop.value =
        heights.sort((a, b) => a - b)[Math.floor(heights.length * 0.7)] + 0.02;
      return index.length / 3;
    },
  };
}
