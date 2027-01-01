/* Ilya, a mage and shaman who calls fire and is answered. She comes of an old
   forest people: long ears, and pale gold hair to her waist. Her coat is cut
   like a tulip, in petals that lie over a robe as dark as the night, with a cape of
   the same petals on her shoulders. She has no book. Her fire lives in the crook
   of a branch, and she takes it from there. The robe comes from robes.js and her
   long hair from tresses.js. fighter.js has her in its WARDROBE. */

import * as THREE from "three";
import { cut, sheet } from "./armour.js";
import { fallen, girt, hanging, rucked } from "./drapery.js";
import { MIDDLE, MOODS, WOMAN, carve, cast, fitted, neck, through } from "./face.js";
import { breadth, eyes, profile, ridge, woman } from "./features.js";
import { growth, hairline } from "./growth.js";
import { Hair, SKULL } from "./hair.js";
import { coarse } from "./rough.js";
import { stitched, tailor } from "./nessa.js";
import { crest, gilding, scroll, seeded } from "./ornament.js";
import { Petals, armOf, bump, drape, ease, fingers, mix, skirt, trunkOf, upright } from "./robes.js";
import { Mane } from "./tresses.js";

const { PI, abs, atan2, cos, hypot, max, min, pow, sin, sqrt } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const PEACOCK = "#11363b", DEEP = "#0a1e24", NIGHT = "#201d2f", EMBER = 0x93411a, GOLD = 0xb58a38, THREAD = "#cfa552", SHOE = 0x33222a, WOOD = 0x3d2a22, HAIR = 0xa58a55, SKIN = "#e6c0a3";
/* for her sheet, which takes some of her apart: what goes with her head. The petals' colour is all in their picture */
export const COLLARED = [GOLD, 0xffffff].map((c) => new THREE.Color(c).getHexString()).concat(new THREE.Color(NIGHT).getHexString());

/* ------------------------------------------------------------------ head */

/* a small face, wide at the brow and coming down to next to nothing at the chin, and most of
   it eyes: tall ones like a cat's, the colour of embers, with long lashes, under long thin brows */
const { calm: grave, lowered: closed, fierce: calling, glad } = eyes({
  inner: [17, 91.8], outer: [68, 101], top: 13.6, low: 6, peak: 0.52, sag: 0.54, square: 0.66, ink: [0.4, 2, 2.8], wing: [9, 4.4], fold: 5, iris: 12.6, tall: 1.12, up: -0.6, veil: 3.2, under: 0.8,
  brow: [[13.5, 112.6, 0.2], [19, 114.8, 1.1], [34, 119, 1.6], [50, 122, 1.3], [64, 121.6, 0.8], [78, 116.6, 0.1]],
  /* she has the fire in her hand and lets go of it: brows down, eyes wide on the mark */
  fierce: { top: 12.6, low: 5.8, iris: 11.8 },
});
const shape = {
  ...WOMAN, blush: 0.16, hues: ["#2a0d04", "#b04a08", "#ffd060"], size: [1.04, 0.81, 1.2, 1], skull: [130, -2, 78, 71, 92], back: [100, -36, 58, 58, 52],
  wide: breadth({ chin: 0.9, jaw: 0.97, cheek: 1, temple: 1.03 }, WOMAN.wide), fore: profile({ chin: -1, top: 2 }, WOMAN.fore), nose: ridge({ tip: -4, hump: -2 }, WOMAN.nose), drop: -2.6, wings: 8.6,
  mouth: 12.4, raise: 4.4, parting: through([[0, 32.6], [4, 33], [9, 32.6], [16, 32.6]]), lips: [[[0, 36, 97], [10, 33.6, 87.5], 3, 0.6], [[0, 29.4, 96.2], [9, 30.8, 87.5], 3.6, 0.6]],
  // her people's ears leave the head where anyone's do, and run up and back from there to a point
  socket: [36, 98.5, 101, 22, 12, 11], ear: { off: 50, lean: 0, tip: [151, 112] },
  hand: woman({
    crown: [[-80, 108], [-64, 112, 1], [-56, 128], [-42, 114, 1], [-37, 132], [-24, 118, 1], [-17, 136], [-7, 122, 1], [2, 138], [10, 122, 1], [19, 136], [30, 116, 1], [38, 130], [48, 113, 1], [58, 126], [66, 110, 1], [80, 106]],
    brows: "#5a3512", fan: [7, 12, 0.85, 0.42], sweep: 0.36, lower: [4, 3.6], bristle: 0, lips: [3.8, 5.4, "#c8524a"], curl: 0.9, mark: 0.9,
    paint: [[[[35.4, 82.6, 0.2], [37.8, 76.6, 1.5], [38, 71.4, 1.1], [36.8, 65, 0.1]], "#9a2c1e", 0.9], [[[43.4, 82.8, 0.2], [45.9, 77.8, 1.4], [46.4, 73.4, 1], [45.6, 68.4, 0.1]], "#9a2c1e", 0.9]],
  }),
};
const moods = {
  calm: { ...MOODS.calm, ...shape, ...grave },
  lowered: { ...MOODS.lowered, ...shape, ...closed },
  glad: { ...MOODS.lowered, ...shape, ...glad, smile: 0.8 },
  fierce: {
    ...MOODS.fierce, ...shape, ...calling, wide: breadth({ chin: 1.18, jaw: 1.05, cheek: 0.99, temple: 1.02 }, WOMAN.wide), jaw: 9, ridge: WOMAN.ridge, cry: 3,
    lips: [[[0, 37.6, 97.4], [11.5, 32, 85.5], 2.8, 0.7], [[0, 14.6, 94], [10.5, 22, 83.5], 3.2, 0.7]], corner: 12.5,
    gape: [through([[0, 35], [4, 35.4], [8.5, 33.4], [12.5, 28]]), through([[0, 17], [4, 17.4], [8.5, 20.4], [12.5, 27.2]])],
  },
};

/* straight, and full: it stands well off her skull, in one high round dome. Each
   lock leaves the parting the way it is combed, goes over the dome as far as the ear
   and falls from there, to the shoulder. What goes on to her waist is a Mane, under
   these. Her fringe comes from one point high over her brow and is swept
   to both sides of it, in locks that run out to points just over her eyes.
   Kaelen's grows the same way, but his is thrown about, and this is not */
const N = 18, PARTED = 0.002, PEAK = V(0.01, 1.803, 0.04);
/* where each lock of the fringe ends: how far out from the middle and how high, and how many hairs of it there are */
const FRINGE = [
  [1, [[0.022, 1.711, 5], [0.04, 1.718, 6], [0.055, 1.712, 7], [0.068, 1.699, 7], [0.079, 1.676, 7], [0.086, 1.65, 6]]],
  [-1, [[0.01, 1.706, 5], [0.034, 1.721, 4], [0.05, 1.714, 7], [0.063, 1.702, 7], [0.075, 1.681, 7], [0.085, 1.655, 7]]],
];
const LINE = hairline([[0, 161], [10, 163], [22, 166], [32, 165], [42, 156], [50, 142], [56, 129], [61, 117], [67, 104], [73, 92]], { low: 80, nape: 28 });
/* the sheet that the long hair behind her is hung on, see Mane in tresses.js: a goes round from one ear over the back of her head to the other, and t down to her waist.
   Below her neck it no longer reaches so far round, and lies on her cape with its edges too */
const behind = (round, t) => { const a = PI + (round - PI) * (1 - 0.32 * ease(0.06, 0.3, t)), k = 1 + 0.35 * ease(0.05, 0.5, t) + 0.12 * t; return V(sin(a) * 0.096 * k, mix(1.715, 1.0, t), -0.026 + cos(a) * 0.114 * k - 0.05 * ease(0, 0.35, t)); };
function locks(hair, fit) {
  const rnd = seeded(31), out = [], any = (p, q) => p + rnd() * (q - p), { on, over, edge, inside, mid } = hair;
  const add = (path, o) => out.push({ path: new THREE.CatmullRomCurve3(path).getSpacedPoints(N), over: false, brow: null, dip: 0, hold: 0.42, cheek: 0, hang: 1, lee: 0.45, ear: false, twist: any(-0.2, 0.2), tint: rnd() * 3, wide: 0.011, ...o }), laid = (path, o) => { add(path, o); out.at(-1).path = out.at(-1).path.map(fit); };
  /* from p off the parting and down: past her cheek, or behind that on over the long hair there. curl: how far it turns in at its end */
  const fall = (p, { layer, end, curl = 0.006, wide, side = p.x > PARTED ? 1 : -1, rise, root, ...o }) => {
    // what grows side by side waves side by side, or one lock would weave in and out between the others
    const th = atan2(p.x - mid.x, p.z - mid.z), ph = 2.1 * th + 5 * p.y + any(-0.2, 0.2), bend = 0.045 + 0.02 * sin(3 * th), cut = any(1.55, 1.6), front = p.z > mid.z + 0.012;
    const { path, hold } = hair.fall(p, {
      side, layer, end, rise, root, back: front ? 0.12 : 0.3,
      sway: (d, went, free) => { d.x += bend * sin(went * 17 + ph) * free; d.z += bend * cos(went * 14 + ph) * free; },
      keep: (q, free) => {
        if (q.y < cut && abs(atan2(q.x, q.z - mid.z)) < 2.6) return false;      // her cape is there, and it would go under that
        if (q.y < cut - 0.1 && abs(q.x) > 0.072) return false;      // and so it would at the edges of what hangs behind her, when that swings aside
        const low = ease(1.7, 1.63, q.y), t = max(0, (1.715 - q.y) / 0.715), Z = (q.z + 0.026 + 0.05 * ease(0, 0.35, t)) / 0.114, X = q.x / 0.096;
        if (Z < 0.05 && free) {      // over that sheet, and the hair that lies on it
          const k = 1 + 0.35 * ease(0.05, 0.5, t) + 0.12 * t, r = hypot(X, Z), need = k + (0.016 + layer) / 0.1; if (r < need) { const g = mix(1, need / max(0.2, r), low); q.x *= g; q.z = Z * g * 0.114 - 0.026 - 0.05 * ease(0, 0.35, t); }
        } else {
          const wall = 0.083 + layer - curl * ease(1.67, end, q.y); q.x = mix(q.x, side * max(abs(q.x), wall), low);
          if (q.z > 0.036) q.z = mix(q.z, 0.036, ease(1.76, 1.69, q.y) * 0.25);      // clear of her eye, seen from the side
        }
        return true;
      },
    });
    if (path.length > 4) add(path, { wide, hold: max(0.3, hold), cheek: front ? side : 0, hang: front ? 3 : 1, lee: front ? 0.3 : 0.45, ...o });
  };
  /* where it ends: before her collar in front and over her shoulder beside it, and longer and longer behind, some of it far down over the rest, so that nobody can say where the one begins and the other ends */
  const ends = (th) => mix(any(1.55, 1.615), any(1.33, 1.6), ease(148, 166, abs(th)));
  // what lies under, from all over her head
  for (let k = 0, n = 150; k < n; k++) {
    const y = 0.92 - (1.35 * (k + any(0, 1))) / n, th = ((k * 137.508) % 360) - 180, p = over(th, Math.asin(max(-1, y)), 0);
    if (inside(p) > 0.006) fall(p, { root: 0.5, layer: mix(0.0015, 0.0045, ease(-0.4, 0.7, y)) + any(0, 0.001), end: ends(th), wide: any(0.008, 0.0125), rise: 0.002 });
  }
  for (const s of [1, -1]) {
    // from the hairline, over the corner of her brow and down beside the eye, and on to before the ear
    for (let i = 0; i < 40; i++) { const u = (i + any(0, 1)) / 40, th = mix(16, 86, u); fall(on(s * th, edge(th) + any(0, 0.004)), { side: s, layer: mix(0.0085, 0.006, u) + any(0, 0.0015), end: any(1.56, 1.615), curl: any(0.004, 0.014), wide: any(0.004, 0.0085), rise: mix(0.009, 0.002, u) }); }
    // over that all that grows along the parting, back to the crown
    for (let i = 0; i < 44; i++) { const u = (i + any(0, 1)) / 44, e = mix(1.08, 2.45, u); fall(V(mid.x + PARTED + s * any(0.0003, 0.0022), mid.y + 0.1 * sin(e), mid.z + 0.1 * cos(e)), { side: s, root: 1.45, layer: 0.0095 + any(0, 0.0012), end: ends(mix(50, 175, u)), wide: any(0.0075, 0.0125), rise: 0.003 }); }
    // fine ones that break up the edge of it
    for (let i = 0; i < 16; i++) { const u = (i + any(0, 1)) / 16, e = mix(1.1, 2.4, u); fall(V(mid.x + PARTED + s * 0.001, mid.y + 0.1 * sin(e), mid.z + 0.1 * cos(e)), { side: s, root: 1.45, layer: any(0.012, 0.0145), end: ends(mix(50, 175, u)) + 0.01, curl: any(-0.01, 0.01), wide: any(0.002, 0.0045), rise: 0.004 }); }
    // and what grows before the ear, on the skin itself
    for (let i = 0; i < 16; i++) { const z = mix(-0.012, 0.03, (i + any(0, 1)) / 16), x = s * 0.083, end = any(1.6, 1.64); laid([V(x * 0.97, 1.755, z), V(x * 1.02, 1.715, z + 0.002), V(x, mix(1.715, end, 0.5), z), V(x * 0.95, end, z - 0.003)], { hold: 0.4, wide: any(0.005, 0.008), cheek: s, hang: 3, lee: 0.25 }); }
  }
  // the most of it behind, from under the back of her head on to what hangs there
  for (let i = 0; i < 46; i++) { const u = (i + any(0, 1)) / 46, th = 100 + 160 * u, t = th > 180 ? th - 360 : th; fall(on(t, edge(abs(t)) + any(0.012, 0.07)), { side: t > 0 ? 1 : -1, layer: 0.0055 + any(0, 0.001), end: ends(t) - 0.04 * ease(148, 166, abs(t)), wide: any(0.0075, 0.0135), rise: 0.003 }); }
  /* the fringe: up off the peak, over, and down across her forehead */
  const r = SKULL.r.clone().addScalar(0.012), dir = (p) => p.clone().sub(SKULL.c).divide(r).normalize();
  for (const [s, ends] of FRINGE) for (const [j, [x, y, n]] of ends.entries()) for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) * 2 - 1 : 0, u = j / (ends.length - 1), a = dir(PEAK.clone().add(V(s * mix(0.002, 0.016, u) + t * 0.007, 0, mix(0.004, -0.02, u) + any(-0.004, 0.004))));
    const b = dir(V(s * x, y, SKULL.c.z + r.z * sqrt(max(0, 1 - pow(x / r.x, 2) - pow((y - SKULL.c.y) / r.y, 2)))).add(V(any(-0.0015, 0.0015), any(-0.004, 0.004), 0)));
    const bow = mix(0.05, 0.3, u) + t * s * 0.07, rise = any(0.008, 0.013);
    laid(Array.from({ length: 10 }, (_, k) => { const q = k / 9, d = a.clone().lerp(b, q); d.x += s * bow * sin(PI * pow(q, 0.8)); d.normalize(); return d.multiply(r.clone().addScalar(rise * pow(sin(PI * min(1, pow(q, 0.55))), 1.1) + 0.002 * (1 - abs(t)))).add(SKULL.c); }), { hold: 0.5, lee: 0.15, hang: 3, wide: any(0.0045, 0.0075), cheek: u > 0.7 ? s : 0, twist: any(-0.15, 0.15) });
  }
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
  const on = (th, off) => { const c = cos(th), e = c > 0 ? mix(0.55, 0.8 - 0.05 * bump(th, 0.16), c) : mix(0.55, 0.42, -c), d = [sin(th) * cos(e), sin(e), cos(th) * cos(e)], p = cast(...d, moods.calm), l = hypot(...p.map((k, i) => k - MIDDLE[i])) + off + 30 * ease(0.45, 0.95, abs(th)) * ease(2.1, 1.5, abs(th)); return V(...d.map((k, i) => (MIDDLE[i] + k * l) / 1000)).add(at); };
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

export const ilya = {
  skin: 0xd9ae90, skinShade: 0x7a4a50,
  dye: { cloth: 0x11363b, leather: SHOE, metal: 0x8a8a80 },
  build: [0.83, 1.0, 0.86], head: 1.07,
  thick: { hand: 0.8, upperarm: 0.92, lowerarm: 0.92 },
  // the branch in her left hand, and the right one open at her side
  stance: { from: "Idle_Loop", turn: -0.5, arm: {
    upperarm_l: [-0.33, 0.3, -0.3914, 0.8049], lowerarm_l: [0.5814, -0.12, -0.0872, 0.8], hand_l: [-0.1016, -0.1439, -0.0489, 0.9832],
    upperarm_r: [-0.1706, 0.6744, -0.6457, -0.3147], lowerarm_r: [0.4372, -0.0245, -0.0119, 0.8989], hand_r: [0, -0.0273, 0, 0.9996],
  } },
  brace: { arm: {
    upperarm_l: [-0.0227, 0.1491, -0.5046, 0.8501], lowerarm_l: [0.391, -0.0951, -0.0406, 0.9146], hand_l: [-0.1074, -0.1101, 0.0637, 0.9861],
    upperarm_r: [-0.3908, 0.0312, -0.891, -0.2287], lowerarm_r: [0.5848, 0.0576, 0.0417, 0.808], hand_r: [0, 0.0711, 0, 0.9975],
  }, lean: 0.02, twist: -0.1 },
  carry: { Walk_Loop: {
    upperarm_l: [-0.0694, 0.4882, -0.6345, 0.5952], lowerarm_l: [0.575, -0.1523, -0.11, 0.7963], hand_l: [-0.0329, -0.181, -0.113, 0.9764],
  } },
  chin: -0.04,
  dress(f, { ink, legs, parts, bones }) {
    for (const s of ["l", "r"]) bones[`upperarm_${s}`].position.multiplyScalar(0.74);
    f.rig.updateMatrixWorld(true);
    f.grip = fingers(bones, "r", [0.25, 0.38, 0.28], [0, 0.15, 0.15]);
    const { at, wear, cord, hem } = tailor(f, bones), cloth = (o) => ink({ kind: "cloth", ...o });
    const m = {
      coat: cloth({ color: PEACOCK }), night: cloth({ color: NIGHT }), shoe: cloth({ matter: "leather", color: SHOE }), dark: cloth({ matter: "leather", color: 0x1d141c }), ember: cloth({ color: 0x6e2c14 }), thread: cloth({ matter: "silk", color: THREAD }),
      gold: ink({ kind: "metal", matter: "brass", lit: true, color: GOLD }), amber: ink({ kind: "metal", matter: "glass", lit: true, color: 0xc8691c, emissive: 0x4a1c04 }), cord: cloth({ color: 0x8a3a1c }),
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
    const fit = fitted(moods.calm, head, SKULL), { head: skull, face } = carve({ at: head, skin: SKIN, ink: "#24120a", moods, make: (map, crease) => pale({ map, crease }) });
    f.bolt("Head", skull);
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: head, make: (map) => pale({ map }), skin: "#d9ae8e", nape: 0.016, tuck: 0.003, girth: 1.02, soft: true, of: skull }));
    const gold = ink({ kind: "hair", loose: true, color: HAIR, shade: 0x6e5548 }), size = () => f.head / ilya.head;
    const grows = growth({ fit, line: LINE, thick: 0.0225, soft: 0.062 }); f.bolt("Head", grows.shell(gold));
    f.cloths.push(f.hair = new Hair({ bone: bones.Head, neck: bones.neck_01, collar: { y: 1.48, z: -0.02, h: 0.1 }, face, material: gold, locks: locks(grows, fit), skull: fit.skull }));
    const spine = (gaps, round) => ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head"].map((n, i) => [bones[n], gaps[i], round[i]]);
    {
      const cols = 13, rows = 18, rest = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => behind(PI + (c / (cols - 1) * 2 - 1) * 1.62, r / (rows - 1))));
      const mane = new Mane({ heart: bones.Head, size, rest, bones: Array(cols).fill(bones.Head), skull: [[bones.neck_01, bones.Head, 0.092, 1.15]], back: spine([0.225, 0.2, 0.2, 0.218, 0.135, 0.104], [0.08, 0.08, 0.06, 0.04, 0.2, 0.3]), quick: true, wind: 0.9, material: gold, locks: 128, under: 14, root: [0.085, 0.012], seed: 4 });
      mane.held = mane.flare = 0.12;
      f.cloths.push(mane);
    }
    // and what falls before her shoulders, on either side, with a plait in it
    for (const [s, S] of [[1, "l"], [-1, "r"]]) {
      const cols = 5, rows = 14, rest = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
        const w = c / (cols - 1), t = r / (rows - 1), z = mix(0.026, -0.002, s > 0 ? w : 1 - w);
        return V(s * (mix(0.088, 0.096, s > 0 ? w : 1 - w) + 0.012 * ease(0, 0.5, t)), mix(1.7, 1.17, t), z + 0.075 * ease(0.1, 0.5, t));
      }));
      const lock = new Mane({ heart: bones.Head, size, rest, bones: Array(cols).fill(bones.Head), skull: [[bones.neck_01, bones.Head, 0.088, 1.1]], capsules: [[bones.spine_02, bones.neck_01, 0.152, 0, 0.028], [bones[`clavicle_${S}`], bones[`upperarm_${S}`], 0.062, 0, 0.025], [bones[`upperarm_${S}`], bones[`lowerarm_${S}`], 0.06, 0, 0.035]], wind: 0.25, material: gold, locks: 8, under: 0, wide: [0.003, 0.006], ends: [0.35, 0.95], deep: 0.012, plait: [0.5, 0.0095], seed: 6 + s });
      for (const v of [0.5, 0.535, 0.97]) lock.thread(new THREE.Mesh(new THREE.SphereGeometry(0.0125, 14, 10), v === 0.535 ? m.amber : m.gold), v);
      f.cloths.push(lock);
    }
    const jewels = { gold: m.gold, amber: m.amber };
    f.bolt("Head", circlet(head, jewels));

    /* the collar: it stands to her jaw and is open a finger in front */
    const collar = (u, v) => { const gap = mix(0.1, 0.34, v), th = gap + u * (2 * PI - gap * 2), c = cos(th), k = ease(0, 0.9, v); return V(sin(th) * mix(0.082, 0.0605, k), mix(1.505, 1.586 - 0.008 * c, v), mix(-0.031, -0.0245, k) + c * mix(0.085, 0.072, k)); }, neckline = (u, v) => [["neck_01", 0.3 + 0.5 * v], ["spine_03", 0.7 - 0.5 * v]];
    wear((u, v) => collar(u, 1 - v), (u, v) => neckline(u, 1 - v), m.night, { nu: 48, nv: 8, thick: 0.004 });
    const lip = [...Array.from({ length: 6 }, (_, i) => [0, i / 6]), ...Array.from({ length: 31 }, (_, i) => [i / 30, 1]), ...Array.from({ length: 6 }, (_, i) => [1, 1 - (i + 1) / 6])];
    cord(lip.map(([u, v]) => collar(u, v)), lip.map(([u, v]) => neckline(u, v)), 0.0032, m.gold, { n: 110 });

    /* the robe, and the coat that crosses over it */
    const round = (u) => (u - 0.5) * 2 * PI, chest = (u, v) => trunk((u - 0.5) * 1.5, mix(1.52, 1.06, v), -0.003), spines = (u, v) => upright(mix(1.52, 1.03, v));
    wear(chest, spines, m.night, { nu: 18, nv: 30, thick: 0.002 });      // only what shows of it
    const left = (v) => mix(0.62, -0.2, pow(v, 0.8)), right = (v) => mix(-0.62, 0.02, pow(v, 0.7)), coat = (u, v) => { const a = left(v), b = right(v) + 2 * PI, y = mix(1.5, 1.05, v); return trunk(mix(a, b, u), y, 0.0095 + 0.003 * ease(0.12, 0, u)); }, its = (u, v) => upright(mix(1.5, 1.05, v));
    wear(coat, its, cloth({ matter: "silk", map: coarse({ field: PEACOCK, foot: 0.9, seed: 9, folds: (x, w, h) => girt(x, w, h, { n: 13, seed: 4, arms: [0.19, 0.81] }) }) }), { nu: 72, nv: 30, thick: 0.003 });
    for (const u of [0, 1]) { const vs = Array.from({ length: 31 }, (_, i) => i / 30); cord(vs.map((v) => coat(u, v)), vs.map((v) => its(u, v)), 0.0052, m.gold, { n: 90 }); }
    const thickness = through([[-0.06, 0.05], [0, 0.056], [0.1, 0.053], [0.2, 0.049], [0.27, 0.05], [0.34, 0.043], [0.44, 0.034], [0.5, 0.032]]);
    const etched = cloth({ matter: "leather", leaf: true, color: 0x4a2a22, gilt: 0xb58a48, gild: gilding((x, w, h) => { x.lineWidth = 5; for (const k of [0.06, 0.94]) { x.beginPath(); x.moveTo(0, h * k); x.lineTo(w, h * k); x.stroke(); } x.save(); x.scale(1, 0.55); for (const a of [0.25, 0.75]) { crest(x, w * a, h * 0.95, w * 0.07); for (const d of [1, -1]) scroll(x, w * (a + d * 0.05), h * 1.1, d > 0 ? -0.7 : PI + 0.7, w * 0.08, d, 1); } x.restore(); }, 512) });
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", J = at(`upperarm_${S}`), E = at(`lowerarm_${S}`), W = at(`hand_${S}`), arm = armOf({ s, J, E, W, r: thickness });
      wear(arm.on, arm.by, cloth({ map: coarse({ field: NIGHT, foot: 0.9, w: 512, seed: 2, folds: (x, w, h) => rucked(x, w, h, { at: 0.52, seed: 5 + s }) }) }), { nu: 28, nv: 54, thick: 0.002, round: true });
      // a guard of tooled leather on her forearm, longer over the back of the hand, laced with red cord
      const x0 = E.x + s * 0.05, guard = (u, v) => { const a = s * u * 2 * PI, x = mix(x0, W.x - s * 0.006, v) + s * 0.022 * pow(max(0, cos(a)), 2) * v, t = (x - J.x) * s, r = thickness(t) + 0.0055 + 0.003 * v; return V(x, W.y + cos(a) * r, mix(J.z, W.z, ease(0, abs(W.x - J.x), t)) + sin(a) * r); }, own = () => [[`lowerarm_${S}`, 1]];
      wear(guard, own, etched, { nu: 32, nv: 14, thick: 0.003, round: true });
      for (const v of [0, 1]) hem(guard, own, v, 0.0034, m.gold, { n: 32, round: true });
      for (const v of [0.36, 0.42, 0.7]) hem((u, w) => guard(u, w).add(V(0, 0, 0)), own, v, 0.0044, m.cord, { n: 28, round: true });
    }
    const robe = skirt({ bones, trunk, top: (th) => 1.044 - 0.008 * sin(th + 0.6), wide: 0.288, deep: 0.27, scale: 1.05, shin: 0.026, pleats: [12, 0.016], material: cloth({ matter: "cloth", thread: true, map: stitched({ field: NIGHT, dark: "#14121f", thread: THREAD, w: 2048, h: 1100, deep: 96, n: 18, climb: 0, seed: 5, folds: (x, w, h) => hanging(x, w, h, { n: 15, seed: 3 }) }), lining: 0x15101c }) });
    f.cloths.push(robe);
    const COUNT = 5, long = (th) => { const k = petal(th, COUNT, PI); return [mix(0.3, 0.76, k) - 0.05 * max(0, cos(th)), k]; };
    f.cloths.push(new Petals({ on: robe, reach: long, off: 0.013, material: cloth({ matter: "silk", thread: true, map: stitched({ field: PEACOCK, dark: DEEP, thread: THREAD, w: 2048, h: 900, deep: 96, n: 15, seed: 7, folds: (x, w, h) => hanging(x, w, h, { n: 14, seed: 12, wide: 0.17, deep: 0.85 }) }), lining: EMBER }) }));

    /* the sash, a gold leaf to close it, and what hangs from it */
    const wound = (u, v) => { const t = round(u) + PI, y = mix(1.112, 1.03, v) - 0.008 * sin(t + 0.6); return trunk(t, y, 0.015 + 0.004 * sin(v * PI * 3 + 0.4 * sin(t * 3))); };
    wear(wound, (u, v) => upright(wound(u, v).y), m.ember, { nu: 64, nv: 14, thick: 0.002, round: true });
    const belt = (u, v) => { const t = round(u) + PI; return trunk(t, 1.066 + mix(0.009, -0.009, v) - 0.008 * sin(t + 0.6), 0.023); }; wear(belt, (u, v) => upright(belt(u, v).y), cloth({ matter: "leather", color: 0x4a2a22 }), { nu: 64, nv: 3, thick: 0.004, round: true });
    const seat = trunk(0, 1.064, 0.03);
    for (const [r, l, w] of [[0, 0.056, 0.013], [0.72, 0.042, 0.0105], [-0.72, 0.042, 0.0105]]) { const o = leaf(l, w, m.gold, { bend: 0.06 }); o.rotation.z = r; f.bolt("pelvis", o, seat.x, seat.y - 0.02, seat.z); }
    { const o = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 14, 10), m.amber); f.bolt("pelvis", o, seat.x, seat.y - 0.018, seat.z + 0.006); }

    /* the cape of petals on her shoulders */
    const hung = drape({ joint: at("upperarm_l"), side: 0.23, front: 0.17, back: 0.164, neck: 0.067, high: 1.569, deep: 0.206, folds: 0.5 }), N7 = 7;
    const mantle = cloth({ matter: "silk", thread: true, map: stitched({ field: PEACOCK, dark: DEEP, thread: THREAD, w: 2048, h: 512, deep: 84, n: 14, climb: 0, seed: 3, folds: (x, w, h) => fallen(x, w, h, { n: 18, seed: 2 }) }), lining: EMBER });
    const far = (th) => mix(0.6, 1.0, petal(th, N7, PI)), over = (u, v) => hung.at(round(u), 0.045 + v * (far(round(u)) - 0.045), 0.004 + 0.012 * v * v * petal(round(u), N7, PI)), holds = (u, v) => hung.by(round(u), 0.045 + v * (far(round(u)) - 0.045));
    const tent = { on: (u, v) => hung.at(round(u), v, 0.004), by: (u, v) => hung.by(round(u), v) }, cape = wear(over, holds, mantle, { nu: 168, nv: 20, thick: 0.0035, round: true, tent, few: [4, 0, 3, 7, 11, 15, 20] });
    cape.userData.outer = cape.geometry.attributes.position.count / 2;
    hem(over, holds, 1, 0.0042, m.gold, { n: 260, round: true, tent });
    hem(over, holds, 0, 0.0042, m.gold, { n: 60, round: true, tent });

    /* her branch, in her left hand */
    const gear = { ...jewels, wood: cloth({ matter: "wood", color: WOOD }), cord: m.cord, feather: cloth({ matter: "feather", color: 0x7a3a1e }), feather2: cloth({ matter: "feather", color: 0xa8946c }), coal: ink({ kind: "metal", matter: "glass", lit: true, color: 0xd8641c, emissive: 0x7a2404 }), flame: cloth({ color: 0xe8842a, emissive: 0xa84a0c }) };
    f.arm(branch(gear), { hand: "l", lean: 0.2 });
    f.fire = V(0, COAL.y, COAL.z);      // where it burns, along the branch
    f.reach = [[0, 0.3, 0], [0, 0.6, 0]];
    f.gear = () => ({ branch: branch(gear), circlet: circlet(V(0, 0, 0), jewels) });      // by themselves, for her sheet
  },
};
