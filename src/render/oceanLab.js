import {
  distances,
  layPlate,
  plate,
  plateUniforms,
  sunAim,
  sunReach,
  travelSize,
} from "../land/plate.mjs";
import { glowLayers, glowMap } from "./contact.mjs";
import { mineralPhase } from "../land/mineral-phase.mjs";
import { waterfall } from "../water/waterfall";
import { labTitle, onPages } from "../app/version.mjs";
import { bozza } from "../visit/bozza.mjs";
import { pathTool } from "../app/path-tool";
import { pathObstacles } from "../streets/ways.mjs";
import { floatingGarden } from "../plants/watergarden.js";
import { lilyLeaf, waterFlower } from "../plants/watergarden.mjs";
import { ribbonRosette } from "../reef/eelgrass.mjs";
import { crushed } from "../land/striation";
import { litPlane } from "./lit-plane";
import { lampLit, lampShadow, lampUniforms, setLamps } from "./lamps.js";
import { rockFace } from "./rock-face.js";
import { caveRoof } from "./cave.js";
import { foliage } from "../plants/scrub.js";
import { showProps } from "../props/props.js";
import { littleTrain } from "../props/train.js";
import { dryHulls } from "../water/hulls.js";
import { swimmers } from "../life/waterlife";
import { annualFall } from "../plants/petals";
import { snowfall } from "../weather/snowfall";
import { precipitation, rainPower } from "../weather/rainfall";
import { splashes } from "../weather/splashes.js";
import { crowd } from "../people/people.js";
import { snowSurvey } from "../weather/winter";
import { snowpack } from "../weather/snowpack.js";
import { houseTool } from "../app/house-tool";
import { settlement } from "../buildings/village";
import { interiors } from "../buildings/rooms.js";
import { surfaces } from "./surfaces.js";
import { noPlant } from "../streets/lot.mjs";
import { hitGround, liveHeight } from "./ground-ray.mjs";
import { plantTool } from "../app/plant-tool";
import { meadow } from "../plants/meadow.mjs";
import { smallPlants } from "../plants/undergrowth.mjs";
import { canopyLight, solarDepth, cacheSunFraction } from "./canopyLight";
import { nearShade } from "./ambient";
import { pebbleTexture } from "../land/pebble-light.mjs";
import { coast } from "../land/pebble-index.mjs";
import { footShadows } from "./foot-shadows";
import { treeOutline, crownBoxes } from "../plants/tree-envelope.mjs";
import { treeStart, treeForms } from "../plants/arboretum.mjs";
import { arbor } from "../plants/arbor";
import { treeGeometry } from "../plants/tree.mjs";
import { movingLeaves } from "../weather/wind";
import { rockOf } from "../land/lithology.mjs";
import { rockBlock } from "../land/crag.mjs";
import { herbarium } from "../plants/herbarium";
import { cutMaterial } from "../land/section";
import { sediment, sedimentSize } from "../land/sediment.mjs";
import { shingle } from "../land/shingle.mjs";
import { currentMap } from "../water/trace";
import { wakeMap } from "../water/eddy.mjs";
import { seaState } from "../water/seaState.mjs";
import { cameraHand } from "../app/panning";
import { walker } from "../app/walking.mjs";
import { coaster } from "../app/coasting.mjs";
import { dunePlants } from "../plants/dunes";
import { copyWithSwash } from "../water/swash";
import { riverReader } from "../water/river.mjs";
import { throughWater } from "../water/refraction.mjs";
import { mossDetails } from "../plants/moss-detail";
import { bankDetails } from "../water/waterline";
import { studioShadow } from "./plinth";
import {
  stand,
  near,
  nearPlane,
  setLensRange,
  far,
  optics,
  closest,
  angleAt,
  macroStart,
  zoomDistance,
  lateralStep,
} from "./optics.mjs";
import { mouths } from "../streets/railway.mjs";
import { elevation } from "../land/bathymetry.mjs";
import { glare } from "../streets/glare.js";
import { blueHour, daylight, tiltDaylight } from "./daylight.mjs";
import { projectLight } from "./lightfield.js";
import { floorLight } from "./lightfield.mjs";
import { swellPatterns } from "../water/foam-film.mjs";
import { foamField } from "../water/froth";
import { miniatureLens } from "./lens";
import { airOver } from "./weather.mjs";
import { tallFall } from "../water/tall-fall.js";
import { bounce } from "./bounce.js";
import { cavesOf } from "../land/cave.mjs";
import { backdrop } from "./backdrop.js";
import { loadFilm, lookOf, neutral } from "./film.mjs";
import { palmLeaf, palmStem } from "../plants/canopy.mjs";
import { palmSurface } from "../plants/palm-surface";
import {
  preference,
  previewClock,
  publishCadence,
  cadenceWindow,
  quality,
} from "../app/governor.mjs";
import { gpuClock } from "./gpu-clock.mjs";
import { substrate } from "../land/substrate";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { launch } from "../boat/boat";
import { reef, pebble, riverStone } from "../reef/reef.mjs";
import { reefPart } from "../reef/reef-sites.mjs";
import { reefSurface } from "../reef/reef-surface.js";
import { depthChart, solidForms } from "../water/soundings.mjs";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { OceanSim, defaultOceanParams } from "../ultra/water/OceanSim";

import { surface, stone, cobbles, tactile, blockMaterial } from "./material";
const { cos, sin, PI, hypot, exp, min, max } = Math;
// A little veiling light from the brightest painted letters and lamp faces.
// Extract AFTER contact shadows and filter the static film only on a repaint.
// The diffusion radius is a fraction of the frame, independent of resolution.
function glowFilm() {
  let film;
  const uniforms = {
    recording: { value: null },
    pixel: { value: new T.Vector2() },
  };
  const lens = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `uniform vec2 pixel;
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
    }`,
    }),
  );
  lens.frustumCulled = false;
  return function expose(renderer, view, recording, w, h) {
    if (!recording) {
      if (film) {
        film.dispose();
        film = null;
        uniforms.recording.value = null;
      }
      return null;
    }
    film ??= new T.WebGLRenderTarget(1, 1, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    });
    film.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
    uniforms.recording.value = recording;
    uniforms.pixel.value.set(1 / w, 1 / h);
    renderer.setRenderTarget(film);
    renderer.render(lens, view);
    return film.texture;
  };
}

export function oceanLab(
  initial,
  change,
  opening = null,
  selectWay = null,
  report = null,
) {
  if (!onPages) document.title = labTitle;
  const canvas = document.querySelector("canvas"),
    r = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
  if (
    !r.extensions.has("EXT_color_buffer_float") ||
    !r.extensions.has("OES_texture_float_linear")
  )
    throw Error("Serve WebGL2 con texture float filtrabili.");
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(24, 1, near, far),
    ctl = new OrbitControls(camera, canvas);
  ctl.minDistance = closest;
  ctl.zoomToCursor = true;
  const af = new T.Vector2(0.5, 0.5);
  let desired = 0;
  // A continuous dolly along the picked ray. The point under the pointer
  // projects to the same pixel throughout. Touch pinch uses OrbitControls.
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const scale =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
      if (!desired && !closeUp && ctl.getDistance() >= macroStart) {
        // A click on a branch can be metres in front of the orbit centre.
        // Slide only the pivot while the lens still has its original field.
        const depth = photograph.pinnedDepth();
        if (depth > 0) {
          const axial = T.MathUtils.clamp(depth, macroStart, ctl.maxDistance);
          ctl.target.sub(camera.position).setLength(axial).add(camera.position);
        }
      }
      desired = zoomDistance(
        camera.aspect,
        desired || ctl.getDistance(),
        Math.exp(e.deltaY * scale * (e.ctrlKey ? 0.005 : 0.00085)),
        s.macro,
        ctl.maxDistance,
      );
      if (closeUp) af.set(0.5, 0.5);
      else {
        af.set(e.clientX / innerWidth, 1 - e.clientY / innerHeight);
        photograph.lockOn(af);
      }
    },
    { capture: true, passive: false },
  );
  const touches = new Map();
  function trackGesture(e) {
    if (e.type === "pointerdown") {
      desired = 0;
      if (!api.tool && !api.place && !reveal && e.button !== 0)
        af.set(0.5, 0.5);
    }
    if (e.pointerType !== "touch") return;
    if (e.type === "pointerup" || e.type === "pointercancel") {
      touches.delete(e.pointerId);
      return;
    }
    if (e.type === "pointerdown" || touches.has(e.pointerId))
      touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size !== 2 || closeUp || api.tool || api.place || reveal)
      return;
    const [a, b] = touches.values();
    af.set(
      (a[0] + b[0]) / (2 * innerWidth),
      1 - (a[1] + b[1]) / (2 * innerHeight),
    );
  }
  for (const name of [
    "pointerdown",
    "pointermove",
    "pointerup",
    "pointercancel",
  ])
    canvas.addEventListener(name, trackGesture, true);
  function dolly(dt) {
    if (!desired) return;
    const d = ctl.getDistance(),
      gap = desired - d;
    const step = Math.abs(gap) < 0.016 ? gap : gap * (1 - Math.exp(-16 * dt));
    const arm = camera.position.clone().sub(ctl.target).normalize();
    const z = closeUp ? 0 : photograph.pinnedDepth();
    const current = Math.tan((camera.fov * Math.PI) / 360);
    const next = angleAt(camera.aspect, d + step, s.macro);
    const v = new T.Vector3((2 * af.x - 1) * camera.aspect, 2 * af.y - 1, 0)
      .multiplyScalar(lateralStep(z || d, step, current, next))
      .applyQuaternion(camera.quaternion);
    camera.position.addScaledVector(arm, step).add(v);
    ctl.target.add(v);
    // Rebase the orbit centre on the set, keeping the optical axis unchanged.
    if (
      !closeUp &&
      !z &&
      arm.y > 0.14 &&
      d + step >= macroStart &&
      d >= macroStart
    ) {
      const offset = T.MathUtils.clamp(
        (ctl.target.y - s.level) / arm.y,
        macroStart - (d + step),
        ctl.maxDistance - (d + step),
      );
      ctl.target.addScaledVector(arm, -offset);
      desired = T.MathUtils.clamp(
        desired + offset,
        ctl.minDistance,
        ctl.maxDistance,
      );
    }
    if (!closeUp && camera.position.y < s.level + 0.55) {
      const lift = s.level + 0.55 - camera.position.y;
      camera.position.y += lift;
      ctl.target.y += lift;
    }
    ctl.update();
    if (step === gap || Math.abs(ctl.getDistance() - desired) < 0.001)
      desired = 0;
  }
  ctl.maxPolarAngle = PI * 0.499;
  // What depends on the plate and not on what is built upon it.
  function slab(p) {
    const g = new T.PlaneGeometry(p.width, p.length, p.nx - 1, p.nz - 1);
    g.rotateX(-PI / 2);
    const paint = new Float32Array(p.size * 4);
    g.setAttribute("pigment", new T.BufferAttribute(paint, 4));
    g.setAttribute(
      "channelWear",
      new T.BufferAttribute(new Uint8Array(p.size), 1, true),
    );
    return g;
  }
  function cutFace(p, i) {
    const [side, cells, out] =
      i % 2 ? [p.length, p.nz - 1, p.hx] : [p.width, p.nx - 1, p.hz];
    const g = new T.PlaneGeometry(side, 1, cells, 1)
      .translate(0, -0.5, out)
      .rotateY((i * PI) / 2);
    const paint = new Float32Array(g.attributes.position.count * 4);
    g.setAttribute("edgePaint", new T.BufferAttribute(paint, 4));
    return g;
  }
  function fill(tex, data, width, height) {
    if (tex.image.width !== width || tex.image.height !== height) tex.dispose();
    tex.image = { data, width, height };
    tex.needsUpdate = true;
  }
  function frameSun() {
    const reach = sunReach(ground),
      k = max(1, reach / 45);
    const { mapSize } = sun.shadow,
      view = sunView;
    view.left = view.bottom = -(view.right = view.top = reach);
    view.far = 170 * k;
    view.updateProjectionMatrix();
    const side = min(4096, r.capabilities.maxTextureSize, 2048 * Math.ceil(k));
    if (mapSize.x !== side) {
      mapSize.set(side, side);
      sun.shadow.map.setSize(side, side);
    }
    const away = distances(ground);
    ctl.maxDistance = (stand / 0.65) * away;
    camera.far = far * away;
    camera.updateProjectionMatrix();
    setLensRange(un.lensRange.value, camera);
    airborne();
  }
  // A street under deep snow is small, and its flakes are seen near a lamp only.
  function airborne(deep = false) {
    drops.setDrawRange(
      0,
      Math.round(
        deep
          ? min(flock, 3.4 * flock * ground.share)
          : flakes * min(4, ground.share),
      ),
    );
  }
  // Another plate under the same scene. The next rebuild gives it its relief.
  function lay(p) {
    ground = p;
    layPlate(un, p);
    for (const mesh of [bed, top]) {
      mesh.geometry.dispose();
      mesh.geometry = slab(p);
    }
    ({ pigment, channelWear, position: positions } = bed.geometry.attributes);
    face.level();
    bases = new Float32Array(p.size);
    for (let i = 0; i < 4; i++) {
      sides.children[i].geometry.dispose();
      sides.children[i].geometry = soil.children[i].geometry = cutFace(p, i);
    }
    const nodes = [shoreTex, un.flow.value, un.modes.value];
    if (un.cascades.value) nodes.push(un.cascades.value);
    for (const tex of nodes)
      fill(tex, new Float32Array(p.size * 4), p.nx, p.nz);
    const side = travelSize(p);
    fill(travelTex, new Float32Array(side * side * 4), side, side);
    // Answers still on their way belong to the plate that has gone.
    coastID++;
    stream = null;
    basinMap = null;
    solids = null;
    stamped = null;
    baseKey = "";
    frameSun();
  }
  const sim = new OceanSim(r, defaultOceanParams());
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    type: T.HalfFloatType,
  });
  const reflection = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    samples: 4,
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  // Layer 3 contains the solid buildings and street furniture, without
  // the depth primer or the glass. The asphalt mirror is allocated only
  // for a wet paved route, at a fraction of the display resolution.
  let pavement = null;
  const diffuseNeon = glowFilm();
  const shelterLight = nearShade(target);
  const mirrorCamera = camera.clone(),
    mirrorTarget = new T.Vector3();
  const above = [new T.Plane(new T.Vector3(0, 1, 0), 0)];
  // Four uncorrelated channels for moving ripples and foam. Mipmaps filter
  // detail smaller than a pixel when the entire diorama is in frame.
  let noiseSeed = 679;
  const noiseMap = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 * 4 }, () => {
      noiseSeed = (Math.imul(noiseSeed, 1664525) + 1013904223) >>> 0;
      return noiseSeed >>> 24;
    }),
    256,
    256,
  );
  noiseMap.wrapS = noiseMap.wrapT = T.RepeatWrapping;
  noiseMap.magFilter = T.LinearFilter;
  noiseMap.minFilter = T.LinearMipmapLinearFilter;
  noiseMap.generateMipmaps = true;
  noiseMap.needsUpdate = true;
  const seated = footShadows(target, noiseMap);
  const fine = new T.DataTexture(shingle(), 512, 512);
  fine.wrapS = fine.wrapT = T.RepeatWrapping;
  fine.magFilter = T.LinearFilter;
  fine.minFilter = T.LinearMipmapLinearFilter;
  fine.generateMipmaps = true;
  fine.needsUpdate = true;
  const dark = new Uint8Array(256 * 256);
  const blackCell = new Uint8Array(4);
  const canopyGlow = new T.Data3DTexture(blackCell, 1, 1, 1);
  canopyGlow.minFilter = canopyGlow.magFilter = T.LinearFilter;
  canopyGlow.needsUpdate = true;
  const spillTex = new T.DataTexture(dark, 256, 256, T.RedFormat);
  spillTex.minFilter = spillTex.magFilter = T.LinearFilter;
  spillTex.needsUpdate = true;
  const pebbleShade = pebbleTexture();
  let ground = plate(initial);
  const contactTex = new T.DataTexture(null, 1, 1, T.RedFormat);
  contactTex.magFilter = T.LinearFilter;
  contactTex.minFilter = T.LinearMipmapLinearFilter;
  contactTex.generateMipmaps = true;
  const rootMat = new T.DataTexture(
    new Uint8Array(256 * 256),
    256,
    256,
    T.RedFormat,
  );
  rootMat.magFilter = T.LinearFilter;
  rootMat.minFilter = T.LinearMipmapLinearFilter;
  rootMat.generateMipmaps = true;
  rootMat.needsUpdate = true;
  const trackTex = new T.DataTexture(new Uint8Array(1), 1, 1, T.RedFormat);
  trackTex.magFilter = T.LinearFilter;
  trackTex.minFilter = T.LinearMipmapLinearFilter;
  trackTex.generateMipmaps = true;
  trackTex.needsUpdate = true;
  const un = Object.assign(plateUniforms(ground), lampUniforms());
  for (const [k, value] of Object.entries({
    noiseMap,
    seaPatterns: swellPatterns(noiseMap.image.data),
    mineralField: substrate(),
    slopes: crushed(),
    footMap: contactTex,
    clasts: pebbleShade.map,
    rootMat,
    trackMap: trackTex,
    showTrack: 0,
    graniteNearby: 0,
    hiddenSetts: Array.from({ length: 3 }, () => new T.Vector4(200, 200, 1, 0)),
    nightFilm: null,
    halation: 0,
    streetY: -100,
    pavingPass: 0,
    streetMirror: null,
    parkedAt: [0, 1].map(() => new T.Vector4()),
    parkedCount: 0,
    streetProject: new T.Matrix4(),
    streetWet: 0,
    spillMap: spillTex,
    streetGlow: canopyGlow,
    gravelMap: fine,
    sedimentMap: null,
    occlude: 1,
    wear: 0.61,
    grainPower: 1,
    greenBed: 0,
    reflectedLand: null,
    reflectedDepth: null,
    polarizer: 0,
    golden: 0,
    litRooms: 1,
    lanterns: 1,
    season: 0,
    blossom: 0.84,
    leafMass: 0.91,
    petalFilm: 0,
    snow: 0,
    falling: 0,
    flakes: 0.6,
    shore: null,
    travel: null,
    opaque: target.texture,
    zbuf: target.depthTexture,
    res: new T.Vector2(),
    lensRange: setLensRange(new T.Vector4(), camera),
    eye: new T.Vector3(),
    observer: camera.position,
    sun: new T.Vector3(),
    sky: new T.Color(),
    light: new T.Color(),
    water: new T.Color(),
    shallows: new T.Color(),
    absorb: new T.Vector3(),
    amber: 0,
    beam: 1,
    flux: 0,
    time: 0,
    amp: 1,
    spume: 1,
    airForce: 0,
    windSpeed: 0,
    beach: 0,
    clipToGround: new T.Matrix4(),
    refractBed: 1,
    openSide: 0,
    cloud: 0,
    rain: 0,
    rainMap: null,
    hydroField: null,
    cascades: null,
    hasCascade: 0,
    sea: 0,
    river: 0,
    lake: 0,
    shelter: 0,
    flow: nodeTexture(),
    modes: nodeTexture(),
    roughSea: 0,
    speed: 1,
    vortices: 0.7,
    riverHeight: 0,
    breeze: new T.Vector2(),
    inspect: 0,
    flowPhase: 0,
    drift: new T.Vector2(),
    driftSpeed: 0,
    waveMix: new T.Vector4(1, 0, 0, 0),
    biome: 0,
    coast: 0,
    // A sea cave: [x, z, direction inwards], [half width, depth, height of its floor].
    den: new T.Vector4(),
    denSize: new T.Vector3(),
    seed: 1,
    day: 1,
    // The hour as a lamp sees it: under a leaden sky a street lights up at noon.
    lampHour: 1,
    base: 0,
    d0: null,
    d1: null,
    d2: null,
    s0: null,
    s1: null,
    s2: null,
    s3: null,
  }))
    un[k] = { value };
  const shadePlants = canopyLight(r, un);
  const survey = snowSurvey(r, scene, un, (enabled) =>
    village.snowCover(enabled),
  );
  let resurvey = true,
    reshadow = true;
  const froth = foamField(r, un);
  const drawFlow = currentMap(r, un);
  const bed = new T.Mesh(slab(ground), stone(un));
  scene.add(bed);
  bed.receiveShadow = bed.castShadow = true;
  bed.material.shadowSide = T.DoubleSide;
  const terrainMaterial = bed.material;
  const contour = new T.ShaderMaterial({
    uniforms: un,
    vertexShader: `varying float h;void main(){h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying float h;uniform float sea;
 void main(){
 float z=h-sea;
 vec3 c=mix(vec3(.015,.083,.15),vec3(.12,.58,.59),smoothstep(-13.,.0,z));
 c=mix(c,vec3(.95,.83,.5),smoothstep(-.4,.15,z));
 c=mix(c,vec3(.39,.55,.24),smoothstep(0.,4.,z));
 float l=abs(fract(z+.5)-.5)/max(.0001,fwidth(z));
 c=mix(c,vec3(1.),(1.-smoothstep(.2,1.1,l))*.66*smoothstep(.002,.019,fwidth(z)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  });
  // A filtered sampling grid stays legible at the scale of the whole basin.
  const lines = new T.ShaderMaterial({
    uniforms: un,
    vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p;uniform float sea;
    void main(){
      vec2 uv=p.xz/1.6;
      vec2 d=abs(fract(uv+.5)-.5)/max(vec2(.001),fwidth(uv));
      float line=1.-smoothstep(.0,1.05,min(d.x,d.y));
      float h=p.y-sea;
      vec3 ground=mix(vec3(.006,.026,.041),vec3(.052,.19,.175),smoothstep(-2.,4.,h));
      vec3 grid=mix(vec3(.055,.15,.17),vec3(.7,.82,.59),smoothstep(-1.,1.,h));
      gl_FragColor=vec4(mix(ground,grid,.68*line),1.);
      #include <colorspace_fragment>
    }`,
  });
  let reveal = 0;

  const top = new T.Mesh(slab(ground), surface(un, false));
  top.frustumCulled = false;
  scene.add(top);
  const chute = waterfall(scene, un);
  const plunge = tallFall(scene, un, () => redraw());
  const sides = new T.Group();
  const soil = new T.Group();
  const solid = cutMaterial(un, tactile);
  scene.add(soil);
  for (let i = 0; i < 4; i++) {
    const g = cutFace(ground, i);
    const side = new T.Mesh(g, surface(un, true));
    side.frustumCulled = false;
    sides.add(side);
    const earth = new T.Mesh(g, solid);
    earth.frustumCulled = false;
    soil.add(earth);
  }
  scene.add(sides);
  const copy = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: un,
      depthFunc: T.AlwaysDepth,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: copyWithSwash,
    }),
  );
  copy.frustumCulled = false;
  copy.renderOrder = -999;
  scene.add(copy);
  const sky = new T.HemisphereLight(0xfffaff, 0x93aaad, 1.3),
    sun = new T.DirectionalLight(0xffebcc, 2.1);
  // The live foliage on film sees the same lighting as cached terrain.
  sky.layers.enable(1);
  sky.layers.enable(3);
  sun.layers.enable(3);
  sun.layers.enable(1);
  scene.add(sky, sun);
  r.shadowMap.enabled = true;
  r.shadowMap.autoUpdate = false;
  r.shadowMap.type = T.PCFShadowMap;
  sun.shadow.camera.near = 0.5;
  // Only regenerated after edits to the set or the direction of sunlight.
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.025;
  sun.shadow.bias = -0.000098;
  sun.shadow.radius = 1.26;
  const sunView = sun.shadow.camera,
    fromLamp = lampShadow(sun, un),
    daySun = { at: new T.Vector3(), power: 0 };
  // Whoever casts the shadows now: the sun, or after dark a lamp of the street.
  function castLight(s) {
    const lamp = fromLamp(un.lampHour.value < 0.5 && s.litRooms > 0);
    if (!lamp) {
      sun.position.copy(daySun.at);
      sun.target.position.set(0, sunAim(ground), 0);
      sun.target.updateMatrixWorld();
    }
    sun.intensity = lamp ? 0 : daySun.power;
    un.keyLight.value.setFromColor(sun.color).multiplyScalar(sun.intensity);
  }
  un.solarDepth = solarDepth(sun);
  // What fills the air: sun and sky as radiance, density and its height.
  un.solarMatrix = { value: sun.shadow.matrix };
  un.keyLight = { value: new T.Vector3() };
  un.fillLight = { value: new T.Vector3() };
  un.skyAbove = { value: new T.Vector3() };
  un.skyBelow = { value: new T.Vector3() };
  const secondLight = bounce(r, scene, un, sun);
  un.airShape = { value: new T.Vector4(0, 10, 0, 44) };
  const projectPool = projectLight(un, sun);
  sun.castShadow = true;
  const props = new T.Group();
  scene.add(props);
  const ring = new T.Mesh(
    new T.RingGeometry(0.97, 1, 72).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.85,
      depthTest: false,
      side: T.DoubleSide,
    }),
  );
  ring.visible = false;
  ring.renderOrder = 10;
  scene.add(ring);
  const drops = new T.BufferGeometry(),
    // Enough flakes for the air above four standard plates, and for a small one
    // where they are seen in the light of a lamp.
    flakes = 2300,
    flock = 64000,
    pts = new Float32Array(3 * flock);
  for (let i = 0; i < pts.length; i++)
    pts[i] = i % 3 === 1 ? Math.random() * 24 : Math.random() * 2 - 1;
  drops.setAttribute("position", new T.BufferAttribute(pts, 3));
  frameSun();
  const flurry = snowfall(drops, un);
  const annual = annualFall(scene, un, canvas);
  let grove = 0,
    solids,
    sentRock,
    sentPebble;
  const depths = depthChart();
  const shower = precipitation(scene, un);
  const spatter = splashes(scene, un);
  const dazzle = glare(scene, un);
  const lightUp = (place) =>
    dazzle(
      (place.parked ?? [])
        .filter(([which]) => which === "taxi")
        .map(([, x, z, turn]) => [x, footing(x, z), z, turn]),
    );
  scene.add(flurry);
  for (const mesh of [top, ...sides.children, copy, ring]) mesh.layers.set(1);
  let blocked = pathObstacles(initial),
    shelter = noPlant(initial.houses);
  // The furnished rooms are fetched when the first pane of glass needs them.
  const rooms = interiors(() => {
    dirty = true;
  });
  Object.assign(un, rooms.uniforms);
  const finish = surfaces(() => {
    dirty = true;
  });
  Object.assign(un, finish.uniforms);
  const village = settlement(scene, un, canvas, camera, rooms.load);
  const vessel = launch(
    scene,
    un,
    r,
    (x, z, guard) => blocked(x, z, guard),
    (passage) => shoreWorker.postMessage({ passage }, [passage.water.buffer]),
    () =>
      depths(
        shoreTex.image.data,
        coastID,
        solids,
        s.level,
        basinMap,
        ground.nx,
      ),
  );
  // Read only when measuring. No DOM/React work on an animation frame.
  Object.defineProperty(canvas, "vesselTravel", {
    get: vessel.travel,
    configurable: true,
  });
  const horizon = backdrop(() => {
    dirty = true;
  });
  un.backdrop = horizon.uniforms;
  Object.assign(un, horizon.mirror);
  const photograph = miniatureLens(r, un);
  // Only the workbench tries a look that is not one of the films.
  let trial = null;
  const projectShadow = studioShadow();
  let dirty = true,
    prev = "",
    s = initial,
    mask,
    painting = false,
    strokeTool = 0,
    pending = false,
    trail = [],
    last = null;
  let planting, builder, roads;
  let requestedPhoto = false,
    postcard = null;
  let closeUp = false,
    stream = null,
    flowClock = 0;
  let tap = null,
    focusFlash;
  let clearance = () => 0.55;
  let footing = () => 0;
  let walk = null;
  let glide = null;
  const hand = cameraHand(ctl, {
    hide() {
      planting?.hide();
      builder?.hide();
      roads?.hide();
      hideLanding();
      tap = null;
      ring.visible = false;
    },
    move() {
      if (closeUp) {
        closeUp = false;
        ctl.zoomToCursor = true;
      }
      af.set(0.5, 0.5);
    },
    depth: () => photograph.pinnedDepth(),
    freeHeight: () =>
      ctl.getDistance() < macroStart || photograph.pinnedDepth() > 0,
    bounds: () => [ground.hx + 1, s.level, clearance(), ground.hz + 1],
    shiftForTool: () => api.tool === 9,
    free: () => walk?.active,
    painting: () =>
      painting || planting?.active || builder?.active || roads?.active,
  });
  function autoFocus() {
    focusFlash?.cancel();
    photograph.pin(null);
    af.set(0.5, 0.5);
    canvas.dataset.focus = "auto";
  }
  // Pin only an intentional tap in orbit mode. Drags, pinch, paint and
  // boat placement must never change a locked point.
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      tap =
        e.isPrimary &&
        e.button === 0 &&
        !hand.active &&
        !api.tool &&
        !api.place &&
        !reveal &&
        !closeUp
          ? [e.pointerId, e.clientX, e.clientY]
          : null;
    },
    true,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (tap && hypot(tap[1] - e.clientX, tap[2] - e.clientY) > 4) {
        af.set(0.5, 0.5);
        tap = null;
      }
    },
    true,
  );
  canvas.addEventListener(
    "pointercancel",
    () => {
      tap = null;
    },
    true,
  );
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (
        tap &&
        tap[0] === e.pointerId &&
        !reveal &&
        !api.tool &&
        s.tilt &&
        !api.place &&
        hypot(tap[1] - e.clientX, tap[2] - e.clientY) <= 4
      ) {
        const { clientX, clientY } = e;
        focusFlash?.cancel();
        canvas.dataset.focus = "pending";
        photograph.pin(
          new T.Vector2(clientX / innerWidth, 1 - clientY / innerHeight),
          (valid) => {
            if (!valid) {
              autoFocus();
              return;
            }
            canvas.dataset.focus = "spot";
            const ring = document.querySelector(".focus-ring");
            ring.style.left = clientX + "px";
            ring.style.top = clientY + "px";
            focusFlash = ring.animate(
              [
                { transform: "scale(1.48)", opacity: 0 },
                { transform: "scale(1)", opacity: 1, offset: 0.26 },
                { opacity: 1, offset: 0.62 },
                { transform: "scale(.92)", opacity: 0 },
              ],
              { duration: 790, easing: "ease-out" },
            );
          },
        );
      }
      tap = null;
    },
    true,
  );
  glide = coaster(
    ctl,
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  walk = walker(ctl, {
    start() {
      autoFocus();
      closeUp = false;
      desired = 0;
      ctl.zoomToCursor = true;
    },
    room: () => [
      ground.hx,
      ground.hz,
      s.level + clearance(),
      s.level + Math.max(ground.hx, ground.hz) * 1.2,
    ],
    houses: () => s.houses,
    base: (x, z) => footing(x, z),
  });
  function reset() {
    walk.leave();
    glide.stop();
    photograph.cut();
    autoFocus();
    closeUp = false;
    ctl.target.set(0, -3.3, 0);
    camera.position
      .set(64, 100.3, -144)
      .multiplyScalar(Math.max(ground.width, ground.length) / 64)
      .add(ctl.target);
    af.set(0.5, 0.5);
    desired = 0;
    ctl.zoomToCursor = true;
    camera.updateProjectionMatrix();
    ctl.update();
    dirty = true;
  }
  function applyLens(anchor = false) {
    const d = ctl.getDistance(),
      f = angleAt(camera.aspect, d, s.macro);
    const fov = (2 * Math.atan(f) * 180) / PI;
    if (Math.abs(fov - camera.fov) < 1e-10) return;
    if (anchor && !closeUp) {
      // Pinch changes the camera position along the chosen ray. Account
      // for the additional optical change, which OrbitControls cannot know.
      const z = photograph.pinnedDepth() || d;
      const factor = z * (Math.tan((camera.fov * PI) / 360) - f);
      const v = new T.Vector3((af.x * 2 - 1) * camera.aspect, af.y * 2 - 1, 0)
        .multiplyScalar(factor)
        .applyQuaternion(camera.quaternion);
      camera.position.add(v);
      ctl.target.add(v);
      camera.updateMatrixWorld();
    }
    camera.fov = fov;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  ctl.addEventListener("change", () => {
    applyLens(touches.size === 2);
    dirty = true;
    const tight = ctl.getDistance() < stand * 0.78;
    if (canvas.hasAttribute("data-tight") !== tight)
      canvas.toggleAttribute("data-tight", tight);
  });
  const pace = previewClock(preference(), performance.now());
  const cost = gpuClock(r.getContext());
  let timed = false;
  const clearCost = () => {
    cost.reset();
    timed = false;
  };
  canvas.addEventListener("webglcontextlost", clearCost);
  canvas.addEventListener("webglcontextrestored", clearCost);
  let tier = pace.tier,
    budget;
  const activity = () => pace.input(performance.now());
  for (const type of [
    "pointerdown",
    "pointermove",
    "wheel",
    "keydown",
    "focus",
  ])
    window.addEventListener(type, activity, { passive: true, capture: true });

  // An explicit choice of fine edges wins. Only automatic MSAA is
  // negotiable. A PNG always uses the same sampling as the full preview.
  function edges() {
    const pixels = un.res.value.x * un.res.value.y;
    const automatic =
      pixels <= 3250000 &&
      (innerWidth > 800 || !matchMedia("(pointer:coarse)").matches);
    const fine = s.edges === 1 || (!s.edges && automatic && budget.autoSamples);
    const samples = fine && r.capabilities.maxSamples >= 4 ? 4 : 0;
    canvas.dataset.samples = String(samples);
    if (target.samples === samples) return;
    target.dispose();
    target.samples = samples;
    photograph.edges(samples);
    dirty = true;
  }
  function resize() {
    const a = innerWidth / innerHeight,
      f = angleAt(a, ctl.getDistance() || stand, s.macro);
    camera.aspect = a;
    camera.fov = (2 * Math.atan(f) * 180) / PI;
    camera.updateProjectionMatrix();
    budget = quality(tier, innerWidth, innerHeight, devicePixelRatio);
    canvas.dataset.preview = String(pace.mode);
    canvas.dataset.tier = String(tier);
    r.setPixelRatio(budget.ratio);
    r.setSize(innerWidth, innerHeight, false);
    r.getDrawingBufferSize(un.res.value);
    edges();
    target.setSize(un.res.value.x, un.res.value.y);
    reflection.setSize(
      Math.ceil(un.res.value.x * budget.mirror),
      Math.ceil(un.res.value.y * budget.mirror),
    );
    dirty = true;
  }
  window.addEventListener("resize", resize);
  resize();
  reset();
  if (opening) {
    camera.position.fromArray(opening.eye);
    ctl.target.fromArray(opening.target);
    af.fromArray(opening.anchor);
    if (opening.pin) {
      photograph.restore(opening.pin);
      canvas.dataset.focus = "spot";
    }
    ctl.update();
  }
  let stamped = null,
    baseKey = "";
  let { pigment, channelWear, position: positions } = bed.geometry.attributes;
  const palette = [0xffde9d, 0x514839, 0x4a691c, 0x948e84, 0].map(
    (c) => new T.Color(c),
  );
  let bases = new Float32Array(ground.size);
  const sculpting = () => painting && strokeTool !== 6;
  // Undo and redo retain the original arrays of coordinates. Only skip
  // the terrain revision when the two histories differ in pigment alone.
  function tintChange(a, b) {
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    for (let j = i; j < a.length; j++) if (a[j][4] !== 6) return false;
    for (; i < b.length; i++) if (b[i][4] !== 6) return false;
    return true;
  }
  function stamp([
    x,
    z,
    radius,
    dy,
    tool = 1,
    power = 0.48,
    soft = 0.72,
    alt = 0,
    ink = 0,
    level = 0,
  ]) {
    const original = tool === 5 ? positions.array.slice() : null;
    const { nx, nz, density } = ground;
    for (
      let j = max(0, Math.floor(ground.v(z - radius)));
      j <= min(nz - 1, ground.v(z + radius));
      j++
    )
      for (
        let i = max(0, Math.floor(ground.u(x - radius)));
        i <= min(nx - 1, ground.u(x + radius));
        i++
      ) {
        let k = j * nx + i;
        const dist = hypot(ground.x(i) - x, ground.z(j) - z) / radius;
        if (dist >= 1) continue;
        const f = 1 - T.MathUtils.smoothstep(dist, 1 - max(0.001, soft), 1);
        const y = positions.getY(k);
        if (tool === 6) {
          const color = palette[ink],
            a = f * min(1, power * 1.7);
          const old = pigment.getW(k),
            opacity = ink === 4 ? old * (1 - a) : a + old * (1 - a);
          const blend = ink === 4 ? 0 : a / max(0.0001, opacity);
          pigment.setXYZW(
            k,
            T.MathUtils.lerp(pigment.getX(k), color.r, blend),
            T.MathUtils.lerp(pigment.getY(k), color.g, blend),
            T.MathUtils.lerp(pigment.getZ(k), color.b, blend),
            opacity,
          );
          continue;
        }
        if (tool === 4) dy = (alt - y) * power;
        if (tool === 5) {
          let sum = 0,
            count = 0;
          for (let v = max(0, j - 3); v <= min(nz - 1, j + 3); v++)
            for (let u = max(0, i - 3); u <= min(nx - 1, i + 3); u++) {
              sum += original[(v * nx + u) * 3 + 1];
              count++;
            }
          dy = (sum / count - y) * power;
        }
        if (tool === 3) dy = min(0, level - 1.6 - y) * power;
        const value = T.MathUtils.clamp(y + dy * f, -28, 14);
        positions.setY(k, value);
        shoreTex.image.data[4 * k] = value - s.level;
      }
    if (tool === 6) pigment.needsUpdate = true;
    else {
      positions.needsUpdate = true;
      resurvey = true;
    }
    dirty = true;
  }
  const shoreWorker = new Worker(
    new URL("../water/shore.worker.js", import.meta.url),
    { type: "module" },
  );
  // Loading the terrain is asynchronous even on first open. If the worker
  // cannot load, give the visitor a reason instead of showing an empty set.
  function shoreFailure() {
    shoreFailed = true;
    canvas.dataset.population = "error";
    r.setAnimationLoop(null);
    shoreWorker.terminate();
    clearTimeout(bakeTimer);
    report?.(
      "Non è stato possibile aggiornare il terreno. Ricarica la pagina per riprovare.",
    );
  }
  shoreWorker.onerror = shoreWorker.onmessageerror = shoreFailure;
  let shoreFailed = false,
    coastID = 0,
    bakeTimer;
  function nodeTexture() {
    return fieldTexture(ground.nx, ground.nz);
  }
  function fieldTexture(cols, rows = cols) {
    const tex = new T.DataTexture(
      new Float32Array(cols * rows * 4),
      cols,
      rows,
      T.RGBAFormat,
      T.FloatType,
    );
    tex.minFilter = tex.magFilter = T.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }
  const shoreTex = nodeTexture(),
    travelTex = fieldTexture(travelSize(ground));
  let basinMap = null,
    audibleFalls = [];
  const waterY = (i) => s.level + (basinMap?.[4 * i] ?? 0);
  const laid = () => ground;
  const localLevel = liveHeight(waterY, laid);
  un.shore.value = shoreTex;
  un.travel.value = travelTex;
  let boulders = [];
  function refreshWakes(flow) {
    const { active, altered } = wakeMap(
      shoreTex.image.data,
      flow,
      boulders,
      ground,
    );
    canvas.dataset.wakes = String(active);
    canvas.dataset.wakeCells = String(altered);
    shoreTex.needsUpdate = true;
  }
  shoreWorker.onmessage = ({ data }) => {
    if (data.passage) {
      vessel.receive(data.passage);
      return;
    }
    if (data.population) {
      receivePopulation(data.population);
      return;
    }
    if (data.id !== coastID) return;
    if (data.flow) {
      canvas.dataset.flow = "ready";
      un.flow.value.image.data = data.flow;
      refreshWakes(data.flow);
      un.flow.value.needsUpdate = true;
      flowClock = 0;
      stream = riverReader((batch, recycle) => {
        shoreWorker.postMessage(
          { id: coastID, batch, recycle },
          recycle ? [recycle.buffer] : [],
        );
      });
    }
    if (data.frame) {
      stream?.accept(data.frame);
      return;
    }
    canvas.dataset.coast = "ready";
    travelTex.image.data = data.travel;
    travelTex.needsUpdate = true;
  };
  function updateRim() {
    for (const side of sides.children) {
      const { position, edgePaint } = side.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const k = ground.node(position.getX(i), position.getZ(i));
        edgePaint.copyAt(i, pigment, k);
      }
      edgePaint.needsUpdate = true;
    }
  }
  let lowest = 0,
    entire = null;
  // Where a railway goes underground the ground has a hole.
  function openMouths() {
    const g = bed.geometry;
    if (entire?.g !== g) entire = { g, whole: g.index.array, holed: false };
    const open = mouths(
      s.railway,
      ground,
      (i) => positions.getY(i),
      entire.whole,
    );
    if (open || entire.holed)
      g.setIndex(new T.BufferAttribute(open ?? entire.whole, 1));
    entire.holed = !!open;
  }
  function rebuild() {
    // At pointerup the brush has already written the exact mesh. Replaying
    // the whole edit log and recomputing the mountain here used to stall a frame.
    if (stamped !== s.marks || baseKey !== prev) {
      const newShape = baseKey !== prev;
      pigment.array.fill(0);
      pigment.needsUpdate = true;
      for (let i = 0; i < positions.count; i++) {
        if (newShape)
          bases[i] = elevation(s, positions.getX(i), positions.getZ(i));
        positions.setY(i, bases[i]);
      }
      for (const mark of s.marks) stamp(mark);
      baseKey = prev;
    }
    stamped = null;
    const p = bed.geometry.attributes.position;
    let high = -100,
      low = 100;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i);
      high = max(high, y);
      low = min(low, y);
      p.setY(i, y);
    }
    p.needsUpdate = true;
    resurvey = true;
    bed.geometry.computeVertexNormals();
    bed.geometry.computeBoundingSphere();
    openMouths();
    lowest = low;
    un.base.value = low - (s.slice ?? 1.6);
    const field = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++)
      shoreTex.image.data[4 * i] = field[i] = p.getY(i) - s.level;
    shoreTex.needsUpdate = true;
    stream = null;
    for (const tex of [un.modes.value, un.flow.value]) {
      tex.image.data.fill(0);
      tex.needsUpdate = true;
    }
    canvas.dataset.flow = s.type === 4 ? "pending" : "off";
    coastID++;
    clearTimeout(bakeTimer);
    // Discard the previous coastline before seeding foam on the new mesh.
    // Otherwise an old breaker remains imprinted for a few seconds on land.
    travelTex.image.data.fill(0);
    travelTex.needsUpdate = true;
    const needsShore = (high > s.level && low <= s.level) || s.type === 4;
    canvas.dataset.coast = high > s.level && low <= s.level ? "pending" : "off";
    if (needsShore) {
      const id = coastID;
      bakeTimer = setTimeout(
        () =>
          shoreWorker.postMessage(
            {
              id,
              field,
              size: { width: s.width, length: s.length, pitch: s.pitch },
              seed: s.seed,
              river: s.type === 4,
              coast: high > s.level && low <= s.level,
            },
            [field.buffer],
          ),
        75,
      );
    }
    top.position.y = s.level;
    updateRim();
    if (!sculpting()) decorate();
    r.shadowMap.needsUpdate = !sculpting();
    dirty = true;
  }
  const forms = [
    pebble(10),
    meadow("aster"),
    ribbonRosette(),
    riverStone(1),
    riverStone(2),
    riverStone(3),
    reef(0, 2),
    reef(1, 3),
    reef(2, 1),
    meadow("sedge", true),
    palmLeaf(),
    meadow("fern"),
    palmStem(),
    dunePlants(false),
    dunePlants(true),
    ...Array.from({ length: 6 }, (_, i) => rockBlock(i)),
    reef(3, 4),
    reef(4, 5),
    ...Array.from({ length: treeForms }, (_, i) => treeGeometry(i)),
  ].map((g, i) => {
    if (i >= treeStart) return g;
    // Geometry is untextured. UV seams would prevent identical normals from sharing vertices.
    g.deleteAttribute("uv");
    if (g.index) return g;
    const compact = mergeVertices(g, 1e-5);
    g.dispose();
    return compact;
  });
  const reefBed = reefSurface(un);
  const gravelMat = cobbles(un);
  const rockMat = blockMaterial(un);
  const palmMat = palmSurface(un);
  const cacheBeam = (un.cacheBeam = { value: false });
  const leaves = movingLeaves(un);
  const leafMat = new T.MeshStandardMaterial({
    roughness: 0.71,
    side: T.DoubleSide,
    vertexColors: true,
  });
  const dress = (material) =>
    throughWater(
      lampLit(
        litPlane(cacheSunFraction(material, cacheBeam), un.solarDepth),
        un,
      ),
      un,
    );
  for (const material of [
    terrainMaterial,
    reefBed.material,
    gravelMat,
    leafMat,
    palmMat,
    rockMat,
  ])
    dress(material);
  const face = rockFace(scene, un, bed, dress, () => {
    dirty = true;
  });
  const roofing = caveRoof(scene, bed, dress);
  const pack = snowpack(scene, un, dress);
  // Something has landed after the place was on screen.
  const redraw = () => {
    dirty = true;
    // What has just arrived stops the rain and the snow like everything else.
    resurvey = true;
    pace.settle(performance.now());
  };
  const thicket = foliage(scene, un, dress, redraw, "scrub");
  const maquis = foliage(scene, un, dress, redraw, "maquis");
  const ivy = foliage(scene, un, dress, redraw, "ivy");
  const jungle = foliage(scene, un, dress, redraw, "jungle");
  const carpet = foliage(scene, un, dress, redraw, "creeper");
  const crowns = foliage(scene, un, dress, redraw, "canopy");
  const hulls = dryHulls(scene);
  // Pictures and programs of what has just arrived, wherever the camera looks.
  const scout = new T.PerspectiveCamera();
  scout.layers.enableAll();
  function prepare(pictures, meshes) {
    for (const t of pictures) r.initTexture(t);
    const old = r.getRenderTarget();
    r.setRenderTarget(target);
    for (const m of meshes) r.compile(m, scout, scene);
    r.setRenderTarget(old);
  }
  const belongings = showProps(scene, un, dress, redraw, prepare);
  const train = littleTrain(scene, un, belongings.kit, redraw);
  const people = crowd(scene, un, dress, belongings.matter, redraw);
  const boundsOf = (g) => {
    if (!g.boundingBox) g.computeBoundingBox();
    return [...g.boundingBox.min.toArray(), ...g.boundingBox.max.toArray()];
  };
  const extents = forms.map(boundsOf);
  for (let i = treeStart; i < forms.length; i++)
    extents[i].push(treeOutline(forms[i]));
  const roughShingle = forms.slice(3, 6);
  let tumbled = null;
  const rolled = [forms.slice(15, 21)];
  function chooseStone() {
    // The survey worker and the visible surface share these same vertices.
    const trio = coast(s)
      ? (tumbled ??= [1, 2, 3].map((id) => {
          const g = pebble(id, 3, 0.54);
          g.deleteAttribute("uv");
          const compact = mergeVertices(g, 1e-5);
          g.dispose();
          return compact;
        }))
      : roughShingle;
    if (forms[3] !== trio[0])
      trio.forEach((g, i) => {
        forms[3 + i] = g;
        extents[3 + i] = boundsOf(g);
      });
    const radius =
      s.bed === 3 || s.bed === 4 ? Math.round((s.round ?? 75) / 20) : 0;
    // The river rolls what lies in it. A cliff keeps its edges.
    const type = (rolled[radius] ??= Array.from({ length: 6 }, (_, i) =>
      rockBlock(i, i === 5 ? radius / 5 : 0.2),
    ));
    if (forms[15] === type[0]) return;
    type.forEach((g, i) => {
      forms[15 + i] = g;
      extents[15 + i] = boundsOf(g);
    });
  }
  const forest = forms.map(() => null);
  const canopy = arbor(scene, forms, forest, leaves, un, canvas);
  const verge = bankDetails(scene, un, canvas);
  const moss = mossDetails(scene, un, canvas);
  const fieldPlants = herbarium(scene, forms, forest, leaves.grass, un, canvas);
  const lilyForms = [lilyLeaf(), waterFlower()],
    pond = floatingGarden(scene, un, canvas, lilyForms);
  let liveFoliage = false,
    lastMirror = -Infinity;
  let generation = 0,
    populating = false,
    nextPopulation = null,
    havePopulation = false;
  function postPopulation(job) {
    if (shoreFailed) return;
    // Coalesce consecutive slider events. A stale packet must never overwrite
    // a newer brush stroke, an undo or a change of environment.
    if (populating) {
      nextPopulation = job;
      return;
    }
    populating = true;
    // Send at dispatch, not enqueue. A newer brush stroke can replace a
    // queued job before the worker has seen the first form or its new wear.
    if (sentRock !== forms[15] || sentPebble !== forms[3]) {
      job.solids = solidForms(forms);
      sentRock = forms[15];
      sentPebble = forms[3];
    }
    shoreWorker.postMessage({ population: job }, [job.grid.buffer]);
  }
  function decorate(garden = s.garden) {
    chooseStone();
    const grid = new Float32Array(positions.count);
    for (let i = 0; i < grid.length; i++) grid[i] = positions.getY(i);
    const job = {
      generation: ++generation,
      grid,
      extents,
      known: village.known(),
      bedRevision: coastID,
      s: { ...s, garden, marks: undefined },
    };
    canvas.dataset.population = "pending";
    canvas.dataset.cascade = s.springs?.length ? "pending" : "off";
    postPopulation(job);
  }
  function receivePopulation({ number, packet }) {
    populating = false;
    // The skin belongs to the whole catalogue. A superseded first
    // job still carries the only copy sent by this worker.
    if (packet.skin) reefBed.install(packet.skin);
    if (number === generation && !pending && !sculpting())
      usePopulation(packet);
    if (nextPopulation) {
      const job = nextPopulation;
      nextPopulation = null;
      if (job.generation === generation) postPopulation(job);
    }
  }
  function usePopulation({
    basin,
    exposure,
    tops,
    bank,
    ways,
    pads,
    flowers,
    packets,
    footprints,
    clasts,
    spill,
    glow,
    treeCount,
    planted,
    district,
    blocks,
    obstacles,
    boulders: stones,
    cliff,
    scrub: plants,
    ivy: strands,
    jungle: boughs,
    canopy,
    creeper,
    props: things,
    lamps,
    pack: snow,
  }) {
    face.set(cliff);
    roofing.set(s, ground);
    canvas.dataset.snowpack = String(pack.set(snow));
    airborne(!!snow);
    const lush = rockOf(s)?.lush;
    canvas.dataset.scrub = String(
      thicket.set(lush ? null : plants) + maquis.set(lush ? plants : null),
    );
    canvas.dataset.ivy = String(ivy.set(strands));
    canvas.dataset.jungle = String(jungle.set(boughs));
    carpet.set(creeper);
    crowns.set(canopy);
    canvas.dataset.props = String(belongings.set(things, s.houses));
    hulls.set(things, s.level);
    train.set(s.railway);
    // The road stays dry under a taxi, and its lamps light the rain in front.
    const taxis = (s.parked ?? []).filter(([which]) => which === "taxi");
    un.parkedCount.value = Math.min(taxis.length, un.parkedAt.value.length);
    un.parkedAt.value.forEach((v, i) => {
      const [, x, z, turn] = taxis[i] ?? [0, 0, 0, 0];
      v.set(x, z, Math.cos(turn), Math.sin(turn));
    });
    canvas.dataset.people = String(people.set(s.people, footing));
    lightUp(s);
    canvas.dataset.lamps = String(setLamps(un, lamps));
    castLight(s);
    canvas.dataset.rock = String((cliff?.mesh?.index.length ?? 0) / 3);
    grove++;
    if (exposure || basinMap) {
      if (exposure) channelWear.array.set(exposure);
      else channelWear.array.fill(0);
      channelWear.needsUpdate = true;
    }
    basinMap = basin?.map ?? null;
    audibleFalls = basin?.falls ?? [];
    plunge.set(s.cascades, s.smokes, footing, lamps, s.level);
    chute.set(audibleFalls, basinMap, (i) => positions.getY(i) - s.level);
    if (basin) {
      const tex = (un.cascades.value ??= nodeTexture());
      tex.image.data = basinMap;
      tex.needsUpdate = true;
    }
    un.hasCascade.value = basin ? 1 : 0;
    canvas.dataset.cascade = basin ? "ready" : "off";
    canvas.dataset.falls = String(basin?.falls.length ?? 0);
    canvas.dataset.discharge = String(basin?.outflow ?? 0);
    verge.set(bank);
    moss.set(packets);
    pond.set(pads, flowers);
    village.update(district, ways);
    if (!ways.cached)
      api.thresholds?.(
        ways.hasGranite ? ways.stops : null,
        ways.stones?.length ?? 0,
        ways.canal,
        ways.waterfront,
      );
    api.courtyards?.(
      ways.courtyard
        ? {
            sites: ways.courtyard.sites,
            trees: crownBoxes(packets, extents, treeStart),
          }
        : null,
    );
    seated.update(village.plots);
    canvas.dataset.guests = String(people.seat(village.plots));
    solids = tops;
    canvas.dataset.piers = String(ways.piers?.length ?? 0);
    resurvey = true;
    const terrain = shoreTex.image.data;
    for (let i = 0; i < obstacles.length; i++) {
      const k = i * 4;
      terrain[k + 1] = obstacles[i];
      terrain[k + 2] = terrain[k + 3] = 0;
    }
    shoreTex.needsUpdate = true;
    // A cached road packet keeps its original survey. If the last
    // lamp disappears, release the volume and sample a single dark cell.
    if (!ways.cached && (glow || canopyGlow.image.data !== blackCell)) {
      const [width, height] = glow ? glowMap(ground) : [1, 1];
      if (
        width !== canopyGlow.image.width ||
        height !== canopyGlow.image.height
      )
        canopyGlow.dispose();
      canopyGlow.image = {
        width,
        height,
        depth: glow ? glowLayers : 1,
        data: glow ?? blackCell,
      };
      canopyGlow.needsUpdate = true;
    }
    if (spillTex.image.data !== (spill ?? dark)) {
      const [cols, rows] = spill ? ground.map(256) : [256, 256];
      const format =
        spill?.length === 4 * cols * rows ? T.RGBAFormat : T.RedFormat;
      if (spillTex.format !== format) {
        spillTex.dispose();
        spillTex.format = format;
      }
      fill(spillTex, spill ?? dark, cols, rows);
    }
    pebbleShade.update(clasts);
    fill(contactTex, footprints, ...ground.map(1024));
    boulders = stones;
    canvas.dataset.outcrops = String(blocks);
    canvas.dataset.trees = String(treeCount);
    canvas.dataset.reeds = String((packets[2]?.colors.length ?? 0) / 3);
    canvas.dataset.planted = String(planted);
    liveFoliage = treeCount > 0 || smallPlants.some((i) => packets[i]);
    canvas.dataset.ground = smallPlants
      .map((i) => (packets[i]?.colors.length ?? 0) / 3)
      .join(",");
    if (s.type === 4 && stream) refreshWakes(un.flow.value.image.data);
    else canvas.dataset.wakes = canvas.dataset.wakeCells = "0";
    let size = 0;
    packets.forEach((g, i) => {
      let mesh = forest[i];
      if (!g) {
        if (mesh) {
          mesh.visible = false;
          mesh.count = mesh.userData.fullCount = mesh.userData.mirrorCount = 0;
        }
        return;
      }
      const count = g.colors.length / 3;
      size += count;
      if (mesh && i >= 3 && i <= 5 && mesh.geometry !== forms[i]) {
        props.remove(mesh);
        mesh.dispose();
        mesh.geometry.dispose();
        mesh = null;
      }
      if (!mesh || count > mesh.instanceMatrix.count) {
        if (mesh) {
          props.remove(mesh);
          mesh.dispose();
        }
        const reserve = Math.max(16, Math.ceil(count * 1.22));
        const material =
          i >= treeStart
            ? leaves.canopy
            : i === 10
              ? leaves.palm
              : i === 12
                ? palmMat
                : smallPlants.includes(i)
                  ? leaves.grass
                  : reefPart(i)
                    ? reefBed.material
                    : i >= 15
                      ? rockMat
                      : i >= 9 || i === 2
                        ? leafMat
                        : gravelMat;
        if (material === gravelMat) {
          // Release the old attribute before increasing its capacity.
          if (mesh) forms[i].dispose();
          forms[i].setAttribute(
            "cushion",
            new T.InstancedBufferAttribute(new Uint8Array(reserve), 1).setUsage(
              T.DynamicDrawUsage,
            ),
          );
        }
        mesh = new T.InstancedMesh(forms[i], material, reserve);
        if (i >= treeStart) mesh.customDepthMaterial = leaves.treeShadow;
        else if (i === 10) mesh.customDepthMaterial = leaves.palmShadow;
        else if (material === leaves.grass)
          mesh.customDepthMaterial = leaves.grassShadow;
        if (mesh.customDepthMaterial) {
          mesh.layers.set(1);
          mesh.layers.enable(2);
          if (material === leaves.grass) mesh.layers.disable(1);
        }
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.instanceColor = new T.InstancedBufferAttribute(
          new Float32Array(3 * reserve),
          3,
        ).setUsage(T.DynamicDrawUsage);
        // All generated objects are on the plate. A conservative bound
        // avoids scanning every matrix on each terrain change.
        mesh.boundingSphere = new T.Sphere(new T.Vector3(), 63);
        mesh.castShadow = mesh.receiveShadow = true;
        forest[i] = mesh;
        props.add(mesh);
      }
      mesh.visible = true;
      mesh.boundingSphere.radius = max(63, 1.4 * sunReach(ground));
      if (i >= 15 && i < 21) mesh.geometry = forms[i];
      mesh.count = mesh.userData.fullCount = count;
      mesh.userData.mirrorCount = g.dry;
      if (i === 9) mesh.userData.thresholds = g.thresholds;
      mesh.instanceMatrix.array.set(g.matrices);
      mesh.instanceColor.array.set(g.colors);
      if (mesh.material === gravelMat) {
        const mask = mesh.geometry.attributes.cushion;
        if (g.moss) mask.array.set(g.moss);
        else mask.array.fill(0, 0, count);
        mask.needsUpdate = true;
      }
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    });
    canvas.dataset.instances = String(size);
    canvas.dataset.population = "ready";
    if (onPages && !canvas.dataset.ready)
      window.dispatchEvent(new Event("bonseki-sviluppo"));
    havePopulation = true;
    canvas.dataset.generation = String(generation);
    dirty = true;
    r.shadowMap.needsUpdate = true;
  }

  function sync(next) {
    reshadow = true;
    const prior = s;
    s = next;
    api.state = s;
    if (
      !pending &&
      s.marks !== prior.marks &&
      Object.keys(s).every((k) => k === "marks" || s[k] === prior[k]) &&
      tintChange(prior.marks, s.marks)
    ) {
      if (stamped !== s.marks) {
        pigment.array.fill(0);
        pigment.needsUpdate = true;
        for (const mark of s.marks) if (mark[4] === 6) stamp(mark);
        updateRim();
      }
      stamped = null;
      dirty = true;
      return;
    }
    if (s.macro !== prior.macro) {
      applyLens(photograph.lockOn(af, Infinity));
    }
    if (api.tool === 8) builder?.sync();
    if (api.tool === 9) roads?.sync();
    if (prior.houses !== s.houses) shelter = noPlant(s.houses);
    if (prior.houses !== s.houses || prior.paths !== s.paths)
      blocked = pathObstacles(s);
    un.season.value = s.season ?? 0;
    un.blossom.value = (s.blossom ?? 84) * 0.01;
    un.leafMass.value = (s.leafMass ?? 91) * 0.01;
    un.petalFilm.value =
      s.landform === 5 && s.season === 1 ? (s.leafFall ?? 0) / 100 : 0;
    if (prior.blossom !== s.blossom || prior.leafMass !== s.leafMass)
      dirty = true;
    un.windSpeed.value = s.wind;
    un.snow.value = (s.snow ?? 0) * 0.01;
    un.falling.value = (s.leafFall ?? 61) * 0.01;
    un.flakes.value = (s.flakes ?? 64) * 0.01;
    un.rain.value = rainPower(s);
    if (s.rainfall !== prior.rainfall) dirty = true;
    if (s.season !== prior.season || s.snow !== prior.snow) {
      dirty = true;
      village.snowCover(true);
    }
    un.litRooms.value = (s.litRooms ?? 85) / 85;
    un.lanterns.value = (s.lanterns ?? 85) / 85;
    if (prior.litRooms !== s.litRooms || prior.lanterns !== s.lanterns)
      dirty = true;
    if (prior.people !== s.people && !pending)
      canvas.dataset.people = String(people.set(s.people, footing));
    lightUp(s);
    if (prior.edges !== s.edges) edges();
    if (prior.slice !== s.slice) {
      un.base.value = lowest - (s.slice ?? 1.6);
      dirty = true;
    }
    un.occlude.value = (s.contact ?? 82) / 100;
    un.grainPower.value = (s.grain ?? 68) / 68;
    un.wear.value = (s.wear ?? 61) / 100;
    if (
      prior.contact !== s.contact ||
      prior.grain !== s.grain ||
      prior.wear !== s.wear
    )
      dirty = true;
    un.vortices.value = (s.vortices ?? 74) / 100;
    un.polarizer.value = (s.polarizer ?? 0) / 100;
    if (
      next !== prior &&
      [
        "width",
        "length",
        "pitch",
        "density",
        "landform",
        "offset",
        "rockiness",
        "rock",
        "faces",
        "growth",
        "turf",
        "roots",
        "bankRelief",
        "reeds",
        "lilies",
        "bloom",
        "garden",
        "houses",
        "paths",
        "stairs",
        "railway",
        "fields",
        "breakwater",
        "slipway",
        "quays",
        "things",
        "treeKind",
        "treeSize",
        "sway",
        "spume",
        "opticalDepth",
        "round",
        "reef",
        "colony",
        "type",
        "bed",
        "seed",
        "marks",
        "springs",
        "cascades",
        "smokes",
        "level",
        "depth",
        "islands",
        "relief",
        "strand",
        "current",
        "wind",
        "waveHeight",
        "tide",
        "hour",
        "direct",
        "sunTurn",
        "sunLift",
        "amber",
        "angle",
        "weather",
        "cloud",
        "clarity",
        "film",
        "stage",
        "haze",
      ].every((k) => prior[k] === s[k])
    )
      return;
    if (plate(s) !== ground) lay(plate(s));
    const token = JSON.stringify([
      s.width,
      s.length,
      s.pitch,
      s.bed,
      s.seed,
      s.depth,
      s.islands,
      s.relief,
      s.landform,
      s.offset,
      s.strand,
      s.bankRelief,
      s.type,
      s.stairs,
      s.railway,
      s.fields,
      s.breakwater,
      s.slipway,
      s.quays,
      s.things,
    ]);
    if (s.type !== prior.type || s.seed !== prior.seed) autoFocus();
    if (token !== prev || s.level !== prior.level || s.marks !== prior.marks) {
      generation++;
      nextPopulation = null;
      canvas.dataset.population = "pending";
      pending = true;
      prev = token;
    }
    if (
      !pending &&
      (s.springs !== prior.springs ||
        s.cascades !== prior.cascades ||
        s.smokes !== prior.smokes ||
        s.density !== prior.density ||
        s.rockiness !== prior.rockiness ||
        s.rock !== prior.rock ||
        s.faces !== prior.faces ||
        s.growth !== prior.growth ||
        s.turf !== prior.turf ||
        s.roots !== prior.roots ||
        s.reeds !== prior.reeds ||
        s.lilies !== prior.lilies ||
        s.bloom !== prior.bloom ||
        s.garden !== prior.garden ||
        s.houses !== prior.houses ||
        s.paths !== prior.paths ||
        s.treeKind !== prior.treeKind ||
        s.treeSize !== prior.treeSize ||
        s.round !== prior.round ||
        s.reef !== prior.reef ||
        s.colony !== prior.colony)
    )
      decorate();
    un.biome.value = s.bed;
    const lush = rockOf(s)?.lush;
    un.coast.value = rockOf(s)?.jungle ? 3 : lush ? 2 : rockOf(s)?.scan ? 1 : 0;
    un.openSide.value = s.schools?.length ? 1 : 0;
    const den = cavesOf(s)?.[0];
    un.denSize.value.set(0, 0, 0);
    if (den) {
      un.den.value.set(den.x0, den.z0, den.ux, den.uz);
      un.denSize.value.set(0.56 * den.width, den.depth, 2.2);
    }
    un.greenBed.value = s.bed === 3 ? (s.reeds ?? 67) / 100 : 0;
    un.airForce.value = ((s.sway ?? 70) / 70) * Math.min(1.7, s.wind / 10);
    // Only a small texture translation goes to the GPU. Keep the
    // project seed intact for terrain, biology and procedural placement.
    un.seed.value = mineralPhase(s.seed);
    const alt = sin(((s.hour - 6) * PI) / 12),
      day = T.MathUtils.smoothstep(alt, -0.19, 0.25),
      cloud = s.cloud / 100;
    document
      .querySelector("main")
      .style.setProperty("--dusk", String((1 - day) * 0.64 + cloud * 0.19));
    const sunset = s.hour >= 12;
    const golden =
      (1 - T.MathUtils.smoothstep(Math.abs(alt), 0, 0.41)) * (1 - cloud);
    un.golden.value = golden;
    const rig = daylight(s, day, golden);
    const look = trial ?? lookOf(s.film);
    un.beam.value = rig.beam;
    un.amber.value = rig.amber;
    un.sea.value = s.level;
    un.cloud.value = cloud;
    un.day.value = day;
    // Asked of the place itself: the streets are laid after the first light.
    const town = !!s.paths?.some((p) => p.paving === 3);
    un.lampHour.value = town
      ? day * (1 - 0.66 * T.MathUtils.smoothstep(cloud, 0.45, 0.85))
      : day;
    un.river.value = Number(s.type === 4);
    un.lake.value = Number(s.type === 3);

    un.speed.value = s.current ?? 1.25;
    un.breeze.value.set(cos((s.angle * PI) / 180), sin((s.angle * PI) / 180));
    un.riverHeight.value =
      [0, 0.033, 0.075, 0.15, 0.235][s.tide] *
      Math.min(1.18, Math.sqrt(un.speed.value / 1.25));
    un.sun.value
      .set(
        cos((s.hour * PI) / 12) * 0.6 - 0.32,
        max(0.13, alt),
        -0.6 + 0.38 * sin(s.hour * 0.37),
      )
      .normalize();
    un.sun.value
      .lerp(
        new T.Vector3(sunset ? -0.5 : 0.69, 0.23, sunset ? -0.82 : -0.65),
        golden,
      )
      .normalize();
    if (rig.angle)
      un.sun.value.applyAxisAngle(new T.Vector3(0, 1, 0), rig.angle);
    tiltDaylight(un.sun.value, s.sunLift, s.hour);
    sun.position
      .copy(un.sun.value)
      .multiplyScalar(74 * max(1, sunReach(ground) / 45));
    sun.position.y += sunAim(ground);
    daySun.at.copy(sun.position);
    // Clouds and night have no hard key: the ratio returns to an even light.
    const clear = day * (1 - cloud);
    sun.intensity = rig.sun * T.MathUtils.lerp(1, look.key, clear);
    sky.intensity = rig.sky * T.MathUtils.lerp(1, look.fill, clear);
    sky.color
      .set(day < 0.2 ? 0x8db5fa : 0xe4f3ff)
      .lerp(new T.Color(look.zenith), clear);
    const blue = blueHour(s);
    if (blue > 0) {
      sky.intensity *= 1 + 0.9 * blue;
      sky.color.lerp(new T.Color(0x4a80f0), 0.7 * blue);
      sun.intensity *= 1 - 0.6 * blue;
    }
    sky.groundColor.set(0x93aaad).lerp(new T.Color(look.ground), clear);
    // Clouds over a town at night are lit by the town: a dull mauve, never the
    // blue of a moonlit country. Without this every shadow of an alley is navy.
    const glow = town
      ? (1 - day) * T.MathUtils.smoothstep(cloud, 0.35, 0.8)
      : 0;
    sky.color.lerp(new T.Color(0xbaa9a8), 0.86 * glow);
    sky.groundColor.lerp(new T.Color(0xa0958c), 0.86 * glow);
    // A roof of petals and pale paving fill the shade with their own colour.
    if (un.petalFilm.value > 0) {
      sky.intensity *= 1 + 0.75 * clear;
      sky.color.lerp(new T.Color(0xffe2e2), 0.45 * clear);
      sky.groundColor.lerp(new T.Color(0xe8b9b4), 0.6 * clear);
    }
    loadFilm(photograph.film, look);
    un.light.value
      .set(0xffb05e)
      .lerp(new T.Color(0xfff9ed), T.MathUtils.smoothstep(alt, 0, 0.62))
      .lerp(new T.Color(0x99bdfc), 1 - day);
    un.light.value.lerp(new T.Color(sunset ? 0xffa252 : 0xffced1), golden);
    un.light.value.lerp(new T.Color(0xc4b4b0), 0.8 * glow);
    sun.color.copy(un.light.value);
    daySun.power = sun.intensity;
    castLight(s);
    un.fillLight.value
      .setFromColor(sky.color)
      .multiplyScalar(sky.intensity / PI);
    un.skyAbove.value.setFromColor(sky.color).multiplyScalar(sky.intensity);
    un.skyBelow.value
      .setFromColor(sky.groundColor)
      .multiplyScalar(sky.intensity);
    un.skyDome.value.copy(un.skyAbove.value);
    un.airShape.value.fromArray(airOver(ground, s, { golden, level: s.level }));
    horizon.set(s.stage, { day, golden, cloud, blue }, un.sun.value);
    // By day the camera opens up for a shaded street; at night it stays dark,
    // and in the blue hour it does half of it.
    const seen = Math.max(day, 0.5 * blue);
    photograph.film.metering.value.set(
      T.MathUtils.lerp(-4.7, -2.45, seen),
      T.MathUtils.lerp(0.25, 0.62, seen),
      T.MathUtils.lerp(0.5, 1.7, seen),
    );
    // Lamps in the dark show what the glass does with stray light.
    photograph.film.veil.value = T.MathUtils.lerp(0.032, 0.018, day);
    photograph.air.dust.value =
      ((s.haze ?? 40) / 40) *
      (1 - cloud) *
      (s.weather > 1 ? 0 : 1) *
      T.MathUtils.lerp(0.25, 1, day);
    un.sky.value
      .set(0x4ca3df)
      .lerp(new T.Color(0xf7a274), 1 - T.MathUtils.smoothstep(alt, 0, 0.43))
      .lerp(new T.Color(0x8597a8), cloud)
      .lerp(new T.Color(0x273b63), 1 - day)
      .lerp(new T.Color(0x453e47), 0.8 * glow);
    un.sky.value.lerp(new T.Color(sunset ? 0xf08d65 : 0xc2b1d3), golden * 0.8);
    un.water.value.set(
      [0x008499, 0x138975, 0x063e60, 0x0b526a, 0x465b36][s.type],
    );
    un.absorb.value
      .fromArray(
        [
          [0.32, 0.08, 0.063],
          [0.27, 0.095, 0.12],
          [0.36, 0.15, 0.09],
          [0.19, 0.091, 0.11],
          [0.15, 0.12, 0.19],
        ][s.type],
      )
      .multiplyScalar(0.42 + (100 - s.clarity) * 0.042);
    // A bright sea over pale stones: emerald by the shore, cobalt in the deep.
    if (lush && s.type === 2) {
      un.water.value.set(0x0a78bc);
      un.absorb.value
        .set(0.4, 0.1, 0.075)
        .multiplyScalar(0.8 + (100 - s.clarity) * 0.03);
    }
    un.shallows.value.copy(un.water.value);
    if (lush && s.type === 2) un.shallows.value.set(0x0f9e88);
    if (rig.amber) {
      un.absorb.value.addScaledVector(
        new T.Vector3(0.012, 0.13, 0.43),
        rig.amber,
      );
      un.water.value.lerp(new T.Color(0x2b331d), rig.amber);
    }
    un.refractBed.value = reveal || s.opticalDepth === false ? 0 : 1;
    un.beach.value = Number(coast(s));
    if (un.beach.value && !un.sedimentMap.value) {
      const grit = new T.DataTexture(sediment(), sedimentSize, sedimentSize);
      grit.wrapS = grit.wrapT = T.RepeatWrapping;
      grit.magFilter = T.LinearFilter;
      grit.minFilter = T.LinearMipmapLinearFilter;
      grit.generateMipmaps = true;
      grit.needsUpdate = true;
      un.sedimentMap.value = grit;
      un.seaPatterns.value.dispose();
      un.seaPatterns.value = swellPatterns(noiseMap.image.data, true);
    }
    un.spume.value = (s.spume ?? 60) / 60;
    const waves = seaState(s);
    un.amp.value = waves.amp;
    un.shelter.value = waves.shelter;
    un.roughSea.value = waves.open;
    Object.assign(sim.params, waves.params);
    if (
      s === prior ||
      s.type !== prior.type ||
      s.wind !== prior.wind ||
      s.depth !== prior.depth ||
      s.level !== prior.level ||
      s.waveHeight !== prior.waveHeight ||
      s.angle !== prior.angle ||
      s.tide !== prior.tide
    )
      sim.dirty = true;
    dirty = true;
    r.shadowMap.needsUpdate = true;
    scene.fog = s.weather === 4 ? new T.FogExp2(0xa6b6bb, 0.004) : null;
  }
  const api = {
    preview(value) {
      try {
        localStorage.setItem("isola.render", String(value));
      } catch {}
      pace.set(value, performance.now());
      clearCost();
      tier = pace.tier;
      resize();
    },
    reveal(mode) {
      reshadow = true;
      // The course is drawn in the living scene, not in a frozen
      // inspection material. Preserve the active lens and tracking.
      api.view = mode;
      const v = mode === 5 ? 0 : mode;
      reveal = v;
      if (v && closeUp) {
        closeUp = false;
        ctl.zoomToCursor = true;
      }
      bed.material = [
        terrainMaterial,
        terrainMaterial,
        contour,
        lines,
        terrainMaterial,
      ][v];
      props.visible = v < 2 || v === 4;
      village.root.visible =
        face.root.visible =
        roofing.root.visible =
          props.visible;
      un.refractBed.value = reveal || s.opticalDepth === false ? 0 : 1;
      un.inspect.value = v;

      top.visible = true;
      chute.root.visible = plunge.root.visible = !v;
      sides.visible = soil.visible = !v;
      dirty = true;
    },
    sync,
    reset,
    hand,
    autoFocus,
    guide: false,
    pose() {
      return {
        eye: camera.position.toArray(),
        target: ctl.target.toArray(),
        anchor: af.toArray().map((n) => T.MathUtils.clamp(n, 0, 1)),
        pin: photograph.subject(),
      };
    },
    // The film is only readable within a drawn frame. A thumbnail never
    // enables preserveDrawingBuffer or changes on-screen render dimensions.
    postcard() {
      if (api.view) return Promise.resolve(null);
      return new Promise((resolve) => {
        const finish = (url) => {
          clearTimeout(timer);
          if (postcard === finish) postcard = null;
          resolve(url);
        };
        const timer = setTimeout(() => finish(null), 3000);
        postcard?.(null);
        postcard = finish;
      });
    },
    lensInfo() {
      return optics(
        camera.aspect,
        ctl.getDistance(),
        s,
        un.eye.value.y,
        camera.position.y - s.level,
      );
    },
    compose(frame) {
      if (!frame) return;
      walk.leave();
      glide.stop();
      photograph.cut();
      const site = frame.site;
      const y = site ? height(site[0], site[2]) : 0;
      const point = (p) => [p[0], p[1] + y, p[2]];
      autoFocus();
      closeUp = false;
      desired = 0;
      ctl.zoomToCursor = true;
      camera.position.fromArray(point(frame.eye));
      ctl.target.fromArray(point(frame.target));
      af.fromArray(frame.anchor);
      if (frame.pin) {
        photograph.restore(point(frame.pin));
        canvas.dataset.focus = "spot";
      }
      ctl.update();
      applyLens();
      dirty = true;
    },
    sideLight() {
      walk.leave();
      glide.stop();
      const arm = camera.position.clone().sub(ctl.target);
      const angle = Math.atan2(un.sun.value.x, un.sun.value.z) - 1.11;
      const radius = arm.length() * Math.cos(0.58);
      camera.position
        .set(
          radius * Math.sin(angle),
          arm.length() * Math.sin(0.58),
          radius * Math.cos(angle),
        )
        .add(ctl.target);
      ctl.update();
      dirty = true;
    },
    state: s,
    soundField() {
      return {
        revision: grove,
        height,
        localLevel,
        falls: audibleFalls,
        crowns: function* () {
          for (let i = treeStart; i < forest.length; i++) {
            const a = forest[i]?.instanceMatrix.array;
            for (let k = 0; k < 16 * (forest[i]?.count ?? 0); k += 16)
              yield [a[k + 12], a[k + 13], a[k + 14]];
          }
        },
      };
    },
    tool: 0,
    chooseTool(id) {
      if (roads?.active) roads.end(null, true);
      if (id !== 9) roads?.clear();
      if (id !== 8) builder?.clear();
      if (id === 8 && closeUp) {
        closeUp = false;
        ctl.zoomToCursor = true;
      }
      if (planting?.active) planting.end(null, true);
      planting?.hide();
      ring.material.color.set(0xffffff);
      api.tool = Math.max(0, id);
      api.hand.selected = id === -1;
      canvas.dataset.tool = String(id);
    },
    location: vessel.location,
    focus() {
      walk.leave();
      glide.stop();
      autoFocus();
      closeUp = true;
      const [x, z] = vessel.location();
      const newTarget = new T.Vector3(x, localLevel(x, z) + 0.8, z);
      camera.position.add(newTarget.clone().sub(ctl.target));
      ctl.target.copy(newTarget);
      desired = stand / 4;
      af.set(0.5, 0.5);
      ctl.zoomToCursor = false;
      camera.updateProjectionMatrix();
      ctl.update();
      dirty = true;
    },
    fishPlacement: false,
    seeFish() {
      const center = school.center();
      if (!center) return false;
      walk.leave();
      glide.stop();
      autoFocus();
      closeUp = false;
      ctl.zoomToCursor = true;
      const arm = camera.position.clone().sub(ctl.target);
      const azimuth = Math.atan2(arm.x, arm.z),
        r = arm.length();
      ctl.target.set(center[0], s.level, center[1]);
      camera.position
        .set(
          Math.sin(azimuth) * r * 0.55,
          r * Math.sqrt(1 - 0.55 * 0.55),
          Math.cos(azimuth) * r * 0.55,
        )
        .add(ctl.target);
      desired = stand / 8.2;
      af.set(0.5, 0.5);
      ctl.update();
      dirty = true;
      return true;
    },
    place: null,
    waterSpot,
    photo() {
      requestedPhoto = true;
      draw(performance.now());
    },
  };
  const ray = new T.Raycaster();
  const readY = (i) => positions.getY(i);
  const height = liveHeight(readY, laid);
  footing = height;
  clearance = () => {
    if (closeUp) return 0.55;
    const { x, z } = camera.position;
    const margin = ground.margin(x, z);
    if (margin < -1.2) return 0.55;
    // The camera is free outside the cut. Lift it progressively before
    // entering the square so a close orbit cannot tunnel into a hillside.
    const blend = T.MathUtils.smoothstep(margin, -1.2, 0);
    return 0.55 + blend * Math.max(0, height(x, z) - s.level + 0.85);
  };
  const school = swimmers(
    r,
    un,
    canvas,
    height,
    (x, z, d) => shelter(x, z, d),
    pond,
    () => solids,
  );
  api.builder = builder = houseTool({
    camera,
    canvas,
    village,
    height,
    readY,
    readStage: (i) => basinMap?.[i * 4] ?? 0,
    read: () => s,
    save: change,
  });
  api.roads = roads = pathTool(
    scene,
    camera,
    canvas,
    ring,
    height,
    () => s,
    change,
    selectWay,
    (x, z) => localLevel(x, z) - s.level,
  );
  planting = plantTool(
    scene,
    canvas,
    ring,
    [...forms, ...lilyForms],
    leaves.canopy.map,
    height,
    () => s,
    decorate,
    change,
    (x, z, radius) =>
      s.specimen === 10
        ? blocked(x, z, radius) || localLevel(x, z) > height(x, z) - 0.135
        : blocked(x, z),
  );
  function point(e) {
    ray.setFromCamera(
      {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
      },
      camera,
    );
    const distance = hitGround(ray.ray, readY, ground);
    let p = distance === null ? null : ray.ray.at(distance, new T.Vector3());
    // A deep bed seen obliquely can put a brush metres behind its cursor.
    if (
      (api.tool === 9 ||
        (api.tool === 7 && (s.specimen === 9 || !s.specimen))) &&
      (!p || p.y < (api.tool === 9 ? localLevel(p.x, p.z) : s.level))
    ) {
      waterPlane.constant = -s.level;
      const surface =
        basinMap && api.tool === 9 ? hitGround(ray.ray, waterY, ground) : null;
      const q =
        surface === null
          ? ray.ray.intersectPlane(waterPlane, new T.Vector3())
          : ray.ray.at(surface, new T.Vector3());
      if (q && ground.margin(q.x, q.z) >= 0) {
        q.y += 0.018;
        p = q;
      }
    }
    ring.visible = !!p && !!api.tool;
    if (p) {
      ring.position.copy(p);
      ring.scale.setScalar(s.brush);
    }
    return p;
  }
  function paint(p) {
    if (!p || (last && last.distanceTo(p) < s.brush * 0.23)) return;
    last = p;
    const mark = [
      p.x,
      p.z,
      s.brush,
      ([0, 1.2, -1.2, -3, 0, 0, 0][strokeTool] * s.power) / 48,
      strokeTool,
      s.power / 100,
      s.soft / 100,
      s.alt,
      s.ink,
      s.level,
    ];
    trail.push(mark);
    stamp(mark);
    if (strokeTool === 6) {
      updateRim();
      return;
    }
    if (stream) refreshWakes(null);
    coastID++;
    clearTimeout(bakeTimer);
    shoreTex.needsUpdate = true;
    stream = null;
    for (const tex of [un.modes.value, un.flow.value]) {
      tex.image.data.fill(0);
      tex.needsUpdate = true;
    }
  }
  const waterPlane = new T.Plane(new T.Vector3(0, 1, 0), 0),
    landing = new T.Vector3();
  function waterSpot(e) {
    if (api.springPlacement) {
      const p = point(e);
      return p && p.y > s.level ? [p.x, p.z] : null;
    }
    ray.setFromCamera(
      {
        x: (e.clientX * 2) / innerWidth - 1,
        y: 1 - (e.clientY * 2) / innerHeight,
      },
      camera,
    );
    waterPlane.constant = -s.level;
    const raised = basinMap && !api.fishPlacement;
    const distance = raised ? hitGround(ray.ray, waterY, ground) : null;
    const p = raised
      ? distance === null
        ? null
        : ray.ray.at(distance, landing)
      : ray.ray.intersectPlane(waterPlane, landing);
    if (!p || ground.margin(p.x, p.z) <= 0) return null;
    const land = hitGround(ray.ray, readY, ground);
    if (land !== null && land < ray.ray.origin.distanceTo(p) - 0.002)
      return null;
    if (api.fishPlacement) return school.clear(p.x, p.z, s) ? [p.x, p.z] : null;
    const angle = s.mooring[2];
    return vessel.clear(p.x, p.z, angle) ? [p.x, p.z, angle] : null;
  }
  function hideLanding() {
    const t = document.querySelector(".placement-tip");
    if (t) t.hidden = true;
  }
  canvas.addEventListener("pointerleave", hideLanding);
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (hand.active) return;
      if (api.place && e.button === 0) {
        e.stopImmediatePropagation();
        api.place(waterSpot(e));
        return;
      }
      if (!api.tool || e.button !== 0) return;
      if (planting.active || builder.active || roads.active || painting) {
        e.stopImmediatePropagation();
        return;
      }
      if (pending) {
        pending = false;
        rebuild();
      }
      if (api.tool === 8) {
        e.stopImmediatePropagation();
        builder.start(e);
        return;
      }
      let p = point(e);
      if (!p) return;
      if (api.tool === 9) {
        e.stopImmediatePropagation();
        roads.start(e, p);
        return;
      }
      if (api.tool === 7) {
        e.stopImmediatePropagation();
        planting.start(e, p);
        return;
      }
      e.stopImmediatePropagation();
      canvas.setPointerCapture(e.pointerId);
      painting = true;
      strokeTool = api.tool;
      canvas.dataset.edit = "soil";
      if (sculpting()) {
        generation++;
        nextPopulation = null;
      }
      paint(p);
    },
    true,
  );
  canvas.addEventListener("pointermove", (e) => {
    if (api.place && !hand.active && e.pointerType !== "touch") {
      const t = document.querySelector(".placement-tip");
      if (t) {
        t.hidden = false;
        t.style.transform =
          "translate(" + (e.clientX - 10) + "px," + (e.clientY - 10) + "px)";
        t.dataset.valid = waterSpot(e) ? "yes" : "no";
      }
    }
    if (hand.active || !api.tool || api.place) {
      planting.hide();
      ring.visible = false;
      return;
    }
    if (api.tool === 8) {
      if (!e.buttons || builder.active) builder.move(e);
      return;
    }
    const p = point(e);
    if (api.tool === 9) {
      roads.move(e, p);
      return;
    }
    if (api.tool === 7) {
      planting.move(e, p);
      return;
    }
    if (painting) paint(p);
  });
  function end(e) {
    if (roads.active) {
      roads.end(e, e.type !== "pointerup");
      return;
    }
    if (builder.active) {
      builder.end(e, e.type !== "pointerup");
      return;
    }
    if (planting.active) {
      planting.end(e, e.type === "pointercancel");
      return;
    }
    if (!painting) return;
    delete canvas.dataset.edit;
    painting = false;
    last = null;
    const marks = s.marks.concat(trail);
    trail = [];
    stamped = marks;
    change({ marks });
    // The positions already include this stroke. Dispatch the new survey
    // now, while React updates the tools, rather than waiting one more RAF.
    if (pending && stamped === s.marks && prev === baseKey) {
      pending = false;
      rebuild();
    }
  }
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("pointerleave", () => {
    planting.hide();
    if (!builder.active) builder.hide();
    if (!roads.active) roads.hide();
  });
  canvas.addEventListener("lostpointercapture", end);
  window.addEventListener("keydown", (e) => {
    if (e.target.closest?.("dialog")) return;
    if (api.tool === 9) {
      if (e.key === "Escape") {
        if (roads.active) roads.end(null, true);
        else roads.clear();
      }
      if (
        !roads.active &&
        roads.id &&
        ["Backspace", "Delete"].includes(e.key) &&
        !e.target.matches?.("input,textarea,[contenteditable=true]")
      ) {
        e.preventDefault();
        roads.remove();
      }
    }
    if (e.key === "Escape" && planting.active) planting.end(null, true);
    if (api.tool === 8 && e.key === "Escape") {
      if (builder.active) builder.end(null, true);
      else builder.clear();
    }
    if (
      api.tool === 8 &&
      !builder.active &&
      (e.key === "Delete" || e.key === "Backspace") &&
      !e.target.matches?.("input,textarea,[contenteditable=true]") &&
      builder.id
    ) {
      e.preventDefault();
      builder.remove();
    }
  });
  let lastShadow = -Infinity,
    before = performance.now();
  const cadence = cadenceWindow((frames, elapsed) =>
    publishCadence(
      canvas,
      document.querySelector("#meter"),
      pace.limit,
      frames,
      elapsed,
    ),
  );
  function draw(ms) {
    if (!canvas.dataset.ready) pace.settle(ms);
    const falling = !reveal && (s.weather === 5 || un.rain.value > 0);
    if (
      document.hidden ||
      !pace.due(ms, requestedPhoto, document.hasFocus(), falling)
    )
      return;
    const nowTier = requestedPhoto ? 0 : pace.tier;
    if (nowTier !== tier) {
      clearCost();
      tier = nowTier;
      resize();
    }
    if (!requestedPhoto && !pace.mode && !pace.limit && canvas.dataset.ready) {
      timed = true;
      const sample = cost.begin(ms, tier);
      if (sample !== undefined) {
        pace.sample(sample, ms);
        canvas.dataset.gpuMs = sample.toFixed(2);
      }
    } else if (timed) clearCost();
    try {
      frame(ms);
    } finally {
      if (timed) cost.end();
    }
  }
  function frame(ms) {
    let dt = Math.max(0, min(0.08, (ms - before) * 0.001));
    before = ms;
    if (pending) {
      pending = false;
      rebuild();
    }
    // Use the same worker for opening a place and updating it. Do not
    // present a bare terrain, or seed animals before the first obstacles.
    if (!havePopulation) return;
    un.time.value = ms * 0.001;
    if (s.type === 4 && stream) {
      flowClock += Math.max(0, dt) * un.speed.value;
      un.flowPhase.value = flowClock;
      const frame = stream.advance(flowClock);
      un.waveMix.value.fromArray(frame.weights);
      if (frame.changed) {
        un.modes.value.image.data = frame.data;
        un.modes.value.needsUpdate = true;
      }
    }
    if (sim.dirty || (s.tide && s.type !== 4)) {
      sim.update(dt);
      r.setRenderTarget(null);
      for (let i = 0; i < 4; i++) {
        if (i < 3) un["d" + i].value = sim.displacement[i];
        un["s" + i].value = sim.slope[i];
      }
    }
    flurry.visible = !reveal && s.weather === 5 && un.flakes.value > 0;
    const raining = !reveal && un.rain.value > 0;
    if (flurry.visible) {
      un.driftSpeed.value = 0.57 * s.wind;
      un.drift.value.addScaledVector(
        un.breeze.value,
        un.driftSpeed.value * Math.max(0, dt),
      );
      un.drift.value.set(
        un.drift.value.x % ground.width,
        un.drift.value.y % ground.length,
      );
    }
    if (
      !reveal &&
      props.visible &&
      un.lampHour.value < 0.84 &&
      belongings.stutter(un.time.value, camera)
    )
      dirty = true;
    dolly(Math.max(0, dt));
    if (glide.step(dt)) dirty = true;
    if (walk.step(Math.max(0, Math.min(dt, 0.1)))) dirty = true;
    if (closeUp && !s.boatMode) reset();
    un.eye.value.copy(camera.position).sub(ctl.target).normalize();
    if (api.tool === 8) builder.draw(dirty, !hand.active && !reveal);
    const cuttings = annual(forms, forest, un.season.value, grove, !reveal);
    survey(resurvey, !reveal);
    resurvey = false;
    const shadows = r.shadowMap.needsUpdate;
    r.shadowMap.needsUpdate = false;
    // The diagnostic colour field and the mirror are mutually exclusive.
    // A sampler can be bound even when a shader branch skips the lookup.
    // After resize Three sets the depth size on first use as a target.
    // Do not upload the old depth texture as a sampler before that pass.
    const reflect = !reveal && (s.type === 4 || un.amp.value < 0.7);
    const firstReflection = reflect && !un.reflectedDepth.value;
    un.reflectedDepth.value = reflect ? reflection.depthTexture : null;
    un.reflectedLand.value =
      reveal === 4
        ? s.type === 4
          ? drawFlow()
          : un.d1.value
        : reflect
          ? reflection.texture
          : null;
    if (!reveal) froth(Math.max(0, dt), coastID * 10 + s.tide);
    const navigation = vessel.update(
      Math.max(0, dt),
      s,
      reveal,
      stream,
      // These counters only increase. Either new ground or newly placed
      // solids can invalidate the passage, including a late worker result.
      coastID + grove,
      sculpting() || populating,
    );
    pond.draw(r, s, !reveal);
    // River current and ocean travel use mutually exclusive branches
    // of the surface fragment shader. Save one of the 16 texture units.
    un.hydroField.value = s.type === 4 ? un.flow.value : un.travel.value;
    shower.draw(r, raining, Math.max(0, dt), s, pond.waves);
    spatter(raining && props.visible, camera, ctl.target);
    people.live(un.time.value, raining, props.visible && !reveal);
    r.shadowMap.needsUpdate = shadows;
    school.advance(Math.max(0, dt), s, grove, sculpting());
    if (closeUp) {
      const [x, z] = vessel.location();
      const delta = new T.Vector3(x, localLevel(x, z) + 0.8, z).sub(ctl.target);
      if (delta.lengthSq() > 1e-8) {
        camera.position.add(delta);
        ctl.target.add(delta);
        ctl.update();
        dirty = true;
      }
    }
    if (dirty) {
      const { x, z } = camera.position;
      const front = nearPlane(
        camera.position,
        Math.max(height(x, z), localLevel(x, z)),
        ground,
      );
      if (camera.near !== front) {
        camera.near = front;
        camera.updateProjectionMatrix();
        setLensRange(un.lensRange.value, camera);
      }
    }
    const wind = liveFoliage && props.visible && un.airForce.value;
    canopy.select(camera, grove, dirty, props.visible);
    if (props.visible) belongings.select(camera);
    train.advance(Math.max(0, dt), !reveal && props.visible);
    if (dirty) {
      verge.select(camera, props.visible && !sculpting());
      // verge has already updated the view matrix.
      moss.select(camera, props.visible && !sculpting());
      fieldPlants.select(camera, grove, props.visible);
    }
    // This pass depends on sun and branches, never the pose of the viewer.
    // Editing the forest or changing sunlight always invalidates it.
    const refresh =
      shadows ||
      requestedPhoto ||
      reshadow ||
      (wind && ms - lastShadow >= budget.shadowMs);
    if (refresh) lastShadow = ms;
    reshadow = false;
    shadePlants(
      scene,
      forest,
      liveFoliage && props.visible && !reveal,
      refresh,
      canopy.casters,
    );
    const street = un.streetY.value;
    horizon.descend(
      un.showTrack.value > 1.5 && s.stage === 3 && un.day.value < 0.1
        ? 1 - T.MathUtils.smoothstep(camera.position.y - street, 3, 9)
        : 0,
    );
    const hasPavement =
      raining &&
      un.showTrack.value > 1.5 &&
      street > -90 &&
      camera.position.y > street + 0.035;
    un.streetWet.value = hasPavement ? un.rain.value : 0;
    if (!hasPavement && pavement) {
      pavement.dispose();
      pavement = null;
      un.streetMirror.value = null;
    }
    if (hasPavement && (!pavement || dirty || requestedPhoto)) {
      const w = Math.ceil(un.res.value.x * 0.59),
        h = Math.ceil(un.res.value.y * 0.59);
      if (!pavement)
        pavement = new T.WebGLRenderTarget(w, h, {
          type: T.HalfFloatType,
          generateMipmaps: true,
          minFilter: T.LinearMipmapLinearFilter,
        });
      else pavement.setSize(w, h);
      mirrorCamera.copy(camera);
      mirrorCamera.layers.set(3);
      mirrorCamera.position.y = 2 * street - camera.position.y;
      mirrorTarget.copy(ctl.target);
      mirrorTarget.y = 2 * street - mirrorTarget.y;
      mirrorCamera.lookAt(mirrorTarget);
      mirrorCamera.updateMatrixWorld();
      un.streetProject.value.multiplyMatrices(
        mirrorCamera.projectionMatrix,
        mirrorCamera.matrixWorldInverse,
      );
      const old = r.getRenderTarget();
      r.setRenderTarget(pavement);
      un.pavingPass.value = 1;
      try {
        r.render(scene, mirrorCamera);
      } finally {
        un.pavingPass.value = 0;
        r.setRenderTarget(old);
      }
      un.streetMirror.value = pavement.texture;
    }
    // The light that fills the block of air catches up while nothing moves.
    if (!reveal && secondLight.stale() && secondLight.refresh(false, s.level))
      dirty = true;
    if (
      !reveal &&
      props.visible &&
      belongings.mirror(
        r,
        [
          un.day.value.toFixed(2),
          un.rain.value.toFixed(2),
          un.litRooms.value.toFixed(2),
          un.lanterns.value.toFixed(2),
          s.sunTurn,
          s.sunLift,
          grove,
        ].join(),
        ms,
      )
    )
      dirty = true;
    if (dirty) {
      const relit = r.shadowMap.needsUpdate;
      camera.layers.set(0);
      r.setRenderTarget(target);
      cacheBeam.value = !reveal && liveFoliage && props.visible;
      try {
        r.render(scene, camera);
      } finally {
        cacheBeam.value = false;
      }
      if (!reveal && relit) secondLight.refresh(true, s.level);
      village.countVisible();
      un.opaque.value = shelterLight(
        r,
        un,
        camera,
        reveal ? 0 : un.occlude.value,
        un.showTrack.value > 1.5,
      );
      if (!reveal && village.root.visible)
        seated.draw(
          r,
          camera,
          un.occlude.value,
          un.rain.value,
          un.day.value,
          un.litRooms.value,
        );
      const glow =
        !reveal && un.showTrack.value > 1.5 && un.lampHour.value < 0.57;
      un.halation.value = glow
        ? (1 - un.lampHour.value / 0.57) * (0.58 + 0.42 * un.rain.value)
        : 0;
      un.nightFilm.value = diffuseNeon(
        r,
        camera,
        glow ? un.opaque.value : null,
        target.width,
        target.height,
      );
      un.clipToGround.value.multiplyMatrices(
        camera.matrixWorld,
        camera.projectionMatrixInverse,
      );
      projectShadow(camera, un);
      r.setRenderTarget(null);
      camera.layers.set(1);
    }
    // A subpixel leaf displacement in the filtered mirror can be reused
    // for a few frames. Any camera motion takes precedence.
    if (
      reflect &&
      (dirty ||
        firstReflection ||
        requestedPhoto ||
        (wind &&
          ms - lastMirror >
            Math.max(31, 83 - 40 * wind, 1.9 * budget.shadowMs)))
    ) {
      lastMirror = ms;
      mirrorCamera.copy(camera);
      mirrorCamera.layers.set(0);
      mirrorCamera.layers.enable(2);
      mirrorCamera.position.y = 2 * s.level - camera.position.y;
      mirrorTarget.copy(ctl.target);
      mirrorTarget.y = 2 * s.level - ctl.target.y;
      mirrorCamera.lookAt(mirrorTarget);
      above[0].constant = -s.level;
      const saved = r.clippingPlanes;
      r.clippingPlanes = above;
      r.setRenderTarget(reflection);
      soil.visible = false;
      for (const part of props.children) part.count = part.userData.mirrorCount;
      try {
        r.render(scene, mirrorCamera);
      } finally {
        for (const part of props.children) part.count = part.userData.fullCount;
        soil.visible = true;
        r.clippingPlanes = saved;
      }
      r.setRenderTarget(null);
    }
    // Sixteen texture units in the water program. Rain and projected
    // caustics are exclusive and rebind the same slot before drawing.
    un.flux.value = floorLight(
      s,
      un.beam.value,
      un.day.value,
      un.amp.value,
      reveal,
      raining,
    );
    if (un.flux.value > 0) un.rainMap.value = projectPool(r);
    school.draw(camera, reveal);
    dirty = false;
    const vesselStatus = !s.boatMode
      ? "off"
      : reveal
        ? "hidden"
        : !navigation.active
          ? "stranded"
          : "visible";
    if (canvas.dataset.boat !== vesselStatus)
      canvas.dataset.boat = vesselStatus;
    if (canvas.dataset.navigation !== navigation.status)
      canvas.dataset.navigation = navigation.status;
    const message =
      navigation.message ||
      (navigation.status === "reverse"
        ? "Uscita di poppa"
        : navigation.status === "braking"
          ? "Cambio di rotta"
          : "");
    const note = document.querySelector("#boat-note");
    if (note && note.textContent !== message) note.textContent = message;
    // Export only a coherent revision. A click just after a stroke can
    // arrive before a new placement, coast or current packet is available.
    const exporting =
      (requestedPhoto || !!postcard) &&
      !painting &&
      !roads.active &&
      !planting.active &&
      !builder.active &&
      !pending &&
      !rooms.pending &&
      !finish.pending &&
      canvas.dataset.population === "ready" &&
      canvas.dataset.flow !== "pending" &&
      canvas.dataset.coast !== "pending";
    if (exporting) {
      ring.visible = false;
      builder.hide();
      planting.hide();
      roads.hide();
    }
    vessel.route(
      api.view === 5 &&
        s.boatMode === 2 &&
        navigation.active &&
        !exporting &&
        !sculpting() &&
        !populating,
    );
    photograph(
      scene,
      camera,
      ctl.target,
      s,
      closeUp,
      reveal,
      af,
      api.guide && exporting !== true,
    );
    verge.settled();
    if (exporting && postcard) {
      const deliver = postcard;
      try {
        const shot = document.createElement("canvas");
        const w = (shot.width = 336),
          h = (shot.height = 218);
        const c = shot.getContext("2d");
        const style = getComputedStyle(document.querySelector("main"));
        const g = c.createRadialGradient(
          w * 0.42,
          h * 0.32,
          0,
          w * 0.42,
          h * 0.32,
          w * 0.75,
        );
        g.addColorStop(0, style.getPropertyValue("--a").trim());
        g.addColorStop(1, style.getPropertyValue("--b").trim());
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        const ratio = Math.max(w / canvas.width, h / canvas.height);
        c.drawImage(
          canvas,
          (w - canvas.width * ratio) / 2,
          (h - canvas.height * ratio) / 2,
          canvas.width * ratio,
          canvas.height * ratio,
        );
        deliver(shot.toDataURL("image/webp", 0.82));
      } catch {
        deliver(null);
      }
    }
    if (exporting && requestedPhoto) {
      requestedPhoto = false;
      const a = document.createElement("a");
      a.download = "Isola-acqua.png";
      a.href = canvas.toDataURL();
      a.click();
    }
    if (
      !canvas.dataset.ready &&
      !pending &&
      !rooms.pending &&
      !finish.pending &&
      canvas.dataset.population === "ready" &&
      canvas.dataset.flow !== "pending" &&
      canvas.dataset.coast !== "pending"
    ) {
      canvas.dataset.ready = "true";
      pace.settle(performance.now());
      window.dispatchEvent(new Event("isola-ready"));
    } else if (canvas.dataset.ready) {
      // The timestamp for the first complete frame predates its shader
      // compilation. Use the next displayed frame as the zero point.
      cadence.drawn(ms);
    }
  }
  sync(s);
  if (onPages && document.querySelector("#ingresso[data-locale]")) {
    window.dispatchEvent(
      new CustomEvent("bonseki-tratti", { detail: bozza(s, camera, height) }),
    );
  }
  function visibility() {
    if (document.hidden || shoreFailed) {
      clearCost();
      r.setAnimationLoop(null);
      return;
    }
    before = performance.now();
    cadence.reset();
    pace.wake(before);
    reshadow = true;
    r.setAnimationLoop(draw);
  }
  document.addEventListener("visibilitychange", visibility);
  visibility();
  // Development only: a fixed clock and a fixed pose, so that two versions of
  // the renderer can be compared on the same frame. Dropped from the build.
  if (import.meta.env.DEV) {
    let clock = 0;
    window.__alpeggio = {
      api,
      uniforms: un,
      sun,
      sky,
      eye: () => ({
        camera: camera.position.toArray(),
        target: ctl.target.toArray(),
      }),
      pose: (eye, target) =>
        api.compose({ eye, target, pin: target, anchor: [0.5, 0.5] }),
      get state() {
        return s;
      },
      set: (change) => sync({ ...s, ...change }),
      look(change) {
        trial = change && { ...neutral, ...change };
        sync(s);
      },
      repaint() {
        dirty = reshadow = true;
      },
      // Leave the loop and draw a number of frames at 60 Hz from a given time.
      hold(from, frames = 24) {
        r.setAnimationLoop(null);
        clock = from * 1000;
        before = clock - 1000 / 60;
        for (let i = 0; i < frames; i++, clock += 1000 / 60) frame(clock);
      },
      resume: visibility,
      train: train.at,
    };
  }
  return api;
}
