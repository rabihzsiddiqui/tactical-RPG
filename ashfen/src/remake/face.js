/* Kaelen's head, sculpted after the heads on his character sheet.

   It is modelled the way a sculptor builds one up: a skull, a wedge of a
   face hung on it, then brow ridge, cheekbones, nose, lips and chin pressed
   on or scooped out, each blended into the last. form() is that sculpture,
   as a distance: how far a point is from the skin. A grid of rays from the
   middle of the head finds the surface.

   There are no lines drawn on the shape. Contours come from the ink pass in
   paint.js, which finds them for whatever angle he is seen from. Only what
   is colour and not form is painted: brows, lashes, eyes, the mouth.

   Millimetres from the head bone: x to his left, y up, z forward. The lash
   line is at y 99, the point of the chin at -19, the crown at 225. */

import * as THREE from "three";
import { canvas, texture } from "./ornament.js";

const { abs, max, min, hypot, pow, exp, sqrt, cos, sin, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const bell = (x, w) => exp(-(x / w) * (x / w));

/* a smooth curve through [input, output] pairs */
function through(pts) {
  const m = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], h = x1 - x0, t = (x - x0) / h, u = 1 - t;
      return y0 * (1 + 2 * t) * u * u + m[i - 1] * h * t * u * u + y1 * t * t * (3 - 2 * t) - m[i] * h * t * t * u;
    }
    return pts[pts.length - 1][1];
  };
}

/* joining two forms, k millimetres of clay in the seam; and scooping one out of another */
const join = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const scoop = (a, b, k) => -join(-a, b, k);
const both = (a, b, k) => -join(-a, -b, k);

const egg = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const X = (x - cx) / rx, Y = (y - cy) / ry, Z = (z - cz) / rz, k0 = hypot(X, Y, Z), k1 = hypot(X / rx, Y / ry, Z / rz);
  return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
/* a rod between two points, thicker at one end than the other */
const rod = (x, y, z, a, b, ra, rb) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  return hypot(px - bx * t, py - by * t, pz - bz * t) - mix(ra, rb, t);
};

/* the face as a wedge: half its width, how far forward it comes, and how
   square it is from above (2 is an ellipse, less is an arrowhead) */
const WIDE = through([[-22, 40], [-12, 43], [-4, 47.5], [4, 54], [15, 60.5], [25, 65], [45, 71], [62, 74], [84, 75.5], [104, 75], [122, 72], [150, 60]]);
const FORE = through([[-22, 86], [-16, 93], [-8, 97], [2, 97.5], [14, 97], [28, 99], [45, 99], [62, 97], [84, 95], [100, 95], [112, 97], [124, 95], [140, 86], [160, 66]]);
const BLUNT = through([[-20, 1.42], [-10, 1.55], [4, 1.78], [25, 1.95], [50, 2.05], [84, 2.15], [104, 2.3], [140, 2.4]]);
/* the lower edge of the jaw, going forward from under the ear to the chin */
const JAW = through([[-26, 60], [-19, 46], [-4, 24], [12, 5], [50, -8.5], [80, -17.5], [92, -19.5]]);

/* the ridge of the nose, dead straight from between the brows to the tip,
   and how steeply its sides fall away */
const RIDGE = through([[40, 127], [50, 126], [53.5, 125.2], [58, 123], [77, 111.4], [92, 101.4], [100, 97], [108, 96.5]]);
const WALL = through([[42, 1.5], [56, 1.85], [80, 1.9], [100, 1.35]]);

function form(x, y, z) {
  const a = abs(x), r = hypot(x, z);
  // the skull
  let d = egg(a, y, z, 0, 133, 2, 75, 92, 91);
  // the wedge of the face, and the plane under the jaw that cuts it off
  const Y = clamp(y, -30, 160), n = BLUNT(Y), s = a / (r + 1e-6), c = abs(z) / (r + 1e-6);
  const R = pow(pow(s / WIDE(Y), n) + pow(c / (z > 0 ? FORE(Y) : 34), n), -1 / n);
  let face = (r - R) * 0.88;
  face = both(face, (JAW(z) + 3 * (1 - clamp(a / 40)) * clamp((78 - z) / 30) - y) * 0.9, 9);
  d = join(d, both(face, y - 138, 30), 16);

  if (z > 0) {
    d = join(d, rod(a, y, z, [8, 108, 94], [56, 117, 66], 6, 5), 12);                 // brow ridge
    d = scoop(d, egg(a, y, z, 34, 98.5, 101, 20, 9, 12), 10);                       // eye socket
    d = scoop(d, egg(a, y, z, 14, 97, 103, 6, 11, 9), 9);                            // the hollow by the bridge of the nose
    d = join(d, egg(a, y, z, 47, 78, 56, 18, 13, 18), 22);                             // cheekbone
    d = join(d, egg(a, y, z, 0, 30, 80, 25, 15, 22), 10);                             // the muzzle
    d = join(d, egg(a, y, z, 0, -7, 85, 11.5, 10, 13), 10);                             // chin
    // the nose: a straight ridge, a small tip, and wings no wider than they must be
    let nose = (z - RIDGE(y) + WALL(y) * (sqrt(a * a + 3) - 1.732)) * 0.55;
    nose = join(nose, egg(a, y, z, 7, 50, 101, 4.2, 5, 7), 4);
    nose = both(nose, (42 + (z - 97) * 0.4 - y) * 0.9, 1.8);                      // cut off underneath, rising to the tip
    nose = both(nose, max((y - 108) * 0.8, 80 - z), 10);
    d = join(d, nose, 6);
    d = scoop(d, egg(a, y, z, 4.4, 45.5, 105, 1.7, 2, 3.6), 1.5);                     // nostril
    // lips, barely there
    d = join(d, rod(a, y, z, [0, 33, 98.2], [15, 30.4, 91], 2.6, 0.8), 4);
    d = join(d, rod(a, y, z, [0, 25, 97.2], [12, 26.4, 91.5], 3.3, 1), 4);
  }
  return d;
}

/* the eye is let into the skin a little, so the lid stands proud of it */
const LID = through([[19, 94.2], [27, 96.8], [38, 98.9], [51, 100.3], [63, 100.7]]);
const UNDER = through([[19, 93.8], [29, 92.7], [41, 93.2], [53, 95.9], [63, 100.4]]);

/* the skin along a ray from the middle of the head */
const MIDDLE = [0, 62, 26];
function cast(dx, dy, dz) {
  let far = 210, near = 20;
  for (let t = 185; t > 20; t -= 7) { if (form(MIDDLE[0] + dx * t, MIDDLE[1] + dy * t, MIDDLE[2] + dz * t) < 0) { near = t; far = t + 7; break; } }
  for (let i = 0; i < 11; i++) { const m = (near + far) / 2; if (form(MIDDLE[0] + dx * m, MIDDLE[1] + dy * m, MIDDLE[2] + dz * m) < 0) near = m; else far = m; }
  const p = [MIDDLE[0] + dx * near, MIDDLE[1] + dy * near, MIDDLE[2] + dz * near], a = abs(p[0]);
  if (p[2] > 40 && a > 19 && a < 63) {
    const in_ = min(LID(a) - p[1], p[1] - UNDER(a));
    if (in_ > -1) p[2] -= 1.8 * clamp((in_ + 1) / 1.6);
  }
  return p;
}
const slope = (p, h) => {
  const n = [0, 1, 2].map((k) => { const q = [...p], o = [...p]; q[k] += h; o[k] -= h; return form(...q) - form(...o); }), l = hypot(...n) || 1;
  return n.map((v) => v / l);
};

/* rays closer together over the face, and closest across the nose and eyes */
const NU = 132, NV = 120;
const turnAt = (u) => { const s = u * 2 - 1; return Math.sign(s) * PI * (0.3 * abs(s) + 0.7 * pow(abs(s), 2.6)); };
const tiltAt = through([[0, -1.52], [0.12, -0.98], [0.3, -0.55], [0.72, 0.62], [0.86, 1.0], [1, 1.56]]);

/* where the painting lies: straight on to the face, WIDTH millimetres
   across. Anything off it is plain skin. */
const SHEET = { x0: -80, x1: 80, y0: -30, y1: 130 }, PX = 2048;
const uvOf = (x, y, z) => (z > 30 ? [clamp((x - SHEET.x0) / 160), clamp((y - SHEET.y0) / 160)] : [x < 0 ? 0 : 1, clamp((y - SHEET.y0) / 160)]);

function paint({ skin, ink }) {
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
      const at = (p) => p.map(([x, y, w]) => [x * s, y, w]);
      wash(at([[19, 99, 2], [38, 104, 4.2], [62, 108, 3.6]]), rust, 0.4);                  // under the brow
      wash(at([[26, 91, 1], [44, 91.6, 2.2], [61, 97.6, 1]]), rust, 0.2);                   // under the eye
      // the eye, filled to the lids
      g.fillStyle = "#cdb394"; g.beginPath();
      for (let x = 19; x <= 63; x++) g.lineTo(...px(x * s, LID(x)));
      for (let x = 63; x >= 19; x--) g.lineTo(...px(x * s, UNDER(x)));
      g.fill(); g.save(); g.clip();
      const disc = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(...px(x * s, y), (r / 160) * PX, 0, 7); g.fill(); };
      disc(40, 97.4, 6.4, "#2a120e"); disc(40, 97.2, 5.4, "#4c2c1e"); disc(40, 97.4, 2.6, "#120a0a"); disc(38 + (s < 0 ? 4 : 0), 97.6, 0.9, "#e8ddd0");
      g.restore();
      stroke(at([[18, 93.6, 0.6], [27, 97.2, 1.7], [38, 99.6, 2.5], [51, 101, 2.6], [61, 101.4, 1.6], [68, 102.6, 0.2]]), ink);   // upper lashes
      stroke(at([[29, 92.3, 0.1], [41, 92.8, 0.5], [53, 95.5, 0.8], [62, 99.8, 0.4]]), line);                                       // lower
      stroke(at([[25, 100.4, 0.2], [40, 104.4, 0.5], [62, 106.2, 0.2]]), line, 0.75);                                                    // the fold of the lid
      // the brow: a straight heavy bar, blunt by the nose, running out to a point
      stroke(at([[11.5, 101.8, 1], [15.5, 104.4, 3.5], [28, 108.2, 4.1], [43, 111.8, 3.6], [57, 114.4, 2.4], [73, 116, 0.3]]), ink);
    }
    // the mouth, level and shut
    stroke([[-24, 28, 0.1], [-14, 28.9, 0.7], [-4, 29.4, 0.95], [0, 29.1, 0.9], [4, 29.4, 0.95], [14, 28.9, 0.7], [24, 28, 0.1]], ink);
    wash([[-14, 25.5, 1], [0, 24.6, 3], [14, 25.5, 1]], "#b0664a", 0.35);
    wash([[-10, 18.5, 0.5], [0, 17.6, 2], [10, 18.5, 0.5]], rust, 0.5);
  }));
}

/* a grid of points as a mesh: at(i, j) gives [position, uv, normal] */
function grid(nu, nv, at) {
  const pos = [], uv = [], nor = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, t, n] = at(i / nu, j / nv); pos.push(...p); uv.push(...t); if (n) nor.push(...n); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (nor.length) g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
  return g;
}

/* an ear: a tilted dish with a rolled rim, narrowing to the lobe */
function ear(side, place) {
  const oval = (th, r) => {
    const up = sin(th), w = (up > 0 ? 14.5 : 14.5 - 6 * up * up) * r;
    return [side * (75.5 + 4.5 * r * r - cos(th) * 2.5 * r), 77 + up * 27 * r, -17 + cos(th) * w - up * 5 * r];
  };
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 28 }, (_, i) => new THREE.Vector3(...place(oval((i / 28) * PI * 2, 1)))), true);
  const roll = new THREE.TubeGeometry(curve, 44, 0.0027, 6, true), g = roll.attributes.uv;
  for (let i = 0; i < g.count; i++) g.setXY(i, 0, 0.1);
  return [roll, grid(24, 6, (u, v) => [place(oval(u * PI * 2, v)), [0, 0.1]])];
}

/* at: where the head bone is, in the bind pose.
   make(map): the skin material for a painted texture.
   Gives back { head, face }: everything to fix to the head bone, and the
   one mesh of it that a circlet can be fitted to. */
export function carve({ at, make, skin, ink }) {
  const mat = make(paint({ skin, ink })), head = new THREE.Group();
  const place = (p) => [p[0] / 1000 + at.x, p[1] / 1000 + at.y, p[2] / 1000 + at.z];
  // one half is sculpted and the other is its reflection
  const half = new Map();
  const point = (turn, tilt) => {
    const key = abs(turn).toFixed(4) + tilt.toFixed(4);
    if (!half.has(key)) {
      const p = cast(sin(abs(turn)) * cos(tilt), sin(tilt), cos(turn) * cos(tilt));
      // light it as broad planes: near the nose and mouth its own form, elsewhere a simpler one
      const fine = p[2] > 60 ? bell(p[0], 18) * bell(p[1] - 62, 44) : 0, a = slope(p, 1.5), b = slope(p, 13), n = a.map((v, k) => mix(b[k], v, 0.2 + 0.8 * fine)), l = hypot(...n);
      half.set(key, [p, n.map((v) => v / l)]);
    }
    const [p, n] = half.get(key), s = turn < 0 ? -1 : 1;
    return [[p[0] * s, p[1], p[2]], [n[0] * s, n[1], n[2]]];
  };
  const face = new THREE.Mesh(grid(NU, NV, (u, v) => { const [p, n] = point(turnAt(u), tiltAt(v)); return [place(p), uvOf(...p), n]; }), mat);
  head.add(face);
  for (const s of [1, -1]) for (const g of ear(s, place)) head.add(new THREE.Mesh(g, mat));
  for (const m of head.children) m.userData.light = m !== face;   // only the face throws a shadow, on to the neck
  return { head, face };
}

/* the neck, from inside the collar up into the skull. It follows the neck
   bone below and the head above. foot, at: those two joints. */
export function neck({ bones, foot, at, make, skin }) {
  const lo = foot.y - 0.03, hi = at.y + 0.045;
  const g = grid(40, 16, (u, v) => {
    const th = u * PI * 2 - PI, y = mix(lo, hi, v), k = (y - lo) / (hi - lo), front = cos(th);
    let r = mix(0.05, 0.045, k) + 0.016 * bell(k, 0.3);
    r += 0.0028 * bell(abs(th) - mix(0.32, 1.5, k), 0.26) - 0.0015 * bell(abs(th) - mix(0.72, 1.9, k), 0.25);      // the cords, from behind the ear to the pit of the throat
    if (front > 0) r += 0.004 * bell(th, 0.22) * bell(k - 0.55, 0.16);                                             // the apple
    return [[sin(th) * r + mix(foot.x, at.x, k), y, cos(th) * r * 1.08 + mix(foot.z + 0.004, at.z + 0.012, k)], [u, k]];
  });
  const P = g.attributes.position, idx = [], w = [];
  for (let i = 0; i < P.count; i++) { const t = clamp((P.getY(i) - foot.y - 0.01) / (at.y - foot.y + 0.005)), s = t * t * (3 - 2 * t); idx.push(0, 1, 0, 0); w.push(1 - s, s, 0, 0); }
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(idx, 4));
  g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(w, 4));
  // the shade the jaw casts, painted in: low in front under the chin, climbing to the ears
  const map = texture(canvas(256, 256, (c) => {
    c.fillStyle = skin; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#a8663e";
    for (let i = 0; i < 6; i++) {
      c.globalAlpha = 0.16; c.beginPath(); c.moveTo(0, 0);
      for (let x = 0; x <= 256; x += 4) c.lineTo(x, 256 * (0.42 + 0.2 * bell(x - 128, 26) + 0.05 * bell(abs(x - 128) - 60, 18) - i * 0.006));
      c.lineTo(256, 0); c.fill();
    }
  }));
  const m = new THREE.SkinnedMesh(g, make(map));
  m.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  return m;
}
