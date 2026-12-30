import{r as ge,R,c as ht,C as Xo,a as D0,B as it,F as Le,M as q0,S as Df,W as F0,b as qf,E as Ff,U as Lf,d as Af,H as Ef,e as Tf,G as Ko,f as je,D as We,g as De,P as cl,h as _t,i as mt,j as zr,k as Qe,V as ne,l as qi,m as Pt,I as uo,n as Rf,o as ko,L as bt,p as Et,q as no,s as vn,t as Va,u as L0,O as fl,v as A0,w as $e,x as pa,y as Ao,z as ts,A as ga,J as dl,K as ul,N as $t,Q as fo,T as ea,X as E0,Y as xn,Z as Ct,_ as ct,$ as Mr,a0 as T0,a1 as bn,a2 as pl,a3 as R0,a4 as Fi,a5 as hl,a6 as ml,a7 as gl,a8 as _f,a9 as Nf,aa as jf,ab as vl,ac as co,ad as _0,ae as If,af as Ia,ag as $f,ah as dr,ai as yn,aj as Tt,ak as yo,al as Vf,am as Uf,an as Sr,ao as N0,ap as ur,aq as Wf,ar as Bf,as as Of,at as Hf,au as Ps,av as ya,aw as Gf,ax as Yf,ay as Xf,az as Zf,aA as Kf,aB as Qf,aC as Jf,aD as ed,aE as td,aF as od,aG as ad,aH as nd,aI as sd,aJ as rd,aK as id,aL as j0,aM as ld,aN as cd,aO as fd,aP as dd,aQ as ud,aR as hc,aS as pd,aT as hd,aU as md,aV as gd,aW as vd}from"./OrbitControls-CFJGXyy5.js";const{abs:Rt,min:wn,max:qa,cos:xd,sin:bd,round:Bo,ceil:Cs,floor:or,PI:yd}=Math,I0=["Medievale","Giapponese","Contemporanea","Faro"],xl=["Abitazione","Izakaya","Elettronica","Caffè","Dischi","Ramen","Fotografia","Konbini","Sala giochi"],$0=["Naturale","Calce","Cotto","Ardesia","Salvia"],wd=[[6,6.5],[8,6],[9,6.5],[5.5,5.5]],kd={style:0,finish:0,w:6,d:6.5,floors:2,angle:180,variant:1},wa=(e,t,a)=>wn(a,qa(t,e)),vo=(e,t)=>Number.isFinite(e)?e:t,pr=e=>Bo(1e3*e)/1e3;function It(e,t=e.x,a=e.z,s=e.id){return{id:qa(1,or(vo(s,1))),x:pr(vo(t,0)),z:pr(vo(a,0)),style:wa(Bo(vo(e.style,0)),0,3),...e.shop&&(e.style===1||e.style===2)?{shop:wa(Bo(vo(e.shop,0)),0,xl.length-1)}:{},...e.shop&&(e.style===1||e.style===2)&&Math.abs(e.corner)===1?{corner:Math.sign(e.corner)}:{},finish:wa(Bo(vo(e.finish,0)),0,$0.length-1),w:wa(Bo(vo(e.w,6)*2)*.5,4,14),d:wa(Bo(vo(e.d,6)*2)*.5,4,14),angle:(Bo(vo(e.angle,180))%360+360)%360,floors:wa(Bo(vo(e.floors,2)),1,4),variant:wa(Bo(vo(e.variant,1)),1,99)}}function V0(e){const t=[2.76,2.81,3.16,4][e.style],a=e.style===0?wn(4.5,e.w*.52):e.style===1?e.d*.24+.21:e.style===3?4:.36,s=e.floors*t;return{level:t,attic:a,walls:s,peak:a+s}}function zd(e){const t=wn(e.w,e.d)*.39;return{shaft:t,gallery:t*.98,cabin:wn(1.46,t*.61)}}function kt(e,t=0){const a=e.angle*yd/180,s=xd(a),o=bd(a),n=e.w*.5+t,r=e.d*.5+t;function c(u,d){return[(u-e.x)*s-(d-e.z)*o,(u-e.x)*o+(d-e.z)*s]}function l(u,d){return[e.x+u*s+d*o,e.z-u*o+d*s]}function i(u,d,h=0){const f=u-e.x,m=d-e.z;return Rt(f*s-m*o)<n+h&&Rt(f*o+m*s)<r+h}return{c:s,s:o,a:n,b:r,phi:a,local:c,world:l,covers:i,x:e.x,z:e.z,dx:Rt(s)*n+Rt(o)*r,dz:Rt(s)*r+Rt(o)*n}}function U0(e,t){function a(s,o){const[n,r]=s.local(o.x,o.z),c=Rt(s.c*o.c+s.s*o.s),l=Rt(s.s*o.c-s.c*o.s);return Rt(n)>=s.a+o.a*c+o.b*l-1e-6||Rt(r)>=s.b+o.b*c+o.a*l-1e-6}return!a(e,t)&&!a(t,e)}const Li=e=>[.84,.84,.84,.84][e.style];function bl(e,t,a=null){const s=kt(e,Li(e));return Rt(e.x)+s.dx>31.99||Rt(e.z)+s.dz>31.99?"edge":t.some(o=>o.id!==a&&U0(s,kt(o,Li(o))))?"occupied":""}function Ai(e,t=.29){if(!e?.length)return()=>!1;const a=e.map(s=>kt(s,Math.max(t,.68)));return(s,o,n=0)=>{for(const r of a)if(r.covers(s,o,n))return!0;return!1}}function Md(e,t,a){const s=kt(e),[o,n]=s.local(t.x,t.z),r=It({...a,w:Rt(o),d:Rt(n)}),[c,l]=s.world((o<0?-1:1)*r.w*.5,(n<0?-1:1)*r.d*.5);return{...r,x:pr(c),z:pr(l)}}function Zr(e,t,a,s,o){if(!t)return e;const n=e+t(a,s);return n>o+.001?n:e}function Sd(e,t,a,s){const o=kt(e);let n=1/0,r=-1/0,c=a;function l(f,m){const p=t(f,m);n=wn(n,p),r=qa(r,p),s&&(c=qa(c,Zr(a,s,f,m,p)))}for(let f=Cs((e.x-o.dx)*2.5);f<=or((e.x+o.dx)*2.5);f++){const m=f*.4;for(let p=Cs((e.z-o.dz)*2.5);p<=or((e.z+o.dz)*2.5);p++){const g=p*.4;o.covers(m,g,1e-6)&&l(m,g)}}const i=[o.world(-o.a,-o.b),o.world(o.a,-o.b),o.world(o.a,o.b),o.world(-o.a,o.b)];for(let f=0;f<4;f++){let S=function(v,M){if(!(Rt(M-v)<1e-8))for(let x=Cs(wn(v,M)*2.5);x<=or(qa(v,M)*2.5);x++){let z=(x*.4-v)/(M-v);l(m+(g-m)*z,p+(y-p)*z)}};const[m,p]=i[f],[g,y]=i[f+1&3];l(m,p),S(m,g),S(p,y),S(m+p,g+y)}const u=t(e.x,e.z);if(s){const[f,m]=o.world(0,o.b+.38);c=qa(c,Zr(a,s,f,m,t(f,m)))}const d=Cs(qa(r+.23,c+.92)*100)/100,h=r<c+.12||d-n>2.65||u<Zr(a,s,e.x,e.z,u)-.28;return{lo:n,hi:r,base:d,piles:h}}const{min:fa,max:Qo,hypot:Pd,floor:Ka,ceil:Cd}=Math,Pr={width:1.55,paving:0,bridge:0,rail:1,rise:55},Dd=["Terra battuta","Lastre","Assi","Asfalto","Granito"],qd=["Legno","Pietra","Vermiglio"],To=(e,t)=>Pd(e[0]-t[0],e[1]-t[1]),yl=(e,t,a)=>Qo(t,fa(a,e)),hr=(e,t,a)=>[e[0]+(t[0]-e[0])*a,e[1]+(t[1]-e[1])*a];function Ei(e,t=1.55){const s=32-(.5*t+.16),o=[];for(const c of e){const l=c.map(i=>+yl(i,-s,s).toFixed(3));(!o.length||To(l,o.at(-1))>.04)&&o.push(l)}if(o.length<=2)return o;const n=new Uint8Array(o.length);n[0]=n[o.length-1]=1;const r=[0,o.length-1];for(;r.length;){const c=r.pop(),l=r.pop();let i=0,u=t*.069;const d=o[l],h=o[c];for(let f=l+1;f<c;f++){const m=To(o[f],W0(o[f],d,h));m>u&&(i=f,u=m)}i&&(n[i]=1,r.push(l,i,i,c))}return o.filter((c,l)=>n[l])}function W0([e,t],a,s){const o=s[0]-a[0],n=s[1]-a[1],r=((e-a[0])*o+(t-a[1])*n)/Qo(1e-6,o*o+n*n);return hr(a,s,yl(r,0,1))}function Kr(e){const t=[e[0]];for(let a=1;a<e.length;a++){const s=e[a-1],o=e[a],n=fa(.25,1.33/Qo(.001,To(s,o)));a!==1&&t.push(hr(s,o,n)),a!==e.length-1&&t.push(hr(s,o,1-n))}return t.push(e.at(-1)),t}function os(e){const t=Ei(e.points,e.width);return t.length<2?[]:Kr(Kr(Kr(t)))}function wl(e){const t=[0];for(let a=1;a<e.length;a++)t.push(t.at(-1)+To(e[a-1],e[a]));return t}function Fd(e,t=.185){const a=os(e);if(!a.length)return[];const s=wl(a),o=Cd(s.at(-1)/t);if(!o)return[];let n=1;const r=[];for(let l=0;l<=o;l++){const i=l*s.at(-1)/o;for(;n<a.length-1&&i>s[n];)n++;const u=hr(a[n-1],a[n],(i-s[n-1])/Qo(1e-6,s[n]-s[n-1]));r.push(u)}const c=Qo(1,Math.round(e.width*.46/t));return r.map(([l,i],u)=>{const d=r[Qo(0,u-c)],h=r[fa(r.length-1,u+c)],f=To(d,h);let m=0,p=1;return f>.001&&(m=(h[0]-d[0])/f,p=(h[1]-d[1])/f),{x:l,z:i,dx:m,dz:p,at:u*s.at(-1)/o}})}function mr(e,t,a=.14){let s;for(const o of e||[]){const n=os(o);for(let r=1;r<n.length;r++){const c=W0(t,n[r-1],n[r]),l=To(t,c);l<o.width/2+a&&(!s||s.distance>l)&&(s={way:o,distance:l,point:c})}}return s}function mc(e,t,a=null){let s,o=1.45;for(const r of t.houses||[]){const c=kt(r),l=c.world(0,c.b+.57),i=To(e,l);i<o&&(s=l,o=i)}if(s)return s;const n=mr(t.paths?.filter(r=>r.id!==a),e,.39);return n?n.point:e}function B0(e){if(!e?.length)return()=>!1;const t=new Map,a=(s,o)=>Ka((s+32)*.25)+32*Ka((o+32)*.25);for(const s of e){const o=os(s),n=s.width*.5;for(let r=1;r<o.length;r++){const c=o[r-1],l=o[r],i=c[0],u=c[1],d=l[0]-i,h=l[1]-u,f={x:i,z:u,dx:d,dz:h,inv:1/Qo(1e-6,d*d+h*h),r:n},m=n+2.25,p=a(fa(i,l[0])-m,fa(u,l[1])-m),g=Ka((Qo(i,l[0])+m+32)*.25)-Ka((fa(i,l[0])-m+32)*.25),y=Ka((Qo(u,l[1])+m+32)*.25)-Ka((fa(u,l[1])-m+32)*.25);for(let S=0;S<=y;S++)for(let v=0;v<=g;v++){const M=p+v+32*S;t.has(M)||t.set(M,[]),t.get(M).push(f)}}}return(s,o,n=0)=>{const r=t.get(a(s,o));if(r)for(const c of r){const l=s-c.x,i=o-c.z,u=yl((l*c.dx+i*c.dz)*c.inv,0,1);if((l-u*c.dx)**2+(i-u*c.dz)**2<=(n+c.r)**2)return!0}return!1}}function gc(e){const t=Ai(e.houses);if(!e.paths?.length)return t;const a=B0(e.paths);return(s,o,n=0)=>t(s,o,n)||a(s,o,fa(2.2,n)+.027)}const Ld=[0,1,4,3,7],Ti=32,ar={paths:[],wayStyle:Pr,type:0,bed:0,depth:9,level:0,tide:2,wind:6,waveHeight:100,angle:35,current:1.25,springs:[],vortices:74,hour:15,direct:50,sunTurn:0,sunLift:0,amber:0,caustics:75,weather:0,rainfall:64,shutter:1,season:0,blossom:84,snow:0,leafFall:61,flakes:64,cloud:12,tilt:56,macro:100,focus:0,swing:1.2,iris:0,edges:0,shade:68,slice:1.6,contact:82,wear:61,grain:68,bankRelief:74,turf:77,roots:74,theme:-1,boardSeed:0,cut:0,figure:74,islands:2,landform:0,rockiness:64,relief:4,clarity:84,polarizer:0,seed:1,density:61,growth:74,garden:[],houses:[],template:kd,litRooms:85,lanterns:85,specimen:4,plantSize:93,spacing:3.75,plot:1.65,clearing:2.4,bloom:52,treeKind:0,treeSize:100,leafMass:91,sway:70,strand:65,spume:60,opticalDepth:!0,fish:0,fishCount:12,fishSize:100,activity:66,school:null,reef:0,colony:78,round:75,reeds:67,lilies:0,brush:4,power:48,soft:72,alt:-1,ink:0,marks:[],boatMode:1,knots:5,voyage:0,wake:78,mooring:[-3,9,-.22],livery:0,glassTint:34,cabinLight:82},kl=["Adattiva","Integrale","Leggera"];function Ad(e,t,a,s,o){const n=String(a);e.dataset.cadence!==n&&(e.dataset.cadence=n);const r=Math.round(1e3*s/o)+" fps";t.textContent!==r&&(t.textContent=r)}function Ed(e){let t,a=0;return{reset(){t=void 0,a=0},drawn(s){if(t===void 0){t=s;return}a++;const o=s-t;o<1e3||(e(a,o),t=s,a=0)}}}function O0(){try{const e=Number(localStorage.getItem("isola.render"));return kl[e]?e:0}catch{return 0}}function Td(e,t,a,s){const o=Math.min(s,1.5),n=[1/0,1/0,2e6,128e4,8e5][e];return{ratio:Math.min(o,[1.5,1.5,1.25,1,.84][e],Math.sqrt(n/(t*a))),mirror:[.46,.42,.4,.36,.34][e],shadowMs:[0,30,45,62,92][e],autoSamples:e===0}}function Rd(e=0,t=0){let a=t,s=-1/0,o=-1/0,n=0,r,c,l,i,u,d=9500,h=-1/0,f=e===2?3:0,m=0,p=-1/0;const g=[];function y(M){r=c=l=i=0,g.length=0,m=0,u=M}function S(M){a=M,o=s=-1/0,y(M+600)}S(t);function v(M,x){if(x<u||M<=0||!Number.isFinite(M))return;if(M>=900){y(x);return}if(r+=Math.min(M,175),M>22&&c++,l++,r<850&&!(r>=490&&l>=4&&c===l))return;const z=r/l;if(c>=3&&z>19&&c/l>.12){const k=f;z>=58?f=4:z>=35?f=Math.min(4,Math.max(f+1,3)):f=Math.min(4,f+1),k!==f&&x-h<4200&&(d=Math.min(9e4,d*2)),y(x+(k===f?0:510))}else{const k=x-p>2500||!m||m<(f>2?8.6:5.8);i=z<=17.25&&c/l<.04&&k?i+r:0,f&&i>=d&&(f--,h=x,y(x+510))}r=l=c=0}return{sample(M,x){e||n||x<u||!(M>0)||!Number.isFinite(M)||(x-p>2500&&(g.length=0),p=x,g.push(M),!(g.length<7)&&(g.sort((z,k)=>z-k),m=g[3],g.length=0,f<2&&m>(f===0?8.1:9)&&(f++,x-h<4200&&(d=Math.min(9e4,d*2)),y(x+650))))},get gpu(){return m},get tier(){return f},get limit(){return n},get mode(){return e},set(M,x){e=kl[M]?M:0,f=e===2?3:0,d=9500,h=-1/0,S(x)},wake:S,input(M){a=M},due(M,x=!1,z=!0){const k=M-a,D=e!==1&&!z&&k>1400?15:e===2?k>14e3?15:30:e===1?0:k>12e3?f>=3||k>45e3?15:30:0;if((D!==n||x)&&(n=D,o=-1/0,s=-1/0,y(M+350)),n&&M<o-1&&M>s)return!1;if(n){const P=1e3/n;o=(Math.abs(M-o)<P*.65?o:M)+P}else e===0&&v(M-s,M);return s=M,!0}}}const{sqrt:_d,floor:Ri,exp:Qr,abs:Nd,min:jd,max:_i}=Math;function Id(e){return()=>(e=Math.imul(1664525,e)+1013904223|0,(e>>>0)/4294967296)}function $d(e){const t=Float32Array.from({length:65536},()=>e()*2-1);return(a,s)=>{const o=Ri(a),n=Ri(s),r=a-o,c=s-n,l=r*r*(3-2*r),i=c*c*(3-2*c),u=o&255,d=o+1&255,h=(n&255)<<8,f=(n+1&255)<<8,m=t[h+u]*(1-l)+t[h+d]*l,p=t[f+u]*(1-l)+t[f+d]*l;return m+(p-m)*i}}function Vd(e,t){const s=new Float32Array(16384),o=new Float32Array(16384);let n=0,r=0;for(let c=0;c<16384;){n=n*.78+e()*.5-.25,r=r*.88+e()*12-6;const l=_i(28,Math.round((t?74:94)*(1+n*.7+e()*.78-.39))),i=(.42+e()*.94)*(t?1:.66),u=e()*11-5.5;for(let d=0;d<l&&c<16384;d++,c++){const h=d/l,f=Qr(-(((h-.19)/(t?.144:.215))**2)),m=Qr(-(((h-.047)/.061)**2)),p=Qr(-(((h-.72)/.28)**2));s[c]=r+u+i*(p*11-f*25+m*11),o[c]=t?.12+.98*f:.22+.55*(1-h)}}return{tone:s,vessels:o}}function Ud({kind:e=7,seed:t=0,cut:a=0,width:s=1920,height:o=1152,swatch:n=!1}={}){const r=e===7,c=a===1,l=Id((r?759435860:1118728593)^Math.imul(t+31,1663821227)),i=$d(l),u=Vd(l,r),d=new Uint8ClampedArray(s*o*4),h=1152*(.33+.36*l()),f=l()-.5,m=l()>.5?1:-1,p=n?2.45:1920/s,g=n?2.45:1152/o,y=new Float32Array(s),S=new Float32Array(s),v=new Float32Array(s);for(let M=0;M<s;M++){const x=(M+.5)*p+(n?820:0),z=(x-960)/960;y[M]=h+z*f*114+i(x/578,1.3)*39+i(x/149,7.8)*4,S[M]=c?17:155+68*z*m+11*i(x/353,4.12),v[M]=1+.034*z*m+.023*i(x/593,22)}for(let M=0,x=0;M<o;M++){const z=(M+.5)*g+(n?220:0);for(let k=0;k<s;k++){const D=(k+.5)*p+(n?820:0),P=i(D/580,z/95),L=i(D/218,z/66);let F=(z-y[k])*v[k]+14*P+7.5*L;F+=i(D/129,z/28)*2.1+i(D/55,z/9)*.54;const b=F+(c?980:0),w=S[k]+1.65*L,C=_d(b*b+w*w),A=jd(16382,C*8),T=Ri(A),E=A-T,_=u.tone[T]*(1-E)+u.tone[T+1]*E,q=u.vessels[T]*(1-E)+u.vessels[T+1]*E,$=i(D/38,b*.47),U=i(D/16,b*1.35),O=_i(0,i(D/8,b*1.53)+.25*U-.36),Q=Nd(b)/C,se=_i(0,i(D/14,z/2.5+D*.009)+.26*i(D/35,z/9)-.65),oe=se*se*Q*Q*(r?202:44),te=12*P+5*L+i(D/410,F/34)*10;let re=128+_+$*10+U*7-O*q*143+oe+te+(l()-.5)*12;r||(re+=11*i(D/546,C/27)+4*i(D/88,C/7)),d[x++]=re+te*.16,d[x++]=re,d[x++]=re-te*.27,d[x++]=255}}return d}const vc=1920,xc=1152;function H0(e,t,a){const s=document.createElement("canvas");return s.width=t,s.height=a,s.getContext("2d").putImageData(new ImageData(e,t,a),0,0),s}function Wd({kind:e}){const t=e===6||e===7,a=ge.useMemo(()=>{if(!t)return;const s=148,o=52,n=Ud({kind:e,width:s,height:o,swatch:!0});return H0(n,s,o).toDataURL()},[e,t]);return R.createElement("i",{className:"tone"+e+(t?" sampleWood":""),style:a?{"--board":"url("+a+")"}:void 0})}function Bd({kind:e,seed:t,cut:a,amount:s}){const[o,n]=ge.useState(null),r=ge.useRef(null),c=ge.useRef(new Set);ge.useEffect(()=>{const i=c.current;return()=>{for(const u of i)URL.revokeObjectURL(u);i.clear()}},[]),ge.useEffect(()=>{if(!o?.previous)return;const i=o.previous,u=()=>{c.current.delete(i)&&URL.revokeObjectURL(i)},d=setTimeout(()=>{u(),n(h=>h===o?{...o,previous:null}:h)},320);return()=>{clearTimeout(d),u()}},[o]),ge.useEffect(()=>{let i,u,d=!1;const h=()=>{i?.terminate(),i=null};async function f(p){if(d||!p)return;u=URL.createObjectURL(p),c.current.add(u);const g=new Image;g.src=u;try{if(await g.decode(),!d){const y=r.current;r.current=u,n({kind:e,seed:t,cut:a,url:u,previous:y})}}catch{c.current.delete(u)&&URL.revokeObjectURL(u)}}const m=setTimeout(()=>{try{i=new Worker(new URL("/bonseki/assets/wood.worker-B-DFp1bQ.js",import.meta.url),{type:"module"}),i.onerror=h,i.onmessage=({data:p})=>{h(),!d&&(p.blob?f(p.blob):H0(p.pixels,vc,xc).toBlob(f,"image/webp",.86))},i.postMessage({kind:e,seed:t,cut:a,width:vc,height:xc})}catch{h()}},45);return()=>{d=!0,clearTimeout(m),h(),u&&u!==r.current&&c.current.delete(u)&&URL.revokeObjectURL(u)}},[e,t,a]);const l=o?.kind===e&&o.seed===t&&o.cut===a;return R.createElement("span",{"aria-hidden":"true","data-board":l?[e,t,a].join("-"):"pending",className:"studioBoard",style:{"--board":o?"url("+o.url+")":"none",opacity:o?s/100:0}},o?.previous&&R.createElement("span",{key:o.url,className:"formerBoard",style:{"--board":"url("+o.previous+")"}}))}const G0="17",Od="La forra",Hd="Isola · Acqua "+G0,Y0={name:"align-vertical-space-around",size:24,node:[["rect",{width:"10",height:"6",x:"7",y:"9",rx:"2",key:"b1zbii"}],["path",{d:"M22 20H2",key:"1p1f7z"}],["path",{d:"M22 4H2",key:"1b7qnq"}]]};Y0.node;const Gd=ht(Y0),X0={name:"arrow-left",size:24,node:[["path",{d:"m12 19-7-7 7-7",key:"1l729n"}],["path",{d:"M19 12H5",key:"x3x0zl"}]]};X0.node;const Yd=ht(X0),Z0={name:"blend",size:24,node:[["circle",{cx:"15",cy:"9",r:"7",key:"1i12rt"}],["circle",{cx:"9",cy:"15",r:"7",key:"19bs8k"}]]};Z0.node;const Xd=ht(Z0),K0={name:"chevron-right",size:24,node:[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]]};K0.node;const Zd=ht(K0),Q0={name:"chevrons-up-down",size:24,node:[["path",{d:"m7 15 5 5 5-5",key:"1hf1tw"}],["path",{d:"m7 9 5-5 5 5",key:"sgt6xg"}]]};Q0.node;const Kd=ht(Q0),J0={name:"copy-plus",size:24,node:[["line",{x1:"15",x2:"15",y1:"12",y2:"18",key:"1p7wdc"}],["line",{x1:"12",x2:"18",y1:"15",y2:"15",key:"1nscbv"}],["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2",key:"17jyea"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",key:"zix9uf"}]]};J0.node;const Qd=ht(J0),e1={name:"dices",size:24,node:[["rect",{width:"12",height:"12",x:"2",y:"10",rx:"2",ry:"2",key:"6agr2n"}],["path",{d:"m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6",key:"1o487t"}],["path",{d:"M6 18h.01",key:"uhywen"}],["path",{d:"M10 14h.01",key:"ssrbsk"}],["path",{d:"M15 6h.01",key:"cblpky"}],["path",{d:"M18 9h.01",key:"2061c0"}]]};e1.node;const Jd=ht(e1),t1={name:"download",size:24,node:[["path",{d:"M12 15V3",key:"m9g1x1"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["path",{d:"m7 10 5 5 5-5",key:"brsn70"}]]};t1.node;const eu=ht(t1),o1={name:"folder-open",size:24,node:[["path",{d:"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",key:"usdka0"}]]};o1.node;const tu=ht(o1),a1={name:"paintbrush",size:24,node:[["path",{d:"m14.622 17.897-10.68-2.913",key:"vj2p1u"}],["path",{d:"M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z",key:"18tc5c"}],["path",{d:"M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15",key:"ytzfxy"}]]};a1.node;const ou=ht(a1),n1={name:"palette",size:24,node:[["path",{d:"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z",key:"e79jfc"}],["circle",{cx:"13.5",cy:"6.5",r:".5",fill:"currentColor",key:"1okk4w"}],["circle",{cx:"17.5",cy:"10.5",r:".5",fill:"currentColor",key:"f64h9f"}],["circle",{cx:"6.5",cy:"12.5",r:".5",fill:"currentColor",key:"qy21gx"}],["circle",{cx:"8.5",cy:"7.5",r:".5",fill:"currentColor",key:"fotxhn"}]]};n1.node;const au=ht(n1),s1={name:"pencil",size:24,node:[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}],["path",{d:"m15 5 4 4",key:"1mk7zo"}]]};s1.node;const nu=ht(s1),r1={name:"plus",size:24,node:[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"M12 5v14",key:"s699le"}]]};r1.node;const i1=ht(r1),l1={name:"rotate-3d",size:24,node:[["path",{d:"m15.194 13.707 3.814 1.86-1.86 3.814",key:"16shm9"}],["path",{d:"M16.472 7.528A5 10 0 1 0 13 21.798",key:"1xqyq4"}],["path",{d:"M21.798 11A10 5 0 1 0 19 15.57",key:"1woi2v"}]],aliases:["rotate-3-d"]};l1.node;const su=ht(l1),c1={name:"scan",size:24,node:[["path",{d:"M3 7V5a2 2 0 0 1 2-2h2",key:"aa7l1z"}],["path",{d:"M17 3h2a2 2 0 0 1 2 2v2",key:"4qcy5o"}],["path",{d:"M21 17v2a2 2 0 0 1-2 2h-2",key:"6vwrx8"}],["path",{d:"M7 21H5a2 2 0 0 1-2-2v-2",key:"ioqczr"}]]};c1.node;const ru=ht(c1),f1={name:"settings-2",size:24,node:[["path",{d:"M14 17H5",key:"gfn3mx"}],["path",{d:"M19 7h-9",key:"6i9tg"}],["circle",{cx:"17",cy:"17",r:"3",key:"18b49y"}],["circle",{cx:"7",cy:"7",r:"3",key:"dfmy0x"}]]};f1.node;const zl=ht(f1),d1={name:"sprout",size:24,node:[["path",{d:"M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3",key:"139s4v"}],["path",{d:"M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4",key:"1dlkgp"}],["path",{d:"M5 21h14",key:"11awu3"}]]};d1.node;const iu=ht(d1),u1={name:"trash",size:24,node:[["path",{d:"M10 11v6",key:"nco0om"}],["path",{d:"M14 11v6",key:"outv1u"}],["path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",key:"miytrc"}],["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",key:"e791ji"}]],aliases:["trash-2"]};u1.node;const Ml=ht(u1),p1={name:"x",size:24,node:[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]};p1.node;const lu=ht(p1);function cu({api:e,picked:t,template:a,start:s,end:o}){const n=t??a;function r(c,l,i,u,d,h){return R.createElement("label",null,l,R.createElement("b",null,String(n[c]).replace(".",","),h),R.createElement("input",{type:"range",min:i,max:u,step:d,value:n[c],"aria-label":l,onPointerDown:s,onPointerCancel:o,onPointerUp:o,onLostPointerCapture:o,onChange:f=>e.change({[c]:Number(f.target.value)})}))}return R.createElement(R.Fragment,null,R.createElement("div",{className:"path-kinds"},R.createElement("div",{className:"sel"},"Su terra",R.createElement(Xo,{label:"Su terra",items:Dd,index:n.paving,onPick:c=>e.change({paving:c})})),R.createElement("div",{className:"sel"},"Ponte",R.createElement(Xo,{label:"Ponte",items:qd,index:n.bridge,onPick:c=>e.change({bridge:c})}))),R.createElement("div",{className:"build-sliders"},r("width","Larghezza",.85,3.55,.05," m"),r("rise","Arco",0,100,1,"%")),R.createElement("div",{className:"path-edits"},R.createElement("button",{className:"switch-rail","aria-pressed":!!n.rail,onClick:()=>e.change({rail:n.rail?0:1})},R.createElement("i",null),"Parapetto"),t&&R.createElement(R.Fragment,null,R.createElement("button",{title:"Nuovo sentiero","aria-label":"Nuovo sentiero",onClick:()=>e.clear()},R.createElement(i1,{size:16})),R.createElement("button",{title:"Togli sentiero","aria-label":"Togli sentiero",onClick:()=>e.remove()},R.createElement(Ml,{size:15})))),R.createElement("small",{className:"garden-hint"},t?"Stai modificando il tratto selezionato. Trascina altrove per crearne un altro.":"Trascina sulla terra e sull’acqua. Tocca un tratto per modificarlo."))}const{cos:jt,sin:gt,atan2:h1,abs:Jt,min:Po,max:lt,sqrt:Ds,floor:fn,hypot:Qa,PI:Ni}=Math,sa=2*Ni,ao=(e,t,a)=>Po(a,lt(e,t)),Ja=(e,t,a)=>{const s=ao(0,(a-e)/(t-e),1);return s*s*(3-2*s)},bc=e=>h1(gt(e),jt(e)),ji=161,yc=["Carpe koi","Trote fario","Chirurghi blu","Sgombri"],Ii=e=>e.fish===2&&e.type===3?0:[2,2,3,1,1][e.type];function fu(e){return["Nessuno",yc[Ii({type:e})],...e===3?[yc[0]]:[]]}const wc=[.708,.369,.27,.374],m1=32,kc=[.204,.154,.28,.144],Jr=e=>ao(.65,(e.fishSize??100)*.01,1.35);function zc(e){let t=e+2654435769>>>0;return()=>(t^=t<<13,t^=t>>>17,t^=t<<5,(t>>>0)/4294967296)}function du(e,t,a,s,o){if(!e){o[0]=o[1]=0;return}const n=(t+32)*2.5,r=(a+32)*2.5,c=fn(n),l=fn(r),i=4*(l*ji+c),u=n-c,d=r-l;for(let h=0;h<2;h++){const f=i+h,m=f+4*ji;o[h]=s*((e[f]*(1-u)+e[f+4]*u)*(1-d)+(e[m]*(1-u)+e[m+4]*u)*d)}}function uu(e,t=()=>!1){let a=null,s=0,o=[],n,r=null,c="",l=0,i=0;const u=[0,0],d=(x,z,k=0)=>{if(lt(Jt(x),Jt(z))>31.8-k||t(x,z,k))return 64;let D=e(x,z);if(r){const P=(32+x)*2.5+.5,L=(32+z)*2.5+.5,F=fn(P-k*2.5),b=fn(P+k*2.5),w=fn(L-k*2.5),C=fn(L+k*2.5);for(let A=w;A<=C;A++)for(let T=F;T<=b;T++)D=lt(D,r[A*ji+T])}return D};function h(x,z,k,D){const P=jt(k)*D,L=gt(k)*D;if(lt(Jt(x),Jt(z))>31.78-.72*D)return 64;let F=-60;const b=.2*D;for(const w of[-.61,-.3,0,.2,.39]){const C=x+P*w,A=z+L*w;F=lt(F,d(C,A,b),e(C-L*.2,A+P*.2),e(C+L*.2,A-P*.2))}return F}const f=x=>x.type===4?.065:[0,.064,.136,.37,.635][x.tide??1]*[.63,.43,1,.34,.2][x.type]*ao(.5,(x.waveHeight??100)/100,1.7);function m(x){const z=kc[s]*x.length+.045;x.upper=l-z-Po(.81,f(n)),x.skin=z+.032}function p(x){if(x.school&&g(x.school[0],x.school[1],x))return x.school.slice(0,2);let z=1/0,k=null;for(let D=0;D<740;D++){const P=1.16*Ds(D),L=P*gt(D*2.39996),F=P*jt(D*2.39996)-3;if(P*.68>z)break;if(!g(L,F,x))continue;let b=0;for(let C=0;C<8;C++){const A=C*Ni*.25;d(L+jt(A)*1.48,F+gt(A)*1.48,.2)>l-.76&&b++}let w=P*.68+1.53*b+Po(4,Jt(l-d(L,F)-1.5))*.66;w<z&&(z=w,k=[L,F])}return k}function g(x,z,k){const D=Ii(k),P=wc[D]*Jr(k);return Number.isFinite(x+z)&&lt(Jt(x),Jt(z))<=31.5-.76*P&&lt(d(x,z,.58*P),e(x+P*.6,z),e(x-P*.6,z),e(x,z+P*.6),e(x,z-P*.6))<k.level-.205-2*kc[D]*P-f(k)}function y(x,z=!1){if(!a)return!1;const k=x.id*1938931+n.seed*161+x.attempt*299877,D=zc(k);for(let P=0;P<98;P++){const L=(.72+Po(4.6,.184*o.length)+.044*P)*Ds(D()),F=sa*D(),b=a[0]+L*jt(F),w=a[1]+L*gt(F);let C=sa*D();s===3&&(C=.67+.35*C),s===1&&n.type===4&&(C=-(.22+.35*D())*Ni);const A=h(b,w,C,x.length);if(!(A+x.skin+.08>=x.upper)&&!o.some(T=>T!==x&&(T.x-b)**2+(T.z-w)**2<(.51*(T.length+x.length)+.12)**2))return x.x=b,x.z=w,x.dir=C,x.y=lt(A+x.skin,x.upper-.035-x.sub*.43),x.floor=A,x.rate=0,x.pitch=0,x.turn=0,x.stationX=b,x.stationZ=w,x.flowX=x.flowZ=x.vx=x.vz=0,x.fade=z?0:1,x.invalid=!1,!0}return!1}function S(x,z){n=x;const k=Ii(x),D=[x.seed,x.type,k,x.school?.[0],x.school?.[1]].join("/"),P=c!==D;P&&(c=D,o=[],a=null,s=k,i=0),l=x.level,r=z;const L=ao(0,x.fish?Math.round(x.fishCount??12):0,m1);if(!L){o=[],a=null;return}if((P||!a||!g(a[0],a[1],x))&&(a=p(x)),!a){o=[];return}for(let F=o.length-1;F>=0;F--){const b=o[F];if(b.id>=L){o.splice(F,1);continue}if(b.length=b.base*Jr(x),m(b),b.floor=h(b.x,b.z,b.dir,b.length),b.floor+b.skin>=b.upper&&(b.attempt++,!y(b,!0))){o.splice(F,1);continue}b.y=ao(b.floor+b.skin,b.y,b.upper)}if(!(o.length>=L)){for(let F=0;F<L;F++){if(o.some(A=>A.id===F))continue;const b=zc(84112+n.seed*7151+10937*(F+1)),w=wc[s]*(.76+.49*b()),C={id:F,base:w,length:w*Jr(x),phase:b()*sa,seed:b(),sub:b(),stroke:b()*.66,speed:w*(.21+.4*b()),fins:b()*sa,push:b(),attempt:0,turn:0,rate:0};m(C),y(C)&&o.push(C)}o.sort((F,b)=>F.id-b.id)}}function v(x,z,k=null,D=null){n=z;let P=Po(6,Math.ceil(x*45));if(!(!P||!o.length))for(let L=0;L<P;L++)M(x/P,k,D)}function M(x,z,k){i+=x;const D=(n.activity??66)*.01,P=n.type===4,L=s===1,F=s===3||s===2,b=(.45+.84*D)*(n.season===4&&!F?.48:1);for(const w of o){const C=w.x,A=w.z,T=w.length,E=jt(w.dir),_=gt(w.dir),q=w.seed*121.51,$=i*(.82+.31*w.seed),U=a[0]-C,O=a[1]-A,Q=F?5.7:4.1,se=Qa(U,O),oe=Ja(Q*.36,Q*1.25,se);let te=.61*E+U*oe,re=.61*_+O*oe;const ue=.54*gt(q+$*.53)+.265*gt(2.6*q+$*1.36);te-=_*ue,re+=E*ue,F&&(te+=.62*jt(.327*i+9.3)+.36*jt(i*.68),re+=.62*gt(.327*i+9.3)+.36*gt(i*.68));let W=0,G=0,X=0,J=0,Y=0;for(const le of o){if(w===le)continue;const ze=C-le.x,fe=A-le.z,_e=ze*ze+fe*fe;if(_e>8)continue;const j=Ds(lt(_e,1e-8)),Te=lt(0,1-j*.37),Ve=.5*(T+le.length),ta=(2.65*(1-Ja(.53*Ve,1.12*Ve+.34,j))+.8*lt(0,Ve-j))*(1-Ja(Ve*.25,Ve*.68,Jt(w.y-le.y)));te+=ze*ta/j,re+=fe*ta/j,F&&(W+=Te*jt(le.dir),G+=Te*gt(le.dir),X-=ze*Te,J-=fe*Te,Y+=Te)}F&&Y>0&&(te+=(W*1.24+.38*X)/Y,re+=(G*1.24+.38*J)/Y);let H=0;if(k){const le=C-k.x,ze=A-k.y,fe=ao(-3,le*k.z+ze*k.w,3),_e=le-fe*k.z,j=ze-fe*k.w,Te=Qa(_e,j);H=1-Ja(.92,3.8,Te),te+=_e*H*2.84,re+=j*H*2.84}let ve=0;const ae=w.upper-w.skin,pe=lt(.74,T*1.42)+Po(.63,w.speed*.5);for(let le=-2;le<=2;le++){const ze=w.dir+.67*le,fe=jt(ze),_e=gt(ze),j=C+fe*pe,Te=A+_e*pe,Ve=Ja(ae-.39,ae+.02,lt(d(j,Te,T*.26),d((C+j)*.5,(A+Te)*.5,T*.18)));if(!Ve)continue;const Ne=le===0?2.45:1.75;te-=Ne*Ve*fe,re-=Ne*Ve*_e,ve=lt(ve,Ve*(le===0?1:.55))}du(z,C,A,P?n.current:0,u);const ie=Qa(u[0],u[1]);let be=0;if(P){const le=.51+.07*gt(q+i*.45),ze=(1-.86*ve)*(1-.66*H)*Ja(.08,.38,ie),fe=lt(.03,Qa(te,re)),_e=ao(-.26,.33*(w.stationX-C)+.105*gt(.5*$+q),.26),j=ao(-.26,.33*(w.stationZ-A)+.105*jt(.4*$+q),.26),Te=Po(1,(1.6*T+.19)/lt(.001,ie*le)),Ve=u[0]*le*Te,Ne=u[1]*le*Te;w.flowX=Ve,w.flowZ=Ne,te=te/fe*(1-ze)+ze*(_e-Ve)*3,re=re/fe*(1-ze)+ze*(j-Ne)*3,be=Qa(Ve-_e,Ne-j)*ze}const Me=bc(h1(re,te)-w.dir),qe=(L?2.77:2.08)*(.82+.21*b+.32*H);w.rate+=(ao(-qe,Me*1.89,qe)-w.rate)*(1-Math.exp(-7*x));const xe=bc(w.dir+x*w.rate),et=(1.03+.74*b+.45*H+.31*w.sub)*(F?1.18:1);if((w.stroke-=x)<=0){const le=gt(q+$*1.82)>.15?1:.5;w.stroke=le/et+.41+(.66+.26*jt($+.6*q))*(1.55-b),w.push=le/et}const Z=(w.push-=x)>0?1:0,Ae=Po(1,.08+.9*Z+.62*H+Jt(w.rate)*.25+be*.96+(F?.34:0));w.bend=(w.bend??Ae)+(Ae-(w.bend??Ae))*(1-Math.exp(-x*9)),w.phase=(w.phase+sa*et*x*(.48+.55*w.bend))%sa,w.fins=(w.fins+sa*(1.34+.42*Ae)*x)%sa;const Ge=T*((F?.78:.22)+.09*w.sub+.67*Z+H*1.41)*b;let Dt=be>0?be+Ge*.09:Ge;Dt*=1-.62*ve,w.speed+=(Dt-w.speed)*(1-Math.exp(-x*(Z?4.6:1.47)));let Ke=jt(xe)*w.speed+w.flowX,po=gt(xe)*w.speed+w.flowZ;P&&ve>0&&(Ke-=w.flowX*ve,po-=w.flowZ*ve);let V=C+Ke*x,ee=A+po*x;for(const le of o){if(le===w)continue;const ze=(T+le.length)*.265;if(Jt(le.x-V)>ze||Jt(le.z-ee)>ze||Jt(le.y-w.y)>.86*ze)continue;const fe=V-le.x,_e=ee-le.z,j=Qa(fe,_e)||1e-5,Te=Ds(lt(0,ze*ze-1.36*(le.y-w.y)**2));if(j<Te){const Ve=Po(Te-j,1.04*x);V+=fe*Ve/j,ee+=_e*Ve/j}}let we=h(V,ee,xe,T);we+w.skin>w.upper?(V=C,ee=A,we=h(C,A,xe,T),we+w.skin>w.upper?(w.rate=-Math.sign(w.rate||1)*1.5,we=w.floor):w.dir=xe,w.speed*=.68):w.dir=xe,w.vx=(V-C)/x,w.vz=(ee-A)/x,w.x=V,w.z=ee,w.floor=we;const rt=(n.season===4?.36:0)+.16*w.sub+.1+.17*gt(.43*$+q)+.055*jt($+q*2)+(F?.13:0)+.56*H,Ee=lt(we+w.skin,w.upper-lt(.017,rt)),me=w.y;w.y=ao(we+w.skin,w.y+(Ee-w.y)*(1-Math.exp(-x*1.35)),w.upper),w.pitch+=(ao(-.28,(w.y-me)/(x*lt(.42,w.speed)),.29)-w.pitch)*(1-Math.exp(-x*3.4)),w.turn+=(ao(-1,w.rate*.48,1)-w.turn)*(1-Math.exp(-x*5.2)),w.fade=Po(1,w.fade+2*x)}}return{populate:S,advance:v,clear:g,floorUnder:h,get fish(){return o},get kind(){return s},get anchor(){return a}}}const pu=["Borgo","Kyoto","Villa","Faro"];function g1(e){return e===3?R.createElement("svg",{className:"specimen house-sample beacon-sample",viewBox:"0 0 40 40","aria-hidden":"true"},R.createElement("path",{fill:"#8d8073",d:"m6 33 12-4 16 4v3l-12 3-16-3Z"}),R.createElement("path",{fill:"#d0c3ac",d:"m6 33 12-4 16 4-12 3Z"}),R.createElement("path",{fill:"#f3ead4",stroke:"#ae9f83",strokeWidth:".6",d:"M15 14h10l3 19q-7 3-16 0Z"}),R.createElement("path",{fill:"#b9aa90",d:"M12 32q8 2 16 0v1q-8 3-16 0Z"}),R.createElement("path",{fill:"#493d37",opacity:".24",d:"M21 14h4l3 19-6 1Z"}),R.createElement("path",{fill:"#353c3a",d:"M17 34v-4a2 2 0 0 1 4 0v4ZM19 25v-3h2v3Zm-7-12h16l-2 3H14Z"}),R.createElement("path",{fill:"#ffca59",stroke:"#42413b",d:"M16 7h8v6h-8Z"}),R.createElement("path",{fill:"#fff9cd",d:"M17 8h3v4h-3Z"}),R.createElement("path",{fill:"#40413e",d:"M14 7q6-7 12 0Z"}),R.createElement("path",{fill:"none",stroke:"#41413d",d:"M20 1v3m1 3v6m-9 0v-3h4m8 0h4v3"})):R.createElement("span",{className:"specimen house-sample","aria-hidden":"true",style:{backgroundPosition:e*50+"% 50%"}})}function hu({builder:e,picked:t,template:a,panel:s,select:o}){const n=t||a,r=(c,l,i,u,d=!1,h=!1)=>R.createElement("button",{"aria-pressed":d||void 0,"aria-label":i,title:i,onClick:u,disabled:h},R.createElement(c,{size:18}),R.createElement("span",{className:"plant-title"},l));return R.createElement("div",{role:"group","aria-label":"Case",className:"rack"},I0.map((c,l)=>R.createElement("button",{key:l,title:c,"aria-label":c,"aria-pressed":n.style===l,onClick:()=>{const[i,u]=wd[l];e.change(t?{style:l}:{style:l,w:i,d:u})}},g1(l),R.createElement("span",{className:"plant-title"},pu[l]))),R.createElement("em",null),r(D0,"Gira","Gira di 90 gradi",()=>e.change({angle:(n.angle+90)%360})),r(zl,"Regola","Regola casa",c=>o(8,c.currentTarget,!0),s===4),r(i1,"Nuova","Nuova casa",()=>e.clear(),!1,!t),r(Ml,"Togli","Togli casa",()=>e.remove(),!1,!t))}function mu({builder:e,picked:t,template:a,start:s,end:o,vary:n}){const r=t||a;function c(l,i,u,d,h,f=1){return R.createElement("label",null,i,R.createElement("b",null,String(r[l]).replace(".",","),h),R.createElement("input",{type:"range",min:u,max:d,step:f,value:r[l],"aria-label":i,onPointerDown:s,onLostPointerCapture:o,onPointerUp:o,onPointerCancel:o,onChange:m=>e.change({[l]:Number(m.target.value)})}))}return R.createElement(R.Fragment,null,R.createElement("div",{className:"selected-plant"},g1(r.style),I0[r.style],R.createElement("button",{className:"varied",title:"Cambia variante","aria-label":"Cambia variante",onClick:()=>e.change({variant:r.variant%99+1})},R.createElement(Jd,{size:16}),"Varia")),R.createElement("div",{className:"sel"},"Finitura",R.createElement(Xo,{label:"Finitura",items:$0,index:r.finish,onPick:l=>e.change({finish:l})})),(r.style===1||r.style===2)&&R.createElement("div",{className:"sel"},"Piano terra",R.createElement(Xo,{label:"Piano terra",items:xl,index:r.shop??0,onPick:l=>e.change({shop:l})})),r.shop>0&&R.createElement("div",{className:"sel"},"Altra vetrina",R.createElement(Xo,{label:"Altra vetrina",items:["Nessuna","A sinistra","A destra"],index:r.corner===-1?1:r.corner===1?2:0,onPick:l=>e.change({corner:[0,-1,1][l]})})),R.createElement("div",{className:"build-sliders"},c("w","Larghezza",4,14," m",.5),c("d","Profondità",4,14," m",.5),c("floors","Piani",1,4,""),c("angle","Orientamento",0,359,"°")),n,R.createElement("small",{className:"garden-hint"},r.style===3?"Il lato più corto della base regola il diametro della torre. Aumenta i piani per alzare la lanterna.":t?"Trascina la casa per spostarla. La maniglia in alto regola i piani, quella in basso l’orientamento.":"Tocca per costruire o trascina da un angolo. Sull’acqua nascerà una palafitta."))}function gu({builder:e,select:t}){const a=ge.useRef();ge.useLayoutEffect(()=>(e.attach(a.current,t),()=>e.attach(null,null)),[e,t]);function s(o,n,r){return R.createElement("button",{"aria-label":n,title:n,className:o==="floors"?"lot-height":"lot-angle",onPointerDown:c=>{c.button===0&&e.start(c,o)},onPointerMove:c=>{e.active&&e.move(c)},onPointerCancel:c=>e.end(c,!0),onLostPointerCapture:c=>e.end(c,!0),onPointerUp:c=>e.end(c),onClick:c=>{c.detail||e.step(o)}},R.createElement(r,{size:16}))}return R.createElement("div",{className:"lot-ui",ref:a,hidden:!0},R.createElement("svg",{"aria-hidden":"true",width:"100%",height:"100%"},R.createElement("path",{className:"lot-fill"}),R.createElement("path",{className:"lot-frame"})),R.createElement("span",{className:"lot-readout",role:"status"}),s("floors","Regola i piani",Kd),s("angle","Orienta l’ingresso",D0))}const{cos:v1,sin:gr,abs:La,min:nr,max:$i,sqrt:Qn,exp:vu}=Math;function Je(e,t,a){let s=Math.imul(e,1452414493)^Math.imul(t,1327217884)^Math.imul(a,1663821227);return s=Math.imul(s^s>>>16,2146121005),s=Math.imul(s^s>>>15,2221713035),(s^s>>>16)>>>0}const qs=(e,t,a)=>Je(e,t,a)/2147483648-1;function Ta(e,t,a){const s=Math.floor(e),o=Math.floor(t);let n=e-s,r=t-o;return n=n*n*(3-2*n),r=r*r*(3-2*r),(1-r)*(qs(s,o,a)*(1-n)+qs(s+1,o,a)*n)+r*(qs(s,o+1,a)*(1-n)+qs(s+1,o+1,a)*n)}function qo(e,t,a){const s=$i(0,1-La(e-t)/a);return $i(e,t)+a*.25*s*s}function Mc(e,t,a,s,o,n,r,c){const l=(e+.23*t+1.54*s)/(c?12:15),i=(t-.28*e+.76*o)/(c?14:12),u=.76*s+.52*o+.28*n,d=La(i+.21*gr(r+3*l)+.18*o),f=1-Qn(.67*l*l+d*d*(i>0?.77:1.55))+.074*u+.12*La(v1(4.7*l+u+r)),m=.63-La(.42-i+l*.36+o*.22)*1.59-La(l)*.86+.17*s,p=qo(f,m,.14);return nr(13.45,p*(a*.85+3.1)+.52*o+.21*n)}function Sc(e,t,a,s,o,n,r,c,l){const i=(e+.26*t+.99*n-.74*r)/a,u=(t-.12*e+1.11*n)/s,d=Qn(Qn(i**4+u**4+.44*(i*u)**2)),h=Math.max(0,.56+.5*Math.sin(l+3.1*i-1.42*u)-.63*Math.abs(u+.41*i)),f=d+.075*n+.082*r+.033*c+.12*h,m=.5-.5*v1(3*i-1.83*u+l),p=Math.min(1,Math.max(0,.41+.38*i-.41*u+.29*n)),g=o*(.39*h*h+.27*p*m*f),y=o*(1.07-.25*f*f)-g+.67*n+.31*r+.18*c+.36*gr(i*3.1+l),S=o*.5+(.9-f)*(13+2.9*o)+.7*r+.38*c,v=(.96-f)*(5.3+$i(0,f-1)*3.1)+.23*n+.27*r+.11*c;return qo(-qo(-y,-S,.89),v,.56)}function xu(e,t,a){const s=e.seed*1.35,o=Ta(t*.123,a*.123,e.seed),n=Ta((t-.27*a)*.35,(a+.27*t)*.35,e.seed+41),r=Ta((t*.66+a*.74)*.86,(a*.66-t*.74)*.86,e.seed+193),c=e.relief,l=e.islands>1;switch(e.landform){case 1:{let i=Sc(t+13,a+3,10.65,8.27,c,o,n,r,s);return l&&(i=qo(i,Sc(t-12,a+8,7.63,6.34,c*.72,o,n,r,s+2),.48)),nr(13.7,i)}case 2:{let i=Mc(t+11,a-6,c,o,n,r,s,!1);return l&&(i=qo(i,Mc(t-11,a-3,c*.76,o,n,r,s+.86,!0),1.2)),nr(13.8,i)}case 3:{const i=2.3*o+.62*n+.19*r,u=(a-14+nr(21,(t-.19*a)**2*.052)+i)*.48,d=6.9-Qn((t+15+.12*a+1.8*o)**2+(a+2)**2*.27)+.86*n,h=8.1-Qn((t-15-.1*a+.93*o)**2+(a+6)**2*.48)+.62*n,f=qo(qo(u,d*.73,2.4),l?h*.55:-26,1.9),m=(.51+.36*Math.tanh((a-12)/9))*c+.36*o+.22*n+.085*r;return-qo(-f,-m,1.7)}case 4:{const i=t+4*gr(a*.16),u=10.4-5.8*vu(-(((a+8)/8)**2)),d=(La(i)-u+.91*o+.55*n+.19*r)*.67,h=c*(.4+.12*gr(a*.3+s)+.22*o+.1*n)+.16*r,f=c*(.67+.27*o+.077*n)-(32-La(t))*.32;return-qo(-d,-qo(h,f,1),2)}}return-e.depth}const{min:hn,max:Ra,abs:mn,atan2:bu,PI:yu,floor:Fs}=Math,ei=(e,t,a,s)=>e*s-t*a,eo=.003;function x1(e){const t=[],a=new Map,s=new Map;function o(c,l,i,u){const d=Math.round(i*100),h=Math.round(u*100);let f;for(let p=d-1;p<=d+1&&!f;p++)for(let g=h-1;g<=h+1&&!f;g++)f=s.get(p*1e4+g)?.find(y=>Math.hypot(y.x-i,y.z-u)<=eo);if(!f){f={x:i,z:u,arms:[]};const p=d*1e4+h;s.has(p)||s.set(p,[]),s.get(p).push(f),t.push(f)}const m=Ra(0,hn(c.length,l));f.arms.some(p=>p.id===c.id&&mn(p.at-m)<=eo)||(f.arms.push({id:c.id,at:m,width:c.width}),c.cuts.push({at:m,node:f}))}function n(c,l){const i=ei(c.u,c.v,l.u,l.v),u=l.x-c.x,d=l.z-c.z;if(mn(i)<1e-6)return;const h=ei(u,d,l.u,l.v)/i;if(h<-eo||h>c.len+eo)return;const f=ei(u,d,c.u,c.v)/i;if(f<-eo||f>l.len+eo)return;const m=c.x+c.u*h,p=c.z+c.v*h;o(c.road,c.at+h,m,p),o(l.road,l.at+f,m,p)}const r=new Map;for(const c of e){const l=os(c);if(l.length<2)continue;const i=wl(l),u={id:c.id,width:c.width,length:i.at(-1),cuts:[],points:l,stations:i};r.set(u.id,u),o(u,0,...l[0]),o(u,u.length,...l.at(-1));for(let d=1;d<l.length;d++){const[h,f]=l[d-1],[m,p]=l[d],g=i[d]-i[d-1];if(g<1e-6)continue;const y={road:u,x:h,z:f,u:(m-h)/g,v:(p-f)/g,at:i[d-1],len:g,i:d},S=new Set;for(let v=Fs((hn(h,m)-eo)/4);v<=Fs((Ra(h,m)+eo)/4);v++)for(let M=Fs((hn(f,p)-eo)/4);M<=Fs((Ra(f,p)+eo)/4);M++){const x=v*32+M;a.has(x)||a.set(x,[]);const z=a.get(x);for(const k of z)S.has(k)||k.road===u&&d-k.i<2||(S.add(k),n(y,k));z.push(y)}}}for(const c of t)c.degree=c.arms.reduce((l,i)=>l+1+ +(i.at>eo&&i.at<r.get(i.id).length-eo),0);for(const c of r.values())c.cuts.sort((l,i)=>l.at-i.at);return{roads:r,nodes:t}}function ti(e,t){const{points:a,stations:s}=e,o=hn(e.length,Ra(0,t));let n=1;for(;n<a.length-1&&o>s[n];)n++;const[r,c]=a[n-1],[l,i]=a[n],u=(o-s[n-1])/Ra(1e-9,s[n]-s[n-1]);return[r+(l-r)*u,c+(i-c)*u]}function b1(e,t,a=Li(e)){const s=kt(e,a);for(const o of t.roads.values()){const n=o.width/2;let[r,c]=s.local(...o.points[0]);for(let l=1;l<o.points.length;l++){const[i,u]=s.local(...o.points[l]),d=mn((i-r)*c-(u-c)*r);if(hn(r,i)<s.a+n&&Ra(r,i)>-s.a-n&&hn(c,u)<s.b+n&&Ra(c,u)>-s.b-n&&d<=(s.a+n)*mn(u-c)+(s.b+n)*mn(i-r))return!0;r=i,c=u}}return!1}function wu(e,t,a){const s=x1(e),o=[];for(const[n,r,c,l,i,u,d,h=0,f=1.13]of a){const m=s.roads.get(n);if(!m||mn(r)!==1||c<0||c>m.length)throw Error("Fronte fuori strada · "+n+" / "+c);const[p,g]=ti(m,c),[y,S]=ti(m,c-l*.46),[v,M]=ti(m,c+l*.46),x=1+Je(Math.round(p*100),Math.round(g*100),t)%99,z=bu((M-S)*r,(y-v)*r)*180/yu,k=It({id:o.length+1,angle:z,w:l,d:i,floors:u,style:d,variant:x,finish:h}),{s:D,c:P}=kt(k),L=m.width/2+f+k.d/2,F=It(k,p-D*L,g-P*L),b=bl(F,o)||(b1(F,s)?"strada":"");if(b)throw Error("Lotto "+F.id+" · "+n+" / "+c+" · "+b);o.push(F)}return o}function sr(e,t,a){const s=e.slice();for(let o=s.length-1;o>0;o--){const n=Je(t,o,a)%(o+1);[s[o],s[n]]=[s[n],s[o]]}return s}function y1(e,t=[]){const a=e.map((n,r)=>n.shop===8?r:-1).filter(n=>n>=0);if(a.length<2)return e;const s=a.length===2?[0,2]:[0,2,1],o=new Set(a);for(const[n,r]of s.entries()){let c=[...o].find(l=>e[l].variant%3===r);if(c===void 0){const l=[...o].filter(d=>{const h=e[d].variant%3;return!s.includes(h,n+1)||[...o].some(f=>f!==d&&e[f].variant%3===h)});c=l.find(d=>e[d].corner)??l[0];const i=e[c];let u=i.variant;do u=u%99+1;while(u%3!==r||u===t[c]?.variant);e[c]={...i,variant:u}}o.delete(c)}return e}function ku(e=900){const o=[];function n(i,u,d){o.push({...Pr,id:o.length+1,paving:3,width:i,points:[u,d]})}n(1.34,[-21.54,-1.7],[0,-1.7]),n(1.34,[0,1.7],[21.54,1.7]),n(1.34,[0,-19.45],[0,19.45]);for(const i of[-1,1])n(3.55,[-21.54,i*19.45],[21.54,i*19.45]),n(3.55,[i*21.54,-19.45],[i*21.54,19.45]);const r=x1(o),c=[],l=[[5,1,3,7,6,2],[4,5,1,8,2,7],[2,8,3,6,4,1],[3,4,5,7,8,6]];for(const i of[-1,1])for(const u of[-1,1]){const d=(i>0?2:0)+(u>0?1:0),h=sr(l[d],d+71,e),m=sr(i===u?[5.5,6]:[7,7.5],d+5,e);for(const p of[0,1]){const g=p?u:-u,y=d*2+p,S=sr(Je(y,0,e)%2?[5,4,4.5]:[4,5.5,4],y+19,e);let v=1.715;for(let M=0;M<3;M++){const x=S[M],z=m[p],k=[(v+x/2)*i,(p?u*16.6:i*1.7+u*1.715)-g*z/2],D=Je(y,-1-M,e),P=h[M+3*p],L=([5,1].includes(P)?D%5!==0:P===3&&D%2===0)?1:2,F=g*i*(M-1),b=L===1?1+D%3:2+D%(p?2:3),w=It({angle:g<0?180:0,w:x,d:z,style:L,variant:1+Je(y,M+10,e)%99,finish:(D>>>11)%5,shop:P,corner:F,floors:b},...k,c.length+1),C=bl(w,c)||(b1(w,r)?"strada":"");if(C)throw Error("Lotto "+w.id+" · "+C);c.push(w),v+=x+1.73}}}return{paths:o,houses:y1(c)}}function zu(e=900){const{houses:t,paths:a}=ku(e),s=[];for(let o=-21;o<=21;o+=7)for(let n=-19.5;n<=19.5;n+=6.5)s.push([o,n,6.45,0,4,1,.21,1.02],[o,n,7,0,6,.86,.48,0,2]);return{seed:e,paths:a,houses:t,marks:s,type:3,bed:3,depth:3,landform:3,islands:0,bankRelief:0,reef:0,wind:2,tide:0,treeKind:3,season:1,hour:22.25,weather:2,rainfall:78,shutter:1,litRooms:100,lanterns:98,direct:74,cloud:84,sunTurn:-62,tilt:0,macro:0,theme:9,shade:71,amber:19,contact:96,boatMode:0,turf:0,growth:0,density:0,treeSize:62,rockiness:0,reeds:0,lilies:0,fish:0}}function Mu(e,t){const a=e.filter(n=>n.shop);if(!a.length)return e;const s=a.reduce((n,r)=>Je(r.id,r.shop*101+r.variant,n),t),o=sr([1,2,3,4,5,6,7,8],49,s);return y1(e.map(n=>{if(!n.shop)return n;const r=o[(1+o.indexOf(n.shop))%o.length],c=Je(n.id,r,s),l=[1,3,5].includes(r)?c%4===0?2:1:c%9===1?1:2;return It({...n,shop:r,style:l,variant:1+(n.variant+c%98)%99,finish:(c>>>9)%5})}),e)}const ft={wood:1,metal:7,lamp:9,slate:11,moss:13,cutStone:43,terracotta:44,petal:45,pinna:46,ceramicTrim:60};function w1(e,t,a,s,o,n,r,c=12,l=!1){const i=[],u=e.random();for(let m=0;m<c;m++){const p=2*Math.PI*m/c;i.push([Math.cos(p),-Math.sin(p)])}function d([m,p]){return i.map(([g,y])=>[t+g*p,a+m,s+y*p])}let h=d(o[0]);const f=h;for(let m=1;m<o.length;m++){const[p,g,y=r,S=n]=o[m],v=S===ft.ceramicTrim,[M,x]=o[m-1],z=p-M,k=g-x,D=Math.hypot(z,k),P=i.map(([F,b])=>[F*z/D,-k/D,b*z/D]),L=d(o[m]);for(let F=0;F<c;F++){const b=(F+1)%c;e.face(h[F],h[b],L[b],L[F],S,y,{id:u,u:F/c,v:v?1:M,width:1/c,height:v?-1:D,normals:[P[F],P[b],P[b],P[F]]})}h=L}if(!l)for(let m=2;m<c;m++)e.face(f[0],f[m],f[m-1],null,n,r,{id:u}),e.face(h[0],h[m-1],h[m],null,n,o.at(-1)[2]??r,{id:u})}const{cos:so,sin:yt,PI:ha,pow:Pc}=Math,Un=ft.terracotta,rr=ha*(3-Math.sqrt(5));function Vi(e,t,a,s,o,n,r=.005){const c=e.random(),l=(p,g,y)=>{const S=t.map((v,M)=>v+(a[M]-v)*p+(M===1?y:0));return[S,...[s,o].map(v=>v.map((M,x)=>S[x]+(M-(t[x]+a[x])*.5)*g))]},[i,u,d]=l(.362,1,r),[h,f,m]=l(.689,.735,r*.89);for(const[p,g,y,S,v]of[[t,i,u,null,.85],[t,d,i,null,.684],[i,h,f,u,1.08],[i,d,m,h,.91],[h,a,f,null,1.185],[h,m,a,null,1.04]])e.face(p,g,y,S,ft.pinna,n,{shade:v,id:c}),S?e.face(g,p,S,y,ft.pinna,n,{shade:v*.779,id:c}):e.face(p,y,g,null,ft.pinna,n,{shade:v*.779,id:c})}function k1(e,t,a,s,o,n){const r=[6570545,9789766,7686198,4733489,11764570,7757904,5857344],c=[6058022,6716463,7831092],l=(i,u)=>{if(!n)return[i*s,u*o];const d=Math.sqrt(Math.abs(i)),h=u*ha;return[d*s*so(h),d*s*yt(h)]};e.isolated(0,()=>{for(let i=0;i<88;i++){const[u,d]=l(2*e.random()-1,2*e.random()-1),h=!n&&(Math.hypot(u-.098,d+.016)<.073||Math.hypot(u+.118,d-.071)<.047),f=t*(.009+.016*e.random())*(h?1.664:1),m=h?c[i%3]:r[i%7],p=a*t,g=[u*t,p+f*.477,d*t],y=Array.from({length:5},(S,v)=>{const M=v*ha*.4+i;return[u*t+so(M)*f*.823,p-.003,d*t+yt(M)*f*.66]});for(let S=0;S<5;S++)e.face(g,y[(S+1)%5],y[S],null,ft.moss,m,{id:S*.164})}})}function Su(e,t=1){const a=e.random()>.34?12480835:10049847,s=.211*t;w1(e,0,0,0,[[-.024,.113],[.021,.116],[.032,.137],[.057,.162],[.086,.182],[.133,.198],[.167,.203],[.199,.204],[.214,.214],[.234,.213],[.234,.185,12227937],[.211,.175,5388063],[.209,.156,4601377]].map(([n,r,c])=>[n*t,r*t,c]),Un,a,26),k1(e,t,.209,.154,.154,!0);const o=e.random()*2*ha;for(let n=0;n<9;n++){const r=o+n*rr,c=so(r),l=yt(r),i=t*(.37-n*.026+.046*e.random()),u=t*(.266+.035*n+.071*e.random()),d=t*(.334-.036*n),h=g=>{const y=.033*t+i*Pc(g,1.39);return[c*y,s-.019*t+u*g+d*g*(1.9-2.05*g),l*y]},f=9+n%3;let m=h(0);for(let g=1;g<=f;g++){const y=.164+.82*g/f+.021*yt(r*7+g*1.83),S=h(y);e.rod(m,S,t*.0061*(1.12-.69*y),ft.wood,4797227,4,.85),m=S;for(const v of[-1,1]){const M=y-.054-.024*v+.013*yt(4*g+n),x=h(M),z=yt(2.42*g+r+5*v),k=t*(.098+.019*z)*(.435+.676*yt(ha*Pc(M,1.34))),D=h(M+.105+.033*z),P=[3955232,5601315,6981928,3759399,8231232][(g+n)%5];D[0]+=v*l*k+.017*t*c,D[1]-=k*(.32+.14*z),D[2]-=v*c*k-.017*t*l;const L=D[0]-x[0],F=D[2]-x[2],b=.18*k/Math.max(1e-4,Math.hypot(L,F)),w=C=>[x[0]+L*.555+C*F*b+c*k*.132,x[1]+(D[1]-x[1])*.5+k*(.026+.059*C*z),x[2]+F*.555-C*L*b+l*k*.132];Vi(e,x,D,w(-1),w(1),P,.013*t)}}const p=h(1.156);Vi(e,m,p,[m[0]+t*(.026*c+.014*l),m[1],m[2]+t*(.026*l-.014*c)],[m[0]+t*(.026*c-.014*l),m[1],m[2]+t*(.026*l+.014*c)],8427337)}}function Pu(e,t,a,s,o,n,r){const c=so(o),l=yt(o),i=.28+.64*e.random(),u=Math.sqrt(1-i*i),d=(f,m,p)=>[t+n*(l*f-c*i*m+c*u*p),a+n*(u*m+i*p),s+n*(-c*f-l*i*m+l*u*p)],h=i>.35;e.isolated(5,()=>{if(!h){e.rod(d(0,0,-.52),d(0,0,.027),.328*n,ft.petal,r[0],6,1.46),e.rod(d(0,0,.027),d(0,0,.61),.476*n,ft.petal,r[1],6,.175);return}for(let f=0;f<5;f++){const m=f*ha*.4+o,p=(v,M,x)=>d(so(m)*v+yt(m)*M,yt(m)*v-so(m)*M,x),g=e.random(),y=.052*yt(o*24+f),S=Array.from({length:3},(v,M)=>Array.from({length:5},(x,z)=>{const k=z*.5-1,D=Math.sqrt(1-k*k);return M?M===1?p(.526,.414*k,-.044+.102*k*k+.057*k):p(.663+.357*D,.452*k,.127+.234*k*k+y+.094*k):p(.164,.126*k,-.459+.055*k)}));for(let v=0;v<2;v++)for(let M=0;M<4;M++){const x=S[v][M],z=S[v+1][M],k=S[v+1][M+1],D=S[v][M+1],P={id:g,u:M/4,v:v*.5,width:.25,height:.5,shade:.914+.156*g};e.face(x,D,k,z,ft.petal,r[1+f%2],P),e.face(D,x,z,k,ft.petal,r[1+f%2],{...P,shade:.85})}if(f<3){const v=p(.205,0,.313+.18*g);e.rod(d(0,0,-.36),v,.022*n,ft.petal,16768437,4,.79),e.rod(v,p(.223,0,.38+.18*g),.055*n,ft.petal,16773324,4)}}e.rod(d(0,0,-.674),d(0,0,-.334),.268*n,ft.petal,r[0],6)})}function Cc(e,t=1,a=!1){const s=a?5853510:6570810,o=(i,u,d,h,f,m,p,g)=>e.box(i*t,u*t,d*t,h*t,f*t,m*t,p,g);for(const i of[-1,1])o(i*.18,.032,0,.066,.094,.262,Un,3483938),o(i*.25,.162,0,.028,.067,.384,Un,s),o(0,.162,i*.182,.487,.067,.026,Un,s);o(0,.099,0,.491,.094,.345,Un,s),o(0,.157,0,.47,.031,.34,ft.moss,6443826),k1(e,t,.1725,.214,.147,!1),e.isolated(0,()=>{for(let i=0;i<8;i++){const u=rr*i;e.rod([0,.236*t,0],[.125*t*so(u),.161*t,.109*t*yt(u)],.038*t,ft.wood,5389866,6,.25)}});const n=a?[15773586,16772832,16775632]:[14896249,16755397,16748983],r=e.random()>.5?1:-1;let c=[0,.154*t,0];const l=e.random()*ha;for(let i=0;i<6;i++){const u=i/5,d=i*rr+l,h=[r*.045*t*yt(5*u),t*(.346+.373*u),t*.041*so(7*u)],f=i===5?.04:.195-.069*u,m=[h[0]+f*so(d)*t,h[1]+t*.03,h[2]+.78*f*yt(d)*t];e.rod(c,h,(.069-.049*u)*t,ft.wood,5849388,6,.83),e.rod(h,m,(.027-.01*u)*t,ft.wood,7554864,5,.51),c=h;for(let p=0;p<8;p++){const g=p*.25*ha+d,y=t*(.077+.065*e.random()),S=[m[0]+y*so(g),m[1]+t*(.027+.041*e.random()),m[2]+y*yt(g)];e.rod(m,S,.011*t,ft.wood,6443312,4,.55);const v=(M,x,z,k)=>[S[0]+t*(so(k)*M+yt(k)*x),S[1]+z*t,S[2]+t*(yt(k)*M-so(k)*x)];for(let M=0;M<6;M++){const x=M*rr+g,z=v(.069,0,.04*e.random(),x);Vi(e,S,z,v(.038,.019,-.003,x),v(.037,-.014,.003,x),[5534247,6981934,4284432,6653993,8098098][(i+p+M)%5])}e.random()<.54+.33*u&&Pu(e,S[0],S[1]+.034*t,S[2],g,(.038+.023*e.random())*t,n)}}}const{cutStone:bo,wood:Fn,slate:oi,lamp:Cu,metal:Dc}=ft,{sin:Du,cos:qu,PI:z1,max:Fu,min:Lu,round:qc}=Math;function Fc(e,t){const n=(c,l,i,u=10)=>w1(e,0,c*t,0,l.map(([d,h,f])=>[t*d,t*h,f]),bo,i,u),r=(c,l,i,u,d,h,f,m)=>e.box(c*t,l*t,i*t,u*t,d*t,h*t,f,m);n(0,[[-.064,.238],[.07,.241],[.088,.239],[.122,.204],[.145,.147],[.155,.13,7433567],[.188,.126],[.385,.115],[.397,.127,7433567],[.423,.129],[.435,.113],[.598,.112],[.623,.129],[.658,.181],[.667,.2,7433567],[.71,.204],[.724,.193]],11249045,12),r(0,.747,0,.354,.058,.354,bo,11249045),r(0,.901,0,.204,.27,.206,Cu,16766865);for(const c of[-1,1]){r(c*.136,.904,0,.049,.26,.317,bo,11249045);for(const l of[-1,1])r(c*.123,.906,l*.134,.053,.277,.051,bo,11249045);r(0,.902,c*.126,.218,.019,.018,Dc,5719597);for(const l of[-.034,.034])r(l,.904,c*.125,.012,.277,.018,Dc,5719597)}r(0,1.049,0,.379,.059,.379,bo,7433567);for(let c=0;c<4;c++)e.at(0,0,0,c*z1*.5,()=>{const l=(u,d,h,f)=>[u*d*t,(h+f*u*u*u*u)*t,d*t];let i;for(const[u,d,h]of[[.171,1.06,0],[.28,1.072,.043],[.288,1.103,.051],[.209,1.131,.023],[.091,1.186,.003],[.066,1.216,0]]){const f=Array.from({length:7},(m,p)=>l(p/3-1,u,d,h));if(i)for(let m=0;m<6;m++)e.face(i[m],i[m+1],f[m+1],f[m],bo,u>.24?7433567:11249045,{width:1,height:1});i=f}e.rod(l(.967,.067,1.208,0),l(.967,.284,1.11,.043),.033*t,bo,11249045,6,1.25)});n(1.197,[[0,.079],[.042,.082],[.058,.061,7433567],[.089,.078],[.126,.065],[.155,.028],[.185,.011]],11249045)}function ai(e,t,a,s){const o=s%2?3419176:4339505,n=a+.33;for(let l=0;l<2;l++){let i=-t*.5,u=0;for(;i<t*.5-.006;){const d=Lu(t*.5-i,u++===0?l?.45:.246:.438);e.box(i+d*.5,.076+.163*l,0,d-.004,l?.155:.178,.256,bo,l?10654592:8484710),i+=d}}e.box(0,.284,0,t,.055,.213,bo,6905941),e.box(0,.308+.5*a,0,t-.017,a,.087,Fn,2432541);const r=Fu(3,qc(t/.136));for(let l=0;l<r;l++){const i=t*((l+.5)/r-.5);for(const u of[-1,1])e.box(i,.321+.5*a,.053*u,t/r-.006,a+.012,.023,Fn,o,.89+e.random()*.32)}for(const l of[-1,1])e.box(l*(t-.083)/2,.318+.5*a,0,.086,a+.026,.174,Fn,2694682);e.box(0,n-.049,0,t+.011,.074,.166,Fn,o),e.box(0,n-.004,0,t+.053,.049,.314,Fn,5456181);const c=qc(t/.208);for(const l of[-1,1]){const i=[[-t/2-.022,n+.018,l*.192],[t/2+.022,n+.018,l*.192],[t/2+.022,n+.086,0],[-t/2-.022,n+.086,0]];l<0&&i.reverse(),e.face(...i,oi,4211017);for(let u=0;u<=c;u++){const d=t*(u/c-.5);e.rod([d,n+.081,0],[d,n+.02,l*.197],.064,oi,5000792,7)}}e.rod([-t/2-.035,n+.092,0],[t/2+.035,n+.092,0],.081,oi,4802642,8)}function ni(e,t,a,s,o){const r=e.random(),c=Array.from({length:10},(i,u)=>{const d=2*z1*u/10,h=.4+.094*e.random();return[Du(d)*t*h,qu(d)*a*h]}),l=[[-.045,.956],[s-.012,1],[s,.94]].map(([i,u])=>c.map(([d,h])=>[d*u,i,h*u]));for(let i=0;i<10;i++){const u=(i+1)%10;for(let d=0;d<2;d++)e.face(l[d][i],l[d][u],l[d+1][u],l[d+1][i],bo,o,{shade:d?1.12:.755,id:r,width:1,height:1});e.face([0,s,0],l[2][i],l[2][u],null,bo,o,{id:r,width:1,height:1})}}const{abs:Wn,max:Au,min:Ls,hypot:Lc,PI:Eu}=Math;function Jn(e,t,a=!1){if(!t.some(o=>o.paving===4))return[];const s=[];for(const o of e){if(o.shop||o.style!==1&&o.style!==2)continue;const n=kt(a?{...o,angle:o.angle+180}:o),r=n.world(0,n.b),c=mr(t,r,a?3.16:2.025);if(!c||c.way.paving!==4)continue;const[l,i]=n.local(...c.point),u=i-n.b-c.way.width*.5;u<.944||u>(a?3.09:1.91)||Wn(l)>(a?.325:.15)*u||s.push({h:o,f:n,gap:u,point:r,variant:o.variant,rear:a})}return s}function Tu(e){const t=new Set(Jn(e.houses,e.paths).map(({h:a})=>a.id));return e.houses.map(a=>t.has(a.id)?{...a,variant:1+(a.variant-1+37+Math.abs(a.id*13+e.seed)%29)%99}:a)}function Ru(e,t=()=>e.level+1,a){if(!e.paths?.some(l=>l.paving===4))return[];const s=[],o=e.houses??[],n=o.map(l=>kt(l)),r=B0(e.paths),c=[];for(const{h:l,f:i,gap:u,point:d,variant:h,rear:f}of[...Jn(o,e.paths),...Jn(o,e.paths,!0)]){const m=t(...d);if(m<=e.level+.14)continue;const p=(x,z,k,D,P,L,F=.62)=>{const b=Lc(D,P),[w,C]=i.world(z,i.b+k),A=t(w,C);if(Au(Wn(w),Wn(C))+b>31.99||A<=e.level+0+.138||Wn(A-m)>.041)return;const T=(_,q)=>r(_,q,.111)||n.some($=>$.covers(_,q,.015))||Wn(t(_,q)-A)>.035;if(T(w,C))return;for(const _ of[-1,0,1])for(const q of[-1,1]){const[$,U]=i.world(z+_*D,i.b+k+q*P);if(T($,U))return}const E=kt({x:w,z:C,angle:l.angle,w:2*D,d:2*P});if(!c.some(([_,q,$,U])=>Lc(w-_,C-q)<b+$&&(!f||U0(E,U))))return c.push([w,C,b,E]),s.push({h:l,f:i,type:x,x:z,z:k,a:D,b:P,u:w,w:C,y:A,shape:L,occlusion:F,rect:E}),!0},g=h%2?1:-1;if(f){const x=Ls(2.48,u-.394-.046*i.a),z=.613,k=Ls(2.31,i.a-z-.11),D=(P,L)=>{const F=z+k;if(!p("side",P*(z+.5*k),x,k*.5+.057,.215,w=>ai(w,k,L,h)))return;const b=x-.458;b>.41&&p("return",P*(F-.13),x-.216-.5*b,.21,.5*b,w=>w.at(0,0,0,Eu/2,()=>ai(w,b-.074,L*.89,h)))};D(g,.745+.102*(h%4)),h%3===0&&D(-g,.589+.092*(h%4)),h%3!==0&&(h%3===1?p("shrub",-g*(i.a-.667),x-.065,.392,.312,P=>Cc(P,1.392,h%7===0),.794):p("lantern",-g*(i.a-.779),x-.055,.339,.329,P=>Fc(P,1.076),.814)),p("landing",0,x,.49,.221,P=>ni(P,1.05,.47,.057,9736066));for(let P=1;x-.471*P>.265;P++){const L=x-.471*P;p("second",.061*g*(P%2?1:-1),L,.418,.191,F=>ni(F,.85,.39,.042+P*.004,P%2?9208179:11116684))}continue}const y=l.style===1?Ls(u-.319,.757):(u+.164)*.47;p("step",0,y,.75,.206,x=>{for(const z of[-1,1])x.at(z*.362,0,z*.018*g,.045*g,()=>ni(x,.702,.379,.048+z*.004,z>0?9998722:11116690))},.54);const S=Ls(1.92,i.a-.949);i.a>=2.44&&(l.style===1||h%3===0)&&p("wall",g*(i.a-S*.5-.01),u-.348,S/2+.065,.221,x=>ai(x,S,.55+.114*(h%4),h)),(h%3===0||h%7===1)&&p("toro",-g*(i.a-.548),u*.5,.31,.309,x=>Fc(x,.82+.045*(h%4)));const v=x=>p("fern",x,.451,.223,.227,z=>Su(z,.86+h%4*.06),.76),M=x=>p("azalea",x,u*.51,.295,.213,z=>Cc(z,1.035+h%5*.084,h%5===1),.83);h%3===1&&v(-g*(i.a-.354)),M(g*(i.a-.439)),h%3!==1&&M(-g*(i.a-.459)),h%4!==2&&v(-g*(i.a-.328)),i.a>=2.6&&h%2===0&&v(-g*1.23)}return s}const M1=1,_u=520;function Nu({x:e,y:t,z:a},s){const o=Math.max(0,Math.abs(e)-32,Math.abs(a)-32),n=Math.max(o,t-s);return Math.min(M1,Math.max(.125,.5*n))}function Ac(e,{near:t,far:a}){return e.set(t,a,a-t,t*a)}const lo=Math.hypot(64,100.3,144),Yo=lo/22,pt=lo/10,Bn=10,Ui=24,si=Math.PI/180;function Zo(e,t,a=100){const s=Math.max(38.8,50/e)/lo;if(!a||t>=pt)return s;const o=Math.max(Yo,t),n=(pt-o)/(pt-Yo);return s-Ui/(2*Bn*o)*n*n*(3-2*n)*a*.01}function ju(e,t,a,s,o){if(!s||t>=pt&&t*a>=pt)return Math.max(Yo,Math.min(o,t*a));const n=t*Zo(e,t,s)*a,r=n/Zo(e,pt,s);if(r>=pt)return Math.min(o,r);if(n<=Yo*Zo(e,Yo,s))return Yo;let c=Yo,l=pt;for(let i=0;i<26;i++){const u=(c+l)*.5;u*Zo(e,u,s)<n?c=u:l=u}return(c+l)*.5}function Iu(e,t,a,s){return e*a-(e+t)*s}function S1(e,t,a,s=100.3/lo,o=t*s){const n=Zo(e,t,a.macro),r=Ui/(2*Zo(e,lo)),c=Math.min(1,Math.max(0,s)),l=Math.sqrt(1-c*c)/Math.max(.55,o),u=a.autoSwing??(a.swing??1.2)===1.2?Math.asin(Math.min(Math.sin(8.5*si),.6*l*r/Bn))/si:a.swing,d=-Bn*Math.sin(u*si)/r,h=r*r/(2*Ui*Bn),f=3.2*Math.max(1,lo/t)**1.04,m=h*Math.abs(l+d)*2*n*.22/(87e-5*(1-r/(t*Bn))),p=a.iris||Math.min(22,Math.max(f,m));return{tanHalf:n,focal:r,iris:p,swing:u,gradient:d,scale:h/p*((a.tilt??56)/56),offset:(a.focus??0)*.005*t*2*n}}const P1=[["居酒屋 花月","焼鳥 こまち","焼鳥","居酒屋","SUMIBI",["ねぎま","つくね","手羽先","生ビール"]],["青空電器","ミライ無線","電器","修理","RADIO",["ケーブル","電池","ライト","ラジオ"]],["珈琲 月灯り","純喫茶 なぎ","珈琲","喫茶","KISSA",["珈琲","紅茶","トースト","ミルク"]],["雨音レコード","星屑音盤","レコード","音楽","VINYL",["新譜","中古盤","ジャズ","試聴"]],["らーめん 潮","中華そば 朔","ラーメン","中華そば","RAMEN",["醤油","餃子","味噌","半炒飯"]],["日和カメラ","銀河写真店","写真","カメラ","PHOTO",["フィルム","現像","写真","プリント"]],["コンビニ 晴","ミニマート","夜市","食品","OPEN 24H",["お弁当","飲み物","おでん","雑誌"]],["ゲーム 彗星","電脳遊戯場","ゲーム","遊戯場","ARCADE",["パズル","ダンス","カード","メダル"]]],Ec=[[16727335,16742470],[3665407,6660607],[16757585,16738629],[16730292,7532543],[16730404,15155526],[4975871,16731033],[5701564,1293529],[16272060,6838015]],qt=Object.freeze({first:64,tea:24,price:40,prize:44,coin:46,play:47,capsule:76,emblem:77,vertical:78,listening:79}),$u=[["緑茶",3568184,15066785,0],["桃",13655380,16765355,1],["サイダー",2264256,10544874,2],["ゆず",15180324,9789484,1],["抹茶",7903286,14870182,0],["ソーダ",2707090,9096679,2],["りんご",12600115,16759879,1],["珈琲",6961195,16106380,3],["ミント",2659463,11529149,0],["麦茶",11095596,16761480,0],["レモン",15714624,8558406,1],["ラムネ",1271980,9025237,2],["紅茶",9907506,13993045,0],["みかん",14643240,16764473,1],["ラテ",6641813,16304524,3],["水",6856136,15005437,2]];function Tc(e){const t=Math.min(4.44,e.d-.39);return e.shop===8&&e.corner&&t>3.18?Math.min(1.59,.472*t):0}const{min:es,max:$a,abs:_a,hypot:wo}=Math;function ma(e,t,a,s,o=null){return{name:e,eye:t,target:a,anchor:[.5,.5],pin:s,site:o}}function Wi(e,t,a,s){const o=os(e);if(o.length<2)return;const[n,r]=t?o.at(-1):o[0],[c,l]=t?o[0]:o.at(-1),i=wo(c-n,l-r);if(i<11)return;const u=(c-n)/i,d=(l-r)/i,h=([f,m,p])=>[n+f*i*u-p*d,m,r+f*i*d+p*u];return ma(s,...a.map(h),h([.5,0,0]))}function Rc(e,t=!1){const a=kt(e),s=([l,i,u])=>{const[d,h]=a.world(l,u+a.b);return[d,i,h]},o=xl[e.shop],n=e.corner,r=e.shop===4,c=t&&n?r?[[n*(a.a+8.825),3.2,5.205],[-n*1.725,1.75,-.335],[n*1.395,1.69,-.045]]:[[n*(a.a+4.595),2.52,2.675],[-n*(a.a-.475),1.42,-1.235],[n*.165,1.51,-.075]]:[[-1.825,2.62,$a(7.38,e.w*1.32)],[1.295,.99,-3.95],[.255,1.41,-.03]];return ma(o,...c.map(s),[e.x,0,e.z])}function vr(e,t,a,s){let o=1;for(const n of t){if(n.x===e.x&&n.z===e.z)continue;const r=n.local(a[0],a[2]),c=n.local(s[0],s[2]);let l=0,i=o;for(const u of[0,1]){const d=(u?n.b:n.a)+.68,h=c[u]-r[u];if(Math.abs(h)<1e-8){if(_a(r[u])>d){i=-1;break}continue}let f=(-d-r[u])/h,m=(d-r[u])/h;l=$a(l,es(f,m)),i=es(i,$a(f,m))}l<=i&&(o=l)}return o}function Vu(e,t){const a=[];function s(r,c,l){let i,u=0;for(const d of c){const h=kt(d),f=l(d,h);if(!f)continue;const[m,p,g]=f,y=([D,P,L])=>{const[F,b]=h.world(D,h.b+L);return[F,P,b]},S=y(m),v=y(p),M=vr(h,t,v,S);if(M<=u)continue;const x=S.map((D,P)=>v[P]+M*(D-v[P]));if(h.covers(x[0],x[2],.28))continue;const z=wo(...x.map((D,P)=>D-v[P]));if(z<1.38)continue;const k=x.map((D,P)=>D+(v[P]-D)*(12/z));if(i=ma(r,x,k,y(g||p),[d.x,0,d.z]),u=M,M>=1)break}i&&a.push(i)}const o=e.filter(r=>r.shop===8).sort((r,c)=>+!!c.corner-+!!r.corner);for(const[r,c]of[[2,"Capsule"],[0,"Cabinati"]])s(c,o.filter(l=>l.variant%3===r),(l,i)=>{const u=l.corner,d=Math.min(4.44,l.d-.39);if(Tc(l)){const h=-Tc(l);return[[u*(i.a+(r?4.33:3.66)),r?1.36:1.67,h],[u*(i.a-(r?.72:1.12)),r?1.31:1.397,h]]}return[[.16,1.52,Math.max(1.87,6.35-d)],[0,1.36,.8-d]]});const n=(r,c)=>wo(c.x,c.z)-wo(r.x,r.z);return s("Distributore",e.filter(r=>r.shop===7).sort(n),(r,c)=>{const l=r.corner||(r.variant%2?1:-1),i=-l*(c.a-.568);return[[i+l*1.34,1.56,3.346],[i,1.4,.51],[i,1.35,.67]]}),s("Giradischi",e.filter(r=>r.shop===4).sort((r,c)=>c.w-r.w||n(r,c)),r=>{const c=-(r.corner||1);return[[-c*.53,2.013,3.19],[c*.338,1.373,-1.13],[c*.38,1.35,-1.12]]}),a}function Uu(e,t){const a=e.paths.filter(d=>d.paving===4&&d.points.length>=2);if(!a.length)return[];const s=[ma("Quartiere",[39,33,-66],[-1.2,3.8,0],[.5,2.1,-.4])],o=Jn(e.houses,e.paths),n=e.houses.map(d=>kt(d,.098)),r=a.slice().sort((d,h)=>h.width-d.width||d.id-h.id);let c=0;for(const d of r){const h=Wi(d,c===1,c===0?[[.135,2.18,-.297*d.width],[.575,1.38,.13*d.width],[.38,1.23,-.187*d.width]]:[[.115,2.24,.317*d.width],[.635,1.13,-.24*d.width],[.38,1.46,0]],c?"La traversa":"Sotto le gronde");if(!h||vr({},n,h.eye,h.pin)<1)continue;const f=wo(...h.target.map((m,p)=>m-h.eye[p]));if(f<pt&&(h.target=h.target.map((m,p)=>h.eye[p]+(m-h.eye[p])*pt/f)),s.push(h),++c===2)break}const l=t??Ru(e).map(({h:d,type:h,x:f,z:m})=>({id:d.id,type:h,x:f,z:m})),i=o.map(({h:d,f:h})=>({h:d,f:h,items:l.filter(f=>f.id===d.id)})).sort((d,h)=>+(h.h.style===1)-+(d.h.style===1)||h.items.length-d.items.length||wo(d.h.x,d.h.z)-wo(h.h.x,h.h.z));function u(d,h,f,m=!1){let p,g=0;for(const{h:y,f:S,items:v}of i){if(m&&y.style!==1)continue;const M=v.find(C=>C.type===h);if(!M)continue;const[x,z]=f(M,y,S),k=([C,A,T])=>{const[E,_]=S.world(C,S.b+T);return[E,A,_]},D=k(x),P=k(z),L=vr(S,n,P,D);if(L<=g)continue;const F=P.map((C,A)=>C+L*(D[A]-C)),b=wo(...F.map((C,A)=>P[A]-C));if(b<1.46||S.covers(F[0],F[2],.281))continue;const w=P.map((C,A)=>F[A]+(C-F[A])*pt/b);if(p=ma(d,F,w,P,[y.x,0,y.z]),g=L,g===1)break}p&&s.push(p)}return u("Il portico","step",()=>[[4.455,2.19,4.81],[0,1.491,.013]],!0),u("Due lanterne","step",()=>[[.785,2.46,4.58],[0,1.916,-.52]],!0),u("I passi di pietra","step",({z:d})=>[[2.71,1.58,2.66],[.12,.346,d-.49]],!0),u("Azalea","azalea",({x:d,z:h})=>[[d+1.83,1.913,h+3.424],[d,.603,h]]),u("Felce","fern",({x:d,z:h})=>[[d+1.47,1.491,h+2.76],[d,.418,h]]),u("La luce di pietra","toro",({x:d,z:h})=>[[d-4.48,2.36,h+4.515],[d,.781,h]]),u("Il selciato","step",({z:d})=>[[3.47,2.749,3.963],[.49,.018,d+1.02]]),s}function Wu(e,t,a){let s=0,o=1;for(let n=0;n<3;++n){const r=a[n],c=t[n]-r;if(_a(c)<1e-8){if(r<e[n]||r>e[n+3])return!1;continue}const l=(e[n]-r)/c,i=(e[n+3]-r)/c;if(s=$a(s,es(l,i)),o=es(o,$a(l,i)),s>o)return!1}return!0}function Bu(e,t,a,s){const o=[];if(!e?.length)return o;const n=t.map(l=>kt(l,.098)),r=e.slice().sort((l,i)=>i.r-l.r);function c(l,i,u){for(const d of i)for(let h=0;h<=16;++h){const{x:f,z:m,y:p,phi:g,r:y}=d,S=Math.cos(g),v=Math.sin(g),M=([A,T,E])=>[f+y*(S*A+v*E),p+y*T,m+y*(-v*A+S*E)],[x,z]=u(d).map(M),k=(h%2?1:-1)*Math.ceil(h/2)*Math.PI/8,D=x[0]-z[0],P=x[2]-z[2],L=[z[0]+Math.cos(k)*D-Math.sin(k)*P,x[1],z[2]+Math.sin(k)*D+Math.cos(k)*P],F=vr({},n,z,L);if(F<.698)continue;const b=L.map((A,T)=>z[T]+(A-z[T])*F);if(b[1]=$a(b[1],p+1.4,a+.55),s?.some(A=>Wu(A,b,z)))continue;const w=wo(...b.map((A,T)=>z[T]-A));if(w<.82)continue;const C=b.map((A,T)=>A+(z[T]-A)*$a(pt/w,1));if(!(Math.max(_a(C[0]),_a(C[2]))>32.97||_a(C[1]-a)>14.16)){o.push(ma(l,b,C,z));return}}}return c("Corte zen",r,()=>[[-1.126,1.528,2.52],[0,.126,0]]),c("Muschio e quarzo",r,({a:l,b:i,r:u,stones:d,size:h})=>{const[f,m,,p]=d[0],g=f*l/u,y=m*i/u;return[[g+.938,.331+.162*h,y+.804],[g,p*h*.426,y]]}),c("Il rastrello",r.filter(l=>l.stones.length>1).sort((l,i)=>Number(i.open)-Number(l.open)),()=>[[.526,.584,.388],[0,.019,.016]]),c("Giardino di casa",r.filter(l=>!l.open&&l.r<2.1).sort((l,i)=>Math.abs(l.r-1.6)-Math.abs(i.r-1.6)),()=>[[-1.173,1.076,2.569],[0,.167,-.047]]),o}function Ou(e,t,a=null,s){const o=Uu(e,t);o.push(...Bu(a,e.houses,e.level,s));const n=e.houses.filter(d=>d.shop);if(!n.length)return o;const r=e.paths.filter(d=>d.paving===3&&d.width<2&&d.points.length>=2),c=[ma("Quartiere",[74,68,-76],[0,3.52,-.72],[0,4,.4])],l=r.map(d=>{const h=d.points,f=wo(...h[0]),m=wo(...h.at(-1));return{path:d,reverse:f<m,perimeter:es(f,m)}}).sort((d,h)=>d.perimeter-h.perimeter);for(const[d,{path:h,reverse:f}]of l.slice(0,3).entries()){const m=Wi(h,d===2?!f:f,[[[.11792,1.91,-.22],[.93408,1.75,.23],[.5938,1.96,.06]],[[.13417,1.72,-.33],[1.15786,1.57,.23],[.48795,1.56,-.16]],[[.10566,3.93,.41],[.67224,.52,-.42],[.5,1.43,0]]][d],["Tre lanterne","Sotto l’arco","La traversa"][d]);m&&c.push(m)}if(l.length){const{path:d,reverse:h}=l[0];for(const[f,m]of[["Sopra le tende",[[-.1142,8.76,-.26],[.74884,.13,.31],[.35,1.59,-.02]]],["A filo d’acqua",[[.3974,.51,.18],[1.04318,.43,-.14],[.5947,0,0]]]]){const p=Wi(d,h,m,f);p&&c.push(p)}}const i=e.houses.map(d=>kt(d,.098));for(const d of[5,4,3,1,7]){const h=n.filter(f=>f.shop===d).sort((f,m)=>+!!m.corner-+!!f.corner||(d===4?m.x-f.x:d===5?f.x-m.x:_a(m.x)-_a(f.x)));for(const f of h){const m=Rc(f,!0);if(!i.some(p=>p.covers(m.eye[0],m.eye[2]))){c.push(m);break}}}const u=n.find(d=>d.shop===5&&!d.corner);if(u){const d=Rc(u);i.some(h=>h.covers(d.eye[0],d.eye[2]))||c.push({...d,name:"Al banco"})}return c.push(...Vu(n,i)),c.push(ma("Fra i tetti",[-25,37,8.5],[-8.3,4,2.4],[-8,10,3])),c.concat(o.filter(d=>d.name!=="Quartiere").filter(d=>!c.some(h=>h.name===d.name)))}const Sl=10;function Hu(e,t,a,s){const[,o,n,,r]=e;if(r<.45||r>3.8||Math.max(Math.abs(o),Math.abs(n))+r>31.95)return;const c=a(o,n);if(c<t+.16||s(o,n,Math.min(2.12,r+.205)))return;let l=c,i=c;const u=Math.ceil(r/.34);for(let d=1;d<=u;++d){const h=d*r/u,f=8*d;for(let m=0;m<f;++m){const p=m*2*Math.PI/f,g=o+h*Math.cos(p),y=n+h*Math.sin(p);if(s(g,y,.205))return;const S=a(g,y);if(l=Math.max(S,l),i=Math.min(S,i),i<t+.14||l-i>Math.min(.094,r*.108))return}}return l+.047}const C1=21,Pl=22,Gu=[6,7,8,C1],Yu=["Misti","Rami","Tavole","Cupole","Ventagli"],Xu=e=>e>=6&&e<=8||e===C1||e===Pl,{PI:Zu}=Math,St=Pl+1,Jo=3,D1=["Spontanee","Abeti","Ontani","Aceri","Ciliegi","Pini neri"],da=Jo*(D1.length-1),q1=[0,7.8,6.1,4.6,5.1,4.65],F1=[0,.205,.41,.58,.52,.61],Ku=(e,t)=>St+(e-1)*Jo+t%Jo,Qu=[[],[13819099,16448487,16446929,15397110],[16776407,16645597,12838638,14540226],[16772035,15121332,16768436,16774119],[16768995,16776440,16772074,16772581],[14939355,14150127,14941661,15531977]];function Ju(e,t,a,s,o,n=1){const r=u=>Je(o,u,1521)/4294967296,c=q1[e]*n,l=c*(.84+.35*r(6)),i=l*F1[e];return{x:t,y:a,z:s,kind:e,size:i,h:c,wide:l,depth:l*(.87+.28*r(7)),form:Ku(e,o),angle:r(8)*2*Zu,tint:Qu[e][Math.floor(r(9)*4)]}}function ep(e,t,a){for(const s of e)a(s.x,s.z,.14+s.h*.071,.97),a(s.x,s.z,.33+s.size*1.14,.28),s.kind===5&&a(s.x,s.z,.174*s.h,.71),t(s.form,s.tint,s.x,s.y-.016*s.h,s.z,s.wide,s.h,s.depth,s.angle)}const{abs:Bi,cos:ro,sin:Ot,PI:Cl,min:Oi,max:L1,sqrt:tp,floor:op}=Math,Dl=2*Cl,ql=St+da,ap=ql+1,np=(e,t)=>Je(e,t,5371)/4294967296,A1=(e,t,a)=>a>.19&&a<3&&L1(Bi(e),Bi(t))<31.6;function sp(e,t,a,s,o=()=>!1){const[,n,r,c,l,i]=e,u=p=>np(i,p),d=Oi(52,L1(4,Math.ceil(l*l*14/c)+3)),h=[],f=u(180);let m=0;for(let p=0;p<d*2&&h.length<d;p++){const g=p?Math.sqrt((u(p*7)+p)/(2*d)):0,y=2.39996323*p+.7*u(p*7+1)+u(244)*Dl,S=n+l*g*ro(y),v=r+l*g*Ot(y),M=a-t(S,v);if(!A1(S,v,M)||o(S,v))continue;const x=m<3&&(p===0||u(7*p+2)<.047),z=c*(x?.073+.028*u(p+657):(.082+.083*u(7*p+3))*(1-.21*g));if(h.some(w=>(w[0]-S)**2+(w[1]-v)**2<(w[2]+z)**2*.81))continue;h.push([S,v,z]);const k=y+Cl+(u(p*7+4)-.5)*2;let D;x?(D=f<.67?16776689:f<.94?16762831:16741506,m++):D=[8426325,5667400,7964995,8753741,4286534,6521660,7107143,6575157,6651187,7180629,4219961,6914630][op(u(p*7+5)*12)];const P=Oi(.93,M*.69/(.001+g*l)),L=S+P*(n-S),F=v+P*(r-v),b=t(L,F)<a-.15;s(x?ap:ql,D,S,a+.012,v,z,z,z,k,0,b?L:S,b?F:v)}}function E1(){const e=[],t=[],a=[],s=[];return{point(o,n,r,c,l,i,u=[o,n,r]){return e.push(o,n,r),t.push(...u),a.push(c,l,i),e.length/3-1},face(o,n,r){s.push(o,n,r)},finish(){const o=new it;return o.setAttribute("position",new Le(e,3)),o.setAttribute("closing",new Le(t,3)),o.setAttribute("color",new Le(a,3)),o.setIndex(s),o.computeVertexNormals(),o}}}function rp(){const e=E1(),t=32;e.point(0,.026,0,1.33,1.31,.84);for(let a=0;a<=t;a++){const s=a/t,o=.088+(Dl-.176)*s,n=(.92+.08*ro(o))*(1+.024*Ot(7*o)+.017*ro(11*o)),r=1-.195*Math.exp(-Oi(s,1-s)*23);for(let c=0;c<3;c++){const l=[.53,.967,1][c],i=o+.026*Ot(o)*c,u=r*l*n,d=(.078+.039*Ot(4*o)+.042*ro(7*o))*l**4,h=c===2?.45:.92-.084*ro(3*o)-.042*ro(9*o),f=e.point(ro(i)*u,d,Ot(i)*u*1.04,h+(c===2?.37:0),h,.84*h);a>0&&(c?(e.face(f-1,f,f-3),e.face(f-1,f-3,f-4)):e.face(0,f,f-3))}}return e.finish()}function ip(){const e=E1();for(let t=0;t<4;t++){const a=[5,9,8,7][t];for(let s=0;s<a;s++){const o=Dl*s/a+t*2.39,n=.92+.13*Ot(8*o),r=[.31,.275,.242,.196][t],c=[.84,1,.79,.58][t]*n,l=t===0?[.095,.21,.038]:t===3?[1,.93,.687]:[1,.983,.95];for(let i=0;i<=4;i++){const u=i/4,d=u*Cl;for(let h=-1;h<=1;h++){const f=r*(.026+.975*Math.pow(Math.sin(d),.79))*h,m=.075+c*u,p=.043+u*(.21+t*.194)+u*u*.075+.31*Bi(f),g=.112+.18*Ot(d)+u*(.089-.054*t),y=e.point(ro(o)*m-Ot(o)*f,p,Ot(o)*m+ro(o)*f,l[0]*(.89+.15*u),l[1]*(.77+.22*u),l[2]*(.36+.65*u),[ro(o)*g-Ot(o)*f*.67,.03+u*(1.12-.06*t),Ot(o)*g+ro(o)*f*.67]);i&&h>-1&&(e.face(y,y-3,y-1),e.face(y-1,y-3,y-4))}}}}for(let t=0;t<26;t++){const a=t*2.39996,s=.24*tp((t+.5)/26),o=s*ro(a),n=s*Ot(a),r=.44+.16*Ot(a*4),c=e.point(o*.58,.078,n*.58,.96,.28,.009),l=e.point(o-.031,r,n-.021,1.2,.71,.043),i=e.point(o+.031,r,n+.021,1.42,.84,.034),u=e.point(o+.014,r+.038,n-.034,1.32,.93,.046);e.face(c,l,i),e.face(c,i,u),e.face(l,i,u)}return e.finish()}const T1={1:[16776947,16050943,16776443,16770728,13945599],9:[10657371,8035398,8034872,8493109,10264896],11:[6787644,8691266,5795621,8886593,4552265],13:[6915900,6521165,9345346,5271335,6844980],14:[9279551,8888153,10266695,7630379,11575892]},lp=e=>42+e*37%17,ir=Object.keys(T1).map(Number);function cp(e,t,a,s,o,n,r,c){const l=h=>Je(o,h,7271)/4294967296,i=T1[e][c??Math.floor(l(2)*5)],u=n*(.78+.4*l(1)),d=u*(.84+.4*l(3));r(e,i,t,a-.008*u,s,d,u,d*(.8+.4*l(4)),6.283*l(5),.18*l(6)-.09)}function R1(e=1){return[1.08*e*(1.72-.72*e),e,.104*Math.sin(Math.PI*e)]}function fp(e){const t=Math.min(1,Math.max(0,e));return .116+.052*(1-t)**3+.12*Math.exp(-t*22)+.043*t**12+.0034*Math.sin(41*t+1.7*Math.cos(t*10))}const{abs:xr,min:dp,max:br,sin:ln,cos:On,hypot:up,floor:pp,PI:_1}=Math,Hi=["Radura","Abete","Ontano","Acero","Ciliegio","Palma","Felci","Carici","Fiori","Ninfee","Corte zen","Pino nero"],Fl=11,Gi=e=>e===Fl?5:e,Na=e=>e>=1&&e<=5||e===Fl,N1=(e,t)=>e===5?2.54*Math.sqrt(t):q1[Gi(e)]*F1[Gi(e)]*t;function j1(e){const t=e.specimen;return t===0?e.clearing:Na(t)?br(.47,N1(t,e.plantSize/100)*.67):e.plot}function hp(e){return e.specimen===Sl?e.plot*2.08:Na(e.specimen)?e.spacing:j1(e)*(e.specimen===0?.52:.89)}function as(e,t,a=0){const s=e.specimen,o=Je((e.garden?.length??0)+a,s+53,e.seed);return[s,+t.x.toFixed(4),+t.z.toFixed(4),e.plantSize/100,+j1(e).toFixed(3),o]}function I1(e,t,a,s=()=>!1){const[o,n,r,c]=e;if(!o)return!0;if(o===Sl)return Hu(e,t,a,s)!==void 0;const l=a(n,r)-t;if(o===9)return A1(n,r,-l)&&!s(n,r);if(l<(o===7?.015:Na(o)?.14:.055)||s(n,r,o===5?.19*c:0))return!1;const i=Na(o)?br(.34,N1(o,c)*.31):.16;return br(xr(n),xr(r))>32-i?!1:up(a(n+.3,r)-a(n-.3,r),a(n,r+.3)-a(n,r-.3))<(Na(o)?.59:.84)}function mp(e,t,a,s,o,n,r,c,l,i,u){const d=.22*l()-.16;u(e,a,1.95*c,.26),i(12,s%2?10257517:8812649,e,t-.16,a,r,o,r,n,d);const[h,f,m]=R1(),p=h*r*On(d)-f*o*ln(d),g=e+p*On(n)+m*r*ln(n),y=a-p*ln(n)+m*r*On(n),S=t-.16+h*r*ln(d)+f*o*On(d),v=l()*6.28;for(let M=0;M<15;M++){const x=M/14,z=(1.87+l()*1.34+.61*ln(x*_1))*(.87+.13*o/6)*Math.sqrt(c),k=v+2.4*M+l()*.21,D=M<2?9207869:M<7?4679988:M<12?6718268:9086018;i(10,D,g,S-.14+.28*x,y,z,z*(.8+l()*.37),z*(.92+l()*.36),k,-.36+.94*x+.23*x*x+(l()-.5)*.24)}}function gp(e,t,a,s,o=()=>{},n=()=>!1){const[r,c,l,i,u,d]=e,h=t(c,l);if(!(!r||r===Sl)){if(r===9)return sp(e,t,a,s,n);if(r<=4||r===Fl)ep([Ju(Gi(r),c,h,l,d,i)],s,o);else if(r===5){let f=0;const m=()=>Je(d,f++,7416)/4294967296;mp(c,h,l,d,i*(5.17+1.86*m()),2*_1*m(),(.85+.26*m())*i,i,m,s,o)}else{const f=[11,9,1][r-6],m=dp(58,Math.ceil(u*u*6/i)+2),p=g=>Je(d,g,512)/4294967296;for(let g=0;g<m;g++){const y=g?u*Math.sqrt((g+p(3*g))/(m+1)):0,S=2.399963*g+.61*p(3*g+1)+p(244)*6.28,v=c+On(S)*y,M=l+ln(S)*y,x=t(v,M);if(x-a<(r===7?.015:.055)||br(xr(v),xr(M))>31.85||n(v,M))continue;const z=i*(.87+.31*p(3*g+2)-.36*y/u);cp(f,v,x,M,Je(g,r,d),z,s,r===8&&g%6?pp(p(220)*5):void 0)}}}}function vp(e,t,a,s){let o,n=0,r=0;const c=hp(e);function l(i){const u=as(e,i,r);I1(u,e.level,t,s)&&(r++,a(u))}return i=>{if(!i){o=null;return}if(!o){o=i,n=c,l(i);return}const u=i.x-o.x,d=i.z-o.z,h=Math.hypot(u,d);if(!(h<1e-5)){for(;n<=h+1e-8;){const f=n/h;l({x:o.x+u*f,z:o.z+d*f}),n+=c}n-=h,o=i}}}const Yi=["Ruota","Alza","Scava","Canale","Livella","Leviga","Dipingi","Giardino","Casa","Sentiero"],xp=[q0,Df,F0,Gd,Xd,ou,qf],As=["Tocca per il fuoco, trascina per ruotare","Solleva il suolo","Abbassa il suolo","Scava un canale","Stendi la terra alla quota scelta","Addolcisci un pendio","Scegli il materiale del suolo","Pianta o apri una radura","Tocca per costruire o trascina da un angolo","Trascina per un sentiero o un ponte. Con Maiusc disegni una linea retta."];function $1({k:e}){return e===11?R.createElement("svg",{className:"specimen garden-sample",viewBox:"0 0 40 40","aria-hidden":"true"},R.createElement("path",{d:"M12 37l4-5 1-7 6-7-3-7 1-4 3 6 8 2-1 1-6-1 1 4-6 7 11-2 .4 1.5-12 3.5-.5 4 2 4-4-1z",fill:"#584337"}),R.createElement("path",{d:"M20 22L10 19l-1-3m13 4-4-5",fill:"none",stroke:"#584337",strokeWidth:"1.75"}),R.createElement("path",{d:"M11 12q-1-4 4-5 5-9 13-1 6 0 5 5l-7 .5-2-2-2 2zm-9 6q.4-5 6-5 4-5 8 1 4 0 3 4H9l-3 1zm20 6q0-4 5-5 1-5 6-3 5 .4 5 6l-7 1z",fill:"#265240"}),R.createElement("path",{d:"M12 9q0-2 4-3 5-8 12 0l-7 1zm-9 7 4-3q3-5 9 0l-5 1zm22 5q3-9 10-4l-3 2z",fill:"#83a059"})):e===10?R.createElement("svg",{className:"specimen garden-sample",viewBox:"0 0 40 40","aria-hidden":"true"},R.createElement("path",{fill:"#9d9273",d:"M2 25l19-9 17 7v3l-17 10-19-8Z"}),R.createElement("path",{fill:"#efead8",stroke:"#bdbcaa",d:"M2 25l19-9 17 7-17 10Z"}),R.createElement("g",{fill:"none",stroke:"#b5ac93",strokeWidth:".9"},R.createElement("ellipse",{cx:"16",cy:"24",rx:"8",ry:"3.2"}),R.createElement("ellipse",{cx:"16",cy:"24",rx:"10",ry:"4.65"}),R.createElement("path",{d:"M15 30l4 2m.5-3.1 3.2 1.65M24 28l2 1M9 22l-3.5 2"})),R.createElement("ellipse",{cx:"16",cy:"24",rx:"6.4",ry:"2.64",fill:"#809145"}),R.createElement("path",{fill:"#606262",d:"M11 24l2-9 3-4 4 3 2 9-5 2z"}),R.createElement("path",{fill:"#3b4341",d:"M11 24l2-9 3-4 1 14z"}),R.createElement("path",{fill:"#9a998b",d:"M16 11l4 3 1 6-4-4z"}),R.createElement("ellipse",{cx:"28",cy:"23",rx:"5.52",ry:"2.29",fill:"#747c34"}),R.createElement("path",{fill:"#646259",d:"M24 23l1-4 4-2 2 2 1 4-4 1Z"}),R.createElement("path",{fill:"#464c49",d:"M24 23l1-4 4-2-1 7Z"})):R.createElement("span",{className:"specimen","aria-hidden":"true",style:{backgroundPosition:(e-1)*100/8+"% 50%"}})}function bp({tool:e,state:t,change:a,select:s,panel:o,undo:n,history:r,homes:c}){const l=e>0&&e<=6||e===9,i=e===7,u=R.useRef(1);l&&(u.current=e);const d=e===8,h=l||i||d;function f(p,g,y,S,v,M){return R.createElement("button",{"aria-pressed":v,"aria-label":p===-1?"Sposta vista":y,title:S,"aria-keyshortcuts":p===-1?"Space":void 0,className:(p===-1?"hand ":"")+(v?"on":""),onClick:x=>M(x.currentTarget)},R.createElement(g,{size:17}),R.createElement("span",null,y))}function m(p){a({specimen:p})}return R.createElement(R.Fragment,null,R.createElement("div",{className:"tool-shelf"+(h?" open":"")+(i?" botanical":d?" botanical housing":""),inert:!h,"aria-hidden":!h},d&&c,l&&R.createElement("div",{role:"group","aria-label":"Pennelli del terreno",className:"rack ground-tools"},xp.map((p,g)=>{const y=g===6?9:g+1;return R.createElement("button",{key:g,className:e===y?"on":"","aria-pressed":e===y,"aria-label":Yi[y],title:As[y],onClick:S=>s(y,S.currentTarget,!0)},R.createElement(p,{size:17}),R.createElement("span",null,Yi[y]))})),i&&R.createElement("div",{role:"group","aria-label":"Piante e radure",className:"rack"},Hi.slice(1).map((p,g)=>g+1===9&&t.type<3?null:R.createElement("button",{"aria-pressed":t.specimen===g+1,"aria-label":p,key:g,title:p,onClick:()=>m(g+1)},R.createElement($1,{k:g+1}),R.createElement("span",{className:"plant-title"},p))),R.createElement("button",{title:"Libera il terreno dalle piante","aria-label":"Radura","aria-pressed":!t.specimen,onClick:()=>m(0)},R.createElement(Ff,{size:18}),R.createElement("span",{className:"plant-title"},"Radura")),R.createElement("em",null),R.createElement("button",{title:"Regola dimensioni e distanza","aria-label":"Regola giardino","aria-pressed":o===4,onClick:p=>s(7,p.currentTarget,!0)},R.createElement(zl,{size:18}),R.createElement("span",{className:"plant-title"},"Regola")))),R.createElement("nav",{"aria-label":"Strumenti"},f(0,su,"Ruota",As[0],e===0,p=>s(0,p)),f(-1,Ef,"Mano","Sposta vista · Trascina col destro o con Spazio",e===-1,p=>s(-1,p)),R.createElement("em",null),f(1,q0,"Terreno","Modella il terreno e dipingi",l,p=>s(u.current,p,l)),f(7,iu,"Giardino",As[7],i,p=>s(7,p,i)),f(8,Tf,"Casa",As[8],d,p=>s(8,p,d)),R.createElement("em",null),R.createElement("button",{"aria-label":"Annulla",title:"Annulla · ⌘Z",disabled:!r[0].length,onClick:()=>n(0)},R.createElement(Lf,{size:17})),R.createElement("button",{"aria-label":"Ripeti",title:"Ripeti · ⇧⌘Z",disabled:!r[1].length,onClick:()=>n(1)},R.createElement(Af,{size:17}))))}function yp(e){const t=e>>>7;return(e&127)+(Math.imul(t,2654435761)>>>0)/4294967296}const{abs:en,max:Fa,min:Lo,floor:Xi,sign:_c}=Math,xo=.4,Do=32,Ft=1e-8;function kn(e){return(t,a)=>{const s=Fa(0,Lo(160,(t+Do)/xo)),o=Fa(0,Lo(160,(a+Do)/xo)),n=Lo(Xi(s),159),r=Lo(Xi(o),159),c=s-n,l=o-r,i=r*161+n;return c+l<=1?e(i)*(1-c-l)+e(i+1)*c+e(i+161)*l:e(i+162)*(c+l-1)+e(i+1)*(1-l)+e(i+161)*(1-c)}}function dn({origin:e,direction:t},a){let s=0,o=1/0;for(const g of["x","z"]){if(en(t[g])<Ft){if(en(e[g])>Do+Ft)return null;continue}const y=(-Do-e[g])/t[g],S=(Do-e[g])/t[g];s=Fa(s,Lo(y,S)),o=Lo(o,Fa(y,S))}if(s>o+Ft)return null;const n=g=>Fa(0,Lo(159,Xi((g+Do)/xo))),r=en(t.x)<Ft?0:_c(t.x),c=en(t.z)<Ft?0:_c(t.z);let l=n(e.x+s*t.x),i=n(e.z+s*t.z);const u=r?en(xo/t.x):1/0,d=c?en(xo/t.z):1/0;let h=r?((l+(r>0?1:0))*xo-Do-e.x)/t.x:1/0,f=c?((i+(c>0?1:0))*xo-Do-e.z)/t.z:1/0;const m=t.x/xo,p=t.z/xo;for(;l>=0&&l<160&&i>=0&&i<160&&s<=o+Ft;){const g=Lo(h,f,o),y=i*161+l,S=a(y),v=a(y+1),M=a(y+161),x=a(y+162),z=e.y+t.y*s,k=e.y+t.y*g;if(!Number.isFinite(g)||Lo(z,k)<=Fa(S,v,M,x)+Ft&&Fa(z,k)>=Lo(S,v,M,x)-Ft){const L=(e.x+Do)/xo-l,F=(e.z+Do)/xo-i;let b=1/0;for(let w=0;w<2;w++){const C=w?x-M:v-S,A=w?x-v:M-S,T=t.y-C*m-A*p;if(T>=-Ft)continue;const _=((w?x-C-A:S)+C*L+A*F-e.y)/T;if(_<s-Ft||_>g+Ft||_>=b)continue;const q=L+F+_*(m+p);(w?q>=1-Ft:q<=1+Ft)&&(b=_)}if(Number.isFinite(b))return b}if(!Number.isFinite(g)||g>=o)break;const D=h<=f+Ft,P=f<=h+Ft;s=g,D&&(l+=r,h+=u),P&&(i+=c,f+=d)}return null}const{sin:Ht,min:Eo,max:Aa,sqrt:ua,hypot:V1,ceil:ja}=Math;function Zi({x:e,z:t}){return Math.round(e*100)*389+Math.round(t*100)*12691>>>0}function Ki(e){return()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296}function wp(e){const t=e.y-e.footY;return t>=.79&&t>=1.17*V1(e.footX-e.x,e.footZ-e.z)&&e.width>=.075}function kp(e){return Eo(.42,.09+.093*ua(e))}function ri(e,t,a,s){const{x:o,z:n,y:r,dx:c,dz:l}=e,i=Eo(.65,.72*s);let u=r;for(let d=.065;d<=i;d+=.065){const h=t(o+c*d-l*a,n+l*d+c*a);if(h<=r-.13){const f=Aa(0,(u-r+.13)/(u-h));return Eo(i,.245+(d-.065*(1-f))*.63)}u=h}return i}function zp({vertices:e,uv:t,stream:a,sheet:s,indices:o},n,r){const c=kn(E=>r[4*E]),{x:l,z:i,y:u,dx:d,dz:h,footX:f,footY:m,footZ:p,q:g,width:y}=n,S=u-m,v=V1(f-l,p-i),M=ua(2*(S+.16)/9.81),x=kp(g),z=y*.86,k=Aa(.55,Math.cbrt(9.81*g/y)),D=Eo(36,ja(10+S*4)),P=7,L=Ki(Zi(n)),F=Aa(1,ja(2.6*z)),b=Array.from({length:F},()=>.48+L()),w=b.reduce((E,_)=>E+_,0),C=L()*80,A=[];let T=-.5*z;for(let E=0;E<F*2;E++){const _=E>=F,q=_?Eo(z*.16,.033+L()*.063):b[E]*z/w,$=_?z*(L()-.5)*.88:T+q*.5;_||(T+=q);const U=e.length/3,O=_?3:Aa(7,ja(q*49)),Q=x*(L()-.1),se=(L()-.5)*Eo(z*.19,.28),oe=.65+L()*.72;for(let te=0;te<=O;te++){const re=te/O,ue=$+(re-.5)*q,W=.061*Ht(ue*13+C)+.019*Ht(ue*31+C*2),G=.95*ue,X=.5*ri(n,c,G,v)+.25*(ri(n,c,G+.14,v)+ri(n,c,G-.14,v)),J=.016*Ht(8*ue+C)+.008*Ht(19*ue+C*2);for(let Y=-P;Y<=D;Y++){const H=Aa(Y/D,0),ve=1+Eo(Y/P,0),ae=Eo(1,H*1.72),pe=ae*ae*(3-2*ae),ie=1-pe*(.36+.14*Ht(C+E*4.5)),be=($+(re-.5)*q*ie)*(.95+.18*H*H)+se*pe,Me=X*ve-.29*(1-ve)+(v+x-X+Q)*H+W*(.54*ve+.46*H),qe=H*M-(1-ve)*(X+.29)/k;if(e.push(l+d*Me-h*be,u-.023+(.083+J)*ve-(S+.16)*H*H,i+h*Me+d*be),!_&&Y===D&&te===Math.round(O*.5)&&A.push({x:e[e.length-3],z:e[e.length-1],width:q*ie*1.13,force:oe}),t.push(re,H),a.push(C+ue,qe,d,h),s.push(_?2:ve,oe),te&&Y>-P){const xe=U+te*(D+P+1)+Y+P,et=xe-D-P-1;o.push(et-1,xe-1,xe,et-1,xe,et)}}}}return A}function Mp({drops:e,launch:t,sizePhase:a,fans:s},o,n,r,c,l=1){const{dx:i,dz:u,q:d,y:h,footY:f}=o,m=kn(v=>r[4*v]),p=h-f,g=Eo(1.13,ua(d*p/4.5)),y=Ki(Zi(o)^2246235539),S=Ki(Zi(o)^582222311);for(const v of n){const{x:M,z:x,width:z,force:k}=v,D=m(M,x);if(Math.abs(D-f)>.3||D<=c(M,x)+.015)continue;Sp(s,o,v,g,m,c,S,l);const P=g*k,L=ja((108+690*z)*P*l);for(let F=0;F<L;F++){const b=F%34===0,w=!b&&F%5<2,C=(y()-.5)*z,A=(y()-.31)*Eo(.18,z*.98),T=M+i*A-u*C,E=x+u*A+i*C,_=m(T,E);if(_<=c(T,E)+.006||Math.abs(_-D)>.15)continue;const q=(y()-.5)*4.57,$=b?.13+.32*y():ua(P)*(w?.65+1.15*y():.87+2.42*y()**1.62),U=(.36+1.62*y())*ua(g)*(b?.26:w?.74:1),O=(i*Math.cos(q)-u*Ht(q))*U,Q=(u*Math.cos(q)+i*Ht(q))*U;let se=b?.36+.57*y():2*$/9.81;const oe=b?.13+.33*y():w?.009+.013*y()**1.9:.003+.009*y()**2;if(!b){const te=m(T+se*O,E+se*Q),re=$*$+19.62*(_-te);if(re<=0)continue;se=($+ua(re))/9.81;const ue=T+se*O,W=E+se*Q,G=m(ue,W);if(G<=c(ue,W)+.004||Math.abs(G-te)>.043||Math.abs(G-_)>.24)continue}e.push(T,_,E),t.push(O,$,Q,se),a.push(oe,y())}}}function Sp({origins:e,arcs:t,uv:a,crest:s,indices:o},n,r,c,l,i,u,d){const{dx:h,dz:f}=n,{x:m,z:p,width:g,force:y}=r,S=Math.min(1.3,c*y),v=Aa(7,ja(24*d)),M=Aa(5,ja(14*d)),x=l(m,p),z=ja(2+4*g);for(let k=0;k<z;k++){const D=u()*61,P=.61+.67*u(),L=((k+u())/z-.5)*4.6,F=(1.45+.92*u())*ua(S),b=(.57+.56*u())*ua(S),w=(u()-.5)*g*.72,C=.41+.28*u(),A=e.length/3;let T=!1;for(let E=0;E<=v;E++){const _=E/v,q=_-.5,$=m-f*(w+q*g*C),U=p+h*(w+q*g*C),O=L+P*q,Q=b*(.91+.086*Ht(9*_+D)+.042*Ht(17*_+D*3)),se=(h*Math.cos(O)-f*Ht(O))*Q,oe=(f*Math.cos(O)+h*Ht(O))*Q,te=.75+.13*Ht(_*11+D)+.075*Ht(_*19-D),re=F*(.21+te*(1-q*q*1.12)),ue=2*re/9.81,W=$+ue*se,G=U+ue*oe,X=l(W,G),J=X>i(W,G)+.01&&Math.abs(X-x)<.27&&x>i($,U);for(let Y=0;Y<=M;Y++)if(e.push($,x,U),t.push(se,re,oe,ue),a.push(_,Y/M),s.push(D,X-x),E&&Y&&J&&T){const H=A+E*(M+1)+Y,ve=H-M-1;o.push(ve-1,H-1,H,ve-1,H,ve)}T=J}}}const Pp=`
uniform float time,sea;
attribute vec4 stream;
attribute vec2 sheet;
varying vec4 flow;
varying vec2 border;
varying vec3 world;
void main(){
  float t=stream.y;
  float travel=t-time;
  float split=smoothstep(.04,.67,uv.y);
  vec2 aim=stream.zw;
  vec2 lateral=vec2(-aim.y,aim.x);
  float phase=stream.x*6.;
  float flutter=sin(travel*21.+phase)+.35*sin(travel*49.-phase*4.);
  vec2 drift=.025*aim*flutter+.029*lateral*(sin(travel*15.+phase*.71)+.39*sin(travel*43.-phase));
  world=position;
  world.y+=sea+.012*sin(travel*21.+phase)*smoothstep(.0,.8,sheet.x)*(1.-smoothstep(.0,.27,uv.y));
  world.xz+=drift*split*sheet.y;
  flow=vec4(stream.x,travel,uv.y,sheet.x);
  border=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`,Cp=`
uniform sampler2D noiseMap;
uniform vec3 sun;
uniform float day,cloud;
uniform vec3 light,sky;
varying vec4 flow;
varying vec2 border;
varying vec3 world;
void main(){
  vec2 p=flow.xy;
  float t=flow.z;
  float thread=step(1.5,flow.w);
  float run=min(flow.w,1.);
  float air=smoothstep(.03,.81,t);
  float scatter=smoothstep(.0,.38,t);
  vec3 bend=texture2D(noiseMap,p*vec2(4.,10.)/256.).rgb-.5;
  p+=vec2(.085,.021)*bend.xy;
  vec3 facets=texture2D(noiseMap,p*vec2(13.,35.)/256.).rgb;
  vec3 drops=texture2D(noiseMap,(p*vec2(64.,154.)+facets.rg*1.9)/256.).rgb;
  vec3 dust=texture2D(noiseMap,(p*vec2(176.,385.)+drops.rg*1.5)/256.).rgb;
  float line=1.-smoothstep(.0,.17,abs(.70*facets.g+.22*drops.z+.08*dust.x-.50));
  float bead=smoothstep(.5,.79,.51*drops.r+.23*facets.b+.26*dust.g);
  float gleam=smoothstep(.31,.85,.39*line+.38*drops.b+.25*dust.z);
  float edge=min(border.x,1.-border.x);
  float tatter=.42*facets.r+.32*drops.z+.26*(bend.z+.5)-.5;
  float strand=smoothstep(.0,.125,edge+.017+(.22+air*.69)*tatter);
  float gap=smoothstep(.055,.25,edge*.8+.23+tatter-.21*air);
  vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
  vec3 V=normalize(cameraPosition-world);
  vec3 H=normalize(V+sun);
  float grazing=pow(max(0.,1.-abs(dot(normal,V))),3.);
  float glint=pow(abs(dot(normal,H)),28.)*.33;
  float lux=(.09+.91*day)*(1.-.41*cloud);
  float fizz=clamp(.16+.28*gleam+.12*line+.23*bead+.12*air+.23*facets.r+.13*grazing+.22*(dust.b-.5),0.,1.);
  vec3 color=mix(vec3(.016,.054,.044),vec3(.85,.96,.985),fizz*fizz)*lux;
  color+=(glint+.35*gleam*gleam+.2*bead)*day*light;
  vec3 clearWater=vec3(.021,.088,.081)*lux+sky*(.042+.14*grazing+.09*bead)*day;
  color=mix(clearWater+(.072*gleam*gleam+.099*bead)*light*day,color,.04+.96*scatter);
  float opacity=mix(.55,.41,thread)+.19*gleam+.19*bead;
  opacity*=mix(1.,strand*gap,smoothstep(.065,.25,t));
  opacity*=smoothstep(.05,.99,run)*(1.-smoothstep(.93,1.,t));
  opacity*=mix(1.,scatter,thread);
  gl_FragColor=vec4(color,opacity);
  #include <colorspace_fragment>
}`,Dp=`
uniform float time,sea;
attribute vec4 arc;
attribute vec2 crest;
varying vec3 world;
varying vec4 flight;
varying float above;
void main(){
  float t=uv.y;
  float age=t*arc.w;
  float clock=age-time;
  float p=crest.x;
  vec2 seed=vec2(uv.x*4.+p,clock*5.);
  float a=sin(dot(seed,vec2(1.63,2.1)))+.44*sin(dot(seed,vec2(4.5,-4.7)));
  float b=sin(dot(seed,vec2(3.2,-2.83)))+.41*sin(dot(seed,vec2(6.7,4.96)));
  float peak=arc.y*age-4.905*age*age;
  world=position+arc.xyz*age;
  world.y=position.y+sea+peak*(.92+.19*a)+t*crest.y-.025;
  world.xz+=peak*(.17*b*normalize(arc.xz)+.079*a*vec2(-arc.z,arc.x));
  flight=vec4(uv,p,clock);
  above=world.y-position.y-sea;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`,qp=`
uniform sampler2D noiseMap;
uniform vec3 sun,sky,light;
uniform float day,cloud;
varying vec3 world;
varying vec4 flight;
varying float above;
void main(){
  vec2 uv=flight.xy;
  float arcHeight=sin(uv.y*3.14159);
  vec2 p=vec2(uv.x*.41+flight.z,flight.w+.11*above);
  vec3 bend=texture2D(noiseMap,p*vec2(16.,13.)/256.).rgb-.5;
  p+=vec2(.058,.024)*bend.rg;
  vec3 grain=texture2D(noiseMap,p*vec2(39.,63.)/256.,-.75).rgb;
  vec3 tiny=texture2D(noiseMap,(p*vec2(89.,152.)+grain.rg*1.1)/256.,-.75).rgb;
  vec3 air=texture2D(noiseMap,(p*vec2(265.,334.)+tiny.gb*1.7)/256.).rgb;
  float rim=min(uv.x,1.-uv.x);
  float foam=grain.x*.44+tiny.y*.26+air.r*.12+.18*(bend.b+.5);
  float broken=foam-.22*arcHeight-min(.38,1.63*above)+.35*bend.x+.08*(tiny.r-.5);
  float cover=smoothstep(.02,.23,rim+.21*(foam-.5))
             *smoothstep(.068,.343,broken)
             *(1.-smoothstep(.36,.77,uv.y));
  vec3 N=normalize(cross(dFdx(world),dFdy(world)));
  vec3 V=normalize(cameraPosition-world);
  vec3 H=normalize(V+sun);
  float glint=pow(abs(dot(N,H)),27.);
  float edge=pow(1.-min(1.,abs(dot(N,V))),3.);
  float lux=(.047+.93*day)*(1.-.41*cloud);
  float white=clamp(.07+.19*edge+.51*foam+.48*tiny.g+.35*(air.g-.4),0.,1.);
  vec3 body=mix(vec3(.042,.107,.099),vec3(.87,.968,1.),white*white)*lux;
  vec3 spark=(glint*.64+.23*white*white+.18*air.b*edge)*light*day;
  gl_FragColor=vec4(body+sky*.08*day+spark,cover*(.32+.45*white));
  #include <colorspace_fragment>
}`,Fp=`
uniform float sea,time;
uniform vec2 res;
attribute vec4 launch;
attribute vec2 sizePhase;
varying vec4 disk;
varying vec2 travel;
void main(){
  float t=fract(time/launch.w+sizePhase.y);
  float age=t*launch.w;
  float mist=step(.08,sizePhase.x);
  float foam=step(.016,sizePhase.x)*(1.-mist);
  vec3 p=position+age*launch.xyz;
  p.y+=sea+.024-4.905*age*age*(1.-mist);
  vec4 v=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*v;
  vec3 velocity=launch.xyz;
  velocity.y-=9.81*age;
  vec2 vt=(mat3(viewMatrix)*velocity).xy;
  float speed=length(vt);
  travel=vt/max(.0001,speed);
  float streak=.0036*speed*(1.-mist);
  float size=(sizePhase.x*(1.+mist*t)+streak)*res.y*projectionMatrix[1][1]*.5/max(.01,-v.z);
  gl_PointSize=clamp(size,1.,112.);
  float weight=mix(.78,.32,foam);
  float dissolve=smoothstep(.0,.13,t)*(1.-smoothstep(.59,1.,t));
  disk=vec4(dissolve*mix(weight,.032,mist)*min(size*.8,1.),mist,streak/sizePhase.x,sizePhase.y);
}`,Lp=`
uniform float day,cloud;
uniform vec3 light,sky;
varying vec4 disk;
varying vec2 travel;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float lateral=dot(p,vec2(travel.y,travel.x));
  float r=dot(p,p)+lateral*lateral*disk.z*(2.+disk.z);
  float edge=1.-smoothstep(.15,1.,r);
  float mist=disk.y;
  float coverage=mix(edge,edge*edge*edge,mist);
  float lux=(.047+.93*day)*(1.-.41*cloud);
  float spark=1.-smoothstep(.0,.45,length(p+vec2(.18,.23)));
  vec3 body=vec3(.69,.87,.91)*lux*(.57+.40*disk.w)+sky*.072*day;
  vec3 glint=light*(.21+.87*spark)*day*(1.-mist);
  gl_FragColor=vec4(body+glint,coverage*disk.x);
  #include <colorspace_fragment>
}`;function ii(e,t,a){const s=new it;s.setAttribute("position",new Le(e,3));for(const[o,n,r]of t)s.setAttribute(o,new Le(n,r));return a&&s.setIndex(a),s}function Ap(e,t){const a=new Ko;e.add(a);function s(l,i,u,d){const h=new l(new it,new je({uniforms:t,vertexShader:i,fragmentShader:u,transparent:!0,depthWrite:!1,side:We,forceSinglePass:!0}));return h.layers.set(1),h.renderOrder=d,h.frustumCulled=!1,h.visible=!1,a.add(h),h}const o=s(De,Pp,Cp,2),n=s(De,Dp,qp,3),r=s(cl,Fp,Lp,4);function c(l=[],i,u){if(!l.length&&!o.visible&&!r.visible)return;const d=[],h=[],f=[],m=[],p=[],g=[],y=[],S=[],v=kn(u),M={origins:[],arcs:[],uv:[],crest:[],indices:[]},x=l.filter(wp),z=Math.sqrt(5/Math.max(5,x.length));for(const k of x){const D=zp({vertices:d,uv:h,stream:f,sheet:m,indices:p},k,i);Mp({drops:g,launch:y,sizePhase:S,fans:M},k,D,i,v,z)}n.geometry.dispose(),n.geometry=ii(M.origins,[["arc",M.arcs,4],["uv",M.uv,2],["crest",M.crest,2]],M.indices),n.visible=M.indices.length>0,o.geometry.dispose(),r.geometry.dispose(),o.geometry=ii(d,[["uv",h,2],["stream",f,4],["sheet",m,2]],p),r.geometry=ii(g,[["launch",y,4],["sizePhase",S,2]]),o.visible=d.length>0,r.visible=g.length>0}return{root:a,set:c}}const Ep=.652,Nc=7,{min:jc,max:Io,ceil:Tp}=Math,tn=(e,t,a)=>a(e.x+e.dz*t,e.z-e.dx*t);function li(e,t){const a=[];for(let s=0;s<e.length;s++){if(!t(e[s]))continue;const o=s;for(;s+1<e.length&&t(e[s+1]);)s++;s>o&&a.push([o,s])}return a}function Ic(e,t,a,s=[],o=null){const n=Fd(e);if(!n.length)return{q:n,bridges:[],flats:[]};const r=e.width*.5,c=n[1].at,l=.59+.37*e.rise/100,i=r+(e.bridge===1?.05:.013),u=Tp(i/.2);for(const f of n){if(f.floor=t(f.x,f.z),f.hi=Io(f.floor,tn(f,-r*.9,t),tn(f,r*.9,t)),f.lo=jc(f.floor,tn(f,-r*.9,t),tn(f,r*.9,t)),f.free=!s.some(g=>g.covers(f.x,f.z,-.12)),f.wet=f.lo<a+.12&&f.free,f.y=f.hi+.044,!o||!f.free)continue;let m=a,p=f.hi;for(let g=-u;g<=u;g++){const y=i*g/u,S=a+tn(f,y,o),v=tn(f,y,t);p=Io(p,v),S>m&&S>v+.001&&(m=S)}f.bank=p,m>a&&(f.wet=!0,f.deck=Io(m+l,p+.044),f.y=Io(f.y,f.deck))}for(let f=1;f<n.length-1;f++)n[f].free&&n[f-1].wet&&n[f+1].wet&&(n[f].wet=!0);for(const[f,m]of li(n,p=>p.wet)){const p=(m-f)*c,g=a+l,y=Io(g,n[f].y),S=Io(g,n[m].y),v=jc(1,p/9.2)*e.rise*.01*[.33,1.42,1.84][e.bridge];for(let M=f;M<=m;M++){const x=(M-f)/(m-f);n[M].y=Io(n[M].y,y+(S-y)*x+4*x*(1-x)*v)}}for(const f of[1,-1])for(let m=f===1?1:n.length-2;m>=0&&m<n.length;m+=f){const p=n[m],g=n[m-f];if(!(!p.free||!g.free)&&(g.wet||g.ramp)){const y=g.y-c*.24;y>p.y&&(p.y=y,p.ramp=!0)}}const d=li(n,f=>f.free&&(f.wet||f.ramp)).map(([f,m])=>(f>0&&n[f-1].free&&f--,m+1<n.length&&n[m+1].free&&m++,[f,m]));for(const[f,m]of d){for(let p=f;p<=m;p++){const g=n[p];g.lifted=!0,o&&(g.hi=g.bank,g.y=Io(g.y,g.hi+.044))}for(let p=0;p<2;p++){const g=n.map(y=>y.y);for(let y=f+1;y<m;y++)n[y].y=Io(n[y].hi+.044,n[y].deck??-1/0,.25*g[y-1]+.5*g[y]+.25*g[y+1])}}const h=li(n,f=>f.free&&!f.lifted);for(const[f,m]of n.entries())!m.lifted&&e.paving===1&&(m.y=m.floor+.047),!m.lifted&&e.paving===2&&(m.y=m.hi+.098);return{q:n,bridges:d,flats:h}}const Rp=e=>wl(e).at(-1),Es=2048;function _p(e){const t=new it,a=new _t(new Float32Array(2*Es*3),3).setUsage(mt),s=new _t(new Float32Array(2*Es*3),3).setUsage(mt);t.setAttribute("position",a),t.setAttribute("color",s);const o=[];for(let l=0;l<Es-1;l++){const i=l*2;o.push(i,i+2,i+1,i+1,i+2,i+3)}t.setIndex(o);const n=new De(t,new zr({side:We,transparent:!0,opacity:.47,depthTest:!1,depthWrite:!1,vertexColors:!0,forceSinglePass:!0}));e.add(n),n.layers.set(1),n.visible=!1,n.frustumCulled=!1,n.renderOrder=9;const r=new Qe;function c(l,i){const u=Math.min(Es,l.length);n.visible=u>1,t.setDrawRange(0,6*Math.max(0,u-1));for(let d=0;d<u;d++){const h=l[d],f=h.dz*i,m=-h.dx*i;a.setXYZ(d*2,h.x-f,h.y+.065,h.z-m),a.setXYZ(d*2+1,h.x+f,h.y+.065,h.z+m),r.set(h.lifted?16767892:15335388),s.setXYZ(d*2,r.r,r.g,r.b),s.setXYZ(d*2+1,r.r,r.g,r.b)}a.needsUpdate=s.needsUpdate=!0}return{mesh:n,set:c}}function Np(e,t,a,s,o,n,r,c,l=null){const i=_p(e);let u=null,d=null,h,f=null,m=null;const p=()=>n().paths?.find(F=>F.id===f),g=()=>({...Pr,...n().wayStyle});function y(F=null,b=!1){f=F,c?.(f,b)}function S(){i.mesh.visible=!1,s.visible=!1,m=null}function v(){S(),y()}function M(F){const b=n(),w=p(),C={...g(),...F};r(w?{wayStyle:C,paths:b.paths.map(A=>A===w?{...A,...F}:A)}:{wayStyle:C}),S()}function x(){if(!p())return;const F=n().paths.filter(b=>b.id!==f);r({paths:F}),v()}function z(F){const b=n(),w=new ne;let C=1/0,A=null;for(const T of b.paths||[]){const{q:E}=Ic(T,o,b.level,[],b.springs?.length?l:null);for(const _ of E){w.set(_.x,_.y,_.z).project(t);const q=(w.x+1)*innerWidth*.5,$=(1-w.y)*innerHeight*.5;if(w.z>1||w.z<-1)continue;const U=T.width*.5;w.set(_.x+_.dz*U,_.y,_.z-_.dx*U).project(t);const O=Math.max(9,Math.hypot((w.x+1)*innerWidth*.5-q,(1-w.y)*innerHeight*.5-$)),Q=Math.hypot(q-F.clientX,$-F.clientY)/(O+5);Q<1&&Q<C&&(C=Q,A=T)}}return A}function k(F){m!==F&&(m=F,F?i.set(Ic(F,o,n().level,[],n().springs?.length?l:null).q,.5*F.width):i.mesh.visible=!1)}function D(F,b){if(!b){u||S();return}const w=g();if(s.position.copy(b),s.scale.setScalar(w.width*.5),s.visible=!0,s.material.color.set(b.y>n().level+(l?.(b.x,b.z)??0)+.16?16383999:16770730),!u){const T=mr(n().paths,[b.x,b.z])?.way;k(T||null);return}if(F.pointerId!==d)return;const C=[b.x,b.z];if(F.shiftKey&&(u.length=1),To(C,u.at(-1))<.142||u.length>=1350)return;u.push(C);const A=Ei(u,w.width);A.length>=2&&k({...w,points:A})}function P(F,b){u||!b||(S(),d=F.pointerId,a.setPointerCapture(d),a.dataset.edit="path",h=[F.clientX,F.clientY],u=[mc([b.x,b.z],n())])}function L(F,b=!1){if(!u||F&&F.pointerId!==d)return;const w=u;if(u=d=null,S(),delete a.dataset.edit,b)return;const C=n(),A=g();if(To(h,[F.clientX,F.clientY])<5){const _=z(F)??mr(C.paths,w[0])?.way;if(_){const{id:q,points:$,...U}=_;r({wayStyle:{...A,...U}}),y(q,!0)}else y();return}if(w.length<2)return;w[w.length-1]=mc(w.at(-1),C);const T=Ei(w,A.width);if(T.length<2||Rp(T)<.48)return;const E=(C.paths??[]).reduce((_,q)=>Math.max(_,q.id),0)+1;r({paths:[...C.paths??[],{id:E,points:T,...A}]}),y(E)}return{start:P,move:D,end:L,remove:x,change:M,hide:S,clear:v,sync(){m=null,f&&!p()&&v()},get active(){return!!u},get id(){return f}}}const xt=1.333;function Ua(e,t){const a=e.onBeforeCompile,s=e.customProgramCacheKey();e.customProgramCacheKey=()=>s+"|through-water",e.onBeforeCompile=(o,n)=>{a.call(e,o,n),o.uniforms.datum=t.sea,o.uniforms.coastal=t.beach,o.uniforms.waveScale=t.amp,o.uniforms.refractBed=t.refractBed,o.vertexShader=`uniform float datum,refractBed,coastal,waveScale;
`+o.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
      vec4 physical=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        physical=instanceMatrix*physical;
      #endif
      physical=modelMatrix*physical;
      // Do not lift the beach through a passing trough. Only the part
      // guaranteed to remain submerged is cached in apparent space.
      float basePlane=datum-.16*coastal*waveScale;
      float airHeight=cameraPosition.y-basePlane;
      float sub=basePlane-physical.y;
      if(refractBed>0. && sub>.0 && cameraPosition.y>datum){
        vec2 lateral=cameraPosition.xz-physical.xz;
        const float index2=${xt*xt};
        float k=dot(lateral,lateral)*(index2-1.);
        float d=sub/${xt};
        for(int i=0;i<4;i++){
          float h=airHeight+d;
          float r=inversesqrt(index2*h*h+k);
          float v=sub*r;
          d+=(v*h-d)/max(.001,1.-v*k*r*r);
        }
        float edge=32.-max(abs(physical.x),abs(physical.z));
        float w=smoothstep(.04,min(10.,.68+sub*1.14),edge)*refractBed;
        mvPosition+=viewMatrix[1]*((sub-d)*w);
        gl_Position=projectionMatrix*mvPosition;
      }`)}}const jp=`
  uniform float sea,time,river,speed;
  uniform sampler2D waves;
  attribute vec4 siteP;
  attribute vec3 rootP;
  varying float lit;
  void main(){
    float t=position.y+.5;
    float depth=sea-rootP.z;
    vec3 surface=texture2D(waves,(siteP.xy*2.5+80.5)/161.).xyz;
    vec2 shift=vec2(.11*sin(siteP.w+time*.6),.07*cos(2.37*siteP.w+time*.33));
    shift.y+=river*.17*speed;
    vec3 transformed=vec3(position.x,mix(rootP.z-.057,sea+surface.y,t),position.z);
    transformed.xz+=mix(rootP.xy,siteP.xy+surface.xz,t*(1.7-.7*t))+
        (shift+surface.xz)*sin(t*3.141593)*min(.85,depth);
    lit=(.83-.29*normal.x+.12*normal.z)*(.67+.33*t)*(.93+.07*cos(13.*siteP.w));
    #include <project_vertex>
  }
`,Ip=`
  uniform sampler2D zbuf;
  uniform vec2 res;
  uniform float day;
  varying float lit;
  void main(){
    if(texture2D(zbuf,gl_FragCoord.xy/res).r<gl_FragCoord.z)discard;
    gl_FragColor=vec4(vec3(.108,.131,.039)*lit*(.08+.96*day),.73);
  }
`,$p=`
  uniform sampler2D shore;
  uniform float sea,day,cloud,beam;
  uniform vec3 sun;
  attribute vec4 siteP,tintP;
  varying vec2 q;
  varying float shade;
  void main(){
    float h=max(.04,sea-tintP.w);
    vec2 p=siteP.xy-sun.xz*h*.68;
    float spread=1.04+.56*h;
    p+=position.xy*siteP.z*spread;
    float bed=texture2D(shore,p*(2.5/161.)+.5).r+sea;
    vec3 transformed=vec3(p.x,bed+.018,p.y);
    shade=.306*day*min(1.,beam)*(1.-cloud)*exp(-.51*h);
    q=position.xy;
    #include <project_vertex>
  }
`,Vp=`
  uniform vec2 res;
  uniform sampler2D zbuf;
  varying vec2 q;
  varying float shade;
  void main(){
     float value=shade*(1.-smoothstep(.21,1.,dot(q,q)));
     if(value<.006||texture2D(zbuf,gl_FragCoord.xy/res).r<gl_FragCoord.z-.00004)discard;
     gl_FragColor=vec4(0.,0.,0.,value);
  }
`;function Up(e,t,a){const s=new Ko;function o(n,r,c){const l=new uo().copy(n);for(const[d,h]of Object.entries(t))l.setAttribute(d,h);l.instanceCount=0;const i=new je({uniforms:e,vertexShader:r,fragmentShader:c,side:We});Ua(i,e);const u=new De(l,i);return u.frustumCulled=!1,u.layers.set(1),s.add(u),u}return o(new qi(a?.009:.006,.009,1,5,6,!0),jp,Ip),a||(o(new Pt(2,2,2,2),$p,Vp).renderOrder=-3),s}const Yn=256,ra=Yn*Yn,ci=(e,t)=>(t&255)<<8|e&255,ka=e=>Math.min(1,Math.max(0,e));function Wp(){let e=6205;function t(){return e=Math.imul(e,1664525)+1013904223>>>0,(e>>>8)/16777216}const a=new Uint8Array(ra*8),s=new Float32Array(ra).fill(20);for(const[i,u,d]of[[12,5,320],[5,2.4,950],[2.5,1.1,3900],[1.2,.7,10900]])for(let h=0;h<d;h++){const f=Math.floor(t()*Yn),m=Math.floor(t()*Yn),p=Math.min(s[ci(f,m)]-.1,u+(i-u)*t());if(p<u)continue;const g=Math.ceil(p+i+.1),y=.43+.57*t();for(let S=-g;S<=g;S++)for(let v=-g;v<=g;v++){const M=ci(f+v,m+S),z=Math.sqrt(S*S+v*v)-p;if(z>=s[M]||(s[M]=z,z>1.1))continue;const k=M*4,D=ka(1+z/(.55+.12*p)),P=Math.max(1,p);a[k]=Math.round(255*D),a[k+1]=Math.round(255*ka(.5+.5*v/P)),a[k+2]=Math.round(255*ka(.5+.5*S/P)),a[k+3]=Math.round(255*y*ka(.65-z))}}for(let i=0;i<ra;i++)s[i]>1.1&&(a[i*4]=255,a[i*4+1]=a[i*4+2]=128);const o=s.fill(1/0),n=new Float32Array(ra).fill(1/0),r=new Float32Array(ra),c=new Float32Array(ra),l=Yn/8;for(let i=0;i<8;i++)for(let u=0;u<8;u++){const d=(u+.1+.8*t())*l,h=(i+.1+.8*t())*l,f=t()*.42*l,m=t(),p=Math.floor(d),g=Math.floor(h);for(let y=g-2*l;y<=g+2*l;y++)for(let S=p-2*l;S<=p+2*l;S++){const v=ci(S,y),M=Math.sqrt((S-d)**2+(y-h)**2)-f;M<o[v]?(n[v]=o[v],o[v]=M,r[v]=m,c[v]=f):M<n[v]&&(n[v]=M)}}for(let i=0;i<ra;i++){const u=4*i,d=4*ra+u,h=(n[i]-o[i])/l;a[d]=Math.round(255*ka(h)),a[d+1]=Math.round(255*r[i]),a[d+2]=Math.round(255*ka((o[i]+c[i])/l)),a[d+3]=Math.round(255*ka(1.34-12*h))}return a}function $c(e,t=!1){let a=e;t&&(a=new Uint8Array(3*e.length),a.set(e),a.set(Wp(),e.length));const s=new Rf(a,256,256,t?3:1);return s.wrapS=s.wrapT=ko,s.magFilter=bt,s.minFilter=Et,s.generateMipmaps=!0,s.needsUpdate=!0,s}const Bp=`
 uniform highp sampler2DArray seaPatterns;
 vec4 seaNoise(vec2 uv){return texture(seaPatterns,vec3(uv,0.));}
 vec4 seaNoise(vec2 uv,float lod){return textureLod(seaPatterns,vec3(uv,0.),lod);}
`,Op=`
void beachWash(inout vec3 col,inout float foam,vec2 q,vec3 sight,float footprint,
 float column,float pitch,float influence,float stage,float phase,float energy,float lux,vec2 axis,
 vec4 pores,float grain,float lift){
   // The top of an object that displaces the sand is above the floor.
   // The optical distance changes along its flank. Use that information
   // to turn the flow and leave the crown dry at low water.
   float skin=1.-smoothstep(.005,.062,column);
   float solid=smoothstep(.011,.058,lift)*(1.-smoothstep(.028,.155,column));
   float micro=1.-smoothstep(.004,.024,footprint);
   // Convert optical thickness to an approximate distance from the
   // contact. This keeps a film on a very flat beach narrow in metres.
   float slope=clamp(.055+.90*pitch,.083,.9);
   float path=column/slope;
   float advancing=.5+.5*cos(phase);
   float back=(1.-advancing)*(.25+.75*stage);
   float chase=.038*sin(phase)+.014*sin(phase*2.-.72);
   vec2 travel=axis*(chase+back*.016);
   vec2 wind=q+travel*(.46-.31*solid);
   vec4 eddy=seaNoise((wind*39.4+.41*pores.a)/256.,log2(max(1.,36.*footprint)));
   float lobe=smoothstep(.22,.74,.57*pores.a+.21*grain+.22*eddy.g);
   float swell=mix(.56,1.56,eddy.b);
   float ease=mix(.013,.010,solid)*swell;
   float lineDistance=abs(path-ease*(.36+.56*lobe+.31*eddy.a));
   float width=ease*(.51+1.22*lobe+.33*eddy.r)+.59*footprint;
   float line=1.-smoothstep(.0,width,lineDistance);
   // Follow the excursion of the wash. Cells in contact with stone
   // travel less than those in front. Eddies wrinkle the drawn films.
   vec2 p=q+travel*(.88-.62*solid)+.060*(pores.xy-.5);
   vec4 lace=textureLod(seaPatterns,vec3(p*1.03,2.),max(.0,log2(max(.01,218.*footprint))));
   float fold=mix(lace.a,1.-smoothstep(.009,.17,lace.r),.34);
   float slab=smoothstep(.23,.82,foam+.24*(pores.z-.5));
   float vents=smoothstep(.18,.69,lace.r+.31*(lace.g-.5)+.34*(pores.g-.5));
   float matting=clamp(.084+.8*slab-1.11*vents+.38*fold,.012,1.);
   float envelope=smoothstep(.0,.32,foam);
   float air=energy*clamp(.74*line+.33*fold+.21*stage,.0,1.2);
   float mist=foam*matting*.86+air*envelope*.36;
   float flange=energy*line*(.36+.44*solid+.19*stage)*(.11+.68*eddy.r+.3*lobe);
   float dispersal=1.-smoothstep(.0,.0013,column);
   mist=mix(mist,air*.043+min(foam,.32)*matting*.39,solid);
   float thickness=mix(.30,1.,smoothstep(.23,.68,.37*eddy.r+.51*pores.g+.12*grain));
   float tail=(1.-smoothstep(.012,.049,path))*solid;
   float wetTail=energy*tail*smoothstep(.32,.68,.59*pores.y+.41*eddy.g);
   float white=min(.88,(mist*thickness+flange+.49*wetTail)*(1.-dispersal));
   float gloss=0.;
   if(micro>.0 && white>.001) {
      // At the last few centimetres the rounded films carry a reflection.
      // Their centres expose the actual refracted scene under the foam.
      vec2 u=(wind+.015*(pores.xy-.5)+.0053*(eddy.rb-.5)) * 5.3;
      vec4 cap=textureLod(seaPatterns,vec3(u,1.),log2(max(1.,847.*footprint)));
      float large=1.-smoothstep(.18,.62,.65*pores.b+.35*eddy.g);
      float lod=log2(max(1.,2410.*footprint));
      vec4 small=textureLod(seaPatterns,vec3(mat2(1.82,-2.14,2.14,1.82)*u,1.),lod);
      float mid=(.31+.69*large)*smoothstep(.23,.88,cap.a+cap.r*.8);
      float pore=mix(small.r,.71*cap.r+.29*small.r,mid);
      pore*=mix(.53,1.24,cap.r);
      cap=mix(small,cap,mix(.09,.89,large));
      vec2 normal=cap.gb*2.-1.;
      vec3 dome=normalize(vec3(normal.x,sqrt(max(.05,1.-dot(normal,normal))),normal.y));
      float splint=max(.0,dot(dome,normalize(sun+sight+vec3(.0,.0001,.0))));
      float gleam=pow(splint,45.)*cap.a;
      gloss=white*micro*cap.a*(.03+3.04*gleam)*(.31+.69*day);
      white=clamp(white*mix(1.,.04+1.72*pore,micro),0.,.95);
   }
   float fade=influence*(1.-smoothstep(.026,.078,footprint));
   float wet=(.16*skin+.42*solid)*(.41+.59*stage);
   float stripe=(.5+.5*pores.r)*exp(-lineDistance*530.);
   gloss+=stripe*(.086+.15*eddy.b)*energy*(1.-dispersal);
   col=col*mix(vec3(1.),vec3(1.04,.89,.77)*(1.-wet),fade*(1.-smoothstep(.06,.27,column)))
          +vec3(1.,.98,.93)*lux*gloss*fade;
   foam=mix(foam,white,fade);
}
`,Ln=8,Ts=7,U1={gravel:2.55,shoots:5.7,wood:1.55},fi=128,Qi=256,Vc=2.65,Uc=e=>e.type<2&&e.bed<2;function Hp(){const e=new Float32Array(4),t=new no(e,1,1,vn,Va);t.needsUpdate=!0;function a(s){const o=s||e;if(t.image.data===o)return;const n=s?Qi:1,r=o.length/(n*4);t.image.height!==r&&t.dispose(),t.image={data:o,width:n,height:r},t.needsUpdate=!0}return{map:t,update:a}}const Gp=`
 varying float clastFocal;
 uniform highp sampler2D clasts;
 vec4 clastFetch(int i){
   return texelFetch(clasts,ivec2(i%${Qi},i/${Qi}),0);
 }
 // Distances in ellipsoid space. The angular diameter of the stone seen
 // from a grain drives the loss of skylight. A separate ray tests whether
 // this grain can see the sun. Keep each term in its own lighting pass.
 vec2 clastLight(vec3 p,vec3 sun,float footprint,float gain){
   if(gain<=0.||textureSize(clasts,0).x==1)return vec2(1.);
   ivec2 cell=clamp(ivec2(floor((p.xz+32.)*${fi/64}.)),ivec2(0),ivec2(${fi-1}));
   int key=cell.y*${fi}+cell.x;
   vec4 limits=clastFetch(key>>1);
   ivec2 range=ivec2((key&1)==0?limits.xy:limits.zw);
   vec2 blocked=vec2(0.);
   for(int i=range.x;i<range.y;i++){
     int link=int(clastFetch(i>>2)[i&3]);
     int start=abs(link);
     vec4 x=clastFetch(start),y=clastFetch(start+1),z=clastFetch(start+2);
     mat3 axes=mat3(x.xyz,y.xyz,z.xyz);
     vec3 centre=vec3(x.w,y.w,z.w);
     float fade=1.;
     if(link<0){
       float axial=-(viewMatrix*vec4(centre,1.)).z;
       float width=2./length(x.xz);
       fade=smoothstep(${U1.gravel},5.2,width*clastFocal/max(.1,axial));
       if(fade==0.)continue;
       centre.y-=1.76*(1.-fade)/y.y;
     }
     vec3 q=(p-centre)*axes;
     float d=length(q);
     if(d>=${Vc})continue;
     float edge=min(.48,footprint*length(y.xyz)*.56);
     float blur=1.-smoothstep(.09,.65,edge);
     float sky=1.-smoothstep(.90-edge,1.52+edge,d);
     vec3 beam=normalize(sun*axes);
     float reach=max(0.,-dot(q,beam));
     float width=.047+.12*reach+edge;
     float umbra=1.-smoothstep(.99-width,.99+width,length(q+beam*reach));
     umbra*=1.-smoothstep(1.98,${Vc},d);
     blocked=max(blocked,vec2(umbra,sky)*(fade*blur));
   }
   return vec2(1.)-gain*blocked*vec2(.98,.77);
 }
`,Yp=`
uniform float beach;
uniform sampler2D sedimentMap;
uniform vec3 sandSun;
uniform vec2 sandWind;

vec2 firstGrain(vec2 uv,vec2 span,vec2 dx,vec2 dy) {
  // At z=1 the ray is clear of the tallest grain. At z=0 it is buried.
  // Stop at the first change of sign and interpolate the two distances.
  float last=1.;
  float gap=1.-textureGrad(sedimentMap,uv+.47*span,dx,dy).b;
  for(int i=1;i<=5;i++){
    float z=1.-.2*float(i);
    float side=z-textureGrad(sedimentMap,uv+(z-.53)*span,dx,dy).b;
    if(side<=0.){
      float top=mix(z,last,clamp(-side/max(.0001,gap-side),0.,1.));
      return uv+(top-.53)*span;
    }
    last=z;
    gap=side;
  }
  return uv-.53*span;
}

// A line of shallow, staggered impressions on both sides of a furrow.
// Separate row and stride coordinates so the feet follow a meander even
// when it bends. Fade each row before reaching a cell boundary.
vec2 imprints(vec2 p,float pixel,float wet){
  float sharp=(1.-smoothstep(.0012,.0048,pixel))*(1.-smoothstep(.55,.91,wet));
  if(sharp<=0.)return vec2(0.);
  vec2 path=mat2(.8,.6,-.6,.8)*p;
  float row=floor(path.y/.73);
  float phase=hash(vec2(row,1.71))*6.28;
  float x=path.x+.27*phase;
  float pathY=.73*(row+.5)+.095*sin(4.49*x+phase)+.055*sin(7.*x-phase);
  float y=path.y-pathY;
  if(abs(y)>.035)return vec2(0.);
  sharp*=smoothstep(-.75,.39,cos(x*4.6-.42*phase))*(.82+.18*cos(x*15.3+phase));
  float s=x*66.+1.9*sin(6.7*x)+.85*sin(24.6*x)+.4*step(0.,y);
  float side=hash(vec2(floor(s),row-.77+.43*sign(y)));
  vec2 loc=vec2(fract(s)-.5,abs(y)-(.008+.005*side));
  float r=length(vec2(loc.x*3.71,loc.y*293.-.93*loc.x));
  float pit=1.-smoothstep(.44,1.24,r);
  float lip=1.-smoothstep(.05,.42,abs(r-1.4));
  float trail=1.-smoothstep(.0002,.0041,abs(y+.0013*sin(x*98.)));
  float depth=.58+.42*smoothstep(.03,.33,side);
  return sharp*vec2(depth*pit+.41*trail,depth*lip);
}

void limestone(vec3 point,vec3 N,vec2 dx,vec2 dy,float wet,float band,
               vec3 field,float shelter,inout vec3 sand,inout float height,out float lit,
               out float glaze) {
  lit=1.;
  glaze=0.;
  float pixel=max(length(dx),length(dy));
  float power=band*min(1.,grainPower)*(1.-smoothstep(.012,.036,pixel));
  if(power<=0.)return;

  // A low asymmetric drift, with intermittent crests. Its phase belongs
  // to the sand, not the camera. Wind and relief only comb dry patches.
  vec2 q=point.xz+seed*vec2(.031,.017);
  vec2 flow=vec2(dot(q,sandWind),dot(q,vec2(-sandWind.y,sandWind.x)));
  float bar=39.*flow.x+2.15*sin(3.55*flow.y+field.x)+5.2*field.y+3.1*field.x;
  float dry=(1.-wet)*(.4+.6*smoothstep(.22,.62,field.x+.38*field.y));
  float fork=bar*1.17-.96*flow.y+4.*field.x;
  float divide=.77*smoothstep(.28,.64,field.y+.13*sin(3.2*flow.y));
  float ridge=.71*mix(sin(bar),sin(fork),divide)+.22*sin(2.*bar-.68);

  float swell=(1.-smoothstep(.006,.026,pixel))*dry;
  vec2 track=imprints(q,pixel,wet)*(1.-smoothstep(.05,.46,shelter));
  height+=power*(.0095*swell*ridge-.0038*track.x+.0016*track.y);

  const mat2 axes=mat2(2.4,1.8,-1.8,2.4);
  vec2 u=axes*(q+.008*field.zy), ux=axes*dx, uy=axes*dy;
  float resolve=1.-smoothstep(.0012,.0046,pixel);
  float relief=.00315*(1.-.35*wet);
  if(resolve>0.){
    vec3 V=normalize(cameraPosition-point);
    vec2 span=axes*V.xz*(resolve*relief/max(.37,dot(V,N)));
    u=firstGrain(u,span,ux,uy);
  }
  vec3 bits=textureGrad(sedimentMap,u,ux,uy).rgb;
  vec3 warm=vec3(.092,-.088,-.41)*(bits.g-.42);
  vec3 fine=textureGrad(sedimentMap,q*7.,dx*7.,dy*7.).rgb;
  vec3 tone=mix(vec3(.79,.664,.51),vec3(.505,.334,.208),wet);
  vec3 albedo=mix(sand,tone,.52)*vec3(1.,.992,.98);
  albedo*=max(vec3(.062),.835+(.94-.28*wet)*(bits.r-.636)+warm+.52*(bits.b-.534)+.52*(fine.r-.637));
  albedo*=1.+swell*(.083*ridge-.055);
  albedo*=(1.-.057*wet)*(1.-.69*track.x+.235*track.y);
  height+=power*relief*(bits.b-.53);
  glaze=power*(.34+.66*wet)*(.21+.79*smoothstep(.41,.84,bits.b));

  // Broken shell grit. A change in the thickness of the fine layer
  // first reveals the tip of a chip, then its sides and darker foot.
  const mat2 drift=mat2(.91,-.51,.51,.91);
  vec2 uv=drift*(q+.016*field.zy);
  vec2 gx=drift*dx, gy=drift*dy;
  float line=1.-smoothstep(.0,.39,abs(wet-.52));
  float infill=clamp(.65-.31*line+.42*(field.z-.5),.16,.85);
  float chip=textureGrad(sedimentMap,uv,gx,gy).a;
  vec2 sunward=drift*sandSun.xz*(.009/max(.21,dot(sandSun,N)));
  float blocker=textureGrad(sedimentMap,uv+.175*sunward,gx,gy).a;
  float rise=max(0.,chip-infill);
  float deposit=smoothstep(.0,.16,rise);
  float iron=textureGrad(noiseMap,q*.16,dx*.16,dy*.16).g;
  vec3 broken=mix(vec3(.80,.73,.60),vec3(.428,.196,.073),smoothstep(.40,.58,iron));
  broken=mix(broken,vec3(.056,.044,.036),smoothstep(.63,.77,iron));
  vec2 lip=sunward*inversesqrt(max(1.e-7,dot(sunward,sunward)));
  float tip=textureGrad(sedimentMap,uv+.0018*lip,gx,gy).a;
  broken*=(.37+.735*chip)*(.78+.36*bits.r)*clamp(1.+.84*(chip-tip),.53,1.57);
  float foot=smoothstep(infill-.08,infill+.07,chip)*(1.-deposit);
  albedo=mix(albedo*(1.-foot*.43),broken,deposit);
  height+=power*rise*.010;
  lit-=power*.94*smoothstep(.0,.14,blocker-max(chip,infill)-.12);
  // Small-scale self-shadow attenuates only the direct sun. Leave the
  // hemisphere intact in the protected side of each pore.
  if(resolve>0. && sandSun.y>0.){
    vec2 ray=axes*sandSun.xz*(relief/max(.16,dot(sandSun,N)));
    float a=textureGrad(sedimentMap,u+.19*ray,ux,uy).b-bits.b-.19;
    float b=textureGrad(sedimentMap,u+.43*ray,ux,uy).b-bits.b-.43;
    lit*=1.-power*resolve*.83*smoothstep(.005,.15,max(a,b));
  }
  sand=mix(sand,albedo,power);
}
`,Xp=`
uniform vec4 hiddenSetts[3];
// A deliberate change of stone. Measurements in metres, contours cut into
// the block. Resolve lettering only when the camera is close enough.
float luckyShape(vec2 p,int kind) {
 if(kind==0) {
   // Two lobes flow into a tapered lower point.
   p.x=abs(p.x);
   float roundTop=length(p-vec2(.014,.012))-.018;
   return min(roundTop,max(.818*p.x-.576*p.y-.0202,p.y-.012));
 }
 if(kind==1){
   float a=atan(p.x,p.y+.0000001);
   a=abs(mod(a+.628319,1.256637)-.628319);
   vec2 r=vec2(sin(a),cos(a))*length(p);
   return dot(r-vec2(0.,.037),vec2(.915,.404));
 }
 return (abs(p.x)*1.21+abs(p.y)-.035)*.67;
}
void incisions(vec2 q,float px,vec3 chips,inout vec3 dye,inout float height){
 if(px>.027)return;
 for(int k=0;k<3;k++){
   vec4 m=hiddenSetts[k];
   vec2 v=q-m.xy;
   if(dot(v,v)>.004)continue;
   vec2 p=vec2(dot(v,vec2(-m.w,m.z)),dot(v,m.zw));
   // In the photographs the pink stone nearly fills one sett. Its
   // rounded arris sits against a bed of compacted grey grit. The other
   // two cuts are slimmer stars of paler mineral, with no coloured glaze.
   float size=k==0?1.48:1.15;
   float d=luckyShape(p/size,k)*size+.0017*chips.x+.0013*chips.y;
   float a=max(.0004,.31*px);
   float heart=k==0?1.:0.;
   float inlay=1.-smoothstep(-a,a,d);
   float edge=1.-smoothstep(.00035-a,.0018+.0016*heart+a,abs(d));
   float roll=1.-smoothstep(.0012,.0049+.0013*heart+a,abs(d));
   float opacity=1.-smoothstep(.005,.026,px);
   vec3 tint=k==0?vec3(.445,.261,.227):k==1?vec3(.425,.411,.365):vec3(.347,.39,.39);
   float value=dot(dye,vec3(.22,.69,.09));
   tint*=.39+2.03*value+.14*chips.z;
   dye=mix(dye,tint,inlay*opacity);
   vec3 seam=vec3(.059,.053,.048)*(.98+.46*chips.r+.77*chips.b);
   dye=mix(dye,seam,(.68*edge+.23*roll)*opacity);
   height+=(.0012*inlay-.0018*edge-.002*roll)*opacity;
 }
}

vec4 fanPaving(vec2 q,float margin,vec3 fine,vec3 grit,float sunken,float station){
 vec2 pixel=fwidth(q);
 float px=length(pixel);
 float visible=1.-smoothstep(.049,.161,px);
 vec3 spice=texture2D(noiseMap,q*109./256.).rgb-.5;
 vec3 quartz=texture2D(noiseMap,(q*221.+127.)/256.).rgb-.5;
 vec2 v=(q.yx+vec2(.004)*spice.rg+vec2(.012)*fine.zy-.006)/${Ep};
 float row=floor(v.y);
 vec2 center=vec2(2.*floor(.5*(v.x-mod(row,2.)+1.))+mod(row,2.),row);
 vec2 p=v-center;
 float dir=p.x<0.?-1.:1.;
 vec2 lower=vec2(p.x-dir,p.y+1.);
 if(dot(lower,lower)<2.){
    center+=vec2(dir,-1.);
    p=lower;
 }
 float radius=length(p)*${Nc/Math.SQRT2};
 float ring=min(${Nc-1}.,floor(radius));
 float blocks=floor((ring+.5)*6.2831853+.5);
 float arc=atan(p.x,max(p.y,.00001))*blocks*.15915494+mod(ring,2.)*.5+.25;
 vec2 id=vec2(23.*center.x+ring,101.*center.y+floor(arc));
 float stone=hash(id+17.27);
 float hue=hash(id+46.35);
 vec2 d=abs(fract(vec2(arc,radius))-.5);
 // Chamfer the corners before the split in the granite.
 vec2 corner=max(d-.364,0.);
 float joint=.136-length(corner)+.014*spice.y+.024*spice.z+.012*quartz.x;
 float bevel=clamp(.65*px/.131,.004,.23);
 float cut=1.-smoothstep(.002-bevel,.033+bevel,joint);
 float inside=smoothstep(.011,.082+bevel,joint);
 float mottling=.44*spice.r+.39*quartz.g+.23*(grit.x-.5)+.31*(grit.z-.5);
 float fleck=smoothstep(.31,.52,spice.z+.43*quartz.r+.21*spice.r);
 float silica=1.-smoothstep(-.56,-.39,spice.r+.3*quartz.g);
 float n=.5+visible*(stone-.5);
 vec3 settle=mix(vec3(.223,.227,.232),vec3(.418,.377,.318),n);
 settle+=vec3(.032,.016,-.025)*visible*(hue-.5);
 settle*=.93+(.19*fleck-.29*silica)+mottling*.65;
 vec3 mortar=vec3(.056,.05,.043)*(.94+.26*spice.g);
 float seam=mix(.123,cut,visible);
 settle=mix(settle,mortar,seam);
 float y=visible*(.005*stone+.005*inside-.002*cut)+.0023*mottling+.001*quartz.r;
 // Near the edge two narrow rows of long granite stones run beside a dark runnel.
 float m=margin;
 float divisions=station*1.53;
 float slot=abs(fract(divisions+.5)-.5);
 float sep=(1.-smoothstep(.002,.012+px,slot))*(1.-smoothstep(.031,.153,px));
 float lip=abs(m-.042);
 float border=1.-smoothstep(.164,.178+px,lip);
 float trough=1.-smoothstep(.038,.05+px,lip);
 vec3 kerb=vec3(.332,.315,.29)*(.812+.32*grit.b+.25*spice.g+.21*quartz.b);
 
 kerb*=1.-.52*sep;
 kerb=mix(kerb,vec3(.064,.061,.053)*(.62+grit.r)+vec3(.145,.141,.129)*fleck,trough);
 settle=mix(settle,kerb,border);
 y+=.008*border-.008*border*sep-.025*trough;
 float outside=1.-smoothstep(-.153,-.106+px,m);
 float moss=smoothstep(.54,.65,.56*grit.z+.44*fine.x+.21*spice.x);
 vec3 pebble=mix(vec3(.358,.338,.299),vec3(.093,.131,.029),moss);
 pebble*=.64+.58*grit.r+.38*spice.g+.26*quartz.b;
 settle=mix(settle,pebble,outside);
 y+=outside*(.007*grit.y+.012*moss+.004*spice.g);
 // Each sample has an explicit footprint even in a divergent fragment
 // group. Preserve dark mica specks alongside the larger quartz grains.
 vec3 chips=spice;
 if(px<.009){
    vec3 grain=textureLod(noiseMap,mat2(.91,.42,-.42,.91)*q*(623./256.),max(0.,log2(px*371.))).rgb-.5;
    vec3 sand=textureLod(noiseMap,q*(1433./256.)+.17,max(0.,log2(px*872.))).gbr-.5;
    float near=1.-smoothstep(.0013,.0089,px);
    float mica=smoothstep(.22,.43,grain.g+.43*quartz.r+.33*sand.r);
    float crystal=smoothstep(.225,.52,grain.b+.49*quartz.b+.33*sand.g);
    float pits=.69*grain.r+.49*sand.r+.22*sand.b;
    settle*=1.+near*(pits-.51*mica+.48*crystal);
    settle+=near*vec3(.024,.024,.021)*crystal;
    y+=near*(.00097*pits-.00034*mica+.00024*crystal);
    chips+=near*(grain+.45*sand);
 }
 incisions(q,px,chips,settle,y);
 return vec4(settle*(1.-.39*sunken),y);
}
`;function Zp(){let a=new Float32Array(262144),s=46843;for(let l=0;l<262144;l++)s=Math.imul(s,1664525)+1013904223>>>0,a[l]=s/4294967296-.5;const o=new Uint8ClampedArray(262144*4);let n=new Float32Array(262144);const r=(l,i,u)=>{for(let d=0;d<262144;d++){const h=d&63*l,f=a[d-l+(h===0?64*l:0)],m=a[d+l-(h===63*l?64*l:0)];i?o[4*d+u]=128+206*(m-f):n[d]=.6*a[d]+.2*(f+m)}i||([n,a]=[a,n])};r(1,!1),r(64,!1),r(4096,!1),r(1,!0,0),r(64,!0,1),r(4096,!0,2);for(let l=0;l<262144;l++)o[4*l+3]=128+334*a[l];const c=new L0(new Uint8Array(o.buffer),64,64,64);return c.wrapS=c.wrapT=c.wrapR=ko,c.magFilter=bt,c.minFilter=Et,c.generateMipmaps=!0,c.needsUpdate=!0,c}const Ll=`
uniform highp sampler3D slopes;
vec3 mineralNormal(vec3 p,vec3 N,float strength){
  vec3 zero=vec3(128./255.);
  // Orthogonal change of axes between scales. Convert the second gradient
  // back to the same space before adding. Project onto the tangent plane.
  const mat3 turn=mat3(.36,.8,-.48,-.48,.6,.64,.8,.0,.6);
  vec3 low=texture(slopes,p*.237).rgb-zero;
  vec3 high=texture(slopes,(turn*p)*.915).rgb-zero;
  vec3 g=mat3(viewMatrix)*(.67*low+(high*turn));
  g-=N*dot(g,N);
  return normalize(N-g*grainPower*strength);
}
`;function Kp(e,t,a,s){let n,r,c,l=!0;return a.snowMap={value:null},(i,u)=>{if(l||=i,!u||!l)return;n||(r=new fl(-32,32,32,-32,0,96),r.position.set(0,56,0),r.up.set(0,0,-1),r.lookAt(0,0,0),c=new A0({side:We,colorWrite:!1}),n=new $e(1536,1536,{format:Ao,depthTexture:new pa(1536,1536,ts)}));const d=t.overrideMaterial,h=e.getRenderTarget(),f=e.shadowMap.needsUpdate;e.shadowMap.needsUpdate=!1;try{s(!1),t.overrideMaterial=c,e.setRenderTarget(n),e.render(t,r),a.snowMap.value=n.depthTexture,l=!1}finally{s(!0),t.overrideMaterial=d,e.setRenderTarget(h),e.shadowMap.needsUpdate=f}}}function ns(e,t){e.season=t.season||{value:0},e.snow=t.snow||{value:0},e.snowMap=t.snowMap||{value:null}}const ss=`
uniform sampler2D snowMap;
uniform float season, snow;
float exposedSnow(vec2 uv, float limit){
 return step(limit,texture2D(snowMap,uv).r);
}
float settle(vec3 p,float y,float fleck,float mottling,float level,bool ground){
  if(snow<.002 || p.y<=level || y<.15)return 0.;
  // The roof may be 20 cm above a sill. A simple slope mask would also
  // coat the floors, the windowsills under the eave and furniture inside.
  vec2 uv=vec2(p.x,-p.z)/64.+.5;
  float drop=56.-96.*texture2D(snowMap,uv).r-p.y;
  float clear=1.-smoothstep(.055,.105,drop);
  if(ground){
    // Wind and melt break the dead-straight silhouette projected by an
    // overhang. Keep the terrace itself sheltered, sample only the ground.
    vec2 spread=vec2(.285,.116)*(.38+snow)/64.;
    vec2 across=vec2(-spread.y,spread.x);
    vec2 q=uv+.27*vec2(fleck-.5,mottling-.5)/64.;
    float limit=(56.-p.y-.34)/96.;
    float open=exposedSnow(q+spread,limit)+exposedSnow(q-spread,limit)+
               exposedSnow(q+across,limit)+exposedSnow(q-across,limit)+
               exposedSnow(q+spread+across,limit)+exposedSnow(q-spread-across,limit)+
               exposedSnow(q+spread-across,limit)+exposedSnow(q-spread+across,limit);
    clear=mix(clear,open*.125,.85);
    clear=smoothstep(.04,.91,clear+(.13+.27*(1.-snow))*(mottling-.5));
  }
  float dry=smoothstep(.02,.23,p.y-level+.085*(mottling-.5));
  float threshold=.23+.47*(1.-y)+.34*(mottling-.5)+.19*(fleck-.5);
  return clear*dry*smoothstep(.26,.65,y+.09*(fleck-.5))*
    smoothstep(0.,.12,snow)*smoothstep(threshold-.16,threshold+.14,snow);
}
float driftCover(vec3 p,float y,float fleck,float mottling,float level){
  return settle(p,y,fleck,mottling,level,false);
}
vec3 firn(float fleck,float mottling){
 return mix(vec3(.693,.756,.827),vec3(.895,.928,.967),.63*mottling+.37*fleck);
}
`,{hypot:di,exp:Qp,min:An,max:ui,floor:Rs,ceil:pi}=Math;function Jp(e,t,a,s=161){const o=64/(s-1);let n=0,r=0;for(let c=2;c<e.length;c+=4)e[c]=e[c+1]=0;if(!t||!a.length)return{active:n,altered:r};for(const[c,l,i,u]of a){const d=(c+32)/o,h=(l+32)/o;if(d<0||h<0||d>=s-1||h>=s-1)continue;const f=Rs(d)+s*Rs(h),m=d%1,p=h%1;let g=0,y=0;for(let P=0;P<4;P++){const L=(P&1?m:1-m)*(P&2?p:1-p),F=4*(f+(P&1)+(P&2?s:0));g+=t[F]*L,y+=t[F+1]*L}const S=di(g,y);if(S<.035||i<.34)continue;const v=An(1,ui(0,1.04+u/(i*.54)));if(v<=0)continue;const M=v*An(1.14,i/.84)*S,x=g/S,z=y/S,k=.42+.1*v,D=pi(3.2*i/o)+1;n++;for(let P=ui(0,Rs(h)-D);P<=An(s-1,pi(h)+D);P++)for(let L=ui(0,Rs(d)-D);L<=An(s-1,pi(d)+D);L++){const F=(L+s*P)*4;if(t[F+3]<=0)continue;const b=(L-d)*o/i,w=(P-h)*o/i,C=b*x+w*z,A=w*x-b*z;if(C<-1.65||C>3.18||Math.abs(A)>1.82)continue;const T=C<.34?.6:.97,E=(C-.34)/T,_=A/k,q=M*Qp(-.5*(E*E+_*_)),$=-1.24*q*(1-_*_),U=-1.24*q*A*E/T;e[F+2]+=$*x-U*z,e[F+3]+=$*z+U*x}}for(let c=0;c<e.length;c+=4){let l=e[c+2],i=e[c+3];const u=di(l,i);if(!u)continue;const d=t[c],h=t[c+1],f=An(1,1.2*di(d,h)/u);e[c+2]=l*f,e[c+3]=i*f,f*u>.01&&r++}return{active:n,altered:r}}const rs=`
uniform float vortices;
vec2 threadVelocity(vec2 q,vec2 flowHere,vec2 delta,float clock){
  float deficit=length(delta);
  if(deficit<.002||vortices<.001)return flowHere;
  vec2 axis=flowHere/max(.02,length(flowHere));
  float s=-q.y+.12*dot(q,axis);
  float phase=3.15*s-clock*3.47+sin(dot(q,vec2(1.1,1.6))+.41*clock);
  return flowHere+vortices*(delta+.23*vec2(-axis.y,axis.x)*deficit*sin(phase));
}
`,e2=`
#ifndef WALL
vec3 crestTraces(vec2 q,float y){
 float h=y/max(.034,amp);
 vec3 colour=mix(vec3(.008,.025,.089),vec3(.008,.24,.35),smoothstep(-.86,.13,h));
 colour=mix(colour,vec3(.035,.77,.62),smoothstep(.0,.54,h));
 colour=mix(colour,vec3(1.,.71,.23),smoothstep(.42,1.19,h));
 float z=h*4.;
 float distance=abs(fract(z+.5)-.5);
 float w=fwidth(z);
 float lines=(1.-smoothstep(.01,.025+w,distance))*(1.-smoothstep(.36,.8,w));
 float gloss=.65+.35*clamp(.65+dot(normalize(cross(dFdx(pos),dFdy(pos))),sun),.0,1.);
 // Rivela owns the otherwise idle land sampler, including at sea.
 float foam=1.-texture2D(reflectedLand,q/85.).w;
 return colour*gloss+vec3(.18,.42,.49)*lines*smoothstep(.002,.021,w)+smoothstep(.20,.41,foam)*.36;
}
#endif
`;function t2(e,t){const a=new $e(512,512,{depthBuffer:!1}),s=new De(new Pt(2,2),new je({depthTest:!1,depthWrite:!1,uniforms:t,vertexShader:"varying vec2 world;void main(){world=position.xy*32.;gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:`
    varying vec2 world;
    uniform sampler2D flow,shore,noiseMap;
    uniform float speed,flowPhase;
    ${rs}
    vec3 streamTraces(vec2 q,vec2 v){
 float m=length(v);
 float rate=m*speed;
 float strength=1.-exp(-.6*rate);
 vec3 colour=mix(vec3(.006,.026,.057),vec3(.014,.34,.43),strength);
 colour=mix(colour,vec3(.1,.76,.61),smoothstep(.58,.93,strength));
 // Backtrace along the local field. Two fading noise injections avoid
 // sharp restarts at the end of the integration window.
 vec2 p=q;
 float t=flowPhase*.79;
 float k=floor(t),a=fract(t);
 vec2 band=vec2(0.);
 float stepLength=.085+.079*min(1.7,m);
 float lod=max(0.,log2(length(fwidth(q))*5.));
 for(int i=0;i<8;i++){
   vec2 st=p*(2.5/161.)+.5;
   vec2 velocity=texture2D(flow,st).xy;
   velocity=threadVelocity(p,velocity,texture2D(shore,st).ba,flowPhase);
   vec2 d=velocity/max(.03,length(velocity));
   vec2 drift=mix(v,velocity,.25)/.79;
   vec2 A=(p-a*drift)*6.25+mod(k,64.)*vec2(31.,17.);
   vec2 B=(p+(1.-a)*drift)*6.25+mod(k+1.,64.)*vec2(31.,17.);
   band+=vec2(textureLod(noiseMap,A/256.,lod).x,textureLod(noiseMap,B/256.,lod).x);
   p-=stepLength*d;
 }
 float line=mix(band.x,band.y,smoothstep(.0,1.,a))/8.;
 float highlight=smoothstep(.48,.73,line)*smoothstep(.03,.31,rate);
 vec3 spray=mix(vec3(.38,1.,.98),vec3(1.,.88,.48),smoothstep(1.9,3.8,rate));
 colour+=.84*spray*highlight;
 return colour;
}

    void main(){
      vec2 uv=world*(2.5/161.)+.5;
      vec4 field=texture2D(flow,uv);
      if(field.w<=.0){gl_FragColor=vec4(.006,.026,.057,1.);return;}
      vec2 v=threadVelocity(world,field.xy,texture2D(shore,uv).ba,flowPhase);
      gl_FragColor=vec4(streamTraces(world,v),1.);
    }`})),o=new ga;return s.frustumCulled=!1,()=>(e.setRenderTarget(a),e.render(s,o),e.setRenderTarget(null),a.texture)}const Xn={base:197,span:54},W1=`
float plateCoverage(float a){
  return ceil(max(a-.006,0.)*4.)*.25;
}
`;function Al(e,t){const a=e.onBeforeCompile,s=e.customProgramCacheKey();return e.customProgramCacheKey=()=>s+"|direct-share",e.onBeforeCompile=function(o,n){a.call(e,o,n),o.uniforms.cacheBeam=t,o.fragmentShader=`uniform bool cacheBeam;
      `+o.fragmentShader.replace("#include <opaque_fragment>",`
        #include <opaque_fragment>
        if(cacheBeam){
          const vec3 luma=vec3(.2126,.7152,.0722);
          float directAmount=dot(luma,reflectedLight.directDiffuse+reflectedLight.directSpecular);
          float sunPart=clamp(directAmount/max(.0001,dot(luma,outgoingLight)),.0,1.);
          gl_FragColor.a=(${Xn.base}.+${Xn.span}.*sunPart)/255.;
        }`)},e}function o2(e){const{x:t,y:a}=e.shadow.mapSize,s=new pa(t,a,ts);return s.compareFunction=ul,s.minFilter=s.magFilter=bt,e.shadow.map=new $e(t,a,{minFilter:fo,magFilter:fo,depthTexture:s}),e.shadow.camera.updateProjectionMatrix(),{value:s}}const a2=`
 vec2 arm=.584*shadowRadius/shadowMapSize;
 vec3 u=vec3(arm,0.), v=vec3(arm.x,-arm.y,0.);
 shadow=.25*(texture(solarDepth,shadowCoord.xyz+u)+
             texture(solarDepth,shadowCoord.xyz-u)+
             texture(solarDepth,shadowCoord.xyz+v)+
             texture(solarDepth,shadowCoord.xyz-v));
`;function n2(){const e=dl.shadowmap_pars_fragment,t=e.indexOf("float getShadow("),a=e.indexOf("#if defined( SHADOWMAP_TYPE_PCF )",t),s=e.indexOf(`
`,a),o=e.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )",s);if(Math.min(t,a,s,o)<0)throw new Error("Verificare il filtro del fogliame con questa versione di Three.");return`uniform highp sampler2DShadow solarDepth;
`+e.slice(0,s)+a2+e.slice(o)}const s2=n2(),is=`
uniform highp sampler2DShadow crownDepth;
uniform mat4 crownMatrix;
uniform float canopyPower;
float underLeaves(vec3 site,float softness){
  vec3 t=(crownMatrix*vec4(site,1.)).xyz*.5+.5;
  if(any(lessThan(t,vec3(.001)))||any(greaterThan(t,vec3(.999))))return 0.;
  t.z-=.00052;
  vec2 a=(softness/1536.)*vec2(.65,.27);
  vec2 b=vec2(-a.y,a.x);
  return 1.-.25*(
    texture(crownDepth,t+vec3(a,0.))+
    texture(crownDepth,t-vec3(a,0.))+
    texture(crownDepth,t+vec3(b,0.))+
    texture(crownDepth,t-vec3(b,0.)));
}`;function r2(e,t){const s=new pa(1536,1536,ts);s.minFilter=s.magFilter=bt,s.compareFunction=ul;const o=new $e(1536,1536,{format:Ao,depthTexture:s});e.initRenderTarget(o);const n=new fl(-46,46,46,-46,.5,165);return n.layers.set(2),t.crownDepth={value:s},t.crownMatrix={value:new $t},t.canopyPower={value:0},(r,c,l,i,u)=>{if(t.canopyPower.value=l?(1-.78*t.cloud.value)*(.28+.72*t.day.value)*Math.min(1,t.beam.value):0,!i||!l)return;n.position.copy(t.sun.value).multiplyScalar(74),n.lookAt(0,0,0),n.updateMatrixWorld(),t.crownMatrix.value.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse);const d=e.shadowMap.needsUpdate;e.shadowMap.needsUpdate=!1;for(const h of u)h.userData.normalMaterial=h.material,h.material=h.customDepthMaterial;for(const h of c)h?.customDepthMaterial&&(h.userData.normalMaterial=h.material,h.material=h.customDepthMaterial);try{e.setRenderTarget(o),e.render(r,n)}finally{e.setRenderTarget(null),e.shadowMap.needsUpdate=d;for(const h of u)h.material=h.userData.normalMaterial;for(const h of c)h?.customDepthMaterial&&(h.material=h.userData.normalMaterial)}}}const El=`
float beachPhase(vec2 q,float tau,float t){
  // The travel map gives propagation normal to each segment of shore.
  // Keep the alongshore delay of the incident train as it refracts.
  float incident=dot(q,breeze);
  float crossWind=dot(q,vec2(-breeze.y,breeze.x));
  return 2.16*(min(30.,tau)+t)-.345*incident
      +.47*sin(.77*crossWind+.21*incident-.54*t)
      +.28*sin(1.81*crossWind-.61*incident+.86*t);
}
float uprush(float h,vec4 travelAtPoint,float energy,float phase){
  float exposure=clamp(.94+.24*dot(breeze,travelAtPoint.gb),.57,1.14);
  float wet=(1.-smoothstep(.0,1.22,abs(h)))*min(1.3,travelAtPoint.a)*energy*exposure;
  return wet*(.125+.19*sin(phase)+.055*sin(2.*phase-.72));
}`,Tl=`
vec3 throughRain(vec3 lightHere,vec3 p,float wet,float sunlit,float clouds,float level){
  if(wet<=.0)return lightHere;
  vec3 ray=cameraPosition-p;
  float span=max(.01,length(ray));
  vec3 V=ray/span;
  vec3 side=(vec3(32.,23.+level,32.)-p*sign(V))/max(abs(V),vec3(.0001));
  float m=clamp(min(side.x,min(side.y,side.z)),0.,span);
  float density=.00044*wet+.0036*wet*wet*wet;
  float optical=exp(-density*m);
  vec3 air=mix(vec3(.051,.079,.151),vec3(.416,.50,.57),sunlit);
  float cover=wet*wet*clouds*sunlit;
  vec3 lit=lightHere*(1.-vec3(.377,.315,.235)*cover);
  return mix(air,lit,optical);
}`,i2=`
// The static opaque depth identifies each point on the level street.
// Ripples are evaluated in metres, avoiding a full scene update in rain.
uniform sampler2D streetMirror,trackMap,nightFilm;
uniform float halation;
vec3 softLights(vec2 uv){
 float l=clamp(log2(res.y/490.),0.,3.);
 vec2 r=vec2(res.y/res.x,1.)*.007;
 vec3 rays=.031*textureLod(nightFilm,uv,l).rgb;
 rays+=.031*(textureLod(nightFilm,uv+r,l+1.).rgb+textureLod(nightFilm,uv-r,l+1.).rgb+
    textureLod(nightFilm,uv+vec2(-r.x,r.y),l+1.).rgb+textureLod(nightFilm,uv+vec2(r.x,-r.y),l+1.).rgb);
 return rays+.179*textureLod(nightFilm,uv,l+2.7).rgb;
}
uniform mat4 streetProject;
uniform float streetY,streetWet,time;
// In two independent scales, hit position, interval and travel speed
// depend on the cell and impact number. Coordinates come from the road
// surface. The ellipses therefore survive camera motion without sliding.
vec3 impact(vec2 p,float width,float hz,float impulse,float density){
 vec2 cell=floor(p);
 float seed=textureLod(noiseMap,(cell+.5)/256.,0.).b;
 float clock=time*hz*(.69+.67*seed)+seed*4.;
 vec4 key=textureLod(noiseMap,(cell+floor(clock)*vec2(17.,89.)+.5)/256.,0.);
 vec2 dx=fract(p)-.5-(key.xy-.5)*.49;
 float dist=length(dx);
 float age=fract(clock);
 float front=age*(.135+.111*key.b);
 float delta=dist-front;
 float weight=impulse*smoothstep(.011,.107,age)*(1.-smoothstep(.247,.998,age))
     *(1.-smoothstep(.201,.251,dist))*(1.-smoothstep(.012,.076,width))
     *smoothstep(key.w-.049,key.w+.136,density);
 float filterWidth=clamp(width,.0001,.12);
 float phase=delta*(171.+39.*key.z);
 float pulse=smoothstep(-.092,-.008,delta)*(1.-smoothstep(-.009,.008+filterWidth*.42,delta));
 float raised=sin(phase+2.44)*weight*pulse*(.46+.72*key.b);
 return vec3(dx/max(.006,dist)*raised,raised);
}
vec4 roadNoise(vec2 q,float k,vec4 grad){
 float f=k/256.;
 return textureGrad(noiseMap,q*f,grad.xy*f,grad.zw*f);
}
vec3 reflectionOnRoad(vec3 rgb,vec3 p,float wet,vec4 grad,vec4 path,vec2 vein){
 vec2 q=p.xz;
 float margin=4.6*(path.g-.5);
 if(margin< -1.32 || path.a>.81)return rgb;
 float side=1.-smoothstep(-.16,-.02,margin);
 float kerb=1.-smoothstep(.064,.12,abs(margin+.031));
 float exposure=(1.-side*.37)*(1.-.58*kerb);
 vec4 ndc=streetProject*vec4(p.x,streetY,p.z,1.);
 vec2 rUV=ndc.xy*(.5/max(.001,ndc.w))+.5;
 if(any(greaterThan(abs(rUV-.5),vec2(.5))))return rgb;
 vec4 cell=roadNoise(q,1.72,grad);
 vec4 grit=roadNoise(q,27.68,grad);
 vec4 chip=roadNoise(q,5.81,grad);
 float wetness=clamp(wet*1.37,.0,1.);
 vec4 fleck=roadNoise(q,103.,grad);
 float gutter=1.-smoothstep(.072,.234,abs(margin-.175));
 float level=.52*cell.r+.27*chip.r+.096*grit.b+.114*fleck.g+.081*gutter-.091*side;
 float pool=smoothstep(.932-.549*wetness,1.077-.476*wetness,level);
 float wetfilm=smoothstep(.196,.726,level);
 vec2 slope=.122*(cell.gb-.5)+.19*(chip.gb-.5)+.59*(grit.rg-.5)+.48*(fleck.br-.5);
 float rough=mix(.96,.27,pool);
 float ring=0.;
 float pixel=length(abs(grad.xy)+abs(grad.zw));
 float nearWeight=1.-smoothstep(.019,.087,pixel);
 vec3 eye=cameraPosition-p;
 float range=length(eye);
 if(range<28. && nearWeight>0.){
    vec3 drop=impact(q*2.35,pixel*2.35,1.48,1.,wetness);
    mat2 spin=mat2(.8,.6,-.6,.8);
    vec3 small=impact(spin*q*3.97,pixel*3.97,1.743,.721,.86*wetness);
    vec3 total=(drop+vec3(small.xy*spin,small.z))*nearWeight*(.341+.73*wetfilm)*(1.-.7*side);
    ring=total.z*(.68+.98*(fleck.g-.5));
    slope+=total.xy*1.43;
 }
 vec2 forward=eye.xz*inversesqrt(.005+dot(eye.xz,eye.xz));
 vec2 lens=vec2(dot(slope,vec2(-forward.y,forward.x)),dot(slope,forward));
 float scatter=smoothstep(.22,.966,wetness);
 // The long specular streaks on the street break again where run-off
 // gathers along the curb. Advection follows the local road tangent.
 if(gutter>.01)lens+=gutter*vein*vec2(.09,.355);
 vec2 uv0=clamp(rUV+vec2(.018,.122)*lens*(.115+rough)*(.44+.56*scatter),.002,.998);
 float blur=rough*.072+.012;
 vec3 refl=textureLod(streetMirror,uv0,.31+rough*.868).rgb*.64
    +.18*textureLod(streetMirror,uv0+vec2(0.,blur),1.24).rgb
    +.18*textureLod(streetMirror,uv0-vec2(0.,blur),1.24).rgb;
 float grazing=pow(1.-clamp(normalize(eye).y,.0,1.),3.);
 float F=(.045+.421*grazing+.204*(1.-day))*(.679+.671*pool);
 float edge=smoothstep(-1.32,-1.03,margin);
 float damp=exposure*edge*wetness;
 float patches=mix(.096+1.91*fleck.r*grit.b,1.,pool)+.4*(fleck.a-.5);
 // Fluorescent signs keep their hue in the wet patches, while the
 // dark backs of buildings cannot turn an entire lane into a mirror.
 float energy=max(refl.r,max(refl.g,refl.b));
 float streak=1.-side*.63;
 vec3 pores=roadNoise(q,178.,grad).rgb;
 float speck=clamp(.19*fleck.g+.57*pores.b+.24*grit.b,.0,1.);
 float sparkle=smoothstep(.591,.83,speck)*nearWeight;
 float chipEdge=smoothstep(.307,.51,abs(grit.b-.51)+.38*(chip.b-.5));
 float gritLight=clamp(.31+.94*speck,.23,1.26);
 float breakage=(.305+.706*smoothstep(.023,.274,energy)+.384*smoothstep(.33,.887,energy))*gritLight;
 vec3 light=refl*F*(patches*breakage+sparkle*1.783)+sky*(.002+.015*grazing);
 light+=sparkle*(.052+.136*grazing)*vec3(.76,.88,1.)*streak;
 light*=1.+min(.0,ring)*.72;
 light+=max(.0,ring)*(.175+refl*1.37+sparkle*.091);
 float grain=(1.-.58*pool)*(.42*(fleck.r-.5)+.47*(grit.b-.5)+.16*chipEdge+.392*(pores.r-.5));
 float dark=mix(.489-.243*pool,.741-.23*pool,side)+grain;
 light+=smoothstep(.379,.921,energy)*refl*nearWeight*(.089+.173*sparkle);
 return mix(rgb,rgb*dark+light,damp);
}`,l2=is+W1+Tl+`
uniform sampler2D opaque,zbuf,froth,noiseMap,shore,travel;
uniform vec2 res;
uniform mat4 clipToGround;
uniform float beach,amp,sea,inspect,spume,cloud,day,rain;
uniform vec3 sky;
${i2}
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 float d=texture2D(zbuf,uv).r;
 gl_FragDepth=d;
 vec4 rgba=texture2D(opaque,uv);
 float cover=plateCoverage(rgba.a);
 vec4 p=clipToGround*vec4(vec3(uv,d)*2.-1.,1.);
 vec3 surface=p.xyz/p.w;
 if(streetWet>.0&&inspect<.5){
    // Before rejecting pixels, compute the derivatives over each
    // complete quad. The gutter has its own coordinates and filter.
    vec2 q=surface.xz;
    vec4 path=texture2D(trackMap,q/64.+.5);
    float margin=4.6*(path.g-.5);
    float angle=(path.b-.5)*6.2831853;
    float flow=dot(q,vec2(cos(angle),sin(angle)));
    vec2 vein=texture2D(noiseMap,vec2(flow*8.-time*.93,margin*92.)/256.).rb-.5;
    vec4 grad=vec4(dFdx(q),dFdy(q));
    // Opaque fittings carry 254, one code outside the sunlight band.
    if(d<.999999&&abs(surface.y-streetY)<.049&&abs(255.*rgba.a-254.)>.391)
       rgba.rgb=reflectionOnRoad(rgba.rgb,surface,streetWet,grad,path,vein);
 }
 if((rain>0. || canopyPower>0. || (beach>.5 && amp>.0)) && inspect<.5 && d<.999999){
    float h=surface.y-sea;
    if(canopyPower>0. && h>-1.2) {
       float shadow=underLeaves(surface,.75)*smoothstep(-1.2,.03,h);
       vec3 share=vec3(.76,.668,.522)*canopyPower;
       float code=255.*rgba.a/max(.25,cover);
       if(code>${Xn.base-3}. && code<254.){
          float directPart=clamp((code-${Xn.base}.)/${Xn.span}.,0.,1.);
          share=vec3(.995,.967,.901)*directPart;
       }
       rgba.rgb*=1.-share*shadow;
    }
    if(beach>.5 && amp>.0 && h>-.05 && h<.58){
      vec2 q=surface.xz;
      vec2 track=texture2D(froth,q/64.+.5).ba;
      float bed=texture2D(shore,q*(2.5/161.)+.5).r;
      float onSand=1.-smoothstep(.015,.09,abs(h-bed));
      // A broken fringe sticks to the patch reached by the last crest.
      // Its finer structure is fixed to the beach rather than the camera.
      vec4 pores=texture2D(noiseMap,q*vec2(13.1,14.7)/256.);
      float grain=dot(pores,vec4(.19,.35,.29,.17));
      float moist=smoothstep(.03,.93,track.y+.15*(grain-.5))*onSand;
      float fresh=smoothstep(.02,.98,track.x+.11*(pores.a-.5))*onSand;
      vec3 sight=normalize(cameraPosition-surface);
      float grazing=pow(1.-clamp(sight.y,0.,1.),4.);
      vec3 wet=rgba.rgb*vec3(.78,.79,.80);
      rgba.rgb=mix(rgba.rgb,wet,moist);
      rgba.rgb=mix(rgba.rgb,sky*(.52+.47*day),(.008+.23*grazing)*fresh);
      float veil=smoothstep(.49,.86,grain+.055*track.x);
      float storm=smoothstep(.72,1.18,amp);
      if(storm>0. && fresh>.01){
        // The returning water gathers in streaks downhill. Filtered
        // off-centre taps elongate a world-space texture along the local run.
        vec2 axis=texture2D(travel,q/64.+.5).gb;
        vec2 uv0=q*vec2(8.7,7.9)/256.;
        vec2 step0=axis*.84/256.;
        float threads=.4*texture2D(noiseMap,uv0).r
          +.3*texture2D(noiseMap,uv0+step0).r+.3*texture2D(noiseMap,uv0-step0).r;
        veil+=storm*(.21+1.65*smoothstep(.57,.84,threads));
      }
      float frothAge=.14+.36*storm+.36*(1.-smoothstep(.0,.44,track.x));
      vec3 lightSand=vec3(.84,.91,.94)*(.21+.79*day)*(1.-.49*cloud);
      rgba.rgb=mix(rgba.rgb,lightSand,min(.68,fresh*veil*spume*frothAge));
    }
    if(rain>.0 && h>-.21)rgba.rgb=throughRain(rgba.rgb,surface,rain,day,cloud,sea);
 }
 if(halation>0.)rgba.rgb+=halation*softLights(uv)*(1.-min(rgba.rgb,.95));
 rgba.a=cover;
 gl_FragColor=rgba;
 #include <colorspace_fragment>
}`,B1=12,yr=[1.55,4.35],O1=8;function c2(e,t){const a=Math.min(1,Math.max(0,(e-.22)/.47)),s=t?1+1.9*(1-a*a*(3-2*a)):1;return .71*1.24*e*s}function f2(e,t,a,s,o,n){const r=e.type===4?1:Math.min(1,e.wind/1.5),c=s>0&&!o&&!n?r:0,l=a*Math.min(1.38,t)*(1-e.cloud*.01),i=(e.caustics??75)/100,u=Math.max(0,Math.min(1,(1.48-s)*1.32)),d=c*l*i*u;return d<.012?0:d}const d2=`
uniform vec4 lensRange;
vec2 airToWater(vec3 n,vec3 v,vec3 up,float filterStrength) {
  const float index=${xt};
  float ci=clamp(dot(n,v),0.,1.);
  float ct=sqrt(1.-(1.-ci*ci)/(index*index));
  float rs=(ci-index*ct)/(ci+index*ct);
  float rp=(ct-index*ci)/(ct+index*ci);
  float unpolarized=.5*(rs*rs+rp*rp);
  float selected=unpolarized;
  if(filterStrength>.0) {
    vec3 s=cross(n,v);
    vec3 axis=up-v*dot(v,up);
    float alignment=dot(axis,s);
    float share=clamp(alignment*alignment/max(1e-8,dot(s,s)*dot(axis,axis)),0.,1.);
    selected=mix(selected,mix(rp*rp,rs*rs,share),filterStrength);
  }
  return vec2(selected,selected/max(unpolarized,1e-5));
}
// Perspective divide of the *reflected direction*. A tilted surface moves
// the image horizontally and vertically, including when the set turns.
vec2 mirrorDirection(vec3 ray,mat3 view,vec2 filmScale) {
  vec3 r=view*(ray*vec3(1.,-1.,1.));
  return .5+.5*filmScale*vec2(r.x,-r.y)/max(.18,-r.z);
}
float mirrorLever(float zSurface, float sampleDepth) {
  float inverseZ=(lensRange.y-lensRange.z*sampleDepth)/lensRange.w;
  return clamp(1.-zSurface*inverseZ,0.,1.);
}
`,u2=`
uniform sampler2D reflectedDepth;
uniform mat4 projectionMatrix;
vec4 banks(vec3 ray) {
  // At the contact line there is no lever arm. A distant roof takes the
  // same angular deflection as a post, but travels much farther in pixels.
  vec2 start=.5+.5*mirroredClip.xy/max(.1,mirroredClip.z);
  vec2 dir=mirrorDirection(ray,mat3(viewMatrix),
          vec2(projectionMatrix[0][0],projectionMatrix[1][1]))-start;
  float sky=4.8/(4.8+abs(cameraPosition.y-sea));
  float z0=textureLod(reflectedDepth,start,0.).x;
  float first=z0>=.999999?sky:mirrorLever(mirroredClip.z,z0);
  vec2 guess=start+dir*first;
  float z1=textureLod(reflectedDepth,guess,0.).x;
  float second=z1>=.999999?first:mirrorLever(mirroredClip.z,z1);
  // One correction, bounded at depth discontinuities.
  float lever=first+clamp(second-first,-.12,.12);
  // A crest a few cm above mean sea level can shift the lookup
  // across a complete stone at macro scale. A seed from a gap between
  // two distant leaves then jumps over the near side of the stone.
  // Search for the first crossing of the displaced ray instead.
  float drift=length(dir*res);
  float nearWater=(1.-smoothstep(3.,7.,mirroredClip.z))*beach;
  float solve=nearWater*smoothstep(3.,14.,drift);
  if(solve>.0) {
    float lo=.0, hi=1.;
    for(int i=1;i<=5;i++) {
      float t=float(i)/6.;
      float z=textureLod(reflectedDepth,start+t*dir,0.).x;
      if(z<.999999 && mirrorLever(mirroredClip.z,z)<=t) {hi=t;break;}
      lo=t;
    }
    for(int i=0;i<3;i++) {
      float t=.5*(lo+hi);
      float z=textureLod(reflectedDepth,start+t*dir,0.).x;
      if(z<.999999 && mirrorLever(mirroredClip.z,z)<=t) hi=t;
      else lo=t;
    }
    float z=textureLod(reflectedDepth,start+hi*dir,0.).x;
    float t=z>=.999999?1.:clamp(mirrorLever(mirroredClip.z,z),lo,hi);
    lever=mix(lever,t,solve);
  }
  vec2 lookup=start+dir*lever;
  vec2 outside=abs(lookup-.5);
  float visible=1.-smoothstep(.48,.5,max(outside.x,outside.y));
  // Do not differentiate the depth step along silhouettes. It would
  // turn the contour of every leaf into a falsely defocused halo.
  vec2 dx=dFdx(start)+lever*dFdx(dir);
  vec2 dy=dFdy(start)+lever*dFdy(dir);
  // A finite angular cone around the reflected ray. At the footprint
  // of the stone this is zero. A distant trunk subtends only a few
  // arc minutes, so the same ripples collect light from its sides.
  float spread=nearWater*min(1.,amp*2.7)*lever*(.008+.015*solve);
  dx*=sqrt(1.+spread*spread/max(.000000001,dot(dx,dx)));
  dy*=sqrt(1.+spread*spread/max(.000000001,dot(dy,dy)));
  return textureGrad(reflectedLand,lookup,dx,dy)*visible;
}
`;function p2(){const a=new Uint8Array(1048576);let s=337;const o=Float32Array.from({length:6**3*4},()=>(s=Math.imul(s,1664525)+1013904223>>>0,s/4294967296)),n=i=>(i+.5)*6/64,r=i=>(i+6)%6;let c=0;for(let i=0;i<64;i++)for(let u=0;u<64;u++)for(let d=0;d<64;d++){const h=n(d),f=n(u),m=n(i),p=Math.floor(h),g=Math.floor(f),y=Math.floor(m);let S=9,v=9,M=0,x=0;for(let z=y-1;z<=y+1;z++)for(let k=g-1;k<=g+1;k++){const D=6*(r(k)+6*r(z));for(let P=p-1;P<=p+1;P++){const L=4*(D+r(P)),F=h-P-.12-.76*o[L],b=f-k-.12-.76*o[L+1],w=m-z-.12-.76*o[L+2],C=F*F+b*b+w*w;C<S?(v=S,S=C,M=o[L+3],x=.5+b*.46-F*.18+w*.13):C<v&&(v=C)}}a[c++]=Math.min(255,Math.sqrt(S)*255),a[c++]=Math.min(255,Math.max(0,Math.sqrt(v)-Math.sqrt(S))*510),a[c++]=M*255,a[c++]=Math.min(255,Math.max(0,x*255))}const l=new L0(a,64,64,64);return l.wrapS=l.wrapT=l.wrapR=ko,l.minFilter=l.magFilter=bt,l.needsUpdate=!0,l}const Rl=`
uniform highp sampler3D mineralField;
uniform float seed;
vec3 mineralCoord(vec3 p){
 vec3 v=p+vec3(seed*1.72,seed*.45,-seed*.38);
 // Oblique axes keep each face of the slab distinct.
 return vec3(.8*v.x+.6*v.z,v.y*1.52,.8*v.z-.6*v.x);
}
vec4 mineralSample(vec3 v){
 vec3 warp=texture(mineralField,v.zxy*.039).brg-.5;
 return texture(mineralField,v*.093+warp*.072);
}
float fractureLight(vec4 v){
 return (.56+.62*v.b+.35*(v.a-.5))*(.61+.39*smoothstep(.03,.31,v.g));
}
`,{cos:h2,sin:Wc,abs:H1,min:Co,max:Oo,sqrt:Bc}=Math;function hi({x:e,z:t,a},s,o){const n=a+o*s,r=H1(s)<1e-8?o:2*Wc(o*s*.5)/s;return{x:e+r*h2((a+n)*.5),z:t+r*Wc((a+n)*.5),a:n}}function m2(e,{speed:t=0,acceleration:a=.72,braking:s=1.1,lateral:o=1.14,inReverse:n=1.07,resolution:r=.095,reverseWait:c=.46,initial:l=0}={}){let i=l,u=t,d=0,h=!1;function f(p){return Co(p.limit??1/0,p.gear<0?n:1/0,Bc(o/Oo(1e-6,H1(p.k||0))))}function m(p,g,y=()=>!0){let S=0,v=!1,M=Co(.25,Oo(0,p));for(;M>1e-8&&!h;){if(d>0){const A=Co(M,d);d-=A,M-=A;continue}const z=Co(.025,M,r/Oo(1,u+a*.025));M-=z;const k=e(i),D=k.stop??1/0,P=s*z,L=(A,T)=>Math.max(0,Bc(Oo(0,T*T+2*s*A-P*u+.25*P*P))-.5*P);let F=Co(Oo(0,g),f(k),L(D,0));const b=Co(D,u*u/(2*s)+.82);for(let A=.28;A<b;A+=.31){const T=e(i+A);F=Co(F,L(Oo(0,A-.31),f(T)))}const w=Oo(0,Co(u+a*z,Oo(u-s*z,F))),C=Co(D,(u+w)*.5*z);if(C>0){const A=e(i+C);if(!y(A.x,A.z,A.a,e,i,i+C)){u=0,v=!0;break}S+=C,i+=C}u=w,C>=D&&(u=0,k.end?h=!0:d=c)}const x=e(i);return{...x,speed:u*(x.gear??1),distance:i,moved:S,blocked:v,done:h}}return{advance:m,read:()=>m(0,0)}}function g2(e,t){const a=new Float32Array(e*4);let s=0,o=0,n=0;function r(c,l,i,u,d=5.8){n||(s=c,o=l,n=1);for(let f=1;f<n;f++)a[f*4+3]=Oo(0,a[f*4+3]-i/d);Math.hypot(c-s,l-o)>=t&&(a.copyWithin(8,4,4*(e-1)),a[4]=s,a[5]=o,a[6]=0,a[7]=a[3],s=c,o=l,n=Co(e,n+1)),a[0]=c,a[1]=l,a[2]=0,a[3]=u;for(let f=4;f<n*4;f+=4)a[f+2]=a[f-2]+Math.hypot(a[f]-a[f-4],a[f+1]-a[f-3]);return n}return{points:a,step:r,clear:()=>{n=0,a.fill(0)}}}const{cos:G1,sin:Y1,max:X1,abs:Ji,round:_s,sign:v2}=Math,Oc=161,x2=3.2,b2=1/x2;function Z1(e){const t=Ji(e.length);return a=>{if(a<t-1e-8){if(e.approach){const i=e.approach.find(u=>u.end>a+1e-8);return{...hi(i,i.k,(a-i.at)*i.gear),k:i.k,gear:i.gear,stop:i.until-a,limit:1.55}}const l=v2(e.length);return{...hi(e.from,e.k,l*a),k:e.k,gear:l,stop:l<0?t-a:1/0}}const s=X1(0,a-t)%e.arc;let o=e.course[0];for(let l=1;l<e.course.length&&!(e.course[l].at>s);l++)o=e.course[l];const{x:n,z:r,a:c}=hi(o,o.k,s-o.at);return{x:n,z:r,a:Math.atan2(Y1(c),G1(c)),k:o.k,gear:1}}}const el=[];for(let e=-9;e<=9;e++){const t=e*.389,a=t/3.54,s=1.255*Math.max(0,1-a*a)**(a<0?.35:.72)*(1-.09*a)+.042,o=Math.ceil(s/.193);for(let n=0;n<=o;n++)el.push([t,(2*n/o-1)*s])}function tl(e,t,a,s,o,n=0){const r=G1(o),c=Y1(o);for(let l=0;l<el.length;l++){const[i,u]=el[l],d=a+r*i-c*u,h=s+c*i+r*u;if(X1(Ji(d),Ji(h))+n>31.8)return!1;const f=_s((d+32-n)*2.5),m=_s((h+32-n)*2.5)*Oc;if(e[(f+m)*4]>-.98||t(d,h,n))return!1;if(n){const p=_s((d+32+n)*2.5),g=_s((h+32+n)*2.5)*Oc;if(e[(p+g)*4]>-.98||e[(p+m)*4]>-.98||e[(f+g)*4]>-.98)return!1}}return!0}function ol(e,t,a,s,o){const n=(s+o)/2,r=(o-s)*(1+3.76*b2)*.5+1e-7;if(r<.2){const{x:c,z:l,a:i}=a(n);if(tl(e,t,c,l,i,r))return!0;if(r<15e-5||!tl(e,t,c,l,i))return!1}return ol(e,t,a,s,n)&&ol(e,t,a,n,o)}const Hc=1852,al=15,{sin:y2,cos:w2,abs:k2,exp:z2}=Math;function M2(e,t,a){const s=g2(al,1.14);let o=0,n=0,r=0,c,l=0,i=0,u=0,d,h,f,m=0,p=!1,g=null,y=!1,S=null,v=0,M=!1,x=null;const z=(w,C,A)=>tl(t(),a,w,C,A),k=(w,C,A,T,E,_)=>ol(t(),a,T,E,_);function D(){m++,p=!1,y=!1}function P(){D(),g=S=x=null,M=!1}function L(w){if(!(w.id!==m||!p)){if(p=!1,w.retain!=null){M=!w.retain;return}if(w.failed){y=!0;return}g=w.plan,S=m2(Z1(g)),x=S.read()}}function F(w,C,A,T=!1){const{mooring:E,boatMode:_,knots:q,voyage:$=0}=C,U=!c||c.some((J,Y)=>J!==E[Y]);(U||i!==_)&&(U&&([o,n,r]=E),c=E,i=_,(U||!i)&&s.clear(),v=0,P());const O=A!==d||h!==C.paths||f!==C.houses||u!==$;if(O&&(D(),u!==$&&g&&(M=!0),d=A,h=C.paths,f=C.houses,u=$),!_)return{active:!1,status:"off"};if(!z(o,n,r))return P(),s.clear(),{active:!1,status:"stranded",message:"Qui lo scafo tocca il fondo o un ostacolo. Sposta la barca."};const Q=_===2;if(Q&&!M&&!p&&!y&&!T&&(!S||O||b)){const J=t().slice(),Y={paths:C.paths,houses:C.houses};p=!0,b=!1,e({id:++m,world:Y,water:J,from:{x:o,z:n,a:r},choice:u,existing:g,distance:x?.distance??0})}else O&&T&&(b=!0);let se=0,oe=0,te=1;S&&(x=S.advance(w,M?0:q*Hc/3600,k),{x:o,z:n,a:r,speed:se,k:oe,gear:te}=x,l+=x.moved,(x.blocked||M&&k2(se)<.001)&&P());const re=-Math.atan2(oe*se*se,9.81)*.62;v+=(re-v)*(1-z2(-4.65*w));const ue=Math.max(0,se)/(9*Hc/3600),W=s.step(o-3.18*w2(r),n-3.18*y2(r),w,ue);return{active:!0,status:Q?y?"no-route":M?"braking":S?te<0?"reverse":"cruise":"planning":"moored",message:y?"Poco spazio per virare. Sposta la barca o scava un passaggio.":"",x:o,z:n,a:r,power:ue,count:W,roll:v,speed:se}}let b=!1;return{tick:F,receive:L,clear:z,passage:()=>g&&!p&&!M&&!b&&!y?{plan:g,distance:x?.distance??0}:null,history:s.points,location:()=>[o,n,r],travel:()=>l}}const S2=`
uniform sampler2D reflectionMap;
uniform vec4 vessel;
uniform vec3 drive;
uniform float nightCabin;
uniform vec4 sternLine[${al}];
uniform float wash;
// The trail belongs to propeller positions in the water, not to today's
// heading. The history is spaced by distance, independent of frame rate.
float disturbedWater(vec2 q,float depth,float footprint,inout vec2 slope){
 vec2 rel=q-vessel.xy;
 if(wash<=.0||drive.x<0.||drive.y<1.5||dot(rel,rel)>441.||depth<.05)return .0;
 vec4 a=sternLine[0];
 float d2=30.,arc=0.,power=.0;
 vec2 across=vec2(0.),arm=vec2(0.);
 for(int i=1;i<${al};i++){
   if(float(i)>=drive.y)break;
   vec4 b=sternLine[i];
   vec2 segment=b.xy-a.xy;
   float length2=max(.00001,dot(segment,segment));
   float t=clamp(dot(q-a.xy,segment)/length2,.0,1.);
   vec2 d=q-(a.xy+t*segment);
   float e=dot(d,d);
   if(e<d2){
     d2=e;arc=mix(a.z,b.z,t);power=mix(a.w,b.w,t);
     arm=d;across=vec2(-segment.y,segment.x)*inversesqrt(length2);
   }
   a=b;
 }
 if(power<.001||d2>25.)return .0;
 float offset=dot(arm,across);
 float t=sqrt(d2);
 float fade=wash*power*smoothstep(.03,.51,arc)*(1.-smoothstep(8.7,15.2,arc))
    *smoothstep(.06,.68,depth)*(1.-smoothstep(19.,23.,length(rel)));
 float envelope=.91+.329*arc;
 if(t>envelope+1.4||fade<.001)return .0;
 float footprintLOD=log2(max(1.,footprint*18.));
 vec2 adv=vec2(.23,-.33)*time;
 vec3 coarse=seaNoise((q*3.1+adv)/256.,0.).rgb;
 vec3 fine=seaNoise((q*18.-adv*3.2)/256.,footprintLOD).rgb;
 float lace=.49*coarse.x+.22*coarse.y+.29*fine.z;
 float belt=abs(t-envelope+.31*(coarse.z-.5));
 float rotor=1.-smoothstep(.07,.6+.135*arc,t+.52*(coarse.y-.43));
 float wing=1.-smoothstep(.026,.38+.026*arc,belt);
 float rip=(t-envelope)*8.4;
 float lambda=6.283185*pow(max(1.,drive.x*4.63),2.)/9.81;
 float chop=sin(6.283185*(arc-.22*t*t)/max(.96,lambda));
 vec2 normal=across*sign(offset);
 slope+=fade*(normal*(sin(rip)-.36*cos(rip*2.15))*.29*exp(-belt*1.41)
       +vec2(-across.y,across.x)*chop*.147*rotor+(fine.xy-.5)*rotor*.41);
 // A narrow aerated core persists in the propeller track, with
 // detached flecks at its shoulders. Both follow recorded stern poses.
 float core=1.-smoothstep(.06,.48+.065*arc,t+.34*(coarse.z-.5));
 float flecks=smoothstep(.35,.68,.57*fine.y+.43*coarse.x);
 return min(1.,fade*((rotor*1.6+wing*1.21)*smoothstep(.23,.66,lace)
       +core*(.56+1.62*flecks)+wing*flecks*.62));
}
// Invert width(t) of the real loft. F / |grad F| gives distances in
// metres at the perimeter and remains well-conditioned on both ends.
float chine(vec2 uv){
 float t=uv.x/3.324;
 float m=t<0.?2.857143:1.388889;
 float w=1.171*(1.-.09*t);
 float y=abs(uv.y)/w;
 float dm=m*pow(y,m-1.)/w;
 float F=t*t+dm*w*y/m-1.;
 vec2 gradient=vec2((2.*t+.10539*y*dm)/3.324,dm);
 return F*inversesqrt(.0001+dot(gradient,gradient));
}
void boatWater(inout vec3 col,inout vec3 env,vec2 q,vec2 slope,float grain,float lux,float filterLight,float depth,vec3 underwater,float trail){
 vec2 p=q-vessel.xy;
 if(drive.x<0.||depth<.01||dot(p,p)>625.)return;
 vec2 f=vessel.zw,r=vec2(-f.y,f.x);
 vec2 l=vec2(dot(p,f),dot(p,r));
 float dist=chine(l);
 if(dot(p,p)<81.){
  vec2 projectedSun=vec2(dot(f,sun.xz),dot(r,sun.xz));
  vec2 dive=vec2(dot(f,underwater.xz),dot(r,underwater.xz))/max(.36,-underwater.y);
  vec2 projectedRay=projectedSun*inversesqrt(1.333*1.333-1.+sun.y*sun.y);
  vec2 floorShade=l+(dive+projectedRay)*min(6.6,depth);
  vec2 rig=floorShade+projectedSun*.86/max(.34,sun.y);
  float penumbra=.09+.028*depth;
  float shadow=1.-smoothstep(-penumbra,penumbra,min(chine(floorShade),chine(rig)));
  float shadeFilter=day*min(1.,beam)*(1.-.86*cloud)*exp(-depth*.116)*(1.-smoothstep(6.6,8.98,length(p)));
  float seal=exp(-6.3*max(.0,dist));
  col*=1.-.806*shadow*shadeFilter;
  col*=1.-.61*exp(-1.97*max(.0,dist))-.24*seal;
  // The portion of the hull below the waterline lives in the moving
  // layer, not the dry backdrop. Intersect three sections of the keel.
  if(dist<1.035){
    float keel=chine((l+dive*.13)*vec2(1.008,1.046));
    keel=min(keel,chine((l+dive*.34)*vec2(1.02,1.226)));
    keel=min(keel,chine((l+dive*.56)*vec2(1.035,1.488)));
    float cover=1.-smoothstep(-.03,.024,keel);
    vec3 paint=mix(vec3(.006,.026,.032),water*.59,.31+dist*.29)*lux;
    col=mix(col,paint,cover*.88);
  }
  vec2 dir=normalize(cameraPosition.xz-vessel.xy+vec2(.0001));
  float reach=max(0.,dot(p,dir)-.79);
  float spread=smoothstep(.06,3.8,reach);
  vec2 acrossEye=vec2(-dir.y,dir.x);
  // Tiny changes of the normal stretch the image more in the viewing
  // direction than sideways. Keep it attached at the contact patch.
  float strength=smoothstep(.02,.85,amp);
  vec2 shift=(slope+.96*dir*dot(slope,dir))*(.47+spread*4.82);
  shift+=strength*spread*acrossEye*(grain-.5)*.24;
  vec2 uv=.5+(p+clamp(shift,vec2(-1.32),vec2(1.32)))/18.;
  float footprint=length(fwidth(uv))*149.;
  float lod=log2(max(1.,footprint+strength*(.45+spread*2.4)));
  vec4 image=textureLod(reflectionMap,uv,min(4.25,lod));
  vec3 reflected=image.rgb/max(.08,image.a);
  float mask=image.a*(1.-smoothstep(6.7,8.94,length(p)));
  float broken=mix(1.,.51+.43*grain,spread*strength);
  // Moving hull is absent from the static bed pass. Attenuate the
  // transmitted skylight beneath its silhouette in the near field.
  col*=1.-.44*seal*day;
  env=mix(env,reflected,mask*broken);
  float along=dot(p,dir),side=dot(p,vec2(-dir.y,dir.x));
  float lamp=exp(-abs(side+dot(slope,vec2(-dir.y,dir.x))*3.35)*2.65-abs(along-2.1)*.52);
  lamp*=smoothstep(.0,1.2,along)*(.46+1.94*n(vec2(along*6.-time,side*.8)));
  col+=vec3(1.,.43,.094)*(1.-day)*lamp*(.052+1.79*pow(grain,3.))*filterLight*nightCabin;
 }
 float bow=(1.-smoothstep(.018,.28,abs(dist-.056-.092*(grain-.5))))*smoothstep(.33,2.4,l.x);
 if(river>.5){
   vec2 current=texture2D(hydroField,q*(2.5/161.)+.5).xy*speed;
   float upstream=max(0.,-dot(current,p)/max(.4,length(p)));
   float ripple=1.-smoothstep(.015,.18,abs(dist-.081+.045*(grain-.5)));
   col=mix(col,vec3(.69,.85,.86)*lux,min(.58,ripple*upstream*(.22+.69*grain)));
 }
 float spray=0.,fillet=0.;
 if(abs(dist)<.69){
   vec2 bubbles=l+vec2(time*(.085+drive.x*1.9),.0);
   vec2 pores=seaNoise((bubbles*26.+slope*5.7)/256.).xy;
   spray=smoothstep(.46,.79,.51*pores.x+.27*n(bubbles*7.)+.22*grain);
   float shoulder=1.-smoothstep(.035,.38,abs(dist-.12+.21*(pores.y-.5)));
   bow+=shoulder*smoothstep(-1.6,1.3,l.x)*spray*1.92;
   fillet=(1.-smoothstep(.002,.057,abs(dist-.012+.076*(pores.y-.5))))*(.042+.37*amp+.84*drive.x)*spray;
 }
 float white=(fillet+bow*(.22*amp*spray+drive.x)+trail)*(.33+1.37*grain);
 col=mix(col,vec3(.87,.98,1.)*lux,min(.94,white));
}
`,K1=`
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`,Mn=`
uniform float grainPower, greenBed;
vec3 tactileNormal(vec3 p, vec3 N, float height, float limit) {
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec3 r=cross(dy,N),t=cross(N,dx);
  float unit=dot(dx,r);
  vec3 g=(r*dFdx(height)+t*dFdy(height))*sign(unit)/max(1.e-7,abs(unit));
  float atten=grainPower*(1.-smoothstep(.085,.29,max(length(dx),length(dy))));
  return normalize(N-atten*g*inversesqrt(1.+dot(g,g)/(limit*limit)));
}
`,Q1=`
void rockEdge(inout vec3 stone, inout float height, vec3 local,
              float wetY, vec3 matrix, vec3 grains, vec2 continuity) {
   vec2 cuts=vec2(dot(local,vec3(.69,.045,.36)),dot(local,vec3(-.57,.58,.67)));
   cuts+=vec2(.042,-.16)+.051*(matrix.xy-.5)+.011*(grains.xy-.5);
   vec2 pix=max(vec2(.0001),fwidth(cuts));
   vec2 crevice=.013/(.013+.36*pix)*(1.-smoothstep(vec2(.0),.014+.46*pix,abs(cuts)));
   crevice*=continuity;
   float split=min(1.,crevice.x+.84*crevice.y*smoothstep(-.2,.11,local.x));
   float seam=smoothstep(.70,.93,matrix.r+.33*(grains.r-.5));
   float crust=smoothstep(.6,.81,grains.g+.56*(matrix.g-.53));
   float stain=wetY+.32*(matrix.z-.5)+.12*(grains.b-.5);
   float band=greenBed*(1.-smoothstep(.067,.37,stain))*smoothstep(-.42,-.19,wetY);
   float moss=band*smoothstep(.23,.66,matrix.b+.46*(grains.g-.5));
   float salt=greenBed*max(.0,1.-abs(wetY-.24)*2.1)*crust;
   stone*=mix(vec3(.71,.81,.93),vec3(1.02,.92,.78),matrix.b);
   stone+=vec3(.14,.11,.08)*seam+vec3(.17,.138,.074)*salt;
   stone=mix(stone,vec3(.092,.127,.013)*(.24+.78*grains.g+.65*crust),moss);
   stone*=(1.-.81*split)*(1.-.77*band*(1.-.73*moss));
   height+=.011*seam-.034*split+.018*moss+.012*salt;
}
`;function _l(e,t){return e.uniforms.cascades=t.cascades,e.uniforms.hasCascade=t.hasCascade,`
    uniform sampler2D cascades;
    uniform float hasCascade;
    // The stone is fixed. Wetness and snow follow the live surface
    // and the aerated plume, including the space below the sill.
    float waterline(vec3 p, out float mist) {
      vec4 stream=hasCascade>.5?texture2D(cascades,p.xz*(2.5/161.)+.5):vec4(0.);
      float stage=sea+stream.r;
      mist=smoothstep(.04,.44,stream.a)*(1.-smoothstep(.42,2.7,p.y-stage));
      return stage;
    }
  `}function P2(e){const t=new ea({roughness:.86});return t.onBeforeCompile=a=>{ns(a.uniforms,e),a.uniforms.slopes=e.slopes,a.uniforms.greenBed=e.greenBed,a.uniforms.sea=e.sea,a.uniforms.tropicalSand=e.biome,a.uniforms.beach=e.beach,a.uniforms.mineralField=e.mineralField,a.uniforms.noiseMap=e.noiseMap,a.uniforms.grainPower=e.grainPower,a.vertexShader=`attribute float cushion; varying float isMoss; varying vec3 stoneP;varying vec3 stoneLocal;
`+a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      stoneP=(instanceMatrix*vec4(position,1.)).xyz;stoneLocal=position; isMoss=cushion;`),a.fragmentShader=ss+Mn+Ll+`varying float isMoss; uniform highp sampler3D mineralField; uniform float sea,tropicalSand,beach;uniform sampler2D noiseMap;varying vec3 stoneP;varying vec3 stoneLocal;
`+_l(a,e)+Q1+a.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec3 baseHue=diffuseColor.rgb;
      vec2 p=stoneP.xz+stoneP.y*vec2(.78,-.45);
      vec2 q=stoneP.yz+stoneP.x*vec2(.94,.31);
      vec3 dust=mix(texture2D(noiseMap,p*(47./256.)).rgb,texture2D(noiseMap,q*(36./256.)).rgb,.52);
      vec3 strata=mix(texture2D(noiseMap,p*(6.1/256.)).rgb,texture2D(noiseMap,q*(5.6/256.)).rgb,.43);
      vec4 fleck=texture(mineralField,stoneP*.79+strata*.039);
      float veinlets=(1.-smoothstep(.0,.11,fleck.g))*smoothstep(.43,.88,strata.g);
      float lichen=smoothstep(.55,.74,strata.b+.51*(fleck.b-.5))*smoothstep(-.05,.34,stoneLocal.y);
      float mist;
      float stage=waterline(stoneP,mist);
      float wet=max(mist,1.-smoothstep(-.05,.31,stoneP.y-stage+.11*(strata.r-.5)));
      float quartz=smoothstep(.72,.93,strata.g*.74+dust.b*.26);
      vec3 mineralUV=stoneP*vec3(1.7,2.4,.91);
      float vein=abs(sin(dot(mineralUV,vec3(3.21,4.78,-1.45))+.51*strata.r+.18*dust.g));
      float calcite=smoothstep(.55,.88,strata.g)*(1.-smoothstep(.03,.24,vein));
      float topFace=inverseTransformDirection(normalize(vNormal),viewMatrix).y;
      diffuseColor.rgb*= (.51+.52*strata.b+.40*dust.g+.47*quartz)*(1.-.49*wet);
      diffuseColor.rgb+=calcite*vec3(.11,.091,.074)+vec3(.032,.026,.021)*veinlets;
      diffuseColor.rgb*=mix(vec3(.81+.33*fleck.b),vec3(.71,.81,.53),lichen*(1.-wet)*.61);
      if(greenBed>.0) {
        float rise=stoneP.y-stage;
        float belt=smoothstep(-2.2,-.63,rise)*(1.-smoothstep(-.06,.23,rise+.08*dust.g));
        float tuft=smoothstep(.35,.68,.44*strata.b+.31*fleck.b+.25*dust.g);
        float hold=clamp(.17+.86*topFace,.0,1.)*.48+.52;
        float spray=min(1.,greenBed*belt*hold*(.41+1.23*tuft)*(season==1.?1.18:1.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.113,.143,.046)*(.43+.69*strata.r+.42*dust.g),spray);
      }
      float film=.0;
      if(greenBed>.0)rockEdge(diffuseColor.rgb,film,stoneLocal,stoneP.y-stage,strata,dust,vec2(1.));
      if(snow>0.) {
        float cap=driftCover(stoneP,topFace,dust.r,strata.b,stage)*(1.-smoothstep(.0,.45,mist));
        diffuseColor.rgb=mix(diffuseColor.rgb,firn(dust.b,strata.g),cap);
      }
      diffuseColor.rgb*=(.73+.27*smoothstep(-.64,.75,topFace))*(.48+.52*smoothstep(-.28,.19,stoneLocal.y));
      float pit=smoothstep(.57,.84,dust.g+.43*(strata.r-.5)-.28*(fleck.g-.5));
      float tooth=smoothstep(.49,.75,dust.r+.29*(dust.b-.5))*smoothstep(.42,.63,strata.g);
      diffuseColor.rgb*=max(.29,.83+.27*dust.b+.23*strata.r-.4*pit);
      diffuseColor.rgb+=vec3(.057,.045,.028)*tooth;
      float quartzHeight=film+.019*strata.b+.0024*dust.g+.0038*calcite+.0022*fleck.y-.0022*veinlets-.008*pit;
      if(tropicalSand<1.5){
        vec4 coralDust=texture(slopes,stoneP*1.48+fleck.xyz*.031);
        vec4 porous=texture(slopes,stoneP*.67+dust.xyz*.016);
        float pitMask=smoothstep(.64,.86,porous.a*.94+coralDust.a*.32);
        diffuseColor.rgb*=max(.15,1.+.88*(coralDust.g-.5)+.85*(porous.a-.5)-.92*pitMask);
        quartzHeight+=.009*porous.b+.005*coralDust.r-.008*pitMask;
      }
      // In calcarenite the pores are millimetres across. At ordinary
      // viewing distances they merge into the patina of the same pebble.
      vec3 ddxStone=dFdx(stoneP),ddyStone=dFdy(stoneP);
      float metre=max(length(ddxStone),length(ddyStone));
      float polish=beach*grainPower*(1.-smoothstep(.004,.023,metre));
      if(polish>0.){
        vec4 grit=textureGrad(slopes,stoneP*5.7,ddxStone*5.7,ddyStone*5.7);
        vec4 sand=textureGrad(slopes,stoneP*13.9,ddxStone*13.9,ddyStone*13.9);
        vec4 feldspar=textureGrad(mineralField,stoneP*4.6,ddxStone*4.6,ddyStone*4.6);
        float pore=smoothstep(.67,.84,grit.a+.56*(feldspar.b-.5)+.19*(dust.r-.5));
        float shell=smoothstep(.69,.86,sand.a+.31*(dust.b-.5)+.23*(feldspar.a-.5));
        // A fracture filled with calcite crosses a few of the clasts.
        // Object coordinates keep one seam on the same stone during orbit.
        float fold=stoneLocal.z+.43*stoneLocal.x-.31*stoneLocal.y;
        float offset=1.46*(strata.r-.5)+.54*(strata.g-.5);
        float stripe=abs(fold+offset+.095*(dust.b-.5)+.053*(grit.a-.5));
        float seam=(1.-smoothstep(.004,.026+metre*1.14,stripe))*smoothstep(.37,.71,fleck.a);
        float base=1.-smoothstep(.0,.21,stoneLocal.y+.031*(grit.a-.5));
        vec3 hue=diffuseColor.rgb;
        float contrast=clamp(.98+.71*(grit.a-.5)+1.16*(sand.a-.5)-.21*pore,.19,1.66);
        // The big inclusions soften under abrasion.
        vec3 patina=baseHue*(.73+.27*smoothstep(-.64,.75,topFace))*(.48+.52*smoothstep(-.28,.19,stoneLocal.y))*(1.-.49*wet);
        vec3 crystal=mix(hue,patina,.41)*contrast+vec3(.28,.25,.21)*shell+vec3(.165,.148,.118)*seam;
        diffuseColor.rgb=mix(hue,crystal*(1.-.29*base)*(1.+.28*wet),polish);
        quartzHeight=mix(quartzHeight,.36*quartzHeight+.0017*grit.b+.0008*sand.g+.00085*shell-.0012*pore+.00048*seam,polish);
      }
      if(isMoss>.5){
        vec3 granite=diffuseColor.rgb;
        float bed=quartzHeight;
        // A coat of fine stems turns into a mineral patina in projection.
        float px=max(length(dFdx(stoneLocal)),length(dFdy(stoneLocal)));
        float detail=1.-smoothstep(.005,.017,px);
        vec4 mat=texture(slopes,stoneP*vec3(.73,.65,.82));
        vec4 crop=texture(slopes,stoneP*vec3(3.21,1.15,3.54)+.026*(mat.rgb-.5));
        vec3 green=.5*texture2D(noiseMap,stoneP.xz*1.21+stoneP.y*vec2(.31,-.42)+.012*mat.gb).gbr
                    +.5*texture2D(noiseMap,stoneP.yz*1.46+stoneP.x*vec2(-.73,.27)+.013*crop.gb).rgb;
        float fibres=smoothstep(.33,.68,.58*green.g+.41*crop.a+.1*(mat.a-.5));
        float crown=smoothstep(-.29,.40,stoneLocal.y+.45*(mat.a-.5)+.19*(crop.b-.5));
        float bud=smoothstep(.503,.774,.65*green.b+.35*crop.g);
        float value=max(.17,.61+1.12*green.r+1.79*(crop.a-.51)+1.76*(mat.a-.55)+.32*bud);
        vec3 growth=mix(baseHue*vec3(.36,.29,.19),baseHue*vec3(.92,1.04,.55),
          clamp(.27+.66*crown+.37*fibres,0.,1.));
        diffuseColor.rgb=(growth*value+vec3(.14,.155,.035)*bud*crown)*(.46+.62*crown)*(1.-.41*wet);
        quartzHeight=.016*mat.a+.011*crop.b+.006*fibres;
        if(snow>0.) {
          float cover=driftCover(stoneP,topFace,dust.r,strata.b,stage)*(1.-smoothstep(.0,.45,mist));
          diffuseColor.rgb=mix(diffuseColor.rgb,firn(dust.b,strata.g),cover);
          quartzHeight*=1.-.83*cover;
        }
        diffuseColor.rgb=mix(granite,diffuseColor.rgb,detail);
        quartzHeight=mix(bed,quartzHeight,detail);
      }
    `).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
          normal=tactileNormal(-vViewPosition,normal,quartzHeight,.39);
          normal=mineralNormal(stoneP,normal,1.43-.41*wet);
    `).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.36+.17*dust.r,wet);
      roughnessFactor=mix(roughnessFactor,.48+.16*dust.r-.21*wet,polish);
      roughnessFactor=mix(roughnessFactor,.58,1.-smoothstep(-.32,-.05,stoneP.y-sea));`)},t}const J1=`
vec3 rockSurface(vec3 P, vec3 N, vec3 tint, float stage, out float relief, out float wetness) {
  vec3 v=mineralCoord(P);
  vec2 U=v.xz+v.y*vec2(.31,-.42);
  vec2 V=vec2(v.z+.47*v.x,v.y+.2*v.x);
  vec3 base=texture2D(noiseMap,(U*.86+.5)/256.).bgr;
  vec3 eroded=texture2D(noiseMap,V*vec2(1.71,.69)/256.).rgb;
  vec3 mid=.51*texture2D(noiseMap,U*vec2(6.6,4.2)/256.).rgb+
           .49*texture2D(noiseMap,V*vec2(4.1,7.2)/256.).brg;
  vec3 granules=.45*texture2D(noiseMap,(U+.16*V)*.185).rgb+
                .55*texture2D(noiseMap,(V-.21*U)*.15).rgb;
  vec4 veins=texture(mineralField,v*vec3(.058,.115,.064)+.026*(base-.5)+.011*(mid-.5));
  float exposed=smoothstep(.33,.75,eroded.b*.48+base.r*.52+.32*(mid.g-.5));
  // Interrupted fissures. Filter the narrowest lines by projected footprint
  // so distant faces do not flash as a dot in a moving shot.
  float a1=.138*v.x+.314*v.z-.047*v.y+.17*(eroded.b-.5)+.028*(mid.r-.5);
  float a2=v.y*.29+.08*v.z-.112*v.x+.133*(base.b-.5)+.023*(mid.b-.5);
  vec2 thickness=vec2(.017,.013);
  vec2 pixel=max(vec2(.001),fwidth(vec2(a1,a2)));
  vec2 dist=abs(fract(vec2(a1,a2))-.5);
  vec2 crack=thickness/(thickness+.57*pixel)*(1.-smoothstep(vec2(.0),thickness+.53*pixel,dist));
  float slit=crack.x*smoothstep(.35,.76,.51*base.g+.27*mid.r+.26*eroded.g)
            +crack.y*smoothstep(.4,.8,.39*eroded.g+.18*granules.r+.43*base.r);
  float fissure=min(1.,.51*(1.-smoothstep(.014,.157,veins.g))*exposed+.9*slit);
  float mineralFlow=texture2D(noiseMap,vec2(v.x*.86+v.z*.61+.2*base.r,v.y+.13*base.b)*vec2(.019,.00192)).r;
  float axial=dot(v,vec3(-.292,.79,.146))+.22*(base.b-.5)+.092*(mid.r-.5);
  float calcite=(1.-smoothstep(.004,.086,abs(fract(axial*.72)-.5)))*
                smoothstep(.47,.67,mid.g*.36+eroded.r*.38+base.g*.26);
  float shine=smoothstep(.66,.88,.64*granules.b+.36*mid.g);
  float oxide=smoothstep(.37,.79,eroded.r*.47+base.b*.35+mid.g*.18);
  float wet=1.-smoothstep(.04,.65,P.y-stage+.46*(base.r-.55)+.13*(mid.b-.5));
  wetness=max(wet,.88*rain);
  vec3 C=tint*mix(vec3(.86,.95,1.05),vec3(1.18,.95,.75),oxide);
  C*=.51+.23*veins.b+.34*mid.g+.21*base.g+.27*granules.r+.24*eroded.g;
  C+=vec3(.135,.119,.086)*(calcite+.64*shine);
  float moss=smoothstep(.56,.74,.51*base.r+.21*mid.r+.28*eroded.g+.24*(granules.g-.5))*
              smoothstep(-.17,.57,N.y)*smoothstep(.16,1.55,P.y);
  C=mix(C,vec3(.125,.153,.033)*(.53+.96*granules.g),.84*moss);
  C*=(1.-.64*fissure)*(.71+.34*smoothstep(-.35,.76,N.y))*(.62+.49*mineralFlow+.18*base.b);
  // Intertidal lichens and a dark band of saturated rock.
  float belt=1.-smoothstep(.04,.42,abs(P.y-.24+.26*(base.g-.5)+.17*mid.r));
  C*=(1.-.51*wet-.19*rain*(1.-wet))*(1.-.28*belt);
  relief=.095*base.b+.050*eroded.g+.046*mid.b+.018*granules.r+.033*mineralFlow+
         .011*calcite+.046*veins.a-.059*fissure+.023*moss;
  return C;
}
`;function C2(e){const t=new ea({roughness:.84});return t.onBeforeCompile=a=>{ns(a.uniforms,e),a.uniforms.slopes=e.slopes,a.uniforms.greenBed=e.greenBed;for(const s of["sea","mineralField","seed","noiseMap","rain","grainPower"])a.uniforms[s]=e[s];a.vertexShader=`varying vec3 blockP; varying vec3 localP;
`+a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      blockP=(instanceMatrix*vec4(position,1.)).xyz;
      // Fractures tilt within each block. Keep their origin fixed in the
      // stone when the camera or the water moves, and y for the foot shadow.
      vec3 drift=fract(instanceMatrix[3].zxy*vec3(.437,.618,.713))-.5;
      localP=position;
      localP.xz+=drift.xy*.136+position.y*drift.zx*.395;`),a.fragmentShader=ss+Mn+Ll+Rl+`uniform sampler2D noiseMap; uniform float sea,rain; varying vec3 blockP; varying vec3 localP;
`+_l(a,e)+Q1+J1+a.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        float faceHeight, faceWet;
        vec3 faceNormal=inverseTransformDirection(normalize(vNormal),viewMatrix);
        float mist;
        float stage=waterline(blockP,mist);
        diffuseColor.rgb=rockSurface(blockP,faceNormal,diffuseColor.rgb,stage,faceHeight,faceWet);
        // The large joint planes are much too far apart for a one-metre
        // boulder. Reopen a few thin, chipped seams at the scale of a hand.
        vec3 stoneGrid=mineralCoord(blockP);
        // Bedding belongs to the whole outcrop. The individual grains
        // inside it have no preferred direction. Blend their projections
        // on the unperturbed face so even a grazing view keeps sharp grains.
        const mat3 fabric=mat3(.36,.8,-.48,-.48,.6,.64,.8,.0,.6);
        vec4 lobe=texture(slopes,blockP*.35);
        vec4 layer=texture(slopes,(fabric*blockP)*vec3(.15,.83,.21)+.026*(lobe.abr-.5));
        vec3 w=faceNormal*faceNormal;
        w*=w;
        w/=dot(w,vec3(1.));
        mat2 diag=mat2(.8,-.6,.6,.8);
        vec3 p=blockP*.55+.006*(layer.rgb-.5);
        vec3 grit=texture2D(noiseMap,diag*p.yz).rgb*w.x+
                  texture2D(noiseMap,diag*p.zx).gbr*w.y+
                  texture2D(noiseMap,diag*p.xy).brg*w.z;
        vec3 crystal=texture2D(noiseMap,diag*p.zy*2.35).rgb*w.x+
                     texture2D(noiseMap,diag*p.xz*2.35).gbr*w.y+
                     texture2D(noiseMap,diag*p.yx*2.35).brg*w.z;
        vec4 quartz=texture(mineralField,stoneGrid*.31+.008*(grit-.5));
        float coarse=.53*quartz.b+.33*quartz.a+.14*grit.b;
        float chink=(1.-smoothstep(.014,.177,quartz.g))*smoothstep(.32,.68,.67*coarse+.33*grit.r);
        float blemish=smoothstep(.68,.86,.46*quartz.b+.57*grit.g);
        float dull=smoothstep(.43,.88,.57*grit.b+.43*grit.r);
        vec3 coat=vec3(.098,.076,.049)*(blemish+.33*dull);
        diffuseColor.rgb*=max(.14,.46+.38*grit.r+.52*coarse+.19*grit.g-.63*chink);
        diffuseColor.rgb+=coat*(1.-.52*faceWet);
        float rust=smoothstep(.52,.72,.68*layer.a+.32*quartz.b);
        vec3 band=mix(vec3(.932,.98,1.065),vec3(1.155,.96,.80),rust);
        float mica=smoothstep(.545,.755,.49*crystal.x+.33*grit.g+.18*layer.r);
        float glint=smoothstep(.59,.87,.61*crystal.z+.39*grit.r);
        diffuseColor.rgb*=band*max(.15,.908+.55*(grit.b-.42)+1.03*(crystal.r-.46)-.72*mica+1.71*(layer.a-.5)+.44*(lobe.g-.5));
        diffuseColor.rgb+=glint*vec3(.354,.345,.317)*(1.-.75*chink)*(1.-.59*faceWet);
        faceHeight+=.027*(coarse-.5)-.028*chink+.008*blemish+.005*grit.b+.003*crystal.g+.024*layer.a;
        if(greenBed>0.){
          float rise=blockP.y-stage;
          vec3 sprig=clamp(.5+1.54*(lobe.agb-.5)+.55*(layer.gbr-.5),0.,1.);
          float stain=smoothstep(-1.6,-.52,rise)*(1.-smoothstep(.09,.47,rise+.33*(sprig.g-.5)+.22*(grit.b-.5)));
          float shade=clamp(.52+.28*faceNormal.y+.45*sprig.r,.0,1.);
          float mats=smoothstep(.29,.63,sprig.r+.37*(grit.g-.5)+.29*chink);
          vec3 moss=vec3(.084,.102,.016)*(.38+.81*sprig.b+.33*grit.r)*(1.-.56*chink);
          diffuseColor.rgb=mix(diffuseColor.rgb,moss,stain*greenBed*shade*(.31+.69*mats));
          diffuseColor.rgb*=.57+.43*smoothstep(-.04,.39,rise+.21*(sprig.g-.5));
          faceHeight+=.031*stain*mats;
          // Taper both fissures where the layer becomes continuous.
          vec2 opening=.24+.76*smoothstep(vec2(.34),vec2(.57),
                              .42*quartz.ab+.58*lobe.ar);
          rockEdge(diffuseColor.rgb,faceHeight,localP,rise,sprig,grit,opening);
        }
        diffuseColor.rgb*=1.-mist*.60;
        faceWet=max(faceWet,mist);
        if(snow>0.) {
          vec2 clump=texture2D(noiseMap,blockP.xz*.016).gb;
          float cap=driftCover(blockP, faceNormal.y,clump.r,clump.g,stage)*(1.-smoothstep(.0,.45,mist));
          diffuseColor.rgb=mix(diffuseColor.rgb,firn(clump.r,clump.g),cap);
          faceHeight*=1.-.82*cap;
        }
        diffuseColor.rgb*=.39+.71*smoothstep(-.51,.21,localP.y);`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
          normal=tactileNormal(-vViewPosition,normal,faceHeight*.68,.56);
          normal=mineralNormal(blockP,normal,1.47-.23*faceWet);`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor, .375+.17*(1.-smoothstep(-.5,.04,blockP.y-sea)),faceWet);`)},t}function D2(e){const t=new ea({roughness:.89,side:We});return t.onBeforeCompile=a=>{ns(a.uniforms,e),a.uniforms.slopes=e.slopes,a.uniforms.greenBed=e.greenBed,a.uniforms.mineralField=e.mineralField,a.uniforms.seed=e.seed,a.uniforms.sea=e.sea,a.uniforms.biome=e.biome,a.uniforms.noiseMap=e.noiseMap,a.uniforms.grainPower=e.grainPower,a.uniforms.rain=e.rain,a.uniforms.footMap=e.footMap,a.uniforms.rootMat=e.rootMat,a.uniforms.trackMap=e.trackMap,a.uniforms.hiddenSetts=e.hiddenSetts,a.uniforms.showTrack=e.showTrack,a.uniforms.spillMap=e.spillMap,a.uniforms.naturalLight=e.day,a.uniforms.rooms=e.litRooms,a.uniforms.gravelMap=e.gravelMap,a.uniforms.beach=e.beach,a.uniforms.sandSun=e.sun,a.uniforms.clasts=e.clasts,a.uniforms.clastSize=e.res,a.uniforms.sandWind=e.breeze,a.uniforms.sedimentMap=e.sedimentMap,a.uniforms.occlude=e.occlude,a.uniforms.cascades=e.cascades,a.uniforms.hasCascade=e.hasCascade,a.vertexShader=`uniform vec2 clastSize; varying float clastFocal; uniform sampler2D cascades; uniform float hasCascade; attribute float channelWear;varying float eroded,reachHeight;attribute vec4 pigment; varying vec4 paint;varying vec3 worldP;
`+a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
clastFocal=clastSize.y*.5*abs(projectionMatrix[1].y);worldP=position;paint=pigment;eroded=channelWear;reachHeight=hasCascade>.5?texture2D(cascades,position.xz*(2.5/161.)+.5).r:0.;`),a.fragmentShader=ss+Mn+Ll+`uniform float hasCascade;varying float eroded,reachHeight;uniform sampler2D trackMap,footMap,rootMat,gravelMap,spillMap; uniform float showTrack,occlude,naturalLight,rooms; varying vec4 paint;varying vec3 worldP;uniform float sea,biome,rain;uniform sampler2D noiseMap;
`+K1+Xp+Rl+J1+Yp+Gp+a.fragmentShader.replace("#include <color_fragment>",`
 vec2 q=worldP.xz;
 float h=worldP.y-sea;
 float occlusion=texture2D(footMap,q/64.+.5).r;
 vec3 landNormal=inverseTransformDirection(normalize(vNormal),viewMatrix);
 float detailHeight=0.;
 // Shared spatial noise. Mip selection suppresses crawling grains on long shots.
 float a=texture2D(noiseMap,(q*.45+.5)/256.).r;
 float b=texture2D(noiseMap,(q*3.+.5)/256.).g;
 float c=texture2D(noiseMap,(q*15.+.5)/256.).a;
 vec3 grains=texture2D(noiseMap,q*(42./256.)).rgb;
 vec3 sand=mix(vec3(.58,.42,.24),vec3(.99,.88,.68),a*.46+b*.22+c*.32);
 float wash=h+.17*(a-.5)+.086*(b-.5);
 sand*=.56+.44*smoothstep(.19,.62,wash);
 sand*=mix(vec3(.91,.97,1.),vec3(1.),smoothstep(.0,.56,wash));
 vec3 grass=mix(vec3(.065,.13,.024),vec3(.33,.4,.065),b*.5+a*.38+c*.12);
 float detail=grains.r;
 float stoneHeight,stoneDamp;
 vec3 stoneColor=rockSurface(worldP,landNormal,
   biome<1.5?vec3(.416,.359,.281):vec3(.282,.255,.221),sea+reachHeight,stoneHeight,stoneDamp);
 float mineralLight=1.+.16*(a-.5)+.14*(grains.r-.5);
 sand*=mix(1.,mineralLight,.16);
 if(biome<1.5){
   // Lime sand. Opaque land is cached, so only the water surface animates
   // over the tide mark. Mip-filter the grains when the camera backs away.
   vec3 dune=texture2D(noiseMap,(q*vec2(1.34,.83)+.39*a)/256.).rgb;
   float wet=1.-smoothstep(.085,.45,wash+.12*(dune.r-.5)+.035*(c-.5));
   float stain=1.-smoothstep(.045,.23,abs(wash-.39+.14*(dune.r-.5)));
   float fleck=smoothstep(.74,.97,.56*grains.g+.44*grains.b);
   float lum=.966+.19*(grains.r-.5)+.105*(c-.43)-.45*fleck;
   vec3 pale=mix(vec3(.74,.58,.38),vec3(.99,.936,.797),.35+.25*a+.35*dune.b);
   vec3 moist=vec3(.53,.386,.239)*(.78+.18*a+.29*dune.g-.15*rain);
   sand=mix(pale*(1.-.085*rain),moist,wet)*lum*(1.-stain*(.037+.098*b));
   sand*=.94+.08*mineralLight;
   if(biome<.5) {
     // Shell grit tends to collect in sheltered pockets against the
     // limestone. Preserve light, open tongues of sand between heads.
     vec4 shell=texture2D(gravelMap,mat2(.31,-.27,.27,.31)*q+.047*vec2(a,b));
     float deep=1.-smoothstep(-1.3,-.25,h);
     float debris=smoothstep(.22,.69,.43*b+.37*c+.32*grains.b-.14);
     float grit=deep*(.16+debris*.35+.45*smoothstep(.07,.62,occlusion));
     vec3 beachRock=mix(vec3(.32,.23,.087),vec3(.69,.58,.35),shell.g)*(shell.r*1.05+.078);
     sand=mix(sand*mix(vec3(1.),vec3(.86,.95,1.02),deep),beachRock,grit);
     detailHeight+=.034*grit*shell.b;
   }
   grass=mix(vec3(.047,.079,.018),vec3(.31,.37,.09),.18*b+.29*a+.45*dune.g+.08*c);
   grass*=.79+.41*grains.b;
 }
 if(biome>1.5&&biome<4.5)sand=mix(stoneColor,vec3(.18,.21,.115),.23*a);
 if(biome>3.5&&biome<4.5){
   float datum=worldP.y;
   float bank=(1.-smoothstep(.44,1.58,abs(datum-.18)))*smoothstep(.12,.67,a+.21*b);
   // Two overlapping gravel populations, with different depositional axes.
   vec2 gravelUV=q/4.5;
   vec2 drape=gravelUV+.037*vec2(a,b);
   vec4 grainsA=texture2D(gravelMap,mat2(.91,-.41,.41,.91)*drape);
   vec4 grainsB=texture2D(gravelMap,mat2(.88,1.31,-1.31,.88)*drape.yx+.21);
   float braid=smoothstep(.31,.77,.31*b+.58*a+.17*c);
   vec4 packedRock=mix(grainsB,grainsA,braid);
   vec3 tint=mix(vec3(.8,.86,.88),vec3(1.09,.92,.72),packedRock.g);
   vec3 gravel=tint*(.027+.69*packedRock.r)*(.84+.23*a+.17*c);
   sand=mix(sand,gravel,bank);
   detailHeight=.059*bank*packedRock.b;
   float damp=.47+.53*smoothstep(-.05,.41,wash);
   sand*=damp;
   stoneColor*=.69+.31*damp;
 }
 if(biome>2.5&&biome<3.5){
   // Pebble bars give way to a finer, darker bed. Use the same deposits on
   // either side of the waterline, covering rock only where slopes allow.
   vec2 beachUV=q/4.5+.021*vec2(a,b);
   vec4 big=texture2D(gravelMap,mat2(.71,-.32,.32,.71)*beachUV);
   vec4 small=texture2D(gravelMap,mat2(1.71,.97,-.97,1.71)*beachUV.yx+.53);
   float lens=smoothstep(.28,.81,.63*a+.27*b+.18*c);
   vec4 pea=mix(small,big,lens);
   float gravel=smoothstep(.66,.944,landNormal.y)*(1.-smoothstep(.59,1.21,h+.37*(a-.5)))*(.55+.42*lens);
   vec3 tint=mix(vec3(.71,.8,.83),vec3(1.,.877,.64),pea.g);
   vec3 pebble=tint*(.031+.67*pea.r)*(.84+.23*a+.17*c);
   sand=mix(sand,pebble,gravel);
   float fresh=1.-smoothstep(-.16,.22,wash);
   float submerged=1.-smoothstep(-.11,.02,h);
   float turf=greenBed*smoothstep(-3.,-.56,h)*(1.-smoothstep(.0,.14,wash))*smoothstep(.4,.69,.32*b+.25*c+.33*a+.24*big.r);
   sand=mix(sand,vec3(.096,.126,.041)*(.51+.86*pea.r+.32*grains.g),turf*.8);
   sand*=mix(vec3(1.),vec3(.57,.61,.58),fresh);
   sand*=mix(vec3(1.),vec3(.87,.99,.96),submerged);
   detailHeight+=.034*gravel*pea.b;
 }
 float slope=1.-abs(landNormal.y);
 sand=mix(sand,stoneColor,biome<1.5?smoothstep(.19,.42,slope+.08*(b-.5)):smoothstep(.12,.39,slope));
 grass=mix(grass,stoneColor,smoothstep(.07,.38,slope));
 float sward=smoothstep(1.02,1.97,(biome>3.5&&biome<4.5?worldP.y:h)+.68*(b-.5)+.37*a);
 if(biome<1.5){
   vec4 grit=texture2D(gravelMap,mat2(.49,.83,-.83,.49)*q+.014*vec2(c,b));
   vec3 shell=texture2D(noiseMap,q*vec2(.73,.65)).rgb;
   float rooted=texture2D(rootMat,q/64.+.5+vec2(b-.5,c-.5)*.0024).r;
   float base=smoothstep(.07,.38,h);
   float salt=smoothstep(.71,.954,.64*shell.y+.36*shell.z);
   float speck=smoothstep(.68,.95,.45*grains.r+.48*shell.g+.07*grit.b);
   float turf=smoothstep(.30,.73,.68*rooted+.24*c+.20*grains.r);
   float shoulder=h+.66*(b-.5)+.82*(a-.5)+.46*(c-.5)+.29*(grains.b-.5);
   sward=smoothstep(1.05,1.61,shoulder+.32*turf);
   vec3 lining=mix(vec3(.101,.051,.023),vec3(.31,.27,.12),grit.g);
   sand=mix(sand,lining,base*clamp(.65*turf+.61*speck+.21*rooted,0.,.77));
   sand*=1.+base*(.54*(shell.r-.5)+.26*salt+.22*(grit.b-.47)
                      +salt*(shell.r-.47)*1.03);
   grass*=.72+.54*grains.r+.47*(grit.b-.5)+.32*(shell.g-.5);
   detailHeight+=base*(.0028*shell.r+.002*salt+.0038*grit.b-.0023*speck);
 }
 if(biome>2.5&&biome<4.5){
   // At the shoreline a fringe of moss and fine roots grows out from
   // each stand, leaving gaps of darker soil among smaller gravel.
   float rooted=texture2D(rootMat,q/64.+.5+vec2(b-.5,c-.5)*.0022).r;
   float bank=smoothstep(-.02,.16,h)*(1.-smoothstep(.096,.33,slope));
   float mottling=.57*(b-.5)+.59*(c-.5)+.29*(grains.r-.5);
   float toes=smoothstep(.095,.66,h+mottling*.58);
   float cushion=bank*smoothstep(.13,.73,rooted*(1.12+mottling)+.26*mottling);
   float margin=bank*smoothstep(.15,.87,h+.48*(b-.5)+.31*(c-.5));
   float humus=clamp(.51*margin+.54*cushion,0.,1.);
   vec3 earth=mix(vec3(.025,.013,.008),vec3(.222,.15,.082),clamp(.37*b+.35*grains.g+.28*c+.46*mottling,0.,1.));
   sand*=.71+.28*grains.b+.19*c;
   sand=mix(sand,earth,humus*(1.-sward));
   grass=mix(grass,vec3(.081,.095,.013)*(.32+1.24*b+.57*c),cushion*.86);
   grass*=.48+.65*grains.b+.32*c;
   sward=max(sward,cushion*(.071+.59*toes));
   detailHeight+=cushion*(.055*c+.019*grains.g+.091*b);
   // Fine interstitial grit and moss sit on the same relief, following the
   // wet fringe below and above the water surface. All taps use mipmaps.
   vec2 litterUV=q*mat2(.498,-.255,.255,.498)+.1+.043*vec2(a,b);
   vec4 grit=texture2D(gravelMap,litterUV);
   vec3 fines=texture2D(noiseMap,mat2(.751,-.36,.36,.751)*q).rgb;
   float damp=1.-smoothstep(.02,.22,wash+.021*(grit.r-.5));
   float fraction=smoothstep(.21,.57,grit.r+.26*(fines.g-.5)+.14*(grains.b-.5));
   float minerals=.53+.44*grit.g+.49*fines.r;
   float clods=smoothstep(.06,.32,grit.b+.14*(fines.r-.54));
   vec3 soilMatrix=mix(vec3(.051,.031,.013),vec3(.231,.205,.157),.61*b+.23*a+.16*c);
   vec3 pieces=mix(vec3(.056,.076,.088),vec3(.268,.197,.126),grit.g)*(.41+1.57*grit.r)*minerals;
   float reach=(1.-smoothstep(1.35,2.4,h))*smoothstep(-1.27,-.093,h);
   float field=reach*(1.-.27*cushion);
   sand=mix(sand,mix(soilMatrix,pieces,clamp(fraction*.71+.71*clods,.0,1.)),field*.64);
   float fineMask=clamp(1.17-.53*cushion+.56*(grit.b-.3),.33,1.34);
   sand*=mix(1.,(.19+.28*grains.r+.74*fines.r+.81*fraction)*(1.-.58*damp)*fineMask,reach);
   grass*=mix(1.,.51+.91*fines.b+.38*(grit.r-.5),reach);
   detailHeight+=field*(.036*grit.b+.009*fines.r+.013*fraction+.003*grit.g);
   // The steep apron of a damp bank retains dark organic matter and
   // tiny pockets of moss even where tall sedges cannot take root.
   float edge=greenBed*reach*smoothstep(-.05,.15,h)*smoothstep(.035,.18,slope);
   float pocket=smoothstep(.22,.74,.66*b+.29*c+.16*(fines.b-.5)+.46*mottling);
   float baseDew=1.-smoothstep(-.015,.15,h+.07*(grit.b-.42));
   vec3 peat=mix(earth,vec3(.083,.098,.021)*(.38+fines.b+.32*c),pocket);
   sand=mix(sand,peat*(.43+.58*grit.r+.35*grains.g),edge);
   sand*=1.-greenBed*reach*baseDew*.49;
   detailHeight+=edge*(.036*pocket+.017*fines.g);
 }
 if(season>0. && biome>1.5){
   if(season==1.)grass*=vec3(1.09,1.14,1.08);
   if(season==2.)grass*=vec3(.70,.886,.92);
   vec3 straw=mix(vec3(.118,.071,.029),vec3(.39,.29,.12),.51*a+.49*b);
   if(season>=3.)grass=mix(grass,straw,(1.-smoothstep(.15,.43,slope))*(season==4.?.84:.25+.58*c));
 }
 vec2 beachDx=dFdx(q),beachDy=dFdy(q);
 float litSand=1., sandGlaze=0.;
 if(beach>.5 && grainPower>0.){
   float band=smoothstep(-.43,-.04,h)*(1.-sward)*(1.-smoothstep(.056,.25,slope));
   float wetSand=1.-smoothstep(.08,.47,wash);
   limestone(worldP,landNormal,beachDx,beachDy,wetSand,band*(1.-paint.a),
             vec3(a,b,c),occlusion,sand,detailHeight,litSand,sandGlaze);
 }
 diffuseColor.rgb=mix(sand,grass,sward);
 diffuseColor.rgb=mix(diffuseColor.rgb,paint.rgb*(.62+.38*b+.23*c),paint.a);
 // An oblique section through clasts and finer inclusions in the cliff.
 // A thin layer of spray wets the surface but leaves light in the gaps.
 if(hasCascade>.5){
   float cliff=smoothstep(.10,.51,slope)*smoothstep(.06,.68,eroded);
   // A footprint painted horizontally below a stone should not run
   // the full height of the vertical cliff behind it.
   occlusion*=1.-.39*cliff;
   vec3 axis=vec3(.8*worldP.x+.6*worldP.z,1.3*worldP.y-.48*worldP.x-.31*worldP.z,.8*worldP.z-.6*worldP.x);
   vec4 scale=texture(slopes,axis*.16);
   vec3 core=axis*.155+.092*(scale.rgb-.5);
   // Trace across a depth of rock along the ray into the wall.
   vec3 view=normalize(cameraPosition-worldP);
   vec3 lateral=view-landNormal*dot(view,landNormal);
   vec3 reliefAxis=vec3(.8*lateral.x+.6*lateral.z,1.3*lateral.y-.48*lateral.x-.31*lateral.z,.8*lateral.z-.6*lateral.x);
   float lift=.023*cliff/(.58+max(.0,dot(view,landNormal)));
   vec3 stride=lift*reliefAxis;
   vec4 plates=texture(mineralField,core+stride);
   float facet=1.-.94*smoothstep(.22,.91,.65*plates.g+.4*plates.a);
   plates=texture(mineralField,core+stride*(1.-1.55*facet));
   float seam=smoothstep(.01,.28,plates.g);
   float face=clamp(.19+.38*seam+.72*(plates.a-.5),0.,1.);
   plates=texture(mineralField,core+stride*(face-.65*facet));
   axis+=stride*(face-.65*facet)/.155;
   vec4 cut=texture(mineralField,axis*.518+.051*(scale.bgr-.5));
   vec4 grit=texture(slopes,worldP*1.41);
   float dark=1.-smoothstep(.019,.194,plates.g);
   float chip=1.-smoothstep(.011,.176,cut.g);
   float shelf=smoothstep(.17,.79,plates.b+.27*(cut.b-.5));
   float crack=clamp(.79*dark+.49*chip*(.19+shelf),.0,1.);
   float lichen=smoothstep(.56,.72,.56*plates.a+.32*scale.g+.12*grit.b+.14*(cut.b-.5));
   vec3 rock=mix(vec3(.107,.108,.103),vec3(.32,.273,.197),shelf);
   rock=mix(rock,vec3(.068,.086,.029),lichen*.76);
   float salt=smoothstep(.51,.68,.71*grit.b+.29*cut.a);
   rock=mix(rock,stoneColor,.31)*(.41+.71*grit.b+.62*scale.a+.43*cut.a)*(1.-.73*crack);
   rock+=salt*vec3(.082,.069,.059)*(1.-.64*crack);
   rock*=mix(vec3(1.),.24+2.36*paint.rgb,paint.a);
   // Keep the existing diffuse bounce in the deepest recesses.
   float shade=smoothstep(.22,.96,occlusion);
   rock*=1.-.23*stoneDamp;
   float mottling=.44*grit.b+.38*cut.a+.18*grit.a;
   rock=mix(rock,diffuseColor.rgb*(.51+.97*mottling)+.027*salt,.54*shade);
   rock+=vec3(.039,.035,.027)*(1.-crack)*(.28+.72*salt);
   diffuseColor.rgb=mix(diffuseColor.rgb,rock,cliff);
   detailHeight+=cliff*(.071*plates.a-.064*dark+.029*cut.a-.026*chip+.007*grit.b);
 }
 if(reachHeight>.002){
    float above=h-reachHeight;
    float bank=smoothstep(.0,.33,reachHeight)*(1.-smoothstep(.17,.79,above));
    vec2 face=vec2(q.x*.64+q.y*.77,worldP.y-.15*q.x);
    vec3 chips=texture2D(noiseMap,face*10./256.).rgb;
    float dark=1.-smoothstep(-.21,.38,above+.26*(chips.x-.5));
    float lichen=smoothstep(.42,.82,.39*b+.34*chips.g+.27*grains.b)*smoothstep(-.2,.31,above);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.37,.45,.42)*(.76+.46*chips.r),dark*bank);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.048,.078,.012)*(.35+chips.g),lichen*bank);
    detailHeight+=bank*(.034*chips.x+.019*chips.b);
 }
 float outcrop=smoothstep(.07,.38,slope);
 float blade=sward*(1.-outcrop);
 detailHeight+=.0024*grains.b+.006*c+.016*b+blade*(.008*grains.g+.031*c+.048*b)
   +outcrop*stoneHeight;
 if(showTrack>.5){
   vec4 pathData=texture2D(trackMap,q/64.+.5);
   float belt=pathData.r;
   float worn=smoothstep(.15,.43,belt+.138*(c-.5)+.165*(grains.g-.5))*smoothstep(-.13,.37,h);
   // Lose the track before the pier, where the path cannot continue
   // vertically into the water below the wooden deck.
   worn*=1.-smoothstep(.046,.22,slope)*smoothstep(.0,.56,.67-h);
   vec4 grit=texture2D(gravelMap,q*.274);
   vec3 path=mix(vec3(.267,.164,.094),vec3(.523,.398,.265),.19+.45*a+.24*grains.g+.12*c);
   path*=.77+.22*b+.17*grains.r+.14*grit.b;
   float fleck=smoothstep(.58,.78,grit.g)*smoothstep(.2,.52,grains.b);
   path=mix(path,vec3(.59,.514,.39)*(.75+.43*grit.b),fleck*(1.-.62*belt));
   path*=1.-.26*rain-.16*(1.-smoothstep(.0,.63,h));
   diffuseColor.rgb=mix(diffuseColor.rgb,path,worn);
   detailHeight=mix(detailHeight,.012*grit.b+.003*grains.g+.035*b,worn);
   litSand=mix(litSand,1.,worn);
   sandGlaze*=1.-worn;
   blade*=1.-worn;
   if(showTrack>1.1 && pathData.g>.034 && pathData.a>.81){
      float margin=4.6*(pathData.g-.5);
      float theta=(pathData.b-.5)*6.2831853;
      float station=dot(q,vec2(cos(theta),sin(theta)));
      float coverage=smoothstep(-1.09,-.89,margin)*smoothstep(-.05,.23,h)*(1.-smoothstep(.083,.24,slope));
      vec4 granite=fanPaving(q,margin,grains.rgb,grit.rgb,rain,station);
      diffuseColor.rgb=mix(diffuseColor.rgb,granite.rgb,coverage);
      detailHeight=mix(detailHeight,granite.a,coverage);
      litSand=mix(litSand,1.,coverage);
      sandGlaze*=1.-coverage;
      blade*=1.-coverage;
   } else if(showTrack>1.5 && pathData.g>.034){
      float margin=4.6*(pathData.g-.5);
      float surface=smoothstep(-1.48,-1.23,margin)*smoothstep(-.05,.23,h)*(1.-smoothstep(.083,.24,slope));
      float theta=(pathData.b-.5)*6.2831853;
      float station=dot(q,vec2(cos(theta),sin(theta)));
      float large=smoothstep(.372,.479,pathData.a);
      float px=clamp(fwidth(margin),.007,.14);
      float line=(1.-smoothstep(.032,.052+px,abs(margin-.184)))*large;
      float kerb=1.-smoothstep(.082,.106+px,abs(margin+.031));
      float edge=(1.-smoothstep(.016,.039+px,abs(abs(margin+.031)-.103)));
      float sidewalk=1.-smoothstep(-.128,-.106+px,margin);
      vec2 blocks=vec2(station*1.72,margin*3.4);
      vec2 joint=abs(fract(blocks+.5)-.5);
      float seam=(1.-smoothstep(.026,.062,min(joint.x,joint.y)))*(1.-smoothstep(.096,.49,length(fwidth(blocks))));
      float film=.33*grit.b+.39*grains.g+.18*c+.1*a;
      vec3 binder=texture2D(noiseMap,q*.372).rgb;
      float pits=smoothstep(.64,.88,binder.r+.116*(grit.r-.5));
      float cracks=1.-smoothstep(.0,.027+px*.017,abs(fract(.68*station+.094*grit.b+.158*b)-.5));
      float wear=mix(.67+grit.g*.73+pits*.46,.75+.57*binder.g,sidewalk);
      vec3 road=mix(vec3(.026,.031,.042),vec3(.113,.125,.146),film);
      road=mix(road,vec3(.645,.623,.549)*(.44+.95*film),line*smoothstep(.225,.52,film));
      road=mix(road,vec3(.214,.194,.168)*(.46+.83*film)*(1.-.56*seam),sidewalk);
      road=mix(road,vec3(.24,.24,.25)*(.62+.76*film),kerb);
      road*=1.-.71*edge;
      road*=wear*(1.-.32*cracks*kerb)*(1.-.48*rain);
      diffuseColor.rgb=mix(diffuseColor.rgb,road,surface);
      detailHeight=mix(detailHeight,.009*film+.003*binder.r-.014*edge+.014*kerb+.019*sidewalk-.014*seam*sidewalk,surface);
      litSand=mix(litSand,1.,surface);
      sandGlaze*=1.-surface;
      blade*=1.-surface;
   }
 }
 float flake=0.;
 if(snow>0.){
    flake=settle(worldP,landNormal.y,grains.r,.32*a+.39*b+.29*c,sea+reachHeight,true);
    flake*=1.-.62*smoothstep(.57,1.,occlusion);
    diffuseColor.rgb=mix(diffuseColor.rgb,firn(grains.b,b),flake);
    detailHeight=mix(detailHeight,.0014*grains.b+.023*b+.006*c,flake);
 }
 float footprint=max(length(beachDx),length(beachDy));
 float resolution=1.-smoothstep(.013,.052,footprint);
 vec2 lightAtFoot=clastLight(worldP,sandSun,footprint,
    beach*occlude*resolution*(1.-smoothstep(.95,1.39,abs(h))));
 diffuseColor.rgb*=1.-occlude*pow(max(0.,occlusion),.87)*.965;
 diffuseColor.rgb*=mix(.79+.16*detail+.135*a+.106*c,.99,flake*.95);
 diffuseColor.rgb*=1.-blade*(1.-flake)*(.33*(1.-grains.g)+.22*rain);
 `).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
           if(naturalLight<.84 && rooms>.0){
             vec4 reachLight=texture2D(spillMap,q/64.+.5);
             float spill=reachLight.r;
             float lux=rooms*(1.-smoothstep(.05,.84,naturalLight))*spill*smoothstep(-.31,.43,h);
             vec3 lamps=(diffuseColor.rgb*.76+.023)*vec3(1.,.47,.169)*lux;
             if(showTrack>1.5){
                float wetEdge=rooms*(1.-smoothstep(.05,.81,naturalLight))*smoothstep(-.19,.26,h);
                lamps=lamps*.26+reachLight.gba*(.039+diffuseColor.rgb*.865)*wetEdge;
             }
             totalEmissiveRadiance+=lamps;
           }`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      float dampFace=1.-smoothstep(-.11,.36,wash);
      roughnessFactor=mix(roughnessFactor,.41+.14*b,mix(max(.57*rain,dampFace)*(1.-blade),stoneDamp,outcrop));
      roughnessFactor=mix(roughnessFactor,.24+.19*(1.-dampFace),sandGlaze*(1.-flake));`).replace("#include <lights_fragment_begin>",`#include <lights_fragment_begin>
           float lightGrain=mix(litSand,1.,flake)*lightAtFoot.x;
           reflectedLight.directDiffuse*=lightGrain;
           reflectedLight.directSpecular*=lightGrain;`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
           reflectedLight.indirectDiffuse*=lightAtFoot.y;
           reflectedLight.indirectSpecular*=lightAtFoot.y;`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        normal=tactileNormal(-vViewPosition,normal,detailHeight*.82,(biome>2.5&&biome<4.5)?.71:.47);
        normal=mineralNormal(worldP,normal,(.38+.53*outcrop+.46*blade)*(1.-.72*flake));`)},t}const Gc=`
uniform sampler2D reflectedLand,hydroField,froth,rainMap;uniform float inspect,roughSea,speed,flowPhase,beach;uniform vec2 breeze;uniform float golden;
uniform float shoalActive; uniform sampler2D shoalImage,shoalDepth;
uniform sampler2D shore,travel,d0,d1,d2,s0,s1,s2,s3,opaque,zbuf;
uniform vec3 eye,sun,light,sky,water,absorb;
uniform float amber,beam,flux;
uniform mat4 clipToGround;
uniform vec2 res;
uniform float time,amp,sea,day,cloud,rain,river,lake,base,spume,refractBed,polarizer;
varying vec3 mirroredClip;
varying vec4 reach;
varying vec2 basinGradient;
varying vec3 pos;
varying float surf,sideDepth;
varying vec2 riverSlope;
`,ls=`
uniform sampler2D cascades;
uniform float hasCascade;
uniform sampler2D modes;
uniform float riverHeight;uniform vec4 waveMix;
${El}
vec3 wavePoint(vec2 q,out float crest){
 vec2 uv=q/64.+.5;
 float h=texture2D(shore,(uv*160.+.5)/161.).r;
 if(hasCascade>.5){
   vec4 c=texture2D(cascades,(uv*160.+.5)/161.);
   if(c.r>.001){
     float depth=max(0.,c.r-h);
     crest=sin(5.1*q.x+3.4*q.y-4.3*time)+.63*sin(7.5*q.y-3.1*q.x-6.1*time);
     float wobble=min(depth*.16,.006+.042*c.a)*crest;
     return vec3(q.x,sea+c.r+wobble-.002,q.y);
   }
 }
 if(river>.5){
   vec4 m=texture2D(modes,(uv*160.+.5)/161.);
   crest=dot(m,waveMix);
   return vec3(q.x,sea+riverHeight*crest,q.y);
 }
 vec4 tr=texture2D(travel,uv);
 vec3 d=texture2D(d0,q/600.).xyz+texture2D(d1,q/85.).xyz+texture2D(d2,q/12.).xyz;
 float depth=max(0.,-h);
 float wavePhase=beachPhase(q,tr.r,time);
 float edge=smoothstep(0.,1.4,32.-max(abs(q.x),abs(q.y)));
 crest=sin(wavePhase)*min(1.6,tr.a)*exp(-depth*.26);
 // The depth-limited envelope acts on the combined train, including
 // the refracted component. Never expose the bed with a deep-water trough.
 float limit=.355*depth;
 float incident=d.y*amp*smoothstep(.04,2.35,depth)+crest*min(.24*amp,depth*.23);
 float H=limit*tanh(incident/max(.035,limit));
 // Short uprush, slower withdrawal. Move the contact line over the terrain.
 H+=uprush(h,tr,amp,wavePhase);
 vec3 pos=vec3(q.x,sea+H,q.y);
 pos.xz+=d.xz*edge*min(amp,roughSea>.5?.41:.72)*smoothstep(.5,6.,depth);
 return pos;
}
`,Nl=`
 uniform sampler2D support;
 uniform vec4 vessel;
 uniform vec3 drive;
 void contactWithHull(inout vec3 pos,inout vec2 riverSlope){
 if(drive.x>=0.){
   vec2 v=pos.xz-vessel.xy;
   vec2 local=vec2(dot(v,vessel.zw),dot(v,vec2(-vessel.w,vessel.z)));
   float d=length(local/vec2(3.21,1.23));
   if(d<1.65){
     vec3 line=texture2D(support,vec2(.5)).xyz;
     // Keep a wet contact patch at the hull. Away from the hull leave FFT waves intact.
     float h=line.x+dot(line.yz,local);
     float contact=.92*(1.-smoothstep(.78,1.65,d));
     riverSlope=mix(riverSlope,line.y*vessel.zw+line.z*vec2(-vessel.w,vessel.z),contact);
     pos.y=mix(pos.y,h,contact);
     pos.y+=.13*drive.x*exp(-19.*abs(d-1.12))*smoothstep(-1.,2.,local.x);
   }
 }
 }
`;function Yc(e,t){return new je({uniforms:e,defines:t?{WALL:1}:{},side:t?E0:We,vertexShader:Gc+ls+(t?"":Nl)+`
 void main(){
 vec2 q=position.xz;
 pos=wavePoint(q,surf);
 reach=vec4(0.);
 basinGradient=vec2(0.);
 if(hasCascade>.5){
   vec2 tc=q*(2.5/161.)+.5;
   reach=texture2D(cascades,tc);
   if(reach.r>.0){
     vec2 e=vec2(1./161.,0.);
     vec4 heights=vec4(texture2D(cascades,tc+e).r,texture2D(cascades,tc-e).r,texture2D(cascades,tc+e.yx).r,texture2D(cascades,tc-e.yx).r);
     heights=mix(vec4(reach.r),heights,step(vec4(.001),heights));
     basinGradient=vec2(heights.x-heights.y,heights.z-heights.w)/.8;
   }
 }
 sideDepth=0.;
 riverSlope=vec2(0.);
 #ifndef WALL
 if(river>.5){
   vec2 tc=q*(2.5/161.)+.5;
   vec2 dx=vec2(1./161.,0.);
   vec4 weights=riverHeight*waveMix;
   riverSlope=vec2(dot(weights,texture2D(modes,tc+dx)-texture2D(modes,tc-dx)),
                   dot(weights,texture2D(modes,tc+dx.yx)-texture2D(modes,tc-dx.yx)))/.8;
 }
 #endif
 #ifdef WALL
 sideDepth=-position.y;
 float bank=texture2D(shore,q*(2.5/161.)+.5).r+sea;
 pos.y=mix(max(bank,pos.y),bank,sideDepth);
 #else
 contactWithHull(pos,riverSlope);
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 // Reflect the actual displaced surface in the still water plane, then
 // project it into the flipped camera. A screen-space Y flip alone drifts.
 vec4 reflectedPos=gl_Position+projectionMatrix*viewMatrix[1]*(2.*(sea-pos.y));
 mirroredClip=vec3(reflectedPos.x,-reflectedPos.y,reflectedPos.w);
 }`,fragmentShader:Gc+Tl+W1+El+K1+rs+e2+d2+Bp+(t?"":u2+S2+Op)+`
 void main(){
 vec2 uv=gl_FragCoord.xy/res;
 vec3 sight=normalize(cameraPosition-pos);
 vec2 q=pos.xz;
 vec4 sh=texture2D(shore,q*(2.5/161.)+.5);
 float bed=sh.r+sea;
 float inland=smoothstep(.002,.07,reach.r);
 float depth=max(.0,pos.y-bed);
 {
 vec4 channel=vec4(0.);
 if(river>.5){
   channel=texture2D(hydroField,q*(2.5/161.)+.5);
   channel.xy=threadVelocity(q,channel.xy,sh.ba,flowPhase);
 }
 vec2 velocity=mix(channel.xy*speed,reach.gb,inland);
 vec2 x=q;
 #ifndef WALL
 if(inspect>.5){
   vec4 baseColor=texture2D(opaque,uv);
   float height=pos.y-sea;
   if(inspect>3.5){
     // The mirror is never rendered in this view. Reuse its sampler.
     vec3 field=river>.5?texture2D(reflectedLand,q/64.+.5).rgb:crestTraces(q,height);
     gl_FragColor=vec4(mix(baseColor.rgb*.57,field,.57+.4*smoothstep(.04,1.8,depth)),1.);
   }else if(inspect>2.5){
     vec2 grid=q/.8;
     vec2 d=abs(fract(grid+.5)-.5)/max(vec2(.001),fwidth(grid));
     float line=1.-smoothstep(.0,.97,min(d.x,d.y));
     vec3 thread=mix(vec3(.035,.36,.53),vec3(.37,1.,.86),.5+.47*sin(height*4.+time));
     gl_FragColor=vec4(mix(baseColor.rgb,thread,.045+.74*line),1.);
   }
   else if(inspect>1.5){
     float band=height*3.1+.36*time;
     float line=1.-smoothstep(.015,.04+fwidth(band),abs(fract(band)-.5));
     gl_FragColor=vec4(mix(baseColor.rgb,vec3(.25,.96,1.),.06+.35*line),1.);
   }else{
     float ca=sin(q.x*1.78+1.83*sin(q.y*1.9+time)+time)+cos(q.y*2.2+sin(q.x*1.63-time)+surf);
     gl_FragColor=vec4(baseColor.rgb*(.94+.49*exp(-9.*abs(ca)))+vec3(.0,.04,.055),1.);
   }
   #include <colorspace_fragment>
   return;
 }
 #endif
 vec2 slope=vec2(0.);
 float unresolved=0.;
 if(river<.5 && amp>.0){
 // Mean slope and its second moment are both filtered by the
 // mip chain. Restore only the unresolved variance in the specular lobe.
 vec4 a=texture2D(s0,x/600.);
 vec4 b=texture2D(s1,x/85.);
 vec4 c=texture2D(s2,x/12.);
 vec4 d=texture2D(s3,x/2.1);
 slope=(a.xy+b.xy+c.xy+.64*d.xy)*amp;
 // On a lake the long fetch is sheltered. Small ripples still break
 // reflections in a light breeze, including near the edge of the water.
 slope+=lake*(1.-smoothstep(.22,.69,amp))*amp*(1.9*c.xy+1.23*d.xy);
 vec2 v=a.zw-a.xy*a.xy+b.zw-b.xy*b.xy+c.zw-c.xy*c.xy+.41*(d.zw-d.xy*d.xy);
 unresolved=clamp((v.x+v.y)*amp*amp,0.,.04);
 // Filter large waves around the moving contact without damping
 // the fine ripples everywhere.
 float flatten=smoothstep(.43,1.,abs(pos.y-sea)/max(.07,.355*abs(sh.r)));
 slope*=1.24-.58*flatten;
 }
 float footprint=length(fwidth(q));
 float flake=0.,driftingGrain=.5,filament=.5;
 if(river>.5){
   // Two overlapping, bounded traces follow local bank shear without stretching forever.
   float tick=flowPhase/1.37+.24*n(q*.16);
   float a=fract(tick), k=floor(tick);
   vec2 drift=channel.xy*1.37;
   vec2 A=q-drift*a+vec2(17.,31.)*mod(k,64.);
   vec2 B=q+drift*(1.-a)+vec2(17.,31.)*mod(k+1.,64.);
   vec2 scale=vec2(1.38,2.13)/256.;
   // Tile offsets jump by design at a crossfade boundary. Derive LOD from
   // physical footprint, so hardware derivatives cannot expose those seams.
   float lod=max(0.,log2(footprint*2.1));
   vec4 rip=mix(seaNoise(A*scale,lod),seaNoise(B*scale,lod),smoothstep(0.,1.,a))-.5;
   vec2 ripple=rip.xy+.35*rip.zw;
   float fine=rip.z;
   // Fine aeration at changing seams. The grains themselves follow the current.
   vec2 fleckScale=vec2(8.7,5.6)/256.;
   float feather=max(0.,log2(footprint*5.7));
   vec2 bubblesA=seaNoise(A*fleckScale,feather).xy;
   vec2 bubblesB=seaNoise(B*fleckScale,feather).xy;
   vec2 fleck=mix(bubblesA,bubblesB,smoothstep(0.,1.,a));
   driftingGrain=fleck.x*.74+.26*fleck.y;
   float strip=smoothstep(.095,.38,rip.w+.17*surf);
   flake=strip*smoothstep(.64,.94,driftingGrain)*smoothstep(.15,2.,length(velocity));
   if(speed>1.5){
     // Stretch flecks parallel to the main axis of the reach.
     filament=mix(seaNoise(vec2(A.x*1.8,A.y*.39)/256.,lod).w,
                  seaNoise(vec2(B.x*1.8,B.y*.39)/256.,lod).w,smoothstep(0.,1.,a));
   }
   float drive=amp*min(1.35,sqrt(length(velocity)));
   float band=1.-smoothstep(.15,.43,footprint);
   float swirl=smoothstep(.03,.46,length(sh.ba)*vortices);
   float wake=1.+.55*sh.g+.16*exp(-channel.z)+.68*swirl;
   ripple+=swirl*.44*vec2(-sh.a,sh.b)*sin(2.94*q.y+.72*q.x+flowPhase*3.86);
   slope=riverSlope*1.28+drive*wake*(ripple*.123*band+vec2(.014,.032)*fine*(1.-smoothstep(.055,.20,footprint)));
 }
 // Short overlapping backtraces reset before the flow can stretch
 // a ripple across an entire bend. At the sill use the actual face normal.
 float whitewater=0., plunge=0.;

 if(inland>.0){
    float age=fract(time*1.72);
    vec2 shift=reach.gb*.58;
    float lod=log2(max(1.,footprint*11.));
    vec4 r=mix(seaNoise((q-shift*age)*7./256.,lod),
               seaNoise((q-shift*(age-1.))*7./256.,lod),smoothstep(.0,1.,age));
    // A rapid is mostly clear water between slim tongues of foam.
    vec2 distorted=q+(.5-r.xy)*.076;
    vec2 uvA=distorted-shift*age,uvB=distorted-shift*(age-1.);
    vec3 cells=mix(seaNoise(uvA*29./256.,lod),
                   seaNoise(uvB*29./256.,lod),smoothstep(.0,1.,age)).rgb;
    float bubbles=seaNoise((distorted*91.+cells.xy*1.7)/256.,lod+.22).z;
    float churn=reach.a;
    vec2 incline=basinGradient;
    vec2 ripple=(r.xy-.5)*(.14+.88*churn)+.042*(r.zw-.5);
    slope=mix(slope,clamp(incline,vec2(-.83),vec2(.83))*.62+ripple,inland);
    plunge=smoothstep(.73,2.,length(incline))*inland;
    float vein=1.-smoothstep(.018,.126,abs(.58*r.w+.27*cells.g+.15*bubbles-.54));
    float lace=smoothstep(.41,.72,.36*r.z+.36*cells.r+.28*bubbles);
    float foamMask=smoothstep(.13,.74,churn+.5*(r.x-.51)+.25*(cells.b-.51));
    whitewater=foamMask*(.09+.84*vein*lace+.31*lace+.65*smoothstep(.63,.91,bubbles)*cells.b);
    whitewater*=1.-.83*plunge;
    slope+=inland*(.041+.35*churn)*(cells.xy-.5);
 }
 #ifndef WALL
 if(rain>.0){
   // A footprint can cover more than one crest. Integrate small ripples
   // into unresolved slope energy rather than drawing a bright outline.
   vec4 impact=texture2D(rainMap,q/64.+.5);
   vec2 slopeRain=impact.xy-impact.zw;
   float resolved=1.-smoothstep(.028,.102,footprint);
   float impactStrength=1.-smoothstep(.26,1.14,amp)*.7;
   slope+=impactStrength*(slopeRain*resolved+.033*rain*(1.-smoothstep(.04,.115,footprint))*
        (seaNoise((q*6.37+vec2(4.,-6.)*time)/256.).ba-.5));
   unresolved+=.0018*rain*(1.-.73*resolved);
 }
 if(beach>.5 && depth<.52 && amp>.0 && footprint<.022) {
   // Capillary waves in the wash. A pair of crests travels with the
   // arriving wave, another reflects back. Use their actual normals
   // for both paths through the film and filter at screen resolution.
   vec4 pace=textureLod(hydroField,q/64.+.5,0.);
   vec2 axis=pace.gb, along=vec2(-axis.y,axis.x);
   float phase=beachPhase(q,pace.r,time);
   vec2 st=vec2(dot(q,breeze),dot(q,vec2(-breeze.y,breeze.x)));
   vec2 shift=q+.056*axis*sin(phase);
   vec2 rind=seaNoise(shift*13.4/256.,0.).rg-.5;
   float t=st.x+.018*sin(13.*st.y+.95*time)+.012*rind.x;
   float c=cos(113.*t-19.8*time)+.61*cos(163.*(t-.29*st.y)-29.*time);
   float crossways=cos(77.*(st.y*.51+t)+14.4*time+.71*sin(26.*st.x+2.7*time));
   float r=min(1.,amp*2.7)*smoothstep(.0,.015,depth)*(1.-smoothstep(.15,.52,depth));
   float fine=1.-smoothstep(.004,.022,footprint);
   slope+=r*fine*(.069*rind+.018*c*breeze+.015*crossways*(axis+.68*along));
   unresolved+=.00037*r*(1.-fine);
 }
 float propeller=disturbedWater(q,depth,footprint,slope);
 #endif
 slope*=.71*mix(.48,1.,smoothstep(.05,2.1,depth));vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
 vec2 offset=(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xy*vec2(res.y/res.x,1.)
    *min(.18,depth*gl_FragCoord.w*1.53)*refractBed;
 #ifdef WALL
 N=normalize(vec3(step(31.99,abs(q.x))*sign(q.x),.0,step(31.99,abs(q.y))*sign(q.y)));
 offset=vec2(0.,.006*sight.y);
 #endif
 float bg=lensRange.w/(lensRange.y-lensRange.z*texture2D(zbuf,uv).r);
 float path=clamp((bg-1./gl_FragCoord.w)*length(cameraPosition-pos)*gl_FragCoord.w,0.,45.);
 float apparent=path;
 #ifndef WALL
 float margin=32.-max(abs(q.x),abs(q.y));
 float coverage=smoothstep(.0,min(10.,.68+depth*1.14),margin)*refractBed;
 // Snell implies L(real) = n * L(apparent) for the mean surface.
 float filmPath=beach*max(.0,pos.y-sea+.16*amp)/max(.09,sight.y);
 path+=max(.0,path-filmPath)*(${xt}-1.)*coverage;
 // A near colony receives a smaller lateral shift than the much
 // deeper sand behind it. The on-axis slope response is (1 - 1/n).
 if(beach>.5) {
   float waterColumn=min(depth,max(.0,path)*max(.23,sight.y));
   offset*=mix(.84,.37,smoothstep(.19,.89,sight.y))*mix(.48,1.,waterColumn/max(.014,depth));
 }
 #endif
 vec2 away=(32.+sign(sight.xz)*q)/max(abs(sight.xz),vec2(.001));
 float exitDistance=min(away.x,away.y);
 vec2 ruv=uv+offset*smoothstep(0.,1.4,path);
 if(beach>.5 && amp>0. && refractBed>.0 && footprint<.02 && depth<.45) {
   // Snell at a rippled interface. In centimetres of water the shift
   // remains small, but is resolved when a pebble fills the frame.
   float down=min(depth,path*max(.18,sight.y));
   float under=smoothstep(.002,.047,down)*(1.-smoothstep(.18,.45,depth));
   float detailGain=under*(1.-smoothstep(.006,.02,footprint));
   ruv+=offset*detailGain*.52*(1.-smoothstep(.0,1.4,path));
 }
 vec4 raw=texture2D(opaque,ruv);
 vec3 receiver=vec3(ruv,texture2D(zbuf,ruv).r);
 if(receiver.z<gl_FragCoord.z||plateCoverage(raw.a)<.5){
    raw=texture2D(opaque,uv);
    receiver=vec3(uv,texture2D(zbuf,uv).r);
 }
 float scaleLight=1.;
 // On covered, solid pixels alpha can carry the direct-light fraction.
 vec3 sand=mix(water*.62,raw.rgb,plateCoverage(raw.a));
 if(shoalActive>.5){
   // A shadow belongs to the stream bed. The surface bends the rays
   // of the shallower fish less, and their light takes a shorter path.
   vec4 onBed=texture2D(shoalImage,ruv);
   if(onBed.a>0. && onBed.a<.32)sand*=1.-onBed.a;
   vec2 skinUV=uv+offset*min(.43,.39/max(.52,depth));
   vec4 animal=texture2D(shoalImage,skinUV);
   if(animal.a>.31){
     float d=texture2D(shoalDepth,skinUV).r;
     float bg2=lensRange.w/(lensRange.y-lensRange.z*d);
     float apparent2=max(.0,(bg2-1./gl_FragCoord.w)*length(cameraPosition-pos)*gl_FragCoord.w);
     float optical=apparent2*mix(1.,${xt},refractBed);
     if(d>gl_FragCoord.z && d<.999999){
       float cover=smoothstep(.31,.82,animal.a);
       scaleLight=1.-.75*cover;
       receiver=mix(receiver,vec3(skinUV,d),cover);
       sand=mix(sand,animal.rgb,cover);
       apparent=mix(apparent,apparent2,cover);
       path=mix(path,min(path,optical),cover);
     }
   }
 }
 if(flux>.0){
   vec4 p=clipToGround*vec4(receiver*2.-1.,1.);
   vec3 stone=p.xyz/p.w;
   float waterDepth=clamp(sea+reach.r-stone.y,0.,12.);
   vec2 tilt=sun.xz*inversesqrt(${xt*xt-1}+sun.y*sun.y);
   vec2 entry=stone.xz+waterDepth*tilt;
   vec2 gate=clamp(entry/64.+.5,.002,.998);
   float lit=textureLod(rainMap,gate,max(.0,log2(footprint*6.))).a;
   lit=mix(lit,1.,smoothstep(31.6,32.1,max(abs(entry.x),abs(entry.y))));
   float contrast;
   if(river>.5){
     // Distortion in a river follows the local velocity and hydraulic
     // gradients. At a bank there is neither marine swell nor ocean phase.
     vec3 lightRay=refract(-sun,N,1./${xt});
     vec2 refracted=lightRay.xz/max(.01,-lightRay.y)+tilt;
     vec2 x=dFdx(q), y=dFdy(q);
     float old=abs(x.x*y.y-x.y*y.x);
     x+=dFdx(refracted)*waterDepth;
     y+=dFdy(refracted)*waterDepth;
     float spread=abs(x.x*y.y-x.y*y.x);
     contrast=clamp(old/max(.000001,spread)-1.,-.51,2.1);
   }else{
     vec2 field=texture2D(rainMap,entry/${B1}.).rg*${O1}.;
     float blend=smoothstep(${yr[0]},${yr[1]},waterDepth);
     float exposure=mix(field.x,field.y,blend);
     // Resolve the narrow caustic folds. Avoid a glowing network
     // over the entire bottom where only weak gradients are present.
     contrast=clamp((exposure-1.)*(.92+.84*smoothstep(1.38,3.8,exposure)),-.49,4.1);
   }
   float focus=flux*lit*scaleLight*smoothstep(.048,.83,waterDepth)
              *(1.-smoothstep(4.5,10.,waterDepth));
   vec3 tint=mix(vec3(1.),vec3(1.36,1.,.79),lake*smoothstep(0.,2.,contrast));
   sand*=1.+focus*contrast*light*tint;
   if(beach>.5 && amp>0.) {
     // In a few centimetres of water the distant projection planes
     // cannot resolve the folds. Locally measure the change in area of
     // a bundle of refracted rays. Differentiate on the free surface,
     // not on the rock, so a depth edge cannot focus the sunlight.
     vec3 L=refract(-sun,N,1./${xt});
     vec2 ray=L.xz/max(.01,-L.y);
     float reachDown=min(depth,max(.0,pos.y-stone.y));
     vec2 a=dFdx(q), b=dFdy(q);
     vec2 c=a+dFdx(ray)*reachDown, d=b+dFdy(ray)*reachDown;
     float width=abs(a.x*b.y-a.y*b.x);
     float area=abs(c.x*d.y-c.y*d.x);
     float local=clamp((width-area)/max(width*.55+area*.45,.000000003),-.42,1.35);
     float close=smoothstep(.011,.06,reachDown)*(1.-smoothstep(.14,.41,reachDown));
     float resolved=1.-smoothstep(.004,.016,footprint);
     sand*=1.+local*close*resolved*flux*lit*scaleLight*light*.69;
   }
 }
 vec3 transmit=exp(-absorb*path);
 // Downwelling daylight has already crossed the water before the return
 // trip to the lens. Snell compresses its zenith angle underwater.
 if(lake>.5){
   float down=max(.0,apparent*sight.y)*${xt}/sqrt(${xt*xt-1}+sun.y*sun.y);
   vec3 incident=exp(-absorb*down);
   sand*=mix(vec3(1.),incident,.35+.21*(1.-cloud)*day);
 }
 float lux=(.21+day*.79)*(1.-cloud*.49);
 vec3 col=mix(water*lux*(.61+.56*exp(-depth*.19)),sand*mix(vec3(.81,1.18,1.18),vec3(.96,1.,.96),amber),transmit);
 #ifdef WALL
 col=mix(col,water*lux*(.58+.18*n(q+pos.y)),1.-smoothstep(0.,6.,exitDistance));
 vec3 wall=water*lux*(.34+.44*exp(-max(.0,sea-pos.y)*.32))*(.8+.28*n(q*.5+pos.y*.17));
 col=mix(col,wall,smoothstep(6.,16.,path));
 col+=.11*lux*exp(-max(.0,sea-pos.y)*3.)*vec3(.48,.86,.92);
 #endif
 vec3 ref=reflect(-sight,N);
 vec2 radiance=airToWater(N,sight,vec3(0.,1.,0.)*mat3(viewMatrix),polarizer);
 float fres=radiance.x;
 vec3 horizon=mix(vec3(.84,.9,.98),light,.37)*(.07+.93*day);
 float spec=max(dot(ref,sun),0.);
 // At sunset only rays near the sun see the warm horizon.
 // The opposite half of the sky remains blue in the same exposure.
 vec3 env;
 vec3 skyDome=mix(sky,vec3(.11,.26,.45)*(.23+.77*day),golden*(1.-smoothstep(.2,.94,spec)));
 float glint=1./(1.+85.*unresolved);
 if(roughSea<.5){
 env=mix(horizon,skyDome,smoothstep(.0,.68,ref.y));
 env=mix(env,horizon,(.15+cloud*.73)*smoothstep(.38,.72,n(ref.xz*8.+time*.016)));
 env+=light*beam*(1.-cloud)*(.22+.78*day)*(1.-.75*golden)*(pow(spec,610.*glint)*14.*glint+pow(spec,32.)*1.08);
 }else{
    float facing=clamp(dot(N,sight),.0,1.);
    float soft=.027+.36*pow(1.-facing,3.);
    fres=min(.64,soft+.13*fres/max(radiance.y,.0001))*radiance.y;
    float crestLight=smoothstep(-.43,1.27,pos.y-sea);
    vec3 sheet=mix(vec3(.005,.042,.078),vec3(.012,.19,.207),crestLight);
    float back=smoothstep(-.28,.6,-dot(N.xz,sun.xz));
    col=mix(col,sheet*lux*(.57+.74*back),.72*smoothstep(.35,6.,depth));
    env=mix(skyDome,horizon*(.62+.23*day),1.-smoothstep(-.05,.72,ref.y));
    env=mix(env,horizon,(.07+.39*cloud)*smoothstep(.34,.67,n(4.*ref.xz+time*.013)));
    col*=.89+.31*max(0.,dot(N,sun));
    env+=light*beam*(1.-cloud)*day*(.29*pow(spec,36.)+7.*glint*pow(spec,520.*glint));
 }
 #ifdef WALL
 fres=.035+.09*fres;
 col*=vec3(.48,.8,.91);
 col=mix(col,env,min(.84,fres));
 #else
 if(river>.5){
   // Broken reflections of the light sky, separated by the darker canopy.
   float gap=n(ref.xz*4.8+.008*time);
   float skyBand=smoothstep(.15,.65,ref.y+.16*(gap-.5));
   vec3 zenith=mix(vec3(.12,.32,.49),vec3(.31,.38,.45),cloud)*(.065+.935*day);
   env=mix(env,mix(horizon*(1.12+.25*gap),zenith,skyBand),.54);
   env+=horizon*(.47+.29*gap)*smoothstep(.07,.17,ref.y)*(1.-smoothstep(.21,.42,ref.y));
   // Suspended fines attenuate the green bed even over a shallow shelf.
   float silt=smoothstep(.45,.56,absorb.r);
   vec3 body=mix(vec3(.014,.092,.093),vec3(.163,.138,.093),silt);
   col=mix(col,body*lux*(.91+.24*surf),mix(.72*smoothstep(.6,5.,depth),.91*(1.-exp(-2.2*path)),silt));
 }
 if(amp<.7||river>.5){
   vec4 reflected=banks(ref);
   // The reflection pass is premultiplied around fine blades and rocks.
   float shimmer=river>.5?1.:1.-.33*smoothstep(.23,.63,amp);
   // The LDR mirror stores the colours of diffuse surfaces. Preserve
   // the bright tail of daylight at grazing incidence in a clear lake.
   float exposure=lake*day*(1.-cloud)*smoothstep(.16,.88,beam);
   env*=1.+exposure*(.09+1.69*smoothstep(.22,.91,spec));
   vec3 mirror=reflected.rgb*(1.+exposure*(.58+2.6*reflected.rgb));
   env+=shimmer*(mirror-reflected.a*env)*(1.-inland);
 }
 if(inland>.0){
   // The sea mirror clips at the datum. In an elevated pool, look for
   // the bank along the reflected ray from the actual local surface.
   float occlusion=0.;
   vec3 bankPoint=pos;
   for(int i=1;i<=5;i++){
     float d=.43*float(i*i);
     vec3 hit=pos+ref*d;
     float bankY=sea+textureLod(shore,hit.xz*(2.5/161.)+.5,0.).r;
     float solid=smoothstep(-.13,.14,bankY-hit.y);
     bankPoint=mix(bankPoint,hit,solid*(1.-occlusion));
     occlusion+=solid*(1.-occlusion);
   }
   vec4 onFilm=projectionMatrix*viewMatrix*vec4(bankPoint,1.);
   vec2 lookup=.5+.5*onFilm.xy/max(.01,onFilm.w);
   vec2 border=abs(lookup-.5);
   float visible=1.-smoothstep(.41,.5,max(border.x,border.y));
   vec3 shoreLight=textureLod(opaque,lookup,0.).rgb;
   vec3 wooded=mix(vec3(.073,.094,.069)*lux,shoreLight,.76*visible);
   env=mix(env,wooded,inland*occlusion);
 }
 if(golden>0.){
   float glow=beam*pow(max(0.,dot(ref,sun)),16.);
   env+=golden*light*(.005+.27*glow);
   vec2 shift=uv-.5;
   vec2 right=normalize(vec2(sight.z,-sight.x)+.0001);
   float pathX=dot(sun.xz,right);
   float sparkle=exp(-abs(shift.x-pathX*.39+dot(slope,right)*1.44)*24.);
   sparkle*=.34+1.26*smoothstep(.15,.83,n(q*vec2(.73,3.)+time*.07));
   col+=light*golden*sparkle*(.005+glow*1.41)*smoothstep(.0,.44,depth)*radiance.y;
 }
 vec2 grains=seaNoise((q*3.2+slope*3.-breeze*time*.94)/256.).xy;
 float grain=river>.5?driftingGrain:grains.x*.64+.36*grains.y;
 float foam=.49*flake*amp;
 if(roughSea<.5 && river<.5){
 // The offshore crest itself is transparent. Only a narrow
 // breaking front and the air it leaves in the history go white.
 foam=smoothstep(.57,.98,grain+surf*.38)*exp(-depth*.86)*min(1.,amp*1.5);
 foam+=exp(-depth*8.)*(.04+.72*grain)*min(1.,amp*1.6);
 foam*=.46+.47*smoothstep(.48,1.1,amp);
 }
 vec4 history=texture2D(froth,q/64.+.5);
 vec2 bubbles=history.rg;

 if(bubbles.r>.004||bubbles.g>.01){
 vec4 passage=vec4(0.);
 if(river<.5)passage=texture2D(hydroField,q/64.+.5);
 float washPhase=beachPhase(q,passage.r,time);
 vec2 advection=river>.5?velocity:mix(breeze*.52,passage.gb*(.37+.65*sin(washPhase)),1.-smoothstep(.15,2.,depth));
 float cycle=fract(river>.5?flowPhase:time*.67);
 if(river>.5)advection=channel.xy;
 vec2 turbulent=q+.11*slope;
 float lace=mix(n((turbulent-advection*(cycle-.5))*4.8),n((turbulent-advection*(fract(cycle+.5)-.5))*4.8),abs(2.*cycle-1.));
 lace=.56*lace+.29*grain+.15*n(q*18.+.4*advection);
 float churn=smoothstep(.47,.87,bubbles.r*.75+lace*.7)*smoothstep(.004,.24,bubbles.r);
 float residual=churn+.41*bubbles.g*smoothstep(.24,.74,lace);
 if(river<.5 && amp>.69){
   // White water is torn into discontinuous windrows at gale force.
   vec2 windFrame=vec2(dot(q,breeze),dot(q,vec2(-breeze.y,breeze.x)));
   vec2 rows=vec2(windFrame.x-.76*time,windFrame.y+.39*sin(windFrame.x*.5+time*.15));
   float strand=seaNoise(rows*vec2(.25,2.7)/256.).b;
   float spray=smoothstep(.17,.79,.51*lace+.27*strand+.22*grain);
   float openSea=smoothstep(.04,1.52,depth);
   residual*=mix(.21+.39*spray,.58+.55*spray,openSea);
   // As breakers collapse the lace stretches into thin downwind threads.
   float flying=smoothstep(.18,.95,2.*bubbles.r)*smoothstep(.47,.86,lace+.28*strand);
   residual+=openSea*flying*mix(.24,.62,smoothstep(1.,1.24,amp));
   residual+=smoothstep(.59,.98,strand+.18*grain)*bubbles.r*.49*smoothstep(.65,1.22,amp)*(.24+.76*openSea);
 }
 if(river>.5){
   float pockets=smoothstep(.19,.82,.77*lace+.23*grain);
   residual*=.31+.52*pockets;
   if(speed>1.5){
     // Leave patches of open water between strands.
     residual*=mix(1.,.24+.64*smoothstep(.30,.88,filament),smoothstep(1.5,2.4,speed));
   }
 }
 foam+=residual;
 }
 // No colour discontinuity at zero thickness. Let a broken return fringe
 // run over the visible sand, rather than drawing a white contour everywhere.
 float contactDepth=min(depth,path*max(.45,sight.y));
 float slice=min(depth,apparent*max(.18,sight.y));
 float pitch=length(vec2(dFdx(slice),dFdy(slice)))/max(.000015,footprint*.61);
 float intertidal=1.-smoothstep(.05,.81,contactDepth);
 vec4 shorePores=vec4(0.);
 if(river<.5 && intertidal>0.){
   vec2 poreCoord=(q*vec2(11.9,14.4)+slope*2.-breeze*time*.77)/256.;
   vec4 pores=beach>.5 ? seaNoise(poreCoord,log2(max(1.,footprint*13.))) : seaNoise(poreCoord);
   shorePores=pores;
   float lace=.39*pores.x+.24*pores.y+.37*grain;
   float lip=1.-smoothstep(.012,.10+.08*grain,contactDepth+.051*(pores.z-.5));
   float surge=smoothstep(-.02,.16,pos.y-sea+.075*grain);
   float broken=smoothstep(.34,.75,lace+.14*surge);
   float front=smoothstep(.68,1.16,amp)*surge;
   float sheets=lip*(.29+.75*surge)*mix(broken,.99,front)+smoothstep(.58,.8,lace)*intertidal*.53;
   sheets+=.62*front*(1.-smoothstep(.05,.35,contactDepth))*smoothstep(.20,.64,lace);
   float brokenEdge=.42+.61*smoothstep(.28,.74,lace+.095*grain);
   // Resolve holes in the sheet with the already filtered pore sample.
   float gaps=smoothstep(.26,.64,.65*pores.w+.35*pores.z);
   brokenEdge*=mix(.26,1.14,gaps);
   foam=(foam+min(1.,amp*2.1)*sheets)*mix(1.,spume*brokenEdge,intertidal);
 }
 col+=vec3(.033,.096,.10)*lux*bubbles.r;
 col*=mix(vec3(.68,.77,.94),vec3(1.),day);
 if(amp<.75&&lake<.5)col=mix(col,water*vec3(.98,1.29,1.15)*lux,.18*smoothstep(.11,.71,depth)*(1.-smoothstep(1.,5.,depth)));
 if(intertidal>0.){
   float wet=smoothstep(.0,mix(mix(.25,.125,beach),.085,lake),contactDepth);
   vec3 through=raw.rgb;
   if(beach>.5 && amp>0.){
     // No dry strip at the interface between the receding wash and the wave.
     through*=mix(vec3(1.),vec3(.78,.79,.80),smoothstep(.03,.93,history.a));
     float grazing=pow(1.-clamp(sight.y,0.,1.),4.);
     through=mix(through,sky*(.52+.47*day),(.008+.23*grazing)*history.b);
   }
   col=mix(through,col,wet);
   fres*=(.15+.85*wet);
   // An elevated submerged surface (pile, reef) shortens the optical
   // path but is not a beach. Keep a thin, broken fringe in front of it.
   float solid=smoothstep(.075,.27,depth-contactDepth)*(1.-smoothstep(.08,.38,contactDepth));
   foam*=smoothstep(.0,.032,contactDepth)*(1.-.84*solid);
   col*=1.-.29*solid;
   if(beach>.5 && amp>0. && spume>0. && footprint<.078) {
     vec3 hit=pos-sight*apparent;
     float height=textureLod(shore,hit.xz*(2.5/161.)+.5,0.).x+sea;
     vec4 wave=textureLod(hydroField,q/64.+.5,0.);
     float phase=beachPhase(q,wave.r,time);
     float energy=spume*min(1.,amp*2.1);
     beachWash(col,foam,q,sight,footprint,slice,pitch,(1.-smoothstep(.26,.81,contactDepth)),history.b,phase,energy,lux,
        wave.gb,shorePores,grain,hit.y-height);
   }
   if(lake>.5){
     // At rest or in a breeze, read the dark wet edge and occasional pin
     // glint rather than an unbroken white outline of ocean wash.
     float lip=(1.-smoothstep(.019,.059+.017*grain,contactDepth));
     vec2 micro=seaNoise((q*33.1+slope*1.72)/256.).xy;
     float strip=1.-smoothstep(.002,.011,abs(contactDepth-.016+.009*(micro.y-.5)));
     float bead=smoothstep(.62,.85,.39*grain+.61*micro.x+.22*abs(slope.x));
     col*=1.-.65*lip;
     col+=vec3(.47,.55,.69)*lux*strip*bead*radiance.y;
   }
 }
 if(lake>.5)foam*=mix(.027,1.,smoothstep(.26,1.15,amp));
 if(inland>.0){
   foam=mix(foam,whitewater*spume,inland);
   float green=smoothstep(.01,1.24,path);
   col=mix(col,col*vec3(.65,.85,.58)+vec3(.002,.026,.008)*lux,green*.67*inland);
   col=mix(col,raw.rgb*vec3(.23,.39,.33),plunge*.92);
   float rim=smoothstep(.025,.16,path)*(1.-smoothstep(.16,.76,path));
   col*=1.-.28*rim;
   vec2 bedLight=seaNoise((q*5.7+slope*7.+.24*time)/256.).gb;
   vec2 folds=1.-smoothstep(vec2(.0),vec2(.093),abs(bedLight-.53));
   col+=vec3(.15,.23,.17)*lux*green*dot(folds,folds.yx+.14)*.23*(1.-reach.a);
   col+=vec3(.005,.028,.03)*lux*reach.a;
   fres=mix(fres,min(.32,fres+.018)*(1.-.84*plunge),inland);
   fres*=smoothstep(.002,.12,path);
   col=mix(raw.rgb,col,smoothstep(.003,.14,path));
   foam*=smoothstep(.002,.15,path);
 }
 boatWater(col,env,q,slope,grain,lux,radiance.y,depth,refract(-sight,N,1./${xt}),propeller);
 col=mix(col,env,min(.98,fres));
 col=mix(col,mix(vec3(.51,.76,.79),vec3(.96,.994,1.),smoothstep(.0,.77,grain))*lux,clamp(foam,0.,1.));
 #endif
 if(inspect<.5)col=throughRain(col,pos,rain,day,cloud,sea);
 gl_FragColor=vec4(col,1.);
 }
 #include <colorspace_fragment>
 }`})}function q2(e){const t=new $e(161,161,{type:xn,minFilter:fo,magFilter:fo,depthBuffer:!1}),a=new je({uniforms:e,depthTest:!1,depthWrite:!1,vertexShader:"void main(){gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:`
    uniform sampler2D shore,travel,d0,d1,d2;
    uniform vec2 breeze;
    uniform float sea,time,amp,roughSea,river;
    ${ls}
    ${Nl}
    void main(){
       vec2 q=(gl_FragCoord.xy-vec2(80.5))*.4;
       float crest;
       vec2 slope=vec2(0.);
       vec3 P=wavePoint(q,crest);
       contactWithHull(P,slope);
       gl_FragColor=vec4(P-vec3(q.x,sea,q.y),1.);
    }`}),s=new De(new Pt(2,2),a),o=new ga;s.frustumCulled=!1;function n(r){const c=r.getRenderTarget();try{r.setRenderTarget(t),r.render(s,o)}finally{r.setRenderTarget(c)}}return{draw:n,texture:t.texture}}const F2=`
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
`,L2=`
  ${is}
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
`;function Xc(e,t,a,s){const o=new uo;o.index=t.index;for(const[m,p]of Object.entries(t.attributes))o.setAttribute(m,p);const n=()=>new Ct(new Float32Array(4*(s?100:1024)),4).setUsage(mt),r=n(),c=n(),l=new Ct(new Float32Array(3*(s?100:1024)),3).setUsage(mt),i=Up(a,{siteP:r,tintP:c,rootP:l},s);o.setAttribute("siteP",r),o.setAttribute("tintP",c);const u=new je({uniforms:a,defines:s?{BLOOM:1}:{},side:We,vertexColors:!0,vertexShader:F2,fragmentShader:L2}),d=new De(o,u);d.frustumCulled=!1,d.layers.set(1),d.visible=!1,o.instanceCount=0,e.add(d);function h(m){const p=m.length/11;for(let g=0;g<p;g++){const y=11*g;l.setXYZ(g,m[y+8],m[y+9],m[y+10]),r.setXYZW(g,m[y],m[y+1],m[y+2],m[y+3]),c.setXYZW(g,m[y+4],m[y+5],m[y+6],m[y+7])}for(const g of[r,c,l])g.clearUpdateRanges(),p&&g.addUpdateRange(0,g.itemSize*p),g.needsUpdate=!0;o.instanceCount=p;for(const g of i.children)g.geometry.instanceCount=p}function f(m){return i.visible=d.visible=m&&o.instanceCount>0,d.visible}return{set:h,show:f,below:i}}function A2(e,t,a,s){const o=q2(t),n={...t,waves:{value:o.texture},opening:{value:1}},r=Xc(e,s[0],n,!1),c=Xc(e,s[1],n,!0),l=new Ko;l.visible=!1,l.add(r.below,c.below);function i(d,h){r.set(d),c.set(h),a.dataset.pads=String(d.length/11),a.dataset.flowers=String(h.length/11)}function u(d,h,f){const m=f&&h.type>=3,p=r.show(m),g=c.show(m&&h.season!==4);if(l.visible=p||g,!l.visible&&!(f&&t.rain.value>0))return;const{smoothstep:y}=ct,S=y(h.hour,7,10)*(1-y(h.hour,14,18));n.opening.value=S*(h.season===3?.18:h.season===1?.71:1),o.draw(d)}return{set:i,draw:u,below:l,waves:o.texture}}const{sin:$o,cos:Ns,PI:mi}=Math;function E2(){const e=[],t=[],a=[];for(let o=0;o<11;o++){const n=o/10,r=o*2.39996323,c=.072+n*.45,l=(1-n*.58)*(.91+.074*Ns(r*5.4)),i=.012+.0043*$o(r*3.1),u=.82*mi*$o(r*2.1-.9),d=o===9||o===6;for(let h=0;h<9;h++){const f=h<8?h/7.37:1,m=f*f*(.88+.12*$o(r+f*5)),p=.025+c*m,g=p*Ns(r)+.18*m+.033*$o(f*6+r)*f,y=p*$o(r)+.09*m+.042*Ns(f*5+r)*f,S=f*l+$o(f*mi)*c*.22,v=r+u*f+.48*$o(f*6-o),M=i*(.86+.16*$o(f*mi))*(h===8?.35:1),x=e.length/3,z=.26+.74*f**.56;for(const k of[-1,1]){e.push(g-k*M*$o(v),S-.005*k*f,y+k*M*Ns(v));const D=z*(1-.078*k);t.push(D*(d?1.26:.78+.24*f),D*(d?.71:.95),D*(.52+.22*f))}h&&a.push(x-2,x-1,x,x-1,x+1,x)}}const s=new it;return s.setAttribute("position",new Le(e,3)),s.setAttribute("color",new Le(t,3)),s.setIndex(a),s.computeVertexNormals(),s.computeBoundingBox(),s}const T2=`
  vec3 dx=dFdx(vec3(shadowCoord.xy*shadowMapSize,shadowCoord.z));
  vec3 dy=dFdy(vec3(shadowCoord.xy*shadowMapSize,shadowCoord.z));
  float det=dx.x*dy.y-dx.y*dy.x;
  vec2 slope=vec2(dx.z*dy.y-dy.z*dx.y,dx.x*dy.z-dy.x*dx.z)
              *(sign(det)/max(1.e-9,abs(det)));
  // A nearly edge-on triangle is a poor predictor of the distant face.
  slope*=min(1.,.0018/max(1.e-7,max(abs(slope.x),abs(slope.y))));
`,R2=`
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
`;function _2(){const e=dl.shadowmap_pars_fragment,t=e.indexOf("float getShadow("),a=e.indexOf("shadowCoord.z += shadowBias;",t),s=e.indexOf("#if defined( SHADOWMAP_TYPE_PCF )",a),o=e.indexOf(`
`,s),n=e.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )",o);if(Math.min(t,a,s,o,n)<0)throw new Error("Verificare il filtro ombre con questa versione di Three.");return e.slice(0,a)+T2+e.slice(a,o).replace("+= shadowBias;","+= .36*shadowBias;")+R2+e.slice(n)}const N2=_2(),j2=dl.shadowmap_vertex.replace("shadowWorldNormal * directionalLightShadows","shadowWorldNormal * .23 * directionalLightShadows");function Cr(e,t){e.shadowSide=We;const a=e.onBeforeCompile,s=e.customProgramCacheKey();return e.customProgramCacheKey=()=>s+(t?"|depth-pcf":"|plane-pcf"),e.onBeforeCompile=function(o,n){a.call(e,o,n),t&&(o.uniforms.solarDepth=t,o.fragmentShader=`#define NATIVE_SHADOW
uniform highp sampler2DShadow solarDepth;
`+o.fragmentShader),o.vertexShader=o.vertexShader.replace("#include <shadowmap_vertex>",j2),o.fragmentShader=o.fragmentShader.replace("#include <shadowmap_pars_fragment>",N2)},e}const I2=[[[0,.018,.002,-.027],[.026,.041,.039,-.049],[.09,.065,.067,-.062],[.18,.086,.092,-.088],[.27,.102,.127,-.101],[.35,.107,.136,-.105],[.46,.096,.128,-.1],[.57,.07,.099,-.078],[.66,.044,.067,-.048],[.745,.022,.035,-.028],[.803,.011,.036,-.034]],[[0,.008,.004,-.013],[.057,.029,.03,-.034],[.15,.048,.057,-.054],[.28,.074,.083,-.071],[.39,.077,.085,-.073],[.51,.062,.074,-.068],[.64,.046,.054,-.057],[.74,.026,.034,-.035],[.82,.017,.024,-.024],[.85,.012,.03,-.03]],[[0,.012,.014,-.01],[.054,.03,.067,-.036],[.148,.057,.168,-.128],[.25,.076,.228,-.196],[.39,.074,.231,-.217],[.5,.054,.204,-.204],[.63,.036,.142,-.134],[.73,.024,.079,-.067],[.814,.012,.046,-.036]],[[0,.009,.006,-.007],[.055,.03,.032,-.023],[.187,.061,.071,-.059],[.33,.069,.083,-.079],[.45,.062,.073,-.077],[.57,.043,.063,-.051],[.717,.024,.022,-.02],[.816,.011,.009,-.008]]];function $2(e){const t=e===0,a=e===1,s=e===2,o=e===3,n=I2[e],r=14,c=[],l=[],i=[];function u(v,M,x,z=0,k=0,D=0){return l.push(z,k,D),c.push(.39-v,M,x),c.length/3-1}function d(v,M,x,z){i.push(v,M,z,M,x,z)}function h(v,M,x,z){const k=c.length/3;for(let D=0;D<r;D++){const P=2*Math.PI*D/r,L=u(v,(x+z)*.5+(x-z)*.5*Math.cos(P),Math.sin(P)*M);if(k){const F=k+(D+1)%r;d(L-r,L,F,F-r)}}}for(let v=0;v<n.length-1;v++){const M=n[v],x=n[v+1],z=n[Math.max(0,v-1)],k=n[Math.min(n.length-1,v+2)];h(...M),h(...M.map((D,P)=>.5625*(D+x[P])-.0625*(z[P]+k[P])))}h(...n.at(-1));const f=c.length/3-r;for(let v=1;v<r-1;v++)i.push(0,v,v+1,f,f+v+1,f+v);function m(v,M){const x=c.length/3;for(let z=0;z<M.length;z++){const[k,D,P,L,F,b]=M[z];for(let w=0;w<=3;w++){const C=w/3,A=u(k+C*(L-k),D+C*(F-D),P+C*(b-P),v,z/(M.length-1),C);w&&z&&d(A-5,A-4,A,A-1)}}return x}const p=n.at(-1)[0],g=o?.153:s?.133:t?.121:.098;if(m(1,Array.from({length:15},(v,M)=>{const x=M/7-1;let z=1-(o?.112:a?.028:s?.051:.064)*(1-Math.pow(Math.abs(x),.8));return[p-.022,n.at(-1)[2]*.94*x,0,z,g*x*(x>0?1:.94),.005*Math.sin(x*6)]})),m(2,t?[[.29,.116,0,.319,.146,0],[.326,.115,0,.369,.197,.001],[.45,.101,0,.476,.151,.002],[.59,.074,0,.62,.121,.005],[.66,.055,0,.728,.078,.008]]:s?[[.145,.151,0,.182,.194,0],[.198,.161,0,.265,.267,0],[.355,.19,0,.424,.289,0],[.575,.134,0,.64,.222,.005],[.695,.071,0,.772,.103,.005]]:[[.33,.062,0,.345,.083,0],[.392,.068,0,.428,.14,.001],[.463,.069,0,.48,.126,.002],[.51,.052,0,.575,.085,.003]]),m(2,s?[[.32,-.17,0,.403,-.263,0],[.52,-.168,0,.61,-.238,.002],[.69,-.074,0,.75,-.126,.005]]:[[.586,-.049,0,.629,-.086,0],[.636,-.044,0,.7,-.105,0],[.684,-.029,0,.724,-.068,.003]]),a&&m(2,[[.673,.034,0,.698,.05,0],[.708,.025,0,.729,.071,.003],[.739,.025,0,.765,.055,0]]),o)for(let v=0;v<5;v++){const M=.609+.04*v,x=.046-.009*v;for(const z of[-1,1])i.push(u(M,z*x*.8,0,2),u(M+.021,(x+.026)*z,.001,2),u(M+.038,z*x*.7,0,2))}const y=t?[.092,.032,.062]:s?[.146,.092,.05]:[.088,.016,.034];for(const v of[-1,1]){const M=t?.088:s?.068:.057,x=t?.212:s?.154:.132,z=t?-.031:s?.006:-.026;m(3,[[.192,z+.017,v*M*.86,.226,z+.005,v*M],[.204,z+.003,v*M*.89,.263,z-.008,v*(x*.86)],[.224,z-.003,v*M*.74,.303,z-.022,v*x],[.265,z-.017,v*M*.68,.363,z-.038,v*(x*.89)],[.28,z-.022,v*M*.49,.395,z-.046,v*(x*.59)]]),s||m(4,[[.411,-.046,v*.041,.44,-.06,v*.063],[.462,-.053,v*.055,.549,-.103,v*(t?.124:.086)],[.49,-.05,v*.032,.579,-.096,v*.058]]);const[k,D,P]=y,L=t?.015:s?.022:.014,F=c.length/3;for(let b=0;b<4;b++)for(let w=0;w<9;w++){const C=2*Math.PI*w/9,A=[1.29,1,.62,.04][b]*L,T=u(k+A*Math.cos(C),D+A*Math.sin(C),v*(P+L*[0,.7,.98,1.12][b]),5,1.29-A/L,b/3);if(b){const E=w===8?T-8:T+1;d(T-9,E-9,E,T)}}for(let b=1;b<8;b++)i.push(F+27,F+27+b,F+28+b);t&&m(4,[[.008,-.011,v*.027,.049,-.042,v*.065],[.013,-.012,v*.03,.049,-.044,v*.066]])}const S=new uo;return S.setIndex(i),S.setAttribute("position",new Le(c,3)),S.setAttribute("mark",new Le(l,3)),S.computeVertexNormals(),S}const V2=`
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
}`,U2=`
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
 }else{
   float band=sin(120.*s+2.*sin(88.*localPoint.z)+sin(13.*s));
   float stripes=smoothstep(.0,.45,band)*detail;
   float back=smoothstep(-.025,.036,h);
   skinColor=mix(vec3(.83,.864,.899),mix(vec3(.046,.249,.257),vec3(.005,.046,.069),stripes),back);
   silver=.54;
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
}`,W2=`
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
 float bed=texture2D(shore,p*(2.5/161.)+.5).r+sea;
 vec3 transformed=vec3(p.x,bed+.018,p.y);
 q=position.xy;
 shade=.275*day*min(1.,beam)*(1.-cloud)*exp(-1.28*dist)*(1.-smoothstep(-.09,.0,bed-sea));
 #include <project_vertex>
}`,B2=`
uniform vec2 res;
uniform sampler2D zbuf;
varying vec2 q;
varying float shade;
void main(){
 float strength=shade*(1.-smoothstep(.14,1.,dot(q,q)));
 if(strength<.004||texture2D(zbuf,gl_FragCoord.xy/res).r<gl_FragCoord.z-.00004)discard;
 gl_FragColor=vec4(0.,0.,0.,strength);
}`;function O2(e,t,a,s,o,n,r){const c=uu(s,o);t.shoalActive={value:0},t.shoalImage={value:null},t.shoalDepth={value:null};let l,i,u,d=-1,h,f=-1;const m=new Mr;m.add(n.below);function p(){return new Ct(new Float32Array(m1*4),4).setUsage(mt)}const g=p(),y=p(),S=p(),v=p();function M(P,L,F){const b=new je({vertexShader:L,fragmentShader:F,uniforms:t,side:We});Ua(b,t);const w=new De(P,b);return w.frustumCulled=!1,w.layers.set(1),P.setAttribute("site",g),P.setAttribute("bearing",y),m.add(w),w}function x(P){const L=c.kind;if(!l){l=new $e(1,1,{depthTexture:new pa(1,1,ts)});const w=new uo().copy(new Pt(2,2,4,3));u=M(w,W2,B2),u.renderOrder=-2}if(u.visible=P,i&&(i.visible=P),!P)return;L!==d&&(i&&(m.remove(i),i.geometry.dispose(),i.material.dispose()),i=M($2(L),V2,U2),i.geometry.setAttribute("pulse",S),i.geometry.setAttribute("genes",v),d=L);const F=c.fish,b=F.length;i.geometry.instanceCount=u.geometry.instanceCount=b;for(let w=0;w<b;w++){const C=F[w];g.setXYZW(w,C.x,C.y,C.z,C.length),y.setXYZW(w,Math.cos(C.dir),Math.sin(C.dir),C.pitch,C.floor),S.setXYZW(w,C.phase,C.bend??.3,C.fins,C.turn),v.setXYZW(w,L,C.seed,(C.id*17+2)%31/31,C.fade)}g.needsUpdate=y.needsUpdate=S.needsUpdate=v.needsUpdate=!0}function z(P,L,F=!1){if(L!==f||h!==P||F){f=L,c.populate(P,r()),h=P,a.dataset.fish=String(c.fish.length),a.dataset.schoolOrigin=c.fish.length?[c.fish[0].x,c.fish[0].z].map(C=>C.toFixed(2)).join(","):"";const w=document.querySelector("#fish-note");w&&(w.textContent=P.fish?c.fish.length?c.fish.length<P.fishCount?"Qui c’è spazio per "+c.fish.length+" pesci.":"":"Serve acqua più profonda.":"")}}function k(P,L,F,b){if(t.shoalActive.value=0,!L.fish){h?.fish&&(c.populate(L,null),a.dataset.fish="0",h=null,f=-1),!n.below.visible&&l&&l.width>1&&(l.setSize(1,1),t.shoalDepth.value=t.shoalImage.value=null);return}z(L,F,b),c.fish.length&&c.advance(P,L,L.type===4?t.flow.value.image.data:null,t.drive.value.x>=0?t.vessel.value:null)}function D(P,L){const F=!!(h?.fish&&c.fish.length);if(L||!F&&!n.below.visible)return;x(F),l.setSize(t.res.value.x,t.res.value.y);const b=e.getRenderTarget(),w=e.shadowMap.needsUpdate;e.shadowMap.needsUpdate=!1;try{e.setRenderTarget(l),e.render(m,P),t.shoalActive.value=1,t.shoalImage.value=l.texture,t.shoalDepth.value=l.depthTexture}finally{e.setRenderTarget(b),e.shadowMap.needsUpdate=w}}return{advance:k,draw:D,clear:c.clear,center:()=>c.fish.length&&c.anchor}}const Zn=8192;function H2(e){return e.userData.buds}function G2(e,t,a,s,o,n,r){let c=0;const l=St+Jo*(a===1?3:1),i=Math.min(e.length,St+Jo*4);for(let h=l;h<i;h++)c+=t[h]?.count||0;if(!c)return 0;const u=Math.max(1,Math.min(a===1?116:79,Math.floor(Zn/c)));let d=0;for(let h=l;h<i;h++){const f=t[h];if(!f?.count)continue;const m=Math.floor((h-St)/Jo)+1,p=r[h]??=H2(e[h]);if(!p.length)continue;const g=f.instanceMatrix.array;for(let y=0;y<f.count;y++){const S=y*16;let v=Je(Math.round(g[S+12]*303),Math.round(g[S+14]*303),h);const M=()=>(v=Math.imul(v,1664525)+1013904223>>>0)/4294967296;for(let x=0;x<u&&d<Zn;x++,d++){const[z,k,D,P]=p[Math.floor(M()*p.length)];for(let b=0;b<3;b++)s.setComponent(d,b,g[S+12+b]+g[S+b]*z+g[S+4+b]*k+g[S+8+b]*D);const L=g[S+12]*.33242+g[S+14]*.81557,F=P*5.783+(L-Math.floor(L))*.82;n.setX(d,F-Math.floor(F)),s.setW(d,a===1?.82*P+.18*(L-Math.floor(L)):m),o.setXYZW(d,M(),(x+M())/u,M(),M())}}}return d}function Y2(e,t,a){const s=new uo;s.setAttribute("position",new Le([0,0,-1,-.51,.14,-.27,0,-.22,.04,.57,.13,-.31,-.49,.117,.55,.44,.132,.52,0,.05,1],3)),s.setIndex([0,1,2,0,2,3,1,4,2,2,5,3,4,6,2,2,6,5]);const o=new Ct(new Float32Array(4*Zn),4),n=new Ct(new Float32Array(4*Zn),4),r=new Ct(new Float32Array(Zn),1);for(const d of[o,n,r])d.setUsage(mt);s.setAttribute("densityRank",r),s.setAttribute("treeTip",o),s.setAttribute("fate",n);const c=new je({uniforms:t,side:We,vertexShader:`
    uniform sampler2D shore,travel,d0,d1,d2,snowMap,flow;
    uniform vec2 breeze;
    uniform float sea,season,falling,windSpeed,time,amp,roughSea,river,flowPhase,speed,day,blossom;
    attribute vec4 treeTip,fate;
    attribute float densityRank;
    uniform float leafMass;
    varying vec3 hue;
    `+rs+ls+`
    vec2 spin(vec2 a,float theta){
      float c=cos(theta),s=sin(theta);
      return mat2(c,s,-s,c)*a;
    }
    float solid(vec2 q){
      return 56.-96.*texture2D(snowMap,vec2(q.x,-q.y)/64.+.5).r;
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
          vec2 uv=q*(2.5/161.)+.5;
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
      open*=smoothstep(.0,.33,32.-max(abs(q.x),abs(q.y)));
      float s=(petals?.033:.062)*(.72+.56*fate.w)*open;
      vec3 blade=position*s;
      float roll=t*(3.25+3.1*fate.w)+phase;
      blade.xy=spin(blade.xy,inAir*(.83*roll+sin(2.17*t+phase)));
      blade.yz=spin(blade.yz,inAir*(.6*cos(roll)-.27));
      blade.xz=spin(blade.xz,inAir*roll*.42+phase+(soil<sea?rest*(.045+.125*fate.z):0.));
      vec3 core=vec3(q.x,max(high,floorY+.022),q.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(core+blade,1.);
      vec3 tint=petals?mix(vec3(.882,.235,.284),vec3(1.,.839,.786),fate.z):
        mix(vec3(.553,.038,.007),vec3(.99,.52,.021),clamp(fate.z-.17*step(2.5,treeTip.w),0.,1.));
      hue=mix(vec3(.086,.148,.295),vec3(1.),day)*tint*
         (.82+.33*position.x+.27*inAir*.5*(1.+cos(roll)));
    }`,fragmentShader:`
     varying vec3 hue;
     void main(){
       gl_FragColor=vec4(hue,1.);
       #include <colorspace_fragment>
     }`}),l=new De(s,c);l.visible=!1,l.frustumCulled=!1,l.layers.set(1),e.add(l);const i=[];let u=-1;return(d,h,f,m,p)=>{if(!p||!(f===1||f===3)||t.falling.value<=0||t.leafMass.value<=0||f===1&&t.blossom.value<=0)return l.visible&&(a.dataset.petals="0"),l.visible=!1,!1;const g=m*8+f;if(u!==g){s.instanceCount=G2(d,h,f,o,n,r,i);for(const S of[o,n,r])S.clearUpdateRanges(),s.instanceCount&&S.addUpdateRange(0,S.itemSize*s.instanceCount),S.needsUpdate=!0;u=g}l.visible=s.instanceCount>0;const y=String(s.instanceCount);return a.dataset.petals!==y&&(a.dataset.petals=y),l.visible}}function X2(e,t){const a=new cl(e,new je({uniforms:t,transparent:!0,depthWrite:!1,vertexShader:`
    varying vec2 grain;
    varying float alpha;
    uniform vec2 res,drift,breeze;
    uniform float sea,time,flakes,driftSpeed;
    uniform sampler2D snowMap,cascades;
    uniform float hasCascade;
    void main(){
      float seed=fract(float(gl_VertexID)*.24443465+.28235);
      float group=fract(float(gl_VertexID)*.7282419+.5329);
      float heavy=fract(group*32.714);
      float terminal=mix(.69,1.26,heavy);
      float swirl=group*22.5+time*(1.1+seed*1.25);
      vec2 flutter=(.08+.22*group)*vec2(sin(swirl),.79*cos(swirl*.76));
      vec2 q=mod(position.xz+drift+flutter+32.,64.)-32.;
      float h=mod(position.y-terminal*time+.062*sin(swirl*.59),24.);
      float H=56.-96.*texture2D(snowMap,vec2(q.x,-q.y)/64.+.5).r;
      float stage=sea+(hasCascade>.5?texture2D(cascades,q*(2.5/161.)+.5).r:0.);
      float clearance=sea+h-max(stage,H);
      vec4 v=modelViewMatrix*vec4(q.x,sea+h,q.y,1.);
      gl_Position=projectionMatrix*v;
      float metre=res.y*projectionMatrix[1][1]*.5/max(1.,-v.z);
      float disk=metre*(.013+.033*heavy)+.72;
      vec2 speed=(mat3(viewMatrix)*vec3(breeze.x*driftSpeed,-terminal,breeze.y*driftSpeed)).xy;
      float shutter=.013*metre*length(speed);
      float size=clamp(disk+shutter,1.64,14.);
      gl_PointSize=size;
      grain=normalize(speed+vec2(.0001))*min(2.5,size/disk);
      float edge=32.-max(abs(q.x),abs(q.y));
      alpha=smoothstep(-.01,.14,clearance)*smoothstep(0.,2.,edge)*
            smoothstep(0.,3.5,24.-h)*smoothstep(seed-.08,seed+.06,flakes)*
            (.36+.46*heavy)*clamp(disk*.68,.48,1.);
    }`,fragmentShader:`
    uniform float day;
    varying vec2 grain;
    varying float alpha;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      vec2 shape=vec2(dot(p,vec2(grain.x,-grain.y))/length(grain),dot(p,grain.yx));
      float coverage=1.-smoothstep(.05,.94,dot(shape,shape));
      if(alpha*coverage<.009)discard;
      gl_FragColor=vec4(mix(vec3(.318,.425,.61),vec3(.959,.983,1.08),day),alpha*coverage);
      #include <colorspace_fragment>
    }`}));return a.layers.set(1),a.frustumCulled=!1,a}function Z2({weather:e,rainfall:t=64}){const a=ct.clamp(t*.01,0,1);return e===3?1-(1-a)**2.4:e===2?.86*a:0}const io=256,gi=2048;function K2(e){return 9.65-10.3*Math.exp(-.6*e)}function Q2(){const e=new Float32Array(io*io*4);let t=381249;const a=()=>(t=1664525*t+1013904223>>>0)/4294967296;for(let o=0;o<e.length;o+=4)e[o]=a(),e[o+1]=a(),e[o+2]=.76+3.46*a()**2.5,e[o+3]=K2(e[o+2]);const s=new no(e,io,io,vn,Va);return s.needsUpdate=!0,s}const jl=`
uniform highp sampler2D seedMap, stateMap;
uniform vec2 breeze;
uniform float windSpeed;
ivec2 cellAt(int i){return ivec2(i%${io},i/${io});}
vec3 fall(vec4 gene){
   vec2 v=breeze*windSpeed*(.58-.055*gene.z);
   return vec3(v.x,-gene.w,v.y);
}
`,J2=jl+rs+`
uniform sampler2D snowMap,waves,flow,shore,cascades;
uniform float hasCascade;
uniform float dt,sea,river,flowPhase,speed,first,frameTime;
uniform vec4 vessel;
uniform vec3 drive;
vec3 waterNode(vec2 q){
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
  vec3 B=texelFetch(waves,ij+ivec2(h,0),0).xyz;
  vec3 C=texelFetch(waves,ij+ivec2(0,h),0).xyz;
  return A+(B-A)*f.x+(C-A)*f.y;
}
float floorOfRain(vec2 q){
  return 56.-96.*texture2D(snowMap,vec2(q.x,-q.y)/64.+.5).r;
}
void main(){
  ivec2 ij=ivec2(gl_FragCoord.xy);
  vec4 gene=texelFetch(seedMap,ij,0);
  vec4 last=texelFetch(stateMap,ij,0);
  vec3 v=fall(gene);
  vec3 p=last.xyz;
  if(first>.5){
     p.xz=gene.xy*64.-32.;
     p.y=sea-6.+28.*fract(dot(gene.yx,vec2(45.65,79.21)));
  }else if(last.w>=0.){
    float age=mod(last.w,2.)+dt;
    if(age<.93){
       if(last.w<2. && (river>.5||hasCascade>.5)){
          vec2 uv=p.xz*(2.5/161.)+.5;
          vec3 local=hasCascade>.5?texture2D(cascades,uv).rgb:vec3(0.);
          if(local.r>.001) p.xz+=dt*local.gb;
          else if(river>.5) p.xz+=dt*speed*threadVelocity(p.xz,texture2D(flow,uv).xy,texture2D(shore,uv).ba,flowPhase);
       }
       gl_FragColor=vec4(p,last.w+dt);
       return;
    }
    // New position on every pass through the air column.
    p.xz=fract(gene.xy*vec2(174.37,164.98)+vec2(.447,.271)*frameTime)*64.-32.;
    p.y=sea+21.+4.*gene.y;
  }else{
    p+=v*dt;
    p.xz=mod(p.xz+32.,64.)-32.;
  }
  float ground=floorOfRain(p.xz);
  // The three-metre shortcut assumes every ripple is near the datum.
  // In a high basin use the same height as the visible pool.
  if(hasCascade<.5 && p.y>sea+3. && p.y>ground){
    gl_FragColor=vec4(p,-1.);
    return;
  }
  vec3 hit=waterNode(p.xz);
  if(dot(hit.xz,hit.xz)>.0004)hit=waterNode(p.xz-hit.xz);
  float level=sea+hit.y;
  if(drive.x>=0.){
    vec2 d=p.xz-vessel.xy;
    vec2 local=vec2(dot(d,vessel.zw),dot(d,vec2(-vessel.w,vessel.z)));
    if(length(local/vec2(3.21,1.21))<1.)
       ground=max(ground,level+(length(local/vec2(1.63,.88))<1.?2.53:.84));
  }
  if(p.y>max(level,ground)){
     gl_FragColor=vec4(p,-1.);
     return;
  }
  float age=max(0.,(max(level,ground)-p.y)/gene.w);
  p.xz-=v.xz*min(age,first>.5?.92:dt);
  p.y=max(level,ground);
  gl_FragColor=vec4(p,(ground>level-.003?2.:0.)+min(.928,age));
}`,eh=jl+`
varying vec4 packet;
uniform float resolution;
void main(){
   ivec2 ij=cellAt(gl_VertexID);
   vec4 state=texelFetch(stateMap,ij,0);
   gl_Position=vec4(2.,2.,2.,1.);
   gl_PointSize=1.;
   if(state.w<.0 || state.w>=.91)return;
   vec4 gene=texelFetch(seedMap,ij,0);
   float age=state.w;
   float strength=gene.z*.234;
   float leading=.041+(.316+.082*strength)*age;
   float bound=leading+.084;
   gl_Position=vec4(state.xz/32.,0.,1.);
   gl_PointSize=resolution*(2./64.)*bound;
   packet=vec4(bound,leading,age,strength);
}`,th=`
varying vec4 packet;
void main(){
   vec2 d=(gl_PointCoord*2.-1.)*vec2(1.,-1.)*packet.x;
   float r=length(d), at=r-packet.y;
   float age=packet.z, strength=packet.w;
   float spread=.043+.091*age;
   float x=(at+.41*spread)/spread;
   float k=(.176+.43*strength)*exp(-1.6*x*x-1.23*age)*(1.-smoothstep(.59,.91,age));
   float slope=k*sin(at*(77.-21.*age)+.85*x*x);
   vec2 gradient=slope*d/max(.017,r);
   gl_FragColor=max(vec4(gradient,-gradient),0.);
}`,oh=jl+`
uniform sampler2D spillMap;
uniform vec2 res;
uniform vec3 sun,drive;
uniform vec4 vessel;
uniform float day,cloud,beam,litRooms,lanterns,exposure,rain,showTrack;
varying vec4 light;
varying vec3 uvw;
void main(){
   ivec2 ij=cellAt(gl_InstanceID);
   vec4 state=texelFetch(stateMap,ij,0);
   gl_Position=vec4(2.,2.,2.,1.);
   bool splash=state.w>=.0;
   float t=mod(state.w,2.);
   if(splash && t>.231)return;
   vec3 p=state.xyz;
   vec4 gene=texelFetch(seedMap,ij,0);
   float mass=gene.z*.234;
   vec3 v=fall(gene);
   float visible=1.;
   if(splash){
      bool hard=state.w>1.;
      float impulse=(hard?.48:.76)*(.47+1.02*mass);
      if(t>impulse/4.905)return;
      vec2 lateral=(gene.xy-.5)*.81+v.xz*.074;
      p.xz+=t*lateral;
      p.y+=t*(impulse-4.905*t)+.014;
      v=vec3(lateral.x,impulse-9.81*t,lateral.y);
      visible=(hard?1.12:2.68)*(1.-smoothstep(.0,impulse/4.905,t));
   }
   vec4 camera=viewMatrix*vec4(p,1.);
   if(camera.z>-.2)return;
   float metre=res.y*projectionMatrix[1][1]*.5/-camera.z;
   vec4 A=projectionMatrix*camera;
   if(any(greaterThan(abs(A.xy),vec2(A.w*1.14))))return;
   vec4 B=projectionMatrix*(camera-viewMatrix*vec4(v*exposure,0.));
   vec2 segment=(B.xy/B.w-A.xy/A.w)*.5*res;
   float len=length(segment);
   vec2 unit=len<.01?vec2(0.,1.):segment/len;
   float width=max(.52,.46+gene.z*metre*.00059)*(splash?1.26:1.);
   float radius=width*1.85;
   vec2 side=vec2(unit.y,-unit.x);
   float k=position.y*.5+.5;
   vec4 clip=mix(A,B,k);
   clip.xy+=(unit*position.y+side*position.x)*radius*2.*clip.w/res;
   gl_Position=clip;
   uvw=vec3(position.x*1.85,(len*k+position.y*radius)/width,len/width);
   float rim=32.-max(abs(p.x),abs(p.z));
   vec3 eyeRay=normalize(cameraPosition-p);
   vec3 sky=mix(vec3(.188,.244,.33),vec3(.69,.805,.91),day);
   float glint=pow(max(0.,dot(eyeRay,-sun)),7.)*(1.-cloud)*day*beam;
   float pool=.0;
   vec3 tintRoom=vec3(1.,.51,.18);
   if(day<.93){
      vec4 f=texture2D(spillMap,p.xz/64.+.5);
      pool=f.r*litRooms*(.71+.68*lanterns);
      if(showTrack>1.5){
        float key=max(f.g,max(f.b,f.a));
        pool=.16*pool+key*litRooms*(.83+.54*lanterns);
        tintRoom=mix(tintRoom,f.gba/max(.05,key),smoothstep(.025,.19,key));
      }
      if(drive.x>=0.){
         vec2 d=p.xz-vessel.xy;
         pool+=.74*exp(-.17*dot(d,d));
      }
      pool=min(.82,pool*2.4)*(1.-day)*(1.-smoothstep(3.,10.,p.y));
   }
   vec3 tint=mix(sky,tintRoom,pool)+vec3(1.,.84,.61)*glint;
   float visibility=smoothstep(.04,1.9,rim)*smoothstep(.0,12.,-camera.z)*
     smoothstep(0.,.39,metre*.018)*(1.-smoothstep(14.,23.,p.y));
   float shutterLoss=clamp(sqrt((1.+.085*metre)/(1.+len)),.48,1.97);
   float coverage=clamp(metre*.001*gene.z/width,.0,1.);
   float energy=(.044+.354*mass*mass)*(.58+.42*day+1.63*pool+.8*glint);
   float alpha=visible*visibility*shutterLoss*energy*(.51+.39*coverage)*(.81+.43*rain);
   if(showTrack>1.5){
     float night=1.-smoothstep(.0,.6,day);
     alpha*=.76+.24*day+night*(1.84+1.19*pool)*smoothstep(1.11,4.4,len);
     tint+=vec3(.17,.18,.246)*night;
   }
   light=vec4(tint,min(.71,alpha));
}`,ah=`
varying vec4 light;
varying vec3 uvw;
void main(){
   float d=max(.0,max(-uvw.y,uvw.y-uvw.z));
   float envelope=exp(-1.32*(uvw.x*uvw.x+d*d));
   float streak=uvw.y/max(.05,uvw.z);
   float head=1.-.33*smoothstep(.0,1.,streak)+.16*exp(-92.*(streak-.7)*(streak-.7));
   gl_FragColor=vec4(light.rgb,light.a*envelope*head);
   #include <colorspace_fragment>
}`;function nh(e,t){let a;function s(o,n,r,c,l){if(!n){a&&a.hide();return}a??=sh(e,t),a.step(o,r,c,l)}return{draw:s}}function sh(e,t){const a={...t,stateMap:{value:null},seedMap:{value:Q2()},waves:{value:null},dt:{value:0},first:{value:1},frameTime:{value:0},resolution:{value:gi},exposure:{value:.011111111111111112}},s=()=>new $e(io,io,{type:Va,depthBuffer:!1,minFilter:fo,magFilter:fo});let o=s(),n=s();const r=new $e(gi,gi,{depthBuffer:!1}),c=new De(new Pt(2,2),new je({uniforms:a,depthTest:!1,depthWrite:!1,vertexShader:"void main(){gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:J2})),l=new it;l.setAttribute("position",new _t(new Float32Array(io*io*3),3));const i=new cl(l,new je({uniforms:a,depthTest:!1,depthWrite:!1,transparent:!0,blending:pl,blendSrc:bn,blendDst:bn,blendEquation:T0,vertexShader:eh,fragmentShader:th})),u=new uo;u.setAttribute("position",new Le([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),u.setIndex([0,1,2,2,3,0]);const d=new De(u,new je({uniforms:a,depthWrite:!1,transparent:!0,vertexShader:oh,fragmentShader:ah})),h=new ga;for(const p of[d,i,c])p.frustumCulled=!1;e.add(d),d.layers.set(1),d.renderOrder=5;function f(){d.visible=!1,a.first.value=1}function m(p,g,y,S){t.rainMap.value=r.texture,a.dt.value=g,a.frameTime.value+=g,a.waves.value=S,a.exposure.value=[1/250,1/75,1/32][y.shutter]??1/75;const v=Math.floor(io*io*t.rain.value);d.visible=v>0,u.instanceCount=v,l.setDrawRange(0,v);const M=p.getRenderTarget();try{a.stateMap.value=o.texture,p.setRenderTarget(n),p.render(c,h),[o,n]=[n,o],a.first.value=0,a.stateMap.value=o.texture,p.setRenderTarget(r),p.render(i,h)}finally{p.setRenderTarget(M)}}return{step:m,hide:f}}const{max:js,min:Zc,round:Is,hypot:rh,atan2:Kc,PI:Qc}=Math,Jc={floors:"Piani",angle:"Orientamento"},ih={edge:"Sposta la casa verso il centro",occupied:"Lascia spazio fra le gronde",outside:"Scegli un punto sul diorama"},e0=e=>String(e).replace(".",","),lh=(e,t)=>e&&Object.keys(e).length===Object.keys(t).length&&Object.keys(t).every(a=>e[a]===t[a]);function ch({camera:e,canvas:t,village:a,height:s,readY:o,readStage:n,read:r,save:c}){const l=new R0,i=new Fi(new ne(0,1,0),0),u=new ne;let d=null,h=null,f=null,m=null,p=null,g="",y="",S="",v=!0;const M=W=>r().houses.find(G=>G.id===W);function x(W){W!==d&&(d=W,f?.(d),v=!0)}function z(W){g=W,v=!0}function k(){m=null,z(""),delete t.dataset.lot,h&&(h.hidden=!0),S=y=""}function D(W,G){h=W,f=G,W?(v=!0,G(d)):k()}function P(W){l.setFromCamera({x:W.clientX/innerWidth*2-1,y:1-W.clientY/innerHeight*2},e)}function L(W){return i.constant=-W,l.ray.intersectPlane(i,new ne)}const F=n&&kn(n);function b(W){const G=r();return Sd(W,s,G.level,G.springs?.length?F:void 0)}function w(){const W=dn(l.ray,o),G=r();if(F&&G.springs?.length){const Y=dn(l.ray,H=>G.level+n(H));if(Y!==null&&(W===null||Y<W)){const H=l.ray.at(Y,new ne);if(H.y>s(H.x,H.z)+.001)return H}}const X=W===null?null:l.ray.at(W,new ne);if(X&&X.y>=r().level)return X;const J=L(r().level);return J&&js(Math.abs(J.x),Math.abs(J.z))<=32?J:null}function C(W){let G=null;const X=W?l.ray.origin.distanceTo(W):1/0;for(const H of a.plots.values()){if(!H.geometry.boundingSphere)continue;const ve=u.copy(H.geometry.boundingSphere.center).applyMatrix4(H.matrixWorld),ae=H.geometry.boundingSphere.radius;if(l.ray.distanceSqToPoint(ve)>ae*ae)continue;const pe=l.intersectObject(H,!0);pe.length&&pe[0].distance<X+.035&&(!G||pe[0].distance<G.distance)&&(G=pe[0])}if(!G)return null;const J=(G.object.userData.h??G.object.parent.userData.h)?.id,Y=M(J);return Y?{shape:Y,point:G.point}:null}function A(W){const G=r(),X=G.houses.reduce((J,Y)=>js(Y.id+1,J),1);return It(G.template,W.x,W.z,X)}function T(W,G=null){return W?bl(W,r().houses,G):"outside"}function E(W,G,X="new"){m=W?{h:W,kind:X}:null,z(G),t.dataset.lot=G||X}function _(W,G){if(p||!h)return;P(W);const X=w(),J=G?null:C(X),Y=G?M(d):J?.shape;if(!Y&&!X){k();return}const H=Y||A(X),ve=G||(Y?"move":"new"),ae=G?W.currentTarget:t;if(ae.setPointerCapture(W.pointerId),p={source:H,axis:ve,x:W.clientX,y:W.clientY,id:W.pointerId,start:J?.point||X,current:H,holder:ae,changed:!1},t.dataset.edit="house",Y&&x(H.id),ve==="angle"){const pe=b(H).base,ie=L(pe);p.turn=ie?Kc(ie.x-H.x,ie.z-H.z):null,p.base=pe}E(H,T(H,Y?.id),ve)}function q(W){if(!h||p&&p.id!==W.pointerId)return;if(P(W),!p){if(W.pointerType==="touch")return;const pe=w(),ie=C(pe);if(d){const be=M(d);if(be){E(be,"","select");return}}if(ie){E(ie.shape,"","select");return}if(pe){const be=A(pe);E(be,T(be))}else k();return}const{x:G,y:X,axis:J,start:Y,source:H}=p,ve=rh(W.clientX-G,W.clientY-X);if(!p.changed&&ve<5)return;p.changed=!0;let ae=H;if(J==="new"){const pe=L(Y.y);if(!pe){z("outside");return}ae=Md(H,pe,H)}else if(J==="move"){const pe=b(H).base;let ie=Y.y;for(let be=0;be<3;be++){const Me=L(ie);if(!Me){z("outside");return}if(ae=It(H,H.x+Me.x-Y.x,H.z+Me.z-Y.z),T(ae,H.id)==="edge")break;const xe=b(ae).base-pe+Y.y-ie;if(Math.abs(xe)<.009)break;ie+=.7*xe}}else if(J==="floors")ae=It({...H,floors:H.floors+Is((X-W.clientY)/32)});else if(J==="angle"){const pe=L(p.base),ie=W.shiftKey?15:1,be=pe&&p.turn!==null?(Kc(pe.x-H.x,pe.z-H.z)-p.turn)*180/Qc:W.clientX-G;ae=It({...H,angle:Is((H.angle+be)/ie)*ie})}p.current=ae,E(ae,T(ae,J==="new"?null:H.id),J)}function $(W,G){const X=r();G?c({houses:[...X.houses,W],template:U(W)}):lh(M(W.id),W)||c({houses:X.houses.map(J=>J.id===W.id?W:J),template:U(W)}),x(W.id)}function U({x:W,z:G,id:X,...J}){return J}function O(W,G=!1){if(!p||W&&W.pointerId!==p.id)return;const{axis:X,current:J,holder:Y,id:H,changed:ve,source:ae}=p,pe=g;if(p=null,delete t.dataset.edit,Y.hasPointerCapture(H)&&Y.releasePointerCapture(H),G){k();return}if(pe)return;let ie=J;if(!ve&&Jc[X]){ie=It({...ae,[X]:X==="floors"?ae.floors%4+1:ae.angle+90});const be=T(ie,ae.id);if(be){E(ie,be,"select");return}}$(ie,X==="new"),E(ie,"","select")}function Q(W){const G=M(d);if(!G){const Y=It({...r().template,...W});c({template:U(Y)}),k();return}const X=It({...G,...W}),J=T(X,X.id);if(J){E(X,J,"select");return}$(X,!1),k()}function se(W){const G=M(d);G&&Q(W==="floors"?{floors:G.floors%4+1}:{angle:G.angle+90})}function oe(){d&&(c({houses:r().houses.filter(W=>W.id!==d)}),x(null),k())}function te(){O(null,!0),x(null),k()}function re(){M(d)||x(null),p||k(),v=!0}function ue(W,G){if(!h)return;const X=h;if(!G){X.hidden||(X.hidden=!0),v=!0;return}if(!W&&!v)return;v=!1;const J=M(d),Y=m?.h||J;if(!Y){X.hidden=!0;return}const H=!p&&!g&&(Y===J||Y.id===d),ve=!p&&m?.kind==="select"&&!g,ae=kt(Y),{base:pe,piles:ie}=b(Y),{peak:be,walls:Me,level:qe}=V0(Y);function xe(me,le,ze){return u.set(Y.x+me*ae.c+ze*ae.s,pe+le,Y.z-me*ae.s+ze*ae.c).project(e),[Is((u.x+1)*innerWidth*5)/10,Is((1-u.y)*innerHeight*5)/10]}const et=me=>[xe(-ae.a,me,-ae.b),xe(ae.a,me,-ae.b),xe(ae.a,me,ae.b),xe(-ae.a,me,ae.b)],Z=(me,le=!0)=>"M"+me.join("L")+(le?"Z":""),Ae=et(.019),Ge=et(Me),Dt=H||ve;let Ke=Dt?"":Z(Ae);if(Dt){const[me,le]=ae.local(e.position.x,e.position.z);for(const ze of[-1,1])for(const fe of[-1,1]){const _e=xe(ze*(ae.a+.08),.035,fe*(ae.b+.08));fe*le>ae.b&&(Ke+=Z([_e,xe(ze*(ae.a-.551),.035,fe*(ae.b+.08))],!1)),ze*me>ae.a&&(Ke+=Z([_e,xe(ze*(ae.a+.08),.035,fe*(ae.b-.551))],!1))}}if(!H&&!ve||p){if(Y.style===3){const{shaft:me,gallery:le,cabin:ze}=zd(Y),fe=(Ne,ta)=>Array.from({length:24},(Sn,ut)=>{const Be=ut*Qc/12;return xe(Ne*Math.sin(Be),ta,Ne*Math.cos(Be))}),_e=fe(me,0),j=fe(me*.71,Me-.48),Te=fe(ze,Me),Ve=fe(ze,Me+2.3);Ke+=Z(_e)+Z(j)+Z(fe(le,Me))+Z(Ve);for(let Ne=0;Ne<24;Ne+=6)Ke+=Z([_e[Ne],j[Ne]],!1),Ke+=Z([Te[Ne],Ve[Ne],xe(0,Me+3.1,0)],!1);Ke+=Z([xe(0,Me+3.1,0),xe(0,be,0)],!1)}else{for(let me=1;me<=Y.floors;me++)Ke+=Z(et(me*qe));for(let me=0;me<4;me++)Ke+=Z([Ae[me],Ge[me]],!1)}if(Y.style<2){const me=Y.style===1?1:0,le=me?xe(ae.a,be,0):xe(0,be,-ae.b),ze=me?xe(-ae.a,be,0):xe(0,be,ae.b);Ke+=Z([Ge[me],le,Ge[me+1],le,ze,Ge[me+2],ze,Ge[(me+3)%4]],!1)}}const po=xe(0,be+.51,0),V=xe(0,.045,ae.b+1.57),ee=H||p&&Jc[p.axis];Ke+=Z([xe(-.52,.04,ae.b),xe(0,.043,ae.b+.49),xe(.52,.04,ae.b)]),X.hidden=!1,X.dataset.invalid=g?"true":"false";const we=ih[g]||(p&&p.axis==="angle"?Y.angle+"°":p&&p.axis==="floors"?Y.floors+(Y.floors===1?" piano":" piani"):H||ve?"":e0(Y.w)+" × "+e0(Y.d)+" m"+(ie?" · Su pali":""));Ke!==y&&(X.querySelector(".lot-frame").setAttribute("d",Ke),X.querySelector(".lot-fill").setAttribute("d",Dt?"":Z(Ae)),y=Ke),we!==S&&(X.querySelector(".lot-readout").textContent=we,S=we);const rt=innerHeight-(innerWidth<=590?145:175);function Ee(me,le,ze,fe,_e=22){const j=le[0],Te=le[1]+ze;me.hidden=!fe||j<0||j>innerWidth||Te<-112||Te>innerHeight+112,me.hidden||(me.style.transform="translate3d("+js(_e,Zc(innerWidth-_e,j))+"px,"+js(41,Zc(rt,Te))+"px,0) translate(-50%,-50%)")}Ee(X.querySelector(".lot-readout"),po,ee?-48:-19,!!we,107),Ee(X.querySelector(".lot-height"),po,-10,ee),Ee(X.querySelector(".lot-angle"),V,7,ee)}return{attach:D,step:se,start:_,move:q,end:O,draw:ue,sync:re,change:Q,remove:oe,clear:te,hide:k,get active(){return!!p},get id(){return d}}}const fh=`
vec2 island(vec2 local, float radius, float cell, float extent) {
 if(cell<.0000001) return vec2(100.);
 float key=floor(cell*1048576.);
 vec2 centre=vec2(mod(key,1024.),floor(key/1024.))/511.5-1.;
 vec2 delta=(local-centre*radius)*vec2(1.,1.24);
 float span=length(delta);
 return vec2(span-extent*radius,span);
}
float pairDistance(float a, float b,float s) {
 float q=max(0.,s-abs(a-b))/s;
 return min(a,b)-.25*s*q*q;
}
// Ordered angular chips. Keep the two nearest centres to darken the
// contact seam. Do not light individual grains below a pixel.
vec3 chips(vec2 q){
 vec2 cell=floor(q),f=fract(q);
 vec2 d=vec2(12.);
 float variation=.5;
 for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
   vec2 b=vec2(float(x),float(y));
   vec3 xi=textureLod(patina,(mod(cell+b,256.)+.5)/256.,0.).rgb;
   vec2 r=b+.5+.842*(xi.rg-.5)-f;
   float m=dot(r,r)+.066*max(abs(r.x),abs(r.y));
   if(m<d.x){
     d=vec2(m,d.x);
     variation=xi.z;
   } else d.y=min(d.y,m);
 }
 return vec3(smoothstep(.01,.134,d.y-d.x),1.-smoothstep(.012,.521,d.x),variation-.5);
}
`,dh=`
float gardenRelief=0.;
float bedOcclusion=1.;
if(kind==47.){
 // A comb makes broad straight passes, then the narrow teeth travel
 // around one moss skirt or a pair. Where the passes meet only one
 // ridge pattern should dominate. Small irregularities have world scale.
 float radius=abs(key);
 vec2 local=p*vec2(1.,-1.);
 vec3 centres=diffuseColor.rgb;
 float first=island(local,radius,centres.r,.254).x;
 float second=island(local,radius,centres.g,.186).x;
 float third=island(local,radius,centres.b,.124).x;
 float t=min(.069,.063*radius);
 float around=pairDistance(first,pairDistance(second,third,.147*radius),.136*radius);
 float boundary=min(.814*radius-abs(local.x),.522*radius-abs(local.y));
 float waviness=.0039*pat.r+.0052*darkPat.y+.0024*pat.b;
 float width=length(fwidth(houseP.xz));
 vec3 dust=texture2D(patina,houseP.xz*.87).bgr-.5;
 float grains=1.-smoothstep(.0022,.0108,width);
 vec3 grain=vec3(.807,.554,0.);
 if(grains>.0)grain=mix(grain,chips(houseP.xz*102.269+.37*pat.zy),grains);
 float scatter=waviness+.0054*grain.b+.0031*dust.g;
 float phase=6.2831853/t;
 float ring=cos(phase*(around+.732*scatter));
 float straight=cos(phase*(local.y+scatter+min(.034,radius*.016)*(1.-smoothstep(2.36*t,6.51*t,around))));
 float turns=1.-smoothstep(3.87*t,4.27*t,around);
 float crest=mix(straight,ring,turns)*(1.-smoothstep(t*.25,t*.92,width));
 float ripple=crest-.136*crest*crest;
 float ridge=smoothstep(-.986,.93,crest);
 float contact=smoothstep(-.036,.123,around+.024*pat.b);
 float edge=key<0.?1.:smoothstep(.016,.109,boundary);
 gardenRelief=.081*t*ripple+.00218*(grain.g+.33*grain.r)+.00069*dust.r;
 float tone=1.+.105*ripple+.131*(ridge-.5)+.417*grain.z+.32*(grain.r-.807)+.204*(grain.g-.554);
 value=max(.119,tone+.21*pat.g+.161*darkPat.y+.278*dust.y+.386*dust.r+.112*dust.b);
 value*=mix(.524,1.,contact)*mix(.536,1.,edge);
 diffuseColor.rgb=vec3(.626,.592,.551)+vec3(.062,.019,-.048)*grain.b;
 shine=.31+wetWeather*.51;
 bedOcclusion=.035;
}else if(kind==51.){
  float fibre=sin(p.x*626.+pat.y*3.1)*(1.-smoothstep(.006,.013,w));
  value*=.947+.223*darkPat.y+.16*darkPat.g+.167*pat.x+.126*fibre;
  shine=.53+.43*wetWeather;
}else if(kind==48.||kind==49.||kind==50.){
 vec3 pos=houseP+vec3(key*1.572,.0,key*2.013);
 vec2 axis=pos.xz+pos.y*vec2(.31,-.596);
 vec2 crossCut=pos.zy+pos.x*vec2(-.745,.695);
 vec3 grain=texture2D(patina,axis*.967).rgb-.5;
 vec3 fine=texture2D(patina,2.104*crossCut).rgb-.5;
 vec3 pore=texture2D(patina,(axis+crossCut)*.264).rgb-.5;
 vec3 stain=texture2D(patina,axis*.031).rgb-.5;
 float textureDetail=clamp(1.13-12.*w,.0,1.);
 if(kind==48.){
   // Weathered schist, stepped cleavage and off-white mineral veins.
   float lamina=.945*pos.x-.648*pos.z+.407*pos.y+.039*pat.g+.006*grain.b+.035*stain.z;
   float bed=sin(lamina*189.+pore.x*2.07);
   float graininess=.97*grain.g+.43*fine.x+.35*grain.b;
   float folia=sin(15.*lamina+darkPat.z*.82+graininess*.139);
   float vein=1.-smoothstep(.006,.078+w*6.,abs(folia+.16*pat.b+.039*pore.y));
   // A broken lens of milky quartz cuts across, occasionally split
   // along an oxide-stained fault. It must traverse adjacent faces.
   float fracture=pos.z*.362+pos.x*.658-pos.y*.311;
   float broken=fracture+.021*pore.z+.008*grain.y+.025*stain.x+.011*fine.g;
   float m=abs(fract(broken*2.612)-.5);
   float quartz=(1.-smoothstep(.007,.03+3.*w,m))*
     smoothstep(-.22,.171,.63*stain.g+pat.r+.063)*(1.-smoothstep(.005,.024,w));
   float split=smoothstep(.15,.256,stain.r+.3*pat.g+.127*pore.g);
   float fleck=smoothstep(.231,.448,grain.z*.7+fine.y*.71+pore.g*.34);
   value=clamp(.918+.273*stain.z+.52*pore.x+.357*pat.z+.67*darkPat.g-.292*split+.144*folia+
      textureDetail*(.145*bed*(1.-smoothstep(.004,.019,w))+.511*graininess+.35*fleck+
      (.265+.271*stain.b+.127*pat.b)*vein+.318*quartz),.2,2.48);
   diffuseColor.rgb+=vec3(.189,.153,.102)*quartz+vec3(.074,.057,.033)*textureDetail*(.41*fleck+vein*(.663+.735*grain.z));
   diffuseColor.rgb+=vec3(.061,.026,-.011)*smoothstep(.169,.432,stain.g+.407*grain.r);
   gardenRelief=textureDetail*(.011*stain.g+.0027*pat.g+.0017*pore.x+.00066*graininess+.00083*bed-.00061*vein);
   value*=1.335;
   shine=.55+wetWeather*1.926;
 }else{
   float leaf=kind==50.?1.:0.;
   float wet=smoothstep(.12,.48,darkPat.y+.264*pore.z+.229*stain.x);
   float crown=smoothstep(-.147,.563,pore.y+.702*grain.g+.334*stain.r+.413*fine.g);
   value=max(.158,.946+.574*pat.z+.684*stain.z-.29*wet+.185*darkPat.y+.725*pore.y+
      textureDetail*(.542*grain.b+.594*fine.r+.56*grain.g+.318*crown));
   diffuseColor.rgb+=vec3(.088,.111,.008)*crown*(.615+.85*grain.g+.36*leaf);
   gardenRelief=textureDetail*(.0035*pore.g+.0019*grain.b+.0025*pat.r+.0034*crown);
   shine=.084+.328*leaf+wetWeather*.591;
   bedOcclusion=.72;
  if(kind==50.&&key>1.) value*=1.24+.275*crown;
 }
}`,uh=`
if(kind>=47.&&kind<=50.){
 vec3 dx=dFdx(houseP),dy=dFdy(houseP);
 vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);
 vec3 tx=cross(dy,N),ty=cross(N,dx);
 float det=dot(dx,tx);
 vec3 gradient=tx*dFdx(gardenRelief)+ty*dFdy(gardenRelief);
 vec3 disturbed=N-sign(det)*gradient/max(abs(det),1.e-10);
 normal=normalize(mat3(viewMatrix)*disturbed);
}`;function ph(e,t,{base:a,rect:s,rule:o,circle:n,line:r,text:c,horizontal:l,vertical:i,white:u,ink:d,css:h}){const f="#ffab51",m="#065961",p="#f5de68";function g(x,z,k,D,P,L){t.fillStyle=L,t.beginPath(),t.ellipse(x,z,k,D,P,0,Math.PI*2),t.fill()}function y(x,...z){t.fillStyle=x,t.beginPath();for(const[k,D]of z)t.lineTo(k,D);t.closePath(),t.fill()}function S(x,z,k,D){t.save(),t.translate(x,z),t.rotate(D),n(0,0,k,u),t.fillStyle="#f44942",t.beginPath(),t.arc(0,0,k,Math.PI,0),t.fill(),s(-k,-.04*k,2*k,.08*k,m),g(-k*.36,-k*.51,.32*k,.12*k,-.6,u),t.restore()}if(e===qt.capsule)a(p),o(4,5,152,150,m,4),l("星のカプセル",80,65,136,82,m),s(19,111,122,31,m),c("CAPSULE",80,128,26,u,900);else if(e===qt.emblem)a(m),n(80,80,74,p,4),S(80,82,52,-.72),n(29,47,5,p),n(128,115,6,f);else if(e===qt.vertical)a(m),o(3,3,154,154,p,3),i("カプセル",80,9,119,141,u);else if(e===qt.listening)a("#102634"),o(3,4,154,150,"#6fd5dc",3),l("試聴室",80,61,125,81,u,!0),c("LISTENING ROOM",80,125,23,"#62e3ed",800,void 0,132);else for(let x=0;x<4;x++){const z=(e-qt.first)*4+x;if(t.save(),t.translate(80*(x%2)+4.16,80*(x>>1)+4.16),t.scale(.448,.448),t.beginPath(),t.rect(-9.24,-9.24,178.48,178.48),t.clip(),z<qt.tea)M(z);else if(z<qt.price)v(z-qt.tea);else if(z<qt.prize)a("#ecdcbf"),s(3,25,154,107,u),l("¥"+(110+10*(z-qt.price)),80,82,130,90,d);else if(z<qt.coin){a(z===qt.prize?"#304e71":"#a63947"),s(0,0,160,40,u),c(z===qt.prize?"星あつめ":"桜の街",79,22,32,d,700);for(let k=0;k<3;k++)S(33+k*46,77+k%2*18,21,-.5+k*.5);c("200円",80,136,32,p,700)}else a("#efe1bc"),o(3,4,154,152,d,2),l(z===qt.coin?"投入口":"1プレイ",80,45,128,54,d),l(z===qt.coin?"100円 →":"¥100",80,110,130,56,d);t.restore()}function v(x){const[z,k,D,P]=$u[x],L=x===3||x===10;a(h(k));const F=h(D);if(s(0,5,160,3,F),s(0,149,160,4,F),P===0)g(53,92,28,12,.73,F),g(103,82,31,13,-.75,F),r([[64,100],[79,118],[105,85]],4,F);else if(P===1){n(78,93,30,F),n(78,93,28,u,3);for(let b=0;b<7;b++)r([[78,93],[78+25*Math.cos(b*.898),93+25*Math.sin(b*.898)]],2,u);g(108,69,18,6,-.65,"#446c26")}else if(P===2){for(let b=0;b<7;b++)n(24+b*18,69+b*31%49,2+b*3%8,u,3);for(let b=0;b<2;b++){const w=103+b*11;r(Array.from({length:22},(C,A)=>[A*8,w+7*Math.sin(A*.47)]),6,F)}}else for(const[b,w,C]of[[53,85,-.7],[95,99,.63]])g(b,w,17,26,C,F),r([[b+Math.sin(C)*23,w-20],[b,w],[b-Math.sin(C)*20,w+19]],5,h(k));c(z,80,37,35,L?d:u,900,void 0,116),c("宵町",80,136,15,L?d:u)}function M(x){const z=["#173343","#c94b34","#306057","#deb158","#992530","#225a75","#e6cc98","#252138","#e36e38","#6b7663","#872c54","#275879"],k=z[x%12],D=z[(x+5)%12],P="#f6ddb3",L="#151d2a";a(x<12?k:D);const F=x<12?D:k;switch(t.save(),x>=12&&(t.translate(160,0),t.scale(-1,1)),x%12){case 0:n(x<12?10:73,78,64,P),n(72,76,45,F);break;case 1:for(let b=0;b<4;b++)n(80,94+b*28,65,b%2?k:f);break;case 2:for(let b=0;b<12;b++)s(0,7+b*14,154-b*10,8,F);y(p,[58,160],[160,16],[160,53],[88,160]);break;case 3:n(78,93,61,P);for(let b=0;b<15;b++)s(6+b*10,44+Math.sin(b*.417)*28,6,137,L);break;case 4:s(0,0,81,81,F),s(81,81,79,79,d),s(42,43,76,76,"#db7343"),s(135,0,25,24,P);break;case 5:n(84,74,45,P);for(let b=0;b<12;b++)s(-5,78+b*8,170,2.1+b*.31,F);break;case 6:n(121,53,22,"#ce4535");for(let b=0;b<4;b++)y([F,"#5a7472","#2b5354",L][b],[0,42+b*31],[36,68+b*19],[75,51+b*27],[139,70+b*22],[160,65+b*13],[160,160],[0,160]);break;case 7:y(d,[0,101],[151,22],[151,128]),y("#3d5672",[0,101],[160,125],[160,160]);for(let b=1;b<=9;b++){const w=9+b*b*1.6;s(w,98-w*.32,1+w*.065,2+.276*w,P),s(w,102+w*.22,1+w*.045,.091*w,f)}break;case 8:r([[155,156],[86,69],[44,54],[18,-8]],6,L);for(const[b,w]of[[47,53],[17,17],[83,66],[99,98],[127,125]]){for(let C=0;C<5;C++)g(b+9*Math.sin(1.256*C),w+9*Math.cos(1.256*C),7,8,.27,P);n(b,w,5,"#dc6546")}break;case 9:for(let b=0;b<3;b++)n(61+b*24,53+b*27,45,[P,F,"#de6844"][b]);break;case 10:for(let b=0;b<5;b++)n(80,157,86-b*16,[P,L,f,F,k][b]);break;case 11:n(46,45,21,"#ef6f53"),y(d,[0,127],[72,57],[92,57],[160,125],[160,166],[0,166]),y(P,[19,108],[72,57],[92,57],[141,112],[85,78],[95,99],[76,78],[63,97],[66,79]);break}t.restore(),s(125,5,30,14,u),s(129,9,19,3,L),c(["水面","灯り","夜風","雨音","鳥の声","星空"][x%6],9,143,12,x%3?P:d,600,void 0,16),o(1,1,158,158,"rgba(255,230,191,.64)",2)}}const hh={0:[180,210,230,520],2:[550,520,450,440],4:[680,500,980,300]},mh={0:[["せせり",190],["かわ",160],["砂肝",190]],2:[["カフェオレ",620],["プリン",480],["ココア",560]],4:[["塩",780],["煮玉子",120],["替玉",150]]},ef=Object.fromEntries([0,2,4].map(e=>[e,P1[e][5].map((t,a)=>[t,hh[e][a]]).concat(mh[e])]));function gh(){const s=document.createElement("canvas");s.width=1536,s.height=1920;const o=s.getContext("2d",{alpha:!1}),n="#fff5df",r="#131322",c="#df243c",l='"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP","Noto Sans JP",sans-serif',i='"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif',u=(M,x,z,k,D)=>{o.fillStyle=D,o.fillRect(M,x,z,k)};function d(M,x,z,k,D,P=2){o.lineWidth=P,o.strokeStyle=D,o.strokeRect(M,x,z,k)}function h(M,x,z,k,D,P=700,L=l,F=150){o.font=P+" "+k+"px "+L,o.fillStyle=D,o.textAlign="center",o.textBaseline="middle",o.fillText(M,x,z,F)}function f(M,x,z,k,D,P,L=!1){o.save(),o.translate(x,z),o.scale(k/(M.length*40),D/40),h(M,0,0,39,P,800,L?i:l,M.length*40),o.restore()}function m(M,x,z,k,D,P,L=!1){const F=[...M];for(let b=0;b<F.length;b++){const w=F[b];o.save(),o.translate(x,z+(b+.5)*D/F.length),o.scale(k/40,D/(F.length*40)),"ー｜".includes(w)&&o.rotate(Math.PI*.5),h(w,0,1.4,39,P,800,L?i:l,40),o.restore()}}function p(M,x,z,k,D=0){o.beginPath(),o.arc(M,x,z,0,Math.PI*2),D?(o.lineWidth=D,o.strokeStyle=k,o.stroke()):(o.fillStyle=k,o.fill())}function g(M,x,z){o.lineWidth=x,o.strokeStyle=z,o.lineJoin="round",o.lineCap="round",o.beginPath();for(const[k,D]of M)o.lineTo(k,D);o.stroke()}function y(M,x){const z=x;if(o.shadowBlur=10,o.shadowColor=x,M===3){for(let k of[16,36,47,58])p(80,80,k,z,k===58?6:2);p(80,80,5,z),g([[89,76],[117,35],[132,35]],6,"#ff6c94")}else if(M===5)d(23,51,114,75,z,6),d(34,37,35,13,z,5),p(84,89,29,z,6),p(84,89,18,z,2),u(37,65,13,7,z);else if(M===4||M===2){g([[21,73],[139,73],[109,115],[52,115],[21,73]],6,z),M===2&&g([[139,77],[152,77],[151,94],[125,102]],4,z),g([[49,125],[111,125]],6,z);for(let k=58;k<=102;k+=22)g([[k,59],[k+5,48],[k,38],[k+4,27]],4,"#ffe9a9")}else M===1?g([[90,22],[38,88],[74,87],[64,137],[124,66],[86,69],[90,22]],7,z):M===7?(g([[37,61],[66,61],[73,45],[93,45],[105,61],[126,61],[142,116],[125,121],[104,99],[58,99],[36,121],[19,117],[37,61]],6,z),p(104,76,6,"#ff8b89"),p(119,85,5,"#f4df77"),g([[41,81],[63,81]],6,z),g([[52,71],[52,91]],6,z)):M===6?(p(80,80,58,z,6),h("24",80,72,64,n,900),h("時間",80,111,20,z)):(p(80,80,58,z,6),h("酒",80,81,79,n,900,i))}const S=M=>"#"+M.toString(16).padStart(6,"0");for(let M=0;M<80;M++){const x=M%8,z=P1[x],k=Math.floor(M/8),D=(k&1)!==0;let P=S(Ec[x][0]),L=S(Ec[x][1]),F=[0,2,4].includes(x);o.save(),o.translate(M%8*192+16,(9-k)*192+16),o.beginPath(),o.rect(-16,-16,192,192),o.clip();const b=w=>u(-16,-16,192,192,w);if(M>=64)ph(M,o,{base:b,rect:u,rule:d,circle:p,line:g,text:h,horizontal:f,vertical:m,white:n,ink:r,css:S});else if(k<2){let w=D?F?"#ffd692":r:F?"#b41127":P,C=D?F?"#361b13":P:F?n:r;b(w),x===6?(u(-10,6,180,16,L),u(-10,129,180,18,L)):d(3,8,154,144,C,2),f(z[k],80,66,133,78,C,F),f(z[4],80,124,91,22,C)}else if(k<4){let w=(x+k)%2===0;b(w?r:D?L:P);let C=w?P:F?n:r;d(9,3,142,154,C,2.4),m(z[k],80,9,108,140,C,F)}else if(k===4)b("#111227"),y(x,P);else if(k===5){b(F?"#ffeac4":"#e4f6ed"),u(4,4,152,29,F?c:r),f(z[2],80,19,118,22,n);for(let w=0;w<4;w++){const C=z[5][w],A=49+w*29;f(C,53,A,78,19,r,F),h((ef[x]?.[w][1]??[680,500,980,300][w])+"円",125,A,14,c,600,l,50),u(10,A+12,140,1,"#a58067")}}else if(k===6){b(F?"#741628":r);const w=[...z[2]],C=w.length===2?1:0;for(const[A,T]of w.entries())f(T,20+40*(C+A),80,32,104,n,!0);u(0,142,160,2,"#f0ca93")}else if(x===0)b("#fce9c5"),d(10,4,140,152,"#812018",3),m("営業中",80,8,101,145,"#210f0e",!0);else if(x===1){b("#9b9d92"),p(80,80,71,"#312f32");for(let w=0;w<5;w++)o.save(),o.translate(80,80),o.rotate(w*Math.PI*.4),o.beginPath(),o.ellipse(18,30,18,31,-.14,0,Math.PI*2),o.fillStyle="#757878",o.fill(),o.restore();p(80,80,14,"#211f20");for(let w=15;w<73;w+=7)p(80,80,w,"#999c97",1.3);for(let w=0;w<16;w++){const C=w*Math.PI/8;g([[80,80],[80+70*Math.cos(C),80+70*Math.sin(C)]],1,"#908d87")}}else x===2?(b(r),d(4,4,152,152,"#ffb148",3),f("宵町横丁",80,68,132,89,n,!0),f("YOIMACHI",80,124,104,22,"#ff5e83")):x===3?(b("#f7d8a8"),m("拉麺",80,4,109,152,"#321311",!0)):x===4?(b("#124184"),p(81,93,109,"#1774ad"),p(122,126,65,"#1099b6"),m("飲み物",81,9,101,135,n),p(21,83,9,"#d4f7ff",3),p(137,53,14,"#d4f7ff",3),p(123,29,5,"#defbff")):x===5?(b("#ffdbb3"),m("焼鳥",80,6,108,150,r,!0)):x===6?(b("#1c293c"),d(5,5,150,150,"#3dcede",3),f("入口",80,80,125,94,"#dffaff")):(b("#ffdfae"),m("珈琲",80,5,109,150,r,!0));o.restore()}const v=new hl(s);return v.colorSpace=ml,v.anisotropy=4,v}const t0=2*Math.PI,o0='"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif',a0='"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';function vh(){const e=document.createElement("canvas");e.width=1024,e.height=768;const t=e.getContext("2d",{alpha:!1});let a=3819;function s(){return a=Math.imul(a,1664525)+1013904223>>>0,a/4294967296}const o=(c,l,i,u,d)=>{t.fillStyle=d,t.fillRect(c,l,i,u)};function n(c,l,i,u,d,h=0){t.beginPath(),t.ellipse(c,l,i,u,h,0,t0),t.fillStyle=d,t.fill()}o(0,0,e.width,e.height,"#eecc91"),t.textAlign="center",t.textBaseline="middle";for(let c=0;c<3;c++){const l=c===1;if(ef[2*c].forEach(([i,u],d)=>{t.save(),t.translate(d*84,256*c);const h=l?"#fbeac2":c?"#f8dda6":"#edc082",f=l?"#431e16":"#1c120d";o(0,0,84,256,h);for(let g=0;g<380;g++)o(s()*84,s()*256,.33+s()*.9,2+s()*22,s()>.4?"#572b0a0a":"#ffefcc26");l&&(t.strokeStyle="#ad602e",t.lineWidth=1.6,t.strokeRect(8,10,68,236),t.strokeRect(11,13,62,230));const m=[...i],p=Math.min(67,158/m.length);for(const[g,y]of m.entries())t.save(),t.translate(42+s()*1.8-1,102+p*(g-.5*(m.length-1))),y==="ー"&&t.rotate(Math.PI*.5),t.rotate(s()*.064-.032),t.font="800 "+Math.min(p,55)+"px "+(l?o0:a0),t.fillStyle=f,t.fillText(y,0,0,55),t.restore();t.fillStyle="#a11c10",t.font="bold 22px "+a0,t.fillText(u+"円",42,216,54),t.restore()}),t.save(),t.translate(630,c*256+128),c===0){o(-42,-128,84,256,"#e8e3cc");for(let i=0;i<19;i++)t.save(),t.rotate(-2.2+4.4*i/18),o(-.8,-33,1.6,i%3?4:8,i>14?"#ca280d":"#573521"),t.restore();t.rotate(.6),o(-1.36,-28,2.72,37,"#301c13"),n(0,0,3.8,3.8,"#23160c")}else{o(-42,-128,84,256,c===1?"#ffdfa5":"#ab2c0f"),t.font="800 53px "+o0,t.fillStyle=c===1?"#552212":"#ffe6b4";for(let i=0;i<2;i++)t.fillText((c===1?"醤油":"七味")[i],0,-35+70*i)}t.restore()}for(const c of[0,1]){t.save(),t.translate(672,352*c),t.beginPath(),t.rect(0,0,352,352),t.clip();const l=t.createRadialGradient(159,144,36,176,176,166);l.addColorStop(0,c?"#d28b36":"#81320d"),l.addColorStop(.79,c?"#d37d2e":"#9d400e"),l.addColorStop(1,c?"#7d2f09":"#360f05"),o(0,0,352,352,l);for(let u=0;u<61;u++){let d=25+300*s(),h=35+270*s(),f=s()*t0;t.beginPath(),t.moveTo(d,h);for(let p=0;p<6;p++){f+=2.05*(s()-.5);const g=18+18*s(),y=Math.cos(f)*g,S=Math.sin(f)*g,v=1.1*(s()-.5);t.bezierCurveTo(d+.34*y-S*v,h+.34*S+y*v,d+.62*y+S*v,h+.62*S-y*v,d+=y,h+=S)}const m=s();t.strokeStyle="rgba(62,23,4,"+(.09+.26*m)+")",t.lineWidth=7,t.stroke(),t.strokeStyle="rgba(255,195,82,"+(.09+.58*m)+")",t.lineWidth=4.8,t.stroke(),t.strokeStyle="rgba(255,231,141,"+(.04+.46*m)+")",t.lineWidth=1.3,t.stroke()}const i=t.createRadialGradient(176,176,100,176,176,168);i.addColorStop(0,"#50200823"),i.addColorStop(1,c?"#9d5b29cc":"#421100df"),o(0,0,352,352,i);for(let u=0;u<465;u++){const d=.49+6*Math.pow(s(),4),h=s()*352,f=s()*352;n(h,f,d*1.1,d,"#44160144"),n(h,f-.8,d*.98,d*.9,"#ffa4206a"),n(h+.2*d,f-.55*d,.6*d,Math.min(.91,.28*d),"#ffe19595",s()*.78)}t.restore()}o(672,704,352,64,"#ffe9cb");for(let c=0;c<6;c++)t.save(),t.translate(672+c*352/6,706),t.strokeStyle=(c+1)%3?"#b8220d":"#146041",t.lineWidth=6.4,t.beginPath(),t.moveTo(6,54),t.lineTo(6,8),t.lineTo(52,8),t.lineTo(52,51),t.lineTo(21,51),t.lineTo(21,23),t.lineTo(36,23),t.lineTo(36,39),t.stroke(),t.restore();const r=new hl(e);return r.colorSpace=ml,r.anisotropy=4,r}const xh=`
 if (kind>=52.&&kind<=64.) {
    vec2 uv=faceUV.xy;
    vec2 uvSize=fwidth(uv);
    float nearDetail=1.-smoothstep(.004,.045,w);
    vec3 bounced=source+vec3(.183,.159,.131)*(.47+.53*daylight);
    vec3 ray=reflect(-viewRay,n);
    float stripe=1.-smoothstep(.009,.065+min(w,.14),abs(ray.y-.77));
    float high=pow(max(.0001,dot(n,halfRay)),38.);
    float edgeLight=pow(abs(dot(normalize(ray.xz+vec2(.0001)),vec2(.868,.4966))),32.);
    float glint=pow(max(.0,dot(ray,vec3(.458,.827,.326))),115.);
    if(kind==57.||kind==63.){
        float k=floor(key+.5);
        vec2 unit=clamp(uv,vec2(0.),vec2(1.));
        vec2 a=vec2(84.*mod(k,8.)+4.5,256.*floor(k/8.)+6.5)+vec2(75.,243.)*vec2(unit.x,1.-unit.y);
        if(k==7.)a.y=128.+(0.5-unit.y)*75.;
        vec3 printColour=texture2D(pantryMap,vec2(a.x,768.-a.y)/vec2(1024.,768.)).rgb;
        float inlet=smoothstep(.0,.053,min(unit.x,1.-unit.x));
        outgoingLight=printColour*(outgoingLight*(.72+.28*inlet)+.046*ignition);
        if(kind==63.)outgoingLight+=bounced*(.15*stripe+.12*high+glint);
    }else if(kind==58.){
        // Woven steel. Fade the holes before individual wires alias.
        vec2 p=uv*181.;
        vec2 q=abs(fract(p)-.5);
        vec2 aa=clamp(uvSize*87.,vec2(.01),vec2(.48));
        vec2 line=1.-smoothstep(.078-aa,.117+aa,q);
        line=mix(line,vec2(.185),smoothstep(.18,.48,aa));
        float wire=1.-(1.-line.x)*(1.-line.y);
        vec3 shadow=vec3(.047,.031,.023)*(.62+.38*ignition);
        outgoingLight=mix(shadow,outgoingLight*.63+bounced*(.15+.61*edgeLight+stripe*.18+.2*high),wire);
    }else if(kind==62.){
        vec2 p=uv*vec2(67.,95.);
        p.x+=.48*mod(floor(p.y),2.);
        vec2 grain=fract(p)-.5;
        float spot=1.-smoothstep(.31,.5,length(grain));
        float cut=1.-smoothstep(.018,.19,abs(grain.x+.25*grain.y));
        outgoingLight*=.36+.56*spot+.39*micro.g-.29*cut;
        outgoingLight+=bounced*(.019+.087*rim+.25*edgeLight+.35*stripe+.51*high);
    }else if(kind==56.||kind==61.||kind==64.){
        vec2 d=2.*(uv-.5);
        float dist=length(d);
        float rimEdge=smoothstep(.82,1.,dist);
        vec3 sauce=texture2D(pantryMap,vec2((685.+326.*uv.x)/1024.,1.-(13.+326.*uv.y+352.*step(.5,key))/768.)).rgb;
        if(kind==56.)outgoingLight*=sauce*1.41;
        if(kind==61.)outgoingLight=mix(outgoingLight,outgoingLight*sauce, .33);
        vec3 jitter=texture2D(patina,uv*.39).rgb-.5;
        float sparkling=pow(clamp(.46+1.41*jitter.g+.728*jitter.r,0.,1.),7.);
        float image=abs(dot(uv,vec2(.626,.78))-.873+jitter.g*.043);
        outgoingLight*=1.-rimEdge*.65;
        outgoingLight+=bounced*(.065*rim+.062*high+.17*rimEdge*smoothstep(.88,.96,dist)+
           (kind==64.?.12:.29)*sparkling*nearDetail+(.079+.42*rim*rim)*(1.-smoothstep(.008,.066,image)));
    }else if(kind==54.){
        vec3 ridge=texture2D(patina,uv*.41).rgb-.5;
        float spec=pow(clamp(.28+ridge.g*1.71+ridge.r*.69+.42*edgeLight,0.,1.),5.);
        outgoingLight=outgoingLight*(.71+ridge.r+.91*ridge.g)+bounced*(.009+.16*high+.49*spec*nearDetail+.49*glint);
    }else if(kind==55.||kind==59.||kind==53.){
        vec3 detail=texture2D(patina,(houseP.xy+houseP.zz*vec2(-.37,.91))*.94).rgb-.5;
        float sugar=smoothstep(.11,.41,detail.b+detail.r*.78);
        outgoingLight*=1.09+.36*detail.r+.28*detail.b;
        if(kind==59.)outgoingLight*=1.-.84*sugar;
        outgoingLight+=bounced*(.69*high+.17*rim*rim+.64*glint+.30*stripe+.069*sugar);
        if(kind==53.)outgoingLight+=bounced*(.15*edgeLight+1.94*glint+.54*stripe*stripe);
    }else{
        if(kind==60.){
           float u=uv.x*4.;
           vec2 st=vec2((672.+352.*fract(u))/1024.,(.5+62.*clamp(uv.y,0.,1.))/768.);
           vec3 frets=textureGrad(pantryMap,st,dFdx(uv)*vec2(1.375,.081),dFdy(uv)*vec2(1.375,.081)).rgb;
           outgoingLight*=mix(vec3(.86,.61,.41),frets,1.-smoothstep(.023,.098,uvSize.x));
        }
        outgoingLight*=.96+.16*micro.b;
        outgoingLight+=bounced*(.009+.21*rim*rim+.51*high+.22*edgeLight+.49*glint+.24*stripe);
    }
 }
`;function bh(e,t){let a;const s=new gl(1,1,1),o=new uo;o.setIndex(s.index),o.setAttribute("position",s.getAttribute("position"));const n=704,r=new Ct(new Float32Array(3*n),3),c=new Ct(new Float32Array(3*n),3);o.setAttribute("outlet",r),o.setAttribute("sizeSeed",c),o.instanceCount=0;const l=new je({uniforms:t,depthWrite:!1,depthTest:!1,side:_f,transparent:!0,vertexShader:`
    attribute vec3 outlet, sizeSeed;
    varying vec3 localP,origin,scaleSeed;
    void main(){
      scaleSeed=sizeSeed;
      localP=position+vec3(0.,.5,0.);
      origin=outlet;
      vec3 world=outlet+localP*sizeSeed.xyx;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,fragmentShader:`
    uniform sampler2D noiseMap,zbuf;
    uniform mat4 clipToGround;
    uniform float time,windSpeed,litRooms,day,inspect;
    uniform vec2 breeze,res;
    varying vec3 localP,origin,scaleSeed;
    void main(){
      vec3 box=scaleSeed.xyx;
      vec3 x=origin+localP*box;
      vec3 ray=x-cameraPosition;
      float farFade=1.-smoothstep(15.,26.,length(ray));
      if(inspect>.5||farFade<=.0)discard;
      vec2 uv=gl_FragCoord.xy/res;
      vec4 Q=clipToGround*vec4(vec3(uv,texture2D(zbuf,uv).r)*2.-1.,1.);
      vec3 dist=Q.xyz/Q.w-x;
      // Integrate backwards from the exit face. The near plane often
      // cuts through a small plume when looking down over the counter.
      // An entry-face mesh would leave a triangular hole at that cut.
      vec3 d=normalize(ray);
      vec3 dir=d/box;
      vec3 inv=sign(dir)/max(abs(dir),vec3(1.e-7));
      vec3 t=(localP-vec3(0.,.5,0.))*inv+.5/max(abs(dir),vec3(1.e-7));
      float back=max(0.,-dot(dist,d));
      float front=min(length(ray),min(t.x,min(t.y,t.z)));
      float endT=front-back;
      if(endT<=0.)discard;
      vec3 entry=localP-dir*front;
      float ds=endT/10.;
      float phase=scaleSeed.z;
      float birth=time*(.73+.15*sin(phase))+phase;
      vec2 wind=breeze*min(.158,.018*windSpeed);
      float mass=0.;
      for(int i=0;i<10;i++){
        vec3 s=entry+dir*((float(i)+.5)*ds);
        float h=s.y;
        vec2 st=s.xz-wind*h*h;
        vec2 flow=vec2(4.3*st.x+3.1*st.y+phase*6.,8.34*h-5.7*birth);
        vec3 fold=textureLod(noiseMap,flow/256.,0.).rgb-.5;
        st-=(vec2(.107*sin(8.7*h-birth*3.23),.064*sin(12.3*h-birth*4.74))+fold.rg*.343)*(.15+h);
        float width=.049+.12*h;
        float density=exp(-dot(st,st)/(width*width));
        float wisp=textureLod(noiseMap,(1.98*flow+fold.rg*2.7+vec2(st.y*13.,.6*birth))/256.,0.).r;
        mass+=density*(.36+1.35*wisp+.91*fold.b)
          *smoothstep(.0,.117,h)*(1.-smoothstep(.22,1.,h));
      }
      float alpha=(1.-exp(-mass*ds*1.34/box.x))*farFade;
      vec3 hue=mix(vec3(.76,.508,.29)*litRooms,vec3(.764,.765,.813),day);
      gl_FragColor=vec4(hue,alpha);
    }`}),i=new ne;return function(d){let h=0;for(const f of d.values())for(const[m,p,g,y,S]of f.userData.steam??[]){if(h>=n)break;i.set(m,p,g).applyMatrix4(f.matrixWorld),r.setXYZ(h,i.x,i.y,i.z),c.setXYZ(h,y*2.8,S,19.72*m+3.71*g+f.userData.h.id),h++}!a&&h&&(a=new De(o,l),a.layers.set(1),a.frustumCulled=!1,a.renderOrder=5,a.raycast=()=>{},e.add(a)),a&&(a.visible=h>0,!h&&o.instanceCount&&(o.dispose(),l.dispose())),h&&(r.needsUpdate=c.needsUpdate=!0),o.instanceCount=h}}function yh(e){const t=[],a=[],s=[],o=r=>{const c=Math.ceil(r/.37),l=[0,.024,.067];for(let i=0;i<=c;i++)l.push(.116+(r-.232)*i/c);return l.push(r-.067,r-.024,r),l};for(const[r,c,l,i,u=0]of e){const d=Math.hypot(...c.map((v,M)=>v-r[M])),h=Math.hypot(...l.map((v,M)=>v-r[M])),f=u?Array.from({length:u*4+1},(v,M)=>d*(Math.floor(M/4)+[0,.14,.32,.64][M%4])/u):o(d),m=o(h),p=f.length,g=t.length/3;for(let v=0;v<m.length;v++)for(let M=0;M<p;M++){const x=t.length/3,z=f[M],k=m[v],D=Math.min(z,d-z,k,h-k),P=Math.max(0,1-D/.116),L=.4+.2*Math.sin(z*5+.68*k)+.27*Math.cos(k*4.4-1.42*z)+.13*Math.sin((z-k)*10.71),F=u>0,b=F?(k/h)**2*(.49+.26*L):0,w=.54+.23*Math.sin(z*13+k*3)+.18*Math.sin(24*z-7*k),C=(.985-.17*L-(.59-.19*w)*P*P)*i*(1-b),A=F?[.012,.049,.015,0][M%4]:0,T=.231*C+A*(1-.65*k/h),E=F?k*(.78+.32*w):k,_=(q,$)=>q+(c[$]-q)*z/d+(l[$]-q)*E/h;t.push(_(r[0],0),_(r[1],1)+T-.012*P,_(r[2],2)),a.push(T),v&&M&&s.push(x-p-1,x-p,x,x-p-1,x,x-1)}const y=[];for(let v=0;v<p;v++)y.push(g+v);for(let v=1;v<m.length;v++)y.push(g+v*p+p-1);for(let v=p-2;v>=0;v--)y.push(g+(m.length-1)*p+v);for(let v=m.length-2;v>0;v--)y.push(g+v*p);const S=t.length/3;for(const[v,M]of y.entries()){t.push(t[M*3],t[M*3+1]-a[M]-.03,t[M*3+2]),a.push(0);const x=(v+1)%y.length;s.push(M,S+v,S+x,M,S+x,y[x])}}const n=new it;return n.setAttribute("position",new Le(t,3)),n.setAttribute("winterLift",new Le(a,1)),n.setIndex(s),n.computeVertexNormals(),n.computeBoundingSphere(),n}function wh(e){const t=new ea({color:15331835,roughness:.93});return t.onBeforeCompile=a=>{a.uniforms.snow=e.snow,a.uniforms.patina=e.noiseMap,a.vertexShader=`attribute float winterLift; uniform float snow; varying vec3 sheetP;
`+a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
        transformed.y-=winterLift*(1.-smoothstep(.085,1.,snow));
        sheetP=transformed;`),a.fragmentShader=`varying vec3 sheetP; uniform sampler2D patina;
`+a.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        vec2 face=sheetP.xz+sheetP.y*vec2(.51,-.85);
        float salt=texture2D(patina,face*.153).g-.5;
        float lump=texture2D(patina,face*.014).r-.5;
        diffuseColor.rgb*=1.+.13*salt+.15*lump;`).replace("#include <opaque_fragment>",`// Soft shoulder for snow lit by both sun and sky.
        vec3 peak=max(outgoingLight-.54,vec3(0.));
        outgoingLight=min(outgoingLight,vec3(.54))+.46*peak/(.46+peak);
        #include <opaque_fragment>`)},t}function kh(e,t){const a=new Ct(new Float32Array(256),4),s=new uo;s.setAttribute("position",new Le([0,-1,0,1,-1,0,0,1,0,1,1,0],3)),s.setIndex([0,1,2,1,3,2]),s.setAttribute("origin",a);const o=new De(s,new je({uniforms:t,transparent:!0,blending:Nf,side:We,forceSinglePass:!0,depthWrite:!1,vertexShader:`
      attribute vec4 origin;
      uniform float time,day,cloud,litRooms,lanterns;
      varying vec3 local;
      varying vec2 world;
      void main(){
        float azimuth=.63*time-origin.w;
        vec3 axis=vec3(cos(azimuth),0.,sin(azimuth));
        vec3 eye=normalize(cameraPosition-origin.xyz);
        vec3 width=normalize(cross(axis,eye)+vec3(0.,.0001,0.));
        float run=position.x;
        vec3 p=origin.xyz+axis*(.32+run*18.)+width*(.43+run*1.6)*position.y;
        float dusk=1.-smoothstep(.06,.73,day);
        float forwardLight=pow(max(0.,dot(eye,axis)),12.);
        local=vec3(run,position.y,dusk*litRooms*lanterns*(.14+.15*cloud+.22*forwardLight));
        world=p.xz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:`
      varying vec3 local;
      varying vec2 world;
      void main(){
        float core=exp(-5.*local.y*local.y);
        float edge=1.-smoothstep(30.,32.,max(abs(world.x),abs(world.y)));
        float air=local.z*core*edge*pow(max(0.,1.-local.x),2.)*smoothstep(.0,.049,local.x);
        gl_FragColor=vec4(1.,.79,.49,air);
        #include <colorspace_fragment>
      }`}));return o.raycast=()=>{},o.layers.set(1),o.renderOrder=4,o.frustumCulled=!1,o.visible=!1,e.add(o),n=>{let r=0;for(const{h:c,y:l}of n)c.style===3&&a.setXYZW(r++,c.x,l+V0(c).walls+1.4,c.z,c.angle*Math.PI/180);s.instanceCount=r,o.visible=r>0,r&&(a.needsUpdate=!0)}}const zh=`
varying vec4 faceUV;
varying vec3 houseP;
varying vec4 toLampA,toLampB;
uniform sampler2D patina, footing, roomPools, groundWays;
uniform float graniteNearby;
uniform vec3 heavens, keySun;
uniform float beam,daylight, overcast, seaLine,litRooms,rootShade,lanterns;
uniform float ageing,wetWeather;
// Inverse square away from the core. Cut off above the porch fascia and
// use the actual surface normal, including the underside of the eaves.
vec3 lanternFalloff(vec4 l,vec3 n,vec3 tint){
 if(l.w<.01)return vec3(0.);
 float d2=dot(l.xyz,l.xyz);
 float extent=l.w*7.7;
 float radius=clamp(1.-pow(d2/(extent*extent),2.),0.,1.);
 float cosine=clamp(dot(n,l.xyz)*inversesqrt(d2+.008),0.,1.);
 float shade=smoothstep(-.64,-.42,l.y)*smoothstep(-.06,.08,cosine);
 float diffuse=(.05+.95*cosine)*shade*radius*radius;
 return tint*diffuse*(l.w*1.83)/(d2+.122);
}
float mhash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1021,.0983));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
// p.x follows the member, metres. Bend the early and late wood around
// a branch rather than printing dark circles across the grain.
float board(vec2 p,float seed,out float silver,out vec3 fibre){
  vec2 shift=vec2(11.9,22.64)*seed;
  vec2 cell=vec2(p.x*.51+seed,p.y*6.9);
  vec2 idx=floor(cell);
  float drift=mhash(idx+seed);
  vec2 offset=fract(cell)-vec2(.21+.58*drift,.32+.33*mhash(idx.yx+seed*3.1));
  float r2=dot(offset*vec2(12.,5.8),offset*vec2(12.,5.8));
  float knot=exp(-r2)*smoothstep(.15,.63,drift);
  float t=p.y+seed+(.023*offset.y-.003)*knot+.004*sin(3.1*p.x+15.*p.y+12.*seed);
  vec2 uv=vec2(p.x,t);
  vec3 sap=texture2D(patina,(uv*vec2(2.6,43.)+shift)/256.).rgb-.5;
  fibre=texture2D(patina,(uv*vec2(4.9,212.)+shift)/256.).rgb-.5;
  float sector=t*87.+.39*sap.g+.175*sin(4.*p.x+58.*t+seed*12.);
  float aa=1.-smoothstep(.19,.69,fwidth(t)*87.);
  float growth=.063*cos(sector*6.283)+.037*sin(15.*sector);
  float cut=smoothstep(.22,.45,fibre.r)*smoothstep(.1,.36,sap.r);
  silver=clamp(.17+.37*seed+.81*sap.r+.54*fibre.b+.09*knot,0.,1.);
  return (.973+.32*sap.b+.167*fibre.g+growth*aa-.61*knot-.67*cut*ageing);
}
vec3 glassView(vec3 n,vec2 uv,float seed,bool paper,vec3 incident,vec3 spill) {
 vec3 eye=normalize(cameraPosition-houseP);
 vec3 ray=reflect(-eye,n);
 vec3 horiz=normalize(vec3(n.z,0.,-n.x)+vec3(.00001));
 vec2 par=vec2(dot(ray,horiz),ray.y)/max(.08,abs(dot(eye,n)));
 vec2 wall=uv+par*.32;
 float sill=smoothstep(.0,.018,min(uv.x,1.-uv.x))*smoothstep(.0,.016,min(uv.y,1.-uv.y));
 float farWall=smoothstep(.0,.03,min(wall.x,1.-wall.x))*smoothstep(.0,.03,min(wall.y,1.-wall.y));
 float sky=smoothstep(-.05,.42,ray.y);
 vec3 reflected=mix(vec3(.067,.097,.084)*(.2+.8*daylight),heavens*.76+.17*daylight,sky);
 reflected+=vec3(.74,.59,.32)*pow(max(0.,dot(ray,keySun)),110.)*daylight*beam*(1.-overcast);
 float room=(.18+.82*smoothstep(.234,.363,seed))*litRooms;
 float blind=smoothstep(.49,.54,seed);
 float drape=(.67+.33*cos(uv.x*61.))*(1.-smoothstep(.06,.091,abs(uv.x-.148)));
 float warm=1.-smoothstep(.05,.81,daylight);
 float top=1.-smoothstep(.45,1.,uv.y);
 float bulb=smoothstep(.001,.111,.16-length((wall-vec2(.35+.41*seed,.74))*vec2(.66,1.3)))*step(.71,seed);
 float floorLit=1.-smoothstep(.09,.27,wall.y);
 float inner=(.44+.56*farWall)*(.54+.46*top+.67*bulb+.33*floorLit+blind*drape);
 vec3 interior=mix(vec3(.033,.039,.037),vec3(.093,.066,.046),seed)*inner;
 vec3 light=vec3(1.,.452,.142)*room*warm;
 if(paper){
   // Exterior illumination and transmission from the room are separate.
   // The position and size of the soft source vary between rooms.
   vec2 paperP=vec2(dot(houseP,horiz),houseP.y);
   vec3 fibre=texture2D(patina,paperP*.52).rgb-.5;
   vec2 fleck=texture2D(patina,paperP*.056).rg-.5;
   float grain=.985+dot(fibre,vec3(.105,.066,.082))+.052*fleck.y;
   float cover=.37+.57*(1.-smoothstep(.13,1.13,uv.y));
   cover*=.83+.17*smoothstep(.0,.13,min(uv.x,1.-uv.x));
   vec3 bounce=vec3(.035,.026,.014)*daylight*(1.-uv.y);
   vec3 reflectedPaper=(cover*incident*vec3(.79,.71,.548)+bounce)*(.80+.19*seed);
   vec2 source=vec2(.22+.58*fract(7.43*seed),.38+.36*fract(2.62*seed));
   vec2 shift=(uv-source)*vec2(.95,1.11);
   float glow=1./(1.+(5.+10.*seed)*dot(shift,shift));
   // Broad shadows of furniture just behind the screen, softened in the
   // paper. Never move a screen-space light with the eye.
   float floorShadow=.59+.41*smoothstep(.04,.44,uv.y+.088*sin(6.7*uv.x+18.*seed));
   float slit=1.-.24*(1.-smoothstep(.03,.22,abs(uv.x-.91*seed)));
   vec3 amber=mix(vec3(1.,.345,.088),vec3(1.,.627,.264),fract(seed*4.156));
   vec3 through=litRooms*warm*amber*(.023+.94*smoothstep(.18,.48,seed))
            *(.20+1.12*glow+.12*seed)*floorShadow*slit;
   return grain*(.74+.26*sill)*(reflectedPaper+through+spill*.34);
 }
 float fres=.052+.68*pow(1.-clamp(dot(n,eye),0.,1.),4.);
 float eave=1.-smoothstep(.55,1.07,uv.y);
 float amount=clamp(fres+(.11+.105*seed)*eave,0.,1.);
 return (.51+.49*sill)*(mix(interior*(.04+daylight)+light*inner,reflected,amount)+spill*.042);
}
`,Mh=`
#include <color_fragment>
float kind=floor(faceUV.z+.5), key=faceUV.w;
vec2 p=faceUV.xy;
vec3 pat=texture2D(patina,(houseP.xy+houseP.zz*vec2(.65,-.76))*.078).rgb-.5;
vec3 darkPat=texture2D(patina,(houseP.xz+houseP.yy*vec2(.89,-1.147))*.011).rgb-.5;
float w=length(fwidth(houseP));
float value=.955+.079*((kind==21.||kind==24.||key>1.)?.5:key)+dot(pat,vec3(.113,.084,.093))+.122*darkPat.y;
float groove=0.;
float shine=1.;
// The same stone is seen on a vertical shaft, on the top of a sill
// and on a curved roof. Two oblique cuts avoid dragging a pavement
// field up the wall. Neither cut depends on the viewer.
if(kind==43. || kind==44.){
 vec2 a=houseP.xz+houseP.y*vec2(.704,-.711);
 vec2 b=houseP.zy+houseP.x*vec2(-.523,.852);
 vec3 grain=texture2D(patina,a*.972).rgb-.5;
 vec3 inclusions=texture2D(patina,b*2.613).rgb-.5;
 float pits=smoothstep(.204,.451,grain.z+pat.y*.174+inclusions.g*.43);
 float dust=grain.x*.48+grain.y*.34+inclusions.r*.55+inclusions.z*.52;
 if(kind==43.){
    float chips=smoothstep(.216,.407,grain.b*.6+inclusions.b+.28*pat.r);
    float cover=smoothstep(.12,.38,.7*darkPat.y+.36*pat.r+.2*grain.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.157,.176,.079),.64*cover*ageing);
    value*=max(.136,.99+.33*pat.r+.25*darkPat.z+dust-.4*pits+.37*chips);
    shine=.25+1.33*wetWeather;
 }else{
    // Unglazed clay, slight marks left by a hand at the wheel.
    float lathe=sin(houseP.y*1723.+pat.y*1.12)*(1.-smoothstep(.0008,.0032,w));
    value*=max(.12,.96+.29*pat.z+.36*darkPat.y+.53*dust-.27*pits+.089*lathe);
    shine=.41+1.07*wetWeather;
 }
}else if(kind==45.||kind==46.){
 // Fresh petals and pinnae. A little light transmits through the
 // thin surface. The flaring petal is darkest near the throat.
 if(kind==45. && diffuseColor.b>diffuseColor.g*.85){
    float throat=1.-smoothstep(.0,.79,p.y);
    float edge=smoothstep(.526,1.,p.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.535,.027,.134),throat*.67);
    diffuseColor.rgb+=edge*vec3(.073,.092,.093);
 }
 vec3 freckles=texture2D(patina,houseP.xz*1.972+houseP.y).rgb-.5;
 value*=1.+.294*pat.g+.17*freckles.r+.113*freckles.b;
 shine=.31+wetWeather*.62;
}else if(kind==1.||kind==14.||kind==19.||kind==30.||kind==40.){
  if(kind==14.){
    float b=p.x*6.9;
    value*=.882+.212*mhash(vec2(floor(b),key));
    value*=1.-.41*(1.-smoothstep(.018,.056+fwidth(b),min(fract(b),1.-fract(b))))*(1.-smoothstep(.13,.74,fwidth(b)));
    p=p.yx;
  }
  float silver;
  vec3 fibres;
  value*=board(p,key,silver,fibres);
  float facing=inverseTransformDirection(normalize(vNormal),viewMatrix).y;
  float air=clamp(.32+.45*max(facing,0.)+.47*darkPat.y+.22*pat.r,.17,1.);
  float exposure=ageing*air;
  float damp=1.-smoothstep(-.072,.53,houseP.y-seaLine+.119*darkPat.r+.07*pat.r);
  float fade=clamp((silver*1.14+.15)*exposure*(1.-damp),0.,.86);
  float luma=dot(diffuseColor.rgb,vec3(.39,.5,.11));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.893,.765)*(.099+.74*luma),fade);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.43,.49,.38),damp*(.58+.42*ageing));
  if(kind==19.){
    // Weathered boards and piles only. Fade fissures below pixel size.
    float closeGrain=1.-smoothstep(.007,.032,w);
    float split=smoothstep(.12,.38,fibres.x+.31*darkPat.y);
    float crust=1.-smoothstep(.017,.117,abs(houseP.y-seaLine-.054+.087*pat.z+.045*darkPat.r));
    value*=max(.35,1.+ageing*closeGrain*(.77*fibres.g-.64*split+.55*(silver-.5)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.119,.052),
      ageing*crust*clamp(.65+pat.g,0.,1.));
  }
  value*=1.-wetWeather*air*.29;
  shine=1.+wetWeather*(.35+air*2.7)+damp*1.6;
  value*=.955+.131*darkPat.x;
  value*=1.-.142*(1.-smoothstep(.005,.061,min(abs(p.x),abs(p.y))));
}else if(kind==11.){
  vec2 aa=fwidth(p);
  vec2 q=vec2(p.x,p.y+.029*(mhash(vec2(floor(p.x),key))-.5));
  float salt=mhash(floor(q)+key*14.);
  float tint=mhash(floor(q)+vec2(4.7,key*11.));
  float across=1.-smoothstep(.16,1.08,aa.x);
  float along=1.-smoothstep(.065,.68,aa.y);
  float overlap=1.-smoothstep(.006,.069+aa.y*.51,1.-fract(q.y));
  float lip=(1.-smoothstep(.005,.046+aa.y*.5,fract(q.y)));
  float channel=1.-smoothstep(.005,.045+aa.x*.5,abs(fract(q.x)-.28));
  float wash=smoothstep(.32,.68,fract(q.x))*(1.-smoothstep(.68,.95,fract(q.x)));
  value*=(.961+.068*key+across*along*.31*(salt-.5))*
    (1.-.086*wash-.43*channel*across+along*(.27*lip-.68*overlap));
  diffuseColor.rgb*=mix(vec3(1.13,1.026,.958),vec3(.858,.984,1.125),mix(.5,tint,across*along));
  float rough=clamp((.69*pat.r+.51*darkPat.r+.27*tint+.48*salt)*ageing,0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.108,.095),rough*rough*.62);
  value*=1.-wetWeather*(.33-.19*rough);
  shine=(2.2+1.9*salt+wetWeather*6.2)*(1.-rough*.62);
}else if(kind==3.){
  float pitch=.184;
  float b=p.x/pitch+key;
  float rip=min(fract(b),1.-fract(b));
  float aa=1.-smoothstep(.16,1.02,fwidth(b));
  float salt=mhash(vec2(floor(b),floor(p.y+.001)+key));
  float rib=1.-smoothstep(.015,.072+fwidth(b)*.36,rip);
  value*=(.85+.29*salt)*(.955+aa*(.08*cos(6.283*b)-.34*rib));
  value*=1.-.21*smoothstep(.115,.242,fract(p.y));
  diffuseColor.rgb*=mix(vec3(1.02,.92,.79),vec3(.964,1.09,1.172),salt);
  shine=2.;
}else if(kind==17.){
  float y=(houseP.y+.007*pat.r)/.205;
  vec2 q=vec2(p.y/.405+.49*mod(floor(y),2.),y);
  vec2 aa=fwidth(q);
  vec2 gap=1.-smoothstep(vec2(.003),vec2(.019)+aa*.33,min(fract(q),1.-fract(q)));
  float joint=max(gap.x,gap.y)*(1.-smoothstep(.24,1.08,min(aa.x,aa.y)));
  float salt=mhash(floor(q)+.37);
  value*=(.86+.25*salt+.128*pat.b+.21*darkPat.y)*(1.-.39*joint);
  float veil=(1.-smoothstep(-.06,.43,houseP.y-seaLine+.12*pat.g))*(.53+.27*pat.r);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.43,.58,.34),veil);
  shine=.48+.31*veil;
}else if(kind==2.||kind==8.||kind==10.){
  vec2 cell=kind==2.?vec2(.475,.227):kind==8.?vec2(.223,.096):vec2(1.687,.831);
  vec2 q=p/cell;
  q.x+=kind==10.?0.:.5*mod(floor(q.y),2.);
  vec2 aa=fwidth(q);
  vec2 seam=min(fract(q),1.-fract(q));
  vec2 gap=1.-smoothstep(vec2(.003),vec2(.014)+aa*.34,seam);
  gap*=1.-smoothstep(vec2(.164),vec2(.631),aa);
  float variation=mhash(floor(q)+key*119.);
  groove=max(gap.x,gap.y);
  if(kind==10.){
    value*=.966+.068*variation+.055*pat.r;
    value*=1.-groove*.138;
  }else{
    value*=.812+.33*variation+.169*pat.r;
    value*=1.-groove*.35;
  }
}else if(kind==20.){
  // Normalised slab UVs for the weathered rim, world metres for inclusions.
  vec2 edge=min(p,1.-p);
  float lip=min(edge.x,edge.y);
  vec3 grit=texture2D(patina,houseP.xz*.61+key).rgb-.5;
  float pits=smoothstep(.15,.43,grit.x+.32*pat.r);
  float soil=1.-smoothstep(.0,.078+fwidth(lip),lip+.028*pat.g+.036*grit.y);
  value*=max(.34,1.+.44*pat.r+.41*grit.z+.32*darkPat.y-.27*pits-.18*soil);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.113,.048),
    ageing*soil*smoothstep(-.26,.23,darkPat.g+.41*grit.y));
  shine=.47+wetWeather*1.35;
}else if(kind==0.){
  value*=.974+.098*darkPat.r+.135*darkPat.g-.06*pat.g;
}else if(kind==4.){
  value*=.91+.2*key;
  shine=1.44;
}else if(kind==7.){
  shine=6.5;
  if(toLampA.w>1.){
    vec3 grain=texture2D(patina,vec2(houseP.x+.35*houseP.y,houseP.z+.7*houseP.y)*.48).rgb;
    float salt=smoothstep(.64,.93,grain.r+.2*pat.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.19,.16),.23*salt);
    value*=.73+.54*grain.g+.43*darkPat.b;
    shine*=.74+.66*grain.b;
  }
}
else if(kind==18.){
  float band=1.-smoothstep(.005,.02,abs(p.y+.022));
  float yarn=sin(houseP.y*628.)*(1.-smoothstep(.001,.005,w));
  if(diffuseColor.r>.61){
    // Indigo print: a round window, the sun and a pair of small waves.
    vec2 uv=vec2(p.x,p.y+.634);
    float frame=abs(length(uv)-.209)-.012;
    float sun=length(uv-vec2(.036,.077))-.048;
    float waves=abs(abs(uv.y+.062-.016*cos(uv.x*27.))-.026)-.011;
    float d=min(frame,min(sun,max(waves,length(uv)-.169)));
    float ink=1.-smoothstep(-.003,w*.42+.002,d+.003*pat.b);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023,.036,.069)*(.96+.22*pat.r),ink);
  }
  value*=.951+.106*pat.b+.076*yarn-.187*band;
  shine=.042;
}
value*=.74+.26*smoothstep(-.1,.42,houseP.y-seaLine);
if(rootShade>0.){
 float gap=houseP.y-seaLine-texture2D(footing,houseP.xz*(2.5/161.)+.5).r;
 float toe=1.-smoothstep(.012,.173,gap+.028*pat.g);
 float diffuse=1.-smoothstep(.07,.55,gap);
 value*=1.-rootShade*(.54*toe+.18*diffuse);
}
diffuseColor.rgb*=value;
if(snow>0.&&kind!=5.&&kind!=6.&&kind!=9.){
 vec3 n=inverseTransformDirection(normalize(vNormal),viewMatrix);
 vec2 snowSample=texture2D(patina,houseP.xz*.014).rg;
 float cap=driftCover(houseP,n.y,pat.b+.5,snowSample.x,seaLine);
 diffuseColor.rgb=mix(diffuseColor.rgb,firn(.5+pat.r,snowSample.y)*(.97-.14*groove),cap);
 shine=mix(shine,.39,cap);
}
`,Sh=`
 if(kind>=32.&&kind<=34.&&pavingPass>.5)discard;
 float ignition=litRooms*(.035+.965*(1.-smoothstep(.015,.87,daylight)));
 vec3 pool=localFlux*localFlux*6.5025*ignition;
 // Convert the distance from each edge to screen pixels. Tiny bevels
 // die out once the entire face projects to fewer than four pixels.
 vec2 interval=fwidth(boxFace);
 vec2 pixels=min(abs(boxFace),abs(1.-boxFace))/max(vec2(.0001),interval);
 float cornerWidth=1.-smoothstep(.007,.028,w);
 float lip=(1.-smoothstep(.01,.65+1.01*cornerWidth,min(pixels.x,pixels.y)))*(1.-smoothstep(.143,.42,max(interval.x,interval.y)));
 vec3 micro=texture2D(patina,.447*(houseP.xy+houseP.zz*vec2(-.68,.74))).rgb-.5;
 if(kind==21.||kind==24.){
    vec2 cell=vec2(mod(floor(key+.5),8.),floor((key+.5)/8.));
    vec2 uv=cell+(vec2(16.5)+clamp(faceUV.xy,0.,1.)*159.)/192.;
    vec3 graphic=texture2D(lettersMap,uv/vec2(8.,10.)).rgb;
    float edge=clamp(min(min(faceUV.x,faceUV.y),1.-max(faceUV.x,faceUV.y))*22.,0.,1.);
    vec3 lit=outgoingLight+diffuseColor.rgb*pool;
    outgoingLight=graphic*(kind==21.?(.21*lit+diffuseColor.rgb*(1.11+.615*edge)*ignition*lanterns+lit*daylight):lit+.06*ignition);
    if(key>=64.) {
      vec3 viewInk=normalize(cameraPosition-houseP);
      float incidence=clamp(dot(viewInk,n),0.,1.);
      float reflection=1.-incidence;
      float sharp=1.-smoothstep(.043,.16,w);
      vec3 R=reflect(-viewInk,n);
      vec3 spec=vec3(.29,.38,.43)*(.18+.82*daylight)+pool/(vec3(1.)+pool);
      if(key<70.) {
        // Coloured stock under the sleeve with a pale crease at the lip.
        vec2 st=fract(2.*faceUV.xy);
        float rubbed=(1.-smoothstep(.046,.089+max(interval.x,interval.y)*.01,min(min(st.x,st.y),1.-max(st.x,st.y))))*sharp;
        float folds=smoothstep(.011,.29,pat.g+.64*micro.r+.316*micro.b);
        vec3 paperStock=graphic*(lit+.061*ignition)*(1.+pat.b*.31+.31*micro.r);
        float curl=pow(clamp(R.y+.08*pat.r,0.,1.),19.);
        outgoingLight=paperStock+spec*sharp*(.016+.102*reflection+.16*curl)+
          (vec3(.395,.215,.134)*folds+.027)*rubbed*(.34+.66*ignition);
      }else if(key<75.){
        // The shelf light runs the full width of this recessed cabinet.
        float band=pow(clamp(dot(R,normalize(vec3(.58,.13,.78))),.0,1.),45.);
        float up=pow(clamp(abs(R.y-.09),.0,1.),4.);
        vec3 lamp=vec3(.91,.97,1.)*ignition*lanterns;
        outgoingLight=graphic*(.52*lit+lamp*(.36+.56*incidence))+
          lamp*(.061*reflection+.27*band*sharp+.04*up);
      }else if(key<76.){
        outgoingLight=graphic*(lit+.37*ignition*lanterns);
      }
    }
    if(key>=48. && key<56.){
      // A folded edge catches grazing light. Resolve stitches only when
      // the lens is close enough to distinguish them.
      vec2 thread=vec2(4.,1.)*faceUV.xy;
      float st=thread.x;
      float hem=1.-smoothstep(.006,.026+fwidth(thread.y),abs(thread.y-.039));
      float fold=smoothstep(.22,.96,1.-thread.y);
      float side=smoothstep(.419,.498,abs(fract(st)-.5));
      float aa=1.-smoothstep(.44,1.13,fwidth(st)*39.);
      float stitch=smoothstep(.37,.45,abs(fract(st*39.)-.5));
      float raised=dot(n,normalize(vec3(.57,.72,.44)));
      vec3 flax=texture2D(patina,thread*vec2(1.09,1.58)).rgb-.5;
      float fibre=1.+.62*flax.g+.32*flax.r+.26*micro.r;
      float darkTop=.39+.66*smoothstep(.0,.28,1.-thread.y);
      float shape=.92+.57*raised+.21*fold;
      outgoingLight*=vec3(1.29,.89,.82)*fibre*darkTop*shape*(1.-.33*side-.26*hem);
      outgoingLight+=vec3(.113,.06,.025)*hem*mix(.17,stitch,aa);
      outgoingLight+=vec3(.008,.002,.001)*fold;
    }
 }else if(kind==39.){
    vec2 d=faceUV.xy*2.-1.;
    float r=length(d);
    float px=clamp(fwidth(r),.014,.23);
    float fill=1.-smoothstep(.751-px,.751+px,r);
    vec3 plate=(vec3(.195,.227,.256)+.245*pool)*(.34+.68*ignition);
    vec3 rim=mix(vec3(.021),plate,smoothstep(.907-px,.907+px,r));
    float spec=1.-smoothstep(.0,.54,length((d-vec2(-.106,.379))*vec2(.9,2.4)));
    float lamp=ignition*lanterns;
    vec3 keyCap=diffuseColor.rgb*(.248+lamp*(.57+2.6*(1.-r)));
    keyCap+=vec3(.234,.313,.41)*spec*(.24+lamp)+lamp*.26*(1.-smoothstep(.12,.57,r));
    outgoingLight=mix(rim,keyCap,fill);
 }else if(kind==35.){
    vec2 p=faceUV.xy*2.-1.;
    vec2 coordinate=p*(1.+dot(p,p)*.038);
    vec2 cell=vec2(mod(floor(key+.5),8.),floor((key+.5)/8.));
    vec2 uv=cell+(vec2(16.5)+(clamp(coordinate,-1.,1.)*.5+.5)*159.)/192.;
    vec3 graphic=texture2D(lettersMap,uv/vec2(8.,10.)).rgb;
    float profile=pow(abs(p.x),5.)+pow(abs(p.y),5.);
    float beamMask=1.-smoothstep(.59,.89,profile);
    float edge=max(.0,1.-profile);
    float rows=coordinate.y*88.;
    float lines=sin(rows*6.283)*(1.-smoothstep(.2,.62,fwidth(rows)));
    vec3 R=reflect(normalize(houseP-cameraPosition),n);
    float strip=1.-smoothstep(.008,.025+fwidth(R.y)*.65,abs(R.y-.37));
    float bounce=smoothstep(.32,.54,abs(p.x))*(1.-smoothstep(.68,.95,abs(p.x)));
    vec3 lamp=pool/(vec3(1.)+pool);
    vec3 bright=vec3(.39,.32,.205)+lamp;
    outgoingLight=vec3(.017,.014,.026)*(.34+.86*ignition)*(.55+.45*edge)+
      lamp*(.028+.083*(1.-beamMask))+
      beamMask*(graphic*(.08+1.79*ignition*lanterns)*(1.+.179*lines)+
      bright*(.51*strip*bounce+.007*edge));
 }else if(kind==36.){
    float angle=6.283185*faceUV.x;
    float radial=faceUV.y;
    float line=radial*173.;
    float groove=1.-smoothstep(.17,.61,fwidth(line));
    float tooth=.5+.5*sin(line*6.283);
    float side=abs(sin(angle+1.246-.43*dot(normalize(cameraPosition-houseP),vec3(.665,0.,.747))));
    float highlight=pow(side,24.)*.115+pow(side,223.)*.205;
    vec3 gleam=pool/(vec3(1.)+pool)+vec3(.135,.145,.16)*(.33+.67*daylight);
    vec3 vinyl=gleam*(.042+highlight*(.47+.529*(1.-groove+groove*tooth))+
                 .24*smoothstep(.979,.997,radial));
    outgoingLight=mix(.33*(outgoingLight+diffuseColor.rgb*pool)+.24*diffuseColor.rgb,vinyl,smoothstep(.296,.339,radial));
 }else if(kind==22.||kind==25.){
    outgoingLight+=diffuseColor.rgb*(kind==22.?2.56:1.24)*ignition*lanterns;
 }else if(kind==23.){
    vec2 uv=faceUV.xy;
    float equator=1.-abs(uv.x*2.-1.);
    float band=uv.x*18.+.026*micro.r;
    float silk=uv.y*8.;
    float rib=1.-smoothstep(.049,.118+fwidth(band)*.24,abs(fract(band)-.5));
    float seam=1.-smoothstep(.009,.051+fwidth(silk)*.28,abs(fract(silk)-.5));
    float rim=max(.0,dot(n,normalize(cameraPosition-houseP)));
    float taper=smoothstep(.0,.42,equator);
    float lamp=.18+.51*rim+.61*rim*rim+.49*equator;
    float fibre=1.+.65*micro.r+.32*micro.g+.29*pat.g;
    vec3 core=diffuseColor.rgb+vec3(.30,.147,.036)*rim*rim*equator;
    float sharp=1.-smoothstep(.29,.83,fwidth(band));
    float paper=fibre*(.91+.09*sharp-.52*rib*sharp-.29*seam*sharp);
    outgoingLight+=ignition*lanterns*core*lamp*paper*(.51+.49*taper);
    if(key>64. && uv.y>.097 && uv.y<.403 && uv.x>.157 && uv.x<.843){
      float i=floor(key-63.5);
      vec2 letter=vec2((.403-uv.y)/.306,(uv.x-.157)/.686);
      vec2 at=vec2(mod(i,8.),floor(i/8.))+(vec2(16.5)+letter*159.)/192.;
      float ink=texture2D(lettersMap,at/vec2(8.,10.)).r;
      outgoingLight*=.019+.981*smoothstep(.11,.84,ink);
    }
 }else{
    vec3 surface=diffuseColor.rgb;
    bool alloy=kind==7.;
    bool polished=alloy||kind==26.||kind==3.||kind==4.||kind==16.;
    float depth=dot(incidentMoment,incidentMoment);
    vec3 viewRay=normalize(cameraPosition-houseP);
    float rim=1.-clamp(dot(n,viewRay),0.,1.);
    float slick=wetWeather*clamp(.19+.7*n.y+.37*darkPat.g+.41*pat.b,.12,1.);
    float shoe=dot(micro,vec3(.48,.37,.24));
    float crack=clamp(1.+.42*shoe+.26*pat.g,.43,1.52);
    float fuzz=smoothstep(.03,.46,depth);
    vec3 halfRay=normalize(viewRay+incidentMoment*inversesqrt(depth+.004));
    float sheen=max(.001,dot(normalize(n+micro*(.072+.035*slick)),halfRay));
    float highlight=pow(sheen,polished?48.:29.)*fuzz;
    outgoingLight+=surface*pool;
    outgoingLight*=crack;
    vec3 source=pool/(vec3(1.)+.83*pool);
    float glint=(polished?.248:.053)+.106*slick;
    outgoingLight+=source*(highlight*glint+rim*rim*(.015+.054*slick)+lip*(.057+glint*.52));
    if(kind==26.||kind==3.||kind==4.){
      // A broken cool sky between the moving highlights of roof lights.
      float rain=wetWeather*max(n.y,0.);
      float stipple=smoothstep(.15,.55,micro.g+pat.r*.11);
      float spot=smoothstep(.44,.67,.46+darkPat.r*.68+.51*pat.g+.077*micro.r);
      float fleck=.025+.024*spot+.043*stipple*(1.-smoothstep(.05,.16,w));
      vec3 R=reflect(-viewRay,n);
      outgoingLight+=rain*fleck*vec3(.279,.514,.89)*smoothstep(.09,.82,R.y);
      outgoingLight+=rain*(.096*rim+.39*highlight*spot+.19*stipple)*source;
    }
    if(kind==26.){
      // A broken glaze of water. Joint width is defined on a full tile
      // and filtered as it goes below a pixel, also on the far roofs.
      float line=min(pixels.x,pixels.y);
      float joint=1.-smoothstep(.0,.76,line);
      float damp=smoothstep(-.148,.188,darkPat.r+pat.b*.457+micro.r*.218);
      float falloff=1.-smoothstep(.09,.28,w);
      vec3 coat=normalize(n+micro*.26+pat*.093);
      float glisten=pow(max(0.,dot(coat,halfRay)),47.)*fuzz;
      float ripple=texture2D(patina,houseP.xz*.381).g-.5;
      float bead=smoothstep(.204,.349,ripple+.242*micro.r+.094*pat.g)*damp;
      float water=wetWeather*max(n.y,.0);
      float grit=smoothstep(.04,.31,micro.r+pat.r*.23);
      float fleck=smoothstep(.28,.44,micro.b+.08*pat.r);
      outgoingLight*=vec3(1.-joint*.65*falloff)*(1.-water*(.229+.195*damp))*(.918+.16*key);
      outgoingLight*=1.-water*(.18+.081*micro.g);
      outgoingLight+=water*((.20+.8*damp)*(.055*grit+.29*fleck+.041*rim+glisten*(.67+grit*.9))+.54*bead)*(.9*source+.059*vec3(.476,.584,.77))*(1.-joint*.74);
    }
    if(kind>=32.&&kind<=34.){
      // A tiny lip of metal, polished granite or worn traffic paint
      // breaks the image on the road. No puddle grows on the fitting.
      float chipped=clamp(.63+1.6*micro.r+.676*pat.r,.14,1.37);
      float resolvedGrain=1.-smoothstep(.043,.16,w);
      vec3 cool=vec3(.183,.227,.28)*(.19+.51*daylight);
      vec3 wash=texture2D(roomPools,houseP.xz/64.+.5).gba*ignition;
      vec3 lamp=pool*.27+vec3(.079,.111,.152)*ignition+wash*.225;
      float grain=smoothstep(.04,.31,micro.r+pat.r*.23);
      float up=max(.0,n.y);
      if(kind==32.){
        outgoingLight*=mix(.72,.79+.28*chipped,resolvedGrain);
        outgoingLight+=wash*mix(.017,.051,up)*(.637+.44*chipped);
        outgoingLight+=wetWeather*(.17+.59*up)*(lamp+cool)*(.036+.06*grain+.43*highlight+.26*rim*rim);
      }else if(kind==33.){
        float missing=smoothstep(.25,.36,micro.g+.22*pat.r);
        outgoingLight*=mix(.89,1.21*chipped,resolvedGrain)*(1.-resolvedGrain*missing*.76);
        outgoingLight+=up*(.057+.141*chipped)*lamp;
      }else{
        outgoingLight*=.74+.46*chipped;
        outgoingLight+=wash*.054*up*chipped;
        outgoingLight+=lip*up*(.018+.099*grain)*(wetWeather*.79+.21)*vec3(.88,.7,.63);
        outgoingLight+=wetWeather*(.083+grain*.14+lip*.48+highlight*.24)*(cool+.18*lamp+source);
      }
    }
    if(kind==14.&&n.y>.72){
      // Long boards catch broken strips of the counter light. The seam
      // between boards stays dark even viewed at grazing incidence.
      float liquid=wetWeather*max(n.y,.0);
      float wood=faceUV.x*6.9;
      float joint=smoothstep(.005,.129+fwidth(wood),min(fract(wood),1.-fract(wood)));
      float gleam=smoothstep(.049,.34,micro.b+.34*pat.g+.31*darkPat.b);
      float worn=smoothstep(-.19,.288,darkPat.r+pat.g+.42*micro.g);
      float close=1.-smoothstep(.055,.182,w);
      vec3 warmth=.044*vec3(.94,.73,.61)+source;
      outgoingLight+=liquid*warmth*joint*(.14*highlight+.086*rim*rim+.17*gleam*close)*(.3+.81*worn);
    }
    if(kind==27.||kind==28.||kind==29.){
      // Long reflections of shelf lights on the burnished cylinders,
      // soft on stitched upholstery, sharper at glazed ceramic lips.
      vec3 R=reflect(-viewRay,n);
      vec3 tint=source+vec3(.39,.53,.74)*(.017+.27*daylight);
      vec2 flatR=R.xz*inversesqrt(dot(R.xz,R.xz)+.001);
      vec2 nearLamp=incidentMoment.xz*inversesqrt(dot(incidentMoment.xz,incidentMoment.xz)+.013);
      float side=dot(flatR,nearLamp);
      float image=abs(dot(flatR,vec2(.899,.438)));
      float rolloff=1.-smoothstep(.032,.16,w);
      float high=pow(max(.0001,dot(n,halfRay)),24.);
      if(kind==27.){
         // Brushed steel has a broad diffuse lobe along its axis, tiny
         // parallel machining marks and a sharp band at each horizon.
         float thin=pow(image,112.)*.81+pow(max(side,.0),24.);
         float bright=pow(image,6.)*.37+pow(max(side,.0),4.)*.83;
         float ring=1.-smoothstep(.046,.204,abs(R.y-.137+.014*pat.b));
         vec3 brush=texture2D(patina,vec2(.049*faceUV.x,houseP.y*1.173)).rgb-.5;
         float lobe=.07+.39*bright+.359*ring+1.36*thin*rolloff;
         outgoingLight*=.109+.17*image+.12*micro.g+.214*brush.r;
         outgoingLight+=tint*(.047+(.135+.634*surface.r)*(lobe+high*.65)+.364*rim*rim);
         outgoingLight+=vec3(.22,.308,.461)*(.063+.19*daylight)*(.22+lobe+rim*rim);
      }else if(kind==28.){
         outgoingLight+=tint*(.042+.21*rim*rim+.42*high+.18*pow(image,40.)*rolloff);
      }else{
         outgoingLight*=1.24+.32*micro.r;
         outgoingLight+=tint*(.014+.18*rim*rim+.33*high+.096*pow(image,24.)*rolloff);
      }
    }
    if(kind==37.){
      // A lacquered ball or translucent capsule under the strip light.
      vec3 R=reflect(-viewRay,n);
      vec3 gloss=source+vec3(.69,.61,.47)*(.32+.68*daylight);
      float glint=pow(max(.0,dot(R,vec3(.238,.820,.519))),94.);
      float stripe=1.-smoothstep(.02,.117+min(.13,w),abs(R.y-.74));
      float side=pow(max(.0,dot(R,vec3(-.564,.207,.799))),71.);
      outgoingLight=outgoingLight*(1.46+.22*n.y)+
        gloss*(.037+.23*rim*rim+1.23*glint+.427*side+.65*stripe+highlight*.62);
    }
    ${xh}
    if(kind==31.){
      float x=faceUV.x;
      float stripes=min(abs(x-.735),abs(x-.815));
      vec3 threads=texture2D(patina,faceUV.xy*vec2(.34,1.98)).rgb-.5;
      float fringe=1.-smoothstep(.014,.028+fwidth(x)*.24,stripes);
      outgoingLight*=mix(vec3(1.),vec3(.54,.075,.039),fringe)*(1.+.54*threads.r+.31*threads.g+.28*threads.b);
    }
    if(kind==40.){
      // Drop-sized highlights break up the image of the lamp on wet
      // lacquer. Positions stay fixed in the world when the camera orbits.
      float film=wetWeather*max(0.,n.y);
      vec2 uv=houseP.xz*101.;
      vec2 cell=floor(uv);
      vec2 p=fract(uv)-.24-.51*vec2(mhash(cell),mhash(cell.yx+1.3));
      float lens=(1.-smoothstep(.033,.22,dot(p,p)))*smoothstep(.41,.69,mhash(cell-2.));
      float wet=lens*film*(1.-smoothstep(.002,.018,w));
      vec3 bead=normalize(n+vec3(p.x,0.,p.y)*1.48);
      float glitter=pow(max(0.,dot(bead,halfRay)),24.);
      float gold=pow(sheen,14.)*.53+pow(sheen,72.)*1.12;
      float grain=clamp(.53+1.06*pat.b+.64*micro.g+.37*darkPat.g,.08,1.2);
      outgoingLight*=.95+.25*micro.r+.37*pat.r+.21*grain-.31*film;
      outgoingLight+=(source+vec3(.16,.18,.22))*(gold*(.18+grain*.51)*film+rim*rim*.22+lip*.18+.59*wet*glitter);
      outgoingLight+=wet*(.077+.141*micro.r)*vec3(.67,.81,1.);
      outgoingLight+=wet*source*(.186+.214*grain)+surface*.061;
    }
    if(kind==41.){
      vec3 R=reflect(-viewRay,n);
      float redShine=pow(max(.0,dot(R,vec3(-.442,.8,.405))),21.);
      vec3 sky=vec3(.167,.39,.61);
      outgoingLight+=surface*(.28+.32*key+.12*micro.g)*(.8+.24*abs(n.y));
      outgoingLight+=wetWeather*(.047+.17*rim*rim+redShine*.68)*sky;
    }
    if(kind==42.){
      vec3 grit=texture2D(patina,houseP.xz*1.54+houseP.y*.79).rgb-.5;
      outgoingLight*=max(.193,.674+.71*grit.b+.56*micro.r+.36*pat.g);
      outgoingLight+=wetWeather*(.036*rim+.12*highlight)*(source+vec3(.06,.269,.56));
    }
    if(kind==30.){
      // Long, fine pores in a varnished surface. Keep their broken
      // reflections attached to the wood as the room moves.
      vec2 p=faceUV.xy;
      float top=max(n.y,0.);
      // The clear coat reflects on all sides of the timber. Its broad
      // return still reads on a narrow lip and across the room.
      float sheenBand=pow(sheen,12.)*.6+pow(sheen,82.)*1.342;
      float grainBand=clamp(.53+1.4*pat.b+.95*micro.g+.37*darkPat.g,.08,1.2);
      vec3 lacquer=outgoingLight*(1.+.061*micro.r+.17*pat.r)+source*(
        .057*sheenBand+.057*rim*rim+.041*grainBand+top*grainBand*(sheenBand*.43+.12*rim*rim));
      float close=1.-smoothstep(.007,.036,w);
      vec3 growth=texture2D(patina,vec2(p.x*.018,p.y*.46)+key).rgb-.5;
      float band=p.y+.0035*sin(2.76*p.x+11.5*p.y)+.002*growth.x;
      vec3 pores=texture2D(patina,vec2(.124*p.x,1.11*band)).rgb-.5;
      vec3 fleck=texture2D(patina,vec2(.86*p.x,1.36*band)).rgb-.5;
      float late=sin(band*628.+5.*growth.r+2.*pores.g);
      float dark=smoothstep(.204,.47,pores.b+.34*growth.g);
      float gloss=pow(sheen,12.)*.36+pow(sheen,85.)*1.14;
      float fibre=clamp(.374+1.66*pores.b+.87*fleck.g+.8*growth.g,.018,1.46);
      float grain=top*close;
      float polish=1.-smoothstep(.0,.017,abs(p.y-.011));
      outgoingLight*=.924+.193*growth.r+grain*(.41*pores.r+.266*fleck.b+.082*late-.35*dark);
      outgoingLight+=source*(.052*gloss+.031*rim*rim+.198*polish+top*fibre*(gloss*.43+.23*rim*rim));
      outgoingLight=mix(lacquer,outgoingLight,1.-smoothstep(.003,.010,w));
    }
    if(alloy)outgoingLight+=.013*pool+vec3(.028,.036,.049)*(rim*rim+lip*.43);
    else if(kind==1.||kind==14.)outgoingLight+=vec3(.038,.028,.021)*lip*(.64+.69*pat.r);
 }
 // Recover some colour in the brightest enamel before the 8-bit cache.
 vec3 shoulder=max(outgoingLight-vec3(.65),vec3(.0));
 outgoingLight=outgoingLight-shoulder+shoulder*.35/(shoulder+.35);
`;function vi(e,t=!1,a=!1){const s=new jf({vertexColors:!0,shininess:27,specular:1907481});a&&(s.defines={...s.defines,DRY_COURT:1});const o=t?gh():null,n=t?vh():null;return o&&(s.defines={...s.defines,SHOP_LIGHTS:1},s.addEventListener("dispose",()=>{o.dispose(),n.dispose()})),s.onBeforeCompile=r=>{ns(r.uniforms,e),Object.assign(r.uniforms,{patina:e.noiseMap,footing:e.shore??{value:null},rootShade:e.occlude??{value:0},heavens:e.sky,daylight:e.day,keySun:e.sun,beam:e.beam,overcast:e.cloud,seaLine:e.sea,litRooms:e.litRooms,lanterns:e.lanterns??{value:1},ageing:e.wear??{value:.61},wetWeather:e.rain??{value:0},roomPools:e.spillMap??{value:null},groundWays:e.trackMap??{value:null},graniteNearby:e.graniteNearby??{value:0}}),r.vertexShader=`attribute vec4 profile,bulbA,bulbB; varying vec4 faceUV,toLampA,toLampB;varying vec3 houseP;
`+r.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      faceUV=profile;houseP=(modelMatrix*vec4(position,1.)).xyz;
      toLampA=vec4(mat3(modelMatrix)*(bulbA.xyz-position),bulbA.w);
      toLampB=vec4(mat3(modelMatrix)*(bulbB.xyz-position),bulbB.w);`),r.fragmentShader=ss+zh+r.fragmentShader.replace("#include <color_fragment>",Mh).replace("#include <specularmap_fragment>",`#include <specularmap_fragment>
      specularStrength*=shine;`).replace("#include <opaque_fragment>",`
      vec3 n=normalize((vec4(normal,0.)*viewMatrix).xyz);
      vec3 spill=vec3(0.);
      float lampPower=lanterns*litRooms*(.025+1.-smoothstep(.01,.87,daylight));
      if(toLampA.w>.01&&lampPower>0.){
        spill=lampPower*(lanternFalloff(toLampA,n,vec3(1.,.305,.098))+
              lanternFalloff(toLampB,n,vec3(1.,.541,.182)));
      }
      if(kind==5.||kind==6.) {
        vec3 incident=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.01));
        outgoingLight=glassView(n,faceUV.xy,key,kind==6.,incident,spill);
      }else if(kind==7.&&toLampA.w>1.){
        vec3 eye=normalize(cameraPosition-houseP);
        float gleam=pow(max(0.,1.-abs(dot(n,eye))),3.);
        float horizon=1.-smoothstep(.0,.32,abs(reflect(-eye,n).y-.14+.08*pat.x));
        outgoingLight+=vec3(.099,.121,.143)*(.27+.73*daylight)*(.12+gleam+.61*horizon);
      }else if(kind==9.){
        if(toLampA.w>.01){
          vec4 l=toLampB.w>.01&&dot(toLampB.xyz,toLampB.xyz)<dot(toLampA.xyz,toLampA.xyz)?toLampB:toLampA;
          float y=l.y/l.w;
          float rings=(l.w>1.?13.5:18.)*y;
          float roll=1.-smoothstep(.08,.229,abs(fract(rings)-.5));
          float ribs=1.-.38*mix(.315,roll,1.-smoothstep(.32,.79,fwidth(rings)));
          float rim=clamp(dot(n,normalize(cameraPosition-houseP)),0.,1.);
          float taper=1.-smoothstep(.235,.52,abs(y));
          vec3 emit=mix(diffuseColor.rgb,vec3(1.,.57,.196),.18+.13*rim*taper);
          outgoingLight=ribs*(outgoingLight*(.72+.24*rim)+
            emit*(.43+.83*taper)*(.54+1.9*rim*rim)*lampPower);
          // A shoulder before the 8-bit plate keeps the ribs and paper
          // colour visible even at the centre of a bright lantern.
          vec3 hot=max(outgoingLight-vec3(.69),vec3(0.));
          outgoingLight=outgoingLight-hot+hot*.31/(hot+.31);
          if(l.w>1.){
            float glassEdge=1.-smoothstep(.24,.69,rim);
            float arc=pow(rim,12.);
            outgoingLight*=vec3(1.,.77,.44)*(.48+.48*rim+.42*arc);
            outgoingLight+=lampPower*vec3(.54,.42,.24)*(roll*glassEdge+.42*arc);
          }
        }else outgoingLight+=diffuseColor.rgb*(1.97-1.86*daylight)*litRooms;
      }else if(kind==16.){
        float bounce=1.-smoothstep(.036,.915,daylight);
        #ifdef SHOP_LIGHTS
        outgoingLight+=diffuseColor.rgb*vec3(1.,.51,.196)*.116*bounce*litRooms*(.74+.26*key);
        #else
        outgoingLight+=diffuseColor.rgb*vec3(1.,.51,.196)*.72*bounce*litRooms*(.74+.26*key);
        #endif
      }else if(daylight<.83&&(kind==1.||kind==14.||kind==19.||kind==20.||kind==0.||kind==17.||kind==2.)){
        float warm=1.-smoothstep(.043,.83,daylight);
        float spillGround=texture2D(roomPools,houseP.xz/64.+.5).r;
        float up=smoothstep(.04,.97,n.y);
        float wash=spillGround*(.064+.498*up);
        float shelter=kind==1.||kind==14.||kind==19.?.037:.012;
        outgoingLight+=diffuseColor.rgb*vec3(1.,.451,.146)*warm*litRooms*(shelter+wash);
      }
      if(kind!=5.&&kind!=6.&&kind!=9.)outgoingLight+=diffuseColor.rgb*spill;
      // A light mineral court returns more daylight to an eave than grass.
      // Read both the point below the wall and a short distance along
      // its normal. A recessed screen can see the street across a step.
      if(graniteNearby>.5 && daylight>.035){
        vec4 pavement=texture2D(groundWays,houseP.xz/64.+.5);
        vec4 fore=texture2D(groundWays,(houseP.xz+.803*n.xz)/64.+.5);
        float sky=max(smoothstep(.004,.205,pavement.g)*smoothstep(.76,.94,pavement.a),
           smoothstep(.014,.267,fore.g)*smoothstep(.76,.94,fore.a));
        float angle=.84-.38*n.y;
        if(kind==44.)angle*=1.8;
        float gate=sky*daylight*(1.-smoothstep(2.6,6.,houseP.y-seaLine));
        vec3 bounce=vec3(1.,.839,.66)*gate*angle;
        outgoingLight+=bounce*diffuseColor.rgb*(kind==6.?.049:.356);
        if(kind==45.||kind==46.){
          float translucence=kind==45.?.62:.26;
          vec3 from=normalize(cameraPosition-houseP);
          float wax=pow(max(0.,dot(n,normalize(vec3(.363,.886,-.08)+from))),18.);
          outgoingLight+=(kind==45.?.049:.14)*gate*vec3(.997,.964,.801)*wax;
          outgoingLight+=diffuseColor.rgb*vec3(1.,.959,.86)*gate*(.19+translucence*(.61+.28*n.y));
        }else if(kind==9. && toLampA.w>.01){
           vec3 fibres=texture2D(patina,(houseP.xy+houseP.zz*vec2(.73,.65))*1.264).rgb-.5;
           vec4 l=dot(toLampB.xyz,toLampB.xyz)<dot(toLampA.xyz,toLampA.xyz)&&toLampB.w>.01?toLampB:toLampA;
           float d=l.y/max(l.w,.015);
           float support=smoothstep(.263,.523,abs(d));
           float ring=abs(fract(d*18.)-.5);
           float rib=1.-smoothstep(.036,.105+min(.24,w*8.),ring);
           float paper=.951+.411*fibres.g+.36*pat.r+.282*fibres.r;
           float silk=smoothstep(.1,.98,dot(n,normalize(cameraPosition-houseP)));
           outgoingLight+=(.236+.511*silk)*mix(diffuseColor.rgb,vec3(.703,.391,.181),.24)
                         *gate*(1.-.58*support);
           outgoingLight*=mix(1.,paper+.162*ring-.241*rib,sky);
        }else if(kind==1.||kind==14.||kind==0.||kind==18.||kind==2.||kind==20.||kind==7.||kind==44.){
          vec3 flake=texture2D(patina,(houseP.xy+houseP.zz*vec2(-.5,.87))*.704).rgb-.5;
          float pores=smoothstep(.221,.47,flake.x+.225*pat.g);
          float timber=0.;
          if(kind==1.||kind==14.){
           vec3 grain=texture2D(patina,(p*vec2(.042,.862)+key)).rgb-.5;
           timber=.476*grain.x+.393*grain.y+.16*darkPat.b;
          }
          outgoingLight*=1.+sky*(.218*pat.x+.101*flake.z-.145*pores+timber);
          if(kind==18.){
            vec3 yarn=texture2D(patina,p*2.83).gbr-.5;
            float weave=sin(p.x*1610.)*cos(p.y*1104.);
            float tie=(1.-smoothstep(.0008,.0018+w*.58,abs(p.y+.027)))*smoothstep(.231,.541,fract(p.x*89.));
            // Rough, translucent cloth. The glancing folds, especially
            // against a dark door, pick up a softer coloured sheen.
            float rim=1.-abs(dot(n,normalize(cameraPosition-houseP)));
            outgoingLight+=(vec3(.051,.014,.006)+diffuseColor.rgb*.61)*gate*rim;
            outgoingLight*=1.+sky*(.37*flake.x+.275*flake.b+.243*pat.g+.18*weave*(1.-smoothstep(.002,.007,w))+.21*tie+.49*yarn.y+.36*yarn.r);
          }
        }
      }

      #include <opaque_fragment>`),a&&(r.fragmentShader=r.fragmentShader.replace("void main() {",fh+`
void main() {`).replace("float shine=1.;",`float shine=1.;
`+dh).replace("value*=1.-rootShade*","value*=1.-bedOcclusion*rootShade*").replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
`+uh)),o&&(r.uniforms.lettersMap={value:o},r.uniforms.pantryMap={value:n},r.uniforms.pavingPass=e.pavingPass??{value:0},r.vertexShader=`attribute vec3 irradianceAtVertex; attribute vec4 lightMoment; varying vec3 localFlux,incidentMoment; varying vec2 boxFace;
`+r.vertexShader.replace("faceUV=profile;","localFlux=irradianceAtVertex;incidentMoment=mat3(modelMatrix)*lightMoment.xyz/127.; float i=lightMoment.w; boxFace=i>0.?vec2(i==2.||i==3.?1.:0.,i>=3.?1.:0.):vec2(.5);faceUV=profile;"),r.fragmentShader=`uniform float pavingPass; uniform sampler2D lettersMap,pantryMap; varying vec3 localFlux,incidentMoment; varying vec2 boxFace;
`+r.fragmentShader.replace("#include <opaque_fragment>",Sh+`
#include <opaque_fragment>
 if(wetWeather>.0&&gl_FragColor.a>.999)gl_FragColor.a=254./255.;`))},e.refractBed&&Ua(Cr(s,e.solarDepth),e),s}function $s(e){const t=new uo;t.instanceCount=1,e.incoming&&t.setAttribute("lightMoment",new _t(e.incoming,4,!1)),e.flux&&t.setAttribute("irradianceAtVertex",new _t(e.flux,3,!0));const a=new Float32Array(8);for(let n=0;n<Math.min(2,e.lamps?.length??0);n++)a.set(e.lamps[n],4*n);const s=new vl(a,8);t.setAttribute("bulbA",new co(s,4,0)),t.setAttribute("bulbB",new co(s,4,4));const o=new _0(e.vertices,13);for(const[n,r,c]of[["position",3,0],["normal",3,3],["color",3,6],["profile",4,9]])t.setAttribute(n,new co(o,r,c));return t.setIndex(new _t(e.indices,1)),t.computeBoundingSphere(),t}function Ph(e){const t=new je({uniforms:{heavens:e.sky,daylight:e.day,keySun:e.sun,beam:e.beam,overcast:e.cloud,lake:e.water,floorLine:e.sea,coast:e.shore,stand:e.footMap,pattern:e.noiseMap,rainfall:e.rain??{value:0}},transparent:!0,depthWrite:!1,vertexShader:`
      varying vec3 eyeRay, worldN, here;
      attribute float rainExposure;
      varying float catchRain;
      void main(){
        vec4 P=modelMatrix*vec4(position,1.);
        here=P.xyz;worldN=mat3(modelMatrix)*normal;catchRain=rainExposure;
        eyeRay=cameraPosition-P.xyz;
        gl_Position=projectionMatrix*viewMatrix*P;
      }`,fragmentShader:`
      uniform vec3 heavens,keySun;
      uniform float beam,daylight,overcast;
      uniform float floorLine;
      uniform sampler2D coast,stand,pattern;
      uniform vec3 lake;
      varying vec3 eyeRay,worldN,here;
      varying float catchRain;
      uniform float rainfall;
      // Droplets adhere only to the panes facing the weather. Use the
      // pane tangent and the installed height so a turn of the camera
      // changes the catchlight without moving a single drop.
      vec2 glassBeads(vec2 p,vec3 V,float strength){
        vec4 salt=textureLod(pattern,(floor(p)+.5)/256.,0.);
        float radius=.024+.129*salt.b*salt.b;
        vec2 d=fract(p)-(.16+.68*salt.rg);
        d.y*=.874-.29*salt.b;
        float px=max(.006,.55*length(fwidth(p)));
        float focus=1.-smoothstep(.087,.286,px);
        float mask=focus*smoothstep(.56,1.02,salt.a+.154*strength);
        float wet=1.-smoothstep(radius-px,radius+px,length(d));
        vec2 shine=d-radius*vec2(.31*V.x-.24,.397-.137*V.y);
        float spark=1.-smoothstep(.0,.54*radius+px,length(shine));
        float edge=(1.-smoothstep(.01,.027+px,abs(length(d)-radius*.84)))*smoothstep(.002,.059,-d.y);
        return vec2(wet*.361,spark*.76+edge*.216)*mask;
      }

      void main(){
        vec3 N=normalize(worldN),E=normalize(eyeRay);
        vec3 R=reflect(-E,N);
        float cosI=clamp(dot(E,N),0.,1.);
        const float eta=1.515;
        float cosT=sqrt(1.-(1.-cosI*cosI)/(eta*eta));
        float rp=(eta*cosI-cosT)/(eta*cosI+cosT);
        float rs=(cosI-eta*cosT)/(cosI+eta*cosT);
        float F=.5*(rp*rp+rs*rs);
        float reflectance=2.*F/(1.+F);
        vec3 sky=mix(vec3(.096,.132,.105)*(.08+.92*daylight),heavens*.806+.195*daylight,smoothstep(-.05,.155,R.y));
        sky+=vec3(.83,.71,.56)*pow(max(0.,dot(R,keySun)),186.)*daylight*beam*(1.-overcast);
        // The small panes are shaded only on a new view. Trace the local
        // height field for a reflected bank or the neighbouring water.
        vec2 st=here.xz+R.xz*max(.1,here.y-floorLine)/max(.08,-R.y);
        vec2 uv=clamp(st/64.+.5,.0,1.);
        float d=texture2D(coast,(uv*160.+.5)/161.).r;
        vec2 shoreUV=clamp((here.xz+R.xz*(here.y-floorLine-max(.0,d))/max(.08,-R.y))/64.+.5,.0,1.);
        float occ=texture2D(stand,shoreUV).r;
        float onLand=smoothstep(-.17,.23,d);
        vec3 trees=vec3(.143,.17,.082)*(1.-.86*occ);
        vec2 gr=texture2D(pattern,st*vec2(.042,.128)).rg;
        vec3 waves=mix(lake*.72+.042,heavens*.78+.12,.18+.64*gr.x*gr.y);
        vec3 land=mix(waves,trees,onLand);
        float edge=max(abs(st.x),abs(st.y));
        sky=mix(sky,land*(.097+.903*daylight),(1.-smoothstep(27.,35.,edge))*(1.-smoothstep(-.21,.015,R.y)));
        float alpha=reflectance+.092*(1.-reflectance);
        vec3 light=sky*reflectance+.015*vec3(.24,.681,.873)*daylight;
        if(catchRain>.001&&rainfall>.01&&length(eyeRay)<9.){
          vec3 tangent=vec3(N.z,0.,-N.x);
          vec3 V=vec3(dot(tangent,E),E.y,cosI);
          vec2 pos=vec2(dot(tangent,here),here.y);
          vec2 rain=glassBeads(pos*21.6,V,rainfall)+.43*glassBeads(pos*vec2(49.7,48.41),V,rainfall);
          rain*=catchRain*rainfall*(1.-smoothstep(5.1,8.94,length(eyeRay)));
          float shade=clamp(rain.x+rain.y*.34,0.,1.);
          alpha=alpha+shade*(1.-alpha);
          light=light*(1.-shade)+vec3(.88,.947,1.)*rain.y*(.65+.35*daylight);
        }
        gl_FragColor=vec4(light/max(.001,alpha),alpha);
        #include <colorspace_fragment>
      }`});return t.defaultAttributeValues.rainExposure=[0],t}function Ch(e,t,a){for(const n of e.children)n.userData.depthOnly||n.geometry.dispose();if(e.clear(),!t.panes?.length)return;const s=new it,o=new _0(t.panes,t.paneStride??6);t.paneStride===7&&s.setAttribute("rainExposure",new co(o,1,6)),s.setAttribute("position",new co(o,3,0)),s.setAttribute("normal",new co(o,3,3)),s.computeBoundingSphere(),e.add(new De(s,a))}function Dh(e,t,a,s){let o=0;function n(w,C,A){A===s&&o++}const r=new Ko;e.add(r);const c=kh(r,t),l=bh(r,t);let i;const u=w=>w.flux?i??=vi(t,!0):d,d=vi(t),h=Ph(t),f=new zr({colorWrite:!1});Ua(f,t);function m(w){const C=new De(w.geometry,f);C.renderOrder=-88,C.userData.depthOnly=!0,C.raycast=()=>{},w.add(C)}const p=new Map,g=wh(t);function y(w,C){C&&!w.drift&&w.pitches?.length&&(w.drift=new De(yh(w.pitches),g),w.add(w.drift)),w.drift&&(w.drift.visible=C)}function S(w){for(const C of p.values())y(C,w&&t.snow.value>.138)}let v=null,M=null;function x(){return{...Object.fromEntries([...p].map(([w,C])=>[w,C.userData.key])),...i?{fixtures:Object.fromEntries([...p].filter(([,w])=>w.userData.fixtures).map(([w,C])=>[w,C.userData.fixtures]))}:{},court:k,ways:M}}let z=null,k=null,D=null;function P(w){w?.cached||!z&&!w||(z&&(r.remove(z),z.geometry.dispose(),z=null),k=w?{key:w.key,contacts:w.contacts}:null,a.dataset.courts=String(w?.sites.length??0),a.dataset.courtTriangles=String((w?.mesh?.indices.length??0)/3),w?.mesh?.indices.length?(z=new De($s(w.mesh),D??=vi(t,!1,!0)),m(z),z.receiveShadow=z.castShadow=!0,z.layers.enable(3),r.add(z)):(D?.dispose(),D=null))}function L(w){if(P(w?.courtyard),!w||w.cached)return;a.dataset.paths=String(w.count),a.dataset.spans=String(w.spans),M=w.key?{key:w.key,contacts:w.contacts,piers:w.piers,fixtures:w.mesh?.fixtures}:null,v&&(r.remove(v),v.geometry.dispose(),v=null);const C=t.trackMap.value,A=w.mask?.length===4*1024*1024,T=A&&w.hasAsphalt,E=A?vn:Ao;E!==C.format&&(C.dispose(),C.format=E),t.streetY.value=w.streetLevel??-100,t.graniteNearby.value=w.hasGranite?1:0;for(const[_,q]of t.hiddenSetts.value.entries()){const $=w.stones?.[_];$?q.set($.x,$.z,Math.cos($.a),Math.sin($.a)):q.set(200,200,1,0)}w.mask?(C.image.width!==1024&&C.dispose(),C.image={data:w.mask,width:1024,height:1024},C.needsUpdate=!0):C.image.width>1&&(C.dispose(),C.image={data:new Uint8Array(1),width:1,height:1},C.needsUpdate=!0),t.showTrack.value=T?2:A?1.25:w.mask?1:0,a.dataset.pathTriangles=String((w.mesh?.indices.length??0)/3),w.mesh?.indices.length&&(v=new De($s(w.mesh),u(w.mesh)),m(v),v.receiveShadow=v.castShadow=!0,v.layers.enable(3),r.add(v))}function F(w,C){L(C),c(w);const A=new Set;let T=0;for(const{h:E,y:_,key:q,mesh:$}of w){let U=p.get(E.id);U?$&&(U.geometry.dispose(),U.geometry=$s($),U.material=u($)):(U=new De($s($),u($)),U.castShadow=U.receiveShadow=!0,U.onAfterRender=n,U.layers.enable(3),r.add(U),p.set(E.id,U)),$&&(Ch(U,$,h),m(U),U.drift=null,U.pitches=$.pitches),U.position.set(E.x,_,E.z),U.rotation.y=E.angle*Math.PI/180,U.userData={h:E,key:q,steam:$?$.steam:U.userData.steam,fixtures:$?$.fixtures:U.userData.fixtures,pads:$?$.pads:U.userData.pads},U.updateMatrixWorld(!0),A.add(E.id),T+=U.geometry.index.count/3+(U.children[0]?.material===h?U.children[0].geometry.attributes.position.count:0)/3,y(U,t.snow.value>.138)}for(const[E,_]of p)if(!A.has(E)){r.remove(_),_.geometry.dispose();for(const q of _.children)q.userData.depthOnly||q.geometry.dispose();p.delete(E)}i&&!w.some(E=>E.h.shop)&&v?.material!==i&&(i.dispose(),i=null),l(p),a.dataset.houses=String(p.size),a.dataset.bricks=String(T)}function b(){a.dataset.visibleHouses!==String(o)&&(a.dataset.visibleHouses=String(o)),o=0}return{root:r,known:x,update:F,plots:p,countVisible:b,snowCover:S}}const{cos:Vs,sin:Us,PI:qh}=Math,n0=new ne,Fh=qh*(3-Math.sqrt(5));function Lh({level:e,random:t,rank:a,blade:s,vertex:o,indices:n,color:r,stem:c}){const l=[5,11,21,54][e],i=1/l;for(let u=0;u<l;u++){const d=(u+.26+t()*.43)*i,f=.142+u%3*.267+.122*d+.049*t(),m=u*Fh+t()*.22;a((.216+u*.61803399)%1);const p=.128+1.128*d+.228*t(),g=(.388+.285*t())*(1-.122*d),y=(.83+.41*t())*(1+.44*d);if(e<2){s(f,m,g*(e===0?1.32:1.26),e===0?.479:.31,p,u%3,y*1.1,!1);continue}const S=new ne(Vs(m)*Vs(p),Us(m)*Vs(p),Us(p)),v=new ne(-Us(m),Vs(m),0).applyAxisAngle(S,(t()-.5)*1.46),M=new ne().crossVectors(S,v),x=S.clone().multiplyScalar(.026),z=.068+.131*t();if(e===3&&u%4===0){const k=r.length;c(n0,x,f,f,.016,.013,3);for(let D=k;D<r.length;D++)r[D]*=4.8}for(const k of[-1,1]){let w=function(_,q,$){const U=P.clone().multiplyScalar(_*F).addScaledVector(D,q*b).addScaledVector(M,.12*F*_*(1-_)),O=L.clone().addScaledVector(D,q*.66).addScaledVector(P,.23*_-.085).normalize(),Q=o(U,O,f,15,.19+.07*q,.24+.35*_,$*y);return r[3*Q]*=.81+.44*_,r[3*Q+2]*=1.15-.36*_,Q};const D=v.clone().applyAxisAngle(S,k*.44),P=S.clone().addScaledVector(v,z*k).normalize(),L=new ne().crossVectors(P,D),F=g*(.92+.19*t()),b=e===3?.0112:.041,C=w(0,0,.47),A=w(.38,1,1.38),T=w(.38,-1,.86),E=w(1,0,1.79);n.push(C,T,A,A,T,E)}}if(e>=2){a(.5);const u=new ne(0,0,.041),d=r.length;c(n0,u,1,1,.021,.032,5),c(u,new ne(.002,0,.117),1,1,.032,0,5);for(let h=d;h<r.length;h+=3){const f=(h-d<15?4.8:11.2)*(1+.26*Us(1.43*h));r[h]*=f,r[h+1]*=f*1.39,r[h+2]*=f*1.87}}}const{sin:Ca,cos:Da,PI:Go,floor:Ah}=Math,Ws=2*Go,Bs=Go*(3-Math.sqrt(5)),xi=new ne(0,0,1),za=(e,t=1,a=0)=>new ne(t*Da(e),t*Ca(e),a),Os=new ne;function tf(e,t,a=!1){t>3&&(e!==4||a)&&(t=3);const s=[],o=[],n=[],r=[],c=[],l=[],i=[],u=e===4&&!a,d=e===1;let h=e*62341+3,f=-1;const m=()=>(h=1664525*h+1013904223>>>0)/4294967296;function p(z,k,D,P,L,F,b,w=!1){const C=s.length/3,A=.032;return s.push(z.x,z.y,z.z),o.push(k.x,k.y,k.z),n.push(b,b,b),r.push(w?-1-D:D),l.push(f),c.push((P%4+A+(1-2*A)*L)/4,1-(Ah(P/4)+A+(1-2*A)*F)/4),C}function g(z,k,D,P,L,F,b=3){const w=k.clone().sub(z);w.z+=P-D,w.normalize();const C=Math.abs(w.z)>.94?za(.3):xi.clone();C.addScaledVector(w,-w.dot(C)).normalize();const A=new ne().crossVectors(w,C),T=s.length/3;for(let E=0;E<2;E++)for(let _=0;_<(E&&!F?1:b);_++){const q=Ws*_/b,$=C.clone().multiplyScalar(Da(q)).addScaledVector(A,Ca(q)),U=(E?k:z).clone().addScaledVector($,E?F:L);if(p(U,$,E?P:D,15,.08+.34*_/b,.11+.75*E,.87+.19*E,!0),u&&f>=0){const O=n.length-3;n[O]*=1.13,n[O+1]*=2.04+.6*E,n[O+2]*=.82}if(E&&!F)for(let O=0;O<b;O++)i.push(T+O,T+(O+1)%b,T+b);else if(E){const O=T+_,Q=T+(_+1)%b;i.push(O,Q,O+b,Q,Q+b,O+b)}}}if(t>0){const z=t>=3?4:t===2?2:1;for(let k=0;k<z;k++)g(Os,Os,k/z,(k+1)/z,.0161-.0125*k/z,t===1?0:.0161-.0125*(k+1)/z,t>=3?4:3)}const y=i.length;function S(z,k,D,P,L,F,b,w){const C=za(k,Da(L),Ca(L)),A=za(k+Go/2).applyAxisAngle(C,.76*(m()-.5)),T=new ne().crossVectors(C,A).normalize(),E=p(Os,T,z,F,.5,.995,b*.64),_=(O,Q,se,oe,te,re)=>{const ue=C.clone().multiplyScalar(O*D).addScaledVector(A,Q*P).addScaledVector(T,se*D),W=T.clone().addScaledVector(A,-Q*.45).addScaledVector(C,.42*O-.13).normalize();return p(ue,W,z,F,oe,te,re*b)},q=_(.54,-1,.11,.015,.47,.86),$=_(.54,1,.14,.985,.47,.98),U=_(1,0,-.145,.5,.003,1.14);if(w){const O=_(.52,0,-.021,.5,.48,.87);i.push(E,q,O,O,q,U,E,O,$,O,U,$)}else i.push(E,q,U,E,U,$)}function v(z,k,D,P,L,F,b,w,C){const A=za(P);Math.abs(A.dot(D))>.945&&A.copy(xi),A.addScaledVector(D,-A.dot(D)).normalize();const T=new ne().crossVectors(D,A),E=p(k,D,z,b,.5,.5,.72*F);for(let _=0;_<w;_++){const q=_*Ws/w+(w===10?-Go/2:0),$=w!==10||_%2===0,U=A.clone().multiplyScalar(Da(q)).addScaledVector(T,Ca(q)),O=k.clone().addScaledVector(U,L*($?.975+.08*m():.76)).addScaledVector(D,L*C*($?.68+.57*m():.46)),Q=D.clone().addScaledVector(U,-C*($?1.14:.59)).normalize();p(O,Q,z,b,.5+.49*Da(q),.5+.49*Ca(q),F*($?.95+.17*m():.86)),i.push(E,E+1+_,E+1+(_+1)%w)}}function M(z,k,D,P,L,F,b){const w=za(P);Math.abs(w.dot(D))>.945&&w.copy(xi),w.addScaledVector(D,-w.dot(D)).normalize();const C=new ne().crossVectors(D,w),A=E=>w.clone().multiplyScalar(Da(E)).addScaledVector(C,Ca(E));for(let E=0;E<5;E++){const _=E*Ws/5-Go/2+(m()-.5)*.11,q=A(_),$=A(_+Go/2),U=b*(.5+.76*m()),O=m()*.16-.08,Q=.86+.19*m(),se=F*(.8+.24*m()),oe=(J,Y,H,ve,ae,pe)=>{const ie=k.clone().addScaledVector(q,J*L*Q).addScaledVector($,(Y+O*J)*L).addScaledVector(D,(H+J*U)*L),be=D.clone().addScaledVector(q,-U+.38*(J-.48)).addScaledVector($,-Y*.94).normalize();return p(ie,be,z,13,ve,ae,se*pe)},te=oe(0,0,0,.5,.975,.58),re=oe(.55,-.435,.058,.015,.42,.98),ue=oe(.55,0,-.045,.5,.42,.91),W=oe(.55,.435,.115,.985,.42,1.08),G=oe(1,-.38,.093,.055,.01,1.02),X=oe(1,.38,.04,.945,.01,.95);i.push(te,re,ue,te,ue,W,re,G,ue,ue,G,X,ue,X,W)}const T=p(k,D,z,14,.5,.98,.85*F);for(let E=0;E<9;E++){const _=Bs*E+P,q=A(_+Go/2),$=k.clone().addScaledVector(D,L*(.27+.17*m())).addScaledVector(A(_),L*(.09+.26*m())),U=p($.clone().addScaledVector(q,-.053*L),D,z,14,.17,.055,F*1.1),O=p($.addScaledVector(q,.053*L),D,z,14,.83,.055,F*1.1);i.push(T,U,O)}}if(u)for(let z=0;z<5;z++){if(t===0&&z!==1&&z!==4)continue;h=120023+z*27117;const k=[.19,.41,.565,.796,1][z],D=(z+.22)*Bs,P=za(D,1,.34+.53*k).normalize(),L=za(D+Go/2),F=new ne().crossVectors(P,L);f=(.213+z*.618)%1;const b=P.clone().multiplyScalar(.035+.029*k);if(t<=1){const C=P.clone().multiplyScalar(.038+.029*k);v(k,C,P,D+.22,t?.114:.173,.92+k*.19,9+z%3,5,.46);continue}g(Os,b,k,k,.0066,t>=3?.003:0);const w=[5,5,4,5,6][z];for(let C=0;C<w;C++){if(t===2&&C%2===1)continue;h=590119+z*19078+C*187938;const A=C===0&&z!==2,T=Ws*(C+.31*(m()-.5))/w+.5*z,E=P.clone().multiplyScalar((A?6.7:.34)+1.01*m()).addScaledVector(L,Da(T)).addScaledVector(F,Ca(T)).normalize(),_=b.clone().addScaledVector(E,(A?.073:.037)+.04*m()),q=t>=3&&C===1&&(z===0||z===3),$=(.795+.32*m())*(t>=3?q?.028:.047:.067);if(g(b,_,k,k,.0047,0),t===4&&!q){M(k,_,E,T+.38,$,.85+.17*k+.15*m(),.27+m()*.31);continue}v(k,_,E,T+.38,$,.85+.17*k+.15*m(),q?12:9+(C+z)%3,t>=3?10:6,q?1.57:.27+m()*.31)}}else if(e===5)Lh({level:t,random:m,rank:z=>{f=z},blade:S,vertex:p,indices:i,color:n,stem:g});else if(d){const z=[4,8,15,29][t];for(let k=0;k<z;k++){const D=.1+.9*(k+1)/z,P=k*Bs,L=(.44+.48*(1-D))*(1+.2*m())*(t===0?1.26:1);f=(.213+k*.618)%1,S(D,P,L,[.625,.42,.29,.21][t]*(1-.29*D),.31+.72*D+m()*.21,k%3,.8+.39*m(),t>=2)}}else{const z=e===3,k=[3,6,12,20][t];for(let D=0;D<k;D++){f=(.213+D*.618)%1;const P=z?Math.floor(D/2)*2:D,L=.08+.92*((P+1)/k),F=z?D%2*Go+P*.84:D*Bs,b=[.54,.401,.309,.24][t]*(.82+m()*.31);S(L,F,b,b*(z?.82:.61),-.28+.82*L+.6*m(),(z?6:3)+D%3,.82+.32*m(),t>=2)}}const x=new it;for(const[z,k,D]of[["position",s,3],["normal",o,3],["color",n,3],["uv",c,2],["bud",r,1],["order",l,1]])x.setAttribute(z,new Le(k,D));return x.setIndex(i),x.userData.woodEnd=y,x}function Il(e){return e.userData.shoots.length/16}function un(e){return 1+Math.floor(e/Jo)}function Eh(e,t){const a=un(t),s=Il(e),o=a===4?13:a===1?s:9;if(s%o)throw Error("Struttura dei getti incompleta");const n=[],r=e.userData.shoots,c=new ne;for(let l=0;l<s;l+=o){const i=new If;let u=0;for(let h=l;h<l+o;h++){const f=16*h;i.expandByPoint(c.fromArray(r,f)),c.x+=r[f+4],c.y+=r[f+5],c.z+=r[f+6],i.expandByPoint(c),u=Math.max(u,Math.abs(r[f+7])+(a===4?.25:1.55)*r[f+11])}const d=i.getBoundingSphere(new Ia);d.radius+=u+.111,n.push(d)}return{bounds:n,width:o}}function Th(e,t){const a=un(t),s=e.userData.shoots,o=tf(a,0),n=new it,r=Il(e),c=o.attributes.position.count,l=[];for(const[f,m]of[["position",3],["normal",3],["color",3],["uv",2]])n.setAttribute(f,new _t(new Float32Array(c*r*m),m));const i=new ne,u=new ne,d=new ne,h=new ne;for(let f=0;f<r;f++){const m=f*16,p=f*c;d.fromArray(s,m+4).normalize(),i.fromArray(s,m+8),u.crossVectors(d,i);const g=new $t().makeBasis(i,u,d);for(let y=0;y<c;y++){const S=o.attributes.bud.getX(y),v=p+y;h.fromBufferAttribute(o.attributes.position,y).applyMatrix4(g).multiplyScalar(s[m+11]).addScaledVector(i,(s[m+3]-.5)*s[m+11]*.18*(1-Math.abs(2*S-1))),n.attributes.position.setXYZ(v,s[m]+S*s[m+4]+h.x,s[m+1]+S*s[m+5]+s[m+7]*(1-Math.abs(2*S-1))+h.y,s[m+2]+S*s[m+6]+h.z),h.fromBufferAttribute(o.attributes.normal,y).transformDirection(g),n.attributes.normal.setXYZ(v,h.x,h.y,h.z);const M=o.attributes.color.getX(y);n.attributes.color.setXYZ(v,M*s[m+12],M*s[m+13],M*s[m+14]),n.attributes.uv.setXY(v,o.attributes.uv.getX(y),o.attributes.uv.getY(y))}for(const y of o.index.array)l.push(y+p)}return o.dispose(),n.setIndex(l),n}function Rh(e,t,a=!1){const s=new Ko,o=new Map,n=new $f,r=new Qe;function c(m){const p={vertexColors:!0,side:We,...m?{map:t,alphaTest:a?.29:.16}:{}},g=a?new dr(p):new zr({...p,transparent:!0,opacity:.73,depthWrite:!1,forceSinglePass:!0});return m&&(g.onBeforeCompile=y=>{y.fragmentShader=y.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
 diffuseColor.rgb/=max(.1,diffuseColor.a/opacity);`)}),g}const l=c(!0),i=c(!1),u=new Map;function d(m,p,g,y,S,v,M,x,z=0,k=0){let D=o.get(m);if(!D){const L=m>=St&&m<ql,F=L||m===12?1:m===10?15:58;if(D=new yn(e[m],L?l:i,F),D.count=0,D.frustumCulled=!1,D.layers.set(a?0:1),D.renderOrder=8,D.castShadow=!1,D.receiveShadow=!1,s.add(D),L){const b=new yn(Th(e[m],m-St),l,1);b.layers.set(a?0:1),b.frustumCulled=!1,b.renderOrder=8,s.add(b),u.set(m,b)}o.set(m,D)}n.position.set(g,y,S),n.rotation.set(0,z,k,"YXZ"),n.scale.set(v,M,x),n.updateMatrix(),D.setMatrixAt(D.count,n.matrix),D.setColorAt(D.count,r.set(p)),D.count++,D.visible=!0;const P=u.get(m);P&&(P.visible=!0,P.setMatrixAt(0,n.matrix),P.setColorAt(0,r),P.instanceMatrix.needsUpdate=P.instanceColor.needsUpdate=!0,a&&(P.computeBoundingBox(),P.computeBoundingSphere()))}function h(m,p,g){for(const y of u.values())y.visible=!1;for(const y of o.values())y.count=0,y.visible=!1;gp(m,p,g,d);for(const y of o.values())y.count&&(y.instanceMatrix.needsUpdate=y.instanceColor.needsUpdate=!0,a&&(y.computeBoundingBox(),y.computeBoundingSphere()));s.visible=m[0]!==0}function f(){for(const m of u.values())m.dispose(),m.geometry.dispose();u.clear();for(const m of o.values())m.dispose();o.clear(),l.dispose(),i.dispose(),s.clear()}return s.visible=!1,{root:s,show:h,dispose:f,hide:()=>{s.visible=!1}}}function _h(e,t,a,s,o,n,r,c,l,i){const u=Rh(s,o);e.add(u.root);let d=null,h=null,f=0,m=null,p=null;function g(){u.hide(),a.visible=!1,delete t.dataset.plot}function y(k){return as(r(),k,d?.length||0)}function S(k){if(!k){g();return}const D=r(),P=y(k),L=(P[0]!==9||D.type>=3)&&I1(P,D.level,n,i);return a.visible=!0,a.position.copy(k),a.scale.setScalar(P[4]),a.material.color.set(L?P[0]?15335380:16759408:16736595),t.dataset.plot=L?"valid":"invalid",L&&P[0]&&!d?u.show(P,n,D.level):u.hide(),L}function v(k){S(k);const D=r(),P=d.length;if(D.specimen===9&&D.type<3||(h(k),P===d.length))return;const L=performance.now();(!m||L-f>=100)&&(m=D.garden.concat(d),c(m),f=L)}function M(k,D){d||(p=k.pointerId,t.setPointerCapture(p),t.dataset.edit="garden",d=[],h=vp(r(),n,P=>d.push(P),i),m=null,v(D))}function x(k,D){d?k.pointerId===p&&v(D):S(D)}function z(k,D=!1){if(!d||k&&k.pointerId!==p)return;const P=d;if(delete t.dataset.edit,d=p=h=m=null,g(),!!P.length){if(D){c(r().garden);return}l({garden:r().garden.concat(P)})}}return{start:M,move:x,hide:g,end:z,get active(){return!!d}}}const{cos:En,sin:Vo,PI:bi}=Math;function lr(e,t=!1){const a=[],s=[],o=[],n=(f,m)=>Je(f,m,1104)/4294967296;function r(f,m,p,g,y=1){return a.push(f,m,p),s.push(g[0]*y,g[1]*y,g[2]*y),a.length/3-1}function c(f,m,p,g){o.push(f,m,p,p,m,g)}const l=[.32,.42,.18],i=[.91,1,.62],u=[1.26,.76,.35];function d(f,m,p,g,y,S){return r(En(f)*m-Vo(f)*p,g,Vo(f)*m+En(f)*p,y,S)}if(e==="fern")for(let f=0;f<8;f++){const m=f*2.399963+n(f,3)*.51,p=(f+.5)/8,g=.19+.42*p+.09*n(f,6),y=.72-.56*p+.21*n(f,7),S=n(f,8)*.21-.11,v=.64+.49*n(f,9);let M,x;for(let z=0;z<=10;z++){const k=z/10,D=.041*p+g*k*(.23+.77*k),P=-.087+(y+.087)*k+k*(1-k)*(.53+.84*p),L=Math.sin(3*k)*S,F=.005+.005*(1-k),b=(.25+1.05*k)*v,w=d(m,D,L-F,P,i,b),C=d(m,D,L+F,P,i,b*1.14);if(z&&c(M,x,w,C),z>2){const A=.104*Vo(bi*(k-.21)/.85)**.72;for(const T of[-1,1]){const E=d(m,D+.039,L+T*A,P+.022+T*S*.42-.059*k*k,i,b*(1.17+.12*T)),_=d(m,D-.001,L+T*(A*.63),P+.011+T*S*.24-.057*k*k,i,b);T<0?c(M,w,_,E):c(C,x,E,_)}}M=w,x=C}}else if(e==="sedge"){for(let m=0;m<30;m++){if(t&&m%4===2)continue;const p=2.39996*m+n(m,1)*.84,g=(m+.45)/30,y=.68+.48*n(m,2),S=y*(.73-.71*g**1.65),v=(.044+(.28+.26*n(m,3))*g)*y,M=g*(.52+.54*n(m,9))*(1.15-g*.53),x=.63+n(m,4)*.79,z=.0053+.0059*n(m,12),k=g>.84||g>.6&&n(m,25)>.72?u:i,D=.065*g*(n(m,7)-.45),P=n(m,15)*.71+.28,L=t?3:g<.32?4:g>.64?7:6;let F,b,w;for(let C=0;C<=L;C++){const A=C/L,T=A+g*.076*Vo(2*bi*A),E=-.052*(1-T)+S*T+M*1.94*T*(1-T),_=.026+g*.092+v*(.1*T+.9*T*T),q=z*(1-.82*T**3)*(t?1.31:1),$=.038*Vo(p+3.1*T)*T+D,U=x*(.057+1.07*T+.33*Vo(2.83*T));if(C===L){const oe=d(p,_,$,E,k,U*1.37);b===void 0?o.push(F,w,oe):o.push(F,b,oe,b,w,oe);continue}const O=Vo(p+T*3.2)*.7,Q=d(p,_-q*O,$-q,E-q*O,k,U*.46),se=d(p,_+q*O,$+q,E+q*O,k,U*1.65);if(!t&&m%2===0&&g<.87){const oe=d(p,_-q*P,$,E+q*.24,k,U*1.17);C&&(c(F,b,Q,oe),c(b,w,oe,se)),b=oe}else C&&c(F,w,Q,se);F=Q,w=se}}for(let m=0;m<3;m++){const p=m*2.42+n(m,6),g=.68+.33*n(m,7),y=.056+.087*n(m,8);let S,v;for(const[M,x,z,k]of[[-.06,.004,l,.4],[.44,.0035,i,.68],[.79,.0032,i,.97],[.814,.012,u,.46],[.855,.0138,u,.81],[.91,.0131,u,.55],[.968,.011,u,.74],[1,.002,u,1.31]]){const D=y*(.37+.12*M+M*M),P=d(p,D,-x,g*M,z,k*.88),L=d(p,D,x,g*M+.001,z,k*1.24);S!==void 0&&c(S,v,P,L),S=P,v=L}}}else if(e==="aster")for(let f=0;f<6;f++){let w=function(C,A,T,E,_=1){const q=C/F*2*bi+m,$=En(q)*P*A,U=Vo(q)*P*A;return r(y+$,p+$*v+U*.32*En(m)+P*T,S+U,E,_)};const m=f*2.399+n(f,3)*.52,p=.25+.22*n(f,7),g=.068+.21*n(f,8),y=g*En(m),S=g*Vo(m),v=n(f,1)-.5,M=[.12,.24,.055];let x,z;for(const C of[-.14,.42,1]){const A=g*(.41+.59*C),T=.006-.002*C,E=d(m,A,-T,p*C,M,.72+.5*C),_=d(m,A,T,p*C,M,.73+.42*C);if(C>0&&c(x,z,E,_),C===.42)for(const q of[-1,1]){const $=d(m,A+.028,.098*q,p*(.78+q*.12),M,1.3),U=d(m,A+.01,.055*q,p*.51,M,1.1);o.push(E,_,U,U,_,$)}x=E,z=_}const k=[1.21,.48,.032],D=[1.16,1.18,1.33],P=.032+.022*n(f,5),L=r(y,p+.01,S,k,1.16),F=9+f%3,b=[];for(let C=0;C<F;C++){b.push(w(C,.33,.083,k,.71+.36*n(f,C)));const A=.86+.21*n(f,C+1),T=-.23+.32*n(f,C+2),E=w(C,.22,.06,D,.53),_=w(C-.47,A*.76,.25*T,D,1.18),q=w(C+.48,A*.76,.28*T,D,.97),$=w(C-.28,A,T,D,1.26),U=w(C+.27,A,T-.032,D,1.32);o.push(E,q,_,_,q,$,$,q,U)}for(let C=0;C<F;C++)o.push(L,b[(C+1)%F],b[C])}else throw Error("Specie di sottobosco assente");const h=new it;return h.setAttribute("position",new Le(a,3)),h.setAttribute("color",new Le(s,3)),h.setIndex(o),h.computeVertexNormals(),h}const Nh="void main(){gl_Position=vec4(position.xy,0.,1.);}",of=`
uniform highp sampler2D plane;
uniform vec2 size;
uniform vec4 glass;
float dist(float z){return glass.z*glass.w/(glass.w+(glass.z-glass.w)*z);}
float zread(ivec2 p) {return texelFetch(plane,clamp(p,ivec2(0),ivec2(size)-1),0).r;}
`,jh=of+`
uniform float localOcclusion;
// Use the shorter of the one-sided derivatives to avoid tilting the
// normal at a silhouette. UVs, the eye and the projection use one basis.
vec3 slope(ivec2 p,ivec2 d,vec3 ray,vec2 pitch,float o){
 float a=dist(zread(p+d)), b=dist(zread(p-d));
 // On the edge use the in-frame derivative. The duplicated pixel
 // outside the lens must not compete with the true surface.
 bool left=any(greaterThanEqual(p+d,ivec2(size)))||
   (all(greaterThanEqual(p-d,ivec2(0)))&&abs(a-o)>abs(b-o));
 float h=left?b:a;
 return ray*((h-o)*(left?-1.:1.))+vec3(pitch*h*vec2(d),0.);
}
void main() {
 ivec2 p=ivec2(gl_FragCoord.xy);
 float Z=zread(p);
 gl_FragColor=vec4(0.);
 if(Z>=.999999)return;
 vec2 pitch=glass.xy*2./size;
 vec3 ray=vec3(gl_FragCoord.xy*pitch-glass.xy,-1.);
 float o=dist(Z);
 vec3 a=slope(p,ivec2(1,0),ray,pitch,o);
 vec3 b=slope(p,ivec2(0,1),ray,pitch,o);
 vec3 normal=normalize(cross(a,b));
 float metres=pitch.y*o;
 float radius=min(86.,mix(1.27,1.03,localOcclusion)/metres);
 // A fixed subpixel phase per pixel and no temporal history. The fine
 // root of the spiral survives when the plate fits entirely on screen.
 float phase=fract(52.982*.9987*fract(dot(vec2(p),vec2(.06711056,.00583715))));
 vec2 sp=vec2(cos(6.2831853*phase),sin(6.2831853*phase));
 float shade=0.;
 // Interleave the radial strata between adjacent pixels. Each pair
 // covers the original sixteen radii, with independent azimuths. Keep
 // full-resolution geometry, receiver normals and bilateral rejection.
 float alternate=float((p.x+p.y)&1);
 for(int i=0;i<8;i++){
   float f=(float(i)*2.+.51+alternate)/16.;
   vec2 offset=clamp(round(sp*(1.+radius*f*f)),-vec2(p),size-vec2(p)-1.);
   float sampleZ=dist(texelFetch(plane,p+ivec2(offset),0).r);
   vec3 path=ray*(sampleZ-o)+vec3(pitch*offset*sampleZ,0.);
   float d2=dot(path,path);
   float vis=clamp(1.-d2*.408,0.,1.);
   float angle=(dot(normal,path)-.16*metres)*inversesqrt(d2+.000046);
   shade+=max(0.,angle-.067)*vis*vis;
   sp=mat2(-.737368879,.675490294,-.675490294,-.737368879)*sp;
 }
 gl_FragColor=vec4(min(1.,shade*.275),0.,0.,1.);
}
`,Ih=of+`
uniform sampler2D lit,shade;
uniform float power, localOcclusion;
float neighbor(ivec2 p,ivec2 d,float self,float z,float metric){
 ivec2 x=clamp(p+d,ivec2(0),ivec2(size)-1);
 float q=abs(dist(zread(x))-z)*metric;
 float k=1./(1.+q*q);
 return (texelFetch(shade,x,0).r-self)*k;
}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);
 vec4 colour=texelFetch(lit,p,0);
 float depth=zread(p);
 if(depth<.999999){
   float center=texelFetch(shade,p,0).r;
   float z=dist(depth),metric=.51/(glass.y*2.*z/size.y);
   float sum=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      if(i!=0||j!=0)sum+=neighbor(p,ivec2(i,j),center,z,metric);
   }
   float recessed=center+sum*.10;
   if(localOcclusion>.5)recessed=clamp(1.22*recessed,.0,.86);
   // Let very bright lamps stay emissive. Sky/background alpha and the
   // resolved depth must stay exact for Snell, occlusion picks and focus.
   float luminous=smoothstep(.72,1.,dot(colour.rgb,vec3(.32,.55,.13)));
   colour.rgb*=1.-power*(1.-.86*luminous)*vec3(.868,.898,.92)*recessed;
 }
 gl_FragColor=colour;
}
`;function $h(e){const t=new $e(1,1,{depthBuffer:!1}),a=new $e(1,1,{depthBuffer:!1,format:Ao}),s={plane:{value:e.depthTexture},size:{value:new yo},glass:{value:new Tt},lit:{value:e.texture},shade:{value:a.texture},localOcclusion:{value:0},power:{value:1}},o=new Pt(2,2),n=i=>{const u=new De(o,new je({vertexShader:Nh,fragmentShader:i,uniforms:s,depthWrite:!1,depthTest:!1}));return u.frustumCulled=!1,u},r=n(jh),c=n(Ih);function l(i,u,d,h=!1){if(s.localOcclusion.value=h?1:0,!(d>0))return e.texture;const f=e.width,m=e.height,p=u.projectionMatrix.elements;return a.setSize(f,m),t.setSize(f,m),s.size.value.set(f,m),s.glass.value.set(1/p[0],1/p[5],u.near,u.far),s.power.value=d,i.setRenderTarget(a),i.render(r,u),i.setRenderTarget(t),i.render(c,u),t.texture}return l.dispose=()=>{t.dispose(),a.dispose(),o.dispose(),r.material.dispose(),c.material.dispose()},l}function Vh(e,t){let a,s=[],o=0;const n={value:e.depthTexture},r={value:0},c=new yo,l=new yo,i={value:0},u={value:0},d=()=>new je({transparent:!0,depthWrite:!1,depthTest:!1,blending:pl,blendSrc:bn,blendDst:Uf,blendSrcAlpha:Vf,blendDstAlpha:bn,uniforms:{plate:n,patina:{value:t},size:{value:c},clip:{value:l},amount:r,wet:i,glow:u},vertexShader:`
    attribute vec4 here,axes;
    attribute vec2 feature;
    attribute vec3 tint;
    varying vec3 pigment;
    varying vec2 ground;
    uniform float wet;
    varying vec2 offset;
    varying vec3 profile,segment;
    void main(){
      mat2 spin=mat2(axes.z,-axes.w,axes.w,axes.z);
      vec3 eye=cameraPosition-here.xyz;
      vec2 relative=eye.xz*spin;
      // Specular image between the support and the viewer is the
      // intersection of the ray to the mirrored feature with the slab.
      float lift=feature.x*smoothstep(.04,.31,eye.y)*step(.001,wet);
      float reach=lift/max(.115,eye.y+lift);
      float distanceLimit=dot(tint,tint)>.0?4.8:1.26;
      vec2 end=relative*min(reach,distanceLimit/max(.01,length(relative)))/axes.xy;
      float bottom=feature.y/max(.115,eye.y+feature.y);
      segment=vec3(end,clamp(bottom/max(.0001,reach),0.,1.));
      offset=.5*end+position.xy*(vec2(1.)+.5*abs(end));
      vec2 point=here.xz+spin*(offset*axes.xy);
      vec4 d=modelViewMatrix*vec4(point.x,here.y,point.y,1.);
      gl_Position=projectionMatrix*d;
      profile=vec3(-d.z,here.w,clamp(dot(tint,vec3(100.)),0.,1.));
      pigment=tint;
      ground=point;
    }
    `,fragmentShader:`
    uniform highp sampler2D plate;
    uniform sampler2D patina;
    varying vec3 pigment;
    varying vec2 ground;
    uniform vec2 size,clip;
    uniform float amount,wet,glow;
    varying vec2 offset;
    varying vec3 profile,segment;
    void main(){
      // The image of each light falls on the slab between its vertical
      // projection and the camera. Two scales of roughness break the
      // light into streaks and little glints in world coordinates.
      vec2 q=offset;
      float grain=1.;
      if(profile.z>.0){
        vec3 fleck=texture2D(patina,ground*.78).rgb-.5;
        vec3 rough=texture2D(patina,ground*.111).rgb-.5;
        q+=.46*rough.xy+.64*fleck.xy;
        grain=clamp(.219+1.47*rough.b+1.54*fleck.r+.97*fleck.b,0.,1.63);
      }
      float r2=dot(offset,offset);
      float along=clamp(dot(q,segment.xy)/max(.0001,dot(segment.xy,segment.xy)),segment.z,1.);
      vec2 path=q-along*segment.xy;
      float err=dot(path,path);
      if(min(r2,err)>=1.)discard;
      float z=texelFetch(plate,clamp(ivec2(gl_FragCoord.xy),ivec2(0),ivec2(size)-1),0).r;
      float depth=clip.x*clip.y/(clip.y+(clip.x-clip.y)*z);
      float e=clamp(.015+profile.x*.00065,.015,.057);
      float lit=1.-smoothstep(.26*e,e,abs(profile.x-depth));
      float shape=max(0.,1.-r2);
      float alpha=shape*shape*profile.y;
      float energy=smoothstep(.001,.12,dot(segment.xy,segment.xy))*wet;
      float falloff=max(0.,1.-err);
      float refl=falloff*falloff*energy;
      alpha+=.52*refl*profile.y*(1.-alpha)*(1.-.56*along);
      vec3 lamp=pigment*refl*(.36+falloff*falloff)*grain*glow;
      gl_FragColor=lit*vec4(lamp,amount*alpha);
    }
    `}),h=new ne;function f(g){s.length=0;for(const v of g.values()){const M=v.userData.pads;if(!M)continue;const x=v.rotation.y,z=Math.cos(x),k=Math.sin(x);for(const[D,P,L,F,b,w,C,A,T,E,_,q,$]of M)h.set(D,P,L).applyMatrix4(v.matrixWorld),s.push(h.x,h.y,h.z,A,F,b,w*z-C*k,w*k+C*z,T,E,_,q,$)}if(!s.length){p();return}const y=s.length/13;if(!a||y>o){p();const v=new uo;v.setAttribute("position",new Le([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),v.setIndex([0,2,1,0,3,2]),o=ct.ceilPowerOfTwo(y);const M=new vl(new Float32Array(o*13),13);v.setAttribute("here",new co(M,4,0)),v.setAttribute("axes",new co(M,4,4)),v.setAttribute("feature",new co(M,2,8)),v.setAttribute("tint",new co(M,3,10)),a=new De(v,d()),a.frustumCulled=!1}a.geometry.instanceCount=y;const S=a.geometry.attributes.here.data;S.array.set(s),S.needsUpdate=!0}function m(g,y,S,v,M,x){if(i.value=v,u.value=x*(1-ct.smoothstep(M,.01,.76)),!a||!S&&!(v&&u.value))return;const z=g.autoClear;r.value=S,l.set(y.near,y.far),c.set(e.width,e.height);try{g.autoClear=!1,g.render(a,y)}finally{g.autoClear=z}}function p(){a&&(a.geometry.dispose(),a.material.dispose(),o=0,a=null)}return{draw:m,update:f,dispose:p}}const{min:s0,max:r0}=Math;function Uh(e){const t=e.attributes.position,a=e.userData.buds.map(([n,,r])=>[n,r]);for(let n=0;n<t.count;n++)a.push([t.getX(n),t.getZ(n)]);a.sort(([n,r],[c,l])=>n-c||r-l);function s(){const n=[];for(const r of a){for(;n.length>1;){const[c,l]=n.at(-2),[i,u]=n.at(-1);if((i-c)*(r[1]-l)>(u-l)*(r[0]-c))break;n.pop()}n.push(r)}return n.pop(),n}const o=s();return a.reverse(),o.concat(s())}function Wh(e,t,a){const s=[];for(let o=a;o<e.length;++o){const n=e[o]?.matrices,r=t[o];if(!(!n||!r?.[6]))for(let c=0;c<n.length;c+=16){const l=n[c+12],i=n[c+13],u=n[c+14],d=n[c+5],h=.135+.074*d;let f=l,m=u,p=l,g=u;for(const[y,S]of r[6]){const v=l+n[c]*y+n[c+8]*S,M=u+n[c+2]*y+n[c+10]*S;f=s0(f,v),m=s0(m,M),p=r0(p,v),g=r0(g,M)}s.push([f-h,i+d*.175,m-h,p+h,i+d*r[4]+h,g+h]),s.push([l-h,i-.035,u-h,l+h,i+d*.47,u+h])}}return s}function Bh(e){const a=3*da,s=new Float32Array(1024*a*4);for(let n=0;n<da;n++){const r=e[St+n].userData.shoots;if(r.length>1024*3*4)throw Error("Troppe punte nel prototipo.");s.set(r,n*3*1024*4)}const o=new no(s,1024,a,vn,Va);return o.needsUpdate=!0,{value:o}}function Oh(e,t,a,s,o,n){o.shootFrames=Bh(t);const r=new Ko;e.add(r);const c=new Map,l=new Map,i=[],u=new $t,d=new Sr,h=new Ia,f=Array.from({length:da},()=>[]),m=new Uint32Array(4),p=Array.from({length:da},(F,b)=>Eh(t[St+b],b)),g=new $t,y=new Ia,S=Array.from({length:da},()=>[]);let v=-1,M=!1,x=-1,z=-1;function k(F,b,w,C,A){const T=F*12+(b+1)*2+Number(w);let E=l.get(T);if(E&&E.getAttribute("shootStart").count<C&&(E.dispose(),E=null),!E){E=tf(un(F),Math.max(0,b),w);const _=new Float32Array(E.attributes.position.count*3);for(let q=0;q<_.length;q+=3)_[q]=F,_[q+1]=A,_[q+2]=b===1?1:b>=3?4:2;E.setAttribute("shootLayout",new _t(_,3)),E.setAttribute("shootStart",new Ct(new Float32Array(C),1,!1,A).setUsage(mt)),l.set(T,E)}return E}function D(F,b,w){const C=6*F+b+1,A=b<0,T=b>=2?p[F].width:Il(t[St+F]);b>=2&&(w*=p[F].bounds.length);let E=c.get(C);const _=E&&E.instanceMatrix.count>=w?E.instanceMatrix.count:Math.max(16,Math.ceil(w*1.17)),q=k(F,b,M&&un(F)===4,_,T);(!E||E.instanceMatrix.count<w)&&(E&&(r.remove(E),E.dispose()),E=new yn(q,s.terminals,_),E.instanceMatrix.meshPerAttribute=T,E.instanceColor=new Ct(new Float32Array(3*_),3,!1,T),E.instanceMatrix.setUsage(mt),E.instanceColor.setUsage(mt),E.customDepthMaterial=s.terminalShadow,E.layers.set(A?2:1),E.frustumCulled=!1,E.castShadow=!1,E.receiveShadow=!0,E.count=0,E.raycast=()=>{},c.set(C,E),r.add(E)),E.geometry=q;const $=un(F),U=o.leafMass.value<=0||$!==1&&$!==5&&o.season.value===4||$===4&&o.season.value===1&&o.blossom.value<=0;return q.setDrawRange(0,U?q.userData.woodEnd:q.index.count),E.visible=!0,E}function P(F,b,w,C=0){const A=F.count/F.instanceMatrix.meshPerAttribute;F.geometry.attributes.shootStart.array[A]=C;const T=b.instanceMatrix.array,E=b.instanceColor.array;F.instanceMatrix.array.set(T.subarray(w*16,w*16+16),A*16),F.instanceColor.array.set(E.subarray(w*3,w*3+3),A*3),F.count+=F.instanceMatrix.meshPerAttribute}function L(F,b,w,C){r.visible=C;const A=o.season.value>=2,T=(o.leafMass.value<=0?1:0)|(o.blossom.value<=0?2:0);if(!C){v=-1;return}const E=b!==v||T!==x||A!==M||o.season.value!==z;if(!w&&!E)return;v=b,x=T,z=o.season.value,M=A,E&&(i.length=0);for(const[oe,te]of c)!E&&oe%6===0||(te.visible=!1,te.count=0);F.updateMatrixWorld(),u.multiplyMatrices(F.projectionMatrix,F.matrixWorldInverse),d.setFromProjectionMatrix(u),m.fill(0);const _=.5*o.res.value.y*F.projectionMatrix.elements[5],q=F.matrixWorldInverse.elements,$=oe=>-(q[2]*oe.x+q[6]*oe.y+q[10]*oe.z+q[14]);let U=0,O=0,Q=0;for(let oe=0;oe<da;oe++){const te=a[St+oe];if(!te?.count)continue;const re=te.count,{bounds:ue,width:W}=p[oe],G=[],X=(Y,H,ve=0)=>{const ae=G[Y]??=D(oe,Y,re);P(ae,te,H,ve),U+=ae.instanceMatrix.meshPerAttribute*ae.geometry.drawRange.count/3};if(E){const Y=D(oe,-1,re);i.push(Y);for(let H=0;H<re;H++)P(Y,te,H);f[oe]=new Int8Array(re).fill(-1),S[oe]=new Uint8Array(re*ue.length)}const J=te.instanceMatrix.array;for(let Y=0;Y<re;Y++){const H=Y*16,ve=J[H+5],ae=h.center.set(J[H+12],J[H+13]+.61*ve,J[H+14]);if(h.radius=.91*Math.max(ve,Math.hypot(J[H],J[H+2]),Math.hypot(J[H+8],J[H+10])),!d.intersectsSphere(h))continue;const pe=$(ae),ie=_*ve/Math.max(1,pe-.18*h.radius),be=f[oe][Y],Me=xe=>be>=xe?.9:1,qe=ie>1024*Me(3)?3:ie>484*Me(2)?2:ie>221*Me(1)?1:0;if(f[oe][Y]=qe,m[qe]++,qe<2){X(qe,Y);continue}g.fromArray(J,H);for(let xe=0;xe<ue.length;xe++){if(y.copy(ue[xe]).applyMatrix4(g),!d.intersectsSphere(y))continue;const et=Y*ue.length+xe,Z=_*ve/Math.max(1,$(y.center)-y.radius*.4),Ae=Z>(S[oe][et]?942:1050),Ge=Ae&&!M&&un(oe)===4&&Z>(S[oe][et]===2?2140:2400);S[oe][et]=Ge?2:Number(Ae),Ae&&(O+=W),Ge&&(Q+=W),X(Ge?4:Ae?3:2,Y,xe*W)}}}for(const[oe,te]of c)!E&&oe%6===0||!te.visible||(te.instanceMatrix.needsUpdate=te.instanceColor.needsUpdate=!0,oe%6>=3&&(te.geometry.attributes.shootStart.needsUpdate=!0));const se=m.join(",");n.dataset.crowns!==se&&(n.dataset.crowns=se),n.dataset.twigTriangles=String(U),n.dataset.closeShoots=String(O),n.dataset.petalShoots=String(Q)}return{select:L,casters:i}}const{cos:nl,sin:Hn,PI:Hh,sqrt:Gh}=Math,Ma=(e,t,a,s)=>new ne(e.x+nl(t)*a,e.y+s,e.z+Hn(t)*a);function Yh(e,{tube:t,roots:a,sprig:s,rand:o}){const n=new Qe([4678446,5336634,6125361][e]),r=()=>o()-.5,c=[.24,.054,-.193][e],l=[.064,-.085,.1][e],i=p=>new ne(p*c+l*Hn(p*Hh*1.72)+.024*Hn(p*12),e===2&&p>0?p+.336*Math.min(p/.235,(.907-p)/.672):p,.037*Hn(p*11.7)+p*(.03*e-.03)),u=[-.093,0,.088,.186,.235,.302,.388,.445,.527,.576,.683,.732,.787,.829,.88,.907].map(i);t(u,.046,.0063,12,1.24,!0),a(.047,u[2]);const d=o()*6.28;function h(p,g,y,S,v){const M=.075*r()+.07*S;for(let x=0;x<9;x++){const z=g+x*2.39996+.17*r(),k=.894*y*Gh((x+.25)/9),D=(.813-.041*x+r()*.208)*y,P=Ma(p,z,k,D);P.x+=nl(g)*y*.36,P.z+=Hn(g)*y*.36,P.y+=M*k,s(p,P,z,y*1.066,.17+o()*.45,-.009*o(),n,v*(1.198-.026*x+.514*r()))}}function f(p,g,y,S,v){for(let M=0;M<3;M++){const x=g+(M-1)*1.865+r()*.55,z=y*(.57+o()*.41),k=Ma(p,x,z,y*(M===1?.46:.28)*(.45+o()));t([p,k],.0041,.0024,4,.9),h(k,x,y*(.71+.28*o()),S,v)}}const m=[4,5,6,7,8,9,10,11,12,13,14];for(let p=0;p<m.length;p++){const g=m[p],y=u[g],S=y.y;let v=d+p*2.39996+r()*.49;const M=nl(v)*c,x=(.545-.45*(e===2?S*.82:S)+r()*.13)*(1-M*.47),z=Ma(y,v-.48*r(),x*.41,.029+r()*.111),k=Ma(z,v+.39*r(),x*.33,.018+r()*.069),D=Ma(k,v+r()*.56,x*.24,.039+x*.073+r()*.042),P=.021*(1.18-.92*S),L=.126-.041*S;t([y,z,k,D],P,.0035,6,1.2);const F=p%2?-1:1,b=v+F*(.62+o()*.83),w=Ma(z,b,x*.285,.044+r()*.063),C=Ma(w,b+r()*.42,x*.185,.018+r()*.03);t([z,w,C],P*.62,.0034,5,1.08),f(D,v,L,S,1.85+o()*.55),f(C,b,L*(.77+.22*o()),S,1.85+o()*.5),p<4&&f(k,v-1.6*F,.093,S,1.94)}f(u.at(-1),d,.088,1,2.38)}const{sin:At,cos:ca,min:on,max:yi,pow:wi,sqrt:Xh,PI:Uo,floor:Tn}=Math,Ze=(e,t,a=0)=>new ne(ca(e)*t,a,At(e)*t),i0=new ne(0,1,0),Zh=[8611915,7755844,8415064,8479569,7492673,8548962];function Kh(e){const t=1+Tn(e/Jo),a=t===1;let s=Je(e,234,895);const o=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296,n=()=>o()-.5,r=[],c=[],l=[],i=[],u=[],d=[],h=[];let f=0;const m=new Qe(Zh[t]);function p(P,L,F,b,w,C,A,T){r.push(P.x,P.y,P.z),c.push(L.x,L.y,L.z),l.push(F.r*b,F.g*b,F.b*b);const E=.085;C=(t===4?.529:0)+C*.471,i.push((w%4+E+(1-2*E)*C)*.25,1-(Tn(w/4)+E+(1-2*E)*A)*.25),d.push(T),h.push(t,f)}function g(P,L,F,b,w,C=!1){const A=t===5,T=A&&P.length>2,E=A&&!C&&L>.005?1.19:1;T&&(P=new N0(P).getPoints((P.length-1)*(C?4:3)),b+=C?6:2);let _=0;for(let O=1;O<P.length;O++)_+=P[O].distanceTo(P[O-1]);t===5&&(f=Math.max(4,Math.round(14*Math.pow(L/.046,.67))));const q=t===5?.715:t===4?.985/Math.max(.018,_):1.08;let $=null,U=0;for(let O=0;O<P.length;O++){const Q=P[O],se=P[on(O+1,P.length-1)].clone().sub(P[yi(0,O-1)]).normalize();$||($=y(se,i0)>.94?new ne(1,0,0):i0.clone()),$.addScaledVector(se,-$.dot(se)).normalize();const oe=new ne().crossVectors(se,$),te=O/(P.length-1);O&&(U+=Q.distanceTo(P[O-1]));const re=t===4&&!C&&P.length===5,ue=re?U/yi(1e-6,_):te,G=(re&&O===1?1.12:T?1+(E-1)*Math.exp(-((U/L-1.6)**2)*.75):1)*(F+(L-F)*wi(1-ue,C?1.27:.95)),X=r.length/3;for(let J=0;J<=b;J++){const Y=2*Uo*(J%b)/b,H=$.clone().multiplyScalar(ca(Y)).addScaledVector(oe,At(Y)),ve=T?.979+.038*At(5*Y+11*U)+.057*At(3*Y-6*U)+.021*ca(8*Y+U*41):.98+.116*At(J%b*13.97+O*.31),ae=C?1+yi(0,1-7*Q.y)*(A?.022+.263*At(3*Y)**4:.18+.62*At(3*Y)**4):1,pe=Q.clone().addScaledVector(H,G*ae*ve);if(p(pe,H,m,w*ve*(.72+.35*te),15,J/b,on(.997,U*q),-1),O&&J<b){const ie=X+J,be=ie-b-1;u.push(be,be+1,ie,ie,be+1,ie+1)}}}}function y(P,L){return Math.abs(P.dot(L))}const S=[],v=[],M=[];function x(P,L,F,b,w,C,A,T){f=Je(S.length/16,e,947)/4294967296;const E=o(),_=L.clone().sub(P),q=_.clone().normalize(),$=Ze(F+Uo/2,1);$.addScaledVector(q,-$.dot(q)).normalize(),$.applyAxisAngle(q,a?w:w+E*Uo*2);const U=t===5?(.365+.18*o())*b:(a?.077:.127)*(.86+.28*o())*(a?on(1.38,.54+b*10):on(1.15,.62+b*7.7)),O=T*(.37+.63*on(1,L.y+1.6*(L.x**2+L.z**2)));S.push(P.x,P.y,P.z,f,_.x,_.y,_.z,C,$.x,$.y,$.z,U,A.r*O,A.g*O,A.b*O,t),v.push([L.x,L.y,L.z,f]),M.push(L)}function z(P,L){const F=6+Tn(3*o());for(let b=0;b<F;b++){const w=2*Uo*b/F+o()*.16,C=.043+.047*o();if(t===5){const A=.32*n(),T=.007*(1+At(w*3)),E=Ze(w+A,C*.89,.024+T),_=Ze(w-A*.47,C*1.35,.014);if(g([L,Ze(w,C*.47,.041).addScaledVector(L,.19),E,_,Ze(w+A,C*1.68,-.004),Ze(w+A*.42,C*1.9,-.088)],P*(.55+.1*ca(w)),.0016,8,1.08),b%2===0){const q=w+(b%4===0?-.34:.41);g([E,Ze(q,C*1.22,.016),Ze(q+A,C*1.51,.005),Ze(q,C*1.65,-.049)],P*.239,.0017,6,1)}continue}g([new ne(0,.08,0),Ze(w,C*.36,.02),Ze(w+.18*n(),C*.71,-.021),Ze(w,C,-.124)],P*.59,.002,5,.86)}}const k=[];if(t===5)Yh(e%Jo,{tube:g,roots:z,sprig:x,rand:o});else if(a){const P=.1+.16*o(),L=.18*n(),F=.18*n(),b=T=>new ne(T*L+At(Uo*T)*F*.18,T,T*F);for(let T=-1;T<=16;T++)k.push(b(T/16));g(k,.019,.0012,9,1.13,!0),z(.022);const w=new Qe([4417349,4351830,5073212][e%3]),C=Uo*2*o();let A=2*Uo*o();for(let T=0;T<14;T++){const E=4+Tn(3.2*o());for(let _=0;_<E;_++){A+=2*Uo/E+n()*.35;const q=(T+.75*o())/14,$=b(P+(.994-P)*q),U=(.025+.186*wi(1-q,.83))*(.64+.56*o())*(1+ca(C-A)*.16),O=(-.14+.65*q*q+.36*n())*U,Q=$.clone().add(Ze(A+.1*n(),.55*U,O*.55-.058*U)),se=$.clone().add(Ze(A,U,O)),oe=.012+.239*U,te=w.clone().lerp(new Qe(9742676),.17*o()+.135*q).multiplyScalar(.82+o()*.61);T<10&&g([$,Q,se],.0068*(1-.63*q),.001,3,.84),x($,se,A,oe,n(),-.035*U,te,.76+.42*q);for(let re=0;re<5;re++){const ue=.24+re*.127,W=ue<.55?$.clone().lerp(Q,ue/.55):Q.clone().lerp(se,(ue-.55)/.45),G=(re%2?1:-1)*(.59+o()*.69),X=(.33+o()*.28)*(U+.048)*(1-.4*ue),J=W.clone().add(Ze(A+G,X,X*(n()-.32+.53*q)));x(W,J,A+G,.013+.37*X,.96*n()+.21*G,X*.09,te,.79+.37*q+.21*o())}}}for(let T=0;T<8;T++){const E=2.4*T,_=b(.918+.04*o());x(_,_.clone().add(Ze(E,.026,.067+o()*.024)),E,.023,.8*n(),0,w,1.45)}}else{const P=t===3,L=t===4,F=new Qe((P?[14508071,12137239,12996124]:L?[16772585,16775154,16770791]:[7440196,4879938,7373642])[e%3]),b=t===2,w=2*Uo*o(),C=b?.12:.29,A=b?.83:.71;for(let T=-1;T<=10;T++){const E=T/10;k.push(Ze(w+.5*At(E*8)+n()*.24,C*(E*.59+.07*At(8*E)),E*A))}g(k,b?.029:.038,.004,10,1.12,!0),z(b?.027:.035);for(let T=0;T<11;T++){const E=T/11,_=2.4*T+w+n()*.51,q=k[1+Tn((.285+.707*E)*10)],$=(b?.265:P?.431:.412)*(.73+.47*o())*(1-.31*E),U=b?.29+.12*o()-.24*E:.15+.21*o()-.126*E,O=[q];for(let Q=1;Q<=4;Q++){const se=Q/4,oe=Ze(_+.19*n()+.116*At(se*3.4+T),$*wi(se,1.26),U*(.42*se+.58*Xh(se))+.037*n());O.push(q.clone().add(oe))}if(L){const Q=[O[0]];for(let se=1;se<O.length;se++){const oe=O[se-1],te=O[se],re=O[Math.max(0,se-2)],ue=O[Math.min(O.length-1,se+1)];Q.push(oe.clone().lerp(te,.5).multiplyScalar(1.125).addScaledVector(re,-.0625).addScaledVector(ue,-.0625).add(Ze(_+1.6,.005*At(se+T*13.4),.004*ca(se*3.4+T))),te)}g(Q,(.026-.014*E)*(1+.33*n()),.0046,8,1.08)}else g(O,(.021-.012*E)*(1+.33*n()),.0018,6,1);for(let Q=0;Q<5;Q++){const se=O[1+on(3,Q)],oe=_+(Q%2?1:-1)*(.58+o()*.96)*(Q===4?.31:1),te=(b?.111:.18)*(.64+.81*o()),re=se.clone().add(Ze(oe,te,te*(.23+.71*o()))),ue=se.clone().lerp(re,.54).add(Ze(oe+1.76,.04*n(),-.02)),W=L?ue.clone().lerp(re,.5).add(Ze(oe+1.6,.0062*At(17*T+3.1*Q),.0068*ca(T*2.7+Q*4))):null;g(L?[se,se.clone().lerp(ue,.32).add(Ze(oe+1.6,.004*ca(T+Q*6),.003*At(T+Q))),ue,W,re]:[se,ue,re],L?.008:.0066,L?.0025:.0012,L?6:4,1.19);const G=F.clone().lerp(new Qe(L?16772838:P?16361256:11975011),.41*o()).multiplyScalar(.92+.41*o()),X=L?13:9;for(let J=0;J<X;J++){const Y=J/X,H=oe+2.4*J+n()*.53,ve=(P?.058:.077)*(.12+1.38*Y),ae=(b?.104:P?.124:.123)*(.56+.76*o()),pe=J===X-1?.99:.036+.946*(J+o()*.73)/X,ie=L?pe<.5?ue.clone().lerp(W,pe*2):W.clone().lerp(re,pe*2-1):ue.clone().lerp(re,pe),be=ie.clone().add(Ze(H,ae,ve-.061+o()*.05));x(ie,be,H,ae*(.414+.19*o()),n()*3.08,ae*(.059+.39*n()),G,(L?.91:.93)+.19*Y+.29*E)}}}}if(!a)for(let P=0;P<M.length;P++){const L=M[P];let F=0;for(let w=0;w<M.length;w++){const C=M[w],A=C.y-L.y;if(A<-.03||A>.32||P===w)continue;const T=(L.x-C.x)**2+(L.z-C.z)**2,E=.084+A*.39;T<E*E&&(F+=(1-T/(E*E))*(1-A*2.7))}const b=.55+.56/(1+F*.194);for(let w=12;w<=14;w++)S[16*P+w]*=b}const D=new it;for(const[P,L,F]of[["position",r,3],["normal",c,3],["color",l,3],["uv",i,2],["bud",d,1],["phenology",h,2]])D.setAttribute(P,new Le(L,F));D.setIndex(u),D.userData.shoots=new Float32Array(S),D.userData.buds=v,D.computeBoundingBox();for(const P of M)D.boundingBox.expandByPoint(P);return D.boundingBox.expandByScalar(.042),D}const Qh=`
uniform float season, snow, blossom, leafMass;
`,Jh=`
attribute vec3 shootLayout;
attribute float shootStart;
attribute float order;
uniform highp sampler2D shootFrames;
`,em=`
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
`,tm=`
#include <uv_vertex>
float species=phenology.x;
float population=fract(dot(instanceMatrix[3].xz,vec2(.33242,.81557)));
float phase=phenology.y*.71+.29*population;
bool deciduous=bud>=0.&&species>1.&&species<5.;
bool closed=season==1. && species==4. && (.82*phenology.y+.18*population)>=blossom;
bool bare=deciduous && (closed || season==4. || (season==3.&&phase<.26));
`,om=`
// Vary density by whole shoot. No partially missing petal or floating
// shadow on a bare branch. The terminals remain when winter arrives.
bool shed=species>1. && species<5. && (closed || season==4. || (season==3.&&phase<.26));
if (order>=0. && (shed || fract(origin.w*5.783+population*.82)>=leafMass)) {
  gl_Position=vec4(0.,0.,2.,1.); return;
}
`,am=`
vec3 baseTint=bud>=0. ? lightKind.rgb*color : vec3(.129,.066,.038)*color;
vColor.rgb *= bud>=0. ? lightKind.rgb : vec3(.129,.066,.038);
`,nm=`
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
`,sm=`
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
`;function rm(e,t,a,s){e.uniforms.season=t.season,e.uniforms.blossom=t.blossom,e.uniforms.snow=t.snow,e.uniforms.leafMass=t.leafMass;let o=Qh+e.vertexShader;if(a==="tree"||a==="shoot"){const n=a==="shoot";if(n&&(e.uniforms.shootFrames=t.shootFrames),o=(n?Jh:`attribute vec2 phenology;
`)+o.replace("#include <uv_vertex>",(n?em:`vec3 treeP=position, treeN=normal;
`)+tm+(n?om:"")),!s){const c=nm.replace("#include <color_vertex>",`#include <color_vertex>
`+(n?am:`vec3 baseTint=color;
`)).replaceAll("position.y","treeP.y").replaceAll("normal.y","treeN.y");o=o.replace("#include <color_vertex>",c).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
 objectNormal=treeN;`)}o=o.replace("#include <begin_vertex>",`#include <begin_vertex>
 transformed=treeP;`)}a==="grass"&&(s||(o=o.replace("#include <color_vertex>",sm)),o=o.replace("#include <project_vertex>",`
      // The first centimetres vanish in fresh snow. Blades lower as
      // snow piles up, but a fraction of the tufts remain upright.
      transformed.y*=1.-.83*snow*smoothstep(.18,.92,snow+.22*fract(dot(site.xz,vec2(.203,.754))));
      #include <project_vertex>
    `)),e.vertexShader=o}const im=`
vec3 pineSite(vec2 site,float wrap){
  vec3 q=fract(vec3(mod(site.x,wrap),site.y,wrap+site.y)*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.xxy+q.yzz)*q.zyx);
}
float pineVein(vec2 p,float wrap){
  vec2 i=floor(p);
  vec2 f=fract(p); f=f*f*(3.-2.*f);
  vec2 x=vec2(1.,0.);
  return mix(mix(pineSite(i,wrap).x,pineSite(i+x,wrap).x,f.x),
             mix(pineSite(i+x.yx,wrap).x,pineSite(i+1.,wrap).x,f.x),f.y);
}
// Distance and direction to the seam between the nearest two plates.
vec4 pineShell(vec2 p,float wrap){
  vec2 base=floor(p);
  vec3 attributes=vec3(0.);
  float nearD=8.,farD=8.;
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
    vec2 grid=base+vec2(float(i),float(j));
    vec3 seed=pineSite(grid,wrap);
    vec2 d=(p-grid)-.11-.78*seed.xy;
    float r=dot(d,d);
    if(r<nearD){
      farD=nearD;
      nearD=r;
      attributes=vec3(d,seed.z);
    }else farD=min(r,farD);
  }
  return vec4(attributes,.5*(sqrt(farD)-sqrt(nearD)));
}
vec4 pineBark(vec2 uv,float circumference,vec3 grain){
  vec2 phase=(uv-vec2(.77125,.22875))*vec2(1./.0977325,-1./.2075);
  vec2 p=phase*vec2(circumference,49.5);
  float aa=clamp(max(length(dFdx(p)),length(dFdy(p))),.003,.65);
  float along=pineVein(p*vec2(2.,.84)+.45,2.*circumference)-.5;
  float mid=pineVein(p*4.,4.*circumference)-.5;
  float fine=pineVein(p*vec2(13.,6.5),13.*circumference)-.5;
  float fiber=pineVein(p*vec2(29.,16.),29.*circumference)-.5;
  p+=vec2(.19*along-.184*mid,.275*mid+.087*along)+(.091*fine+.057*fiber);
  vec4 a=pineShell(p,circumference);
  vec4 b=pineShell(p*vec2(2.,2.55)+vec2(.124,.93),circumference*2.);
  float split=(1.-smoothstep(.007,.062+aa,b.w+.052*fiber))*(.26+.54*b.z);
  float gap=a.w+.024*fine+.042*fiber+.01*mid;
  float crack=1.-smoothstep(.004-aa*.51,.056+aa*.66,gap);
  float lip=(1.-smoothstep(.055,.105+aa,gap))*(1.-crack);
  float recess=1.-smoothstep(.02,.24,gap);
  float textureLevel=1.-smoothstep(.06,.42,aa);
  float flake=.82*(a.z-.5)+.37*(b.z-.5);
  float ring=1.-smoothstep(.004,.044+aa*.52,abs(.27-abs(a.x)+.067*mid+.04*fine));
  float striae=(.295*along+.375*mid+.41*fine+.47*fiber-.25*ring-.38*split);
  float warp=.25*flake+.15*a.y-.49*recess+.12*lip-.48*crack+.23*striae-.21*split;
  vec3 heart=vec3(.91,.601,.45);
  vec3 outer=mix(vec3(.964,.712,.586),vec3(1.04,1.084,1.226),.83*a.z+.1);
  vec3 color=mix(outer,heart,.64*crack);
  color*=mix(1.,clamp(1.12+.497*flake+.046*a.x-.206*a.y+striae-.415*recess-.34*crack+.29*lip,.227,2.52),textureLevel);
  color*=mix(vec3(1.),grain,.33);
  float relief=warp*textureLevel*min(.009,.00078*circumference);
  return vec4(color,relief);
}
`,lm=`
if(spray<-.5){
 vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
 vec3 r1=cross(dy,normal),r2=cross(normal,dx);
 float det=dot(dx,r1);
 vec3 grad=sign(det)*(dFdx(plate)*r1+dFdy(plate)*r2);
 normal=normalize(max(1.e-12,abs(det))*normal-grad);
}
`;function cm(){const t=document.createElement("canvas");t.width=t.height=4*256;const a=t.getContext("2d");let s=6376;const o=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296,{cos:n,sin:r,PI:c,floor:l}=Math,i=(g,y=1,S=1)=>"rgb("+l(g*y)+","+l(g)+","+l(g*S)+")",u=(g,y,S,v,M,x)=>{a.strokeStyle=x,a.lineWidth=M,a.beginPath(),a.moveTo(g,y),a.lineTo(S,v),a.stroke()};function d(g){a.save(),a.translate(128,128),a.scale(.81,.81);for(let y=0;y<5;y++){a.rotate(c*2/5);const S=a.createLinearGradient(0,0,0,-108);S.addColorStop(0,"#a54b51"),S.addColorStop(.21,g===3?"#c95557":g===2?"#e78f85":"#ffbcab"),S.addColorStop(.65,g===3?"#e98b8e":g===2?"#fbe1e6":"#fff7f4"),S.addColorStop(1,g===3?"#ffc3bb":"#fffdfa"),a.fillStyle=S,a.beginPath(),a.moveTo(-2,1);const v=107+o()*11;a.bezierCurveTo(-14,-18,-46,-46,-46,-79),a.bezierCurveTo(-46,-118,-13,-v-6,1,-v+7),a.bezierCurveTo(22,-v-15,52,-v+3,47,-70),a.bezierCurveTo(44,-48,23,-14,2,1),a.fill();for(let M=0;M<14;M++){const x=o()-.5;u(x*13,-11,75*x,-v*(.38+.48*o()),.5+o(),"rgba(196,88,103,.18)")}}for(let y=0;y<23;y++){const S=2.4*y,v=13+o()*28;u(0,0,n(S)*v,r(S)*v,1.8,"#ffdfb6"),a.beginPath(),a.arc(n(S)*v,r(S)*v,2.4,0,c*2),a.fillStyle="#bb712a",a.fill()}a.restore()}function h(){a.save(),a.translate(128,0),a.beginPath(),a.moveTo(-2,248),a.bezierCurveTo(-31,193,-109,143,-111,85),a.bezierCurveTo(-114,12,-36,-8,0,34),a.bezierCurveTo(45,-15,105,19,109,66),a.bezierCurveTo(116,142,40,208,2,248),a.closePath();const g=a.createLinearGradient(0,242,0,14);g.addColorStop(0,"#823634"),g.addColorStop(.21,"#dc847d"),g.addColorStop(.44,"#efc8c0"),g.addColorStop(.76,"#fff4f3"),g.addColorStop(1,"#fff9f5"),a.fillStyle=g,a.fill(),a.clip();for(let y=0;y<32;y++){const S=y/31-.5,v=S*207,M=19+4*o()+81*o()*o();a.beginPath(),a.moveTo(5*S,244),a.bezierCurveTo(S*95,151,v*.94,136,v,M),a.lineWidth=.85+o()*1.95,a.strokeStyle=y%2?"rgba(255,255,255,.32)":"rgba(186,78,73,.17)",a.stroke()}a.restore()}function f(g,y){const S=g?7:1;a.save(),a.translate(128,231),a.strokeStyle=i(154),u(0,14,0,-36,5,i(156));for(let v=0;v<S;v++){a.save();const M=g?(v-3)/3:0;a.translate(0,g?-69:0),a.rotate(M*1.93+(o()-.5)*.09);const x=g?139-68*M*M:218,z=(g?28:79)*(1-.18*Math.abs(M)),k=a.createLinearGradient(-z,0,z,0);k.addColorStop(0,i(168+o()*47)),k.addColorStop(.49,i(217+12*y)),k.addColorStop(.51,i(242)),k.addColorStop(1,i(198)),a.fillStyle=k,a.beginPath(),a.moveTo(0,0);for(const D of[-1,1])for(let P=0;P<=60;P++){const L=D===1?1-P/60:P/60,F=D*z*Math.pow(Math.max(0,r(L*c)),g?.92:.76)*(1-.39*(L-.5))*(P%2?.91:1);a.lineTo(F,-x*L)}a.fill(),u(0,0,0,-x*.94,2.7,i(246));for(let D=1;D<10;D++)for(const P of[-1,1]){const L=D/10;u(0,-L*x,P*z*.77*r(c*(L+.07)),-(L+.092)*x,1.4,i(226))}a.restore()}a.restore()}function m(){u(128,246,128,20,7,i(127));for(let g=0;g<33;g++)for(const y of[-1,1]){const S=g/33;u(128,244-181*S,128+y*(63+o()*36)*(1-S*S),190-178*S,6+o()*4,i(125+o()*93+S*33))}}for(let g=0;g<16;g++){if(a.save(),a.translate(g%4*256,Math.floor(g/4)*256),a.beginPath(),a.rect(4,4,248,248),a.clip(),g===15){s=4282770989,a.fillStyle=i(192),a.fillRect(0,0,256,256);for(let y=0;y<800;y++){const S=o()*256,v=o()*280;u(S,v,S+(o()-.5)*6,v-9-o()*65,1.1+2.6*o(),i(115+139*o()))}a.fillStyle=i(157,.93,1.035),a.fillRect(128,0,128,256);for(let y=0;y<485;y++){const S=126+o()*132,v=o()*279,M=42+o()*148;u(S,v,S+8*(o()-.5),v-6-28*o(),.34+1.1*o(),i(M,.98,.92))}for(let y=0;y<925;y++){const S=128+o()*128,v=o()*256,M=o(),x=.8+o()**3*13;u(S,v,S+x,v+(o()-.5)*.81,.38+o()*.86,i(38+100*M,.86,.97)),M>.64&&u(S,v+1.15,S+x,v+1.04,.36+o()*.63,i(205+50*M,1.15,.81))}for(let y=0;y<24;y++){const S=138+o()*106,v=o()**1.8*192;for(let M=0;M<22;M++){const x=o()*6.28,z=o()**.7*9;a.fillStyle=i(116+o()*125,.66,.85),a.beginPath(),a.arc(S+n(x)*z,v+r(x)*z*.76,.49+o()*1.45,0,c*2),a.fill()}}}else if(g===14){const y=a.createLinearGradient(0,22,0,223);y.addColorStop(0,"#e89928"),y.addColorStop(.19,"#e0701c"),y.addColorStop(.22,"#fff4bd"),y.addColorStop(.72,"#ebbd76"),y.addColorStop(1,"#b5502a"),a.fillStyle=y,a.fillRect(0,0,256,256)}else g===13?h():g<3?m():g<9?f(g>=6,g%3):g<13&&d(g-9);a.restore()}const p=new hl(t);return p.premultiplyAlpha=!0,p.anisotropy=2,p}function Hs(e,t,a){e.customProgramCacheKey=()=>"branch-wind-"+a;const s=a==="tree"||a==="shoot",o=a==="palm";return e.onBeforeCompile=n=>{n.uniforms.seconds=t.time,n.uniforms.airDir=t.breeze,n.uniforms.airForce=t.airForce;const r=s?"float bend=clamp(treeP.y,0.,1.);float flutter=bud<0.?max(0.,-1.-bud):bud;":o?"float bend=clamp(position.x,0.,1.);float flutter=bend*bend*1.6;":"float bend=clamp(position.y,0.,1.);float flutter=bend*bend*.71;";if(n.vertexShader=(s?`attribute float bud; varying float spray;
`:"")+`uniform float seconds,airForce;uniform vec2 airDir;
`+n.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      ${s?"spray=step(0.,bud)*(phenology.x==4. && season<1.5 ? 2.:1.);":""}
      ${a==="tree"?"if (phenology.x==5.) spray=-phenology.y;":""}
      ${r}
      vec3 site = instanceMatrix[3].xyz;
      vec3 branch=(instanceMatrix*vec4(transformed,1.)).xyz;
      vec2 across=vec2(-airDir.y,airDir.x);
      float wave=dot(site.xz,airDir)*.47-seconds*2.7;
      float wisp=dot(site.xz,across)*.53+sin(wave*.37+seconds*.5);
      float gust=.55+.19*sin(wave)+.21*sin(wave*.71+2.2*wisp)+.16*cos(wisp+1.51*wave);
      float movement=sin(9.7*seconds+.58*wave+dot(branch,vec3(3.9,1.3,1.9)));
      float amplitude=airForce*length(instanceMatrix[1].xyz);
      vec2 drift=airDir*(${o?".086":s?".033":".13"}*bend*bend*gust)
                  +across*(.009*bend*bend*sin(wave+wisp)+.004*flutter*movement);
      vec3 offset=amplitude*vec3(drift.x,flutter*${o?".026":".006"}*movement,drift.y);
      mat3 invBasis=transpose(mat3(instanceMatrix));
      transformed+=(invBasis*offset)/max(vec3(.0001),vec3(
        dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
        dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),
        dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));`),!e.isMeshDepthMaterial){for(const c of["canopyPower","crownDepth","crownMatrix","solarDepth"])n.uniforms[c]=t[c];n.fragmentShader=n.fragmentShader.replace("#include <shadowmap_pars_fragment>",s2),n.vertexShader=`varying vec3 budAt;
`+n.vertexShader.replace("#include <project_vertex>",`budAt=branch+offset;
#include <project_vertex>`),n.fragmentShader=is+`varying vec3 budAt;
`+n.fragmentShader.replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
           float mass = canopyPower>.0?underLeaves(budAt,.8)*smoothstep(.0,.28,canopyPower):0.;
           reflectedLight.directDiffuse*=1.-mass*.964;
           reflectedLight.indirectDiffuse*=1.-mass*.159;`)}a==="grass"&&!e.isMeshDepthMaterial&&(n.fragmentShader=n.fragmentShader.replace("reflectedLight.indirectDiffuse*=1.-mass*.159;",`reflectedLight.indirectDiffuse*=1.-mass*.31;
        #if NUM_DIR_LIGHTS > 0
          vec3 from=directionalLights[0].direction;
          float rear=max(.0,dot(-normalize(vViewPosition),from));
          float turn=clamp(.65-.51*dot(normal,from),.0,1.);
          float transmitted=(.099+.219*rear*rear*rear)*turn*(1.-.94*mass);
          reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*
            vec3(1.,.98,.61)*transmitted;
        #endif`)),s&&!e.isMeshDepthMaterial&&(n.fragmentShader=`varying float spray;
`+(a==="tree"?im:"")+n.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
          diffuseColor.rgb/=max(.08,diffuseColor.a);
          ${a==="tree"?`
          float plate=0.;
          if(spray<-.5){
            vec4 bark=pineBark(vMapUv,floor(-spray+.5),sampledDiffuseColor.rgb);
            diffuseColor.rgb=bark.rgb;
            plate=bark.a;
          }
          `:""}
          if(spray<.5 && vMapUv.x>.875) {
            // Dark horizontal cuts and the small sun-facing lip above them.
            // The skeleton spans one atlas cell even on the tallest
            // trunk. Mirror a finer band inside its own padded region.
            vec2 tile=(vMapUv-vec2(.883,.022))*vec2(21.,27.);
            vec2 fineUv=vec2(.884,.023)+abs(fract(tile*.5)*2.-1.)*vec2(.092,.203);
            vec3 grain=texture2D(map,fineUv).rgb;
            diffuseColor.rgb*=clamp((grain-.52)*1.68+1.12,.52,1.88);
          }
          `).replace("reflectedLight.indirectDiffuse*=1.-mass*.159;",`if(spray>.5) {
              reflectedLight.indirectDiffuse*=1.-mass*.266;
              #if NUM_DIR_LIGHTS > 0
                vec3 sunDirection=directionalLights[0].direction;
                float rear=max(.0,dot(-normalize(vViewPosition),sunDirection));
                float turn=clamp(.51-.59*dot(normal,sunDirection),0.,1.);
                // Forward scatter in the thin, backlit borders. The
                // primary and canopy shadows still occlude the direct sun.
                float through=(.038+.224*rear*rear*rear)*turn*(1.-mass*.86);
                reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*
                  vec3(1.,.89,.71)*through;
              #endif
            } else reflectedLight.indirectDiffuse*=1.-mass*.159;`).replace("#include <normal_fragment_begin>",`#include <normal_fragment_begin>
          if(spray>.5)normal=normalize(vNormal);
          ${a==="tree"?lm:""}`).replace("#include <opaque_fragment>",`
          if(spray>1.5) {
            // Shoulder for sunlit white petals. Preserve detail and hue
            // as direct + transmitted irradiance approaches paper white.
            float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
            const float knee=.49;
            float k=max(peak-knee,0.);
            outgoingLight*=(min(peak,knee)+.495*k/(k+.495))/max(peak,.00001);
          }
          #include <opaque_fragment>`)),rm(n,t,a,e.isMeshDepthMaterial)},e}function fm(e){const a={map:cm(),alphaTest:.285,side:We},s=Hs(new dr({...a,vertexColors:!0}),e,"tree");function o(r){return Hs(new ea({roughness:.71,side:We,vertexColors:!0}),e,r)}function n(r,c={}){return Hs(new A0({colorWrite:!1,side:We,...c}),e,r)}return{canopy:s,palm:o("palm"),grass:o("grass"),terminals:Hs(new dr({...a,vertexColors:!0}),e,"shoot"),terminalShadow:n("shoot",a),treeShadow:n("tree",a),palmShadow:n("palm"),grassShadow:n("grass")}}const{max:ki,sin:Rn,cos:Gs,hypot:l0,abs:an,PI:dm}=Math;function c0(e,t=0){const a=Math.min(1,Math.max(0,t)),s=e<5?5:2,o=new gl(1,1,1,s,s,s);o.deleteAttribute("uv"),o.deleteAttribute("normal"),o.clearGroups();const n=ur(o,1e-5);o.dispose();const r=n.attributes.position,c=e+7,l=Array.from({length:11},(f,m)=>{const p=2.4*m+e*1.69,g=(Je(m,e,11)/4294967296-.51)*2,y=1/l0(1,g),S=1.43+.58*Je(m,e,7)/4294967296;return[y*Gs(p)*S,g*y*S,y*Rn(p)*S]}),i=.29*Rn(2.4*e),u=.22*Gs(1.63*e);for(let f=0;f<r.count;f++){let m=r.getX(f),p=r.getY(f),g=r.getZ(f),y=ki(an(2*(m+u*p+.04*g)),an((p+.14*m+.05*g)*1.98),an(2*(g+.082*p)));for(const[k,D,P]of l)y=ki(y,k*m+D*p+P*g);if(a){const k=3.24+.73*Gs(e*3.2),D=(an(2*m+u*p)**k+an(2*p+.18*m)**k+an(2*g+.19*p)**k)**(1/k);y+=a*.86*(D-y)}const S=1/ki(.01,y*.972+.028*l0(2*m,2*p,2*g));m*=S,g*=S,p*=S;const v=.035*Rn(m*11+c+g*2.7)*Gs(g*6.2+c*3),M=.034*Ta((m+.38*g)*16,(p+g*.28)*14,c),x=Math.tanh((p+.22*g-.13*Rn(c))*18)*(.043-.023*a),z=1+v+.049*Rn(7*g+5*m+c)+M;m+=x,g+=.55*x,r.setXYZ(f,m*z,p+i*m+.19*v+M,g*z)}n.computeVertexNormals();const d=Wf(n,(e===5?43:32+28*a)*dm/180),h=ur(d,1e-4);return n.dispose(),d.dispose(),h.computeBoundingBox(),h}function um(e,t,a,s,o,n){const r=new $t,c=new Sr,l=new Ia,i=lr("sedge"),u=p=>({shape:p,mesh:null,list:[],last:[]}),d=ir.map(p=>({k:p,far:u(t[p]),near:p===9?u(i):null}));let h=-1;function f(p,g,y){const{list:S,last:v,shape:M}=p;let{mesh:x}=p;const z=S.length;if(x&&(x.visible=!!z),!z)return p.last.length=0,0;if(!x||z>x.instanceMatrix.count){const k=Math.max(16,Math.ceil(1.33*z));x&&(e.remove(x),x.dispose()),p.mesh=x=new yn(M,s,k),x.instanceMatrix.setUsage(mt),x.instanceColor=new Ct(new Float32Array(3*k),3).setUsage(mt),x.layers.set(1),x.receiveShadow=!0,x.frustumCulled=!1,x.raycast=()=>{},e.add(x),y=!0}if(x.count=z,!y&&z===v.length&&S.every((k,D)=>k===v[D]))return z;for(const[k,D]of[[x.instanceMatrix,g.instanceMatrix],[x.instanceColor,g.instanceColor]]){const P=k.itemSize;for(let L=0;L<z;L++){const F=S[L]*P;for(let b=0;b<P;b++)k.array[L*P+b]=D.array[F+b]}k.clearUpdateRanges(),k.addUpdateRange(0,z*P),k.needsUpdate=!0}return p.last=S,p.list=v,z}function m(p,g,y){p.updateMatrixWorld(),r.multiplyMatrices(p.projectionMatrix,p.matrixWorldInverse),c.setFromProjectionMatrix(r);const S=p.matrixWorldInverse.elements,v=o.res.value.y*p.projectionMatrix.elements[5]*.5;let M=0,x=0,z=0;for(const{k,far:D,near:P}of d){const L=a[k];if(D.list.length=0,P&&(P.list.length=0),L?.visible&&y){const F=L.instanceMatrix.array;z+=L.count;for(let b=0;b<L.count;b++){const w=b*16,C=F[w+12],A=F[w+13],T=F[w+14],E=Math.hypot(F[w+4],F[w+5],F[w+6]);if(l.center.set(C,A+.31*E,T),l.radius=E*1.72,!c.intersectsSphere(l))continue;const _=Math.max(.1,-(S[2]*C+S[6]*A+S[10]*T+S[14])),q=v*E/_;P&&q>(L.userData.thresholds?.[b]??lp(b))?P.list.push(b):D.list.push(b)}}M+=f(D,L,h!==g),P&&(x+=f(P,L,h!==g))}n.dataset.field=[M,x,z].join(","),h=g}return{select:m}}function pm(e,t){return new je({uniforms:e,vertexShader:`
      attribute vec4 edgePaint;
      uniform sampler2D shore;
      uniform float sea, base;
      varying vec3 face, p;
      varying vec4 paint;
      varying float crest;
      void main() {
        vec2 q=position.xz;
        crest=texture2D(shore,q*(2.5/161.)+.5).r+sea;
        p=vec3(q.x,mix(crest,base,-position.y),q.y);
        face=normal;
        paint=edgePaint;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,fragmentShader:Rl+t+`
      uniform sampler2D noiseMap,gravelMap;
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
        // A 256 m run around the four faces. The fault lines, pockets and
        // folds themselves are continuous functions in world coordinates.
        float run=n.z>.5?p.x:n.x>.5?64.-p.z:n.z<-.5?128.-p.x:192.+p.z;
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
        vec3 N=tactileNormal(p,n,relief,.72);
        float direct=max(0.,dot(N,sun));
        vec3 sky=mix(vec3(.068,.095,.154),vec3(.46,.51,.56),day);
        vec3 key=light*beam*(.12+.92*day)*(1.-.73*cloud);
        c*=sky*(1.+.32*(1.-beam))*(.94+.49*N.y-.135*N.x)+key*direct;
        gl_FragColor=vec4(c,1.);
      }
    `})}const sl=512;function hm(){const e=sl,t=new Uint8Array(e*e*4);let a=9841937;function s(){return a^=a<<13,a^=a>>>17,a^=a<<5,(a>>>0)/4294967296}for(let n=0;n<t.length;n+=4)t[n]=45+64*s(),t[n+1]=40+125*s(),t[n+2]=12+19*s();function o(n,r){for(let c=0;c<n;c++){const l=s()*e,i=s()*e,u=s()*Math.PI*2,d=Math.cos(u),h=Math.sin(u),f=s(),m=r?1.33+5.2*f*f:1.04+3.9*f**4,p=m*(.45+.51*s()),g=s()-.5,y=s()*.62,S=s(),v=S<.025?.88:.14+s()*.53,M=S<.009?27+45*s():120+130*s(),x=r?96+155*s():35+74*s()+26*m,z=m*1.25;for(let k=Math.ceil(i-z);k<=i+z;k++){const D=(k&e-1)*e;for(let P=Math.ceil(l-z);P<=l+z;P++){const L=((P-l)*d+(k-i)*h)/m,F=((k-i)*d-(P-l)*h)/p,b=L*L,w=F*F;if(b>1||w>1)continue;const C=1-b-w*(1+.6*L*g-y*b);if(C<=0||r&&L+.56*F<-.74)continue;const A=Math.sqrt(C),T=(D+(P&e-1))*4;if(r){const E=x*(.37+.56*A+.14*L*g);t[T+3]=Math.max(t[T+3],E)}else{const E=x*(.21+.76*A+.23*F*g);if(E<=t[T+2])continue;t[T]=M*(.55+.45*A),t[T+1]=v*255,t[T+2]=Math.min(255,E)}}}}}return o(84e3,!1),o(1170,!0),t}function mm(e=512){const t=e/4.5,a=new Uint8Array(e*e*4);let s=3391;const o=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296;for(let n=0;n<a.length;n+=4)a[n]=43+50*o(),a[n+1]=102+118*o(),a[n+2]=8*o();for(let n=0;n<26800;n++){const r=o()*e,c=o()*e,l=o(),i=t*(n<23200?.012+.016*l:.021+.063*l*l),u=i*(.47+.48*o()),d=Math.PI*(o()-.5)+.46*Math.cos(c/e*2*Math.PI),h=Math.cos(d),f=Math.sin(d),m=o()-.5,p=o(),g=.25+.64*o(),S=5+2650*(i/t*(.45+.53*o())),v=i*1.12,M=Math.ceil(r-v),x=Math.floor(r+v),z=Math.ceil(c-v),k=Math.floor(c+v);for(let D=z;D<=k;D++)for(let P=M;P<=x;P++){const L=((P-r)*h+(D-c)*f)/i,F=(h*(D-c)-f*(P-r))/u,b=L*L+F*F*(1+.4*L*m)-.48*L*L*F*F;if(b>=1||Math.abs(L)>1||Math.abs(F)>1.12)continue;const w=Math.sqrt(1-b),C=4*((P+e)%e+e*((D+e)%e)),A=S*(.31+.69*w);a[C+2]>=A||(a[C]=Math.min(255,255*g*(.5+.52*w+.13*L*m)),a[C+1]=p*255,a[C+2]=Math.min(254,A),a[C+3]=Math.min(255,205+i*4))}}return a}const f0=[[[1,5,21,56,94],115,1],[[1,1.8,4,8,13],18,.12],[[1,6,30,96,185],220,1.4],[[1,2.2,6,11,21],22,.09]];function gm(e){const{min:t,max:a}=Math,[s,o,n]=f0[e.type]??f0[1],r=e.type===2&&e.tide>=3?e.tide-2:0,c=[0,.18,.55,1.08,1.24][e.tide],l=e.type===4?1:t(1.7,a(.25,(e.waveHeight??100)/100)),i=c*l**.26,d=[0,.28,.84,.83,1.12][e.tide]*l/(i||1);return{amp:i,open:r,params:{windSpeed:a(1,e.wind),windDirection:e.angle,swellDirection:e.angle+17,waterDepth:a(.6,e.depth+(e.level??0)),fetchKm:s[e.tide],swellScale:[0,.008,.054,.55,.22][e.tide]*n,swellWindSpeed:e.tide===3?9.6:a(2,t(11,e.wind*.74)),swellFetchKm:o,waveScale:d**2,windSwell:e.tide===3?.62:.25,capillaryFade:r?.028:.041,foamRecovery:r?.52:.7,choppiness:e.tide>2?1.12:.88}}}function d0(e){const t=[],a=[],s=[],{sin:o,cos:n}=Math;function r(i,u,d,h,f,m=1,p=.71){return t.push(u*n(i)-d*o(i),h,u*o(i)+d*n(i)),a.push(f,f*m,f*p),t.length/3-1}function c(i,u,d,h){s.push(i,d,u,u,d,h)}if(e)for(let i=0;i<25;i++){const u=i*2.399963+.64*o(i*87.13),d=(i+.5)/25,h=.07+d**.83*(.33+.13*o(i*23.4)),f=.57+.13*n(i*61.48)-.32*d,m=.009+.009*(.5+.5*o(i*43.432)),p=d>.82||i===4,g=(.77+.28*o(67.13*i))*(p?1.31:1);let y,S;for(let M=0;M<3;M++){const x=M*.335,z=.038*d+h*x*x,k=-.17+(f+.17)*x*(1+.64*(1-x))-.37*d*d*x*x*x,D=.047*o(4*x+9.41*i)*x,P=g*(.16+.94*x),L=m*(1-.38*x),F=r(u,z,D-L,k,P,p?.72:1.04,p?.46:.68),b=r(u,z+.008*x,D+L,k-.014*o(3*x+u),P*1.25,p?.72:1.04,p?.46:.68);M&&c(y,S,F,b),y=F,S=b}const v=r(u,h,.06*o(4+9.41*i),f-.37*d*d,g*1.27,p?.79:1.03,p?.52:.74);s.push(y,v,S)}else for(let i=0;i<15;i++){const u=i*2.399963+.36*n(2.27*i),d=(i+.5)/15,h=.042+d*.21,f=.29-.22*d+.058*n(51.5*i),m=.064+.028*o(3.64*i),p=.79+.26*o(5.77*i),g=.08*n(4.2*i),y=.049*o(24.18*i),S=r(u,.08*d,-.006,-.18,.21),v=r(u,.08*d,.006,-.18,.16),M=r(u,h-.072,g,f-.106,p*.61),x=r(u,h,g,f-.028,p*.55);s.push(S,M,v,M,x,v);const z=r(u,h+m,g,f+.033,p*1.18,1,.86);for(const k of[-1,1]){const D=k*y,P=r(u,h+m*.38,g+k*m*.79,f-.009+D,p*.72),L=r(u,h+1.24*m,g+k*m,f+.013+D,p*.91),F=r(u,h+1.96*m,g+k*m*.54,f+.026+D*.7,p*1.1),b=r(u,h+1.71*m,g,f+.038,p*.95);k===-1?s.push(P,x,z,L,P,z,F,L,z,b,F,z):s.push(x,P,z,P,L,z,L,F,z,F,b,z)}}const l=new it;return l.setAttribute("position",new Le(t,3)),l.setAttribute("color",new Le(a,3)),l.setIndex(s),l.computeVertexNormals(),l}const zi=161,u0=5/64;function vm(e){let t,a,s=-1;const o=new Float32Array(4);function n(l){a=l,s=l.batch}function r(l){const i=Math.floor(l/(3*u0));let u,d=!1;if(a&&a.batch<=i&&(u=t?.data,t=a,a=null,d=!0),!a&&s===(t?.batch??-1)){s=Math.max(i,s+1);const p=e(s,u);p&&(!t||t.batch!==i?(t=p,d=!0):a=p)}const h=t?Math.min(3,Math.max(0,l/u0-3*t.batch)):0,f=Math.min(2,Math.floor(h)),m=h-f;return o.fill(0),o[f]=1-m,o[f+1]=m,{changed:d,weights:o,data:t?.data}}function c(l,i){if(!t)return 0;const u=Math.min(159.9999,Math.max(0,80+l*2.5)),d=Math.min(159.9999,Math.max(0,80+i*2.5)),h=Math.floor(u),f=Math.floor(d),m=u-h,p=d-f,g=t.data,y=v=>g[4*v]*o[0]+g[4*v+1]*o[1]+g[4*v+2]*o[2]+g[4*v+3]*o[3],S=h+zi*f;return(1-p)*((1-m)*y(S)+m*y(S+1))+p*((1-m)*y(S+zi)+m*y(S+zi+1))}return{advance:r,height:c,accept:n}}const{sin:He,cos:wt,sqrt:af,PI:$l}=Math,rl=2*$l,cr=$l*(3-af(5)),st=(e,t,a)=>new ne(e,t,a),Fo=(e,t,a)=>Je(t,a,e)/4294967296;function xm(e,t,a){const r=st(0,1,0),c=Math.hypot(.47,.75),l=[];function i(p,g,y,S,v,M){const x=p.clone().addScaledVector(g,2).add(y).multiplyScalar(.25),z=S*(v===2?.62:.8),k=[p,x,y],D=[S,(S+z)*.5,z];if(v===2&&(k.splice(2,0,y.clone().lerp(x,.24)),D.splice(2,1,z,z*.59)),l.push([k,D,v?5:6,[0,.32,.56][v],[.32,.56,1][v],M]),v!==1)return;const P=cr*M+.5*Fo(e,M,90),L=st(wt(P),.8,He(P)).normalize(),F=x.clone().addScaledVector(L,S*(2.6+1.6*Fo(e,M,8)));l.push([[x,F],[S*.57,S*.31],4,.44,.93,M+97])}function u(p,g,y,S,v,M){const x=b=>Fo(e,M,b),z=g.clone().addScaledVector(r,.42).normalize(),k=p.clone().addScaledVector(g,y*.5),D=k.clone().addScaledVector(z,y*.5);if(i(p,k,D,S,v,M),v===2)return;const P=v?2:3,L=st(.3,.2,1).cross(z).normalize(),F=z.clone().cross(L);for(let b=0;b<P;b++){const w=rl*b/P+5*x(1)+.36*x(15+b),C=v?(b?.63:.13)+.38*x(2+b):.5+.28*x(2+b),A=z.clone().addScaledVector(L,C*wt(w)).addScaledVector(F,C*He(w)).normalize();u(D,A,y*(v&&b?.46+.37*x(5+b):.74+.2*x(5+b)),S*.82,v+1,M*4+b+1)}}for(let p=0;p<4;p++){const g=af((p+.35)/4),y=cr*p+e,S=st(1.25*.47*g*wt(y),.75*(1.05-.45*g),.47*g*He(y)).normalize();u(st(.1*.47*wt(y),-.076,.1*.47*He(y)),S,c*.42*(.85+.3*Fo(e,p,90)),.043,0,p+1)}let d=0,h=0,f=0;for(const[p]of l)for(const g of p)d=Math.max(d,Math.abs(g.x)),h=Math.max(h,g.y),f=Math.max(f,Math.abs(g.z));const m=st(.443/d,.747/h,.386/f);for(const[p,g,y,S,v,M]of l){const x=p.map(k=>k.clone().multiply(m));t(x,g,0,y,!0,S,v,M);const z=p.length===4?3:S===.32?2:0;for(let k=0;k<z;k++){const D=.32+1.53*(k+Fo(e,M,k+32)*.65)/z,P=Math.floor(D),L=D-P,F=x[P].clone().lerp(x[P+1],L),b=x[P+1].clone().sub(x[P]).normalize(),w=st(.18,.06,1).cross(b).normalize(),C=cr*(k+M),A=w.clone().multiplyScalar(wt(C)).addScaledVector(b.clone().cross(w),He(C)),T=g[P]+(g[P+1]-g[P])*L,E=F.clone().addScaledVector(A,.49*T),_=F.addScaledVector(A,T*(1.46+.48*Fo(e,M,k+48))).addScaledVector(b,1.08*T);a(E,_,.52*T,4,0,C,S,.77+.18*Fo(e,M,19+k))}}}function bm(e,t,a,s,o,n){const r=[st(0,-.071,0),st(-.06,.24,.03),st(.01,.5,.012)];o(r,[.085,.06,.037],1,6,!1);const c=.48;for(let l=0;l<3;l++){const i=l*cr+e,u=c*(1.09-.13*l)*(.9+.2*Fo(e,l,0)),d=l?r[1].clone().lerp(r[2],l===1?.33:.965):r[0].clone().lerp(r[1],.745),h=.28*l,f=[],m=[];let p=[t(d.clone().add(st(0,.024,0)),h,h,1,.18)];for(const[g,y]of[[.42,0],[.79,0],[1,0],[.97,1]]){const S=[];for(let v=0;v<36;v++){const M=rl*v/36,x=.5+.5*wt(M-i),z=He(5*M+2*l+e)+.6*He(8*M+l)+.35*He(13*M+e),k=u*(.46+.54*x**.8)*g*(1+.06*z*g),D=k*wt(M),P=.86*k*He(M),L=.022+c*(.154*x*g**1.5+.035*z*g*g+.029*He(9*g+l)-.051*y),F=d.clone().add(st(D,L,P));g===1&&f.push(F),g===.79&&m.push(F),S.push(t(F,h+D,h+P,1,g*(1-.32*y)))}a(p,S),p=S}s(p,t(d.clone().sub(st(0,.051,0)),h,h,1,.02));for(let g=0;g<60;g++){const y=D=>Fo(e,60*l+g,D),S=(g+.87*y(7))*f.length/60,v=Math.floor(S),M=f[v].clone().lerp(f[(v+1)%f.length],S-v).lerp(m[v],.06+.56*y(4)**2),x=rl*S/f.length+.54*(y(2)-.5),z=.008+.02*y(1),k=M.clone().add(st(z*wt(x),.017+.027*y(3),z*He(x)));M.y-=.006,n(M,k,.009+.011*y(5),5,1,x,.77,1.1)}}}function ym({x:e,y:t,z:a},s){const n=4.65*e+1.1*He(2.0925000000000002*t+s),r=4.65*t+1.1*He(4.65*.45*a+2*s),c=4.65*a+1.1*He(4.65*.45*e+3*s),l=He(n)*wt(r)+He(r)*wt(c)+He(c)*wt(n);return Math.exp(-((l/.54)**2))}function wm(e,t,a,s){const o=st(0,.142,0);a([st(0,-.08,0),st(-.024,.083,.015),o],[.049,.03,.022],5,6,!1);const n=t(o,0,0,3,0),r=[];let c;const l=32,i=5;for(let h=0;h<=l;h++){const f=[n],m=(h/l-.5)*3.04,p=.022*He(4.5*m+.41)+.062*wt(9*m+.42)+.031*He(14*m);r.push([o]);for(let g=1;g<=i;g++){const y=g/i,S=.58-.055*m*m+p*y*y,v=st(1.15*S*y*He(m)+.019*y*He(3.1*m+2.2*y),o.y+y*(.84*S*wt(m)+.056),(.108+.61*S*wt(m))*y+.061*y*y*He(2.4*m+.6)+.022*y*wt(6*m));r[h].push(v),f.push(t(v,.52*m*(.15+.85*y),.73*y,3,y)),h&&(g>1&&s.push(c[g-1],c[g],f[g-1]),s.push(c[g],f[g],f[g-1]))}c=f}function u({x:h,y:f}){const m=Math.max(.001,Math.min(l-.001,(.5+Math.atan2(h,f)/3.04)*l)),p=Math.min(.999,Math.hypot(h,f))*i,g=Math.floor(m),y=Math.floor(p),S=m-g,v=p-y;return S+v<1?r[g][y].clone().multiplyScalar(1-S-v).addScaledVector(r[g+1][y],S).addScaledVector(r[g][y+1],v):r[g+1][y+1].clone().multiplyScalar(S+v-1).addScaledVector(r[g+1][y],1-v).addScaledVector(r[g][y+1],1-S)}function d(h,f,m,p,g,y){const S=A=>Fo(e,g,A),v=m*(.78+.39*S(1)),M=st(He(f),wt(f),0).multiplyScalar(v),x=st(wt(f),-He(f),0).multiplyScalar(v*(S(3)-.5)*.29),z=y.clone().multiplyScalar(v*.8).sub(M).multiplyScalar(.8),k=A=>h.clone().addScaledVector(M,A).addScaledVector(z,A*(1-A)**2).addScaledVector(x,He(A*$l)),D=A=>k(A+.025).sub(k(A-.025)).normalize(),P=[1,2,4][p],L=[3,4,5][p],F=[],b=[];for(let A=0;A<=P;A++){const T=A/P,E=[.004,.007,.013][p];F.push(u(k(T))),b.push(E*(1-.46*T)*(1+.35*(1-T)**5))}if(a(F,b,5,L),!p)return;const w=k(.5),C=D(.5);d(k(1),f*.86+(S(5)-.5)*.82,m*.83,p-1,g*3,D(.97)),d(w,f*.61+.25+.78*S(6),m*.78,p-1,g*3+1,C),(p>1||S(7)>.26)&&d(w,f*.61-.25-.78*S(8),m*.74,p-1,g*3+2,C)}for(let h=0;h<5;h++)d(st(0,0,0),(h-2)*2.88/5,.369,2,h+10,st(0,1,0))}const{sin:vt,cos:Mt}=Math;function cn(e,t=1,a=0){const s=new Bf(.5,t),o=s.attributes.position;for(let r=0;r<o.count;r++){let c=o.getX(r),l=o.getY(r),i=o.getZ(r),u=1+.09*vt(c*9+e)*Mt(l*7+i*6)+.06*vt(i*13+e*3);a&&(u=1+(u-1)*(1-a)),o.setXYZ(r,c*u*(1+(.18-.1*a)*l),l*u,i*u*(.78+.12*Mt(e)))}const n=s.attributes.normal;for(let r=0;r<n.count;r++){const c=new ne().fromBufferAttribute(o,r);c.z*=a?(.78+.12*Mt(e))**-2:1.35,c.normalize(),n.setXYZ(r,c.x,c.y,c.z)}return s}function _n(e,t){const a=[],s=[],o=[],n=(p,g,y)=>new ne(p,g,y),r=()=>(t=1664525*t+1013904223>>>0)/4294967296;function c(p,g,y,S,v){const M=a.length/3;return a.push(p.x,p.y,p.z),s.push(g,y,S,v),M}function l(p,g){for(let y=0;y<g.length;y++){const S=(y+1)%g.length,v=p[y]??p[0];p.length>1&&o.push(v,p[S],g[S]),o.push(v,g[S],g[y])}}const i=[];function u(p,g,y,S,v,M,x,z){const k=g.clone().sub(p).normalize(),D=Math.abs(k.x)<.78?n(1,0,0):n(0,0,1);D.addScaledVector(k,-D.dot(k)).normalize();const P=k.clone().cross(D),L=c(g,g.x,g.z,v,z);i[L]=k;for(let F=0;F<S;F++){const b=M+2*Math.PI*F/S,w=D.clone().multiplyScalar(Mt(b)).addScaledVector(P,vt(b)),C=p.clone().addScaledVector(w,y),A=c(C,C.x,C.z,v,x);i[A]=w.addScaledVector(k,.34).normalize(),o.push(A,L+1+(F+1)%S,L)}}function d(p,g,y,S=5,v=!0,M=0,x=1,z=0){let k,D;for(let P=0;P<p.length;P++){const L=p[Math.min(P+1,p.length-1)].clone().sub(p[Math.max(0,P-1)]).normalize();k??=n(Math.abs(L.x)<.72?1:0,0,Math.abs(L.x)<.72?0:1),k.addScaledVector(L,-L.dot(k)).normalize();const F=L.clone().cross(k),b=[],w=y===0&&p.length===4?[0,.5,.85,1][P]:P/(p.length-1),C=M+(x-M)*w;for(let A=0;A<S;A++){const T=Math.PI*2*A/S+z*.79,E=y===0?g[P]*(1+.075*vt(3*T+2.1*P+z)):g[P],_=p[P].clone().addScaledVector(k,E*Mt(T)).addScaledVector(F,E*vt(T));if(b.push(c(_,_.x+.51*_.z,_.y+.13*_.z,y,v?C:.6*C)),y===0){const q=P===p.length-1?.88:.11,$=_.clone().sub(p[P]).normalize().addScaledVector(L,q).normalize();i[b[A]]=$}}if(D&&l(D,b),v&&P===p.length-1){const A=p[P].clone().addScaledVector(L,.61*g[P]),T=c(A,A.x+.51*A.z,A.y+.13*A.z,y,x);y===0&&(i[T]=L);for(let E=0;E<S;E++)o.push(b[E],b[(E+1)%S],T)}D=b}}function h(p,g,y,S,v,M,x){const z=r()*6.28,k=r()*6.28;let D=[c(p.clone().add(n(0,y,0)),x,x,4,1)];for(let P=1;P<=M;P++){const L=P/M,F=L*2.16,b=[];for(let w=0;w<v;w++){const C=2*Math.PI*w/v,A=vt(F),T=vt(C*3+k+F*1.72)+.56*Mt(C*5+z)+.54*vt(6*F+4*C+z),E=.132*A*T,_=g*Mt(C)*A*(1+E),q=S*vt(C)*A*(1+E),$=y*(Mt(F)*(1+E*.45)+A*.21*Mt(3*C+z+2.6*F));b.push(c(p.clone().add(n(_,$,q)),x+F*g*Mt(C),x+F*S*vt(C),4,Math.max(.02,Math.min(1,.36+.64*Mt(F)))))}l(D,b),D=b}}function f(p,g){for(let y=0;y<p.length;y++)o.push(p[y],p[(y+1)%p.length],g)}if(e===0)xm(t,d,u);else if(e===1)bm(t,c,l,f,d,u);else if(e===2){const p=[[n(-.101,.075,.026),.341],[n(.196,.006,-.12),.27],[n(.085,-.04,.186),.218]],g=r()*Math.PI*2;let y;for(let S=0;S<=13;S++){const v=[],M=2.54*S/13;for(let x=0;x<(S?32:1);x++){const z=Math.PI*x/16,k=n(vt(M)*Mt(z),Mt(M),vt(M)*vt(z));let D=0;for(const[w,C]of p){const A=k.dot(w),T=A+Math.sqrt(A*A+C*C-w.lengthSq()),E=Math.max(0,1-Math.abs(T-D)/.057);D=Math.max(D,T)+.01425*E*E}const P=vt(M)*(.032*vt(4*z+g)+.023*Mt(7*z+3*M)),L=ym(k,t),F=k.multiplyScalar(D*(1+P)+.015*(L-.42));F.y+=.177;const b=M*.371;v.push(c(F,b*Mt(z),b*vt(z),2,Math.max(.02,Math.min(1,F.y*1.65+.043)*(.88+.12*L))))}y&&l(y,v),y=v}f(y,c(n(0,-.092,0),0,0,2,.02))}else if(e===3)wm(t,c,d,o);else if(e===4){h(n(0,0,0),.461,.463,.418,14,5,0);for(let p=0;p<8;p++){const g=p*2.399,y=.071+.08*r();h(n((.38+.04*r())*Mt(g),.044+.098*r(),.359*vt(g)),y,.104+r()*.145,y,5,3,p*.3)}}else throw new RangeError("Famiglia di barriera sconosciuta");const m=new it;return m.setAttribute("position",new Le(a,3)),m.setAttribute("corallite",new Le(s,4)),m.setIndex(o),m.computeVertexNormals(),i.forEach((p,g)=>m.attributes.normal.setXYZ(g,p.x,p.y,p.z)),m}const{cos:Ys,sin:Xs,PI:km}=Math;function zm(e){let t=101+e*179;const a=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296,s=cn(e),o=s.attributes.position,n=[],r=[],c=[],l=[],i=(k,D)=>k.fromBufferAttribute(o,D),u=new ne,d=u.clone(),h=u.clone(),f=u.clone(),m=u.clone(),p=u.clone(),g=u.clone(),y=u.clone(),S=u.clone(),v=u.clone(),M=u.clone();function x(k,D,P){n.push(k.x,k.y,k.z),l.push(p.x,p.y,p.z),r.push(m.x,m.y,m.z),c.push(D*(.98+P),D*(1.025-.29*P),D*.48)}for(let k=0;k<o.count;k+=3)if(i(u,k),i(d,k+1),i(h,k+2),!(Math.max(u.y,d.y,h.y)<-.355))for(let D=0;D<13;D++){let P=a(),L=a();if(P+L>1&&(P=1-P,L=1-L),p.copy(u).multiplyScalar(1-P-L).addScaledVector(d,P).addScaledVector(h,L),p.y<-.44)continue;f.set(p.x,Math.max(-.33,.16+1.44*p.y),p.z*1.38).normalize(),g.set(-f.z,0,f.x).normalize(),y.crossVectors(f,g);const F=(.044+.07*a())*(.72+.18*Math.max(0,p.y+.3)+.86*Math.max(0,.1-p.y)),b=a()*2*km,w=(.59+1.05*a())*(.59+.94*Math.max(0,p.y+.43)),C=.67*(a()-.52);p.multiplyScalar(.982);for(let A=0;A<3;A++){const T=b+2.4*A,E=.006+.015*a(),_=F*(.65+.65*a()),q=_*(A?.86:.5),$=w*(1.22+2.1*a());m.copy(f).addScaledVector(g,.49*Ys(T)).addScaledVector(y,.49*Xs(T)).normalize(),S.copy(p).addScaledVector(g,-E*Xs(T)).addScaledVector(y,E*Ys(T)),v.copy(p).addScaledVector(g,E*Xs(T)).addScaledVector(y,-E*Ys(T)),M.copy(p).addScaledVector(f,_).addScaledVector(g,q*Ys(T)).addScaledVector(y,q*Xs(T)),x(S,w*.33,C),x(v,w*.41,C),x(M,$,C)}}s.dispose();const z=new it;for(const[k,D]of Object.entries({position:n,normal:r,color:c,origin:l}))z.setAttribute(k,new Le(D,3));return z}const gn=16,Mi=60;function Mm(e,t,a,s,o,n){t.length=0;const r=a.elements;for(const l of e){const{x:i,y:u,z:d}=l.bound.center,h=-(r[2]*i+r[6]*u+r[10]*d+r[14]),f=o/Math.max(1,h),m=l.width*f;if(m<=Mi||!s.intersectsSphere(l.bound))continue;const p=Math.abs(r[0]*i+r[4]*u+r[8]*d+r[12])*f,g=Math.abs(r[1]*i+r[5]*u+r[9]*d+r[13])*f,y=Math.min(n.x*.5-p,n.y*.5-g);l.score=Math.min(m,.5*m+y),l.score>Mi&&t.push(l)}let c=Mi;t.length>gn&&(t.sort((l,i)=>i.score-l.score),c=t[gn].score,t.length=gn);for(const l of t)l.growth=ct.smoothstep(l.score,c,Math.max(c+28,94));return c}function Sm(e){const t=new ea({roughness:.93,vertexColors:!0,side:We});return t.onBeforeCompile=a=>{ns(a.uniforms,e),a.uniforms.sea=e.sea,a.uniforms.noiseMap=e.noiseMap,a.vertexShader=`attribute float emergence; attribute vec3 origin;varying vec3 tipP;
`+a.vertexShader.replace("#include <begin_vertex>",`
     vec3 scale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     // A flat cushion still carries upright shoots with similar thickness.
     vec3 lift=clamp(.36*(scale.x+scale.z)/scale,vec3(.71),vec3(1.56));
     vec3 transformed=origin+(position-origin)*mix(vec3(1.),lift,smoothstep(-.18,.19,origin.y))*emergence;
     tipP=(instanceMatrix*vec4(transformed,1.)).xyz;`),a.fragmentShader=ss+`uniform sampler2D noiseMap;uniform float sea;varying vec3 tipP;
`+_l(a,e)+a.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
     float spray;
     float water=waterline(tipP,spray);
     float up=inverseTransformDirection(normalize(vNormal),viewMatrix).y;
     float moist=max(spray,1.-smoothstep(-.05,.31,tipP.y-water));
     diffuseColor.rgb*=1.-.45*moist;
     if(snow>0.) {
       vec2 ice=texture2D(noiseMap,tipP.xz*.19).rg;
       float flake=driftCover(tipP,up,ice.r,ice.g,water)*(1.-smoothstep(.0,.45,spray));
       diffuseColor.rgb=mix(diffuseColor.rgb,firn(ice.r,ice.g),flake);
     }`).replace("#include <normal_fragment_begin>",`#include <normal_fragment_begin>
     if(!gl_FrontFacing)normal=-normal;`)},Ua(Cr(Al(t,e.cacheBeam),e.solarDepth),e),t}function Pm(e,t,a){const s=[1,2,3].map(l=>({seed:l,sites:[],last:[],buffer:[]})),o=new $t,n=new Sr;function r(l){for(const i of s){const u=l[i.seed+2];if(i.sites.length=i.last.length=i.buffer.length=0,i.mesh&&(i.mesh.visible=!1),!u?.moss)continue;const d=u.matrices;for(let h=0;h<u.moss.length;h++){if(!u.moss[h])continue;const f=16*h,m=Math.max(Math.hypot(d[f],d[f+1],d[f+2]),Math.hypot(d[f+8],d[f+9],d[f+10])),p=Math.hypot(d[f+4],d[f+5],d[f+6]),g=new Ia(new ne().fromArray(d,f+12),.86*Math.max(m,p));i.sites.push({bound:g,width:Math.sqrt(m*p),growth:0,score:0,transform:d.subarray(f,f+16),tint:u.colors.subarray(h*3,h*3+3)})}}}function c(l,i){const u=l.matrixWorldInverse,d=.5*t.res.value.y*l.projectionMatrix.elements[5];n.setFromProjectionMatrix(o.multiplyMatrices(l.projectionMatrix,u));let h=0;for(const f of s){if(!i||!f.sites.length){f.mesh&&(f.mesh.visible=!1);continue}const m=f.buffer;if(Mm(f.sites,m,u,n,d,t.res.value),!f.mesh){const y=zm(f.seed);y.setAttribute("emergence",new Ct(new Float32Array(gn),1).setUsage(mt)),f.mesh=new yn(y,Sm(t),gn),f.mesh.frustumCulled=!1,f.mesh.receiveShadow=!0,f.mesh.instanceColor=new Ct(new Float32Array(3*gn),3),f.mesh.instanceMatrix.setUsage(mt),f.mesh.instanceColor.setUsage(mt),f.warm=!0,e.add(f.mesh)}const p=f.mesh;p.count=m.length,p.visible=p.count>0||f.warm,f.warm=!1,h+=p.count;const g=p.geometry.attributes.emergence;for(let y=0;y<p.count;y++){const S=Math.fround(m[y].growth);g.array[y]!==S&&(g.array[y]=S,g.needsUpdate=!0)}if(!(m.length===f.last.length&&m.every((y,S)=>y===f.last[S]))){f.buffer=f.last,f.last=m;for(let y=0;y<p.count;y++)p.instanceMatrix.array.set(m[y].transform,y*16),p.instanceColor.array.set(m[y].tint,y*3);p.instanceMatrix.needsUpdate=p.instanceColor.needsUpdate=!0}}a.dataset.moss!==String(h)&&(a.dataset.moss=String(h))}return{set:r,select:c}}const{sin:to,cos:Bt,PI:Nn}=Math;function Cm(e,t=!1){const a=[],s=[],o=[];function n(l,i,u,d,h=1){return a.push(l,i,u),s.push(h*d[0],h*d[1],h*d[2]),a.length/3-1}const r=[1,1,1];if(e==="shoots"){const l=(i,u)=>Je(i,u,849)/4294967296;for(let i=0;i<6;i++){const u=2.41*i+l(i,21),d=i%2?.18:-.19,h=i%2?-.15:.14,f=.158+l(i,25)*.21,m=.026+.039*l(i,24),p=Bt(u),g=to(u),y=.12+.44*l(i,28),S=[.79,.93,.91],v=n(d,-.087,h,S,.26),M=n(d+p*f*.46,y*.75,h+g*f*.46,S,.89),x=n(d+p*f*.56-g*m,y*.74,h+g*f*.56+p*m,S,1.29),z=n(d+p*f*.55+g*m,y*.63,h+g*f*.55-p*m,S,.53),k=n(d+p*f,y,h+g*f,S,1.11);o.push(v,M,x,v,z,M,x,M,k,M,z,k)}for(let i=0;i<14;i++){const u=i*2.39+l(i,1)*1.84,d=.39+.65*l(i,2),h=l(i,3),f=.74*(l(i,4)-.5),m=.74*(l(i,5)-.5),p=l(i,6),g=.57+.67*l(i,7),y=p>.79?[1.32,1.05,.69]:p>.51?[1.18,1.08,.72]:[.91,.99,1.04];let S,v;const M=p>.74?4:p<.48?2:3;for(let x=0;x<=M;x++){const z=x/M,k=d*z*(.076+(.084+p*.267)*z),D=u+.66*z*(h-.52),P=f+k*Bt(D),L=m+k*to(D),F=-.13+d*z*(1.12-.69*p*z+.51*p*(1-z)),b=(.012+.011*l(i,9))*(1-.79*z*z),w=D+1.57+(l(i,11)-.5)*2.8+.41*z,C=Bt(w)*b,A=to(w)*b,T=(.18+.91*z)*g;if(x===M)o.push(S,v,n(P,F,L,y,T*1.27));else{const E=n(P-C,F,L-A,y,T*.76),_=n(P+C,F+.031,L+A,y,T*1.34);x&&o.push(S,v,E,E,v,_),S=E,v=_}}}}else if(e==="gravel"&&t){const i=n(0,-.469,0,r,.23);for(let d=0;d<3;d++)for(let h=0;h<12;h++){const f=h*2*Nn/12+d*.187,m=[.445,.488,.321][d]*(1+.045*to(3*f+.63)+.031*Bt(f)),p=[-.199,.113,.355][d]+.039*Bt(3*f+1.1);n(m*Bt(f),p,m*to(f),r,[.51,.91,1.076][d]+.065*Bt(f+2.56))}const u=n(.04,.454,-.053,r,1.13);for(let d=0;d<12;d++){const h=d+1,f=(d+1)%12+1;o.push(i,h,f,u,f+24,h+24);for(let m=0;m<24;m+=12)o.push(h+m,h+m+12,f+m,f+m,h+m+12,f+m+12)}}else if(e==="gravel"){const i=n(0,-.478,0,r,.27);for(let d=0;d<2;d++)for(let h=0;h<7;h++){const f=h*2*Nn/7+d*.29,m=(d?.401:.49)*(1+.098*to(3*f+.66)+.037*Bt(f)),p=(d?.285:-.095)+.067*Bt(f*3+1.1);n(m*Bt(f),p,m*to(f),r,(d?1.09:.66)+.095*Bt(f+2.56))}const u=n(.043,.442,-.072,r,1.14);for(let d=0;d<7;d++){const h=d+1,f=(d+1)%7+1;o.push(i,h,f,h,h+7,f,f,h+7,f+7,u,f+7,h+7)}}else if(e==="wood")for(let i=0;i<4;i++){const u=i/3,d=1.04-.36*u;for(let h=0;h<=6;h++){const f=h*1.21*Nn/6-.33,m=(.73+.16*to(f*4+.27))*to(f)*d+.09*to(Nn*u),p=d*Bt(f)*.67+.12*to(Nn*u),g=n(1.32*u-.16,m,p,r,.67+.46*to(f)+.21*Bt(f*3+1.5));h&&i&&o.push(g-6-2,g-1,g-6-1,g-1,g,g-6-1)}}else throw new Error(e);const c=new uo;return c.setAttribute("position",new Le(a,3)),c.setAttribute("color",new Le(s,3)),c.setIndex(o),c.computeVertexNormals(),c}function Dm(e,t){const a=e==="shoots",s=e==="wood",o=new dr({vertexColors:!0,side:a||s?We:E0});return o.customProgramCacheKey=()=>"shore-patch-"+e,o.onBeforeCompile=n=>{for(const r of["time","sea","hasCascade","cascades","airForce","beach","breeze","res","season","snow","noiseMap","crownMatrix","crownDepth","canopyPower"])n.uniforms[r]=t[r];n.vertexShader=`attribute vec4 site,aspectTint;
      uniform float time,airForce,sea,season,snow;
      uniform float hasCascade;
      uniform sampler2D cascades;
      varying float stage;
      uniform vec2 breeze,res;
      varying vec3 siteWorld;
    `+n.vertexShader.replace("#include <color_vertex>",`
      #include <color_vertex>
      vec3 dims=aspectTint.xyz;
      float c=cos(site.w),s=sin(site.w);
      mat2 rot=mat2(c,s,-s,c);
      vec3 p=position;
      float axial=-dot(viewMatrix*vec4(site.xyz,1.),vec4(0.,0.,1.,0.));
      float size=res.y*.5*abs(projectionMatrix[1].y)/max(.1,axial);
      float fade=smoothstep(${U1[e]},${a?"14.,dims.y":s?"4.,dims.z":"5.2,dims.x"}*size);
      vec3 pigment=mod(floor(aspectTint.w/vec3(65536.,256.,1.)),256.)/255.;
      float phase=fract(dot(site.xz,vec2(.389,4.156)));
      pigment=pow(pigment,vec3(2.2));
      stage=sea+(hasCascade>.5?texture2D(cascades,site.xz*(2.5/161.)+.5).r:0.);
      float wet=1.-smoothstep(-.04,.26,site.y-stage);
      ${a?`
      float bend=max(.0,p.y);
      float breezePhase=dot(site.xz,breeze)*.68-time*2.7;
      float drag=.74+.25*sin(breezePhase)+.16*sin(time*6.8+position.x*5.7);
      p.y*=fade*(1.-.86*snow);
      float scatter=.68+.41*phase+.33*dot(position.xz,vec2(c,s));
      p.y*=scatter;
      p.xz+=bend*vec2(.14*(phase-.5),.087*c);
      p*=dims;
      p.xz=rot*p.xz+.29*breeze*airForce*drag*bend*bend*dims.y;
      if(season>=3.)pigment=mix(pigment,vec3(1.1,.847,.449)*pigment.g,season==3.?.51:.86);
      pigment*=.73+.45*phase;
      `:s?`
      float slender=1.-smoothstep(.021,.038,dims.z);
      float leaf=slender*smoothstep(-.044,-.01,dims.y);
      float bow=sin(3.141592*clamp(position.x,0.,1.));
      float curve=bow*dims.x*slender*(phase-.5)*.49;
      // Collapse the cross section, not the endpoints. Flattening only
      // the height left a little blade across the slope at the LOD cut.
      p=vec3(position.x*dims.x,
          position.x*dims.y+fade*dims.z*(position.y-.18*slender
          +bow*slender*(.39-leaf*.33)),
          fade*(position.z*dims.z*(1.+leaf*.73)+curve));
      p.xz=rot*p.xz;
      pigment*=.7+.51*phase;
      pigment*=1.-slender*.31*(1.-bow);
      dims.y=dims.z;
      `:`
      p.x += (.39*phase-.2)*p.y;
      p.y *= .87+.35*fract(17.37*phase);
      p*=dims; p.xz=rot*p.xz;
      p.y-=.81*dims.y*(1.-fade);
      pigment*=mix(vec3(.79+.51*phase),vec3(.362,.38,.375),wet);
      `}
      float snowy=smoothstep(.57,1.08,snow+.2*normal.y+.18*phase)*(1.-wet);
      vColor.rgb*=mix(pigment,vec3(.82,.87,.96),snowy);
      siteWorld=site.xyz+p;
    `).replace("#include <beginnormal_vertex>",`
      #include <beginnormal_vertex>
      objectNormal=normalize(objectNormal/max(vec3(.01),dims));
      objectNormal.xz=rot*objectNormal.xz;
      ${a?"objectNormal=normalize(vec3(objectNormal.x,.78+.3*abs(objectNormal.y),objectNormal.z));":""}
    `).replace("#include <begin_vertex>","vec3 transformed=siteWorld;"),n.fragmentShader=(a?is:"")+`
      varying vec3 siteWorld;
      uniform sampler2D noiseMap;
      varying float stage;
      uniform float sea,beach;
    `+n.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      ${a?"":`
        vec2 st=(siteWorld.xz+siteWorld.y*vec2(.51,.89));
        vec3 fleck=texture2D(noiseMap,st*vec2(.39,.48)).rgb;
        diffuseColor.rgb*=.41+.74*fleck.g+.41*fleck.r;
        diffuseColor.rgb+=vec3(.076,.056,.029)*smoothstep(.77,.94,.33*fleck.b+.67*fleck.g);
        ${s?"":`
        if(beach>0.){
          vec3 mineral=texture2D(noiseMap,st*3.47+siteWorld.yz*1.52).rgb;
          float quartz=smoothstep(.72,.93,.66*mineral.g+.34*mineral.b);
          diffuseColor.rgb*=.57+.52*mineral.b+.37*mineral.r;
          diffuseColor.rgb+=vec3(.21,.178,.14)*quartz;
        }`}
      `}
    `).replace("#include <lights_fragment_end>",`
      #include <lights_fragment_end>
      ${a?`
        float beneath=canopyPower>0.?underLeaves(siteWorld,.91):0.;
        reflectedLight.directDiffuse*=1.-.93*beneath;
        reflectedLight.indirectDiffuse*=1.-.22*beneath;
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse+=.054*(1.-beneath)*diffuseColor.rgb*directionalLights[0].color;
        #endif`:s?"":`
          #if NUM_DIR_LIGHTS > 0
            vec3 halfway=directionalLights[0].direction+normalize(vViewPosition);
            halfway*=inversesqrt(max(.00001,dot(halfway,halfway)));
            float film=1.-smoothstep(-.06,.22,siteWorld.y-stage);
            float glimmer=pow(max(0.,dot(normal,halfway)),57.);
            reflectedLight.directDiffuse+=directionalLights[0].color*.082*glimmer*film;
          #endif`}
    `)},a||Al(o,t.cacheBeam),Ua(Cr(o,t.solarDepth),t),o}function qm(e,t,a){const s=e==="shoots",o=Dm(e,a);let n,r,c,l,i,u=0,d=new Uint8Array(0);function h(S){u>=S||(r&&(t.remove(r),n.dispose()),n=Cm(e,m),u=Math.ceil(1.21*S/256)*256,c=new vl(new Float32Array(Ln*u),Ln),c.setUsage(mt),n.setAttribute("site",new co(c,4,0)),n.setAttribute("aspectTint",new co(c,4,4)),r=new De(n,o),s&&r.layers.set(1),r.frustumCulled=!1,r.receiveShadow=!0,r.visible=!1,t.add(r))}const f=new Ia;let m=!1;function p(S){const v=e==="gravel"&&!!a.beach.value;v!==m&&(m=v,u=0),l=S,i=!0,d=new Uint8Array((S?.bounds.length??0)/Ts),r&&(r.visible=!1)}function g(S,v,M,x){if(!l||!x)return r&&(r.visible=!1),0;const{bounds:z,sites:k}=l;let D=0;for(let P=0,L=0;P<z.length;P+=Ts,L++){const F=M*z[P+6],b=f.center.fromArray(z,P);f.radius=z[P+3];const w=-(v[2]*b.x+v[6]*b.y+v[10]*b.z+v[14]),C=Number(w<F+f.radius&&S.intersectsSphere(f));d[L]!==C&&(i=!0),d[L]=C,C&&(D+=z[P+5]-z[P+4])}if(r&&(r.visible=!!D),!D)return!r&&k.length&&(h(1),n.instanceCount=0,r.visible=!0),0;if(i){h(D/Ln),r.visible=!0;let P=0;for(let L=0;L<d.length;L++){if(!d[L])continue;const F=z[L*Ts+4],b=z[L*Ts+5];c.array.set(k.subarray(F,b),P),P+=b-F}c.clearUpdateRanges(),c.addUpdateRange(0,D),c.needsUpdate=!0,n.instanceCount=D/Ln,i=!1}return D/Ln}function y(){r?.visible&&n.instanceCount===0&&(r.visible=!1)}return{set:p,select:g,settled:y}}function Fm(e,t,a){const s=["gravel","shoots","wood"],o=s.map(h=>qm(h,e,t)),n=new $t,r=new Sr,c=t.rootMat.value,l=c.image.data;function i(h){c.image.data=h?.mass??l,c.needsUpdate=!0;for(let f=0;f<s.length;f++)o[f].set(h?.[s[f]])}function u(h,f){h.updateMatrixWorld(),n.multiplyMatrices(h.projectionMatrix,h.matrixWorldInverse),r.setFromProjectionMatrix(n);const m=.5*t.res.value.y*h.projectionMatrix.elements[5],p=o.map(g=>g.select(r,h.matrixWorldInverse.elements,m,f));a.dataset.margin=p.join(",")}function d(){for(const h of o)h.settled()}return{set:i,select:u,settled:d}}function Lm(){const e=document.querySelector(".plinth");let t;const a=new $t,s=new $t,o=new $t;return(n,r)=>{const c=innerWidth*.5,l=innerHeight*.5;a.set(.1,0,0,-32,0,0,-.1,r.base.value,0,.1,0,-32,0,0,0,1),s.set(c,0,0,c,0,-l,0,l,0,0,1,0,0,0,0,1),o.copy(s).multiply(n.projectionMatrix).multiply(n.matrixWorldInverse).multiply(a),o.multiplyScalar(1/Math.max(1,o.elements[15])),e.style.transform="matrix3d("+o.elements.join(",")+")";const i=1-r.cloud.value*.72,u=r.sun.value,d=24*i*(1.46-u.y),h=36+18*(1-i),f="0 3px 7px 3px rgb(6 17 20 / .39), 0 2px 27px 5px rgb(6 21 22 / .25), "+-u.x*d+"px "+-u.z*d+"px "+h+"px 11px rgb(14 25 36 / "+(.12+.26*i)+")";t!==f&&(t=f,e.style.boxShadow=f)}}const{sin:Nt,cos:Zs,hypot:Am,min:Ks,max:Sa,exp:p0}=Math;function Em(e,t,a){const s=e.seed*1.35,o=Nt(.61*t+s)*Nt(.83*a)+.45*Nt(t*1.47+a*.91+s)+.25*Nt(2.23*a-t*3),n=Zs(t*.23+s)*Nt(a*.22)+.42*Zs(t*.45+a*.32+s);let r=-e.depth+[1.37,.28,1.8,.65,.4,0][e.bed]*(n+.34*o);if(e.bed===4&&(r+=Ks(1.38,((t+4*Nt(a*.16))/17)**2)*e.depth),e.islands){let c=function(l,i,u,d,h){const f=(a-i)/d,m=(t-l)/u,p=Am(m+.22*Nt(3*f+s)+.14*f,f+.21*Zs(m*3.1+s))+.118*n+.037*o,g=h*(1-Sa(0,p)**1.45)+.25*o+.52*n;return Sa(-e.depth,Ks(h*1.1,g*.76-Sa(0,p-1.28)**2*6))+.38*p0(-((p-1)**2)*9)};if(e.landform?r=Sa(r,xu(e,t,a)):(r=Sa(r,c(-14,-7,12,8,e.relief+.25)),e.islands>1&&(r=Sa(r,c(13,-11,8.5,6.4,e.relief*.67+.22)))),e.type<2&&e.bed<2&&Math.abs(r)<2.1){const l=(e.strand??65)/100,i=1-(r/2.1)**2,u=.8*Nt(1.39*t+.94*a+s)*Zs(.72*t-1.11*a)+.61*Nt(.55*t-.82*a+o*.53)+.22*o;r+=l*i**3*(-.76*r+.092*u)}}if(e.type===4&&e.bed===4&&e.islands){const c=p0(-(((a+9)/8.6)**2))*(e.islands>1?1:.52),l=-4*Nt(a*.16)*(1-c)+1.55*c+.32*Nt(.56*a+s),i=(15.4-9.15*c)*(1+.028*n),u=(t-l)/i,d=e.depth*(.82+.27*c)*(u*u-1)+.14*n+.07*o,h=Sa(0,1-Math.abs(r-d)/.78);r=Ks(r,d)-.195*h*h}if(e.type===4&&e.bed===4){const c=t+4*Nt(a*.16),l=.5+.5*Math.tanh(.33*c*Nt(a*.16)+.42*n),i=Math.exp(-((r-.24)**2)/7.6);r+=i*((.24-r)*(.26+.54*l)+.088*o+.057*n)}if((e.bed===3||e.bed===4)&&e.bankRelief&&r>-1.6&&r<3.2){const c=Ks(1,(r+1.6)*1.2,(3.2-r)*.6),l=e.bed===4?t+3.3*Nt(a*.16):t-a*.3,i=Ta(l*1.14,a*.71,e.seed+251),u=Ta(.55*t,.63*a,e.seed+417),d=Ta(1.78*t,1.83*a,e.seed+413);r+=c*(e.bankRelief/100)*(.124*i+.097*u+.074*d)}return r}function Tm(e,t,a){if(!t||a<=6||a>=18)return e;const s=Math.min(1,Math.sin((a-6)*Math.PI/12)*1.76),o=t*Math.PI/180*s*s*(3-2*s),n=Math.hypot(e.x,e.z);if(n<1e-8)return e;const r=Math.atan2(e.y,n),c=Math.min(1.46,Math.max(.039,r+o)),l=Math.cos(c)/n;return e.x*=l,e.z*=l,e.y=Math.sin(c),e}function Rm(e,t,a){const{direct:s=50,cloud:o=0,sunTurn:n=0,amber:r=0,type:c}=e,l=o/100,i=(s-50)/50,u=t*(1-.78*a),d=(.29+t*2.35)*(1-.83*l)+2.1*a,h=.51+t*1.13+.36*a,f=i*u,m=f*(i>0?1.12*(1-l):1);return{angle:n*Math.PI/180,sun:d*(1+m),sky:h*(1-.55*f*(1-l)),beam:1+m,amber:c===3||c===4?r*.01:0}}const _m=`
  uniform sampler2D s2;
  uniform vec3 sun;
  uniform float power;
  varying vec2 origin;
  varying vec2 bands;
  void main() {
    vec2 p=position.xy;
    vec2 gradient=textureLod(s2,p,0.).xy*power;
    vec3 n=normalize(vec3(-gradient.x,1.,-gradient.y));
    vec3 ray=refract(-sun,n,1./${xt});
    vec2 tilt=ray.xz/max(.01,-ray.y)+sun.xz*inversesqrt(${xt*xt-1}+sun.y*sun.y);
    float deep=float(gl_InstanceID);
    float distance=mix(${yr[0]},${yr[1]},deep);
    vec2 miss=clamp(tilt*distance,vec2(-.73),vec2(.73));
    vec2 target=p+miss/${B1}.;
    origin=p*dimensions;
    bands=vec2(1.-deep,deep);
    gl_Position=vec4(target*2.-1.,0.,1.);
  }
`,Nm=`
  varying vec2 origin;
  varying vec2 bands;
  void main(){
    // Inverse area of a projected triangle, in light-map pixels.
    // Keep the determinant, even when the two gradients are oblique.
    vec2 x=dFdx(origin),y=dFdy(origin);
    float ratio=abs(x.x*y.y-x.y*y.x);
    gl_FragColor=vec4(bands*min(1.,ratio/${O1}.),.0,.0);
  }
`,jm=`
  varying vec2 p;
  void main(){
    p=position.xy;
    gl_Position=vec4(p,.0,1.);
  }
`,Im=`
  uniform highp sampler2DShadow solarDepth;
  uniform mat4 worldToSun;
  uniform float sea;
  varying vec2 p;
  ${is}
  void main(){
    vec3 site=vec3(p.x*32.,sea+.033,p.y*32.);
    vec3 uv=(worldToSun*vec4(site,1.)).xyz;
    float sky=texture(solarDepth,uv);
    if(canopyPower>0.)sky*=1.-underLeaves(site,1.05);
    gl_FragColor=vec4(0.,0.,0.,sky);
  }
`;function $m(e){const o=new uo,n=new Pt(144/128,144/128,144,144);n.translate(.5+.5/128,.5+.5/128,0),o.setIndex(n.index),o.setAttribute("position",n.attributes.position),o.instanceCount=2;const r=new De(o,new je({uniforms:{s2:{value:null},power:{value:0},sun:{value:null}},vertexShader:`const float dimensions=${e}.;
`+_m,fragmentShader:Nm,side:We,transparent:!0,depthWrite:!1,depthTest:!1,blending:pl,blendSrc:bn,blendDst:bn,blendEquation:T0}));return r.material.forceSinglePass=!0,r.frustumCulled=!1,r}function Vm(e,t){const s=new ga,o=new Mr,n=$m(384),r=n.material.uniforms,c=new De(new Pt(2,2),new je({uniforms:{...e,worldToSun:{value:t.shadow.matrix}},vertexShader:jm,fragmentShader:Im,depthWrite:!1,depthTest:!1,blending:Of}));c.frustumCulled=!1,o.add(c,n);const l=new $e(384,384,{wrapS:ko,wrapT:ko,depthBuffer:!1,generateMipmaps:!0,minFilter:Et,magFilter:bt});return function(u){n.visible=e.river.value<.5,r.s2.value=e.s2.value,r.sun.value=e.sun.value,r.power.value=c2(e.amp.value,e.lake.value);const d=u.getRenderTarget(),h=u.shadowMap.needsUpdate;u.shadowMap.needsUpdate=!1;try{u.setRenderTarget(l),u.render(o,s)}finally{u.setRenderTarget(d),u.shadowMap.needsUpdate=h}return l.texture}}function Um(e,t){const a=[0,1].map(()=>new $e(256,256,{type:xn,depthBuffer:!1}));let s=0,o="";t.froth={value:a[0].texture};const n={value:0},r={value:0},c=new De(new Pt(2,2),new je({uniforms:{...t,dt:n,keep:r},depthTest:!1,depthWrite:!1,vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:`
 uniform sampler2D shore,travel,flow,froth,d0,d1,d2;
 uniform float time,amp,river,roughSea,dt,keep,speed,beach;
 uniform vec2 breeze;
 ${El}
 ${rs}
 uniform float flowPhase;
 varying vec2 v;
 void main(){
  vec2 q=(v-.5)*64.;
  vec4 bed=texture2D(shore,q*(2.5/161.)+.5);
  float h=-bed.r;
  if(h<-.58){gl_FragColor=vec4(0.);return;}
  vec4 tr=texture2D(travel,v);
  vec2 f=vec2(0.);
  if(river>.5){
    vec2 flowHere=texture2D(flow,q*(2.5/161.)+.5).xy;
    f=threadVelocity(q,flowHere,bed.ba,flowPhase)*speed;
  }
  float phase=beachPhase(q,tr.r,time);
  float impact=sin(phase);
  float swash=1.-smoothstep(.15,2.1,h);
  vec2 adv=river>.5?f:mix(breeze*.32,tr.gb*(.32+impact*1.28),swash);
  vec2 from=v-clamp(adv,vec2(-4.),vec2(4.))*dt/64.;
  vec2 old=texture2D(froth,from).rg*keep;
  float bank=(1.-smoothstep(.04,1.3,abs(h)))*smoothstep(-.23,.09,h);
  float exposed=.23+.77*smoothstep(-.61,.62,dot(breeze,tr.gb)+.35*sin(.75*q.x+.91*q.y+.84*time));
  float hit=bank*smoothstep(-.08,.95,impact)*min(1.12,tr.a)*exposed;
  float source;
  if(river>.5){
   float speedHere=length(f);
   float rapid=smoothstep(.40,1.04,speedHere/sqrt(9.81*max(.12,h)));
   float shear=min(1.,length(dFdx(f))*2.+length(dFdy(f))*2.);
   float pulse=.55+.45*sin(q.y*3.+q.x*1.9+time*(1.4+.74*speed)+1.8*sin(q.x*1.3+time));
   float activeFlow=smoothstep(.04,.77,speedHere);
   // Keep air entrainment patchy. A submerged bar is not a continuous breaker.
   float strike=bed.g*(.27+.54*pulse);
   float seam=smoothstep(.17,.85,shear)*(.15+.32*pulse);
   float flank=smoothstep(.11,.47,length(bed.ba)*vortices)*smoothstep(.085,.45,shear);
   seam=max(seam,flank*(.24+.64*pulse));
   source=max(strike,max(rapid*(.10+.43*pulse),seam))*activeFlow;
   impact=pulse*activeFlow;
   hit=bank*.12*impact;
  }else{
   vec4 big=texture2D(d0,q/600.);
   vec4 mid=texture2D(d1,q/85.);
   vec4 cap=texture2D(d2,q/12.);
   float compression=1.-mid.w+.55*(1.-cap.w)+.28*(1.-big.w);
   // Entrain air where waves compress and curl over. Turbulence
   // decays slowly in .w. The separate history transports the residue.
   float breakage=smoothstep(.17,.43,compression)*smoothstep(-.10,.32,mid.y+.085*big.y+.06);
   float whitewater=hit+bed.g*(.43+.64*smoothstep(-.55,.65,impact));
   source=whitewater*(roughSea>.5?.79:1.)+
      breakage*smoothstep(.4,2.,h)*smoothstep(.72,1.22,amp)*(roughSea==1.?.82:1.);
  }
  float energy=smoothstep(.04,1.04,amp);
  if(river>.5)energy=smoothstep(.03,.94,amp);
  float fading=mix(.60+.07*river,.38,(1.-river)*smoothstep(.82,1.22,amp)*smoothstep(.3,2.,h));
  float density=max(old.r*exp(-dt*fading),source*energy);
  float film=max(old.g*exp(-dt*.86),max(hit,bed.g*max(.0,impact))*energy);
  // Unlike the entrained foam, wet grains do not travel. The blue channel
  // is the thin wash, alpha is the slower drying of the same patch of sand.
  vec2 trace=vec2(0.);
  if(beach>.5 && amp>0. && h<.28){
    float swept=smoothstep(-.016,.031,h+uprush(-h,tr,amp,phase));
    vec2 history=texture2D(froth,v).ba*keep;
    trace=max(history*exp(-dt*vec2(mix(3.35,1.85,smoothstep(.72,1.16,amp)),.245)),vec2(swept));
  }
  gl_FragColor=vec4(min(1.,density),film,trace);
 }`}));c.frustumCulled=!1;const l=new ga;return(i,u)=>{r.value=o===u?1:0,o=u,n.value=i,s^=1,e.setRenderTarget(a[s]),e.render(c,l),e.setRenderTarget(null),t.froth.value=a[s].texture}}const Wm=`
uniform sampler2D distances,support;
uniform vec4 plane,optic,lensRange;
uniform vec2 anchor,res;
uniform vec4 pin;
uniform mat4 worldToClip;
varying vec3 coc;
float inv(float d){return mix(1./lensRange.x,1./lensRange.y,d);}
float median(float a,float b,float c){return max(min(a,b),min(max(a,b),c));}
void main(){
  gl_Position=vec4(position.xy,0.,1.);
  vec2 stepX=vec2(1.35/res.x,0.),stepY=vec2(0.,1.35/res.y);
  float fd=texture2D(distances,anchor).r;
  // A thin rail or a gap between leaves should not pull focus across the bay.
  vec2 x=vec2(texture2D(distances,anchor+stepX).r,texture2D(distances,anchor-stepX).r);
  vec2 y=vec2(texture2D(distances,anchor+stepY).r,texture2D(distances,anchor-stepY).r);
  // Median of five. Sort each pair and throw away the two extremes.
  fd=median(max(min(x.x,x.y),min(y.x,y.y)),min(max(x.x,x.y),max(y.x,y.y)),fd);
  float focus=plane.x;
  float axis=0.;
  if(plane.w!=0.)focus-=(texture2D(support,vec2(.5)).x-optic.w)*plane.w;
  else if(fd<.999999){focus=1./inv(fd);axis=anchor.y-.5;}
  if(pin.w>.5){
    vec4 p=worldToClip*pin;
    if(p.w>lensRange.x){
      // Ease back to AF only after the pin leaves the frame.
      float keep=1.-smoothstep(1.,1.24,max(abs(p.x),abs(p.y))/p.w);
      focus=mix(focus,p.w,keep);
      axis=mix(axis,.5*p.y/p.w,keep);
    }
  }
  // The thin-lens equation has no real image at or inside f.
  focus=max(max(2.,1.04*optic.y),focus+plane.y);
  float scale=optic.x/(1.-optic.y/focus);
  coc=vec3((1./focus-optic.z*(.5+axis))*scale,optic.z*scale,scale);
}`,nf=`
uniform sampler2D distances,film;
uniform vec2 res;
uniform vec4 plane,lensRange;
varying vec3 coc;
float radiusAt(vec2 uv) {
  float d=texture2D(distances,uv).r;
  float defocus=mix(1./lensRange.x,1./lensRange.y,d)*coc.z-(coc.x+coc.y*uv.y);
  // Projected disc radius, positive on the near side. Protect subpixel detail.
  return clamp(defocus,-plane.z,plane.z);
}
`,Bm=nf+`
layout(location=1) out vec4 foreground;
void main(){
  vec2 uv=gl_FragCoord.xy*2./res;
  float r=radiusAt(uv);
  float spacing=min(2.,max(1.,plane.z*.4));
  vec2 shift=vec2(spacing)/res;
  vec4 around=vec4(radiusAt(uv+shift),radiusAt(uv-shift),
                   radiusAt(uv+vec2(shift.x,-shift.y)),radiusAt(uv+vec2(-shift.x,shift.y)));
  float nearest=max(max(around.x,around.y),max(around.z,around.w));
  if(abs(r)<1.55 && nearest<1.8){
    gl_FragColor=texture2D(film,uv);
    foreground=vec4(0.);
    return;
  }
  vec4 farSum=vec4(0.);
  float total=0.;
  vec3 front=vec3(0.);
  float coverage=0.;
  float disk=max(1.45,abs(r));
  float cell=spacing*spacing/3.14159265;
  for (int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){
    vec2 delta=vec2(float(i),float(j))*spacing;
    float dist=length(delta);
    vec2 tap=uv+delta/res;
    float t=radiusAt(tap);
    vec4 rgba=texture2D(film,tap);
    float nearWeight=smoothstep(dist-.82,dist+.82,t)*smoothstep(1.5,2.4,t)
                        *cell/max(2.25,t*t);
    front+=nearWeight*rgba.rgb;
    coverage+=nearWeight*rgba.a;
    float visible=1.-smoothstep(.42,1.64,t-min(0.,r));
    float farWeight=visible*smoothstep(dist-.95,dist+.95,disk);
    farSum+=rgba*farWeight;
    total+=farWeight;
  }
  foreground=vec4(front/max(1.,coverage),min(1.,coverage));
  gl_FragColor=total>.001?farSum/total:texture2D(film,uv);
}`,Om=nf+`
uniform sampler2D background,foreground;
uniform float guide;
uniform vec3 reticle;
void main(){
  vec2 uv=gl_FragCoord.xy/res;
  vec4 pixel=texture2D(film,uv);
  float r=radiusAt(uv),size=abs(r);
  if(size<2.6 && pixel.a>.95){
    // Compact optical footprint. A focused pixel keeps almost all its contrast.
    vec2 f=vec2(clamp(.41*size,.35,.92))/res;
    vec2 g=vec2(f.x,-f.y);
    vec3 a=texture2D(film,uv+f).rgb,b=texture2D(film,uv-f).rgb;
    vec3 c=texture2D(film,uv+g).rgb,e=texture2D(film,uv-g).rgb;
    vec3 span=max(max(a,b),max(c,e))-min(min(a,b),min(c,e));
    float aa=.63*smoothstep(.045,.20,max(max(span.x,span.y),span.z));
    pixel.rgb=mix(pixel.rgb,.25*(a+b+c+e),mix(aa,.92,smoothstep(.62,1.95,size)));
  }
  if(plane.z>0.){
    vec2 layerUV=gl_FragCoord.xy/(2.*ceil(res*.5));
    vec4 fg=texture2D(foreground,layerUV);
    vec4 bg=texture2D(background,layerUV);
    pixel=mix(pixel,bg,smoothstep(1.58,2.6,size));
    pixel=fg+pixel*(1.-fg.a);
  }
  if(guide>.5 && pixel.a>.8){
    float band=1.-smoothstep(.5,1.2,size);
    float l=dot(pixel.rgb,vec3(.2126,.7152,.0722));
    pixel.rgb=mix(vec3(l*.41),pixel.rgb*.79+vec3(.04,.25,.147),band);
    // Mark the measured point only in the focus assistant, never in the photo.
    vec2 delta=abs(gl_FragCoord.xy-reticle.xy)/reticle.z;
    float sides=abs(max(delta.x,delta.y)-10.);
    float corners=smoothstep(3.,4.,min(delta.x,delta.y));
    pixel.rgb=mix(pixel.rgb,vec3(.012),corners*(1.-smoothstep(1.,2.,sides)));
    pixel.rgb=mix(pixel.rgb,vec3(1.),corners*(1.-smoothstep(.38,1.15,sides)));
  }
  // Coverage is premultiplied in linear light. Convert the colour alone,
  // then restore premultiplication for the browser's transparent canvas.
  gl_FragColor=vec4(pixel.rgb/max(.0001,pixel.a),pixel.a);
  #include <colorspace_fragment>
  gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(1.))*pixel.a;
}`;function Hm(e,t){const a=new $e(1,1,{depthTexture:new pa(1,1)});a.texture.colorSpace=ml;const s=new $e(1,1,{depthBuffer:!1,count:2,type:xn}),o=new $e(1,1,{depthBuffer:!1,type:Va,minFilter:fo,magFilter:fo}),n={film:{value:a.texture},distances:{value:a.depthTexture},support:t.support,res:t.res,lensRange:t.lensRange,plane:{value:new Tt},optic:{value:new Tt},anchor:{value:new yo},pin:{value:new Tt(0,0,0,0)},reticle:{value:new ne(-100,-100,1)},clipToWorld:{value:new $t},worldToClip:{value:new $t},background:{value:s.textures[0]},foreground:{value:s.textures[1]},guide:{value:0}},r=new ga,c=new Pt(2,2);function l(g,y=Wm){const S=new De(c,new je({depthTest:!1,depthWrite:!1,uniforms:n,vertexShader:y,fragmentShader:g}));return S.frustumCulled=!1,S}const i=l(Bm),u=l(Om),d=l(`
    uniform sampler2D distances;
    uniform mat4 clipToWorld;
    uniform vec2 anchor;
    void main(){
      float d=texture2D(distances,anchor).r;
      vec4 p=clipToWorld*vec4(vec3(anchor,d)*2.-1.,1.);
      gl_FragColor=vec4(p.xyz/p.w,1.-step(.999999,d));
    }`,"void main(){gl_Position=vec4(position.xy,0.,1.);}");let h=0,f=!1;const m=new Tt;function p(g,y,S,v,M,x,z,k=!1){if(x){f=!1,e.render(g,y);return}const D=y.position.distanceTo(S),{focal:P,scale:L,gradient:F,offset:b,tanHalf:w}=S1(y.aspect,D,v,t.eye.value.y,y.position.y-v.level),{x:C,y:A}=t.res.value;if(a.setSize(C,A),s.setSize(Math.ceil(C/2),Math.ceil(A/2)),n.guide.value=Number(k),n.plane.value.set(D,b,L?Math.min(5.15,A*.0047):0,M&&t.drive.value.x>=0?t.eye.value.y:0),n.optic.value.set(A*L,P/10,F*2*w,v.level),e.setRenderTarget(a),e.render(g,y),n.worldToClip.value.multiplyMatrices(y.projectionMatrix,y.matrixWorldInverse),f=!0,k){const T=n.reticle.value;T.set(z.x*C,z.y*A,e.getPixelRatio()),n.pin.value.w>.5&&(m.copy(n.pin.value).applyMatrix4(n.worldToClip.value),m.w>y.near&&Math.max(Math.abs(m.x),Math.abs(m.y))<=m.w&&(T.x=(m.x/m.w+1)*C*.5,T.y=(m.y/m.w+1)*A*.5))}n.anchor.value.copy(z),L&&(e.setRenderTarget(s),e.render(i,r)),e.setRenderTarget(null),e.render(u,r)}return p.edges=g=>{a.samples!==g&&(a.dispose(),a.samples=g)},p.pinnedDepth=()=>!f||n.pin.value.w<.5?0:(m.copy(n.pin.value).applyMatrix4(n.worldToClip.value),Math.max(Math.abs(m.x),Math.abs(m.y))<=m.w?m.w:0),p.lockOn=(g,y=7)=>{if(!p.pinnedDepth())return!1;const S=(m.x/m.w+1)*.5,v=(m.y/m.w+1)*.5;return Math.hypot((g.x-S)*innerWidth,(g.y-v)*innerHeight)>y?!1:(g.set(S,v),!0)},p.subject=()=>n.pin.value.w>.5?n.pin.value.toArray().slice(0,3):null,p.restore=g=>{h++,n.pin.value.set(g[0],g[1],g[2],1)},p.pin=(g,y)=>{const S=++h;if(!g){n.pin.value.w=0;return}if(!f)return y(!1);const v=e.getRenderTarget();n.anchor.value.copy(g),n.clipToWorld.value.copy(n.worldToClip.value).invert();try{e.setRenderTarget(o),e.render(d,r),e.readRenderTargetPixelsAsync(o,0,0,1,1,new Float32Array(4)).then(M=>{if(h!==S)return;const x=M?.[3]>.5&&M.every(Number.isFinite);x&&n.pin.value.fromArray(M),y(x)},()=>{h===S&&y(!1)})}finally{e.setRenderTarget(v)}},p}function Gm(){const e=[],t=[],a=[],{cos:s,sin:o,PI:n}=Math;function r(i,u,d,h,f){const m=new ne().subVectors(u,i),p=new ne(-m.z,0,m.x).normalize().multiplyScalar(d),g=i.clone().lerp(u,.46);g.y+=h;const y=e.length/3,S=g.clone();S.y+=d*.56;for(const[v,M]of[[i,.32],[g.clone().add(p),.84],[S,1.08],[g.clone().sub(p),.73],[u,1.24]])e.push(...v.toArray()),t.push(M*f,M*f,M*f*.81);for(const v of[0,1,2,0,2,3,2,1,4,2,4,3])a.push(y+v)}const c=i=>new ne(i,.194*o(n*i)-.3*i*i,.022*o(n*i)*o(i*6.4));for(let i=0;i<=15;i++){const u=i/15,d=c(u),h=.014*(1-.83*u),f=e.length/3;e.push(d.x,d.y-h*.3,d.z-h,d.x,d.y+h*.55,d.z,d.x,d.y-h*.3,d.z+h);const m=.46+.64*u;t.push(m,m,.42*m,1.66*m,1.23*m,.72*m,m,.89*m,.54*m),i&&a.push(f-3,f-2,f,f-2,f+1,f,f-2,f-1,f+1,f-1,f+2,f+1)}for(let i=0;i<24;i++)for(const u of[-1,1]){const d=.088+i*.037+u*.007+.005*o(4*i),h=o(n*(.02+.97*d))**.61,f=(.218-.082*d)*h*(1+.14*o(i*7.23+u)+.095*s(i*.84)),m=c(d),p=c(Math.min(1,d+.053+.07*(1-d)));p.z+=f*u,p.y-=f*(.58+.42*d+.28*o(i*.69+u));const g=.61+.37*h+.15*s(i*2.15+u);r(m,p,(.016+.011*h)*(1-.32*d),.22*f,g)}const l=new it;return l.setAttribute("position",new Le(e,3)),l.setAttribute("color",new Le(t,3)),l.setIndex(a),l.computeVertexNormals(),l}function Ym(e=1){return new ne(...R1(e))}function Xm(){const e=[],t=[],a=[],s=[];for(let c=0;c<=44;c++){const l=c/44,i=l*(.32+.68*l),u=Ym(i),d=fp(i);for(let h=0;h<18;h++){const f=2*Math.PI*h/18,m=Math.cos(f),p=Math.sin(f),g=.023*Math.cos(4*f+2*i)+.014*Math.sin(5*f+11*i)+.013*Math.cos(7*f-19*i),y=Math.exp(-21*i),S=d*(1+g+y*.043*Math.sin(6*f));e.push(u.x+S*m,i,u.z+S*p),a.push(m,p,i);const v=(.98+.046*Math.cos(3*f+5*i))*(1-.5*y);if(t.push(v,v,v),c){const M=18*c+h,x=18*c+(h+1)%18;s.push(M-18,M,x-18,M,x,x-18)}}}const r=new it;return r.setAttribute("position",new Le(e,3)),r.setAttribute("color",new Le(t,3)),r.setAttribute("palmSurface",new Le(a,3)),r.setIndex(s),r.computeVertexNormals(),r}function Zm(e){const t=new ea({roughness:.87,side:We,vertexColors:!0});return t.customProgramCacheKey=()=>"cocos-fibre-1",t.onBeforeCompile=a=>{for(const o of["slopes","grainPower","rain"])a.uniforms[o]=e[o];const s=`varying vec4 stemSkin;
      varying vec3 stemSeed;
    `;a.vertexShader=`attribute vec3 palmSurface;
    `+s+a.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vec3 origin=instanceMatrix[3].xyz;
      float lengthM=length(instanceMatrix[1].xyz);
      stemSkin=vec4(palmSurface.xy,palmSurface.z*lengthM,palmSurface.z);
      stemSeed=fract(vec3(origin.xz*.287 + origin.zx*.941,dot(origin.xz,vec2(4.151,.371))));
    `),a.fragmentShader=Mn+s+`
      uniform highp sampler3D slopes;
      uniform float rain;
      float crackKey(float u) {
        float a=fract(mod(u,29.)*.1031+stemSeed.y);
        a*=a+23.47;
        return fract((a+a)*a);
      }
    `+a.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 n=normalize(stemSkin.xy);
      float y=stemSkin.z;
      vec3 origin=vec3(n.x,y,n.y);
      // Anisotropic noise preserves short vertical bundles through a strip
      // of paler epidermis. Filter before sampling the shadow of each cut.
      float footprint=max(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
      vec4 chips=texture(slopes,stemSeed+origin*vec3(.27,.61,.27));
      vec4 fibre=texture(slopes,stemSeed+origin*vec3(.83,.78,.83));
      vec4 fleck=texture(slopes,stemSeed+origin*vec3(1.39,3.54,1.39));
      float reliefMask=1.-smoothstep(.007,.039,footprint);
      float age=1.-smoothstep(.0,.37,stemSkin.w);
      float height=y*(8.1+3.4*stemSeed.z);
      float roll=height*(.61+.23*stemSeed.x)+17.5*stemSeed.y;
      float tier=height+.5*sin(height*.53+stemSeed.x*6.28)
          +.36*dot(n,vec2(cos(roll),sin(roll)))
          +.71*(chips.a-.5)+.367*(fibre.a-.5)+.333*(fleck.r-.5);
      float pitch=fract(tier);
      float scarSize=.063+min(.3,footprint*4.2);
      float scar=1.-smoothstep(.012,scarSize+.047,min(pitch,1.-pitch));
      float rim=1.-smoothstep(.0,scarSize+.076,abs(pitch-.14));
      float resolved=1.-smoothstep(.019,.087,footprint);
      float band=cos(6.283185*(tier-.30));
      // Long fissures bend around the lip of consecutive scars. Periodic
      // cell hashing, without differentiating across the atan discontinuity.
      float meridian=atan(n.y,n.x)*4.61549335+14.5;
      float flow=meridian+.55*(chips.g-.5)+.47*(fibre.a-.5)+.21*(fleck.b-.5)+.053*band;
      float id=floor(flow);
      float split=crackKey(id);
      float gap=abs(fract(flow)-(.18+.64*split));
      float gash=(1.-smoothstep(.006,.041+footprint*9.,gap))*
        smoothstep(.43,.71, .58*chips.a+.44*fibre.b+.19*split)*reliefMask;
      float lip=clamp(.24+.54*chips.r+.33*fleck.a+.24*fibre.g,.24,1.1);
      float dry=.42+.56*fibre.a+.33*chips.a+.076*(split-.5)*resolved;
      vec3 epidermis=mix(diffuseColor.rgb,vec3(.4,.287,.178),.28+stemSeed.x*.18);
      epidermis*=mix(vec3(1.),vec3(.74,.67,.59),age*.7);
      vec4 grain=texture(slopes,stemSeed+origin*vec3(2.71,4.62,2.71));
      float pallor=smoothstep(.64,.85,.66*grain.a+.51*fibre.a+.19*chips.a);
      epidermis=mix(epidermis,vec3(.72,.621,.471),.51*pallor);
      float shade=(.46+.47*fibre.a+1.1*(fleck.a-.5)+.89*(grain.g-.5)+.54*chips.a);
      shade*=1.+resolved*(.13*band+.319*rim-.51*scar)*lip;
      float inner=smoothstep(.189,.36,y+.067*(chips.a-.5)+.058*(fibre.r-.5));
      float bloom=smoothstep(.44,.82,.62*grain.r+.49*fleck.g+.18*fibre.g);
      float old=smoothstep(.37,.79,.69*fibre.a+.31*chips.g+.22*fleck.b);
      epidermis=mix(epidermis,vec3(.75,.61,.49)*old, .41*bloom);
      diffuseColor.rgb=epidermis*dry*max(.1,shade)*(1.-.83*gash)*(.34+.66*inner)*(1.-.29*rain);
      float rindHeight=.0087*chips.a + .0069*fibre.a+.0088*fleck.a+.0046*grain.g
          +resolved*(.0019*rim-.0029*scar+.0016*band)-.0054*gash;
    `).replace("#include <normal_fragment_maps>",`
      #include <normal_fragment_maps>
      normal=tactileNormal(-vViewPosition,normal,rindHeight,.82);
    `).replace("#include <roughnessmap_fragment>",`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor, .41+.18*chips.a, rain);
    `)},t}function Km(e){let t,a=null,s=!1,o=-1/0,n=0,r,c;function l(){a&&!e.isContextLost()&&(s&&e.endQuery(t.TIME_ELAPSED_EXT),e.deleteQuery(a)),s=!1,a=null,o=-1/0,t=void 0}function i(d,h){if(t===null||!a&&d<o)return;if(e.isContextLost()){l();return}if(!t&&(t=e.getExtension("EXT_disjoint_timer_query_webgl2"),!t||!e.getQuery(t.TIME_ELAPSED_EXT,t.QUERY_COUNTER_BITS_EXT))){t=null;return}let f;if(a){if(s||d<=c)return;const m=e.getQueryParameter(a,e.QUERY_RESULT_AVAILABLE);if(!m&&d-c<1600)return;const p=e.getParameter(t.GPU_DISJOINT_EXT);if(m&&!p&&r===h){const g=e.getQueryParameter(a,e.QUERY_RESULT)/1e6;g>0&&g<500&&(f=g)}e.deleteQuery(a),a=null}return d<o||(o=d+[151,184,202,163,219][n++%5],e.getQuery(t.TIME_ELAPSED_EXT,e.CURRENT_QUERY))||(e.getParameter(t.GPU_DISJOINT_EXT),a=e.createQuery(),a&&(c=d,r=h,e.beginQuery(t.TIME_ELAPSED_EXT,a),s=!0)),f}function u(){s&&(s=!1,e.isContextLost()?l():e.endQuery(t.TIME_ELAPSED_EXT))}return{begin:i,end:u,reset:l}}function Qm(){const e=[0,0,0],t=[0,0,0],a=[8.2,6.3,4.1],s=[.6,.52,.42];let o=null,n=null;return(r,c,l,i,u,d)=>{const h=Math.cos(d),f=Math.sin(d),m=(z,k)=>r?r.height(i+h*z-f*k,u+f*z+h*k):0,p=m(2.35,0),g=m(-2.35,0),y=m(0,-.96),S=m(0,.96),v=[(2*m(0,0)+p+g+y+S)/6,(p-g)/4.7,(S-y)/1.92];if(r!==o||c!==n){o=r,n=c,t.fill(0);for(let z=0;z<3;z++)e[z]=v[z]}const M=Math.max(1,Math.ceil(l*100)),x=l/M;for(let z=0;z<M;z++)for(let k=0;k<3;k++){const D=a[k];t[k]+=x*D*(D*(v[k]-e[k])-2*s[k]*t[k]),e[k]+=x*t[k]}return e}}function Jm(){const e=[],t=[],a=[];function i(b,w,C=0){C===0&&(w===10069668||w===10661548)&&(C=4),e.push(...b),t.push(...new Qe(w).toArray()),a.push(C)}function u(b,w,C,A,T,E=0){const _=b.attributes.position;for(let q=0;q<(b.index?.count??_.count);q++){const $=b.index?b.index.getX(q):q;i([_.getX($)+C,_.getY($)+A,_.getZ($)+T],w,E)}b.dispose()}function d(b,w,C,A,T,E,_,q=0){u(new gl(T,E,_),b,w,C,A,q)}function h(b,w,C,A,T,E,_=0){u(new qi(T*.88,T,E,8),b,w,C,A,_)}function f(b,w,C,A,T=!1){const E=new ne(...w),_=new ne(...C),q=_.clone().sub(E),$=new qi(A,A,q.length(),9,1,!T);$.applyQuaternion(new Gf().setFromUnitVectors(new ne(0,1,0),q.normalize())),u($,b,...E.lerp(_,.5).toArray())}function m(b,w,C,A){const T=new N0(w.map(E=>new ne(...E)));u(new Yf(T,A,C,6,!1),b,0,0,0)}function p(b,w,C){d(10069668,b,w+.007,C,.157,.014,.074);for(const A of[-1,1])f(10069668,[b+A*.036,w,C],[b+A*.049,w+.057,C],.016),f(10069668,[b,w+.047,C],[b+A*.113,w+.064,C],.014)}function g(b,w,C,A,T,E=0){for(let _ of[w,C,A,A,T,w])i(_,b,E)}function y(b){return 1.23*Math.pow(Math.max(0,1-b*b),b<0?.35:.72)*(1-.09*b)}const S=b=>.166*b*b+.122*b,v=(b,w)=>[3.45*b,.83+S(b),y(b)*w],M=[[-.88,0,1325384],[-.56,.64,1325384],[-.13,.91,1325384],[.014,.957,8664099],[.061,.968,16773580],[.124,.98,16773580],[.257,.994,16773580],[.422,1,16773580],[.605,1,1325384],[.628,1.011,1325384],[.659,1.011,10069668],[.676,1.006,16773580],[.769,1.006,9723712],[.84,1.01,9723712],[.84,.93,16773580],[.54,.93,9723712]];for(const b of[-1,1]){const w=(C,A)=>{const[T,E]=M[A];return[(3.12+Math.min(1,(T+1)*.62)*.33)*C,T+S(C)*Math.max(0,T/.84),E*y(C)*b]};for(let C=0;C<32;C++){const A=-Math.cos(C*Math.PI/32),T=-Math.cos((C+1)*Math.PI/32);for(let E=0;E<M.length-1;E++)g(M[E][2],w(A,E),w(T,E),w(T,E+1),w(A,E+1),E>=4&&E<8?1:0);for(let E=0;E<6;E++){const _=(q,$)=>[q*3.43,.55+S(q)*.67,b*$*y(q)*.156];g(E%2?11634275:10844759,_(A,E),_(T,E),_(T,E+1),_(A,E+1))}if(C%2===0&&C>=18){const E=v(A,b),_=v(-Math.cos((C+2)*Math.PI/32),b);f(10069668,E,[E[0],E[1]+.37,E[2]],.016),h(10069668,...E,.036,.052),E[1]+=.37,_[1]+=.37,f(10661548,E,_,.016)}}for(const C of[-1.52,1.08]){const A=b*(y(C/3.45)+.094),T=C>0?.011:-.027,E=C>0?.394:.435,_=b*(y(C/3.45)*.959);p(C,.84+S(C/3.45),_),m(1325384,[[C+.042,.879+S(C/3.45),_],[C,.863+S(C/3.45),_+b*.078],[C-.015,E+.353,A],[C,E+.227,A]],.009,10),u(new Hf([[0,-.264],[.033,-.259],[.046,-.216],[.079,-.181],[.084,-.139],[.084,.144],[.078,.181],[.043,.219],[.033,.257],[0,.261]].map(q=>new yo(...q)),14).rotateZ(T),14080461,C,E,A);for(const q of[1,-1]){h(1325384,C-T*q*.229,E+q*.23,A,.047,.061);const $=new Ps(.025,.01,5,12).rotateY(.33);u($,1325384,C-T*q*.267,E+q*.267,A)}}}const x=15131088,z=1319207,k=5858664;function D(b){function w([A,T,E,_,q,,$=0]){const U=[];for(let O=0;O<4;O++)for(let Q=0;Q<=5;Q++){const se=(O+Q/5)*Math.PI/2,oe=(O===0||O===3?E-q:T+q)+q*Math.cos(se),te=(O<2?_-q:q-_)+q*Math.sin(se);U.push([oe,A+$*(1-(te/_)**2),te])}return U}const C=b.map(w);for(let A=0;A<C.length;A++){const T=C[A],E=b[A];for(let _=0;_<T.length;_++){const q=(_+1)%T.length;if(A&&g(E[5],C[A-1][_],C[A-1][q],T[q],T[_]),A===0||A===C.length-1)for(const $ of[T[_],T[q],[(E[1]+E[2])/2,E[0]+(E[6]||0),0]])i($,E[5])}}}D([[.54,-1,1.98,.899,.24,9723712],[.86,-.96,1.94,.887,.26,9723712],[1.04,-.94,1.81,.85,.25,x],[1.11,-.93,1.7,.846,.22,x],[1.145,-.93,1.68,.846,.22,9723712]]),D([[1.985,-1.29,1.41,.927,.23,z],[2.015,-1.32,1.44,.95,.25,k],[2.08,-1.31,1.435,.95,.25,x],[2.12,-1.23,1.355,.884,.21,x,.048]]);function P(b,w,C,A){const T=($,U,O)=>$.map((Q,se)=>Q+O*(U[se]-Q)),E=($,U)=>T(T(b,w,$),T(A,C,$),U),_=new ne(...E(.5,.5)).sub(new ne(.2,1.56,0));new Xf(new ne(...b),new ne(...w),new ne(...C)).getNormal(new ne).dot(_)>0?g(1913914,b,w,C,A,2):g(1913914,A,C,w,b,2);for(const[$,U]of[[b,w],[w,C],[C,A],[A,b]])f(z,$,U,.032);for(let $=0;$<4;$++){const U=[E(.034,.034),E(.966,.034),E(.966,.966),E(.034,.966)];f(k,U[$],U[($+1)%4],.009)}}for(const b of[-1,1]){const w=q=>[q,1.148,.814*b],C=q=>[q,1.991,.738*b];P(w(-.922),w(.025),C(-.045),C(-.965)),P(w(.025),w(1.43),C(1.03),C(-.045)),P(w(1.43),[1.637,1.148,.59*b],[1.213,1.991,.52*b],C(1.03)),P([1.637,1.148,.59*b],[1.637,1.148,0],[1.213,1.991,0],[1.213,1.991,.52*b]),P(w(-.922),[-.922,1.148,.38*b],[-.965,1.991,.38*b],C(-.965));const A=(q,$,U)=>[1.637-(q-1.148)*.424/.843+U,q,$*b],T=A(1.953,.346,.059),E=A(1.38,.265,.044);f(k,A(1.953,.346,-.01),T,.03,!0),u(new ya(.016,8,5),10069668,...T),f(k,T,E,.013),f(z,A(1.33,.059,.008),A(1.43,.471,.008),.009,!0),f(k,A(1.33,.059,.024),A(1.43,.471,.024),.011,!0),f(k,A(1.38,.265,.019),E,.022),u(new ya(.012,8,5),10069668,...E);for(const q of[-.965,.74])f(10069668,[q,2.1,b*.73],[q,2.219,b*.73],.017);f(10069668,[-.965,2.219,b*.73],[.74,2.219,b*.73],.018),h(z,.83,2.177,b*.77,.061,.071),h(b>0?1091949:13185818,.83,2.232,b*.77,.053,.057,3),f(9723712,[-.84,1.102,.85*b],[1.48,1.102,.85*b],.024);for(const q of[-.41,1.01])u(new Ps(.089,.013,6,26).scale(2.42,.746,1),10069668,q,.966,b*.876),u(new ya(.1,18,8).scale(2.18,.63,.19),2571331,q,.966,b*.872);d(9723712,-2.15,.715,.757*b,.98,.285,.18);const _=new ya(.5,16,10).scale(.574,.11,.265);u(_,x,-1.906,.857,.727*b),f(10069668,[-2.63,.795,.67*b],[-2.613,1.127,.67*b],.018),f(10069668,[-2.613,1.127,.67*b],[-2.613,1.127,0],.017),f(x,w(-.92),C(-.965),.052),f(z,w(1.43),C(1.03),.044)}P([-.922,1.148,-.38],[-.922,1.148,.38],[-.965,1.991,.38],[-.965,1.991,-.38]),f(10069668,[-.962,1.35,.306],[-.968,1.63,.306],.013),d(2699311,.02,1.151,0,1.81,.022,1.48),d(3292480,1.075,1.24,0,.51,.22,1.27),d(1780783,1.032,1.39,.31,.17,.17,.34),d(8568239,.94,1.393,.31,.015,.118,.24,3),u(new Ps(.154,.014,5,20).rotateY(Math.PI*.5),k,.78,1.358,.308),f(k,[.78,1.358,.308],[.97,1.358,.308],.038);for(const b of[-1.57,.32,Math.PI-.32])f(10069668,[.79,1.358,.308],[.78,1.358+.154*Math.sin(b),.308+.154*Math.cos(b)],.009);for(const b of[-.39,.34])h(k,.074,1.247,b,.052,.23),u(new ya(.5,16,10).scale(.491,.132,.468),12954758,.054,1.334,b),u(new ya(.5,16,10).scale(.128,.483,.435).rotateZ(.132),14866113,-.156,1.532,b),u(new ya(.5,16,10).scale(.122,.169,.341).rotateZ(.122),10982009,-.172,1.729,b);h(16764293,.12,1.969,0,.14,.041,3),D([[.546,-2.67,-2.18,.76,.097,9723712],[.796,-2.67,-2.18,.76,.097,9723712],[.811,-2.67,-2.18,.75,.103,z],[.845,-2.667,-2.121,.792,.133,x],[.893,-2.656,-2.129,.773,.15,14143930,.013],[.913,-2.626,-2.156,.748,.153,x,.023]]),D([[.901,-2.588,-2.474,.705,.054,9008993],[1.029,-2.605,-2.474,.739,.064,x],[1.122,-2.599,-2.484,.729,.056,14143930],[1.149,-2.575,-2.501,.709,.035,x,.013]]);for(const b of[-.39,0,.39])f(12433317,[-2.473,.927,b],[-2.48,1.107,b],.006),f(12433317,[-2.474,.938-.022*(b/.748)**2,b],[-2.16,.938-.022*(b/.748)**2,b],.006);d(9723712,-1.146,.664,0,.28,.19,.78),D([[.63,2.12,2.72,.414,.105,x],[.921,2.12,2.72,.414,.105,x],[.953,2.13,2.71,.401,.1,k],[.974,2.17,2.67,.369,.09,2506310]]),D([[2.133,-.73,.125,.51,.1,k],[2.19,-.73,.125,.51,.1,k],[2.21,-.68,.075,.46,.085,3360587]]);const L=[];for(let b=0;b<57;b++){const w=b*Math.PI/6,C=.038+.00271*b,A=-2.936+C*Math.cos(w);L.push([A,.562+S(A/3.43)*.67,.205+1.14*C*Math.sin(w)])}m(13351313,[...L,[-2.953,.59,-.137],[-2.856,.634,-.355],[-2.769,.827,-.653],[-2.792,.911,-.758]],.015,93),p(-2.794,.853,-.78),D([[.695,2.77,3.239,.168,.045,9723712],[1.013,2.77,3.203,.163,.044,x],[1.028,2.79,3.207,.163,.046,10069668]]),p(2.921,1.031,0),f(10069668,[3.094,1.095,0],[3.624,1.086,0],.032);for(const b of[-1,1])d(10069668,3.38,1.1,.066*b,.333,.077,.014),f(10069668,[3.635,.875,0],[3.556,.98,.14*b],.022),g(10069668,[3.513,.975,.14*b],[3.601,.995,.188*b],[3.662,.897,.049*b],[3.62,.88,0]);f(10069668,[3.624,1.086,0],[3.64,.872,0],.024),h(k,.46,2.21,0,.085,.16),f(10069668,[.46,2.22,0],[.28,2.81,0],.028),h(z,.28,2.823,0,.069,.056),h(16772556,.28,2.884,0,.05,.077,3),f(k,[-.84,2.177,.51],[-1.11,3.124,.51],.009);for(let b=0;b<20;b++){const w=2*Math.PI*b/20;u(new Ps(.205,.046,6,3,Math.PI/10).rotateZ(w).rotateY(Math.PI/2),b%5===0?x:13062946,-1.032,1.378,-.548)}function F(b){const w=new it;for(const[C,A,T]of[["position",e,3],["pigment",t,3],["kind",a,1]])w.setAttribute(C,new Le(A.filter((E,_)=>a[Math.floor(_/T)]===2===b),T));if(w.computeVertexNormals(),!b){const{normal:C,position:A,kind:T}=w.attributes,E=new Map,_=[];for(let q=0;q<T.count;q++){if(T.getX(q)!==1&&T.getX(q)!==4)continue;const $=T.getX(q)+":"+new ne().fromBufferAttribute(A,q).toArray().join(",");let U=E.get($);U||(U=new ne,E.set($,U));const O=new ne().fromBufferAttribute(C,q);U.addScaledVector(O,O.dot(U)<0?-1:1),_.push([q,U])}for(const[q,$]of _)$.normalize(),C.setXYZ(q,$.x,$.y,$.z)}return w}return[F(!1),F(!0)]}const Gn=704,eg=`
uniform vec3 sun;
varying vec3 sunChart,deckP;
vec3 projectRig(vec3 off){
   vec3 U=normalize(cross(vec3(.0,.0,1.),sun));
   vec3 V=cross(sun,U);
   vec3 p=off-vec3(.0,1.,.0);
   return vec3(dot(p,U),dot(p,V),-dot(p,sun))*.249;
}
`;function tg(e,t,a){const s=new pa(Gn,Gn,ts);s.minFilter=s.magFilter=bt,s.compareFunction=ul;const o=new $e(Gn,Gn,{format:Ao,depthTexture:s});t.rigDepth={value:s};const n=new De(e,new je({uniforms:t,vertexShader:a,colorWrite:!1,side:We,defines:{LIGHT_PASS:1},fragmentShader:"void main(){gl_FragColor=vec4(0.);}"}));n.frustumCulled=!1;const r=new ga;return c=>{c.setRenderTarget(o),c.render(n,r)}}const og=`
varying vec3 sunChart,deckP;
uniform highp sampler2DShadow rigDepth;
float onDeck(){
   const float size=${Gn}.;
   vec3 q=sunChart*.5+.5;
   vec3 dx=dFdx(q),dy=dFdy(q);
   float jac=dx.x*dy.y-dy.x*dx.y;
   vec2 slope=vec2(dx.z*dy.y-dy.z*dx.y,dy.z*dx.x-dx.z*dy.x)*(sign(jac)/max(1.e-10,abs(jac)));
   // Reproject to the nearest four pairs of depth texels. The remaining
   // sub-pixel bias corresponds to a few mm in this local solar chart.
   float z=q.z-.00053-clamp((abs(slope.x)+abs(slope.y))*.00081,.0,.004);
   vec2 h=clamp(slope,vec2(-2.2),vec2(2.2))*.64/size;
   vec2 k=vec2(.64/size);
   float f=texture(rigDepth,vec3(q.xy-k,z-h.x-h.y))
     +texture(rigDepth,vec3(q.xy+k,z+h.x+h.y))
     +texture(rigDepth,vec3(q.xy+k*vec2(-1.,1.),z-h.x+h.y))
     +texture(rigDepth,vec3(q.xy+k*vec2(1.,-1.),z+h.x-h.y));
   return .25*f;
}
`,ag=`
vec4 marineGlass(float cosine,float stain){
   const float ior=1.514;
   float c=clamp(cosine,.0,1.);
   float t=sqrt(1.-(1.-c*c)/(ior*ior));
   vec2 amp=vec2((c-ior*t)/(c+ior*t),(ior*c-t)/(ior*c+t));
   vec2 F=amp*amp;
   float pass=exp(-max(.00001,stain)/t);
   vec2 T=(1.-F)*(1.-F)*pass/max(vec2(.000001),1.-F*F*pass*pass);
   vec2 R=F*(1.+T*pass);
   return vec4(.5*(R.x+R.y),.5*(T.x+T.y),max(.0,1.-.5*(R.x+R.y+T.x+T.y)),t);
}
`,ng=ag+`
uniform sampler2D noiseMap,shore;
uniform float glazing,nightCabin,sea,rain,wear;
float grainAt(vec2 xy){return texture2D(noiseMap,xy/256.).r;}
vec3 cabinWorld(vec3 ray,vec3 p,float shine){
   // A narrow strip of distant sky is reflected below the visor.
   float ny=ray.y;
   float horizon=smoothstep(-.045,.066,ny);
   float bright=pow(1.-abs(ny),3.);
   float sunGlass=pow(max(.0,dot(normalize(sun),ray)),56.);
   float formation=grainAt(ray.xz*vec2(3.1,2.4)+ny*6.2+time*.012);
   float wool=grainAt(ray.xz*vec2(8.5,13.2)+ny*21.+time*.046);
   // Vary the reflected sky with angle. Reuse the two filtered noise
   // octaves so the cloud edge moves across panes as the boat rolls.
   float bank=smoothstep(.43,.64,.59*formation+.41*wool);
   vec3 clouds=mix(sky*1.12,vec3(1.32,1.35,1.38),.19*bright+(.37+.3*cloud)*bank);
   vec3 deep=mix(vec3(.012,.049,.051),water,.37+.23*bright);
   deep*=.63+.5*grainAt(ray.xz*11.+ny*38.-time*.23);
   vec3 env=mix(deep,clouds,horizon);
   env+=light*beam*(1.-cloud)*sunGlass*2.7;
   // Conservative silhouette of nearby banks sampled in the physical
   // direction of the reflected ray. At night the horizon stays cool.
   if(ny<.49){
      float land=.0;
      for(int i=1;i<=9;i++){
         float d=float(i);
         d=d*(1.29+.342*d);
         vec3 sampleP=p+ray*d;
         if(max(abs(sampleP.x),abs(sampleP.z))>32. || sampleP.y<sea-.06)break;
         float h=texture2D(shore,sampleP.xz*(2.5/161.)+.5).r;
         land=max(land,smoothstep(-.33,.13,h+sea-sampleP.y));
      }
      env=mix(env,vec3(.053,.081,.072)*(.8+.41*wool),land*.94);
   }
   env+=vec3(.16,.18,.21)*bright;
   return env*(.029+.971*day)*shine;
}
float distanceToRect(vec2 xz,vec2 halfSize){
  return length(max(abs(xz)-halfSize,vec2(0.)));
}
float boatOcclusion(vec3 p,float inside){
   vec2 deck=p.xz-vec2(.47,.0);
   float cabinet=distanceToRect(deck,vec2(1.443,.888));
   float toe=exp(-8.*cabinet)*smoothstep(.0,.46,p.y)*(1.-smoothstep(.6,.81,p.y));
   float visor=distanceToRect(p.xz-vec2(.053,0.),vec2(1.42,.928));
   float lip=exp(-8.*visor-6.1*abs(1.982-p.y));
   float edge=1.-.29*toe-.21*lip;
   float top=distanceToRect(p.xz+vec2(.29,.0),vec2(.44,.49));
   float below=distanceToRect(p.xz-vec2(2.42,.0),vec2(.3,.404));
   edge*=1.-.37*exp(-11.*top-35.*abs(p.y-2.14));
   edge*=1.-.33*exp(-11.*below-6.*abs(p.y-.7));
   edge*=1.-.37*exp(-7.*abs(p.x+.95)-6.*abs(p.y-.66));
   edge*=1.-.28*exp(-15.*length(vec2(p.x-.46,p.z))-11.*abs(p.y-2.16));
   return max(.18,edge)*(1.-.56*inside);
}
`;function sg(e){const t=Z1(e),a=Math.abs(e.length),s=[],o=[],n=[];function r(c,l,i,u){if(l<=0)return;const d=Math.ceil(l/.145);for(let h=0;h<=d;h++){const f=c+l*h/d,{x:m,z:p,a:g}=t(f),y=s.length/3;for(const S of[-1,1])s.push(m,S,p),o.push(f-a,g,i,u);h&&n.push(y-2,y,y-1,y-1,y,y+1)}}if(e.approach)for(const c of e.approach)r(c.at,c.end-c.at,c.gear,0);else r(0,a,Math.sign(e.length),0);return r(a,e.arc,1,1),{positions:new Float32Array(s),strands:new Float32Array(o),indices:new Uint16Array(n),gap:e.arc/Math.max(3,Math.round(e.arc/5.2)),approach:a}}const rg=`
uniform sampler2D shore,travel,d0,d1,d2;
uniform vec2 breeze;
uniform float time,amp,sea,river,roughSea,cssHeight;
attribute vec4 strand;
varying vec4 vLine;
varying float vUnit;
${ls}
${Nl}
void main() {
  vec2 q=position.xz;
  float depth=max(.01,-(viewMatrix*vec4(q.x,sea,q.y,1.)).z);
  float unit=clamp(2.*depth/(cssHeight*projectionMatrix[1][1]),.014,.18);
  float offset=position.y*7.5;
  vec2 n=vec2(-sin(strand.y),cos(strand.y))*strand.z;
  vec3 ray=normalize(cameraPosition-vec3(q.x,sea,q.y));
  float projection=dot(ray.xz,vec2(n.y,-n.x));
  float shortening=sqrt(max(.20,1.-projection*projection));
  // Keep the stroke legible at a low angle. Cap at 1.65 m on
  // each side in a distant view to avoid crossing a tight bend.
  float width=min(.22,unit*min(2.85,shortening/max(.12,abs(ray.y))));
  q+=n*(offset*width);
  // Undo the horizontal displacement so bends stay over the planned
  // coordinates. In a river the simulation displaces only the height.
  float crest;
  vec3 p=wavePoint(q,crest);
  if(river<.5) p=wavePoint(2.*q-p.xz,crest);
  p.xz=q;
  vec2 slope=vec2(0.);
  contactWithHull(p,slope);
  p.y+=.038;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  vLine=vec4(strand.x, offset, strand.zw);
  vUnit=min(.192,unit/shortening);
}`,ig=`
uniform float gap,passed;
varying vec4 vLine;
varying float vUnit;
void main(){
  float along=vLine.x;
  float crossway=abs(vLine.y);
  float u=mod(along-passed+gap*.5,gap)-gap*.5;
  float arrow=max(abs(u/vUnit+.98*crossway)-1.12,crossway-4.9);
  float tooth=gap*.25;
  float dash=abs(mod(u+tooth*.5,tooth)-.5*tooth)-tooth*.265;
  float space=max(6.9*vUnit,tooth*.50)-abs(u);
  float trail=max(crossway-1.08,max(dash,space)/vUnit);
  float d=min(trail,arrow);
  float aa=clamp(fwidth(d),.55,1.9);
  float inside=1.-smoothstep(-.5*aa,.5*aa,d);
  float alpha=1.-smoothstep(1.-.5*aa,1.+.5*aa,d);
  if (vLine.w < .5) alpha*=smoothstep(.0,.48,along-passed);
  if(alpha<.005) discard;
  vec3 ink=vLine.z<0.?vec3(1.,.39,.025):vec3(.76,1.,.95);
  vec3 shade=mix(vec3(.006,.068,.075),ink,inside);
  gl_FragColor=vec4(shade,.91*alpha);
  #include <colorspace_fragment>
}`;function lg(e,t,a){let s,o,n=0;const r={value:1},c={value:0},l={value:1},i=new je({uniforms:{...t,gap:r,passed:c,cssHeight:l},vertexShader:rg,fragmentShader:ig,transparent:!0,depthWrite:!1,side:We,forceSinglePass:!0});return function(d){if(!d){o&&(o.visible=!1);return}const{plan:h,distance:f}=d;if(h!==s){s=h;const m=sg(h),p=new it;p.setAttribute("position",new _t(m.positions,3)),p.setAttribute("strand",new _t(m.strands,4)),p.setIndex(new _t(m.indices,1)),o?(o.geometry.dispose(),o.geometry=p):(o=new De(p,i),o.frustumCulled=!1,o.layers.set(1),o.renderOrder=3,e.add(o)),r.value=m.gap,n=m.approach}o.visible=!0,l.value=Math.max(1,a.domElement.clientHeight),c.value=f-n}}const cg=`
uniform sampler2D shore,travel,d0,d1,d2;
uniform vec2 breeze;
uniform float time,amp,sea,river,roughSea;
uniform vec3 drive;
uniform vec4 vessel;
`+ls+`
uniform vec3 riverSupport;
float heightAt(vec2 q){
 float crest;
 vec2 guess=q;
 for(int i=0;i<3;i++)guess+=.74*(q-wavePoint(guess,crest).xz);
 return wavePoint(guess,crest).y;
}
void main(){
 vec2 q=vessel.xy,f=vessel.zw,r=vec2(-f.y,f.x);
 if(river>.5 && (hasCascade<.5 || texture2D(cascades,q*(2.5/161.)+.5).r<.001)){
   gl_FragColor=vec4(vec3(sea,0.,drive.z)+riverHeight*riverSupport,1.);
   return;
 }
 float mid=heightAt(q),bow=heightAt(q+f*2.35),stern=heightAt(q-f*2.35);
 float left=heightAt(q-r*.96),right=heightAt(q+r*.96);
 float h=(mid*2.+bow+stern+left+right)/6.;
 vec2 slope=vec2(clamp((bow-stern)/4.7,-.54,.54),clamp((right-left)/1.92,-.62,.62));
 gl_FragColor=vec4(h,slope+vec2(.0,drive.z),1.);
}`,h0=eg+`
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
}`,fg=`
uniform vec3 sun,light,sky,water;
uniform vec4 vessel;
uniform float day,cloud,time,amp,beam;
varying vec3 tint,norm,local,viewDelta;
varying float lamp;
`+og+ng+Tl+`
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
}`;function dg(e,t,a,s,o,n){const r=M2(o,n,s),c=new $e(192,192,{generateMipmaps:!0,minFilter:Et}),l=new Mr,i=new ga,u=new $e(1,1,{depthBuffer:!1,type:xn,minFilter:fo,magFilter:fo}),d=new De(new Pt(2,2),new je({uniforms:t,depthTest:!1,depthWrite:!1,vertexShader:"void main(){gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:cg}));d.frustumCulled=!1,Object.assign(t,{support:{value:u.texture},riverSupport:{value:new ne},vessel:{value:new Tt},sternLine:{value:r.history},wash:{value:.78},drive:{value:new ne},hullColor:{value:new Qe},glazing:{value:.34},nightCabin:{value:1},reflectionMap:{value:c.texture}});const[h,f]=Jm(),m=tg(h,t,h0);function p(z,k=!1,D=!1){const P=new De(k?f:h,new je({uniforms:t,defines:{...z?{MIRROR:1}:{},...k?{PANE:1}:{},...D?{FAR_PANE:1}:{}},vertexShader:h0,fragmentShader:fg,side:We,transparent:k,depthWrite:!k,forceSinglePass:!0}));return P.frustumCulled=!1,P.renderOrder=k?D?1:2:0,P}const g=p(!1);g.layers.set(1);const y=p(!1,!0);y.layers.set(1);const S=p(!1,!0,!0);S.layers.set(1),e.add(g,S,y),l.add(p(!0),p(!0,!0,!0),p(!0,!0));const v=Qm();let M;function x(z,k,D,P,L,F){const{mooring:b,livery:w}=k;t.drive.value.set(-1,0,0),S.visible=y.visible=g.visible=!1;const C=r.tick(D?0:z,k,L,F);if(D||!C.active)return C;const{x:A,z:T,a:E,power:_,count:q,roll:$}=C;return S.visible=y.visible=g.visible=!0,t.vessel.value.set(A,T,Math.cos(E),Math.sin(E)),t.drive.value.set(_,q,$),t.wash.value=(k.wake??78)*.01,t.glazing.value=(k.glassTint??34)*.01,t.nightCabin.value=(k.cabinLight??82)/82,t.hullColor.value.set([16775660,12203552,1207415][w]),t.river.value&&t.riverSupport.value.set(...v(P,b,z,A,T,E)),a.setRenderTarget(u),a.render(d,i),m(a),a.setRenderTarget(c),a.render(l,i),a.setRenderTarget(null),C}return{update:x,route(z){z&&(M??=lg(e,t,a)),M?.(z?r.passage():null)},clear:r.clear,location:r.location,travel:r.travel,receive:r.receive}}const m0=128;function ug(e){const t=new no(null,m0,m0);t.wrapS=t.wrapT=ko,t.magFilter=bt,t.minFilter=Et,t.generateMipmaps=!0;const a=new ea({roughness:.89,side:We});return a.customProgramCacheKey=()=>"coral-limestone-5",a.onBeforeCompile=s=>{s.uniforms.growthPattern={value:t},s.uniforms.mineralField=e.mineralField,s.uniforms.noiseMap=e.noiseMap,s.uniforms.grainPower=e.grainPower,s.vertexShader=`attribute vec4 corallite;
       varying vec4 tissue;
       varying vec4 reefP;
`+s.vertexShader.replace("#include <begin_vertex>",`
       #include <begin_vertex>
       vec3 origin=instanceMatrix[3].xyz;
       tissue=corallite;
       tissue.xy+=origin.xz*vec2(.831,.271);
       reefP=vec4((instanceMatrix*vec4(position,1.)).xyz,position.y);
       `),s.fragmentShader=Mn+`uniform highp sampler3D mineralField;
      uniform sampler2D noiseMap,growthPattern;
      varying vec4 tissue,reefP;
`+s.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec3 pointOnReef=reefP.xyz;
      vec2 rockUV=pointOnReef.xz+pointOnReef.y*vec2(.36,.79);
      vec3 patina=texture2D(noiseMap,rockUV*.176).rgb;
      vec3 dust=texture2D(noiseMap,rockUV*.751).rgb;
      float mode=tissue.z, age=tissue.w;
      vec2 chart=tissue.xy+.008*(patina.rg-.5);
      float polish=0.;
      float calcium=0.;
      float holes=0.;
      if(mode<.5) {
        // Cups follow the sides of each branch. A planar projection
        // alone stretches them into bands on the turning shoots.
        vec3 weight=inverseTransformDirection(vNormal,viewMatrix);
        weight*=weight;
        weight*=weight;
        weight/=dot(weight,vec3(1.));
        vec3 p=pointOnReef*6.18+.051*(patina-.5);
        vec3 pores=vec3(texture2D(growthPattern,p.yz).b,
                        texture2D(growthPattern,p.zx).b,
                        texture2D(growthPattern,p.xy).b);
        float cup=dot(weight,pores);
        float lip=smoothstep(.48,.78,cup);
        float fresh=smoothstep(.826,1.,age+.055*(dust.r-.5));
        vec3 bark=diffuseColor.rgb*vec3(1.78,1.08,.61)*(.59+.94*age);
        diffuseColor.rgb=mix(bark,vec3(1.09,.92,.68),fresh);
        diffuseColor.rgb*=(.68+.46*patina.r+.18*dust.b)*(.23+1.44*cup);
        diffuseColor.rgb+=vec3(.79,.57,.32)*lip*(.64+.26*age);
        calcium=.021*cup+.0031*dust.g;
        polish=.13*lip;
      }else if(mode<1.5) {
        vec4 pores=texture2D(growthPattern,chart*7.9+.49*(patina.rg-.5));
        float bud=smoothstep(.41,.78,pores.b);
        float fringe=age+.11*(patina.g-.5)+.18*(pores.b-.45);
        float rim=smoothstep(.945,1.065,fringe);
        diffuseColor.rgb*=vec3(1.21,.78,.62)*(.17+.5*age+.32*patina.g+.19*dust.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.81,.63),.96*rim);
        diffuseColor.rgb=diffuseColor.rgb*(.27+1.32*pores.b)+vec3(.49,.39,.255)*bud;
        calcium=.022*pores.b+.0044*patina.b+.012*rim;
        polish=.18*rim;
      }else if(mode<2.5) {
        vec4 wall=texture2D(growthPattern,chart*1.05);
        vec4 septa=texture2D(growthPattern,chart*5.05);
        // The narrow trough between adjoining walls is darker than
        // the smaller channel atop a wall. Alpha measures local shelter.
        float rise=smoothstep(.21,.72,wall.r);
        float groove=smoothstep(.693,.879,wall.r);
        float ridge=rise-.28*groove;
        float divide=1.-smoothstep(.0,.213,abs(wall.r-.64));
        float crown=(.13+.92*age)*(.75+.43*patina.r);
        float depth=wall.a*(1.-.64*rise);
        float shelter=1.-.57*smoothstep(.095,.8,depth);
        float tooth=1.-smoothstep(.033,.26,septa.g);
        diffuseColor.rgb*=vec3(1.47,.94,.55)*crown*(.53+.57*ridge+.16*tooth);
        diffuseColor.rgb+=vec3(.132,.093,.042)*divide*crown*(.42+.68*tooth);
        diffuseColor.rgb*=shelter;
        calcium=.032*ridge-.008*depth+.0038*tooth+.0031*septa.b;
        polish=.15*ridge;
      }else if(mode<3.5) {
        float diameter=length(fwidth(tissue.xy));
        float farWeb=smoothstep(.005,.021,diameter);
        vec4 net=texture2D(growthPattern,chart*3.89);
        // Merge the smallest lacunae into larger openings when individual
        // filaments cover less than a pixel. Both grids travel with the fan.
        vec4 mesh=texture2D(growthPattern,chart*1.21);
        vec4 wide=texture2D(growthPattern,chart*.61);
        float gap=mix(net.g,mesh.g,.92*farWeb);
        gap=mix(gap,wide.g,smoothstep(.025,.056,diameter));
        float lace=1.-smoothstep(.047,.285,gap);
        float tip=smoothstep(.8,1.,age);
        float hole=smoothstep(.165,.52,gap+tip*.038+farWeb*.029);
        holes=hole*(1.-smoothstep(.084,.164,diameter));
        diffuseColor.rgb*=vec3(1.09,.91,.97)*(.47+.62*lace+.43*dust.r);
        diffuseColor.rgb+=vec3(.095,.062,.105)*lace+vec3(.29,.169,.093)*tip*max(0.,net.b-.41);
        diffuseColor.rgb*=1.-.64*hole;
        calcium=.0036*lace+.0045*net.b;
        polish=.09*lace;
      }else if(mode<4.5) {
        vec4 slab=texture(mineralField,pointOnReef*1.27+.11*(patina-.5));
        vec4 stone=texture(mineralField,pointOnReef*3.54);
        float hollow=1.-smoothstep(.10,.293,slab.g+.26*(dust.r-.5));
        float moss=smoothstep(.49,.82,slab.r*.39+.38*patina.b+.28*stone.b);
        float chips=smoothstep(.65,.82,.29*stone.r+.49*patina.r+.31*dust.b);
        float encrust=smoothstep(.47,.95,.45*slab.b+.31*dust.g+.24*patina.g);
        float recess=.35+.82*smoothstep(-.075,.26,reefP.w);
        vec3 base=mix(diffuseColor.rgb,vec3(.128,.113,.021),moss*.89);
        base=mix(base,vec3(.32,.058,.021),encrust*.66);
        diffuseColor.rgb=(base*(.17+.79*stone.a+.59*patina.b+.45*dust.b)+vec3(.57,.34,.15)*chips)*recess*(1.-.53*hollow);
        calcium=.024*slab.a-.013*hollow+.014*stone.r+.011*chips+.005*dust.r;
      }else {
        diffuseColor.rgb*=vec3(1.66,.83,.94)*(.56+.72*age+.36*patina.g);
        calcium=.0028*dust.r;
      }
      if(mode<3.5 || mode>4.5) diffuseColor.rgb*=vec3(1.59,1.08,.96);
      if(mode<2.5 || mode>4.5) {
        float crust=(1.-smoothstep(.02,.23,reefP.w))*smoothstep(.22,.67,.59*dust.g+.41*patina.b);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.068,.035)*(.34+dust.r),.72*crust);
        calcium+=.007*crust;
      }
      diffuseColor.rgb*=.66+.4*smoothstep(.045,.28,reefP.w);
      `).replace("#include <normal_fragment_maps>",`
      #include <normal_fragment_maps>
      roughnessFactor-=polish;
      normal=tactileNormal(-vViewPosition,normal,calcium,.81);
      if(holes>.54)discard;
      `)},{material:a,install(s){t.image.data=s,t.needsUpdate=!0}}}const{max:jn}=Math,In=161,pg=[0,3,4,5,...Gu,Pl,15,16,17,18,19,20];function hg(e){const t=[];for(const a of pg){const s=e[a];s&&(t[a]={points:s.attributes.position.array,indices:s.index?.array})}return t}function mg(){let e,t,a,s,o,n;return(r,c,l,i,u=null)=>{if(!l&&!u)return r;if(e===l&&s===r&&t===c&&n===u&&a===i)return o;n=u,t=c,e=l,s=r,a=i,o??=new Float32Array(In*In*4);const d=In*In;for(let h=0;h<d;h++){const f=4*h,m=l?jn(r[f],l[h]-i):r[f];o[f]=m-(u?u[f]:0)}if(u){const h=4*In;for(let f=0;f<4*d;f+=4)f%h&&Math.abs(u[f]-u[f-4])>.18&&(o[f-4]=jn(0,o[f-4]),o[f]=jn(0,o[f])),f>=h&&Math.abs(u[f]-u[f-h])>.18&&(o[f-h]=jn(0,o[f-h]),o[f]=jn(0,o[f]))}return o}}const sf=new it;sf.setAttribute("position",new Le([-1,-1,0,3,-1,0,-1,3,0],3));const gg=new fl(-1,1,1,-1,0,1),vg=`
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;function Qs(e,t={},a={}){return new Zf({glslVersion:Kf,vertexShader:vg,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1,...a})}class xg{constructor(t){this.mesh=new De(sf,t),this.mesh.frustumCulled=!1}get material(){return this.mesh.material}set material(t){this.mesh.material=t}render(t,a){t.setRenderTarget(a),t.render(this.mesh,gg)}}const Ho=128,bg=7,$n=[600,85,12,2.1],fr=9.81,yg=74e-6,il=300,Dr=`
precision highp float;
precision highp int;
#define N ${Ho}
#define PI 3.14159265359
#define G ${fr.toFixed(2)}
#define ST ${yg.toExponential()}
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
uniform float uDepth;
float depthFactor(float k) {
  float kh = k * uDepth;
  return kh > 8.0 ? 1.0 : tanh(kh);
}
float omega(float k) { return sqrt((G + ST * k * k) * k * depthFactor(k)); }
`,wg=Dr+`
uniform vec4 uSpecA[2]; // scale, angle, spreadBlend, swell
uniform vec4 uSpecB[2]; // alpha, peakOmega, gamma, shortWavesFade
uniform vec4 uLength;
uniform vec4 uCut;      // c0 hi, c1 hi, c2 hi, -
uniform float uCapFade; // short-wave fade for cascade 3 (cascades 0-2 use uSpecB.w)
uniform uint uSeed;
out vec4 outColor;

uvec2 pcg2d(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  return v;
}

vec2 gauss(ivec2 id, int c) {
  uvec2 h = pcg2d(uvec2(id) + uvec2(uint(c) * 7919u, uint(c) * 104729u) + uSeed);
  float u1 = (float(h.x) + 1.0) / 4294967296.0;
  float u2 = float(h.y) / 4294967296.0;
  float r = sqrt(-2.0 * log(u1));
  return r * vec2(cos(2.0 * PI * u2), sin(2.0 * PI * u2));
}

float jonswap(float w, vec4 a, vec4 b) {
  float wp = b.y;
  float sigma = w <= wp ? 0.07 : 0.09;
  float r = exp(-(w - wp) * (w - wp) / (2.0 * sigma * sigma * wp * wp));
  float iw = 1.0 / w;
  float q = wp * iw;
  return a.x * b.x * G * G * iw * iw * iw * iw * iw * exp(-1.25 * q * q * q * q) * pow(b.z, r);
}

float normalisation(float s) {
  float s2 = s * s, s3 = s2 * s, s4 = s3 * s;
  if (s < 5.0) return -0.000564 * s4 + 0.00776 * s3 - 0.044 * s2 + 0.192 * s + 0.163;
  return -4.80e-08 * s4 + 1.07e-05 * s3 - 9.53e-04 * s2 + 5.90e-02 * s + 3.93e-01;
}

float directional(float theta, float w, vec4 a, vec4 b) {
  float x = w / b.y;
  float s = x > 1.0 ? 9.77 * pow(x, -2.5) : 6.97 * pow(x, 5.0);
  s += 16.0 * tanh(min(x, 20.0)) * a.w * a.w;
  float t = theta - a.y;
  float cosine2s = normalisation(s) * pow(abs(cos(0.5 * t)), 2.0 * s);
  return mix(1.0 / PI * cos(t) * cos(t), cosine2s, a.z);
}

vec2 h0(ivec2 id, int c) {
  float L = uLength[c];
  float dk = 2.0 * PI / L;
  vec2 k = vec2(id - N / 2) * dk;
  float kl = length(k);
  float lo = c == 0 ? 1e-4 : uCut[c - 1];
  float hi = c == 3 ? 1e4 : uCut[c];
  if (kl < lo || kl > hi) return vec2(0.0);
  float w = omega(kl);
  float d = depthFactor(kl);
  float st = ST * kl * kl;
  float deriv = kl * uDepth * max(0.0, 1.0 - d*d);
  float dwdk = ((G + 3.0 * st)*d + (G + st)*deriv) / (2.0 * w);
  // TMA transfer for the gravity spectrum. This is equivalent to
  // tanh(kh)^2 / (1 + 2kh/sinh(2kh)) without overflowing at large k.
  float tma = d*d*d / (d + deriv);
  float theta = atan(k.y, k.x);
  float S = 0.0;
  for (int i = 0; i < 2; i++) {
    if (uSpecA[i].x <= 0.0) continue;
    float fade = c == 3 ? uCapFade : uSpecB[i].w;
    S += jonswap(w, uSpecA[i], uSpecB[i]) * directional(theta, w, uSpecA[i], uSpecB[i])
       * exp(-fade * fade * kl * kl);
  }
  // Sum h0 and its Hermitian partner, each real Gaussian has unit
  // variance. A mode and its partner contribute 4 times the real variance.
  return gauss(id, c) * sqrt(0.25 * S * tma * dwdk / kl * dk * dk);
}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  int c = p.y / N;
  ivec2 id = ivec2(p.x, p.y - c * N);
  vec2 a = h0(id, c);
  vec2 b = h0((N - id) % N, c);
  outColor = vec4(a, b.x, -b.y); // h0(k), conj(h0(-k))
}`,kg=Dr+`
uniform highp sampler2D uH0;
uniform vec4 uLength;
uniform float uTime;
layout(location = 0) out vec4 out0;
layout(location = 1) out vec4 out1;

// two real fields packed as one complex spectrum: IFFT(A + iB) = a + ib
vec2 pack2(vec2 a, vec2 b) { return vec2(a.x - b.y, a.y + b.x); }

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  int c = p.y / N;
  vec2 k = vec2(ivec2(p.x, p.y - c * N) - N / 2) * (2.0 * PI / uLength[c]);
  float kl = length(k);
  float ik = kl > 1e-6 ? 1.0 / kl : 0.0;
  const float W0 = 2.0 * PI / ${il.toFixed(1)};
  // ω = n·W0; phase reduced to [0, 2π) before sin/cos (the capillary cascade reaches ω ≈ 130)
  float ph = 2.0 * PI * fract(floor(omega(kl) / W0) * (uTime / ${il.toFixed(1)}));
  // The inverse uses +ikx: travel *towards* the wind vector needs -iwt.
  vec2 e = vec2(cos(ph), -sin(ph));
  vec4 h0 = texelFetch(uH0, p, 0);
  vec2 h = cmul(h0.xy, e) + cmul(h0.zw, vec2(e.x, -e.y));
  vec2 ih = vec2(-h.y, h.x);

  vec2 dx = ih * k.x * ik, dz = ih * k.y * ik;
  vec2 dxdx = -h * k.x * k.x * ik, dzdz = -h * k.y * k.y * ik, dxdz = -h * k.x * k.y * ik;
  vec2 dydx = ih * k.x, dydz = ih * k.y;

  out0 = vec4(pack2(dx, dz), pack2(h, dxdz));
  out1 = vec4(pack2(dydx, dydz), pack2(dxdx, dzdz));
}`,zg=Dr+`
uniform highp sampler2D uIn0;
uniform highp sampler2D uIn1;
uniform int uSub;      // sub-transform size 2..N
uniform int uVertical;
layout(location = 0) out vec4 out0;
layout(location = 1) out vec4 out1;

vec4 butterfly(vec4 evenSample, vec4 oddSample, vec2 tw) {
  return evenSample+vec4(cmul(tw,oddSample.xy),cmul(tw,oddSample.zw));
}
vec4 stage(highp sampler2D field,ivec2 start,ivec2 quarter,vec2 tw,vec2 square) {
  vec4 a=texelFetch(field,start,0), c=texelFetch(field,start+quarter*2,0);
  if(uSub==2)return butterfly(a,c,tw);
  vec4 b=texelFetch(field,start+quarter,0), d=texelFetch(field,start+quarter*3,0);
  // Odd and even branches share the smaller transform's squared twiddle.
  return butterfly(butterfly(a,c,square),butterfly(b,d,square),tw);
}
void main() {
  ivec2 p=ivec2(gl_FragCoord.xy);
  int i=uVertical==1 ? p.y % N : p.x;
  int hs=max(1,uSub>>2);
  int e=(i/uSub)*hs+(i&(hs-1));
  ivec2 dir=uVertical==1 ? ivec2(0,1) : ivec2(1,0);
  ivec2 start=p+dir*(e-i);
  float a=2.0*PI*float(i&(uSub-1))/float(uSub);
  vec2 tw=vec2(cos(a),sin(a)), square=cmul(tw,tw);
  out0=stage(uIn0,start,dir*(N/4),tw,square);
  out1=stage(uIn1,start,dir*(N/4),tw,square);
}`,Mg=Dr+`
uniform highp sampler2D uIn0;
uniform highp sampler2D uIn1;
uniform sampler2D uPrev;
uniform int uCascade;
uniform float uLambda;
uniform float uDt;
uniform float uFoamRecovery;
layout(location = 0) out vec4 outDisp;
layout(location = 1) out vec4 outSlope;

void main() {
  ivec2 id = ivec2(gl_FragCoord.xy);
  ivec2 p = id + ivec2(0, uCascade * N);
  // undo the centred-k frequency shift
  float s = ((id.x + id.y) & 1) == 0 ? 1.0 : -1.0;
  vec4 a = texelFetch(uIn0, p, 0) * s; // Dx, Dz, Dy, Dxz
  vec4 b = texelFetch(uIn1, p, 0) * s; // Dyx, Dyz, Dxx, Dzz
  float dxx = uLambda * b.z, dzz = uLambda * b.w, dxz = uLambda * a.w;
  float jac = (1.0 + dxx) * (1.0 + dzz) - dxz * dxz;
  vec2 slope = b.xy / max(vec2(1.0 + dxx, 1.0 + dzz), vec2(0.2));
  float prev = texelFetch(uPrev, id, 0).w;
  // foam follows the jacobian down instantly and recovers at a dt-based rate
  float turb = min(jac, prev + uDt * uFoamRecovery / max(jac, 0.5));
  outDisp = vec4(uLambda * a.x, a.z, uLambda * a.y, turb);
  outSlope = vec4(slope, slope * slope);
}`;function g0(e,t){const a=t*1e3;return{alpha:.076*Math.pow(fr*a/(e*e),-.22),peakOmega:22*Math.pow(e*a/(fr*fr),-.33)}}const rf=()=>({waterDepth:1e3,windSpeed:9,windDirection:20,fetchKm:120,spreadBlend:.85,windSwell:.25,gamma:3.3,shortWavesFade:.04,capillaryFade:.08,waveScale:1,swellScale:.7,swellWindSpeed:7,swellDirection:-15,swellFetchKm:900,swellSwell:1,choppiness:.85,foamRecovery:.7,timeScale:1});class Sg{constructor(t,a=rf()){this.renderer=t,this.params=a,this.time=0,this.dirty=!0,this.parity=0;const s={type:Va,minFilter:fo,magFilter:fo,depthBuffer:!1,generateMipmaps:!1},o=Ho*$n.length;this.h0RT=new $e(Ho,o,s);const n={...s,type:xn,count:2};this.ping=new $e(Ho,o,n),this.pong=new $e(Ho,o,n);const r={type:xn,minFilter:Et,magFilter:bt,wrapS:ko,wrapT:ko,generateMipmaps:!0,anisotropy:2,depthBuffer:!1,count:2};this.out=$n.map(()=>[new $e(Ho,Ho,r),new $e(Ho,Ho,r)]);const c=t.getClearColor(new Qe),l=t.getClearAlpha();t.setClearColor(0,1);for(const d of this.out)for(const h of d)t.setRenderTarget(h),t.clear(!0,!1,!1);t.setClearColor(c,l),t.setRenderTarget(null);const i=new Tt(...$n),u={value:1e3};this.initMat=Qs(wg,{uDepth:u,uSpecA:{value:[new Tt,new Tt]},uSpecB:{value:[new Tt,new Tt]},uLength:{value:i},uCut:{value:new Tt(...$n.slice(1).map(d=>2*Math.PI/d*6),0)},uCapFade:{value:0},uSeed:{value:1337}}),this.evolveMat=Qs(kg,{uDepth:u,uH0:{value:this.h0RT.texture},uLength:{value:i},uTime:{value:0}}),this.fftMat=Qs(zg,{uIn0:{value:null},uIn1:{value:null},uSub:{value:2},uVertical:{value:0}}),this.assembleMat=Qs(Mg,{uIn0:{value:null},uIn1:{value:null},uPrev:{value:null},uCascade:{value:0},uLambda:{value:1},uDt:{value:0},uFoamRecovery:{value:.45}}),this.quad=new xg(this.initMat),this.lengths=$n,this.displacement=this.out.map(d=>d[0].textures[0]),this.slope=this.out.map(d=>d[0].textures[1])}updateSpectrum(){const t=this.params,a=this.initMat.uniforms,s=g0(t.windSpeed,t.fetchKm),o=g0(t.swellWindSpeed,t.swellFetchKm),n=ct.degToRad;a.uSpecA.value[0].set(t.waveScale,n(t.windDirection),t.spreadBlend,t.windSwell),a.uSpecB.value[0].set(s.alpha,s.peakOmega,t.gamma,t.shortWavesFade),a.uSpecA.value[1].set(t.swellScale*t.waveScale,n(t.swellDirection),1,t.swellSwell),a.uSpecB.value[1].set(o.alpha,o.peakOmega,t.gamma,t.shortWavesFade),a.uCapFade.value=t.capillaryFade,a.uDepth.value=t.waterDepth??1e3,this.quad.material=this.initMat,this.quad.render(this.renderer,this.h0RT),this.dirty=!1}inverseTransform(){const t=this.renderer,a=this.quad;let s=this.ping,o=this.pong;const n=this.fftMat.uniforms;a.material=this.fftMat;for(let r=0;r<2;r++){n.uVertical.value=r;for(let c=1;c<=bg;c+=2)n.uSub.value=1<<c,n.uIn0.value=s.textures[0],n.uIn1.value=s.textures[1],a.render(t,o),[s,o]=[o,s]}return s}update(t,a){const s=this.params;a?.begin("sim.evolve"),this.dirty&&this.updateSpectrum(),t*=s.timeScale,this.time=(this.time+t)%il;const o=this.renderer,n=this.quad;this.evolveMat.uniforms.uTime.value=this.time,n.material=this.evolveMat,n.render(o,this.ping),a?.begin("sim.fft");const r=this.inverseTransform();a?.begin("sim.assemble");const c=this.assembleMat.uniforms;c.uIn0.value=r.textures[0],c.uIn1.value=r.textures[1],c.uLambda.value=s.choppiness,c.uDt.value=t,c.uFoamRecovery.value=s.foamRecovery,n.material=this.assembleMat;const l=this.parity^1;for(let i=0;i<this.out.length;i++)c.uCascade.value=i,c.uPrev.value=this.out[i][this.parity].textures[0],n.render(o,this.out[i][l]),this.displacement[i]=this.out[i][l].textures[0],this.slope[i]=this.out[i][l].textures[1];this.parity=l}}const{cos:v0,sin:Si,PI:oo,hypot:Pi,min:ia,max:la}=Math;function Pg(){let e;const t={recording:{value:null},pixel:{value:new yo}},a=new De(new Pt(2,2),new je({uniforms:t,depthWrite:!1,depthTest:!1,vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform vec2 pixel;
    uniform sampler2D recording;
    varying vec2 st;
    vec3 wide(vec2 p){
      vec3 v=texture2D(recording,p).rgb;
      float y=max(max(v.r,v.g),v.b);
      return max(v-.035,vec3(0.))*smoothstep(.26,.87,y);
    }
    void main(){
       vec2 p=pixel;
       vec3 l=wide(st+p)+wide(st-p)+wide(st+vec2(-p.x,p.y))+wide(st+vec2(p.x,-p.y));
       gl_FragColor=vec4(.25*l,1.);
    }`}));return a.frustumCulled=!1,function(o,n,r,c,l){return r?(e??=new $e(1,1,{depthBuffer:!1,generateMipmaps:!0,minFilter:Et}),e.setSize(Math.ceil(c/4),Math.ceil(l/4)),t.recording.value=r,t.pixel.value.set(1/c,1/l),o.setRenderTarget(e),o.render(a,n),e.texture):(e&&(e.dispose(),e=null,t.recording.value=null),null)}}function Cg(e,t,a=null,s=null,o=null){document.title=Hd;const n=document.querySelector("canvas"),r=new Qf({canvas:n,alpha:!0,antialias:!1,powerPreference:"high-performance"});if(!r.extensions.has("EXT_color_buffer_float")||!r.extensions.has("OES_texture_float_linear"))throw Error("Serve WebGL2 con texture float filtrabili.");const c=new Mr,l=new Jf(24,1,M1,_u),i=new ed(l,n);i.minDistance=Yo,i.maxDistance=lo/.65,i.zoomToCursor=!0;const u=new yo(.5,.5);let d=0;n.addEventListener("wheel",N=>{N.preventDefault(),N.stopImmediatePropagation();const I=N.deltaMode===1?16:N.deltaMode===2?innerHeight:1;if(!d&&!ot&&i.getDistance()>=pt){const B=le.pinnedDepth();if(B>0){const K=ct.clamp(B,pt,i.maxDistance);i.target.sub(l.position).setLength(K).add(l.position)}}d=ju(l.aspect,d||i.getDistance(),Math.exp(N.deltaY*I*(N.ctrlKey?.005:85e-5)),j.macro,i.maxDistance),ot?u.set(.5,.5):(u.set(N.clientX/innerWidth,1-N.clientY/innerHeight),le.lockOn(u))},{capture:!0,passive:!1});const h=new Map;function f(N){if(N.type==="pointerdown"&&(d=0,!ye.tool&&!ye.place&&!G&&N.button!==0&&u.set(.5,.5)),N.pointerType!=="touch")return;if(N.type==="pointerup"||N.type==="pointercancel"){h.delete(N.pointerId);return}if((N.type==="pointerdown"||h.has(N.pointerId))&&h.set(N.pointerId,[N.clientX,N.clientY]),h.size!==2||ot||ye.tool||ye.place||G)return;const[I,B]=h.values();u.set((I[0]+B[0])/(2*innerWidth),1-(I[1]+B[1])/(2*innerHeight))}for(const N of["pointerdown","pointermove","pointerup","pointercancel"])n.addEventListener(N,f,!0);function m(N){if(!d)return;const I=i.getDistance(),B=d-I,K=Math.abs(B)<.016?B:B*(1-Math.exp(-16*N)),ce=l.position.clone().sub(i.target).normalize(),ke=ot?0:le.pinnedDepth(),Fe=Math.tan(l.fov*Math.PI/360),Xe=Zo(l.aspect,I+K,j.macro),at=new ne((2*u.x-1)*l.aspect,2*u.y-1,0).multiplyScalar(Iu(ke||I,K,Fe,Xe)).applyQuaternion(l.quaternion);if(l.position.addScaledVector(ce,K).add(at),i.target.add(at),!ot&&!ke&&ce.y>.14&&I+K>=pt&&I>=pt){const zt=ct.clamp((i.target.y-j.level)/ce.y,pt-(I+K),i.maxDistance-(I+K));i.target.addScaledVector(ce,-zt),d=ct.clamp(d+zt,i.minDistance,i.maxDistance)}if(!ot&&l.position.y<j.level+.55){const zt=j.level+.55-l.position.y;l.position.y+=zt,i.target.y+=zt}i.update(),(K===B||Math.abs(i.getDistance()-d)<.001)&&(d=0)}i.maxPolarAngle=oo*.499;const p=new Sg(r,rf()),g=new $e(1,1,{depthTexture:new pa(1,1)}),y=new $e(1,1,{depthTexture:new pa(1,1),generateMipmaps:!0,minFilter:Et});let S=null;const v=Pg(),M=$h(g),x=l.clone(),z=new ne,k=[new Fi(new ne(0,1,0),0)];let D=679;const P=new no(Uint8Array.from({length:256*256*4},()=>(D=Math.imul(D,1664525)+1013904223>>>0,D>>>24)),256,256);P.wrapS=P.wrapT=ko,P.magFilter=bt,P.minFilter=Et,P.generateMipmaps=!0,P.needsUpdate=!0;const L=Vh(g,P),F=new no(mm(),512,512);F.wrapS=F.wrapT=ko,F.magFilter=bt,F.minFilter=Et,F.generateMipmaps=!0,F.needsUpdate=!0;const b=new Uint8Array(256*256),w=new no(b,256,256,Ao);w.minFilter=w.magFilter=bt,w.needsUpdate=!0;const C=Hp(),A=1024,T=new no(null,A,A,Ao);T.magFilter=bt,T.minFilter=Et,T.generateMipmaps=!0;const E=new no(new Uint8Array(256*256),256,256,Ao);E.magFilter=bt,E.minFilter=Et,E.generateMipmaps=!0,E.needsUpdate=!0;const _=new no(new Uint8Array(1),1,1,Ao);_.magFilter=bt,_.minFilter=Et,_.generateMipmaps=!0,_.needsUpdate=!0;const q={};for(const[N,I]of Object.entries({noiseMap:P,seaPatterns:$c(P.image.data),mineralField:p2(),slopes:Zp(),footMap:T,clasts:C.map,rootMat:E,trackMap:_,showTrack:0,graniteNearby:0,hiddenSetts:Array.from({length:3},()=>new Tt(200,200,1,0)),nightFilm:null,halation:0,streetY:-100,pavingPass:0,streetMirror:null,streetProject:new $t,streetWet:0,spillMap:w,gravelMap:F,sedimentMap:null,occlude:1,wear:.61,grainPower:1,greenBed:0,reflectedLand:null,reflectedDepth:null,polarizer:0,golden:0,litRooms:1,lanterns:1,season:0,blossom:.84,leafMass:.91,snow:0,falling:0,flakes:.6,shore:null,travel:null,opaque:g.texture,zbuf:g.depthTexture,res:new yo,lensRange:Ac(new Tt,l),eye:new ne,observer:l.position,sun:new ne,sky:new Qe,light:new Qe,water:new Qe,absorb:new ne,amber:0,beam:1,flux:0,time:0,amp:1,spume:1,airForce:0,windSpeed:0,beach:0,clipToGround:new $t,refractBed:1,cloud:0,rain:0,rainMap:null,hydroField:null,cascades:null,hasCascade:0,sea:0,river:0,lake:0,flow:Pn(161),modes:Pn(161),roughSea:0,speed:1,vortices:.7,riverHeight:0,breeze:new yo,inspect:0,flowPhase:0,drift:new yo,driftSpeed:0,waveMix:new Tt(1,0,0,0),biome:0,seed:1,day:1,base:0,d0:null,d1:null,d2:null,s0:null,s1:null,s2:null,s3:null}))q[N]={value:I};const $=r2(r,q),U=Kp(r,c,q,N=>Ee.snowCover(N));let O=!0,Q=!0;const se=Um(r,q),oe=t2(r,q),te=new De(new Pt(64,64,160,160).rotateX(-oo/2),D2(q));c.add(te),te.receiveShadow=te.castShadow=!0,te.material.shadowSide=We;const re=te.material,ue=new je({uniforms:q,vertexShader:"varying float h;void main(){h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying float h;uniform float sea;
 void main(){
 float z=h-sea;
 vec3 c=mix(vec3(.015,.083,.15),vec3(.12,.58,.59),smoothstep(-13.,.0,z));
 c=mix(c,vec3(.95,.83,.5),smoothstep(-.4,.15,z));
 c=mix(c,vec3(.39,.55,.24),smoothstep(0.,4.,z));
 float l=abs(fract(z+.5)-.5)/max(.0001,fwidth(z));
 c=mix(c,vec3(1.),(1.-smoothstep(.2,1.1,l))*.66*smoothstep(.002,.019,fwidth(z)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}),W=new je({uniforms:q,vertexShader:"varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",fragmentShader:`varying vec3 p;uniform float sea;
    void main(){
      vec2 uv=p.xz/1.6;
      vec2 d=abs(fract(uv+.5)-.5)/max(vec2(.001),fwidth(uv));
      float line=1.-smoothstep(.0,1.05,min(d.x,d.y));
      float h=p.y-sea;
      vec3 ground=mix(vec3(.006,.026,.041),vec3(.052,.19,.175),smoothstep(-2.,4.,h));
      vec3 grid=mix(vec3(.055,.15,.17),vec3(.7,.82,.59),smoothstep(-1.,1.,h));
      gl_FragColor=vec4(mix(ground,grid,.68*line),1.);
      #include <colorspace_fragment>
    }`});let G=0;const X=new De(new Pt(64,64,160,160).rotateX(-oo/2),Yc(q,!1));X.frustumCulled=!1,c.add(X);const J=Ap(c,q),Y=new Ko,H=new Ko,ve=pm(q,Mn);c.add(H);for(let N=0;N<4;N++){let I=new Pt(64,1,160,1).translate(0,-.5,32).rotateY(N*oo/2);I.setAttribute("edgePaint",new _t(new Float32Array(I.attributes.position.count*4),4));const B=new De(I,Yc(q,!0));B.frustumCulled=!1,Y.add(B);const K=new De(I,ve);K.frustumCulled=!1,H.add(K)}c.add(Y);const ae=new De(new Pt(2,2),new je({uniforms:q,depthFunc:td,vertexShader:"void main(){gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:l2}));ae.frustumCulled=!1,ae.renderOrder=-999,c.add(ae);const pe=new od(16775935,9677485,1.3),ie=new ad(16772044,2.1);pe.layers.enable(1),pe.layers.enable(3),ie.layers.enable(3),ie.layers.enable(1),c.add(pe,ie),r.shadowMap.enabled=!0,r.shadowMap.autoUpdate=!1,r.shadowMap.type=nd,Object.assign(ie.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:.5,far:170}),ie.shadow.mapSize.set(2048,2048),ie.shadow.normalBias=.025,ie.shadow.bias=-98e-6,ie.shadow.radius=1.26,q.solarDepth=o2(ie);const be=Vm(q,ie);ie.castShadow=!0;const Me=new Ko;c.add(Me);const qe=new De(new sd(.97,1,72).rotateX(-oo/2),new zr({transparent:!0,opacity:.85,depthTest:!1,side:We}));qe.visible=!1,qe.renderOrder=10,c.add(qe);const xe=new it,et=new Float32Array(6900);for(let N=0;N<et.length;N++)et[N]=Math.random()*(N%3===1?24:64)-(N%3===1?0:32);xe.setAttribute("position",new _t(et,3));const Z=X2(xe,q),Ae=Y2(c,q,n);let Ge=0,Dt,Ke,po;const V=mg(),ee=nh(c,q);c.add(Z);for(const N of[X,...Y.children,ae,qe])N.layers.set(1);let we=gc(e),rt=Ai(e.houses);const Ee=Dh(c,q,n,l),me=dg(c,q,r,(N,I,B)=>we(N,I,B),N=>oa.postMessage({passage:N},[N.water.buffer]),()=>V(Mo.image.data,No,Dt,j.level,jo));Object.defineProperty(n,"vesselTravel",{get:me.travel,configurable:!0});const le=Hm(r,q),ze=Lm();let fe=!0,_e="",j=e,Te=!1,Ve=0,Ne=!1,ta=[],Sn=null,ut,Be,tt,zo=!1,va=null,ot=!1,Ro=null,us=0,Gt=null,Ar,Hl=()=>.55;const Wa=rd(i,{hide(){ut?.hide(),Be?.hide(),tt?.hide(),cc(),Gt=null,qe.visible=!1},move(){ot&&(ot=!1,i.zoomToCursor=!0),u.set(.5,.5)},depth:()=>le.pinnedDepth(),freeHeight:()=>i.getDistance()<pt||le.pinnedDepth()>0,bounds:()=>[33,j.level,Hl()],shiftForTool:()=>ye.tool===9,painting:()=>Te||ut?.active||Be?.active||tt?.active});function xa(){Ar?.cancel(),le.pin(null),u.set(.5,.5),n.dataset.focus="auto"}n.addEventListener("pointerdown",N=>{Gt=N.isPrimary&&N.button===0&&!Wa.active&&!ye.tool&&!ye.place&&!G&&!ot?[N.pointerId,N.clientX,N.clientY]:null},!0),n.addEventListener("pointermove",N=>{Gt&&Pi(Gt[1]-N.clientX,Gt[2]-N.clientY)>4&&(u.set(.5,.5),Gt=null)},!0),n.addEventListener("pointercancel",()=>{Gt=null},!0),n.addEventListener("pointerup",N=>{if(Gt&&Gt[0]===N.pointerId&&!G&&!ye.tool&&j.tilt&&!ye.place&&Pi(Gt[1]-N.clientX,Gt[2]-N.clientY)<=4){const{clientX:I,clientY:B}=N;Ar?.cancel(),n.dataset.focus="pending",le.pin(new yo(I/innerWidth,1-B/innerHeight),K=>{if(!K){xa();return}n.dataset.focus="spot";const ce=document.querySelector(".focus-ring");ce.style.left=I+"px",ce.style.top=B+"px",Ar=ce.animate([{transform:"scale(1.48)",opacity:0},{transform:"scale(1)",opacity:1,offset:.26},{opacity:1,offset:.62},{transform:"scale(.92)",opacity:0}],{duration:790,easing:"ease-out"})})}Gt=null},!0);function Er(){xa(),ot=!1,l.position.set(64,97,-144),i.target.set(0,-3.3,0),u.set(.5,.5),d=0,i.zoomToCursor=!0,l.updateProjectionMatrix(),i.update(),fe=!0}function Tr(N=!1){const I=i.getDistance(),B=Zo(l.aspect,I,j.macro),K=2*Math.atan(B)*180/oo;if(!(Math.abs(K-l.fov)<1e-10)){if(N&&!ot){const ke=(le.pinnedDepth()||I)*(Math.tan(l.fov*oo/360)-B),Fe=new ne((u.x*2-1)*l.aspect,u.y*2-1,0).multiplyScalar(ke).applyQuaternion(l.quaternion);l.position.add(Fe),i.target.add(Fe),l.updateMatrixWorld()}l.fov=K,l.updateProjectionMatrix(),fe=!0}}i.addEventListener("change",()=>{Tr(h.size===2),fe=!0;const N=i.getDistance()<lo*.78;n.hasAttribute("data-tight")!==N&&n.toggleAttribute("data-tight",N)});const Yt=Rd(O0(),performance.now()),Rr=Km(r.getContext());let ps=!1;const Ba=()=>{Rr.reset(),ps=!1};n.addEventListener("webglcontextlost",Ba),n.addEventListener("webglcontextrestored",Ba);let Oa=Yt.tier,ba;const gf=()=>Yt.input(performance.now());for(const N of["pointerdown","pointermove","wheel","keydown","focus"])window.addEventListener(N,gf,{passive:!0,capture:!0});function Gl(){const I=q.res.value.x*q.res.value.y<=325e4&&(innerWidth>800||!matchMedia("(pointer:coarse)").matches),K=(j.edges===1||!j.edges&&I&&ba.autoSamples)&&r.capabilities.maxSamples>=4?4:0;n.dataset.samples=String(K),g.samples!==K&&(g.dispose(),g.samples=K,le.edges(K),fe=!0)}function hs(){const N=innerWidth/innerHeight,I=Zo(N,i.getDistance()||lo,j.macro);l.aspect=N,l.fov=2*Math.atan(I)*180/oo,l.updateProjectionMatrix(),ba=Td(Oa,innerWidth,innerHeight,devicePixelRatio),n.dataset.preview=String(Yt.mode),n.dataset.tier=String(Oa),r.setPixelRatio(ba.ratio),r.setSize(innerWidth,innerHeight,!1),r.getDrawingBufferSize(q.res.value),Gl(),g.setSize(q.res.value.x,q.res.value.y),y.setSize(Math.ceil(q.res.value.x*ba.mirror),Math.ceil(q.res.value.y*ba.mirror)),fe=!0}window.addEventListener("resize",hs),hs(),Er(),a&&(l.position.fromArray(a.eye),i.target.fromArray(a.target),u.fromArray(a.anchor),a.pin&&(le.restore(a.pin),n.dataset.focus="spot"),i.update());let Ha=null,ms="";const Xt=new _t(new Float32Array(25921*4),4);te.geometry.setAttribute("pigment",Xt);const gs=new _t(new Uint8Array(25921),1,!0);te.geometry.setAttribute("channelWear",gs);const vf=[16768669,5326905,4876572,9735812,0].map(N=>new Qe(N)),Zt=te.geometry.attributes.position,Yl=new Float32Array(25921),_o=()=>Te&&Ve!==6;function xf(N,I){let B=0;for(;B<N.length&&B<I.length&&N[B]===I[B];)B++;for(let K=B;K<N.length;K++)if(N[K][4]!==6)return!1;for(;B<I.length;B++)if(I[B][4]!==6)return!1;return!0}function _r([N,I,B,K,ce=1,ke=.48,Fe=.72,Xe=0,at=0,zt=0]){const Ie=ce===5?Zt.array.slice():null;for(let Vt=la(0,Math.floor((I+32-B)*2.5));Vt<=ia(160,(I+32+B)*2.5);Vt++)for(let mo=la(0,Math.floor((N+32-B)*2.5));mo<=ia(160,(N+32+B)*2.5);mo++){let Ut=Vt*161+mo;const na=Pi(mo*.4-32-N,Vt*.4-32-I)/B;if(na>=1)continue;const go=1-ct.smoothstep(na,1-la(.001,Fe),1),Se=Zt.getY(Ut);if(ce===6){const Oe=vf[at],Pe=go*ia(1,ke*1.7),Ce=Xt.getW(Ut),he=at===4?Ce*(1-Pe):Pe+Ce*(1-Pe),Wt=at===4?0:Pe/la(1e-4,he);Xt.setXYZW(Ut,ct.lerp(Xt.getX(Ut),Oe.r,Wt),ct.lerp(Xt.getY(Ut),Oe.g,Wt),ct.lerp(Xt.getZ(Ut),Oe.b,Wt),he);continue}if(ce===4&&(K=(Xe-Se)*ke),ce===5){let Oe=0,Pe=0;for(let Ce=la(0,Vt-3);Ce<=ia(160,Vt+3);Ce++)for(let he=la(0,mo-3);he<=ia(160,mo+3);he++)Oe+=Ie[(Ce*161+he)*3+1],Pe++;K=(Oe/Pe-Se)*ke}ce===3&&(K=ia(0,zt-1.6-Se)*ke);const Ue=ct.clamp(Se+K*go,-28,14);Zt.setY(Ut,Ue),Mo.image.data[4*Ut]=Ue-j.level}ce===6?Xt.needsUpdate=!0:(Zt.needsUpdate=!0,O=!0),fe=!0}const oa=new Worker(new URL("/bonseki/assets/shore.worker-DjQanOB5.js",import.meta.url),{type:"module"});function bf(){Nr=!0,n.dataset.population="error",r.setAnimationLoop(null),oa.terminate(),clearTimeout(vs),o?.("Non è stato possibile aggiornare il terreno. Ricarica la pagina per riprovare.")}oa.onerror=oa.onmessageerror=bf;let Nr=!1,No=0,vs;function Pn(N){const I=new no(new Float32Array(N*N*4),N,N,vn,Va);return I.minFilter=I.magFilter=bt,I.needsUpdate=!0,I}const Mo=Pn(161),Cn=Pn(128);let jo=null;const jr=N=>j.level+(jo?.[4*N]??0),Ga=kn(jr);q.shore.value=Mo,q.travel.value=Cn;let Xl=[];function Ir(N){const{active:I,altered:B}=Jp(Mo.image.data,N,Xl);n.dataset.wakes=String(I),n.dataset.wakeCells=String(B),Mo.needsUpdate=!0}oa.onmessage=({data:N})=>{if(N.passage){me.receive(N.passage);return}if(N.population){Sf(N.population);return}if(N.id===No){if(N.flow&&(n.dataset.flow="ready",q.flow.value.image.data=N.flow,Ir(N.flow),q.flow.value.needsUpdate=!0,us=0,Ro=vm((I,B)=>{oa.postMessage({id:No,batch:I,recycle:B},B?[B.buffer]:[])})),N.frame){Ro?.accept(N.frame);return}n.dataset.coast="ready",Cn.image.data=N.travel,Cn.needsUpdate=!0}};function $r(){for(const N of Y.children){const{position:I,edgePaint:B}=N.geometry.attributes;for(let K=0;K<I.count;K++){const ce=Math.round((I.getZ(K)+32)*2.5)*161+Math.round((I.getX(K)+32)*2.5);B.copyAt(K,Xt,ce)}B.needsUpdate=!0}}let Zl=0;function Vr(){if(Ha!==j.marks||ms!==_e){const ke=ms!==_e;Xt.array.fill(0),Xt.needsUpdate=!0;for(let Fe=0;Fe<Zt.count;Fe++)ke&&(Yl[Fe]=Em(j,Zt.getX(Fe),Zt.getZ(Fe))),Zt.setY(Fe,Yl[Fe]);for(const Fe of j.marks)_r(Fe);ms=_e}Ha=null;const N=te.geometry.attributes.position;let I=-100,B=100;for(let ke=0;ke<N.count;ke++){let Fe=N.getY(ke);I=la(I,Fe),B=ia(B,Fe),N.setY(ke,Fe)}N.needsUpdate=!0,O=!0,te.geometry.computeVertexNormals(),te.geometry.computeBoundingSphere(),Zl=B,q.base.value=B-(j.slice??1.6);const K=new Float32Array(N.count);for(let ke=0;ke<N.count;ke++)Mo.image.data[4*ke]=K[ke]=N.getY(ke)-j.level;Mo.needsUpdate=!0,Ro=null;for(const ke of[q.modes.value,q.flow.value])ke.image.data.fill(0),ke.needsUpdate=!0;n.dataset.flow=j.type===4?"pending":"off",No++,clearTimeout(vs),Cn.image.data.fill(0),Cn.needsUpdate=!0;const ce=I>j.level&&B<=j.level||j.type===4;if(n.dataset.coast=I>j.level&&B<=j.level?"pending":"off",ce){const ke=No;vs=setTimeout(()=>oa.postMessage({id:ke,field:K,seed:j.seed,river:j.type===4,coast:I>j.level&&B<=j.level},[K.buffer]),75)}X.position.y=j.level,$r(),_o()||Hr(),r.shadowMap.needsUpdate=!_o(),fe=!0}const Ye=[cn(10),lr("aster"),E2(),cn(1),cn(2),cn(3),_n(0,2),_n(1,3),_n(2,1),lr("sedge",!0),Gm(),lr("fern"),Xm(),d0(!1),d0(!0),...Array.from({length:6},(N,I)=>c0(I)),_n(3,4),_n(4,5),...Array.from({length:da},(N,I)=>Kh(I))].map((N,I)=>{if(I>=St||(N.deleteAttribute("uv"),N.index))return N;const B=ur(N,1e-5);return N.dispose(),B}),Ur=ug(q),xs=P2(q),Kl=C2(q),Ql=Zm(q),Wr=q.cacheBeam={value:!1},ho=fm(q),Jl=new ea({roughness:.71,side:We,vertexColors:!0});for(const N of[re,Ur.material,xs,Jl,Ql,Kl])Ua(Cr(Al(N,Wr),q.solarDepth),q);const Br=N=>(N.boundingBox||N.computeBoundingBox(),[...N.boundingBox.min.toArray(),...N.boundingBox.max.toArray()]),Dn=Ye.map(Br);for(let N=St;N<Ye.length;N++)Dn[N].push(Uh(Ye[N]));const yf=Ye.slice(3,6);let wf=null;const kf=[Ye.slice(15,21)];function zf(){const N=Uc(j)?wf??=[1,2,3].map(K=>{const ce=cn(K,3,.54);ce.deleteAttribute("uv");const ke=ur(ce,1e-5);return ce.dispose(),ke}):yf;Ye[3]!==N[0]&&N.forEach((K,ce)=>{Ye[3+ce]=K,Dn[3+ce]=Br(K)});const I=j.bed===3||j.bed===4?Math.round((j.round??75)/20):0,B=kf[I]??=Array.from({length:6},(K,ce)=>c0(ce,I/5));Ye[15]!==B[0]&&B.forEach((K,ce)=>{Ye[15+ce]=K,Dn[15+ce]=Br(K)})}const Ya=Ye.map(()=>null),ec=Oh(c,Ye,Ya,ho,q,n),Or=Fm(c,q,n),tc=Pm(c,q,n),Mf=um(c,Ye,Ya,ho.grass,q,n),oc=[rp(),ip()],bs=A2(c,q,n,oc);let ys=!1,ac=-1/0,Xa=0,qn=!1,Za=null,nc=!1;function sc(N){if(!Nr){if(qn){Za=N;return}qn=!0,(Ke!==Ye[15]||po!==Ye[3])&&(N.solids=hg(Ye),Ke=Ye[15],po=Ye[3]),oa.postMessage({population:N},[N.grid.buffer])}}function Hr(N=j.garden){zf();const I=new Float32Array(Zt.count);for(let K=0;K<I.length;K++)I[K]=Zt.getY(K);const B={generation:++Xa,grid:I,extents:Dn,known:Ee.known(),bedRevision:No,s:{...j,garden:N,marks:void 0}};n.dataset.population="pending",n.dataset.cascade=j.springs?.length?"pending":"off",sc(B)}function Sf({number:N,packet:I}){if(qn=!1,I.skin&&Ur.install(I.skin),N===Xa&&!Ne&&!_o()&&Pf(I),Za){const B=Za;Za=null,B.generation===Xa&&sc(B)}}function Pf({basin:N,exposure:I,tops:B,bank:K,ways:ce,pads:ke,flowers:Fe,packets:Xe,footprints:at,clasts:zt,spill:Ie,treeCount:Vt,planted:mo,district:Ut,blocks:na,obstacles:go,boulders:Se}){if(Ge++,(I||jo)&&(I?gs.array.set(I):gs.array.fill(0),gs.needsUpdate=!0),jo=N?.map??null,J.set(N?.falls??[],jo,Pe=>Zt.getY(Pe)-j.level),N){const Pe=q.cascades.value??=Pn(161);Pe.image.data=jo,Pe.needsUpdate=!0}q.hasCascade.value=N?1:0,n.dataset.cascade=N?"ready":"off",n.dataset.falls=String(N?.falls.length??0),n.dataset.discharge=String(N?.outflow??0),Or.set(K),tc.set(Xe),bs.set(ke,Fe),Ee.update(Ut,ce),ce.cached||ye.thresholds?.(ce.hasGranite?ce.stops:null,ce.stones?.length??0),ye.courtyards?.(ce.courtyard?{sites:ce.courtyard.sites,trees:Wh(Xe,Dn,St)}:null),L.update(Ee.plots),Dt=B,n.dataset.piers=String(ce.piers?.length??0),O=!0;const Ue=Mo.image.data;for(let Pe=0;Pe<go.length;Pe++){const Ce=Pe*4;Ue[Ce+1]=go[Pe],Ue[Ce+2]=Ue[Ce+3]=0}if(Mo.needsUpdate=!0,w.image.data!==(Ie??b)){const Pe=Ie?.length===4*b.length?vn:Ao;w.format!==Pe&&(w.dispose(),w.format=Pe),w.image.data=Ie??b,w.needsUpdate=!0}C.update(zt),T.image.data=at,T.needsUpdate=!0,Xl=Se,n.dataset.outcrops=String(na),n.dataset.trees=String(Vt),n.dataset.reeds=String((Xe[2]?.colors.length??0)/3),n.dataset.planted=String(mo),ys=Vt>0||ir.some(Pe=>Xe[Pe]),n.dataset.ground=ir.map(Pe=>(Xe[Pe]?.colors.length??0)/3).join(","),j.type===4&&Ro?Ir(q.flow.value.image.data):n.dataset.wakes=n.dataset.wakeCells="0";let Oe=0;Xe.forEach((Pe,Ce)=>{let he=Ya[Ce];if(!Pe){he&&(he.visible=!1,he.count=he.userData.fullCount=he.userData.mirrorCount=0);return}const Wt=Pe.colors.length/3;if(Oe+=Wt,he&&Ce>=3&&Ce<=5&&he.geometry!==Ye[Ce]&&(Me.remove(he),he.dispose(),he.geometry.dispose(),he=null),!he||Wt>he.instanceMatrix.count){he&&(Me.remove(he),he.dispose());const Qt=Math.max(16,Math.ceil(Wt*1.22)),Ss=Ce>=St?ho.canopy:Ce===10?ho.palm:Ce===12?Ql:ir.includes(Ce)?ho.grass:Xu(Ce)?Ur.material:Ce>=15?Kl:Ce>=9||Ce===2?Jl:xs;Ss===xs&&(he&&Ye[Ce].dispose(),Ye[Ce].setAttribute("cushion",new Ct(new Uint8Array(Qt),1).setUsage(mt))),he=new yn(Ye[Ce],Ss,Qt),Ce>=St?he.customDepthMaterial=ho.treeShadow:Ce===10?he.customDepthMaterial=ho.palmShadow:Ss===ho.grass&&(he.customDepthMaterial=ho.grassShadow),he.customDepthMaterial&&(he.layers.set(1),he.layers.enable(2),Ss===ho.grass&&he.layers.disable(1)),he.instanceMatrix.setUsage(mt),he.instanceColor=new Ct(new Float32Array(3*Qt),3).setUsage(mt),he.boundingSphere=new Ia(new ne,63),he.castShadow=he.receiveShadow=!0,Ya[Ce]=he,Me.add(he)}if(he.visible=!0,Ce>=15&&Ce<21&&(he.geometry=Ye[Ce]),he.count=he.userData.fullCount=Wt,he.userData.mirrorCount=Pe.dry,Ce===9&&(he.userData.thresholds=Pe.thresholds),he.instanceMatrix.array.set(Pe.matrices),he.instanceColor.array.set(Pe.colors),he.material===xs){const Qt=he.geometry.attributes.cushion;Pe.moss?Qt.array.set(Pe.moss):Qt.array.fill(0,0,Wt),Qt.needsUpdate=!0}he.instanceMatrix.needsUpdate=he.instanceColor.needsUpdate=!0}),n.dataset.instances=String(Oe),n.dataset.population="ready",nc=!0,n.dataset.generation=String(Xa),fe=!0,r.shadowMap.needsUpdate=!0}function rc(N){Q=!0;const I=j;if(j=N,ye.state=j,!Ne&&j.marks!==I.marks&&Object.keys(j).every(Ie=>Ie==="marks"||j[Ie]===I[Ie])&&xf(I.marks,j.marks)){if(Ha!==j.marks){Xt.array.fill(0),Xt.needsUpdate=!0;for(const Ie of j.marks)Ie[4]===6&&_r(Ie);$r()}Ha=null,fe=!0;return}if(j.macro!==I.macro&&Tr(le.lockOn(u,1/0)),ye.tool===8&&Be?.sync(),ye.tool===9&&tt?.sync(),I.houses!==j.houses&&(rt=Ai(j.houses)),(I.houses!==j.houses||I.paths!==j.paths)&&(we=gc(j)),q.season.value=j.season??0,q.blossom.value=(j.blossom??84)*.01,q.leafMass.value=(j.leafMass??91)*.01,(I.blossom!==j.blossom||I.leafMass!==j.leafMass)&&(fe=!0),q.windSpeed.value=j.wind,q.snow.value=(j.snow??0)*.01,q.falling.value=(j.leafFall??61)*.01,q.flakes.value=(j.flakes??64)*.01,q.rain.value=Z2(j),j.rainfall!==I.rainfall&&(fe=!0),(j.season!==I.season||j.snow!==I.snow)&&(fe=!0,Ee.snowCover(!0)),q.litRooms.value=(j.litRooms??85)/85,q.lanterns.value=(j.lanterns??85)/85,(I.litRooms!==j.litRooms||I.lanterns!==j.lanterns)&&(fe=!0),I.edges!==j.edges&&Gl(),I.slice!==j.slice&&(q.base.value=Zl-(j.slice??1.6),fe=!0),q.occlude.value=(j.contact??82)/100,q.grainPower.value=(j.grain??68)/68,q.wear.value=(j.wear??61)/100,(I.contact!==j.contact||I.grain!==j.grain||I.wear!==j.wear)&&(fe=!0),q.vortices.value=(j.vortices??74)/100,q.polarizer.value=(j.polarizer??0)/100,N!==I&&["density","landform","rockiness","growth","turf","roots","bankRelief","reeds","lilies","bloom","garden","houses","paths","treeKind","treeSize","sway","spume","opticalDepth","round","reef","colony","type","bed","seed","marks","springs","level","depth","islands","relief","strand","current","wind","waveHeight","tide","hour","direct","sunTurn","sunLift","amber","angle","weather","cloud","clarity"].every(Ie=>I[Ie]===j[Ie]))return;const B=JSON.stringify([j.bed,j.seed,j.depth,j.islands,j.relief,j.landform,j.strand,j.bankRelief,j.type]);(j.type!==I.type||j.seed!==I.seed)&&xa(),(B!==_e||j.level!==I.level||j.marks!==I.marks)&&(Xa++,Za=null,n.dataset.population="pending",Ne=!0,_e=B),!Ne&&(j.springs!==I.springs||j.density!==I.density||j.rockiness!==I.rockiness||j.growth!==I.growth||j.turf!==I.turf||j.roots!==I.roots||j.reeds!==I.reeds||j.lilies!==I.lilies||j.bloom!==I.bloom||j.garden!==I.garden||j.houses!==I.houses||j.paths!==I.paths||j.treeKind!==I.treeKind||j.treeSize!==I.treeSize||j.round!==I.round||j.reef!==I.reef||j.colony!==I.colony)&&Hr(),q.biome.value=j.bed,q.greenBed.value=j.bed===3?(j.reeds??67)/100:0,q.airForce.value=(j.sway??70)/70*Math.min(1.7,j.wind/10),q.seed.value=yp(j.seed);const K=Si((j.hour-6)*oo/12),ce=ct.smoothstep(K,-.19,.25),ke=j.cloud/100;document.querySelector("main").style.setProperty("--dusk",String((1-ce)*.64+ke*.19));const Fe=j.hour>=12,Xe=(1-ct.smoothstep(Math.abs(K),0,.41))*(1-ke);q.golden.value=Xe;const at=Rm(j,ce,Xe);if(q.beam.value=at.beam,q.amber.value=at.amber,q.sea.value=j.level,q.cloud.value=ke,q.day.value=ce,q.river.value=+(j.type===4),q.lake.value=+(j.type===3),q.speed.value=j.current??1.25,q.breeze.value.set(v0(j.angle*oo/180),Si(j.angle*oo/180)),q.riverHeight.value=[0,.033,.075,.15,.235][j.tide]*Math.min(1.18,Math.sqrt(q.speed.value/1.25)),q.sun.value.set(v0(j.hour*oo/12)*.6-.32,la(.13,K),-.6+.38*Si(j.hour*.37)).normalize(),q.sun.value.lerp(new ne(Fe?-.5:.69,.23,Fe?-.82:-.65),Xe).normalize(),at.angle&&q.sun.value.applyAxisAngle(new ne(0,1,0),at.angle),Tm(q.sun.value,j.sunLift,j.hour),ie.position.copy(q.sun.value).multiplyScalar(74),ie.intensity=at.sun,pe.intensity=at.sky,pe.color.set(ce<.2?9287162:15004671),q.light.value.set(16756830).lerp(new Qe(16775661),ct.smoothstep(K,0,.62)).lerp(new Qe(10075644),1-ce),q.light.value.lerp(new Qe(Fe?16753234:16764625),Xe),ie.color.copy(q.light.value),q.sky.value.set(5022687).lerp(new Qe(16228980),1-ct.smoothstep(K,0,.43)).lerp(new Qe(8755112),ke).lerp(new Qe(2571107),1-ce),q.sky.value.lerp(new Qe(Fe?15764837:12759507),Xe*.8),q.water.value.set([33945,1280373,409184,741994,4610870][j.type]),q.absorb.value.fromArray([[.32,.08,.063],[.27,.095,.12],[.36,.15,.09],[.19,.091,.11],[.15,.12,.19]][j.type]).multiplyScalar(.42+(100-j.clarity)*.042),at.amber&&(q.absorb.value.addScaledVector(new ne(.012,.13,.43),at.amber),q.water.value.lerp(new Qe(2831133),at.amber)),q.refractBed.value=G||j.opticalDepth===!1?0:1,q.beach.value=Number(Uc(j)),q.beach.value&&!q.sedimentMap.value){const Ie=new no(hm(),sl,sl);Ie.wrapS=Ie.wrapT=ko,Ie.magFilter=bt,Ie.minFilter=Et,Ie.generateMipmaps=!0,Ie.needsUpdate=!0,q.sedimentMap.value=Ie,q.seaPatterns.value.dispose(),q.seaPatterns.value=$c(P.image.data,!0)}q.spume.value=(j.spume??60)/60;const zt=gm(j);q.amp.value=zt.amp,q.roughSea.value=zt.open,Object.assign(p.params,zt.params),(j===I||j.type!==I.type||j.wind!==I.wind||j.depth!==I.depth||j.level!==I.level||j.waveHeight!==I.waveHeight||j.angle!==I.angle||j.tide!==I.tide)&&(p.dirty=!0),fe=!0,r.shadowMap.needsUpdate=!0,c.fog=j.weather===4?new id(10925755,.004):null}const ye={preview(N){try{localStorage.setItem("isola.render",String(N))}catch{}Yt.set(N,performance.now()),Ba(),Oa=Yt.tier,hs()},reveal(N){Q=!0,ye.view=N;const I=N===5?0:N;G=I,I&&ot&&(ot=!1,i.zoomToCursor=!0),te.material=[re,re,ue,W,re][I],Me.visible=I<2||I===4,Ee.root.visible=Me.visible,q.refractBed.value=G||j.opticalDepth===!1?0:1,q.inspect.value=I,X.visible=!0,J.root.visible=!I,Y.visible=H.visible=!I,fe=!0},sync:rc,reset:Er,hand:Wa,autoFocus:xa,guide:!1,pose(){return{eye:l.position.toArray(),target:i.target.toArray(),anchor:u.toArray().map(N=>ct.clamp(N,0,1)),pin:le.subject()}},postcard(){return ye.view?Promise.resolve(null):new Promise(N=>{const I=K=>{clearTimeout(B),va===I&&(va=null),N(K)},B=setTimeout(()=>I(null),3e3);va?.(null),va=I})},lensInfo(){return S1(l.aspect,i.getDistance(),j,q.eye.value.y,l.position.y-j.level)},compose(N){if(!N)return;const I=N.site,B=I?aa(I[0],I[2]):0,K=ce=>[ce[0],ce[1]+B,ce[2]];xa(),ot=!1,d=0,i.zoomToCursor=!0,l.position.fromArray(K(N.eye)),i.target.fromArray(K(N.target)),u.fromArray(N.anchor),N.pin&&(le.restore(K(N.pin)),n.dataset.focus="spot"),i.update(),Tr(),fe=!0},sideLight(){const N=l.position.clone().sub(i.target),I=Math.atan2(q.sun.value.x,q.sun.value.z)-1.11,B=N.length()*Math.cos(.58);l.position.set(B*Math.sin(I),N.length()*Math.sin(.58),B*Math.cos(I)).add(i.target),i.update(),fe=!0},state:j,tool:0,chooseTool(N){tt?.active&&tt.end(null,!0),N!==9&&tt?.clear(),N!==8&&Be?.clear(),N===8&&ot&&(ot=!1,i.zoomToCursor=!0),ut?.active&&ut.end(null,!0),ut?.hide(),qe.material.color.set(16777215),ye.tool=Math.max(0,N),ye.hand.selected=N===-1,n.dataset.tool=String(N)},location:me.location,focus(){xa(),ot=!0;const[N,I]=me.location(),B=new ne(N,Ga(N,I)+.8,I);l.position.add(B.clone().sub(i.target)),i.target.copy(B),d=lo/4,u.set(.5,.5),i.zoomToCursor=!1,l.updateProjectionMatrix(),i.update(),fe=!0},fishPlacement:!1,seeFish(){const N=ks.center();if(!N)return!1;xa(),ot=!1,i.zoomToCursor=!0;const I=l.position.clone().sub(i.target),B=Math.atan2(I.x,I.z),K=I.length();return i.target.set(N[0],j.level,N[1]),l.position.set(Math.sin(B)*K*.55,K*Math.sqrt(1-.55*.55),Math.cos(B)*K*.55).add(i.target),d=lo/8.2,u.set(.5,.5),i.update(),fe=!0,!0},place:null,waterSpot:Yr,photo(){zo=!0,uc(performance.now())}},Kt=new R0,ws=N=>Zt.getY(N),aa=kn(ws);Hl=()=>{if(ot)return .55;const{x:N,z:I}=l.position,B=32-Math.max(Math.abs(N),Math.abs(I));return B<-1.2?.55:.55+ct.smoothstep(B,-1.2,0)*Math.max(0,aa(N,I)-j.level+.85)};const ks=O2(r,q,n,aa,(N,I,B)=>rt(N,I,B),bs,()=>Dt);ye.builder=Be=ch({camera:l,canvas:n,village:Ee,height:aa,readY:ws,readStage:N=>jo?.[N*4]??0,read:()=>j,save:t}),ye.roads=tt=Np(c,l,n,qe,aa,()=>j,t,s,(N,I)=>Ga(N,I)-j.level),ut=_h(c,n,qe,[...Ye,...oc],ho.canopy.map,aa,()=>j,Hr,t,(N,I,B)=>j.specimen===10?we(N,I,B)||Ga(N,I)>aa(N,I)-.135:we(N,I));function Gr(N){Kt.setFromCamera({x:N.clientX/innerWidth*2-1,y:1-N.clientY/innerHeight*2},l);const I=dn(Kt.ray,ws);let B=I===null?null:Kt.ray.at(I,new ne);if((ye.tool===9||ye.tool===7&&(j.specimen===9||!j.specimen))&&(!B||B.y<(ye.tool===9?Ga(B.x,B.z):j.level))){zs.constant=-j.level;const K=jo&&ye.tool===9?dn(Kt.ray,jr):null,ce=K===null?Kt.ray.intersectPlane(zs,new ne):Kt.ray.at(K,new ne);ce&&Math.max(Math.abs(ce.x),Math.abs(ce.z))<=32&&(ce.y+=.018,B=ce)}return qe.visible=!!B&&!!ye.tool,B&&(qe.position.copy(B),qe.scale.setScalar(j.brush)),B}function ic(N){if(!N||Sn&&Sn.distanceTo(N)<j.brush*.23)return;Sn=N;const I=[N.x,N.z,j.brush,[0,1.2,-1.2,-3,0,0,0][Ve]*j.power/48,Ve,j.power/100,j.soft/100,j.alt,j.ink,j.level];if(ta.push(I),_r(I),Ve===6){$r();return}Ro&&Ir(null),No++,clearTimeout(vs),Mo.needsUpdate=!0,Ro=null;for(const B of[q.modes.value,q.flow.value])B.image.data.fill(0),B.needsUpdate=!0}const zs=new Fi(new ne(0,1,0),0),lc=new ne;function Yr(N){if(ye.springPlacement){const Fe=Gr(N);return Fe&&Fe.y>j.level?[Fe.x,Fe.z]:null}Kt.setFromCamera({x:N.clientX*2/innerWidth-1,y:1-N.clientY*2/innerHeight},l),zs.constant=-j.level;const I=jo&&!ye.fishPlacement,B=I?dn(Kt.ray,jr):null,K=I?B===null?null:Kt.ray.at(B,lc):Kt.ray.intersectPlane(zs,lc);if(!K||Math.max(Math.abs(K.x),Math.abs(K.z))>=32)return null;const ce=dn(Kt.ray,ws);if(ce!==null&&ce<Kt.ray.origin.distanceTo(K)-.002)return null;if(ye.fishPlacement)return ks.clear(K.x,K.z,j)?[K.x,K.z]:null;const ke=j.mooring[2];return me.clear(K.x,K.z,ke)?[K.x,K.z,ke]:null}function cc(){const N=document.querySelector(".placement-tip");N&&(N.hidden=!0)}n.addEventListener("pointerleave",cc),n.addEventListener("pointerdown",N=>{if(Wa.active)return;if(ye.place&&N.button===0){N.stopImmediatePropagation(),ye.place(Yr(N));return}if(!ye.tool||N.button!==0)return;if(ut.active||Be.active||tt.active||Te){N.stopImmediatePropagation();return}if(Ne&&(Ne=!1,Vr()),ye.tool===8){N.stopImmediatePropagation(),Be.start(N);return}let I=Gr(N);if(I){if(ye.tool===9){N.stopImmediatePropagation(),tt.start(N,I);return}if(ye.tool===7){N.stopImmediatePropagation(),ut.start(N,I);return}N.stopImmediatePropagation(),n.setPointerCapture(N.pointerId),Te=!0,Ve=ye.tool,n.dataset.edit="soil",_o()&&(Xa++,Za=null),ic(I)}},!0),n.addEventListener("pointermove",N=>{if(ye.place&&!Wa.active&&N.pointerType!=="touch"){const B=document.querySelector(".placement-tip");B&&(B.hidden=!1,B.style.transform="translate("+(N.clientX-10)+"px,"+(N.clientY-10)+"px)",B.dataset.valid=Yr(N)?"yes":"no")}if(Wa.active||!ye.tool||ye.place){ut.hide(),qe.visible=!1;return}if(ye.tool===8){(!N.buttons||Be.active)&&Be.move(N);return}const I=Gr(N);if(ye.tool===9){tt.move(N,I);return}if(ye.tool===7){ut.move(N,I);return}Te&&ic(I)});function Xr(N){if(tt.active){tt.end(N,N.type!=="pointerup");return}if(Be.active){Be.end(N,N.type!=="pointerup");return}if(ut.active){ut.end(N,N.type==="pointercancel");return}if(!Te)return;delete n.dataset.edit,Te=!1,Sn=null;const I=j.marks.concat(ta);ta=[],Ha=I,t({marks:I}),Ne&&Ha===j.marks&&_e===ms&&(Ne=!1,Vr())}n.addEventListener("pointerup",Xr),n.addEventListener("pointercancel",Xr),n.addEventListener("pointerleave",()=>{ut.hide(),Be.active||Be.hide(),tt.active||tt.hide()}),n.addEventListener("lostpointercapture",Xr),window.addEventListener("keydown",N=>{N.target.closest?.("dialog")||(ye.tool===9&&(N.key==="Escape"&&(tt.active?tt.end(null,!0):tt.clear()),!tt.active&&tt.id&&["Backspace","Delete"].includes(N.key)&&!N.target.matches?.("input,textarea,[contenteditable=true]")&&(N.preventDefault(),tt.remove())),N.key==="Escape"&&ut.active&&ut.end(null,!0),ye.tool===8&&N.key==="Escape"&&(Be.active?Be.end(null,!0):Be.clear()),ye.tool===8&&!Be.active&&(N.key==="Delete"||N.key==="Backspace")&&!N.target.matches?.("input,textarea,[contenteditable=true]")&&Be.id&&(N.preventDefault(),Be.remove()))});let fc=-1/0,Ms=performance.now();const dc=Ed((N,I)=>Ad(n,document.querySelector("#meter"),Yt.limit,N,I));function uc(N){if(document.hidden||!Yt.due(N,zo,document.hasFocus()))return;const I=zo?0:Yt.tier;if(I!==Oa&&(Ba(),Oa=I,hs()),!zo&&!Yt.mode&&!Yt.limit&&n.dataset.ready){ps=!0;const B=Rr.begin(N,Oa);B!==void 0&&(Yt.sample(B,N),n.dataset.gpuMs=B.toFixed(2))}else ps&&Ba();try{Cf(N)}finally{ps&&Rr.end()}}function Cf(N){let I=Math.max(0,ia(.08,(N-Ms)*.001));if(Ms=N,Ne&&(Ne=!1,Vr()),!nc)return;if(q.time.value=N*.001,j.type===4&&Ro){us+=Math.max(0,I)*q.speed.value,q.flowPhase.value=us;const Se=Ro.advance(us);q.waveMix.value.fromArray(Se.weights),Se.changed&&(q.modes.value.image.data=Se.data,q.modes.value.needsUpdate=!0)}if(p.dirty||j.tide&&j.type!==4){p.update(I),r.setRenderTarget(null);for(let Se=0;Se<4;Se++)Se<3&&(q["d"+Se].value=p.displacement[Se]),q["s"+Se].value=p.slope[Se]}Z.visible=!G&&j.weather===5&&q.flakes.value>0;const B=!G&&q.rain.value>0;Z.visible&&(q.driftSpeed.value=.57*j.wind,q.drift.value.addScaledVector(q.breeze.value,q.driftSpeed.value*Math.max(0,I)),q.drift.value.set(q.drift.value.x%64,q.drift.value.y%64)),m(Math.max(0,I)),ot&&!j.boatMode&&Er(),q.eye.value.copy(l.position).sub(i.target).normalize(),ye.tool===8&&Be.draw(fe,!Wa.active&&!G);const K=Ae(Ye,Ya,q.season.value,Ge,!G);U(O,!G&&(K||Z.visible||B||q.snow.value>0)),O=!1;const ce=r.shadowMap.needsUpdate;r.shadowMap.needsUpdate=!1;const ke=!G&&(j.type===4||q.amp.value<.7),Fe=ke&&!q.reflectedDepth.value;q.reflectedDepth.value=ke?y.depthTexture:null,q.reflectedLand.value=G===4?j.type===4?oe():q.d1.value:ke?y.texture:null,G||se(Math.max(0,I),No*10+j.tide);const Xe=me.update(Math.max(0,I),j,G,Ro,No+Ge,_o()||qn);if(bs.draw(r,j,!G),q.hydroField.value=j.type===4?q.flow.value:q.travel.value,ee.draw(r,B,Math.max(0,I),j,bs.waves),r.shadowMap.needsUpdate=ce,ks.advance(Math.max(0,I),j,Ge,_o()),ot){const[Se,Ue]=me.location(),Oe=new ne(Se,Ga(Se,Ue)+.8,Ue).sub(i.target);Oe.lengthSq()>1e-8&&(l.position.add(Oe),i.target.add(Oe),i.update(),fe=!0)}if(fe){const{x:Se,z:Ue}=l.position,Oe=Nu(l.position,Math.max(aa(Se,Ue),Ga(Se,Ue)));l.near!==Oe&&(l.near=Oe,l.updateProjectionMatrix(),Ac(q.lensRange.value,l))}const at=ys&&Me.visible&&q.airForce.value;ec.select(l,Ge,fe,Me.visible),fe&&(Or.select(l,Me.visible&&!_o()),tc.select(l,Me.visible&&!_o()),Mf.select(l,Ge,Me.visible));const zt=ce||zo||Q||at&&N-fc>=ba.shadowMs;zt&&(fc=N),Q=!1,$(c,Ya,ys&&Me.visible&&!G,zt,ec.casters);const Ie=q.streetY.value,Vt=B&&q.showTrack.value>1.5&&Ie>-90&&l.position.y>Ie+.035;if(q.streetWet.value=Vt?q.rain.value:0,!Vt&&S&&(S.dispose(),S=null,q.streetMirror.value=null),Vt&&(!S||fe||zo)){const Se=Math.ceil(q.res.value.x*.59),Ue=Math.ceil(q.res.value.y*.59);S?S.setSize(Se,Ue):S=new $e(Se,Ue,{generateMipmaps:!0,minFilter:Et}),x.copy(l),x.layers.set(3),x.position.y=2*Ie-l.position.y,z.copy(i.target),z.y=2*Ie-z.y,x.lookAt(z),x.updateMatrixWorld(),q.streetProject.value.multiplyMatrices(x.projectionMatrix,x.matrixWorldInverse);const Oe=r.getRenderTarget();r.setRenderTarget(S),q.pavingPass.value=1;try{r.render(c,x)}finally{q.pavingPass.value=0,r.setRenderTarget(Oe)}q.streetMirror.value=S.texture}if(fe){l.layers.set(0),r.setRenderTarget(g),Wr.value=!G&&ys&&Me.visible;try{r.render(c,l)}finally{Wr.value=!1}Ee.countVisible(),q.opaque.value=M(r,l,G?0:q.occlude.value,q.showTrack.value>1.5),!G&&Ee.root.visible&&L.draw(r,l,q.occlude.value,q.rain.value,q.day.value,q.litRooms.value);const Se=!G&&q.showTrack.value>1.5&&q.day.value<.57;q.halation.value=Se?(1-q.day.value/.57)*(.58+.42*q.rain.value):0,q.nightFilm.value=v(r,l,Se?q.opaque.value:null,g.width,g.height),q.clipToGround.value.multiplyMatrices(l.matrixWorld,l.projectionMatrixInverse),ze(l,q),r.setRenderTarget(null),l.layers.set(1)}if(ke&&(fe||Fe||zo||at&&N-ac>Math.max(31,83-40*at,1.9*ba.shadowMs))){ac=N,x.copy(l),x.layers.set(0),x.layers.enable(2),x.position.y=2*j.level-l.position.y,z.copy(i.target),z.y=2*j.level-i.target.y,x.lookAt(z),k[0].constant=-j.level;const Se=r.clippingPlanes;r.clippingPlanes=k,r.setRenderTarget(y),H.visible=!1;for(const Ue of Me.children)Ue.count=Ue.userData.mirrorCount;try{r.render(c,x)}finally{for(const Ue of Me.children)Ue.count=Ue.userData.fullCount;H.visible=!0,r.clippingPlanes=Se}r.setRenderTarget(null)}q.flux.value=f2(j,q.beam.value,q.day.value,q.amp.value,G,B),q.flux.value>0&&(q.rainMap.value=be(r)),ks.draw(l,G),fe=!1;const mo=j.boatMode?G?"hidden":Xe.active?"visible":"stranded":"off";n.dataset.boat!==mo&&(n.dataset.boat=mo),n.dataset.navigation!==Xe.status&&(n.dataset.navigation=Xe.status);const Ut=Xe.message||(Xe.status==="reverse"?"Uscita di poppa":Xe.status==="braking"?"Cambio di rotta":""),na=document.querySelector("#boat-note");na&&na.textContent!==Ut&&(na.textContent=Ut);const go=(zo||!!va)&&!Te&&!tt.active&&!ut.active&&!Be.active&&!Ne&&n.dataset.population==="ready"&&n.dataset.flow!=="pending"&&n.dataset.coast!=="pending";if(go&&(qe.visible=!1,Be.hide(),ut.hide(),tt.hide()),me.route(ye.view===5&&j.boatMode===2&&Xe.active&&!go&&!_o()&&!qn),le(c,l,i.target,j,ot,G,u,ye.guide&&go!==!0),Or.settled(),go&&va){const Se=va;try{const Ue=document.createElement("canvas"),Oe=Ue.width=336,Pe=Ue.height=218,Ce=Ue.getContext("2d"),he=getComputedStyle(document.querySelector("main")),Wt=Ce.createRadialGradient(Oe*.42,Pe*.32,0,Oe*.42,Pe*.32,Oe*.75);Wt.addColorStop(0,he.getPropertyValue("--a").trim()),Wt.addColorStop(1,he.getPropertyValue("--b").trim()),Ce.fillStyle=Wt,Ce.fillRect(0,0,Oe,Pe);const Qt=Math.max(Oe/n.width,Pe/n.height);Ce.drawImage(n,(Oe-n.width*Qt)/2,(Pe-n.height*Qt)/2,n.width*Qt,n.height*Qt),Se(Ue.toDataURL("image/webp",.82))}catch{Se(null)}}if(go&&zo){zo=!1;const Se=document.createElement("a");Se.download="Isola-acqua.png",Se.href=n.toDataURL(),Se.click()}!n.dataset.ready&&!Ne&&n.dataset.population==="ready"&&n.dataset.flow!=="pending"&&n.dataset.coast!=="pending"?(n.dataset.ready="true",window.dispatchEvent(new Event("isola-ready"))):n.dataset.ready&&dc.drawn(N)}rc(j);function pc(){if(document.hidden||Nr){Ba(),r.setAnimationLoop(null);return}Ms=performance.now(),dc.reset(),Yt.wake(Ms),Q=!0,r.setAnimationLoop(uc)}return document.addEventListener("visibilitychange",pc),pc(),ye}const Dg={type:0,bed:0,islands:2,hour:18,weather:2,cloud:67,tide:2,wind:6,angle:35,clarity:84,boatMode:1},Ci={defaults:Dg,key:"isola.prova.caraibi.09",eye:[12.19616,14.32618,-47.22386],target:[-.97103,0,-7.14062],anchor:[744/1376,1-480/997]};function nn(e,t,a,s=0,o=1,n=35){return{...Pr,id:e,width:t,points:a,paving:s,bridge:o,rise:n}}const Js=(e,t,a,s,o=.34,n=1)=>[e,t,a,0,4,n,o,s],qg=(e,t,a,s=.42)=>[e,t,a,0,6,s,.72,0,2],Fg=(e,t)=>t.map(([a,s,o,n=85,r=1.5],c)=>as({specimen:a,seed:e,plot:r,plantSize:n,clearing:r},{x:s,z:o},c));function Lg(){const t=[nn(1,3.55,[[-24,0],[24,0]]),nn(2,3,[[0,-26],[0,20]],0,1,18),nn(3,2.1,[[-15,-12],[-15,0]]),nn(4,2.35,[[15,0],[15,16]]),nn(5,2.65,[[-24,-12],[10,-12],[17,-13],[24,-12]]),nn(6,1.9,[[-20,14],[0,14]])];for(const o of t)o.paving=4;const a=wu(t,5129,[[1,-1,3.8,5.5,6.5,2,1,0],[1,-1,13.2,4,5,3,2,1],[1,-1,19.1,4,6.5,2,1,3],[1,-1,29.38,5.5,6,2,1,0],[1,-1,36.8,5.5,5.5,2,2,1],[1,-1,44.65,6.5,6,2,1,2],[1,1,3.5,5.5,6.5,3,2,1],[1,1,10.8,5.5,5,2,1,0],[1,1,18.3,5.5,6,2,2,4],[1,1,28.75,4.5,6,1,1,1],[1,1,34.9,4,6.5,2,1,0],[1,1,44.3,5.5,7,3,2,1],[2,1,45.2,5,5,2,1,1],[2,-1,40.2,4,4,1,1,0],[4,1,15.7,4.5,4,2,2,0],[4,-1,15.7,5,6,2,1,2],[6,1,.9,6,6,2,1,0],[6,1,8.15,4.5,5,3,2,0]]),s=[];for(const o of[-24,-16,-8,0,8,16,24]){for(const n of[-8,1,10,19])s.push(Js(o,n,9.3,1.02,.27)),s.push(qg(o,n,10.4,.33));s.push(Js(o,-29,7.8,.72,.44))}return s.push(Js(0,-14.75,2.78,.9,.42),Js(0,-24.95,2.68,.74,.4)),{seed:5129,paths:t,houses:a,marks:s,type:3,bed:3,depth:3,landform:3,islands:0,bankRelief:0,reef:0,wind:2,tide:0,treeKind:3,season:1,hour:15.15,direct:74,cloud:7,sunTurn:-62,tilt:20,shade:71,amber:19,contact:96,boatMode:0,turf:31,growth:14,density:19,treeSize:62,rockiness:8,reeds:7,lilies:0,fish:2,school:[7,-19],fishCount:9,garden:Fg(5129,[[4,-19,10.7,64],[4,21.7,20.3,91],[4,-23.2,-26,87],[3,-12,-26,78],[4,5.5,-25.5,77],[3,15,-26,73],[4,24,-25,94],[3,10,19,63],[4,-4.3,24,73],[8,11,11,85,1.2],[8,18.5,-14,91,1.1],[10,-25.95,13.4,116,3.35],[10,5.3,21,99,3.15],[10,-13.2,10.95,85,1.65],[10,-5.7,11.06,78,1.24],[10,27.2,-7,121,2.38],[10,-27,5,111,2.45],[10,26.8,4.4,94,2.51],[10,16.6,22,107,2.66],[10,-26.5,-8.19,91,2.15],[11,-3.47,-28.05,96],[11,-17.5,-27.7,99],[11,10.72,-27.58,99],[11,-7.46,-26.71,80],[11,-15.58,-14.32,92],[11,-.05,24.95,96],[11,-24.76,-14.45,45],[11,23.66,-14.36,88],[11,-20.3,-26.1,70],[11,-11.6,24,52],[11,25.64,-28.38,91],[11,-27.56,.48,92],[11,3.01,-28.23,74],[11,19.28,-26.7,73],[11,-7.91,-14.97,52],[11,5.6,-14.39,86],[11,9,24.74,63],[11,29.55,-1.7,62]])}}const Vl=6*1024*1024,Ag=e=>{throw new Error("Dati non validi per "+e+".")},dt=(e,t)=>{e||Ag(t)},cs=e=>e&&typeof e=="object"&&!Array.isArray(e),Re=(e,t,a,s,o=!1)=>(dt(Number.isFinite(e)&&e>=t&&e<=a&&(!o||Number.isInteger(e)),s),e),Ea=(e,t,a,s,o)=>(dt(Array.isArray(e)&&e.length===t,o),e.map(n=>Re(n,a,s,o))),sn=(e,t,a)=>{if(dt(Array.isArray(e),a),e.length>t)throw new Error("Il file supera il limite di "+t+" elementi per "+a+".");return e},Eg={type:[0,4,!0],bed:[0,5,!0],tide:[0,4,!0],season:[0,4,!0],weather:[0,5,!0],shutter:[0,2,!0],edges:[0,2,!0],theme:[-1,9,!0],cut:[0,1,!0],boardSeed:[0,99999,!0],landform:[0,4,!0],islands:[0,2,!0],treeKind:[0,5,!0],specimen:[0,11,!0],fish:[0,2,!0],reef:[0,4,!0],boatMode:[0,2,!0],livery:[0,2,!0],ink:[0,4,!0],seed:[0,2147483647,!0],fishCount:[1,32,!0],fishSize:[65,135],depth:[3,18],level:[-3,3],wind:[0,24],angle:[0,360],waveHeight:[25,170],current:[.2,3],hour:[0,23.999],sunTurn:[-180,180],sunLift:[-25,40],swing:[-8.5,8.5],iris:[0,22],focus:[-85,85],slice:[.5,6],relief:[0,12],treeSize:[45,155],plantSize:[40,165],spacing:[1.25,8],plot:[.45,3.8],clearing:[.6,7],brush:[.5,12],power:[1,100],alt:[-18,12],knots:[1,9],voyage:[0,1,!0],litRooms:[0,140]};function x0(e,t=!1){dt(cs(e),"casa");const a=It(e);Object.hasOwn(e,"corner")&&dt(a.corner!==void 0&&e.corner===a.corner,"casa · angolo"),Object.hasOwn(e,"shop")&&dt(e.shop===(a.shop??0),"casa · negozio");for(const s of Object.keys(a)){if(t&&["x","z","id"].includes(s)){delete a[s];continue}dt(e[s]===a[s],"casa · "+s)}return t||(Re(a.id,1,1e10,"casa",!0),Re(a.x,-32,32,"casa"),Re(a.z,-32,32,"casa")),a}function b0(e){return dt(cs(e),"percorso"),{width:Re(e.width,.85,3.55,"larghezza"),paving:Re(e.paving,0,4,"pavimento",!0),bridge:Re(e.bridge,0,2,"ponte",!0),rail:Re(e.rail,0,1,"parapetto",!0),rise:Re(e.rise,0,100,"arco")}}function Tg(e){const t=e?.length;dt(Array.isArray(e)&&t>=4&&t<=10,"terreno");const[a,s,o,n,r=1,c=.48,l=.72,i=0,u=0,d=0]=e;return[Re(a,-32.001,32.001,"terreno"),Re(s,-32.001,32.001,"terreno"),Re(o,.05,12,"pennello"),Re(n,-7,4,"quota"),Re(r,1,6,"strumento",!0),Re(c,0,1,"forza"),Re(l,0,1,"sfumatura"),Re(i,-18,12,"piano"),Re(u,0,4,"materiale",!0),Re(d,-3,3,"livello")].slice(0,t)}function Rg(e){return dt(Array.isArray(e)&&e.length===6,"pianta"),[Re(e[0],0,11,"specie",!0),Re(e[1],-32.001,32.001,"posa"),Re(e[2],-32.001,32.001,"posa"),Re(e[3],.4,1.65,"taglia"),e[0]===10?Re(e[4],.45,3.8,"corte"):Re(e[4],.01,7,"raggio"),Re(e[5],0,4294967295,"seme",!0)]}function y0(e){return dt(new Set(e.map(t=>t.id)).size===e.length,"identificativi"),e}function fs(e){if(e==null)return null;dt(cs(e),"inquadratura");const t=Ea(e.eye,3,-380,380,"camera"),a=Ea(e.target,3,-96,96,"mira"),s=Math.hypot(...t.map((o,n)=>o-a[n]));return dt(s>=Yo-.02&&s<=lo/.65+.02&&t[1]>=a[1]-.01,"distanza della camera"),{eye:t,target:a,anchor:Ea(e.anchor,2,0,1,"punto di mira"),pin:e.pin==null?null:Ea(e.pin,3,-96,96,"fuoco")}}function Ul(e,t,a){return t&&t.bankRelief==null&&(e={...e,bankRelief:0}),a&&t?.macro==null&&Math.hypot(...a.eye.map((s,o)=>s-a.target[o]))<pt?{...e,macro:0}:e}function qr(e){dt(cs(e)&&Object.hasOwn(e,"type")&&Object.hasOwn(e,"seed"),"paesaggio");const t={...ar};for(const s of Object.keys(ar)){if(!Object.hasOwn(e,s)||typeof ar[s]!="number")continue;const[o,n,r]=Eg[s]||[0,100];t[s]=Re(e[s],o,n,s,r)}for(const s of["opticalDepth","autoSwing"])Object.hasOwn(e,s)&&(dt(typeof e[s]=="boolean",s),t[s]=e[s]);if(e.template&&(t.template=x0(e.template,!0)),e.wayStyle&&(t.wayStyle=b0(e.wayStyle)),e.school!=null&&(t.school=Ea(e.school,2,-32,32,"banco di pesci")),t.springs=sn(e.springs??[],Ti,"sorgenti").map(s=>(dt(Array.isArray(s)&&s.length===3,"sorgente"),[Re(s[0],-32,32,"sorgente"),Re(s[1],-32,32,"sorgente"),Re(s[2],10,5e3,"portata",!0)])),e.mooring!=null){const[s,o,n]=Ea(e.mooring,3,-1e3,1e3,"ormeggio");dt(Math.max(Math.abs(s),Math.abs(o))<=32,"ormeggio"),t.mooring=[s,o,n]}t.marks=sn(e.marks??[],24e3,"terreno").map(Tg),t.garden=sn(e.garden??[],3500,"giardino").map(Rg),t.houses=y0(sn(e.houses??[],64,"edifici").map(s=>x0(s)));let a=0;return t.paths=y0(sn(e.paths??[],96,"percorsi").map(s=>{const o=b0(s),n=sn(s.points,2048,"punti").map(c=>Ea(c,2,-32.001,32.001,"punto"));dt(n.length>=2,"sentiero");let r=0;for(let c=1;c<n.length;c++)r+=To(n[c-1],n[c]);return dt(r>.1,"sentiero"),a+=r,{id:Re(s.id,1,1e10,"percorso",!0),...o,points:n}})),dt(a<=1800,"lunghezza totale dei sentieri"),t}function zn(e){return Array.from(String(e||"").replace(/[\u0000-\u001f\u007f]+/g," ").replace(/\s+/gu," ").trim()).slice(0,50).join("")||"Senza nome"}function _g(e,t,a){return JSON.stringify({format:"isola",version:1,name:zn(e),state:t,pose:a})}function lf(e){if(typeof e!="string"||e.length>Vl)throw new Error("Il file supera i 6 MiB.");let t;try{t=JSON.parse(e)}catch{throw new Error("Il file non è un JSON leggibile.")}if(!cs(t)||t.format!=="isola"||t.version!==1||typeof t.name!="string")throw new Error("Scegli un file .isola.json della versione 1.");const a=fs(t.pose);return{name:zn(t.name),state:Ul(qr(t.state),t.state,a),pose:a}}const cf=32,Ng=[[-4,7.5,10.9,8.6,.76,.68],[2,6,8,7,.78,.54],[1,-3.2,9.6,4.4,.67,.82],[-4.6,-6.8,8.1,3.1,.77,.87],[1.1,-7,7.4,3.9,.72,.79],[4.1,-3,5.5,4.3,.92,.59],[-7.3,-.9,5.1,5.6,.78,.79],[-3,3.1,5.3,7.2,.53,.9],[5.4,2.3,5.4,5.3,.66,.84]],jg=[[-11.5,8,2.5,8.3],[-9.9,8.4,2,7.6],[-8.8,8,1.8,7.2],[-7.7,7.4,2,6.65],[-6,7.8,4.4,4.6,.76],[-4,7.4,4.3,4.3,.83],[-3.6,5.4,3.2,5.6],[-3.6,4.2,2.3,6.12],[-3.2,3.3,2.1,6.05,.9],[-3.2,2.4,2,5.94,.94]],Ig=[[9.6,6,2.1,7.3],[8.6,5.4,1.9,6.8],[7.6,4.8,1.7,6.37],[6.8,4,1.7,6.1],[6.5,3,1.4,5.49],[6,2.2,1.56,5.28],[5.4,1.5,1.63,4.72],[4.4,1.2,1.77,4.28],[3.4,1,1.38,4.08],[2.4,.4,1.8,3.7],[1.7,-.1,1.72,3.45],[.9,-.6,1.6,3.12]],$g=[[-3.3,-.25,2.02,3.2,.22],[-2.5,-.8,2.1,3.1,.64],[-1,-1.2,2.3,2.93,.69],[.2,-2.1,2.1,2.56,.64],[.4,-3.1,2.42,2.33],[1.1,-5.3,4,.31,.75],[-1.6,-6,4.4,.12,.8],[-3.1,-7.3,2.9,.6,.79],[-2.8,-8.7,2.2,1.37],[-2.5,-9.5,2.08,1.57],[-2.3,-10.5,2.12,1.28],[-1.9,-11.6,2.4,.82],[-.9,-12.6,2.44,.44],[.1,-13.1,2.64,-.4]],Wl=[...jg,...Ig,...$g],ff=[...Ng,...Wl].map(([e,t,a,s,o=.7,n=1])=>[e,t,a,0,4,n,o,s]);for(const[e,t,a]of Wl)ff.push([e,t,a+.8,0,6,.47,.86,0,3]);const Vg=Wl.map(([e,t,a],s)=>as({specimen:0,seed:cf,plantSize:100,clearing:a*.47+.22},{x:e,z:t},s)),Fr=(e,t,a=t)=>fs({eye:e,target:t,pin:a,anchor:[.5,.5]}),Ug={id:"forra",name:"La forra",state:qr({type:2,seed:cf,landform:2,bed:3,depth:4.2,relief:12,islands:2,boatMode:0,tide:1,wind:2,season:2,hour:10,cloud:11,direct:64,sunTurn:-48,treeKind:1,treeSize:73,growth:49,rockiness:74,tilt:18,clarity:92,marks:ff,garden:Vg,springs:[[-11.6,8,3200],[9.6,6,1450]]}),pose:Fr([17,32,-40],[-1.2,4,1],[-3.2,4.6,1.4])};Fr([.68,7.26,-10.65],[-3.2,4.62,1.4]);Fr([-.7,10.6,-6.8],[5.3,4.8,1.6]);Fr([-7.8,10.4,-20],[-1.4,1.8,-5.7]);const nt=(e,t,a,s,o=.62,n=.99)=>[e,t,a,0,4,n,o,s],Vn=(e,t,a,s,o=.5)=>[e,t,a,0,6,o,.92,0,s],So=(e,t,a,s,o,n,r,c,l,i=0)=>It({id:e,x:t,z:a,style:s,angle:o,w:n,d:r,floors:c,variant:l,finish:i}),Wo=(e,t,a=1.5,s=1,o=0,n=46,r=1)=>({id:e,points:t,width:a,paving:s,bridge:o,rise:n,rail:r}),er=(e,t)=>t.map(([a,s,o,n=100,r=1.4],c)=>as({specimen:a,seed:e,plot:r,plantSize:n,clearing:r},{x:s,z:o},c));function Pa(e,t,a,s,o,n){return{id:e,name:t,photo:`./luoghi/${e}.jpg`,pose:fs({eye:a,target:s,pin:o,anchor:[.5,.5]}),state:qr(n)}}const df=[Pa("ciliegi","Il ponte dei ciliegi",[9.42,17.34,-52.6],[-5.65,1.58,-7.2],[-4,.5,-12],{type:3,bed:3,landform:3,islands:2,seed:6,depth:3.5,relief:6,theme:3,treeKind:4,growth:69,treeSize:84,wind:2,tide:1,hour:9,sunTurn:-108,direct:82,amber:31,clarity:94,cloud:9,weather:0,tilt:22,boatMode:0,season:1,lilies:63,reeds:71,fish:2,school:[-7,-11],fishCount:19,marks:[nt(-2,9,12,4,.79),nt(9,3,10,3.8,.72),nt(-9,2,9,2.4,.74),nt(.2,-4.5,9,1.15,.46),nt(-7,-11,6,-1.62,.76,1),nt(-17,-10,7.5,.9,.5),nt(6,-8,6,.74,.72),Vn(1,-6,9,2,.56),Vn(-8,-5,6,2),Vn(-16,-11,6,2,.62)],houses:[So(1,-.85,-5.7,1,170,8,6,2,1)],paths:[Wo(1,[[0,-8.6],[0,-10],[-3.4,-12],[-12.4,-12.1],[-19.1,-10.3]],1.75,1,2,57),Wo(2,[[-19.1,-10.3],[-17,-7],[-13,-5],[-13,3],[-8,10]],1.08,0,0,9,0)],garden:er(6,[[4,6.6,-7.7,99],[4,-12.7,-6.5,89],[4,-17.8,-8,115],[4,-8.6,-2.5,76],[3,-5,2,85],[1,1.5,5,129],[1,-10,6,95],[2,9,-2,92],[8,5.6,-9.6,110,1.52],[6,-13.6,-10,73],[7,-9,-6.6,87],[7,-11,-8.9,110],[9,-7.6,-8.9,100,1.18],[9,-9.4,-13.7,104,1.5]])}),Pa("borgo","Borgo sul fiume",[24,35,-92],[1.32,3.85,-4.5],[0,2.3,-9.5],{type:4,bed:4,landform:4,seed:7,depth:4,relief:7,theme:5,tilt:29,density:58,treeKind:0,treeSize:81,wind:3,current:1.75,clarity:69,tide:2,hour:15,boatMode:0,season:3,leafFall:48,fish:1,fishCount:18,growth:55,cloud:6,marks:[nt(-12,-4,9,2,.45),nt(-20,-8,8.5,3.1,.55),nt(-12,5,8,2.4,.57),nt(16,-4,8,1.9,.42),nt(22,4,8,3.2,.65),Vn(-13,-7,7,3,.44)],houses:[So(1,-11.2,-4.2,0,149,6.5,6,2,3,1),So(2,-20.95,-7.8,0,115,6,7,2,6,2),So(3,-11.8,5.5,0,163,7,7,3,5,0),So(4,-22.3,3.6,0,132,7,7.5,2,2,4),So(5,16.3,-3.9,0,210,6,6,2,1,0),So(6,22.4,5.5,0,202,7.5,6,2,6,3)],paths:[Wo(1,[[-18,-9],[-14,-10.6],[-8,-10],[2,-9.5],[10,-9.3],[14.9,-8],[14.9,-6.5]],2.53,1,1,55),Wo(2,[[-10.1,-6.9],[-9,-10]],1.95),Wo(3,[[-14,-10.5],[-15.2,-8.8],[-15.65,-2],[-14.8,1],[-11,2.6]],1.38,0,0,9,0),Wo(4,[[15,-8],[18.5,-8.5],[21,-7],[21.5,2.3]],1.7,0)],garden:er(7,[[3,-16.2,-14,116],[3,-7.4,-3.6,89],[1,-25,6,105],[3,12,1.7,124],[1,20,-7.5,80],[2,17.2,-10.3,88],[2,-20,1,100],[7,10,-10.4],[6,-11,-10.9],[8,16,-7]])}),Pa("vetro","La casa sul lago",[-50,23.2,-61],[-12.6,2.5,-5.3],[-10,2,-7],{type:3,bed:3,landform:2,seed:10,depth:8,relief:10.5,theme:4,treeKind:1,tilt:31,clarity:88,density:50,treeSize:95,growth:93,wind:2,tide:1,hour:17,season:2,boatMode:1,mooring:[-5,-14,2.23],fish:1,fishCount:11,lilies:10,reeds:48,cloud:8,litRooms:90,marks:[nt(-15.5,-1.9,10.1,1.81,.29),nt(-26.4,1,8.5,1.89,.35),nt(-8.8,-3.4,5.5,.55,.72),nt(-16,-12,6,-2.3,.97),nt(-6,-12,10,-3,.96),Vn(-15,-4,4,3,.35)],houses:[So(1,-15,-3,2,181,10,6,2,4,3),So(2,-26.4,1,2,159,6,7,1,8,0)],paths:[Wo(1,[[-15,-6],[-14.8,-8.4],[-14.7,-14],[-9.2,-16]],1.6,2,0,0,0),Wo(2,[[-14.8,-7.4],[-20.8,-7.4],[-25.12,-2.35]],1.2,1,0,15,0)],garden:er(10,[[1,-23,-4,152],[1,-25,-6,79],[1,-9,.45,135],[1,-5.9,-2,120],[2,-22,-1.9,85],[3,-8.7,-6,80],[6,-10,-6],[8,-13.5,-6.7],[7,-18,-8.1]])}),Pa("corallo","Punta Corallo",[13.8,25.8,-75],[-.36,1.15,-11.8],[-1,0,-12],{type:0,bed:0,seed:12,depth:5,relief:3,theme:0,treeSize:123,growth:90,tide:2,wind:4,hour:10,sunTurn:6,sunLift:17,direct:64,contact:86,roots:67,weather:0,cloud:11,clarity:94,tilt:36,density:88,reef:0,spume:85,strand:85,boatMode:1,mooring:[.75,-19,-.25],fish:1,fishCount:28,season:2,marks:[nt(-14,-7,6,1.73,.74),nt(-9,-16,8,-1.23,1,.72),nt(1,-19,7,-2.62,.92,.78),nt(9,-10,6,.93,.9,.63)],paths:[Wo(1,[[-11.8,-10],[-9.8,-12],[-7.4,-13.3],[-3.2,-13.4],[-1.2,-16.2]],1.62,2,0,0,0)],garden:er(12,[[5,-11,-8,135],[5,-15,-10,116],[5,-13,-6,86],[5,11,-11,140],[5,9.3,-10.7,117],[5,14,-14,116],[5,-15.5,-9.6,78]])}),{...Ug,photo:"./luoghi/forra.jpg"},Pa("lume","Scoglio del lume",[35,23,-54],[11,6.6,-10],[13,9,-11],{seed:78,type:2,bed:2,depth:6,islands:2,relief:6,tide:3,wind:11,hour:18.5,direct:63,sunTurn:-35,amber:33,season:2,tilt:26,growth:51,rockiness:78,boatMode:0,marks:[nt(13,-11,6,3.8,.37,1)],houses:[So(1,13,-11,3,155,5.5,5.5,2,1,0)]}),Pa("tokyo","Tokyo · Giardini sul canale",[39,33,-66],[-1.2,3.8,0],[.5,2.1,-.4],Lg()),Pa("neon","Tokyo · Vicoli al neon",[74,68,-76],[0,3.52,-.72],[0,4,.4],zu())],Wg=e=>df.find(t=>t.id===e),tr="isola.lab1",Bl="?acqua",Kn=e=>Bl+"&progetto="+encodeURIComponent(e),Bg=e=>Bl+"&luogo="+encodeURIComponent(e),Og="isola.luoghi";let rn=null;const uf=["photos","worlds"];async function Hg(){rn||(rn=new Promise((e,t)=>{const a=indexedDB.open(Og,1);a.onupgradeneeded=()=>{for(const s of uf)a.result.createObjectStore(s)},a.onerror=()=>t(a.error),a.onblocked=()=>t(new Error("Chiudi l'altra scheda di Isola per aggiornare la raccolta.")),a.onsuccess=()=>{const s=a.result;s.onversionchange=()=>{s.close(),rn=null},s.onclose=()=>{rn=null},e(s)}}));try{return await rn}catch(e){throw rn=null,e}}async function ds(e,t){const a=await Hg();return new Promise((s,o)=>{const n=a.transaction(uf,e?"readwrite":"readonly");let r,c;n.oncomplete=()=>s(r),n.onabort=()=>o(c||n.error||new Error("Scrittura incompleta."));const l=i=>{c=i,n.abort()};try{t(n.objectStore("photos"),n.objectStore("worlds"),i=>{r=i},l)}catch(i){l(i)}})}function Gg(){return ds(!1,(e,t,a)=>{const s=e.getAll();s.onsuccess=()=>a(s.result.sort((o,n)=>n.changed-o.changed))})}function pf(e){return ds(!1,(t,a,s)=>{const o=t.get(e),n=a.get(e);n.onsuccess=()=>s(o.result&&n.result?{...o.result,...n.result}:null)})}function Lr(e,t){const{state:a,pose:s,...o}=e;return ds(!0,(n,r,c,l)=>{const i=t?n.get(o.id):n.getAll();i.onsuccess=()=>{if(((t?i.result:i.result.find(h=>h.id===o.id))?.revision??0)!==t){l(new Error("Un'altra scheda ha cambiato questo luogo. Salva una copia per conservare le tue modifiche."));return}const d={...o,revision:t+1,changed:Date.now()};if(!t){const h=new Set(i.result.map(m=>m.name));let f=2;for(;h.has(d.name);){const m=" · "+f++;d.name=Array.from(o.name).slice(0,50-m.length).join("").trimEnd()+m}}n.put(d,d.id),r.put({state:a,pose:s},d.id),c(d)}})}async function Yg(e){await ds(!0,(t,a,s,o)=>{const n=t.get(e.id);n.onsuccess=()=>{if(e.id==="tavolo"||n.result?.revision!==e.revision){o(new Error("Il luogo è cambiato. Riapri la raccolta prima di rimuoverlo."));return}t.delete(e.id),a.delete(e.id)}})}async function Xg(e,t){const a=await pf(e.id);if(!a||a.revision!==e.revision)throw new Error("Il luogo è cambiato. Riapri la raccolta.");return Lr({...a,name:zn(t)},a.revision)}function wr(){return Array.from(crypto.getRandomValues(new Uint8Array(12)),e=>e.toString(16).padStart(2,"0")).join("")}async function w0(e,t,a,s){return Lr({name:zn(e),id:wr(),state:t,pose:a,photo:s},0)}function pn(e){return e?.name==="QuotaExceededError"?"Spazio locale esaurito. Esporta il progetto in un file.":e?.name==="SecurityError"||e?.name==="InvalidStateError"?"Archivio non disponibile. Esporta il progetto in un file.":e?.message||"Salvataggio locale non riuscito. Esporta il progetto in un file."}const k0="Il mio diorama",Ol=e=>"isola.pending."+e;function ll(e){try{sessionStorage.removeItem(Ol(e))}catch{}}async function Zg(e,t){let a;try{a=sessionStorage.getItem(Ol(e))}catch{}if(!a)return t;const s=JSON.parse(a);if(s.id!==e||!Number.isInteger(s.revision))throw Error("Copia temporanea non leggibile.");const o=zn(s.name),n=fs(s.pose),r=Ul(qr(s.state),s.state,n);if(t&&t.writer===s.writer&&t.stamp>=s.stamp)return ll(e),t;const c=(t?.revision??0)!==s.revision&&t?.writer!==s.writer,l=await Lr({id:c?wr():e,name:c?zn(o+" · recupero"):o,state:r,pose:n,writer:s.writer,stamp:s.stamp,photo:t?.photo||null},c?0:t?.revision??0);return ll(e),c&&history.replaceState(null,"",Kn(l.id)),{...l,state:r,pose:n}}async function Kg(){const e=new URLSearchParams(location.search),t=Wg(e.get("luogo")),a=e.get("progetto"),s=e.get("scatto")==="caraibi";if(a&&!/^[a-f0-9]{24}$/.test(a))throw Error("Indirizzo di progetto non valido.");let o=a?await Zg(a,await pf(a)):null,n=wr(),r=0,c=JSON.stringify(o?.pose);function l(){if(o)try{sessionStorage.setItem(Ol(o.id),JSON.stringify({id:o.id,name:o.name,revision:o.revision,writer:n,stamp:r,state:h,pose:v.view()}))}catch{}}if(a&&!o||e.has("luogo")&&!t||e.has("progetto")&&!a)throw new Error("Questo luogo non è disponibile in questo browser.");const i=s?Ci.key:tr,u=o||t,d=u?u.state:JSON.parse(localStorage.getItem(i)||"null");let h={...ar,...!u&&s?Ci.defaults:null,...d},f=null;if(!u&&!s)try{f=fs(JSON.parse(localStorage.getItem(tr+".camera")||"null"))}catch{}const m=u?u.pose:s?Ci:f;s||(h=Ul(h,d,m));let p=!1,g=null,y=0,S=!1;const v={state:h,opening:m,proof:s,study:t,get isHome(){return!o&&!t&&!s},get id(){return o?.id},get isStudy(){return!!t&&!o},get name(){return o?.name??t?.name??(s?"Prova caraibica":k0)},get picture(){return o?.photo??t?.photo},get modified(){return p||!!g||S},view:()=>m,report:()=>{},change(M){if(h=v.state=M,r++,v.isStudy&&(o={id:wr(),revision:0,photo:t.photo,name:t.name+" · copia"},l(),history.replaceState(null,"",Kn(o.id)),v.report("copy")),!o){try{localStorage.setItem(i,JSON.stringify(M)),S&&(S=!1,v.report("saved"))}catch(x){S=!0,v.report("error",pn(x))}return}p=!0,!o.revision&&!g?v.flush().catch(()=>{}):y||(y=setTimeout(()=>v.flush().catch(()=>{}),130))},flush(){return clearTimeout(y),y=0,g||(!p||!o?Promise.resolve():(g=(async()=>{for(;p;){p=!1;const M={...o,state:h,pose:v.view(),writer:n,stamp:r};try{const x=await Lr(M,o.revision);c=JSON.stringify(M.pose),r===M.stamp&&ll(o.id);const z=o.name!==x.name;o={...o,name:x.name,revision:x.revision,changed:x.changed},z&&v.report("rename"),S&&(S=!1,v.report("saved"))}catch(x){throw p=!0,S=!0,l(),v.report("error",pn(x)),x}}})().finally(()=>{g=null}),g))},async snapshot(M){if(o)r++,o.photo=M||o.photo,p=!0,await v.flush();else if(v.isHome){const x=v.view();x&&localStorage.setItem(tr+".camera",JSON.stringify(x)),M&&await ds(!0,z=>z.put({id:"tavolo",name:k0,photo:M,changed:Date.now()},"tavolo"))}},async list(){return Gg()},async rename(M,x){const z=await Xg(M,x);o?.id===M.id&&(o={...o,...z},v.report("rename"))},remember(){if(o){const M=JSON.stringify(v.view());if(c===M&&!v.modified)return;r++,l(),p=!0,v.flush().catch(()=>{})}else if(v.isHome)try{const M=v.view();M&&localStorage.setItem(tr+".camera",JSON.stringify(M))}catch{}}};return v}const kr=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,Qg=()=>matchMedia("(max-width:620px)").matches,hf="cubic-bezier(.16,.88,.18,1)";function Jg(e){const t=_g(e.name,e.state,e.view());lf(t);const a=new Blob([t],{type:"application/json"});if(a.size>Vl)throw new Error("Il file supera i 6 MiB.");const s=URL.createObjectURL(a),o=document.createElement("a");o.download=e.name.replace(/[^\p{L}\p{N} _.-]/gu,"").trim().slice(0,55)+".isola.json",o.href=s,o.click(),setTimeout(()=>URL.revokeObjectURL(s),4e3)}function Di({card:e}){return e?.photo?R.createElement("img",{src:e.photo,alt:"",draggable:"false"}):R.createElement("span",{className:"blankPhoto"},R.createElement(fd,{size:17}))}function mf(e,t){if(!e||kr())return;const a=document.createElement("img");if(a.className="openingView",a.src=e,a.alt="",document.body.appendChild(a),t){const s=Math.max(t.width/innerWidth,t.height/innerHeight),o=t.left+t.width/2-innerWidth/2,n=t.top+t.height/2-innerHeight/2;return a.animate([{transform:`translate(${o}px,${n}px) scale(${s})`,borderRadius:"70px",opacity:.78},{transform:"none",borderRadius:"0px",opacity:1}],{duration:270,easing:hf,fill:"both"}).finished}}function e3(e){if(!e||kr())return;mf(e);const t=document.querySelector(".openingView"),a=()=>{clearTimeout(s),window.removeEventListener("isola-ready",a),t&&t.animate([{opacity:1},{opacity:0}],{duration:310,easing:"ease-out"}).finished.then(()=>t.remove())},s=setTimeout(a,7500);window.addEventListener("isola-ready",a,{once:!0})}function t3({book:e,access:t,anchor:a,finish:s}){const o=ge.useRef(),n=ge.useRef(),r=ge.useRef(),c=ge.useRef(!1),[l,i]=ge.useState([]),[u,d]=ge.useState(!1),[h,f]=ge.useState(""),[m,p]=ge.useState(null),[g,y]=ge.useState(null),[S,v]=ge.useState(""),M=async()=>i(await e.list()),x=l.find(_=>_.id==="tavolo"),z=l.filter(_=>_.id!=="tavolo"),k=ge.useRef(null),D=ge.useRef(null);function P(){if(c.current||u)return;c.current=!0;const _=()=>{o.current?.close(),s(),a.current?.focus({preventScroll:!0})};if(kr())return _();o.current.animate([{},L()],{duration:172,easing:"cubic-bezier(.4,0,.7,1)",fill:"both"}).finished.then(_,_)}function L(){if(Qg())return{transform:"translateY(52px) scale(.98)",opacity:0};const _=o.current.getBoundingClientRect(),q=a.current.getBoundingClientRect();return{transform:`translate(${q.left-_.left}px,${q.top-_.top}px)`,clipPath:`inset(0px ${Math.max(0,_.width-q.width)}px ${Math.max(0,_.height-q.height)}px 0px round 23px)`,opacity:.31}}ge.useLayoutEffect(()=>{const _=o.current;_.showModal(),kr()||_.animate([L(),{transform:"none",opacity:1,clipPath:"inset(0px round 22px)"}],{duration:302,easing:hf});const q=async()=>{try{const $=await t()?.postcard();k.current=$,$&&y($),await e.snapshot($)}catch($){f(pn($))}try{await M()}catch($){f(pn($))}};return D.current=q(),()=>{_.close()}},[]),ge.useEffect(()=>{m&&m.kind!=="remove"&&r.current?.select()},[m]);function F(){p(null),o.current?.querySelector(".exitShelf")?.focus({preventScroll:!0})}function b(_,q){v(_==="copy"?(e.isHome?"Il mio diorama":e.name)+" · copia":q?.name??""),p({kind:_,card:q}),f("")}async function w(_,q,$){if(!u){d(!0);try{if(await D.current,await e.flush(),e.modified)throw new Error("Salva una copia prima di cambiare luogo.");const U=$?.getBoundingClientRect();c.current=!0,o.current?.close(),await mf(q,U),location.assign(_)}catch(U){d(!1),f(pn(U))}}}async function C(_){if(!u){d(!0),f("");try{await D.current,await _()}catch(q){f(pn(q))}finally{d(!1)}}}async function A(_){_.preventDefault(),await C(async()=>{if(m.kind==="copy"){const q=await w0(S,e.state,e.view(),k.current??e.picture??null);location.assign(Kn(q.id));return}m.kind==="remove"?await Yg(m.card):await e.rename(m.card,S),await M(),F()})}async function T(_){const q=_.target.files?.[0];_.target.value="",q&&await C(async()=>{if(q.size>Vl)throw new Error("Il file supera i 6 MiB.");const $=lf(await q.text());if(await e.flush(),e.modified)throw new Error("Salva una copia prima di cambiare luogo.");const U=await w0($.name,$.state,$.pose,null);location.assign(Kn(U.id))})}const E=m&&m.kind!=="remove";return ld.createPortal(R.createElement("dialog",{ref:o,className:"placesDialog","aria-labelledby":"placesTitle",onCancel:_=>{_.preventDefault(),m?F():P()},onClick:_=>{_.target===o.current&&P()},onKeyDown:_=>_.stopPropagation()},R.createElement("section",null,R.createElement("div",{className:"placesHead"},R.createElement("h2",{id:"placesTitle"},m?m.kind==="remove"?"Elimina copia":m.kind==="copy"?"Salva una copia":"Rinomina":"Luoghi"),R.createElement("button",{type:"button",className:"exitShelf","aria-label":"Chiudi luoghi",onClick:()=>m?F():P(),disabled:u},R.createElement(lu,{size:17}))),m?R.createElement("form",{onSubmit:A,className:"placeForm"},E?R.createElement(R.Fragment,null,R.createElement("label",{htmlFor:"placeName"},"Nome del diorama"),R.createElement("input",{ref:r,value:S,onChange:_=>v(_.target.value),id:"placeName",required:!0,autoComplete:"off",maxLength:"50"}),R.createElement("p",null,"La copia resta in questo browser. Puoi esportarla per portarla con te.")):R.createElement("p",null,"Eliminare «",m.card.name,"» da questo browser? Il file esportato resterà intatto."),R.createElement("div",null,R.createElement("button",{type:"button",onClick:F,disabled:u},"Annulla"),R.createElement("button",{className:E?"on":"danger",type:"submit",disabled:u||!!E&&!S.trim()},E?"Salva":"Elimina"))):R.createElement(R.Fragment,null,R.createElement("div",{className:"placesFlow"},R.createElement("button",{className:"myDesk","aria-current":e.isHome?"page":void 0,onClick:_=>e.isHome?P():w(Bl,x?.photo,_.currentTarget.querySelector("img"))},R.createElement(Di,{card:e.isHome&&g?{photo:g}:x}),R.createElement("span",null,"Il mio diorama"),e.isHome?R.createElement(cd,{size:16}):R.createElement(Zd,{size:16})),R.createElement("div",{className:"placesGrid"},df.map(_=>R.createElement("button",{key:_.id,"aria-current":e.isStudy&&_.id===e.study.id?"page":void 0,onClick:q=>w(Bg(_.id),_.photo,q.currentTarget)},R.createElement(Di,{card:_}),R.createElement("span",null,_.name)))),!!z.length&&R.createElement("div",{className:"localCopies"},R.createElement("h3",null,"Su questo dispositivo"),z.map(_=>{const q=e.id===_.id;return R.createElement("div",{key:_.id,className:"fileRow"},R.createElement("button",{className:"openFile","aria-label":_.name,"aria-current":q?"page":void 0,onClick:$=>q?P():w(Kn(_.id),_.photo,$.currentTarget.querySelector("img"))},R.createElement(Di,{card:q&&g?{photo:g}:_}),R.createElement("span",null,_.name,R.createElement("time",{dateTime:new Date(_.changed).toISOString()},new Date(_.changed).toLocaleString("it-IT",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})))),R.createElement("button",{onClick:()=>b("rename",_),"aria-label":"Rinomina "+_.name,title:"Rinomina"},R.createElement(nu,{size:14})),!q&&R.createElement("button",{title:"Elimina copia","aria-label":"Elimina "+_.name,onClick:()=>b("remove",_)},R.createElement(Ml,{size:14})))}))),R.createElement("div",{className:"fileActions"},R.createElement("button",{className:"on",onClick:()=>b("copy"),disabled:u},R.createElement(Qd,{size:15}),"Salva una copia"),R.createElement("button",{onClick:()=>n.current.click(),disabled:u,title:"Apri un file .isola.json"},R.createElement(tu,{size:15}),"Importa"),R.createElement("button",{onClick:()=>C(()=>Jg(e)),disabled:u,title:"Scarica il luogo aperto"},R.createElement(eu,{size:15}),"Esporta"),R.createElement("input",{ref:n,type:"file",accept:".json,application/json",hidden:!0,onChange:T}))),h&&R.createElement("div",{role:"alert",className:"fileError"},h))),document.body)}function o3({book:e,name:t,access:a,before:s}){const o=ge.useRef(),[n,r]=ge.useState(!1);return R.createElement(R.Fragment,null,R.createElement("button",{className:"shelfTitle",ref:o,type:"button","aria-label":"Luoghi","aria-haspopup":"dialog","aria-expanded":n,title:"Luoghi · "+t,onClick:()=>{s(),r(!0)}},"Isola",R.createElement(j0,{size:15,strokeWidth:2.25})),!e.isHome&&!e.proof&&R.createElement("span",{className:"pageName",title:t},t),n&&R.createElement(t3,{book:e,access:a,anchor:o,finish:()=>r(!1)}))}const a3=[["Magra",{level:-.8,current:.45,clarity:86,tide:2}],["Ordinaria",{level:0,current:1.25,clarity:50,tide:2}],["Piena",{level:1.2,current:2.4,clarity:22,tide:4}]],z0=["Caraibi","Laguna","Oceano","Lago alpino","Fiume"],M0=["Corallino","Sabbia","Marino","Lacustre","Fluviale","Piatto"],S0=["Porcellana","Sabbia rosa","Ardesia","Nebbia","Petrolio","Lino","Noce","Rovere","Grafite","Ossidiana"],n3=["Specchio","Placida","Brezza","Onda lunga","Burrasca"],s3=["Sereno","Coperto","Pioggia","Temporale","Foschia","Neve"],r3=["Acqua","Fondale","Luce","Studio","Pennello","Barca"];let de,Lt;function i3({warn:e}){const[t,a]=ge.useState({clientX:innerWidth/2,clientY:innerHeight/2}),s=o=>{const n=(o.key==="ArrowRight")-(o.key==="ArrowLeft"),r=(o.key==="ArrowDown")-(o.key==="ArrowUp");if(!n&&!r)return;o.preventDefault();const c=o.shiftKey?1:12;a({clientX:Math.max(0,Math.min(innerWidth-1,t.clientX+c*n)),clientY:Math.max(0,Math.min(innerHeight-1,t.clientY+c*r))}),e("")};return ge.useEffect(()=>{const o=document.querySelector(".placement-tip");o.hidden=!1,o.style.transform="translate("+(t.clientX-10)+"px,"+(t.clientY-10)+"px)",o.dataset.valid=de.waterSpot(t)?"yes":"no"},[t]),R.createElement("button",{autoFocus:!0,onKeyDown:s,onClick:()=>de.place(de.waterSpot(t))},"Posa")}const P0=e=>{const t=Math.floor(e*60+1e-6);return[Math.floor(t/60),t%60].map(a=>String(a).padStart(2,"0")).join(":")};function l3({book:e}){const t=e.opening,[a,s]=ge.useState(O0),[o,n]=ge.useState(null),[r,c]=ge.useState(e.name),l=R.useRef();e.report=(V,ee)=>{c(e.name),clearTimeout(l.current),V==="error"?n({text:ee,error:!0}):V==="copy"?(n({text:"Modifichi una copia su questo dispositivo."}),l.current=setTimeout(()=>n(null),3100)):V==="saved"&&n(null)};const[i,u]=ge.useState(0),[d,h]=ge.useState(null),[f,m]=ge.useState(null),[p,g]=ge.useState(!1),[y,S]=ge.useState({}),[v,M]=ge.useState(e.state),[x,z]=ge.useState(-1),[k,D]=ge.useState(0),[P,L]=ge.useState(!1),[F,b]=ge.useState([[],[]]),[w,C]=ge.useState(""),[A,T]=ge.useState(0),[E,_]=ge.useState(null),[q,$]=ge.useState(null),[U,O]=ge.useState(0),Q=R.useMemo(()=>Ou(v,E,q?.sites,q?.trees),[v.houses,v.paths,E,q]),se=R.useMemo(()=>Jn(v.houses,v.paths),[v.houses,v.paths]),oe=Q.some(V=>V.name==="Quartiere"),te=oe?R.createElement(R.Fragment,null,v.houses.some(V=>V.shop)&&R.createElement(R.Fragment,null,R.createElement("button",{className:"tradeShuffle",onClick:()=>W({houses:Mu(v.houses,v.seed)})},"Varia botteghe"),R.createElement("small",{className:"garden-hint"},"Cambia attività, arredi e stile. Conserva vie, ingombri e numero di piani.")),!!se.length&&R.createElement(R.Fragment,null,R.createElement("button",{className:"tradeShuffle",onClick:()=>W({houses:Tu(v)})},"Varia portici"),R.createElement("small",{className:"garden-hint"},"Cambia tende, vasi e lanterne lungo il granito.",U===3&&" Cerca tre piccole pietre fra i ventagli."))):null,re=v.houses.find(V=>V.id===f);function ue(V){M(V),e.change(V),de?.sync(V)}function W(V){const ee=de?.state||v;if(Object.keys(V).every(we=>["power","soft","brush","ink","alt","plantSize","spacing","specimen","template","wayStyle","plot","clearing"].includes(we))){ue({...ee,...V});return}(!Lt||Lt===ee||V.marks||V.garden)&&b(([we])=>[[...we.slice(-34),ee],[]]),ue({...ee,...V})}function G(V){const[ee,we]=F;if(V){if(!we.length)return;b([[...ee,v],we.slice(1)]),ue(we[0])}else{if(!ee.length)return;b([ee.slice(0,-1),[v,...we]]),ue(ee.at(-1))}}ge.useEffect(()=>{try{de=Cg(v,W,t,(V,ee)=>{h(V),ee&&(Dt.current=document.querySelector('.ground-tools button[aria-label="Sentiero"]'),z(4))},C),de.thresholds=(V,ee)=>{_(V),O(ee)},de.courtyards=$,e.view=de.pose,window.addEventListener("pagehide",()=>e.remember()),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&e.modified&&e.remember()})}catch(V){C(V.message),console.error(V)}window.addEventListener("keydown",V=>{!de||V.target.closest?.("dialog")||(V.key.toLowerCase()==="f"&&!V.repeat&&!V.ctrlKey&&!V.metaKey&&!V.altKey&&de.state.tilt&&!de.view&&g(ee=>!ee),V.key==="Escape"&&(g(!1),L(!1),z(-1)),(V.key==="["||V.key==="]")&&W({brush:Math.max(.5,Math.min(12,de.state.brush+(V.key==="]"?.5:-.5)))}),V.key==="h"&&L(ee=>!ee))})},[]),ge.useEffect(()=>{de&&(de.guide=p&&!!v.tilt&&!i,(!v.tilt||i)&&g(!1))},[p,v.tilt,i]),ge.useEffect(()=>{de&&i===5&&v.boatMode!==2&&(de.reveal(0),u(0))},[v.boatMode,i]),ge.useEffect(()=>{if(!de||x!==3)return;function V(){const we=de.lensInfo(),rt=+we.swing.toFixed(1),Ee=+we.iris.toFixed(1);S(me=>me.swing===rt&&me.iris===Ee?me:{swing:rt,iris:Ee})}V();const ee=setInterval(V,180);return()=>clearInterval(ee)},[x]);const[X,J]=ge.useState(!1),[Y,H]=ge.useState(""),[ve,ae]=ge.useState(0),pe=Math.min(ve,v.springs.length-1),ie=v.springs[pe],be=X?.kind==="spring";function Me(V,ee=!1){i&&(de.reveal(0),u(0)),H(""),J({kind:"spring",moving:ee,keyboard:V.detail===0})}R.useLayoutEffect(()=>{if(!de)return;const V=x===0&&!!v.fish&&!be;if((be?x!==0||(X.moving?!ie:v.springs.length>=Ti):!V&&(x!==5||!v.boatMode))||P||i||X&&!be&&X!==(V?"fish":"boat")){J(!1),H(""),de.place=null;return}if(X)return k!==0&&(de.chooseTool(0),D(0)),de.fishPlacement=V,de.springPlacement=be,de.place=ee=>{if(!ee){H(be?"Scegli un punto di terra sopra il livello dell’acqua.":"Scegli acqua più profonda, lontano dai bordi.");return}if(be){const we=v.springs.slice(),rt=X.moving?pe:we.length,Ee=me=>Math.min(32,Math.max(-32,me));we[rt]=[Ee(ee[0]),Ee(ee[1]),we[rt]?.[2]??1e3],ae(rt),W({springs:we})}else W(V?{school:ee}:{mooring:ee});J(!1),H("")},()=>{de.place=null,de.fishPlacement=!1,de.springPlacement=!1}},[X,x,i,P,v.boatMode,v.fish,v.type,v.springs,pe]),ge.useEffect(()=>{function V(ee){!de||!(ee.metaKey||ee.ctrlKey)||ee.altKey||ee.defaultPrevented||ee.isComposing||ee.target.matches?.("input:not([type=range]),textarea,[contenteditable=true]")||ee.target.closest?.("dialog")||ee.key.toLowerCase()!=="z"||(ee.preventDefault(),document.querySelector("canvas[data-edit]")||G(ee.shiftKey?1:0))}return window.addEventListener("keydown",V),()=>window.removeEventListener("keydown",V)},[F,v]);const qe=v.theme<0?Ld[v.type]:v.theme,xe=qe===6||qe===7,et=v.autoSwing??v.swing===1.2,Z=(V,ee,we,rt,Ee="",me=1)=>{const le=V==="hour"?P0(v.hour):V==="iris"?v[V]?"f/"+v[V]:"Auto"+(y.iris?" · f/"+y.iris:""):V==="swing"&&et?"Auto · "+(y.swing??v.swing):v[V];return R.createElement("label",null,ee,R.createElement("b",null,le,Ee),R.createElement("input",{"aria-label":ee,"aria-valuetext":String(le)+Ee,onPointerDown:()=>Lt=de.state,onLostPointerCapture:()=>Lt=null,onPointerUp:()=>Lt=null,type:"range",min:we,max:rt,value:V==="swing"&&et?y.swing??v[V]:v[V],step:me,onChange:ze=>W({[V]:+ze.target.value,...V==="swing"?{autoSwing:!1}:{}})}))};function Ae(V,ee,we,rt=()=>({})){return R.createElement("div",{className:"sel"},ee,R.createElement(Xo,{key:V,label:ee,items:we,index:v[V],onPick:Ee=>W({[V]:Ee,...rt(Ee)})}))}const Ge=(V,ee,we,rt=!1,Ee=!1)=>R.createElement("button",{key:V,"aria-label":V,title:V,disabled:Ee,onClick:we,className:rt?"on":""},R.createElement(ee,{size:17})),Dt=R.useRef(null),Ke=V=>{x!==V&&(Dt.current=V<4?document.querySelectorAll("aside button")[V]:document.querySelector('footer button[title="Barca"]')),z(x===V?-1:V)};function po(V,ee,we=!1){(V===7&&i>1||V>=8&&i)&&(de.reveal(0),u(0)),Dt.current=ee,de.chooseTool(V),D(V),z(we&&!(x===4&&k===V)?4:-1)}return R.createElement("main",{"data-shelf":k>0?k===7?"garden":k===8?"houses":"soil":void 0,className:"tone"+qe+(P?" hide":"")},xe&&R.createElement(Bd,{kind:qe,amount:v.figure,cut:v.cut,seed:v.boardSeed}),R.createElement("div",{className:"shade","aria-hidden":"true"},R.createElement("div",{className:"plinth",style:{opacity:v.shade/100}})),R.createElement("canvas",{style:{cursor:X?"crosshair":void 0}}),k===8&&R.createElement(gu,{builder:de.builder,select:m}),R.createElement("span",{className:"focus-ring","aria-hidden":"true"}),p&&!i&&v.tilt>0&&R.createElement("button",{className:"focus-chip",onClick:()=>g(!1)},"Zona nitida · F ",R.createElement("span",null,"×")),w&&R.createElement("output",null,w),o&&R.createElement("span",{className:"fileNote"+(o.error?" problem":""),role:o.error?"alert":"status"},o.text),X&&!P&&R.createElement(R.Fragment,null,R.createElement("i",{"aria-hidden":"true",hidden:!0,className:"placement-tip"}),R.createElement("div",{className:"placement-callout"},R.createElement("span",{role:"status"},Y||(be?X.keyboard?"Frecce per mirare sul terreno, Invio per posare.":"Tocca il terreno sopra il livello dell’acqua.":X==="fish"?"Tocca l’acqua per spostare il banco.":"Tocca l’acqua per spostare la barca.")),X.keyboard&&R.createElement(i3,{warn:H}),R.createElement("button",{autoFocus:!X.keyboard,"aria-label":"Annulla posa",onClick:()=>{J(!1),H("")}},"Annulla"))),R.createElement("header",{style:v.hour<=6||v.hour>=18?{color:"#fff",textShadow:"0 1px 5px #132a37"}:void 0},R.createElement("a",{href:e.isHome?"?cala":"?acqua","aria-label":e.isHome?"Torna alla cala":"Torna al tuo diorama",title:e.isHome?"Torna alla cala":"Torna al tuo diorama"},R.createElement(Yd,{size:15}))," ",R.createElement(o3,{book:e,name:r,access:()=>de,before:()=>{z(-1),g(!1),J(!1)}}),e.proof&&R.createElement("small",{className:"proof",title:"Salvataggio separato dal tuo diorama"},"Prova")," ",R.createElement("small",{id:"meter",title:"Acqua "+G0+" · "+Od})),R.createElement("aside",null,[F0,ud,hc,au].map((V,ee)=>R.createElement("button",{key:ee,"aria-expanded":x===ee,onClick:()=>Ke(ee),className:x===ee?"on":""},R.createElement(V,{size:16}),R.createElement("span",null,[oe?"Acqua":z0[v.type],oe?"Quartiere":M0[v.bed],P0(v.hour),S0[qe]][ee]),R.createElement(j0,{size:12})))),R.createElement(pd,{section:x,show:x>=0&&!P,anchor:Dt},R.createElement("article",{className:X?"is-placing":x===4?"parameters":void 0},R.createElement("strong",null,x===4?Yi[k]:r3[x]),R.createElement("button",{className:"close","aria-label":"Chiudi",onClick:()=>Ke(x)},"×"),x===0&&R.createElement(R.Fragment,null,Ae("type","Ambiente",z0,V=>({density:61,fish:v.fish?1:0,specimen:V<3&&v.specimen===9?7:v.specimen,school:null,bed:[0,1,2,3,4][V],depth:[9,4,14,10,4][V],wind:[6,2,12,3,4][V],tide:[2,1,3,1,1][V],clarity:[84,77,65,91,46][V],theme:-1,level:0})),v.type===4&&R.createElement("div",{className:"stages",role:"group","aria-label":"Regime del fiume"},a3.map(([V,ee])=>{const we=Object.entries(ee).every(([rt,Ee])=>v[rt]===Ee);return R.createElement("button",{key:V,"aria-pressed":we,className:we?"on":"",onClick:()=>W(ee)},V)})),Ae("tide","Moto",n3,V=>({wind:[0,2,6,12,19][V]})),Z("level","Livello",-3,3," m",.1),v.type===4&&Z("current","Corrente",.2,3," m/s",.05),v.type===4&&Z("vortices","Vortici",0,100,"%"),R.createElement("div",{className:"springs",role:"group","aria-label":"Sorgenti"},R.createElement("button",{disabled:v.springs.length>=Ti,onClick:V=>Me(V)},"Aggiungi sorgente"),ie&&R.createElement(R.Fragment,null,R.createElement("div",{className:"sel"},"Sorgente",R.createElement(Xo,{label:"Sorgente",items:v.springs.map(([V,ee],we)=>we+1+" · "+V.toFixed(1)+" / "+ee.toFixed(1)),index:pe,onPick:ae})),R.createElement("label",null,"Portata ",R.createElement("b",null,ie[2]," L/s"),R.createElement("input",{type:"range","aria-label":"Portata","aria-valuetext":ie[2]+" litri al secondo",min:10,max:5e3,value:ie[2],onPointerDown:()=>Lt=de.state,onLostPointerCapture:()=>Lt=null,onPointerUp:()=>Lt=null,onChange:V=>{const ee=v.springs.slice();ee[pe]=[ie[0],ie[1],+V.target.value],W({springs:ee})}})),R.createElement("button",{"aria-label":"Sposta sorgente",onClick:V=>Me(V,!0)},"Sposta"),R.createElement("button",{"aria-label":"Rimuovi sorgente",onClick:()=>W({springs:v.springs.filter((V,ee)=>ee!==pe)})},"Rimuovi"))),v.type!==4&&v.tide>0&&Z("waveHeight","Altezza onde",25,170,"%"),Z("wind","Vento",0,24," m/s"),Z("angle","Direzione vento",0,360,"°"),Z("clarity","Limpidezza",0,100,"%"),v.type>=3&&Z("amber","Tono ambrato",0,100,"%"),Z("polarizer","Polarizzatore",0,100,"%"),v.type!==4&&Z("spume","Spuma di riva",0,100,"%"),R.createElement("button",{"aria-pressed":v.opticalDepth,title:"Confronta la profondità apparente con quella del modello",className:v.opticalDepth?"on":"",onClick:()=>W({opticalDepth:!v.opticalDepth})},"Rifrazione"),Ae("fish","Pesci",fu(v.type)),!!v.fish&&R.createElement(R.Fragment,null,Z("fishCount","Numero",1,32),Z("fishSize","Dimensioni",65,135,"%"),Z("activity","Vivacità",0,100,"%"),R.createElement("button",{"aria-pressed":X==="fish",className:X==="fish"?"on":"",onClick:()=>{J(X?!1:"fish"),H("")}},X==="fish"?"Annulla posa":"Sposta banco"),R.createElement("button",{onClick:()=>{de.seeFish()?z(-1):H("Serve acqua più profonda.")}},"Da vicino"),!X&&(Y?R.createElement("p",{role:"status"},Y):R.createElement("p",{id:"fish-note",role:"status"})))),x===1&&R.createElement(R.Fragment,null,Ae("bed","Suolo",M0,()=>({density:61})),Z("depth","Profondità di base",3,18," m",.5),Ae("landform","Profilo",["Isole","Falesie","Crinale","Baia","Valle"],V=>({islands:V?Math.max(1,v.islands):v.islands})),v.landform===4?null:Z("islands",v.landform?"Rilievi":"Isole",0,2),Z("relief",v.landform?"Dislivello":"Quota isole",0,12," m",.5),Z("rockiness","Affioramenti",0,100,"%"),Z("grain","Grana",0,100,"%"),(v.bed===3||v.bed===4)&&Z("bankRelief","Greto",0,100,"%"),v.type<2&&v.bed<2&&Z("strand","Battigia",0,100,"%"),Z("growth","Vegetazione",0,100,"%"),v.growth>0&&(v.bed===3||v.bed===4||v.type<2&&v.bed!==5)&&Z("turf","Erbe basse",0,100,"%"),(v.type<2&&!v.treeKind&&v.growth>0||v.garden?.some(([V])=>V===5))&&Z("roots","Radici esposte",0,100,"%"),v.growth>0&&R.createElement(R.Fragment,null,Ae("treeKind","Chiome",D1),Z("treeSize","Taglia",45,155,"%")),(v.growth>0||v.garden?.some(([V])=>V>0&&V<=5))&&R.createElement(R.Fragment,null,Z("leafMass","Foltezza",0,100,"%"),Z("sway","Oscillazione",0,100,"%"),v.growth>0&&v.type>=2&&v.bed!==5&&Z("bloom","Fioritura",0,100,"%")),v.bed===0&&Ae("reef","Coralli",Yu),v.bed===0&&v.density>0&&Z("colony","Crescita",0,100,"%"),v.bed!==5&&Z("density",v.bed===0?"Barriera":"Densità",0,100,"%"),v.bed===3&&Z("reeds","Erbe sommerse",0,100,"%"),v.type>=3&&Z("lilies","Ninfee spontanee",0,100,"%"),(v.bed===3||v.bed===4)&&Z("round","Levigatura",0,100,"%"),te,R.createElement("button",{onClick:()=>W({seed:v.seed+1})},"Varia paesaggio"),R.createElement("button",{onClick:()=>W({marks:[],garden:[],houses:[],islands:0,landform:0,bed:5,level:0,density:0})},"Spiana")),x===2&&R.createElement(R.Fragment,null,Z("hour","Ora locale",0,23.75,"",.25),Z("sunTurn","Ruota la luce",-180,180,"°"),v.hour>6&&v.hour<18&&Z("sunLift","Inclina la luce",-25,40,"°"),Z("direct","Sole diretto",0,100,"%"),Z("caustics","Luce sul fondo",0,100,"%"),Ae("season","Stagione",["Libera","Primavera","Estate","Autunno","Inverno"],V=>({snow:V===4?66:0})),Ae("weather","Meteo",s3,V=>({cloud:[10,88,84,100,60,78][V],...V===3?{tide:4,wind:19}:{}})),Z("cloud","Nuvolosità",0,100,"%"),(v.weather===2||v.weather===3)&&R.createElement(R.Fragment,null,Z("rainfall","Intensità pioggia",0,100,"%"),v.rainfall>0&&Ae("shutter","Scatto",["Rapido","Naturale","Lento"])),v.season===1&&Z("blossom","Ciliegi in fiore",0,100,"%"),(v.season===1||v.season===3)&&Z("leafFall",v.season===1?"Petali di ciliegio":"Caduta foglie",0,100,"%"),v.weather===5&&Z("flakes","Fiocchi",0,100,"%"),(v.season===4||v.weather===5||v.snow>0)&&Z("snow","Manto di neve",0,100,"%"),!!v.houses.length&&Z("litRooms","Luci delle case",0,140,"%"),v.litRooms>0&&v.houses.some(V=>V.style===3||V.style===1||V.style===0&&V.w>=5)&&Z("lanterns","Lanterne",0,100,"%"),R.createElement("button",{onClick:()=>de.sideLight(),title:"Ruota la camera fuori dal riflesso del sole"},R.createElement(hc,{size:15})," Luce laterale"),R.createElement("br",null),R.createElement("button",{onClick:()=>W({hour:6})},"Alba"),R.createElement("button",{onClick:()=>W({hour:18})},"Tramonto"),R.createElement("button",{onClick:()=>W({hour:23})},"Notte")),x===3&&R.createElement(R.Fragment,null,R.createElement("div",{className:"sel"},"Anteprima",R.createElement(Xo,{label:"Anteprima",items:kl,index:a,onPick:V=>{de.preview(V),s(V)}})),R.createElement("small",{className:"focus-help"},["Adatta il carico della GPU. Rallenta dopo 12 s senza gesti.","Qualità costante, anche a scena ferma.","Fino a 30 fps. Foto a piena risoluzione."][a]),Z("tilt","Tilt-shift",0,100,"%"),v.tilt>0&&R.createElement(R.Fragment,null,Z("focus","Fuoco · vicino / lontano",-85,85),Z("swing","Basculaggio",-8.5,8.5,"°",.1),Z("iris","Diaframma",0,22,"",.5)),Z("macro","Macro · oltre 10×",0,100,"%"),R.createElement("div",{className:"optic-tools"},v.tilt>0&&R.createElement("button",{"aria-pressed":p,className:p?"on":"",title:"Mostra la zona nitida · F",onClick:()=>g(!p)},"Zona nitida"),R.createElement("button",{onClick:()=>{de.autoFocus(),g(!1),W({tilt:56,macro:100,focus:0,iris:0,swing:1.2,autoSwing:!0})}},"Ottica automatica")),v.tilt>0&&R.createElement("small",{className:"focus-help"},R.createElement("span",null,"In Ruota tocca per il fuoco. Spazio e trascina per spostare la vista."),R.createElement("button",{onClick:()=>de.autoFocus()},"Sblocca il fuoco")),Ae("edges","Contorni",["Automatici","Fini","Leggeri"]),Z("contact","Ombre vicine",0,100,"%"),!!(v.houses.length||v.paths.length||v.boatMode)&&Z("wear","Patina",0,100,"%"),Z("shade","Ombra della base",0,100,"%"),Z("slice","Spessore terra",.5,6," m",.1),R.createElement("div",{className:"swatches"},S0.map((V,ee)=>R.createElement("button",{key:V,className:ee===qe?"chosen":"","aria-pressed":ee===qe,onClick:()=>{W({theme:ee}),(ee===6||ee===7)&&requestAnimationFrame(()=>{document.querySelector(".boardControl")?.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})})}},R.createElement(Wd,{kind:ee}),V))),xe&&R.createElement(R.Fragment,null,Ae("cut","Taglio",["Fiammato","Rigatino"]),Z("figure","Venatura",0,100,"%"),R.createElement("button",{className:"boardControl",onClick:()=>W({boardSeed:(v.boardSeed+1)%1e5})},"Altra tavola")),R.createElement("button",{onClick:()=>W({theme:-1})},"Predefinito ambiente")),x===5&&R.createElement(R.Fragment,null,Ae("boatMode","Navigazione",["Assente","In rada","In moto"],()=>({mooring:de.location()})),!!v.boatMode&&R.createElement(R.Fragment,null,Ae("livery","Scafo",["Avorio","Corallo","Petrolio"]),Z("glassTint","Vetro fumé",0,100,"%"),Z("cabinLight","Luce in cabina",0,100,"%"),v.boatMode===2&&R.createElement(R.Fragment,null,Ae("voyage","Rotta",["Crociera","In cerchio"]),Z("knots","Velocità",1,9," nodi"),Z("wake","Scia",0,100,"%")),v.boatMode===1&&R.createElement("label",null,"Orientamento",R.createElement("input",{type:"range",min:"0",max:"359",value:Math.round((v.mooring[2]*180/Math.PI%360+360)%360),onPointerDown:()=>Lt=de.state,onPointerUp:()=>Lt=null,onLostPointerCapture:()=>Lt=null,onChange:V=>W({mooring:[...v.mooring.slice(0,2),Number(V.target.value)*Math.PI/180]})})),R.createElement("button",{className:X?"on":"",onClick:()=>{J(X?!1:"boat"),H("")}},X?"Annulla posa":"Sposta"),R.createElement("button",{onClick:()=>{de.focus(),z(-1)}},"Da vicino"),!X&&R.createElement("p",{id:"boat-note",role:"status"}))),x===4&&k===7&&R.createElement(R.Fragment,null,R.createElement("div",{className:"selected-plant"},!!v.specimen&&R.createElement($1,{k:v.specimen}),R.createElement("span",null,Hi[v.specimen])),!!v.specimen&&Z("plantSize",v.specimen===10?"Altezza rocce":"Taglia",40,165,"%"),Na(v.specimen)?Z("spacing","Distanza",1.25,8," m",.25):v.specimen?Z("plot","Raggio",.45,3.8," m",.05):Z("clearing","Raggio",.6,7," m",.1),R.createElement("small",{className:"garden-hint"},v.specimen?Na(v.specimen)?"Tocca per piantare un albero. Trascina per creare un filare.":v.specimen===10?"Tocca un terreno libero, piano e asciutto. La corte si apre verso il sentiero. Per toglierla, usa Radura al centro.":v.specimen===9?"Pianta in acqua dolce, tra 20 cm e 3 m di profondità. I fiori si aprono al sole.":"Tocca per piantare un gruppo. Trascina per seguire la riva.":"Trascina per aprire un varco tra le piante.")),x===4&&k===8&&R.createElement(mu,{builder:de.builder,vary:te,picked:re,template:v.template,start:()=>Lt=de.state,end:()=>Lt=null}),x===4&&k===9&&R.createElement(cu,{api:de.roads,picked:v.paths.find(V=>V.id===d),template:v.wayStyle,start:()=>Lt=de.state,end:()=>Lt=null}),x===4&&k<7&&R.createElement(R.Fragment,null,k===6&&Ae("ink","Materiale",["Sabbia","Roccia","Muschio","Ghiaia","Ripristina"]),k===4&&Z("alt","Quota",-18,12," m",.25),Z("brush","Raggio",.5,12," m",.5),Z("power","Intensità",1,100,"%"),Z("soft","Morbidezza",0,100,"%"),R.createElement("small",null,"[ ]   Raggio · Esc   Chiudi")))),R.createElement(hd,{river:v.type===4,sailing:v.boatMode===2,value:i,onPick:V=>{V&&k>=8&&(de.chooseTool(0),D(0)),de.reveal(V),u(V),z(-1)}}),R.createElement(bp,{tool:k,state:v,change:W,select:po,panel:x,undo:G,history:F,homes:k===8?R.createElement(hu,{builder:de.builder,picked:re,template:v.template,panel:x,select:po}):null}),k===7&&R.createElement("div",{className:"garden-note",role:"status"},R.createElement("span",{className:"wet-note"},v.specimen===10?"Cerca uno spazio piano e libero o riduci il raggio":v.specimen===9?"Scegli acqua dolce profonda tra 20 cm e 3 m":"Scegli un tratto di terra più piano e asciutto"),R.createElement("span",{className:"plant-note"},Hi[v.specimen])),R.createElement("footer",null,Ge("Barca",md,()=>{i&&(de.reveal(0),u(0)),de.chooseTool(0),D(0),Ke(5)},x===5),Q.length>0&&R.createElement(Xo,{label:"Vedute",trigger:"Vedute",items:Q.map(V=>V.name),index:Math.min(Q.length-1,A),onPick:V=>{de&&(i&&(de.reveal(0),u(0)),de.chooseTool(0),D(0),z(-1),J(!1),T(V),de.compose(Q[V]))}}),Ge("Centra",ru,()=>de.reset()),Ge("Foto PNG",gd,()=>de.photo()),Ge("Nascondi · H",vd,()=>L(!0))),P&&R.createElement("button",{className:"back",onClick:()=>L(!1)},R.createElement(zl,{size:16})))}const C0=dd.createRoot(document.querySelector("#root"));Kg().then(e=>{e.picture&&e3(e.picture),C0.render(R.createElement(l3,{book:e}))}).catch(e=>{C0.render(R.createElement("div",{className:"lostPlace"},R.createElement("h1",null,"Isola"),R.createElement("p",null,e.message),R.createElement("a",{href:"?acqua"},"Torna al tuo diorama")))});
