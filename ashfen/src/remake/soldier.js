/* The Soldier, one of Garrick's men, about thirty: the plainest of all who
   wear iron. He has a wide-brimmed kettle hat, a quilted crimson tunic over
   mail, one plate on his chest that is held on with straps, a round wooden
   shield and a spear. The head and the body are the ones everybody is made
   from. His garments are cut with tailor() from nessa.js, so that they bend
   with him, and only what is iron rides one bone. fighter.js has him in its
   WARDROBE.

   Enemies wear thorns where allies wear tulips. His are painted round the
   edge of his shield, and that is all the ornament he has. */

import * as THREE from "three";
import { cut, sheet } from "./armour.js";
import { bespoke, boots, linen, wound } from "./bespoke.js";
import { girt as gathered, hanging } from "./drapery.js";
import { MIDDLE, MOODS, carve, cast, fitted, neck, through } from "./face.js";
import { NAPE, breadth, eyes, jawline, profile, ridge, man } from "./features.js";
import { growth, hairline } from "./growth.js";
import { SKULL, crop } from "./hair.js";
import { measured } from "./harness.js";
import { tailor, upright } from "./nessa.js";
import { briar, canvas, over, seeded, texture } from "./ornament.js";
import { locksOf } from "./rough.js";

const { PI, abs, cos, floor, hypot, max, min, pow, sign, sin, sqrt } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, mid = (u) => abs(u * 2 - 1), bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const SKIN = "#b98a63", BARE = 0xb98a63, SHADE = 0x6b3f48;
const CRIMSON = "#5b131b", PUFFED = "#460e16", STITCH = "#2a0a11", LINING = 0x2a1016, IRON = 0x3c3c43, EDGE = 0x7c7a78, MAIL = "#24242b", RING = "#77777d", LEATHER = 0x3a2a22, STRAP = 0x2a1e1a, TROUSERS = 0x2a262c, BOOT = 0x35271f, WOOD = 0x4d3522;
/* the iron of his hat, by itself, so that his sheet can take it off him */
export const HAT = 0x3a3a41, BRIM = 0x7d7b79;
/* and his mail, which is all in its picture. This is only as good as white */
export const MAILED = 0xfefefe;

/* ------------------------------------------------------------------ face */

/* nobody in particular: a plain round face with a soft jaw and a short nose, and big tired eyes that would
   rather be looking at something else, the brows gone up in the middle */
const { calm: weary, lowered: closed, fierce: afraid } = eyes({
  inner: [21, 95.6], outer: [61, 95], top: 7.6, low: 3.9, peak: 0.48, sag: 0.5, square: 0.66, ink: [0.7, 2.7, 3], wing: [5, -0.8], fold: 4, iris: 10.8, tall: 1.12, veil: 2.2, under: 0.9,
  brow: [[11, 108.4, 0.7], [15, 109.6, 2.7], [24, 111.4, 3.5], [36, 112, 3.4], [48, 110.6, 2.6], [59, 107.4, 1.6], [70, 102, 0.2]],
  fierce: { top: 5.6, low: 3.4, iris: 8.6, outer: [61, 95.6], brow: [[9, 104, 0.3], [12, 104.6, 2.8], [20, 105.4, 4], [33, 107.6, 4], [46, 109.4, 3.2], [57, 109.6, 2], [68, 107.6, 0.3]] },
});
const shape = {
  size: [1.02, 0.95, 0.99, 0.98], back: NAPE, wide: breadth({ chin: 1.12, jaw: 1.09, cheek: 1.02, temple: 1 }), fore: profile({ chin: 1.1, mouth: 2, brow: -1 }), jawline: jawline({ ear: 2, corner: 0.75 }), cheek: [35, 78, 51, 24, 28, 30],
  nose: ridge({ tip: -5.9, hump: -5.1, root: -5 }), drop: -2.4, bulb: 7.5, wall: through([[42, 1.2], [56, 1.5], [80, 1.7], [100, 1.25]]), wings: 15.5, flank: 1.12, hues: ["#150b06", "#5e3a1e", "#c8955a"],
  hand: man({
    crown: [[-80, 106], [-58, 115], [-30, 119.5], [0, 121], [30, 119.5], [58, 115], [80, 106]], feather: 3,
    cheek: [[54, 150, 1], [60, 128], [64, 112], [66.5, 101], [66, 90], [63, 78], [57, 66], [49, 56], [42, 50, 1], [49, 46], [53, 36], [53, 24], [47, 11], [36, 0], [24, -9, 1], [16, -22]],
    hatch: [[58, 80, -17, -7, 5, -1.6, -3, 0.44], [9, 90, -1, -12, 2, 3, -1, 0.4]],
  }),
};
const age = [[[25, 87.4, 0.1], [36, 84.6, 0.55], [50, 85.4, 0.5], [59, 88, 0.1]], [[18, 46, 0.1], [23.5, 40, 0.5], [27, 33, 0.1]]];
const flat = [[[0, 32.2, 99.6], [21, 25, 82], 2.8, 0.6], [[0, 25.6, 98.6], [19, 23.6, 82], 3.1, 0.6]];
const parting = through([[0, 28.8], [5, 28.8], [15, 27], [27, 23.2]]);
const moods = {
  calm: { ...MOODS.calm, ...shape, ...weary, age, lips: flat, parting, notch: 0.7 },
  lowered: { ...MOODS.lowered, ...shape, ...closed, age, lips: flat, parting },
  fierce: { ...MOODS.fierce, ...shape, ...afraid, jaw: 14, age, cry: 4.6,
    lips: [[[0, 37.2, 99.4], [22, 26.6, 80.5], 2.8, 0.8], [[0, 7.4, 94.5], [20, 17.6, 79], 3.2, 0.8]], corner: 22,
    gape: [through([[0, 34.2], [6, 35.2], [14, 32.8], [19, 28.4], [22, 22.6]]), through([[0, 10.4], [8, 10.6], [15, 13.4], [22, 21.8]])],
  },
};

/* two days of beard, painted on the skin: a flat shade with a clear edge, and short strokes in it */
function stubble(map) {
  over(map.image, (x, P) => {
  const rnd = seeded(8), px = (a, b) => [(a + 80) / 160 * P, (130 - b) / 160 * P];
  const upper = through([[0, 12], [9, 14], [17, 22], [25, 27], [33, 24], [44, 27], [56, 40], [64, 62], [72, 88], [80, 96]]);
  const inside = (a, y) => y < upper(abs(a)) || (y > 33.5 && y < 41 - 0.12 * abs(a) && abs(a) < 27);
  x.save();
  x.fillStyle = "#4d3a3c"; x.globalAlpha = 0.3;
  x.beginPath(); x.moveTo(...px(-80, -22.5)); for (let a = -80; a <= 80; a += 2) x.lineTo(...px(a, upper(abs(a)))); x.lineTo(...px(80, -22.5)); x.fill();      // below that is what his ears are painted with
  x.beginPath(); for (let a = -27; a <= 27; a++) x.lineTo(...px(a, 41 - 0.12 * abs(a) - 3 * bump(a, 4))); for (let a = 27; a >= -27; a--) x.lineTo(...px(a, 33.6 - pow(abs(a) / 27, 3) * 5)); x.fill();
  x.strokeStyle = "#2a1d20"; x.lineCap = "round"; x.globalAlpha = 0.5; x.lineWidth = P / 160 * 0.42;
  for (let i = 0; i < 1500; i++) { const a = (rnd() * 2 - 1) * 74, y = -21 + rnd() * 113; if (!inside(a, y + 1)) continue; const [p, q] = px(a, y); x.beginPath(); x.moveTo(p, q); x.lineTo(p + (rnd() - 0.5 + a * 0.012) * P / 160, q + P / 160 * (1.1 + rnd())); x.stroke(); }
  x.restore();
  // the edges of the picture are what the rest of his head is painted with
  x.fillStyle = SKIN; x.fillRect(0, 0, P * 0.012, P * 0.96); x.fillRect(P * 0.988, 0, P * 0.012, P);
  });
  return map;
}

/* ------------------------------------------------------------------ hair */

/* black and cropped, as an army barber leaves it: close all over, a little longer in front, brushed forward on top and down at the sides.
   long: how much longer than that */
export const LINE = hairline([[0, 158], [14, 159], [26, 162], [36, 162.5], [45, 155], [51, 143], [56, 131], [61, 121], [67, 110], [72, 99]], { low: 86, nape: 30 });
export function cropped(hair, { seed = 23, long: more = 1 } = {}) {
  const { any, lock } = locksOf(seed), out = [], add = (path, wide) => out.push(lock(path, { wide })), { on, over, edge, deep, inside, comb, mid, turn } = hair;
  const lies = (lift, root = 0.4) => (t, q) => deep(q) * mix(root, 1, min(1, t * 3)) + 0.0004 + lift * sqrt(t);
  const down = (a) => (q) => { const n = q.clone().sub(mid).normalize(); return V(a * n.z, -1, mix(0.12, -0.3, ease(0.3, -0.5, n.z)) - a * n.x); };
  for (const s of [1, -1]) {
    // along the edge of it, over the brow and down the temple, then before the ear and round behind
    for (let i = 0; i < 46; i++) { const th = (i + any(0, 1)) / 46 * 50; add(comb(on(s * th, edge(th) + any(0.001, 0.016)), any(0.012, 0.021) * more, (q, t) => V(s * any(-0.2, 0.2), -0.75 + 0.5 * (1 - t), 0.5), lies(any(0.002, 0.006)), { n: 4 }), any(0.0016, 0.0036)); }
    for (let i = 0; i < 90; i++) { const th = mix(50, 180, (i + any(0, 1)) / 90); add(comb(on(s * th, edge(th) + any(0.001, 0.012)), any(0.011, 0.019), down(any(-0.25, 0.25)), lies(any(0.0005, 0.0022)), { n: 4 }), any(0.0014, 0.003)); }
  }
  // the rest of it, all over
  for (let k = 0, n = 620; k < n; k++) {
    const y = 1 - (1.7 * (k + any(0, 1))) / n, th = ((k * 137.508) % 360) - 180, p = over(th, Math.asin(max(-1, y)), 0), top = ease(0.45, 0.8, y);
    if (inside(p) > 0.006) add(comb(p, any(0.022, 0.032) * mix(1, 1.25 * more, top), top > 0.5 ? () => V(any(-0.35, 0.35), 0.1, 1) : down(any(-0.2, 0.2)), lies(mix(any(0.0005, 0.002), any(0.003, 0.0075), top), 0.6), { n: 5, until: (q) => q.y < edge(turn(q)) - 0.01 }), any(0.002, 0.0042));
  }
  return out;
}

/* ------------------------------------------------------------------- hat */

/* the kettle hat, in metres from the head bone: a high round crown with a low ridge
   to it, and a brim that slopes down all round, least in front */
const FIT = { wide: 0.105, deep: 0.126, z: 0.003, base: 0.134, top: 0.241 };
const crown = (th, v) => {      // v from the brim up
  const s = sin(th), c = cos(th), r = pow(max(0, 1 - pow(v, 2.5)), 1 / 2.1), ridge = 0.006 * bump(s, 0.13) * ease(0.1, 0.5, v);
  return V(s * FIT.wide * r, mix(FIT.base, FIT.top, v) + ridge * v, FIT.z + c * FIT.deep * r);
};
const brim = (th, v) => {      // v from the crown out
  const s = sin(th), c = cos(th), out = 0.063 * v + 0.004, drop = mix(0.027, 0.0145, ease(-0.9, 0.9, c));
  return V(s * (FIT.wide + out), FIT.base - drop * pow(v, 1.25) + 0.004 * (1 - v), FIT.z + c * (FIT.deep + out * 0.98));
};
/* on the map he is seen from above, and under this brim he would have no face. There it is
   cut shorter and sits further back on his head; see warp() in proportions.js */
const pushedBack = ([x, y, z]) => {
  const w = FIT.wide * 1000, d = FIT.deep * 1000, dz = z - FIT.z * 1000, r = hypot(x / w, dz / d), k = r > 1 ? (1 + (r - 1) * 0.42) / r : 1, a = 0.24, low = y - FIT.base * 1000, up = r > 1 ? low * 0.3 : low, out = dz * k;
  return [x * k, FIT.base * 1000 + up * cos(a) + out * sin(a), FIT.z * 1000 + out * cos(a) - up * sin(a)];
};
function hat(m) {
  const g = new THREE.Group(), round = (u) => u * 2 * PI - PI, mesh = (geo, mat) => { const o = new THREE.Mesh(geo, mat); g.add(o); return o; };
  const ring = (f, r, mat, n = 90) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => f(i / n * 2 * PI)), true), n * 2, r, 7, true), mat);
  mesh(sheet((u, v) => crown(round(u), v * 0.9995), 72, 26, 0.004), m.hat);
  mesh(sheet((u, v) => brim(round(u), 1 - v), 90, 12, 0.004), m.hat);
  ring((th) => brim(th, 1), 0.0052, m.brim);
  // a band round the foot of the crown, held with rivets
  mesh(sheet((u, v) => { const p = crown(round(u), 0.015 + v * 0.16), n = V(p.x, 0, p.z).normalize(); return p.addScaledVector(n, 0.0035); }, 72, 3, 0.004), m.hat);
  for (let i = 0; i < 12; i++) { const th = (i + 0.5) / 12 * 2 * PI, p = crown(th, 0.095), o = mesh(new THREE.SphereGeometry(0.0062, 10, 7), m.brim); o.position.copy(p.addScaledVector(V(sin(th), 0, cos(th)), 0.004)); }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => { const t = i / 24 * 2 - 1, p = crown(t > 0 ? 0 : PI, 0.2 + 0.8 * (1 - abs(t)) * 0.9995); return p.add(V(0, 0.001, 0)); })), 60, 0.0044, 7), m.brim);
  return g;
}

/* ------------------------------------------------------------------ body */

/* his trunk with the padding on it, as in nessa.js: how wide and how deep at each height, and where its middle is */
const TRUNK = {
  wide: through([[0.88, 0.2], [0.96, 0.188], [1.04, 0.166], [1.1, 0.158], [1.2, 0.17], [1.3, 0.186], [1.38, 0.19], [1.44, 0.178], [1.5, 0.128], [1.56, 0.082]]),
  front: through([[0.88, 0.166], [0.96, 0.154], [1.04, 0.138], [1.1, 0.134], [1.2, 0.14], [1.3, 0.144], [1.38, 0.134], [1.44, 0.114], [1.5, 0.088], [1.56, 0.072]]),
  back: through([[0.88, 0.16], [0.96, 0.15], [1.04, 0.13], [1.1, 0.12], [1.2, 0.126], [1.3, 0.138], [1.4, 0.143], [1.46, 0.136], [1.5, 0.118], [1.56, 0.078]]),
  z: through([[0.88, -0.03], [0.98, -0.024], [1.08, -0.008], [1.2, 0], [1.34, -0.01], [1.46, -0.032], [1.56, -0.04]]),
};
const trunk = (th, y, off = 0) => {
  const s = sin(th), c = cos(th), n = 2.3, r = pow(pow(abs(s) / TRUNK.wide(y), n) + pow(abs(c) / (c > 0 ? TRUNK.front : TRUNK.back)(y), n), -1 / n) + off;
  return V(s * r, y, TRUNK.z(y) + c * r);
};

/* ----------------------------------------------------------------- cloth */

/* padded cloth: crimson, sewn through in diamonds. nx, ny: how many of them */
function quilted(nx, ny, { w = 1024, h = 512, folds } = {}) {
  return { map: texture(canvas(w, h, (x) => {
    x.fillStyle = CRIMSON; x.fillRect(0, 0, w, h);
    const cw = w / nx, ch = h / ny, lines = (d, dy) => { for (let i = -ny - 1; i <= nx + ny + 1; i++) { x.beginPath(); x.moveTo(i * cw + cw / 2, dy); x.lineTo((i + d * ny) * cw + cw / 2, ny * ch + dy); x.stroke(); } };
    x.lineCap = "round";
    // every one of them is stuffed: in shade toward the seam under it
    x.strokeStyle = PUFFED; x.lineWidth = ch * 0.2; for (const d of [1, -1]) lines(d, -ch * 0.1);
    folds?.(x, w, h);
    x.strokeStyle = STITCH; x.lineWidth = 5; for (const d of [1, -1]) lines(d, 0);
  })), gloss: 0 };
}
/* or in channels from top to bottom, n of them. band: a plain hem, in parts of the height */
function channelled(n, { w = 1024, h = 512, band = 0, folds } = {}) {
  return { map: texture(canvas(w, h, (x) => {
    x.fillStyle = CRIMSON; x.fillRect(0, 0, w, h);
    const cw = w / n;
    x.fillStyle = PUFFED; for (let i = 0; i < n; i++) x.fillRect((i + 0.68) * cw, 0, cw * 0.32, h);
    folds?.(x, w, h);
    x.fillStyle = STITCH; for (let i = 0; i <= n; i++) x.fillRect(i * cw - 2.5, 0, 5, h);
    if (band) { x.fillStyle = "#33211b"; x.fillRect(0, h * (1 - band), w, h * band); x.fillStyle = "#1c100e"; x.fillRect(0, h * (1 - band) - 3, w, 5); }
  })), gloss: 0 };
}
/* mail: rows of open rings, each row half a ring on from the last */
const rings = (nx, ny) => {
  const t = texture(canvas(128, 128, (x, w, h) => {
    x.fillStyle = MAIL; x.fillRect(0, 0, w, h);
    x.strokeStyle = RING; x.lineWidth = 13; x.lineCap = "round";
    for (const [cx, cy] of [[32, 0], [96, 0], [0, 64], [64, 64], [128, 64], [32, 128], [96, 128]]) { x.beginPath(); x.arc(cx, cy, 27, 0.25, PI - 0.25); x.stroke(); }
  }), { repeat: true });
  t.repeat.set(nx, ny); return t;
};

/* ------------------------------------------------------------------ gear */

const lathe = (pts, mat, n = 24) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), mat);
const tube = (pts, r, mat, { closed = false, n = 60, sides = 7 } = {}) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, sides, closed), mat);

/* his spear: along +y, his fist at the origin. As long as Bram's lance, so that the same thrusts reach */
function spear(m) {
  const g = new THREE.Group(), blade = new THREE.Group();
  g.add(lathe([[0.0145, -0.78], [0.0165, -0.7], [0.0175, 0.1], [0.0165, 0.78]], m.wood), lathe([[0.0005, -0.86], [0.012, -0.815], [0.0195, -0.775], [0.0195, -0.72], [0.017, -0.715]], m.iron, 10));
  // where the socket goes over the shaft it is bound with crimson cord
  for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0052, 7, 18), m.cord); r.rotation.x = PI / 2; r.position.y = 0.655 + i * 0.0092; g.add(r); }
  g.add(lathe([[0.017, 0.7], [0.0225, 0.704], [0.0225, 0.722], [0.0205, 0.726], [0.0175, 0.83], [0.0145, 0.868]], m.iron, 14));
  // two short wings below the head, so that it goes in no further
  for (const s of [1, -1]) { const w = sheet((u, v) => { const a = u * 2 * PI, k = 1 - 0.72 * v; return V(s * (0.012 + 0.052 * v), 0.79 + 0.022 * v * v + sin(a) * 0.0145 * k, cos(a) * 0.006 * k); }, 10, 8, 0.0002); g.add(new THREE.Mesh(w, m.iron)); }
  // the head: straight-sided, from square shoulders to the point, with a ridge down the middle
  const leaf = sheet((u, v) => { const wide = 0.0385 * (v < 0.16 ? mix(0.36, 1, ease(0, 0.16, v)) : pow(1 - (v - 0.16) / 0.84, 0.86)) + 0.0004, a = u * 2 * PI, c = cos(a), s = sin(a); return V(c * wide * pow(abs(c), 0.2), 0.86 + 0.265 * v, sign(s) * 0.0105 * pow(1 - v, 0.4) * pow(max(0, 1 - abs(c * pow(abs(c), 0.2))), 1.1)); }, 40, 30, 0.0002);
  blade.name = "blade"; blade.add(new THREE.Mesh(leaf, m.bright)); g.add(blade);
  return g;
}

/* his shield, its face toward +z: a round of planks, bulging a little, with an iron rim and an iron boss */
const ROUND = 0.285;
function shield(m) {
  const g = new THREE.Group(), out = (r) => 0.048 * (1 - pow(r / ROUND, 2));
  const face = sheet((u, v) => { const a = u * 2 * PI, r = ROUND * v; return V(sin(a) * r, cos(a) * r, out(r)); }, 72, 14, 0.014), P = face.attributes.position, U = face.attributes.uv;
  for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 + P.getX(i) / ROUND / 2, 0.5 + P.getY(i) / ROUND / 2);
  g.add(new THREE.Mesh(face, m.board));
  const rim = (off, r, mat) => tube(Array.from({ length: 60 }, (_, i) => { const a = i / 60 * 2 * PI; return V(sin(a) * (ROUND + off), cos(a) * (ROUND + off), -0.004); }), r, mat, { closed: true, n: 140, sides: 8 });
  g.add(rim(-0.002, 0.0145, m.edge));
  for (let i = 0; i < 4; i++) {      // clamps over the rim
    const a = (i + 0.5) * PI / 2, c = sheet((u, v) => { const r = ROUND + 0.012 - 0.05 * v, b = a + (u - 0.5) * 0.12 * (1 - 0.35 * v); return V(sin(b) * r, cos(b) * r, out(min(r, ROUND)) + 0.0065 + 0.004 * (1 - v)); }, 6, 6, -0.006);
    g.add(new THREE.Mesh(c, m.iron));
  }
  const boss = lathe([[0.083, 0.0], [0.083, 0.005], [0.06, 0.008], [0.055, 0.014], [0.05, 0.03], [0.038, 0.046], [0.02, 0.055], [0.0005, 0.058]], m.iron, 36); boss.rotation.x = PI / 2; boss.position.z = out(0.07); g.add(boss);
  g.add(tube(Array.from({ length: 30 }, (_, i) => { const a = i / 30 * 2 * PI; return V(sin(a) * 0.083, cos(a) * 0.083, out(0.083) + 0.004); }), 0.0048, m.edge, { closed: true, n: 70 }));
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) * PI / 3, o = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 10, 7), m.edge); o.position.set(sin(a) * 0.0705, cos(a) * 0.0705, out(0.07) + 0.0075); g.add(o); }
  return g;
}
/* the paint on it: planks under crimson, bare wood where that has worn off, and one briar round the edge */
const board = () => texture(canvas(1024, 1024, (x, w) => {
  const c = w / 2, R = w / 2, css = (k) => `#${new THREE.Color(k).getHexString()}`, rnd = seeded(14);
  x.fillStyle = css(WOOD); x.fillRect(0, 0, w, w);
  x.fillStyle = CRIMSON; x.fillRect(0, 0, w, w);
  // worn down to the wood along the edge and round the boss, in a few large patches
  x.fillStyle = css(WOOD);
  for (const [a, far, long, deep] of [[0.7, 1, 0.34, 0.12], [2.5, 1, 0.24, 0.09], [3.9, 1, 0.42, 0.14], [5.3, 1, 0.2, 0.07]]) {
    x.beginPath();
    for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1, b = a + t * long, r = R * far * (1 - deep * sqrt(max(0, 1 - t * t)) * (0.75 + 0.5 * rnd())); x.lineTo(c + sin(b) * r, c - cos(b) * r); }
    for (let i = 14; i >= 0; i--) { const b = a + (i / 14 * 2 - 1) * long; x.lineTo(c + sin(b) * R * 1.05, c - cos(b) * R * 1.05); }
    x.fill();
  }
  x.fillStyle = "#1d0d0e"; for (let i = 1; i < 6; i++) x.fillRect(i * w / 6 - 3, 0, 6, w);
  // the briar goes round in three lengths, each growing out over the thin end of the last. It is drawn straight and laid
  // along the edge a slice at a time, with most of its own sway taken out again, or the round would look like a square
  const at = R * 0.83, long = 2 * PI * at, high = 180, wide = 92, thin = 0.6, strip = canvas(Math.ceil(long), high, (y) => { y.fillStyle = y.strokeStyle = "#15080b"; y.scale(thin, 1); for (const i of [0, 1, 2]) briar(y, i * long / 3 / thin, high / 2, 0, (long / 3 - 2) / thin, wide); });
  for (let i = 0; i < 900; i++) {
    const a = i / 900 * 2 * PI, sway = sin((i / 900 * long % (long / 3)) / thin / wide * 1.15) * wide * 0.36;
    x.save(); x.translate(c, c); x.rotate(a); x.drawImage(strip, i / 900 * long, 0, long / 900 + 1, high, 0, -at - high / 2 - sway, long / 900 + 1.6, high); x.restore();
  }
}));

/* -------------------------------------------------------------- dressing */

export const soldier = {
  skin: BARE, skinShade: SHADE,
  dye: { cloth: LEATHER, leather: LEATHER, metal: IRON },
  build: [1.02, 1.03, 1.02], head: 1.06,
  thick: { upperarm: 1.02, lowerarm: 1.05, hand: 1.08, thigh: 1.05, calf: 1.08, foot: 1.04, ball: 1.04, neck: 1.15 },
  pole: true,      // see clears() in feet.js
  // his shield before his belly, the spear drawn back at his hip and its point at the other's throat
  stance: { from: "Idle_Shield_Loop", turn: 0.4, arm: {
    upperarm_r: [0.2149, 0.7492, -0.3063, -0.5465], lowerarm_r: [0.9055, 0.07, 0.1648, 0.3846], hand_r: [-0.513, 0.1313, 0.1276, 0.8386],
    upperarm_l: [-0.0446, 0.5222, -0.6247, 0.5788], lowerarm_l: [0.5895, -0.1105, -0.0818, 0.796], hand_l: [0, -0.1375, 0, 0.9905],
  } },
  // over his head before a critical blow
  brace: { arm: {
    upperarm_r: [-0.0573, -0.1918, -0.2013, -0.9589], lowerarm_r: [0.5205, 0.4102, 0.3141, 0.6797], hand_r: [-0.8107, 0.1335, 0.4995, 0.2743],
    upperarm_l: [-0.0151, 0.3866, -0.583, 0.7145], lowerarm_l: [0.5895, -0.1105, -0.0818, 0.796], hand_l: [0, -0.1375, 0, 0.9905],
  }, lean: 0.1, twist: -0.2 },
  // on the move he has it upright beside him, and he keeps hold of it level while he takes a blow on the shield
  carry: {
    Walk_Loop: {
      upperarm_r: [0.2152, 0.4248, -0.5688, -0.6706], lowerarm_r: [0.4915, 0.0683, 0.0387, 0.8674], hand_r: [0.2917, 0.192, 0.3922, 0.851],
      upperarm_l: [-0.1127, 0.681, -0.5621, 0.4555], lowerarm_l: [0.7819, -0.0493, -0.0623, 0.6183], hand_l: [0, -0.0795, 0, 0.9968],
    },
    Shield_OneShot: { upperarm_r: [-0.0348, 0.7873, -0.3951, -0.472], lowerarm_r: [0.9056, 0.07, 0.1648, 0.3846], hand_r: [-0.513, 0.1314, 0.1276, 0.8386] },
  },
  chin: -0.12,
  dress(f, { ink, legs, parts, bones }) {
    const { at, wear, hem } = tailor(f, bones), cloth = (color, o = {}) => ink({ kind: "cloth", color, ...o }), iron = (color, o = {}) => ink({ kind: "metal", matter: "iron", lit: true, color, gloss: 1, ...o });
    const m = { iron: iron(IRON, { sheen: 0.42 }), edge: iron(EDGE), hat: iron(HAT, { sheen: 0.32 }), brim: iron(BRIM, { sheen: 0.5 }), leather: cloth(LEATHER, { matter: "leather" }), strap: cloth(STRAP, { matter: "leather" }), wrap: cloth(0xffffff, { map: linen({ field: "#43382f", dark: "#2b221d", seed: 6 }) }), boot: cloth(BOOT, { matter: "leather" }), sole: cloth(0x1f1715, { matter: "leather" }), crimson: cloth(CRIMSON) };
    for (const [n, o] of Object.entries(parts)) if (!/_Legs$|_Arms_[12]$/.test(n)) o.visible = false;

    // gloves, from the wrist down, and the trousers above his boots, drawn in under the tunic
    const wrist = abs(at("hand_l").x) - 0.02;
    for (const [n, o] of Object.entries(parts)) if (/_Arms_[12]$/.test(n)) { if (n.endsWith("1")) cut(o, (p) => abs(p.x) > wrist); o.visible = true; o.material = m.strap; }
    // of his thighs only what shows where the skirt is open in front. The rest would come through it when he stands with his legs apart
    const hip = at("thigh_l"), knee = at("calf_l"); cut(legs, (p) => p.y > 0.47 && p.y < 0.93 && (p.y < 0.7 || (abs(p.x) < hip.x && p.z > hip.z - 0.03)));
    const seat = legs.geometry.attributes.position;
    for (let i = 0; i < seat.count; i++) { const y = seat.getY(i), k = 0.5 * ease(0.48, 0.68, y) + 0.16 * ease(0.68, 0.88, y), t = ease(knee.y, hip.y, y); seat.setX(i, mix(seat.getX(i), sign(seat.getX(i)) * mix(knee.x, hip.x, t), k)); seat.setZ(i, mix(seat.getZ(i), mix(knee.z, hip.z, t), k)); }
    legs.material = cloth(TROUSERS, { normalMap: legs.material.normalMap, normalScale: 1.1 });

    /* head, hair and hat */
    const head = at("Head"), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const fit = fitted(moods.calm, head, SKULL), { head: skull } = carve({ at: head, skin: SKIN, ink: "#170e0d", moods, make: (map, crease) => pale({ map: stubble(map), crease }) });
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: head, make: (map) => pale({ map }), skin: "#b08059", nape: 0.014, of: skull, thick: f.thick.neck }));
    f.bolt("Head", skull);
    const black = ink({ kind: "hair", loose: true, color: 0x211d22, shade: 0x352f48 });
    const grows = growth({ fit, line: LINE });
    f.bolt("Head", grows.shell(black));
    f.bolt("Head", crop({ bone: bones.Head, neck: bones.neck_01, material: black, locks: cropped(grows) }));
    m.hat.userData.chibi = m.brim.userData.chibi = pushedBack;
    const kettle = hat(m);
    f.bolt("Head", kettle, ...head.toArray());
    // its strap, from under the brim before the ears round under his chin
    const under = (u, v) => {
      const a = mix(-1, 1, u) * 2.2 + PI, dz = 0.1 + 0.3 * bump(a - PI, 0.8) + (v - 0.5) * 0.19, d = V(sin(a), cos(a), dz).normalize(), p = cast(d.x, d.y, d.z, moods.calm), k = 3.4 + 2.5 * bump(a - PI, 0.7);
      const l = hypot(p[0] - MIDDLE[0], p[1] - MIDDLE[1], p[2] - MIDDLE[2]) + k;
      return V(MIDDLE[0] + d.x * l, MIDDLE[1] + d.y * l, MIDDLE[2] + d.z * l).multiplyScalar(0.001).add(head);
    };
    f.bolt("Head", new THREE.Mesh(sheet(under, 60, 3, 0.002), cloth(0x453024, { matter: "leather" })));

    /* the mail: its collar, and its sleeves down to the gloves */
    const collar = (u, v) => { const th = (u - 0.5) * 2 * PI, r = mix(0.076, 0.142, pow(v, 1.4)) + 0.003 * sin(v * PI * 3); return V(sin(th) * r * mix(1, 1.05, v), mix(1.578 - (cos(th) > 0 ? 0.026 : 0.04) * cos(th), 1.492 - 0.014 * cos(th), pow(v, 0.85)), -0.03 - 0.004 * v + cos(th) * (r * mix(0.95, 0.78, v) + (cos(th) > 0 ? 0.012 * bump(v - 0.5, 0.3) : 0))); };
    wear(collar, (u, v) => { const k = ease(0.05, 0.6, v); return [["neck_01", 1 - k], ["spine_03", k]]; }, cloth(MAILED, { matter: "mail", map: rings(30, 6) }), { nu: 60, nv: 14, thick: 0.004, round: true });
    const chain = cloth(MAILED, { matter: "mail", map: rings(13, 21) });
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", J = at(`upperarm_${S}`), W = at(`hand_${S}`), x0 = J.x - s * 0.05, elbow = 0.251;
      const along = (from, to, r) => (u, v) => { const th = s * u * 2 * PI, x = mix(from, to, v), t = (x - J.x) * s, R = r(t, th, v); return V(x, J.y + cos(th) * R - 0.004 * bump(t - elbow - 0.12, 0.1), mix(J.z, W.z, ease(0, 0.49, t)) - 0.004 * bump(t - elbow, 0.1) + sin(th) * R); };
      const by = (from, to) => (u, v) => { const t = (mix(from, to, v) - J.x) * s, a = ease(elbow - 0.036, elbow + 0.034, t), c = 1 - ease(-0.05, 0.045, t); return [[`clavicle_${S}`, c * 0.7], [`upperarm_${S}`, (1 - c * 0.7) * (1 - a)], [`lowerarm_${S}`, a]]; };
      const a0 = J.x + s * 0.12, a1 = W.x - s * 0.02;
      wear(along(a0, a1, (t, th) => mix(0.054, 0.043, ease(0.28, 0.48, t)) + 0.006 * bump(t - elbow - 0.03, 0.07) + 0.0025 * sin(t * 130 + 1.5 * cos(th))), by(a0, a1), chain, { nu: 30, nv: 50, thick: 0, round: true });
      // the quilted sleeve over it, to just above the elbow, and wide there
      const b1 = J.x + s * 0.215, sleeve = along(x0, b1, (t) => mix(0.066, 0.0675, ease(0, 0.2, t)) + 0.004 * ease(0.16, 0.215, t));
      wear(sleeve, by(x0, b1), cloth(0xffffff, quilted(7, 4, { w: 512, h: 320 })), { nu: 34, nv: 26, thick: 0.004, round: true });
      hem(sleeve, by(x0, b1), 1, 0.0056, m.leather, { n: 30, round: true });
      // the cuff of his glove, flared
      const c0 = W.x - s * 0.088, c1 = W.x + s * 0.012, cuff = along(c0, c1, (t, th, v) => mix(0.061, 0.0405, pow(v, 0.8)));
      wear(cuff, () => [[`lowerarm_${S}`, 1]], m.leather, { nu: 30, nv: 8, thick: 0.004, round: true });
      hem(cuff, () => [[`lowerarm_${S}`, 1]], 0, 0.004, m.strap, { n: 26, round: true });
      wear(along(W.x - s * 0.03, W.x - s * 0.012, () => 0.048), () => [[`lowerarm_${S}`, 1]], m.strap, { nu: 28, nv: 2, thick: 0.004, round: true });

      /* a small round plate on each shoulder. In the bind pose it lies on top of the arm, for that is the side that faces out when the arm hangs */
      const disc = (u, v) => { const a = u * 2 * PI, r = 0.076 * v, x = J.x + s * 0.048 + sin(a) * r * s, z = J.z + cos(a) * r * 0.96; return V(x, J.y + 0.0955 - 0.036 * pow(r / 0.076, 2) - 0.1 * pow(z - J.z, 2) / 0.076 - 0.006 * ease(0, -0.06, (x - J.x) * s), z); };
      const rides = () => [[`upperarm_${S}`, 0.75], [`clavicle_${S}`, 0.25]];
      wear(disc, rides, m.iron, { nu: 40, nv: 10, thick: 0.005, round: true });
      hem(disc, rides, 1, 0.0056, m.edge, { n: 40, round: true });
      wear((u, v) => disc(u, v * 0.2).add(V(0, 0.008 * (1 - v * v), 0)), rides, m.edge, { nu: 18, nv: 4, thick: 0, round: true });
    }

    /* the tunic: the body of it, that is drawn over with him, and what is cut to him as he is from here on */
    const own = bespoke(f, bones), { B } = own, back = (u) => (u - 0.5) * 2 * PI - PI, plated = (u, y) => -0.01 * ease(1.25, 1, abs((u - floor(u + 0.5)) * 2 * PI)) * ease(1.1, 1.17, y) * ease(1.47, 1.43, y);
    // it lies closer to him under the plate, or it would come out below that when he bends
    const tunic = (u, v) => { const y = mix(1.52, 1.068, v); return trunk(back(u), y, plated(u, y)); }, share = (u, v) => upright(mix(1.52, 1.068, v));
    wear(tunic, share, cloth(0xffffff, quilted(18, 9, { folds: (x, w, h) => gathered(x, w, h, { n: 10, seed: 4, deep: 0.7, arms: [0.25, 0.75] }) })), { nu: 80, nv: 40, thick: 0.003, round: true });
    /* its skirt is sewn in channels from the belt down, is open in front so that he can take a stride, and ends over the knee. It is too thick with padding
       to fly about, so it is no Cloth but goes with his thighs, each side with the one under it. u goes round him by his right side and the back, and the last of it lies over the first */
    const waist = 1.115, hemmed = 0.648, turn = (u) => mix(2 * PI + 0.13, -0.07, u), lap = (u) => 0.0095 * ease(0.9, 0.985, u), girt = [["pelvis", 0.35], ["spine_01", 0.65]];
    const skirt = (u, v) => {
      const th = turn(u), y = mix(waist, hemmed, v), low = ease(1.0, 0.62, y), hip = own.trunk(th, max(y, 0.985), 0.007 + (0.012 + 0.009 * max(0, cos(th))) * ease(waist, 0.99, y) + lap(u)), k = (0.985 - min(y, 0.985)) / 0.337, wave = 0.011 * low * sin(th * 9 + 1.2 * sin(th * 2)) + 0.004 * low * sin(th * 17);
      return V(hip.x + sin(th) * (0.108 * k + wave), y - 0.012 * low * cos(th * 2), hip.z + cos(th) * (0.098 * k + wave));
    };
    const strides = (u, v) => { const k = 0.95 * ease(0, 0.34, v), left = 1 - ease(PI - 0.7, PI + 0.7, turn(u)), high = girt[1][1] * ease(0.13, 0.03, v); return [["pelvis", 1 - k - high], ["spine_01", high], ["thigh_l", k * left], ["thigh_r", k * (1 - left)]]; };
    // a stride pulls it flat behind his legs, which the normals it was made with know nothing of, so it is lit by the way it really lies
    const padded = cloth(0xffffff, { ...channelled(27, { w: 1536, h: 512, band: 0.07, folds: (x, w, h) => hanging(x, w, h, { n: 9, wide: 0.15, seed: 9, deep: 0.8 }) }), lining: LINING });
    padded.flatShading = true;
    own.wear(skirt, strides, padded, { nu: 104, nv: 18, thick: 0 });
    for (const s of [0, 1]) {      // bound with leather down the front and round the foot of it, one half at a time, or where the two lie over each other one would go with the other's leg
      const edge = [...Array.from({ length: 12 }, (_, i) => [s, mix(s ? 0.062 : 0.24, 0.91, i / 11)]), ...Array.from({ length: 27 }, (_, i) => [abs(s - i / 52), 1])];
      own.cord(edge.map(([u, v]) => skirt(u, v)), edge.map(([u, v]) => strides(u, v)), 0.0048, m.leather, { n: 84 });
    }

    /* the plate on his chest, beaten to him: from under his collarbones to his waist, with a ridge down the middle, and cut away for his arms */
    const { breast } = measured(own.A, { low: 1.14, at: 1.345, out: 0.02, keel: 0.0065, n: 2.15 });
    const chest = (u, v) => {
      const th = mix(-1.34, 1.34, u), a = abs(th), top = 1.448 + 0.02 * ease(0.1, 0.55, a) - 0.125 * ease(0.66, 1.3, a), low = 1.171 - 0.025 * max(0, 1 - a / 0.8) + 0.011 * ease(0.6, 1.34, a);
      return breast(th, mix(top, low, v), 0.009 + 0.007 * ease(0.9, 1, v) + 0.005 * ease(0.08, 0, v) + 0.004 * ease(1.2, 1.34, a));
    };
    // it goes with the cloth behind it, or that would come out from under it whenever he bends
    const goes = (u, v) => own.upright(chest(u, v).y), around = [...Array(22).keys()].flatMap((i) => [[i / 22, 0, 0], [1, i / 22, 1], [1 - i / 22, 1, 2], [0, 1 - i / 22, 3]]).sort((a, b) => a[2] - b[2]);
    own.wear(chest, goes, m.iron, { nu: 48, nv: 30, thick: 0.006 });
    own.cord(around.map(([u, v]) => chest(u, v)), around.map(([u, v]) => goes(u, v)), 0.0062, m.edge, { closed: true, n: 150 });

    /* the straps that hold it there: over each shoulder, across behind him and round to the plate again, and one round his waist. Their line is told on the kit, and lies on him where that comes to be */
    const band = (pts, wide, mat, thick = 0.004, n = 40) => {
      const c = new THREE.CatmullRomCurve3(pts, false, "centripetal"), mid = (y) => V(0, y, -0.03);
      return own.wear((u, v) => { const p = c.getPoint(v), d = c.getTangent(v), out = p.clone().sub(mid(min(p.y, 1.4))).setY(max(0, p.y - 1.43) * 1.7).normalize(); return p.addScaledVector(d.cross(out).normalize(), (u - 0.5) * wide); }, (u, v) => own.upright(c.getPoint(v).y), mat, { nu: 4, nv: n, thick });
    };
    for (const s of [1, -1]) {
      const on = (th, y, off) => own.over(trunk(s * th, y, off)), front = [breast(s * 0.62, 1.4, 0.02), breast(s * 0.66, 1.452, 0.021)];
      band([...front, on(0.9, 1.494, 0.016), on(1.6, 1.507, 0.013), on(2.25, 1.48, 0.012), on(2.6, 1.41, 0.011), on(PI, 1.27, 0.0125 + 0.004 * s), own.trunk(s * (PI + 0.7), 1.199, -0.002)], 0.032, m.strap);
      const c = breast(s * 0.63, 1.412, 0.027), clasp = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0044, 6, 4), m.edge); clasp.rotation.set(0, s * 0.62, 0); clasp.rotateZ(PI / 4); clasp.scale.y = 0.82; clasp.userData.cut = true; f.bolt("spine_03", clasp, ...c.toArray());
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.0066, 10, 7), m.edge); stud.userData.cut = true; f.bolt("spine_02", stud, ...breast(s * 1.1, 1.196, 0.0165).toArray());
    }
    band([1.2, 1.5, 2, 2.5, PI, 2 * PI - 2.5, 2 * PI - 2, 2 * PI - 1.5, 2 * PI - 1.2].map((th) => own.trunk(th, 1.2 + 0.012 * cos(th), 0.009)), 0.034, m.strap, 0.004, 60);

    /* the belt, with the end of it hanging */
    const belt = (u, v) => { const th = back(u); return own.trunk(th, mix(1.133, 1.093, v), 0.0115 + 0.007 * ease(0.9, 0.99, cos(th))); }, hung = own.trunk(0, 1.113, 0.0285);
    own.wear(belt, () => girt, m.leather, { nu: 64, nv: 3, thick: 0.005, round: true });
    const cutTo = (bone, o, p) => { o.userData.cut = true; o.userData.share = () => girt; f.bolt(bone, o, ...p.toArray()); }, buckle = new THREE.Mesh(new THREE.TorusGeometry(0.0345, 0.0058, 6, 4), m.edge); buckle.rotation.z = PI / 4;
    cutTo("spine_01", buckle, hung);
    cutTo("spine_01", tube([V(0.022, 0, 0.003), V(0, 0, 0.007), V(-0.024, 0, 0.004)], 0.0036, m.edge, { n: 8 }), hung);
    const lies = (v) => (waist - mix(1.106, 0.925, v)) / (waist - hemmed), tongue = (u, v) => { const at = (2 * PI + 0.13 - 0.36 - 0.03 * v) / (2 * PI + 0.2), p = skirt(at, lies(v) + 0.02 * mid(u) * ease(0.93, 1, v)), th = turn(at), x = (u - 0.5) * 0.032, out = 0.0035 + 0.006 * ease(0, 0.25, v); return p.add(V(sin(th) * out + cos(th) * x, 0, cos(th) * out - sin(th) * x)); };
    own.wear(tongue, (u, v) => strides(0.94, lies(v)), m.leather, { nu: 6, nv: 14, thick: 0.004 });

    /* his boots, that end over the ankle, and strips of cloth wound round his legs from there to the knee */
    boots(own, { mat: m.boot, under: m.sole, top: 0.17, off: 0.006, long: 0.268, wide: 0.0475, heel: 0.012, cuff: m.strap, cuffs: 0.0042 });
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", on = (th, y, off) => own.leg(s, th * s, y, off), shank = () => [[`calf_${S}`, 1]];
      wound(own, on, shank, m.wrap, { from: B.knee - 0.045, to: 0.15, n: 8, off: 0.004, step: 0.005, seed: 3 + s, turn: s });
      const knot = (y) => own.cord(Array.from({ length: 22 }, (_, i) => { const th = i / 22 * 2 * PI; return on(th, y + 0.006 * sin(th * 2), 0.0125); }), Array(22).fill(shank()), 0.0048, m.strap, { closed: true, n: 40 });
      knot(B.knee - 0.066); knot(B.knee - 0.078);
    }

    const gear = { iron: m.iron, edge: m.edge, wood: cloth(WOOD, { matter: "wood" }), cord: m.crimson, bright: iron(0x85868a, { matter: "blade" }), board: cloth(0xffffff, { matter: "paint", map: board() }), hat: m.hat, brim: m.brim };
    f.arm(spear(gear), {});
    f.reach = [[0, 0.7, 0], [0, 1.1, 0]];
    f.strap(shield(gear));
    f.gear = () => ({ spear: spear(gear), shield: shield(gear), hat: hat(gear) });      // by themselves, for his sheet
    bones.Head.position.multiplyScalar(0.93);
  },
};
