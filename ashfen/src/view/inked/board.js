/* Ashfen Pass for the inked look: the same map from core/map.js, tile for
   tile and height for height, built again out of rock, turf and conifers,
   with some country round it to stand in. What lies north of it is in
   skyline.js, and the keep and the night over it all are in night.js.

   Everything here is in tiles, centred like the board scene.js knows, in a
   group that look.js scales up to metres. Whatever stands between the
   camera and a fight is made of paint marked `stands`, which steps aside:
   see WASH_STANDS in gouache.js. */

import * as THREE from "three";
import { MW, MH, CX, CZ, cell, inB } from "../../core/map.js";
import { INK_LAYER } from "../../remake/fighter.js";
import { seeded } from "../../remake/ornament.js";
import { gouache } from "./gouache.js";
import { dye, join, place } from "./shapes.js";
import { brink, buildSkyline } from "./skyline.js";

const WATER = -0.1, BED = -0.35, FAR = 34;     // how far the country goes on past the map
const RIVER = 4;                               // the row it runs along, in and out of the map
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { lerp } = THREE.MathUtils;

const PAINT = {
  rock: [0x8d8494, 0x7b7284], earth: [0x7d6a58, 0x6b5a50], pine: [0x3d5650, 0x486258, 0x33494a], trunk: 0x5a463f,
  leaf: [0x5b6f4a, 0x6c7f52, 0x4c6148], stone: [0xaaa1ab, 0x978d9b], wood: [0x8b6d52, 0x745a49], banner: 0x7a2a34, gold: 0xb9924a,
};

/* a soft random push for a point of a rock face, the same for every point
   at the same place, so that neighbouring faces stay joined */
function wander(x, y, z, by) {
  const s = (a, b, c) => Math.sin(x * a + y * b + z * c);
  return [by * (0.6 * s(9.1, 5.3, 2.7) + 0.4 * s(21.7, -13.1, 17.3)), by * (0.6 * s(3.1, 7.9, 8.3) + 0.4 * s(-18.3, 11.7, 23.9))];
}

/* ---- the lie of the land ---- */

const level = (x, y) => (inB(x, y) ? (cell(x, y).water ? BED : cell(x, y).h) : y === RIVER ? BED : 0);

/* the tops of the tiles, cut fine enough for their edges to wander */
function tops() {
  const N = 5, pos = [], idx = [];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const h = level(x, y), base = pos.length / 3;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const X = x - CX - 0.5 + i / N, Z = y - CZ - 0.5 + j / N, [a, b] = edge(X, Z) ? wander(X, h, Z, 0.035) : [0, 0];
      pos.push(X + a, h, Z + b);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  // and the country round the map, with the river's channel left open in it
  const lay = (x0, x1, z0, z1) => { const b = pos.length / 3; pos.push(x0, 0, z0, x0, 0, z1, x1, 0, z0, x1, 0, z1); idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); };
  const W = MW / 2, H = MH / 2, r0 = RIVER - CZ - 0.5, r1 = r0 + 1;
  lay(-W - FAR, W + FAR, H, H + FAR);
  for (const [a, b] of [[-W - FAR, -W], [W, W + FAR]]) { lay(a, b, -H, r0); lay(a, b, r1, H); }
  // to the north it ends in a cliff
  for (let x = -W - FAR; x < W + FAR; x += 0.2) { const b = pos.length / 3, e = x + 0.2; pos.push(x, 0, brink(x), x, 0, -H, e, 0, brink(e), e, 0, -H); idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* whether a point lies on the line between two tiles of different heights */
function edge(X, Z) {
  const x = X + CX + 0.5, y = Z + CZ + 0.5, hs = new Set();
  for (const a of [-0.01, 0.01]) for (const b of [-0.01, 0.01]) hs.add(level(Math.floor(x + a), Math.floor(y + b)));
  return hs.size > 1;
}

/* the faces between them: rock under the hills, earth along the river. Each
   swells toward its foot, and is broken into uneven courses */
function walls() {
  const N = 5, pos = [], col = [], idx = [], c = new THREE.Color();
  const face = (x0, z0, x1, z1, hi, lo, out) => {
    const M = Math.max(2, Math.round((hi - lo) / 0.12)), base = pos.length / 3, shades = lo < -0.2 ? PAINT.earth : PAINT.rock;
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const u = i / N, v = j / M, X = lerp(x0, x1, u), Z = lerp(z0, z1, u), y = lerp(hi, lo, v), bulge = i % N ? (0.05 + 0.03 * Math.sin(X * 17 + Z * 13 + j * 2.4)) * v : 0;     // none at the corners, where two faces meet
      const [a, b] = wander(X, hi, Z, 0.035);
      pos.push(X + a + out[0] * bulge, y, Z + b + out[1] * bulge);
      c.set(shades[(i + j) % 2]).toArray(col, col.length);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  };
  for (let y = -1; y <= MH; y++) for (let x = -1; x <= MW; x++) {
    const h = level(x, y), X = x - CX, Z = y - CZ;
    if (level(x + 1, y) < h) face(X + 0.5, Z + 0.5, X + 0.5, Z - 0.5, h, level(x + 1, y), [1, 0]);
    if (level(x - 1, y) < h) face(X - 0.5, Z - 0.5, X - 0.5, Z + 0.5, h, level(x - 1, y), [-1, 0]);
    if (level(x, y + 1) < h) face(X - 0.5, Z + 0.5, X + 0.5, Z + 0.5, h, level(x, y + 1), [0, 1]);
    if (level(x, y - 1) < h) face(X + 0.5, Z - 0.5, X - 0.5, Z - 0.5, h, level(x, y - 1), [0, -1]);
  }
  const r0 = RIVER - CZ - 0.5, W = MW / 2 + 1;
  for (const [a, b] of [[-W - FAR, -W], [W, W + FAR]]) { face(a, r0, b, r0, 0, BED, [0, 1]); face(b, r0 + 1, a, r0 + 1, 0, BED, [0, -1]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/* ---- what stands on it ---- */

/* a rock: a lump with its corners knocked about */
function rock(rnd, size) {
  const g = new THREE.IcosahedronGeometry(size, 1), p = g.attributes.position, seed = rnd() * 9;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + 0.22 * Math.sin(p.getX(i) / size * 3.1 + seed) * Math.cos(p.getZ(i) / size * 2.7 + seed * 2);
    p.setXYZ(i, p.getX(i) * k, Math.max(-0.2 * size, p.getY(i) * k * 0.72), p.getZ(i) * k);
  }
  return dye(g, PAINT.rock[rnd() > 0.5 ? 1 : 0]);
}

/* a conifer: skirts of boughs one over the other, each with a ragged hem,
   darker toward the ground */
function conifer(rnd, tall) {
  const parts = [dye(place(new THREE.CylinderGeometry(0.035, 0.055, tall * 0.3, 6), { at: [0, tall * 0.15, 0] }), PAINT.trunk)];
  const rows = 5, bend = (rnd() - 0.5) * 0.12;
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1), y = tall * lerp(0.2, 0.74, t), wide = tall * lerp(0.30, 0.10, t ** 0.85), high = tall * lerp(0.30, 0.27, t), n = 11, turn = rnd() * 6;
    const pos = [], top = [bend * (y + high), y + high, 0], rim = [];
    for (let i = 0; i < n * 2; i++) {
      const a = turn + (i / (n * 2)) * Math.PI * 2, k = i % 2 ? 0.70 : 1 + (rnd() - 0.5) * 0.22;
      rim.push([bend * y + Math.cos(a) * wide * k, y + (i % 2 ? 0.05 : -0.02) * tall, Math.sin(a) * wide * k]);
    }
    rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; pos.push(...top, ...q, ...p, ...p, ...q, bend * y, y + 0.03 * tall, 0); });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const shade = PAINT.pine[r === 0 ? 2 : (r + (rnd() > 0.6 ? 1 : 0)) % 2];
    parts.push(dye(g, shade));
  }
  return join(parts);
}

/* a tuft of brush: long leaves out of one root, knee high to a man */
function brush(rnd) {
  const pos = [], shades = [];
  for (let k = 0; k < 40; k++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.27, lean = 0.10 + r * 0.55, h = lerp(0.25, 0.15, r / 0.27) * (0.75 + rnd() * 0.5), w = 0.022 + rnd() * 0.018;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, b = a + (rnd() - 0.5) * 1.6, dx = Math.cos(b), dz = Math.sin(b), sx = -dz * w, sz = dx * w;
    const m = [x + dx * lean * h * 1.1, h * 0.62, z + dz * lean * h * 1.1], t = [x + dx * lean * h * 3.2, h, z + dz * lean * h * 3.2];
    pos.push(x - sx * 0.6, 0, z - sz * 0.6, x + sx * 0.6, 0, z + sz * 0.6, m[0] + sx, m[1], m[2] + sz, x - sx * 0.6, 0, z - sz * 0.6, m[0] + sx, m[1], m[2] + sz, m[0] - sx, m[1], m[2] - sz, m[0] - sx, m[1], m[2] - sz, m[0] + sx, m[1], m[2] + sz, ...t);
    const c = PAINT.leaf[Math.floor(rnd() * 3)];
    for (let i = 0; i < 9; i++) shades.push(c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // lit from above like the ground it grows from, or half the leaves would be in the dark
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) { const v = V(n.getX(i), n.getY(i), n.getZ(i)); if (v.y < 0) v.negate(); v.y += 0.8; v.normalize().toArray(n.array, i * 3); }
  return dye(g, (i) => shades[i]);
}

/* a bridge over a run of w tiles: planks across, a beam and posts either side */
function bridge(rnd, w) {
  const parts = [], n = 9;
  for (let i = 0; i < n; i++) {
    const z = -0.56 + (i + 0.5) * (1.12 / n);
    parts.push(dye(place(new THREE.BoxGeometry(w - 0.06 + (rnd() - 0.5) * 0.07, 0.045, 1.12 / n - 0.014), { at: [(rnd() - 0.5) * 0.03, -0.022 + rnd() * 0.006, z], turn: [0, (rnd() - 0.5) * 0.03, 0] }), PAINT.wood[rnd() > 0.5 ? 1 : 0]));
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.05);
    parts.push(dye(place(new THREE.BoxGeometry(0.06, 0.08, 1.2), { at: [x, -0.09, 0] }), PAINT.wood[1]));
    parts.push(dye(place(new THREE.BoxGeometry(0.04, 0.04, 1.12), { at: [x, 0.2, 0], turn: [0.02 * s, 0, 0] }), PAINT.wood[0]));
    for (const z of [-0.5, 0, 0.5]) parts.push(dye(place(new THREE.BoxGeometry(0.055, z ? 0.62 : 0.34, 0.055), { at: [x, z ? -0.05 : 0.08, z], turn: [0, rnd() * 0.3, 0] }), PAINT.wood[1]));
  }
  return join(parts);
}

export function buildBoard() {
  const board = new THREE.Group(), rnd = seeded(41);
  const paint = { ground: gouache("ground"), wall: gouache("wall"), prop: gouache("prop", { stands: true }), leaf: gouache("prop", { side: THREE.DoubleSide, stands: true, sway: true }), water: gouache("water") };
  const add = (geo, mat, { cast = true, ink = true } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast; m.receiveShadow = true;
    if (ink) m.layers.enable(INK_LAYER);
    board.add(m);
    return m;
  };
  add(tops(), paint.ground);
  add(walls(), paint.wall);

  const water = add(place(new THREE.PlaneGeometry(MW + FAR * 2, 1), { at: [0, WATER, RIVER - CZ], turn: [-Math.PI / 2, 0, 0] }), paint.water, { cast: false });
  water.renderOrder = -1;

  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = cell(x, y), X = x - CX, Z = y - CZ, stand = (geo, mat, off, size = 1) => { const m = add(geo, mat); m.position.set(X + (rnd() - 0.5) * off, t.h, Z + (rnd() - 0.5) * off); m.rotation.y = rnd() * 6.28; m.scale.setScalar(size); return m; };
    // a unit can stand in a wood, so its trees keep to the back and the sides of the tile
    if (t.tree) for (const [dx, dz, s] of [[-0.30, -0.24, 1.25], [0.27, -0.30, 1.5], [0.36, 0.16, 0.8]]) stand(conifer(rnd, s), paint.prop, 0.06).position.add(V(dx, 0, dz));
    if (t.bush) stand(brush(rnd), paint.leaf, 0.08, 1.1);
    if (t.bridge && !(inB(x - 1, y) && cell(x - 1, y).bridge)) { let w = 1; while (inB(x + w, y) && cell(x + w, y).bridge) w++; add(bridge(rnd, w), paint.prop).position.set(X + (w - 1) / 2, 0, Z); }
  }

  /* fallen rock at the foot of the hills, and round the map a scatter of
     rock and trees, thicker with distance, so that it does not end at a line */
  const loose = [], woods = new THREE.Group();
  for (const [x, y] of [[3.62, 1.1], [8.42, 2.35], [4.4, 3.45], [7.55, 3.4], [3.6, 0.35], [8.45, 0.7]]) for (let k = 0; k < 3; k++) loose.push(place(rock(rnd, 0.05 + rnd() * 0.07), { at: [x - CX + (rnd() - 0.5) * 0.35, 0.01, y - CZ + (rnd() - 0.5) * 0.35], turn: [0, rnd() * 6, 0] }));
  const kinds = [0, 1, 2].map((i) => conifer(rnd, 1.5 + i * 0.28)), spots = [[], [], []];
  for (let k = 0; k < 900; k++) {
    const a = rnd() * 6.283, r = 1 + 30 * rnd() ** 1.25, w = MW / 2 + r, h = MH / 2 + r, q = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const X = (Math.cos(a) / q) * w, Z = (Math.sin(a) / q) * h;
    if (Math.abs(Z - (RIVER - CZ)) < 0.9 || (Z > 0 && r < 7 && Math.abs(X) < 9 && rnd() < 0.8)) continue;     // the camera looks in over this side
    if (Math.sin(X * 0.55 + 1) + Math.sin(Z * 0.6 + X * 0.2) < -0.25 + (r < 3 ? 0.9 : 0)) { if (rnd() < 0.16) { const r = place(rock(rnd, 0.08 + rnd() * 0.22), { at: [X, 0, Z], turn: [0, rnd() * 6, 0] }); if (Z > brink(X) + 0.2) loose.push(r); } continue; }
    const spot = new THREE.Matrix4().compose(V(X, 0, Z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rnd() * 6), V(1, 1, 1).multiplyScalar(0.7 + rnd() * 0.6));
    if (Z > brink(X) + 0.2) spots[k % 3].push(spot);
  }
  kinds.forEach((g, i) => { const m = new THREE.InstancedMesh(g, paint.prop, spots[i].length); spots[i].forEach((s, k) => m.setMatrixAt(k, s)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.layers.enable(INK_LAYER); woods.add(m); });
  board.add(woods);
  add(join(loose), paint.prop);

  /* past the cliff. A fight is seen from down here, and for that the land goes on instead, as far as the
     painted backdrop. It comes up out of the dark over the valley, which itself stays where it is: anything
     that moved out there would be seen to */
  const skyline = buildSkyline(), night = gouache("ground");
  night.transparent = true;
  const on = add(place(new THREE.PlaneGeometry(MW + FAR * 2, FAR), { at: [0, -0.01, -MH / 2 - FAR / 2], turn: [-Math.PI / 2, 0, 0] }), night, { cast: false });
  on.renderOrder = 1;                             // over the glow of the mountain
  board.add(skyline);
  board.userData.recede = (near, yaw) => {
    const over = THREE.MathUtils.smoothstep(near, 0.2, 0.6);
    night.opacity = over; night.depthWrite = over === 1; on.visible = over > 0; skyline.visible = over < 1;
    woods.scale.y = 1 - (yaw ? 0.5 : 0.98) * THREE.MathUtils.smoothstep(near, 0.3, 0.85);       // at their true size they would stand before the moon, and hide the hills from whoever looks west or east
  };
  return board;
}
