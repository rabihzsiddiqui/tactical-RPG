/* The Sniper, one of Garrick's men, about thirty-five: long, thin, and so
   still that people walk past him. He is made from the same head and body as
   everyone. A crimson hood and a mantle in rags, a cloth over his mouth, a
   close black coat to the knee that is buckled all the way down, iron on the
   shoulder of his bow arm and nowhere else, and a quiver that stands up
   behind the other one. His garments are cut with tailor() from nessa.js, and
   he shoots with what is in archery.js. fighter.js has him in its WARDROBE.

   Enemies wear thorns where allies wear tulips. His are cut into the plate
   and pressed into the leather of the coat and the arm guard. */

import * as THREE from "three";
import { Archery } from "./archery.js";
import { cut, plate, sheet } from "./armour.js";
import { fallen, girt, hanging, rucked } from "./drapery.js";
import { MIDDLE, MOODS, carve, cast, fitted, neck, through } from "./face.js";
import { NAPE, breadth, eyes, jawline, profile, ridge } from "./features.js";
import { SKULL, cap, crop } from "./hair.js";
import { coarse } from "./rough.js";
import { arrow, guardOf, lift, mantleOf, tailor, upright } from "./nessa.js";
import { briar, canvas, gilding, seeded, texture } from "./ornament.js";
import { cropped } from "./soldier.js";

const { PI, abs, cos, hypot, max, min, pow, sign, sin, sqrt } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const SKIN = "#b8967c", BARE = 0xb8967c, SHADE = 0x5d4150;
const CRIMSON = 0x4f0f19, LEATHER = 0x29242c, PRESSED = 0x4b4443, STRAP = 0x3a2822, GLOVE = 0x35251f, TROUSERS = 0x302d36, BOOT = 0x2e272b, IRON = 0x33333a, EDGE = 0x7c7a78, CUT = 0x92908c, WOOD = 0x34231d;
/* what is on his head, by itself, so that his sheet can take it off him */
export const HOOD = 0x50101a, VEIL = 0x241f29;
/* and what is round his neck and shoulders. The mantle is all in its picture, so this is only as good as white */
export const SCARF = 0x25202a, MANTLE = 0xfefefe;

/* ------------------------------------------------------------------ face */

/* narrow, the cheeks fallen in under the bone, a long chin and a beak of a nose. All that shows of it is
   the eyes, and those are a hawk's: the upper lid straight as a rule, the iris small and pale, with white under it */
const { calm: watching, lowered: closed, fierce: struck } = eyes({
  inner: [17.5, 93.2], outer: [65, 98], top: 4.4, low: 3.8, peak: 0.6, sag: 0.42, square: 0.45, ink: [1, 3, 3.5], wing: [7, 1.4], fold: 2.8, iris: 7.6, up: 1, veil: 0.8, under: 1.1,
  brow: [[9, 98.6, 0.3], [11.5, 99.6, 2.2], [24, 103.6, 3.1], [41, 109.4, 2.7], [56, 113.6, 1.7], [71, 114.4, 0.2]],
  fierce: { top: 5, low: 4.2, iris: 6.8, veil: 0.4 },
});
const shape = {
  size: [0.94, 1.06, 1.01, 0.99], back: NAPE, wide: breadth({ chin: 0.78, jaw: 0.86, cheek: 0.99, temple: 0.97 }), fore: profile({ chin: 4.5, mouth: 2, brow: 1.4 }), jawline: jawline({ ear: -2, chin: 3 }), cheek: [38, 86, 50, 20, 21, 28],
  nose: ridge({ tip: -2.5, hump: 2.5, root: -3 }), drop: 3, wall: through([[42, 1.7], [56, 2.1], [80, 2.1], [100, 1.4]]), wings: 12, flank: 0.92, socket: [35, 98, 101, 21, 10, 14], hues: ["#262d33", "#8596a0", "#cdd8da"], white: "#c3b4a0",
};
const age = [[[22, 88.6, 0.1], [33, 85.2, 0.5], [47, 85.4, 0.5], [57, 88.4, 0.1]], [[60, 70, 0.1], [51, 58, 0.7], [44, 44, 0.8], [40, 30, 0.1]], [[19, 47, 0.1], [23, 40, 0.4], [25, 33, 0.1]]];
const thin = [[[0, 31.8, 99.4], [19, 26.2, 83], 2.3, 0.5], [[0, 26.4, 98.6], [17, 25, 83], 2.5, 0.5]], parting = through([[0, 29], [5, 28.9], [15, 27.4], [26, 24.6]]);
const moods = {
  calm: { ...MOODS.calm, ...shape, ...watching, age, lips: thin, parting, mouth: 24 },
  lowered: { ...MOODS.lowered, ...shape, ...closed, age, lips: thin, parting, mouth: 24 },
  /* his mouth is under a cloth, so all of it is in the eyes */
  fierce: { ...MOODS.fierce, ...shape, ...struck, jaw: 0, gape: undefined, age, lips: thin, parting, mouth: 24 },
};

/* the cloth over his nose and mouth, drawn back under the hood. Between his nose and his chin
   it is stretched, and touches nothing. a goes round his face, 0 in front, and t is how far up */
function veil(at) {
  const NA = 40, NT = 40, LOW = -1.35, HIGH = 0.2, WIDE = 2.4, far = [];
  for (let i = 0; i <= NA; i++) {
    const a = i / NA * WIDE, row = Array.from({ length: NT + 1 }, (_, j) => { const t = mix(LOW, HIGH, j / NT), p = cast(sin(a) * cos(t), sin(t), cos(a) * cos(t), moods.calm), r = hypot(p[0] - MIDDLE[0], p[1] - MIDDLE[1], p[2] - MIDDLE[2]); return [r * cos(t), r * sin(t), t]; });
    // the line a thread takes from its lower end to its upper one, over whatever stands out furthest
    const hull = [];
    for (const p of row) { while (hull.length > 1) { const [o, q] = hull.slice(-2); if ((q[0] - o[0]) * (p[1] - o[1]) - (q[1] - o[1]) * (p[0] - o[0]) > 0) break; hull.pop(); } hull.push(p); }
    far.push(row.map(([x, y, t]) => {
      let k = 0; while (k < hull.length - 2 && hull[k + 1][2] < t) k++;
      const [o, q] = [hull[k], hull[k + 1]], dx = q[0] - o[0], dy = q[1] - o[1], r = (o[0] * dy - o[1] * dx) / (cos(t) * dy - sin(t) * dx);
      return max(r, hypot(x, y));
    }));
  }
  const read = (a, t) => { const x = min(NA - 1e-3, abs(a) / WIDE * NA), y = min(NT - 1e-3, max(0, (t - LOW) / (HIGH - LOW) * NT)), i = Math.floor(x), j = Math.floor(y); return mix(mix(far[i][j], far[i + 1][j], x - i), mix(far[i][j + 1], far[i + 1][j + 1], x - i), y - j); };
  const taut = (a, t) => max(read(a, t), [-0.24, -0.12, 0, 0.12, 0.24].reduce((s, d) => s + read(a + d, t) / 5, 0));
  const edge = through([[0, 0.135], [0.12, 0.115], [0.35, 0.035], [0.7, 0.02], [1.1, 0.055], [1.6, 0.12], [2.4, 0.2]]);
  return (u, v) => {
    const a = (0.5 - u) * 2 * WIDE, s = abs(a), top = edge(s), t = mix(top, LOW, v), pull = ease(0.12, 0.5, s) * ease(1.9, 1.2, s);
    // folds, from beside the nose back toward the ear and the corner of the jaw
    const fold = pull * (2.1 * bump(t + 0.16 + 0.1 * s, 0.055) + 2.6 * bump(t + 0.36 + 0.24 * s, 0.07) + 2.2 * bump(t + 0.62 + 0.36 * s, 0.09)) + 1.6 * bump(v, 0.035);
    const r = taut(a, t) + 3 + 3 * ease(0.1, 0.8, v) + fold;
    return V(MIDDLE[0] + sin(a) * cos(t) * r, MIDDLE[1] + sin(t) * r, MIDDLE[2] + cos(a) * cos(t) * r).multiplyScalar(0.001).add(at);
  };
}

/* the hood, as in nessa.js: rings one behind the other from the opening back, each with how far forward it lies,
   half its width, and its top and bottom, in millimetres from the head bone. It comes to a peak that keeps the sun out of his eyes, and hangs slack behind */
const ROWS = [[0, 58, 95, 186, -50], [0.1, 46, 102, 200, -56], [0.3, 6, 109, 221, -64], [0.52, -50, 107, 221, -74], [0.7, -102, 95, 198, -84], [0.85, -150, 72, 142, -92], [0.95, -188, 40, 62, -86], [1, -206, 0.2, -25, -27]];
const [Z, WIDE, TOP, FOOT] = [1, 2, 3, 4].map((k) => through(ROWS.map((r) => [r[0], r[k]])));
const hood = (at) => (u, v) => {
  const a = (u - 0.5) * 2 * PI, c = cos(a), s = sin(a), open = 1 - ease(0, 0.42, v), top = TOP(v), foot = FOOT(v), mid = mix(foot, top, 0.5), high = (top - foot) / 2;
  const n = mix(2, 2.3, open), r = pow(pow(abs(s), n) + pow(abs(c), n), -1 / n), x = WIDE(v) * s * r * (1 - 0.32 * open * ease(0.1, -1, c)), y = mid + high * c * r + 13 * bump(a, 0.24) * (1 - ease(0.2, 0.9, v));
  const fold = (4.5 * bump(abs(a) - 0.85 - v * 0.7, 0.15) - 3 * bump(abs(a) - 1.2 - v * 0.7, 0.2) + 5 * bump(abs(a) - 1.75 - v * 0.2, 0.17) + 4 * bump(abs(a) - 2.35 + v * 0.3, 0.16)) * ease(0.02, 0.3, v) * ease(1, 0.8, v);
  const lean = open * (50 * pow(max(0, c), 1.8) + 14 * bump(a, 0.22) + 24 * pow(max(0, -c), 2)), l = hypot(s, c * 1.2);
  return V((x + s / l * fold) / 1000 + at.x, (y + c / l * fold) / 1000 + at.y, (Z(v) + lean) / 1000 + at.z);
};

/* ------------------------------------------------------------------ body */

/* his trunk with the coat on it: how wide and how deep at each height, and where its middle is */
const TRUNK = {
  wide: through([[0.48, 0.222], [0.7, 0.206], [0.88, 0.186], [0.96, 0.178], [1.04, 0.152], [1.12, 0.136], [1.2, 0.142], [1.3, 0.16], [1.38, 0.166], [1.45, 0.156], [1.52, 0.108], [1.57, 0.066]]),
  front: through([[0.48, 0.186], [0.7, 0.172], [0.88, 0.154], [0.96, 0.146], [1.04, 0.126], [1.12, 0.116], [1.2, 0.121], [1.3, 0.128], [1.38, 0.12], [1.45, 0.1], [1.52, 0.076], [1.57, 0.06]]),
  back: through([[0.48, 0.195], [0.7, 0.178], [0.88, 0.154], [0.96, 0.145], [1.04, 0.121], [1.12, 0.109], [1.2, 0.115], [1.3, 0.13], [1.4, 0.135], [1.46, 0.127], [1.52, 0.092], [1.57, 0.06]]),
  z: through([[0.48, -0.022], [0.88, -0.03], [0.98, -0.024], [1.08, -0.008], [1.2, 0.002], [1.34, -0.008], [1.46, -0.03], [1.52, -0.038]]),
};
const trunk = (th, y, off = 0) => {
  const s = sin(th), c = cos(th), n = 2.25, r = pow(pow(abs(s) / TRUNK.wide(y), n) + pow(abs(c) / (c > 0 ? TRUNK.front : TRUNK.back)(y), n), -1 / n) + off;
  return V(s * r, y, TRUNK.z(y) + c * r);
};

/* -------------------------------------------------------------- textures */

/* the wool of his mantle: gone dark at the bottom, where it has hung in the wet */
const worn = (k, seed) => texture(canvas(1024, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h), rnd = seeded(seed), css = (f) => `#${new THREE.Color(CRIMSON).multiplyScalar(f * k).getHexString()}`;
  g.addColorStop(0, css(1)); g.addColorStop(0.55, css(0.9)); g.addColorStop(1, css(0.42));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { x.fillStyle = rnd() > 0.6 ? "rgba(255,215,200,0.025)" : "rgba(10,0,8,0.09)"; x.fillRect(rnd() * w, h * (0.2 + rnd() * 0.5), 2 + rnd() * 4, h * (0.3 + rnd() * 0.5)); }
  fallen(x, w, h, { n: 15, seed });
}));
/* the leather of his coat, creased above the belt and in long folds below it */
const creased = (girdle) => coarse({ field: LEATHER, foot: 0.85, w: 2048, h: 2048, seed: 8, folds: (x, w, h) => { girt(x, w, h * girdle, { n: 13, seed: 6, high: 0.34 }); x.save(); x.translate(0, h * girdle); hanging(x, w, h * (1 - girdle), { n: 11, seed: 14 }); x.restore(); } });
/* thorns pressed into the coat, up both front edges and along the hem. Its picture lies on it as it is cut: u from the one front edge round to the other */
const pressed = () => gilding((x, w, h) => {
  const hem = h * 0.93;
  briar(x, w * 0.03, hem, 0, w * 0.94, 118);
  for (const s of [0, 1]) briar(x, w * (s ? 0.972 : 0.028), hem - 60, -PI / 2, h * 0.36, 70, s ? -1 : 1);
  x.fillRect(0, h * 0.972, w, 7); x.fillRect(0, h * 0.888, w, 6);
}, 2048);
/* and cut into his shoulder plate, one round the edge of it and one over the top */
const thorned = () => gilding((x, w, h) => { briar(x, w * 0.05, h * 0.74, 0, w * 0.9, 190); briar(x, w * 0.14, h * 0.3, 0, w * 0.72, 130, -1); x.fillRect(w * 0.03, h * 0.51, w * 0.94, 9); }, 1024);

/* ------------------------------------------------------------------ gear */

const lathe = (pts, mat, n = 24) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), mat);
const tube = (pts, r, mat, { closed = false, n = 60, sides = 7 } = {}) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, sides, closed), mat);

/* his bow, a good hand longer than Nessa's and with nothing carved on it. It
   is made as hers is: the fist at the origin, the limbs along y, the string
   toward him. The iron on its tips is drawn out and hooked like a thorn */
const LIMB = new THREE.CatmullRomCurve3([[0, 0.013], [0.08, 0.016], [0.2, 0.008], [0.35, -0.03], [0.5, -0.088], [0.62, -0.142], [0.71, -0.176], [0.765, -0.184]].map(([y, z]) => V(0, y, z)));
const NOCK = { y: 0.722, z: -0.187 };
function bow(m, strung = true) {
  const g = new THREE.Group(), stave = new THREE.Group();
  stave.name = "blade"; g.add(stave);
  for (const s of [1, -1]) {
    const f = (u, v) => {
      const p = LIMB.getPointAt(v), d = LIMB.getTangentAt(v), th = u * 2 * PI, out = V(0, -d.z, d.y), n = 2.5, r = pow(pow(abs(sin(th)), n) + pow(abs(cos(th)), n), -1 / n);
      p.x += sin(th) * r * mix(0.0235, 0.0115, pow(v, 0.9)); p.addScaledVector(out, cos(th) * r * (mix(0.0225, 0.011, pow(v, 0.8)) + 0.004 * bump(v - 0.13, 0.06)));
      return V(p.x, p.y * s, p.z);
    };
    stave.add(new THREE.Mesh(sheet(s > 0 ? f : (u, v) => f(1 - u, v), 16, 64, 0.0002), m.wood));
    const on = (t) => { const p = LIMB.getPointAt(t); return V(p.x, p.y * s, p.z); }, ring = (t, r, thick, mat) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, thick, 7, 18), mat), d = LIMB.getTangentAt(t); o.position.copy(on(t)); o.quaternion.setFromUnitVectors(V(0, 0, 1), V(0, d.y * s, d.z)); stave.add(o); };
    // the iron: a sleeve over the end of the limb, and the hook
    const hook = new THREE.CatmullRomCurve3([[0.655, -0.1565], [0.71, -0.176], [0.765, -0.184], [0.815, -0.176], [0.856, -0.145], [0.878, -0.102]].map(([y, z]) => V(0, y * s, z)));
    const iron = (u, v) => { const p = hook.getPoint(v), d = hook.getTangent(v), th = u * 2 * PI * s, r = 0.0158 * pow(1 - v, 0.55) + 0.0006 + 0.003 * bump(v, 0.05); return p.addScaledVector(V(0, -d.z, d.y), cos(th) * r).add(V(sin(th) * r, 0, 0)); };
    stave.add(new THREE.Mesh(sheet(iron, 12, 30, 0.0002), m.iron));
    for (const t of [0.6, 0.626, 0.652]) ring(t, 0.0162, 0.0034, m.cord);
    ring(0.105, 0.0265, 0.005, m.iron);
  }
  stave.add(tube([V(0, -0.074, 0.015), V(0, -0.02, 0.012), V(0, 0.02, 0.012), V(0, 0.074, 0.015)], 0.0262, m.grip, { n: 20, sides: 12 }));
  for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0264, 0.0021, 5, 18), m.hide); r.position.set(0, -0.062 + i * 0.0155, 0.0135); r.rotation.x = PI / 2 - 0.2; stave.add(r); }
  if (strung) g.add(tube([V(0, NOCK.y, NOCK.z), V(0, 0, NOCK.z - 0.002), V(0, -NOCK.y, NOCK.z)], 0.0032, m.string, { n: 24, sides: 5 }));      // in his hand it has one that moves; see archery.js
  return g;
}

/* his quiver, its mouth at +y: long, narrow and square in the shoulder, with room for a whole evening */
const DEEP = 0.56;
function quiver(m) {
  const g = new THREE.Group(), r = (y) => mix(0.041, 0.057, ease(0, DEEP, y));
  const body = lathe([[0.001, 0.004], [0.028, 0], [0.04, 0.012], ...Array.from({ length: 16 }, (_, i) => { const y = 0.02 + i / 15 * (DEEP - 0.02); return [r(y), y]; }), [0.05, DEEP], [0.048, DEEP - 0.05]], m.tooled, 32);
  body.rotation.y = PI; g.add(body);
  const ring = (y, wide, mat, out = 0.002) => g.add(lathe([[r(y) + out - 0.003, y - wide / 2], [r(y) + out + 0.002, y - wide / 2 + 0.003], [r(y) + out + 0.002, y + wide / 2 - 0.003], [r(y) + out - 0.003, y + wide / 2]], mat, 32));
  ring(DEEP - 0.016, 0.03, m.iron); ring(DEEP - 0.075, 0.02, m.hide); ring(0.3, 0.024, m.hide); ring(0.12, 0.024, m.hide); ring(0.026, 0.03, m.iron);
  for (const y of [DEEP - 0.075, 0.3, 0.12]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0042, 6, 4), m.edge); b.rotation.z = PI / 4; b.position.set(0, y, -r(y) - 0.0055); g.add(b); }
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), m.dark); mouth.position.y = DEEP - 0.04; mouth.rotation.x = -PI / 2; g.add(mouth);
  g.scale.z = 0.84;
  const out = new THREE.Group(), rnd = seeded(31);
  out.add(g);
  for (const [x, z] of [[-0.03, 0.01], [-0.01, 0.022], [0.014, 0.021], [0.032, 0.006], [-0.02, -0.016], [0.004, -0.004], [0.022, -0.019]]) { const a = arrow(m, { long: 0.2, spin: rnd() * 2 }); a.position.set(x, DEEP + 0.15 + rnd() * 0.06, z); a.rotation.set(PI + (rnd() - 0.5) * 0.07, 0, (rnd() - 0.5) * 0.12 - x * 1.7); out.add(a); }
  return out;
}

/* the plate on his shoulder, in his own space: smaller than Kaelen's and drawn out to the same kind of point, but it lies
   further over, for there is a mantle under it. u from behind him round to the front, v from his neck outward */
const TIPPED = 0.3;
const wing = (u, v) => {
  const th = (0.5 - u) * 2.8, front = th < 0, point = pow(max(0, cos(th)), 5), hang = sin(min(1, 0.18 + v * 0.95) * PI);
  const x = 0.012 * abs(th) + v * (0.128 + 0.112 * point), y = 0.044 * point * pow(v, 4) - 0.02 * v - (0.1 + 0.092 * hang) * (front ? 1.12 : 0.95) * (1 - cos(th * 0.86)) * 1.2, c = cos(TIPPED), s = sin(TIPPED);
  return V(0.092 + x * c + y * s, 1.606 - x * s + y * c, -0.05 - sin(th) * ((front ? 0.128 : 0.104) + (front ? 0.07 : 0.05) * hang));
};

/* -------------------------------------------------------------- dressing */

export const sniper = {
  skin: BARE, skinShade: SHADE,
  dye: { cloth: LEATHER, leather: LEATHER, metal: IRON },
  build: [0.9, 1.12, 0.9], head: 1.07,
  thick: { hand: 0.98, thigh: 0.93, calf: 0.94, neck: 0.95 },
  stance: { from: "Idle_Loop", turn: -0.5, arm: {
    upperarm_l: [-0.2809, 0.4785, -0.4063, 0.726], lowerarm_l: [0.3574, -0.1444, -0.056, 0.921], hand_l: [0.046, -0.157, -0.0756, 0.9836],
    upperarm_r: [-0.3212, 0.7453, -0.5758, -0.0995], lowerarm_r: [0.2989, 0.052, 0.0163, 0.9527], hand_r: [0, 0.0545, 0, 0.9985],
  } },
  brace: { arm: {}, lean: 0.03 },
  // when he is struck he keeps the bow up before him, and when he ducks he lays it over to the side, or it would be in his own way
  carry: {
    Hit_Chest: {
      upperarm_r: [-0.264, 0.7587, -0.4661, -0.3707], lowerarm_r: [0.5705, 0.1108, 0.078, 0.8101], hand_r: [0, 0.1355, 0, 0.9908],
      upperarm_l: [0.101, 0.4209, -0.6534, 0.621], lowerarm_l: [0.3164, -0.2073, -0.0711, 0.923], hand_l: [-0.0239, -0.2193, 0.0608, 0.9735],
    },
    Hit_Head: {
      upperarm_r: [-0.2274, 0.6652, -0.4837, -0.5214], lowerarm_r: [0.5628, 0.0549, 0.0375, 0.8239], hand_r: [0, 0.0665, 0, 0.9978],
      upperarm_l: [0.0864, 0.4461, -0.5947, 0.6633], lowerarm_l: [0.33, -0.2188, -0.0789, 0.9149], hand_l: [-0.0343, -0.2326, -0.0027, 0.972],
    },
    NinjaJump_Land: {
      upperarm_r: [-0.1668, 0.5663, -0.6472, -0.4823], lowerarm_r: [0.3027, 0.0512, 0.0163, 0.9516], hand_r: [0, 0.0537, 0, 0.9986],
      upperarm_l: [0.2918, -0.0676, -0.4474, 0.8427], lowerarm_l: [0.2181, -0.451, -0.1147, 0.8578], hand_l: [0.026, -0.4582, 0.0999, 0.8829],
    },
  },
  chin: -0.12,
  dress(f, { ink, legs, parts, bones }) {
    for (const s of ["l", "r"]) bones[`upperarm_${s}`].position.multiplyScalar(0.95);
    f.rig.updateMatrixWorld(true);
    const { at, wear, cord, hem } = tailor(f, bones), cloth = (color, o = {}) => ink({ kind: "cloth", color, ...o }), iron = (color, o = {}) => ink({ kind: "metal", matter: "iron", lit: true, color, gloss: 1, ...o });
    const m = { iron: iron(IRON, { sheen: 0.3 }), edge: iron(EDGE), cut: iron(IRON, { sheen: 0.3, gilt: CUT, gild: thorned() }), hood: cloth(HOOD), veil: cloth(VEIL), scarf: cloth(SCARF), leather: cloth(LEATHER, { matter: "leather" }), strap: cloth(STRAP, { matter: "leather" }), glove: cloth(GLOVE, { matter: "leather" }), boot: cloth(BOOT, { matter: "leather" }), sole: cloth(0x1a1415, { matter: "leather" }), seam: cloth(0x3f1017) };
    for (const [n, o] of Object.entries(parts)) if (!/_Legs$|_Arms_[12]$/.test(n)) o.visible = false;

    // gloves, from the wrist down, and his trousers, drawn in under the coat
    const wrist = abs(at("hand_l").x) - 0.02;
    for (const [n, o] of Object.entries(parts)) if (/_Arms_[12]$/.test(n)) { if (n.endsWith("1")) cut(o, (p) => abs(p.x) > wrist); o.visible = true; o.material = m.glove; }
    cut(legs, (p) => p.y > 0.36 && p.y < 0.93);
    const seat = legs.geometry.attributes.position, hip = at("thigh_l"), knee = at("calf_l");
    for (let i = 0; i < seat.count; i++) { const y = seat.getY(i), k = 0.45 * ease(0.46, 0.68, y) + 0.2 * ease(0.68, 0.88, y), t = ease(knee.y, hip.y, y); seat.setX(i, mix(seat.getX(i), sign(seat.getX(i)) * mix(knee.x, hip.x, t), k)); seat.setZ(i, mix(seat.getZ(i), mix(knee.z, hip.z, t), k)); }
    legs.material = cloth(TROUSERS, { normalMap: legs.material.normalMap, normalScale: 1.1 });

    /* his head, the cloth over his mouth and the hood */
    const head = at("Head"), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const fit = fitted(moods.calm, head, SKULL), { head: skull } = carve({ at: head, skin: SKIN, ink: "#130d10", moods, make: (map, crease) => pale({ map, crease }) });
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: head, make: (map) => pale({ map }), skin: "#ad8a72", nape: 0.02, of: skull, thick: f.thick.neck }));
    // his jaw is so narrow that the ears would hang in the air beside it, so they are shorter and lie closer
    for (const [i, ear] of skull.children.filter((o) => o.userData.light).entries()) { ear.scale.y = 0.72; ear.position.set(i ? 0.006 : -0.006, (head.y + 0.088) * 0.28, 0); }
    f.bolt("Head", skull);
    const black = ink({ kind: "hair", loose: true, color: 0x1e1b21, shade: 0x322d46 }), locks = cropped({ seed: 5, long: 1.3 });
    // a few that hang into his eyes
    for (const [x, long, wide, over] of [[-0.03, 0.062, 0.0034, -0.012], [-0.021, 0.074, 0.0042, 0.004], [-0.009, 0.056, 0.003, 0.012], [0.012, 0.066, 0.0036, 0.016], [0.024, 0.05, 0.003, 0.02], [0.036, 0.06, 0.0034, 0.017]])
      locks.push({ path: new THREE.CatmullRomCurve3([V(x * 0.8, 1.792, 0.052), V(x * 0.9 + over * 0.2, 1.785, 0.077), V(x + over * 0.6, 1.785 - long * 0.5, 0.0895), V(x + over, 1.785 - long, 0.088)]).getSpacedPoints(18), wide, twist: 0, over: false, brow: null, dip: 0, hold: 1, cheek: 0, hang: 1, lee: 0, ear: false, tint: abs(x) * 60 });
    f.bolt("Head", cap(black, fit)).userData.grown = true;
    f.bolt("Head", crop({ bone: bones.Head, neck: bones.neck_01, material: black, locks: locks.map((l) => ({ ...l, path: l.path.map(fit) })) }));
    const mask = veil(head), line = (g, v, n = 60) => Array.from({ length: n }, (_, i) => g(i / n, v)), rim = (pts, r, mat, closed = true) => f.bolt("Head", new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), 140, r, 7, closed), mat));
    f.bolt("Head", new THREE.Mesh(sheet(mask, 90, 50, 0.0002), m.veil));
    rim(line(mask, 0), 0.0017, m.veil, false);
    const cowl = hood(head);
    f.bolt("Head", new THREE.Mesh(sheet(cowl, 76, 46, 0.003), cloth(0xffffff, { map: coarse({ field: HOOD, foot: 0.8, seed: 5, folds: (x, w, h) => hanging(x, w, h, { n: 11, wide: 0.15, seed: 3, sway: 0.9, from: 0.12 }) }) })));
    rim(line(cowl, 0), 0.0046, m.hood);

    /* the same cloth round his neck, and the mantle over his shoulders, in rags and in two layers */
    const collar = (u, v) => {
      const th = (u - 0.5) * 2 * PI, c = cos(th), roll = abs(sin((v * 2 + 0.14 * sin(th * 2 + 1.1)) * PI)), r = mix(0.079, 0.12, pow(v, 0.8)) + 0.011 * pow(roll, 0.7);
      return V(sin(th) * r * 1.02, mix(1.602 - 0.01 * c, 1.518 - 0.012 * c, v), -0.022 - 0.006 * v + c * r * 0.96);
    };
    wear(collar, (u, v) => { const k = ease(0.1, 0.8, v); return [["Head", 0.35 * (1 - ease(0, 0.4, v))], ["neck_01", (1 - k) * (0.65 + 0.35 * ease(0, 0.4, v))], ["spine_03", k]]; }, m.scarf, { nu: 64, nv: 22, thick: 0.0004, round: true });
    const mantle = mantleOf(), down = lift(at("upperarm_l")), round = (u) => (u - 0.5) * 2 * PI - PI;
    /* n: how many rags, some long, some short. to: how far they come down. The iron has his left shoulder to itself, so there it stops short */
    const rags = (n, to, out, seed) => {
      const rnd = seeded(seed), cuts = Array.from({ length: n }, (_, i) => [(i + (rnd() - 0.5) * 0.55) / n, 0.1 + 0.2 * rnd(), 0.4 + rnd() * 0.6]);
      const end = (u) => {
        let k = cuts.findIndex(([c]) => c > u); if (k < 0) k = n;
        const [a, da] = cuts[(k + n - 1) % n], [b, db] = cuts[k % n], from = k === 0 ? a - 1 : a, till = k === n ? b + 1 : b, t = (u - from) / (till - from), tip = 0.3 + 0.4 * cuts[k % n][2];
        const up = t < tip ? da * pow(1 - t / tip, 1.6) : db * pow((t - tip) / (1 - tip), 1.6);      // up into the tear at either side of a rag
        return to + 0.1 * cuts[k % n][2] - up;
      }, left = (u) => min(1, 1.2 * bump(((round(u) - PI / 2 + 3 * PI) % (2 * PI)) - PI, 1)), reach = (u) => mix(end(u), 0.2, left(u));
      const p = V(0, 0, 0), on = (u, v) => { const th = round(u), w = v * reach(u); p.copy(mantle.at(th, w, out - 0.03 * left(u) * ease(0.1, 0.3, w))); p.x *= 1.09; return down(p.clone(), mantle.arm(th, min(1, w))); };
      return [on, (u, v) => mantle.by(round(u), min(1, v * reach(u)))];
    };
    wear(...rags(15, 1.17, 0, 6), cloth(MANTLE, { map: worn(0.72, 3), lining: 0x1d0a10 }), { nu: 300, nv: 22, thick: 0.0035, round: true });
    wear(...rags(13, 0.72, 0.012, 21), cloth(MANTLE, { map: worn(1, 4), lining: 0x1d0a10 }), { nu: 280, nv: 16, thick: 0.0035, round: true });

    /* the coat: one piece of leather from his collar to the knee, its left side over its right down the front, and open from the hip.
       Below the belt it goes with his thighs, each side with its own */
    const TOPS = 1.565, FOOTS = 0.485, height = (v) => mix(TOPS, FOOTS, v);
    const coat = (off = 0) => (u, v) => {
      const y = height(v), apart = ease(0.93, 0.5, y), th = mix(mix(-0.2, 0.17, apart), mix(2 * PI + 0.14, 2 * PI - 0.17, apart), 1 - u);      // it ends with the edge that is on top, having come round by his left
      return trunk(th, y, off + 0.004 - 0.007 * ease(0.07, 0, u) + 0.005 * ease(1.05, 0.95, y) + 0.012 * apart * sin(th * 5 + 0.6));
    };
    const goes = (u, v) => {
      const y = height(v), k = 0.93 * ease(1.05, 0.76, y);
      if (k < 1e-3) return upright(y);
      const th = -u * 2 * PI, front = ease(0.45, 0.95, cos(th)), left = mix(ease(-0.75, 0.75, sin(th)), u > 0.5 ? 1 : 0, front);
      return [["pelvis", 1 - k], ["thigh_l", k * left], ["thigh_r", k * (1 - left)]];
    };
    const hide = cloth(0xffffff, { matter: "leather", map: creased((TOPS - 1.075) / (TOPS - FOOTS)), gilt: PRESSED, gild: pressed(), lining: 0x2a1116 });
    wear(coat(), goes, hide, { nu: 96, nv: 80, thick: 0 });
    const side = (u) => { const vs = Array.from({ length: 50 }, (_, i) => mix(0.14, 1, i / 49)); return [vs.map((v) => coat(0.001)(u, v)), vs.map((v) => goes(u, v))]; };
    for (const u of [0, 1]) cord(...side(u), 0.0046, m.strap, { n: 90 });
    hem(coat(), goes, 1, 0.005, m.strap, { n: 70 });

    /* the buckles down the front of it, each on a strap of its own */
    const band = (pts, wide, mat, { thick = 0.004, n = 24, by = (p) => upright(p.y) } = {}) => { const c = new THREE.CatmullRomCurve3(pts.map(([th, y, off]) => trunk(th, y, off)), false, "centripetal"); return wear((u, v) => { const p = c.getPoint(v), d = c.getTangent(v), out = V(p.x, 0, p.z + 0.02).normalize(); return p.addScaledVector(d.cross(out).normalize(), (u - 0.5) * wide); }, (u, v) => by(c.getPoint(v)), mat, { nu: 4, nv: n, thick }); };
    for (let i = 0; i < 9; i++) {
      const y = 1.352 - i * 0.052;
      if (abs(y - 1.075) < 0.03) continue;      // the belt is there
      const off = 0.0125 + 0.005 * ease(1.05, 0.95, y);
      band([[0.16, y, off], [0, y, off + 0.001], [-0.2, y, off + 0.002], [-0.4, y, off - 0.004], [-0.46, y, off - 0.01]], 0.02, m.strap, { n: 14 });
      const p = trunk(-0.13, y, off + 0.007), b = new THREE.Mesh(new THREE.TorusGeometry(0.0205, 0.0046, 6, 4), m.edge); b.rotation.set(0, -0.13, 0); b.rotateZ(PI / 4);
      f.bolt(y > 1.32 ? "spine_03" : y > 1.18 ? "spine_02" : y > 1.07 ? "spine_01" : "pelvis", b, ...p.toArray());
    }
    /* the belt, and the strap of the quiver, that comes over his right shoulder */
    const belt = (u, v) => trunk(u * 2 * PI - PI, mix(1.094, 1.056, v), 0.0135);
    wear(belt, () => [["pelvis", 0.35], ["spine_01", 0.65]], m.strap, { nu: 70, nv: 4, thick: 0.005, round: true });
    const big = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0064, 6, 4), m.edge); big.rotation.set(0, -0.1, 0); big.rotateZ(PI / 4);
    f.bolt("spine_01", big, ...trunk(-0.13, 1.075, 0.025).toArray());
    band([[-0.95, 1.47, 0.014], [-0.62, 1.42, 0.017], [-0.2, 1.33, 0.021], [0.3, 1.25, 0.02], [0.85, 1.18, 0.017], [1.5, 1.135, 0.015], [2.2, 1.14, 0.014], [2.8, 1.2, 0.016], [3.3, 1.28, 0.02]], 0.034, m.strap, { n: 90 });

    /* his sleeves: close, and creased at the elbow. The right one has a buckled cuff, the left goes under the guard */
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", J = at(`upperarm_${S}`), W = at(`hand_${S}`), end = W.x - s * 0.012, x0 = J.x - s * 0.05, elbow = 0.251;
      const along = (from, to, r) => (u, v) => { const th = s * u * 2 * PI, x = mix(from, to, v), t = (x - J.x) * s, R = r(t, th, v); return V(x, J.y + cos(th) * R - 0.004 * bump(t - elbow - 0.12, 0.1), mix(J.z, W.z, ease(0, 0.49, t)) - 0.004 * bump(t - elbow, 0.1) + sin(th) * R); };
      const by = (from, to) => (u, v) => { const t = (mix(from, to, v) - J.x) * s, a = ease(0.215, 0.285, t), c = 1 - ease(-0.05, 0.045, t); return [[`clavicle_${S}`, c * 0.7], [`upperarm_${S}`, (1 - c * 0.7) * (1 - a)], [`lowerarm_${S}`, a]]; };
      wear(along(x0, end, (t, th) => mix(mix(0.06, 0.0525, ease(0, 0.2, t)), 0.0385, ease(0.29, 0.46, t)) + 0.006 * bump(t - elbow - 0.025, 0.07) + 0.0042 * sin(t * 150 + 1.6 * cos(th)) * bump(t - elbow, 0.05) + 0.0024 * sin(t * 120 + 1.3 * sin(th + 1)) * ease(0.34, 0.4, t)), by(x0, end), cloth(0xffffff, { matter: "leather", map: coarse({ field: LEATHER, foot: 0.9, w: 512, h: 512, seed: 3, folds: (x, w, h) => rucked(x, w, h, { at: 0.56, n: 11, seed: 8 + s }) }) }), { nu: 30, nv: 60, thick: 0, round: true });
      const lower = () => [[`lowerarm_${S}`, 1]];
      const cuff = along(W.x - s * 0.062, W.x + s * 0.008, (t, th, v) => mix(0.0465, 0.042, v) + 0.002 * bump(v - 0.05, 0.1));
      wear(cuff, lower, m.strap, { nu: 28, nv: 6, thick: 0.004, round: true });
      if (s < 0) for (const x of [0.1, 0.16]) {
        wear(along(W.x - s * (x + 0.009), W.x - s * (x - 0.009), () => 0.047 + 0.05 * (x - 0.1)), lower, m.strap, { nu: 28, nv: 2, thick: 0.004, round: true });
        const b = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0043, 6, 4), m.edge); b.rotation.set(-PI / 2, 0, 0); b.rotateZ(PI / 4); f.bolt(`lowerarm_${S}`, b, W.x - s * x, J.y + 0.052 + 0.05 * (x - 0.1), mix(J.z, W.z, 0.8));
      }
    }

    /* the iron on his bow arm: the cap over the joint, and three lames below it that go with the arm */
    f.bolt("clavicle_l", plate(wing, { mat: m.cut, trim: m.edge, nu: 60, nv: 26, bead: 0.0062, thick: 0.007 }));
    const J = at("upperarm_l");
    for (let k = 2; k >= 0; k--) {
      const lame = (u, v) => { const th = (0.5 - u) * 2 * PI, R = 0.0765 - k * 0.003 + 0.0055 * v + 0.007 * v * v * bump(th, 0.7); return V(J.x + 0.004 + k * 0.042 + v * (0.066 + 0.016 * bump(th, 0.45)), J.y + 0.002 + cos(th) * R, J.z + sin(th) * R * 1.04); };
      f.bolt("upperarm_l", plate(lame, { mat: m.iron, trim: m.edge, edge: "foot", nu: 44, nv: 8, bead: 0.0028, thick: 0.005 }));
    }

    /* his boots: soft, to under the knee, with a strap at the top and one round the ankle */
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", K = at(`calf_${S}`), A = at(`foot_${S}`), tall = 0.45, bottom = 0.06, z = (y) => mix(A.z + 0.004, K.z - 0.004, ease(0.08, 0.52, y)), calf = through([[0.05, 0.03], [0.08, 0.041], [0.1, 0.045], [0.16, 0.047], [0.26, 0.057], [0.36, 0.0655], [0.45, 0.067]]);
      const by = (y) => { const k = ease(0.15, 0.06, y); return [[`calf_${S}`, 1 - k], [`foot_${S}`, k]]; };
      const shaft = (off, y0, y1, wrinkles = 1) => (u, v) => { const th = u * 2 * PI * s, y = mix(y0, y1, v), r = calf(y) + off + 0.007 * max(0, -cos(th)) * bump(y - 0.33, 0.1) + wrinkles * (0.0048 * sin(y * 170 + 2 * sin(th + 0.5)) * bump(y - 0.13, 0.05) + 0.002 * sin(y * 60 + th * 2)); return V(K.x + sin(th) * r, y, z(y) + cos(th) * r * 1.06); };
      const up = shaft(0, tall, bottom), lip = (u, v) => { const p = up(u, v); p.y += 0.022 * (1 - v) * cos(u * 2 * PI); return p; };      // cut higher in front
      wear(lip, (u, v) => by(mix(tall, bottom, v)), m.boot, { nu: 36, nv: 50, thick: 0.003, round: true });
      hem(lip, () => [[`calf_${S}`, 1]], 0, 0.0042, m.strap, { n: 36, round: true });
      for (const [y, tip] of [[0.405, 0], [0.118, 0.012]]) wear((u, v) => { const p = shaft(0.0055, y + 0.011, y - 0.011, 0.6)(u, v); p.y += tip * cos(u * 2 * PI); return p; }, () => by(y), m.strap, { nu: 34, nv: 3, thick: 0.004, round: true });
      const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0043, 6, 4), m.edge), far = calf(0.405) + 0.0125; clasp.rotation.set(0, s * 0.95, 0); clasp.rotateZ(PI / 4); f.bolt(`calf_${S}`, clasp, K.x + sin(s * 0.95) * far, 0.405, z(0.405) + cos(0.95) * far * 1.06);
      // the foot, one skin from heel to toe
      const foot = (u, v) => {
        const th = (u - 0.5) * PI * 1.03, zed = mix(-0.147, 0.192, v), heel = sqrt(max(0, 1 - pow(max(0, 1 - v / 0.17), 2))), shut = min(1, v * 44), toe = max(0, (v - 0.6) / 0.4);
        const wide = (0.043 + 0.006 * bump(v - 0.68, 0.2)) * sqrt(max(0.01, 1 - pow(toe, 2.1))) * mix(0.75, 1, heel) * shut, high = mix(0.112, 0.05, ease(0.2, 0.74, v)) * mix(1, 0.5, ease(0.78, 1, v)) * mix(0.72, 1, heel) * shut;
        return V(K.x - 0.007 * s * bump(v - 0.95, 0.3) + sin(th) * wide, max(0.009, 0.009 + cos(th) * high + 0.002 * sin(v * 60) * bump(v - 0.62, 0.1) * cos(th)), zed);
      };
      const step = (zed) => { const k = ease(0.03, 0.085, zed); return [[`foot_${S}`, 1 - k], [`ball_${S}`, k]]; };
      wear(foot, (u, v) => step(mix(-0.147, 0.192, v)), m.boot, { nu: 26, nv: 44, thick: 0.002 });
      const slab = (u, v) => { const a = u * 2 * PI, t = (1 - cos(a)) / 2, over = a < PI ? 1 : -1, p = foot(over > 0 ? 1 : 0, min(0.997, max(0.003, t))); return V(p.x + over * 0.002, mix(0.012, 0, v), mix(-0.149, 0.194, t)); };
      wear(slab, (u, v) => step(slab(u, v).z), m.sole, { nu: 60, nv: 2, thick: 0 });
    }

    const gear = { iron: m.iron, edge: m.edge, gold: iron(0x55555c), wood: cloth(WOOD, { matter: "wood" }), cord: m.seam, grip: m.leather, hide: m.strap, dark: cloth(0x120e10, { matter: "leather" }), string: cloth(0xb9ae9c), shaft: cloth(0x4a382c, { matter: "wood" }), steel: iron(0x85868a, { matter: "blade" }), feather: cloth(0x1d1c24, { matter: "feather" }), feather2: cloth(0x2f2d3a, { matter: "feather" }),
      tooled: cloth(LEATHER, { matter: "leather", gilt: PRESSED, gild: gilding((x, w, h) => { for (const u of [0.5, 0, 1]) briar(x, w * u, h * 0.86, -PI / 2, h * 0.7, 120); }, 1024) }),
      guard: cloth(LEATHER, { matter: "leather", gilt: PRESSED, gild: gilding((x, w, h) => briar(x, w * 0.5, h * 0.92, -PI / 2, h * 0.82, 170), 1024) }) };

    /* the guard on his left forearm, its closed side to the inside of the arm, where the string goes by, and buckled behind */
    const guard = () => {
      const g = new THREE.Group(), on = guardOf(0.001);
      g.add(plate(on, { mat: gear.guard, trim: m.strap, nu: 44, nv: 20, thick: 0.005, bead: 0.0036 }));
      for (const v of [0.14, 0.5, 0.86]) {
        g.add(new THREE.Mesh(sheet((a, b) => { const th = a * 2 * PI + PI, p = guardOf(0.0045)(0.5, v + (b - 0.5) * 0.09), r = p.z; return V(sin(th) * r, p.y, cos(th) * r); }, 40, 2, -0.003), m.strap));
        const r = guardOf(0.011)(0.5, v), b = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0043, 6, 4), m.edge); b.rotation.set(0, PI * 0.8, 0); b.rotateZ(PI / 4); b.position.set(sin(PI * 0.8) * r.z, r.y, cos(PI * 0.8) * r.z); g.add(b);
      }
      return g;
    };
    const fore = at("lowerarm_l").lerp(at("hand_l"), 0.56), own = new THREE.Group(), g = guard();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(-1, 0, 0), V(0, -1, 0)));
    own.add(g); f.bolt("lowerarm_l", own, fore.x, fore.y, fore.z);

    /* the quiver, high behind his right shoulder */
    const back = quiver(gear), slant = V(-0.42, 1, -0.1).normalize(), across = slant.clone().cross(V(0, 0, -1)).negate().normalize();
    back.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, slant, across.clone().cross(slant)));
    /* it has a bone of its own. On the map his head would be as big as the whole of it and stand in the feathers, so there it hangs
       across the small of his back, and they come out beside him; see hung in proportions.js */
    const hang = (o, x, y, z, turn) => { f.rig.add(o); o.position.set(x, y, z); o.rotation.z = turn; f.rig.updateMatrixWorld(true); bones.spine_03.attach(o); return o; };
    const low = hang(new THREE.Object3D(), 0.17, 0.95, -0.172, 0.72);
    bones.quiver = hang(new THREE.Bone(), 0.055, 1.045, -0.185, 0); bones.quiver.name = "quiver";
    low.removeFromParent(); f.hung = { bone: bones.quiver, at: low.position, turn: low.quaternion };
    f.bolt("quiver", back, 0.055, 1.045, -0.185);

    f.arm(bow(gear, false), { lean: 0.12, hand: "l" });
    f.cloths.push(f.archery = new Archery({ fighter: f, stave: f.weapon.getObjectByName("blade"), nock: NOCK, material: gear.string, arrow: () => arrow(gear), from: [bones.quiver, slant.clone().negate()] }));
    f.reach = [[0, 0.2, 0], [0, 0.85, -0.1]];
    f.gear = () => {      // by themselves, for his sheet
      const shoulder = new THREE.Group(), lone = plate(wing, { mat: m.cut, trim: m.edge, nu: 60, nv: 26, bead: 0.0062, thick: 0.007 });
      lone.position.set(-0.2, -1.5, 0.05); shoulder.add(lone);
      return { bow: bow(gear), quiver: quiver(gear), guard: guard(), arrow: arrow(gear), shoulder };
    };
  },
};
