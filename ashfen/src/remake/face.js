/* Kaelen's head, sculpted after the heads on his character sheet.

   It is modelled the way a sculptor builds one up: a skull, a wedge of a
   face hung on it, chin and jaw included, then brow ridge, cheekbones, nose
   and lips pressed on or scooped out, each blended into the last. form() is
   that sculpture, as a distance: how far a point is from the skin. A grid
   of rays from the middle of the head finds the surface.

   Its contours come from the ink pass in paint.js, which finds them for
   whatever angle he is seen from. What lies on the skin, the shade, the eyes,
   the brows and the strokes of the pen, is painted in drawn.js.

   He has three faces, after the three busts on the sheet: calm, eyes
   lowered, and the snarl he strikes a critical blow with. A fourth, glad, is for whoever
   has just been healed. See MOODS.

   Millimetres from the head bone: x to his left, y up, z forward. The lash
   line is at y 99, the point of the chin at -19, the crown at 199. */

import * as THREE from "three";
import { INNER, SHEET, paint, toned, turned, umbra } from "./drawn.js";
import { ear } from "./ear.js";
import { shaped, whole } from "./ink.js";
import { canvas, texture } from "./ornament.js";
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
  // a fat man's: cheeks that hang down over the corners of the jaw, and a second chin under the first
  if (m.jowl) d = join(d, egg(a, y, z, ...m.jowl), 20);
  if (m.dewlap) d = join(d, egg(a, y, z, 0, ...m.dewlap), 5);

  if (z > 0) {
    d = join(d, rod(a, y, z, m.ridge ?? [16, 109, 86], m.temple ?? [58, 114, 56], 4, 0), 24);     // brow ridge
    d = scoop(d, egg(a, y, z, ...(m.socket ?? SOCKET)), 10);                          // eye socket
    d = scoop(d, egg(a, y, z, 14, 101, 104, 6, 6, 8), 10);                            // the hollow by the bridge of the nose
    d = join(d, egg(a, y, z, ...(m.cheek ?? CHEEK)), 22);                             // cheekbone, a swelling and no more
    // the nose: a straight ridge, a small tip, and wings no wider than they must be
    const Yn = m.drop ? longer(y, m.drop) : y, w = m.wings ?? 14;
    const side = m.flat ? max(0, a - m.flat(Yn)) : a;      // how far round it is from the middle, or from the edge of its front where that is flat
    let nose = (z - (m.nose ?? RIDGE)(Yn) + (m.wall ?? WALL)(Yn) * (sqrt(side * side + 7) - 2.646)) * 0.55;
    nose = join(nose, egg(a, Yn, z, w / 2, 50, 101, 4.2, 5, 7), 4);
    if (m.bulb) nose = join(nose, egg(a, Yn, z, 0, 53, m.snub ?? 114, m.bulb, m.bulb * 0.9, m.bulb), 5);      // a fat end to it
    nose = both(nose, a - w, 5);
    nose = both(nose, ((m.keel ?? KEEL)(z) - Yn) * 0.75, m.flat ? 1.6 : 3);                                  // cut off underneath, in a curve from the tip to the lip
    nose = both(nose, max((y - 116) * 0.8, 80 - z), 4);
    // softest up by the eyes, where it runs into the cheek, and next where it turns down into the lip
    d = join(d, nose, mix(mix(9, 12, clamp((56 - y) / 10) * clamp(1.5 - a / 6)), 14, clamp((y - 62) / 28) * clamp(a / 9)));
    if (!m.fine) d = scoop(d, egg(a, Yn, z, w * (4.4 / 14), 45.5, 105, 1.7, 2, 3.6), 1.5);              // nostril: on a fine nose it is only painted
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
  wide: through([[-24, 12], [-16, 20.5], [-8, 29], [4, 40], [15, 49], [28, 58], [45, 66.5], [62, 72], [84, 74.5], [104, 73], [122, 69], [150, 58]]),
  fore: through([[-24, 68], [-18, 79], [-12, 85.5], [-4, 89], [8, 91.5], [18, 93.8], [30, 97], [42, 98], [62, 96.5], [84, 93.5], [98, 90.5], [106, 91.5], [111, 93], [117, 95], [123, 95.5], [130, 93.5], [142, 86.5], [160, 67]]),
  jawline: through([[-26, 61], [-20, 48], [-12, 38], [-2, 29.5], [12, 20.5], [28, 11], [46, 1.2], [60, -6], [72, -11.2], [82, -13.8], [92, -14.6]]),
  nose: through([[40, 119], [50, 119], [53.5, 118.2], [58, 115.8], [64, 112.4], [72, 108.2], [82, 104], [92, 100.4], [111, 93.4], [118, 90]]),
  ridge: [16, 112, 80], wings: 9.8, fine: true, flank: 0.8, bridge: 0.4, mouth: 19.5, parting: through([[0, 28.6], [4, 29], [11, 28.4], [20, 28.4]]), blush: 0.16, notch: 0.5,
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
   mouth is, for one whose lips are, and corner stands in for CORNER. flat is for a square nose: half the width of its
   front at every height, up to where the sides fall away, and keel stands in for KEEL. nose stands in for RIDGE, fine is one with no hollows
   for the nostrils, bulb how thick the end of it is and snub how far out that sits. blush is how much colour there is on the cheeks.
   jowl and dewlap are what hangs from a fat man, at the corners of the jaw and under the chin, each with its middle and how far it goes every way,
   and temple is the outer end of the ridge of the brow. Whoever is bald has the very top of his head closed.
   smile is how far the corners of the mouth are drawn up. teeth are the bad ones of a brute, each by itself, and everybody else has them in
   one smooth row: see maw() in brute.js, and teeth.js.
   A mood with a smile is only another painting on the clay of the lowered one, and a small one, so it costs next to nothing. */
const CORNER = 25;
/* and Kaelen's own: his brow, his eyes and his mouth are as they are on his sheet, and so is how little there is on his skin. A fair face in a light shade, with a
   warm hollow over the eyes. No fold beside the mouth, no wrinkles and no row of teeth, not even in a rage: any of them makes him old, and he is to be handsome in it */
const HAND = {
  lashes: [2, 3.6, 1], socket: 0, bag: 0, bristle: 0.7, lip: 0.8, tuft: 0.9, glints: 1, white: "#d6bfa3", line: "#4a2418", lines: [], clean: true, tone: [0.86, 0.64, 0.52],
  flush: [[[[17, 98.5, 0.5], [26, 102, 3], [40, 105.2, 4], [56, 106, 3], [70, 105.6, 0.2]], "#90381f", 0.44]],
  brim: [[-15, 139], [117, 139]],
  cheek: [[62, 150, 1], [68, 128], [71, 110], [72, 98], [71, 86], [68.6, 74], [66, 62], [62.6, 48], [57.6, 32], [49.4, 15], [38, 0], [24, -9, 1], [16, -22]],
  nose: [[2.4, 86, 1], [2.8, 72], [2.8, 55], [4.6, 49.5, 1], [9.5, 45], [14, 42.6, 1], [10.6, 49], [7.4, 57], [5, 68], [2.4, 86, 1]],
};
export const MOODS = {
  calm: {
    hand: HAND,
    lid: LID, under: UNDER,
    lash: [[18, 95.4, 0.6], [27, 98.8, 1.7], [38, 100.3, 2.5], [51, 99.8, 2.6], [61, 98, 1.6], [68, 97.2, 0.2]],
    low: [[29, 93.6, 0.1], [41, 93, 0.5], [53, 93.8, 0.8], [62, 96, 0.4]],
    crease: [[25, 101.6, 0.2], [40, 104.9, 0.5], [62, 103.2, 0.2]],                                            // the fold of the lid
    // a straight heavy bar, blunt by the nose, running out to a point
    brow: [[11, 103.2, 0.2], [13, 104, 1.9], [18, 105.6, 3.3], [29, 108.6, 3.9], [43, 111.1, 3.4], [57, 112.3, 2.1], [68, 112.1, 0.3]],
  },
  lowered: {
    hand: HAND,
    shut: true, lid: LID, under: UNDER,
    lash: [[19, 95.6, 0.3], [27, 94.4, 1.3], [38, 93.4, 2], [51, 93.6, 2.2], [61, 95, 1.6], [69, 96.4, 0.2]],
    crease: [[22, 99, 0.2], [34, 99.6, 0.5], [48, 99.8, 0.6], [64, 99.2, 0.2]],
    brow: [[11, 101.8, 0.2], [13, 102.6, 1.9], [18, 104, 3.3], [29, 106.8, 3.9], [43, 109.4, 3.4], [57, 110.8, 2.1], [68, 110.8, 0.3]],
  },
  /* the brows come down on to the eyes, and the lips off the teeth */
  fierce: {
    hand: HAND,
    ridge: [13, 104, 88], jaw: 7, spark: 95.9, iris: 9.4,
    lid: through([[19, 94.8], [27, 96.4], [38, 98.2], [51, 98.9], [63, 97.6]]), under: through([[19, 94.4], [29, 92.8], [41, 92.6], [53, 94], [63, 97.2]]),
    lash: [[16, 93.6, 0.5], [27, 97, 1.8], [38, 99.1, 2.6], [51, 99.9, 2.7], [61, 99, 1.8], [71, 99.6, 0.2]],
    low: [[24, 93.2, 0.2], [41, 92.2, 1.1], [53, 93.4, 1.4], [63, 96.6, 0.7]],
    brow: [[6, 97.6, 0.3], [8.5, 98.9, 2.8], [17, 101.6, 4.5], [29, 105.4, 4.7], [43, 109.9, 3.9], [57, 113.8, 2.4], [70, 116.2, 0.3]],
    lips: [[[0, 37, 99.4], [25, 27.4, 80], 2.8, 0.8], [[0, 15.4, 95.5], [24, 23.8, 79], 3.2, 0.8]],
    gape: [through([[0, 34.2], [7, 35.4], [15, 33.6], [21, 30.4], [CORNER, 26]]), through([[0, 18.4], [9, 18], [18, 19.8], [CORNER, 25.2]])],
  },
  glad: {
    hand: HAND,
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
const CLAY = ["size", "skull", "back", "jaw", "wide", "fore", "jawline", "jowl", "dewlap", "ridge", "temple", "socket", "cheek", "drop", "nose", "wings", "fine", "wall", "flat", "keel", "bulb", "snub", "lips"];
const alike = (a, b) => CLAY.every((k) => a[k] === b[k]);
export function cast(dx, dy, dz, m, near = depth(dx, dy, dz, m)) {
  const p = own(m, MIDDLE[0] + dx * near, MIDDLE[1] + dy * near, MIDDLE[2] + dz * near), was = p[2], a = abs(p[0]), [from, to] = m.span ?? SPAN;
  if (p[2] > 40 && a > from - 8 && a < to) {
    const up = m.lid(a) - p[1], down = p[1] - m.under(a), inside = min(up, down) - max(0, from - a), k = clamp(1 + min(inside, down * 2.4) / 8);
    p[2] = mix(p[2], min(p[2], EYEBALL(a, m.gaze?.[0]) + (m.deepset ?? 0) + 1.8), k * k * (3 - 2 * k));
    if (a > from && !m.shut) p[2] -= 1.8 * clamp((inside + 1) / 1.6);
  }
  // and the teeth, behind the lips: a hollow without a step in it anywhere, or the edge of the mouth would come out in notches when it is seen from the side
  if (m.gape && p[2] > 60 && a < (m.corner ?? CORNER)) { const C = m.corner ?? CORNER, top = m.gape[0](a), foot = m.gape[1](a); p[2] -= (m.cry ? 9 : 4) * smooth(min(top - p[1], p[1] - foot) / max(1, (top - foot) * 0.42)) * smooth((C - a) / (C * 0.4)); }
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

const uvOf = ([x, y, z]) => (z > 30 ? [clamp((x - SHEET.x0) / 160), clamp((y - SHEET.y0) / 160)] : [x < 0 ? 0 : 1, clamp((y - SHEET.y0) / 160)]);

/* the folds for the ink pass to find (see CREASES in paint.js): where the
   lips part, thinning out to the corners of the mouth, the side of the nose,
   light at the brow and heavier toward the tip, and the tick under it. In a
   rage, the edges of the open mouth. */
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
    }
    g.putImageData(im, x0, y0);
  }), { srgb: false });
}

/* a grid of points as a mesh: at(i, j) gives [position, uv, normal, where on umbra() it is] */
const TURN = 32767;
function grid(nu, nv, at) {
  const { pos, uv, nor, turn } = kept(`grid ${nu} ${nv}`, () => {
    const pos = [], uv = [], nor = [], turn = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, t, n, r] = at(i / nu, j / nv); pos.push(...p); uv.push(...t); if (n) nor.push(...n); if (r) turn.push(...r.map((k) => clamp(k, -1) * TURN)); }
    return { pos: new Float32Array(pos), uv: new Float32Array(uv), nor: new Float32Array(nor), turn: new Int16Array(turn) };
  }), idx = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (nor.length) g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); else g.computeVertexNormals();
  if (turn.length) g.setAttribute("turn", new THREE.BufferAttribute(turn, 2, true));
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
    // the last ring of it leaves a pinhole at the very top. Under hair nobody sees that, but whoever is bald has it closed
    return grid(NU, NV, (u, v) => { const [p, n] = point(turnAt(u), v === 1 && moods.calm.bald ? PI / 2 : tiltAt(v)); const q = own(m, ...p); return [place(p), uvOf(q), n, turned(...q)]; });
  };
  const made = {}, round = umbra(moods.calm, (x, y) => bearing(moods.calm, x, y)), faces = Object.entries(moods).map(([mood, m]) => {
    const [clay, crease] = made[mood] = m.smile ? made.lowered : [sculpt(m), folds(m)];
    const face = new THREE.Mesh(clay, shaped(make(paint({ skin, ink }, m, mood === "calm" ? 2048 : 1024, { sideOf, parting: PARTING, corner: CORNER, span: SPAN, gaze: GAZE }), crease), round, skin, moods.calm.hand?.tone));
    face.userData.mood = mood;
    head.add(face);
    return face;
  });
  Object.assign(head.userData, { clay: moods.calm, skin });
  // they count as the skin of whatever face he has on, and it is they that tell the pen where to draw
  for (const face of faces) face.userData.as = faces[0].id;
  for (const s of [1, -1]) {
    const shell = ear(s, { place, skin: (y, z) => aside(moods.calm, y, z), shade: (k) => [INNER[0] * k, INNER[1]], ...moods.calm.ear }), beside = new Int16Array(shell.attributes.position.count * 2);
    for (let i = 0; i < beside.length; i += 2) beside.set(turned(s * 100, 90, 0).map((k) => k * TURN), i);      // it is in the shade with that side of his head
    const e = new THREE.Mesh(shell.setAttribute("turn", new THREE.BufferAttribute(beside, 2, true)), faces[0].material);
    Object.assign(e.userData, { light: true, as: faces[0].id });   // only the face throws a shadow, on to the neck
    head.add(e);
  }
  return { head, face: faces[0] };
}

/* how far round the head a place on the face is, in degrees, in the measures the painting is in */
function bearing(m, x, y) {
  if (x > 70) return 74 + (x - 70) * 1.4;      // past that it is the side of his head, and goes on round it
  const own = { ...m, size: undefined };
  while (y < 40 && form(x, y, 30, own) > 0) y += 1.5;      // under the jaw there is no face any more: as at the edge of it
  let lo = 30, hi = 140; for (let i = 0; i < 14; i++) { const z = (lo + hi) / 2; if (form(x, y, z, own) < 0) lo = z; else hi = z; }
  return Math.atan2(x, lo - 26) * 180 / PI;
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
   shoulders has gone by the foot of it, in metres. tuck: how much slimmer it is under the jaw, in metres. soft: a woman's, with no apple and next to
   nothing of the cords. thick: what Fighter.thicken() makes of it afterwards.
   Bare skin is as light or as dark as the face over it, see whole() in ink.js, and has no lines but those painted here: that is plain, see paint.js */
export function neck({ bones, foot, at, make, skin, girth = 1, nape = 0, trap = 0, tuck = 0, soft = false, of = null, thick = 1 }) {
  const lo = foot.y - 0.03, hi = at.y + 0.045, end = hi + (nape ? 0.04 : 0), clay = nape ? of?.userData.clay : null;
  const g = grid(nape ? 56 : 40, nape ? 30 : 16, (u, v) => {
    const th = u * PI * 2 - PI, y = mix(lo, end, v), k = min(1, (y - lo) / (hi - lo)), front = cos(th);
    let r = mix(0.05, 0.045, k) + 0.016 * bell(k, 0.3);
    r += (soft ? 0.4 : 1) * (0.0028 * bell(abs(th) - mix(0.32, 1.5, k), 0.26) - 0.0015 * bell(abs(th) - mix(0.72, 1.9, k), 0.25));      // the cords, from behind the ear to the pit of the throat
    if (front > 0 && !soft) r += 0.004 * bell(th, 0.22) * bell(k - 0.55, 0.16);                                   // the apple
    if (nape) {
      if (!soft) r += 0.0022 * bell(abs(th) - mix(0.3, 1.55, k), 0.2) - 0.0016 * bell(abs(th) - mix(0.6, 1.9, k), 0.2);      // the cords stand out more on a bare one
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
  // the shade the jaw casts, painted in with a hard edge to it: low in front under the chin, climbing to the ears. And the pen, on a bare one: down the cords, and the pit between them
  const map = texture(canvas(512, 512, (c) => {
    c.scale(2, 2);
    c.fillStyle = skin; c.fillRect(0, 0, 256, 256);
    c.fillStyle = toned(skin); c.beginPath(); c.moveTo(0, 0);
    for (let x = 0; x <= 256; x += 2) c.lineTo(x, 256 * (0.41 + 0.2 * bell(x - 128, 24) + 0.05 * bell(abs(x - 128) - 60, 18)) * (nape ? 1 - clamp((abs(x - 128) - 66) / 30) : 1));      // behind there is no jaw to cast any
    c.lineTo(256, 0); c.fill();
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
    for (const s of [1, -1]) for (const [k0, k1, off, w, a] of soft ? [[0.2, 0.5, 0.13, 1.1, 0.4]] : [[0.2, 0.62, 0.13, 1.5, 0.6], [0.24, 0.4, -0.16, 1.1, 0.4]]) for (let i = 0; i < 24; i++) {
      const at = (t) => { const k = mix(k0, k1, t); return [X(s * (mix(0.3, 1.55, k) + off)), Y(k)]; }, t = i / 24;
      c.globalAlpha = a; c.lineWidth = w * Math.sin(PI * (t * 0.92 + 0.06)); c.beginPath(); c.moveTo(...at(t)); c.lineTo(...at(t + 1 / 24)); c.stroke();
    }
    c.globalAlpha = 1;
  }));
  const m = new THREE.SkinnedMesh(g, whole(make(map), 0.8));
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
  m.userData.plain = true;
  if (of) {
    const faces = of.children.filter((o) => o.userData.mood);
    for (const o of [m, ...faces]) o.userData.as = faces[0].id;
    g.setAttribute("part", new THREE.BufferAttribute(new Float32Array(P.count).fill(of.id % 1000), 1));      // as weld() in fighter.js counts them
  }
  return m;
}
