/* Kaelen's head, sculpted after the heads on his character sheet.

   It is modelled the way a sculptor builds one up: a skull, a wedge of a
   face hung on it, chin and jaw included, then brow ridge, cheekbones, nose
   and lips pressed on or scooped out, each blended into the last. form() is
   that sculpture, as a distance: how far a point is from the skin. A grid
   of rays from the middle of the head finds the surface.

   There are no lines drawn on the shape. Contours come from the ink pass in
   paint.js, which finds them for whatever angle he is seen from. Only what
   is colour and not form is painted: brows, lashes, eyes, a tint on the lips.

   He has three faces, after the three busts on the sheet: calm, eyes
   lowered, and the snarl he strikes a critical blow with. A fourth, glad, is for whoever
   has just been healed. See MOODS.

   Millimetres from the head bone: x to his left, y up, z forward. The lash
   line is at y 99, the point of the chin at -19, the crown at 199. */

import * as THREE from "three";
import { ear } from "./ear.js";
import { canvas, seeded, texture } from "./ornament.js";
import { kept } from "./tape.js";

const { abs, max, min, hypot, pow, exp, sqrt, cos, sin, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const bell = (x, w) => exp(-(x / w) * (x / w));

/* a smooth curve through [input, output] pairs */
export function through(pts) {
  const m = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  const n = pts.length, X = Float64Array.from(pts, (p) => p[0]), Y = Float64Array.from(pts, (p) => p[1]);      // it is asked for millions of times while a head is sculpted
  return (x) => {
    if (x <= X[0]) return Y[0];
    for (let i = 1; i < n; i++) if (x <= X[i]) {
      const h = X[i] - X[i - 1], t = (x - X[i - 1]) / h, u = 1 - t;
      return Y[i - 1] * (1 + 2 * t) * u * u + m[i - 1] * h * t * u * u + Y[i] * t * t * (3 - 2 * t) - m[i] * h * t * t * u;
    }
    return Y[n - 1];
  };
}

/* joining two forms, k millimetres of clay in the seam; and scooping one out of another */
const join = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const scoop = (a, b, k) => -join(-a, b, k);
const both = (a, b, k) => -join(-a, -b, k);

// sqrt here and in rod(), for hypot() is ten times as slow
const egg = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const X = (x - cx) / rx, Y = (y - cy) / ry, Z = (z - cz) / rz, U = X / rx, V = Y / ry, W = Z / rz, k0 = sqrt(X * X + Y * Y + Z * Z), k1 = sqrt(U * U + V * V + W * W);
  return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
/* a rod between two points, thicker at one end than the other */
const rod = (x, y, z, a, b, ra, rb) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  const qx = px - bx * t, qy = py - by * t, qz = pz - bz * t;
  return sqrt(qx * qx + qy * qy + qz * qz) - mix(ra, rb, t);
};

/* the face as a wedge, an ellipse at every height: half its width, and how
   far forward it comes. FORE is his profile, brow to chin, less the nose
   and lips. There are no lumps for chin or cheeks: that way the jaw is one
   clean run from the ear, and the cheek one plane down to it.
   BLUNT squares the ellipse off a touch across the eyes (2 is a true one).
   MUZZLE is how much of FORE belongs to the teeth: the front of the face is
   bowed out by that, so the mouth wraps round it and has a side. */
export const WIDE = through([[-22, 22], [-16, 29.5], [-8, 39.5], [4, 51], [15, 59], [28, 66], [45, 71.5], [62, 74.5], [84, 76], [104, 75], [122, 72], [150, 60]]);
export const FORE = through([[-24, 84], [-18, 90.5], [-12, 94.5], [-4, 96.5], [8, 97.5], [18, 98.5], [30, 100.5], [42, 100], [62, 97], [84, 93], [98, 88], [106, 87.5], [111, 89], [117, 95], [123, 97], [130, 95.5], [142, 88], [160, 68]]);
const BLUNT = through([[44, 2], [92, 2.12], [112, 2.15], [150, 2]]);
const MUZZLE = (y) => 9 * bell(y - 28, 34);
/* the lower edge of the jaw, going forward from under the ear to the chin */
export const JAW = through([[-26, 62], [-16, 43], [-4, 25], [10, 9], [28, -1], [50, -9.5], [74, -16.8], [92, -20.5]]);

/* the ridge of the nose. It meets the forehead at a point above the eyes,
   where the brow starts, and is hollowed very slightly on its way down to the
   tip. WALL is how steeply its sides fall away. */
export const RIDGE = through([[40, 128], [50, 127.4], [53.5, 126], [58, 122.6], [64, 118.6], [72, 113.8], [82, 108.3], [92, 102.9], [111, 93], [118, 89]]);
const WALL = through([[42, 1.5], [56, 1.85], [80, 1.9], [100, 1.35]]);
/* its underside, going forward from the lip to the tip: how low it is */
const KEEL = through([[94, 42.4], [102, 43], [109, 44.4], [115, 46.5], [120.8, 49.7], [125, 53.8], [128, 58.4]]);

const SKULL = [128, 2, 75, 71, 91], SOCKET = [34, 98.5, 101, 20, 9, 12], CHEEK = [32, 84, 50, 23, 30, 29];
/* a head of other measures than Kaelen's: size is how many times as wide it is,
   as long from the eyes down, as high from the eyes up, and as deep. The
   place on his that a place on it answers to. All that is sculpted, and all
   that is painted on, is worked out there */
const EYES = 99;
export const own = (m, x, y, z) => {
  if (!m.size) return [x, y, z];
  const [across, below, above, deep] = m.size, t = y - EYES, k = clamp((t + 25) / 50);
  return [x / across, EYES + t * mix(1 / below, 1 / above, k * k * (3 - 2 * k)), z / deep];
};
/* and the other way: how high above the head bone of m is what is at y on Kaelen's */
export const heightOn = (m, y) => { let h = y; if (m.size) for (let i = 0; i < 8; i++) h += y - own(m, 0, h, 0)[1]; return h; };
/* the height on Kaelen's nose of what is at y on one whose tip hangs `drop` lower */
const longer = (y, drop) => y + drop * clamp((102 - y) / 52, 0, 1.1);

function form(x, y, z, m) {
  if (m.size) [x, y, z] = own(m, x, y, z);
  const a = abs(x), r = sqrt(x * x + z * z);
  // the skull, and at the back of it the bulge that comes down to the nape
  let d = egg(a, y, z, 0, ...(m.skull ?? SKULL));
  if (m.back) d = join(d, egg(a, y, z, 0, ...m.back), 34);
  // the wedge of the face, and the plane under the jaw that cuts it off
  if (m.jaw && y < 30) y += m.jaw * clamp((30 - y) / 24) * clamp(z / 80);            // the jaw hangs from the ears, so the chin drops furthest
  const Y = clamp(y, -30, 160), n = BLUNT(Y), s = a / (r + 1e-6), c = abs(z) / (r + 1e-6);
  const teeth = z > 0 ? MUZZLE(Y) : 0;
  let face = (r - pow(pow(s / (m.wide ?? WIDE)(Y), n) + pow(c / (z > 0 ? (m.fore ?? FORE)(Y) - teeth : 34), n), -1 / n) - teeth * bell(a, 21)) * 0.88;
  face = both(face, ((m.jawline ?? JAW)(z) - y) * 0.9, 7);
  d = join(d, both(face, y - 138, 30), 16);

  if (z > 0) {
    d = join(d, rod(a, y, z, m.ridge ?? [16, 109, 86], [58, 114, 56], 4, 0), 24);     // brow ridge
    d = scoop(d, egg(a, y, z, ...(m.socket ?? SOCKET)), 10);                          // eye socket
    d = scoop(d, egg(a, y, z, 14, 101, 104, 6, 6, 8), 10);                            // the hollow by the bridge of the nose
    d = join(d, egg(a, y, z, ...(m.cheek ?? CHEEK)), 22);                             // cheekbone, a swelling and no more
    // the nose: a straight ridge, a small tip, and wings no wider than they must be
    const Yn = m.drop ? longer(y, m.drop) : y, w = m.wings ?? 14;
    let nose = (z - (m.nose ?? RIDGE)(Yn) + (m.wall ?? WALL)(Yn) * (sqrt(a * a + 7) - 2.646)) * 0.55;
    nose = join(nose, egg(a, Yn, z, w / 2, 50, 101, 4.2, 5, 7), 4);
    if (m.bulb) nose = join(nose, egg(a, Yn, z, 0, 53, 114, m.bulb, m.bulb * 0.9, m.bulb), 5);      // a fat end to it
    nose = both(nose, a - w, 5);
    nose = both(nose, (KEEL(z) - Yn) * 0.75, 3);                                  // cut off underneath, in a curve from the tip to the lip
    nose = both(nose, max((y - 116) * 0.8, 80 - z), 4);
    // softest up by the eyes, where it runs into the cheek, and next where it turns down into the lip
    d = join(d, nose, mix(mix(9, 12, clamp((56 - y) / 10) * clamp(1.5 - a / 6)), 14, clamp((y - 62) / 28) * clamp(a / 9)));
    d = scoop(d, egg(a, Yn, z, w * (4.4 / 14), 45.5, 105, 1.7, 2, 3.6), 1.5);              // nostril
    // the lips, one over the other, following the teeth back to the corners. PARTING is where they meet
    // They are rounded over the middle, or the mouth has a corner in it at three-quarter
    const b = sqrt(a * a + 49) - 7, [upper, lower] = m.lips ?? LIPS;
    d = join(d, min(rod(b, y, z, ...upper), rod(b, y, z, ...lower)), 6);
  }
  return d;
}

/* what a mood is on one side of his face: s is 1 for his left */
const sideOf = (m, s) => (s < 0 && m.right ? (m.onRight ??= { ...m, ...m.right }) : m);

const LIPS = [[[0, 32.6, 99.8], [20, 25.8, 82], 3.1, 0.6], [[0, 25.6, 98.6], [18, 24.2, 82], 3.2, 0.6]];
const PARTING = through([[0, 29.1], [4, 29.3], [14, 27.9], [27, 24.4]]);
/* the side of the nose, from the wing up into the eyebrow: how far out at each height */
const FLANK = through([[43, 8.6], [47, 10.4], [54, 10], [66, 8.6], [80, 7.8], [90, 8.4], [97, 10.6], [103, 14.5]]);

/* where the front of the nose ends and its underside begins */
const UNDERSIDE = through([[0, 49], [4, 48.4], [8, 47], [11, 45.4]]);

/* the eye is let into the skin a little, so the lid stands proud of it. Its
   corners are level: he looks down his nose at people, and from above the
   curve of the face lifts the outer ones already */
const LID = through([[19, 96.2], [27, 98.3], [38, 99.5], [51, 98.9], [63, 96.8]]);
const UNDER = through([[19, 95.8], [29, 94], [41, 93.4], [53, 94.2], [63, 96.5]]);

/* how far forward the eye comes. It is a ball, foremost at the iris, and its
   inner corner is set well back from that, or it shows white in front of the
   iris from the side */
const EYEBALL = (a, at = 40.5) => 81 + 5.6 * bell(a - at + 2.5, 7);
/* where the corners of the eye are, from the middle of his face, and where the iris is */
const SPAN = [19, 63], GAZE = [40.5, 97];

/* a woman's head, for a mood to begin with: a rounder brow, a short fine nose
   that dips a little on its way down, full cheeks and a jaw that keeps its
   width to the mouth and rounds in to a small blunt chin, set back under the lips, and eyes
   half as tall again as Kaelen's. Every one of them changes some of it */
export const WOMAN = {
  wide: through([[-24, 16], [-16, 24], [-8, 31], [4, 41], [15, 49], [28, 57], [45, 65], [62, 70.5], [84, 73.5], [104, 72], [122, 69], [150, 58]]),
  fore: through([[-24, 68], [-18, 79], [-12, 85.5], [-4, 89], [8, 91.5], [18, 93.8], [30, 97], [42, 98], [62, 96.5], [84, 93.5], [98, 90.5], [106, 91.5], [111, 93], [117, 95], [123, 95.5], [130, 93.5], [142, 86.5], [160, 67]]),
  jawline: through([[-26, 58], [-20, 43], [-12, 30], [-2, 20.5], [12, 12], [28, 4], [46, -3.8], [62, -9.4], [76, -12.7], [92, -14]]),
  nose: through([[40, 119], [50, 119], [53.5, 118.2], [58, 115.8], [64, 112.4], [72, 108.2], [82, 104], [92, 100.4], [111, 93.4], [118, 90]]),
  ridge: [16, 112, 80], wings: 9.8, flank: 0.8, bridge: 0.12, mouth: 19.5, parting: through([[0, 28.6], [4, 29], [11, 28.4], [20, 28.4]]), rouge: 0.46, blush: 0.16, notch: 0.5,
  age: [[[49, 85.5, 0.1], [45.4, 81.5, 0.5], [42.6, 77.6, 0.1]], [[54.5, 86.6, 0.1], [50.4, 82, 0.5], [47.4, 77.6, 0.1]], [[59.4, 87.4, 0.1], [55.8, 83.2, 0.45], [53.2, 79.6, 0.1]]],      // a few strokes of the pen under the eye
  lips: [[[0, 32, 97.4], [13.5, 29, 85], 3.3, 0.6], [[0, 25, 96.6], [12, 26.4, 85], 3.9, 0.6]],
};

/* what changes from one mood to the next. lid and under are the edges of the
   eye, and brow, lash and low the brush strokes round it: [x, y, half the
   width]. gape is an open mouth, its upper edge and its lower one, out to
   the CORNER of it: clenched teeth, or a shout if there is a cry, which is
   how much of the upper teeth shows then, in millimetres. age is the lines of his years. scar is one stroke, on
   the one side it is drawn on: x is not mirrored there. right is whatever is
   different on the right half of his face, for a crooked smile or one brow up.
   wide, fore, jawline, wall and profile stand in for WIDE, FORE, JAW, WALL
   and RIDGE in a head that is not Kaelen's; see carve(). So do hues, the
   colours of the iris from its rim to its lower half, freckles, how many
   there are to a cheek, flank, how wide the nose is drawn, bridge, how
   strongly, and parting and mouth, where the lips meet and how far out to
   the side they do. raise is how much higher all that is painted round the
   mouth is, for one whose lips are, and corner stands in for CORNER. nose stands in for RIDGE, and rouge is how much colour
   there is on the lips and blush how much on the cheeks. smile is how far the corners of the mouth are drawn up.
   A mood with a smile is only another painting on the clay of the lowered one, and a small one, so it costs next to nothing. */
const CORNER = 25;
export const MOODS = {
  calm: {
    lid: LID, under: UNDER,
    lash: [[18, 95.4, 0.6], [27, 98.8, 1.7], [38, 100.3, 2.5], [51, 99.8, 2.6], [61, 98, 1.6], [68, 97.2, 0.2]],
    low: [[29, 93.6, 0.1], [41, 93, 0.5], [53, 93.8, 0.8], [62, 96, 0.4]],
    crease: [[25, 101.6, 0.2], [40, 104.9, 0.5], [62, 103.2, 0.2]],                                            // the fold of the lid
    // a straight heavy bar, blunt by the nose, running out to a point
    brow: [[11, 103.2, 0.2], [13, 104, 1.9], [18, 105.6, 3.3], [29, 108.6, 3.9], [43, 111.1, 3.4], [57, 112.3, 2.1], [68, 112.1, 0.3]],
  },
  lowered: {
    shut: true, lid: LID, under: UNDER,
    lash: [[19, 95.6, 0.3], [27, 94.4, 1.3], [38, 93.4, 2], [51, 93.6, 2.2], [61, 95, 1.6], [69, 96.4, 0.2]],
    crease: [[22, 99, 0.2], [34, 99.6, 0.5], [48, 99.8, 0.6], [64, 99.2, 0.2]],
    brow: [[11, 101.8, 0.2], [13, 102.6, 1.9], [18, 104, 3.3], [29, 106.8, 3.9], [43, 109.4, 3.4], [57, 110.8, 2.1], [68, 110.8, 0.3]],
  },
  /* the brows come down on to the eyes, and the lips off the teeth */
  fierce: {
    ridge: [13, 104, 88], jaw: 7, spark: 95.9, iris: 9.4,
    lid: through([[19, 94.8], [27, 96.4], [38, 98.2], [51, 98.9], [63, 97.6]]), under: through([[19, 94.4], [29, 92.8], [41, 92.6], [53, 94], [63, 97.2]]),
    lash: [[16, 93.6, 0.5], [27, 97, 1.8], [38, 99.1, 2.6], [51, 99.9, 2.7], [61, 99, 1.8], [71, 99.6, 0.2]],
    low: [[24, 93.2, 0.2], [41, 92.2, 1.1], [53, 93.4, 1.4], [63, 96.6, 0.7]],
    brow: [[6, 97.6, 0.3], [8.5, 98.9, 2.8], [17, 101.6, 4.5], [29, 105.4, 4.7], [43, 109.9, 3.9], [57, 113.8, 2.4], [70, 116.2, 0.3]],
    lips: [[[0, 37, 99.4], [25, 27.4, 80], 2.8, 0.8], [[0, 15.4, 95.5], [24, 23.8, 79], 3.2, 0.8]],
    gape: [through([[0, 34.2], [7, 35.4], [15, 33.6], [21, 30.4], [CORNER, 26]]), through([[0, 18.4], [9, 18], [18, 19.8], [CORNER, 25.2]])],
  },
  glad: {
    smile: 0.8, shut: true, lid: LID, under: UNDER,
    lash: [[19, 95.6, 0.3], [27, 94.4, 1.3], [38, 93.4, 2], [51, 93.6, 2.2], [61, 95, 1.6], [69, 96.4, 0.2]],
    crease: [[22, 99, 0.2], [34, 99.6, 0.5], [48, 99.8, 0.6], [64, 99.2, 0.2]],
    brow: [[11, 105.2, 0.2], [13, 106, 1.9], [18, 107.4, 3.2], [29, 110, 3.8], [43, 112, 3.3], [57, 112.4, 2.1], [68, 111.4, 0.3]],
  },
};

/* the skin along a ray from the middle of the head. near: how far out it is, if that is known */
export const MIDDLE = [0, 62, 26];
/* STRIDE millimetres at a time from outside until it is in the clay, and then
   to the nearest of GRAIN parts of that. form() is about how far off the clay
   is, never more than three times too much, so most of the way there can be
   skipped, and the place in the last stride guessed from both ends of it */
const STRIDE = 7, GRAIN = 2048;
function depth(dx, dy, dz, m) {
  const at = (t) => form(MIDDLE[0] + dx * t, MIDDLE[1] + dy * t, MIDDLE[2] + dz * t, m);
  let near = 185, inside = at(near), outside = 0;
  while (inside >= 0) {
    const skip = max(1, Math.floor(inside / (3 * STRIDE)));
    near -= skip * STRIDE; outside = skip > 1 ? 0 : inside;
    if (near <= 20) return 20;
    inside = at(near);
  }
  // lo parts out it is still clay, and hi parts out no more
  let lo = 0, hi = GRAIN, a = inside, b = outside || at(near + STRIDE);
  for (let turn = 0; hi - lo > 1; turn++) {
    const guess = turn < 6 ? lo + (hi - lo) * (a / (a - b)) : (lo + hi) / 2, k = clamp(Math.floor(guess) + (turn & 1), lo + 1, hi - 1), v = at(near + STRIDE * k / GRAIN);
    if (v < 0) { lo = k; a = v; } else { hi = k; b = v; }
  }
  return near + STRIDE * lo / GRAIN;
}
/* whatever a mood may say that form() listens to. Two that agree in all of it are the same clay, painted differently */
const CLAY = ["size", "skull", "back", "jaw", "wide", "fore", "jawline", "ridge", "socket", "cheek", "drop", "nose", "wings", "wall", "bulb", "lips"];
const alike = (a, b) => CLAY.every((k) => a[k] === b[k]);
export function cast(dx, dy, dz, m, near = depth(dx, dy, dz, m)) {
  const p = own(m, MIDDLE[0] + dx * near, MIDDLE[1] + dy * near, MIDDLE[2] + dz * near), was = p[2], a = abs(p[0]), [from, to] = m.span ?? SPAN;
  if (p[2] > 40 && a > from - 8 && a < to) {
    const up = m.lid(a) - p[1], down = p[1] - m.under(a), inside = min(up, down) - max(0, from - a), k = clamp(1 + min(inside, down * 2.4) / 8);
    p[2] = mix(p[2], min(p[2], EYEBALL(a, m.gaze?.[0]) + (m.deepset ?? 0) + 1.8), k * k * (3 - 2 * k));
    if (a > from && !m.shut) p[2] -= 1.8 * clamp((inside + 1) / 1.6);
  }
  // and the teeth, behind the lips
  if (m.gape && p[2] > 60 && a < (m.corner ?? CORNER)) p[2] -= (m.cry ? 9 : 4) * clamp((min(m.gape[0](a) - p[1], p[1] - m.gape[1](a)) + 0.6) / 2);
  return [MIDDLE[0] + dx * near, MIDDLE[1] + dy * near, MIDDLE[2] + dz * near + (p[2] - was) * (m.size?.[3] ?? 1)];
}
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const slope = (p, h, m) => {
  const [x, y, z] = p, a = form(x + h, y, z, m) - form(x - h, y, z, m), b = form(x, y + h, z, m) - form(x, y - h, z, m), c = form(x, y, z + h, m) - form(x, y, z - h, m), l = sqrt(a * a + b * b + c * c) || 1;
  return [a / l, b / l, c / l];
};

/* rays closer together over the face, and closest across the nose and eyes */
const NU = 132, NV = 120;
const turnAt = (u) => { const s = u * 2 - 1; return Math.sign(s) * PI * (0.3 * abs(s) + 0.7 * pow(abs(s), 2.6)); };
const tiltAt = through([[0, -1.52], [0.12, -0.98], [0.3, -0.55], [0.72, 0.62], [0.86, 1.0], [1, 1.56]]);

/* where the painting lies: straight on to the face, WIDTH millimetres
   across. Anything off it is plain skin. */
const SHEET = { x0: -80, x1: 80, y0: -30, y1: 130 };
const uvOf = ([x, y, z]) => (z > 30 ? [clamp((x - SHEET.x0) / 160), clamp((y - SHEET.y0) / 160)] : [x < 0 ? 0 : 1, clamp((y - SHEET.y0) / 160)]);

/* the folds for the ink pass to find (see CREASES in paint.js): where the
   lips part, thinning out to the corners of the mouth, the side of the nose,
   light at the brow and heavier toward the tip, and the tick under it. In a
   rage, the edges of the open mouth and the furrow between the brows. */
function folds(mood) {
  const N = 1024, mm = N / 160, [x0, y0, w, h] = [N / 2 - 200, N - 145 * mm, 400, 135 * mm];
  return texture(canvas(N, N, (g) => {
    g.fillStyle = "rgb(128,128,0)";
    g.fillRect(0, 0, N, N);
    const im = g.getImageData(x0, y0, w, h);
    const tip = (off, reach, deep) => 128 - 127 * Math.sign(off) * clamp(1 - abs(off) / reach) * deep;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = (i + 0.5 - w / 2) / mm, y = SHEET.y0 + (N - y0 - j - 0.5) / mm, a = abs(x), k = (j * w + i) * 4, m = sideOf(mood, x), high = m.drop ? longer(y, m.drop) : y, nose = high > 41;
      if (nose) im.data[k] = tip((a - FLANK(high) * (m.flank ?? 1)) * Math.sign(x), 7, clamp((high - 42) / 3) * clamp((104 - y) / 2) * mix(1, 0.7, clamp((high - 55) / 30)) * (m.bridge ?? 1));
      // under the tip of the nose, as far as the nostrils
      if (nose) im.data[k + 1] = tip(high - UNDERSIDE(a), 5, clamp((9 - a) / 4) * 0.8);
      else if (m.gape) im.data[k + 1] = tip(y - m.gape[y > 26 + (m.raise ?? 0) ? 0 : 1](a), 3, clamp(((m.corner ?? CORNER) + 1 - a) / 3));
      else im.data[k + 1] = tip(y - (m.parting ?? PARTING)(a), 8, sqrt(clamp(1 - pow(a / (m.mouth ?? 27), 3))));
      im.data[k + 2] = nose ? 190 + 65 * clamp((y - 64) / 16) : 0;
      if (m.gape && y > 100 && a < 8) { im.data[k] = tip((a - 4 - (y - 101) * 0.16) * Math.sign(x), 4, clamp((y - 100) / 3) * clamp((117 - y) / 9)); im.data[k + 2] = 0; }
    }
    g.putImageData(im, x0, y0);
  }), { srgb: false });
}

/* a corner of the painting that no part of the face reaches: skin on the left, the shade inside an ear on the right */
const INNER = [0.05, 0.02];

function paint({ skin, ink }, mood, PX) {
  return texture(canvas(PX, PX, (g) => {
    g.fillStyle = skin;
    g.fillRect(0, 0, PX, PX);
    const px = (x, y) => [((x - SHEET.x0) / 160) * PX, (1 - (y - SHEET.y0) / 160) * PX];
    /* a brush stroke through [x, y, half its width] */
    const stroke = (pts, fill, alpha = 1, fat = 1) => {
      const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal"), L = [], R = [];
      for (let i = 0; i <= 60; i++) {
        const p = c.getPoint(i / 60), t = c.getTangent(i / 60), l = hypot(t.x, t.y) || 1, w = max(0, p.z) * fat;
        L.push(px(p.x - (t.y / l) * w, p.y + (t.x / l) * w)); R.unshift(px(p.x + (t.y / l) * w, p.y - (t.x / l) * w));
      }
      g.globalAlpha = alpha; g.fillStyle = fill; g.beginPath();
      for (const q of [...L, ...R]) g.lineTo(...q);
      g.closePath(); g.fill(); g.globalAlpha = 1;
    };
    /* thin colour, soft at its edges: the same stroke many times, ever narrower */
    const wash = (pts, fill, alpha) => { for (let i = 1; i <= 12; i++) stroke(pts, fill, alpha / 7, i / 9); };
    const line = "#4a2418", rust = "#8a3f28";
    for (const s of [1, -1]) {
      const at = (p) => p.map(([x, y, w]) => [x * s, y, w]), m = sideOf(mood, s);
      wash(at([[17, 98.5, 0.5], [26, 102, 3], [40, 105.2, 4], [56, 106, 3], [70, 105.6, 0.2]]), rust, 0.4);                  // under the brow
      wash(at([[26, 92.2, 1], [44, 91.7, 2.2], [61, 94.2, 1]]), rust, 0.2);                   // under the eye
      // the eye, filled to the lids
      if (!m.shut) {
        const [from, to] = m.span ?? SPAN, [ex, ey] = m.gaze ?? GAZE, edge = Array.from({ length: 45 }, (_, i) => mix(from, to, i / 44));
        g.fillStyle = m.white ?? "#cdb394"; g.beginPath();
        for (const x of edge) g.lineTo(...px(x * s, m.lid(x)));
        for (const x of edge.toReversed()) g.lineTo(...px(x * s, m.under(x)));
        g.fill(); g.save(); g.clip();
        const tall = m.tall ?? 1, disc = (x, y, r, fill, high = tall) => { g.fillStyle = fill; g.beginPath(); g.ellipse(...px(x * s, y), (r / 160) * PX, (r * high / 160) * PX, 0, 0, 7); g.fill(); };
        // the iris, half as wide as the eye, so that the lids cut off the top and bottom of it. Paler low down, where light comes through
        const R = m.iris ?? 10.6, [rim, dark, pale] = m.hues ?? ["#24100d", "#4a281b", "#6d4128"];
        disc(ex, ey, R, rim); disc(ex, ey - 0.2, R - 1.3, dark); disc(ex, ey - 2.6 * tall, R * 0.62, pale); disc(ex, ey + 0.4, R * 0.44, "#120a0a");
        if (m.veil) {      // the shade of the lid across the top of it, and light caught in two places
          g.globalAlpha = 0.62; g.fillStyle = "#1c1016"; g.beginPath();
          for (const x of edge) g.lineTo(...px(x * s, m.lid(x) + 1));
          for (const x of edge.toReversed()) g.lineTo(...px(x * s, m.lid(x) - m.veil));
          g.fill(); g.globalAlpha = 1;
          disc(ex - 3.2 + (s < 0 ? 6.4 : 0), ey + R * 0.3 * tall, R * 0.2, "#f7f0e6", 1.25); disc(ex + 3 - (s < 0 ? 6 : 0), ey - R * 0.42 * tall, R * 0.1, "#efe6da", 1);
        } else disc(ex - 2.9 + (s < 0 ? 5.8 : 0), m.spark ?? ey + 0.4, m.spark ? 1.4 : 1.3, "#efe6da", 1);
        g.restore();
      }
      stroke(at(m.lash), ink);
      if (m.low) stroke(at(m.low), line);
      if (m.crease) stroke(at(m.crease), line, 0.75);
      stroke(at(m.brow), ink);
      for (const l of m.age ?? []) stroke(at(l), line, 0.5);
    }
    if (mood.blush) for (const s of [1, -1]) wash([[s * 34, 70, 2], [s * 46, 72, 9], [s * 60, 76, 3]], "#c0563c", mood.blush);
    // over the nose and the tops of the cheeks, closest together in the middle
    if (mood.freckles) {
      const rnd = seeded(7);
      g.fillStyle = "#8a4a2c";
      for (const s of [1, -1]) for (let i = 0; i < mood.freckles; i++) {
        const x = 6 + 50 * pow(rnd(), 0.85), y = 73 + 5 * bell(x - 6, 14) + (rnd() - 0.5) * 20 * (0.45 + 0.55 * bell(x - 34, 20)), r = 0.55 + rnd() * 0.55;
        g.globalAlpha = 0.34 + rnd() * 0.3; g.beginPath(); g.ellipse(...px(x * s, y), (r / 160) * PX, (r * 0.85 / 160) * PX, 0, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    // an old cut: healed pale, with a darker lip to it
    if (mood.scar) { stroke(mood.scar.map(([x, y, w]) => [x + 0.5, y - 0.6, w * 1.7]), rust, 0.35); stroke(mood.scar, "#f0c9a4"); }
    // the shade inside the ears
    const shade = g.createLinearGradient(0, 0, INNER[0] * PX, 0);
    shade.addColorStop(0, skin); shade.addColorStop(1, "#" + new THREE.Color(skin).lerp(new THREE.Color("#8a4426"), 0.62).getHexString());
    g.fillStyle = shade; g.fillRect(0, (1 - INNER[1] * 2) * PX, INNER[0] * PX * 1.2, INNER[1] * 2 * PX);
    if (mood.gape) {
      // clenched teeth, dark at the corners and where the two rows meet
      const C = mood.corner ?? CORNER, edge = (k, x) => sideOf(mood, x).gape[k](abs(x)), inside = () => { g.beginPath(); for (let x = -C; x <= C; x++) g.lineTo(...px(x, edge(0, x))); for (let x = C; x >= -C; x--) g.lineTo(...px(x, edge(1, x))); g.closePath(); };
      const low = edge(1, 0) - 18.4, far = C / CORNER;
      if (mood.cry) {
        // a shout: the dark of the mouth, the tongue at the bottom of it, and as much as cry says of the upper teeth
        inside(); g.fillStyle = "#36100f"; g.fill(); g.save(); g.clip();
        g.fillStyle = "#8a3a34"; g.beginPath(); g.ellipse(...px(0, edge(1, 0) - 0.6), C * 0.62 / 160 * PX, (edge(0, 0) - edge(1, 0)) * 0.42 / 160 * PX, 0, 0, 7); g.fill();
        wash([[-C * 0.5, edge(1, 0) + 1.6, 0.4], [0, edge(1, 0) + 3.2, 1], [C * 0.5, edge(1, 0) + 1.6, 0.4]], "#b9604f", 0.5);
        g.fillStyle = "#d9c1a8"; g.beginPath(); for (let x = -C; x <= C; x++) g.lineTo(...px(x, edge(0, x) + 1)); for (let x = C; x >= -C; x--) g.lineTo(...px(x, edge(0, x) - mood.cry * sqrt(clamp(1 - pow(abs(x) / (C * 0.9), 2))))); g.closePath(); g.fill();
        wash([[-C, edge(0, C) + 0.4, 0.4], [-C * 0.4, edge(0, C * 0.4) + 0.4, 0.8], [0, edge(0, 0) + 0.4, 0.8], [C * 0.4, edge(0, C * 0.4) + 0.4, 0.8], [C, edge(0, C) + 0.4, 0.4]], "#5a2a20", 0.7);
        g.restore();
        wash([[-12 * far, 12.6 + low, 1], [0, 11.4 + low, 2.4], [12 * far, 12.6 + low, 1]], rust, 0.5);
        return;
      }
      inside(); g.fillStyle = "#d3b39c"; g.fill(); g.save(); g.clip();
      for (const s of [1, -1]) wash([[s * 27, 38, 3], [s * 23.5, 27, 6], [s * 27, 16, 3]], "#2a0e0c", 1.4);
      wash([[-24, 33, 1], [-7, 36, 2.2], [0, 35, 2.2], [7, 36, 2.2], [24, 33, 1]], "#5a2a20", 0.8);          // the shade of the upper lip
      wash([[-20, 18, 0.6], [0, 17, 1.4], [20, 18, 0.6]], "#3a1410", 1);
      stroke([[-22, 25.6, 0.8], [-9, 24.4, 0.5], [0, 24.1, 0.4], [9, 24.4, 0.5], [22, 25.6, 0.8]], "#4a1e18", 0.9);
      g.restore();
      wash([[-12, 12.6, 1], [0, 11.4, 2.6], [12, 12.6, 1]], rust, 0.5);
      return;
    }
    // the lips have a little colour and no line: that is the ink pass's
    const up = mood.raise ?? 0, by = up ? mood.mouth / 19.5 : 1, mouth = (pts) => pts.map(([x, y, w]) => [x * by, y + up, w]);
    if (mood.rouge) for (const [y, w] of [[31.4, 2.4], [25.4, 3.2]]) wash(mouth([[-16, y - 1.6, 0.4], [-7, y, w], [0, y - 0.6, w], [7, y, w], [16, y - 1.6, 0.4]]), "#a83c34", mood.rouge);
    wash(mouth([[-14, 25.5, 1], [0, 24.6, 3], [14, 25.5, 1]]), "#a8664a", 0.22);
    wash(mouth([[-10, 18.5, 0.5], [0, 17.6, 2], [10, 18.5, 0.5]]), rust, 0.5);
    if (mood.smile) for (const s of [1, -1]) {
      // the corners of the mouth, drawn on from where the line between the lips thins out, and the small fold beyond them
      const m = sideOf(mood, s), C = (m.mouth ?? 27) * 0.8, y = (x) => (m.parting ?? PARTING)(x), k = mood.smile;
      stroke([[C * 0.42, y(C * 0.42), 0.15], [C * 0.72, y(C * 0.72) + 0.5 * k, 0.75], [C * 0.96, y(C * 0.72) + 2.2 * k, 0.85], [C * 1.14, y(C * 0.72) + 4.8 * k, 0.2]].map(([x, h, w]) => [x * s, h, w]), line, 0.9);
      wash([[C * 1.16, y(C * 0.72) + 7.4 * k, 0.3], [C * 1.28, y(C * 0.72) + 4.2 * k, 1], [C * 1.24, y(C * 0.72) + 1, 0.3]].map(([x, h, w]) => [x * s, h, w]), rust, 0.5);
    }
    if (mood.notch) stroke(mouth([[-5, 18.4, 0.1], [-1.5, 17.5, 0.8], [1.5, 17.4, 0.9], [5, 18.4, 0.1]]), line, mood.notch);      // the short dark mark under a mouth
  }));
}

/* a grid of points as a mesh: at(i, j) gives [position, uv, normal] */
function grid(nu, nv, at) {
  const { pos, uv, nor } = kept(`grid ${nu} ${nv}`, () => {
    const pos = [], uv = [], nor = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, t, n] = at(i / nu, j / nv); pos.push(...p); uv.push(...t); if (n) nor.push(...n); }
    return { pos: new Float32Array(pos), uv: new Float32Array(uv), nor: new Float32Array(nor) };
  }), idx = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (nor.length) g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); else g.computeVertexNormals();
  return g;
}

/* at: where the head bone is, in the bind pose.
   make(map, crease): the skin material for a painted texture.
   moods: his faces, if they are not Kaelen's.
   Gives back { head, face }: everything to fix to the head bone, and the
   one mesh of it that a circlet can be fitted to. Each mood is a face of
   its own, and only one is to be shown: see Fighter.mood(). */
export function carve({ at, make, skin, ink, moods = MOODS }) {
  const head = new THREE.Group();
  const place = (p) => [p[0] / 1000 + at.x, p[1] / 1000 + at.y, p[2] / 1000 + at.z];
  const calm = new Map();
  const pair = ([p, n], turn) => { const s = turn < 0 ? -1 : 1; return [[p[0] * s, p[1], p[2]], [n[0] * s, n[1], n[2]]]; };
  const sculpt = (m) => {
    // one half is sculpted and the other is its reflection, unless the mood has a right side of its own
    const half = m === moods.calm ? calm : new Map(), same = m !== moods.calm && !m.right && !moods.calm.right && alike(m, moods.calm);
    const point = (turn, tilt) => {
      const own = sideOf(m, turn), key = (own === m ? "" : "r") + abs(turn).toFixed(4) + tilt.toFixed(4);
      if (!half.has(key)) {
        const was = calm.get(key);
        if (was && was[0][2] < 20) half.set(key, was);   // no mood reaches the back of his head
        else {
          const d = [sin(abs(turn)) * cos(tilt), sin(tilt), cos(turn) * cos(tilt)], near = same && was ? was[2] : depth(...d, own), p = cast(...d, own, near);
          if (same && was && p.every((v, k) => v === was[0][k])) { half.set(key, was); return pair(was, turn); }
          // light it as broad planes: near the nose and mouth its own form, elsewhere a simpler one
          const fine = p[2] > 60 ? bell(p[0], 18) * bell(p[1] - 62, 44) : 0, a = slope(p, 1.5, own), b = slope(p, 18, own), n = a.map((v, k) => mix(b[k], v, 0.1 + 0.9 * fine)), l = hypot(...n);
          half.set(key, [p, n.map((v) => v / l), near]);
        }
      }
      return pair(half.get(key), turn);
    };
    return grid(NU, NV, (u, v) => { const [p, n] = point(turnAt(u), tiltAt(v)); return [place(p), uvOf(own(m, ...p)), n]; });
  };
  const made = {}, faces = Object.entries(moods).map(([mood, m]) => {
    const [clay, crease] = made[mood] = m.smile ? made.lowered : [sculpt(m), folds(m)];
    const face = new THREE.Mesh(clay, make(paint({ skin, ink }, m, mood === "calm" ? 2048 : m.smile ? 512 : 1024), crease));
    face.userData.mood = mood;
    head.add(face);
    return face;
  });
  Object.assign(head.userData, { clay: moods.calm, skin });
  // they count as the skin of whatever face he has on, and it is they that tell the pen where to draw
  for (const face of faces) face.userData.as = faces[0].id;
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(ear(s, { place, skin: (y, z) => aside(moods.calm, y, z), shade: (k) => [INNER[0] * k, INNER[1]], ...moods.calm.ear }), faces[0].material);
    Object.assign(e.userData, { light: true, as: faces[0].id });   // only the face throws a shadow, on to the neck
    head.add(e);
  }
  return { head, face: faces[0] };
}

/* how wide a head is at a height, so far forward */
function aside(m, y, z) { let lo = 20, hi = 130; for (let i = 0; i < 12; i++) { const x = (lo + hi) / 2; if (form(x, y, z, m) < 0) lo = x; else hi = x; } return lo; }

/* Hair, caps and whatever else sits on a head are all made to go on Kaelen's
   skull: SKULL in hair.js, that is, and `skull` here. This gives back a function
   that takes a point from there to the same place over the head m, as
   much further out or in as that one is. What hangs below the
   jaw goes less and less with it. Its .skull is that head's own, for Hair to
   keep clear of. at: the head bone, as for carve() */
const TURNS = 40, TILTS = 24;
export function fitted(m, at, skull) {
  const c = ["x", "y", "z"].map((k) => (skull.c[k] - at[k]) * 1000), plain = MOODS.calm;
  const far = (d, mood) => { let hi = 175, lo = 20; for (let t = 170; t > 20; t -= 8) if (form(c[0] + d[0] * t, c[1] + d[1] * t, c[2] + d[2] * t, mood) < 0) { lo = t; hi = t + 8; break; } for (let i = 0; i < 8; i++) { const t = (lo + hi) / 2; if (form(c[0] + d[0] * t, c[1] + d[1] * t, c[2] + d[2] * t, mood) < 0) lo = t; else hi = t; } return lo; };
  const more = new Float32Array((TURNS + 1) * (TILTS + 1));
  for (let j = 0; j <= TILTS; j++) for (let i = 0; i <= TURNS / 2; i++) {
    const a = (i / TURNS) * 2 * PI, e = mix(-PI / 2, PI / 2, j / TILTS), d = [sin(a) * cos(e), sin(e), cos(a) * cos(e)];
    more[j * (TURNS + 1) + i] = more[j * (TURNS + 1) + TURNS - i] = clamp(far(d, m) - far(d, plain), -40, 40);
  }
  const by = (x, y, z) => {
    const u = ((Math.atan2(x, z) / (2 * PI) + 1) % 1) * TURNS, v = (Math.atan2(y, hypot(x, z)) / PI + 0.5) * TILTS, i = min(TURNS - 1, Math.floor(u)), j = min(TILTS - 1, Math.floor(v)), k = j * (TURNS + 1) + i;
    return mix(mix(more[k], more[k + 1], u - i), mix(more[k + TURNS + 1], more[k + TURNS + 2], u - i), v - j) / 1000;
  };
  const fit = (p) => {
    const x = p.x - skull.c.x, y = p.y - skull.c.y, z = p.z - skull.c.z, r = hypot(x, y, z), t = clamp((p.y - at.y + 0.06) / 0.09), k = (by(x, y, z) * t * t * (3 - 2 * t)) / (r || 1);
    p.x += x * k; p.y += y * k; p.z += z * k;
    return p;
  };
  /* how far it is from the middle of the skull to the skin of this head, in metres, any way one goes from there, for what has to lie right on it */
  let skin = null; const N = 72, M = 44;
  fit.far = (x, y, z) => {
    skin ??= kept("skin", () => { const t = new Float32Array((N + 1) * (M + 1)); for (let j = 0; j <= M; j++) for (let i = 0; i <= N / 2; i++) { const a = (i / N) * 2 * PI, e = mix(-PI / 2, PI / 2, j / M); t[j * (N + 1) + i] = t[j * (N + 1) + N - i] = far([sin(a) * cos(e), sin(e), cos(a) * cos(e)], m) / 1000; } return t; });
    const u = ((Math.atan2(x, z) / (2 * PI) + 1) % 1) * N, v = (Math.atan2(y, hypot(x, z)) / PI + 0.5) * M, i = min(N - 1, Math.floor(u)), j = min(M - 1, Math.floor(v)), k = j * (N + 1) + i;
    return mix(mix(skin[k], skin[k + 1], u - i), mix(skin[k + N + 1], skin[k + N + 2], u - i), v - j);
  };
  fit.mid = skull.c; fit.foot = at.y; fit.z = at.z; fit.ear = m.ear ?? {};
  const front = by(0, 0.4, 1), back = by(0, 0.2, -1);
  fit.skull = { c: skull.c.clone().add(new THREE.Vector3(0, 0, (front - back) / 2)), r: skull.r.clone().add(new THREE.Vector3(by(1, 0.3, 0), by(0, 1, 0), (front + back) / 2)) };
  return fit;
}

/* the neck, from inside the collar up into the skull. It follows the neck
   bone below and the head above. foot, at: those two joints. girth: how many
   times as thick as Kaelen's, and nape, how much further back it goes up into
   the skull, in metres. His own is hidden by his hair and stops short. With a
   nape it goes on up, narrowing, so what shows is where it runs into the head
   and not where it ends. of: the head from carve(), so that the one goes over into
   the other behind with no line between them. trap: how far out the muscle from his nape to his
   shoulders has gone by the foot of it, in metres. tuck: how much slimmer it is under the jaw, in metres. thick: what Fighter.thicken() makes of
   it afterwards */
export function neck({ bones, foot, at, make, skin, girth = 1, nape = 0, trap = 0, tuck = 0, of = null, thick = 1 }) {
  const lo = foot.y - 0.03, hi = at.y + 0.045, end = hi + (nape ? 0.04 : 0), clay = nape ? of?.userData.clay : null;
  const g = grid(nape ? 56 : 40, nape ? 30 : 16, (u, v) => {
    const th = u * PI * 2 - PI, y = mix(lo, end, v), k = min(1, (y - lo) / (hi - lo)), front = cos(th);
    let r = mix(0.05, 0.045, k) + 0.016 * bell(k, 0.3);
    r += 0.0028 * bell(abs(th) - mix(0.32, 1.5, k), 0.26) - 0.0015 * bell(abs(th) - mix(0.72, 1.9, k), 0.25);      // the cords, from behind the ear to the pit of the throat
    if (front > 0) r += 0.004 * bell(th, 0.22) * bell(k - 0.55, 0.16);                                             // the apple
    if (nape) {
      r += 0.0022 * bell(abs(th) - mix(0.3, 1.55, k), 0.2) - 0.0016 * bell(abs(th) - mix(0.6, 1.9, k), 0.2);      // the cords stand out more on a bare one
      r += 0.012 * clamp(1 - k / 0.34) ** 2 * clamp(0.55 - front) - 0.0025 * bell(k - 0.62, 0.2);                  // it is slimmest under the jaw, and spreads out to the shoulders below
    }
    if (trap) r += trap / girth * min(0.5, clamp(1 - k / 0.66) ** 1.6) * (bell(abs(th) - 1.7, 0.6) + 0.25 * clamp(-front));      // from half way up behind it slopes down and out on either side, and leaves the throat alone
    if (tuck) r -= tuck * clamp((k - 0.34) / 0.3) * clamp(front * 0.6 + 0.75);                                 // in under the jaw in front and at the sides, so that the jaw stands clear of it and has its line all the way
    const up = y - at.y, full = r * girth;
    r *= girth * (nape ? 1 - 0.75 * pow(clamp((up - 0.034) / 0.056), 1.6) : 1);
    const set = front < 0 ? front * nape * clamp(k * 1.6 - 0.1) * (1 - 0.12 * bell(th - PI * Math.sign(th), 0.2)) : 0;      // hollowed down the middle, between the two cords
    const spot = (r) => [sin(th) * r + mix(foot.x, at.x, k), y, cos(th) * r * 1.08 + mix(foot.z + 0.004, at.z + 0.012, k) + set];
    // behind it runs out to meet the skull, as clay would, and on up just under the skin of it: nothing overhangs, so there is no line across his nape
    const behind = clay ? smooth((-front - 0.4) / 0.4) * clamp(up / 0.012) : 0;
    if (behind) {
      let a = 0, b = 0.11;
      for (let i = 0; i < 14; i++) { const q = (a + b) / 2, [X, , Z] = spot(q); if (join((q - full) * thick * 1000, form((X - at.x) * thick * 1000, up * 1000, (Z - at.z) * thick * 1000, clay) + 1.6, 20) < 0) a = q; else b = q; }
      r = mix(r, a, behind);
    }
    const p = spot(r);
    // and in front it stays behind the jaw, however slight that is, or it would come out over the line of it
    if (clay && !behind && up > -0.03) { const room = aside(clay, up * 1000, (p[2] - at.z) * thick * 1000) - 2, x = (p[0] - at.x) * thick * 1000; if (room > 24 && abs(x) > room) p[0] = at.x + Math.sign(x) * room / thick / 1000; }
    return [p, [u, k]];
  });
  const P = g.attributes.position, idx = [], w = [];
  for (let i = 0; i < P.count; i++) { const t = clamp((P.getY(i) - foot.y - 0.01) / (at.y - foot.y + 0.005)), s = t * t * (3 - 2 * t); idx.push(0, 1, 0, 0); w.push(1 - s, s, 0, 0); }
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(idx, 4));
  g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(w, 4));
  // the shade the jaw casts, painted in: low in front under the chin, climbing to the ears. And the pen, on a bare one: down the cords, and the pit between them
  const map = texture(canvas(256, 256, (c) => {
    c.fillStyle = skin; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#a8663e";
    for (let i = 0; i < 6; i++) {
      c.globalAlpha = 0.16; c.beginPath(); c.moveTo(0, 0);
      for (let x = 0; x <= 256; x += 4) c.lineTo(x, 256 * (0.42 + 0.2 * bell(x - 128, 26) + 0.05 * bell(abs(x - 128) - 60, 18) - i * 0.006) * (nape ? 1 - clamp((abs(x - 128) - 66 - i * 3) / 30) : 1));      // behind there is no jaw to cast any
      c.lineTo(256, 0); c.fill();
    }
    if (!nape) return;
    // behind his ears it goes over into the colour of his head before the two meet
    const top = of?.userData.skin ?? skin, V = (up) => 256 * (1 - (at.y + up - lo) / (hi - lo));
    for (let x = 0; x < 256; x += 2) {
      const fade = c.createLinearGradient(0, V(-0.034), 0, V(0.006)), k = clamp((abs(x + 1 - 128) - 48) / 24), shut = new THREE.Color(top);
      if (!k) continue;
      for (let i = 0; i <= 4; i++) fade.addColorStop(i / 4, `rgba(${[shut.r, shut.g, shut.b].map((v) => Math.round(255 * (v < 0.0031308 ? v * 12.92 : 1.055 * pow(v, 1 / 2.4) - 0.055))).join()},${(k * k * (3 - 2 * k) * i * i * (12 - 2 * i) / 64).toFixed(3)})`);
      c.fillStyle = fade; c.fillRect(x, 0, 2, V(-0.034));
    }
    c.strokeStyle = "#5a2c1c"; c.lineCap = "round";
    const X = (th) => (th + PI) / (2 * PI) * 256, Y = (k) => 256 * (1 - k * (hi - lo) / (end - lo));
    for (const s of [1, -1]) for (const [k0, k1, off, w, a] of [[0.2, 0.62, 0.13, 1.5, 0.6], [0.24, 0.4, -0.16, 1.1, 0.4]]) for (let i = 0; i < 24; i++) {
      const at = (t) => { const k = mix(k0, k1, t); return [X(s * (mix(0.3, 1.55, k) + off)), Y(k)]; }, t = i / 24;
      c.globalAlpha = a; c.lineWidth = w * Math.sin(PI * (t * 0.92 + 0.06)); c.beginPath(); c.moveTo(...at(t)); c.lineTo(...at(t + 1 / 24)); c.stroke();
    }
    c.globalAlpha = 1;
  }));
  const m = new THREE.SkinnedMesh(g, make(map));
  m.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  // beside and behind it spreads out to meet his skull. Lit as that it would be in shade, with an edge right across his nape, so there it is lit as a plain column
  // and right by the skull it is lit as that is, or there would be an edge, and a line along it, where the one goes into the other behind his ear
  m.userData.even = () => {
    if (!clay) return;
    g.attributes.normal.array.set(kept("even", () => {
      const N = g.attributes.normal, O = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        const [x, y, z] = [N.getX(i), N.getY(i), N.getZ(i)], up = P.getY(i) - at.y, t = clamp((up + 0.08) / 0.05), k = t * t * (3 - 2 * t) * clamp(0.75 - z * 1.6), n = [x, mix(y, 0.06, k), z];
        const q = [(P.getX(i) - at.x) * thick * 1000, up * 1000, (P.getZ(i) - at.z) * thick * 1000], turn = abs(Math.atan2(q[0], q[2] - 12)), by = up > -0.02 ? smooth((turn - 1.9) / 0.35) * smooth((2.95 - turn) / 0.4) : 0;
        if (by) { const w = by * smooth((14 - form(...q, clay)) / 12); if (w) { const b = slope(q, 18, clay); b[1] = max(b[1], 0); for (let c = 0; c < 3; c++) n[c] = mix(n[c], b[c], w); } }
        const l = hypot(...n) || 1; O.set(n.map((v) => v / l), i * 3);
      }
      return { n: O };
    }).n);
  };
  m.userData.even();
  if (of) {
    const faces = of.children.filter((o) => o.userData.mood);
    for (const o of [m, ...faces]) o.userData.as = faces[0].id;
    g.setAttribute("part", new THREE.BufferAttribute(new Float32Array(P.count).fill(of.id % 1000), 1));      // as weld() in fighter.js counts them
  }
  return m;
}
