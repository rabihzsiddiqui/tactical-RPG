/* what makes one face another's. face.js sculpts and paints a head from a set
   of numbers and curves. Here they are worked out from the few things that a
   likeness hangs on: how broad the jaw is, how long the nose, where the corners of
   the eyes are and what way the lid runs between them. All are in Kaelen's
   measures, millimetres from the head bone; see MOODS in face.js for
   what each comes to be used for. */

import { FORE, JAW, RIDGE, WIDE, through } from "./face.js";

const { PI, min, pow, sin } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const table = (from, to, step, f) => through(Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => { const y = from + i * step; return [y, f(y)]; }));

/* how wide the face is, as so many times what it is in base: at the chin, at
   the corner of the jaw, at the cheekbones and at the temples */
export const breadth = ({ chin = 1, jaw = 1, cheek = 1, temple = 1 }, base = WIDE) => { const by = through([[-20, chin], [22, jaw], [72, cheek], [122, temple]]); return table(-24, 152, 4, (y) => base(y) * by(y)); };
/* his profile, so many millimetres further forward than base's at the chin, the mouth, under the eyes, the brow and the top of the forehead */
export const profile = ({ chin = 0, mouth = 0, eyes = 0, brow = 0, top = 0 }, base = FORE) => { const by = through([[-14, chin], [26, mouth], [66, eyes], [108, brow], [140, top]]); return table(-26, 162, 4, (y) => base(y) + by(y)); };
/* the lower edge of the jaw: how much lower it is under the ear, and at the chin. corner: how much of a corner it has, from 0, where it runs from the
   lobe of the ear to the chin in one slant, to 1, where it comes straight down behind the cheek as far as the mouth and only there turns forward: a grown man's */
const CORNER = through([[-26, 62], [-21, 45], [-15, 27], [-8, 13.5], [2, 5.6], [15, 0.6], [32, -4.6], [52, -10.6], [74, -17], [92, -20.5]]);
export const jawline = ({ ear = 0, chin = 0, corner = 0 }, base = JAW) => table(-26, 92, corner ? 4 : 6, (z) => mix(base(z), CORNER(z), corner) - mix(ear, chin, (z + 26) / 118));
/* the ridge of the nose: further forward at the tip, half way up it, where a hump would be, and between the eyes */
export const ridge = ({ tip = 0, hump = 0, root = 0 }, base = RIDGE) => { const by = through([[42, tip], [56, tip], [78, hump], [96, root], [118, root * 0.5]]); return table(40, 118, 3, (y) => base(y) + by(y)); };

/* the back of a head as it is from behind, for whoever has short hair or none: broad above the ears, and rounded in under
   the skull to where the neck goes up into it. [y, z, half its width, its height and its depth], as an egg */
export const NAPE = [101, -41, 61, 60, 56];

/* An eye. inner, outer: its corners. top, low: how far the lids stand above
   and below the line between them, peak, sag: how far along it that is most, and
   square, how flat the upper one is there. ink: how heavy the lashes are at the inner
   corner, over the iris and at the outer one, and wing how far they run on past it.
   fold: how far over the lid its crease is. iris: its half width, tall, how much
   higher than wide it is, up: how much above the middle of the eye it
   is and inward: how much nearer the nose. veil: how deep the lid's shade lies on the eye. brow: a brush stroke, [x, y, half its width]. fierce: what is
   different of all these when he strikes. beam: how far the closed lids arch up when
   he is glad, from 0, where they hang as in sleep, to 1, and glad: whatever else is different then. Gives back all that calm, lowered,
   fierce and glad need of it */
export function eyes(calm) {
  const angry = { ...calm, inner: [calm.inner[0] - 1, calm.inner[1] - 1.4], outer: [calm.outer[0] + 1, calm.outer[1] + 1], top: calm.top * 0.66, low: calm.low * 0.7, iris: calm.iris * 0.92, brow: frown(calm.brow), ...calm.fierce };
  return { calm: { ...open(calm), brow: calm.brow }, lowered: { ...shut(calm), brow: calm.brow.map(([x, y, w]) => [x, y - 2.6, w]) }, fierce: { ...open(angry), brow: angry.brow }, glad: { ...shut(calm, mix(0.16, 0.86, calm.beam ?? 0)), brow: calm.brow.map(([x, y, w]) => [x, y + 1.2, w]), ...calm.glad } };
}
/* brows drawn down to the nose and up at their ends */
const frown = (brow) => brow.map(([x, y, w], i) => { const t = i / (brow.length - 1); return [x - mix(3.6, 0, min(1, t * 1.6)), y - mix(6.4, -2.4, pow(t, 0.8)), w * mix(1.25, 1.05, t)]; });

const arc = (t, at, square) => pow(sin((t < at ? t / at : (1 - t) / (1 - at)) * PI / 2), square);
const T = [0, 0.07, 0.18, 0.34, 0.5, 0.66, 0.82, 0.93, 1];
function lids({ inner: [x0, y0], outer: [x1, y1], top, low, peak = 0.42, sag = 0.6, square = 0.8 }) {
  const x = (t) => mix(x0, x1, t), y = (t) => mix(y0, y1, t);
  return [x, (t) => y(t) + top * arc(t, peak, square) + 0.2, (t) => y(t) - low * arc(t, sag, 0.85) - 0.2];
}
function open(e) {
  const { inner: [x0], outer: [x1], ink = [0.5, 2.2, 2.6], wing = [6, 0.6], fold = 4.6, iris, tall = 1, veil, up = 0, inward = 0.5, under = 0.8 } = e, [x, over, below] = lids(e), mid = (x0 + x1) / 2 - inward;
  const lash = [[x0 - 1.5, over(0) - 0.8, 0.3], ...[0.2, 0.42, 0.68, 0.9].map((t, i) => [x(t), over(t) + mix(0.4, 1, t), mix(...(t < 0.42 ? [ink[0], ink[1], t / 0.42] : [ink[1], ink[2], (t - 0.42) / 0.58])) * (i === 3 ? 0.8 : 1)]), [x1 + wing[0] * 0.45, over(1) + wing[1] * 0.4 + 0.4, ink[2] * 0.5], [x1 + wing[0], over(1) + wing[1], 0.2]];
  const t = (mid - x0) / (x1 - x0);
  return {
    spark: undefined, span: [x0, x1], gaze: [mid, mix(below(t), over(t), 0.5) + up], iris, tall, ...(veil === undefined ? {} : { veil }), lid: through(T.map((k) => [x(k), over(k)])), under: through(T.map((k) => [x(k), below(k)])), lash,
    low: [[x(0.25), below(0.25) - 0.2, 0.1], [x(0.52), below(0.52) - 0.4, under * 0.6], [x(0.78), below(0.78) - 0.3, under], [x(0.97), below(0.97), under * 0.5]],
    crease: fold ? [[x(0.12), over(0.12) + fold * 0.7, 0.2], [x(0.45), over(0.45) + fold, 0.55], [x(0.98), over(0.98) + fold * 1.05, 0.2]] : null,
  };
}
/* and the same eye closed, the lashes lying along where the lower lid was, or as much further up as high says */
function shut(e, high = 0.16) {
  const { inner: [x0], outer: [x1], ink = [0.5, 2.2, 2.6], wing = [6, 0.6] } = e, [x, over, below] = lids(e), k = (t) => mix(below(t), over(t), high);
  return { shut: true, span: [x0, x1], gaze: [(x0 + x1) / 2, 97], lid: through(T.map((t) => [x(t), over(t)])), under: through(T.map((t) => [x(t), below(t)])),
    lash: [[x0, k(0), 0.3], [x(0.22), k(0.22), ink[1] * 0.6], [x(0.5), k(0.5), ink[1] * 0.85], [x(0.78), k(0.78), ink[2] * 0.85], [x1, k(1) + 0.2, ink[2] * 0.6], [x1 + wing[0], k(1) + wing[1] * 0.4, 0.2]],
    crease: [[x(0.08), over(0.1) + 0.4, 0.2], [x(0.45), over(0.45) - 0.6, 0.5], [x(1), over(1) + 1.6, 0.2]], low: null };
}

/* how the pen and the shade go on a face, see paint() and umbra() in drawn.js: a man's, lean and dark in the hollow of the cheek, and a
   woman's, where there is only the side of the nose and a narrow shade along the cheek. Everyone changes some of it */
export const man = (o = {}) => ({
  lashes: [3, 4.6, 2], socket: 0.62, bristle: 0.9, lip: 1, tuft: 1, feather: 4,
  cheek: [[52, 150, 1], [58, 128], [62.5, 112], [65, 101], [64, 90], [60, 79], [52, 68], [43, 58], [33, 49, 1], [42, 47], [49, 39], [51, 27], [46, 13], [36, 1], [24, -9, 1], [16, -22]],
  nose: [[8, 107, 1], [5.4, 97], [3.4, 82], [2.2, 66], [2.2, 55], [4.5, 49.5, 1], [10, 44.5], [22, 40, 1], [18.5, 49], [15.5, 56], [12.4, 66], [11.6, 77], [13.6, 87], [19, 93, 1], [14.5, 101]], ...o,
});
export const woman = (o = {}) => ({
  soft: true, lashes: [5, 8, 3], socket: 0.42, bristle: 0.3, lip: 0.62, tuft: 1, feather: 0,
  cheek: [[60, 150, 1], [66, 126], [70, 108], [71, 92], [70, 76], [66, 60], [60, 46], [52, 32], [42, 18], [31, 4], [20, -8, 1], [14, -20]],
  nose: [[7.6, 100, 1], [5, 90], [3, 76], [1.6, 62], [2, 52.5, 1], [6, 47], [14, 43.5, 1], [11.5, 50], [9.6, 58], [8, 70], [8.4, 82], [12, 92, 1]], ...o,
});
