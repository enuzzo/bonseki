// The pictures on the tubes of an arcade. The solid scene is painted only when
// something in it changes, so these live in the layer that is drawn on every
// frame, as the steam does, a hair in front of the glass that they cover.
import * as T from "three";
import { arcade, GAMES, RATE, TALL, WIDE } from "./arcade-games.mjs";

const AWAKE = 30; // metres beyond which the games wait
const N = 8;

// The bulge of `screen` in game-cabinets.mjs, two millimetres farther out.
function tubes(rows) {
  const position = [],
    at = [],
    index = [];
  for (const [x, y, z, rx, rz, game] of rows) {
    const first = position.length / 3;
    for (let j = 0; j <= N; j++)
      for (let i = 0; i <= N; i++) {
        const u = (2 * i) / N - 1,
          v = (2 * j) / N - 1,
          a = u * 0.302,
          out = 0.13 - 0.031 * u * u - 0.028 * v * v - 0.011 * v;
        position.push(
          x + a * rx - out * rz,
          y + v * 0.261,
          z + a * rz + out * rx,
        );
        at.push(u, v, game);
      }
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const k = first + j * (N + 1) + i;
        index.push(k, k + 1, k + N + 2, k, k + N + 2, k + N + 1);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("at", new T.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}

export function arcadeScreens(root, un) {
  const rooms = new Map();
  let machine, picture, material, last;

  function start() {
    machine = arcade();
    picture = new T.DataArrayTexture(machine.bytes, WIDE, TALL, GAMES);
    picture.colorSpace = T.SRGBColorSpace;
    picture.generateMipmaps = true;
    picture.minFilter = T.LinearMipmapLinearFilter;
    picture.magFilter = T.LinearFilter;
    picture.anisotropy = 4;
    picture.needsUpdate = true;
    material = new T.ShaderMaterial({
      uniforms: { ...un, games: { value: picture } },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: `
      attribute vec3 at;
      varying vec3 tube,place;
      void main(){
        tube=at;
        vec4 w=modelMatrix*vec4(position,1.);
        place=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
      fragmentShader: `
      precision highp sampler2DArray;
      uniform sampler2DArray games;
      uniform sampler2D zbuf;
      uniform mat4 clipToGround;
      uniform vec2 res;
      uniform float day,litRooms,lanterns,inspect;
      varying vec3 tube,place;
      void main(){
        if(inspect>.5)discard;
        vec2 uv=gl_FragCoord.xy/res;
        vec4 q=clipToGround*vec4(vec3(uv,texture2D(zbuf,uv).r)*2.-1.,1.);
        float mine=distance(place,cameraPosition);
        if(distance(q.xyz/q.w,cameraPosition)<mine-.012-.0025*mine)discard;
        // The picture stops short of the rounded corners.
        vec2 p=tube.xy*(1.055+dot(tube.xy,tube.xy)*.025);
        vec2 dots=vec2(p.x*.5+.5,.5-p.y*.5)*vec2(${WIDE}.,${TALL}.);
        // Crisp dots up close, a plain average from afar.
        vec2 w=max(fwidth(dots),1e-4),f=fract(dots)-.5;
        vec2 sharp=floor(dots)+.5+clamp(f/min(w,1.),-.5,.5)*.999;
        sharp=mix(sharp,dots,smoothstep(.5,1.,max(w.x,w.y)));
        vec3 c=texture(games,vec3(sharp/vec2(${WIDE}.,${TALL}.),tube.z)).rgb;
        float near=1.-smoothstep(.22,.5,w.y);
        c*=1.-.34*near*smoothstep(.1,.5,abs(f.y));
        c*=mix(vec3(1.),.8+.55*max(vec3(0.),cos(6.2832*(dots.x-vec3(0.,.333,.667)))),.5*(1.-smoothstep(.12,.3,w.x)));
        // The tube is darker in its corners, and its phosphor spreads a little.
        float corner=pow(abs(p.x),7.)+pow(abs(p.y),7.);
        float shown=1.-smoothstep(1.05,1.4,corner);
        c*=step(max(abs(p.x),abs(p.y)),1.);
        float power=.3+1.35*litRooms*lanterns*(.035+.965*(1.-smoothstep(.015,.87,day)));
        c=c*power*(1.-.3*dot(tube.xy,tube.xy)*.5)+vec3(.012,.012,.02)*power;
        gl_FragColor=vec4(c,shown);
        #include <colorspace_fragment>
      }`,
    });
  }

  function play(renderer, scene, camera) {
    const now = un.time.value;
    last ??= now;
    if (
      camera.position.distanceTo(
        this.worldCentre
          .copy(this.geometry.boundingSphere.center)
          .applyMatrix4(this.matrixWorld),
      ) > AWAKE
    )
      return;
    const due = Math.floor((now - last) * RATE);
    if (due === 0) return;
    // After a pause the game goes on from where it was.
    last = due < 0 || due > 4 ? now : last + due / RATE;
    machine.step(due < 0 || due > 4 ? 1 : due);
    picture.needsUpdate = true;
  }

  return function refresh(plots) {
    for (const [id, room] of rooms)
      if (plots.get(id)?.userData.games !== room.rows) {
        root.remove(room);
        room.geometry.dispose();
        rooms.delete(id);
      }
    for (const [id, obj] of plots) {
      const rows = obj.userData.games;
      if (!rows) continue;
      let room = rooms.get(id);
      if (!room) {
        if (!machine) start();
        room = new T.Mesh(tubes(rows), material);
        room.rows = rows;
        room.worldCentre = new T.Vector3();
        room.layers.set(1);
        room.renderOrder = 4;
        room.raycast = () => {};
        room.onBeforeRender = play;
        root.add(room);
        rooms.set(id, room);
      }
      room.position.copy(obj.position);
      room.rotation.copy(obj.rotation);
      room.updateMatrixWorld(true);
    }
  };
}
