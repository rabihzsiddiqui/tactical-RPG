/* folds, painted into cloth. The figures are shaded in three flat tones, so a
   broad piece of cloth comes out as one flat colour however it is cut. Painters
   of the time laid the folds in by hand: a dark valley with a hard edge, darker still
   along one side, and next to it the ridge that catches the light. That is what
   this does, over whatever picture the cloth has already, its borders too.

   All of them take a 2d context and the size of the picture, whose left and
   right edges are taken to meet, and keep to what is painted there, so
   holes stay holes. o.seed: which folds, o.deep: how dark they are, 1 is plenty */

import { seeded } from "./ornament.js";

const { PI, abs, max, min, pow, sin } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const VALLEY = "#74647c", CORE = "#4a3d54";

/* one stroke of a wide brush along a line of points. half: half its width along the way, 0 to 1 */
function stroke(x, w, pts, half) {
  const n = 18, line = Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * (pts.length - 1), k = min(pts.length - 2, Math.floor(t)), f = t - k, [a, b, c, d] = [pts[max(0, k - 1)], pts[k], pts[k + 1], pts[min(pts.length - 1, k + 2)]];
    return [0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f));
  });
  const edge = line.map(([px, py], i) => { const [ax, ay] = line[max(0, i - 1)], [bx, by] = line[min(n, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1, r = half(i / n); return [px, py, (-(by - ay) / l) * r, ((bx - ax) / l) * r]; });
  const xs = edge.map((e) => e[0]), lo = min(...xs), hi = max(...xs);
  for (const off of [0, w, -w]) if (lo + off < w + 60 && hi + off > -60) {
    x.beginPath();
    for (const [px, py, nx, ny] of edge) x.lineTo(px + off + nx, py + ny);
    for (const [px, py, nx, ny] of edge.toReversed()) x.lineTo(px + off - nx, py - ny);
    x.fill();
  }
}
/* it runs out to a point at both ends, or only where it begins */
const spindle = (wide, at = 0.55) => (t) => wide * pow(sin(PI * pow(t, Math.log(0.5) / Math.log(at))), 0.75) + 0.6;
const wedge = (wide) => (t) => wide * pow(t, 0.8) + 0.8;

/* a fold: the valley, the dark along one side of it, and the ridge on the other */
function fold(x, w, pts, shape, wide, { deep = 1, lit = 1, side = 1 }) {
  const shift = (k) => pts.map(([a, b], i) => [a + k * wide * shape(1)((i + 0.5) / pts.length), b]);
  const dye = (mode, colour, alpha, line, half) => { x.save(); x.globalCompositeOperation = mode; x.globalAlpha = alpha; x.fillStyle = colour; stroke(x, w, line, half); x.restore(); };
  dye("multiply", VALLEY, 0.8 * deep, pts, shape(wide));
  dye("multiply", CORE, 0.8 * deep, shift(side * 0.45), shape(wide * 0.42));
  if (lit) for (const [mode, k] of [["overlay", 0.2], ["screen", 0.075]]) dye(mode, "#ffeedd", k * lit, shift(-side * 1.55), shape(wide * 0.4));
}
/* source-atop and a blend cannot both be had, so the holes in the cloth are kept by hand */
function within(x, w, h, draw) {
  const { canvas } = x, was = new OffscreenCanvas(canvas.width, canvas.height); was.getContext("2d").drawImage(canvas, 0, 0);
  draw();
  x.save(); x.resetTransform(); x.globalCompositeOperation = "destination-in"; x.drawImage(was, 0, 0); x.restore();
}

/* cloth that hangs from its upper edge: a skirt, a cape, the tails of a coat. n: how many folds,
   wide: how wide they get at the foot, against the room each has, sway: how far they wander */
export function hanging(x, w, h, { n = 12, wide = 0.2, sway = 0.35, seed = 1, deep = 1, lit = 1, from = 0 } = {}) {
  const rnd = seeded(seed), any = (a, b) => a + rnd() * (b - a), room = w / n;
  within(x, w, h, () => {
    for (let i = 0; i < n; i++) {
      const cx = (i + any(0.25, 0.75)) * room, y0 = h * (from + any(0, 0.1)), y1 = h * (rnd() < 0.65 ? 1.02 : any(0.68, 0.9)), drift = any(-sway, sway) * room, side = rnd() < 0.72 ? 1 : -1, big = wide * room * any(0.65, 1.25);
      fold(x, w, [0, 0.33, 0.66, 1].map((t) => [cx + drift * t + room * 0.08 * sin(t * 5 + i), mix(y0, y1, t)]), y1 > h ? wedge : spindle, big, { deep, lit, side });
      // and a shorter one between, that comes up from the hem and closes
      if (rnd() < 0.75) { const bx = cx + room * any(0.4, 0.6), top = h * any(0.4, 0.72), d = any(-0.2, 0.2) * room; fold(x, w, [0, 0.5, 1].map((t) => [bx + d * (1 - t), mix(top, h * 1.02, t)]), wedge, big * any(0.45, 0.75), { deep: deep * 0.9, lit: lit * 0.8, side }); }
    }
  });
}

/* the body of a tunic, that goes all the way round, its front in the middle of the picture and its back at the edges: gathered into the
   belt at its lower edge, and drawn from under both arms toward it. arms: where along it those are, high: how far up */
export function girt(x, w, h, { n = 15, wide = 0.2, seed = 1, deep = 1, lit = 1, arms = [0.25, 0.75], high = 0.3 } = {}) {
  const rnd = seeded(seed), any = (a, b) => a + rnd() * (b - a), room = w / n;
  within(x, w, h, () => {
    for (let i = 0; i < n; i++) {
      const u = (i + any(0.3, 0.7)) / n, near = arms.reduce((a, b) => (abs(b - u) < abs(a - u) ? b : a)), up = any(0.32, 0.62) * (1 - 0.35 * min(1, abs(u - near) * 6)), lean = (near - u) * w * 0.28 * up;
      fold(x, w, [0, 0.5, 1].map((t) => [u * w + lean * pow(1 - t, 1.4), h * mix(1 - up, 1.02, t)]), wedge, wide * room * any(0.7, 1.3), { deep, lit, side: u < 0.5 ? 1 : -1 });
    }
    for (const a of arms) for (const [way, k] of [[1, 0], [1, 1], [1, 2], [-1, 0.4], [-1, 1.4]]) {
      const s = a < 0.5 ? way : -way, x0 = (a + s * (0.025 + 0.012 * k)) * w, y0 = h * (high - 0.1 + 0.11 * k), far = w * (0.17 - 0.03 * k) * any(0.8, 1.1), down = h * any(0.12, 0.26);
      fold(x, w, [[x0, y0], [x0 + s * far * 0.45, y0 + down * 0.25], [x0 + s * far, y0 + down]], (r) => spindle(r, 0.35), wide * room * any(0.45, 0.75), { deep: deep * 0.85, lit, side: s });
    }
  });
}

/* a sleeve or a legging, along the picture's height: rucked at the joint, at, and at its end, and drawn in a slant between */
export function rucked(x, w, h, { n = 9, at = 0.55, wide = 9, seed = 1, deep = 1, lit = 1 } = {}) {
  const rnd = seeded(seed), any = (a, b) => a + rnd() * (b - a);
  within(x, w, h, () => {
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), y = h * mix(at, k, 0.62), cx = any(0, w), long = w * any(0.22, 0.4), slant = h * 0.07 * (k < at ? 1 : -1) * (i % 2 ? 1 : 0.4), bow = h * any(0.01, 0.035);
      for (const o of [0, w / 2]) fold(x, w, [[cx + o - long / 2, y - slant], [cx + o, y + bow], [cx + o + long / 2, y + slant]], (r) => spindle(r), wide * any(0.7, 1.4), { deep, lit, side: 1 });
    }
  });
}

/* a shawl or a mantle that lies on the shoulders and falls from them, going all the way round: long folds from the neck out, that open toward the edge */
export function fallen(x, w, h, { n = 16, wide = 0.17, seed = 1, deep = 1, lit = 1 } = {}) {
  hanging(x, w, h, { n, wide, sway: 0.7, seed, deep, lit, from: 0.05 });
}

/* a row of stitches, for a seam */
export function seam(x, pts, colour = "rgba(20,10,14,0.75)", thick = 3, dash = [11, 8]) {
  x.save(); x.strokeStyle = colour; x.lineWidth = thick; x.lineCap = "round"; x.setLineDash(dash); x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); x.restore();
}
