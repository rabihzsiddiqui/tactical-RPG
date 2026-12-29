/* a woman's face, painted the way drawn.js paints a man's: flat colour, one shade with a hard edge, and ink.

   What makes it hers is in the eyes. The upper lid is one heavy sweep of the brush with single
   lashes fanned out at its end, the iris hangs from it, black above and lit from below, and what there is
   of the white lies half in the cold shade of the lid. The lid itself is
   darker than the cheek as far up as its fold. The nose is a small wedge of shade and no more, and the lips
   have a colour, a line between them that is pressed on at the middle and at the corners, and one
   short dark mark below.

   Millimetres, as in drawn.js. */

import * as THREE from "three";

const { abs, cos, max, min, PI, pow, sin } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const blend = (a, b, t) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

/* One side of it: lid, eye, lashes and brow. t: the tools from drawn.js, with px and mm. m: the mood on that side, s: 1 for her left.
   What `hand` may say of them, on top of what paint() lists:
   lid     the colour on the upper lid, and how strong it is
   brows   the colour of her brows, if it is not that of the ink
   fan     her lashes: [how many, how long the last one is, how far round the first is turned up from the last, in radians, where along the lid they begin]
   sweep   which way the last of them goes, in radians up from straight out
   lower   the same below: [how many, how long]
   paint   what she wears on her skin round the eyes: [a brush stroke, its colour, how strong] */
export function eye({ g, px, mm, flat, stroke, flick }, m, s, { ink, shade, line, any, span, gaze }) {
  const hand = m.hand ?? {}, [from, to] = m.span ?? span, [ex, ey] = m.gaze ?? gaze, wide = to - from, x = (k) => mix(from, to, k);
  const at = (p) => p.map(([X, y, ...w]) => [X * s, y, ...w]), rnd = (a, b) => a + any() * (b - a), L = m.lid, U = m.under, brow = m.brow, fold = m.crease;
  const { lid: [lidded, strong] = [shade, 0.55], brows = ink, fan: [many, long, turn, begin] = [5, 8, 0.9, 0.5], sweep = 0.2, lower: [few, short] = [3, 3], paint = [], socket = 0.42 } = hand;

  // nothing of it may reach the edge of the picture, for that runs on all round the side of her head
  g.save(); g.beginPath(); g.rect(...px(-78, 130), 156 * mm, 160 * mm); g.clip();
  for (const [pts, colour, a] of paint) stroke(at(pts), colour, a);
  /* the hollow beside the root of the nose, from the brow down to the corner of the eye */
  if (socket) flat(at([[brow[1][0] + 1, brow[1][1] - brow[1][2] - 0.6, 1], [mix(brow[1][0], from, 0.7) + 2.5, L(from) + 11], [x(socket * 0.5), L(x(socket * 0.5)) + 3.4], [x(socket), L(x(socket)) + 1, 1], [x(0.12), L(x(0.12)) + 0.4], [from - 2.6, L(from) - 3.6, 1], [from - 4.8, L(from) + 3.4]]), shade, 0.8);
  /* the lid */
  if (fold) flat(at([[from + 0.6, L(from) + 0.4, 1], ...fold.map(([X, y]) => [X, y]), [to + 3.4, L(to) + (fold.at(-1)[1] - L(to)) * 0.55, 1], [to, L(to), 1], [x(0.66), L(x(0.66))], [x(0.33), L(x(0.33))]]), lidded, strong);

  if (!m.shut) {
    const N = 48, edge = Array.from({ length: N + 1 }, (_, i) => mix(from, to, i / N)), high = L(ex) - U(ex);
    const slit = (up = 0, down = 0) => { g.beginPath(); for (const X of edge) g.lineTo(...px(X * s, L(X) + up)); for (const X of edge.toReversed()) g.lineTo(...px(X * s, U(X) - down)); g.closePath(); };
    const under = (k) => { g.beginPath(); for (const X of edge) g.lineTo(...px(X * s, L(X) + 1)); for (const X of edge.toReversed()) g.lineTo(...px(X * s, L(X) - k(X))); g.closePath(); };
    const disc = (X, y, rx, ry, fill, tilt = 0) => { g.fillStyle = fill; g.beginPath(); g.ellipse(...px(X * s, y), rx * mm, ry * mm, tilt, 0, 7); g.fill(); };
    g.fillStyle = m.white ?? "#f6efe8"; slit(); g.fill(); g.save(); slit(0.2, 0.2); g.clip();
    // the white of it rounds away at both ends, and the lid throws a cold shade over it
    g.fillStyle = "#a7afca"; under((X) => high * mix(0.24, 0.5, pow(abs((X - ex) / wide) * 2, 1.4))); g.fill();
    g.fillStyle = "#c98a7c"; g.beginPath(); g.ellipse(...px((from + 1.2) * s, U(from + 1.2) + 0.6), 2.2 * mm, 1.3 * mm, 0, 0, 7); g.fill();

    const R = m.iris ?? 12, H = R * (m.tall ?? 1.1), [rim, dark, pale] = m.hues ?? ["#24100d", "#5a2f1e", "#a0603a"], black = blend(rim, "#050204", 0.55);
    const [, y0] = px(0, ey + H), [, y1] = px(0, ey - H), glow = g.createLinearGradient(0, y0, 0, y1);
    for (const [k, c] of [[0, rim], [0.26, rim], [0.46, dark], [0.66, blend(dark, pale, 0.5)], [0.86, pale], [1, pale]]) glow.addColorStop(k, c);
    disc(ex, ey, R, H, black); disc(ex, ey, R * 0.9, H * 0.92, glow);
    g.save(); g.beginPath(); g.ellipse(...px(ex * s, ey), R * 0.9 * mm, H * 0.92 * mm, 0, 0, 7); g.clip();
    // its threads, dark from the pupil outward and pale from the rim inward
    for (let i = 0; i < 26; i++) {
      const a = mix(PI * 0.98, PI * 2.02, i / 25), c = cos(a), d = sin(a), r = rnd(0.78, 0.96);
      if (i % 2) flick(ex * s + c * R * 0.36, ey + d * H * 0.4, c * R * rnd(0.3, 0.5), d * H * rnd(0.3, 0.46), R * 0.035, dark, { alpha: 0.75 });
      else flick(ex * s + c * R * r, ey + d * H * r, -c * R * rnd(0.2, 0.4), -d * H * rnd(0.2, 0.4), R * 0.055, "#ffffff", { alpha: 0.42 });
    }
    disc(ex, ey + H * 0.06, R * 0.36, H * 0.42, black);
    g.restore();
    g.globalAlpha = 0.74; g.fillStyle = black; under(() => min(high * 0.3, (m.veil ?? 2.6) + 0.8)); g.fill(); g.globalAlpha = 1;
    // the light in it: a tall one and a small one across from it, on the same side in both
    const hx = ex - s * R * 0.4, hy = min(ey + H * 0.34, L(ex) - R * 0.46);
    disc(hx, hy, R * 0.25, R * 0.37, "#ffffff", -0.18); disc(ex + s * R * 0.42, ey - H * 0.42, R * 0.13, R * 0.18, "#ffffff"); disc(ex - s * R * 0.12, ey - H * 0.62, R * 0.07, R * 0.08, "#ffffff");
    g.restore();
  }

  /* the lashes: the sweep of the lid, and single ones fanned out over its end */
  const top = m.lash, down = m.shut ? -1 : 1, on = (k) => { const q = clamp(k) * (top.length - 1), i = min(top.length - 2, Math.floor(q)), f = q - i; return [0, 1, 2].map((n) => mix(top[i][n], top[i + 1][n], f)); };
  stroke(at(top), ink);
  for (let i = 0; i < many; i++) {
    const k = many > 1 ? i / (many - 1) : 1, [X, y, w] = on(mix(begin, 0.93, k)), a = down * mix(sweep + turn, sweep, pow(k, 0.8)), l = long * mix(0.42, 1, pow(k, 0.7)) * rnd(0.88, 1.1);
    flick(X * s, y + down * w * 0.35, cos(a) * l * s, sin(a) * l, max(0.5, w * 0.36), ink, { bend: -down * s * l * 0.16 });
  }
  if (!m.shut) flick((from + 1) * s, L(from) + 0.1, -2.6 * s, -2.2, 0.55, ink, { bend: 0.3 * s });      // at the inner corner it runs down to a point
  if (m.low) {
    stroke(at(m.low), line);
    for (let i = 0; i < few; i++) { const k = few > 1 ? i / (few - 1) : 0.5, X = x(mix(0.58, 0.95, k)), a = mix(1.35, 0.55, k); flick(X * s, U(X) - 0.3, cos(a) * short * s, -sin(a) * short, 0.4, ink, { bend: s * short * 0.12 }); }
  }
  if (fold) stroke(at(fold), line, 0.95);

  /* the brow: one stroke, and where it starts a few hairs that stand up out of it */
  stroke(at(brow), brows);
  for (let i = 0, n = hand.bristle ? 6 : 0; i < n; i++) { const [a, b] = [brow[0], brow[1]], k = i / (n - 1), X = mix(a[0], b[0] + 7, k), y = mix(a[1], b[1] + 1.4, k), l = mix(3, 5, k) * hand.bristle; flick(X * s, y, l * 0.72 * s, l * 0.7, 0.5, brows, { bend: -s * 0.4 }); }
  g.restore();
}

/* the nose, and the mouth when it is shut. edge(x): where the lips meet. M: half as wide as the mouth is.
   lips    [how full the upper one is, how full the lower one is, their colour], curl: how far up the corners go, in millimetres, or the one on her left and the one on her right
   mark    how broad the dark mark below them is */
export function nose({ flat, stroke }, { shade, deep }, { wings: w = 10, drop = 0 }) {
  const n = (y) => y - drop * clamp((102 - y) / 52, 0, 1.1);
  flat([[-w * 0.66, n(47), 1], [0, n(49), 1], [w * 0.66, n(47), 1], [w * 0.26, n(42.8)], [0, n(41.8)], [-w * 0.26, n(42.8)]], shade);
  for (const s of [1, -1]) stroke([[s * w * 0.56, n(46.4), 0.1], [s * w * 0.4, n(46.5), 0.38], [s * w * 0.24, n(45.8), 0.1]], deep, 0.6);
}
/* a little warmth on the cheeks, soft all round */
export function blush({ g, px, mm }, k) {
  for (const s of [1, -1]) {
    const [x, y] = px(s * 47, 73); g.save(); g.translate(x, y); g.rotate(s * 0.12); g.scale(1, 0.5);
    const warm = g.createRadialGradient(0, 0, 0, 0, 0, 19 * mm); for (const [t, a] of [[0, 1], [0.4, 0.72], [0.75, 0.2], [1, 0]]) warm.addColorStop(t, `rgba(206, 84, 62, ${(a * k).toFixed(3)})`);
    g.fillStyle = warm; g.fillRect(-20 * mm, -20 * mm, 40 * mm, 40 * mm); g.restore();
  }
}
export function mouth({ flat, stroke }, { skin, line, deep }, edge, M, { lips: [over, below, colour] = [3.4, 5.4, "#c4564e"], curl = 0, mark = 1, up = 0 }) {
  const c = edge(0), [left, right] = [curl].flat(), lift = (k) => (k < 0 ? right ?? left : left), d = (k) => edge(M * k), upper = blend(skin, blend(colour, "#4a1014", 0.42), 0.86), lower = blend(skin, colour, 0.78);
  flat([[-M, d(-1) + lift(-1), 1], [-M * 0.52, d(-0.52) + over * 0.72], [-M * 0.17, c + over], [0, c + over * 0.74, 1], [M * 0.17, c + over], [M * 0.52, d(0.52) + over * 0.72], [M, d(1) + lift(1), 1], [M * 0.5, d(0.5)], [0, c - 0.2], [-M * 0.5, d(-0.5)]], upper);
  flat([[-M * 0.86, d(-0.86) + lift(-1) * 0.6, 1], [-M * 0.4, d(-0.4)], [0, c - 0.2], [M * 0.4, d(0.4)], [M * 0.86, d(0.86) + lift(1) * 0.6, 1], [M * 0.5, c - below * 0.78], [M * 0.18, c - below], [-M * 0.18, c - below], [-M * 0.5, c - below * 0.78]], lower);
  stroke([[-M * 0.42, c - below * 0.52, 0.1], [-M * 0.2, c - below * 0.62, 0.95], [M * 0.04, c - below * 0.6, 0.1]], "#fff4ec", 0.92);
  // the line between them is pressed on in the middle and at the corners
  for (const s of [1, -1]) stroke([[0, c + 0.1, 0.62], [s * M * 0.3, d(s * 0.3) + 0.1, 0.42], [s * M * 0.72, d(s * 0.72) + lift(s) * 0.3, 0.5], [s * M, d(s) + lift(s), 0.85], [s * M * 1.12, d(s) + lift(s) * 1.7, 0.1]], line);
  if (mark) { const y = c - below - 4.4 + up; flat([[-5.2 * mark, y, 1], [0, y - 0.9], [5.2 * mark, y, 1], [2.2 * mark, y - 2.8], [0, y - 3.4], [-2.2 * mark, y - 2.8]], deep); }
}
