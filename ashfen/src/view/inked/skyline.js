/* what lies north of the keep: the ruined city on its crag and the burning
   mountain, built in small. They are the ones painted in remake/backdrop.js,
   in the same order from left to right, so that what the map shows above the
   keep is what stands behind a fight there.

   In tiles, like the rest of the board. The nearer a tower is to the keep
   the taller it can be before the map's camera cuts its top off, so the tall
   ones stand in front. */

import * as THREE from "three";
import { INK_LAYER } from "../../remake/fighter.js";
import { seeded } from "../../remake/ornament.js";
import { gouache } from "./gouache.js";
import { dye, join, place } from "./shapes.js";

const { lerp } = THREE.MathUtils;
const PAINT = { crag: [0x716a7e, 0x686175, 0x7a7387], wall: [0x6d7388, 0x646a80, 0x767c92], roof: [0x3e4a63, 0x36405a], ash: [0x6e4c54, 0x553c46, 0x7c565c] };
const LIT = 0xffa848, HOT = 0xffc060, LAVA = 0xf4551a;

/* where the towers stand: x, z, how wide, how tall, and whether the top is
   broken off. The tall city on the left, and a lower one between it and the
   mountain */
const TOWERS = [
  [-9.6, -7.2, 0.24, 1.35], [-8.7, -6.6, 0.30, 1.75], [-7.9, -7.5, 0.26, 1.7, true], [-7.2, -6.5, 0.36, 2.15], [-6.3, -7.3, 0.30, 1.95],
  [-5.5, -6.4, 0.32, 1.7, true], [-4.7, -6.9, 0.42, 2.45], [-3.9, -6.2, 0.26, 2.0], [-3.2, -7.4, 0.36, 2.1], [-2.5, -6.3, 0.38, 2.6], [-1.7, -7.1, 0.28, 2.0],
  [-1.0, -6.3, 0.28, 1.65, true], [-0.2, -7.0, 0.34, 1.9], [0.7, -6.4, 0.24, 1.35],
  [1.7, -6.9, 0.22, 1.1], [2.4, -6.4, 0.26, 1.35], [3.1, -7.2, 0.24, 1.3, true], [3.7, -6.5, 0.20, 1.05],
];
const WALLS = [[1, 3], [3, 5], [5, 7], [7, 9], [9, 11], [11, 13], [14, 15], [15, 17]];     // from which tower to which a wall runs
const CRAG = [[-8.6, -7.4, 2.0, 0.45], [-6.2, -7.3, 2.3, 0.62], [-3.4, -7.3, 2.4, 0.75], [-0.8, -7.2, 2.0, 0.5], [2.6, -7.1, 1.8, 0.34]];     // x, z, radius, height
const FIRE = { x: 7.0, z: -7.35, wide: 2.5, high: 1.7, mouth: 0.34 };
const RUNS = [[1.5, 0.12, 0.95, 1], [1.85, 0.4, 0.78, 0.55, 1.5], [0.85, 0.12, 0.62, 0.7], [2.2, 0.12, 0.72, 0.8], [2.6, 0.36, 0.6, 0.45, 2.2]];     // the way each run of lava goes, from where to where, how wide it is, and the way of the one it leaves

/* how far in or out the foot of a hill wanders */
const ragged = (a, r, seed) => 1 + r * (0.12 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 7 + seed * 2) + 0.05 * Math.sin(a * 13 + seed));

/* a hill, out of rings of points: high(r, a) is its height at so much of its
   radius out, on the bearing a */
function hill(at, wide, high, colour, { rings = 7, round = 22 } = {}) {
  const pos = [], shades = [], p = (i, j) => { const r = (i / rings) ** 0.85, a = (j / round) * Math.PI * 2; return [at[0] + Math.cos(a) * r * wide * ragged(a, r, at[0]), high(r, a), at[1] + Math.sin(a) * r * wide * ragged(a, r, at[0])]; };
  for (let i = 0; i < rings; i++) for (let j = 0; j < round; j++) {
    const a = p(i, j), b = p(i, j + 1), c = p(i + 1, j), d = p(i + 1, j + 1);
    pos.push(...a, ...b, ...c, ...b, ...d, ...c);
    for (let k = 0; k < 6; k++) shades.push(colour(i, j));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return dye(g, (i) => shades[i]);
}

/* a tower: a shaft, a gallery out on corbels with its battlements, a steep
   roof that sweeps in as it rises, and a pinnacle at each corner. Or no
   roof, and a broken edge */
function tower(rnd, [x, z, w, tall, broken], stone, light) {
  const r = w / 2, turn = Math.PI / 8 + (rnd() - 0.5) * 0.3, shaft = broken ? tall * 0.9 : tall * 0.62, wall = PAINT.wall[Math.floor(rnd() * 3)], roof = PAINT.roof[rnd() > 0.5 ? 1 : 0];
  const put = (g, c, at, o = {}) => stone.push(dye(place(g, { at: [x + at[0], at[1], z + at[2]], turn: [0, turn, 0], ...o }), c));
  put(new THREE.CylinderGeometry(r * 0.94, r * 1.12, shaft, 8), wall, [0, shaft / 2, 0]);
  if (broken) {
    for (let i = 0; i < 6; i++) { const a = turn + i * 1.05, h = w * (0.2 + rnd() * 0.75); put(new THREE.BoxGeometry(r * 0.75, h, r * 0.3), wall, [Math.sin(a) * r * 0.78, shaft + h / 2 - 0.02, Math.cos(a) * r * 0.78], { turn: [0, a, (rnd() - 0.5) * 0.2] }); }
  } else {
    put(new THREE.CylinderGeometry(r * 1.32, r * 0.96, w * 0.3, 8), wall, [0, shaft + w * 0.1, 0]);
    const high = tall - shaft - w * 0.25, up = shaft + w * 0.25;
    put(new THREE.LatheGeometry([[1.16, 0], [0.7, 0.24], [0.34, 0.58], [0, 1]].map(([a, b]) => new THREE.Vector2(a * r, b * high)), 8), roof, [0, up, 0]);
    for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 2 + Math.PI / 8; put(new THREE.ConeGeometry(w * 0.13, w * 0.95, 4), roof, [Math.sin(a) * r * 1.2, up + w * 0.4, Math.cos(a) * r * 1.2]); }
  }
  // lancets on the sides that can be seen, a few of them lit
  for (let y = shaft - w * 0.6; y > 0.55; y -= w * (0.8 + rnd() * 0.5)) for (const a of [-0.8, 0, 0.8]) {
    const lit = rnd() < 0.26;
    if (!lit && rnd() < 0.45) continue;
    const b = turn + Math.PI / 8 + Math.round((a - turn) / (Math.PI / 4)) * (Math.PI / 4), out = r * lerp(1.12, 0.94, y / shaft) * 0.93 + 0.006, s = w * 0.17;
    const g = new THREE.ShapeGeometry(new THREE.Shape([[-0.5, -1], [0.5, -1], [0.5, 0.3], [0.28, 0.8], [0, 1.1], [-0.28, 0.8], [-0.5, 0.3]].map(([u, v]) => new THREE.Vector2(u * s, v * s))));
    (lit ? light : stone).push(dye(place(g, { at: [x + Math.sin(b) * out, y, z + Math.cos(b) * out], turn: [0, b, 0] }), lit ? LIT : 0x23243a));
  }
}

/* a wall between two towers, with its battlements */
function curtain([x0, z0, , h0], [x1, z1, , h1], stone) {
  const long = Math.hypot(x1 - x0, z1 - z0), turn = -Math.atan2(z1 - z0, x1 - x0), high = Math.min(h0, h1) * 0.42, n = Math.round(long / 0.16);
  const put = (g, at, y) => stone.push(dye(place(g, { at: [lerp(x0, x1, at), y, lerp(z0, z1, at)], turn: [0, turn, 0] }), PAINT.wall[1]));
  put(new THREE.BoxGeometry(long, high, 0.12), 0.5, high / 2);
  for (let i = 0; i < n; i++) put(new THREE.BoxGeometry(0.085, 0.07, 0.13), (i + 0.5) / n, high + 0.03);
}

/* the mountain, and the fire in it. slope: its height so far out from the
   middle, 0 to 1. The rim is ragged, and gullies run down from it */
function mountain(stone, light, glow) {
  const { x, z, wide, high, mouth } = FIRE, m = mouth / wide;
  const slope = (r, a) => {
    const gully = 0.07 * Math.sin(a * 7 + 1) + 0.05 * Math.sin(a * 11 + 4);
    if (r < m) return high * lerp(0.72, 0.96, r / m);
    const t = (r - m) / (1 - m);
    return Math.max(-0.05, high * ((1 - t) ** 1.7 * (1 + gully * Math.min(1, t * 4)) + (t < 0.05 ? 0.05 * Math.sin(a * 5) : 0)) - 0.05 * t);
  };
  const shape = { rings: 13, round: 30 };
  stone.push(hill([x, z], wide, slope, (i, j) => PAINT.ash[Math.sin((j / shape.round) * Math.PI * 14 + 1) < -0.2 ? 1 : (i * 5 + j * 3) % 7 ? 0 : 2], shape));      // darker down the gullies
  // the glow of the fire on the slopes round the mouth, in rings like the light of the candles
  const step = [0x7a2408, 0x4a1406, 0x2a0b05, 0x140604];
  glow.push(hill([x, z], wide, (r, a) => slope(r, a) + 0.004, (i) => step[Math.max(0, i - 2)] ?? 0, shape));

  for (const [r, up, colour] of [[0.86, 0.93, LAVA], [0.6, 0.935, HOT]]) light.push(dye(place(new THREE.CircleGeometry(mouth * r, 14), { at: [x, high * up, z], turn: [-Math.PI / 2, 0, 0] }), colour));
  for (const [way, from, far, width, parent = way] of RUNS) for (const [w, colour, up] of [[0.13, LAVA, 0.016], [0.045, HOT, 0.026]]) {
    const pos = [], N = 16, at = (i) => { const u = (i / N) * (w > 0.1 ? 1 : 0.9), r = lerp(from, far, u), a = lerp(parent, way, Math.sqrt(u)) + 0.1 * Math.sin(r * 9 + 2) + 0.05 * Math.sin(r * 23), half = (w * width * (1 - 0.72 * u) * (1 + 0.35 * Math.sin(i * 2.3))) / 2; return [a, r, half]; };
    const edge = (i, s) => { const [a, r, half] = at(i), R = r * wide * ragged(a, r, x), px = Math.cos(a) * R - Math.sin(a) * half * s, pz = Math.sin(a) * R + Math.cos(a) * half * s; return [x + px, Math.max(slope(r, a), 0) + up + 0.02, z + pz]; };
    for (let i = 0; i < N; i++) pos.push(...edge(i, 1), ...edge(i, -1), ...edge(i + 1, 1), ...edge(i, -1), ...edge(i + 1, -1), ...edge(i + 1, 1));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    light.push(dye(g, colour));
  }
}

export function buildSkyline() {
  const group = new THREE.Group(), rnd = seeded(12), stone = [], light = [], glow = [];
  for (const [x, z, wide, high] of CRAG) stone.push(hill([x, z], wide, (r, a) => high * (1 - r ** 2.4) * (1 + 0.16 * Math.sin(a * 5 + x) * r) - 0.04 * r, (i, j) => PAINT.crag[Math.floor(2.99 * Math.abs(Math.sin(i * 12.9 + j * 4.1)))]));
  for (const t of TOWERS) tower(rnd, t, stone, light);
  for (const [a, b] of WALLS) curtain(TOWERS[a], TOWERS[b], stone);
  mountain(stone, light, glow);

  const rock = new THREE.Mesh(join(stone), gouache("prop", { side: THREE.DoubleSide }));
  rock.castShadow = rock.receiveShadow = true;
  rock.layers.enable(INK_LAYER);
  const fire = new THREE.Mesh(join(light), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, color: new THREE.Color(1.5, 1.5, 1.5) }));
  const shine = new THREE.Mesh(join(glow), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  group.add(rock, fire, shine);
  return group;
}

/* whether a tree at (x, z) would stand in it */
export const cleared = (x, z) => z < -4.9 && x > -11.5 && x < 11.5;
