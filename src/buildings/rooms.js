// The rooms behind the glass. A window stays two triangles: the shader carries
// the line of sight past the pane into a photographed room and stops where it
// meets the furniture or a wall. Each room is two pictures, the room and the
// furniture cut out of it, whose pieces stand as cards at their own distances:
// seen from the side a sofa leaves its wall, and the wall is there. Made by tools/rooms.py and tools/rooms_layers.py.
import * as T from "three";
import shellURL from "./rooms/shell.webp";
import thingsURL from "./rooms/things.webp";
import masksURL from "./rooms/masks.webp";
import relightURL from "./rooms/relight.webp";
import cards from "./rooms/cards.json";
import { ROOMS } from "./rooms.mjs";

const files = {
  roomShell: [shellURL, [150, 120, 84, 255]],
  roomThings: [thingsURL, [150, 120, 84, 255]],
  roomMasks: [masksURL, [0, 255, 255, 255]],
  roomRelight: [relightURL, [128, 128, 128, 255]],
};
function stack(data, w, h, colour) {
  const t = new T.DataArrayTexture(data, w, h, data.length / (4 * w * h));
  if (colour) t.colorSpace = T.SRGBColorSpace;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
async function fetched(name, light) {
  const im = new Image();
  im.src = files[name][0];
  await im.decode();
  const colour = name === "roomShell" || name === "roomThings";
  // A phone holds the colours at two thirds of the size.
  const k = light && colour ? 2 / 3 : 1;
  const c = document.createElement("canvas");
  c.width = Math.round(im.naturalWidth * k);
  c.height = Math.round(im.naturalHeight * k);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  g.drawImage(im, 0, 0, c.width, c.height);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  return stack(
    new Uint8Array(data.buffer),
    c.width,
    c.height / ROOMS.length,
    colour,
  );
}

// Nothing is fetched until a building with glass stands on the plate. Offline
// or blocked, the panes keep the plain tone of a lit room.
export function interiors(arrived) {
  const uniforms = {};
  for (const [name, [, tone]] of Object.entries(files))
    uniforms[name] = {
      value: stack(new Uint8Array(tone), 1, 1, /Shell|Things/.test(name)),
    };
  // Up to eight cards a room, from the nearest; 9 is nobody.
  uniforms.roomCards = {
    value: ROOMS.flatMap((_, i) => [
      new T.Vector4(...[0, 1, 2, 3].map((k) => cards[i][k] ?? 9)),
      new T.Vector4(...[4, 5, 6, 7].map((k) => cards[i][k] ?? 9)),
    ]),
  };
  let state = "idle",
    gone = false;
  return {
    uniforms,
    get pending() {
      return state === "loading";
    },
    async load() {
      if (state !== "idle") return;
      state = "loading";
      const light = matchMedia("(pointer: coarse)").matches;
      try {
        const names = Object.keys(files);
        const all = await Promise.all(names.map((n) => fetched(n, light)));
        names.forEach((n, i) => {
          if (gone) return all[i].dispose();
          uniforms[n].value.dispose();
          uniforms[n].value = all[i];
        });
        state = "here";
      } catch {
        state = "missing";
      }
      if (!gone) arrived?.();
    },
    dispose() {
      gone = true;
      for (const n of Object.keys(files)) uniforms[n].value.dispose();
    },
  };
}

export const roomVertex = {
  head: "flat varying vec4 pane; flat varying vec3 room;\n",
  body: `
      pane=vec4(0.);room=vec3(0.);
      if(profile.z==5.){
        float whole=floor(profile.w);
        pane=vec4(color.xy,mod(color.z,1024.)/50.,floor(color.z/1024.)/50.);
        room=vec3(mod(whole,32.)+32.*step(8192.,whole),floor(mod(whole,8192.)/32.)/10.,(profile.w-whole)/.998);
      }`,
};

export const roomView = `
flat varying vec4 pane;
flat varying vec3 room;
uniform mediump sampler2DArray roomShell,roomThings,roomMasks,roomRelight;
uniform vec4 roomCards[${2 * ROOMS.length}];
vec4 dice(vec3 p){
 vec4 q=fract(p.xyzx*vec4(.1031,.1030,.0973,.1099));
 q+=dot(q,q.wzxy+33.33);
 return fract((q.xxyz+q.yzzw)*q.zywx);
}
// Metres inside the photographed room to its picture. The camera stood 3.5 m
// outside the opening, level with the middle of the wall.
vec2 plateOf(vec3 p){
 float s=3.5/(3.5+p.z);
 return vec2(.5+p.x*s/4.63,.5-(p.y-1.35)*s/2.7);
}
// What people screw into their lamps: mostly warm, some neutral, the bare
// white tube of a kitchen, now and then a coloured strip behind a shelf.
vec3 bulb(float draw,float by){
 if(draw<.5)return mix(vec3(1.22,.88,.56),vec3(1.12,.93,.74),by);
 if(draw<.76)return mix(vec3(1.05,.97,.86),vec3(1.,.99,.95),by);
 if(draw<.94)return mix(vec3(.93,1.,1.04),vec3(.84,.98,1.14),by);
 return by<.4?vec3(1.12,.62,.92):by<.75?vec3(.68,.8,1.3):vec3(1.25,.68,.4);
}
// The walls were photographed white or nearly so; tenants paint them.
vec3 paint(float draw,float by){
 if(draw<.42)return vec3(1.);
 vec3 c=draw<.54?vec3(.98,.9,.72):draw<.65?vec3(.74,.84,.72):draw<.75?vec3(.72,.82,.92):
  draw<.84?vec3(.93,.72,.6):draw<.92?vec3(.62,.66,.68):vec3(.95,.8,.82);
 return mix(vec3(1.),c,.55+.45*by);
}
vec3 roomView(vec3 n,vec2 at,vec3 incident,vec3 spill){
 vec3 eye=normalize(cameraPosition-houseP);
 float reach=distance(cameraPosition,houseP);
 float angle=.7*length(fwidth(eye))+1e-6;
 float grain=angle*reach;
 // A pane of a few pixels keeps its light but loses its own character: first
 // what it mirrors, then who is at home. Otherwise a far facade sparkles.
 float small=grain/max(.05,min(pane.z,pane.w));
 float calm=smoothstep(.1,.5,small),blank=smoothstep(.4,1.2,small);
 vec3 side=normalize(vec3(n.z,0.,-n.x)+vec3(.00001));
 vec3 d=vec3(-dot(eye,side),-eye.y,max(.02,dot(eye,n)));
 vec2 uv=clamp((at-pane.xy)/max(pane.zw,vec2(.01)),0.,1.);
 // An open window: no cloth but the one that was modelled, little glass.
 bool flung=room.x>31.5;
 float layer=mod(room.x,32.),seed=room.z;
 bool office=layer>7.5&&layer<11.5,shop=layer>13.5&&layer<15.5;
 vec4 r=dice(vec3(seed*917.,layer+3.,room.y*7.));
 vec4 c=dice(vec3(seed*613.,pane.x*3.7+41.,layer*5.+pane.y));

 // ------------------------------------------------ where the sight lands
 float tall=max(2.72,pane.y+pane.w+.12);
 float flip=r.z>.5?-1.:1.;
 vec3 k=vec3(4.63/room.y*flip,2.7/tall,1.);
 vec3 o=vec3(at,0.)*k,v=d*k;
 vec3 way=mix(vec3(-1.),vec3(1.),step(0.,v));
 vec3 far=(vec3(2.315*way.x,1.35+1.35*way.y,5.)-o)/(way*max(abs(v),vec3(1e-4)));
 float T=max(0.,min(far.x,min(far.y,far.z)));
 vec3 p=o+v*T;
 float lod=max(0.,log2(max(.001,angle*(reach+T)*580./(3.5+p.z)))-.1);
 float end=T;
 if(lod<3.4){
   float before=0.,wall=-1.;
   for(int i=1;i<=16;i++){
     float t=T*float(i)/16.;
     vec3 q=o+v*t;
     if(q.z>5.*textureLod(roomMasks,vec3(plateOf(q),layer),lod).b+.045){wall=t;break;}
     before=t;
   }
   if(wall>=0.){
     for(int j=0;j<6;j++){
       float h=.5*(before+wall);
       vec3 q=o+v*h;
       if(q.z>5.*textureLod(roomMasks,vec3(plateOf(q),layer),lod).b+.02)wall=h;else before=h;
     }
     // Seen along a side wall, a hand of error in depth is a metre along the
     // wall: shelves fold like a fan. What hangs there is kept flat on it.
     float hang=far.x<min(far.y,far.z)?2.315-abs((o+v*wall).x):9.;
     end=mix(T,wall,smoothstep(.42,.6,hang));
     p=o+v*end;
   }
 }
 // The pictures have half as many pixels again as the masks.
 vec3 where=vec3(plateOf(p),layer);
 float dayLod=max(0.,lod-3.);
 vec3 byLamp=textureLod(roomShell,where,lod+.58).rgb;
 vec3 toDay=textureLod(roomRelight,where,dayLod).rgb;
 if(!office&&!shop){
   float high=step(.08,p.y)*(1.-smoothstep(2.5,2.62,p.y));
   byLamp*=mix(vec3(1.),paint(dice(vec3(seed*271.,layer+9.,3.)).x,r.w),high);
 }
 if(lod<3.4){
   int first=int(layer+.5)*2;
   float open=1.,last=-9.;
   vec3 lampSum=vec3(0.),daySum=vec3(0.);
   for(int i=0;i<8;i++){
     float z=roomCards[first+i/4][i%4];
     if(z>8.||z>(end+.03)*v.z||open<.02)break;
     float next=i<7?roomCards[first+(i+1)/4][(i+1)%4]:9.;
     vec3 at3=vec3(plateOf(o+v*(z/v.z)),layer);
     // Whose pixel it is, read without blending two pieces into a third.
     vec2 snap=(floor(at3.xy*vec2(768.,448.))+.5)/vec2(768.,448.);
     float owner=5.*textureLod(roomMasks,vec3(lod<1.?snap:at3.xy,layer),floor(lod)).g;
     if(owner>.5*(last+z)&&owner<=.5*(z+next)){
       float solid=textureLod(roomMasks,at3,lod).r;
       solid=mix(smoothstep(.15,.85,solid),solid,min(1.,lod))*open;
       if(solid>.004){
         lampSum+=solid*textureLod(roomThings,at3,lod+.58).rgb;
         daySum+=solid*textureLod(roomRelight,at3,dayLod).rgb;
         open-=solid;
       }
     }
     last=z;
   }
   byLamp=byLamp*open+lampSum;
   toDay=toDay*open+daySum;
 }else{
   float solid=textureLod(roomMasks,where,lod).r;
   byLamp=mix(byLamp,textureLod(roomThings,where,lod+.58).rgb,solid);
 }
 vec3 byDay=byLamp*4.*toDay*toDay;

 // ------------------------------------------------------- who is at home
 // In a town the lamps go by the gloom of the street, not by the clock.
 float night=1.-smoothstep(.05,.81,lampHour);
 float home=smoothstep(.22,.26,seed);
 // Under a low sky people reach for the switch in the middle of the day: one
 // home in three when it is grey, more when it rains, hardly any in the sun.
 float gloom=smoothstep(.4,.95,overcast)*(1.-night);
 float early=smoothstep(-.03,.03,.03+.5*gloom-mod(seed*7.31+r.w,1.));
 float use=office||shop?.5+.4*gloom:.8*early;
 if(flung)use=max(use,.6*step(.45,r.w));
 float lit=litRooms*home*mix(use,1.,night);
 // By the sea people sit outside: half of the open windows are dark (the rule is awake() in
 // props/things.mjs).
 if(flung)lit*=1.-night*step(.72,seed);
 vec4 taste=dice(vec3(seed*389.,layer*3.+1.,room.y*11.));
 vec3 hue=office?mix(vec3(1.,.97,.9),vec3(.9,.99,1.08),r.y):bulb(taste.x,r.y);
 // From one small lamp in a corner to every light in the house.
 float power=taste.y<.22?.3+.2*r.x:taste.y>.86?1.35:.62+.6*r.x*r.x;
 if(flung)power=mix(power,1.5+.9*r.x,night);
 vec3 lamp=hue*lit*(shop?1.5:office?.95+.35*r.x:power);
 // A screen left on in the dark.
 vec3 glare=(!office&&home<.5&&r.w>.72)?vec3(.16,.3,.62)*(.5+r.x)*night*litRooms:vec3(0.);
 vec3 inside=byDay*(incident*(flung?1.1:.6)+glare+.01)+byLamp*lamp;

 vec3 plain=textureLod(roomShell,vec3(.5,.5,layer),9.).rgb;
 plain*=incident*.6+.01+vec3(1.,.95,.86)*.76*litRooms*mix(use,1.,night)*(shop?1.5:office?1.1:.87);

 // ----------------------------------------------- blinds, nets, curtains
 vec3 veil=textureLod(roomShell,vec3(.5,.5,layer),8.).rgb*lamp*1.15+glare*.12;
 vec2 q=at+d.xy/d.z*.07;
 vec2 g=vec2(grain)/vec2(max(.05,dot(eye,n)),1.);
 float h=(q.y-pane.y)/max(pane.w,.01);
 if(office){
   // Slats: a floor agrees roughly on how far to lower them.
   float drop=r.x<.3?0.:clamp(.75*r.w*r.w+.35*(c.x-.5)+(c.y>.9?.6:0.),0.,1.);
   float under=smoothstep(-.012-g.y,.012+g.y,q.y-(pane.y+pane.w*(1.-drop)))*step(.02,drop);
   float s=q.y/.052;
   float fine=1.-smoothstep(.18,.6,g.y/.052);
   float gap=mix(.3,smoothstep(.58,.7,fract(s))*(1.-smoothstep(.9,1.,fract(s))),fine);
   float round_=mix(.8,.6+.5*fract(s),fine);
   vec3 slat=vec3(.72,.71,.67)*(incident*.52*round_+veil*.62);
   inside=mix(inside,slat,under*(1.-gap*(.5+.5*r.y)));
 }else if(!shop&&!flung){
   // A sheet of glass wider than a wall is bought for the view: nothing hangs
   // before it.
   float bare=step(2.75,pane.z);
   float shut=smoothstep(.84,.86,seed)*(1.-bare);
   vec3 linen=mix(mix(vec3(.83,.76,.63),vec3(.72,.74,.72),r.x),vec3(.62,.36,.27),step(.86,r.w));
   float drop=c.x<.34||shut>.5?mix(.08+.5*c.y*c.y,1.,shut*step(.35,r.y)):0.;
   if(bare>.5){
   }else if(drop>0.&&r.w<.6){
     float down=smoothstep(-g.y,g.y,q.y-(pane.y+pane.w*(1.-drop)));
     float hem=1.-.5*(1.-smoothstep(.012,.02+g.y,abs(q.y-(pane.y+pane.w*(1.-drop)+.02))));
     float weave=.95+.1*texture2D(patina,q*vec2(3.1,2.7)).r;
     inside=mix(inside,linen*(incident*.6+veil)*hem*weave,down);
   }else if(r.w>.35){
     // Two lengths of cloth, drawn apart or almost closed.
     float open=mix(.5-.06-.17*c.z,.06,shut*step(.35,r.y));
     q=at+d.xy/d.z*.13;
     float u=(q.x-pane.x)/max(pane.z,.01);
     float edge=abs(u-.5)-open-.014*sin(q.y*2.1+9.*c.w);
     float drawn=smoothstep(-g.x,g.x,edge);
     float wave=q.x*52.+2.2*sin(q.x*9.+c.x*6.)+.35*q.y;
     float ripple=1.-smoothstep(.25,1.2,g.x*52.);
     float fold=mix(.74,.62+.38*sin(wave),ripple);
     inside=mix(inside,linen*(incident*.62*fold+veil*(.45+.75*fold)),drawn*.97);
   }else if(r.w>.27){
     // A net: the room survives behind it, paler.
     float fold=.86+.14*sin(q.x*61.+3.*sin(q.x*7.));
     inside=mix(inside,linen*(incident*.5+veil*.9)*fold,.6);
   }
 }

 inside=mix(inside,plain,blank);

 // ------------------------------------------------------------ the pane
 // Every sheet hangs a hair out of true and bows with the seasons.
 vec2 lean=((c.zw-.5)*.022+(uv-.5)*vec2(.018,.014)*(.4+c.y))*(1.-calm);
 vec3 mirror=normalize(n+side*lean.x+vec3(0.,lean.y,0.));
 vec3 ray=reflect(-eye,mirror);
 float turn=dot(ray.xz,vec2(.83,.55))/max(.05,length(ray.xz));
 float block=floor(turn*17.);
 float roof=.02+.42*mhash(vec2(block,3.))*mhash(vec2(block,8.))+.05;
 float blur=.012+2.*angle+.3*calm;
 float sky=smoothstep(roof-blur,roof+blur,ray.y);
 vec3 town=vec3(.23,.235,.23)*(.07+.93*daylight)*mix(.6+.7*mhash(vec2(block,5.)),.95,calm);
 vec3 reflected=mix(town,heavens*.76+.17*daylight,sky);
 // What stands behind the model stands in its windows too.
 if(staged>.5)reflected=mix(reflected,mirroredSky(ray),.35+.5*sky);
 reflected+=vec3(.74,.59,.32)*pow(max(0.,dot(ray,keySun)),240.)*2.*daylight*beam*(1.-overcast)*sky;
 float fres=.085+.72*pow(1.-clamp(dot(n,eye),0.,1.),4.);
 // Coated glass in offices gives back more of the street.
 float amount=clamp(fres*(office?1.9:1.15)+(office?.05:.02),0.,1.);
 if(flung)amount*=.45;
 vec2 rim=min(at-pane.xy,pane.xy+pane.zw-at);
 float shadow=.55+.45*smoothstep(0.,.05,min(rim.x,rim.y));
 vec3 body=office?vec3(.86,.95,.92):vec3(.95,.98,.96);
 vec3 seen=shadow*mix(inside*body,reflected,amount)+spill*.042;
 // A lamp burns towards white with its own hue, not towards yellow.
 float peak=max(seen.r,max(seen.g,seen.b));
 float over=max(0.,peak-.55);
 return seen*(peak-over+over*.42/(over+.42))/max(peak,1e-4);
}
`;
