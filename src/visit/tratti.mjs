// Costruzione offline. Ogni tratto separa due superfici realmente visibili
// dalla posa iniziale. Il disegno inviato al visitatore è solo vettoriale.
import { Matrix4, MathUtils, PerspectiveCamera, Vector3 } from "three";
import { plate } from "../land/plate.mjs";
import { elevation } from "../land/bathymetry.mjs";
import { cascadeField } from "../water/cascades.mjs";
import { silhouette } from "../water/plunge.mjs";
import { appendCurtain, falling } from "../water/overfall.mjs";
import { populate } from "../land/populate.mjs";
import { angleAt, near, far } from "../render/optics.mjs";
import { MAT } from "../buildings/joinery.mjs";
import { trackField } from "../streets/ways.mjs";
import { treeStart, treeForms } from "../plants/arboretum.mjs";
import { treeGeometry } from "../plants/tree.mjs";
import { treeOutline } from "../plants/tree-envelope.mjs";
import { palmLeaf, palmStem } from "../plants/canopy.mjs";
import { hull } from "../boat/hull.mjs";
import { surveyForms } from "../../tests/support/sondaglio.mjs";

const { abs, min, max, floor, ceil, round, hypot, PI } = Math;
const names = ["terra", "strade", "case", "particolari", "alberi"];
// I quattro bit alti identificano il livello SVG. I dodici inferiori
// distinguono superfici come tetto e muro o due chiome sovrapposte.
const soil = 1 << 12,
  road = 2 << 12,
  house = 3 << 12,
  detail = 4 << 12,
  tree = 5 << 12;
// Due campioni per asse. Lo spazio oltre il viewBox inquadra i fianchi
// sui monitor ampi e il vertice anteriore del tavolo sui telefoni.
const scale = 2,
  W = 1850 * scale,
  H = 1950 * scale;
const offsetX = W / 2 - 500 * scale,
  offsetY = 350 * scale,
  centreY = offsetY + 388 * scale;
const identity = new Matrix4();
const forest = new Map();
function specimen(i) {
  if (!forest.has(i)) {
    const g = treeGeometry(i - treeStart);
    const bounds = [
      ...g.boundingBox.min.toArray(),
      ...g.boundingBox.max.toArray(),
      treeOutline(g),
    ];
    forest.set(i, { g, bounds });
  }
  return forest.get(i);
}

export function model(s) {
  // Come in oceanLab.rebuild, la griglia ha coordinate e quote Float32.
  // Nelle ricette di places gli unici pennelli sono spianata e colore.
  const p = plate(s),
    { nx, nz, density } = p;
  const grid = Float32Array.from({ length: p.size }, (_, i) =>
    elevation(s, Math.fround(p.x(i % nx)), Math.fround(p.z(floor(i / nx)))),
  );
  for (const [x, z, r, , tool, power, soft, alt] of s.marks) {
    if (tool === 6) continue;
    if (tool !== 4) throw Error("Pennello del luogo non supportato: " + tool);
    for (
      let j = max(0, floor((z + p.hz - r) * density));
      j <= min(nz - 1, (z + p.hz + r) * density);
      j++
    )
      for (
        let i = max(0, floor((x + p.hx - r) * density));
        i <= min(nx - 1, (x + p.hx + r) * density);
        i++
      ) {
        const d = hypot(p.x(i) - x, p.z(j) - z) / r;
        if (d < 1) {
          const k = i + j * nx;
          grid[k] = MathUtils.clamp(
            grid[k] +
              (alt - grid[k]) *
                power *
                (1 - MathUtils.smoothstep(d, 1 - max(0.001, soft), 1)),
            -28,
            14,
          );
        }
      }
  }
  const banks = s.springs.length ? new Float32Array(4 * grid.length) : null;
  const { map: cascade, falls } = banks
    ? cascadeField(
        grid.map((y) => y - s.level),
        s.springs,
        banks,
        p,
      )
    : { map: null, falls: [] };
  const catalogue = surveyForms(s),
    extents = catalogue.extents.slice();
  for (let i = treeStart; i < treeStart + treeForms; i++)
    extents[i] = specimen(i).bounds;
  return {
    grid,
    cascade,
    falls,
    solids: catalogue.solids,
    ...populate({ s, grid, extents, banks, cascade }),
  };
}

function sheetFor({ pose, state: s }) {
  const aspect = 1000 / 776,
    aim = new Vector3(...pose.target),
    eye = new Vector3(...pose.eye);
  const a = angleAt(aspect, eye.distanceTo(aim), s.macro);
  const camera = new PerspectiveCamera(
    (Math.atan(a) * 360) / PI,
    aspect,
    near,
    far,
  );
  camera.position.copy(eye);
  camera.lookAt(aim);
  camera.updateMatrixWorld();
  const projection = camera.projectionMatrix
    .clone()
    .multiply(camera.matrixWorldInverse);
  const focus = (scale * 388) / a;
  const depth = new Float32Array(W * H),
    label = new Uint16Array(W * H);
  // 1/z è affine sullo schermo, anche sulle facce molto oblique.
  function project(matrix = identity) {
    const e = projection.clone().multiply(matrix).elements;
    return (x, y, z) => {
      const q = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
      return [
        W / 2 + scale * 500 * (e[0] * x + e[4] * y + e[8] * z + e[12]) * q,
        centreY - scale * 388 * (e[1] * x + e[5] * y + e[9] * z + e[13]) * q,
        q,
      ];
    };
  }
  function triangle(A, B, C, id, limit = 0) {
    const x = A[0],
      y = A[1],
      u = B[0] - x,
      v = B[1] - y,
      r = C[0] - x,
      t = C[1] - y;
    const det = u * t - r * v;
    if (abs(det) < max(0.0001, limit)) return;
    const x0 = max(0, ceil(min(x, B[0], C[0]) - 0.5)),
      x1 = min(W - 1, floor(max(x, B[0], C[0]) - 0.5));
    const y0 = max(0, ceil(min(y, B[1], C[1]) - 0.5)),
      y1 = min(H - 1, floor(max(y, B[1], C[1]) - 0.5));
    if (x1 < x0 || y1 < y0) return;
    const du = t / det,
      dv = -r / det,
      dr = -v / det,
      dt = u / det;
    for (let j = y0; j <= y1; j++) {
      let m = (x0 + 0.5 - x) * du + (j + 0.5 - y) * dv,
        n = (x0 + 0.5 - x) * dr + (j + 0.5 - y) * dt;
      let k = j * W + x0;
      for (let i = x0; i <= x1; i++, k++, m += du, n += dr) {
        if (m < -1e-8 || n < -1e-8 || m + n > 1.00000001) continue;
        const q = A[2] + m * (B[2] - A[2]) + n * (C[2] - A[2]);
        if (q <= depth[k] * 1.0000001) continue;
        depth[k] = q;
        label[k] = id;
      }
    }
  }
  function quad(a, b, c, d, id) {
    triangle(a, b, c, id);
    triangle(a, c, d, id);
  }
  function crown(point, size, id) {
    const [x, y, z] = point,
      r = focus * z * size;
    for (let v = max(0, ceil(y - r)); v <= min(H - 1, y + r); v++) {
      const dx = Math.sqrt(max(0, r * r - (v - y) ** 2));
      for (let u = max(0, ceil(x - dx)); u <= min(W - 1, x + dx); u++) {
        const k = v * W + u;
        if (depth[k] < z) {
          depth[k] = z;
          label[k] = id;
        }
      }
    }
  }
  // Il terreno e l'acqua del fiume condividono la diagonale di PlaneGeometry.
  // Solo dopo il test di profondità si recuperano quota e maschera delle vie.
  function land({ grid, cascade, ways }) {
    const p = plate(s),
      { nx, nz } = p;
    const point = project();
    const sheet = Array.from(grid, (h, k) => {
      const x = p.x(k % nx),
        z = p.z(floor(k / nx));
      return [point(x, h, z), point(x, s.level + (cascade?.[4 * k] ?? 0), z)];
    });
    for (let i = 0; i < nx - 1; i++)
      for (let j = 0; j < nz - 1; j++) {
        const k = i + nx * j;
        for (let h = 0; h < 2; h++)
          quad(
            sheet[k + nx][h],
            sheet[k][h],
            sheet[k + 1][h],
            sheet[k + nx + 1][h],
            soil + h,
          );
      }
    const base = grid.reduce((a, b) => min(a, b), Infinity) - (s.slice ?? 1.6);
    for (const [side, [first, step, cells]] of [
      [0, 1, nx - 1],
      [0, nx, nz - 1],
      [nx - 1, nx, nz - 1],
      [nx * (nz - 1), 1, nx - 1],
    ].entries()) {
      const wall = (k) => point(p.x(k % nx), base, p.z(floor(k / nx)));
      for (let i = 0; i < cells; i++) {
        const k = first + i * step;
        quad(
          sheet[k][0],
          sheet[k + step][0],
          wall(k + step),
          wall(k),
          soil + 2 + side,
        );
        const rim = (t) =>
          sheet[t][grid[t] < s.level + (cascade?.[4 * t] ?? 0) ? 1 : 0];
        quad(
          rim(k),
          rim(k + step),
          sheet[k + step][0],
          sheet[k][0],
          soil + 6 + side,
        );
      }
    }
    const e = camera.matrixWorld.elements,
      mask = ways.mask;
    const [across, along] = p.map(1024),
      grain = across / p.width;
    const packed = mask?.length === 4 * across * along;
    // Il canale rosso unisce terra, assi e lastre. Gli ultimi due hanno
    // già una mesh, anche sui tratti sollevati che lasciano visibile il suolo.
    const earth = trackField(
      s.paths.filter((way) => way.paving === 0),
      1024,
      p,
    );
    for (let k = 0; k < label.length; k++) {
      if (label[k] !== soil) continue;
      const x = ((k % W) + 0.5 - W / 2) / focus,
        y = (centreY - 0.5 - floor(k / W)) / focus,
        z = depth[k];
      const Y = eye.y + (x * e[1] + y * e[5] - e[9]) / z;
      label[k] = soil + 32 + max(0, floor((Y - s.level) / 1.2));
      if (!mask) continue;
      const X = eye.x + (x * e[0] + y * e[4] - e[8]) / z,
        Z = eye.z + (x * e[2] + y * e[6] - e[10]) / z;
      const at = floor((X + p.hx) * grain) + across * floor((Z + p.hz) * grain);
      if ((packed && mask[4 * at + 1] >= 128) || earth?.[at] > 64)
        label[k] = road;
    }
  }
  // joinery.mjs emette 13 valori per vertice, una faccia alla volta.
  // Un quad è due triangoli consecutivi con lo stesso primo indice.
  // Accorpare le tegole e le superfici della stessa falda evita di
  // disegnare la tessellazione, soprattutto sui tetti in ardesia.
  function mesh(
    { vertices: v, indices, panes, paneStride = 6 },
    matrix = identity,
    group = road,
    style,
  ) {
    const position = project(matrix);
    const tower = style === 3;
    let panel = 0;
    const side2 = (start, k) =>
      (v[k] - v[start]) ** 2 +
      (v[k + 1] - v[start + 1]) ** 2 +
      (v[k + 2] - v[start + 2]) ** 2;
    // I vetri nascondono gli arredi minuti, salvo la lanterna del faro.
    for (let i = 0; !tower && i < panes.length; i += paneStride * 3) {
      const read = (j) => position(panes[j], panes[j + 1], panes[j + 2]);
      triangle(
        read(i),
        read(i + paneStride),
        read(i + 2 * paneStride),
        group + 40,
        12 * scale ** 2,
      );
    }
    for (let i = 0; i < indices.length;) {
      const start = indices[i] * 13,
        mat = v[start + 11];
      const side =
        abs(v[start + 4]) > 0.56 ? 0 : abs(v[start + 3]) > 0.65 ? 1 : 2;
      const count = indices[i] === indices[i + 3] ? 4 : 3;
      i += count === 4 ? 6 : 3;
      const feature =
        mat === MAT.glass ||
        mat === MAT.shoji ||
        mat === MAT.sign ||
        mat === MAT.marking;
      const tile = mat === MAT.tile || mat === MAT.ridge || mat === MAT.slate;
      const major =
        mat === MAT.plaster ||
        mat === MAT.concrete ||
        mat === MAT.stone ||
        tile;
      let id =
        group +
        (tower ? mat : feature ? 40 : tile ? 2 : major ? 5 : 12) +
        (!tower && !tile ? side : 0);
      // Tagli trasversali del tavolato. Per non trasformarli in retino
      // alla scala d'apertura, tenere una fuga ogni tre tavole.
      const board =
        group === road &&
        (mat === MAT.marineTimber || mat === MAT.wood) &&
        count === 4 &&
        v[start + 4] > 0.65 &&
        side2(start, start + 13) < 0.21 ** 2 &&
        side2(start, start + 39) > 0.65 ** 2;
      if (board) id = road + 70 + (floor(panel++ / 3) % 2);
      if (
        mat === MAT.wood &&
        (style === 1 || style === 2) &&
        count === 4 &&
        min(side2(start, start + 13), side2(start, start + 39)) <
          (style === 2 ? 0.24 : 0.066) ** 2
      )
        continue;
      const limit =
        (board || tile || tower
          ? 0
          : group === road
            ? 4
            : feature
              ? 7
              : major
                ? 10
                : 35) *
        scale ** 2;
      const a = position(v[start], v[start + 1], v[start + 2]);
      const b = position(v[start + 13], v[start + 14], v[start + 15]);
      const c = position(v[start + 26], v[start + 27], v[start + 28]);
      triangle(a, b, c, id, limit);
      if (count === 4) {
        const d = position(v[start + 39], v[start + 40], v[start + 41]);
        triangle(a, c, d, id, limit);
      }
    }
  }
  function solid(points, indices, mat, id, limit = 0, kinds) {
    const position = project(mat),
      v = [];
    for (let i = 0; i < points.length; i += 3)
      v.push(position(points[i], points[i + 1], points[i + 2]));
    const count = indices?.length ?? v.length;
    for (let i = 0; i < count; i += 3) {
      const a = indices?.[i] ?? i,
        b = indices?.[i + 1] ?? i + 1,
        c = indices?.[i + 2] ?? i + 2;
      triangle(v[a], v[b], v[c], id + (kinds?.[a] ?? 0), limit);
    }
  }
  function draw(g, m, id, limit = 0) {
    solid(
      g.attributes.position.array,
      g.index?.array,
      m,
      id,
      limit,
      g.attributes.kind?.array,
    );
  }
  function instances({ packets, solids }) {
    const stem = palmStem(),
      leaf = palmLeaf();
    const m = new Matrix4();
    let number = 0;
    for (const [i, p] of packets.entries()) {
      if (
        !p ||
        !(i === 10 || i === 12 || i >= treeStart || (i >= 15 && i <= 20))
      )
        continue;
      for (let k = 0; k < p.dry * 16; k += 16) {
        m.fromArray(p.matrices, k);
        const id = tree + (number++ % 4096);
        if (i === 12 || i === 10) draw(i === 12 ? stem : leaf, m, id);
        else if (i >= treeStart) {
          const { g } = specimen(i),
            point = project(m);
          draw(g, m, id, 1.3);
          // Il profilo della chioma segue i germogli e la loro ampiezza.
          // Il fusto mantiene l'andamento della mesh.
          const { buds, shoots } = g.userData;
          for (let n = 0; n < buds.length; n++) {
            const [x, y, z] = buds[n];
            const radius =
              m.elements[5] * min(0.06, max(0.037, 0.41 * shoots[n * 16 + 11]));
            crown(point(x, y, z), radius, id);
          }
        } else if (m.getMaxScaleOnAxis() > 1.4) {
          const { points, indices } = solids[i];
          solid(points, indices, m, soil + 128 + (number % 3200));
        }
      }
    }
    leaf.dispose();
    stem.dispose();
  }
  const world = model(s);
  land(world);
  for (const f of world.falls.filter(falling)) {
    const sheet = { vertices: [], uv: [], stream: [], sheet: [], indices: [] };
    appendCurtain(sheet, f, world.cascade);
    solid(
      sheet.vertices,
      sheet.indices,
      new Matrix4().makeTranslation(0, s.level, 0),
      detail + 1,
    );
  }
  for (const row of s.cascades ?? []) {
    const { points, indices } = silhouette(row);
    solid(
      points,
      indices,
      new Matrix4().makeTranslation(0, s.level, 0),
      detail + 1,
    );
  }
  if (world.ways.mesh) mesh(world.ways.mesh);
  if (world.ways.courtyard?.mesh) mesh(world.ways.courtyard.mesh);
  for (const { h, y, mesh: geometry } of world.district) {
    const m = new Matrix4()
      .makeRotationY((h.angle * PI) / 180)
      .setPosition(h.x, y, h.z);
    mesh(geometry, m, house, h.style);
  }
  if (s.boatMode === 1) {
    const [x, z, az] = s.mooring;
    const m = new Matrix4().makeRotationY(-az).setPosition(x, s.level, z);
    for (const g of hull()) {
      draw(g, m, detail, 1.7);
      g.dispose();
    }
  }
  instances(world);
  return { depth, label };
}

// Un solo tratto per frontiera, indipendentemente da quante facce vi
// concorrono. Le parti di due corpi che si coprono restano ben separate.
function contours({ label, depth }) {
  const layers = names.map(() => new Map());
  function edge(a, b, u, v) {
    const l = label[a],
      r = label[b];
    if (l === r && l >> 12 !== 3) return;
    // Il profilo appartiene all'oggetto che copre l'altro. Una finestra
    // sul muro è un dettaglio, due case distanti restano due sagome.
    let layer =
      (min(l, r) < road ? max(l, r) : depth[a] > depth[b] ? l : r) >> 12;
    if (
      l >> 12 === 3 &&
      r >> 12 === 3 &&
      abs(depth[a] - depth[b]) < depth[a] * depth[b] * 0.62
    ) {
      if (l === r) return;
      layer = 4;
    }
    const graph = layers[layer - 1];
    if (!graph.has(u)) graph.set(u, []);
    if (!graph.has(v)) graph.set(v, []);
    graph.get(u).push(v);
    graph.get(v).push(u);
  }
  for (let y = 1; y < H; y++)
    for (let x = 1; x < W; x++) {
      const k = x + y * W;
      const u = k + y;
      edge(k, k - 1, u, u + W + 1);
      edge(k, k - W, u, u + 1);
    }
  return layers;
}

// Douglas-Peucker. La precisione delle rette è più alta della fronda.
function reduce(points, tolerance) {
  const keep = new Uint8Array(points.length);
  const stack = [0, points.length - 1];
  while (stack.length) {
    const end = stack.pop(),
      start = stack.pop();
    keep[start] = keep[end] = 1;
    const [x, y] = points[start],
      [u, v] = points[end];
    const a = u - x,
      b = v - y,
      den = max(0.00001, a * a + b * b);
    let far = tolerance * tolerance,
      cut;
    for (let i = start + 1; i < end; i++) {
      const dx = points[i][0] - x,
        dy = points[i][1] - y;
      const t = min(1, max(0, (a * dx + b * dy) / den));
      const d = (dx - a * t) ** 2 + (dy - b * t) ** 2;
      if (d > far) {
        far = d;
        cut = i;
      }
    }
    if (cut) stack.push(start, cut, cut, end);
  }
  return points.filter((_, i) => keep[i]);
}

function lines(graph, index) {
  const list = [];
  function walk(start) {
    const points = [];
    let k = start,
      dir = 0;
    for (;;) {
      points.push([
        ((k % (W + 1)) - offsetX) / scale,
        (floor(k / (W + 1)) - offsetY) / scale,
      ]);
      const choices = graph.get(k);
      if (!choices.length) break;
      const next = choices.includes(k + dir) ? k + dir : choices[0];
      choices.splice(choices.indexOf(next), 1);
      const back = graph.get(next);
      back.splice(back.indexOf(k), 1);
      dir = next - k;
      k = next;
      if (k === start) {
        points.push(points[0]);
        break;
      }
    }
    if (points.length < 10) return;
    const simple = reduce(points, [1.15, 1, 0.95, 1, 1.6][index]);
    const path = [simple[0]];
    let length = 0;
    for (let j = 1; j < simple.length; j++) {
      const [x, y] = simple[j - 1],
        [u, v] = simple[j];
      const dist = hypot(u - x, v - y);
      length += dist;
      // I bordi rettilinei del tavolo possono superare l'intero quadro.
      // Spezzarli permette di tenere il passo anche sul tratto più lungo.
      const n = ceil(dist / 450);
      for (let k = 1; k < n; k++)
        path.push([round(x + ((u - x) * k) / n), round(y + ((v - y) * k) / n)]);
      path.push(simple[j]);
    }
    if (length < [13, 9, 7, 9, 19][index]) return;
    list.push(path);
  }
  for (const [k, v] of graph) if (v.length === 1) walk(k);
  for (const [k, v] of graph) while (v.length) walk(k);
  return list;
}
function paths(graph, index) {
  const list = lines(graph, index);
  const groups = [];
  // Riprendere dal capo più vicino evita di saltare da un'estremità
  // all'altra del quadro mentre si disegna la stessa facciata.
  let x = 0,
    y = 388,
    d = "",
    length = 0;
  const coord = index === 0 || index === 4 ? round : (v) => v;
  while (list.length) {
    let best = Infinity,
      at = 0,
      reverse = false;
    for (let i = 0; i < list.length; i++) {
      const path = list[i];
      for (let j = 0; j <= 1; j++) {
        const [a, b] = j === 0 ? path[0] : path.at(-1),
          q = (a - x) ** 2 + (b - y) ** 2;
        if (q < best) {
          best = q;
          at = i;
          reverse = !!j;
        }
      }
    }
    const path = list[at];
    list[at] = list.at(-1);
    list.pop();
    if (reverse) path.reverse();
    x = coord(path[0][0]);
    y = coord(path[0][1]);
    let move = true;
    for (let i = 1; i < path.length; i++) {
      const u = coord(path[i][0]),
        v = coord(path[i][1]);
      const dx = u - x,
        dy = v - y,
        len = hypot(dx, dy);
      if (!len) continue;
      if (length > 450 && length + len > 950) {
        groups.push(d);
        d = "";
        length = 0;
        move = true;
      }
      d += (move ? "M" + x + " " + y + "l" : " ") + dx + " " + dy;
      x = u;
      y = v;
      length += len;
      move = false;
    }
  }
  if (d) {
    if (length < 300 && groups.length) groups[groups.length - 1] += d;
    else groups.push(d);
  }
  return groups;
}
export function tratti(place) {
  return {
    layers: contours(sheetFor(place))
      .map((graph, i) => ({ name: names[i], paths: paths(graph, i) }))
      .filter((l) => l.paths.length),
  };
}
