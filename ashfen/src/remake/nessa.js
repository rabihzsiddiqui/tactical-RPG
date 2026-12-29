/* Nessa, a scout and archer. She is dressed for riding, in a long coat closed
   to the calf, with a breastplate, a laced leather waist and plates on her
   shoulders over it. Most of what she has on is drawn as whole garments that
   bend with several bones at once (wear() and cord() below) and not as plates
   that ride one each. Her head is of the same clay as the others', and her
   hair is combed back and tied: the locks round her face are a Hair, what hangs
   behind is a Ponytail. Her bow, her quiver and the guard on her bow arm are
   made here as well. fighter.js has her in its WARDROBE. */

import * as THREE from "three";
import { Archery } from "./archery.js";
import { cut, plate, sheet } from "./armour.js";
import { hanging, rucked } from "./drapery.js";
import { MIDDLE, MOODS, WOMAN, carve, cast, fitted, neck, through } from "./face.js";
import { NAPE, breadth, eyes, jawline, profile, ridge, woman } from "./features.js";
import { growth, hairline as edges } from "./growth.js";
import { Hair, SKULL } from "./hair.js";
import { border, canvas, crest, gilding, scroll, seeded, texture } from "./ornament.js";
import { Ponytail } from "./ponytail.js";
import { skirt } from "./robes.js";
import { kept } from "./tape.js";

const { PI, abs, cos, hypot, max, min, pow, sign, sin, sqrt } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const COAT = "#1d3530", DUSK = "#101f1d", WINE = 0x3a141c, LEATHER = 0x3a2826, HIDE = 0x271e20, STEEL = 0x334b47, GOLD = 0xb39a5a, THREAD = "#c9ac68", WOOD = 0x4c2f1c, HAIR = 0x3f1c18, SKIN = "#deb294";
const STONE = 0x2c8a5c;
/* for her sheet, which takes some of her apart: what is shown with her head */
export const COLLARED = [GOLD, 0xffffff].map((c) => new THREE.Color(c).getHexString()).concat(new THREE.Color(COAT).getHexString(), new THREE.Color(STEEL).getHexString(), new THREE.Color(STONE).getHexString());

/* ------------------------------------------------------------------ head */

/* a keen face, like a fox's: high cheekbones, straight lines from there to a small firm chin, a straight fine nose, and long
   green eyes that run up to a point at their outer corners, under strong brows with an angle in them. One corner of her mouth is always a little up */
const { calm: keen, lowered: closed, fierce: aiming, glad } = eyes({
  inner: [17, 92], outer: [67, 101], top: 11.2, low: 4.4, peak: 0.58, sag: 0.38, square: 0.6, ink: [0.5, 2.4, 3.3], wing: [9.5, 4.8], fold: 4.8, iris: 11.2, tall: 1.1, veil: 3, up: -0.2, under: 1.1,
  brow: [[11, 108.6, 0.6], [15.6, 110.4, 2.5], [29, 116.4, 3.1], [44, 122.6, 2.6], [57, 125.4, 1.7], [68, 122.4, 0.8], [77, 116, 0.1]],
  /* taking aim: brows down, eyes narrowed on the mark, lips parted on a held breath */
  beam: 1, glad: { brow: [[13, 113.4, 0.2], [17, 114.8, 1.8], [30, 120, 2.5], [46, 124.2, 2.1], [59, 124, 1.3], [74, 117.4, 0.2]] },
  fierce: { top: 9.6, low: 3.8, iris: 10.8, veil: 1.6, ink: [0.7, 2.5, 3.4] },
});
const shape = {
  ...WOMAN, blush: 0.16, hues: ["#081a13", "#14693f", "#79d692"], size: [1.01, 0.91, 1.12, 1], back: NAPE,
  wide: breadth({ chin: 1.04, jaw: 1.05, cheek: 1.01, temple: 0.99 }, WOMAN.wide), fore: profile({ chin: 2 }, WOMAN.fore), jawline: jawline({ ear: 2, corner: 0.3 }, WOMAN.jawline), cheek: [37, 86, 50, 20, 20, 28],
  nose: ridge({ tip: -0.4, hump: 1.6, root: 1.2 }, WOMAN.nose), drop: 0.4, wall: through([[42, 1.6], [56, 2], [80, 2.05], [100, 1.35]]), bridge: 0.5,
  mouth: 16.6, raise: 3, parting: through([[0, 31.4], [4, 31.7], [11, 31.2], [18, 32]]), lips: [[[0, 34.6, 97.4], [13, 32, 85.4], 2.9, 0.6], [[0, 27.8, 96.8], [11.5, 29.6, 85.8], 3.6, 0.6]],
  hand: woman({
    crown: [[-80, 112], [-60, 122], [-46, 136], [-30, 118, 1], [-26, 142], [-14, 124, 1], [-8, 146], [6, 132, 1], [14, 148], [26, 126, 1], [34, 146], [50, 136], [62, 122], [80, 112]],
    brows: "#2e100e", fan: [5, 11, 0.55, 0.56], sweep: 0.42, lower: [3, 2.8], bristle: 0.9, lips: [4, 6, "#b23a38"], curl: [2.3, 0.2], mark: 1.1,
  }),
};
const moods = {
  calm: { ...MOODS.calm, ...shape, ...keen },
  lowered: { ...MOODS.lowered, ...shape, ...closed },
  glad: { ...MOODS.lowered, ...shape, ...glad, smile: 1.1 },
  fierce: {
    ...MOODS.fierce, ...shape, ...aiming, wide: breadth({ chin: 1.18, jaw: 1.05, cheek: 1.01, temple: 0.99 }, WOMAN.wide), ridge: [13, 106, 85], jaw: 7, cry: 3.4,
    lips: [[[0, 36.2, 97.4], [14, 31.6, 84.6], 2.8, 0.6], [[0, 17.2, 94.8], [13, 23, 83.6], 3.2, 0.6]], corner: 15.5,
    gape: [through([[0, 33.8], [5, 34.8], [10.5, 32.8], [15.5, 28]]), through([[0, 19.8], [6, 20], [11, 22.4], [15.5, 27.4]])],
  },
};

/* her hair is combed back off her face from all round, up to where it is tied
   high at the back of her head, and the long rest of it is a Ponytail. Only a
   fringe is left out, parted on her left, and a lock before each ear. */
const N = 18, KNOT = 0.86;      // joints in a lock, as in hair.js, and how far back from straight up it is tied
/* a place on the scalp by its direction from the middle of the skull, that ellipsoid taken for a ball */
const crown = (d, fat) => V(d.x, d.y, d.z).multiply(SKULL.r.clone().addScalar(fat)).add(SKULL.c);
const TIE = V(0, cos(KNOT), -sin(KNOT));
/* where her hair begins, going round from the brow to the nape on one side: high over the brow, down before the ear, and low behind */
const hairline = (a, s) => { let z = cos(a), y = 0; for (let i = 0; i < 6; i++) { y = 0.6 - 0.72 * ease(0.8, 0.3, z) - 0.62 * ease(-0.1, -0.5, z); z = cos(a) * sqrt(max(0, 1 - y * y)); } return V(s * sin(a) * sqrt(max(0, 1 - y * y)), y, z).normalize(); };
const LINE = edges([[0, 163], [10, 165], [21, 167], [31, 165], [41, 156], [49, 143], [55, 130], [60, 118], [66, 106], [72, 96]], { low: 84, nape: 31 });
function swept(hair, knot, fit) {
  const rnd = seeded(17), out = [], any = (a, b) => a + rnd() * (b - a), { on, over, edge, inside, mid, drawn } = hair;
  const add = (path, o) => out.push({ path: new THREE.CatmullRomCurve3(path).getSpacedPoints(N), over: false, brow: null, dip: 0, hold: 1, cheek: 0, hang: 1, lee: 0, ear: false, twist: any(-0.2, 0.2), tint: rnd() * 3, wide: 0.01, ...o }), laid = (path, o) => { add(path, o); out.at(-1).path = out.at(-1).path.map(fit); };
  const slerp = (a, b, t) => { const w = Math.acos(min(1, a.dot(b))), k = sin(w) || 1; return w < 1e-3 ? a.clone() : a.clone().multiplyScalar(sin((1 - t) * w) / k).addScaledVector(b, sin(t * w) / k); };
  /* back to the tie, from a place on her skin */
  const back = (from, { high, wide, root, veer = 0 }) => {
    const p = [...drawn(from, knot, { high, root, last: 0.7, soon: 0.6 }), knot.clone().add(V(any(-0.009, 0.009), any(-0.008, 0.008), 0.002))], across = from.clone().sub(mid).cross(knot.clone().sub(mid)).normalize();
    p.forEach((q, i) => q.addScaledVector(across, veer * sin(PI * i / 9))); add(p, { wide, grain: 0.45 });      // grain: short as they are, the strands drawn on them run their whole length
  };
  const beside = (th) => Math.exp(-(((th - 78) / 34) ** 2));      // fuller over the ears, so that it is round from in front
  for (const s of [1, -1]) {
    // all along the edge of it, from the middle of her brow round to the nape, with fine ones between
    for (let i = 0; i < 96; i++) { const u = (i + any(0, 1)) / 96, th = 180 * u, fine = i % 3 === 0, front = ease(75, 20, th); back(on(s * th, edge(th) + any(-0.0005, 0.005)), { high: (mix(0.007, 0.032, front) + 0.012 * beside(th) + 0.011 * Math.exp(-((th / 30) ** 2))) * any(0.72, 1.12), wide: fine ? any(0.0014, 0.0026) : any(0.0034, 0.0066), root: 0.1, veer: any(-0.002, 0.002) }); }
    // and more of them behind and over the ear, where the edge of it is seen most
    for (let i = 0; i < 34; i++) { const th = mix(86, 180, (i + any(0, 1)) / 34); back(on(s * th, edge(th) + any(0.001, 0.012)), { high: any(0.003, 0.007), wide: any(0.0024, 0.005), root: 0.3 }); }
  }
  // the mass of it, all over
  for (let k = 0, n = 300; k < n; k++) {
    const y = 1 - (1.7 * (k + any(0, 1))) / n, th = ((k * 137.508) % 360) - 180, p = over(th, Math.asin(max(-1, y)), 0);
    if (inside(p) > 0.008) back(p, { high: (mix(0.011, 0.032, ease(-0.35, 0.6, (p.z - mid.z) / 0.1) * ease(-0.2, 0.5, y)) + 0.011 * beside(abs(th)) * ease(1, 0.6, y) + 0.014 * Math.exp(-(((p.x - mid.x) / 0.042) ** 2)) * ease(0.25, 0.7, y)) * any(0.78, 1.08), wide: any(0.005, 0.0098), root: 0.55, veer: any(-0.004, 0.004) });
  }
  /* the fringe. A lock rises off the hairline, turns over and lies across her forehead on its way to a point at `to`.
     a: where it is rooted, round from the middle of her brow on side s. rise: how far it stands up there */
  const fringe = (s, a, to, { rise, wide, lie = 0.012, ...o }) => {
    const from = slerp(hairline(abs(a), a < 0 ? -s : s), TIE, 0.075), end = to.clone().sub(SKULL.c), r = SKULL.r.clone().addScalar(lie), d1 = V(end.x / r.x, end.y / r.y, end.z / r.z), far = d1.length();
    d1.normalize();
    laid(Array.from({ length: 10 }, (_, i) => { const t = i / 9, d = slerp(from, d1, pow(t, 1.12)), p = crown(d.normalize(), mix(0.01, lie, ease(0, 0.15, t)) + rise * pow(sin(PI * min(1, pow(t, 0.62))), 1.2)); return p.sub(SKULL.c).multiplyScalar(mix(1, far, ease(0.45, 1, t))).add(SKULL.c); }), { hold: 0.42, lee: 0.2, hang: 3, wide, ...o });
  };
  const PART = 0.24, sweep = (s, n, a0, a1, near, wideEnd) => { for (let i = 0; i < n; i++) {
    const u = (i + any(0, 0.7)) / n, k = pow(u, 0.8), to = near.clone().lerp(wideEnd, k).add(V(any(-0.003, 0.003), any(-0.013, 0.011), any(-0.004, 0.004)));
    fringe(s, mix(a0, a1, u) + any(-0.02, 0.02), to, { rise: mix(0.012, 0.007, u) * any(0.8, 1.2), wide: any(0.004, 0.0085) * mix(1, 0.8, u), lie: any(0.01, 0.015), cheek: u > 0.55 ? s : 0 });
  } };
  sweep(-1, 34, -PART, 1.12, V(-0.064, 1.714, 0.062), V(-0.092, 1.657, 0.022));
  sweep(1, 24, PART + 0.02, 1.12, V(0.07, 1.71, 0.055), V(0.092, 1.657, 0.022));
  // a few that have fallen forward, between her brows and beside one eye
  for (const [a, x, y, wide] of [[-0.16, -0.004, 1.71, 0.0044], [-0.1, -0.015, 1.7, 0.0032], [-0.2, 0.007, 1.717, 0.0026], [0.02, -0.029, 1.707, 0.0038], [0.05, -0.041, 1.712, 0.003]]) fringe(-1, a, V(x, y, 0.094 - 9 * x * x), { rise: 0.013, wide, lie: 0.013 });
  for (const [a, x, y, wide] of [[0.25, 0.034, 1.712, 0.0034], [0.3, 0.046, 1.705, 0.0028]]) fringe(1, a, V(x, y, 0.094 - 9 * x * x), { rise: 0.013, wide, lie: 0.013 });
  /* and the locks before her ears, off the edge of it there and down past her jaw to the collar */
  for (const s of [1, -1]) for (let i = 0; i < 24; i++) {
    const u = (i + any(0, 0.7)) / 24, th = s * mix(55, 85, u), top = edge(abs(th)), z = mix(0.034, -0.008, u), end = (s > 0 ? 1.545 : 1.56) + any(-0.02, 0.045) + 0.02 * u, w = any(-0.002, 0.004);
    add([on(th, top + 0.003, 0.0006), on(th, top + 0.0085, any(0.008, 0.012)), on(th + s, top - any(0.004, 0.012), any(0.012, 0.016)), ...[V(s * (0.09 + w), 1.7, z + 0.004), V(s * (0.0855 + w), 1.655, z + 0.006), V(s * (0.079 + w), mix(1.655, end, 0.55), z + 0.004), V(s * (0.074 + any(-0.006, 0.01)), end, mix(z, 0.02, 0.5) + any(-0.004, 0.006))].map(fit)], { hold: 0.34, wide: any(0.0035, 0.008), cheek: s, hang: 3, lee: 0.3, twist: any(-0.4, 0.4) });
  }
  // the short hair on the skin there, so that her temples are never bare
  for (const s of [1, -1]) for (let i = 0; i < 18; i++) { const z = mix(-0.014, 0.036, (i + any(0, 1)) / 18), end = mix(1.66, 1.7, ease(0, 0.036, z)) + any(-0.01, 0.01); laid([V(s * 0.08, 1.762, z - 0.003), V(s * 0.0825, 1.735, z), V(s * 0.0805, mix(1.735, end, 0.5), z), V(s * 0.078, end, z - 0.002)], { wide: any(0.003, 0.0055) }); }
  // short wisps low on her neck that were too short to tie
  for (let i = 0; i < 12; i++) { const a = any(-0.6, 0.6), x = sin(a) * 0.066, z = -0.028 - cos(a) * 0.07; laid([V(x, 1.655, z), V(x * 1.04, 1.64, z - 0.006), V(x * 1.02, 1.62, z - 0.004), V(x * 0.94, any(1.585, 1.605), z + 0.008)], { hold: 0.3, lee: 0.3, wide: any(0.002, 0.005) }); }
  return out;
}

/* a scarf or a veil, for Mira: the wearer's own skin a few millimetres further out, from its edge, which
   goes round her face from the brow to under the chin, back to where the hood
   has covered it. a goes round the face, 0 at the top and to her left */
const rim = through([[0, 0.93], [0.5, 1.03], [1.0, 1.22], [1.5, 1.37], [2.0, 1.4], [2.5, 1.27], [2.85, 1.08], [PI, 1.02]]);
export const wrap = (at, off, m = moods.calm) => (u, v) => {
  const a = (u - 0.5) * 2 * PI, phi = mix(rim(abs(a)), 2.15, v), dx = sin(phi) * sin(a), dy = sin(phi) * cos(a), dz = cos(phi), p = cast(dx, dy, dz, m);
  const o = off + 5 * ease(0, 0.5, v), k = (hypot(p[0] - MIDDLE[0], p[1] - MIDDLE[1], p[2] - MIDDLE[2]) + o);
  return V((MIDDLE[0] + dx * k) / 1000 + at.x, (MIDDLE[1] + dy * k) / 1000 + at.y, (MIDDLE[2] + dz * k) / 1000 + at.z);
};

/* -------------------------------------------------------------- the body */

/* her trunk with a coat on it: how wide, how deep in front and how deep
   behind at each height, and where the middle of it is */
const WAIST = {
  wide: through([[0.86, 0.2], [0.94, 0.19], [1.0, 0.163], [1.06, 0.128], [1.11, 0.11], [1.17, 0.112], [1.25, 0.127], [1.32, 0.137], [1.4, 0.137], [1.46, 0.127], [1.53, 0.088], [1.58, 0.064]]),
  front: through([[0.86, 0.156], [0.94, 0.14], [1.0, 0.122], [1.06, 0.106], [1.12, 0.1], [1.18, 0.108], [1.25, 0.134], [1.31, 0.146], [1.36, 0.137], [1.42, 0.112], [1.47, 0.092], [1.53, 0.073], [1.58, 0.06]]),
  back: through([[0.86, 0.158], [0.94, 0.152], [1.02, 0.124], [1.1, 0.1], [1.18, 0.102], [1.3, 0.121], [1.4, 0.128], [1.46, 0.12], [1.53, 0.088], [1.58, 0.068]]),
  z: through([[0.88, -0.036], [0.98, -0.03], [1.08, -0.008], [1.2, 0.004], [1.34, -0.006], [1.46, -0.03], [1.57, -0.04]]),
};
const trunk = (th, y, off = 0) => {
  const s = sin(th), c = cos(th), n = 2.25, r = pow(pow(abs(s) / WAIST.wide(y), n) + pow(abs(c) / (c > 0 ? WAIST.front : WAIST.back)(y), n), -1 / n) + off;
  return V(s * r, y, WAIST.z(y) + c * r);
};
/* which of her spine a point at that height goes with */
const SPINE = [["pelvis", 1.03, 1.1], ["spine_01", 1.12, 1.2], ["spine_02", 1.23, 1.34], ["spine_03", 9, 10]];
export const upright = (y) => { let left = 1; return SPINE.map(([b, from, to]) => { const k = left * (1 - ease(from, to, y)); left -= k; return [b, k]; }); };

/* what a garment is made with: her bones as they are now, and a way to bind to them */
export function tailor(f, bones, seat = null) {
  const names = Object.keys(bones), skeleton = new THREE.Skeleton(Object.values(bones)), at = (n) => bones[n].getWorldPosition(V(0, 0, 0));
  const bind = (g, share, mat) => {
    const n = g.attributes.position.count;
    const { idx, w } = kept(`bind ${n}`, () => {
    const idx = new Uint16Array(n * 4), w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const best = share(i).filter(([, k]) => k > 1e-3).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = best.reduce((a, [, k]) => a + k, 0);
      best.forEach(([b, k], j) => { idx[i * 4 + j] = names.indexOf(b); w[i * 4 + j] = k / sum; });
    }
    return { idx, w };
    });
    g.setAttribute("skinIndex", new THREE.BufferAttribute(idx, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(w, 4));
    const m = new THREE.SkinnedMesh(g, mat);
    if (seat) m.userData.seats = [{ from: 0, to: n, seat }];
    f.rig.add(m); m.bind(skeleton, new THREE.Matrix4());
    return m;
  };
  /* cloth or leather that bends with more than one bone. on(u, v) is where it
     lies, v from its upper edge down, and by(u, v) how much each bone has of
     it, as [[name, share], ...]. round: it closes on itself, u = 1 on u = 0. tent: it is a cape
     from her collar, and goes straight over the hollows of her chest: see tent() in anatomy.js.
     few: [every, ...rows], what is drawn of it on the map: every so many of its columns, at
     those rows counted from its hem up. For one with a hem in points, for a point of it may
     lie so flat that no more than its three corners would be left, with the paint of the hem all over it */
  const wear = (on, by, mat, { nu = 40, nv = 20, thick = 0.004, round = false, tent, few } = {}) => {
    const g = sheet((u, v) => on(u, 1 - v), nu, nv, thick), N = g.attributes.normal, w = nu + 1, S = w * (nv + 1), a = V(0, 0, 0), b = V(0, 0, 0);
    if (round) for (const from of [0, S]) for (let j = 0; j <= nv; j++) {
      const p = from + j * w, q = p + nu;
      a.fromBufferAttribute(N, p).add(b.fromBufferAttribute(N, q)).normalize(); N.setXYZ(p, a.x, a.y, a.z); N.setXYZ(q, a.x, a.y, a.z);
    }
    const UV = g.attributes.uv;
    const m = bind(g, (i) => by(UV.getX(i), 1 - UV.getY(i)), mat); if (tent) m.userData.tent = tent;
    if (few) { const [k, ...rows] = few; m.userData.few = rows.slice(1).flatMap((up, r) => Array.from({ length: nu / k }, (_, i) => { const a = rows[r] * w + i * k, b = up * w + i * k; return [a, a + k, b, a + k, b + k, b]; }).flat()); }
    return m;
  };
  /* a cord or a rolled edge along some points, each with its share of the bones */
  const cord = (pts, shares, r, mat, { closed = false, n = pts.length * 2, sides = 6 } = {}) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, "centripetal"), n, r, sides, closed), P = g.attributes.position, p = V(0, 0, 0), near = [];
    for (let i = 0; i * (sides + 1) < P.count; i++) {
      p.set(0, 0, 0); for (let j = 0; j < sides; j++) p.add(V(0, 0, 0).fromBufferAttribute(P, i * (sides + 1) + j)); p.divideScalar(sides);
      let k = 0; pts.forEach((q, m) => { if (q.distanceToSquared(p) < pts[k].distanceToSquared(p)) k = m; });
      near.push(k);
    }
    return bind(g, (i) => shares[near[Math.floor(i / (sides + 1))]], mat);
  };
  /* the rolled edge of a garment, at v */
  const hem = (on, by, v, r, mat, { n = 48, round = false, tent } = {}) => { const us = Array.from({ length: round ? n : n + 1 }, (_, i) => i / n), m = cord(us.map((u) => on(u, v)), us.map((u) => by(u, v)), r, mat, { closed: round }); if (tent) m.userData.tent = tent; return m; };
  return { at, wear, cord, hem, bind };
}

/* A garment over the shoulders is drawn as it lies when the arms hang down,
   and she is made with them straight out. This takes a point back from the one
   to the other, given how much of it goes with an arm */
const DROP = 1.17;      // how far down the arms hang, radians
export const lift = (joint) => (p, arm) => {
  if (arm < 1e-3) return p;
  const s = sign(p.x), c = cos(DROP) - 1, d = sin(DROP) * s, J = V(joint.x * s, joint.y, joint.z);
  // p = (1 - arm) q + arm (J + R (q - J)), solved for q
  const x = p.x - J.x, y = p.y - J.y, A = 1 + arm * c, B = arm * d, D = A * A + B * B;
  return V(J.x + (A * x - B * y) / D, J.y + (B * x + A * y) / D, p.z);
};

/* the mantle that goes with her hood, from her neck out over the shoulders.
   th is round from the front to her left, v from the neck to the hem */
export const mantleOf = () => {
  const arm = (th, v) => 0.82 * ease(0.3, 1, abs(sin(th))) * ease(0.22, 0.92, v), clav = (th, v) => 0.6 * ease(0.35, 0.9, abs(sin(th))) * ease(0.05, 0.4, v);
  const at = (th, v, off = 0) => {
    const s = sin(th), c = cos(th), side = abs(s), phi = v * mix(1.72, 1.98, side), far = 1 / pow(pow(side / 0.28, 3) + pow(abs(c) / (c > 0 ? 0.186 : 0.16), 3), 1 / 3);
    // a few heavy folds that open toward the hem, none of them alike
    const fall = pow(v, 1.7), fold = fall * (0.0085 * sin(th * 7 + 0.7) + 0.005 * sin(th * 11 + 2.1)) * mix(1, 0.6, side);
    const r = 0.076 + (far - 0.076) * pow(sin(min(phi, 1.72)), 0.92) + fold + off * sin(min(phi, PI / 2));
    return V(s * r, 1.566 - (1 - cos(phi)) * mix(0.172, 0.166, side) + 0.006 * fall * sin(th * 5 + 1) + off * cos(phi), -0.036 + 0.006 * v + c * r);
  };
  return { at, by: (th, v) => { const a = arm(th, v), k = clav(th, v) * (1 - a), S = sin(th) > 0 ? "l" : "r"; return [[`upperarm_${S}`, a], [`clavicle_${S}`, k], ["spine_03", 1 - a - k]]; }, arm };
};

/* ------------------------------------------------------------ needlework */

/* cloth with a deep border along its foot, in pale gold thread: tulips, a
   vine curling between each two of them, and shoots that climb out of it.
   sides: a narrow one up both edges as well, and front: one up each side of the middle */
export function stitched({ field, dark, thread = THREAD, w = 1024, h = 512, deep = 110, sides = 0, front = 0, n = 6, climb = 1, seed = 1, folds }) {
  const rnd = seeded(seed);
  return texture(canvas(w, h, (x) => {
    x.fillStyle = field; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w / 3; i++) { x.fillStyle = rnd() > 0.5 ? "rgba(255,240,200,0.02)" : "rgba(0,0,0,0.05)"; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 60 + rnd() * h * 0.4); }
    x.fillStyle = dark; x.fillRect(0, h - deep, w, deep);
    if (sides) { x.fillRect(0, 0, sides, h); x.fillRect(w - sides, 0, sides, h); }
    if (front) x.fillRect(w / 2 - front, 0, front * 2, h);
    x.fillStyle = x.strokeStyle = thread;
    x.fillRect(0, h - deep, w, 5); x.fillRect(0, h - 11, w, 11);
    const step = (w - sides * 2) / n, s = deep * 0.27;
    for (let i = 0; i < n; i++) {
      const cx = sides + (i + 0.5) * step, cy = h - deep * 0.5;
      crest(x, cx, cy + s * 0.25, s);
      if (sides && i === n - 1) continue;
      for (const d of [1, -1]) scroll(x, cx + step * 0.5 + d * step * 0.015, cy + d * deep * 0.09, d > 0 ? 0.3 : PI + 0.3, deep * 0.3, -1, 1);
    }
    for (let i = 0; i < n * 2 * climb; i++) { const cx = sides + (i + 0.5) * step / 2; scroll(x, cx, h - deep, -1.57 + (i % 2 ? 0.5 : -0.5), deep * (i % 2 ? 0.2 : 0.27), i % 2 ? 1 : -1, 1); }
    if (sides) for (const m of [0, 1]) {
      x.save(); x.translate(m ? w : 0, 0); x.scale(m ? -1 : 1, 1); x.rotate(PI / 2);
      border(x, 0, -sides + 7, h - deep, sides - 14); x.restore();
      x.fillRect(m ? w - sides : sides - 4, 0, 4, h - deep); x.fillRect(m ? w - 8 : 0, 0, 8, h);
    }
    if (front) {
      for (const d of [1, -1]) {
        x.save(); x.translate(w / 2, 0); x.scale(d, 1); x.rotate(PI / 2); border(x, 0, -front + 7, h - deep, front - 14); x.restore();
        x.fillRect(w / 2 + d * front - 2, 0, 4, h - deep); x.fillRect(w / 2 + d * 7 - 3, 0, 6, h);
      }
      x.fillStyle = "#080a0c"; x.fillRect(w / 2 - 4, 0, 8, h);      // where it closes
    }
    folds?.(x, w, h);
  }));
}

/* one colour, and what lays the folds in it, from drapery.js */
const plain = (field, w, h, folds) => texture(canvas(w, h, (x) => { x.fillStyle = new THREE.Color(field).getStyle(); x.fillRect(0, 0, w, h); folds(x, w, h); }));

/* a tulip between two scrolls, for tooling in leather */
const tooled = (x, cx, cy, s, tall = 1) => { x.save(); x.translate(cx, cy); x.scale(1, tall); crest(x, 0, 0, s); for (const d of [1, -1]) { const a = (t) => (d > 0 ? t : PI - t); scroll(x, d * s * 0.25, s * 0.5, a(-0.5), s * 0.8, -d, 1); } x.restore(); };

/* ------------------------------------------------------------------ gear */

const lathe = (pts, mat, n = 24) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), mat);
const tube = (pts, r, mat, { closed = false, n = 60, sides = 7 } = {}) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, sides, closed), mat);

/* her bow, strung: her fist at the origin, the limbs along y, its back toward
   +z and the string toward her. The limbs bend back and curl forward again at
   the tips, with vines cut into them the whole way */
const LIMB = new THREE.CatmullRomCurve3([[0, 0.012], [0.07, 0.014], [0.16, 0.004], [0.28, -0.032], [0.4, -0.082], [0.51, -0.126], [0.59, -0.146], [0.65, -0.142], [0.695, -0.116], [0.715, -0.08]].map(([y, z]) => V(0, y, z)));
export const NOCK = { y: 0.612, z: -0.152 };
function bow(m, strung = true) {
  const g = new THREE.Group(), stave = new THREE.Group();
  stave.name = "blade"; g.add(stave);
  for (const s of [1, -1]) {
    const f = (u, v) => {
      const p = LIMB.getPointAt(v), d = LIMB.getTangentAt(v), th = u * 2 * PI, out = V(0, d.z, -d.y).negate();      // out is toward the back of it
      const wide = mix(0.026, 0.0125, pow(v, 0.9)) + 0.006 * bump(v - 0.2, 0.1), thick = mix(0.0205, 0.0105, pow(v, 0.8)) + 0.006 * bump(v - 0.25, 0.14), n = 2.7, r = pow(pow(abs(sin(th)), n) + pow(abs(cos(th)), n), -1 / n);
      p.x += sin(th) * r * wide; p.addScaledVector(out, cos(th) * r * thick);
      return V(p.x, p.y * s, p.z);
    };
    stave.add(new THREE.Mesh(sheet(s > 0 ? f : (u, v) => f(1 - u, v), 18, 70, 0.0002), m.carved));
    // a leaf of pale gold on each tip, and a ring where the string is made fast
    const on = (t, k = 0) => { const p = LIMB.getPointAt(t); return V(p.x, p.y * s, p.z + k); };
    stave.add(tube([on(0.94), on(0.97), on(1), V(0, 0.722 * s, -0.052)], 0.0135, m.gold, { n: 14, sides: 9 }));
    for (const t of [0.785, 0.8, 0.095]) { const p = on(t), r = new THREE.Mesh(new THREE.TorusGeometry(t < 0.2 ? 0.0275 : 0.0165, 0.0048, 7, 20), m.gold), d = LIMB.getTangentAt(t); r.position.copy(p); r.quaternion.setFromUnitVectors(V(0, 0, 1), V(0, d.y * s, d.z)); stave.add(r); }
  }
  stave.add(tube([V(0, -0.062, 0.013), V(0, -0.02, 0.011), V(0, 0.02, 0.011), V(0, 0.062, 0.013)], 0.0265, m.grip, { n: 20, sides: 12 }));
  for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0268, 0.0022, 5, 18), m.hide); r.position.set(0, -0.051 + i * 0.017, 0.012); r.rotation.x = PI / 2 + 0.22; stave.add(r); }
  // in her hand it has one that moves; see archery.js
  if (strung) g.add(tube([V(0, NOCK.y, NOCK.z), V(0, 0, NOCK.z - 0.002), V(0, -NOCK.y, NOCK.z)], 0.0034, m.string, { n: 24, sides: 5 }));
  return g;
}

/* an arrow, its nock at the origin and its point along +y */
export function arrow(m, { long = 0.72, spin = 0 } = {}) {
  const g = new THREE.Group();
  g.add(lathe([[0.0036, 0], [0.0036, long]], m.shaft, 8), lathe([[0.001, -0.012], [0.0052, -0.008], [0.0052, 0.012], [0.0036, 0.018]], m.gold, 8), lathe([[0.0036, long - 0.004], [0.0135, long + 0.008], [0.0002, long + 0.06]], m.steel, 4));
  for (let k = 0; k < 3; k++) {
    const vane = sheet((u, v) => { const wide = 0.0235 * pow(sin(pow(1 - v, 0.6) * PI * 0.94 + 0.1), 0.6) + 0.002; return V(0.003 + wide * u, 0.028 + 0.135 * v - 0.016 * u + 0.002 * sin(v * 40) * u, 0.0007 * sin(v * 9)); }, 4, 26, 0.0014), f = new THREE.Mesh(vane, k ? m.feather : m.feather2);
    f.rotation.y = spin + k * PI * 2 / 3; g.add(f);
  }
  return g;
}

/* her quiver, its mouth at +y */
const DEEP = 0.46;
function quiver(m) {
  const g = new THREE.Group(), r = (y) => mix(0.043, 0.06, ease(0, DEEP, y)) , flat = 0.8;
  const body = lathe([[0.001, 0.004], [0.03, 0], [0.042, 0.012], ...Array.from({ length: 16 }, (_, i) => { const y = 0.02 + i / 15 * (DEEP - 0.02); return [r(y), y]; }), [0.052, DEEP], [0.05, DEEP - 0.05]], m.tooled, 32);
  body.rotation.y = PI; g.add(body);      // its seam to the back
  const ring = (y, wide, mat, out = 0.002) => g.add(lathe([[r(y) + out - 0.003, y - wide / 2], [r(y) + out + 0.002, y - wide / 2 + 0.003], [r(y) + out + 0.002, y + wide / 2 - 0.003], [r(y) + out - 0.003, y + wide / 2]], mat, 32));
  ring(DEEP - 0.018, 0.036, m.gold); ring(DEEP - 0.062, 0.014, m.hide); ring(0.13, 0.026, m.hide); ring(0.03, 0.03, m.gold);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.052, 24), m.dark); mouth.position.y = DEEP - 0.04; mouth.rotation.x = -PI / 2; g.add(mouth);
  g.scale.z = flat;
  const out = new THREE.Group(), rnd = seeded(12);
  out.add(g);
  for (const [x, z] of [[-0.026, 0.012], [0.004, 0.02], [0.03, 0.008], [-0.012, -0.014], [0.018, -0.018]]) { const a = arrow(m, { long: 0.2, spin: rnd() * 2 }); a.position.set(x, DEEP + 0.165 + rnd() * 0.035, z); a.rotation.set(PI + (rnd() - 0.5) * 0.06, 0, (rnd() - 0.5) * 0.12 - x * 1.6); out.add(a); }
  return out;
}

/* the guard on her bow arm, wrist at the bottom, its closed side toward +z and laced behind. It is made along y and laid on the arm afterwards */
const GUARD = [0.105, -0.085];      // from the middle of the forearm, up toward the elbow and down toward the wrist
export const guardOf = (off = 0) => (u, v) => {
  const th = (u - 0.5) * 2 * 2.55, y = mix(GUARD[0] + 0.02 * bump(th, 0.7), GUARD[1] - 0.012 * bump(th, 0.6), v), r = mix(0.053, 0.04, ease(0, 0.9, v)) + 0.004 * bump(v, 0.1) + off;
  return V(sin(th) * r, y, cos(th) * r);
};

/* -------------------------------------------------------------- dressing */

export const nessa = {
  skin: 0xd8ab8c, skinShade: 0x6b3f48,
  dye: { cloth: COAT, leather: LEATHER, metal: 0x8a8a80 },
  build: [0.86, 1.03, 0.88], head: 1.03,
  thick: { hand: 0.82 },
  // at her ease, the bow before her and low: ARCHER.rest in archery.js, as it is on her
  stance: { from: "Idle_Loop", turn: -0.5, arm: {
    upperarm_l: [-0.2809, 0.4785, -0.4063, 0.726], lowerarm_l: [0.3574, -0.1444, -0.056, 0.921], hand_l: [0.046, -0.157, -0.0756, 0.9836],
    upperarm_r: [-0.3212, 0.7453, -0.5758, -0.0995], lowerarm_r: [0.2989, 0.052, 0.0163, 0.9527], hand_r: [0, 0.0545, 0, 0.9985],
  } },
  brace: { arm: {}, lean: 0.04 },      // her arms draw the bow meanwhile, see shoot() in view/inked/moves.js
  chin: -0.05,
  dress(f, { ink, parts, bones }) {
    // a woman's shoulders are nearer together than those of the body she is made from
    for (const s of ["l", "r"]) bones[`upperarm_${s}`].position.multiplyScalar(0.78);
    f.rig.updateMatrixWorld(true);
    const { at, wear, cord, hem } = tailor(f, bones), cloth = (o) => ink({ kind: "cloth", ...o }), steel = (o) => ink({ kind: "metal", lit: true, color: STEEL, gilt: 0xc2a25a, gloss: 1.1, wash: 0.022, ...o });
    const m = {
      coat: cloth({ color: COAT }), under: cloth({ color: 0x2a2226 }), leather: cloth({ matter: "leather", color: LEATHER }), hide: cloth({ matter: "leather", color: HIDE }), dark: cloth({ matter: "leather", color: 0x1c1412 }), wine: cloth({ color: WINE }),
      gold: ink({ kind: "metal", matter: "brass", lit: true, color: GOLD }), steel: steel(), thread: cloth({ matter: "silk", color: THREAD }), lace: cloth({ color: 0xa8905c }), stone: ink({ kind: "metal", matter: "glass", lit: true, color: STONE, gloss: 1.5 }),
    };
    // of that body only the hands are left, in gloves
    const wrist = abs(at("hand_l").x) - 0.02;
    for (const [n, o] of Object.entries(parts)) { o.visible = /_Arms_[12]$/.test(n); if (/_Arms_1$/.test(n)) cut(o, (p) => abs(p.x) > wrist); if (o.visible) o.material = m.hide; }

    /* the head and her hair */
    const head = at("Head"), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const fit = fitted(moods.calm, head, SKULL), { head: skull, face } = carve({ at: head, skin: SKIN, ink: "#1d1210", moods, make: (map, crease) => pale({ map, crease }) });
    f.bolt("Head", skull);
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: head, make: (map) => pale({ map }), skin: SKIN, nape: 0.016, tuck: 0.003, girth: 1.05, soft: true, of: skull }));
    const hair = ink({ kind: "hair", loose: true, color: HAIR, shade: 0x3a2440 });
    const knot = fit(crown(TIE, 0.021)), grows = growth({ fit, line: LINE, thick: 0.0085 }); f.bolt("Head", grows.shell(hair));
    f.cloths.push(f.hair = new Hair({ bone: bones.Head, neck: bones.neck_01, collar: { y: 1.48, z: -0.02, h: 0.1 }, face, material: hair, locks: swept(grows, knot, fit), skull: fit.skull }));
    const rise = [[0, 0], [0.006, -0.019], [-0.004, -0.039], [-0.027, -0.056], [-0.064, -0.066], [-0.115, -0.07]].map(([y, z]) => V(0, y, z).add(knot));
    for (let i = 1; i <= 12; i++) rise.push(V(0, rise[5].y - i * 0.056, rise[5].z - 0.002 * i));
    f.cloths.push(new Ponytail({ bone: bones.Head, path: rise, radius: (t) => 0.016 + 0.017 * ease(0, 0.1, t) + 0.04 * ease(0.1, 0.42, t) - 0.034 * ease(0.6, 1, t), flat: 0.8, wind: 0.8, curl: 0.04, bow: 0.034, material: hair,
      back: [[bones.pelvis, 0.2], [bones.spine_01, 0.17], [bones.spine_03, 0.175], [bones.neck_01, 0.115]] }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.0062, 8, 28), m.gold); ring.quaternion.setFromUnitVectors(V(0, 0, 1), V(0, 0.55, -0.83).normalize()); f.bolt("Head", ring, knot.x, knot.y + 0.006, knot.z - 0.006);
    // a drop of green glass at each ear
    for (const s of [1, -1]) {
      const g = new THREE.Group(), hook = new THREE.Mesh(new THREE.TorusGeometry(0.0062, 0.0013, 6, 16), m.gold), cup = lathe([[0.0008, 0.006], [0.0036, 0], [0.0042, -0.004]], m.gold, 10), drop = lathe([[0.0002, -0.003], [0.0042, -0.006], [0.0052, -0.014], [0.0038, -0.024], [0.0002, -0.034]], m.stone, 12);
      hook.rotation.y = PI / 2; cup.position.y = drop.position.y = -0.0105; g.add(hook, cup, drop); f.bolt("Head", g, s * 0.0795, head.y + 0.046, head.z - 0.013);
    }

    /* her collar: it stands to her jaw, and is closed with a stone at the throat */
    const round = (u) => (u - 0.5) * 2 * PI - PI;      // its seam is behind
    const collar = (u, v) => { const th = round(u), c = cos(th), k = ease(0, 0.85, v); return V(sin(th) * mix(0.081, 0.0615, k), mix(1.5 - 0.012 * c, 1.586 - 0.008 * c, v), mix(-0.032, -0.0245, k) + c * mix(0.086, 0.0735, k)); };
    const stands = (u, v) => collar(u, 1 - v), neckline = (u, v) => [["neck_01", mix(0.75, 0.3, v)], ["spine_03", mix(0.25, 0.7, v)]];
    wear(stands, neckline, cloth({ matter: "cloth", leaf: true, color: COAT, gilt: 0xb99a58, gild: gilding((x, w, h) => { for (let i = 0; i < 12; i++) scroll(x, (i + 0.4) * w / 12, h * 0.2, i % 2 ? 0.5 : -0.5, 17, i % 2 ? 1 : -1, 1); }) }), { nu: 60, nv: 10, thick: 0.0035, round: true });
    hem(stands, neckline, 0, 0.0034, m.gold, { n: 56, round: true });
    { const o = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 14, 10), m.stone), r = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0032, 7, 20), m.gold), g = new THREE.Group(), p = trunk(0, 1.468, 0.024); o.scale.z = 0.5; g.add(o, r); g.rotation.x = -0.35; f.bolt("spine_03", g, p.x, p.y, p.z); }

    /* the coat: its body, its sleeves, and its skirts to the calf. Where there is steel over it, it lies closer to her, and bends as that does. So does all else
       that is under the steel: a breastplate is stiff, and only gives a little at her waist */
    const facing = (th) => Math.atan2(sin(th), cos(th)), top = (th) => 1.474 - 0.016 * bump(th, 0.35) - 0.115 * bump(abs(th) - 1.6, 0.6) - 0.012 * bump(abs(th) - PI, 0.8), foot = (th) => 1.238 - 0.062 * bump(th, 0.34) - 0.03 * bump(abs(th) - PI, 0.5);      // of the breastplate
    const low = (th) => 1.448 - 0.036 * bump(th, 0.55) + 0.034 * bump(abs(th) - 1.57, 0.5);      // and of the gorget
    const under = (th, y) => max(ease(foot(th) - 0.004, foot(th) + 0.014, y) * ease(top(th) - 0.004, top(th) - 0.02, y), ease(low(th) + 0.002, low(th) + 0.018, y));
    const bends = (y) => { const k = ease(1.19, 1.33, y), w = ease(1.15, 1.2, y); return upright(y).map(([b, s]) => [b, s * (1 - w) + w * (b === "spine_03" ? 0.12 + 0.88 * k : b === "spine_02" ? 0.88 * (1 - k) : 0)]); };
    const coat = (u, v) => { const th = round(u), y = mix(1.565, 1.0, v); return trunk(th, y, -0.012 * under(facing(th), y)); }, spines = (u, v) => bends(mix(1.565, 1.0, v));
    wear(coat, spines, m.coat, { nu: 72, nv: 44, thick: 0, round: true });
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", J = at(`upperarm_${S}`), W = at(`hand_${S}`), end = W.x - s * 0.012, x0 = J.x - s * 0.062, own = () => [[`lowerarm_${S}`, 1]];
      const thick = through([[-0.07, 0.05], [-0.02, 0.06], [0.03, 0.0635], [0.09, 0.057], [0.17, 0.047], [0.25, 0.046], [0.31, 0.0455], [0.4, 0.037], [0.5, 0.032]]);
      const sleeve = (u, v) => {
        const th = s * u * 2 * PI, x = mix(x0, end, v), t = (x - J.x) * s, elbow = 0.251;
        // fuller at the shoulder, where it is gathered, and close to the arm from there on
        const r = thick(t) - (s > 0 ? 0.007 * ease(0.265, 0.31, t) : 0) + 0.0032 * sin(th * 9 + t * 8) * bump(t - 0.05, 0.05) + 0.0032 * sin(t * 150 + 1.6 * cos(th)) * bump(t - elbow, 0.04);
        return V(x, J.y + cos(th) * r * 1.03 - 0.004 * ease(0, 0.1, t), mix(J.z, W.z, ease(0, 0.49, t)) - 0.004 * bump(t - elbow, 0.1) + sin(th) * r);
      };
      const by = (u, v) => { const t = (mix(x0, end, v) - J.x) * s, a = ease(0.215, 0.285, t), c = 1 - ease(-0.05, 0.045, t); return [[`clavicle_${S}`, c * 0.7], [`upperarm_${S}`, (1 - c * 0.7) * (1 - a)], [`lowerarm_${S}`, a]]; };
      wear(sleeve, by, cloth({ map: plain(COAT, 512, 512, (x, w, h) => rucked(x, w, h, { at: 0.54, n: 11, seed: 4 + s })) }), { nu: 32, nv: 60, thick: 0, round: true });
      if (s < 0) {   // a cuff of leather on the arm that draws. The other has the guard
        const cuff = (u, v) => { const th = u * 2 * PI, x = W.x - s * mix(0.115, -0.006, v) + s * -0.018 * pow(max(0, cos(th)), 2) * (1 - v), t = (x - J.x) * s, r = thick(t) + 0.005 + 0.003 * bump(v, 0.15); return V(x, W.y + cos(th) * r, W.z + sin(th) * r); };
        wear(cuff, own, m.leather, { nu: 32, nv: 12, thick: 0.003, round: true });
        for (const v of [0, 1]) hem(cuff, own, v, 0.0032, m.gold, { n: 28, round: true });
      }
    }
    // they are sewn all round, to the foot of the leather that is over them, short enough in front for a long step and longer behind
    f.cloths.push(skirt({ bones, trunk, top: (th) => mix(1.0, 0.975 - 0.014 * cos(th), ease(0.24, 0.45, abs(th))), foot: (th) => 0.36 - 0.1 * pow(0.5 - 0.5 * cos(th), 1.5), wide: 0.262, deep: 0.25, back: 0.3, rows: 13, scale: 1.02, pleats: [11, 0.024], wind: 0.45,
      material: cloth({ matter: "cloth", thread: true, map: stitched({ field: COAT, dark: DUSK, w: 2048, h: 896, deep: 150, front: 60, n: 12, seed: 5, folds: (x, w, h) => hanging(x, w, h, { n: 14, seed: 10 }) }), lining: WINE }) }));

    /* over it a waist of leather, laced in front, and a breastplate that comes down to a point on it */
    const waist = (u, v) => { const th0 = (u - 0.5) * 2, y = mix(1.255 - 0.054 * bump(1 - abs(th0), 0.16), 0.968 + 0.014 * cos(th0 * PI), v), open = 0.085 + 0.2 * ease(1.05, 0.97, y); const th = mix(open, 2 * PI - open, u); return trunk(th, y, 0.0065 - 0.012 * under(facing(th), y) + 0.011 * ease(1.0, 0.965, y)); }, bodice = (u, v) => bends(waist(u, v).y);
    wear((u, v) => { const y = mix(1.2, 1.0, v); return trunk((u - 0.5) * 0.7, y, 0.0025 - 0.012 * ease(1.165, 1.19, y)); }, (u, v) => bends(mix(1.2, 1.0, v)), m.wine, { nu: 8, nv: 14, thick: 0 });
    wear(waist, bodice, cloth({ matter: "leather", leaf: true, color: LEATHER, gilt: 0x8a7040, gild: gilding((x, w, h) => {
      x.lineWidth = 3; for (const k of [0.13, 0.27, 0.42, 0.58, 0.73, 0.87]) { x.beginPath(); x.moveTo(w * k, 0); x.bezierCurveTo(w * (k + (k < 0.5 ? 0.012 : -0.012)), h * 0.4, w * (k + (k < 0.5 ? 0.012 : -0.012)), h * 0.6, w * k, h); x.stroke(); }
      for (const s of [0.07, 0.93]) tooled(x, w * s, h * 0.72, w * 0.026, 1.7);
    }, 1024) }), { nu: 90, nv: 36, thick: 0.005 });
    for (const side of [0, 1]) { const vs = Array.from({ length: 30 }, (_, i) => i / 29); cord(vs.map((v) => waist(side, v)), vs.map((v) => bodice(side, v)), 0.0042, m.hide, { n: 60 }); }
    hem(waist, bodice, 1, 0.0042, m.gold, { n: 80 });
    for (let i = 0; i < 5; i++) {      // laces, crossing
      const hi = 1.173 - i * 0.027, lo = hi - 0.027, on = (y, s) => trunk(s * 0.115, y, 0.0125);
      for (const s of [1, -1]) { const a = on(hi, s), b = on(lo, -s), c = a.clone().lerp(b, 0.5); c.z += 0.003 + (s > 0 ? 0.003 : 0); cord([a, c, b], [bends(hi), bends((hi + lo) / 2), bends(lo)], 0.0028, m.lace, { n: 10 }); }
    }
    const cuirass = (u, v) => { const th = round(u), t = facing(th), y = mix(top(t), foot(t), v); return trunk(th, y, 0.0125 - 0.007 * pow(1 - v, 4) + 0.004 * bump(t, 0.05) + 0.007 * v * v * cos(t) ** 2); }, holds = (u, v) => bends(cuirass(u, v).y);
    const chased = (x, w, h) => { for (const o of [0, w]) {      // her front is at the two ends of it
      x.save(); x.scale(1, 3.4); const y = h / 3.4; crest(x, o, y * 0.4, w * 0.046);
      for (const d of [1, -1]) for (const [dx, at, a, k] of [[0.012, 0.62, -0.35, 0.046], [0.05, 0.42, 0.35, 0.042], [0.092, 0.54, -0.4, 0.038], [0.128, 0.38, 0.3, 0.03], [0.02, 0.8, -0.2, 0.034]]) scroll(x, o + d * w * dx, y * at, d > 0 ? a : PI - a, w * k, d * (a < 0 ? 1 : -1), 1);
      x.restore();
    } };
    wear(cuirass, holds, steel({ gild: gilding(chased, 2048) }), { nu: 110, nv: 26, thick: 0.005, round: true });
    hem(cuirass, holds, 1, 0.0046, m.gold, { n: 100, round: true });
    for (const o of [0.25, 0.75]) { const us = Array.from({ length: 31 }, (_, i) => o + (i / 30 - 0.5) * 0.27); cord(us.map((u) => cuirass(u, 0)), us.map((u) => holds(u, 0)), 0.0046, m.gold, { n: 60 }); }      // the rest of that edge is under the gorget
    // and a gorget above it, from the foot of her collar to where the breastplate begins
    const gorget = (u, v) => { const th = round(u), t = facing(th), y = mix(1.548 - 0.012 * cos(t), low(t), v); return trunk(th, y, 0.007 + 0.013 * v + 0.0125 * (1 - v) * pow(max(0, cos(t)), 0.8)); }, rides = (u, v) => [["spine_03", mix(0.75, 1, v)], ["neck_01", mix(0.25, 0, v)]];
    wear(gorget, rides, steel({ gild: gilding((x, w, h) => { x.save(); x.scale(1, 2.4); for (const o of [0, w]) for (const d of [1, -1]) for (const [dx, a, k] of [[0.04, -0.5, 0.04], [0.095, 0.5, 0.036], [0.145, -0.5, 0.03]]) scroll(x, o + d * w * dx, h * (a < 0 ? 0.25 : 0.2), d > 0 ? a : PI - a, w * k, d * (a < 0 ? 1 : -1), 1); x.restore(); }, 2048) }), { nu: 90, nv: 14, thick: 0.004, round: true });
    for (const v of [0, 1]) hem(gorget, rides, v, 0.0042, m.gold, { n: 90, round: true });

    /* plates on her shoulders, three on the arm that holds the bow and two on the other. They are drawn as they lie
       when her arms hang: a cap over the joint, and narrower ones below it that go round the arm, each with a point */
    const down = lift(at("upperarm_l"));
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", J = at(`upperarm_${S}`), big = s > 0 ? 1.06 : 1;
      const lame = (k) => {
        const on = (u, v) => {
          const th = (u - 0.5) * 2 * mix(1.3, 1.15, k / 2) * s, c = cos(th), tip = pow(max(0, c), 2.5), R = 0.081 * big;
          if (!k) { const ph = mix(-0.62, 1.32 + 0.34 * tip, v); return V(J.x + s * (R * pow(c, 0.7) * sin(ph) + 0.004 + 0.012 * v * v * tip), J.y + R * pow(c, 0.7) * cos(ph) * 0.98 - 0.006, J.z + R * sin(th) * 1.04); }
          const r = (0.0845 - 0.0035 * k + 0.008 * v) * big;
          const low = big * (0.034 * k - 0.024 + v * (0.036 + 0.022 * tip)) - 0.02 * (1 - c);
          return V(J.x + s * (r * c + low / Math.tan(DROP)), J.y - low, J.z + r * sin(th));      // the arm hangs a little out from her side, and they go with it
        }, held = k ? 1 : 0.66;
        return [(u, v) => down(on(u, v), held), () => [[`upperarm_${S}`, held], [`clavicle_${S}`, 1 - held]]];
      };
      for (let k = s > 0 ? 2 : 1; k >= 0; k--) {
        const [on, by] = lame(k), edge = Array.from({ length: 31 }, (_, i) => i / 30);
        wear(on, by, k ? m.steel : steel({ gild: gilding((x, w, h) => { x.save(); x.translate(w / 2, h * 0.62); x.rotate(PI); x.translate(-w / 2, -h * 0.62); tooled(x, w * 0.5, h * 0.62, w * 0.12, 1.1); x.restore(); for (const d of [1, -1]) scroll(x, w * (0.5 + d * 0.16), h * 0.8, d > 0 ? -0.5 : PI + 0.5, w * 0.11, d, 1); }) }), { nu: 30, nv: k ? 6 : 16, thick: 0.004 });
        for (const v of k ? [1] : [0, 1]) cord(edge.map((u) => on(u, v)), edge.map(by), 0.0042, m.gold, { n: 60 });
      }
    }

    /* the belts: one at her waist, and one that hangs from it aslant to carry the quiver */
    const belt = (y0, y1, off, slope = 0) => [(u, v) => { const th = round(u); return trunk(th, mix(y0, y1, v) + slope * sin(th), off); }, (u, v) => upright(mix(y0, y1, v))];
    const [sash, about] = belt(1.082, 1.05, 0.0135), [slung] = belt(1.018, 0.992, 0.019, 0.045);
    wear(sash, about, m.hide, { nu: 70, nv: 4, thick: 0.004, round: true });
    wear(slung, () => [["pelvis", 1]], m.leather, { nu: 70, nv: 4, thick: 0.004, round: true });
    for (const v of [0, 1]) hem(slung, () => [["pelvis", 1]], v, 0.0022, m.gold, { n: 70, round: true });
    const buckle = new THREE.Group(), frame = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0052, 6, 4), m.gold); frame.rotation.z = PI / 4;
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 14, 10), m.stone); gem.scale.z = 0.5; buckle.add(frame, gem);
    f.bolt("spine_01", buckle, 0, 1.066, trunk(0, 1.066, 0.021).z);

    /* close dark hose, and boots over the knee that rise to a point there */
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", H = at(`thigh_${S}`), K = at(`calf_${S}`), A = at(`foot_${S}`), low = 0.06;
      const axis = (y) => V(mix(K.x, H.x, ease(K.y, H.y, y)), y, mix(mix(A.z + 0.004, K.z - 0.004, ease(0.08, 0.52, y)), H.z + 0.004, ease(0.56, 0.9, y)));
      const calf = through([[0.05, 0.044], [0.09, 0.041], [0.14, 0.0425], [0.22, 0.052], [0.32, 0.0625], [0.4, 0.0635], [0.47, 0.0595], [0.54, 0.0625], [0.6, 0.066], [0.7, 0.075], [0.8, 0.082], [0.93, 0.08]]);
      const by = (y) => { const k = ease(0.13, 0.06, y), t = ease(0.5, 0.585, y); return [[`thigh_${S}`, t], [`calf_${S}`, (1 - t) * (1 - k)], [`foot_${S}`, k]]; };
      const tube = (off, y0, y1, wrinkles = 0) => (u, v) => {
        const th = u * 2 * PI * s, y = typeof y0 === "function" ? mix(y0(th), y1, v) : mix(y0, y1, v), back = max(0, -cos(th)), front = max(0, cos(th)), c = axis(y);
        const r = calf(y) + off + 0.009 * back * bump(y - 0.34, 0.1) + 0.005 * front * bump(y - 0.535, 0.045) + wrinkles * 0.003 * sin(y * 175 + 2 * sin(th + 0.5)) * bump(y - 0.115, 0.035);
        return V(c.x + sin(th) * r, y, c.z + cos(th) * r * mix(1.05, 1.02, ease(0.5, 0.8, y)));
      }, share = (on) => (u, v) => by(on(u, v).y);
      // drawn in toward the hip, where only the skirt is ever seen, or the top of it comes out over her belt when she lifts the knee
      const leg = tube(0, 0.92, 0.5), hose = (u, v) => { const p = leg(u, v), c = axis(p.y); return p.lerp(c, 0.68 * ease(0.66, 0.86, p.y)); };
      wear(hose, share(hose), m.under, { nu: 30, nv: 26, thick: 0, round: true });
      const peak = (th) => 0.612 + 0.05 * pow(max(0, cos(th)), 3) - 0.012 * max(0, -cos(th)), shaft = tube(0.0055, peak, low, 1);
      wear(shaft, share(shaft), cloth({ matter: "leather", map: plain(HIDE, 512, 512, (x, w, h) => rucked(x, w, h, { at: 0.8, n: 8, seed: 6 + s, deep: 0.8 })) }), { nu: 40, nv: 60, thick: 0.002, round: true });
      hem(shaft, share(shaft), 0, 0.0036, m.gold, { n: 44, round: true });
      // a plate on the shin, from the knee to the instep
      const shin = (u, v) => { const th = (u - 0.5) * 1.9 * s, e = abs(u - 0.5) * 2, y = mix(0.55 - 0.035 * e * e, 0.125 + 0.05 * e * e, v), p = tube(0.0125 + 0.003 * bump(e, 0.12), y, y)(0, 0), c = axis(y), r = p.z - c.z; return V(c.x + sin(th) * r * 0.98, y, c.z + cos(th) * r); };
      const greave = plate((u, v) => shin(s > 0 ? u : 1 - u, v), { mat: steel({ gild: gilding((x, w, h) => { tooled(x, w * 0.5, h * 0.2, w * 0.13, 0.5); x.lineWidth = 6; x.beginPath(); x.moveTo(w * 0.5, h * 0.36); x.lineTo(w * 0.5, h * 0.95); x.stroke(); }) }), trim: m.gold, nu: 24, nv: 34, thick: 0.004, bead: 0.0034 }); f.bolt(`calf_${S}`, greave, 0, 0, 0);
      const cop = (u, v) => { const th = (u - 0.5) * 2.1 * s, e = abs(u - 0.5) * 2, y = mix(0.59 - 0.03 * e * e, 0.508 + 0.03 * e * e, v), c = axis(y), r = calf(y) + mix(0.009, 0.018, ease(0, 0.4, v)) + 0.004 * bump(v - 0.5, 0.35) * (1 - e * e); return V(c.x + sin(th) * r, y, c.z + cos(th) * r); };
      f.bolt(`calf_${S}`, plate((u, v) => cop(s > 0 ? u : 1 - u, v), { mat: m.steel, trim: m.gold, nu: 24, nv: 12, thick: 0.004, bead: 0.0034 }), 0, 0, 0);
      // the foot, one skin from heel to toe, narrow and with a low heel
      const sole = (u, v) => {
        const th = (u - 0.5) * PI * 1.03, zed = mix(-0.128, 0.162, v), heel = sqrt(max(0, 1 - pow(max(0, 1 - v / 0.17), 2))), toe = max(0, (v - 0.55) / 0.45);
        const wide = (0.037 + 0.006 * bump(v - 0.66, 0.2)) * sqrt(max(0.008, 1 - pow(toe, 1.7))) * mix(0.75, 1, heel), high = mix(0.112, 0.044, ease(0.2, 0.72, v)) * mix(1, 0.5, ease(0.75, 1, v)) * mix(0.72, 1, heel), x = 0.006 * s * bump(v - 0.95, 0.3);
        return V(K.x - x + sin(th) * wide, max(0.008, 0.008 + 0.02 * ease(0.62, 0.2, v) + cos(th) * high), zed);
      };
      const step = (zed) => { const k = ease(0.03, 0.085, zed); return [[`foot_${S}`, 1 - k], [`ball_${S}`, k]]; };
      wear(sole, (u, v) => step(sole(u, v).z), cloth({ matter: "leather", color: HIDE }), { nu: 26, nv: 44, thick: 0.002 });
      const slab = (u, v) => { const a = u * 2 * PI, t = (1 - cos(a)) / 2, edge = a < PI ? 1 : -1, tt = min(0.997, max(0.003, t)), p = sole(edge > 0 ? 1 : 0, tt); return V(p.x + edge * 0.001, mix(0.01 + 0.02 * ease(0.62, 0.2, tt), 0.018 * ease(0.62, 0.3, tt) * ease(0.17, 0.24, tt), v), mix(-0.129, 0.164, t)); };
      wear(slab, (u, v) => step(slab(u, v).z), m.dark, { nu: 60, nv: 2, thick: 0 });
      const spur = (u, v) => { const a = u * 2 * PI; return V(K.x + sin(a) * 0.0245, mix(0.03, 0, v), -0.095 + cos(a) * 0.029); }; wear(spur, () => [[`foot_${S}`, 1]], m.dark, { nu: 20, nv: 2, thick: 0, round: true });
    }

    /* the guard on her left forearm: along the arm, its closed side to the inside of it, where the string goes by */
    // a vine winds up each side of a limb, throwing a curl to the one hand and then to the other
    const vines = texture(canvas(512, 2048, (x, w, h) => {
      x.fillStyle = "#000"; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = "#fff"; x.lineCap = "round"; x.scale(1.06, 1);
      for (const k of [0.25, 0.75]) {
        const cx = (w / 1.06) * k, way = (y) => cx + 20 * sin(y / 62);
        x.lineWidth = 9; x.beginPath(); for (let y = 130; y < h - 230; y += 8) x.lineTo(way(y), y); x.stroke();
        for (let i = 0; i < 15; i++) { const y = 170 + i * 108, d = i % 2 ? 1 : -1; scroll(x, way(y), y, d > 0 ? 1.0 : PI - 1.0, 62 - i * 1.6, -d, 0); }
      }
    }), { srgb: false }), wood = (o) => cloth({ matter: "wood", color: WOOD, ...o });
    const gear = { gold: m.gold, hide: m.hide, dark: m.dark, carved: wood({ leaf: true, gild: vines, gilt: 0xc9ac6c }), grip: m.leather, string: cloth({ color: 0xe6dcc0 }), shaft: cloth({ matter: "wood", color: 0x8a7450 }), steel: ink({ kind: "metal", matter: "blade", lit: true, color: 0xa8b0b8 }), feather: cloth({ matter: "feather", color: 0x1f4a3c }), feather2: cloth({ matter: "feather", color: WINE }),
      tooled: cloth({ matter: "leather", leaf: true, color: WINE, gilt: 0xc9a860, gild: gilding((x, w, h) => { for (const u of [0.5, 0, 1]) { tooled(x, w * u, h * 0.36, w * 0.125, 0.62); } }, 1024) }),
      guard: cloth({ matter: "leather", leaf: true, color: LEATHER, gilt: 0xc9a860, gild: gilding((x, w, h) => tooled(x, w * 0.5, h * 0.55, w * 0.095, 1.9), 1024) }) };
    const guard = () => {
      const g = new THREE.Group(), on = guardOf();
      g.add(plate(on, { mat: gear.guard, trim: m.gold, nu: 44, nv: 20, thick: 0.004, bead: 0.0032 }));
      for (let i = 0; i < 4; i++) { const v = 0.22 + i * 0.2, a = on(0.985, v), b = on(0.015, v), c = a.clone().lerp(b, 0.5).add(V(0, -0.006, -0.012)); g.add(tube([a, c, b], 0.0024, m.lace, { n: 12, sides: 6 })); }
      return g;
    };
    const fore = at("lowerarm_l").lerp(at("hand_l"), 0.56), worn = new THREE.Group(), own = guard();
    own.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(-1, 0, 0), V(0, -1, 0)));      // its length along the arm, its face down, which is the inside once the arm is raised
    worn.add(own); f.bolt("lowerarm_l", worn, fore.x, fore.y, fore.z);

    /* the quiver at her right hip, its mouth up and behind her */
    const hip = quiver(gear), slant = V(-0.12, 0.8, -0.58).normalize(), out = V(-1, -0.1, 0.05), side = out.clone().addScaledVector(slant, -out.dot(slant)).normalize();
    hip.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(slant.clone().cross(side), slant, side));
    const hung = trunk(-1.75, 0.99, 0.05); f.bolt("pelvis", hip, hung.x - slant.x * 0.3, hung.y - slant.y * 0.3, hung.z - slant.z * 0.3);
    for (const k of [0.36, 0.2]) { const p = hung.clone().addScaledVector(slant, k - 0.3), q = trunk(-1.6 + (0.36 - k) * 2.4, 0.965, 0.016); f.bolt("pelvis", tube([q, q.clone().lerp(p, 0.5).add(V(-0.012, 0.012, 0)), p], 0.0055, m.hide, { n: 12 }), 0, 0, 0); }

    f.arm(bow(gear, false), { lean: 0.12, hand: "l" });
    f.cloths.push(f.archery = new Archery({ fighter: f, stave: f.weapon.getObjectByName("blade"), nock: NOCK, material: gear.string, arrow: () => arrow(gear), from: [bones.pelvis, slant.clone().negate()], round: 0.2 }));
    f.reach = [[0, 0.2, 0], [0, 0.7, -0.1]];
    f.gear = () => { const b = bow(gear); return { bow: b, quiver: quiver(gear), guard: guard(), arrow: arrow(gear) }; };      // by themselves, for her sheet
  },
};
