/* Mira, a healer. She is covered from her brow to the floor: a scarf close
   round her face, a veil over it that comes down over her shoulders to her
   elbows, a longer one behind it, pinned under a silver band, and a loose robe.
   The robe and its sleeves come from robes.js, as Ilya's do. The veil, her
   satchel and her staff are made here. fighter.js has her in its WARDROBE. */

import * as THREE from "three";
import { cut, sheet } from "./armour.js";
import { Cloth } from "./cloth.js";
import { MIDDLE, MOODS, carve, cast, neck, through } from "./face.js";
import { lift, stitched, tailor, wrap } from "./nessa.js";
import { crest, gilding, scroll, seeded } from "./ornament.js";
import { Laid, armOf, bell, bump, drape, ease, fingers, mix, skirt, trunkOf, upright } from "./robes.js";

const { PI, abs, cos, max, min, pow, sin } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const CREAM = "#aaa292", IVORY = 0xd6cfc0, BLUE = "#5c7a96", VEIL = "#6f8aa3", MIST = 0x6f8aa3, THREAD = "#d5dde2", SILVER = 0xccd1d6, LEATHER = 0x5d4227, HIDE = 0x3b291a, WOOD = 0x9a8262, SHOE = 0x4a3a2c, SKIN = "#ba9072";
/* for her sheet, which takes some of her apart: what goes with her head */
export const VEILED = [IVORY, SILVER, 0xffffff].map((c) => new THREE.Color(c).getHexString());

/* ------------------------------------------------------------------ head */

/* a softer face than Nessa's and a few years older: rounder in the cheek, the
   brows straighter, and the upper lids a little heavy, for she sleeps too little */
const shape = {
  wide: through([[-22, 16], [-16, 23], [-8, 32.5], [4, 44], [15, 53], [28, 61.5], [45, 68.5], [62, 72], [84, 73.5], [104, 72.5], [122, 69.5], [150, 58]]),
  fore: through([[-24, 80], [-18, 87], [-12, 91], [-4, 93], [8, 94.5], [18, 96.5], [30, 99.5], [42, 99.5], [62, 97], [84, 93], [98, 89], [106, 89.5], [111, 91], [117, 94.5], [123, 96], [130, 94.5], [142, 87.5], [160, 68]]),
  jawline: through([[-26, 62], [-16, 45], [-4, 28], [10, 12], [28, 2], [50, -6.5], [74, -14], [92, -17.5]]),
  wings: 11.8, flank: 0.9, bridge: 0.34, parting: through([[0, 28.2], [4, 28.5], [11, 28], [21, 28.3]]), mouth: 22, ridge: [16, 111, 82], hues: ["#1c100a", "#432a17", "#6f4a2a"],
};
const lid = through([[19, 95.6], [27, 98.5], [38, 100.4], [51, 99.8], [63, 96.8]]), under = through([[19, 95.0], [29, 92.2], [41, 91.2], [53, 92.3], [63, 96.2]]), lips = [[[0, 32, 99.4], [16.5, 29, 84], 3, 0.6], [[0, 24.8, 98.4], [15, 26.4, 84], 3.6, 0.6]];
const moods = {
  calm: {
    ...MOODS.calm, ...shape, lid, under, iris: 11.4, lips,
    lash: [[17, 94.6, 0.4], [27, 99, 1.6], [38, 101.2, 2.5], [51, 100.8, 2.7], [61, 98.4, 2.1], [70, 98, 0.2]],
    low: [[30, 91.4, 0.1], [43, 90.6, 0.5], [54, 91.9, 0.8], [63, 95.6, 0.5]],
    crease: [[24, 103.2, 0.2], [40, 106, 0.7], [62, 103.6, 0.2]],
    brow: [[13, 109.8, 0.2], [15.5, 110.4, 1.3], [28, 112.8, 2.1], [43, 113.8, 1.9], [57, 112.6, 1.1], [68, 109.6, 0.2]],
  },
  lowered: {
    ...MOODS.lowered, ...shape, lid, under, lips,
    brow: [[13, 107, 0.2], [15.5, 107.8, 1.3], [28, 110.8, 2.1], [43, 112.4, 1.9], [57, 112, 1.1], [68, 109.6, 0.2]],
  },
  /* someone is hurt: the brows go up in the middle and draw together, the eyes are wide, and her jaw is set */
  fierce: {
    ...MOODS.fierce, ...shape, ridge: [15, 109, 84], jaw: 2, iris: 10.4, spark: 98,
    lid: through([[19, 96.2], [27, 101], [38, 103.8], [51, 102.8], [63, 98.2]]), under: through([[19, 94.6], [29, 91.4], [41, 90.2], [53, 91.6], [63, 96.2]]),
    lash: [[16, 94.6, 0.4], [27, 101.6, 1.6], [38, 104.6, 2.5], [51, 103.8, 2.7], [61, 100.4, 2.2], [71, 100.2, 0.2]],
    low: [[26, 91.8, 0.2], [41, 89.8, 0.7], [53, 91.2, 1.0], [63, 95.8, 0.5]],
    brow: [[10, 112.8, 0.2], [12.5, 113, 1.8], [20, 112.8, 2.4], [31, 113.4, 2.3], [44, 115.4, 2], [57, 115.4, 1.2], [69, 113, 0.2]],
    lips: [[[0, 32.6, 99.4], [16, 27.4, 83.5], 2.9, 0.7], [[0, 22.4, 97.4], [14.5, 24, 83], 3.4, 0.7]],
    gape: [through([[0, 30], [6, 30.4], [12, 29], [18, 26.6], [23, 25.4]]), through([[0, 25.2], [7, 25], [13, 25.2], [18, 25.6], [23, 25.3]])],
  },
};

/* ------------------------------------------------------------------ veil */

/* how far off her head the veil lies in each direction: there is hair under
   it, gathered behind, though none of it is ever seen */
const full = (d) => 6.5 + 15 * ease(-0.05, -0.95, d.z) * ease(-0.75, 0.1, d.y) + 5 * ease(0.2, 0.9, d.y);
const M = MIDDLE.map((k) => k / 1000);
const over = (at, d, off = 0) => { const p = cast(d.x, d.y, d.z, moods.calm), l = Math.hypot(...p.map((k, i) => k - MIDDLE[i])) + full(d) + off; return V(M[0] + d.x * l / 1000 + at.x, M[1] + d.y * l / 1000 + at.y, M[2] + d.z * l / 1000 + at.z); };

/* the edge of the veil round her face, a finger outside that of the scarf: how
   far off straight ahead it is, for each way round it. 0 is at the top */
const edge = through([[0, 1.02], [0.5, 1.12], [1.0, 1.3], [1.5, 1.45], [2.0, 1.48], [2.5, 1.36], [2.85, 1.2], [PI, 1.14]]);
/* the ways from her face to her neck that the cloth takes over her head. Seen
   on a map of the head with her neck at the rim of the world, they are straight
   lines out from the middle of her face */
const LOW = -0.25, START = cos(LOW) / (1 + sin(LOW));
const course = (th) => {
  const x = sin(th), z = cos(th), to = (r) => { const X = x * r, Z = START + z * r, q = X * X + Z * Z; return V(2 * X, 1 - q, 2 * Z).divideScalar(1 + q); };
  let r = 0.02; while (r < 9) { const d = to(r); if (Math.acos(max(-1, min(1, d.z))) > edge(abs(Math.atan2(d.x, d.y)))) break; r += 0.004; }
  return { from: r, to };
};
/* the whole of it, sewn up behind: th round from the front to her left, v from
   her face to the hem. Over her head it is as her head is, then it falls clear of
   her neck to her shoulders, and from there on it is a drape */
const HEAD = 0.42, DOWN = 0.64, ON = 0.45, LONG = (th) => mix(0.95, 1.02, (1 + cos(th)) / 2) - 0.15 * sin(th) ** 2;      // shorter at the sides, clear of her elbows
function veil(at, joint) {
  const hung = drape({ joint, side: 0.302, front: 0.208, back: 0.178, deep: 0.292, high: 1.572, folds: 1.15 }), down = lift(joint), N = 73, lines = [];
  const mean = V(0, 0, 0), bez = new THREE.CubicBezierCurve3();
  for (let i = 0; i < N; i++) {
    const th = i / (N - 1) * 2 * PI - PI, c = course(th), pts = [];
    // it leaves her head where that begins to go in again below
    let r = c.from, was = 0; const axis = at.z - 0.012;
    const reach = (p) => p.x * sin(th) + (p.z - axis) * cos(th);
    for (;;) { const p = over(at, c.to(r)), k = reach(p); pts.push(p); if ((p.y < at.y + 0.05 && k < was) || pts.length > 400) break; was = k; r *= 1.03; }
    if (pts.length < 3) pts.push(over(at, c.to(r * 1.02)), over(at, c.to(r * 1.04)));
    const line = new THREE.CatmullRomCurve3(pts), D = pts.at(-1), t = line.getTangent(1), A = hung.hung(th, ON), B = hung.hung(th, ON + 0.03).sub(A).normalize(), L = D.distanceTo(A);
    bez.v0.copy(D); bez.v1.copy(D).addScaledVector(t, L * 0.42); bez.v2.copy(A).addScaledVector(B, -L * 0.36); bez.v3.copy(A);
    lines.push(Array.from({ length: 41 }, (_, k) => { const v = k / 40; return v <= HEAD ? line.getPointAt(v / HEAD) : v <= DOWN ? bez.getPoint((v - HEAD) / (DOWN - HEAD)) : hung.hung(th, mix(ON, LONG(th), (v - DOWN) / (1 - DOWN))); }));
  }
  // drawn smooth, along and across, where one part of it goes over into the next
  for (let pass = 0; pass < 10; pass++) for (let i = 0; i < N; i++) for (let k = 1; k < 40; k++) {
    const l = lines[(i + N - 2) % (N - 1)][k], q = lines[(i + 1) % (N - 1)][k], v = k / 40, w = 0.6 * bump(v - (HEAD + DOWN) / 2, 0.13);
    mean.copy(l).add(q).add(lines[i][k - 1]).add(lines[i][k + 1]).multiplyScalar(0.25); lines[i][k].lerp(mean, w);
  }
  const a = V(0, 0, 0), b = V(0, 0, 0);
  const lie = (th, v) => {
    const x = min(N - 1.001, max(0, (th + PI) / (2 * PI) * (N - 1))), y = min(39.999, max(0, v * 40)), i = Math.floor(x), k = Math.floor(y), s = x - i, t = y - k;
    return a.copy(lines[i][k]).lerp(lines[i + 1][k], s).lerp(b.copy(lines[i][k + 1]).lerp(lines[i + 1][k + 1], s), t).clone();
  };
  /* folds: they set out from under her chin and from her temples, run down, and open */
  const fold = (th, v) => {
    const k = ease(HEAD * 0.75, DOWN, v) * ease(1.05, DOWN + 0.05, v) + 0.25 * ease(0.1, 0.35, v) * abs(sin(th)), g = abs(th);
    return k * (0.0062 * sin(th * 9 + 1.2 * sin(v * 5 + 1)) + 0.0035 * sin(th * 15 + 0.8)) + 0.008 * bump(g - 0.55 - 0.5 * (v - DOWN), 0.13) * ease(HEAD * 0.6, HEAD * 1.1, v) * ease(1, 0.6, v);
  };
  const on = (th, v, off = 0) => {
    const h = 0.012, p = lie(th, v), n = lie(th + h, v).sub(lie(th - h, v)).cross(lie(th, min(1, v + h)).sub(lie(th, max(0, v - h)))).normalize();
    return p.addScaledVector(n, -(fold(th, v) + off));
  };
  const arm = (th, v) => (v < DOWN ? 0 : hung.by(th, mix(ON, LONG(th), (v - DOWN) / (1 - DOWN)))[0][1]) , soft = (th, v) => arm(th, DOWN + 0.002) * ease(HEAD, DOWN, v);
  const share = (th, v) => {
    const head = 1 - ease(HEAD - 0.02, DOWN - 0.03, v), S = sin(th) > 0 ? "l" : "r", k = v < DOWN ? soft(th, v) : arm(th, v), cl = v < DOWN ? hung.by(th, ON)[1][1] * ease(HEAD, DOWN, v) : hung.by(th, mix(ON, LONG(th), (v - DOWN) / (1 - DOWN)))[1][1], nk = (1 - head) * (1 - ease(HEAD + 0.05, DOWN, v)) * 0.8;
    const rest = max(0, 1 - head - nk);
    return [["Head", head], ["neck_01", nk], [`upperarm_${S}`, k * rest], [`clavicle_${S}`, cl * rest], ...upright(lie(th, v).y).map(([n, w]) => [n, w * max(0, 1 - k - cl) * rest])];
  };
  return {
    on: (th, v, off) => down(on(th, v, off), share(th, v)[2][1]), hung: on, by: share,
  };
}

/* the longer one behind. It is pinned to her head, and on the map that is
   three times too large for the rest of her, so it is cut by two measures */
class Train extends Cloth {
  constructor({ size, ...o }) { super(o); this.size = size; this.onHead = true; }
  tailor(wide, tall, thick) {
    const h = this.size(), { cols, rows, scale } = this, flat = this.rest.flat(), { from, to, long } = this.links, last = this.back.length - 1;
    // how much of a row goes by her head and how much by her body
    const by = (i) => ease(0.42, 0.12, Math.floor(i / cols) / (rows - 1)), span = (i, j) => { const k = (by(i) + by(j)) / 2, w = mix(wide, h, k), t = mix(tall, h, k); return Math.hypot((flat[i].x - flat[j].x) * w, (flat[i].y - flat[j].y) * t, (flat[i].z - flat[j].z) * w) * scale; };
    for (let l = 0; l < long.length; l++) long[l] = span(from[l], to[l]);
    for (let i = cols; i < flat.length; i++) { this.hang[i] = span(i, i - cols); this.far[i] = this.far[i - cols] + this.hang[i]; }
    for (const k of this.capsules) { k.made ??= k.r; k.r = k.made * h; }
    this.back.forEach((k, i) => { k.made ??= k.gap; k.gap = k.made * (i >= last ? h : i === last - 1 ? (h + thick) / 2 : thick); });
  }
}

/* ------------------------------------------------------------------ gear */

const lathe = (pts, mat, n = 24) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), mat);
const tube = (pts, r, mat, { closed = false, n = 60, sides = 7 } = {}) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, sides, closed), mat);

/* her staff: pale wood as tall as she is, and at its head three tulip leaves of
   silver round a clear stone. y 0 is where she holds it */
export const FOOT = -1.06, STONE = 0.655;
function staff(m) {
  const g = new THREE.Group(), blade = new THREE.Group(), rnd = seeded(9);
  blade.name = "blade"; g.add(blade);
  const line = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => V((rnd() - 0.5) * 0.012 * (i > 0 && i < 8), mix(FOOT, 0.53, i / 8), (rnd() - 0.5) * 0.012 * (i > 0 && i < 8))));
  // knots in the wood, and a twist to it
  blade.add(new THREE.Mesh(sheet((u, v) => {
    const p = line.getPointAt(v), th = u * 2 * PI, r = mix(0.0128, 0.0172, v) + 0.0035 * bump(v - 0.31, 0.012) + 0.003 * bump(v - 0.8, 0.014) + 0.0013 * sin(th * 3 + v * 26);
    return p.add(V(sin(th) * r, 0, cos(th) * r));
  }, 16, 120, 0.0002), m.wood));
  blade.add(lathe([[0.001, FOOT - 0.004], [0.016, FOOT], [0.0175, FOOT + 0.05], [0.0145, FOOT + 0.056]], m.silver, 18));
  for (const y of [-0.085, 0.085]) blade.add(lathe([[0.0165, y - 0.006], [0.0205, y - 0.003], [0.0205, y + 0.003], [0.0165, y + 0.006]], m.silver, 20));
  blade.add(lathe([[0.017, 0.475], [0.0225, 0.482], [0.0225, 0.496], [0.0185, 0.502], [0.0185, 0.516], [0.029, 0.532], [0.0265, 0.55], [0.012, 0.562]], m.silver, 24));
  /* a leaf: out from the stem, round the stone, and in again to a tip that turns outward */
  const spine = new THREE.CatmullRomCurve3([[0.02, 0.528], [0.062, 0.566], [0.078, 0.62], [0.07, 0.68], [0.05, 0.734], [0.046, 0.772], [0.058, 0.802]].map(([r, y]) => V(0, y, r)));
  for (let k = 0; k < 3; k++) {
    const leaf = new THREE.Mesh(sheet((u, v) => {
      const p = spine.getPointAt(v), w = 0.031 * pow(sin(PI * min(0.999, pow(v, 0.72) * 0.94 + 0.05)), 0.85) + 0.0015, s = (u - 0.5) * 2, bend = s * w / max(0.03, p.z) * 0.92;
      return V(sin(bend) * p.z, p.y - 0.01 * s * s * (1 - v), cos(bend) * p.z - 0.004 * bump(s, 0.18));
    }, 14, 36, 0.0035), m.silver);
    leaf.rotation.y = k * 2 * PI / 3 + 0.5; blade.add(leaf);
    // a small one between each two, curled over
    const curl = tube([V(0, 0.532, 0.02), V(0, 0.552, 0.05), V(0, 0.584, 0.066), V(0, 0.606, 0.06), V(0, 0.604, 0.046), V(0, 0.592, 0.045)], 0.0046, m.silver, { n: 26, sides: 7 });
    curl.rotation.y = (k + 0.5) * 2 * PI / 3 + 0.5; blade.add(curl);
  }
  const stone = new THREE.Mesh(new THREE.LatheGeometry([[0.0001, -0.08], [0.04, -0.02], [0.04, 0.026], [0.0001, 0.094]].map(([r, y]) => new THREE.Vector2(r, y)), 6).toNonIndexed(), m.stone);
  stone.geometry.computeVertexNormals(); stone.geometry.setIndex(Array.from({ length: stone.geometry.attributes.position.count }, (_, i) => i));
  stone.position.y = STONE; blade.add(stone);
  return g;
}

/* her satchel, its flap toward +z and its middle at the origin: herbs stick out
   of one end and a rolled bandage of the other */
function satchel(m) {
  const g = new THREE.Group(), W = 0.118, H = 0.094, D = 0.04;
  const round = (th, n) => pow(pow(abs(sin(th)), n) + pow(abs(cos(th)), n), -1 / n);
  g.add(new THREE.Mesh(sheet((u, v) => {      // the bag, softer and wider at the bottom
    const th = u * 2 * PI, y = mix(-H, H * 0.8, v), k = pow(1 - pow(abs(min(0, (y + H * 0.55) / (H * 0.45))), 2.4), 0.42), r = round(th, 3.4) * max(0.02, k);
    return V(sin(th) * r * W * (1 - 0.1 * v), y - 0.006 * sin(u * PI * 4) * v, cos(th) * r * D * (1.15 - 0.25 * v));
  }, 44, 18, 0.003), m.leather));
  const flap = (u, v) => {      // over the top and down the front, its corners rounded
    const x = (u - 0.5) * 2, a = v * 1.0, back = ease(0.3, 0, a), t = max(0, (a - 0.34) / 0.66), y = a < 0.34 ? H * 0.8 + 0.016 * sin(a / 0.34 * PI) + 0.004 : H * 0.8 + 0.004 - t * H * 1.24 * (1 - 0.22 * pow(abs(x), 5)), z = a < 0.34 ? mix(-D * 0.85, D * 1.12, a / 0.34) : D * (1.12 + 0.16 * sin(t * 2.4)) + 0.004;
    return V(x * W * mix(0.96, 1.03, a) * (1 - 0.1 * pow(t, 6)), y - 0.004 * x * x * back, z - 0.012 * pow(abs(x), 6) * (a > 0.3 ? 1 : 0));
  };
  g.add(new THREE.Mesh(sheet(flap, 26, 26, 0.0045), m.tooled));
  const rim = Array.from({ length: 41 }, (_, i) => { const s = i / 40 * 3; return s < 1 ? flap(0, mix(0.34, 1, s)) : s < 2 ? flap(s - 1, 1) : flap(1, mix(1, 0.34, s - 2)); });
  g.add(tube(rim.map((p) => p.add(V(0, 0, 0.002))), 0.0034, m.hide, { n: 90 }));
  const tongue = new THREE.Mesh(sheet((u, v) => { const x = (u - 0.5) * 2, p = flap(0.5, 0.78); return V(x * 0.0125, mix(p.y, -H * 0.72, v), mix(p.z + 0.005, D * 1.3, v) + 0.002); }, 4, 8, 0.003), m.hide); g.add(tongue);
  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.0135, 0.003, 7, 4), m.silver); buckle.rotation.z = PI / 4; buckle.position.set(0, -H * 0.42, D * 1.36 + 0.004); g.add(buckle);
  const rnd = seeded(21);
  for (let i = 0; i < 8; i++) {      // sprigs, each a stem with leaves up both sides
    const x = 0.052 + rnd() * 0.04, lean = V((rnd() - 0.2) * 0.05, 0.075 + rnd() * 0.035, (rnd() - 0.5) * 0.05), from = V(x, H * 0.72, (rnd() - 0.5) * 0.03), mat = i % 3 ? m.herb : m.herb2;
    const s = new THREE.LineCurve3(from, from.clone().add(lean)); g.add(new THREE.Mesh(new THREE.TubeGeometry(s, 3, 0.0018, 5), mat));
    for (let k = 0; k < 9; k++) { const p = s.getPoint(0.2 + k / 9 * 0.8), a = k * 2.4 + rnd(), leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 5), mat); leaf.scale.set(0.0046, 0.014 * (1.25 - k / 12), 0.002); leaf.position.copy(p).add(V(cos(a) * 0.008, 0.007, sin(a) * 0.008)); leaf.rotation.set(sin(a) * 0.8, 0, -cos(a) * 0.8); g.add(leaf); }
  }
  for (const [x, y, r, t] of [[-0.078, H * 1.02, 0.025, 0.2], [-0.026, H * 0.98, 0.021, -0.15]]) {      // bandages, rolled up
    const roll = lathe([[0.0001, -0.03], [r * 0.4, -0.031], [r * 0.45, -0.028], [r * 0.7, -0.031], [r * 0.75, -0.028], [r, -0.03], [r, 0.03], [0.0001, 0.031]], m.linen, 20); roll.position.set(x, y, 0.0); roll.rotation.set(PI / 2 + t, 0, t); g.add(roll);
  }
  return g;
}

/* -------------------------------------------------------------- dressing */

const BODY = {
  wide: through([[0.88, 0.21], [0.96, 0.19], [1.04, 0.158], [1.12, 0.14], [1.2, 0.147], [1.3, 0.16], [1.38, 0.162], [1.46, 0.15], [1.53, 0.1], [1.57, 0.074]]),
  front: through([[0.88, 0.17], [0.96, 0.15], [1.04, 0.13], [1.12, 0.126], [1.2, 0.136], [1.3, 0.144], [1.38, 0.136], [1.46, 0.11], [1.53, 0.078], [1.57, 0.066]]),
  back: through([[0.88, 0.164], [0.96, 0.15], [1.04, 0.126], [1.12, 0.114], [1.2, 0.12], [1.3, 0.13], [1.4, 0.134], [1.46, 0.128], [1.53, 0.092], [1.57, 0.074]]),
  z: through([[0.88, -0.036], [0.98, -0.03], [1.08, -0.01], [1.2, 0.002], [1.34, -0.006], [1.46, -0.03], [1.57, -0.038]]),
};
const trunk = trunkOf(BODY);

export const mira = {
  skin: 0xb08361, skinShade: 0x6b3f48,
  dye: { cloth: 0xaaa292, leather: SHOE, metal: 0x8a8a80 },
  build: [0.86, 1.03, 0.9], head: 0.78,
  thick: { hand: 0.86, neck: 0.78 },
  // the staff upright beside her
  stance: { from: "Idle_Loop", turn: -0.5, arm: {} },
  brace: { arm: {} },
  chin: -0.05,
  dress(f, { ink, legs, parts, bones }) {
    for (const s of ["l", "r"]) bones[`upperarm_${s}`].position.multiplyScalar(0.87);
    f.rig.updateMatrixWorld(true);
    for (const [n, o] of Object.entries(parts)) o.visible = /_Arms_2$|_Boots$|_Legs$/.test(n);

    f.grip = fingers(bones, "l", [0.3, 0.42, 0.3], [0, 0.15, 0.15]);      // the one that holds nothing

    const { at, wear, hem } = tailor(f, bones), cloth = (o) => ink({ kind: "cloth", ...o });
    const m = {
      cream: cloth({ color: CREAM }), ivory: cloth({ color: IVORY }), blue: cloth({ color: BLUE }), veil: cloth({ color: VEIL }), shoe: cloth({ color: SHOE }), dark: cloth({ color: 0x2a2620 }), thread: cloth({ color: THREAD }),
      silver: ink({ kind: "metal", lit: true, color: SILVER }), hide: cloth({ color: HIDE }),
    };
    // her hands are bare; the glove that goes with them is only their palms and backs, so it is given her skin
    const bare = ink({ kind: "skin", color: 0xb08361, shade: 0x6b3f48 });
    for (const [n, o] of Object.entries(parts)) if (/_Arms/.test(n)) { const wrist = abs(at("hand_l").x) - 0.02; if (/_Arms_1$/.test(n)) cut(o, (p) => abs(p.x) > wrist); o.visible = /_Arms_[12]$/.test(n); o.material = bare; } else if (/_Boots$/.test(n)) o.material = m.shoe;
    // the robe hangs close to her shins, so what is in it is made thinner
    cut(legs, (p) => p.y < 0.4); legs.material = m.dark;
    for (const o of [legs, ...Object.entries(parts).filter(([n]) => /_Boots$/.test(n)).map(([, o]) => o)]) {
      const P = o.geometry.attributes.position, knee = at("calf_l"), ankle = at("foot_l");
      for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = 0.42 * ease(0.13, 0.3, y), t = ease(ankle.y, knee.y, y); P.setX(i, mix(P.getX(i), Math.sign(P.getX(i)) * mix(ankle.x, knee.x, t), k)); P.setZ(i, mix(P.getZ(i), mix(ankle.z, knee.z, t), k)); }
    }

    /* her head, and the scarf close about it */
    const head = at("Head"), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const { head: skull } = carve({ at: head, skin: SKIN, ink: "#24140d", moods, make: (map, crease) => pale({ map, crease }) });
    for (const ear of skull.children.filter((o) => o.userData.light)) ear.removeFromParent();
    f.bolt("Head", skull);
    const put = (g) => { const o = f.bolt("Head", new THREE.Mesh(g, m.ivory)); o.userData.light = true; return o; }, scarf = wrap(head, 2.6, moods.calm);
    put(sheet((u, v) => scarf(u, v * 0.2), 72, 6, 0.0002));
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => scarf(i / 48, 0)), true), 120, 0.0022, 7, true));
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: head, make: () => m.veil, skin: SKIN }));

    /* the veil. Its seam is behind, under the longer one */
    const cover = veil(head, at("upperarm_l")), th = (u) => (u - 0.5) * 2 * PI, on = (u, v) => cover.on(th(u), v), by = (u, v) => cover.by(th(u), v);
    wear(on, by, cloth({ map: stitched({ field: VEIL, dark: BLUE, thread: THREAD, w: 2048, h: 1024, deep: 104, n: 16, climb: 0, seed: 3 }) }), { nu: 144, nv: 66, thick: 0.0024, round: true });
    hem(on, by, 0, 0.0028, m.veil, { n: 70, round: true });
    hem(on, by, 1, 0.0042, m.thread, { n: 220, round: true });

    /* the band, and the train that hangs from under it */
    const about = (t, off = 0) => { const e = mix(1.03, 0.52, (1 - cos(t)) / 2); return over(head, V(sin(t) * cos(e), sin(e), cos(t) * cos(e)), off); };
    const flat = (u, v) => { const t = (u - 0.5) * 2 * PI, a = about(t, 4.4), b = about(t, 6); a.y += mix(0.0105, -0.0105, v); a.x = mix(a.x, b.x, sin(v * PI)); a.z = mix(a.z, b.z, sin(v * PI)); return a; };
    f.bolt("Head", new THREE.Mesh(sheet((u, v) => flat(u, 1 - v), 96, 6, 0.003), m.silver));
    const cols = 17, rows = 19, SIDE = 1.75, rest = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
      const w = c / (cols - 1) * 2 - 1, p = about(PI + w * SIDE, 3), t = r / (rows - 1);
      return V(p.x * (1 + 0.62 * ease(0, 0.6, t) + 0.75 * t), mix(p.y, 0.5 + 0.1 * abs(w) ** 3, t), p.z - 0.05 * ease(0, 0.3, t) - 0.1 * t);
    }));
    const train = new Train({
      size: () => f.head / mira.head, rest, bones: Array(cols).fill(bones.Head), capsules: [[bones.neck_01, bones.Head, 0.1, 1.15]],
      back: [["pelvis", 0.255], ["spine_01", 0.235], ["spine_02", 0.23], ["spine_03", 0.22], ["neck_01", 0.17], ["Head", 0.11]].map(([n, k]) => [bones[n], k]), quick: true, wind: 0.8, scale: 1.0,
      material: cloth({ map: stitched({ field: VEIL, dark: BLUE, thread: THREAD, w: 1024, h: 1200, deep: 110, sides: 40, n: 8, seed: 8 }), lining: 0x4c627a }),
    });
    train.clear = train.flare = 0.1;
    f.cloths.push(f.cape = train);

    /* the robe */
    const round = (u) => (u - 0.5) * 2 * PI, chest = (u, v) => trunk(round(u), mix(1.505, 1.03, v)), spine = (u, v) => upright(mix(1.505, 1.03, v));
    wear(chest, spine, m.cream, { nu: 64, nv: 34, thick: 0.002, round: true });
    const thickness = through([[-0.06, 0.05], [0, 0.055], [0.1, 0.055], [0.2, 0.053], [0.27, 0.055], [0.34, 0.046], [0.44, 0.036], [0.5, 0.033]]);
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", J = at(`upperarm_${S}`), E = at(`lowerarm_${S}`), W = at(`hand_${S}`), arm = armOf({ s, J, E, W, r: thickness, end: 0.004 });
      // close-fitting blue down to her wrists, and over that the cream, as far as the elbow
      wear(arm.on, arm.by, m.blue, { nu: 28, nv: 54, thick: 0.002, round: true });
      const upper = armOf({ s, J, E, W, r: (t) => thickness(t) + 0.004, end: abs(W.x - E.x) - 0.02 });
      wear(upper.on, upper.by, m.cream, { nu: 28, nv: 30, thick: 0.002, round: true });
      const cuff = (u, v) => { const a = s * u * 2 * PI, r = 0.0355 + 0.002 * v; return V(W.x - s * mix(0.04, -0.006, v), W.y + cos(a) * r, W.z + sin(a) * r); }, its = () => [[`lowerarm_${S}`, 1]];
      wear(cuff, its, m.blue, { nu: 28, nv: 4, round: true });
      for (const v of [0, 1]) hem(cuff, its, v, 0.0026, m.thread, { n: 24, round: true });
      f.cloths.push(bell({ bones, s, E, W, long: 0.262, drop: 0.2, wide: 0.142, r: 0.064, material: cloth({ map: stitched({ field: CREAM, dark: BLUE, thread: THREAD, w: 1024, h: 512, deep: 112, n: 7, climb: 0, seed: 6 + s }), lining: 0x5b6d7e }) }));
    }
    const robe = skirt({ bones, trunk, wide: 0.315, deep: 0.3, scale: 1.025, pleats: [10, 0.02], material: cloth({ map: stitched({ field: CREAM, dark: BLUE, thread: THREAD, w: 2048, h: 1100, deep: 190, n: 12, seed: 5 }), lining: 0x5a5346 }) });
    f.cloths.push(robe);

    /* the sash, knotted at her right hip */
    const wound = (u, v) => { const t = round(u) + PI, y = mix(1.118, 1.036, v) - 0.01 * sin(t + 2.4); return trunk(t, y, 0.013 + 0.004 * sin(v * PI * 3 + 0.4 * sin(t * 3))); };
    wear(wound, (u, v) => upright(wound(u, v).y), m.blue, { nu: 64, nv: 14, thick: 0.002, round: true });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 18, 12), m.blue), k = trunk(-0.5, 1.07, 0.024); knot.scale.set(1, 1.15, 0.62); knot.rotation.y = -0.5; f.bolt("pelvis", knot, k.x, k.y, k.z);
    const ends = cloth({ map: stitched({ field: BLUE, dark: "#4a6680", thread: THREAD, w: 128, h: 512, deep: 90, n: 1, climb: 0, seed: 4 }), lining: 0x3f566c });
    for (const [u, w, foot] of [[0.396, 0.029, 0.46], [0.365, 0.025, 0.36]]) f.cloths.push(new Laid({ on: robe, u: [u, u + w], v: [0.0, foot], material: ends }));

    /* her satchel, on a strap from the other shoulder */
    const leather = { leather: cloth({ color: LEATHER }), hide: m.hide, silver: m.silver, linen: cloth({ color: 0xa8a294 }), herb: cloth({ color: 0x3f5a34 }), herb2: cloth({ color: 0x5b6d44 }),
      tooled: cloth({ color: LEATHER, gilt: 0x2e1e12, gild: gilding((x, w, h) => { x.save(); x.scale(1, 1.1); crest(x, w / 2, h * 0.36, w * 0.085); for (const d of [1, -1]) scroll(x, w / 2 + d * w * 0.1, h * 0.4, d > 0 ? -0.4 : PI + 0.4, w * 0.12, -d, 1); x.restore(); x.lineWidth = 3; x.setLineDash([9, 7]); x.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.66); }, 1024) }) };
    const HIP = 1.05, bag = satchel(leather), p = trunk(HIP, 0.92, 0.07);
    bag.scale.setScalar(1.12);
    bag.rotation.set(-0.12, HIP, 0, "YXZ"); f.bolt("pelvis", bag, p.x, p.y, p.z);
    const strap = (u, v) => {      // round her in a loop that slopes, from the bag up over the far shoulder
      const t = HIP + 0.16 + u * (2 * PI - 0.32), low = (1 + cos(t - HIP)) / 2, y = mix(1.5, 0.985, pow(low, 0.9)) + (0.5 - v) * 0.036;
      return trunk(t, y, 0.005 + 0.021 * ease(1.2, 1.06, y) + 0.02 * ease(1.05, 0.97, y));
    };
    wear(strap, (u, v) => upright(strap(u, v).y), m.hide, { nu: 90, nv: 3, thick: 0.004 });

    /* her staff */
    const gear = { wood: cloth({ color: WOOD }), silver: m.silver, stone: ink({ kind: "metal", lit: true, color: 0x5f9cc4, emissive: 0x0c2c44 }) };
    f.arm(staff(gear), { lean: 0.12 });
    f.stone = gear.stone;
    f.reach = [[0, 0.5, 0], [0, STONE, 0]];
    f.gear = () => ({ staff: staff(gear), satchel: satchel(leather) });      // by themselves, for her sheet
  },
};
