/* Doran, a fighter of about thirty: broad, tanned, and sure of himself. He
   has bare arms and a russet tunic, shoulder guards of tooled leather with
   bronze edges, a hide with the fur still on it slung about his hips, and an
   axe. His red-brown hair is tied back and his beard kept short. What he has
   in common with the Brigands is in rough.js. fighter.js has him in its
   WARDROBE. */

import * as THREE from "three";
import { plate } from "./armour.js";
import { bespoke, boots } from "./bespoke.js";
import { girt, hanging, rucked } from "./drapery.js";
import { MOODS, carve, fitted, neck, through } from "./face.js";
import { NAPE, breadth, eyes, jawline, profile, ridge } from "./features.js";
import { CAP, Hair, SKULL, cap, crop } from "./hair.js";
import { tailor } from "./nessa.js";
import { crest, gilding, scroll } from "./ornament.js";
import { armhole, arms, axe, beard, belt, buckle, bump, chest, coarse, ease, flesh, hairline, hands, knife, laced, lathe, locksOf, loose, mix, pelt, pouch, rooted, scalp, sew, skirt, strapped, trousers, trunkOf, tunic } from "./rough.js";

const { PI, abs, cos, hypot, max, min, pow, sin } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const SKIN = "#b47e5e", BARE = 0xb47e5e, SHADE = 0x6b3b3c;
const RUSSET = 0x55301d, LEATHER = 0x3b2519, STRAP = 0x2a1a13, BRONZE = 0x9a6f3c, TROUSERS = 0x3a2c22, BOOT = 0x35251a, HIDE = 0x4a3423, FUR = 0x6b4f35, WOOD = 0x3f2615, IRON = 0x73757c, HAIR = 0x4a2113;

/* ------------------------------------------------------------------ face */

/* a round broad head, no longer than it has to be, full in the cheek, with a blunt fat nose
   and round eyes that are easily amused */
const { calm: merry, lowered: closed, fierce: roused, glad } = eyes({
  inner: [23.5, 95.6], outer: [58, 96.8], top: 6.4, low: 2.9, peak: 0.52, sag: 0.5, square: 0.72, ink: [0.7, 2.5, 2.8], wing: [4, 0.4], fold: 3.8, iris: 9.8, tall: 1.05, veil: 1.8,
  brow: [[12, 105, 0.3], [14.5, 106.4, 3], [21, 109.8, 4.9], [32, 113.2, 5.2], [45, 114.8, 4.4], [57, 113.4, 2.8], [68, 109.8, 0.4]],
  beam: 1,
  fierce: { top: 5.2, low: 2.6, iris: 8.2, veil: 0.8 },
});
const shape = {
  size: [1.1, 0.92, 1.04, 1], skull: [128, 0, 77, 70, 88], back: NAPE,
  wide: breadth({ chin: 1.32, jaw: 1.17, cheek: 1.05, temple: 0.99 }), fore: profile({ chin: 3.5, mouth: 2, brow: 1 }), jawline: jawline({ ear: 3, chin: 2, corner: 0.7 }), cheek: [36, 80, 52, 24, 27, 31],
  nose: ridge({ tip: -2.5, hump: -4.9, root: -6 }), bulb: 9.5, wall: through([[42, 1], [56, 1.25], [80, 1.6], [100, 1.3]]), wings: 17.5, flank: 1.28, bridge: 0.7,
  hues: ["#1f1409", "#4d3517", "#8a6a30"], ear: { big: 1.08 },
};
/* cut through his left eyebrow */
const scar = [[50.5, 122, 0.2], [47.5, 116, 0.9], [45, 110, 1.15], [43.4, 104.5, 0.8], [42.6, 102, 0.2]];
const lowerer = (pts, down, fat = 1) => pts.map(([x, y, w], i) => [x, y - down * (1 - 0.35 * i / pts.length), w * fat]);
const flat = [[[0, 32.6, 99.8], [21, 26.6, 82], 3, 0.6], [[0, 25.6, 98.6], [19, 24.8, 82], 3.3, 0.6]];
const curled = [[[0, 32.6, 99.8], [26.5, 35.6, 79.5], 3, 0.6], [[0, 25.6, 98.6], [23, 31.6, 79.5], 3.3, 0.6]];
const smile = through([[0, 29], [5, 28.6], [14, 29.8], [23, 34.6], [30.5, 40.5]]), level = through([[0, 29], [4, 29.1], [14, 27.9], [27, 25.6]]);
const moods = {
  calm: { ...MOODS.calm, ...shape, ...merry, scar, lips: curled, parting: smile, right: { brow: lowerer(merry.brow, 3.4), lips: flat, parting: level } },
  lowered: { ...MOODS.lowered, ...shape, ...closed, scar, lips: curled, parting: smile, right: { lips: flat, parting: level } },
  glad: { ...MOODS.lowered, ...shape, ...glad, scar, lips: curled, parting: smile, right: { lips: flat, parting: level }, smile: 1.3 },
  fierce: { ...MOODS.fierce, ...shape, ...roused, scar },
};

/* ------------------------------------------------------------------ hair */

const KNOT = V(0, 1.742, -0.142);      // where it is tied
/* thick, and drawn back off his brow to a knot behind the crown. What is
   above that is fast to his head. The tail of it hangs free, and so do a few
   strands that would not stay in */
function tied() {
  const { any, lock } = locksOf(23), out = [], fast = (p, o) => out.push(lock(p, { hold: 1, ...o }));
  /* over the skull from one place to the knot, standing off it more in the middle of the way */
  const drawn = (from, { high, wide, sag = 0 }) => {
    const p = [from], n = 9;
    for (let i = 1; i <= n; i++) {
      const t = i / n, q = from.clone().lerp(KNOT, t); q.y -= sag * sin(t * PI);
      const d = q.clone().sub(SKULL.c), k = hypot(d.x / (SKULL.r.x + CAP), d.y / (SKULL.r.y + CAP), d.z / (SKULL.r.z + CAP)), lie = 1 + high * pow(sin(min(1, t * 1.15) * PI * 0.62), 0.8) * (1 - 0.6 * ease(0.75, 1, t));
      p.push(i === n ? KNOT.clone().add(V(any(-0.011, 0.011), any(-0.011, 0.011), 0)) : SKULL.c.clone().addScaledVector(d, lie / k));
    }
    fast(p, { wide, twist: any(-0.2, 0.2) });
  };
  for (const s of [1, -1]) {
    // all along the hairline, from the middle of his brow down to the ear
    for (let i = 0; i < 74; i++) { const t = (i + any(0, 0.9)) / 74, a = s * 1.42 * t; drawn(scalp(a, hairline(a) + 0.07 * bump(abs(a) - 0.55, 0.2) + any(-0.01, 0.05), CAP - 0.002), { high: mix(0.2, 0.09, t) * any(0.7, 1.15), wide: any(0.0035, 0.0075), sag: 0.012 * t }); }
    // the mass of it behind those
    for (let r = 0; r < 5; r++) for (let i = 0; i < 15; i++) { const a = s * (i + any(0, 1)) / 15 * 1.35, b = mix(hairline(a) + 0.12, 0.75, (r + any(0, 0.6)) / 5); drawn(scalp(a, b, CAP - 0.002), { high: mix(0.21, 0.12, abs(a) / 1.35) * any(0.75, 1.1), wide: any(0.006, 0.0105), sag: 0.01 }); }
    // up from the nape and from behind the ears
    for (let i = 0; i < 100; i++) { const b = any(0.9, 2.3), a = s * any(0, 1.36) * mix(1, 0.55, ease(1.6, 2.4, b)); drawn(scalp(a, b, CAP - 0.002), { high: 0.05, wide: any(0.004, 0.008), sag: 0 }); }
    for (let i = 0; i < 26; i++) { const a = s * any(1.0, 1.4), b = any(0.0, 1.1); drawn(scalp(a, b, CAP - 0.002), { high: 0.08, wide: any(0.004, 0.0075), sag: 0.004 }); }
    // and along the lower edge of it, from behind the ear round to the middle of the nape
    for (let i = 0; i < 60; i++) { const th = mix(1.62, PI, (i + any(0, 1)) / 60), y = mix(-0.12, -0.8, ease(1.7, 2.45, th)) + any(-0.03, 0.05), r = Math.sqrt(1 - y * y), out = SKULL.r.clone().addScalar(CAP - 0.001); drawn(V(s * sin(th) * r, y, cos(th) * r).multiply(out).add(SKULL.c), { high: 0.05, wide: any(0.004, 0.0075), sag: 0 }); }
    // short hair before the ear, down into the beard
    for (let i = 0; i < 26; i++) { const x = 0.0845 * s, y0 = any(1.722, 1.748), z0 = any(0.0, 0.03); fast([V(x * 0.985, y0, z0), V(x, y0 - 0.014, z0 - 0.004), V(x * 0.99, y0 - 0.032, z0 - 0.006)], { wide: any(0.002, 0.0036) }); }
  }
  // the tail
  for (let i = 0; i < 46; i++) {
    const th = any(0, 2 * PI), r = 0.013 * Math.sqrt(any(0, 1)), x = cos(th) * r, y = sin(th) * r, long = any(0.13, 0.215), fan = any(0.6, 2.4), way = V(x * fan * 1.1 + any(-0.012, 0.012), 0, -0.03 - y * 1.2 + any(-0.012, 0.012));
    out.push(lock([0, 0.12, 0.3, 0.55, 0.8, 1].map((t) => KNOT.clone().add(V(x + way.x * pow(t, 0.8), y + 0.018 * sin(min(1, t * 3) * PI) * (1 - t) - long * pow(t, 1.35), way.z * pow(t, 0.55) + 0.014 * t * t))), { hold: 0.08, wide: any(0.004, 0.0085), hang: 0, lee: 0.75 }));
  }
  // what has come loose, at his temples and over his brow
  const loose = (pts, wide, o) => out.push(lock(pts.map(([x, y, z]) => V(x, y, z)), { hold: 0.35, wide, twist: 0, hang: 3, lee: 0.3, ...o }));
  loose([[0.03, 1.782, 0.05], [0.041, 1.792, 0.07], [0.054, 1.775, 0.083], [0.064, 1.742, 0.083], [0.07, 1.703, 0.073]], 0.0036);
  loose([[0.036, 1.779, 0.047], [0.05, 1.785, 0.064], [0.063, 1.763, 0.074], [0.073, 1.73, 0.07], [0.078, 1.69, 0.057], [0.077, 1.668, 0.05]], 0.0042);
  loose([[0.026, 1.783, 0.052], [0.033, 1.79, 0.073], [0.04, 1.774, 0.089], [0.043, 1.753, 0.093]], 0.0021);
  loose([[-0.04, 1.777, 0.044], [-0.054, 1.782, 0.06], [-0.066, 1.76, 0.069], [-0.075, 1.727, 0.065], [-0.079, 1.692, 0.054]], 0.004);
  loose([[-0.033, 1.781, 0.048], [-0.043, 1.788, 0.066], [-0.054, 1.771, 0.079], [-0.063, 1.743, 0.08]], 0.0024);
  return out;
}

/* --------------------------------------------------------------- leather */

/* a tulip between two scrolls, tooled into leather */
const tooled = (x, cx, cy, s, tall = 1) => { x.save(); x.translate(cx, cy); x.scale(1, tall); crest(x, 0, 0, s); for (const d of [1, -1]) { const a = (t) => (d > 0 ? t : PI - t); scroll(x, d * s * 0.25, s * 0.5, a(-0.5), s * 0.8, -d, 1); } x.restore(); };

/* a vine that runs along between two edges, with a leaf in every bend of it */
function vine(x, x0, y, len, high) {
  const n = Math.round(len / high / 1.1), w = len / n, at = (t) => [x0 + t * len, y + sin(t * n * PI) * high * 0.2];
  x.lineWidth = high * 0.075; x.beginPath(); for (let i = 0; i <= n * 12; i++) x.lineTo(...at(i / n / 12)); x.stroke();
  for (let i = 0; i < n; i++) for (const [t, k, way] of [[0.5, 1, 1], [0.92, 0.6, -1]]) {
    const [px, py] = at((i + t) / n), up = (i % 2 ? 1 : -1) * way; x.save(); x.translate(px, py); x.scale(k * w / 1.1, -up * k * high); x.rotate(-0.5); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-0.02, -0.3, 0.22, -0.42, 0.5, -0.4); x.bezierCurveTo(0.48, -0.16, 0.3, 0.02, 0, 0); x.fill(); x.restore();
  }
}

/* a shoulder guard: a blunt round cap over the joint, and another under it.
   s: 1 for his left. from, to: how far from its top it runs, in radians. It rides his collarbone and not
   the arm, or it would tip over with it */
const guard = (s, size, from, to) => (u, v) => {
  const th = (u * 2 * PI - PI / 2) * s, ph = mix(from, to, v), out = sin(th) * s, x = sin(ph) * sin(th) * mix(0.1, 0.118, 0.5 + 0.5 * out), y = cos(ph) * 0.098 - 0.012 * v * max(0, out), z = sin(ph) * cos(th) * 0.126, lean = 0.6;
  return V(s * (0.182 + (x * s * cos(lean) + y * sin(lean)) * size), 1.452 + (y * cos(lean) - x * s * sin(lean)) * size, -0.06 + z * size);
};
const GUARD = [[0.94, 1.05, 1.92], [1.03, 0.002, 1.4]];

/* -------------------------------------------------------------- dressing */

const TRUNK = trunkOf({
  wide: [[0.8, 0.19], [0.88, 0.186], [0.96, 0.176], [1.04, 0.16], [1.12, 0.153], [1.2, 0.158], [1.3, 0.174], [1.38, 0.181], [1.44, 0.175], [1.49, 0.146], [1.53, 0.1], [1.58, 0.066]],
  front: [[0.8, 0.15], [0.88, 0.147], [0.96, 0.138], [1.04, 0.128], [1.12, 0.127], [1.2, 0.132], [1.3, 0.146], [1.38, 0.144], [1.44, 0.122], [1.49, 0.094], [1.53, 0.075], [1.58, 0.062]],
  back: [[0.8, 0.15], [0.88, 0.15], [0.96, 0.146], [1.04, 0.124], [1.12, 0.114], [1.2, 0.122], [1.3, 0.138], [1.4, 0.146], [1.46, 0.134], [1.5, 0.11], [1.53, 0.09], [1.58, 0.07]],
  z: [[0.88, -0.03], [1.0, -0.02], [1.1, -0.006], [1.2, 0], [1.34, -0.01], [1.46, -0.034], [1.56, -0.04]],
});

export const doran = {
  skin: BARE, skinShade: SHADE,
  dye: { cloth: RUSSET, leather: LEATHER, metal: BRONZE },
  build: [1.17, 1.01, 1.17], head: 1.12,
  thick: { hand: 1.1, thigh: 1.06, calf: 1.05 },
  // both hands on the axe, its head up before him. The left one is put on the haft by Fighter.clasp()
  stance: { from: "Idle_Shield_Loop", turn: -0.35, arm: {
    upperarm_r: [-0.3811, 0.5404, -0.6594, -0.3576], lowerarm_r: [0.6491, 0.0673, 0.0578, 0.7555], hand_r: [-0.166, 0.0725, 0.0973, 0.9786],
    upperarm_l: [-0.016, -0.4924, 0.6445, -0.5847], lowerarm_l: [0.7365, -0.2267, -0.2958, 0.5645], hand_l: [0.2074, -0.366, 0.0709, 0.9044],
  } },
  carry: { Walk_Loop: { upperarm_r: [0.1062, 0.6121, -0.6443, -0.446], lowerarm_r: [0.273, 0.1157, 0.0331, 0.9545], hand_r: [-0.1127, 0.1106, 0.0841, 0.9839] } },
  // the axe slanted before him in both hands, his jaw beside its head
  brace: { arm: {
    upperarm_r: [-0.4053, 0.446, -0.7354, -0.3098], lowerarm_r: [0.6525, 0.0114, 0.0098, 0.7576], hand_r: [-0.1133, 0.0008, 0.1225, 0.986],
    upperarm_l: [0.2468, -0.5605, 0.3246, -0.7208], lowerarm_l: [0.8348, -0.1651, -0.3783, 0.3643], hand_l: [0.2577, -0.3983, 0.1086, 0.8736],
  }, haft: 0.32, lean: 0.08, twist: 0.15 },
  chin: -0.08,
  dress(f, { ink, legs, parts, bones }) {
    for (const [n, o] of Object.entries(parts)) if (!/_Legs$|_Arms_[12]$/.test(n)) o.visible = false;
    const kit = tailor(f, bones), { at, wear, hem } = kit, cloth = (color, o = {}) => ink({ kind: "cloth", color, ...o }), metal = (color, o = {}) => ink({ kind: "metal", matter: "iron", lit: true, color, gloss: 1.1, ...o });
    const pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const m = { russet: cloth(RUSSET), edge: cloth(0x43200f), leather: cloth(LEATHER, { matter: "leather" }), strap: cloth(STRAP, { matter: "leather" }), bronze: metal(BRONZE, { matter: "brass" }), boot: cloth(BOOT, { matter: "leather" }), sole: cloth(0x1f1511, { matter: "leather" }), lace: cloth(0x9a7a4e, { matter: "leather" }), hide: cloth(HIDE, { matter: "suede" }) };
    hands(parts, pale({ color: BARE }));
    const build = { size: 1.06, muscle: 1.15 }, bare = flesh(build, { skin: SKIN }), arm = arms(kit, build, (s) => pale({ map: bare(s < 0) }));

    /* the tunic, and his chest in the opening of it */
    tunic(kit, TRUNK, { cloth: cloth(0xffffff, { map: coarse({ field: RUSSET, foot: 0.9, seed: 6, folds: (x, w, h) => girt(x, w, h, { seed: 3 }) }) }), edge: m.edge, slit: 1.385, bare: pale({ map: chest({ skin: SKIN, hair: "#5a2c18" }), color: 0xfefefe }) });
    for (const s of [1, -1]) armhole(kit, arm, s, { cloth: m.russet, edge: m.edge, from: -0.035, off: 0.002, lifts: 1 });
    skirt(f, bones, TRUNK, { ink, lining: 0x33180c, legs: [0.195, 0.125], map: coarse({ field: RUSSET, foot: 0.7, seed: 4, folds: (x, w, h) => hanging(x, w, h, { n: 13, seed: 8 }), draw: (x, w, h) => {
      x.fillStyle = "#2e1409"; x.fillRect(0, h - 74, w, 74); x.fillStyle = x.strokeStyle = "#a8794a"; x.fillRect(0, h - 78, w, 5); x.fillRect(0, h - 10, w, 10); x.scale(0.5, 1); vine(x, 0, h - 41, w * 2, 58);
    } }) });
    trousers(legs, kit, cloth(TROUSERS, { normalMap: legs.material.normalMap, normalScale: 1.2 }), { full: [1, 2.2, 1.7, 1.7] });

    /* his belt, wide and dark */
    const wide = belt(kit, TRUNK, 1.128, 1.03, m.leather, { off: 0.02, edge: m.strap });
    buckle(f, wide, m.bronze, { wide: 0.074, high: 0.074, r: 0.0065 });

    /* a harness of two straps that cross on his chest and his back, with a bronze disc where they meet */
    for (const s of [1, -1]) strapped(kit, TRUNK, [[-s * 1.0, 1.13, 0.012], [-s * 0.62, 1.2, 0.014], [0, 1.315, 0.016 + (s > 0 ? 0.003 : 0)], [s * 0.62, 1.425, 0.016], [s * 0.95, 1.49, 0.014], [s * 1.7, 1.512, 0.012], [s * 2.35, 1.47, 0.013], [s * 2.75, 1.38, 0.013], [PI * s, 1.29, 0.013 + (s > 0 ? 0.003 : 0)], [s * (2 * PI - 2.65), 1.2, 0.013], [s * (2 * PI - 2.2), 1.13, 0.012]], m.strap, { wide: 0.04, n: 90, edge: m.leather, nails: m.bronze });
    for (const back of [0, 1]) { const p = back ? TRUNK(PI, 1.29, 0.022) : TRUNK(0, 1.315, 0.025), disc = new THREE.Group(); disc.add(lathe([[0.0002, 0.013], [0.012, 0.011], [0.016, 0.006], [0.026, 0.0075], [0.034, 0.003], [0.036, -0.004]], m.bronze, 28), new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0045, 7, 30).rotateX(PI / 2), m.bronze)); disc.rotation.x = back ? -PI / 2 : PI / 2; f.bolt("spine_03", disc, p.x, p.y, p.z); }

    /* the hide about his hips, fur inward, and turned over at the edges so that it shows. It leaves his right side free */
    const wrapped = (u, v) => { const th = mix(-0.5, 3.75, u), low = mix(0.86, 0.79, bump(u - 0.45, 0.3)) + 0.05 * bump(u, 0.12) + 0.05 * bump(u - 1, 0.12), y = mix(1.05, low, v); return TRUNK(th, y, 0.03 + 0.05 * pow(max(0, v), 0.8) + 0.004 * sin(th * 6) * v); };
    const hangs = (u, v) => { const x = wrapped(u, v).x, k = 0.55 * ease(0.1, 1, v) * ease(0.02, 0.1, abs(x)); return [["pelvis", 1 - k], [x > 0 ? "thigh_l" : "thigh_r", k]]; };
    wear(wrapped, hangs, m.hide, { nu: 70, nv: 14, thick: 0.006 });
    const fur = ink({ kind: "hair", loose: true, color: FUR, shade: 0x54404a }), down = V(0, -1, 0);
    pelt(kit, fur, { on: (u, v) => wrapped(u, mix(0.84, 1, v)), by: (u, v) => hangs(u, mix(0.84, 1, v)), rows: 4, n: 170, long: 0.052, wide: 0.0052, lie: () => down });
    for (const e of [0, 1]) pelt(kit, fur, { on: (u, v) => wrapped(mix(e, abs(e - 0.028), u), v), by: (u, v) => hangs(e, v), rows: 34, n: 5, long: 0.045, wide: 0.005, seed: 5 + e, lie: () => V(e ? 0.2 : -0.35, -1, e ? -0.8 : 0.3) });

    /* on his right side, that the hide leaves free, a pouch and a knife */
    { const p = TRUNK(-0.85, 1.0, 0.026), bag = pouch(m.leather, m.strap, m.bronze); bag.rotation.set(-0.1, -0.85, 0, "YXZ"); f.bolt("pelvis", bag, p.x, p.y, p.z); const q = TRUNK(-1.62, 1.03, 0.034), k = knife(m.strap, cloth(0x6b4a2c, { matter: "wood" }), m.bronze, 0.21); k.rotation.set(0.1, -1.62 + PI / 2, 0.16, "YXZ"); f.bolt("pelvis", k, q.x, q.y, q.z); }

    /* shoulder guards */
    const art = (deep) => gilding((x, w, h) => { for (let i = 0; i < 5; i++) tooled(x, w * (0.5 + (i - 2) * 0.2), h * 0.56, h * deep, 1); }, 2048);
    const tooling = cloth(LEATHER, { matter: "leather", gild: art(0.12), gilt: 0x7d5532 });
    const pieces = (s) => GUARD.map(([size, from, to], i) => plate(guard(s, size, from, to), { mat: i ? tooling : m.leather, trim: m.bronze, edge: "foot", nu: 60, nv: 18, bead: i ? 0.0072 : 0.006, thick: 0.009 }));
    for (const s of [1, -1]) for (const p of pieces(s)) f.bolt(`clavicle_${s > 0 ? "l" : "r"}`, p);

    /* bracers to go with them */
    const cuffs = cloth(LEATHER, { matter: "leather", gild: gilding((x, w, h) => { for (let i = 0; i < 4; i++) tooled(x, w * (i + 0.5) / 4, h * 0.62, h * 0.125, 1.75); for (const y of [0.12, 0.88]) x.fillRect(0, h * y - 3, w, 6); }, 1024), gilt: 0x7d5532 });
    const cuff = (s) => arm.wrap(s, 0.325, 0.475, (u, v) => 0.006 + 0.004 * ease(0.15, 0, v), cuffs, { nu: 40, nv: 16, thick: 0.005 });
    const worn = [1, -1].map(cuff);
    for (const [on, by] of worn) for (const v of [0, 1]) hem(on, by, v, 0.0048, m.bronze, { n: 40, round: true });

    /* boots, laced up the front */
    const own = bespoke(f, bones), tops = 0.478, shod = boots(own, { mat: cloth(0xffffff, { matter: "leather", map: coarse({ field: BOOT, foot: 0.95, w: 512, h: 512, seed: 3, folds: (x, w, h) => rucked(x, w, h, { at: 0.5, n: 8, seed: 2 }) }) }), under: m.sole, top: tops, off: 0.007, long: 0.288, wide: 0.053, toe: 3, heel: 0.014, sole: 0.016, cuff: m.strap });
    for (const s of [1, -1]) laced(own, shod[s], 0.17, 0.4, tops, m.lace, m.strap);
    // and turned down at the top, fur outward
    for (const s of [1, -1]) { const { leg, share } = shod[s]; pelt(own, fur, { on: (u, v) => leg(u, v * 0.13), by: (u, v) => share(u, v * 0.13), rows: 4, n: 44, long: 0.05, wide: 0.0062, seed: 12 + s, lie: () => down, lift: 0.42 }); }

    /* his head */
    const spot = at("Head");
    const fit = fitted(moods.calm, spot, SKULL), { head, face } = carve({ at: spot, skin: SKIN, ink: "#24100a", moods, make: (map, crease) => pale({ map, crease }) });
    f.rig.add(rooted(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: spot, make: (map) => pale({ map }), skin: "#ad7857", nape: 0.02, girth: 1.12, of: head, thick: f.thick.neck }), at("neck_01")));
    f.bolt("Head", head);
    const red = ink({ kind: "hair", loose: true, color: HAIR, shade: 0x3a2434 }), under = ink({ kind: "hair", loose: true, color: 0x35180f, shade: 0x3a2434 });
    f.bolt("Head", cap(under, fit)).userData.grown = true;
    const collar = { y: 1.47, z: -0.03, h: 0.05 };
    f.cloths.push(f.hair = new Hair({ bone: bones.Head, neck: bones.neck_01, collar, face, material: red, locks: tied().map((l) => ({ ...l, path: l.path.map(fit) })), skull: fit.skull }));
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0055, 8, 20), m.strap); tie.rotation.x = 0.25; const knot = fit(KNOT.clone()); f.bolt("Head", tie, knot.x, knot.y, knot.z - 0.004);
    const grown = beard({ at: spot, face, mood: moods.calm, seed: 11, out: 0.55, up: 12, around: 100, moustache: 0.45,
      upper: [[0, 13], [0.16, 14.5], [0.3, 22], [0.44, 32], [0.62, 33], [0.9, 37], [1.15, 52], [1.35, 82], [1.5, 100], [1.75, 104]],
      lower: [[0, -14], [0.5, -12], [0.8, -8], [1.1, -1], [1.4, 12], [1.6, 28], [1.75, 48]],
      long: (a, t) => mix(mix(0.019, 0.016, t) * mix(1.1, 0.6, ease(0.35, 1.0, a)), 0.012, ease(1.2, 1.45, a)) });
    f.bolt("Head", grown.shell(under));
    f.bolt("Head", crop({ bone: bones.Head, neck: bones.neck_01, material: red, locks: grown.locks }));

    /* his axe */
    const etched = (flip) => gilding((x, w, h) => { if (flip) { x.translate(w, 0); x.scale(-1, 1); } x.fillRect(w * 0.79, 0, 4, h); x.save(); x.translate(w * 0.69, h); x.rotate(-PI / 2); vine(x, h * 0.03, 0, h * 0.94, w * 0.125); x.restore(); x.fillRect(w * 0.585, 0, 4, h); }, 1024);
    const gear = { wood: cloth(WOOD, { matter: "wood" }), grip: m.strap, iron: metal(0x55575e), blade: metal(IRON, { matter: "blade", gild: etched(true), gilt: 0x2d2a30 }), blade2: metal(IRON, { matter: "blade", gild: etched(false), gilt: 0x2d2a30 }) };
    const make = () => axe(gear, { haft: [-0.2, 0.6, 0.0155], head: 0.5, out: 0.165, top: [[0, 0.034], [0.4, 0.04], [1, 0.082]], foot: [[0, -0.034], [0.28, -0.036], [0.55, -0.075], [1, -0.165]], bow: 0.026, poll: 0.026, bend: 0.012 });
    f.arm(make(), { edge: 1, turns: true });
    f.reach = [[0, 0.32, 0.03], [0, 0.56, 0.16]];
    sew(f);
    f.gear = () => { const g = new THREE.Group(); for (const p of pieces(1)) { p.position.set(-0.2, -1.45, 0.06); g.add(p); } const b = loose(worn[0][0], cuffs, m.bronze); b.children[0].applyMatrix4(new THREE.Matrix4().makeRotationZ(-PI / 2)); return { axe: make(), guard: g, bracer: b }; };      // by themselves, for his sheet
      },
};
