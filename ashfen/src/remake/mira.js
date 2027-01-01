/* Mira, a doctor who goes where the fighting is. She is dressed for the road and
   for her work: a scarf close about her face and wound over that a long ivory
   cloth, pinned with silver and a sprig of lavender, whose end falls down her
   back; a saffron coat, split so that she can ride and run, over a tunic, trousers
   and boots; linen wound round her forearms, and medicines within reach, in vials
   across her chest and a satchel at her hip. Her staff is made here too. What the
   coat is cut from is in robes.js. fighter.js has her in its WARDROBE. */

import * as THREE from "three";
import { cut, sheet } from "./armour.js";
import { bespoke, boots } from "./bespoke.js";
import { fallen, girt, hanging, rucked } from "./drapery.js";
import { MIDDLE, MOODS, WOMAN, carve, cast, neck, through } from "./face.js";
import { NAPE, breadth, eyes, jawline, profile, ridge, woman } from "./features.js";
import { stitched, tailor, wrap } from "./nessa.js";
import { coarse, trousers } from "./rough.js";
import { crest, gilding, scroll, seeded } from "./ornament.js";
import { Petals, Train, armOf, bell, bump, drape, ease, fingers, mix, skirt, trunkOf, upright } from "./robes.js";

const { PI, abs, cos, max, min, pow, sin } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const IVORY = "#a49a86", LINEN = 0xa79f8e, MADDER = "#5a2a31", WINE = 0x5a2a31, SAFFRON = "#79573a", UMBER = "#3a1c1e", THREAD = "#dcd3bd", SILVER = 0xb8bec4, LEATHER = 0x5d4227, HIDE = 0x3b291a, WOOD = 0x9a8262, BOOT = 0x40291c, SOLE = 0x1f1412, TROUSERS = 0x2a2c3a, SKIN = "#c0926f";
/* for her sheet, which takes some of her apart: what goes with her head */
export const VEILED = [LINEN, SILVER, WINE, 0xffffff].map((c) => new THREE.Color(c).getHexString());

/* ------------------------------------------------------------------ head */

/* older than the others by some years and gentle: a long soft oval of a face, full at the cheek and round in the
   chin, and wide dark eyes that turn down at their outer corners, the lids a little heavy, for she sleeps too little */
const { calm: kind, lowered: closed, fierce: alarmed, glad } = eyes({
  inner: [17.5, 96.6], outer: [66, 92.4], top: 15.2, low: 6.8, peak: 0.44, sag: 0.5, square: 0.66, ink: [0.5, 2.6, 3.2], wing: [8, -3], fold: 6.6, iris: 13.6, tall: 1.14, up: -1.4, veil: 5, under: 1.1,
  brow: [[13.5, 121.6, 0.3], [18, 123.2, 1.9], [31, 125.6, 2.6], [45, 124.6, 2.2], [58, 120.4, 1.3], [71, 113.4, 0.1]],
  beam: 0.7,
  /* someone is hurt: the brows go up in the middle and draw together, and the eyes are wide */
  fierce: { inner: [17.5, 97], outer: [66, 92.8], top: 17.4, low: 7, iris: 12.4, veil: 2.6, brow: [[11, 124, 0.2], [14, 124.8, 1.8], [22, 124.8, 2.6], [32, 124.6, 2.5], [44, 123.4, 2.1], [57, 119.6, 1.3], [70, 113.2, 0.2]] },
});
const shape = {
  ...WOMAN, hues: ["#130805", "#552c18", "#bd7a44"], blush: 0.24, size: [1.04, 0.84, 1.08, 0.98], back: NAPE,
  wide: breadth({ chin: 1.2, jaw: 1.1, cheek: 1.02, temple: 0.99 }, WOMAN.wide), fore: profile({ chin: 0, mouth: 0.6 }, WOMAN.fore), jawline: jawline({ ear: 1, chin: 1 }, WOMAN.jawline), cheek: [35, 78, 52, 23, 26, 30],
  nose: ridge({ tip: -2.4, hump: -0.6, root: 0.2 }, WOMAN.nose), drop: -1.6, wings: 9.8, flank: 0.88,
  mouth: 17, raise: 3.4, parting: through([[0, 31.4], [4, 31.9], [11, 31.4], [18, 32.4]]), lips: [[[0, 35.2, 97.6], [13, 32, 85.6], 3.2, 0.7], [[0, 27.6, 97], [11.5, 29.6, 85.8], 4.2, 0.7]],
  hand: woman({
    crown: [[-80, 92], [-72, 106], [-58, 118], [-36, 125], [0, 127.5], [36, 125], [58, 118], [72, 106], [80, 92]],
    fan: [6, 10, 0.8, 0.42], sweep: -0.1, lower: [4, 3.2], bristle: 0.7, lips: [4, 6.4, "#b5423c"], curl: 1, mark: 1.1, mole: [-54, 79.6, 1.6],
  }),
};
const moods = {
  calm: { ...MOODS.calm, ...shape, ...kind },
  lowered: { ...MOODS.lowered, ...shape, ...closed },
  glad: { ...MOODS.lowered, ...shape, ...glad, smile: 0.9 },
  fierce: {
    ...MOODS.fierce, ...shape, ...alarmed, ridge: [16, 111, 81], jaw: 6, cry: 2.6,
    lips: [[[0, 36.2, 97.4], [10, 32, 86.4], 3, 0.7], [[0, 18.6, 95], [9.5, 23.6, 85.6], 3.4, 0.7]], corner: 11,
    gape: [through([[0, 33.8], [4, 34], [8, 32], [11, 28.4]]), through([[0, 21], [4, 21.4], [8, 23.8], [11, 27.8]])],
  },
};

/* ------------------------------------------------------------- headdress */

/* a point so many millimetres off her head, in the direction d from the middle of it. Her hair
   is long and tied up high at the back under what she wears, though none of it is ever seen */
const KNOT = V(0, 0.46, -0.89);
const full = (d) => 4 + 3 * ease(0.2, 0.9, d.y) + 36 * pow(max(0, d.dot(KNOT)), 2.6) + 6 * ease(-0.05, -0.95, d.z) * ease(-0.75, 0.1, d.y);
const over = (at, d, off = 0) => { const p = cast(d.x, d.y, d.z, moods.calm), l = Math.hypot(...p.map((k, i) => k - MIDDLE[i])) + full(d) + off; return V(...["x", "y", "z"].map((k, i) => (MIDDLE[i] + d[k] * l) / 1000)).add(at); };
const toward = (th, e) => V(sin(th) * cos(e), sin(e), cos(th) * cos(e));

/* the long cloth, wound about her head from the brow to the knot of hair behind.
   Each turn goes up on one side and down on the other, so that they cross over her
   brow. [how high it lies in front, and behind, how far it tips to her left, how
   broad it is, how far out] */
const TURNS = [[1.02, -0.02, -0.17, 0.36, 2], [1.06, 0.2, 0.19, 0.38, 6], [1.27, 0.44, -0.12, 0.44, 5], [1.42, 0.76, 0.12, 0.56, 4]];
const turnOf = (at, [front, back, tip, broad, off]) => (u, v) => {
  const th = (u - 0.5) * 2 * PI + PI, c = cos(th), e = mix(back, front, (1 + c) / 2) + tip * sin(th) + (0.5 - v) * broad * mix(1.25, 1, (1 + c) / 2), roll = sin(PI * min(1, max(0, v)));
  // gathered as it goes round, in folds that run with it
  return over(at, toward(th, e), off + 10 * pow(max(0, roll), 0.6) + 0.4 * sin(v * 15 + 0.7 * sin(th * 2 + off)) * roll);
};

/* ------------------------------------------------------------------ gear */

const lathe = (pts, mat, n = 24) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), mat);
const tube = (pts, r, mat, { closed = false, n = 60, sides = 7 } = {}) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, sides, closed), mat);

/* her staff: pale wood as tall as she is, and at its head three tulip leaves of
   silver round a clear stone. y 0 is where she holds it */
export const FOOT = -1.06, STONE = 0.655;
function staff(m) {
  const g = new THREE.Group(), blade = new THREE.Group(), rnd = seeded(9);
  blade.name = "blade"; g.add(blade);
  const line = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => V((rnd() - 0.5) * 0.012 * (i > 0 && i < 8), mix(FOOT, 0.53, i / 8), (rnd() - 0.5) * 0.012 * (i > 0 && i < 8))));
  // knots in the wood, and a twist to it
  blade.add(new THREE.Mesh(sheet((u, v) => {
    const p = line.getPointAt(v), th = u * 2 * PI, r = mix(0.0128, 0.0172, v) + 0.0035 * bump(v - 0.31, 0.012) + 0.003 * bump(v - 0.8, 0.014) + 0.0013 * sin(th * 3 + v * 26);
    return p.add(V(sin(th) * r, 0, cos(th) * r));
  }, 16, 120, 0.0002), m.wood));
  blade.add(lathe([[0.001, FOOT - 0.004], [0.016, FOOT], [0.0175, FOOT + 0.05], [0.0145, FOOT + 0.056]], m.silver, 18));
  for (const y of [-0.085, 0.085]) blade.add(lathe([[0.0165, y - 0.006], [0.0205, y - 0.003], [0.0205, y + 0.003], [0.0165, y + 0.006]], m.silver, 20));
  blade.add(lathe([[0.017, 0.475], [0.0225, 0.482], [0.0225, 0.496], [0.0185, 0.502], [0.0185, 0.516], [0.029, 0.532], [0.0265, 0.55], [0.012, 0.562]], m.silver, 24));
  /* a leaf: out from the stem, round the stone, and in again to a tip that turns outward */
  const spine = new THREE.CatmullRomCurve3([[0.02, 0.528], [0.062, 0.566], [0.078, 0.62], [0.07, 0.68], [0.05, 0.734], [0.046, 0.772], [0.058, 0.802]].map(([r, y]) => V(0, y, r)));
  for (let k = 0; k < 3; k++) {
    const leaf = new THREE.Mesh(sheet((u, v) => {
      const p = spine.getPointAt(v), w = 0.031 * pow(sin(PI * min(0.999, pow(v, 0.72) * 0.94 + 0.05)), 0.85) + 0.0015, s = (u - 0.5) * 2, bend = s * w / max(0.03, p.z) * 0.92;
      return V(sin(bend) * p.z, p.y - 0.01 * s * s * (1 - v), cos(bend) * p.z - 0.004 * bump(s, 0.18));
    }, 14, 36, 0.0035), m.silver);
    leaf.rotation.y = k * 2 * PI / 3 + 0.5; blade.add(leaf);
    // a small one between each two, curled over
    const curl = tube([V(0, 0.532, 0.02), V(0, 0.552, 0.05), V(0, 0.584, 0.066), V(0, 0.606, 0.06), V(0, 0.604, 0.046), V(0, 0.592, 0.045)], 0.0046, m.silver, { n: 26, sides: 7 });
    curl.rotation.y = (k + 0.5) * 2 * PI / 3 + 0.5; blade.add(curl);
  }
  const stone = new THREE.Mesh(new THREE.LatheGeometry([[0.0001, -0.08], [0.04, -0.02], [0.04, 0.026], [0.0001, 0.094]].map(([r, y]) => new THREE.Vector2(r, y)), 6).toNonIndexed(), m.stone);
  stone.geometry.computeVertexNormals(); stone.geometry.setIndex(Array.from({ length: stone.geometry.attributes.position.count }, (_, i) => i));
  stone.position.y = STONE; blade.add(stone);
  return g;
}

/* her satchel, its flap toward +z and its middle at the origin: herbs stick out
   of one end and a rolled bandage of the other */
function satchel(m) {
  const g = new THREE.Group(), W = 0.118, H = 0.094, D = 0.04;
  const round = (th, n) => pow(pow(abs(sin(th)), n) + pow(abs(cos(th)), n), -1 / n);
  g.add(new THREE.Mesh(sheet((u, v) => {      // the bag, softer and wider at the bottom
    const th = u * 2 * PI, y = mix(-H, H * 0.8, v), k = pow(1 - pow(abs(min(0, (y + H * 0.55) / (H * 0.45))), 2.4), 0.42), r = round(th, 3.4) * max(0.02, k);
    return V(sin(th) * r * W * (1 - 0.1 * v), y - 0.006 * sin(u * PI * 4) * v, cos(th) * r * D * (1.15 - 0.25 * v));
  }, 44, 18, 0.003), m.leather));
  const flap = (u, v) => {      // over the top and down the front, its corners rounded
    const x = (u - 0.5) * 2, a = v * 1.0, back = ease(0.3, 0, a), t = max(0, (a - 0.34) / 0.66), y = a < 0.34 ? H * 0.8 + 0.016 * sin(a / 0.34 * PI) + 0.004 : H * 0.8 + 0.004 - t * H * 1.24 * (1 - 0.22 * pow(abs(x), 5)), z = a < 0.34 ? mix(-D * 0.85, D * 1.12, a / 0.34) : D * (1.12 + 0.16 * sin(t * 2.4)) + 0.004;
    return V(x * W * mix(0.96, 1.03, a) * (1 - 0.1 * pow(t, 6)), y - 0.004 * x * x * back, z - 0.012 * pow(abs(x), 6) * (a > 0.3 ? 1 : 0));
  };
  g.add(new THREE.Mesh(sheet(flap, 26, 26, 0.0045), m.tooled));
  const rim = Array.from({ length: 41 }, (_, i) => { const s = i / 40 * 3; return s < 1 ? flap(0, mix(0.34, 1, s)) : s < 2 ? flap(s - 1, 1) : flap(1, mix(1, 0.34, s - 2)); });
  g.add(tube(rim.map((p) => p.add(V(0, 0, 0.002))), 0.0034, m.hide, { n: 90 }));
  const tongue = new THREE.Mesh(sheet((u, v) => { const x = (u - 0.5) * 2, p = flap(0.5, 0.78); return V(x * 0.0125, mix(p.y, -H * 0.72, v), mix(p.z + 0.005, D * 1.3, v) + 0.002); }, 4, 8, 0.003), m.hide); g.add(tongue);
  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.0135, 0.003, 7, 4), m.silver); buckle.rotation.z = PI / 4; buckle.position.set(0, -H * 0.42, D * 1.36 + 0.004); g.add(buckle);
  const rnd = seeded(21);
  for (let i = 0; i < 8; i++) {      // sprigs, each a stem with leaves up both sides
    const x = 0.052 + rnd() * 0.04, lean = V((rnd() - 0.2) * 0.05, 0.075 + rnd() * 0.035, (rnd() - 0.5) * 0.05), from = V(x, H * 0.72, (rnd() - 0.5) * 0.03), mat = i % 3 ? m.herb : m.herb2;
    const s = new THREE.LineCurve3(from, from.clone().add(lean)); g.add(new THREE.Mesh(new THREE.TubeGeometry(s, 3, 0.0018, 5), mat));
    for (let k = 0; k < 9; k++) { const p = s.getPoint(0.2 + k / 9 * 0.8), a = k * 2.4 + rnd(), leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 5), mat); leaf.scale.set(0.0046, 0.014 * (1.25 - k / 12), 0.002); leaf.position.copy(p).add(V(cos(a) * 0.008, 0.007, sin(a) * 0.008)); leaf.rotation.set(sin(a) * 0.8, 0, -cos(a) * 0.8); g.add(leaf); }
  }
  for (const [x, y, r, t] of [[-0.078, H * 1.02, 0.025, 0.2], [-0.026, H * 0.98, 0.021, -0.15]]) {      // bandages, rolled up
    const roll = lathe([[0.0001, -0.03], [r * 0.4, -0.031], [r * 0.45, -0.028], [r * 0.7, -0.031], [r * 0.75, -0.028], [r, -0.03], [r, 0.03], [0.0001, 0.031]], m.linen, 20); roll.position.set(x, y, 0.0); roll.rotation.set(PI / 2 + t, 0, t); g.add(roll);
  }
  return g;
}

/* ------------------------------------------------------------- dressing */

/* a small bottle, stoppered, hanging from its neck at the origin */
function vial(m, filled, long = 0.062) {
  const g = new THREE.Group(), r = 0.0135;
  g.add(lathe([[0.0001, -long], [r * 0.8, -long], [r, -long + 0.004], [r, -0.022], [r * 0.52, -0.012], [r * 0.52, -0.002]], filled, 14), lathe([[r * 0.66, -0.004], [r * 0.66, 0.005], [0.0001, 0.006]], m.cork, 10));
  g.add(lathe([[r + 0.0005, -0.026], [r + 0.0026, -0.0245], [r + 0.0026, -0.0215], [r * 0.8, -0.019]], m.silver, 14));
  return g;
}

const BODY = {
  wide: through([[0.88, 0.192], [0.96, 0.172], [1.04, 0.13], [1.12, 0.108], [1.2, 0.117], [1.3, 0.136], [1.38, 0.142], [1.46, 0.134], [1.53, 0.09], [1.57, 0.066]]),
  front: through([[0.88, 0.16], [0.96, 0.142], [1.04, 0.12], [1.12, 0.114], [1.2, 0.125], [1.3, 0.138], [1.38, 0.13], [1.46, 0.105], [1.53, 0.076], [1.57, 0.064]]),
  back: through([[0.88, 0.158], [0.96, 0.144], [1.04, 0.118], [1.12, 0.106], [1.2, 0.114], [1.3, 0.127], [1.4, 0.132], [1.46, 0.126], [1.53, 0.09], [1.57, 0.072]]),
  z: through([[0.88, -0.036], [0.98, -0.03], [1.08, -0.01], [1.2, 0.002], [1.34, -0.006], [1.46, -0.03], [1.57, -0.038]]),
};
const trunk = trunkOf(BODY);

export const mira = {
  skin: 0xb58863, skinShade: 0x6b3f48,
  dye: { cloth: 0x79573a, leather: BOOT, metal: 0x8a8a80 },
  build: [0.86, 0.97, 0.9], head: 1.07,
  thick: { hand: 0.82, upperarm: 0.94, lowerarm: 0.94, calf: 0.9 },
  pole: true,      // see clears() in feet.js
  // the staff upright beside her
  stance: { from: "Idle_Loop", turn: -0.5, arm: {
    upperarm_l: [-0.3721, 0.567, -0.4587, 0.5742], lowerarm_l: [0.6478, -0.0092, -0.0078, 0.7617], hand_l: [0, -0.012, 0, 0.9999],
    upperarm_r: [-0.068, 0.5038, -0.769, -0.3876], lowerarm_r: [0.6054, 0.1006, 0.0775, 0.7857], hand_r: [0.0015, 0.1231, 0.1473, 0.9814],
  } },
  brace: { arm: {
    upperarm_l: [-0.2274, 0.3692, -0.4656, 0.7715], lowerarm_l: [0.7683, 0.0719, 0.0877, 0.6299], hand_l: [0, 0.1134, 0, 0.9936],
    upperarm_r: [-0.1833, 0.2616, -0.8882, -0.3303], lowerarm_r: [0.6184, 0.1031, 0.0823, 0.7748], hand_r: [-0.2771, 0.1151, 0.0753, 0.951],
  }, lean: 0.02, twist: -0.1 },
  carry: { Walk_Loop: {
    upperarm_r: [-0.2917, -0.4036, 0.5341, 0.6832], lowerarm_r: [0.6189, 0.1108, 0.0888, 0.7725], hand_r: [-0.0264, 0.1289, 0.1951, 0.9719],
  } },
  chin: -0.05,
  dress(f, { ink, legs, parts, bones }) {
    for (const s of ["l", "r"]) bones[`upperarm_${s}`].position.multiplyScalar(0.77);
    f.rig.updateMatrixWorld(true);
    f.grip = fingers(bones, "l", [0.3, 0.42, 0.3], [0, 0.15, 0.15]);      // the one that holds nothing

    const { at, wear, cord, hem } = tailor(f, bones), cloth = (o) => ink({ kind: "cloth", ...o });
    const m = {
      ivory: cloth({ color: IVORY }), linen: cloth({ color: LINEN }), wine: cloth({ color: WINE }), saffron: cloth({ color: SAFFRON }), umber: cloth({ color: UMBER }), thread: cloth({ color: THREAD }), boot: cloth({ matter: "leather", color: BOOT }),
      silver: ink({ kind: "metal", lit: true, color: SILVER }), hide: cloth({ matter: "leather", color: HIDE }), cork: cloth({ matter: "suede", color: 0x8a6a45 }),
    };
    const bare = ink({ kind: "skin", color: 0xb58863, shade: 0x6b3f48 }), wrist = abs(at("hand_l").x) - 0.02;
    for (const [n, o] of Object.entries(parts)) { o.visible = /_Arms_[12]$|_Legs$/.test(n); if (/_Arms/.test(n)) { if (/_Arms_1$/.test(n)) cut(o, (p) => abs(p.x) > wrist); o.material = bare; } }
    // two skirts hide them down to her boots. So they are made thinner, or her knee comes through when she bends it
    cut(legs, (p) => p.y < 0.6); trousers(legs, { at }, cloth({ color: TROUSERS, normalMap: legs.material.normalMap, normalScale: 1.1 }), { low: 2, high: 0, full: [0.72, 0.72, 0.7, 0.72] });

    /* her head, the scarf close about it, and the long cloth over that */
    const head = at("Head"), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const { head: skull } = carve({ at: head, skin: SKIN, ink: "#1c100c", moods, make: (map, crease) => pale({ map, crease }) });
    for (const ear of skull.children.filter((o) => o.userData.light)) ear.removeFromParent();
    f.bolt("Head", skull);
    const put = (g, mat) => { const o = f.bolt("Head", new THREE.Mesh(g, mat)); o.userData.light = true; return o; }, scarf = wrap(head, 3, moods.calm);
    put(sheet(scarf, 72, 26, 0.0002), m.wine);
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => scarf(i / 48, 0)), true), 120, 0.0024, 7, true), m.wine);
    // what is behind her ears, down to the nape
    put(sheet((u, v) => over(head, toward(PI + (u - 0.5) * 3.7, mix(0.9, -0.75, v)), 1), 40, 24, 0.0002), m.wine);
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: head, make: () => m.wine, skin: SKIN, nape: 0.016, girth: 1.2, soft: true }));
    f.bolt("Head", new THREE.Mesh(sheet((u, v) => over(head, toward((u - 0.5) * 2 * PI + PI, mix(1.5707, 0.75, 1 - v)), 6), 48, 14, 0.0002), m.linen));
    for (const t of TURNS) f.bolt("Head", new THREE.Mesh(sheet(((g) => (u, v) => g(u, 1 - v))(turnOf(head, t)), 96, 18, 0.0002), m.linen));
    // what holds it: a silver tulip with a blue stone over her left temple, lavender behind that, and a string of small leaves across her brow
    const herbs = { stem: cloth({ color: 0x4a5a38 }), bloom: ink({ kind: "hair", loose: true, color: 0x6f6296, shade: 0x37305c }) }, stone = ink({ kind: "metal", matter: "glass", lit: true, color: 0x4a93bd, emissive: 0x0a2438 });
    const PIN = [0.9, 0.7];
    {
      const pin = new THREE.Group(), p = over(head, toward(...PIN), 15), petal = (long, wide) => new THREE.Mesh(sheet((u, v) => { const s = u * 2 - 1, half = wide * pow(sin(PI * min(0.999, pow(v, 0.75) * 0.96 + 0.03)), 0.9) + 0.0004; return V(s * half, v * long, 0.003 + long * 0.16 * v * v); }, 6, 12, 0.002), m.silver);
      for (const [r, l] of [[0, 0.038], [0.66, 0.033], [-0.66, 0.033], [2.3, 0.02], [-2.3, 0.02]]) { const o = petal(l, 0.0095); o.rotation.z = r; pin.add(o); }
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.0092, 14, 10), stone); gem.position.z = 0.007; pin.add(gem);
      const rnd = seeded(5);
      for (const [r, long] of [[-0.95, 0.1], [-1.22, 0.125], [-1.5, 0.11]]) {      // it lies along the cloth and follows it round
        const sprig = new THREE.Group(), z = (t) => 0.003 - pow(long * t, 2) / 0.23; sprig.add(tube([0, 0.33, 0.66, 1].map((t) => V(0, long * t, z(t))), 0.0018, herbs.stem, { n: 14, sides: 5 }));
        for (let i = 0; i < 22; i++) { const t = 0.36 + i / 22 * 0.68, a = i * 2.4, b = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 5), herbs.bloom); b.scale.set(0.0046, 0.0066, 0.0046).multiplyScalar(1.2 - t * 0.35 + rnd() * 0.2); b.position.set(cos(a) * 0.006, long * t, z(t) + sin(a) * 0.005 + 0.002); sprig.add(b); }
        sprig.rotation.z = r; pin.add(sprig);
      }
      pin.rotation.set(-0.42, PIN[0], 0.35, "YXZ"); f.bolt("Head", pin, p.x, p.y, p.z);
      const line = (t) => { const th = mix(PIN[0], -1.25, t); return over(head, toward(th, mix(PIN[1], 0.56, t) + 0.3 * sin(PI * t) - 0.035 * abs(sin(PI * t * 4))), 13.5); }, pts = Array.from({ length: 61 }, (_, i) => line(i / 60));
      f.bolt("Head", tube(pts, 0.0019, m.silver, { n: 120, sides: 6 }));
      for (let i = 1; i < 8; i++) { const t = i / 8, q = line(t), o = petal(i % 2 ? 0.0165 : 0.0125, 0.0052); o.rotation.set(-0.16, mix(PIN[0], -1.25, t), PI, "YXZ"); f.bolt("Head", o, q.x, q.y + 0.001, q.z); }
    }
    const tail = (o) => {
      const { from, to, cols, foot, spread, w, ...rest } = o, rows = 17, pins = Array.from({ length: cols }, (_, c) => over(head, toward(mix(from, to, c / (cols - 1)), 0.2), 9));
      return new Train({ size: () => f.head / mira.head, bones: Array(cols).fill(bones.Head), quick: true, scale: 1,
        rest: Array.from({ length: rows }, (_, r) => pins.map((p, c) => { const t = r / (rows - 1), k = c / (cols - 1) * 2 - 1; return V(p.x + spread(t, k), mix(p.y, foot + w * k, t), p.z - 0.07 * ease(0, 0.3, t) - 0.06 * t); })), ...rest });
    };
    const fall = cloth({ map: stitched({ field: IVORY, dark: MADDER, thread: THREAD, w: 512, h: 1200, deep: 150, sides: 26, n: 4, climb: 0, seed: 8, folds: (x, w, h) => hanging(x, w, h, { n: 4, wide: 0.13, seed: 6, deep: 0.8 }) }), lining: 0x6f6758 });
    const spine = (gaps) => ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head"].map((n, i) => [bones[n], gaps[i]]);
    const long = tail({ from: PI - 0.5, to: PI + 0.5, cols: 9, foot: 0.74, w: 0.07, spread: (t, k) => -k * (0.06 * t - 0.02 * bump(t - 0.12, 0.1)), skull: [[bones.neck_01, bones.Head, 0.1, 1.15]], back: spine([0.24, 0.215, 0.205, 0.205, 0.14, 0.118]), wind: 0.9, material: fall });
    long.held = long.flare = 0.12;
    f.cloths.push(f.cape = long);

    /* the scarf's lower edge lies over her shoulders */
    const round = (u) => (u - 0.5) * 2 * PI, hung = drape({ joint: at("upperarm_l"), side: 0.226, front: 0.168, back: 0.162, deep: 0.2, folds: 1.1 }), low = (th) => 0.53 + 0.32 * pow(max(0, cos(th - 0.5)), 3) + 0.03 * sin(th * 2 + 1), shawl = (u, v) => hung.at(round(u), 0.02 + v * (low(round(u)) - 0.02), 0.006), holds = (u, v) => hung.by(round(u), 0.02 + v * (low(round(u)) - 0.02));
    const tent = { on: (u, v) => hung.at(round(u), v * 0.9, 0.006), by: (u, v) => hung.by(round(u), v * 0.9) };
    wear(shawl, holds, cloth({ map: stitched({ field: MADDER, dark: UMBER, thread: THREAD, w: 2048, h: 512, deep: 100, n: 14, climb: 0, seed: 3, folds: (x, w, h) => fallen(x, w, h, { n: 17, seed: 9 }) }) }), { nu: 120, nv: 22, thick: 0.003, round: true, tent });
    hem(shawl, holds, 1, 0.004, m.thread, { n: 180, round: true, tent });
    const roll = (u, v) => {      // and the rest of it lies in a roll round her neck
      const th = round(u) + PI, c = cos(th), roll = abs(sin((v * 1.9 + 0.14 * sin(th * 2 + 0.6)) * PI)), r = mix(0.07, 0.118, pow(v, 0.8)) + 0.017 * pow(roll, 0.7);
      return V(sin(th) * r, mix(1.616 - 0.022 * c, 1.518 - 0.016 * c, v), mix(-0.0215, -0.03, v) + c * r * mix(1.08, 0.97, v));
    }, IN = 0.13, cowl = (u, v) => {      // that goes in to her neck again, or one could see down past it when she bows her head
      const p = roll(u, max(0, v - IN) / (1 - IN)), k = max(0, 1 - v / IN), th = round(u) + PI;
      return k ? p.lerp(V(sin(th) * 0.03, 1.548 - 0.02 * cos(th), -0.03 + cos(th) * 0.03), k) : p;
    }, neckline = (u, w) => { const v = max(0, w - IN) / (1 - IN), k = 0.35 * max(0, 1 - w / IN); return [["Head", 0.5 * (1 - ease(0, 0.5, v)) - k], ["neck_01", 0.5 * (1 - ease(0.5, 1, v)) + k], ["spine_03", ease(0, 1, v)]]; };
    wear(cowl, neckline, m.wine, { nu: 64, nv: 25, thick: 0.0004, round: true });

    /* the tunic, and the coat open over it */
    const chest = (u, v) => trunk((u - 0.5) * 1.9, mix(1.52, 1.05, v)), spines = (u, v) => upright(mix(1.52, 1.05, v));
    wear(chest, spines, cloth({ map: coarse({ field: IVORY, foot: 0.92, w: 512, seed: 5, folds: (x, w, h) => girt(x, w, h, { n: 5, seed: 2, arms: [0.02, 0.98], deep: 0.8 }) }) }), { nu: 22, nv: 30, thick: 0.002 });
    const open = (v) => mix(0.5, 0.3, pow(v, 0.8)), coat = (u, v) => { const g = open(v); return trunk(mix(g, 2 * PI - g, u), mix(1.5, 1.04, v), 0.009 + 0.003 * (bump(u, 0.05) + bump(u - 1, 0.05))); }, its = (u, v) => upright(mix(1.5, 1.04, v));
    wear(coat, its, cloth({ map: coarse({ field: SAFFRON, foot: 0.9, seed: 9, folds: (x, w, h) => girt(x, w, h, { n: 12, seed: 7, arms: [0.2, 0.8] }) }) }), { nu: 72, nv: 30, thick: 0.003 });
    const facing = (s) => (u, v) => { const g = open(v); return trunk(s * mix(g - 0.02, g + 0.2, s > 0 ? u : 1 - u), mix(1.5, 1.04, v), 0.0135); };
    for (const s of [1, -1]) { const on = facing(s); wear(on, its, m.umber, { nu: 6, nv: 30, thick: 0.002 }); for (const u of [0, 1]) { const vs = Array.from({ length: 31 }, (_, i) => i / 33); cord(vs.map((v) => on(u, v)), vs.map((v) => its(u, v)), 0.0027, m.thread, { n: 80 }); } }
    const thickness = through([[-0.06, 0.05], [0, 0.056], [0.1, 0.054], [0.2, 0.05], [0.27, 0.05], [0.34, 0.043], [0.44, 0.034], [0.5, 0.032]]);
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", J = at(`upperarm_${S}`), E = at(`lowerarm_${S}`), W = at(`hand_${S}`);
      // linen wound round her forearms, each turn over the last, down over the back of the hand
      const x0 = E.x + s * 0.03, bound = (u, v) => { const a = s * u * 2 * PI, x = mix(x0, W.x + s * 0.028, v), t = (x - J.x) * s, turns = v * 10 - u, k = ((turns % 1) + 1) % 1, r = thickness(min(t, 0.47)) + 0.0014 + 0.0034 * pow(k, 0.7) * (1 - pow(k, 9)); return V(x, W.y + cos(a) * r * 0.94, mix(J.z, W.z, ease(0, abs(W.x - J.x), t)) + sin(a) * r * mix(1, 1.12, ease(0.9, 1, v))); };
      wear(bound, (u, v) => { const h = ease(0.86, 0.97, v); return [[`lowerarm_${S}`, 1 - h], [`hand_${S}`, h]]; }, m.linen, { nu: 30, nv: 90, thick: 0.0005, round: true });
      const upper = armOf({ s, J, E, W, r: (t) => thickness(t) + 0.004, end: abs(W.x - E.x) - 0.02 });
      wear(upper.on, upper.by, cloth({ map: coarse({ field: SAFFRON, foot: 0.9, w: 512, seed: 6, folds: (x, w, h) => rucked(x, w, h, { at: 0.6, seed: 3 + s }) }) }), { nu: 28, nv: 30, thick: 0.002, round: true });
      f.cloths.push(bell({ bones, s, E, W, from: 0.05, long: 0.165, drop: 0.12, wide: 0.09, r: 0.063, rows: 7, material: cloth({ map: stitched({ field: SAFFRON, dark: UMBER, thread: THREAD, w: 1024, h: 512, deep: 170, n: 6, climb: 0, seed: 6 + s, folds: (x, w, h) => hanging(x, w, h, { n: 7, seed: 5 + s }) }), lining: MADDER }) }));
    }
    const under = skirt({ bones, trunk, top: 1.05, foot: 0.4, wide: 0.25, deep: 0.235, rows: 11, scale: 1.02, pleats: [12, 0.014], material: cloth({ map: stitched({ field: IVORY, dark: MADDER, thread: THREAD, w: 2048, h: 800, deep: 74, n: 20, climb: 0, seed: 5, folds: (x, w, h) => hanging(x, w, h, { n: 17, seed: 11, deep: 0.85 }) }), lining: 0x5a5346 }) });
    f.cloths.push(under);
    // the skirts of the coat, in three: one on each side of the front, and one behind
    const skirts = (n, seed) => cloth({ map: stitched({ field: SAFFRON, dark: UMBER, thread: THREAD, w: n * 230, h: 1024, deep: 150, sides: 46, n, climb: 1, seed, folds: (x, w, h) => hanging(x, w, h, { n: 4, wide: 0.17, seed }) }), lining: MADDER });
    for (const [a, b, n, seed] of [[0.548, 0.775, 3, 11], [0.225, 0.452, 3, 12]]) f.cloths.push(new Petals({ on: under, u: [a, b], cols: 26, reach: (th) => [0.9 - 0.1 * ease(1.2, 0.3, abs(th)), 0.7], off: 0.013, material: skirts(n, seed) }));
    for (const [a, b] of [[0.782, 1], [0, 0.218]]) f.cloths.push(new Petals({ on: under, u: [a, b], cols: 26, reach: () => [0.97, 0.9], off: 0.013, material: skirts(3, 13) }));

    /* boots, bound with cord, and the trousers gathered into them */
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", K = at(`calf_${S}`), A = at(`foot_${S}`), leg = (off) => (u, v) => { const a = u * 2 * PI, y = mix(0.55, 0.36, v), t = (y - A.y) / (K.y - A.y), r = 0.056 + 0.016 * sin(PI * pow(v, 0.7)) + 0.003 * sin(a * 5 + v * 4) + off; return V(mix(A.x, K.x, t) + sin(a) * r, y, mix(A.z, K.z, t) + cos(a) * r); };
      wear(leg(0), (u, v) => { const k = ease(0.2, 0.7, v); return [[`thigh_${S}`, 1 - k], [`calf_${S}`, k]]; }, cloth({ color: TROUSERS }), { nu: 28, nv: 12, thick: 0.002, round: true });
    }
    const own = bespoke(f, bones), high = 0.385;
    boots(own, { mat: m.boot, under: cloth({ color: SOLE, matter: "leather" }), top: high, off: 0.005, long: 0.226, wide: 0.0375, toe: 2.25, tall: 0.95, heel: 0.02, sole: 0.01, cuff: m.hide, cuffs: 0.0045 });
    for (const s of [1, -1]) for (const [i, y] of [0.33, 0.275, 0.22, 0.165].entries()) {
      const pts = Array.from({ length: 24 }, (_, k) => { const th = k / 24 * 2 * PI; return own.leg(s, th * s, y + (i % 2 ? -0.011 : 0.011) * sin(th - 0.6), 0.0085); });
      own.cord(pts, pts.map(() => [[`calf_${s > 0 ? "l" : "r"}`, 1]]), 0.0042, m.linen, { closed: true, n: 48 });
    }

    /* the sash, a belt over it, and what hangs there */
    const wound = (u, v) => { const t = round(u) + PI, y = mix(1.112, 1.024, v) - 0.01 * sin(t + 2.4); return trunk(t, y, 0.018 + 0.004 * sin(v * PI * 3 + 0.4 * sin(t * 3))); };
    wear(wound, (u, v) => upright(wound(u, v).y), m.wine, { nu: 64, nv: 14, thick: 0.002, round: true });
    const belt = (u, v) => { const t = round(u) + PI; return trunk(t, 1.062 + mix(0.011, -0.011, v) - 0.01 * sin(t + 2.4), 0.027); }; wear(belt, (u, v) => upright(belt(u, v).y), m.hide, { nu: 64, nv: 3, thick: 0.004, round: true });
    { const p = trunk(0.12, 1.06, 0.034), o = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0042, 8, 24), m.silver); o.rotation.y = 0.12; f.bolt("pelvis", o, p.x, p.y, p.z); }

    /* medicines: vials on a strap across her chest, and a satchel at her hip */
    const leather = { leather: cloth({ matter: "leather", color: LEATHER }), hide: m.hide, silver: m.silver, linen: m.linen, herb: cloth({ color: 0x3f5a34 }), herb2: cloth({ color: 0x5b6d44 }),
      tooled: cloth({ matter: "leather", color: LEATHER, gilt: 0x2e1e12, gild: gilding((x, w, h) => { x.save(); x.scale(1, 1.1); crest(x, w / 2, h * 0.36, w * 0.085); for (const d of [1, -1]) scroll(x, w / 2 + d * w * 0.1, h * 0.4, d > 0 ? -0.4 : PI + 0.4, w * 0.12, -d, 1); x.restore(); x.lineWidth = 3; x.setLineDash([9, 7]); x.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.66); }, 1024) }) };
    const HIP = 1.12, bag = satchel(leather), p = trunk(HIP, 0.9, 0.085);
    bag.scale.setScalar(1.08); bag.rotation.set(-0.14, HIP, 0, "YXZ");
    // it lies against her thigh and comes up with it, the foot of it all the way, or her coat would close over it when she lifts the knee
    bag.userData.share = (x, y) => { const k = 0.42 * ease(1.0, 0.84, y); return [["pelvis", 1 - k], ["thigh_l", k]]; };
    f.bolt("pelvis", bag, p.x, p.y, p.z);
    const strap = (u, v) => {      // round her in a loop that slopes, from the bag up over the far shoulder
      const t = HIP + 0.16 + u * (2 * PI - 0.32), far = (1 + cos(t - HIP)) / 2, y = mix(1.5, 0.965, pow(far, 0.9)) + (0.5 - v) * 0.04;
      return trunk(t, y, 0.0175 + 0.016 * ease(1.16, 1.06, y) + 0.022 * ease(1.05, 0.97, y));
    };
    wear(strap, (u, v) => upright(strap(u, v).y), m.hide, { nu: 90, nv: 3, thick: 0.004 });
    const glass = [0x2f7f8f, 0x7d8f2c, 0xa0521c, 0x2f7f8f, 0x8a3040].map((c) => ink({ kind: "metal", matter: "glass", lit: true, color: c }));
    for (const [i, u] of [0.775, 0.812, 0.849, 0.886, 0.923].entries()) {
      const q = strap(u, 0.62), th = Math.atan2(q.x, q.z), b = vial(m, glass[i], 0.056 + 0.006 * (i % 2)); b.rotation.set(-0.06, th, 0, "YXZ"); b.position.set(0, 0, 0);
      const out = V(sin(th), 0, cos(th)).multiplyScalar(0.013); f.bolt(q.y > 1.26 ? "spine_03" : q.y > 1.16 ? "spine_02" : "spine_01", b, q.x + out.x, q.y, q.z + out.z);
    }
    // and a bunch of herbs drying at her other hip
    { const bunch = new THREE.Group(), rnd = seeded(14); for (let i = 0; i < 9; i++) { const a = (rnd() - 0.5) * 0.5, long = 0.1 + rnd() * 0.05, s = new THREE.Group(); s.add(tube([V(0, 0.02, 0), V(0, -long, 0)], 0.0016, herbs.stem, { n: 3, sides: 5 })); for (let k = 0; k < 9; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 5), i % 3 ? leather.herb : herbs.bloom), t = 0.35 + k / 13; l.scale.set(0.005, 0.0105, 0.0035); l.position.set(cos(k * 2.4) * 0.008, -long * t, sin(k * 2.4) * 0.008); l.rotation.set(sin(k * 2.4) * 0.7, 0, cos(k * 2.4) * 0.7); s.add(l); } s.rotation.set((rnd() - 0.5) * 0.35, 0, a); bunch.add(s); }
      for (const y of [0.004, -0.004]) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0028, 6, 14), m.linen); o.rotation.x = PI / 2; o.position.y = y; bunch.add(o); }
      const q = trunk(-1.15, 1.02, 0.05); f.bolt("pelvis", bunch, q.x, q.y, q.z); }

    /* her staff */
    const gear = { wood: cloth({ matter: "wood", color: WOOD }), silver: m.silver, stone: ink({ kind: "metal", matter: "glass", lit: true, color: 0x5f9cc4, emissive: 0x0c2c44 }) };
    f.arm(staff(gear), { lean: 0.12 });
    f.stone = V(0, STONE, 0);      // where its light comes from
    f.reach = [[0, 0.5, 0], [0, STONE, 0]];
    f.gear = () => ({ staff: staff(gear), satchel: satchel(leather) });      // by themselves, for her sheet
  },
};
