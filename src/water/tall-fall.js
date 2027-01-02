// A tall, thin fall of a wet cliff: water leaves a lip, falls free and breaks up on
// the way. Two metres of overflow are waterfall.js; here it is ten and more, so the
// sheet has time to become ropes, comets and at last spray. What falls is
// photographed water in four strips, from a whole veil to fine drops, laid on
// ribbons whose length is measured in seconds of flight: it accelerates as it must.
// The rows of `cascades` are described in plunge.mjs.
import * as T from "three";
import stripsURL from "./falling.webp";
import { sprayVertex, sprayFragment } from "./waterfall.js";
import { airborne } from "../air/plumes.js";
import { smoke } from "../air/smoke.mjs";
import { LAMP, gathered } from "../props/lamplight.mjs";
import { GRAVITY, leap, opening } from "./plunge.mjs";
const { cos, sin, sqrt, PI } = Math;
const ROWS = 44,
  COLUMNS = 8;

const vertexShader = `
uniform float time,sea;
uniform vec2 breeze;
attribute vec4 fall;
attribute vec4 way;
attribute vec3 lit;
varying vec4 flow;
varying vec3 world,lamp;
varying float own;
void main(){
  // fall: seconds in the air, seconds in all, chance, how broken it is.
  float age=fall.x,t=age/fall.y,when=age-time;
  vec3 p=position;
  float slow=sin(when*3.1+fall.z*40.)+.5*sin(when*7.3+fall.z*71.);
  p.xz+=vec2(way.y,-way.x)*slow*.05*t*t*way.z;
  p.xz+=way.xy*.05*sin(when*5.+fall.z*23.)*t;
  p.xz+=breeze*.9*t*t*(.6+.4*sin(time*.37+fall.z*9.));
  p.y+=sea;
  world=p; lamp=lit; own=fall.z;
  flow=vec4(uv.x,when,t,fall.w);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const fragmentShader = `
uniform sampler2D strips,noiseMap;
uniform vec3 sun,light,sky;
uniform float day,cloud;
varying vec4 flow;
varying vec3 world,lamp;
varying float own;
float strip(float k,vec2 p){
  return texture2D(strips,vec2((k+.02+.96*p.x)*.25,p.y)).g;
}
void main(){
  float t=flow.z,turn=step(.5,fract(own*7.))*2.-1.;
  vec2 p=vec2(.5+turn*(flow.x-.5),-flow.y*(.95+.3*own)+own*5.);
  vec3 bend=texture2D(noiseMap,vec2(flow.x*.02+own,flow.y*.021)).rgb-.5;
  p.x=clamp(p.x+.16*bend.r*t,0.,1.);
  // From veil to ropes, to comets, to spray: later where there is more water.
  float stage=clamp(3.1*pow(t,.8)*(.35+.9*flow.w)+1.4*flow.w-.3+.9*bend.g,0.,3.);
  float k=floor(min(stage,2.999)),f=smoothstep(.15,.85,stage-k);
  float body=mix(strip(k,p),strip(k+1.,p),f);
  // Gusts of more and less water travel with the fall.
  float surge=texture2D(noiseMap,vec2(own*.37+flow.x*.006,flow.y*.013)).g;
  body*=mix(1.,smoothstep(.22,.62,surge)*1.25,smoothstep(.1,.7,t));
  float rim=smoothstep(0.,.14,flow.x)*smoothstep(1.,.86,flow.x);
  vec3 V=normalize(cameraPosition-world);
  // Drops throw the light forwards: against the sun the fall burns white.
  float ahead=pow(max(0.,dot(-V,sun)),3.);
  float lux=1.-.45*cloud;
  float glass=1.-smoothstep(.0,.16,t);
  float grey=dot(sky,vec3(.3,.5,.2));
  vec3 lit=mix(sky,vec3(grey),.75)*1.5*day+light*day*lux*(.24+1.05*ahead)+vec3(.05,.065,.08)*(1.-day);
  lit+=lamp;
  vec3 colour=vec3(.93,.98,1.)*lit;
  float a=pow(body,mix(1.05,.8,t))*rim*(1.-.45*glass);
  a*=smoothstep(0.,.03,t)*(1.-.35*smoothstep(.93,1.,t));
  a=clamp(a*1.5,0.,.95);
  if(a<.004)discard;
  gl_FragColor=vec4(colour*(.55+.55*body),a);
  #include <colorspace_fragment>
}`;

export function tallFall(scene, un, repaint) {
  const root = new T.Group(),
    strips = { value: null };
  scene.add(root);
  const make = (kind, vertex, fragment, order) => {
    const m = new kind(
      new T.BufferGeometry(),
      new T.ShaderMaterial({
        uniforms: { ...un, strips },
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
      }),
    );
    m.layers.set(1);
    m.renderOrder = order;
    m.frustumCulled = m.visible = false;
    m.raycast = () => {};
    root.add(m);
    return m;
  };
  const sheet = make(T.Mesh, vertexShader, fragmentShader, 3),
    spray = make(T.Points, sprayVertex, sprayFragment, 4),
    air = airborne(root, un),
    plot = new T.Object3D();
  let asked = false,
    count = 0;
  const show = () => {
    sheet.visible = spray.visible = count > 0 && !!strips.value;
  };

  function set(cascades = [], smokes = [], ground, lamps, sea = 0) {
    const lightAt = gathered(lamps);
    count = cascades.length;
    if (count && !asked) {
      asked = true;
      new T.TextureLoader().load(stripsURL, (t) => {
        t.wrapT = T.RepeatWrapping;
        t.anisotropy = 4;
        strips.value = t;
        show();
        repaint?.();
      });
    }
    const P = [],
      U = [],
      F = [],
      W = [],
      L = [],
      I = [],
      drops = [],
      launch = [],
      phase = [],
      steam = [];
    let seed = 7;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (const row of cascades) {
      const [x, z, turn, width, top, foot, broken] = row,
        { ux, uz, long } = leap(row),
        layers = 7;
      for (let k = 0; k < layers; k++) {
        const chance = rand(),
          speed = 0.75 + 0.22 * k,
          wide = width * (k < 4 ? 1 : 0.72),
          aside = (rand() - 0.5) * 0.3 * width,
          base = P.length / 3;
        for (let j = 0; j <= ROWS; j++) {
          const age = (long * j) / ROWS,
            t = j / ROWS,
            out = speed * age,
            y = top - 0.5 * GRAVITY * age * age,
            half = 0.5 * wide * opening(t, chance),
            lamp = lightAt?.(x + ux * out, y + sea, z + uz * out) ?? [0, 0, 0];
          for (let i = 0; i <= COLUMNS; i++) {
            const u = i / COLUMNS,
              // The bed it leaves is never level.
              dip =
                (0.1 * sin(9 * u + 2 * k) + 0.3 * (2 * u - 1) ** 2) * (1 - t),
              b = aside * (1 - 0.4 * t) + (2 * u - 1) * half,
              // Each sheet is a shallow fold, never a flat card.
              fold = 0.16 * wide * sin(PI * u) * (k % 2 ? -1 : 1) * (0.3 + t);
            P.push(
              x + ux * (out + fold) + uz * b,
              y - dip,
              z + uz * (out + fold) - ux * b,
            );
            U.push(u, t);
            F.push(age, long, chance, Math.min(1, broken + 0.16 * (k > 2)));
            W.push(ux, uz, width, k);
            L.push(...lamp);
          }
          if (j)
            for (let i = 0; i < COLUMNS; i++) {
              const v = base + j * (COLUMNS + 1) + i,
                o = v - COLUMNS - 1;
              I.push(o, v, v + 1, o, v + 1, o + 1);
            }
        }
      }
      // Where it lands: drops thrown outwards, and a breath of mist.
      const fx = x + ux * 1.1 * long,
        fz = z + uz * 1.1 * long,
        many = Math.round(420 * sqrt(width));
      for (let i = 0; i < many; i++) {
        const mist = i % 9 === 0,
          a = 2 * PI * rand(),
          r = width * 0.8 * sqrt(rand()),
          push = mist ? 0.2 + 0.5 * rand() : 0.3 + 1.7 * rand() ** 2;
        drops.push(fx + r * cos(a), foot, fz + r * sin(a));
        launch.push(
          push * cos(a),
          mist ? 0.25 + 0.6 * rand() : 0.8 + 2.7 * rand() ** 1.5,
          push * sin(a),
          mist ? 2 + 2 * rand() : 0.35 + 0.35 * rand(),
        );
        phase.push(
          mist ? 0.28 + 0.5 * rand() : 0.006 + 0.02 * rand() ** 2,
          rand(),
        );
      }
      steam.push([
        fx,
        foot - 0.1,
        fz,
        smoke("fallmist", {
          mouth: 1.1 * width + 0.7,
          height: Math.min(6, 0.42 * (top - foot)),
          towards: 90 - turn,
        }),
      ]);
    }
    for (const [recipe, x, z, lift, size] of smokes) {
      const base = smoke(recipe);
      steam.push([
        x,
        ground(x, z) + lift,
        z,
        smoke(recipe, { mouth: base.mouth * size, height: base.height * size }),
      ]);
    }
    const fill = (mesh, list, index) => {
      mesh.geometry.dispose();
      const g = (mesh.geometry = new T.BufferGeometry());
      for (const [name, v, n] of list)
        g.setAttribute(name, new T.Float32BufferAttribute(v, n));
      if (index) g.setIndex(index);
    };
    fill(
      sheet,
      [
        ["position", P, 3],
        ["uv", U, 2],
        ["fall", F, 4],
        ["way", W, 4],
        ["lit", L, 3],
      ],
      I,
    );
    fill(spray, [
      ["position", drops, 3],
      ["launch", launch, 4],
      ["sizePhase", phase, 2],
    ]);
    plot.userData.steam = steam;
    plot.userData.fixtures = [];
    for (let i = 0; i < (lamps?.length ?? 0); i += LAMP) {
      const [x, y, z, reach, r, g, b] = lamps.subarray(i, i + LAMP);
      // Thin smoke takes a third of what the sand beside the fire gets.
      plot.userData.fixtures.push([
        x,
        y,
        z,
        0.34 * r,
        0.34 * g,
        0.34 * b,
        1 / (reach * reach),
      ]);
    }
    air(steam.length ? new Map([["air", plot]]) : new Map());
    show();
  }
  return { root, set };
}
