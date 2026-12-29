/* Bram, a knight near fifty. He is made of the same parts as Kaelen, through
   the same paint and ink, so that the two are drawn by one hand: the same
   head, broader and older, and the same harness in grey steel, rounder and
   thicker, with shoulders, a breastplate and a throat of his own. His beard
   and his cropped hair, his lance, his shield and the helmet he leaves at
   home are made here as well. fighter.js has him in its WARDROBE. */

import * as THREE from "three";
import { cut, plate, sheet } from "./armour.js";
import { hanging } from "./drapery.js";
import { MOODS, carve, fitted, neck, through } from "./face.js";
import { NAPE, breadth, eyes, jawline, profile, ridge, man } from "./features.js";
import { gauntlets } from "./fullplate.js";
import { growth, hairline } from "./growth.js";
import { SKULL, crop } from "./hair.js";
import { harness } from "./harness.js";
import { canvas, crest, gilding, scroll, seeded, texture } from "./ornament.js";
import { beard, coarse, locksOf, skirt, trousers } from "./rough.js";

const { PI, abs, cos, floor, hypot, max, min, pow, sin } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, mid = (u) => abs(u * 2 - 1), bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const curve = (pts, n = 18) => new THREE.CatmullRomCurve3(pts).getSpacedPoints(n);

const STEEL = 0x686b70, SILVER = 0xa4a199, DARK = 0x3a3b43, INLAY = 0x2c2b33, OLIVE = 0x3f3b2f, PADDING = 0x453b43, TROUSERS = 0x2d272e, BLUE = 0x2f4f86, GAMBESON = 0x2b3a5e;
export const GORGET = 0x65686c;      // near enough to the rest of his steel, but its own, so that the heads can keep it

/* ------------------------------------------------------------------ head */

/* an old bear of a knight: a long square face, a ridge of bone over the eyes with brows on it that have gone wild and grey at the ends, and under
   that narrow pale eyes, deep in the shade. A great hooked nose, hollow cheeks, and the lines of thirty years out of doors */
const FROST = "#a7a3a8";
const { calm: grave, lowered: closed, fierce: hard, glad } = eyes({
  inner: [22, 94.2], outer: [57.6, 95.2], top: 5, low: 2.8, peak: 0.36, sag: 0.56, square: 0.52, ink: [1, 2.8, 2.8], wing: [4, -1.4], fold: 0, iris: 7.8, tall: 1.04, under: 1.1, veil: 1.1,
  brow: [[7.6, 100, 1.2], [11, 101.8, 4.2], [19, 105.2, 5.6], [30, 109.4, 5.7], [42, 112.8, 5], [53, 113.4, 3.6], [63, 111, 0.6]],
  fierce: { top: 4.6, low: 2.5, iris: 6.7, veil: 0.4, outer: [57.6, 96.6] },
  beam: 0.85, glad: { brow: [[9.6, 104.4, 1], [13, 106.6, 3.6], [21, 110.8, 5], [32, 114.8, 5.2], [43, 116, 4.6], [53, 114, 3.4], [62, 109.4, 0.6]] },
});
const shape = {
  size: [1.05, 1.02, 1, 1.03], skull: [128, -2, 74, 68, 91], back: NAPE,
  wide: breadth({ chin: 1.32, jaw: 1.12, cheek: 1.02, temple: 0.98 }), fore: profile({ chin: 5, mouth: 3, brow: 5, top: -5 }), jawline: jawline({ ear: 3, chin: 2, corner: 0.8 }),
  nose: ridge({ tip: 1, hump: 5, root: -2 }), drop: 4.6, wall: through([[42, 1.4], [56, 1.7], [80, 1.6], [100, 1.2]]), wings: 17.4, flank: 1.15,
  socket: [34, 97.5, 101, 21, 10.5, 17], deepset: -2.4, ear: { big: 1.12, low: 3 }, hues: ["#141d28", "#4d7393", "#b9d6e6"],
  hand: man({
    lashes: [2, 3.2, 1], socket: 0.95, bristle: 1.2, feather: 5, bag: 1, glints: 1, tone: [0.74, 0.57, 0.52],
    hairs: [[0.44, 0.5, 9, 0.8, undefined, 0.3], [0.56, 0.42, 10, 0.9, undefined, 0.3], [0.67, 0.42, 11, 1, undefined, 0.3], [0.77, 0.5, 11, 1, undefined, 0.2], [0.86, 0.62, 11, 1], [0.94, 0.8, 9, 0.9],
      [0.07, 0.34, 15, 0.42, FROST, -0.3], [0.2, 0.12, 19, 0.5, FROST, 0.25], [0.36, 0.1, 20, 0.5, FROST, -0.35], [0.5, 0.16, 18, 0.5, FROST, 0.35], [0.66, 0.2, 15, 0.5, FROST, -0.2], [0.8, 0.46, 12, 0.5, FROST, 0]],
    crown: [[-80, 121], [-60, 128], [-46, 146], [-28, 160, 1], [-18, 150], [0, 152], [18, 150], [28, 160, 1], [46, 146], [60, 128], [80, 121]],
    hollow: [[[21, 85, 1], [27, 77], [37, 70], [50, 66.6, 1], [37, 65], [27, 68], [21, 76]]],
    cheek: [[52, 150, 1], [57, 128], [61, 113], [63, 101], [62, 90], [57, 80], [48, 71], [40, 62, 1], [44, 50], [47, 38], [47, 27], [44, 13], [36, 1], [24, -9, 1], [16, -22]],
    hatch: [[60, 77, -19, -9, 6, -2, -2.9, 0.5], [9, 90, -1.2, -15, 3, 2.7, -1.2, 0.46]],
    lines: [[[22, 64, 0.1], [29, 56, 1.1], [34.6, 46, 1.2], [38, 35, 0.1]], [[3, 121.4, 0.1], [16, 125, 0.8], [32, 124, 0.75], [47, 118.4, 0.1]], [[13.6, 61, 0.1], [18, 55, 0.9], [18.6, 48.4, 1.1], [15, 43.4, 0.9], [11.6, 42.8, 0.1]]],
  }),
};
/* the lines of his years: between the brows, under the eyes and at their corners */
const age = [[[2.6, 104, 0.1], [3.6, 110, 1.1], [6.6, 117.4, 0.1]], [[23, 87.4, 0.1], [34, 84.2, 0.8], [47, 85.4, 0.7], [56, 89, 0.1]], [[27, 82.6, 0.1], [37, 80, 0.5], [48, 81.8, 0.1]], [[61.4, 96.6, 0.1], [65.6, 99.4, 0.55], [69.6, 103, 0.1]], [[62, 93.6, 0.1], [66.4, 93, 0.55], [70.6, 93.2, 0.1]], [[61, 91, 0.1], [65, 88, 0.5], [69, 84.4, 0.1]]];
const moods = {
  calm: { ...MOODS.calm, ...shape, ...grave, age },
  lowered: { ...MOODS.lowered, ...shape, ...closed, age: age.slice(1) },
  glad: { ...MOODS.lowered, ...shape, ...glad, age: age.slice(1), smile: 1.2 },
  // his teeth are bared as far down as his beard goes, or there would be nothing of them to see under his moustache
  fierce: {
    ...MOODS.fierce, ...shape, ...hard, age, corner: 25, sink: 5.4,
    lips: [[[0, 38, 99.6], [24, 26, 80.6], 2.8, 0.8], [[0, 12, 95.5], [22, 15, 80], 3.2, 0.8]],
    gape: [through([[0, 35.4], [7, 36.2], [15, 33.4], [21, 27.6], [25, 19]]), through([[0, 14.6], [8, 13.6], [17, 13], [22, 14.6], [25, 18.2]])],
  },
};

/* one colour on the left of the picture and one on the right: a lock is the
   one or the other by where on it its strip of the picture is taken from */
const BLACK = 0.06, GREY = 0.56;
const twoTone = (a, b) => { const t = texture(canvas(64, 4, (x) => { x.fillStyle = a; x.fillRect(0, 0, 32, 4); x.fillStyle = b; x.fillRect(32, 0, 32, 4); }), { repeat: true }); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };

/* where his hair begins, as growth() wants it: a soft peak, drawn back on either side of it, a corner behind the tail of the brow, and down before the
   ear into the beard; then over the ear and down behind it to the nape */
const LINE = hairline([[0, 159.5], [11, 161], [22, 166], [32, 169], [41, 163.5], [49, 151], [56, 137], [61, 125], [66, 111], [72, 95]], { ear: shape.ear });

function combed(hair) {
  const rnd = seeded(5), out = [], any = (a, b) => a + rnd() * (b - a), { on: skin, over, edge, deep, comb, inside, mid, turn } = hair;
  const add = (path, wide, grey) => out.push({ path: curve(path), wide, twist: any(-0.25, 0.25), over: false, brow: null, dip: 0, hold: 1, cheek: 0, hang: 1, lee: 0, ear: false, tint: floor(rnd() * 3) + (rnd() < grey ? GREY : BLACK) });
  /* all of it is combed back: up off the brow and over, from the temples over the ears, and down behind */
  const back = (up, a) => (q, t) => { const n = q.clone().sub(mid).normalize(), b = ease(0.05, -0.8, n.z), d = V(n.x * 0.12, max(0, up * (1 - t * 3)) - mix(0.04 + 0.2 * abs(n.x), 1.5, b), -mix(1, 0.25, b)); return d.add(V(d.z * a, d.z * a * 0.6, -d.x * a)); };
  /* how it lies: out of the skin at the root, up over what grows behind it, and down on that again. lift: how high, and flick: how far its end stands off */
  const lies = (lift, root, flick = 0) => (t, q) => (t ? deep(q) * min(1, root + t * 3) + 0.0012 + lift * sin(PI * pow(t, 0.78)) + flick * t * t * t * t : deep(q) * root + 0.0003);
  const ends = (low) => (q) => q.y < edge(turn(q)) - low;
  // grey comes in streaks, that run back from the edge
  const streak = Array.from({ length: 100 }, () => rnd());
  for (const s of [1, -1]) {
    // all along the edge, from the middle of the brow to the corner behind it, and fine ones between
    for (let i = 0; i < 100; i++) {
      const u = (i + any(0, 1)) / 100, th = u * 64, front = ease(56, 26, th), fine = i % 3 === 0;
      add(comb(skin(s * th, edge(th) + any(-0.0005, 0.005)), mix(any(0.075, 0.1), any(0.1, 0.14), front) * (fine ? 0.7 : 1), back(0.8 * front, any(-0.1, 0.1)), lies(mix(any(0.002, 0.0045), any(0.008, 0.0135), front), 0.1), { n: 9, until: ends(0.012) }), fine ? any(0.0012, 0.0022) : any(0.0026, 0.0052), streak[floor(u * 22) + (s > 0 ? 0 : 50)] < mix(0.6, 0.4, front) ? 0.85 : 0.08);
    }
    // down before the ear, short, into the beard
    for (let i = 0; i < 44; i++) { const th = any(62, 88), y = edge(th) + any(0.0005, 0.017); if (y < mid.y + 0.004) add(comb(skin(s * th, y), any(0.015, 0.024), () => V(0, -1, -0.25), (t, q) => max(0.0004, deep(q)) * (0.4 + 0.6 * t) + 0.001 * t, { n: 4 }), any(0.0016, 0.003), 0.42); }
  }
  // the rest of it, all over
  for (let k = 0, n = 420; k < n; k++) {
    const y = 1 - (1.7 * (k + any(0, 1))) / n, th = ((k * 137.508) % 360) - 180, p = over(th, Math.asin(max(-1, y)), 0), far = inside(p);
    if (far > 0.004) add(comb(p, any(0.06, 0.1), back(0, any(-0.12, 0.12)), lies(any(0.001, 0.0045), 0.5), { until: ends(any(0.004, 0.012)) }), any(0.0028, 0.0058), 0.04);
  }
  // and the ends of it over the nape, that do not all lie down
  for (let i = 0; i < 70; i++) { const th = (i % 2 ? 1 : -1) * any(112, 180), p = skin(th, edge(th) + any(0.004, 0.03)); add(comb(p, any(0.026, 0.044), back(0, any(-0.2, 0.2)), lies(any(0.001, 0.002), 0.6, any(0.001, 0.006)), { n: 5 }), any(0.0014, 0.0036), 0.06); }
  return out;
}
/* long in the middle, where it ends in a few heavy points, grey before the ears and in a streak on either side of the chin */
const BEARD = {
  upper: [[0, 12.5], [0.16, 14], [0.3, 21], [0.44, 31], [0.62, 39], [0.9, 49], [1.15, 64], [1.35, 86], [1.5, 100], [1.75, 104]],
  lower: [[0, -13], [0.5, -11], [0.8, -7], [1.1, 0], [1.4, 12], [1.6, 28], [1.75, 48]],
  hang: (a) => mix(0.05, 0.011, ease(0.1, 1.2, a)), fat: 0.0115, long: 0.05, wide: [0.002, 0.0044], n: 420, gather: 0.42, tufts: 5, flare: 0.1, late: true, moustache: 0,
};
/* and his moustache: thick over the upper lip, and swept out from the middle and down on either side in one long point over the beard */
function whiskers(on, grey) {
  const { any, lock, rnd } = locksOf(8), out = [];
  for (const s of [1, -1]) for (let i = 0; i < 60; i++) {
    const u = (i + any(0, 0.9)) / 60, short = i % 3 === 0 && u < 0.7, x = mix(0.008, 0.25, u), y = mix(38.5, 37.5, u) - (i % 2 ? any(0, 1.2) : any(1.5, 5)), far = any(-1, 1), end = any(0, 1);
    const path = short ? [on(x * s, y, 0.002), on((x + 0.035) * s, y - 3.5, 0.0085), on((x + 0.1) * s, mix(30, 25, u), 0.0085), on((x + 0.165) * s, mix(26, 17, u) + any(-1.5, 1.5), 0.006)]
      : [on(x * s, y, 0.002), on(mix(x, 0.33, 0.4) * s, y - 4, 0.0095), on((mix(x, 0.41, 0.8) + far * 0.02) * s, 23 + far * 3, 0.0115), on((0.45 + far * 0.022) * s, 12 + far * 2, 0.0125), on((0.465 + far * 0.012) * s, mix(3, -8, end), 0.0125)];
    out.push(lock(path, { wide: any(0.0022, 0.0042) * mix(0.55, 1, ease(0, 0.35, u)), tint: floor(rnd() * 3) + (rnd() < grey ? GREY : BLACK) }));
  }
  return out;
}

/* ----------------------------------------------------------------- plates */

const engrave = (x, cx, cy, s, tall = 1, turn = 0) => {
  x.save(); x.translate(cx, cy); x.scale(1, tall); x.rotate(turn);
  crest(x, 0, 0, s);
  for (const d of [1, -1]) { const a = (t) => (d > 0 ? t : PI - t); scroll(x, d * s * 0.25, s * 0.5, a(-0.5), s * 0.8, -d, 1); }
  x.restore();
};

/* where he has been hit: how deep a plate is beaten in at u, v */
const dents = (list) => (u, v) => list.reduce((d, [a, b, r, deep]) => d - deep * bump(hypot((u - a) * 1.7, v - b), r), 0);

/* his harness, rounder and thicker than Kaelen's: a barrel of a chest over a waist, a collar that stands up out of each shoulder, and one great plate over
   each hip. See harness.js */
const SHAPE = {
  bead: 0.0056, waist: 1.112,
  chest: { at: 1.31, low: 1.2, point: 0.03, out: 0.014, keel: 0.006, n: 2.35 },
  belly: { top: 1.33, point: 0.75, flutes: 0 },
  fauld: { n: 3, long: 0.043, out: 0.034, dip: 0.014 },
  tasset: { n: 1, from: 0.46, to: 2.02, mid: 0.86, long: 0.17, tip: 0.055, round: 1.5, rise: 0.32, out: 0.03 },
  shoulder: {
    path: [[0.112, 1.592], [0.114, 1.566], [0.136, 1.549], [0.19, 1.552], [0.245, 1.541], [0.296, 1.505], [0.329, 1.45], [0.342, 1.388]], front: 0.134, back: 0.142, beak: 0,
    deep: through([[0, 0.022], [0.12, 0.05], [0.3, 0.105], [0.55, 0.13], [0.8, 0.118], [1, 0.1]]), wide: through([[0, 0.6], [0.12, 0.68], [0.3, 0.86], [0.55, 1], [0.8, 0.98], [1, 0.9]]),
  },
  lames: { n: 3, at: 0.085, long: 0.036, out: 0.013 },
  cop: { out: 0.024, spike: 0, wing: 0.05, barb: 0 }, cuff: { long: 0.08, point: 0.014, out: 0.026 },
  thigh: { keel: 0.006 }, knee: { tall: 0.058, out: 0.018, keel: 0.006, peak: 0.008, wing: 0.062, barb: 0 }, greave: 0.007, foot: { wide: 0.054, from: 0.62, round: 2.4, blunt: 0.5, end: 0.2 },
};

/* what he wears that nobody else does. m as in harness() */
function own(f, m, { put, shell, breast, low }) {
  // the throat: a ring with a rolled lip, lower in front, standing on two broad lames
  const ring = (y0, y1, r, lean = 0.5) => (u, v) => { const th = (u - 0.5) * 2 * PI, [R, dz] = r(v, th); return V(sin(th) * R, mix(y0 - 0.03 * cos(th) * lean + 0.024 * lean * max(0, -cos(th)), y1, v), cos(th) * R * 0.98 + dz); };
  const throat = ring(1.566, 1.47, (v) => [0.087 + 0.012 * v + 0.009 * bump(v, 0.14), -0.03 + 0.014 * v], 1);
  f.bolt("neck_01", plate(throat, { mat: m.gorget, trim: m.lip, edge: "none", nu: 48, nv: 12, thick: 0.005 }));
  f.bolt("neck_01", new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => throat(i / 40, 0)), true), 90, 0.0058, 7, true), m.lip));
  /* and below it two that spread from there over his collarbones, the lower one down to a point on his chest. Before him they lie on the breastplate, and over
     the rim of it, and behind him they go under the backplate */
  const over = (x, y, off) => { let a = 0, b = 1.5; for (let i = 0; i < 11; i++) { const c = (a + b) / 2; if (breast(c, y, off).x < x) a = c; else b = c; } return breast(a, y, off).z; };
  for (const [far, up, lift] of [[0.74, 0, 0.0215], [0.62, 0.034, 0.0285]]) put("spine_03", plate((u, v) => {
    const th = (u - 0.5) * 2 * PI, a = abs(th), off = lift + 0.008 * ease(0.35, 0.85, a), y = up + 1.462 - 0.062 * bump(a, 0.4) + 0.012 * bump(a - 1.57, 0.6) - 0.02 * bump(a - PI, 0.5), p = a < PI / 2 ? breast(th, y, off) : shell(th, y, mix(off, 0.002, ease(1.6, 2.1, a))), r = 0.0735 + lift; p.x *= far;
    p.lerp(V(sin(th) * r, 1.535 - 0.012 * cos(th), -0.031 + cos(th) * r), pow(1 - v, 1.25)).add(V(0, 0.012 * sin(v * PI) * bump(a - 1.57, 0.8), 0));
    return a < PI / 2 ? p.setZ(mix(p.z, max(p.z, over(abs(p.x), p.y, off)), ease(PI / 2, PI / 2 - 0.3, a) * ease(1.53, 1.495, p.y))) : p;
  }, { mat: m.gorget, trim: m.lip, edge: "foot", nu: 60, nv: 12, bead: 0.005 }));
  // the engraved plate that hangs before him from the belt, coming to a point
  const face = shell(0, low[0], low[1]).z;
  put("pelvis", plate((u, v) => { const x = (u - 0.5) * 0.16; return V(x * (1 - 0.06 * v), mix(1.06, 0.7 - 0.045 * (1 - mid(u)), v), face + 0.02 - 0.014 * v - pow(mid(u), 2) * 0.012); }, { mat: m.tabard, trim: m.gold, nu: 20, nv: 24, bead: 0.0052, thick: 0.006 }));
  // his belt, and a strap that hangs over it from the buckle
  const girdle = (u, v) => { const th = (u - 0.5) * 2 * PI + PI; return shell(th, SHAPE.waist + mix(0.018, -0.016, v), 0.0275); };
  put("spine_01", plate(girdle, { mat: m.leather, trim: m.leather, edge: "none", nu: 60, nv: 3, thick: 0.005 }), [["pelvis", 0.5], ["spine_01", 0.5]]);
  const front = shell(0, SHAPE.waist, 0.0335).z;
  put("pelvis", plate((u, v) => V((u - 0.5) * 0.034 + 0.018 + 0.01 * v, mix(SHAPE.waist, 0.93 - 0.014 * (1 - mid(u)), v), mix(front + 0.004, face + 0.03, ease(0, 0.4, v))), { mat: m.leather, trim: m.leather, edge: "none", nu: 6, nv: 10, thick: 0.005 }));
  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0052, 6, 4), m.gold); buckle.geometry.rotateZ(PI / 4).translate(0.018, SHAPE.waist, front + 0.006);
  put("spine_01", buckle, [["pelvis", 0.5], ["spine_01", 0.5]]);
}

/* ------------------------------------------------------------------- gear */

const lathe = (pts, mat, n = 28) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), mat);
const tube = (pts, r, mat, closed = false, n = 90) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, 7, closed), mat);

/* his lance: along +y, his fist at the origin */
function lance(m) {
  const g = new THREE.Group();
  g.add(lathe([[0.012, -0.72], [0.0165, -0.6], [0.0175, 0.62], [0.0165, 0.7]], m.wood), lathe([[0.0005, -0.86], [0.02, -0.76], [0.013, -0.725], [0.0195, -0.715], [0.0195, -0.69], [0.017, -0.685]], m.plain, 8));
  g.add(lathe([[0.0185, 0.6], [0.0215, 0.605], [0.0215, 0.62], [0.0185, 0.63], [0.0185, 0.79], [0.027, 0.8], [0.045, 0.812], [0.047, 0.82], [0.027, 0.838], [0.02, 0.86], [0.017, 0.88]], m.plain));
  const leaf = sheet((u, v) => { const w = 0.041 * pow(sin(pow(v, 0.62) * PI), 0.8) + 0.006 * (1 - v), th = u * 2 * PI; return V(cos(th) * w * (abs(cos(th)) + 0.02), 0.875 + 0.25 * v, sin(th) * 0.011 * (1 - v * 0.9) * (1 - abs(cos(th)) * 0.9)); }, 32, 24, 0.0002);
  const blade = new THREE.Group();
  blade.name = "blade"; blade.add(new THREE.Mesh(leaf, m.bright)); g.add(blade);
  return g;
}

/* his shield, face toward +z: flat across the top with a peak in the middle, running down to a point */
function shield(m) {
  const g = new THREE.Group(), hits = dents([[0.38, 0.6, 0.06, 0.02], [0.64, 0.34, 0.05, 0.016], [0.58, 0.72, 0.035, 0.012]]);
  const half = (v) => 0.215 * pow(max(0, 1 - pow(max(0, (v - 0.22) / 0.78), 1.9)), 0.72) * (1 + 0.02 * sin(v * 5));
  const f = (u, v) => { const s = u * 2 - 1, w = half(v) + 0.0004; return V(s * w, mix(0.4 + 0.035 * (1 - abs(s)) - 0.012 * abs(s), -0.44, v), 0.105 * (1 - s * s * (w / 0.215) ** 2) + 0.008 * bump(s, 0.3) + hits(u, v)); };
  g.add(new THREE.Mesh(sheet((u, v) => f(u, 1 - v), 60, 60, 0.012), m.shield));
  const N = 40, rim = [...Array.from({ length: N }, (_, i) => f(i / N, 0)), ...Array.from({ length: N }, (_, i) => f(1, i / N * 0.995)), ...Array.from({ length: N }, (_, i) => f(0, (1 - i / N) * 0.995))];
  g.add(tube(rim, 0.0105, m.gold, true, 260));
  return g;
}

/* his helmet, looking toward +z, with its neck lames and a blue feather. The
   front is open from the brow to the chin */
function helmet(m) {
  const g = new THREE.Group();
  const dome = (th, v) => { const y = mix(-0.085, 0.125, v), t = max(0, (y - 0.0) / 0.125), r = 0.108 * Math.sqrt(max(0, 1 - pow(t, 2.3))), front = max(0, cos(th)); return V(sin(th) * r * 0.93, y, cos(th) * r * 1.14 + 0.007 * pow(front, 8) * (1 - t * 0.5)); };
  const OPEN = 0.92;      // half the opening, in radians
  const shell = (u, v) => { const th = PI + (u - 0.5) * 2 * (PI - OPEN * (1 - ease(0.5, 0.62, v))); return dome(th, v); };
  g.add(new THREE.Mesh(sheet(shell, 60, 34, 0.006), m.plain));
  const line = (pts, r, mat, closed) => g.add(tube(pts, r, mat, closed));
  const ridge = Array.from({ length: 30 }, (_, i) => { const a = mix(-0.75, 2.5, i / 29), p = V(0, cos(a) * 0.129, -sin(a) * 0.126); return p; });
  line(ridge, 0.0075, m.gold);
  // the peak over his eyes, and the bevor that closes his jaw
  const peak = (u, v) => { const th = (u - 0.5) * 2.5, p = dome(th, 0.6 + 0.09 * (1 - v)); const out = 1 + 0.42 * v * pow(max(0, cos(th)), 1.2); return V(p.x * (1 + 0.06 * v), p.y + 0.004 - 0.018 * v, p.z * out + 0.004); };
  g.add(plate((u, v) => peak(u, v), { mat: m.plain, trim: m.gold, nu: 40, nv: 10, bead: 0.0042 }));
  const chin = (u, v) => { const th = (u - 0.5) * 2 * 1.75, y = mix(-0.028 - 0.03 * pow(max(0, cos(th * 0.9)), 1) + 0.05 * ease(1.0, 1.7, abs(th)), -0.104, v), r = mix(0.112, 0.1, v); return V(sin(th) * r * 0.95, y, cos(th) * r * 1.12 + 0.016 * pow(max(0, cos(th)), 5)); };
  g.add(plate(chin, { mat: m.plain, trim: m.gold, nu: 40, nv: 10, bead: 0.0042 }));
  for (const k of [1, 0]) g.add(plate((u, v) => { const th = (u - 0.5) * 2 * PI, r = 0.1 + k * 0.016 + 0.034 * v; return V(sin(th) * r, -0.092 - k * 0.03 - 0.042 * v - 0.012 * v * max(0, cos(th)), cos(th) * r * 1.06); }, { mat: m.plain, trim: m.gold, edge: "foot", nu: 48, nv: 6, bead: 0.0045 }));
  for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.015, 16, 10), m.gold); b.scale.set(0.5, 1, 1); b.position.set(s * 0.101, 0.018, 0.012); g.add(b); }
  const inside = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 20), new THREE.MeshBasicMaterial({ color: 0x0b0810, side: THREE.BackSide })); inside.scale.set(0.094, 0.115, 0.112); g.add(inside);
  // the feather: a quill that rises out of a socket on the crown and falls behind, with barbs down both sides of it
  const socket = lathe([[0.014, -0.012], [0.011, 0.0], [0.012, 0.03], [0.016, 0.034]], m.gold); socket.position.set(0, 0.124, -0.035); socket.rotation.x = -0.35; g.add(socket);
  const quill = new THREE.CatmullRomCurve3([V(0, 0.14, -0.042), V(0, 0.215, -0.07), V(0, 0.262, -0.14), V(0, 0.235, -0.225), V(0, 0.15, -0.275), V(0, 0.06, -0.285)]), rnd = seeded(3), bar = [];
  for (const s of [1, -1]) for (let i = 0; i < 64; i++) {
    const t = 0.05 + 0.95 * i / 63, p = quill.getPointAt(t), d = quill.getTangentAt(t), up = V(1, 0, 0).cross(d).normalize(), long = 0.075 * pow(sin(pow(t, 0.7) * PI * 0.86 + 0.18), 0.7) * (0.9 + rnd() * 0.2);
    bar.push([0, 0.35, 0.7, 1].map((k) => p.clone().addScaledVector(up, s * long * k * 0.86).addScaledVector(d, long * (0.35 * k + 0.45 * k * k)).add(V((rnd() - 0.5) * 0.012 * k + s * 0.012 * k * (1 - k), 0, 0))));
  }
  bar.forEach((pts, n) => { const c = new THREE.CatmullRomCurve3(pts); g.add(new THREE.Mesh(sheet((u, v) => { const p = c.getPoint(v), d = c.getTangent(v), a = V(1, 0, 0).cross(d).normalize(); return p.addScaledVector(a, (u - 0.5) * 0.0135 * pow(1 - pow(v, 3), 0.6)).add(V(0.004 * (1 - (u * 2 - 1) ** 2) + (n % 3) * 0.0012, 0, 0)); }, 4, 10, 0.0006), n % 4 ? m.feather : m.feather2)); });
  g.add(tube(quill.getPoints(30), 0.0028, m.quill));
  return g;
}

/* ---------------------------------------------------------------- dressing */

export const bram = {
  skin: 0xc4966f, skinShade: 0x6b3f48, gloves: 0x241f24,
  dye: { cloth: PADDING, leather: PADDING, metal: STEEL },
  build: [1.224, 1.14, 1.224], head: 1.17,
  // thicker in the limbs than the body he is made from
  thick: { upperarm: 1.08, lowerarm: 1.12, hand: 1.14, thigh: 1.12, calf: 1.17, foot: 1.1, ball: 1.1, neck: 1.22 },
  // a kite shield of oak and steel, and a lance as long as he is and a half
  heft: { l: { quick: 10.5, tame: 0.45, most: 0.16, firm: 0.7, round: 11, far: 0.4 }, r: { quick: 13, tame: 0.45, most: 0.13, firm: 0.35, round: 8.5, far: 0.6 } },
  // close behind his shield, and the lance level at his hip. This arm of his is WARD in lunge.js
  stance: { from: "Idle_Shield_Loop", turn: -0.35, arm: {
    upperarm_r: [-0.0401, 0.7656, -0.5611, -0.312], lowerarm_r: [0.7836, 0.0597, 0.0762, 0.6137], hand_r: [-0.4287, 0.0654, 0.0867, 0.8969],
    upperarm_l: [-0.238, 0.4784, -0.5196, 0.6667], lowerarm_l: [0.7092, -0.0751, -0.0765, 0.6968], hand_l: [0, -0.1072, 0, 0.9942],
  } },
  // the lance up beside his ear, to be driven down
  brace: { arm: { upperarm_r: [-0.153, -0.007, -0.4856, -0.8607], lowerarm_r: [0.5918, 0.3602, 0.3334, 0.6395], hand_r: [-0.8277, 0.1131, 0.4783, 0.2707] }, lean: 0.06, twist: -0.2 },
  // on the move he has the lance upright beside him, and he keeps hold of it level while he takes a blow on the shield
  carry: {
    Walk_Loop: {
      upperarm_r: [0.2152, 0.4248, -0.5688, -0.6706], lowerarm_r: [0.4915, 0.0683, 0.0387, 0.8674], hand_r: [0.2917, 0.192, 0.3922, 0.851],
      upperarm_l: [-0.1127, 0.681, -0.5621, 0.4555], lowerarm_l: [0.7819, -0.0493, -0.0623, 0.6183], hand_l: [0, -0.0795, 0, 0.9968],
    },
    Shield_OneShot: { upperarm_r: [-0.0401, 0.7656, -0.5611, -0.312], lowerarm_r: [0.7836, 0.0597, 0.0762, 0.6137], hand_r: [-0.4287, 0.0654, 0.0867, 0.8969] },
  },
  chin: -0.12,
  dress(f, { ink, body, legs, parts, bones }) {
    const part = (end) => Object.entries(parts).find(([n]) => n.endsWith(end))[1];
    for (const n of ["_Belt_1", "_Belt_2", "_Bracer", "_Boots"]) part(n).visible = false;
    cut(body, (v) => v.y < 1.45);
    const steel = (o = {}) => ink({ kind: "metal", lit: true, color: STEEL, gilt: INLAY, gloss: 1.1, ...o }), plain = steel(), silver = steel({ color: SILVER });
    /* what is cut into the steel: a fine line and a row of rivets inside the foot of a plate, and scrolls between two lines on the larger ones */
    const lined = (x, w, h) => { x.fillRect(0, h * 0.8, w, h * 0.018); for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(w * (i + 0.5) / 9, h * 0.885, w * 0.0095, 0, 7); x.fill(); } };
    const banded = (n, tall, at = 0.8) => (x, w, h) => { x.fillRect(0, h * (at - tall * 0.62), w, 5); x.fillRect(0, h * (at + tall * 0.62), w, 5); x.save(); x.scale(1, tall * h / (w / n) * 1.5); const y = at * h / (tall * h / (w / n) * 1.5); for (let i = 0; i < n; i++) scroll(x, w * (i + 0.12) / n, y + (i % 2 ? -1 : 1) * w / n * 0.1, i % 2 ? 0.6 : -0.6, w / n * 0.52, i % 2 ? 1 : -1, 1); x.restore(); };
    const rimmed = steel({ gild: gilding(lined) }), cut3 = (n, tall, at) => steel({ gild: gilding(banded(n, tall, at), 1024) });
    const m = {
      steel: rimmed, gold: silver, edge: steel({ color: 0x85878b }), dark: steel({ color: DARK }), plain,
      belt: ink({ kind: "cloth", matter: "leather", color: OLIVE }), leather: ink({ kind: "cloth", matter: "leather", color: OLIVE }),
      breast: steel(), wing: steel(), collar: steel(),      // none of these are left on him, see drop
      gorget: steel({ color: GORGET }), lip: steel({ color: 0x9f9b90 }),
      chest: steel({ gild: gilding((x, w, h) => engrave(x, w * 0.69, h * 0.37, w * 0.085, 1.45), 1024) }),
      tabard: steel({ gild: gilding((x, w, h) => { x.save(); x.scale(1, 0.5); engrave(x, w / 2, h * 1.0, w * 0.2, 1); for (const d of [1, -1]) for (let i = 0; i < 3; i++) scroll(x, w / 2 + d * w * 0.04, h * (1.8 - i * 0.2), d > 0 ? -0.7 : PI + 0.7, w * 0.17, d, 1); x.restore(); }, 1024) }),
      elbow: cut3(5, 0.2, 0.74), knee: cut3(5, 0.22, 0.7), shoulder: cut3(11, 0.2, 0.76), back: cut3(7, 0.12, 0.84),
      greave: steel({ gild: gilding((x, w, h) => { banded(6, 0.09, 0.12)(x, w, h); for (const d of [1, -1]) { for (let i = 0; i < 6; i++) scroll(x, w / 2 + d * 8, h * (0.3 + i * 0.075), d > 0 ? -0.6 : PI + 0.6, 54 - i * 5, d, 1); } x.fillRect(w / 2 - 2, h * 0.24, 4, h * 0.6); }, 1024) }),
    };
    // the gloves end at the first joint, and his fingers are bare from there
    const bare = ink({ kind: "skin", color: 0xc4966f, shade: 0x6b3f48 });
    for (const o of Object.values(parts)) if (o.material.color.getHex() === 0x241f24) {
      const { skinIndex, skinWeight } = o.geometry.attributes, I = o.geometry.index, tips = [], rest = [], tip = (i) => { let k = 0; for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, k)) k = j; return /^((index|middle|ring|pinky)_0[234]|thumb_0[34])/.test(o.skeleton.bones[skinIndex.getComponent(i, k)].name); };
      for (let k = 0; k < I.count; k += 3) { const t = [0, 1, 2].map((n) => I.getX(k + n)); (t.every(tip) ? tips : rest).push(...t); }
      const twin = o.clone(); twin.geometry = o.geometry.clone().setIndex(tips); twin.material = bare; o.geometry = o.geometry.clone().setIndex(rest); o.parent.add(twin); twin.bind(o.skeleton, o.bindMatrix);
    }
    for (const [bone, piece] of gauntlets(m, bones)) if (bone.startsWith("hand")) f.bolt(bone, piece);      // his fingers are bare
    const worn = harness(f, { ...m, trim: silver, breast: m.chest, belly: rimmed, back: m.back, thigh: cut3(6, 0.12, 0.86), hip: cut3(9, 0.13, 0.8) }, SHAPE);
    own(f, m, worn);
    cut(body, (v) => v.z > -0.05 || v.y < 1.27);      // his shoulder blades would come through the back plate
    /* and under the plates about his hips a padded skirt, to the knee, sewn through in long ridges */
    skirt(f, bones, (th, y) => V(sin(th) * 0.158, y, cos(th) * 0.128), {
      ink, lining: 0x1c1f2c, under: worn.roof, top: 1.0, long: 0.42, flare: 0.5, open: 0.5, cols: 29, rows: 9, legs: [0.142, 0.122],
      map: coarse({ field: GAMBESON, foot: 0.75, w: 1536, seed: 5, folds: (x, w, h) => hanging(x, w, h, { n: 12, seed: 6, wide: 0.17 }), draw: (x, w, h) => {
        x.fillStyle = "rgba(8,10,24,0.55)"; for (let i = 0; i < 36; i++) x.fillRect(w * i / 36, 0, 5, h);
        x.fillStyle = "#171b2b"; x.fillRect(0, h - 78, w, 78); x.fillStyle = x.strokeStyle = "#8d8a80"; x.fillRect(0, h - 82, w, 5); x.fillRect(0, h - 9, w, 9);
        for (let i = 0; i < 18; i++) scroll(x, w * (i + 0.15) / 18, h - 42 + (i % 2 ? -7 : 7), i % 2 ? 0.6 : -0.6, 42, i % 2 ? 1 : -1, 1);
      } }),
    });
    trousers(legs, { at: (n) => bones[n].getWorldPosition(V(0, 0, 0)) }, ink({ kind: "cloth", color: TROUSERS, normalMap: legs.material.normalMap, normalScale: 1.25 }), { low: 0.42, high: 0.69 });

    const at = bones.Head.getWorldPosition(V(0, 0, 0)), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const fit = fitted(moods.calm, at, SKULL), { head, face } = carve({ at, skin: "#c4966f", ink: "#1a0f0d", moods, make: (map, crease) => pale({ map, crease }) });
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: bones.neck_01.getWorldPosition(V(0, 0, 0)), at, make: (map) => pale({ map }), skin: "#c08f69", nape: 0.02, girth: 1.08, of: head, thick: f.thick.neck }));
    f.bolt("Head", head);
    const under = ink({ kind: "hair", loose: true, color: 0x211c22, shade: 0x352f48 }), hair = ink({ kind: "hair", loose: true, map: twoTone("#2b262b", "#7b7980"), shade: 0x352f48 });
    const line = growth({ fit, line: LINE });
    f.bolt("Head", line.shell(under));
    const grey = seeded(12), grown = beard({ at, face, mood: moods.calm, seed: 5, ...BEARD, tint: (th) => floor(grey() * 3) + (grey() < 0.05 + 0.5 * ease(1.15, 1.45, abs(th)) + 0.75 * bump(abs(th) - 0.42, 0.09) ? GREY : BLACK) });
    f.bolt("Head", grown.shell(under));      // the dark under his beard, so that no skin shows between the hairs
    for (const locks of [combed(line), [...grown.locks, ...whiskers(grown.on, 0.62)]]) f.bolt("Head", crop({ bone: bones.Head, neck: bones.neck_01, material: hair, locks }));

    const gear = { plain: m.steel, gold: silver, bright: steel({ matter: "blade", color: 0x9a9ca0 }), wood: ink({ kind: "cloth", matter: "wood", color: 0x3a2c28 }), feather: ink({ kind: "cloth", matter: "feather", color: BLUE }), feather2: ink({ kind: "cloth", matter: "feather", color: 0x26406f }), quill: ink({ kind: "cloth", matter: "feather", color: 0x8fa6cc }),
      shield: steel({ gild: gilding((x, w, h) => {
        const edge = (k) => { x.beginPath(); x.moveTo(w * k, h * (1 - k)); x.lineTo(w * (1 - k), h * (1 - k)); x.lineTo(w * (1 - k), h * k); x.lineTo(w * k, h * k); x.closePath(); x.lineWidth = 7; x.stroke(); };
        edge(0.16); for (let i = 0; i < 12; i++) for (const s of [0.08, 0.92]) scroll(x, w * s, h * (0.05 + i * 0.077), i % 2 ? 1.9 : 1.2, w * 0.062, i % 2 ? 1 : -1, 1);
      }, 1024) }) };
    f.arm(lance(gear), {});
    f.reach = [[0, 0.7, 0], [0, 1.1, 0]];
    f.strap(shield(gear));
    f.gear = () => ({ lance: lance(gear), shield: shield(gear), helmet: helmet(gear) });      // by themselves, for his sheet
    bones.Head.position.multiplyScalar(0.86);      // a short neck
  },
};
