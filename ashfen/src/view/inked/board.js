/* Ashfen Pass for the inked look: the same map from core/map.js, tile for
   tile and height for height, built again out of rock, turf and conifers,
   with some country round it to stand in. How the ground goes from one
   height to the next is in relief.js. What lies north of it all is in
   skyline.js, and the keep and the night over it all are in night.js.

   Everything here is in tiles, centred like the board scene.js knows, in a
   group that look.js scales up to metres. Whatever stands between the
   camera and a fight is made of paint marked `stands`, which steps aside:
   see WASH_STANDS in gouache.js. */

import * as THREE from "three";
import { MW, MH, CX, CZ, cell, inB } from "../../core/map.js";
import { INK_LAYER } from "../../remake/fighter.js";
import { seeded } from "../../remake/ornament.js";
import { buildBridge } from "./bridge.js";
import { LIFE } from "./figure.js";
import { gouache, swept } from "./gouache.js";
import { BED, LEDGE, RIVER, STEPS, TREAD, earth, paved, wet } from "./relief.js";
import { dye, fuse, join, place, rooted, whole } from "./shapes.js";
import { brink, buildSkyline } from "./skyline.js";

const WATER = -0.1, FAR = 34;                  // how far the country goes on past the map
const EDGES = [-20, -11, 0, 11, 20, Infinity];  // where one strip of the woods round it ends and the next begins
const DEEP = 1.3;                              // how much further down the river lies in a fight than it would if it only grew with the land
const SLIM = 0.55;                             // and how much less tall a bridge is there, and fallen rock, for on the map they are larger than life
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { lerp } = THREE.MathUtils;

const PAINT = {
  rock: [0x807a7e, 0x6f696f], earth: [0x7d6a58, 0x6b5a50], pine: [0x3d5650, 0x486258, 0x33494a], trunk: 0x5a463f,
  leaf: [0x5b6f4a, 0x6c7f52, 0x4c6148], stone: [0xaaa1ab, 0x978d9b], step: [0x8d8490, 0x817887, 0x989099], banner: 0x7a2a34, gold: 0xb9924a,
};

/* a soft random push for a point of a river's bank, the same for every point
   at the same place, so that neighbouring faces stay joined */
function wander(x, z, by) {
  const s = (a, c) => Math.sin(x * a + z * c);
  return [by * (0.6 * s(9.1, 2.7) + 0.4 * s(21.7, 17.3)), by * (0.6 * s(3.1, 8.3) + 0.4 * s(-18.3, 23.9))];
}

/* ---- the lie of the land ---- */

/* the tops of the tiles, cut fine enough for a slope to be round and for a
   river's bank to wander, and the feet of the hills that reach over the
   edge of the map. relief.js has the heights. The bed of the river is left
   out, for the water hides it */
const FINE = 10;
function tops() {
  const pos = [], idx = [];
  for (let y = -1; y <= MH; y++) for (let x = -1; x <= MW; x++) {
    if (wet(x, y)) continue;
    let rough = false;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) rough ||= earth(x + a - CX, y + b - CZ) !== earth(x - CX, y - CZ);
    if (!rough && !inB(x, y)) continue;
    const N = rough ? FINE : 1, base = pos.length / 3;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const X = x - CX - 0.5 + i / N, Z = y - CZ - 0.5 + j / N, [a, b] = bank(X, Z) ? wander(X, Z, 0.035) : [0, 0];
      pos.push(X + a, within(x, y, X, Z), Z + b);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = base + j * (N + 1) + i, b = a + N + 1;
      if (!inB(x, y) && [a, b, a + 1, b + 1].every((k) => Math.abs(pos[k * 3 + 1]) < 1e-3)) continue;      // the country lies there already
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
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

/* the height of a point of one tile, its edges included, where the next one may be the river */
const within = (x, y, X, Z) => earth(THREE.MathUtils.clamp(X, x - CX - 0.4999, x - CX + 0.4999), THREE.MathUtils.clamp(Z, y - CZ - 0.4999, y - CZ + 0.4999));

/* whether a point lies on the line between the river and its bank */
function bank(X, Z) {
  const x = X + CX + 0.5, y = Z + CZ + 0.5, is = new Set();
  for (const a of [-0.01, 0.01]) for (const b of [-0.01, 0.01]) is.add(wet(Math.floor(x + a), Math.floor(y + b)));
  return is.size > 1;
}

/* the banks: earth, and rock where a hill comes down to the water. Each
   swells toward its foot, and is broken into uneven courses. They come in
   two pieces, what is over the level of the plain and what is under it, for
   in a fight a hill keeps its height and the river does not */
function banks(under) {
  const pos = [], col = [], idx = [], c = new THREE.Color();
  const face = (x0, z0, x1, z1, high, out) => {
    const M = under ? 5 : 3, N = FINE, base = pos.length / 3;
    if (!under && Math.max(...Array.from({ length: N + 1 }, (_, i) => high(lerp(x0, x1, i / N), lerp(z0, z1, i / N)))) < 1e-3) return;
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const u = i / N, X = lerp(x0, x1, u), Z = lerp(z0, z1, u), hi = high(X, Z), y = under ? lerp(0, BED, j / M) : lerp(hi, 0, j / M), v = (hi - y) / (hi - BED), bulge = i % N ? (0.05 + 0.03 * Math.sin(X * 17 + Z * 13 + j * 2.4)) * v : 0;     // none at the corners, where two faces meet
      const [a, b] = wander(X, Z, 0.035);
      pos.push(X + a + out[0] * bulge, y, Z + b + out[1] * bulge);
      c.set((hi > 0.1 ? PAINT.rock : PAINT.earth)[((i >> 1) + j) % 2]).toArray(col, col.length);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  };
  for (let y = -1; y <= MH; y++) for (let x = -1; x <= MW; x++) {
    if (wet(x, y)) continue;
    const X = x - CX, Z = y - CZ, high = (a, b) => within(x, y, a, b);
    if (wet(x + 1, y)) face(X + 0.5, Z + 0.5, X + 0.5, Z - 0.5, high, [1, 0]);
    if (wet(x - 1, y)) face(X - 0.5, Z - 0.5, X - 0.5, Z + 0.5, high, [-1, 0]);
    if (wet(x, y + 1)) face(X - 0.5, Z + 0.5, X + 0.5, Z + 0.5, high, [0, 1]);
    if (wet(x, y - 1)) face(X + 0.5, Z - 0.5, X - 0.5, Z - 0.5, high, [0, -1]);
  }
  const r0 = RIVER - CZ - 0.5, W = MW / 2 + 1, flat = () => 0;
  if (under) for (const [a, b] of [[-W - FAR, -W], [W, W + FAR]]) { face(a, r0, b, r0, flat, [0, 1]); face(b, r0 + 1, a, r0 + 1, flat, [0, -1]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const flatFaced = g.toNonIndexed();
  flatFaced.computeVertexNormals();
  return flatFaced;
}

/* the steps round the paved floor, course after course of worn blocks. Where
   the floor turns a corner they turn it too */
function steps() {
  const rnd = seeded(23), pos = [], shades = [], TOP = 0.6, high = (TOP - 0.3) / STEPS;
  const quad = (a, b, c, d, shade) => { pos.push(...a, ...b, ...c, ...c, ...b, ...d); for (let i = 0; i < 6; i++) shades.push(shade); };
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (!paved(x, y) || paved(x + nx, y + ny)) continue;
    // along the edge, to his left as one comes down it. At each end the course is cut to meet the next, however that turns
    const tx = ny, ty = -nx, end = (s) => (paved(x + s * tx, y + s * ty) ? (paved(x + s * tx + nx, y + s * ty + ny) ? -1 : 0) : 1), ends = [end(-1), end(1)];
    const at = (u, out, h) => { const along = lerp(-0.5 - ends[0] * out, 0.5 + ends[1] * out, u); return [x - CX + nx * (0.5 + out) + tx * along, h, y - CZ + ny * (0.5 + out) + ty * along]; };
    for (let k = 0; k < STEPS; k++) {
      const inner = k ? LEDGE + TREAD * (k - 1) : 0, outer = LEDGE + TREAD * k, h = TOP - high * k, n = 5, cuts = [0, ...Array.from({ length: n - 1 }, (_, i) => (i + 1 + (rnd() - 0.5) * 0.6) / n), 1];
      for (let i = 0; i < n; i++) {
        const [a, b] = [cuts[i], cuts[i + 1]], shade = PAINT.step[Math.floor(rnd() * 3)];
        quad(at(a, inner, h), at(a, outer, h), at(b, inner, h), at(b, outer, h), shade);
        quad(at(a, outer, h), at(a, outer, h - high - (k === STEPS - 1 ? 0.05 : 0)), at(b, outer, h), at(b, outer, h - high - (k === STEPS - 1 ? 0.05 : 0)), shade);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return dye(g, (i) => shades[i]);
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

/* how a conifer takes the wind, tall as it is and rooted at (x, z): it leans further the higher up, and the
   ends of its boughs shiver. A gust moves the top of it by a fifteenth of its height */
const windy = (x, z, tall) => (X, Y, Z) => { const u = Math.max(0, Y / tall), r = Math.min(1, Math.hypot(X - x, Z - z) / (tall * 0.28)); return [tall * (0.066 * u ** 1.6 + 0.012 * r), 0.25 + 0.75 * r]; };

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

export function buildBoard() {
  const board = new THREE.Group(), rnd = seeded(41);
  const paint = { ground: gouache("ground"), wall: gouache("wall"), pine: gouache("prop", { stands: true, sway: true }), leaf: gouache("prop", { side: THREE.DoubleSide, stands: true, sway: true, leaf: true }), water: gouache("water"), step: gouache("prop"), whole: gouache("prop", { stands: true, whole: true }), timber: gouache("prop", { open: true }), railing: gouache("prop", { stands: true, whole: true, open: true }) };
  const add = (geo, mat, { cast = true, ink = true } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast; m.receiveShadow = true;
    if (ink) m.layers.enable(INK_LAYER);
    if (geo.attributes.stir) m.customDepthMaterial = swept;
    board.add(m);
    return m;
  };
  /* the ground keeps its height while the rest of the land grows, see land in figure.js */
  const lie = [add(tops(), paint.ground), add(banks(false), paint.wall), add(steps(), paint.step)];
  board.userData.ground = lie.map((mesh, i) => ({ mesh, block: i === 2 ? 12 : null }));
  /* but not the river. That comes to lie well under the boards of a bridge, or there would be no room for what holds them up */
  const sunk = [add(banks(true), paint.wall)], slim = [];
  board.userData.level = (s) => {
    const k = (s - 1) / (LIFE - 1);
    for (const m of lie) m.scale.y = 1 / s;
    for (const m of sunk) m.scale.y = lerp(1, DEEP, k);
    for (const m of slim) m.scale.y = lerp(1, SLIM, k);
    for (const keep of low) keep(s);
  };

  const water = add(place(new THREE.PlaneGeometry(MW + FAR * 2, 1), { at: [0, WATER, RIVER - CZ], turn: [-Math.PI / 2, 0, 0] }), paint.water, { cast: false });
  water.renderOrder = -1;
  sunk.push(water);

  const pines = [], bushes = [], low = [], timber = [], railings = [];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = cell(x, y), X = x - CX, Z = y - CZ, stand = (geo, mat, off, size = 1) => { const m = add(geo, mat); (mat === paint.leaf ? bushes : pines).push(m); m.customDepthMaterial = swept; m.position.set(X + (rnd() - 0.5) * off, t.h, Z + (rnd() - 0.5) * off); m.rotation.y = rnd() * 6.28; m.scale.setScalar(size); return m; };
    // a unit can stand in a wood, so its trees keep to the back and the sides of the tile
    if (t.tree) for (const [dx, dz, s] of [[-0.30, -0.24, 1.25], [0.27, -0.30, 1.5], [0.36, 0.16, 0.8]]) { const m = stand(conifer(rnd, s), paint.pine, 0.06); m.position.add(V(dx, 0, dz)); m.userData.tall = s; }
    if (t.bush) stand(brush(rnd), paint.leaf, 0.08, 1.1);
    if (t.bridge && !(inB(x - 1, y) && cell(x - 1, y).bridge)) { let w = 1; while (inB(x + w, y) && cell(x + w, y).bridge) w++; const { frame, rails } = buildBridge(seeded(x + 5), w, X + (w - 1) / 2, Z); timber.push(frame); railings.push(rails); for (let i = 0; i < 51; i++) rnd(); }      // the woods stand where they have always stood
  }
  slim.push(add(join(timber), paint.timber), add(join(railings), paint.railing));
  // all the trees are one mesh and all the bushes another, so each point has to know where it is rooted and how it takes the wind
  for (const { geometry, position: at, userData: { tall } } of pines) rooted(geometry, at.x, at.z, windy(0, 0, tall));
  for (const m of bushes) {
    const P = m.geometry.attributes.position, at = m.position;
    rooted(m.geometry, at.x, at.z, (x, y) => [y ** 1.5 * 0.5 * m.scale.x, 0.8]);
    m.geometry.setAttribute("root", new THREE.BufferAttribute(new Float32Array(P.count * 3).map((_, i) => at.getComponent(i % 3)), 3));
  }
  /* brush is knee high wherever it grows. Were it to spread with the land as the
     trees do, it would stand over the heads of two who fight in it */
  for (const { geometry: g } of fuse(bushes, board)) {
    const { position: P, stir, root } = g.attributes, at = P.array.slice(), sway = stir.array.slice(); let was = 1;
    g.deleteAttribute("root");
    low.push((s) => {
      if (s === was) return; was = s;
      for (let i = 0; i < at.length; i++) P.array[i] = root.array[i] + (at[i] - root.array[i]) / s;
      for (let i = 0; i < sway.length; i += 4) stir.array[i + 2] = sway[i + 2] / s;
      P.needsUpdate = stir.needsUpdate = true;
    });
  }

  /* fallen rock at the foot of the hills, in the corners of the tiles, where nobody
     walks or fights. In a fight it is no more than shin high, so it never has to leave the picture.
     And round the map a scatter of rock and trees, thicker with distance, so that it
     does not end at a line */
  const fallen = [], loose = [], woods = new THREE.Group();
  for (const [x, y] of [[3.36, 1.42], [8.7, 2.4], [4.37, 3.3], [7.63, 3.3], [3.36, 0.4], [7.7, 0.36]]) for (const size of [0.07, 0.054, 0.042]) fallen.push(place(rock(rnd, size + rnd() * 0.012), { at: [x - CX + (rnd() - 0.5) * 0.16, 0.005, y - CZ + (rnd() - 0.5) * 0.16], turn: [0, rnd() * 6, 0] }));
  const TALL = [0, 1, 2].map((i) => 1.5 + i * 0.28), kinds = TALL.map((tall) => conifer(rnd, tall)), spots = [[], [], []];
  for (let k = 0; k < 900; k++) {
    const a = rnd() * 6.283, r = 1 + 30 * rnd() ** 1.25, w = MW / 2 + r, h = MH / 2 + r, q = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const X = (Math.cos(a) / q) * w, Z = (Math.sin(a) / q) * h;
    if (Math.abs(Z - (RIVER - CZ)) < 0.9 || (Z > 0 && r < 7 && Math.abs(X) < 9 && rnd() < 0.8)) continue;     // the camera looks in over this side
    if (Math.sin(X * 0.55 + 1) + Math.sin(Z * 0.6 + X * 0.2) < -0.25 + (r < 3 ? 0.9 : 0)) { if (rnd() < 0.16) { const r = place(rock(rnd, 0.08 + rnd() * 0.22), { at: [X, 0, Z], turn: [0, rnd() * 6, 0] }); if (Z > brink(X) + 0.2) loose.push(whole(r, X, Z)); } continue; }
    const turn = rnd() * 6, size = 0.7 + rnd() * 0.6, spot = new THREE.Matrix4().compose(V(X, 0, Z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turn), V(size, size, size));
    if (Z > brink(X) + 0.2) spots[k % 3].push(spot);
  }
  // in strips from west to east, so that those nobody sees, and the moon's shadows of them, can be left out
  const strip = (m) => EDGES.findIndex((x) => m.elements[12] < x);
  EDGES.forEach((_, n) => {
    const here = kinds.flatMap((g, i) => spots[i].filter((s) => strip(s) === n).map((s) => { const [x, , z] = s.elements.slice(12); return rooted(g.clone().applyMatrix4(s), x, z, windy(x, z, TALL[i] * s.getMaxScaleOnAxis())); }));
    if (here.length) woods.add(add(join(here), paint.pine));
  });
  board.add(woods);
  slim.push(add(join(fallen), paint.step)); add(join(loose), paint.whole);
  fuse(pines, board);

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
