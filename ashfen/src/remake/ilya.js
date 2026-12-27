/* Ilya, a mage and shaman who calls fire and is answered. She comes of an old
   forest people: long ears, and pale gold hair to her waist. Her coat is cut
   like a tulip, in petals that lie over a robe as dark as the night, with a cape of
   the same petals on her shoulders. She has no book. Her fire lives in the crook
   of a branch, and she takes it from there. The robe comes from robes.js and her
   long hair from tresses.js. fighter.js has her in its WARDROBE. */

import * as THREE from "three";
import { cut, sheet } from "./armour.js";
import { MIDDLE, MOODS, WOMAN, carve, cast, neck, through } from "./face.js";
import { Hair, SKULL, cap } from "./hair.js";
import { stitched, tailor } from "./nessa.js";
import { crest, gilding, scroll, seeded } from "./ornament.js";
import { Laid, armOf, bump, drape, ease, fingers, mix, skirt, trunkOf, upright } from "./robes.js";
import { Mane } from "./tresses.js";

const { PI, abs, cos, hypot, max, min, pow, sin, sqrt } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const PEACOCK = "#11363b", DEEP = "#0a1e24", NIGHT = "#201d2f", EMBER = 0x93411a, GOLD = 0xb58a38, THREAD = "#cfa552", SHOE = 0x33222a, WOOD = 0x3d2a22, HAIR = 0xa58a55, SKIN = "#e0b797";
/* for her sheet, which takes some of her apart: what goes with her head. The petals' colour is all in their picture */
export const COLLARED = [GOLD, 0xffffff].map((c) => new THREE.Color(c).getHexString()).concat(new THREE.Color(NIGHT).getHexString());

/* ------------------------------------------------------------------ head */

/* fine-boned, and the eyes are large and the colour of embers */
const shape = { ...WOMAN, hues: ["#2b1206", "#8a4510", "#e0a040"] };
const lid = through([[18, 95.8], [26, 101.6], [36, 105.2], [48, 105], [58, 101.8], [65, 98]]), under = through([[18, 95], [28, 90.8], [40, 88.8], [52, 90], [65, 96.6]]);
const moods = {
  calm: {
    ...MOODS.calm, ...shape, lid, under, iris: 13.4, spark: 100.6,
    lash: [[15, 94, 0.4], [25, 101.8, 1.9], [36, 106.2, 3], [48, 106.2, 3.4], [59, 103.2, 3], [66, 100.6, 2], [74, 102.4, 0.2]],
    low: [[34, 88.6, 0.1], [45, 88.4, 0.5], [55, 90.3, 1], [66, 96.2, 0.6]],
    crease: [[25, 108.6, 0.2], [40, 111.4, 0.6], [62, 108, 0.2]],
    brow: [[13, 113.6, 0.2], [15.5, 114.4, 1.1], [28, 118.4, 1.6], [43, 121.4, 1.4], [57, 121, 0.9], [69, 117.6, 0.2]],
  },
  lowered: {
    ...MOODS.lowered, ...shape, lid, under,
    lash: [[17, 95.6, 0.3], [27, 92.4, 1.6], [38, 90.6, 2.4], [51, 91, 2.8], [62, 94.2, 2.2], [73, 96.6, 0.2]],
    crease: [[22, 101, 0.2], [34, 102.4, 0.5], [48, 102.6, 0.6], [64, 100.6, 0.2]],
    brow: [[13, 111.6, 0.2], [15.5, 112.4, 1.1], [28, 116.2, 1.6], [43, 119.2, 1.4], [57, 119, 0.9], [69, 116, 0.2]],
  },
  /* she has the fire in her hand and lets go of it: brows down, eyes wide on the mark */
  fierce: {
    ...MOODS.fierce, ...shape, jaw: 3, iris: 12, spark: 100,
    lid: through([[18, 94.8], [26, 99], [36, 102.6], [48, 104], [58, 102.6], [65, 99]]), under: through([[18, 94], [28, 90.8], [40, 89], [52, 90.4], [65, 97.2]]),
    lash: [[14, 92.8, 0.5], [25, 99.4, 2.1], [36, 103.6, 3.1], [48, 105.2, 3.5], [59, 104, 3], [67, 101.8, 2], [76, 104.6, 0.2]],
    low: [[28, 90.8, 0.2], [41, 88.6, 0.8], [54, 90.3, 1.2], [66, 96.8, 0.7]],
    brow: [[8.5, 104.6, 0.2], [11, 105.6, 1.5], [18, 108, 2.2], [29, 112, 2.1], [43, 117.4, 1.8], [57, 121, 1.1], [70, 122, 0.2]],
    lips: [[[0, 33.4, 97.4], [15, 28, 84], 3.1, 0.7], [[0, 20.4, 95], [14.5, 24, 83], 3.5, 0.7]],
    gape: [through([[0, 30.4], [6, 31], [12, 29.6], [17, 26.8], [22, 25.4]]), through([[0, 23.4], [7, 23], [12, 24], [17, 25.6], [22, 25.3]])],
  },
};

/* an ear as her people have them: it leaves the head where anyone's does and
   runs up and back to a point, open to the front. at: the head bone; s: 1 for the left */
function ear(at, s) {
  const go = V(0.8, 0.4, -0.5).normalize(), out = V(0.4, -0.1, 0.92), long = 104; out.addScaledVector(go, -out.dot(go)).normalize();
  const up = go.clone().cross(out).normalize(); if (up.y < 0) up.negate();
  const g = sheet((u, v) => {
    const k = (s > 0 ? 1 - u : u) * 2 - 1, t = mix(-0.1, 1, v), half = 18.5 * pow(max(0, t + 0.12), 0.32) * pow(max(0, 1 - t), 0.72) + 0.3;
    const p = V(73, 78, -15).addScaledVector(go, long * t).addScaledVector(up, k * half * (k < 0 ? 1.15 : 0.95) + 9 * t * t);
    p.addScaledVector(out, 7.5 * pow(abs(k), 2.2) * (1 - 0.75 * t) - 2 + 2.4 * bump(k + 0.1, 0.22) * bump(t - 0.3, 0.3));      // a dish with a rim, and a ridge down the middle of it
    return V(p.x * s, p.y, p.z).divideScalar(1000).add(at);
  }, 18, 24, 0.0026), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) { const k = uv.getX(i) * 2 - 1, t = uv.getY(i), inside = i < uv.count / 2 ? pow(max(0, 1 - k * k), 1.5) * ease(1, 0.35, t) * 0.26 : 0; uv.setXY(i, 0.05 * inside, 0.02); }
  return g;
}

/* straight, and parted in the middle. Each lock leaves the parting the way it
   is combed, lies close over the skull as far as the ear and falls from there, to
   the shoulder. What goes on to her waist is a Mane, under these. The front ones
   go across the corner of her forehead first. Kaelen's grows the same way, but his
   is thrown about, and this is not */
const N = 18, PART = 0.03;
function locks() {
  const rnd = seeded(31), out = [], any = (p, q) => p + rnd() * (q - p), v = V(0, 0, 0);
  const deep = (p, fat) => v.copy(p).sub(SKULL.c).divide(SKULL.r.clone().addScalar(fat)).length();
  const add = (path, o) => out.push({ path: new THREE.CatmullRomCurve3(path).getSpacedPoints(N), over: false, brow: null, dip: 0, hold: 0.42, cheek: 0, hang: 1, lee: 0.45, ear: false, twist: any(-0.2, 0.2), tint: rnd() * 3, wide: 0.011, ...o });
  /* s: which side. from: how far from the parting it sets out. back: how far from straight up, toward the brow if less than zero */
  const lock = (s, from, back, { fat, end, curl = 0.01, sweep = 0, ...o }) => {
    const th = PART * (1 - ease(-0.4, 0.5, back)) + s * from, root = V(sin(th), cos(th) * cos(back), -cos(th) * sin(back)).multiply(SKULL.r.clone().addScalar(0.009)).add(SKULL.c);
    const path = [root], go = V(s * 1.0, -0.12, -0.25 * ease(-0.9, 0.2, back) + sweep).normalize();
    for (let i = 0; i < 90 && path.at(-1).y > end; i++) {
      const p = path.at(-1), low = ease(1.76, 1.69, p.y), q = p.clone();
      go.y -= mix(0.05, 0.2, low);
      go.x += (s * 0 - go.x) * low * 0.3; go.z += -go.z * low * 0.3;
      q.addScaledVector(go.normalize(), 0.006);
      const k = deep(q, fat); if (k < 1 ? q.y > SKULL.c.y - 0.035 : low < 1) q.sub(SKULL.c).multiplyScalar(k < 1 ? 1 / k : mix(1 / k, 1, low)).add(SKULL.c);
      // down past the cheek it keeps outside of it, and turns in a little at the end
      const wall = 0.0745 + fat * 0.9 - curl * ease(1.67, end, q.y);
      if (low > 0 && q.z > -0.07) q.x = mix(q.x, s * max(abs(q.x), wall), low);
      if (low > 0 && q.z <= -0.07) { const r = hypot(q.x, q.z + 0.03), most = 0.081 + fat - curl * ease(1.67, end, q.y); if (r > most) { q.x *= most / r; q.z = -0.03 + (q.z + 0.03) * most / r; } }
      if (q.z > 0.036) q.z = mix(q.z, 0.036, low * 0.25);      // clear of his eye, seen from the side
      path.push(q);
    }
    for (let pass = 0; pass < 8; pass++) for (let i = 1; i < path.length - 1; i++) path[i].multiplyScalar(2).add(path[i - 1]).add(path[i + 1]).multiplyScalar(0.25);
    add(path, o);
  };
  for (const s of [1, -1]) {
    // rows from the ear up to the parting, each over the last
    for (const [row, from, n] of [[0, 1.0, 20], [1, 0.72, 22], [2, 0.42, 22], [3, 0.12, 22]]) for (let i = 0; i < n; i++) {
      const t = (i + any(0, 0.7)) / n, back = mix([-0.35, -0.62, -0.85, -0.95][row], 1.75, t), front = ease(-0.3, -0.85, back);
      lock(s, from + any(-0.08, 0.08), back, { fat: 0.0115 + row * 0.0022 + any(0, 0.002), end: mix(1.592, 1.578, ease(0, 1, t)) + any(-0.022, 0.026) + front * 0.012, curl: any(-0.004, 0.012), wide: any(0.008, 0.0135), sweep: front * -0.12 });
    }
    // the front, from the hairline over the corner of his brow and down beside the eye
    for (let i = 0; i < 13; i++) {
      const u = i / 12;
      lock(s, mix(0.02, 0.62, u) + any(-0.02, 0.02), mix(-1.02, -0.86, u) + any(-0.03, 0.03), { fat: mix(0.018, 0.014, u) + any(0, 0.003), end: any(1.575, 1.64), curl: any(0.0, 0.012), wide: any(0.006, 0.0105), sweep: any(0.02, 0.1), hold: 0.36, lee: 0.3, cheek: s, hang: 3 });
    }
    // fine ones that break up the edge of it
    for (let i = 0; i < 22; i++) { const back = any(-0.9, 1.6); lock(s, any(0.2, 1.0), back, { fat: any(0.016, 0.02), end: any(1.56, 1.63), curl: any(-0.016, 0.006), wide: any(0.002, 0.0045), lee: 0.6 }); }
    // and what grows before the ear, on the skin itself
    for (let i = 0; i < 16; i++) { const z = mix(-0.012, 0.03, (i + any(0, 1)) / 16), x = s * 0.083, end = any(1.6, 1.64); add([V(x * 0.97, 1.755, z), V(x * 1.02, 1.715, z + 0.002), V(x, mix(1.715, end, 0.5), z), V(x * 0.95, end, z - 0.003)], { hold: 0.4, wide: any(0.005, 0.008), cheek: s, hang: 3, lee: 0.25 }); }
  }
  // the nape
  for (let i = 0; i < 26; i++) { const x = mix(-0.062, 0.062, (i + any(0, 0.8)) / 26), z = -0.03 - sqrt(max(0, 0.081 * 0.081 - x * x)); add([V(x, 1.72, z - 0.004), V(x * 1.02, 1.67, z + 0.004), V(x, 1.62, z + 0.012), V(x * 0.95, any(1.572, 1.59), z + 0.02)], { hold: 0.3, wide: any(0.01, 0.015), lee: 0.2 }); }
  return out;
}

/* ------------------------------------------------------------------ gear */

const tube = (pts, r, mat, { closed = false, n = 60, sides = 7 } = {}) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, sides, closed), mat);
/* a leaf along +y, its face to +z, from its stalk at the origin */
const leaf = (long, wide, mat, { bend = 0.12, cup = 0.25 } = {}) => new THREE.Mesh(sheet((u, v) => { const s = u * 2 - 1, half = wide * pow(sin(PI * min(0.999, pow(v, 0.75) * 0.96 + 0.03)), 0.9) + 0.0004; return V(s * half, v * long, long * bend * v * v + half * cup * s * s + 0.0008 * bump(s, 0.2)); }, 8, 16, 0.0014), mat);
/* a feather, hanging down from the origin */
function feather(long, mat, mat2) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(sheet((u, v) => { const s = u * 2 - 1, half = long * 0.12 * pow(sin(PI * min(0.999, pow(v, 0.62) * 0.92 + 0.06)), 0.55) * (1 - 0.06 * sin(v * 60) * abs(s)); return V(s * half, -long * (0.14 + 0.86 * v) + abs(s) * half * 0.5, 0.01 * v * v + 0.12 * half * s * s); }, 8, 40, 0.001), mat));
  g.add(tube([V(0, 0, 0), V(0, -long * 0.5, 0.0035), V(0, -long * 0.97, 0.0105)], 0.0011, mat2, { n: 12, sides: 5 }));
  return g;
}

/* the circlet: a gold band low on her forehead with a drop of amber on it, and
   on each side a spray of leaves that sweeps back over the ear */
function circlet(at, m) {
  const g = new THREE.Group();
  const on = (th, off) => { const c = cos(th), e = c > 0 ? mix(0.55, 0.8 - 0.05 * bump(th, 0.16), c) : mix(0.55, 0.42, -c), d = [sin(th) * cos(e), sin(e), cos(th) * cos(e)], p = cast(...d, moods.calm), l = hypot(...p.map((k, i) => k - MIDDLE[i])) + off + 17.5 * ease(0.42, 0.95, abs(th)); return V(...d.map((k, i) => (MIDDLE[i] + k * l) / 1000)).add(at); };
  const band = (u, v) => { const th = (u - 0.5) * 2 * PI + PI, p = on(th, 3.4 + 1.2 * sin(v * PI)); p.y += mix(-0.0052, 0.0052, v) * (1 + 0.35 * bump(((th + PI) % (2 * PI)) - PI, 0.35)); return p; };
  g.add(new THREE.Mesh(sheet(band, 110, 5, 0.0025), m.gold));
  for (const s of [1, -1]) {
    for (const [i, [th, long, tilt]] of [[0.5, 0.04, 1.42], [0.7, 0.054, 1.36], [0.94, 0.064, 1.3], [1.2, 0.07, 1.25]].entries()) {
      const l = leaf(long, 0.0105 + i * 0.0012, m.gold), p = on(s * th, 6 + i * 0.8), back = on(s * (th + 0.2), 4).sub(p).normalize(), out = p.clone().sub(at).setY(0).normalize();
      const y = back.clone().multiplyScalar(sin(tilt)).add(V(0, cos(tilt), 0)).addScaledVector(out, 0.05).normalize(), x = y.clone().cross(out).normalize();
      l.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); l.position.copy(p); g.add(l);
    }
  }
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 14, 12), m.amber), p = on(0, 2.6); drop.scale.set(0.8, 1.35, 0.6); drop.position.copy(p).add(V(0, -0.0065, 0.001)); g.add(drop);
  const tip = leaf(0.02, 0.0062, m.gold, { bend: 0 }); tip.position.copy(p).add(V(0, 0.001, 0.0004)); tip.rotation.x = -0.35; g.add(tip);
  return g;
}

/* her branch: a dark, twisted bough as long as her arm. Its end has grown round
   in a crook, and in the crook hangs a coal that has never gone out. y 0 is where she holds it */
export const COAL = { y: 0.545, z: 0.012 };
function branch(m) {
  const g = new THREE.Group(), blade = new THREE.Group();
  blade.name = "blade"; g.add(blade);
  const bough = [[0.012, -0.4, 0], [-0.008, -0.27, 0.01], [0.007, -0.13, -0.006], [0, 0, 0], [-0.004, 0.12, 0.008], [0.009, 0.25, -0.01], [0, 0.35, -0.028], [-0.004, 0.43, -0.064], [0, 0.52, -0.086], [0.003, 0.61, -0.066], [0, 0.655, -0.004], [-0.003, 0.638, 0.056], [0, 0.578, 0.078], [0.002, 0.53, 0.06]].map((p) => V(...p));
  const limb = (pts, r0, r1, twist = 3) => { const line = new THREE.CatmullRomCurve3(pts), N = pts.length * 9; const fr = line.computeFrenetFrames(N); return new THREE.Mesh(sheet((u, v) => { const i = min(N, Math.round(v * N)), th = u * 2 * PI, r = mix(r0, r1, pow(v, 1.3)) * (1 + 0.16 * sin(th * twist + v * 17) + 0.1 * sin(v * 41)); return line.getPointAt(v).addScaledVector(fr.normals[i], cos(th) * r).addScaledVector(fr.binormals[i], sin(th) * r); }, 14, N, 0.0002), m.wood); };
  blade.add(limb(bough, 0.0165, 0.0062));
  // two shoots that go up beside it and join it, and one that did not
  blade.add(limb([[0.004, 0.2, 0.004], [0.022, 0.3, -0.006], [0.014, 0.4, -0.036], [-0.012, 0.5, -0.082], [0.006, 0.6, -0.078], [0.004, 0.668, -0.03]].map((p) => V(...p)), 0.0075, 0.003, 2));
  blade.add(limb([[-0.002, 0.33, -0.022], [-0.006, 0.4, 0.01], [0, 0.455, 0.036], [0.003, 0.49, 0.03]].map((p) => V(...p)), 0.007, 0.0025, 2));
  // gold leaves where it still grows, a cord where she holds it, and what hangs from it
  for (const [y, z, x, r, l] of [[0.665, -0.02, 0, -0.5, 0.05], [0.64, -0.058, 0.004, -1.15, 0.042], [0.49, 0.03, 0.003, 0.7, 0.036]]) { const a = leaf(l, l * 0.2, m.gold); a.position.set(x, y, z); a.rotation.set(r, 0, 0); a.rotateY(PI / 2); blade.add(a); }
  for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0175, 0.0034, 6, 16), m.cord); r.position.set(-0.001, -0.052 + i * 0.013, 0); r.rotation.x = PI / 2 + 0.16; blade.add(r); }
  for (const [i, [y, x, long]] of [[0.355, 0.016, 0.15], [0.335, -0.014, 0.12]].entries()) {
    const hung = new THREE.Group(), f = feather(long, i ? m.feather : m.feather2, m.wood); f.position.y = -0.052;
    hung.add(tube([V(0, 0.01, 0), V(0, -0.02, 0.002), V(0, -0.055, 0)], 0.0016, m.cord, { n: 8, sides: 5 })); for (const k of [0.026, 0.043]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 12, 9), k < 0.03 ? m.gold : m.amber); b.position.y = -k; hung.add(b); }
    hung.add(f); hung.position.set(x, y, -0.03); hung.rotation.set(0.1, 0.7 * (i ? -1 : 1), i ? -0.12 : 0.12); blade.add(hung);
  }
  const wind = tube(Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = t * 15; return V(cos(a) * 0.0185, mix(0.31, 0.352, t), sin(a) * 0.0185 - mix(0.018, 0.029, t)); }), 0.003, m.cord, { n: 90, sides: 6 }); blade.add(wind);
  // the coal, and the flame on it
  const coal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.0235, 1), m.coal); coal.geometry.setIndex(Array.from({ length: coal.geometry.attributes.position.count }, (_, i) => i)); coal.position.set(0, COAL.y, COAL.z); blade.add(coal);
  const flame = new THREE.Mesh(sheet((u, v) => { const th = u * 2 * PI, r = 0.021 * pow(sin(PI * min(0.999, pow(v, 0.6) * 0.9 + 0.08)), 0.9) + 0.0002; return V(sin(th) * r * 0.8 + 0.004 * sin(v * 5) * v, -0.008 + v * 0.078, cos(th) * r - 0.012 * v * v); }, 12, 18, 0.0002), m.flame); flame.position.copy(coal.position); blade.add(flame);
  return g;
}

/* -------------------------------------------------------------- dressing */

const BODY = {
  wide: through([[0.88, 0.194], [0.96, 0.172], [1.04, 0.121], [1.12, 0.1], [1.2, 0.112], [1.3, 0.136], [1.38, 0.141], [1.46, 0.132], [1.53, 0.09], [1.57, 0.066]]),
  front: through([[0.88, 0.16], [0.96, 0.14], [1.04, 0.118], [1.12, 0.113], [1.2, 0.123], [1.3, 0.135], [1.38, 0.127], [1.46, 0.104], [1.53, 0.076], [1.57, 0.064]]),
  back: through([[0.88, 0.156], [0.96, 0.142], [1.04, 0.117], [1.12, 0.105], [1.2, 0.114], [1.3, 0.127], [1.4, 0.132], [1.46, 0.126], [1.53, 0.09], [1.57, 0.072]]),
  z: through([[0.88, -0.036], [0.98, -0.03], [1.08, -0.01], [1.2, 0.002], [1.34, -0.006], [1.46, -0.03], [1.57, -0.038]]),
};
const trunk = trunkOf(BODY);
/* how far a row of so many petals reaches at each way round, from 0 where two of them meet to 1 at a tip */
const petal = (th, n, from = 0) => { const k = abs((((th - from) * n / (2 * PI)) % 1 + 1) % 1 * 2 - 1); return pow(1 - k, 0.62); };

/* the petals of her coat. They lie on the robe and go where it goes, and their
   points lift and stir a little, more so when she moves */
class Petals extends Laid {
  constructor({ reach, ...o }) { super({ ...o, u: [0, 1], v: [0, 1], cols: 120, rows: 14 }); this.reach = reach; this.time = 0; this.was = V(0, 0, 0); this.stir = 0; }
  step(dt) {
    const at = this.on.centre; this.time += dt;
    this.stir += (min(1, at.distanceTo(this.was) / max(dt, 1e-3) / 3) - this.stir) * min(1, dt * 5); this.was.copy(at);
    this.write();
  }
  write() {
    const { cols, rows, off, on } = this, P = this.mesh.geometry.attributes.position, N = this.mesh.geometry.attributes.normal, from = on.mesh.geometry.attributes, a = V(0, 0, 0), b = V(0, 0, 0);
    for (let r = 0, i = 0; r <= rows; r++) for (let c = 0; c <= cols; c++, i++) {
      const u = c / cols, t = r / rows, [far, k] = this.reach((u - 0.5) * 2 * PI), v = far * t;
      this.read(from.position.array, u, v, a); this.read(from.normal.array, u, v, b).normalize();
      const lift = pow(t, 2.4) * k * (0.022 + 0.05 * this.stir + (0.007 + 0.014 * this.stir) * sin(this.time * (2 + 3 * this.stir) + u * 21));
      a.addScaledVector(b, off * (0.5 + 0.5 * min(1, t * 6)) + lift);
      P.setXYZ(i, a.x, a.y, a.z); N.setXYZ(i, b.x, b.y + 0.25 * t * k, b.z);
    }
    P.needsUpdate = N.needsUpdate = true;
  }
}

export const ilya = {
  skin: 0xd9ae90, skinShade: 0x7a4a50,
  dye: { cloth: 0x11363b, leather: SHOE, metal: 0x8a8a80 },
  build: [0.84, 1.07, 0.88], head: 0.81,
  thick: { hand: 0.8, neck: 0.8, upperarm: 0.92, lowerarm: 0.92 },
  // the branch in her left hand, and the right one open at her side
  stance: { from: "Idle_Loop", turn: -0.5, arm: {} },
  brace: { arm: {} },
  chin: -0.04,
  dress(f, { ink, legs, parts, bones }) {
    for (const s of ["l", "r"]) bones[`upperarm_${s}`].position.multiplyScalar(0.74);
    f.rig.updateMatrixWorld(true);
    f.grip = fingers(bones, "r", [0.25, 0.38, 0.28], [0, 0.15, 0.15]);
    const { at, wear, cord, hem } = tailor(f, bones), cloth = (o) => ink({ kind: "cloth", ...o });
    const m = {
      coat: cloth({ color: PEACOCK }), night: cloth({ color: NIGHT }), shoe: cloth({ color: SHOE }), dark: cloth({ color: 0x1d141c }), ember: cloth({ color: 0x6e2c14 }), thread: cloth({ color: THREAD }),
      gold: ink({ kind: "metal", lit: true, color: GOLD }), amber: ink({ kind: "metal", lit: true, color: 0xc8691c, emissive: 0x4a1c04 }), cord: cloth({ color: 0x8a3a1c }),
    };
    const bare = ink({ kind: "skin", color: 0xd3a789, shade: 0x7a4a50 }), wrist = abs(at("hand_l").x) - 0.02;
    for (const [n, o] of Object.entries(parts)) { o.visible = /_Arms_[12]$|_Boots$|_Legs$/.test(n); if (/_Arms/.test(n)) { if (/_Arms_1$/.test(n)) cut(o, (p) => abs(p.x) > wrist); o.material = bare; } else if (/_Boots$/.test(n)) { o.material = m.shoe; cut(o, (p) => p.y < 0.3); } }
    // the robe hangs close to her shins, so what is in it is made thinner
    cut(legs, (p) => p.y < 0.26); legs.material = m.dark;
    for (const [, o] of Object.entries(parts).filter(([n]) => /_(Boots|Legs)$/.test(n))) {
      const P = o.geometry.attributes.position, knee = at("calf_l"), ankle = at("foot_l");
      for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = 0.42 * ease(0.13, 0.3, y), t = ease(ankle.y, knee.y, y); P.setX(i, mix(P.getX(i), Math.sign(P.getX(i)) * mix(ankle.x, knee.x, t), k)); P.setZ(i, mix(P.getZ(i), mix(ankle.z, knee.z, t), k)); }
    }

    /* head, ears, hair */
    const head = at("Head"), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const { head: skull, face } = carve({ at: head, skin: SKIN, ink: "#5a3a1c", moods, make: (map, crease) => pale({ map, crease }) });
    for (const [i, o] of skull.children.filter((c) => c.userData.light).entries()) { o.geometry = ear(head, i ? -1 : 1); }
    f.bolt("Head", skull);
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: head, make: (map) => pale({ map }), skin: "#d9ae8e" }));
    const gold = ink({ kind: "hair", loose: true, color: HAIR, shade: 0x5a4650 }), size = () => f.head / ilya.head;
    f.bolt("Head", cap(gold));
    f.cloths.push(f.hair = new Hair({ bone: bones.Head, neck: bones.neck_01, collar: { y: 1.48, z: -0.02, h: 0.1 }, face, material: gold, locks: locks() }));
    const spine = (gaps) => ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head"].map((n, i) => [bones[n], gaps[i]]);
    {
      const cols = 13, rows = 18, rest = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
        const a = PI + (c / (cols - 1) * 2 - 1) * 1.62, t = r / (rows - 1), k = 1 + 0.35 * ease(0.05, 0.5, t) + 0.12 * t;
        return V(sin(a) * 0.088 * k, mix(1.715, 1.0, t), -0.026 + cos(a) * 0.106 * k - 0.05 * ease(0, 0.35, t));
      }));
      const mane = new Mane({ heart: bones.Head, size, rest, bones: Array(cols).fill(bones.Head), skull: [[bones.neck_01, bones.Head, 0.092, 1.15]], back: spine([0.225, 0.2, 0.2, 0.218, 0.135, 0.104]), quick: true, wind: 0.9, material: gold, locks: 120, under: 14, seed: 4 });
      mane.clear = mane.flare = 0.12;
      f.cloths.push(mane);
    }
    // and what falls before her shoulders, on either side, with a plait in it
    for (const s of [1, -1]) {
      const cols = 5, rows = 14, rest = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
        const w = c / (cols - 1), t = r / (rows - 1), z = mix(0.046, 0.0, s > 0 ? w : 1 - w);
        return V(s * (mix(0.082, 0.09, s > 0 ? w : 1 - w) + 0.012 * ease(0, 0.5, t)), mix(1.7, 1.17, t), z + 0.075 * ease(0.1, 0.5, t));
      }));
      const lock = new Mane({ heart: bones.Head, size, rest, bones: Array(cols).fill(bones.Head), skull: [[bones.neck_01, bones.Head, 0.088, 1.1]], capsules: [[bones.spine_02, bones.neck_01, 0.152], [bones[`clavicle_${s > 0 ? "l" : "r"}`], bones[`upperarm_${s > 0 ? "l" : "r"}`], 0.062]], wind: 0.25, material: gold, locks: 22, under: 5, wide: [0.006, 0.011], ends: [0.7, 1], deep: 0.012, plait: [0.5, 0.0095], seed: 6 + s });
      for (const v of [0.5, 0.535, 0.97]) lock.thread(new THREE.Mesh(new THREE.SphereGeometry(0.0125, 14, 10), v === 0.535 ? m.amber : m.gold), v);
      f.cloths.push(lock);
    }
    const jewels = { gold: m.gold, amber: m.amber };
    f.bolt("Head", circlet(head, jewels));

    /* the collar: it stands to her jaw and is open a finger in front */
    const collar = (u, v) => { const gap = mix(0.1, 0.34, v), th = gap + u * (2 * PI - gap * 2), c = cos(th), r = mix(0.082, 0.077, v) + 0.006 * v * max(0, -c); return V(sin(th) * r, mix(1.505, 1.578 - 0.01 * c, v), -0.03 - 0.006 * v + c * r); }, neckline = (u, v) => [["neck_01", 0.3 + 0.5 * v], ["spine_03", 0.7 - 0.5 * v]];
    wear((u, v) => collar(u, 1 - v), (u, v) => neckline(u, 1 - v), m.night, { nu: 48, nv: 8, thick: 0.004 });
    const lip = [...Array.from({ length: 6 }, (_, i) => [0, i / 6]), ...Array.from({ length: 31 }, (_, i) => [i / 30, 1]), ...Array.from({ length: 6 }, (_, i) => [1, 1 - (i + 1) / 6])];
    cord(lip.map(([u, v]) => collar(u, v)), lip.map(([u, v]) => neckline(u, v)), 0.0032, m.gold, { n: 110 });

    /* the robe, and the coat that crosses over it */
    const round = (u) => (u - 0.5) * 2 * PI, chest = (u, v) => trunk((u - 0.5) * 1.5, mix(1.52, 1.06, v), -0.003), spines = (u, v) => upright(mix(1.52, 1.03, v));
    wear(chest, spines, m.night, { nu: 18, nv: 30, thick: 0.002 });      // only what shows of it
    const left = (v) => mix(0.62, -0.2, pow(v, 0.8)), right = (v) => mix(-0.62, 0.02, pow(v, 0.7)), coat = (u, v) => { const a = left(v), b = right(v) + 2 * PI, y = mix(1.5, 1.05, v); return trunk(mix(a, b, u), y, 0.0095 + 0.003 * ease(0.12, 0, u)); }, its = (u, v) => upright(mix(1.5, 1.05, v));
    wear(coat, its, m.coat, { nu: 72, nv: 30, thick: 0.003 });
    for (const u of [0, 1]) { const vs = Array.from({ length: 31 }, (_, i) => i / 30); cord(vs.map((v) => coat(u, v)), vs.map((v) => its(u, v)), 0.0052, m.gold, { n: 90 }); }
    const thickness = through([[-0.06, 0.05], [0, 0.056], [0.1, 0.053], [0.2, 0.049], [0.27, 0.05], [0.34, 0.043], [0.44, 0.034], [0.5, 0.032]]);
    const etched = cloth({ color: 0x4a2a22, gilt: 0xb58a48, gild: gilding((x, w, h) => { x.lineWidth = 5; for (const k of [0.06, 0.94]) { x.beginPath(); x.moveTo(0, h * k); x.lineTo(w, h * k); x.stroke(); } x.save(); x.scale(1, 0.55); for (const a of [0.25, 0.75]) { crest(x, w * a, h * 0.95, w * 0.07); for (const d of [1, -1]) scroll(x, w * (a + d * 0.05), h * 1.1, d > 0 ? -0.7 : PI + 0.7, w * 0.08, d, 1); } x.restore(); }, 512) });
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", J = at(`upperarm_${S}`), E = at(`lowerarm_${S}`), W = at(`hand_${S}`), arm = armOf({ s, J, E, W, r: thickness });
      wear(arm.on, arm.by, m.night, { nu: 28, nv: 54, thick: 0.002, round: true });
      // a guard of tooled leather on her forearm, longer over the back of the hand, laced with red cord
      const x0 = E.x + s * 0.05, guard = (u, v) => { const a = s * u * 2 * PI, x = mix(x0, W.x - s * 0.006, v) + s * 0.022 * pow(max(0, cos(a)), 2) * v, t = (x - J.x) * s, r = thickness(t) + 0.0055 + 0.003 * v; return V(x, W.y + cos(a) * r, mix(J.z, W.z, ease(0, abs(W.x - J.x), t)) + sin(a) * r); }, own = () => [[`lowerarm_${S}`, 1]];
      wear(guard, own, etched, { nu: 32, nv: 14, thick: 0.003, round: true });
      for (const v of [0, 1]) hem(guard, own, v, 0.0034, m.gold, { n: 32, round: true });
      for (const v of [0.36, 0.42, 0.7]) hem((u, w) => guard(u, w).add(V(0, 0, 0)), own, v, 0.0044, m.cord, { n: 28, round: true });
    }
    const robe = skirt({ bones, trunk, top: 1.06, wide: 0.288, deep: 0.27, scale: 1.05, pleats: [12, 0.016], material: cloth({ map: stitched({ field: NIGHT, dark: "#14121f", thread: THREAD, w: 2048, h: 1100, deep: 96, n: 18, climb: 0, seed: 5 }), lining: 0x15101c }) });
    f.cloths.push(robe);
    const COUNT = 5, long = (th) => { const k = petal(th, COUNT, PI); return [mix(0.3, 0.76, k) - 0.05 * max(0, cos(th)), k]; };
    f.cloths.push(new Petals({ on: robe, reach: long, off: 0.013, material: cloth({ map: stitched({ field: PEACOCK, dark: DEEP, thread: THREAD, w: 2048, h: 900, deep: 96, n: 15, seed: 7 }), lining: EMBER }) }));

    /* the sash, a gold leaf to close it, and what hangs from it */
    const wound = (u, v) => { const t = round(u) + PI, y = mix(1.112, 1.03, v) - 0.008 * sin(t + 0.6); return trunk(t, y, 0.015 + 0.004 * sin(v * PI * 3 + 0.4 * sin(t * 3))); };
    wear(wound, (u, v) => upright(wound(u, v).y), m.ember, { nu: 64, nv: 14, thick: 0.002, round: true });
    const belt = (u, v) => { const t = round(u) + PI; return trunk(t, 1.066 + mix(0.009, -0.009, v) - 0.008 * sin(t + 0.6), 0.023); }; wear(belt, (u, v) => upright(belt(u, v).y), cloth({ color: 0x4a2a22 }), { nu: 64, nv: 3, thick: 0.004, round: true });
    const seat = trunk(0, 1.064, 0.03);
    for (const [r, l, w] of [[0, 0.056, 0.013], [0.72, 0.042, 0.0105], [-0.72, 0.042, 0.0105]]) { const o = leaf(l, w, m.gold, { bend: 0.06 }); o.rotation.z = r; f.bolt("pelvis", o, seat.x, seat.y - 0.02, seat.z); }
    { const o = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 14, 10), m.amber); f.bolt("pelvis", o, seat.x, seat.y - 0.018, seat.z + 0.006); }

    /* the cape of petals on her shoulders */
    const hung = drape({ joint: at("upperarm_l"), side: 0.23, front: 0.17, back: 0.164, deep: 0.206, folds: 0.5 }), N7 = 7;
    const mantle = cloth({ map: stitched({ field: PEACOCK, dark: DEEP, thread: THREAD, w: 2048, h: 512, deep: 84, n: 14, climb: 0, seed: 3 }), lining: EMBER });
    const far = (th) => mix(0.6, 1.0, petal(th, N7, PI)), over = (u, v) => hung.at(round(u), 0.045 + v * (far(round(u)) - 0.045), 0.004 + 0.012 * v * v * petal(round(u), N7, PI)), holds = (u, v) => hung.by(round(u), 0.045 + v * (far(round(u)) - 0.045));
    wear(over, holds, mantle, { nu: 168, nv: 20, thick: 0.0035, round: true });
    hem(over, holds, 1, 0.0042, m.gold, { n: 260, round: true });
    hem(over, holds, 0, 0.0042, m.gold, { n: 60, round: true });

    /* her branch, in her left hand */
    const gear = { ...jewels, wood: cloth({ color: WOOD }), cord: m.cord, feather: cloth({ color: 0x7a3a1e }), feather2: cloth({ color: 0xa8946c }), coal: ink({ kind: "metal", lit: true, color: 0xd8641c, emissive: 0x7a2404 }), flame: cloth({ color: 0xe8842a, emissive: 0xa84a0c }) };
    f.arm(branch(gear), { hand: "l", lean: 0.2 });
    f.coal = gear.coal;
    f.reach = [[0, 0.3, 0], [0, 0.6, 0]];
    f.gear = () => ({ branch: branch(gear), circlet: circlet(V(0, 0, 0), jewels) });      // by themselves, for her sheet
  },
};
