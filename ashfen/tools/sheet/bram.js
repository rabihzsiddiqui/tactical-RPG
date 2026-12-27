/* Bram, for his reference sheet and nothing else yet: he is in no battle. He
   is made of the same parts as Kaelen, through the same paint and ink, so
   that the two are drawn by one hand: the same head, broader and older, and
   the same harness in grey steel, rounder and thicker, with shoulders, a
   breastplate and a throat of his own. */

import * as THREE from "three";
import { WARDROBE, cut } from "../../src/remake/fighter.js";
import { moulded, plate, sheet } from "../../src/remake/armour.js";
import { MOODS, carve, neck, through } from "../../src/remake/face.js";
import { fullPlate, COLLAR } from "../../src/remake/fullplate.js";
import { CAP, Hair, SKULL, cap } from "../../src/remake/hair.js";
import { canvas, crest, gilding, scroll, seeded, texture } from "../../src/remake/ornament.js";

const { PI, abs, cos, hypot, max, min, pow, sin } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, mid = (u) => abs(u * 2 - 1), bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const curve = (pts, n = 18) => new THREE.CatmullRomCurve3(pts).getSpacedPoints(n);

const STEEL = 0x686b70, SILVER = 0xa4a199, DARK = 0x3a3b43, INLAY = 0x2c2b33, OLIVE = 0x3f3b2f, PADDING = 0x453b43, TROUSERS = 0x2d272e, BLUE = 0x2f4f86;
export const GORGET = 0x65686c;      // near enough to the rest of his steel, but its own, so that the heads can keep it

/* ------------------------------------------------------------------ head */

/* broader than Kaelen's at the cheek and jaw, and blunter at the chin */
const shape = {
  wide: through([[-22, 31], [-16, 39], [-8, 49], [4, 60], [15, 67], [28, 72], [45, 75.5], [62, 77.5], [84, 78], [104, 77], [122, 74.5], [150, 62]]),
  jawline: through([[-26, 58], [-16, 38], [-4, 20], [10, 5], [28, -5], [50, -13], [74, -19.5], [92, -22]]),
  wall: through([[42, 1.3], [56, 1.6], [80, 1.65], [100, 1.25]]), wings: 16,
};
const heavy = (pts, fat, down = 0, level = 0) => pts.map(([x, y, w]) => [x, y - down - level * max(0, x - 25) / 40, w * fat]);
/* the lines of a man near fifty: under the eyes, at their corners, and between the brows */
const age = [[[25, 88.5, 0.1], [36, 86.2, 0.5], [50, 87.4, 0.5], [58, 90, 0.1]], [[67, 99, 0.1], [71, 101, 0.45], [75, 103.6, 0.1]], [[67.5, 95.5, 0.1], [72, 95, 0.45], [76, 93.6, 0.1]], [[5, 103, 0.1], [5.6, 108, 0.5], [7.4, 114, 0.1]]];
const moods = {
  calm: { ...MOODS.calm, ...shape, age, brow: heavy(MOODS.calm.brow, 1.35, 1, 4), low: [[27, 93, 0.2], [41, 92.4, 0.7], [53, 93.2, 0.9], [62, 95.4, 0.4]] },
  fierce: { ...MOODS.fierce, ...shape, age: age.slice(0, 3), brow: heavy(MOODS.fierce.brow, 1.15) },
};

/* one colour on the left of the picture and one on the right: a lock is the
   one or the other by where on it its strip of the picture is taken from */
const BLACK = 0.06, GREY = 0.56;
const twoTone = (a, b) => { const t = texture(canvas(64, 4, (x) => { x.fillStyle = a; x.fillRect(0, 0, 32, 4); x.fillStyle = b; x.fillRect(32, 0, 32, 4); }), { repeat: true }); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };

function locks(at, face) {
  const rnd = seeded(5), out = [], any = (a, b) => a + rnd() * (b - a), v = V(0, 0, 0);
  const add = (path, wide, grey = 0, twist = any(-0.25, 0.25)) => out.push({ path: curve(path), wide, twist, over: false, brow: null, dip: 0, hold: 1, cheek: 0, hang: 1, lee: 0, ear: false, tint: Math.floor(rnd() * 3) + (rnd() < grey ? GREY : BLACK) + rnd() * 0.07 });
  /* a place on the scalp: out is how far down the side, back how far from straight up toward the nape */
  const scalp = (a, b, fat = CAP) => V(sin(a), cos(a) * cos(b), -cos(a) * sin(b)).multiply(SKULL.r.clone().addScalar(fat)).add(SKULL.c);
  const outward = (p) => p.clone().sub(SKULL.c).divide(SKULL.r).divide(SKULL.r).normalize();
  /* a short lock: off the scalp the way it is combed, standing up at the root and laid over by its own spring */
  const short = (a, b, long, { stand, comb, lie = 0.25, wide, grey, top = 0.03 }) => {
    const p = [scalp(a, b, CAP - 0.003)], d = comb.clone().addScaledVector(outward(p[0]), stand).normalize(), n = 6;
    for (let i = 0; i < n; i++) {
      d.addScaledVector(outward(p.at(-1)), -lie * (0.4 + i / n)).normalize();
      const q = p.at(-1).clone().addScaledVector(d, long / n), k = v.copy(q).sub(SKULL.c).divide(SKULL.r.clone().addScalar(CAP + 0.002)).length(), far = v.copy(q).sub(SKULL.c).divide(SKULL.r.clone().addScalar(CAP + top)).length();
      if (k < 1) q.sub(SKULL.c).divideScalar(k).add(SKULL.c);
      if (far > 1) q.sub(SKULL.c).divideScalar(far).add(SKULL.c);
      p.push(q);
    }
    add(p, wide, grey);
  };
  // the top, in rows from the crown to the brow, each lying over the one behind it: combed up off the brow and back
  for (let r = 0; r < 15; r++) for (let i = 0, n = 25; i < n; i++) {
    const t = r / 14, a = mix(-0.92, 0.92, (i + any(0.1, 0.9)) / n), b = mix(0.85, -1.1 / max(0.75, cos(a * 0.8)), t) + any(-0.05, 0.05), front = ease(0.55, 1, t);
    short(a, max(b, -Math.acos(min(1, 0.44 / cos(a)))), any(0.045, 0.066) * mix(1, 0.92, front), { stand: mix(0.4, 1.05, front), comb: V(sin(a) * mix(0.35, 0.8, front) + any(-0.25, 0.25), mix(-sin(max(b, 0)) * 0.5, 0.35, front), mix(-1, -0.75, front)), lie: mix(0.2, 0.36, front), wide: any(0.0024, 0.0048), grey: mix(0.04, 0.5, front) * mix(1, 0.75, abs(a)), top: mix(0.022, 0.032, front) + any(-0.004, 0.004) });
  }
  // the sides and the back, cropped close, combed back and down
  for (const s of [1, -1]) for (let r = 0; r < 9; r++) for (let i = 0; i < 52; i++) {
    const t = (i + any(0.1, 0.9)) / 52, back = mix(-1.35, 1.95, t), a = s * mix(0.8, 1.52, r / 8) * mix(1, 0.94, ease(0.5, 1, t)) + any(-0.03, 0.03), p = scalp(a, back);
    if (p.y < (p.z > -0.05 ? 1.722 : mix(1.722, 1.63, ease(-0.045, -0.1, p.z))) || p.z > 0.066) continue;
    short(a, back, any(0.026, 0.038), { stand: 0.12, comb: V(0, mix(-0.55, -1, ease(0.4, 0.82, t)), mix(-1, -0.35, ease(0.4, 0.9, t))), lie: 0.1, wide: any(0.0018, 0.0034), grey: mix(0.55, 0.18, ease(0.35, 0.66, t)), top: 0.012 });
  }
  for (let i = 0; i < 200; i++) { const a = any(-1.0, 1.0), b = any(1.1, 2.3); if (scalp(a, b).y > 1.63) short(a, b, any(0.026, 0.04), { stand: 0.12, comb: V(any(-0.2, 0.2), -1, -0.2), lie: 0.1, wide: any(0.002, 0.004), grey: 0.12, top: 0.012 }); }

  /* the beard. on() is a place on the skin, by how far round the face it is and how high, in millimetres above the head bone */
  const skins = new Map(), on = (th, y, off) => {
    const s = Math.sign(th) || 1; if (!skins.has(s)) skins.set(s, moulded(face, { z: -0.01, from: 0, to: s * 1.75, top: () => at.y + 0.115, bottom: () => at.y - 0.012, lift: () => 0, reach: 0.16, nu: 60, nv: 50, smooth: 1 }));
    const p = skins.get(s)(min(1, abs(th) / 1.75), min(1, max(0, (115 - y) / 127))), n = V(p.x, 0, p.z + 0.01).normalize();
    return p.addScaledVector(n, off);
  };
  const upper = through([[0, 13], [0.16, 14.5], [0.3, 22], [0.44, 33], [0.62, 37], [0.9, 43], [1.15, 58], [1.35, 84], [1.5, 100], [1.75, 104]]);      // how high it grows
  const lower = through([[0, -13], [0.5, -11], [0.8, -7], [1.1, 0], [1.4, 12], [1.6, 28], [1.75, 48]]);
  for (let r = 0; r < 11; r++) for (let i = 0; i < 90; i++) {
    const th = mix(-1.66, 1.66, (i + any(0, 1)) / 90), a = abs(th), t = r / 10, y = mix(lower(a), upper(a), min(1, t + any(-0.06, 0.06))) , burn = ease(1.2, 1.45, a);
    const long = mix(mix(0.022, 0.022, t) * mix(1.05, 0.62, ease(0.35, 1.0, a)) * any(0.8, 1.15), 0.014, burn), root = on(th, y, 0.001), n = V(root.x, 0, root.z + 0.01).normalize(), side = V(n.z, 0, -n.x);
    const fall = V(0, -1, 0).addScaledVector(n, mix(0.62, 0.12, burn)).addScaledVector(side, any(-0.18, 0.18) - sin(th) * 0.12);
    const p = [root, 0.35, 0.7, 1].map((k) => (k.x === undefined ? root.clone().addScaledVector(fall, long * k).addScaledVector(n, -long * 0.3 * k * k * mix(1, 0.2, burn)) : root));
    if (y > -8) for (const [j, q] of p.entries()) if (j && (q.y - at.y) * 1000 > -11) { const f = on(th, (q.y - at.y) * 1000, mix(0.0095, 0.004, burn)); if (hypot(q.x, q.z + 0.01) < hypot(f.x, f.z + 0.01)) q.set(f.x, q.y, f.z); }
    add(p, any(0.0017, 0.0036) * mix(1, 0.8, burn), mix(0.1, 0.45, burn) + (a < 0.3 ? 0.18 : 0));
  }
  // the moustache, out from under the nose and down past the corners of the mouth into the rest
  for (const s of [1, -1]) for (let i = 0; i < 22; i++) {
    const u = (i + any(0, 0.8)) / 22, x0 = mix(0.015, 0.26, u) * s, y0 = mix(40.5, 38, u) + any(-2.5, 1.5);
    add([on(x0, y0, 0.0015), on(mix(x0, 0.3 * s, 0.4), y0 - 4, 0.005), on(mix(x0, 0.36 * s, 0.75), mix(y0, 25, 0.55), 0.005), on(mix(x0, 0.42 * s, mix(0.8, 1, u)), mix(28, 17, u), 0.003)], any(0.0022, 0.0038), 0.2);
  }
  return { locks: out, on, upper, lower };
}

/* ----------------------------------------------------------------- plates */

const engrave = (x, cx, cy, s, tall = 1, turn = 0) => {
  x.save(); x.translate(cx, cy); x.scale(1, tall); x.rotate(turn);
  crest(x, 0, 0, s);
  for (const d of [1, -1]) { const a = (t) => (d > 0 ? t : PI - t); scroll(x, d * s * 0.25, s * 0.5, a(-0.5), s * 0.8, -d, 1); }
  x.restore();
};

/* where he has been hit: how deep a plate is beaten in at u, v */
const dents = (list) => (u, v) => list.reduce((d, [a, b, r, deep]) => d - deep * bump(hypot((u - a) * 1.7, v - b), r), 0);

/* what he wears that Kaelen does not. m as in fullPlate */
function own(f, m, body) {
  // a breastplate with a belly to it, down to the belt, keeled down the middle
  f.bolt("spine_03", plate(moulded(body, {
    from: -1.36, to: 1.36, z: -0.01, smooth: 60,
    top: (u) => 1.446 + 0.02 * mid(u) - 0.16 * pow(max(0, mid(u) - 0.48) / 0.52, 1.5), bottom: (u) => 1.085 + 0.045 * pow(mid(u), 1.2),
    lift: (u, v) => 0.006 + ease(0, 0.16, v) * (0.014 + 0.036 * (1 - 0.75 * mid(u)) * sin(min(1, 0.06 + v * 0.8) * PI) + 0.012 * bump(mid(u), 0.05)),
  }), { mat: m.chest, trim: m.gold, bead: 0.0062, nu: 60, nv: 44 }));
  const knocks = dents([[0.42, 0.62, 0.07, 0.09], [0.62, 0.8, 0.05, 0.06]]);
  // the throat: a ring with a rolled lip, lower in front, standing on two broad lames
  const ring = (y0, y1, r, lean = 0.5) => (u, v) => { const th = (u - 0.5) * 2 * PI, [R, dz] = r(v, th); return V(sin(th) * R, mix(y0 - 0.03 * cos(th) * lean + 0.024 * lean * max(0, -cos(th)), y1, v), cos(th) * R * 0.98 + dz); };
  const throat = ring(1.566, 1.47, (v) => [0.087 + 0.012 * v + 0.009 * bump(v, 0.14), -0.03 + 0.014 * v], 1);
  f.bolt("neck_01", plate(throat, { mat: m.gorget, trim: m.lip, edge: "none", nu: 48, nv: 12, thick: 0.005 }));
  f.bolt("neck_01", new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => throat(i / 40, 0)), true), 90, 0.0058, 7, true), m.lip));
  for (const [k, y0, y1, a, b] of [[0, 1.52, 1.476, 0.0, 0.6], [1, 1.49, 1.444, 0.5, 1]]) f.bolt("spine_03", plate(ring(y0, y1, (v, th) => { const w = mix(a, b, v); return [0.092 + 0.062 * pow(w, 1.4) + 0.05 * w * sin(th) ** 2 - k * 0.004 + 0.02 * w * max(0, cos(th)) ** 2, -0.028 + 0.016 * w]; }), { mat: m.gorget, trim: m.lip, edge: "foot", nu: 48, nv: 10, bead: 0.005 }));
  for (const s of [1, -1]) {
    const S = s > 0 ? "l" : "r";
    /* the shoulders: a round cap over the joint and a lame under it. They ride the collarbone and not the arm, or they
       would tip over with it. An upright guard for his neck stands on each */
    const cap = (size, from, to) => (u, v) => {
      let grow = size;
      const th = (u * 2 * PI - PI / 2) * s, ph = mix(from, to, v), x = sin(ph) * sin(th) * 0.112, y = cos(ph) * 0.105, z = sin(ph) * cos(th) * 0.128, lean = 0.62;
      const hit = s > 0 && grow > 1 ? 1 + knocks(u, v) : 1; grow *= hit;
      return V(s * (0.186 + (x * s * cos(lean) + y * sin(lean)) * grow), 1.452 + (y * cos(lean) - x * s * sin(lean)) * grow, -0.052 + z * grow);
    };
    f.bolt(`clavicle_${S}`, plate(cap(1.0, 1.25, 1.95), { mat: m.plain, trim: m.gold, edge: "foot", nu: 44, nv: 8, bead: 0.0058 }));
    f.bolt(`clavicle_${S}`, plate(cap(1.07, 0.06, 1.5), { mat: s < 0 ? m.shoulder : m.plain, trim: m.gold, edge: "foot", nu: 44, nv: 18, bead: 0.0066 }));
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.017, 16, 10), m.gold); stud.scale.y = 0.5; stud.rotation.z = -s * 0.62;
    f.bolt(`clavicle_${S}`, stud, ...cap(1.08, 0, 0)(0, 0).toArray());
    const guard = (u, v) => { const th = (u - 0.5) * 2.3, c = 1 - cos(th); return V(s * (0.156 - 0.03 * v + 0.075 * c), 1.525 + 0.068 * (1 - v) * pow(max(0.02, cos(th * 0.95)), 0.35) - 0.07 * c, -0.05 - sin(th) * 0.115 * s); };
    f.bolt(`clavicle_${S}`, plate(guard, { mat: m.plain, trim: m.gold, nu: 28, nv: 8, bead: 0.0058 }));
  }
  // three lames round the back of his hips, each standing off the one above
  for (let k = 2; k >= 0; k--) f.bolt("pelvis", plate((u, v) => { const th = mix(1.55, 2 * PI - 1.55, u), w = 0.012 * k + 0.018 * v + 0.022 * bump(th - PI, 0.7); return V(sin(th) * (0.168 + w), mix(1.055 - k * 0.062, 0.975 - k * 0.064 - 0.012 * bump(mid(u), 0.3), v), cos(th) * (0.156 + w) - 0.012); }, { mat: m.plain, trim: m.gold, edge: "foot", nu: 40, nv: 6, bead: 0.0052 }));
  // the engraved plate that hangs before him from the belt, coming to a point
  f.bolt("pelvis", plate((u, v) => { const x = (u - 0.5) * 0.17; return V(x * (1 - 0.06 * v), mix(1.035, 0.665 - 0.045 * (1 - mid(u)), v), 0.2 - 0.062 * v - pow(mid(u), 2) * 0.034); }, { mat: m.tabard, trim: m.gold, nu: 20, nv: 24, bead: 0.0052, thick: 0.006 }));
  // a strap hangs over it from the buckle
  const strap = (u, v) => V((u - 0.5) * 0.036 + 0.018 + 0.01 * v, mix(1.06, 0.9 - 0.014 * (1 - mid(u)), v), 0.207 - 0.02 * v);
  f.bolt("pelvis", plate(strap, { mat: m.leather, trim: m.leather, edge: "none", nu: 6, nv: 10, thick: 0.005 }));
  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0052, 6, 4), m.gold);
  buckle.rotation.z = PI / 4; f.bolt("pelvis", buckle, 0.018, 1.05, 0.202);
}

/* ------------------------------------------------------------------- gear */

const lathe = (pts, mat, n = 28) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), mat);
const tube = (pts, r, mat, closed = false, n = 90) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, 7, closed), mat);

/* his lance: along +y, his fist at the origin */
function lance(m) {
  const g = new THREE.Group();
  g.add(lathe([[0.012, -0.72], [0.0165, -0.6], [0.0175, 0.62], [0.0165, 0.7]], m.wood), lathe([[0.0005, -0.86], [0.02, -0.76], [0.013, -0.725], [0.0195, -0.715], [0.0195, -0.69], [0.017, -0.685]], m.plain, 8));
  g.add(lathe([[0.0185, 0.6], [0.0215, 0.605], [0.0215, 0.62], [0.0185, 0.63], [0.0185, 0.79], [0.027, 0.8], [0.045, 0.812], [0.047, 0.82], [0.027, 0.838], [0.02, 0.86], [0.017, 0.88]], m.plain));
  const leaf = sheet((u, v) => { const w = 0.041 * pow(sin(pow(v, 0.62) * PI), 0.8) + 0.006 * (1 - v), th = u * 2 * PI; return V(cos(th) * w * (abs(cos(th)) + 0.02), 0.875 + 0.25 * v, sin(th) * 0.011 * (1 - v * 0.9) * (1 - abs(cos(th)) * 0.9)); }, 32, 24, 0.0002);
  const blade = new THREE.Mesh(leaf, m.bright);
  blade.name = "blade"; g.add(blade);
  return g;
}

/* his shield, face toward +z: flat across the top with a peak in the middle, running down to a point */
function shield(m) {
  const g = new THREE.Group(), hits = dents([[0.38, 0.6, 0.06, 0.02], [0.64, 0.34, 0.05, 0.016], [0.58, 0.72, 0.035, 0.012]]);
  const half = (v) => 0.215 * pow(max(0, 1 - pow(max(0, (v - 0.22) / 0.78), 1.9)), 0.72) * (1 + 0.02 * sin(v * 5));
  const f = (u, v) => { const s = u * 2 - 1, w = half(v) + 0.0004; return V(s * w, mix(0.4 + 0.035 * (1 - abs(s)) - 0.012 * abs(s), -0.44, v), 0.105 * (1 - s * s * (w / 0.215) ** 2) + 0.008 * bump(s, 0.3) + hits(u, v)); };
  g.add(new THREE.Mesh(sheet((u, v) => f(u, 1 - v), 60, 60, 0.012), m.shield));
  const N = 40, rim = [...Array.from({ length: N }, (_, i) => f(i / N, 0)), ...Array.from({ length: N }, (_, i) => f(1, i / N * 0.995)), ...Array.from({ length: N }, (_, i) => f(0, (1 - i / N) * 0.995))];
  g.add(tube(rim, 0.0105, m.gold, true, 260));
  return g;
}

/* his helmet, looking toward +z, with its neck lames and a blue feather. The
   front is open from the brow to the chin */
function helmet(m) {
  const g = new THREE.Group();
  const dome = (th, v) => { const y = mix(-0.085, 0.125, v), t = max(0, (y - 0.0) / 0.125), r = 0.108 * Math.sqrt(max(0, 1 - pow(t, 2.3))), front = max(0, cos(th)); return V(sin(th) * r * 0.93, y, cos(th) * r * 1.14 + 0.007 * pow(front, 8) * (1 - t * 0.5)); };
  const OPEN = 0.92;      // half the opening, in radians
  const shell = (u, v) => { const th = PI + (u - 0.5) * 2 * (PI - OPEN * (1 - ease(0.5, 0.62, v))); return dome(th, v); };
  g.add(new THREE.Mesh(sheet(shell, 60, 34, 0.006), m.plain));
  const line = (pts, r, mat, closed) => g.add(tube(pts, r, mat, closed));
  const ridge = Array.from({ length: 30 }, (_, i) => { const a = mix(-0.75, 2.5, i / 29), p = V(0, cos(a) * 0.129, -sin(a) * 0.126); return p; });
  line(ridge, 0.0075, m.gold);
  // the peak over his eyes, and the bevor that closes his jaw
  const peak = (u, v) => { const th = (u - 0.5) * 2.5, p = dome(th, 0.6 + 0.09 * (1 - v)); const out = 1 + 0.42 * v * pow(max(0, cos(th)), 1.2); return V(p.x * (1 + 0.06 * v), p.y + 0.004 - 0.018 * v, p.z * out + 0.004); };
  g.add(plate((u, v) => peak(u, v), { mat: m.plain, trim: m.gold, nu: 40, nv: 10, bead: 0.0042 }));
  const chin = (u, v) => { const th = (u - 0.5) * 2 * 1.75, y = mix(-0.028 - 0.03 * pow(max(0, cos(th * 0.9)), 1) + 0.05 * ease(1.0, 1.7, abs(th)), -0.104, v), r = mix(0.112, 0.1, v); return V(sin(th) * r * 0.95, y, cos(th) * r * 1.12 + 0.016 * pow(max(0, cos(th)), 5)); };
  g.add(plate(chin, { mat: m.plain, trim: m.gold, nu: 40, nv: 10, bead: 0.0042 }));
  for (const k of [1, 0]) g.add(plate((u, v) => { const th = (u - 0.5) * 2 * PI, r = 0.1 + k * 0.016 + 0.034 * v; return V(sin(th) * r, -0.092 - k * 0.03 - 0.042 * v - 0.012 * v * max(0, cos(th)), cos(th) * r * 1.06); }, { mat: m.plain, trim: m.gold, edge: "foot", nu: 48, nv: 6, bead: 0.0045 }));
  for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.015, 16, 10), m.gold); b.scale.set(0.5, 1, 1); b.position.set(s * 0.101, 0.018, 0.012); g.add(b); }
  const inside = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 20), new THREE.MeshBasicMaterial({ color: 0x0b0810, side: THREE.BackSide })); inside.scale.set(0.094, 0.115, 0.112); g.add(inside);
  // the feather: a quill that rises out of a socket on the crown and falls behind, with barbs down both sides of it
  const socket = lathe([[0.014, -0.012], [0.011, 0.0], [0.012, 0.03], [0.016, 0.034]], m.gold); socket.position.set(0, 0.124, -0.035); socket.rotation.x = -0.35; g.add(socket);
  const quill = new THREE.CatmullRomCurve3([V(0, 0.14, -0.042), V(0, 0.215, -0.07), V(0, 0.262, -0.14), V(0, 0.235, -0.225), V(0, 0.15, -0.275), V(0, 0.06, -0.285)]), rnd = seeded(3), bar = [];
  for (const s of [1, -1]) for (let i = 0; i < 64; i++) {
    const t = 0.05 + 0.95 * i / 63, p = quill.getPointAt(t), d = quill.getTangentAt(t), up = V(1, 0, 0).cross(d).normalize(), long = 0.075 * pow(sin(pow(t, 0.7) * PI * 0.86 + 0.18), 0.7) * (0.9 + rnd() * 0.2);
    bar.push([0, 0.35, 0.7, 1].map((k) => p.clone().addScaledVector(up, s * long * k * 0.86).addScaledVector(d, long * (0.35 * k + 0.45 * k * k)).add(V((rnd() - 0.5) * 0.012 * k + s * 0.012 * k * (1 - k), 0, 0))));
  }
  bar.forEach((pts, n) => { const c = new THREE.CatmullRomCurve3(pts); g.add(new THREE.Mesh(sheet((u, v) => { const p = c.getPoint(v), d = c.getTangent(v), a = V(1, 0, 0).cross(d).normalize(); return p.addScaledVector(a, (u - 0.5) * 0.0135 * pow(1 - pow(v, 3), 0.6)).add(V(0.004 * (1 - (u * 2 - 1) ** 2) + (n % 3) * 0.0012, 0, 0)); }, 4, 10, 0.0006), n % 4 ? m.feather : m.feather2)); });
  g.add(tube(quill.getPoints(30), 0.0028, m.quill));
  return g;
}

/* ---------------------------------------------------------------- dressing */

WARDROBE.bram = {
  ...WARDROBE.kaelen,
  skin: 0xc4966f, skinShade: 0x6b3f48, gloves: 0x241f24,
  dye: { cloth: PADDING, leather: PADDING, metal: STEEL },
  build: [1.15, 1.1, 1.15], head: 0.94,
  dress(f, { ink, body, legs, parts, bones }) {
    const part = (end) => Object.entries(parts).find(([n]) => n.endsWith(end))[1];
    for (const n of ["_Belt_1", "_Belt_2", "_Bracer", "_Boots"]) part(n).visible = false;
    cut(body, (v) => v.y < 1.45);
    const steel = (o = {}) => ink({ kind: "metal", lit: true, color: STEEL, gilt: INLAY, gloss: 1.1, ...o }), silver = steel({ color: SILVER });
    const m = {
      steel: steel(), gold: silver, edge: steel({ color: 0x85878b }), dark: steel({ color: DARK }), plain: steel(),
      belt: ink({ kind: "cloth", color: OLIVE }), leather: ink({ kind: "cloth", color: OLIVE }),
      breast: steel(), wing: steel(), collar: steel(), gorget: steel({ color: GORGET }), lip: steel({ color: 0x9f9b90 }),
      chest: steel({ gild: gilding((x, w, h) => engrave(x, w * 0.655, h * 0.4, w * 0.105, 1.45), 1024) }),
      shoulder: steel(),
      tabard: steel({ gild: gilding((x, w, h) => { x.save(); x.scale(1, 0.5); engrave(x, w / 2, h * 1.0, w * 0.2, 1); for (const d of [1, -1]) for (let i = 0; i < 3; i++) scroll(x, w / 2 + d * w * 0.04, h * (1.8 - i * 0.2), d > 0 ? -0.7 : PI + 0.7, w * 0.17, d, 1); x.restore(); }, 1024) }),
      elbow: steel(), knee: steel(), greave: steel(),
    };
    // the gloves end at the first joint, and his fingers are bare from there
    const bare = ink({ kind: "skin", color: 0xc4966f, shade: 0x6b3f48 });
    for (const o of Object.values(parts)) if (o.material.color.getHex() === 0x241f24) {
      const { skinIndex, skinWeight } = o.geometry.attributes, I = o.geometry.index, tips = [], rest = [], tip = (i) => { let k = 0; for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, k)) k = j; return /^((index|middle|ring|pinky)_0[234]|thumb_0[34])/.test(o.skeleton.bones[skinIndex.getComponent(i, k)].name); };
      for (let k = 0; k < I.count; k += 3) { const t = [0, 1, 2].map((n) => I.getX(k + n)); (t.every(tip) ? tips : rest).push(...t); }
      const twin = o.clone(); twin.geometry = o.geometry.clone().setIndex(tips); twin.material = bare; o.geometry = o.geometry.clone().setIndex(rest); o.parent.add(twin); twin.bind(o.skeleton, o.bindMatrix);
    }
    /* Kaelen's harness, less what Bram has his own of */
    const drop = new Set([m.breast, m.wing, m.collar, m.leather]), metal = (g) => { let k; g.traverse((o) => { k ??= o.material; }); return k; };
    for (const [bone, piece] of fullPlate(m, { body, legs }, bones)) {
      if (drop.has(metal(piece)) || bone === "spine_02" || /^(thumb|index|middle|ring|pinky)_/.test(bone) || (bone === "spine_03" && metal(piece) === m.dark)) continue;
      f.bolt(bone, piece, ...piece.position.toArray());
    }
    own(f, m, body);
    cut(body, (v) => v.z > -0.05 || v.y < 1.27);      // his shoulder blades would come through the back plate
    legs.material = ink({ kind: "cloth", color: TROUSERS, normalMap: legs.material.normalMap, normalScale: 1.25 });

    const at = bones.Head.getWorldPosition(V(0, 0, 0)), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const { head, face } = carve({ at, skin: "#c4966f", ink: "#1a0f0d", moods, make: (map, crease) => pale({ map, crease }) });
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: bones.neck_01.getWorldPosition(V(0, 0, 0)), at, make: (map) => pale({ map }), skin: "#c08f69" }));
    f.bolt("Head", head);
    const under = ink({ kind: "hair", loose: true, color: 0x211c22, shade: 0x352f48 }), hair = ink({ kind: "hair", loose: true, map: twoTone("#2b262b", "#7b7980"), shade: 0x352f48 });
    f.bolt("Head", cap(under));
    const { locks: grown, on, upper, lower } = locks(at, face);
    // the dark under his beard, so that no skin shows between the hairs
    const shell = new THREE.Mesh(sheet((u, v) => { const th = mix(-1.68, 1.68, u), a = abs(th); return on(th, mix(lower(a) + 1, upper(a) - 3, v), 0.0022); }, 90, 24, 0.0002), under);
    shell.userData.light = true;
    f.bolt("Head", shell);
    f.cloths.push(f.hair = new Hair({ bone: bones.Head, neck: bones.neck_01, collar: COLLAR, face, material: hair, locks: grown }));

    const gear = { plain: m.steel, gold: silver, bright: steel({ color: 0x9a9ca0 }), wood: ink({ kind: "cloth", color: 0x3a2c28 }), feather: ink({ kind: "cloth", color: BLUE }), feather2: ink({ kind: "cloth", color: 0x26406f }), quill: ink({ kind: "cloth", color: 0x8fa6cc }),
      shield: steel({ gild: gilding((x, w, h) => {
        const edge = (k) => { x.beginPath(); x.moveTo(w * k, h * (1 - k)); x.lineTo(w * (1 - k), h * (1 - k)); x.lineTo(w * (1 - k), h * k); x.lineTo(w * k, h * k); x.closePath(); x.lineWidth = 7; x.stroke(); };
        edge(0.16); for (let i = 0; i < 12; i++) for (const s of [0.08, 0.92]) scroll(x, w * s, h * (0.05 + i * 0.077), i % 2 ? 1.9 : 1.2, w * 0.062, i % 2 ? 1 : -1, 1);
      }, 1024) }) };
    f.arm(lance({ ...gear }), {});
    f.gear = { lance: lance(gear), shield: shield(gear), helmet: helmet(gear) };
    bones.Head.position.multiplyScalar(0.86);      // a short neck
  },
};

/* thicker in the limbs than the body he is made from: each bone's flesh and plates scaled about its joint, as in proportions.js */
const BULK = { upperarm: 1.08, lowerarm: 1.12, hand: 1.14, thigh: 1.12, calf: 1.17, foot: 1.1, ball: 1.1 }, HAND = /^(thumb|index|middle|ring|pinky)_/;
export function finish(f) {
  const seen = new Set(), scale = new THREE.Matrix4();
  f.rig.traverse((o) => { if (o.isSkinnedMesh) seen.add(o.skeleton); });
  for (const s of seen) if (s.bones.length === 2) for (const i of s.boneInverses) i.premultiply(scale.makeScale(1.22, 1, 1.22)); else s.bones.forEach((b, i) => { const w = BULK[HAND.test(b.name) ? "hand" : b.name.replace(/_[lr]$/, "")]; if (w) s.boneInverses[i].premultiply(scale.makeScale(w, 1, w)); });
}

/* ---------------------------------------------------------------- the sheet */

export const PAGE = [3200, 1800];
const TURNED = 0.5;
const arms = (thumb) => { const arm = { upper: [0.42, -1, -0.02], fore: [0.24, -1, 0.2], thumb }; return { twist: 0, l: arm, r: arm }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const gorget = new THREE.Color(GORGET).getHexString(), lip = new THREE.Color(0x9f9b90).getHexString();
const whole = { span: 2.12, at: [0, 0.965, 0], steps: 60, pose: PALMS_IN, weapon: false };
const head = { bone: "Head", at: [0, -0.06, 0], span: 0.665, weapon: false, only: ["Head", "neck_01", "spine_03"], keep: ({ bone, color }) => bone !== "spine_03" || color === gorget || color === lip };
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { pose: PALMS_BACK, weapon: false, ...o }];

export const SHOTS = [
  [20, 30, 640, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [665, 30, 620, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.02, 0.965, 0], from: -1 }],
  [1285, 30, 620, 1340, { ...whole, yaw: TURNED + PI, at: [0.04, 0.965, 0], shade: false }],
  [1900, 40, 430, 560, { ...head, yaw: TURNED + 0.6 }],
  [2330, 40, 430, 560, { ...head, yaw: TURNED }],
  [2760, 40, 430, 560, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [1930, 650, 600, 740, { gear: "shield", turn: [-0.22, -0.32, 0.05], at: [0, -0.01, 0.03], span: 0.94 }],
  [2560, 620, 620, 770, { gear: "helmet", turn: [0.1, -0.75, 0], at: [0.03, 0.075, 0], span: 0.66 }],
  [2190, 1440, 1000, 330, { gear: "lance", turn: [-0.35, 0, 1.52, "ZYX"], at: [-0.13, 0, 0], span: 0.67 }],

  swatch(0, { at: [-0.06, 1.3, 0], span: 0.26 }),                     // the breastplate, beaten in
  swatch(1, { at: [0.19, 1.52, 0], span: 0.26 }),                     // a shoulder and its edge
  swatch(2, { at: [-0.005, 0.85, 0], span: 0.24, yaw: TURNED + 0.35 }),                      // the tulip on the plate at his belt
  swatch(3, { gear: "helmet", turn: [0, -1.57, 0], at: [0.2, 0.2, 0], span: 0.15 }),      // the feather
  swatch(4, { at: [-0.1, 0.68, 0], span: 0.26, yaw: TURNED + PI }),       // the padding
  swatch(5, { bone: "Head", at: [0.045, 0.135, 0], span: 0.11, yaw: TURNED - 0.9 }),      // his hair
];
