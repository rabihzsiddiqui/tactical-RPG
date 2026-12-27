/* Ilya, a young mage of fire. He is in robes from his chin to the floor, so
   nearly all he has on comes from robes.js: the robe and its wide sleeves, the
   yoke over his shoulders and the cape that hangs from it. His hair, his hat
   and his book are made here. fighter.js has him in its WARDROBE. */

import * as THREE from "three";
import { cut, sheet } from "./armour.js";
import { Cloth } from "./cloth.js";
import { MOODS, carve, neck, through } from "./face.js";
import { Hair, SKULL, cap } from "./hair.js";
import { stitched, tailor } from "./nessa.js";
import { border, crest, gilding, scroll, seeded } from "./ornament.js";
import { Laid, armOf, bell, bump, drape, ease, fingers, mix, skirt, trunkOf, upright } from "./robes.js";

const { PI, abs, cos, hypot, max, min, pow, sin, sqrt } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const VIOLET = "#402b63", DEEP = "#1d1033", PURPLE = 0x24163c, EMBER = 0x7c3410, GOLD = 0xb58a38, THREAD = "#c9a04a", GLOVE = 0x1e1822, SHOE = 0x241a22, SKIN = "#d6ab8a";
/* for his sheet, which takes some of him apart: what goes with his head */
export const COLLARED = [PURPLE, GOLD].map((c) => new THREE.Color(c).getHexString());

/* ------------------------------------------------------------------ head */

/* younger than Kaelen's: a little narrower down the cheek, the chin smaller, the nose finer */
const shape = {
  wide: through([[-22, 19], [-16, 26], [-8, 35.5], [4, 47], [15, 55.5], [28, 63], [45, 69.5], [62, 73], [84, 75], [104, 74], [122, 71], [150, 59]]),
  jawline: through([[-26, 62], [-16, 44], [-4, 26.5], [10, 10.5], [28, 0.5], [50, -8.2], [74, -15.6], [92, -19.4]]),
  wings: 12.6, flank: 0.94, bridge: 0.7, hues: ["#1c2026", "#4b5662", "#93a0aa"],
};
const lid = through([[19, 95.6], [27, 98], [38, 99.4], [51, 98.9], [63, 97]]), under = through([[19, 95.2], [29, 92.8], [41, 91.9], [53, 93.1], [63, 96.7]]);
const moods = {
  calm: {
    ...MOODS.calm, ...shape, lid, under, iris: 10.8,
    lash: [[18, 95, 0.4], [27, 98.5, 1.6], [38, 100.1, 2.4], [51, 99.7, 2.4], [61, 98.2, 1.5], [68.5, 97.6, 0.2]],
    low: [[30, 92.3, 0.1], [42, 91.5, 0.4], [53, 92.7, 0.7], [62, 96, 0.4]],
    // finer brows than Kaelen's, and higher over the eye: he has seen it all before
    brow: [[12, 105, 0.2], [14, 105.8, 1.5], [20, 107.8, 2.5], [31, 111.4, 2.7], [44, 114.4, 2.3], [57, 115, 1.4], [68, 113.6, 0.2]],
  },
  lowered: {
    ...MOODS.lowered, ...shape, lid, under,
    brow: [[12, 103.2, 0.2], [14, 104, 1.5], [20, 106, 2.5], [31, 109.4, 2.7], [44, 112.4, 2.3], [57, 113.2, 1.4], [68, 112, 0.2]],
  },
  fierce: { ...MOODS.fierce, ...shape, wide: MOODS.fierce.wide ?? shape.wide, brow: MOODS.fierce.brow.map(([x, y, w]) => [x, y, w * 0.78]) },
};

/* chin-length and straight. Each lock leaves the parting the way it is combed,
   lies close over the skull as far as the ear and falls from there. The front
   ones go across the corner of his forehead first. Kaelen's grows the same way,
   but his is thrown about, and this is not */
const N = 18, PART = 0.2;
function locks() {
  const rnd = seeded(31), out = [], any = (p, q) => p + rnd() * (q - p), v = V(0, 0, 0);
  const deep = (p, fat) => v.copy(p).sub(SKULL.c).divide(SKULL.r.clone().addScalar(fat)).length();
  const add = (path, o) => out.push({ path: new THREE.CatmullRomCurve3(path).getSpacedPoints(N), over: false, brow: null, dip: 0, hold: 0.42, cheek: 0, hang: 1, lee: 0.45, ear: false, twist: any(-0.2, 0.2), tint: rnd() * 3, wide: 0.011, ...o });
  /* s: which side. from: how far from the parting it sets out. back: how far from straight up, toward the brow if less than zero */
  const lock = (s, from, back, { fat, end, curl = 0.01, sweep = 0, ...o }) => {
    const th = PART * (1 - ease(-0.4, 0.5, back)) + s * from, root = V(sin(th), cos(th) * cos(back), -cos(th) * sin(back)).multiply(SKULL.r.clone().addScalar(0.009)).add(SKULL.c);
    const path = [root], go = V(s * 1.0, -0.12, -0.25 * ease(-0.9, 0.2, back) + sweep).normalize();
    for (let i = 0; i < 90 && path.at(-1).y > end; i++) {
      const p = path.at(-1), low = ease(1.76, 1.69, p.y), q = p.clone();
      go.y -= mix(0.05, 0.2, low);
      go.x += (s * 0 - go.x) * low * 0.3; go.z += -go.z * low * 0.3;
      q.addScaledVector(go.normalize(), 0.006);
      const k = deep(q, fat); if (k < 1 ? q.y > SKULL.c.y - 0.035 : low < 1) q.sub(SKULL.c).multiplyScalar(k < 1 ? 1 / k : mix(1 / k, 1, low)).add(SKULL.c);
      // down past the cheek it keeps outside of it, and turns in a little at the end
      const wall = 0.0745 + fat * 0.9 - curl * ease(1.67, end, q.y);
      if (low > 0 && q.z > -0.07) q.x = mix(q.x, s * max(abs(q.x), wall), low);
      if (low > 0 && q.z <= -0.07) { const r = hypot(q.x, q.z + 0.03), most = 0.081 + fat - curl * ease(1.67, end, q.y); if (r > most) { q.x *= most / r; q.z = -0.03 + (q.z + 0.03) * most / r; } }
      if (q.z > 0.036) q.z = mix(q.z, 0.036, low * 0.25);      // clear of his eye, seen from the side
      path.push(q);
    }
    for (let pass = 0; pass < 8; pass++) for (let i = 1; i < path.length - 1; i++) path[i].multiplyScalar(2).add(path[i - 1]).add(path[i + 1]).multiplyScalar(0.25);
    add(path, o);
  };
  for (const s of [1, -1]) {
    // rows from the ear up to the parting, each over the last
    for (const [row, from, n] of [[0, 1.0, 20], [1, 0.72, 22], [2, 0.42, 22], [3, 0.12, 22]]) for (let i = 0; i < n; i++) {
      const t = (i + any(0, 0.7)) / n, back = mix([-0.35, -0.62, -0.85, -0.95][row], 1.75, t), front = ease(-0.3, -0.85, back);
      lock(s, from + any(-0.08, 0.08), back, { fat: 0.0115 + row * 0.0022 + any(0, 0.002), end: mix(1.592, 1.578, ease(0, 1, t)) + any(-0.022, 0.026) + front * 0.012, curl: any(-0.004, 0.012), wide: any(0.008, 0.0135), sweep: front * -0.12 });
    }
    // the front, from the hairline over the corner of his brow and down beside the eye
    for (let i = 0; i < 13; i++) {
      const u = i / 12;
      lock(s, mix(0.02, 0.62, u) + any(-0.02, 0.02), mix(-1.02, -0.86, u) + any(-0.03, 0.03), { fat: mix(0.018, 0.014, u) + any(0, 0.003), end: any(1.575, 1.64), curl: any(0.0, 0.012), wide: any(0.006, 0.0105), sweep: any(0.02, 0.1), hold: 0.36, lee: 0.3, cheek: s, hang: 3 });
    }
    // fine ones that break up the edge of it
    for (let i = 0; i < 22; i++) { const back = any(-0.9, 1.6); lock(s, any(0.2, 1.0), back, { fat: any(0.016, 0.02), end: any(1.56, 1.63), curl: any(-0.016, 0.006), wide: any(0.002, 0.0045), lee: 0.6 }); }
    // and what grows before the ear, on the skin itself
    for (let i = 0; i < 16; i++) { const z = mix(-0.012, 0.03, (i + any(0, 1)) / 16), x = s * 0.083, end = any(1.6, 1.64); add([V(x * 0.97, 1.755, z), V(x * 1.02, 1.715, z + 0.002), V(x, mix(1.715, end, 0.5), z), V(x * 0.95, end, z - 0.003)], { hold: 0.4, wide: any(0.005, 0.008), cheek: s, hang: 3, lee: 0.25 }); }
  }
  // the nape
  for (let i = 0; i < 26; i++) { const x = mix(-0.062, 0.062, (i + any(0, 0.8)) / 26), z = -0.03 - sqrt(max(0, 0.081 * 0.081 - x * x)); add([V(x, 1.72, z - 0.004), V(x * 1.02, 1.67, z + 0.004), V(x, 1.62, z + 0.012), V(x * 0.95, any(1.572, 1.59), z + 0.02)], { hold: 0.3, wide: any(0.01, 0.015), lee: 0.2 }); }
  return out;
}

/* his hat. at: the head bone. The band sits a finger above his brow, the brim
   dips at the sides and lifts before his face, and the crown goes up to a point
   that has given way and hangs over behind him, to his left */
const CROWN = [[0, 122, -9, 0.113, 0.13], [0, 165, -13, 0.108, 0.122], [0, 218, -20, 0.094, 0.104], [2, 276, -33, 0.075, 0.08], [6, 332, -54, 0.057, 0.059], [14, 382, -90, 0.043, 0.043], [28, 414, -142, 0.032, 0.031], [47, 414, -196, 0.022, 0.0215], [66, 386, -240, 0.0125, 0.012], [78, 354, -260, 0.005, 0.005]];
const TIPPED = -0.07;      // how far back it sits on his head, radians
function hat(m) {
  const g = new THREE.Group(), line = new THREE.CatmullRomCurve3(CROWN.map(([x, y, z]) => V(x / 1000, y / 1000, z / 1000))), rx = through(CROWN.map((r, i) => [i / (CROWN.length - 1), r[3]])), rz = through(CROWN.map((r, i) => [i / (CROWN.length - 1), r[4]]));
  const crown = (u, v) => {
    const th = (u - 0.5) * 2 * PI + PI, p = line.getPoint(v), d = line.getTangent(v), side = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), ahead = side.clone().cross(d).normalize(), c = cos(th), s = sin(th);
    // where it bends the cloth has folded: deep creases on the inside of the bend, a wrinkle or two below
    const fold = 1 - 0.13 * bump(v - 0.56 - 0.02 * sin(th * 2), 0.022) * (1 - 0.5 * c) - 0.1 * bump(v - 0.7 + 0.02 * sin(th + 1), 0.02) * (1 - 0.6 * c) - 0.07 * bump(v - 0.4 - 0.03 * s, 0.028) - 0.05 * bump(v - 0.27 + 0.02 * sin(th * 2 + 1), 0.02) + 0.02 * sin(th * 3 + v * 5) * ease(0.1, 0.3, v);
    return p.addScaledVector(side, s * rx(v) * fold).addScaledVector(ahead, c * rz(v) * fold);
  };
  g.add(new THREE.Mesh(sheet(crown, 48, 70, 0.0004), m.felt));
  const brim = (u, v) => {
    const th = (u - 0.5) * 2 * PI + PI, c = cos(th), s = sin(th), out = pow(v, 0.95), wide = mix(0.111, 0.25 + 0.008 * sin(th * 3 + 1), out), deep = mix(0.128, 0.252 + 0.007 * sin(th * 2 + 0.5), out);
    const y = 0.127 + 0.006 * v - 0.046 * s * s * pow(v, 1.6) + 0.004 * max(0, c) * v + 0.012 * max(0, -c) * v * v + 0.006 * sin(th * 5 + 0.8) * v * v;
    return V(s * wide, y - 0.005 * bump(v, 0.12), -0.009 + c * deep);
  };
  g.add(new THREE.Mesh(sheet(brim, 72, 16, 0.0055), m.brim));
  const ring = (f, r, mat, n = 90) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => f(i / n)), true), n * 2, r, 7, true), mat));
  ring((u) => brim(u, 1).add(V(0, -0.0028, 0)), 0.0052, m.gold);
  // the band, broader in front, with a tulip on it
  const band = (u, v) => { const p = crown(u, mix(0.012, 0.115, v)), th = (u - 0.5) * 2 * PI + PI; return V(p.x + sin(th) * 0.0035, p.y, p.z + cos(th) * 0.0035); };
  g.add(new THREE.Mesh(sheet((u, v) => band(u, v), 60, 6, 0.0025), m.band));
  for (const v of [0, 1]) ring((u) => band(u, v), 0.003, m.gold, 60);
  g.rotation.x = TIPPED;
  return g;
}

/* his book, spine along y. It lies flat, its face toward +x. The one cover
   stays where it is, on his hand, and the other goes over with half of the
   leaves: turn(k), from 0, shut, to 1, open. What moves is not to be joined to the rest */
const [WIDE, TALL, THICK] = [0.165, 0.235, 0.046];
export function book(m) {
  const g = new THREE.Group(), blade = new THREE.Group(), box = (w, h, d, mat, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), mat); o.position.set(x, y, z); return o; };
  blade.name = "blade"; g.add(blade);
  const half = (s) => {      // one cover with its leaves, hinged at z 0 and going toward s z
    const o = new THREE.Group(), T = THICK / 2;
    o.add(box(WIDE, TALL, 0.0055, m.cover, -s * 0 - T, 0, -WIDE / 2 - 0.004));
    const leaves = sheet((u, v) => { const z = -mix(0.004, WIDE - 0.01, u); return V(mix(-T + 0.004, -0.0006, 1) * 1 - 0.006 * pow(1 - u, 3) + 0.0035 * sin(u * PI), mix(-1, 1, v) * (TALL / 2 - 0.007), z); }, 14, 2, 0.0002);
    o.add(new THREE.Mesh(leaves, m.page), box(WIDE - 0.016, TALL - 0.016, T - 0.005, m.edges, -T / 2 - 0.0005, 0, -WIDE / 2 + 0.002));
    // gold corners, folded over the edges of the cover
    for (const y of [1, -1]) {
      const c = new THREE.Shape([[0, 0], [0.038, 0], [0, 0.038]].map(([p, q]) => new THREE.Vector2(p, q))), e = new THREE.Mesh(new THREE.ExtrudeGeometry(c, { depth: 0.0085, bevelEnabled: false }), m.gold);
      e.geometry.setIndex(Array.from({ length: e.geometry.attributes.position.count }, (_, k) => k));
      e.rotation.y = -PI / 2; e.scale.y = -y; e.position.set(-T + 0.0043, y * (TALL / 2 + 0.0015), -WIDE - 0.0055); o.add(e);
    }
    return o;
  };
  const lower = half(1), upper = new THREE.Group(), mirror = half(1);
  mirror.scale.x = -1; upper.add(mirror); upper.name = "leaf";
  upper.userData.moves = true;
  mirror.traverse((o) => { if (o.isMesh && o.material === m.cover) o.material = m.face; });
  blade.add(lower, upper);
  const back = new THREE.Mesh(sheet((u, v) => { const t = (u - 0.5) * PI; return V(sin(t) * (THICK / 2 + 0.003), mix(-1, 1, v) * TALL / 2, cos(t) * 0.014); }, 12, 2, 0.004), m.cover);
  back.userData.moves = true; blade.add(back);
  const clasp = box(0.03, 0.026, THICK + 0.012, m.gold, 0, 0, -WIDE - 0.004); clasp.scale.z = 0.4; clasp.userData.moves = true; blade.add(clasp);
  g.userData.turn = (k) => {
    upper.rotation.y = -k * PI;                                    // over and round to the other side
    upper.position.x = lower.position.x = 0;
    back.scale.x = mix(1, 0.7, k); back.position.set(-k * THICK * 0.5, 0, 0); back.rotation.y = -k * PI / 2;
    clasp.visible = k < 0.02;
    for (const o of [lower, upper, back]) o.position.z = 0;
    blade.position.z = mix(WIDE / 2, 0.0, k);
  };
  g.userData.turn(0);
  return g;
}

/* -------------------------------------------------------------- dressing */

const BODY = {
  wide: through([[0.88, 0.2], [0.96, 0.18], [1.04, 0.152], [1.12, 0.14], [1.2, 0.147], [1.3, 0.163], [1.38, 0.168], [1.46, 0.156], [1.53, 0.1], [1.57, 0.074]]),
  front: through([[0.88, 0.16], [0.96, 0.14], [1.04, 0.122], [1.12, 0.116], [1.2, 0.12], [1.3, 0.128], [1.38, 0.124], [1.46, 0.104], [1.53, 0.078], [1.57, 0.066]]),
  back: through([[0.88, 0.16], [0.96, 0.146], [1.04, 0.122], [1.12, 0.11], [1.2, 0.118], [1.3, 0.13], [1.4, 0.134], [1.46, 0.128], [1.53, 0.092], [1.57, 0.074]]),
  z: through([[0.88, -0.036], [0.98, -0.03], [1.08, -0.01], [1.2, 0.002], [1.34, -0.006], [1.46, -0.03], [1.57, -0.038]]),
};
const trunk = trunkOf(BODY);
const YOKE = 0.74;      // how far down his arms it comes, see drape()

/* two gold lines with a vine between them, up the middle of a picture */
const strip = (t, { w, top = 0, foot, dark, gold, tulips = 0 }) => {
  const x = t.image.getContext("2d"), W = t.image.width, l = W / 2 - w / 2;
  x.fillStyle = dark; x.fillRect(l, top, w, foot - top);
  x.fillStyle = x.strokeStyle = gold;
  x.save(); x.translate(l, 0); x.rotate(PI / 2); border(x, top, -w + w * 0.16, foot - top, w * 0.68); x.restore();
  for (let i = 0; i < tulips; i++) crest(x, W / 2, top + (i + 0.5) * (foot - top) / tulips, w * 0.2);
  x.fillRect(l - 3, top, 6, foot - top); x.fillRect(l + w - 3, top, 6, foot - top);
  t.needsUpdate = true;
  return t;
};

export const ilya = {
  skin: 0xd6ab8a, skinShade: 0x6b3f48,
  dye: { cloth: 0x2a1c40, leather: SHOE, metal: 0x8a8a80 },
  build: [0.9, 1.08, 0.92], head: 0.79,
  thick: { hand: 0.92 },
  // the open book on his left hand, and the right at his side
  stance: { from: "Idle_Loop", turn: -0.5, arm: {} },
  brace: { arm: {} },
  chin: -0.04,
  dress(f, { ink, legs, parts, bones }) {
    for (const s of ["l", "r"]) bones[`upperarm_${s}`].position.multiplyScalar(0.94);
    f.rig.updateMatrixWorld(true);
    for (const [n, o] of Object.entries(parts)) o.visible = /_Arms(_[12])?$|_Boots$|_Legs$/.test(n);
    f.grip = fingers(bones, "l", [0.12, 0.16, 0.12]);

    const { at, wear, cord, hem } = tailor(f, bones), cloth = (o) => ink({ kind: "cloth", ...o });
    const m = {
      violet: cloth({ color: VIOLET }), deep: cloth({ color: DEEP }), purple: cloth({ color: PURPLE }), glove: cloth({ color: GLOVE }), shoe: cloth({ color: SHOE }), dark: cloth({ color: 0x17101e }),
      gold: ink({ kind: "metal", lit: true, color: GOLD }), thread: cloth({ color: THREAD }), sash: cloth({ color: 0x9a7228 }),
    };
    for (const [n, o] of Object.entries(parts)) if (/_Arms/.test(n)) { o.material = m.glove; cut(o, (p) => abs(p.x) > 0.6); } else if (/_Boots$/.test(n)) o.material = m.shoe;
    cut(legs, (p) => p.y < 0.72); legs.material = m.dark;

    /* head, hair and hat */
    const head = at("Head"), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const { head: skull, face } = carve({ at: head, skin: SKIN, ink: "#4a3015", moods, make: (map, crease) => pale({ map, crease }) });
    f.bolt("Head", skull);
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: head, make: (map) => pale({ map }), skin: "#d0a382" }));
    const blond = ink({ kind: "hair", loose: true, color: 0x9a7c4a, shade: 0x4a3a4a });
    f.bolt("Head", cap(blond));
    f.cloths.push(f.hair = new Hair({ bone: bones.Head, neck: bones.neck_01, collar: { y: 1.48, z: -0.02, h: 0.1 }, face, material: blond, locks: locks() }));
    const band = ink({ kind: "metal", lit: true, color: GOLD, gilt: 0x5a3b10, gild: gilding((x, w, h) => { x.save(); x.scale(1, 5.2); for (let i = 0; i < 9; i++) { crest(x, w * (i + 0.5) / 9, h * 0.103, w * 0.017); for (const d of [1, -1]) scroll(x, w * (i + 0.5 + d * 0.22) / 9, h * 0.1, d > 0 ? 0.4 : PI - 0.4, w * 0.02, -d, 0); } x.restore(); }, 1024) });
    const felt = { felt: m.violet, brim: m.violet, gold: m.gold, band };
    f.bolt("Head", f.hat = hat(felt), head.x, head.y, head.z);

    /* the collar: it stands to his jaw, open in front, higher behind */
    const collar = (u, v) => {
      const gap = mix(0.16, 0.5, v), th = gap + u * (2 * PI - gap * 2), c = cos(th), r = mix(0.079, 0.098, v) + 0.012 * v * max(0, -c);
      return V(sin(th) * r, mix(1.512, 1.592 - 0.012 * c, v), -0.03 - 0.006 * v + c * r * 1.0);
    }, neckline = (u, v) => [["neck_01", 0.3 + 0.5 * v], ["spine_03", 0.7 - 0.5 * v]];
    wear((u, v) => collar(u, 1 - v), (u, v) => neckline(u, 1 - v), m.purple, { nu: 48, nv: 8, thick: 0.004 });
    cord([...Array.from({ length: 6 }, (_, i) => collar(0, i / 6)), ...Array.from({ length: 31 }, (_, i) => collar(i / 30, 1)), ...Array.from({ length: 6 }, (_, i) => collar(1, 1 - (i + 1) / 6))], Array.from({ length: 43 }, (_, i) => neckline(0, i < 6 ? i / 6 : i > 36 ? 1 - (i - 36) / 6 : 1)), 0.0036, m.gold, { n: 110 });

    /* the robe: its body, its arms, its skirt */
    const round = (u) => (u - 0.5) * 2 * PI, chest = (u, v) => trunk(round(u), mix(1.565, 1.03, v)), spine = (u, v) => upright(mix(1.565, 1.03, v));
    const front = { dark: DEEP, gold: THREAD };
    wear(chest, spine, cloth({ map: strip(stitched({ field: VIOLET, dark: VIOLET, thread: VIOLET, w: 1024, h: 640, deep: 0, n: 1, climb: 0, seed: 2 }), { w: 92, foot: 640, ...front }) }), { nu: 64, nv: 34, thick: 0.002, round: true });
    const thickness = through([[-0.06, 0.056], [0, 0.062], [0.1, 0.058], [0.2, 0.054], [0.27, 0.056], [0.34, 0.05], [0.44, 0.039], [0.5, 0.037]]);
    const hung = drape({ joint: at("upperarm_l"), side: 0.272, front: 0.17, back: 0.168 });
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", J = at(`upperarm_${S}`), E = at(`lowerarm_${S}`), W = at(`hand_${S}`), arm = armOf({ s, J, E, W, r: thickness });
      wear(arm.on, arm.by, m.violet, { nu: 28, nv: 54, thick: 0.002, round: true });
      const cuff = (u, v) => { const th = s * u * 2 * PI, r = 0.041 + 0.002 * v; return V(W.x - s * mix(0.075, -0.004, v), W.y + cos(th) * r, W.z + sin(th) * r); }, on = () => [[`lowerarm_${S}`, 1]];
      wear(cuff, on, m.deep, { nu: 28, nv: 5, round: true });
      for (const v of [0, 1]) hem(cuff, on, v, 0.003, m.thread, { n: 24, round: true });
      f.cloths.push(bell({ bones, s, E, W, long: 0.285, drop: 0.17, wide: 0.142, material: cloth({ map: stitched({ field: VIOLET, dark: DEEP, thread: THREAD, w: 1024, h: 512, deep: 118, n: 7, climb: 0, seed: 6 + s }), lining: 0x1a0f2a }) }));
    }
    const robe = skirt({ bones, trunk, material: cloth({ map: strip(stitched({ field: VIOLET, dark: DEEP, thread: THREAD, w: 2048, h: 1100, deep: 210, n: 11, seed: 5 }), { w: 128, foot: 890, ...front }), lining: 0x1a0f2a }) });
    f.cloths.push(robe);

    /* the sash, wound twice, and its two ends down the front of the skirt */
    const wound = (k) => (u, v) => { const th = round(u) + PI, y = mix(1.115, 1.035, v) - 0.012 * k * sin(th + 0.6) + k * 0.004, p = trunk(th, y, 0.012 + 0.006 * k + 0.004 * sin(v * PI * 3 + 0.4 * sin(th * 3))); return p; };
    wear((u, v) => wound(0)(u, v), (u, v) => upright(wound(0)(u, v).y), m.sash, { nu: 64, nv: 14, thick: 0.002, round: true });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 18, 12), m.sash), k = trunk(0.42, 1.072, 0.026); knot.scale.set(1, 1.15, 0.62); knot.rotation.y = 0.42; f.bolt("pelvis", knot, k.x, k.y, k.z);
    const ends = cloth({ map: stitched({ field: "#9a7228", dark: "#7c5418", thread: "#e2c67c", w: 128, h: 512, deep: 90, n: 1, climb: 0, seed: 4 }), lining: 0x6a4a18 });
    for (const [u, w, foot] of [[0.553, 0.03, 0.5], [0.592, 0.026, 0.4]]) f.cloths.push(new Laid({ on: robe, u: [u, u + w], v: [0.0, foot], material: ends }));

    /* the yoke of his cape, open in front, and the cape */
    const open = (v) => mix(0.62, 0.86, v), over = (u, v) => { const g = open(v); return hung.at(g + u * (2 * PI - g * 2), v * YOKE, 0.004); }, its = (u, v) => { const g = open(v); return hung.by(g + u * (2 * PI - g * 2), v * YOKE); };
    wear(over, its, m.purple, { nu: 100, nv: 22, thick: 0.004 });
    const rim = [...Array.from({ length: 40 }, (_, i) => [0, i / 40]), ...Array.from({ length: 91 }, (_, i) => [i / 90, 1]), ...Array.from({ length: 40 }, (_, i) => [1, 1 - (i + 1) / 40])];
    cord(rim.map(([u, v]) => over(u, v)), rim.map(([u, v]) => its(u, v)), 0.0056, m.gold, { n: 220 });
    // a gold clasp on each side, and the chain between them
    const pins = [0, 1].map((u) => over(u, 0.3).add(V(u ? 0.012 : -0.012, 0, 0.004)));
    for (const p of pins) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.019, 18, 10), m.gold); b.scale.z = 0.45; b.rotation.y = p.x > 0 ? 0.4 : -0.4; f.bolt("spine_03", b, p.x, p.y, p.z); }
    for (const [low, r] of [[0.028, 0.0042], [0.05, 0.0032]]) { const mid = pins[0].clone().lerp(pins[1], 0.5).add(V(0, -low, 0.016)); f.bolt("spine_03", new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pins[0], pins[0].clone().lerp(mid, 0.5).add(V(0, -low * 0.28, 0.006)), mid, pins[1].clone().lerp(mid, 0.5).add(V(0, -low * 0.28, 0.006)), pins[1]]), 30, r, 6), m.gold)); }

    const cols = 15, rows = 19, from = 0.46, rest = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
      const w = c / (cols - 1) * 2 - 1, p = hung.hung(PI + w * 1.22, from), t = r / (rows - 1);
      return V(p.x * (1 + 0.75 * t), mix(p.y, 0.13, t), p.z - 0.12 * t);
    }));
    const cape = new Cloth({
      rest, bones: Array.from({ length: cols }, (_, c) => hung.by(PI + (c / (cols - 1) * 2 - 1) * 1.22, from).filter(([, k]) => k > 0.01).map(([n, k]) => [bones[n], k])),
      capsules: [["pelvis", "spine_03", 0.16], ["spine_03", "neck_01", 0.13]].map(([p, q, r]) => [bones[p], bones[q], r]),
      back: [["pelvis", 0.225], ["spine_01", 0.18], ["spine_02", 0.17], ["spine_03", 0.165], ["neck_01", 0.15]].map(([n, k]) => [bones[n], k]), quick: true, wind: 1.1, scale: 1.02,
      material: cloth({ map: stitched({ field: "#24163c", dark: "#150b26", thread: THREAD, w: 1024, h: 1400, deep: 130, sides: 56, n: 6, seed: 8 }), lining: EMBER }),
    });
    cape.clear = cape.flare = 0.1;
    f.cloths.push(f.cape = cape);

    /* the book */
    const leather = 0x4a1f16, flame = (x, cx, cy, s) => { x.beginPath(); x.moveTo(cx, cy - s * 1.35); x.bezierCurveTo(cx + s * 0.16, cy - s * 0.7, cx + s * 0.78, cy - s * 0.3, cx + s * 0.62, cy + s * 0.36); x.bezierCurveTo(cx + s * 0.52, cy + s * 0.82, cx - s * 0.52, cy + s * 0.82, cx - s * 0.62, cy + s * 0.36); x.bezierCurveTo(cx - s * 0.72, cy - s * 0.05, cx - s * 0.36, cy - s * 0.2, cx - s * 0.34, cy - s * 0.62); x.bezierCurveTo(cx - s * 0.12, cy - s * 0.5, cx - s * 0.02, cy - s * 0.9, cx, cy - s * 1.35); x.fill(); };
    const bound = (sign) => cloth({ color: leather, gilt: 0xc79a45, gild: gilding((x, w, h) => {
      x.lineWidth = 9; x.strokeRect(w * 0.09, h * 0.07, w * 0.82, h * 0.86); x.lineWidth = 4; x.strokeRect(w * 0.125, h * 0.095, w * 0.75, h * 0.81);
      if (sign) { x.save(); x.translate(w / 2, h * 0.53); x.scale(1, 0.72); flame(x, 0, 0, w * 0.2); x.globalCompositeOperation = "destination-out"; x.globalCompositeOperation = "source-over"; x.fillStyle = "#000"; flame(x, w * 0.01, h * 0.07, w * 0.085); x.restore(); }
    }) });
    const pages = cloth({ color: 0xa89a78 }), gear = { gold: m.gold, cover: bound(false), face: bound(true), page: pages, edges: cloth({ color: 0x9a8a64 }) };
    f.arm(book(gear), { hand: "l", lean: 0 });
    f.reach = [[0, 0, 0], [0, 0.1, 0]];
    f.gear = () => { const shut = book(gear), open = book(gear); open.userData.turn(1); return { hat: hat(felt), book: shut, open }; };      // by themselves, for his sheet
  },
};
