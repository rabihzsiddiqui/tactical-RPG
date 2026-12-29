/* An ear, as one is built: a hollow that leads into the head, a ridge that goes
   round behind it, a groove, and the rolled rim outside that, which starts over
   the opening, runs over the top and down behind, and flattens out into the lobe.
   In front of the hollow stands the little flap, and there and at the lobe the
   whole of it grows out of the cheek.

   It is made in rings round the middle of the hollow. at(th) gives for every
   direction how far out the edge of the ear is, how wide its rim is and where the
   hollow begins. th is in degrees: 0 forward, 90 up, 180 back, 270 down. All
   in millimetres.

   The pen is told where to draw by the numbers in `part`, see weld() in fighter.js:
   the rim is one piece and the hollow another, and what lies between them counts
   as the skin of the face, which it goes over into. So there are three lines in an ear, the
   ones anybody would draw, however far off it is. */

import * as THREE from "three";
import { kept } from "./tape.js";

const { abs, cos, exp, hypot, max, min, pow, sin, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bell = (x, w) => exp(-(x / w) * (x / w));

/* a closed curve through [direction, value] pairs */
const ring = (pts) => {
  const n = pts.length, P = [...pts.slice(-2).map(([a, v]) => [a - 360, v]), ...pts, ...pts.slice(0, 3).map(([a, v]) => [a + 360, v])];
  return (th) => {
    const x = ((th % 360) + 360) % 360;
    let i = 1; while (i < n + 2 && P[i + 1][0] <= x) i++;
    const [x0, y0] = P[i - 1], [x1, y1] = P[i], [x2, y2] = P[i + 1], [x3, y3] = P[i + 2], h = x2 - x1, t = (x - x1) / h, u = 1 - t, a = (y2 - y0) / (x2 - x0), b = (y3 - y1) / (x3 - x1);
    return y1 * (1 + 2 * t) * u * u + a * h * t * u * u + y2 * t * t * (3 - 2 * t) - b * h * t * t * u;
  };
};
const polar = (pts) => pts.map(([f, u]) => [((Math.atan2(u, f) * 180) / PI + 360) % 360, hypot(f, u)]).sort((a, b) => a[0] - b[0]);

/* the edge of it, [forward, up] */
const EDGE = ring(polar([[10, 1], [11, 6], [12.6, 13], [12.2, 20], [8.6, 27], [1, 31.6], [-8, 30.8], [-16, 25.6], [-20.6, 17.4], [-21.6, 8], [-20.2, -1], [-17.2, -9], [-13.6, -16], [-9.6, -22.4], [-3, -26.2], [4, -24.4], [8.2, -18], [9.6, -11], [10, -5]]));
/* how wide the rim is: from nothing over the opening, broadest at the top, gone before the lobe */
const RIM = ring([[0, 0.8], [22, 1.1], [37, 3], [52, 4.6], [76, 5.6], [120, 5.6], [150, 5], [185, 4.3], [212, 3.4], [234, 1.8], [250, 1], [300, 0.9], [340, 0.8]]);
/* and where the hollow begins, the flap reaching in over it from the front */
const HOLLOW = ring([[0, 3], [18, 3.9], [38, 6.6], [58, 9.8], [80, 11.4], [105, 11.8], [130, 12], [155, 12], [180, 11.6], [205, 11.2], [230, 10.8], [255, 10.4], [275, 9.4], [298, 10.4], [318, 7], [340, 3.8]]);

const NU = 44, ROWS = 14, SEAM = -21, from = (a, to) => abs(((a - to + 540) % 360) - 180);      // how many degrees off it is
/* side: 1 for his left. place: from millimetres on the head to where it is on the figure. skin(y, z): how far out to the
   side the head goes there. big: how large it is, low: how much further down, back: how far behind the middle of the head, off: how far it stands off behind, in degrees,
   lean: how far its top is tipped back. tip: for the forest people, [which way it is drawn out to a point, by how much]. shade(k): where on the face's own painting it is as dark as k, from 0, skin, to 1, the bottom of the hollow */
export function ear(side, { place, skin, shade, big = 1, low = 0, back = 12, off = 18, lean = 11, tip = null }) {
  const { pos, uv, nor, part } = kept(`ear ${side}`, () => {
    const A = (off * PI) / 180, B = (lean * PI) / 180, C = [73 - low, -back], N = [cos(A), 0, sin(A)], root = skin(C[0], C[1] + 9 * big) + 10.4 * big * sin(A);
    // a place in the ear, h out from the plane of it, on the head
    const far = tip && EDGE(tip[0]), [tf, tu] = tip ? [cos(tip[0] * PI / 180), sin(tip[0] * PI / 180)] : [0, 0];
    const set = (f, u, h, drawn = tip) => {
      if (drawn) { const s = f * tf + u * tu, t = f * tu - u * tf, q = clamp((s - 3) / (far - 3)), S = s + tip[1] * pow(q, 1.5), W = t * (1 + 0.25 * bell(q - 0.3, 0.3)) * pow(1 - q * q, 0.42 * q); f = S * tf + W * tu; u = S * tu - W * tf; }
      const F = (f * cos(B) - u * sin(B)) * big, U = (u * cos(B) + f * sin(B)) * big;
      return [root - F * sin(A) + h * big * N[0] + max(0, U) * 0.07, C[0] + U, C[1] + F * cos(A) + h * big * N[2]];
    };
    /* from the middle outward, over the rim and round behind it: [how far from the middle, how far out, how dark, which piece, how much
       plainer it is lit than it is shaped]. The turns in it are small and close together, and lit as they are they would all fill up with ink */
    const across = (a) => {
      const R = EDGE(a), w = RIM(a), H = HOLLOW(a), G = R - w, rim = ease(1, 3.4, w), flap = max(0, 1 - from(a, -4) / 38), lobe = bell(from(a, 262), 34);
      const lip = 0.7 + 1.5 * flap + 0.9 * bell(from(a, 268), 16), crest = mix(0.4, 1.9, rim) + 1.2 * lobe, groove = mix(0.2, -2.1, rim) + 0.9 * lobe, floor = -7.4 + 4 * bell(from(a, 34), 20);      // the root of the rim runs down into the hollow
      const fork = 0.42 * bell(from(a, 78), 24);                                                       // the dip between the two arms of the ridge, up in front
      return [
        [0, -7.4, 1, 2, 1], [0.42 * H, mix(-7.4, floor, 0.6), 1, 2, 0.6], [0.76 * H, mix(floor, lip, 0.16), 1, 2, 0.6], [0.95 * H, mix(floor, lip, 0.62), 0.85, 2, 0.5],
        [H, lip, 0.2, 2, 0.6], [mix(H, G, 0.36), crest, fork * 0.4, 0, 0.6], [mix(H, G, 0.72), mix(crest, groove, 0.55), 0.1 + fork, 0, 0.6], [G, groove, 0.45 * rim + fork * 0.6, 0, 0.6],
        [G + 0.08 * w, groove + 0.6 * w + 0.2, 0.2 * rim, 1, 0.75], [G + 0.42 * w, groove + 0.92 * w + 0.5, 0, 1, 0.75], [R - 0.12 * w, groove + 0.7 * w, 0, 1, 0.6], [R, groove + 0.1 * w, 0, 1, 0.2],
        [R - 0.9, groove - 0.34 * w - 0.8, 0.1, 1, 0],
      ];
    };
    const P = [], T = [], M = [], K = [];
    for (let i = 0; i <= NU; i++) {
      const a = SEAM + (i / NU) * 360, th = (a * PI) / 180, c = cos(th), s = sin(th), R = EDGE(a), grown = from(a, 343) < 41, rows = across(a);      // there it is one with the cheek
      rows.forEach(([r, h, dark, piece, plain], j) => {
        let p = set(r * c, r * s, h);
        if (grown && j > 4) {      // it goes down to the skin, and on under it
          const q = set(...((k) => [k * c, k * s])(mix(HOLLOW(a), R * (1 + 0.2 * ease(41, 26, from(a, 343))), (j - 4) / 5)), 0), x = skin(q[1], q[2]), t = ease(4, 8, j);
          p = [mix(p[0], x, t) - 0.7 * max(0, j - 7.6), mix(p[1], q[1], t), mix(p[2], q[2], t)];
        }
        if (piece === 2) p[0] = max(p[0], skin(p[1], p[2]) + 0.5);      // his head has no hole in it, so the hollow is only as deep as there is room for
        P[j * (NU + 1) + i] = p; T[j * (NU + 1) + i] = shade(dark); M[j * (NU + 1) + i] = grown && piece === 1 ? 0 : piece; K[j * (NU + 1) + i] = plain;
      });
      const q = set(R * 0.6 * c, R * 0.6 * s, -9, null), j = ROWS - 1;      // and behind, in under the skin of his head
      P[j * (NU + 1) + i] = [min(q[0], skin(q[1], q[2]) - 1.5), q[1], q[2]]; T[j * (NU + 1) + i] = shade(0.6); M[j * (NU + 1) + i] = grown ? 0 : 1; K[j * (NU + 1) + i] = 0;
    }
    // the way each place faces, from its neighbours all round it
    const at = (i, j) => P[clamp(j, 0, ROWS - 1) * (NU + 1) + ((i + NU) % NU)], pos = [], nor = [];
    for (let j = 0; j < ROWS; j++) for (let i = 0; i <= NU; i++) {
      const p = P[j * (NU + 1) + i], k = K[j * (NU + 1) + i], [a, b, c, d] = [at(i + 1, j), at(i - 1, j), at(i, j + 1), at(i, j - 1)], U = a.map((v, k) => v - b[k]), V = c.map((v, k) => v - d[k]);
      const o = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], l = hypot(...o) || 1, n = o.map((v, q) => mix(v / l, N[q], k)), m = hypot(...n) || 1;
      pos.push(...place([p[0] * side, p[1], p[2]])); nor.push((n[0] / m) * side, n[1] / m, n[2] / m);
    }
    return { pos: new Float32Array(pos), uv: new Float32Array(T.flat()), nor: new Float32Array(nor), part: new Float32Array(M) };
  }), idx = [];
  for (let j = 0; j < ROWS - 1; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; if (side > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a + 1, a, b, b + 1, a + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("part", new THREE.BufferAttribute(part, 1));
  g.setIndex(idx);
  return g;
}
