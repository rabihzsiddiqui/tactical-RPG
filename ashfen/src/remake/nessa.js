/* Nessa, a scout and archer. She wears cloth and leather where Kaelen and
   Bram wear plate, so most of what she has on is drawn as whole garments that
   bend with several bones at once (wear() and cord() below) and not as plates
   that ride one each. Her head is of the same clay as theirs, wrapped in a
   scarf with a hood over it, so that no hair is seen; the hood's long point
   is a Tail. Her bow, her quiver and the guard on her bow arm are made here
   as well. fighter.js has her in its WARDROBE. */

import * as THREE from "three";
import { Archery } from "./archery.js";
import { cut, plate, sheet } from "./armour.js";
import { Cloth } from "./cloth.js";
import { MIDDLE, MOODS, carve, cast, neck, through } from "./face.js";
import { border, canvas, crest, gilding, scroll, seeded, texture } from "./ornament.js";
import { Tail } from "./tail.js";

const { PI, abs, cos, hypot, max, min, pow, sign, sin, sqrt } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const GREEN = 0x1d3a28, MOSS = 0x8a8c62, TUNIC = "#3c5031", LEATHER = 0x4d3b27, HIDE = 0x33281d, BOOT = 0x3f3122, TROUSERS = 0x413829, GOLD = 0xb39a62, THREAD = "#d2b878", WOOD = 0x4c2f1c, SKIN = "#d3a27c";
/* for her sheet, which takes some of her apart: what makes up her head and shoulders. The mantle's colour is all in its picture */
export const HOODED = [GREEN, MOSS, 0xffffff].map((c) => new THREE.Color(c).getHexString());

/* ------------------------------------------------------------------ head */

/* narrower than Kaelen's from the cheek down, with a smaller chin, a finer nose and wider eyes */
const shape = {
  wide: through([[-22, 15], [-16, 21.5], [-8, 30.5], [4, 42], [15, 51], [28, 59.5], [45, 67.5], [62, 72], [84, 73.5], [104, 72.5], [122, 69.5], [150, 58]]),
  fore: through([[-24, 80], [-18, 87], [-12, 91], [-4, 93], [8, 94.5], [18, 96.5], [30, 99.5], [42, 99.5], [62, 97], [84, 93], [98, 89], [106, 89.5], [111, 91], [117, 94.5], [123, 96], [130, 94.5], [142, 87.5], [160, 68]]),
  jawline: through([[-26, 62], [-16, 45], [-4, 28], [10, 12], [28, 2], [50, -6.5], [74, -14], [92, -17.5]]),
  wings: 11.5, flank: 0.9, bridge: 0.3, parting: through([[0, 28.6], [4, 28.9], [11, 28.1], [21, 27.4]]), mouth: 22, ridge: [16, 111, 82], hues: ["#21140b", "#543c1a", "#846d35"], freckles: 26,
};
const lid = through([[19, 95.8], [27, 99.4], [38, 101.6], [51, 100.8], [63, 97.4]]), under = through([[19, 95.2], [29, 92.4], [41, 91.4], [53, 92.6], [63, 96.8]]);
const moods = {
  calm: {
    ...MOODS.calm, ...shape, lid, under, iris: 11.4,
    lash: [[17, 94.8, 0.4], [27, 99.9, 1.5], [38, 102.4, 2.4], [51, 101.8, 2.7], [61, 99.2, 2.2], [70.5, 99.6, 0.2]],
    low: [[33, 91.4, 0.1], [44, 90.9, 0.5], [54, 92.2, 0.8], [63, 96.2, 0.5]],
    crease: [[25, 103.6, 0.2], [40, 106.6, 0.5], [62, 104.4, 0.2]],
    brow: [[13, 107.4, 0.2], [15.5, 108.2, 1.2], [28, 111.8, 1.9], [43, 114.4, 1.7], [57, 114.6, 1.0], [68, 112.6, 0.2]],
    lips: [[[0, 32.2, 99.4], [16, 28.2, 84], 3, 0.6], [[0, 25.4, 98.4], [14.5, 25.6, 84], 3.4, 0.6]],
  },
  lowered: {
    ...MOODS.lowered, ...shape, lid, under,
    brow: [[13, 105.4, 0.2], [15.5, 106.2, 1.2], [28, 109.8, 1.9], [43, 112.4, 1.7], [57, 112.8, 1.0], [68, 111, 0.2]],
    lips: [[[0, 32.2, 99.4], [16, 28.2, 84], 3, 0.6], [[0, 25.4, 98.4], [14.5, 25.6, 84], 3.4, 0.6]],
  },
  /* taking aim: brows down, eyes narrowed on the mark, teeth set */
  fierce: {
    ...MOODS.fierce, ...shape, ridge: [13, 105, 86], jaw: 3, iris: 10.2, spark: 97,
    lid: through([[19, 94.6], [27, 97], [38, 99.2], [51, 99.8], [63, 97.8]]), under: through([[19, 94.2], [29, 92.2], [41, 91.6], [53, 93], [63, 97.2]]),
    lash: [[16, 93.4, 0.4], [27, 97.6, 1.6], [38, 100, 2.4], [51, 100.8, 2.7], [61, 99.6, 2.2], [71.5, 100.8, 0.2]],
    low: [[26, 92.4, 0.2], [41, 91.2, 0.8], [53, 92.4, 1.1], [63, 96.8, 0.6]],
    brow: [[8, 99.8, 0.2], [10.5, 100.8, 1.7], [18, 103, 2.7], [29, 106.6, 2.7], [43, 111, 2.2], [57, 114.6, 1.3], [69, 116, 0.2]],
    lips: [[[0, 33.6, 99.4], [18, 27, 83], 2.8, 0.7], [[0, 19.4, 96.6], [17, 23.6, 82], 3.1, 0.7]],
    gape: [through([[0, 30.6], [6, 31.4], [12, 30], [18, 26.6], [25, 25.2]]), through([[0, 22.6], [7, 22.2], [13, 23.4], [18, 25.4], [25, 25.1]])],
  },
};

/* the scarf: her own skin a few millimetres further out, from its edge, which
   goes round her face from the brow to under the chin, back to where the hood
   has covered it. a goes round the face, 0 at the top and to her left */
const rim = through([[0, 0.93], [0.5, 1.03], [1.0, 1.22], [1.5, 1.37], [2.0, 1.4], [2.5, 1.27], [2.85, 1.08], [PI, 1.02]]);
export const wrap = (at, off, m = moods.calm) => (u, v) => {
  const a = (u - 0.5) * 2 * PI, phi = mix(rim(abs(a)), 2.15, v), dx = sin(phi) * sin(a), dy = sin(phi) * cos(a), dz = cos(phi), p = cast(dx, dy, dz, m);
  const o = off + 5 * ease(0, 0.5, v), k = (hypot(p[0] - MIDDLE[0], p[1] - MIDDLE[1], p[2] - MIDDLE[2]) + o);
  return V((MIDDLE[0] + dx * k) / 1000 + at.x, (MIDDLE[1] + dy * k) / 1000 + at.y, (MIDDLE[2] + dz * k) / 1000 + at.z);
};

/* the hood, as rings one behind the other from the opening to where the point
   begins: how far forward each lies, half its width, and its top and bottom,
   all in millimetres from the head bone. The last are tipped over, for the point
   sets out downward */
const HOOD = [[0, 50, 95, 174, -44, 0], [0.1, 40, 100, 188, -50, 0], [0.3, 4, 107, 214, -56, 0], [0.52, -50, 103, 213, -62, 0], [0.7, -100, 84, 184, -60, 0.12], [0.86, -134, 60, 128, -34, 0.55], [1, -152, 42, 70, -14, 1]];
const [Z, WIDE, TOP, FOOT, TIP] = [1, 2, 3, 4, 5].map((k) => through(HOOD.map((r) => [r[0], r[k]])));
const hood = (at) => (u, v) => {
  const a = (u - 0.5) * 2 * PI, c = cos(a), s = sin(a), open = 1 - ease(0, 0.42, v), top = TOP(v), foot = FOOT(v), mid = mix(foot, top, 0.5), high = (top - foot) / 2;
  // its opening comes to a soft point over the brow and is narrower at the throat; further back it is round
  const n = mix(2, 2.35, open), r = pow(pow(abs(s), n) + pow(abs(c), n), -1 / n);
  const x = WIDE(v) * s * r * (1 - 0.3 * open * ease(0.1, -1, c)), y = mid + high * c * r + 9 * bump(a, 0.3) * (1 - 0.4 * v);
  // cloth: two soft folds that run from the temples back, and one from under the jaw
  const fold = (4.2 * bump(abs(a) - 1.0 - v * 0.5, 0.16) - 3 * bump(abs(a) - 1.32 - v * 0.5, 0.2) + 4 * bump(abs(a) - 2.15 + v * 0.4, 0.17)) * ease(0.02, 0.3, v) * ease(1, 0.7, v);
  const lean = open * (44 * pow(max(0, c), 1.6) + 26 * pow(max(0, -c), 2));      // the edge juts out over her brow and comes in again to her throat
  const l = hypot(s, c * 1.2);
  return V((x + s / l * fold) / 1000 + at.x, (y + c / l * fold) / 1000 + at.y, (Z(v) + lean - TIP(v) * (y - mid)) / 1000 + at.z);
};

/* -------------------------------------------------------------- the body */

/* her trunk with a jerkin on it: how wide, how deep in front and how deep
   behind at each height, and where the middle of it is */
const WAIST = { wide: through([[0.88, 0.216], [0.96, 0.194], [1.04, 0.15], [1.12, 0.116], [1.2, 0.124], [1.3, 0.146], [1.38, 0.152], [1.46, 0.148], [1.53, 0.1]]), front: through([[0.88, 0.176], [0.96, 0.15], [1.04, 0.118], [1.11, 0.113], [1.2, 0.121], [1.3, 0.134], [1.38, 0.125], [1.46, 0.1], [1.53, 0.075]]), back: through([[0.88, 0.15], [0.96, 0.142], [1.04, 0.118], [1.11, 0.105], [1.2, 0.113], [1.3, 0.128], [1.4, 0.134], [1.46, 0.128], [1.53, 0.09]]), z: through([[0.88, -0.036], [0.98, -0.03], [1.08, -0.008], [1.2, 0.004], [1.34, -0.006], [1.46, -0.03], [1.53, -0.04]]) };
const trunk = (th, y, off = 0) => {
  const s = sin(th), c = cos(th), n = 2.25, r = pow(pow(abs(s) / WAIST.wide(y), n) + pow(abs(c) / (c > 0 ? WAIST.front : WAIST.back)(y), n), -1 / n) + off;
  return V(s * r, y, WAIST.z(y) + c * r);
};
/* which of her spine a point at that height goes with */
const SPINE = [["pelvis", 1.03, 1.1], ["spine_01", 1.12, 1.2], ["spine_02", 1.23, 1.34], ["spine_03", 9, 10]];
const upright = (y) => { let left = 1; return SPINE.map(([b, from, to]) => { const k = left * (1 - ease(from, to, y)); left -= k; return [b, k]; }); };

/* what a garment is made with: her bones as they are now, and a way to bind to them */
export function tailor(f, bones) {
  const names = Object.keys(bones), skeleton = new THREE.Skeleton(Object.values(bones)), at = (n) => bones[n].getWorldPosition(V(0, 0, 0));
  const bind = (g, share, mat) => {
    const n = g.attributes.position.count, idx = new Uint16Array(n * 4), w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const best = share(i).filter(([, k]) => k > 1e-3).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = best.reduce((a, [, k]) => a + k, 0);
      best.forEach(([b, k], j) => { idx[i * 4 + j] = names.indexOf(b); w[i * 4 + j] = k / sum; });
    }
    g.setAttribute("skinIndex", new THREE.BufferAttribute(idx, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(w, 4));
    const m = new THREE.SkinnedMesh(g, mat);
    f.rig.add(m); m.bind(skeleton, new THREE.Matrix4());
    return m;
  };
  /* cloth or leather that bends with more than one bone. on(u, v) is where it
     lies, v from its upper edge down, and by(u, v) how much each bone has of
     it, as [[name, share], ...]. round: it closes on itself, u = 1 on u = 0 */
  const wear = (on, by, mat, { nu = 40, nv = 20, thick = 0.004, round = false } = {}) => {
    const g = sheet((u, v) => on(u, 1 - v), nu, nv, thick), N = g.attributes.normal, w = nu + 1, S = w * (nv + 1), a = V(0, 0, 0), b = V(0, 0, 0);
    if (round) for (const from of [0, S]) for (let j = 0; j <= nv; j++) {
      const p = from + j * w, q = p + nu;
      a.fromBufferAttribute(N, p).add(b.fromBufferAttribute(N, q)).normalize(); N.setXYZ(p, a.x, a.y, a.z); N.setXYZ(q, a.x, a.y, a.z);
    }
    const UV = g.attributes.uv;
    return bind(g, (i) => by(UV.getX(i), 1 - UV.getY(i)), mat);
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
  const hem = (on, by, v, r, mat, { n = 48, round = false } = {}) => { const us = Array.from({ length: round ? n : n + 1 }, (_, i) => i / n); return cord(us.map((u) => on(u, v)), us.map((u) => by(u, v)), r, mat, { closed: round }); };
  return { at, wear, cord, hem };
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
const mantleOf = () => {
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
   sides: a narrow one up both edges as well */
export function stitched({ field, dark, thread = THREAD, w = 1024, h = 512, deep = 110, sides = 0, n = 6, climb = 1, seed = 1 }) {
  const rnd = seeded(seed);
  return texture(canvas(w, h, (x) => {
    x.fillStyle = field; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w / 3; i++) { x.fillStyle = rnd() > 0.5 ? "rgba(255,240,200,0.02)" : "rgba(0,0,0,0.05)"; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 60 + rnd() * h * 0.4); }
    x.fillStyle = dark; x.fillRect(0, h - deep, w, deep);
    if (sides) { x.fillRect(0, 0, sides, h); x.fillRect(w - sides, 0, sides, h); }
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
  }));
}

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
function arrow(m, { long = 0.72, spin = 0 } = {}) {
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
const guardOf = (off = 0) => (u, v) => {
  const th = (u - 0.5) * 2 * 2.55, y = mix(GUARD[0] + 0.02 * bump(th, 0.7), GUARD[1] - 0.012 * bump(th, 0.6), v), r = mix(0.053, 0.04, ease(0, 0.9, v)) + 0.004 * bump(v, 0.1) + off;
  return V(sin(th) * r, y, cos(th) * r);
};

/* -------------------------------------------------------------- dressing */

export const nessa = {
  skin: 0xd3a27c, skinShade: 0x6b3f48,
  dye: { cloth: TUNIC, leather: LEATHER, metal: 0x8a8a80 },
  build: [0.85, 1.05, 0.88], head: 0.79,
  thick: { hand: 0.86, thigh: 0.96 },
  // at her ease, the bow before her and low: ARCHER.rest in archery.js, as it is on her
  stance: { from: "Idle_Loop", turn: -0.5, arm: {
    upperarm_l: [-0.2809, 0.4785, -0.4063, 0.726], lowerarm_l: [0.3574, -0.1444, -0.056, 0.921], hand_l: [0.046, -0.157, -0.0756, 0.9836],
    upperarm_r: [-0.3212, 0.7453, -0.5758, -0.0995], lowerarm_r: [0.2989, 0.052, 0.0163, 0.9527], hand_r: [0, 0.0545, 0, 0.9985],
  } },
  brace: { arm: {}, lean: 0.04 },      // her arms draw the bow meanwhile, see shoot() in view/inked/moves.js
  chin: -0.05,
  dress(f, { ink, legs, parts, bones }) {
    // a woman's shoulders are nearer together than those of the body she is made from
    for (const s of ["l", "r"]) bones[`upperarm_${s}`].position.multiplyScalar(0.86);
    f.rig.updateMatrixWorld(true);
    for (const [n, o] of Object.entries(parts)) if (!/_Legs$|_Arms_2$/.test(n)) o.visible = false;

    // the hands are in two pieces: bare fingers, and the rest as a glove cut off at the first joint
    const [glove, tips] = ["_Arms_1", "_Arms_2"].map((e) => Object.entries(parts).find(([n]) => n.endsWith(e))[1]), wrist = abs(bones.hand_l.getWorldPosition(V(0, 0, 0)).x) - 0.02;
    cut(glove, (p) => abs(p.x) > wrist);
    glove.visible = true; glove.material = ink({ kind: "cloth", color: HIDE }); tips.material = ink({ kind: "skin", color: 0xd3a27c, shade: 0x6b3f48 });

    const { at, wear, cord, hem } = tailor(f, bones), cloth = (o) => ink({ kind: "cloth", ...o });
    const m = {
      green: cloth({ color: GREEN }), moss: cloth({ color: MOSS }), tunic: cloth({ color: TUNIC }), leather: cloth({ color: LEATHER }), hide: cloth({ color: HIDE }), boot: cloth({ color: BOOT }), dark: cloth({ color: 0x1c1412 }),
      gold: ink({ kind: "metal", lit: true, color: GOLD }), thread: cloth({ color: THREAD }), lace: cloth({ color: 0xb59a6a }),
    };
    cut(legs, (p) => p.y > 0.5 && p.y < 0.81);      // the tunic hides the rest, down into the boots and up to the belt
    // closer to the leg where the tunic hangs over them, or the pockets come through it
    const seat = legs.geometry.attributes.position, hipAt = at("thigh_l"), kneeAt = at("calf_l");
    for (let i = 0; i < seat.count; i++) {
      const y = seat.getY(i), k = 0.35 * ease(0.56, 0.8, y), along = ease(kneeAt.y, hipAt.y, y);
      seat.setX(i, mix(seat.getX(i), sign(seat.getX(i)) * mix(kneeAt.x, hipAt.x, along), k)); seat.setZ(i, mix(seat.getZ(i), mix(kneeAt.z, hipAt.z, along), k));
    }
    legs.material = cloth({ color: TROUSERS, normalMap: legs.material.normalMap, normalScale: 1.1 });

    /* the head, and the scarf and the hood on it */
    const head = at("Head"), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const { head: skull } = carve({ at: head, skin: SKIN, ink: "#23150f", moods, make: (map, crease) => pale({ map, crease }) });
    for (const ear of skull.children.filter((o) => o.userData.light)) ear.removeFromParent();
    f.bolt("Head", skull);
    const put = (g) => f.bolt("Head", new THREE.Mesh(g, m.moss)), scarf = wrap(head, 3.5);
    put(sheet(scarf, 72, 26, 0.0002)).userData.light = true;
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => scarf(i / 48, 0)), true), 120, 0.0026, 7, true)).userData.light = true;
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: head, make: () => m.moss, skin: SKIN }));
    const cowl = hood(head);
    f.bolt("Head", new THREE.Mesh(sheet(cowl, 72, 44, 0.003), m.green));
    f.bolt("Head", new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => cowl(i / 60, 0)), true), 140, 0.0042, 7, true), m.thread));
    const root = V(0, 0.034, -0.146).add(head), point = Array.from({ length: 14 }, (_, i) => { const t = i * 0.046, k = min(1, t / 0.12); return V(0, -0.72 * t - 0.28 * max(0, t - 0.05), -0.034 * (1 - pow(1 - k, 2))).add(root); });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0435, 0.0052, 8, 28), m.thread); ring.rotation.x = 0.79; f.bolt("Head", ring, root.x, root.y - 0.006, root.z - 0.005);

    /* round her neck, and over her shoulders */
    const collar = (u, v) => {
      const th = (u - 0.5) * 2 * PI, c = cos(th), roll = abs(sin((v * 2 + 0.12 * sin(th * 2 + 0.6)) * PI)), r = mix(0.089, 0.128, pow(v, 0.8)) + 0.012 * pow(roll, 0.7);
      return V(sin(th) * r * 1.02, mix(1.592 - 0.02 * c, 1.518 - 0.012 * c, v), -0.022 - 0.006 * v + c * r * 0.96);
    }, neckline = (u, v) => [["Head", 0.55 * (1 - ease(0, 0.5, v))], ["neck_01", 0.45 * (1 - ease(0, 0.5, v)) + 0.55 * ease(0, 0.5, v) * (1 - ease(0.5, 1, v))], ["spine_03", 0.45 * ease(0, 0.5, v) + 0.55 * ease(0, 0.5, v) * ease(0.5, 1, v)]];
    wear(collar, neckline, m.green, { nu: 64, nv: 22, thick: 0.0004, round: true });

    const mantle = mantleOf(), down = lift(at("upperarm_l")), round = (u) => (u - 0.5) * 2 * PI - PI;      // its seam in front would show, so it is under the quiver
    const over = (u, v) => down(mantle.at(round(u), v), mantle.arm(round(u), v)), its = (u, v) => mantle.by(round(u), v);
    wear(over, its, cloth({ map: stitched({ field: "#1d3a28", dark: "#12291b", w: 2048, h: 512, deep: 150, n: 12, seed: 3 }) }), { nu: 120, nv: 26, thick: 0.004, round: true });
    hem(over, its, 1, 0.0055, m.thread, { n: 90, round: true });

    /* the tunic: what shows of it on her chest, its sleeves, and its skirt to the knee */
    wear((u, v) => trunk((u - 0.5) * 1.2, mix(1.47, 1.0, v), -0.004), (u, v) => upright(mix(1.47, 1.0, v)), m.tunic, { nu: 12, nv: 24, thick: 0 });
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", J = at(`upperarm_${S}`), W = at(`hand_${S}`), end = W.x - s * 0.012, x0 = J.x - s * 0.05;
      const sleeve = (u, v) => {
        const th = s * u * 2 * PI, x = mix(x0, end, v), t = (x - J.x) * s, elbow = 0.251, fore = max(0, t - elbow), q = s > 0 ? 0.1 : 0.225;
        let r = mix(0.058, 0.055, ease(0, 0.2, t)) + 0.008 * bump(t - elbow - 0.03, 0.08) + (s > 0 ? 0.004 : 0.012 * bump(fore - 0.15, 0.06));
        r = mix(r, s > 0 ? mix(0.046, 0.036, ease(0.1, 0.2, fore)) : 0.037, ease(q - 0.05, q, fore));      // gathered into the cuff, or under the guard
        // creases at the inside of the elbow and above the cuff
        r += 0.0042 * sin(t * 150 + 1.6 * cos(th)) * bump(t - elbow, 0.045) + 0.0038 * sin(t * 190 + 1.3 * sin(th + 1)) * bump(fore - q + 0.045, 0.035) + 0.003 * sin(th * 3 + t * 14);
        return V(x, J.y + cos(th) * r * 1.0 - 0.004 * bump(fore - 0.12, 0.1), mix(J.z, W.z, ease(0, 0.49, t)) - 0.004 * bump(t - elbow, 0.1) + sin(th) * r);
      };
      const by = (u, v) => { const t = (mix(x0, end, v) - J.x) * s, a = ease(0.215, 0.285, t), c = 1 - ease(-0.05, 0.045, t); return [[`clavicle_${S}`, c * 0.7], [`upperarm_${S}`, (1 - c * 0.7) * (1 - a)], [`lowerarm_${S}`, a]]; };
      wear(sleeve, by, m.tunic, { nu: 30, nv: 60, thick: 0, round: true });
      if (s < 0) {   // a cuff
        const cuff = (u, v) => { const th = u * 2 * PI, x = W.x - s * mix(0.034, -0.004, v), r = 0.0385 + 0.0035 * v; return V(x, W.y + cos(th) * r, W.z + sin(th) * r); };
        wear(cuff, () => [[`lowerarm_${S}`, 1]], m.green, { nu: 28, nv: 4, round: true });
        for (const v of [0, 1]) hem(cuff, () => [[`lowerarm_${S}`, 1]], v, 0.003, m.thread, { n: 24, round: true });
      }
    }
    const cols = 33, rows = 13, gap = 0.07, skirt = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
      const th = gap + (c / (cols - 1)) * (2 * PI - gap * 2), t = r / (rows - 1), p = trunk(th, 1.05, -0.016), k = 1 + 1.05 * pow(t, 0.85);
      return V(p.x * k, 1.05 - 0.52 * t, (p.z + 0.03) * k - 0.03);
    }));
    const leg = ["l", "r"].flatMap((s) => [[bones[`thigh_${s}`], bones[`calf_${s}`], 0.099], [bones[`calf_${s}`], bones[`foot_${s}`], 0.092]]);
    f.cloths.push(new Cloth({ rest: skirt, bones: Array(cols).fill(bones.pelvis), capsules: leg, wind: 0.3, scale: 0.98, spread: 0.12, about: ["thigh", "calf", "foot"].map((n) => [bones[`${n}_l`], bones[`${n}_r`]]),
      material: cloth({ map: stitched({ field: TUNIC, dark: "#243a20", w: 1536, h: 640, deep: 140, sides: 50, n: 9, seed: 5 }), lining: 0x24331f }) }));

    /* the jerkin, laced up the front, and the belt over it */
    const jerkin = (u, v) => {
      const y0 = 1.485, th0 = (u - 0.5) * 2, y = mix(y0, 0.925 + 0.012 * cos(th0 * PI * 2), v), open = 0.075 + 0.05 * ease(1.2, 1.42, y) + 0.34 * ease(1.07, 0.925, y);
      return trunk(mix(open, 2 * PI - open, u), y, 0.004 + 0.007 * ease(1.04, 0.94, y));
    }, bodice = (u, v) => upright(jerkin(u, v).y);
    wear(jerkin, bodice, cloth({ color: LEATHER, gilt: 0x1f150d, gild: gilding((x, w, h) => {
      for (const s of [0.115, 0.885]) tooled(x, w * s, h * 0.79, w * 0.036, 1.75);
      tooled(x, w * 0.5, h * 0.79, w * 0.04, 1.75);
      x.lineWidth = 3; x.setLineDash([9, 7]);
      for (const k of [0.018, 0.982]) { x.beginPath(); x.moveTo(w * k, 0); x.lineTo(w * k, h); x.stroke(); }
      for (const k of [0.27, 0.73]) { x.beginPath(); x.moveTo(w * k, 0); x.bezierCurveTo(w * (k - 0.01), h * 0.4, w * (k + 0.01), h * 0.6, w * k, h); x.stroke(); }
      x.beginPath(); x.moveTo(0, h * 0.962); x.lineTo(w, h * 0.962); x.stroke();
    }, 1024) }), { nu: 90, nv: 54, thick: 0.006 });
    const seam = (side) => { const vs = Array.from({ length: 40 }, (_, i) => i / 39); return [vs.map((v) => jerkin(side, v)), vs.map((v) => bodice(side, v))]; };
    for (const side of [0, 1]) cord(...seam(side), 0.0046, m.hide, { n: 80 });
    hem(jerkin, bodice, 1, 0.0046, m.hide, { n: 70 });
    for (let i = 0; i < 6; i++) {      // laces, crossing
      const hi = 1.35 - i * 0.041, lo = hi - 0.041, on = (y, s) => { const open = 0.075 + 0.05 * ease(1.2, 1.42, y); return trunk(s * (open + 0.028), y, 0.0115); };
      for (const s of [1, -1]) { const a = on(hi, s), b = on(lo, -s), c = a.clone().lerp(b, 0.5); c.z += 0.004 + (s > 0 ? 0.003 : 0); cord([a, c, b], [upright(hi), upright((hi + lo) / 2), upright(lo)], 0.0033, m.lace, { n: 10 }); }
    }
    const belt = (y0, y1, off, slope = 0) => [(u, v) => { const th = u * 2 * PI; return trunk(th, mix(y0, y1, v) - slope * sin(th - 0.4), off); }, () => [["pelvis", 0.3], ["spine_01", 0.7]]];
    const [sash, waist] = belt(1.128, 1.09, 0.0125);
    wear(sash, waist, m.hide, { nu: 70, nv: 4, thick: 0.004, round: true });
    const buckle = new THREE.Group(), frame = new THREE.Mesh(new THREE.TorusGeometry(0.0315, 0.0058, 6, 4), m.gold); frame.rotation.z = PI / 4;
    buckle.add(frame, tube([V(0.02, 0, 0.002), V(0, 0, 0.007), V(-0.019, 0, 0.004)], 0.0032, m.gold, { n: 8 }));
    f.bolt("spine_01", buckle, 0, 1.108, trunk(0, 1.108, 0.021).z);
    // a pouch on her right hip
    const pouch = new THREE.Group(), bag = (u, v) => { const th = (u - 0.5) * PI, k = pow(sin(min(1, 0.16 + v * 0.8) * PI), 0.45); return V(sin(th) * 0.05 * (0.9 + 0.1 * k), 0.03 - v * 0.09, cos(th) * 0.034 * k); }, flap = (u, v) => { const th = (u - 0.5) * PI * 1.04; return V(sin(th) * 0.053, 0.034 - v * (0.05 - 0.016 * pow(abs(u * 2 - 1), 1.5)), cos(th) * mix(0.02, 0.041, pow(v, 0.4))); };
    pouch.add(new THREE.Mesh(sheet(bag, 20, 14, 0.002), m.leather), plate(flap, { mat: m.hide, trim: m.hide, nu: 20, nv: 8, bead: 0.0028 }));
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 12, 8), m.gold); stud.position.set(0, -0.006, 0.043); pouch.add(stud);
    const hip = trunk(-1.12, 1.06, 0.014); pouch.rotation.y = -1.12; f.bolt("pelvis", pouch, hip.x, hip.y - 0.012, hip.z);

    /* boots: soft and tall, turned down at the top */
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", K = at(`calf_${S}`), A = at(`foot_${S}`), low = 0.07, tall = 0.485, z = (y) => mix(A.z + 0.004, K.z - 0.004, ease(0.08, 0.52, y)), calf = through([[0.05, 0.05], [0.1, 0.046], [0.16, 0.0485], [0.26, 0.06], [0.36, 0.0695], [0.44, 0.077], [0.52, 0.099]]);
      const shaft = (off, y0, y1, wrinkles = 1) => (u, v) => {
        const th = u * 2 * PI * s, y = mix(y0, y1, v), back = max(0, -cos(th));
        const r = calf(y) + off + 0.008 * back * bump(y - 0.33, 0.1) + wrinkles * (0.0045 * sin(y * 175 + 2 * sin(th + 0.5)) * bump(y - 0.125, 0.045) + 0.002 * sin(y * 60 + th * 2));
        return V(K.x + sin(th) * r, y, z(y) - 0.008 * ease(0.42, 0.52, y) + cos(th) * r * mix(1.04, 1.13, ease(0.42, 0.52, y)));
      };
      const by = (y) => { const k = ease(0.15, 0.06, y); return [[`calf_${S}`, 1 - k], [`foot_${S}`, k]]; };
      const up = shaft(0, tall, low), cuff = shaft(0.0145, tall + 0.022, tall - 0.062, 0), turned = (u, v) => { const p = cuff(u, v), th = u * 2 * PI; p.y -= 0.012 * v * cos(th * 2); return p; };
      wear(up, (u, v) => by(mix(tall, low, v)), m.boot, { nu: 36, nv: 50, thick: 0.003, round: true });
      const knee = () => [[`calf_${S}`, 1]];
      wear(turned, knee, m.hide, { nu: 40, nv: 8, thick: 0.006, round: true });
      hem(turned, knee, 1, 0.0036, m.thread, { n: 40, round: true });
      // the foot, one skin from heel to toe
      const foot = (u, v) => {
        const th = (u - 0.5) * PI * 1.03, zed = mix(-0.147, 0.186, v), heel = sqrt(max(0, 1 - pow(max(0, 1 - v / 0.17), 2))), toe = max(0, (v - 0.62) / 0.38);
        const wide = (0.043 + 0.006 * bump(v - 0.68, 0.2)) * sqrt(max(0.01, 1 - pow(toe, 2.3))) * mix(0.75, 1, heel), high = mix(0.112, 0.05, ease(0.2, 0.74, v)) * mix(1, 0.5, ease(0.78, 1, v)) * mix(0.72, 1, heel);
        const x = 0.007 * s * bump(v - 0.95, 0.3);
        return V(K.x - x + sin(th) * wide, max(0.008, 0.008 + cos(th) * high + 0.002 * sin(v * 60) * bump(v - 0.62, 0.1) * cos(th)), zed);
      };
      const step = (zed) => { const k = ease(0.03, 0.085, zed); return [[`foot_${S}`, 1 - k], [`ball_${S}`, k]]; };
      wear(foot, (u, v) => step(mix(-0.147, 0.186, v)), m.boot, { nu: 26, nv: 44, thick: 0.002 });
      const slab = (u, v) => { const a = u * 2 * PI, t = (1 - cos(a)) / 2, edge = a < PI ? 1 : -1, tt = min(0.997, max(0.003, t)), p = foot(edge > 0 ? 1 : 0, tt), out = 0.0015; return V(p.x + edge * out, mix(0.011, 0, v), mix(-0.149, 0.188, t)); };
      wear(slab, (u, v) => step(slab(u, v).z), m.hide, { nu: 60, nv: 2, thick: 0 });
      // a strap over the instep
      const band = (u, v) => { const p = foot(mix(0.06, 0.94, u), 0.37 + 0.075 * v); return V(p.x + (p.x - K.x) * 0.07, p.y + 0.0045, p.z); };
      wear(band, () => [[`foot_${S}`, 1]], m.hide, { nu: 20, nv: 4, thick: 0.004 });
      const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.0145, 0.0032, 6, 4), m.gold); clasp.rotation.set(-0.5, 0, PI / 4, "YXZ"); clasp.rotation.order = "YXZ"; clasp.rotation.y = s * 0.75;
      const c = band(s > 0 ? 0.76 : 0.24, 0.5); f.bolt(`foot_${S}`, clasp, c.x + s * 0.004, c.y + 0.003, c.z);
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
    }), { srgb: false }), wood = (o) => cloth({ color: WOOD, ...o });
    const gear = { gold: m.gold, hide: m.hide, dark: m.dark, carved: wood({ gild: vines, gilt: 0xc9ac6c }), grip: m.leather, string: cloth({ color: 0xe6dcc0 }), shaft: cloth({ color: 0xa98a5c }), steel: ink({ kind: "metal", lit: true, color: 0xa8b0b8 }), feather: cloth({ color: 0x3d5f36 }), feather2: cloth({ color: 0x858c56 }),
      tooled: cloth({ color: LEATHER, gilt: 0xcdb072, gild: gilding((x, w, h) => { for (const u of [0.5, 0, 1]) { tooled(x, w * u, h * 0.36, w * 0.125, 0.62); } }, 1024) }),
      guard: cloth({ color: LEATHER, gilt: 0xcdb072, gild: gilding((x, w, h) => tooled(x, w * 0.5, h * 0.55, w * 0.095, 1.9), 1024) }) };
    const guard = () => {
      const g = new THREE.Group(), on = guardOf();
      g.add(plate(on, { mat: gear.guard, trim: m.hide, nu: 44, nv: 20, thick: 0.005, bead: 0.0036 }));
      for (const v of [0.1, 0.9]) g.add(tube(Array.from({ length: 24 }, (_, i) => guardOf(0.0012)(0.03 + 0.94 * i / 23, v)), 0.0022, m.gold, { n: 60, sides: 6 }));
      for (let i = 0; i < 4; i++) { const v = 0.32 + i * 0.18, a = on(0.985, v), b = on(0.015, v), c = a.clone().lerp(b, 0.5).add(V(0, -0.006, -0.012)); g.add(tube([a, c, b], 0.0024, m.lace, { n: 12, sides: 6 })); }
      return g;
    };
    const fore = at("lowerarm_l").lerp(at("hand_l"), 0.56), worn = new THREE.Group(), own = guard();
    own.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(-1, 0, 0), V(0, -1, 0)));      // its length along the arm, its face down, which is the inside once the arm is raised
    worn.add(own); f.bolt("lowerarm_l", worn, fore.x, fore.y, fore.z);

    /* the quiver on her back, and its strap, which goes over the mantle */
    const back = quiver(gear), slant = V(-0.27, 1, -0.15).normalize();
    back.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(slant.clone().cross(V(0, 0, -1)).negate().normalize(), slant, slant.clone().cross(V(0, 0, -1)).negate().normalize().cross(slant)));
    f.bolt("spine_03", back, 0.025, 1.045, -0.178);
    const line = [...[[2.5, 1.12], [1.9, 1.1], [1.2, 1.13], [0.62, 1.215], [0.2, 1.31]].map(([th, y]) => [trunk(th, y, 0.02), 0, upright(y)]), ...[[-0.22, 0.95], [-0.55, 0.72], [-0.95, 0.5], [-1.45, 0.36], [-2.0, 0.42], [-2.45, 0.62]].map(([th, v]) => [mantle.at(th, v, 0.011), mantle.arm(th, v), mantle.by(th, v)])];
    const run = new THREE.CatmullRomCurve3(line.map(([p]) => p), false, "centripetal");
    const strap = (u, v) => { const p = run.getPoint(v), d = run.getTangent(v), out = V(p.x, p.y - min(p.y, 1.42), p.z + 0.03).normalize(), k = v * (line.length - 1), i = min(line.length - 2, Math.floor(k)); return down(p.addScaledVector(d.cross(out).normalize(), (u - 0.5) * 0.036), mix(line[i][1], line[i + 1][1], k - i)); };
    const shares = (u, v) => { const k = v * (line.length - 1), i = min(line.length - 2, Math.floor(k)), t = k - i, out = new Map(); for (const [set, by] of [[line[i][2], 1 - t], [line[i + 1][2], t]]) for (const [b, w] of set) out.set(b, (out.get(b) ?? 0) + w * by); return [...out]; };
    wear(strap, shares, m.hide, { nu: 4, nv: 90, thick: 0.004 });

    f.arm(bow(gear, false), { lean: 0.12, hand: "l" });
    f.cloths.push(f.archery = new Archery({ fighter: f, stave: f.weapon.getObjectByName("blade"), nock: NOCK, material: gear.string, arrow: () => arrow(gear), from: [bones.spine_03, slant.clone().negate()] }));
    f.reach = [[0, 0.2, 0], [0, 0.7, -0.1]];
    f.gear = () => { const b = bow(gear); return { bow: b, quiver: quiver(gear), guard: guard(), arrow: arrow(gear) }; };      // by themselves, for her sheet

    f.cloths.push(new Tail({ bone: bones.Head, path: point, radius: (t) => mix(0.0435, 0.015, pow(t, 0.62)) * (t > 0.94 ? sqrt(max(0.02, 1 - pow((t - 0.94) / 0.06, 2))) : 1), flat: 0.72, aside: 0.1, wind: 0.6, material: m.green,
      back: [[bones.pelvis, 0.17], [bones.spine_01, 0.16], [bones.spine_03, 0.175], [bones.neck_01, 0.135]] }));
  },
};
