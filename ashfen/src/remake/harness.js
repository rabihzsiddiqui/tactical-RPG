/* Plate for the two largest of them, Bram and Garrick. Kaelen's, in fullplate.js,
   is cut to the body of the kit. On theirs, that are half as broad again, its
   pieces came out as bands and boards. These are cut to each one's own body
   as bodies.js has it, so they are not drawn over with him: a chest with a
   waist to it, hip plates that lie on the hips, and a thigh, a calf and a
   forearm that are thick where his own are.

   Everything is in the space he is in once he has that body, arms straight out,
   in metres before he is made taller. Only the left side is modelled. The right
   is its reflection. What sets the one harness off from the other is in the
   shape each of them hands in, see harness(). */

import * as THREE from "three";
import { plate } from "./armour.js";
import { through } from "./face.js";

const { PI, abs, atan2, cos, hypot, max, min, pow, sin } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, mid = (u) => abs(u * 2 - 1), bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PAD = 0.006;      // how thick what he has on under it is, over the cloth that bodies.js counts

/* his trunk as a smith would take the measure of it: how broad he is at each height, how deep before and behind, and round from the one to the other.
   shell(th, y, off) is a hoop at that height, breast(th, y, off) the same with a chest to it: see chest, below */
export function measured(A, chest) {
  const [wide, fore, rear] = [(y) => max(...[1.2, 1.4, 1.57, 1.75, 1.95].map((th) => A.on("trunk", th, y).x)), (y) => A.on("trunk", 0, y).z, (y) => A.on("trunk", PI, y).z].map((g) => through(Array.from({ length: 19 }, (_, i) => [0.8 + i * 0.04, g(0.8 + i * 0.04)])));
  const shell = (th, y, off, n = 2.3, ahead = 0) => {
    const s = sin(th), c = cos(th), z = (fore(y) + rear(y)) / 2, a = wide(y) + PAD + off, b = (fore(y) - rear(y)) / 2 + PAD + off + (c > 0 ? ahead : 0), e = c > 0 ? n : 2.3, r = pow(pow(abs(s) / a, e) + pow(abs(c) / b, e), -1 / e);
    return V(s * r, y, z + c * r);
  };
  const full = (y) => chest.out * bump(y - chest.at, 0.13) + chest.out * 0.45 * ease(chest.at, chest.low, y);
  const breast = (th, y, off) => { const a = abs(th); return shell(th, y, off, chest.n, full(y) * cos(min(PI / 2, a * 0.9)) + chest.keel * bump(a, 0.1)); };
  return { shell, breast };
}

/* a plate over the joint of the shoulder, for an arm that hangs: an arch from before him to behind him, carried along a line that leaves his neck, goes over
   the shoulder and turns down with the arm. path is that line, front and back how far it reaches before and behind z, wide how much of that along the way,
   deep how far down its sides come, and beak how far it stands up in the middle at the end */
export function arch({ path, front, back, deep, wide, beak = 0, z = -0.056 }) {
  const way = new THREE.CatmullRomCurve3(path.map(([x, y]) => V(x, y, 0)), false, "centripetal"), T = V(0, 0, 0), P = V(0, 0, 0), one = V(0, 0, 0);
  /* which way its sides go down from that line. They turn with it, but slower: they are as deep as its bend is wide, and would come out folded over themselves there */
  const turned = Array.from({ length: 41 }, (_, i) => { const sum = V(0, 0, 0); for (let j = -4; j <= 4; j++) sum.add(way.getTangentAt(min(1, max(0, i / 40 + j * 0.08)), one)); return sum.normalize(); });
  return (u, v) => {
    const t = min(1, max(0, v)), i = min(39, Math.floor(t * 40)), a = (0.5 - u) * 2 * (1.42 - 0.34 * ease(0.72, 1, t)), ahead = a > 0; way.getPointAt(t, P); T.lerpVectors(turned[i], turned[i + 1], t * 40 - i);
    const half = (ahead ? front : back) * wide(t), up = beak * pow(max(0, cos(a)), 7) * pow(t, 5), k = deep(t) * (ahead ? 1.08 : 1.22) * (1 - cos(a));
    return V(P.x + T.y * k + up * 0.75, P.y - T.x * k + up * 0.9, z + sin(a) * half);
  };
}

/* f: the figure, that has f.anatomy by now. m: { breast, belly, back, steel, dark, shoulder, elbow, knee, thigh, greave, hip } metals and { trim, edge } for the rims
   S: what is his own about it
     waist    how high the narrowest of him is
     chest    { top, low, point, at, out, keel, n }: from where to where the breastplate goes and how much lower in the middle, how far it stands off him at its fullest, how high its ridge is, and how round it is in front, 2 for a barrel and less for a prow
     belly    { top, point, flutes }: the plate over the foot of that
     fauld    { n, long, out, dip }: hoops about his hips, how far each comes down, and how far they stand out by the last
     tasset   { n, from, to, long, tip, out }: what hangs from them over each thigh: in how many lames, from where to where round him, how long, how much of that is its point, and how far off it stands
     shoulder { path, front, back, deep, beak }: the line the great plate there is carried along, from his neck outward, and how far it comes down before and behind
     foot     { wide, from, round, blunt, end }: from where on it narrows to the toe, and how
     lames, cop, knee, greave: see there */
export function harness(f, m, S) {
  const A = f.anatomy, { B } = A, [, hy] = B.hip, [sx] = B.shoulder, ky = B.knee, ex = B.elbow, wx = B.wrist;
  /* hands a piece to a bone, or to two that share it: [[bone, how much], ...], or that by how high on him it is */
  const put = (bone, o, share) => { o.userData.cut = true; if (share) o.userData.share = share.call ? (x, y) => share(y) : () => share; f.bolt(bone, o); };
  /* the same on both sides of him */
  const both = (bone, make, share) => { for (const s of ["l", "r"]) { const o = new THREE.Group(), own = (all) => all.map(([b, k]) => [/_$/.test(b) ? b + s : b, k]); o.add(make()); if (s === "r") o.scale.x = -1; put(`${bone}_${s}`, o, share && (share.call ? (y) => own(share(y)) : own(share))); } };

  const leg = (th, y, off) => { const p = A.on("leg", th, y, PAD + off); if (p.x < 0.005) p.x = 0.005; return p; }, arm = (th, x, off) => A.on("arm", th, x, PAD + off);

  /* ---- the trunk ---- */
  const { chest, belly, fauld, tasset, waist } = S, { shell, breast } = measured(A, chest);
  const hole = (a) => 0.12 * ease(0.74, 1.42, a);      // how far down the sides of it are cut away for his arms
  put("spine_03", plate((u, v) => {
    const th = mix(-1.5, 1.5, u), a = abs(th), y = mix((chest.top ?? 1.482) - hole(a), chest.low - chest.point * max(0, 1 - a / 0.9) + 0.034 * ease(0.5, 1.4, a), v);
    return breast(th, y, 0.012 + 0.007 * ease(0.93, 1, v) + 0.006 * ease(0.1, 0, v) * ease(0.5, 0.9, a));
  }, { mat: m.breast, trim: m.trim, nu: 56, nv: 30, bead: S.bead }));
  put("spine_03", plate((u, v) => {
    const th = mix(PI - 1.56, PI + 1.56, u), a = abs(th - PI), y = mix(1.488 - hole(a), chest.low + 0.012 - 0.03 * bump(a, 0.4), v);
    return shell(th, y, 0.012 + 0.008 * bump(a - 0.62, 0.32) * bump(y - 1.38, 0.09) - 0.005 * bump(a, 0.12) + 0.006 * ease(0.92, 1, v), 2.5);
  }, { mat: m.back, trim: m.edge, nu: 40, nv: 22, bead: S.bead * 0.8 }));
  // the plate below it, that goes up over the foot of it in a point
  put("spine_02", plate((u, v) => {
    const th = mix(-1.36, 1.36, u), a = abs(th), y = mix(mix(belly.top, chest.low + 0.03, pow(min(1, a / 1.12), belly.point)), waist - 0.004, v), over = ease(chest.low - 0.035, chest.low + 0.02, y);
    return breast(th, y, 0.011 + 0.011 * over + belly.flutes * abs(sin(th * 5.2)) * ease(0.2, 0.7, v) * (1 - ease(0.9, 1, v)));
  }, { mat: m.belly, trim: m.trim, nu: 60, nv: 20, bead: S.bead }));
  /* and lames behind, from well up under the backplate down to the hoops. Whatever is at one height goes with the same bones, or gaps would open between them when he bends */
  const tail = chest.low + 0.045, held = (y) => {
    const up = ease(tail - 0.03, tail + 0.05, y), mid = (1 - up) * ease(waist + 0.02, tail - 0.03, y), down = 0.5 * ease(waist + 0.05, waist - 0.01, y);
    return [["spine_03", up], ["spine_02", mid], ["pelvis", down], ["spine_01", 1 - up - mid - down]];
  };
  for (let k = 0; k < 3; k++) put(k < 2 ? "spine_02" : "spine_01", plate((u, v) => {
    const th = mix(PI - 1.78, PI + 1.78, u), last = k === 2, y = waist + (tail - waist) * (1 - (k + v * (last ? 1 : 1.32)) / 3) - (last ? 0 : 0.008 * bump(th - PI, 0.35) * v) + (k ? 0.018 : 0.055) * (1 - v);
    return shell(th, y, 0.002 + 0.011 * v + 0.002 * k);
  }, { mat: m.steel, trim: m.edge, edge: "foot", nu: 36, nv: k ? 4 : 6, bead: S.bead * 0.6 }), held);

  // hoops about his hips, each over the one below it
  const hoop = (k, v) => [waist + 0.006 - (k + v * 1.3) * fauld.long, 0.009 + fauld.out * (k + v * 1.3) / fauld.n + 0.015 * v];
  for (let k = fauld.n - 1; k >= 0; k--) put(k ? "pelvis" : "spine_01", plate((u, v) => {
    const th = (u - 0.5) * 2 * PI + PI, a = abs(atan2(sin(th), cos(th))), [y, off] = hoop(k, v);
    return shell(th, y + fauld.dip * v * bump(a, 0.5) - 0.006 * v * bump(a - PI, 0.5), off);
  }, { mat: k % 2 ? m.steel : m.hip, trim: m.trim, edge: "foot", nu: 64, nv: 5, bead: S.bead * 0.85 }), k ? null : [["pelvis", 0.6], ["spine_01", 0.4]]);

  /* what hangs from those over his thighs. It is hinged under the last hoop, and from there down it lies on the leg and goes with it. When it gave way
     little by little all the way down, it bent inward over a raised thigh, and that came out through it */
  const low = [hoop(fauld.n - 1, 0.55)[0], hoop(fauld.n - 1, 1)[1]];
  const goes = (y) => { const k = tasset.n === 1 ? 0.98 : 0.02 + 0.96 * ease(0, 0.34, (low[0] - y) / (tasset.long + tasset.tip)); return [["thigh_", k], ["pelvis", 1 - k]]; };
  for (let k = tasset.n - 1; k >= 0; k--) both("thigh", () => plate((u, v) => {
    const th = mix(tasset.from, tasset.to, u), a = (th - tasset.mid) / (tasset.to - tasset.from) * 2, up = tasset.rise * ease(0.35, 1.15, a), t = tasset.n === 1 ? v : (k + v * 1.22) / tasset.n;
    const y = low[0] - tasset.long * t * (1 - up) - tasset.tip * pow(max(0, 1 - abs(a)), tasset.round) * (tasset.n === 1 ? v * v : (0.3 + 0.7 * t) * v);
    const p = shell(th, y, low[1] + 0.008 + tasset.out * pow(t, 0.8) + 0.013 * v + (tasset.n === 1 ? 0.0035 * min(1, ((v * 2.999) % 1) * 4) * (v < 0.66 ? 1 : 0) : 0));
    // it begins on the hoops and ends on his thigh, or it would stand off that like a shelf when he bends the knee
    const c = leg(0, y, 0).add(leg(PI, y, 0)).multiplyScalar(0.5), a1 = atan2(p.x - c.x, p.z - c.z), q = leg(a1, y, 0.022 + tasset.out * 0.6 * t + 0.013 * v), far = hypot(p.x - c.x, p.z - c.z) < hypot(q.x - c.x, q.z - c.z);
    return p.lerp(q, far ? t : 0.8 * ease(0.1, 1, t));
  }, { mat: k === tasset.n - 1 ? m.hip : m.steel, trim: m.trim, edge: tasset.n === 1 ? "all" : "foot", nu: 40, nv: tasset.n === 1 ? 26 : 7, bead: S.bead }), goes);
  // and over his seat
  for (let k = 1; k >= 0; k--) put("pelvis", plate((u, v) => {
    const a = mix(-1, 1, u) * 1.02, y = low[0] + 0.004 - (k + v * 1.2) * 0.052 - 0.016 * v * bump(a, 0.55);
    return shell(PI + a, y, low[1] + 0.006 + 0.01 * k + 0.012 * v);
  }, { mat: m.steel, trim: m.trim, edge: "foot", nu: 34, nv: 5, bead: S.bead * 0.85 }));

  /* ---- his legs ---- */
  both("thigh", () => plate((u, v) => {
    const th = mix(-2.3, 2.75, u), y = mix(mix(hy - 0.075, hy - 0.01, ease(0.1, 1.5, th)) - 0.03 * ease(0, -1.6, th), ky + 0.05, v);
    return leg(th, y, 0.007 + S.thigh.keel * bump(th - 0.12, 0.13) + 0.006 * ease(0.93, 1, v));
  }, { mat: m.thigh, trim: m.edge, nu: 44, nv: 20, bead: S.bead * 0.75 }));
  const { knee } = S;
  // two lames above the knee and two below it, and the cop over both
  for (const [bone, y0, d] of [["thigh", ky + 0.036, 1], ["calf", ky - 0.034, -1]]) for (let k = 1; k >= 0; k--) both(bone, () => plate((u, v) => {
    const th = mix(-1.6, 2.0, u), y = y0 + d * (k * 0.021 + (d > 0 ? 1 - v : v) * 0.034) - (d < 0 ? 0.012 * bump(th, 0.42) * v : 0);
    return leg(th, y, 0.013 + 0.002 * (1 - k) + 0.004 * (d > 0 ? 1 - v : v) + 0.004 * bump(th, 0.16));
  }, { mat: m.steel, trim: m.trim, edge: d > 0 ? "none" : "foot", nu: 28, nv: 4, bead: S.bead * 0.7 }));
  const cap = (u, v) => {
    const th = mix(-1.5, 1.7, u), a = abs(th), t = v * 2 - 1, y = ky + 0.004 - t * mix(knee.tall, knee.tall * 0.62, ease(0.5, 1.5, a)) + knee.peak * bump(a, 0.4) * max(0, -t);
    return leg(th, y, 0.014 + knee.out * pow(max(0, 1 - t * t), 0.6) * cos(min(PI / 2, a * 0.72)) + knee.keel * bump(a, 0.13) * (1 - 0.7 * t * t));
  };
  both("calf", () => plate(cap, { mat: m.knee, trim: m.trim, nu: 44, nv: 18, bead: S.bead }), [["calf_", 0.62], ["thigh_", 0.38]]);
  // the wing on the outside of it, that keeps a blade from the hollow of his knee: a fan, open toward the back, from under a boss
  const fan = (at, size, barb) => (u, v) => { const a = (u - 0.5) * 2 * 2.35, r = size * v * (0.58 + 0.5 * pow(max(0, cos(a * 0.62)), 1.4) + 0.05 * abs(cos(a * 2.6)) + barb * pow(max(0, cos(a)), 14)); return at(cos(a) * r, sin(a) * r, 0.011 * (1 - v * v) + 0.0035 * abs(cos(a * 2.6)) * v + 0.008 * v * v * v); };
  const boss = (p, r) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 9), m.trim); o.geometry.scale(0.6, 1, 1).translate(p.x, p.y, p.z); return o; };
  const bends = [["calf_", 0.62], ["thigh_", 0.38]], side = (a, b, off) => leg(1.3 + a / 0.085, ky + 0.004 + b, 0.021 + off);
  both("calf", () => plate(fan(side, knee.wing, knee.barb), { mat: m.knee, trim: m.trim, edge: "foot", nu: 44, nv: 7, bead: S.bead * 0.8 }), bends);
  both("calf", () => boss(side(0, 0, 0.012), 0.017), bends);
  // down to the ankle, all the way round: full behind, and a ridge down the shin
  const shin = (u, v) => { const th = (u - 0.5) * 2 * PI, a = abs(th), y = mix(ky - 0.05 + 0.006 * bump(a, 0.5), B.ankle - 0.014 + 0.05 * bump(a, 0.8), v); return leg(th, y, 0.007 + S.greave * bump(a, 0.17) * (1 - 0.5 * v) + 0.009 * ease(0.88, 1, v)); };
  both("calf", () => plate(shin, { mat: m.greave, trim: m.edge, edge: "foot", nu: 48, nv: 24, bead: S.bead * 0.8 }));
  for (const th of [1.75, -1.6]) both("calf", () => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => leg(th, mix(ky - 0.055, B.ankle + 0.004, i / 13), 0.0085))), 26, 0.0026, 5), m.edge); return o; });

  /* his feet, on those of the kit, that are only made longer or broader for him: one surface from the heel to the toe, stepped into lames and closed at the end. a and b
     are how far along it a piece runs, so that the toes can bend */
  const { foot } = S, top = through([[-0.2, 0.09], [0, 0.092], [0.13, 0.12], [0.27, 0.112], [0.42, 0.084], [0.6, 0.06], [0.8, 0.047], [1, 0.036], [1.2, 0.03]]);
  const shoe = (a, b) => (u, v) => {
    const t = mix(a, b, v), th = (u - 0.5) * PI * 1.04, heel = Math.sqrt(max(0, 1 - pow(max(0, 1 - t / 0.15), 2))), tip = pow(max(0, 1 - pow(max(0, (t - foot.from) / (1 - foot.from)), foot.round)), foot.blunt), step = 0.006 * ((t * 9) % 1) * ease(0.25, 0.4, t) * tip;
    const wide = (foot.wide - 0.01 * ease(0.55, 0.1, t)) * mix(0.75, 1, heel) * heel * tip + step, high = top(t) * mix(0.8, 1, heel) * pow(tip, 0.7) + step;
    return V(0.091 - 0.009 * ease(0.5, 1, t) + sin(th) * wide, max(0.002, pow(max(0, cos(th)), 0.82) * high), mix(-0.144, foot.end, t));
  };
  for (const [bone, a, b, nv] of [["foot", 0, 0.6, 30], ["ball", 0.56, 1, 24]]) for (const s of ["l", "r"]) { const o = new THREE.Group(); o.add(plate(shoe(a, b), { mat: m.steel, trim: m.edge, edge: "none", nu: 22, nv })); if (s === "r") o.scale.x = -1; f.bolt(`${bone}_${s}`, o); }

  /* ---- his arms ---- */
  const { shoulder, lames, cop, cuff } = S;
  /* the great plate over the joint. It rides the collarbone, or it would tip over with the arm, and so it is made for one that hangs */
  const great = arch(shoulder);
  both("clavicle", () => plate(great, { mat: m.shoulder, trim: m.trim, nu: 40, nv: 30, bead: S.bead * 1.15, thick: 0.009 }));
  // lames under it, down the arm, tiled like a roof
  for (let k = lames.n - 1; k >= 0; k--) both("upperarm", () => plate((u, v) => {
    const th = mix(-2.2, 2.2, u), a = abs(th), x = sx + lames.at + (k + v * 1.35) * lames.long + 0.01 * v * bump(a, 0.5);
    return arm(th, x, 0.012 + lames.out * (1 - 0.35 * k / lames.n) * v + 0.004 * v * bump(a, 0.6));
  }, { mat: m.steel, trim: m.trim, edge: "foot", nu: 34, nv: 5, bead: S.bead * 0.85 }), [["upperarm_", k ? 1 : 0.8], ["clavicle_", k ? 0 : 0.2]]);
  both("upperarm", () => plate((u, v) => arm((u - 0.5) * 2 * PI, mix(sx + lames.at + lames.n * lames.long - 0.01, ex - 0.042, v), 0.007 + 0.005 * ease(0.85, 1, v)), { mat: m.dark, trim: m.edge, edge: "foot", nu: 30, nv: 8, bead: S.bead * 0.7 }));
  // a dark cap round the joint itself, that is seen under the great plate when he lifts an arm, and behind him where that is open
  both("upperarm", () => plate((u, v) => { const t = 1 - v, x = sx + 0.12 - t * 0.17, k = Math.sqrt(max(0.02, 1 - pow(max(0, (sx + 0.035 - x) / 0.088), 2))); const p = arm((u - 0.5) * 2 * PI, max(x, sx + 0.03), 0.004), c = arm(0, max(x, sx + 0.03), 0).add(arm(PI, max(x, sx + 0.03), 0)).multiplyScalar(0.5); p.lerp(c, 1 - k).x = x; return p; }, { mat: m.dark, trim: m.edge, edge: "none", nu: 28, nv: 12 }), [["upperarm_", 0.8], ["clavicle_", 0.2]]);
  // over the elbow, that points behind him
  both("lowerarm", () => plate((u, v) => {
    const th = mix(-0.75, 2.95, u), t = v * 2 - 1, x = ex + t * mix(0.05, 0.034, abs(mid(u))) , b = th - 1.42;
    return arm(th, x, 0.011 + cop.out * bump(b, 0.62) * pow(max(0, 1 - t * t), 0.7) + 0.008 * pow(max(0, 1 - t * t), 0.6) + cop.spike * bump(b, 0.2) * bump(t, 0.36));
  }, { mat: m.elbow, trim: m.trim, nu: 40, nv: 16, bead: S.bead * 0.9 }));
  const outer = (a, b, off) => arm(-0.12 - a / 0.07, ex + 0.004 + b, 0.018 + off);
  both("lowerarm", () => plate(fan(outer, cop.wing, cop.barb), { mat: m.elbow, trim: m.trim, edge: "foot", nu: 40, nv: 6, bead: S.bead * 0.75 }));
  both("lowerarm", () => { const p = outer(0, 0, 0.012), o = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 9), m.trim); o.geometry.scale(1, 0.6, 1).translate(p.x, p.y, p.z); return o; });
  // his forearm, thick below the elbow and lean at the wrist, and the bell of the gauntlet over the end of it
  both("lowerarm", () => plate((u, v) => { const th = (u - 0.5) * 2 * PI; return arm(th, mix(ex + 0.036, wx - 0.012, v), 0.007 + 0.005 * bump(th, 0.24) * (1 - v)); }, { mat: m.steel, trim: m.edge, edge: "none", nu: 32, nv: 16 }));
  both("lowerarm", () => plate((u, v) => { const th = (u - 0.5) * 2 * PI, a = abs(th), x = mix(wx - cuff.long - cuff.point * bump(a, 0.6), wx + 0.012, 1 - v); return arm(th, x, 0.009 + cuff.out * pow(v, 1.5)); }, { mat: m.elbow, trim: m.trim, edge: "foot", nu: 34, nv: 8, bead: S.bead * 0.85 }));
  /* what of all that lies over a skirt: see under in cloth.js. The hoops go all the way round, and behind him there are the plates over his seat */
  const roof = ({ x, y, z }) => {
    const c = shell(0, y, 0).add(shell(PI, y, 0)).multiplyScalar(0.5), th = atan2(x - c.x, z - c.z), down = (waist + 0.006 - y) / fauld.long, last = fauld.n + 0.3;
    if (down > last && (abs(th) < PI - 1 || y < low[0] - 0.118)) return null;
    return { at: shell(th, y, (down > last ? low[1] + 0.006 : 0.009 + fauld.out * down / fauld.n) - 0.012), n: V(sin(th), 0, cos(th)) };
  };
  return { A, put, both, shell, breast, leg, arm, low, great, roof };
}
