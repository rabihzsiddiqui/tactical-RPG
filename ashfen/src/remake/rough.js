/* what the axe fighters are made of: Doran in doran.js and the two Brigands
   in brigands.js. All three have bare arms and a sleeveless tunic to the
   knee, so none of it can be hidden under plate. Here are their arms, muscle
   by muscle, the tunic, belts and boots, their beards, and an axe. How big
   each of them is, and what is his alone, is in his own file.

   Garments bend with several bones. kit, below, is what tailor() in nessa.js gives. */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cut, moulded, sheet } from "./armour.js";
import { Cloth } from "./cloth.js";
import { MOODS, heightOn, through } from "./face.js";
import { canvas, seeded, texture } from "./ornament.js";

const { PI, abs, cos, hypot, max, min, pow, sign, sin, sqrt } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const mix = (a, b, t) => a + (b - a) * t, bump = (x, w) => Math.exp(-(x / w) * (x / w));
export const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const apart = (a, b) => abs(Math.atan2(sin(a - b), cos(a - b)));      // between two angles, the short way

export const lathe = (pts, mat, n = 20) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), mat);
export const tube = (pts, r, mat, { closed = false, n = 60, sides = 7 } = {}) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, "centripetal"), n, r, sides, closed), mat);

/* ------------------------------------------------------------------ body */

/* a trunk: how wide, how deep in front and behind at each height, and where
   the middle of it is. th goes round from the front to his left */
export const trunkOf = ({ wide, front, back, z, n = 2.4 }) => {
  const [W, F, B, Z] = [wide, front, back, z].map(through);
  return (th, y, off = 0) => { const s = sin(th), c = cos(th), r = pow(pow(abs(s) / W(y), n) + pow(abs(c) / (c > 0 ? F : B)(y), n), -1 / n) + off; return V(s * r, y, Z(y) + c * r); };
};
/* which of his spine a point at that height goes with */
export const SPINE = [["pelvis", 1.02, 1.1], ["spine_01", 1.12, 1.2], ["spine_02", 1.23, 1.34], ["spine_03", 1.5, 1.58], ["neck_01", 9, 10]];
export const upright = (y, spine = SPINE) => { let left = 1; return spine.map(([b, from, to]) => { const k = left * (1 - ease(from, to, y)); left -= k; return [b, k]; }); };

/* an arm, by how far out along it from the shoulder joint, t, in metres, and
   th, which way round it: up, which is the outside of it once it hangs, at 0,
   and the front of it at a quarter turn. The elbow is at 0.251 and the wrist
   at 0.49. size: how thick it is, muscle: how much of that stands out */
const ELBOW = 0.251;
const LIMB = through([[-0.06, 0.058], [0, 0.061], [0.05, 0.0575], [0.12, 0.047], [0.2, 0.0425], [ELBOW, 0.0395], [0.3, 0.0425], [0.34, 0.041], [0.42, 0.0325], [0.49, 0.0285]]);
const armOf = ({ size = 1, muscle = 1 }) => (th, t) => {
  const near = (at, w) => bump(apart(th, at), w), del = 0.142 - 0.05 * pow(apart(th, 0) / 1.2, 1.6);      // where the shoulder muscle runs out to a point
  let r = LIMB(t);
  r += muscle * 0.0125 * near(0.1, 1.15) * bump(t - 0.035, 0.065) + muscle * 0.0052 * ease(0, 0.014, del - t) * ease(-0.05, 0.02, t) * near(0, 1.5);
  r += muscle * 0.0145 * near(1.75, 0.72) * bump(t - 0.152, 0.052);        // the front of the upper arm
  r += muscle * 0.0125 * near(-1.95, 0.75) * bump(t - 0.118, 0.058) + muscle * 0.005 * near(-1.0, 0.4) * bump(t - 0.13, 0.04);      // the back of it
  r += muscle * 0.0105 * near(0.75, 0.62) * bump(t - 0.292, 0.048) + muscle * 0.007 * near(-0.75, 0.55) * bump(t - 0.315, 0.05);    // the top of the forearm, in two
  r += muscle * 0.0085 * near(2.6, 0.75) * bump(t - 0.31, 0.058);
  r *= 1 - 0.13 * cos(2 * th) * ease(0.36, 0.48, t);                        // a wrist is flat
  return r * size;
};

/* what is drawn on that skin: a warm shadow in the hollows between his muscles, and a few
   lines of the pen where one of them goes in under the next, as [th, t] */
const PEN = [
  [[1.55, 0.03], [1.2, 0.075], [0.72, 0.122], [0.28, 0.148]], [[-1.5, 0.045], [-1.05, 0.092], [-0.5, 0.132], [-0.1, 0.149]],
  [[0.5, 0.152], [0.72, 0.185], [1.02, 0.226]], [[-0.62, 0.15], [-0.5, 0.19], [-0.72, 0.232]], [[2.62, 0.075], [2.5, 0.135], [2.35, 0.2]],
  [[0.22, 0.222], [0.75, 0.262], [1.35, 0.3], [1.55, 0.35]], [[-0.25, 0.262], [-0.05, 0.31], [0.12, 0.375]], [[-1.5, 0.262], [-1.75, 0.31], [-1.7, 0.37]], [[-1.95, 0.243], [-1.55, 0.252], [-1.2, 0.243]],
];
export function flesh(build, { skin, shade = "#7a3b22", ink = "#4a2318", from = -0.075, to = 0.482, lines = PEN, marks = [] }) {
  const r = armOf(build), w = 512, h = 1024, X = (th) => (((th / (2 * PI)) % 1) + 1) % 1 * w, Y = (t) => (t - from) / (to - from) * h;
  const map = (flip) => texture(canvas(w, h, (x) => {
    x.fillStyle = skin; x.fillRect(0, 0, w, h); x.fillStyle = shade;
    const cell = 8, R = (th, t) => r(th, max(from, min(to, t)));
    for (let i = 0; i < w; i += cell) for (let j = 0; j < h; j += cell) {
      const th = (i + cell / 2) / w * 2 * PI, t = from + (j + cell / 2) / h * (to - from), low = (R(th + 0.42, t) + R(th - 0.42, t) + R(th, t + 0.03) + R(th, t - 0.03)) / 4 - R(th, t);
      const k = min(0.5, max(0, low * 260 - 0.06)); if (k > 0.01) { x.globalAlpha = k; x.fillRect(i, j, cell, cell); }
    }
    x.globalAlpha = 1; x.lineCap = "round";
    const stroke = (pts, col, fat) => { const c = new THREE.CatmullRomCurve3(pts.map(([th, t]) => V(th, t, 0))).getPoints(40); x.strokeStyle = col; for (let i = 0; i < 40; i++) { const a = X(c[i].x), b = X(c[i + 1].x); if (abs(a - b) > w / 2) continue; x.lineWidth = fat * pow(sin(((i + 0.5) / 40) * PI), 0.6) + 0.4; x.beginPath(); x.moveTo(a, Y(c[i].y)); x.lineTo(b, Y(c[i + 1].y)); x.stroke(); } };
    for (const pts of lines) { x.globalAlpha = 0.28; stroke(pts, shade, 15); x.globalAlpha = 0.9; stroke(pts, ink, 3.6); }
    for (const [pts, col, fat, only] of marks) if (only === undefined || (only < 0) === flip) { x.globalAlpha = 1; stroke(pts, col, fat); }
  }));
  return map;
}

/* his bare arms and what goes round them. Gives back on(s, th, t, off), a place on
   the skin of one, and wrap(), for anything worn there */
export function arms({ wear, at }, build, skin) {
  const r = armOf(build), limb = [1, -1].map((s) => [s, s > 0 ? "l" : "r"]);
  const joint = Object.fromEntries(limb.map(([s, S]) => [s, [at(`upperarm_${S}`), at(`lowerarm_${S}`), at(`hand_${S}`)]]));
  const on = (s, th, t, off = 0) => { const [J, E, W] = joint[s], R = r(th, t) + off; return V(J.x + s * t, J.y + cos(th) * R, (t < ELBOW ? mix(J.z, E.z, max(0, t) / ELBOW) : mix(E.z, W.z, (t - ELBOW) / 0.24)) + sin(th) * R); };
  const by = (S, t) => { const a = ease(0.21, 0.288, t), c = 1 - ease(-0.05, 0.045, t); return [[`clavicle_${S}`, c * 0.7], [`upperarm_${S}`, (1 - c * 0.7) * (1 - a)], [`lowerarm_${S}`, a]]; };
  /* something wrapped round an arm, from t0 to t1. lie(u, v): how far off the skin, open: how much of the way round it leaves bare, where: which way that faces */
  const wrap = (s, t0, t1, lie, mat, { nu = 36, nv = 12, thick = 0.003, open = 0, where = PI, skew = 0 } = {}) => {
    const th = (u) => where + open / 2 + u * (2 * PI - open), t = (u, v) => mix(t0, t1, v) + skew * sin(th(u));
    const f = (u, v) => on(s, th(s > 0 ? u : 1 - u), t(u, v), lie(u, v)), S = s > 0 ? "l" : "r", share = (u, v) => by(S, t(u, v));
    wear(f, share, mat, { nu, nv, thick, round: !open });
    return [f, share];
  };
  if (skin) for (const [s, S] of limb) outside(wear((u, v) => on(s, (s > 0 ? u : 1 - u) * 2 * PI, mix(-0.075, 0.482, v)), (u, v) => by(S, mix(-0.075, 0.482, v)), skin(s), { nu: 44, nv: 90, thick: 0, round: true }).geometry);
  return { on, by, wrap };
}

/* skin has no inside anyone will see, so this leaves out the back of a sheet(), which is every second pair of triangles. With both
   there, one on the other, light.js could make nothing simpler of it either */
const outside = (g) => { const { index: { array: I }, attributes: { uv: { array: U } } } = g, n = U.length / 4, seen = []; for (let k = 0; k < I.length; k += 3) if (I[k] < n && I[k + 1] < n && I[k + 2] < n) seen.push(I[k], I[k + 1], I[k + 2]); g.setIndex(seen); };

/* his hands, which are the kit's: gloves made of skin, and the fingertips that go with them */
export function hands(parts, skin, wrist = 0.655) {
  for (const [n, o] of Object.entries(parts)) if (/_Arms_[12]$/.test(n)) { if (n.endsWith("1")) cut(o, (p) => abs(p.x) > wrist); o.material = skin; o.visible = true; }
}

/* ----------------------------------------------------------------- cloth */

/* coarse cloth: long uneven threads, darker toward the hem. frayed: how far up the edge
   is torn, against its height; rents: [across, how wide, how high] torn out of the edge;
   patches: [x, y, wide, high, colour], sewn on; draw: anything more; folds: what lays the folds in, from drapery.js. */
export function coarse({ field, foot = 0.6, w = 1024, h = 512, frayed = 0, rents = [], patches = [], seed = 1, draw, folds }) {
  const rnd = seeded(seed), css = (k) => `#${new THREE.Color(field).multiplyScalar(k).getHexString()}`;
  return texture(canvas(w, h, (x) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, css(1)); g.addColorStop(0.55, css(mix(1, foot, 0.3))); g.addColorStop(1, css(foot));
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w / 4; i++) { x.fillStyle = rnd() > 0.5 ? "rgba(255,225,200,0.022)" : "rgba(0,0,0,0.06)"; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 4, h * (0.1 + rnd() * 0.5)); }
    for (const [px, py, pw, ph, c] of patches) {
      x.save(); x.translate(px * w, py * h); x.rotate((rnd() - 0.5) * 0.24); x.fillStyle = c; x.fillRect(-pw * w / 2, -ph * h / 2, pw * w, ph * h);
      x.strokeStyle = "rgba(20,10,10,0.85)"; x.lineWidth = 3; x.strokeRect(-pw * w / 2, -ph * h / 2, pw * w, ph * h);
      x.strokeStyle = "#a08a6c"; x.lineWidth = 3.4;
      for (const [ax, ay, bx, by] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const n = Math.round(hypot((bx - ax) * pw * w, (by - ay) * ph * h) / 2 / 17); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, cx = mix(ax, bx, t) * pw * w / 2, cy = mix(ay, by, t) * ph * h / 2, nx = (by - ay) / 2, ny = -(bx - ax) / 2; x.beginPath(); x.moveTo(cx - nx * 7, cy - ny * 7); x.lineTo(cx + nx * 7, cy + ny * 7); x.stroke(); } }
      x.restore();
    }
    x.save(); draw?.(x, w, h); x.restore();
    folds?.(x, w, h);
    if (!frayed && !rents.length) return;
    // the edge is torn out of it: strands of every length, and here and there a rent
    x.globalCompositeOperation = "destination-out"; x.fillStyle = "#000"; x.beginPath(); x.moveTo(0, h + 2);
    for (let i = 0, n = Math.round(w / 9); i <= n; i++) {
      const u = i / n, slow = 0.5 + 0.5 * sin(u * 23 + seed) * sin(u * 9.1 + seed * 2); let up = frayed * h * (0.25 + 0.9 * slow) * (i % 2 ? 1 : 0.35 + 0.4 * rnd());
      for (const [at, wide, high] of rents) up = max(up, high * h * (1 - pow(min(1, abs(u - at) / wide), 0.8)) * (0.9 + 0.1 * rnd()));
      x.lineTo(u * w, h - up);
    }
    x.lineTo(w, h + 2); x.fill(); x.globalCompositeOperation = "source-over";
  }));
}

/* his chest and throat, as far as an open collar shows them, painted like his arms: u goes round from behind him to his right */
const CHEST = [[[0.12, 0.045], [0.3, 0.036], [0.62, 0.024], [0.95, 0.018]], [[0.05, 0.05], [0.035, 0.085], [0.03, 0.14]], [[0.17, 0.082], [0.4, 0.105], [0.7, 0.11]]];
export function chest({ skin, slit = 1.385, shade = "#7a3b22", ink = "#4a2318", hair }) {
  const w = 1024, h = 512, high = 1.575 - (slit - 0.05), X = (th) => (0.5 - th / (2 * PI)) * w, Y = (d) => ((1.575 - (1.53 - d)) / high) * h, rnd = seeded(3);
  return texture(canvas(w, h, (x) => {
    x.fillStyle = skin; x.fillRect(0, 0, w, h); x.lineCap = "round";
    for (const s of [1, -1]) for (const pts of CHEST) { const c = new THREE.CatmullRomCurve3(pts.map(([a, d]) => V(X(a * s), Y(d), 0))).getPoints(30); for (const [col, a, fat] of [[shade, 0.3, 14], [ink, 0.85, 3.4]]) { x.strokeStyle = col; x.globalAlpha = a; for (let i = 0; i < 30; i++) { x.lineWidth = fat * pow(sin(((i + 0.5) / 30) * PI), 0.6) + 0.4; x.beginPath(); x.moveTo(c[i].x, c[i].y); x.lineTo(c[i + 1].x, c[i + 1].y); x.stroke(); } } }
    if (hair) { x.strokeStyle = hair; x.globalAlpha = 0.75; for (let i = 0; i < 150; i++) { const a = (rnd() + rnd() - 1) * 0.42, d = 0.075 + rnd() * 0.12, bend = (rnd() - 0.5) * 10; x.lineWidth = 1.6; x.beginPath(); x.moveTo(X(a), Y(d)); x.quadraticCurveTo(X(a) + bend, Y(d) + 8, X(a) + bend * 1.6 - Math.sign(a) * 5, Y(d) + 17); x.stroke(); } }
    x.globalAlpha = 1;
  }));
}
/* draws a neck in at its foot, so that it goes down into his chest and not in front of it. nape: and behind at its
   top, by so much, where no hair hides how it goes up into his skull. at: the head's joint */
export function rooted(neck, foot, nape = 0, at = foot) {
  const P = neck.geometry.attributes.position;
  for (let i = 0; i < P.count; i++) { const k = mix(0.5, 1, ease(foot.y - 0.03, foot.y + 0.045, P.getY(i))); P.setX(i, P.getX(i) * mix(k, 1, 0.35)); P.setZ(i, foot.z + (P.getZ(i) - foot.z) * (P.getZ(i) > foot.z ? k : mix(0.45, 1, ease(foot.y - 0.035, foot.y + 0.012, P.getY(i)))));
    const up = nape * ease(at.y - 0.025, at.y + 0.03, P.getY(i)); if (up && P.getZ(i) < at.z + 0.01) { P.setZ(i, mix(P.getZ(i), at.z + 0.01, up)); P.setX(i, P.getX(i) * (1 - up * 0.6)); } }
  neck.geometry.computeVertexNormals();
  neck.userData.even();
  return neck;
}
/* which bones something goes with that goes down behind a belt(), whose top is at under: from there on it is held by that, or it would come out over it
   when he bends */
const tucked = (y, spine, under) => upright(under ? mix(1.06, y, ease(under, under + 0.06, y)) : y, spine);
/* a sleeveless tunic, down to the belt. neck: how far down its slit goes at his throat.
   lie(th, y): what stands out from under it. under: see tucked() */
export function tunic(kit, trunk, { cloth, edge, slit = 1.4, throat = 0.62, belt = 1.04, lie = () => 0, bare, spine, sink = 0.02, under = 0 }) {
  const { wear, hem, cord } = kit;
  const top = (th) => { const a = abs(th); return mix(slit, 1.532, pow(min(1, a / throat), 0.75)) + 0.012 * bump(a - 1.57, 0.6); };
  // folds: drawn in at the belt, and from under the arms toward it
  const fold = (th, y) => 0.0075 * sin(th * 13 + 1.7 * sin(th * 4) + 6 * (y - belt)) * ease(belt + 0.2, belt + 0.02, y) + 0.007 * sin(y * 74 + abs(sin(th)) * 7 + sin(th * 3)) * bump(abs(sin(th)) - 0.85, 0.36) * ease(belt + 0.02, belt + 0.12, y) * ease(1.45, 1.32, y);
  const on = (u, v) => { const th = (u - 0.5) * 2 * PI, y = mix(top(th), belt, v); return trunk(th, y, 0.007 + fold(th, y) + lie(th, y) + 0.004 * ease(0.06, 0, v)); }, by = (u, v) => tucked(on(u, v).y, spine, under);
  wear(on, by, cloth, { nu: 96, nv: 44, thick: 0.004, round: true });
  hem(on, by, 0, 0.0042, edge, { n: 90, round: true });
  if (bare) outside(wear((u, v) => { const th = (u - 0.5) * 2 * PI, y = mix(1.575, slit - 0.05, v), a = abs(th); return trunk(th, y, -0.002 - sink * ease(1.508, 1.562, y) - 0.075 * ease(1.65, 2.2, a) + 0.012 * bump(y - 1.492, 0.022) * ease(0.42, 0.1, a) + 0.007 * bump(a - 0.42, 0.24) * bump(y - 1.39, 0.05) - 0.003 * bump(a, 0.07) * ease(1.47, 1.42, y) + 0.0045 * bump(y - 1.492 - 0.02 * a, 0.0085) * ease(0.12, 0.3, a) * ease(1.35, 1.0, a) * ease(PI, 2, a)); }, (u, v) => upright(mix(1.575, slit - 0.05, v), spine), bare, { nu: 72, nv: 40, thick: 0, round: true }).geometry);
  return { on, by, cord };
}
/* the hole his arm comes out of: a band of the tunic's cloth, standing off it a little. lifts is how far it goes up with his shoulder: all the way under a guard, or
   it comes through the top of it. And with(x) is how far such a guard goes with his arm there: so does what lies under it, and it lies closer there, or it comes through the front of it */
export function armhole(kit, arm, s, { cloth, edge, from = -0.05, to = 0.012, off = 0.011, lifts = 0.5, with: goes }) {
  const S = s > 0 ? "l" : "r", share = (u, v) => { const k = goes ? goes(on(u, v).x) : 0; return [["spine_03", 1 - lifts], [`clavicle_${S}`, lifts - k], [`upperarm_${S}`, k]]; };
  const on = (u, v) => arm.on(s, s * u * 2 * PI, mix(from, to, v) - 0.018 * cos(u * 2 * PI) * v, off + 0.003 * v - (goes ? 0.011 * ease(-0.2, 0.7, cos((u - 0.1) * 2 * PI)) : 0));
  kit.wear(on, share, cloth, { nu: 40, nv: 5, thick: 0.004, round: true });
  if (edge) kit.hem(on, share, 1, 0.0036, edge, { n: 40, round: true });
}

/* a hide with the fur outward: tufts one over the other from the lower edge up, each of a few strokes that come to a point, and nothing where there is none.
   tones: its colours from the undercoat to the tips. foot(u): how far down it goes there, before the last row of tufts, as a part of the picture */
export const furry = ({ tones, seed = 1, w = 1024, h = 384, foot = () => 0.8, rows = 10, n = 60 }) => texture(canvas(w, h, (x) => {
  const rnd = seeded(seed), any = (a, b) => a + rnd() * (b - a), [deep, dark, mid, pale, tip] = tones;
  const lick = (cx, cy, long, wide, lean, tone, much = 1) => { x.globalAlpha = much; x.fillStyle = tone; x.beginPath(); x.moveTo(cx - wide / 2, cy); x.quadraticCurveTo(cx - wide * 0.5 + lean * 0.3, cy + long * 0.6, cx + lean, cy + long); x.quadraticCurveTo(cx + wide * 0.6 + lean * 0.4, cy + long * 0.5, cx + wide / 2, cy); x.fill(); };
  x.fillStyle = deep; x.beginPath(); x.moveTo(w * 0.012, 0); for (let i = 0; i <= 40; i++) x.lineTo(w * mix(0.012, 0.988, i / 40), h * foot(i / 40)); x.lineTo(w * 0.988, 0); x.fill();
  for (let r = rows; r >= 0; r--) for (let i = 0; i < n; i++) {
    const u = min(0.985, max(0.015, (i + (r % 2) * 0.5 + any(0.1, 0.6)) / n)), all = h * foot(u), step = all / rows, cx = u * w, cy = r * step - any(0.4, 1.1) * step, long = step * any(1.7, 3), wide = w / n * any(0.9, 1.7), lean = any(-0.6, 0.6) * wide + (u < 0.04 ? -0.7 : u > 0.96 ? 0.7 : 0) * wide;
    lick(cx + 1.5, cy + step * 0.22, long, wide * 1.12, lean, deep);
    lick(cx, cy, long, wide, lean, rnd() > 0.4 ? dark : mid);
    for (let k = 0; k < 6; k++) { const o = any(-0.42, 0.42) * wide; lick(cx + o, cy + any(0, 0.35) * long, long * any(0.45, 0.8), wide * any(0.1, 0.2), lean * 0.8 - o * 0.5, k < 2 ? deep : k < 5 ? mid : pale, 0.85); }
    if (rnd() > 0.7) lick(cx + any(-0.2, 0.1) * wide, cy + long * 0.3, long * 0.6, wide * 0.13, lean * 0.7, tip, 0.8);
  }
}));

/* and the rest of it, from the belt to the knee, hanging free. room: for what he wears on his thighs and his shins, and ahead: for thighs that are full in front,
   see the capsules of cloth.js. over: what is tied round him over it, see there too */
export function skirt(f, bones, trunk, { map, lining, top = 1.045, long = 0.49, flare = 0.72, open = 0, legs = [0.132, 0.12], cols = 33, rows = 13, torn = false, ink, wave = 0.05, room = [0, 0], ahead = 0, under, over }) {
  const rest = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    const th = open + (c / (cols - 1)) * 2 * (PI - open), t = r / (rows - 1), p = trunk(th, top, -0.004), k = 1 + flare * pow(t, 0.85) + wave * ease(0, 0.7, t) * sin(c * PI / 2.5);
    return V(p.x * k, top - long * t, (p.z + 0.02) * k - 0.02);
  }));
  const limbs = ["l", "r"].flatMap((s) => [[bones[`thigh_${s}`], bones[`calf_${s}`], legs[0], 0, room[0], ahead], [bones[`calf_${s}`], bones[`foot_${s}`], legs[1], 0, room[1]]]);
  const c = new Cloth({ rest, bones: Array(cols).fill(bones.pelvis), capsules: limbs, wind: 0.3, scale: 0.98, spread: 0.1, under, over, about: ["thigh", "calf", "foot"].map((n) => [bones[`${n}_l`], bones[`${n}_r`]]), material: ink({ kind: "cloth", map, lining, alphaTest: torn ? 0.5 : 0 }) });
  f.cloths.push(c);
  return c;
}

/* his trousers. The tunic hides them from the belt down to low, and there they are cut away and drawn in, or they would come through it.
   full: for whoever shows his thighs where his skirt opens. How many times as far out as on the kit each side of them is: toward the middle, away from it, in front, behind */
export function trousers(legs, { at }, mat, { low = 0.5, high = 0.83, full } = {}) {
  if (high) cut(legs, (p) => p.y > low - 0.03 && p.y < high); else cut(legs, (p) => p.y > low - 0.03);
  if (full) { fill(legs, at("thigh_l"), at("calf_l"), full); legs.material = mat; return; }
  const P = legs.geometry.attributes.position, hip = at("thigh_l"), knee = at("calf_l");
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i), k = mix(0.15, 0.5, ease(0.48, 0.7, y)), along = ease(knee.y, hip.y, y);
    P.setX(i, mix(P.getX(i), sign(P.getX(i)) * mix(knee.x, hip.x, along), k)); P.setZ(i, mix(P.getZ(i), mix(knee.z, hip.z, along), k));
  }
  legs.material = mat;
}

/* thicker thighs in the kit's trousers, from above the knee up. The kit has its points in small whole numbers of its own, so they are worked out in metres and put back */
function fill(legs, hip, knee, full) {
  const g = legs.geometry, { normal: N, skinIndex: I } = g.attributes, P = new THREE.Float32BufferAttribute(g.attributes.position.count * 3, 3), { bones, boneInverses } = legs.skeleton, b = I.getX(0), p = new THREE.Vector3(), n = new THREE.Vector3();
  const back = new THREE.Matrix4().multiplyMatrices(bones[b].matrixWorld, boneInverses[b]).multiply(legs.bindMatrix).premultiply(legs.bindMatrixInverse).invert();
  for (let i = 0; i < P.count; i++) {
    legs.getVertexPosition(i, p); n.fromBufferAttribute(N, i);
    const s = sign(p.x), up = ease(knee.y, hip.y, p.y), dx = p.x * s - mix(knee.x, hip.x, up), dz = p.z - mix(knee.z, hip.z, up), much = ease(knee.y - 0.03, knee.y + 0.22, p.y) * (1 - 0.65 * ease(0.65, 0.84, p.y) - 0.35 * ease(0.84, 0.92, p.y));      // and slim again where they go up under his belt
    const wide = mix(0.8, full[dx < 0 ? 0 : 1], much), deep = mix(0.8, full[dz > 0 ? 2 : 3], much);      // below the knee they are in his boots
    p.x += s * dx * (wide - 1); p.z += dz * (deep - 1); p.applyMatrix4(back).toArray(P.array, i * 3);
    n.set(n.x / wide, n.y, n.z / deep).normalize(); N.setXYZ(i, n.x, n.y, n.z);
  }
  g.setAttribute("position", P);
}

/* a belt round him between two heights. seam: where its two ends meet, 0 behind him and 0.5 in front. The shine on it breaks off there, so it is best
   where something hangs from it */
export const belt = ({ wear, hem }, trunk, y0, y1, mat, { off = 0.016, edge, tip = 0, thick = 0.005, sag = 0, spine, seam = 0 } = {}) => {
  const on = (u, v) => { const th = (u - 0.5) * 2 * PI, y = mix(y0, y1, v) + tip * sin(th) - sag * max(0, cos(th)); return trunk(th, y, off + 0.002 * sin(v * PI)); }, by = (u, v) => upright(min(1.06, on(u, v).y), spine);
  const from = (f) => (u, v) => f((u + seam) % 1, v);
  wear(from(on), from(by), mat, { nu: 72, nv: 6, thick, round: true });
  if (edge) for (const v of [0, 1]) hem(on, by, v, 0.0034, edge, { n: 72, round: true });
  return on;
};
/* a square buckle on it, in front. clasp() is one by itself */
export function clasp(on, mat, { u = 0.5, wide = 0.05, high = 0.05, r = 0.0055 } = {}) {
  const p = on(u, 0.5), q = on(u + 0.01, 0.5), g = new THREE.Group(), pts = [[-1, -1], [0, -1.04], [1, -1], [1.03, 0], [1, 1], [0, 1.04], [-1, 1], [-1.03, 0]].map(([x, y]) => V(x * wide / 2, y * high / 2, 0));
  g.add(tube(pts, r, mat, { closed: true, n: 48, sides: 7 }), tube([V(-wide / 2, 0, 0.002), V(0, 0.001, 0.007), V(wide / 2 + 0.004, 0, 0.004)], r * 0.75, mat, { n: 8 }));
  g.rotation.y = Math.atan2(q.x - p.x, q.z - p.z) - PI / 2; g.position.set(p.x, p.y, p.z + 0.006);
  return g;
}
export const buckle = (f, on, mat, o) => { const g = clasp(on, mat, o); f.bolt("pelvis", g, ...g.position.toArray()); };

/* a strap over his trunk, along places on it, [th, y, how far off]. wide: how wide it is, edge: a bead of that down both
   sides, nails: heads of that every so many metres. under: see tucked() */
export function strapped({ wear, cord, bind }, trunk, line, mat, { wide = 0.036, thick = 0.005, n = 60, edge, nails, every = 0.034, spine, closed = false, under = 0 } = {}) {
  const c = new THREE.CatmullRomCurve3(line.map(([th, y, off]) => trunk(th, y, off)), closed, "centripetal");
  // which way is out from him there: over his shoulder more and more up, and before that as his chest or his belly slopes, or one side of it would sink into that
  const away = ({ x, y, z }) => {
    const over = V(x, max(0, y - 1.44) * 1.7, z + 0.02).normalize(), k = ease(1.46, 1.38, y); if (!k) return over;
    const th = Math.atan2(x, z - trunk(PI / 2, y, 0).z), n = trunk(th + 0.02, y, 0).sub(trunk(th - 0.02, y, 0)).cross(trunk(th, y - 0.015, 0).sub(trunk(th, y + 0.015, 0))).normalize();
    return over.lerp(n.multiplyScalar(n.dot(over) < 0 ? -1 : 1), k).normalize();
  };
  const on = (u, v) => { const p = c.getPointAt(min(0.9999, v)), d = c.getTangentAt(min(0.9999, v)), out = away(p); return p.addScaledVector(d.cross(out).normalize(), (u - 0.5) * wide); }, by = (u, v) => tucked(on(under ? u : 0.5, v).y, spine, under);
  wear(on, by, mat, { nu: 3, nv: n, thick });
  if (edge) for (const u of [0, 1]) { const vs = Array.from({ length: n + 1 }, (_, i) => i / n); cord(vs.map((v) => on(u, v)), vs.map((v) => by(u, v)), thick * 0.62, edge, { n: n * 2, sides: 5 }); }
  if (nails) { const k = Math.floor(c.getLength() / every), at = Array.from({ length: k }, (_, i) => (i + 0.5) / k), balls = at.map((v) => { const g = new THREE.SphereGeometry(0.0056, 7, 5), p = on(0.5, v); return g.translate(...p.addScaledVector(away(c.getPointAt(v)), thick * 0.9).toArray()); }), each = balls[0].attributes.position.count; bind(mergeGeometries(balls), (i) => by(0.5, at[Math.floor(i / each)]), nails); }
  return [on, by];
}
/* a pouch for his belt, its flap buttoned down: its back against him at the origin, facing +z */
export function pouch(mat, trim, button, { wide = 0.075, high = 0.085, deep = 0.036 } = {}) {
  const g = new THREE.Group(), body = sheet((u, v) => { const a = u * 2 * PI, k = pow(sin(PI * mix(0.04, 0.96, v)), 0.22), c = cos(a), s = sin(a), r = pow(pow(abs(c), 3.4) + pow(abs(s), 3.4), -1 / 3.4); return V(c * r * wide / 2 * k * mix(0.9, 1.06, v), high * (0.5 - v), deep / 2 + s * r * deep / 2 * k); }, 30, 14, 0.0002);
  const flap = sheet((u, v) => { const x = (u - 0.5) * wide * 1.08, t = v * 1.35, low = (1 - 0.35 * pow(abs(u - 0.5) * 2, 2)); return V(x, high * 0.5 + 0.004 - high * 0.58 * max(0, t - 0.35) * low, t < 0.35 ? deep * t / 0.35 : deep + 0.005); }, 16, 14, 0.003);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 9, 7), button); knob.position.set(0, -high * 0.02, deep + 0.009);
  g.add(new THREE.Mesh(body, mat), new THREE.Mesh(flap, trim), knob);
  return g;
}
/* a knife in its sheath, hung by the top */
export function knife(sheath, grip, metal, long = 0.2) {
  const g = new THREE.Group(), blade = sheet((u, v) => { const a = u * 2 * PI, w = 0.0185 * (1 - 0.7 * pow(v, 3)); return V(cos(a) * w, -long * v, sin(a) * 0.009 * (1 - 0.6 * v * v)); }, 16, 14, 0.0002);
  g.add(new THREE.Mesh(blade, sheath), lathe([[0.0105, 0.012], [0.012, 0.05], [0.0125, 0.085], [0.0095, 0.105], [0.0002, 0.112]], grip, 12), lathe([[0.02, -0.006], [0.022, 0.004], [0.02, 0.012], [0.011, 0.014]], metal, 14), lathe([[0.0002, -long - 0.012], [0.0085, -long + 0.004], [0.0115, -long + 0.03]], metal, 12));
  return g;
}

/* a boot laced up the front: a cord from side to side between two heights, over a tongue */
export function laced({ cord, wear }, { leg, share }, from, to, top, mat, tongue, { n = 7, wide = 0.05, r = 0.0032 } = {}) {
  const down = (y) => (top - y) / (top - 0.05), lies = (u, v, off) => { const p = leg(u, v), heel = leg(0, v); return p.add(V(p.x - heel.x, 0, p.z - heel.z).normalize().multiplyScalar(off)); };
  wear((u, v) => lies(mix(0.5 + wide * 1.05, 0.5 - wide * 1.05, 1 - u), down(mix(to + 0.012, from - 0.012, v)), 0.0025), (u, v) => share(0.5, down(mix(to, from, v))), tongue, { nu: 6, nv: 30, thick: 0.001 });
  for (const d of [1, -1]) {
    const pts = [], shares = [];
    for (let i = 0; i <= n * 4; i++) { const k = i / 4, side = d * (1 - 2 * abs((k % 2) - 1)), v = down(mix(from, to, k / n)); pts.push(lies(0.5 + side * wide, v, 0.005 + 0.002 * (d > 0 ? 1 : 0) * (1 - abs(side)))); shares.push(share(0.5, v)); }
    cord(pts, shares, r, mat, { n: n * 12 });
  }
}

/* something he wears, by itself for his sheet: on(u, v) as wear() has it, with a rolled edge above and below, the middle of it at the origin. more: what goes on it */
export function loose(on, mat, edge, { nu = 48, nv = 16, thick = 0.005, r = 0.0045 } = {}, more = []) {
  const g = new THREE.Group(), mid = new THREE.Box3();
  g.add(new THREE.Mesh(sheet((u, v) => on(u, 1 - v), nu, nv, thick), mat));
  if (edge) for (const v of [0, 1]) g.add(tube(Array.from({ length: 40 }, (_, i) => on(i / 40, v)), r, edge, { closed: true, n: 80 }));
  if (more.length) g.add(...more);
  mid.setFromObject(g).getCenter(g.position).negate();
  return new THREE.Group().add(g);
}

/* ------------------------------------------------------------------- fur */

/* tufts of fur, each a flat curved blade, all over a surface, on(u, v), which goes with the
   bones by(u, v) says. lie(u, v): the way the fur lies there, only(u, v): whether there is any,
   lift: how much it stands up. Without a kit it is only the shape of it, for his sheet. few: three
   triangles of each tuft, which is all there is to see of one on the map; see lighten() in view/inked/light.js */
export function pelt(kit, mat, { on, by, rows, n, long = 0.05, wide = 0.012, seed = 2, lie, only = () => true, lift = 0.35 }) {
  const rnd = seeded(seed), pos = [], uv = [], idx = [], few = [], roots = [], e = 1e-2, N = 5;
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const u = min(1, max(0, (i + 0.5 + (r % 2 ? 0.5 : 0) + (rnd() - 0.5) * 0.7) / n)), v = min(1, max(0, (r + 0.5 + (rnd() - 0.5) * 0.7) / rows));
    if (!only(u, v)) continue;
    const p = on(u, v), nrm = on(u, v + e).sub(on(u, v - e)).cross(on(u + e, v).sub(on(u - e, v))).normalize(), L = long * (0.65 + rnd() * 0.75), W = wide * (0.7 + rnd() * 0.6);
    const d = lie(u, v).clone().add(V((rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.7)); d.addScaledVector(nrm, -d.dot(nrm)).normalize();
    const side = d.clone().cross(nrm).normalize(), b = pos.length / 3;
    for (let k = 0; k <= N; k++) {
      const t = k / N, c = p.clone().addScaledVector(d, L * t).addScaledVector(nrm, 0.004 + L * lift * (sin(t * 2.2) - 0.35 * t * t)), w = W * (k === N ? 0.02 : (0.55 + 0.9 * t) * pow(1 - t * t, 0.6));
      for (const q of [-1, 0, 1]) { const o = c.clone().addScaledVector(side, q * w).addScaledVector(nrm, q ? 0 : w * 0.45); pos.push(o.x, o.y, o.z); uv.push((q + 1) * 0.17 + (i * 7 + r) % 3, t); roots.push([u, v]); }
      if (k < N) for (const q of [0, 1]) { const a = b + k * 3 + q; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    }
    few.push(b, b + 9, b + 2, b + 2, b + 9, b + 11, b + 9, b + 16, b + 11);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (!kit) return g;
  const m = kit.bind(g, (i) => by(...roots[i]), mat);
  Object.assign(m.userData, { light: true, few });      // or it would lie in its own shadow
  return m;
}

/* ------------------------------------------------------------------ hair */

const lock = (rnd) => (path, o = {}) => ({ path: new THREE.CatmullRomCurve3(path).getSpacedPoints(18), over: false, brow: null, dip: 0, hold: 1, cheek: 0, hang: 1, lee: 0, ear: false, twist: (rnd() - 0.5) * 0.5, tint: rnd() * 3, wide: 0.003, ...o });
export const locksOf = (seed) => { const rnd = seeded(seed); return { rnd, any: (a, b) => a + rnd() * (b - a), lock: lock(rnd) }; };
/* a beard, in locks that run the way a beard grows: down before the ear, along the jaw and in toward the chin, and off the edge of it in tufts that come to a
   point. It covers the lower part of his face between two lines that go round that from the chin to the ear, in millimetres above the head bone.
     hang     how far below the jaw it reaches, by how far round the face, in metres
     fat      how thick it is on the jaw
     long     how long one lock of it is, and wide how wide
     n        how many there are
     tufts    how many it ends in on each side, and gather how much it draws in toward the chin
     front    how far round from the chin it begins, for chops. shell() then takes one side at a time
     flare    how much its ends stand away from the jaw
     late     whether a lock goes to the tuft it is over when it leaves the jaw, and not to the one it grew over: for a long beard, or its locks would run in and out again
     point    how far its ends lean in toward the middle of the chin, from 0, straight down, to 1, all to one place, and even how level each tuft is cut, 1 for a beard that is trimmed
     spare    whether nothing grows at a place, as where he has been cut
     tint     which part of its picture a lock is painted with, by how far round the face it starts and how far up, 0 at the lower edge
   mood: the calm one of his faces. on() is a place on the skin, by how far round the face it is, in radians, and how high */
export function beard({ at, face, mood = MOODS.calm, seed = 9, upper, lower, hang, fat = 0.0085, long = 0.042, wide = [0.0016, 0.0034], n = 330, tufts = 7, gather = 0.35, reach = 1.66, moustache = 1, strands = 22, bristle = [0.0022, 0.004], ends = [0, 0], wave = 0, tint = null, spare = null, front = 0, flare = 0, late = false, point = 0, even = 0 }) {
  const { any, lock, rnd } = locksOf(seed), locks = [], [U, L] = [through(upper), through(lower)], high = heightOn(mood, 115), low = heightOn(mood, -12);
  const skins = Object.fromEntries([1, -1].map((s) => [s, moulded(face, { z: -0.01, from: 0, to: s * 1.75, top: () => at.y + high / 1000, bottom: () => at.y + low / 1000, lift: () => 0, reach: 0.16, nu: 60, nv: 50, smooth: 1 })]));
  const on = (th, y, off) => { const p = skins[th < 0 ? -1 : 1](min(1, abs(th) / 1.75), min(1, max(0, (high - heightOn(mood, y)) / (high - low)))); return p.addScaledVector(V(p.x, 0, p.z + 0.01).normalize(), off); };
  const thin = (a) => ease(1.15, 1.5, a), pads = (a, s) => fat * ease(-0.05, 0.6, s) * mix(1, 0.4, thin(a));      // how thick it is, from its upper edge to its lower
  const wide0 = reach * 0.8, seat = Array.from({ length: tufts }, (_, i) => ((i + 0.5) / tufts) * wide0), deep = hang ? mix(0.8, 0.5, min(1, hang(0) / 0.08)) : 1;
  const drawn = (a, s) => gather * (1 - 0.5 * thin(a)) * ease(0.02, 0.25, a) * (1 - ease(0.5, 1, s));      // how much of its way it goes in toward the chin there
  const leaves = (a, s) => { let y = mix(U(a), L(a), s); for (let k = 0; k < 60 && s < 0.97; k++) { const by = drawn(a, s); a = max(front, a - (0.005 * by) / 0.07); y -= 5 * sqrt(1 - by * by); s = (U(a) - y) / (U(a) - L(a)); } return a; };
  if (hang) for (let i = 0; i < n; i++) {
    // where it starts: evenly over all of it, more of them low down the longer it is, and one in five right on the upper edge
    const side = i % 2 ? 1 : -1, a0 = mix(front, reach, (i * 0.618034) % 1), s0 = i % 5 === 0 ? any(0, 0.06) : pow(any(0, 1), deep) * 0.96, ph = any(0, 6), out = any(0.7, 1.08), kin = min(wide0 - 0.01, late ? leaves(a0, s0) : a0 * 0.85), tip = seat[min(tufts - 1, Math.floor((kin / wide0) * tufts))], off = abs(tip - kin) / (wide0 / tufts / 2);
    const jaw = ((U(a0) - L(a0)) * (1 - s0)) / 1000, falls = hang(a0) * (1 - 0.45 * (1 - even) * off) * any(mix(0.7, 0.92, even), 1.05), all = jaw < long * 0.8 || i % 3 === 0 ? jaw + falls : long * any(0.8, 1.15), K = min(10, max(4, Math.round(all / 0.007))), step = all / K;
    const most = falls / 0.055, lean = (a) => (point ? min(most, max(-most, tip * (1 - point) - a)) : tip - a);      // never further in than down, or those at the back would lie along the jaw
    let a = a0, y = mix(U(a0), L(a0), s0), p = on(side * a, y, 0.0006 + pads(a, s0) * 0.35), below = 0, from = null;
    const path = [p];
    for (let k = 1; k <= K; k++) {
      const s = (U(a) - y) / (U(a) - L(a));
      if (s < 0.97) {      // along the jaw, and more and more straight down it
        const by = drawn(a, s);
        a = max(front, a - (step * by) / 0.07); y = max(L(a), y - step * 1000 * sqrt(1 - by * by)); p = on(side * a, y, 0.0006 + pads(a, min(1, (U(a) - y) / (U(a) - L(a)))) * out);
      } else {             // and off it, in toward the end of its tuft
        from ??= p.clone(); below += step;
        const t = min(1, below / max(0.004, falls)), n = V(sin(a) * side, 0, cos(a)), r = 0.062;
        p = from.clone().add(V(0, -below, 0)).addScaledVector(n, 0.0035 * sin(min(1, below / 0.05) * PI) - 0.09 * below * t + flare * below * (1 - 0.4 * t)).addScaledVector(V(n.z * side, 0, -n.x * side), lean(a) * r * 0.8 * ease(0, 1.05, t) + wave * sin(below * 90 + ph * 0.3 + tip * 9) * t);
      }
      path.push(p);
    }
    if (!spare || !path.some(spare)) locks.push(lock(path, { wide: any(...wide) * mix(1, 0.7, thin(a0)), hair: "beard", ...(tint && { tint: tint(side * a0, 1 - s0) }) }));
  }
  // the moustache, out from under the nose and down past the corners of the mouth
  if (moustache) for (const s of [1, -1]) for (let i = 0; i < strands; i++) {
    const u = (i + any(0, 0.8)) / strands, x0 = mix(0.015, 0.27, u) * s, y0 = mix(40.5, 37.5, u) + any(-2.5, 1.5), up = ends[s > 0 ? 0 : 1], end = mix(28, 15, u) - (moustache - 1) * 9 + up;
    locks.push(lock([on(x0, y0, 0.0015), on(mix(x0, 0.3 * s, 0.4), y0 - 4, 0.005), on(mix(x0, 0.37 * s, 0.75), mix(y0, 25 + up, 0.55), 0.006), on(mix(x0, 0.44 * s, mix(0.8, 1, u)), end, 0.004)], { wide: any(...bristle), ...(tint && { tint: tint(0.35 * s, 1) }) }));
  }
  /* the dark under it, so that no skin shows between the locks. It goes on a little way below the jaw. from, to: which part of it, by how far round the
     face at every height, 0 at the lower edge and 1 at the upper */
  const shell = (mat, gap = 0.0022, { from = () => -reach - 0.02, to = () => reach + 0.02, nu = 72 } = {}) => {
    const m = new THREE.Mesh(sheet((u, v) => {
      const k = (v - 0.24) / 0.76, th = mix(from(max(0, k)), to(max(0, k)), u), a = abs(th);
      if (k >= 0) return on(th, mix(L(a) + 1, U(a) - 2, k), gap);
      const t = -k * 3.17, n = V(sin(th), 0, cos(th)); return on(th, L(a) + 1, gap + pads(a, 1) * 0.3 * min(1, t * 3)).add(V(0, -t * hang(a) * 0.5 * (1 - 0.25 * pow(sin(a * PI / (wide0 / tufts)), 2)), 0)).addScaledVector(n, -0.12 * t * hang(a));
    }, nu, 22, 0.0002), mat);
    Object.assign(m.userData, { light: true, grown: true }); return m;
  };
  return { locks, on, U, L, shell, rnd };
}

/* ------------------------------------------------------------------- axe */

/* a one-handed axe: along +y, his fist at the origin, its edge toward +z. The haft is round, so
   the whole of it turns in his hand; see whet() in fighter.js.
     haft    from, to, and how thick, metres
     head    where its middle is on the haft, and how far out its edge is
     top, foot   the two edges of the blade by how far out, 0 at the haft and 1 at the edge: how high above and below its middle
     bow     how much the edge bulges
     chips   [where along the edge, from its foot 0 to its top 1, how wide, how deep]
     poll    how far the back of it stands out */
export function axe(m, { haft: [lo, hi, thick], head, out, top, foot, bow = 0.03, chips = [], poll = 0.03, bend = 0, grip = [-0.09, 0.07], wrap = 0.003, turns = 9, cap = true }) {
  const whole = new THREE.Group(), g = new THREE.Group(), [T, F] = [through(top), through(foot)];
  g.name = "blade"; whole.add(g);
  const swell = through([[lo, 1.12], [lo + 0.05, 1.18], [lo + 0.12, 0.96], [0, 1.02], [hi, 1]]), at = (y) => bend * sin(((y - lo) / (hi - lo)) * PI);
  g.add(new THREE.Mesh(sheet((u, v) => { const th = u * 2 * PI, y = mix(lo, hi, v), r = thick * swell(y); return V(sin(th) * r * 0.86, y, cos(th) * r * 1.12 + at(y)); }, 14, 40, 0.0002), m.wood));
  for (const y of [lo, hi]) { const c = new THREE.Mesh(new THREE.SphereGeometry(thick * 1.05, 12, 8), y === lo && cap ? m.iron : m.wood); c.position.set(0, y, 0); c.scale.set(0.9, 0.5, 1.15); g.add(c); }
  // what his hand holds it by
  if (wrap) { const a = grip[0], b = grip[1]; g.add(new THREE.Mesh(sheet((u, v) => { const th = u * 2 * PI, y = mix(a, b, v), r = thick * swell(y) + wrap * (0.55 + 0.45 * abs(sin((v * turns + u) * PI))) * min(1, 40 * min(v, 1 - v)); return V(sin(th) * r * 0.9, y, cos(th) * r * 1.1 + at(y)); }, 18, turns * 8, 0.0002), m.grip)); }
  // the blade: thick at the haft and hollowed a little, then ground to an edge
  const edge = (b) => chips.reduce((d, [c, w, deep]) => d - deep * max(0, 1 - abs(b - c) / w), bow * (1 - pow(abs(b * 2 - 1), 2)));
  const blade = (side) => (a, b) => {
    const y = mix(F(a), T(a), b), k = pow(max(0, 1 - pow(abs(b * 2 - 1), 10)), 0.5), h = (a < 0.84 ? mix(0.017, 0.0058, pow(a / 0.84, 0.75)) : mix(0.0058, 0.0003, (a - 0.84) / 0.16));
    return V(side * h * k, head + y, a * out + edge(b) * ease(0.25, 1, a) + at(head));
  };
  for (const s of [1, -1]) g.add(new THREE.Mesh(sheet(s > 0 ? (u, v) => blade(s)(1 - u, v) : (u, v) => blade(s)(u, v), 40, 44, 0.0002), s > 0 ? m.blade : m.blade2 ?? m.blade));
  // the eye it is fixed through, and its blunt back
  const [e0, e1] = [F(0) - 0.004, T(0) + 0.004];
  g.add(new THREE.Mesh(sheet((u, v) => { const th = u * 2 * PI, c = cos(th), y = mix(e0, e1, v), r = 1 + 0.07 * (bump(v, 0.1) + bump(v - 1, 0.1)); return V(sin(th) * (thick * 0.9 + 0.006) * r, head + y * (c < 0 ? 1 + c * 0.25 : 1), (c > 0 ? thick * 1.15 + 0.007 : thick + poll * pow(-c, 0.35)) * c * r + at(head)); }, 28, 10, 0.0002), m.iron));
  return whole;
}
