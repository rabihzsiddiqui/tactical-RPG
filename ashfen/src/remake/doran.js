/* Doran, a fighter of about thirty: broad, tanned, and sure of himself. He
   has bare arms and a russet tunic, shoulder guards of tooled leather with
   bronze edges, a hide with the fur still on it slung about his hips, and an
   axe. His red-brown hair is tied back, and thick chops run from it down to the
   corners of his jaw. What he has in common with the Brigands is in rough.js.
   fighter.js has him in its WARDROBE. */

import * as THREE from "three";
import { plate } from "./armour.js";
import { bespoke, boots } from "./bespoke.js";
import { girt, hanging, rucked } from "./drapery.js";
import { MOODS, carve, fitted, neck, through } from "./face.js";
import { NAPE, breadth, eyes, jawline, profile, ridge, man } from "./features.js";
import { growth, hairline } from "./growth.js";
import { Hair, SKULL, crop } from "./hair.js";
import { arch } from "./harness.js";
import { tailor } from "./nessa.js";
import { crest, gilding, scroll } from "./ornament.js";
import { armhole, arms, axe, beard, belt, buckle, bump, chest, coarse, ease, flesh, furry, hands, knife, laced, lathe, locksOf, loose, mix, pelt, pouch, rooted, skirt, strapped, trousers, trunkOf, tunic } from "./rough.js";

const { PI, abs, cos, max, min, pow, sin } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const SKIN = "#b47e5e", BARE = 0xb47e5e, SHADE = 0x6b3b3c;
const RUSSET = 0x55301d, LEATHER = 0x3b2519, STRAP = 0x2a1a13, BRONZE = 0x9a6f3c, TROUSERS = 0x3a2c22, BOOT = 0x35251a, FUR = 0x6b4f35, WOOD = 0x3f2615, IRON = 0x73757c, HAIR = 0x4a2113;

/* ------------------------------------------------------------------ face */

/* a strong man's face, long and square: straight down from the temples to the corners of the jaw, a broad flat chin, and a
   nose with a flat front and a blunt end to it. His eyes are small and lie deep under one heavy bar of a brow */
const { calm: sure, lowered: closed, fierce: roused, glad } = eyes({
  inner: [21.5, 95], outer: [57.5, 96.4], top: 5.6, low: 2.7, peak: 0.34, sag: 0.6, square: 0.46, ink: [1, 3, 3.3], wing: [4.5, -0.4], fold: 2.8, iris: 8.6, tall: 1.04, veil: 2.1, up: 0.6, under: 1,
  brow: [[9, 101.4, 1.2], [12.5, 103, 4.2], [21, 105.4, 5.2], [33, 108.6, 5.2], [45, 111.6, 4.4], [54, 111.6, 3], [66, 106.4, 0.2]],
  beam: 0.7,
  fierce: { top: 4.2, low: 2.2, iris: 7, veil: 0.7 },
});
const shape = {
  size: [1.07, 1.05, 1, 1.01], skull: [128, 0, 77, 70, 88], back: NAPE,
  wide: breadth({ chin: 1.72, jaw: 1.21, cheek: 0.99, temple: 1.01 }), fore: profile({ chin: 6.5, mouth: 1, brow: 4, top: -3 }), jawline: jawline({ ear: 7, chin: 1, corner: 1 }), cheek: [38, 82, 50, 24, 24, 29],
  ridge: [16, 107, 89], socket: [35, 97.5, 101, 22, 10, 14], deepset: -1.6,
  nose: through([[40, 119], [45, 121], [50, 122], [56, 121.8], [61, 120.4], [66, 117], [73, 112], [82, 106.8], [92, 101.6], [103, 96], [111, 92.8], [118, 90.5]]),
  flat: through([[42, 11], [54, 10.4], [62, 7.6], [74, 6], [88, 6], [104, 9]]), wall: through([[42, 2.6], [56, 2.8], [80, 2.6], [100, 1.5]]), keel: through([[94, 42], [102, 42], [109, 42.2], [115, 42.6], [120, 43.6], [124, 46], [128, 52]]), wings: 17, flank: 1.3, bridge: 0.8,
  hues: ["#1a0f06", "#6a4212", "#d99a34"], ear: { big: 1.08 },
  hand: man({
    crown: [[-80, 121], [-62, 124], [-52, 140], [-34, 153, 1], [-26, 146], [-18, 154, 1], [0, 150], [16, 154, 1], [27, 145], [34, 153, 1], [52, 140], [62, 124], [80, 121]], hatch: [[61, 83, -20, -7, 5, -1.6, -3.1, 0.46], [8.6, 93, -1.4, -14, 3, 2.7, -1, 0.42]],
    square: 1, nose: [[9.4, 107, 1], [7.4, 97], [6.6, 82], [7, 68], [9.8, 59], [10.4, 48, 1], [15, 44.5], [26, 40, 1], [22, 49], [19, 56], [15.6, 66], [14, 77], [15.4, 87], [20, 93, 1], [15.4, 101]],
    lines: [[[51, 71, 0.1], [47, 62, 0.75], [44.5, 52, 0.6], [43, 43, 0.1]], [[0.5, 3, 0.1], [0.4, -3, 0.5], [0.3, -9.5, 0.1]], [[21, 0, 0.1], [23.5, -6, 0.6], [21.5, -12, 0.1]]],
  }),
};
/* cut through his left eyebrow */
const scar = [[50.5, 122, 0.2], [47.5, 116, 0.9], [45, 110, 1.15], [43.4, 104.5, 0.8], [42.6, 102, 0.2]];
const lowerer = (pts, down, fat = 1) => pts.map(([x, y, w], i) => [x, y - down * (1 - 0.35 * i / pts.length), w * fat]);
const flat = [[[0, 32.6, 99.8], [21, 26.6, 82], 3, 0.6], [[0, 25.6, 98.6], [19, 24.8, 82], 3.3, 0.6]];
const curled = [[[0, 32.6, 99.8], [26.5, 35.6, 79.5], 3, 0.6], [[0, 25.6, 98.6], [23, 31.6, 79.5], 3.3, 0.6]];
const smile = through([[0, 29], [5, 28.6], [14, 29.8], [23, 34.6], [30.5, 40.5]]), level = through([[0, 29], [4, 29.1], [14, 27.9], [27, 25.6]]);
const moods = {
  calm: { ...MOODS.calm, ...shape, ...sure, scar, lips: curled, parting: smile, right: { brow: lowerer(sure.brow, 3.4), lips: flat, parting: level } },
  lowered: { ...MOODS.lowered, ...shape, ...closed, scar, lips: curled, parting: smile, right: { lips: flat, parting: level } },
  glad: { ...MOODS.lowered, ...shape, ...glad, scar, lips: curled, parting: smile, right: { lips: flat, parting: level }, smile: 1.3 },
  fierce: { ...MOODS.fierce, ...shape, ...roused, scar },
};

/* ------------------------------------------------------------------ hair */

/* where it begins: low and even over the brow, a corner behind the tail of it, and down before the ear into the chops */
const LINE = hairline([[0, 161], [14, 162], [26, 165], [35, 164.5], [44, 157], [51, 146], [57, 133], [62, 121], [67, 108], [72, 95]], { ear: shape.ear, nape: 36 });
const KNOT = V(0, 1.742, -0.142);      // where it is tied
/* thick, and drawn back off his brow to a knot behind the crown. What is
   above that is fast to his head. The tail of it hangs free, and so do a few
   strands that would not stay in */
function tied(hair) {
  const { any, lock } = locksOf(23), out = [], fast = (p, o) => out.push(lock(p, { hold: 1, ...o })), { on, over, edge, deep, inside, lay, mid, drawn: back } = hair, knot = lay(KNOT.clone(), 0.017);
  const drawn = (from, { high, wide, root }) => fast([...back(from, knot, { high, root }), knot.clone().add(V(any(-0.011, 0.011), any(-0.011, 0.011), 0))], { wide, twist: any(-0.2, 0.2) });
  for (const s of [1, -1]) {
    // all along the edge, from the middle of his brow to the corner behind it, and fine ones between
    for (let i = 0; i < 84; i++) { const t = (i + any(0, 0.95)) / 84, th = 62 * t, fine = i % 3 === 0; drawn(on(s * th, edge(th) + any(-0.0005, 0.006)), { high: mix(0.0155, 0.007, ease(0.2, 0.9, t)) * any(0.7, 1.15) * (fine ? 0.8 : 1), wide: fine ? any(0.0014, 0.0024) : any(0.0032, 0.0066), root: 0.1 }); }
    for (let i = 0; i < 34; i++) { const th = any(60, 96); drawn(on(s * th, max(edge(th) + any(0.0005, 0.02), mid.y - any(0.004, 0.012))), { high: any(0.002, 0.006), wide: any(0.0026, 0.0055), root: 0.4 }); }
    // along the lower edge of it, from over the ear round to the middle of the nape
    for (let i = 0; i < 66; i++) { const th = mix(92, 180, (i + any(0, 1)) / 66); drawn(on(s * th, edge(th) + any(-0.0005, 0.006)), { high: 0.002, wide: any(0.0022, 0.005), root: 0.1 }); }
  }
  // and the mass of it, all over
  for (let k = 0, n = 330; k < n; k++) {
    const y = 1 - (1.75 * (k + any(0, 1))) / n, th = ((k * 137.508) % 360) - 180, p = over(th, Math.asin(max(-1, y)), 0);
    if (inside(p) > 0.008) drawn(p, { high: mix(0.004, 0.0125, ease(0.1, 0.7, p.z - mid.z > 0 ? y : 0)) * any(0.7, 1.1), wide: any(0.005, 0.0095), root: 0.55 });
  }
  // the tail
  for (let i = 0; i < 46; i++) {
    const th = any(0, 2 * PI), r = 0.013 * Math.sqrt(any(0, 1)), x = cos(th) * r, y = sin(th) * r, long = any(0.13, 0.215), fan = any(0.6, 2.4), way = V(x * fan * 1.1 + any(-0.012, 0.012), 0, -0.03 - y * 1.2 + any(-0.012, 0.012));
    out.push(lock([0, 0.12, 0.3, 0.55, 0.8, 1].map((t) => knot.clone().add(V(x + way.x * pow(t, 0.8), y + 0.018 * sin(min(1, t * 3) * PI) * (1 - t) - long * pow(t, 1.35), way.z * pow(t, 0.55) + 0.014 * t * t))), { hold: 0.08, wide: any(0.004, 0.0085), hang: 0, lee: 0.75 }));
  }
  // what has come loose, at his temples and over his brow: [degrees round, millimetres up, how far off the skin]
  const loose = (pts, wide, o) => out.push(lock(pts.map(([th, y, off]) => on(th, mid.y - 0.121 + y / 1000, off / 1000)), { hold: 0.35, wide, twist: 0, hang: 3, lee: 0.3, ...o }));
  loose([[15, 171, 12], [20, 170, 19], [27, 157, 18], [34, 131, 13], [40, 100, 9]], 0.0036);
  loose([[21, 171, 12], [28, 168, 18], [36, 151, 15], [44, 124, 11], [51, 92, 8], [56, 70, 8]], 0.0042);
  loose([[12, 172, 12], [16, 171, 19], [20, 156, 18], [23, 134, 13]], 0.0021);
  loose([[-23, 171, 12], [-31, 167, 18], [-39, 148, 15], [-47, 121, 11], [-54, 92, 8]], 0.004);
  loose([[-17, 171, 12], [-23, 170, 18], [-29, 157, 17], [-36, 130, 12]], 0.0024);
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

/* his shoulder guards: a cap of hard leather from beside his neck out over the joint, and two lames under that down the arm. It is cut to him as he is
   once he has his own body, for an arm that hangs. See arch() in harness.js */
const GUARD = {
  path: [[0.152, 1.568], [0.172, 1.551], [0.205, 1.532], [0.245, 1.52], [0.285, 1.503], [0.32, 1.474], [0.345, 1.434], [0.357, 1.394]], front: 0.112, back: 0.112, z: -0.074,
  deep: through([[0, 0.03], [0.15, 0.055], [0.4, 0.09], [0.7, 0.095], [1, 0.08]]), wide: through([[0, 0.3], [0.05, 0.53], [0.15, 0.76], [0.4, 0.95], [0.7, 1], [1, 0.97]]),
};
/* The cap goes with the collarbone at his neck and more and more with the arm the further out it is, as his shoulder does itself, or that would come up through it when
   he lifts the arm or reaches across: with(x) is how far, x from the middle of him. The figure is put together with his arms straight out: lifts is where a point has to
   be then to be at p once the arm is down, by a turn of about 70 degrees */
const goes = (x) => mix(0.22, 0.8, ease(0.13, 0.3, abs(x)));
const lifts = (p, [x0, y0], turn = 1.22) => {
  let q = p;
  for (let i = 0; i < 12; i++) { const k = goes(q.x), c = 1 - k + k * cos(turn), s = k * sin(turn), d = c * c + s * s, x = p.x - x0, y = p.y - y0; q = q.clone().lerp(V(x0 + (c * x - s * y) / d, y0 + (s * x + c * y) / d, p.z), 0.6); }
  return q;
};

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
    const m = { russet: cloth(RUSSET), edge: cloth(0x43200f), leather: cloth(LEATHER, { matter: "leather" }), strap: cloth(STRAP, { matter: "leather" }), bronze: metal(BRONZE, { matter: "brass" }), boot: cloth(BOOT, { matter: "leather" }), sole: cloth(0x1f1511, { matter: "leather" }), lace: cloth(0x9a7a4e, { matter: "leather" }) };
    hands(parts, pale({ color: BARE }));
    const build = { size: 1.06, muscle: 1.15 }, bare = flesh(build, { skin: SKIN }), arm = arms(kit, build, (s) => pale({ map: bare(s < 0) }));

    /* the tunic, and his chest in the opening of it */
    tunic(kit, TRUNK, { cloth: cloth(0xffffff, { map: coarse({ field: RUSSET, foot: 0.9, seed: 6, folds: (x, w, h) => girt(x, w, h, { seed: 3 }) }) }), edge: m.edge, slit: 1.385, under: 1.128, bare: pale({ map: chest({ skin: SKIN, hair: "#5a2c18" }), color: 0xfefefe }) });
    for (const s of [1, -1]) armhole(kit, arm, s, { cloth: m.russet, edge: m.edge, from: -0.035, off: 0.002, lifts: 1, with: goes });
    /* a hide is tied about his hips over the skirt, fur outward, from the slit in front round by his left to behind his right hip. It is a part of the skirt and moves with it */
    const furs = { tones: ["#1e140e", "#382619", "#563c27", "#7d5d3c", "#a58457"] }, hangs = (map) => cloth(0xffffff, { matter: "suede", map, lining: 0x33231a, alphaTest: 0.5 });
    skirt(f, bones, TRUNK, { ink, lining: 0x33180c, legs: [0.195, 0.125], room: [0.014, 0.035], ahead: 0.045, long: 0.49, torn: true, map: coarse({ field: RUSSET, foot: 0.7, seed: 4, folds: (x, w, h) => hanging(x, w, h, { n: 13, seed: 8 }), draw: (x, w, h) => {
      x.fillStyle = "#2e1409"; x.fillRect(0, h - 74, w, 74); x.fillStyle = x.strokeStyle = "#a8794a"; x.fillRect(0, h - 78, w, 5); x.fillRect(0, h - 10, w, 10); x.scale(0.5, 1); vine(x, 0, h - 41, w * 2, 58);
    } }), over: { from: 0, to: 0.6, deep: 0.62, off: 0.009, material: hangs(furry({ ...furs, seed: 3, foot: (u) => 0.62 + 0.18 * bump(u - 0.62, 0.3) - 0.1 * ease(0.2, 0, u) })) } });
    trousers(legs, kit, cloth(TROUSERS, { normalMap: legs.material.normalMap, normalScale: 1.2 }), { high: 1.02, full: [1, 1.7, 1.6, 1.5] });

    /* his belt, wide and dark */
    const wide = belt(kit, TRUNK, 1.128, 1.03, m.leather, { off: 0.02, edge: m.strap, seam: 0.3 });
    buckle(f, wide, m.bronze, { wide: 0.074, high: 0.074, r: 0.0065 });

    /* a harness of two straps that cross on his chest and his back, with a bronze disc where they meet. They go well down behind the belt, or their ends would show when he bends */
    for (const s of [1, -1]) strapped(kit, TRUNK, [[-s * 1.24, 1.085, 0.004], [-s * 1.0, 1.13, 0.012], [-s * 0.62, 1.2, 0.014], [0, 1.315, 0.016 + (s > 0 ? 0.003 : 0)], [s * 0.62, 1.425, 0.016], [s * 0.95, 1.49, 0.014], [s * 1.7, 1.512, 0.012], [s * 2.35, 1.47, 0.013], [s * 2.75, 1.38, 0.013], [PI * s, 1.29, 0.013 + (s > 0 ? 0.003 : 0)], [s * (2 * PI - 2.65), 1.2, 0.013], [s * (2 * PI - 2.2), 1.13, 0.012], [s * (2 * PI - 1.91), 1.085, 0.004]], m.strap, { wide: 0.04, n: 90, edge: m.leather, nails: m.bronze, under: 1.128 });
    for (const back of [0, 1]) { const p = back ? TRUNK(PI, 1.29, 0.022) : TRUNK(0, 1.315, 0.025), disc = new THREE.Group(); disc.add(lathe([[0.0002, 0.013], [0.012, 0.011], [0.016, 0.006], [0.026, 0.0075], [0.034, 0.003], [0.036, -0.004]], m.bronze, 28), new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0045, 7, 30).rotateX(PI / 2), m.bronze)); disc.rotation.x = back ? -PI / 2 : PI / 2; f.bolt("spine_03", disc, p.x, p.y, p.z); }

    /* and one more piece of it hangs before him, over the slit */
    const flap = (u, v) => { const th = mix(-0.5, 0.42, u), y = mix(1.05, 0.83, v), far = ease(1.05, 0.79, y); return TRUNK(th, y, 0.03 + 0.05 * pow(far, 0.8)); }, fur = ink({ kind: "hair", loose: true, color: FUR, shade: 0x54404a }), down = V(0, -1, 0);
    wear(flap, (u, v) => { const { x, y } = flap(u, v), k = 0.5 * ease(0.97, 0.8, y) * ease(0.02, 0.17, abs(x)); return [["pelvis", 1 - k], [x > 0 ? "thigh_l" : "thigh_r", k]]; }, hangs(furry({ ...furs, seed: 8, w: 512, h: 384, n: 18, rows: 7, foot: (u) => 0.76 - 0.5 * (u - 0.5) ** 2 })), { nu: 16, nv: 10, thick: 0.004 });

    /* on his right side, that the hide leaves free, a pouch and a knife */
    { const p = TRUNK(-0.85, 1.0, 0.026), bag = pouch(m.leather, m.strap, m.bronze); bag.rotation.set(-0.1, -0.85, 0, "YXZ"); f.bolt("pelvis", bag, p.x, p.y, p.z); const q = TRUNK(-1.62, 1.03, 0.034), k = knife(m.strap, cloth(0x6b4a2c, { matter: "wood" }), m.bronze, 0.21); k.rotation.set(0.1, -1.62 + PI / 2, 0.16, "YXZ"); f.bolt("pelvis", k, q.x, q.y, q.z); }

    /* shoulder guards */
    const A = f.anatomy, [sx] = A.B.shoulder, over = arch(GUARD);
    const tooling = cloth(LEATHER, { matter: "leather", gild: gilding((x, w, h) => {
      tooled(x, w * 0.5, h * 0.6, h * 0.15, 1); for (const d of [1, -1]) tooled(x, w * (0.5 + d * 0.29), h * 0.55, h * 0.105, 1);
      vine(x, w * 0.06, h * 0.87, w * 0.88, h * 0.085);
    }, 1024), gilt: 0x7d5532 });
    const guard = [
      [plate((u, v) => lifts(over(u, v), A.B.shoulder), { mat: tooling, trim: m.bronze, nu: 40, nv: 24, bead: 0.0062, thick: 0.009 }), (s) => (x) => [[`clavicle_${s}`, 1 - goes(x)], [`upperarm_${s}`, goes(x)]]],
      ...[1, 0].map((k) => [plate((u, v) => { const th = mix(-1, 1, u) * (k ? 2.05 : 1.72), a = abs(th); return A.on("arm", th, sx + 0.046 + (k + v * 1.4) * 0.037 + 0.008 * v * bump(a, 0.6), (0.008 + 0.012 * v) * ease(2.2, 1.6, a) + 0.002 * (1 - k)); }, { mat: m.leather, trim: m.bronze, edge: "foot", nu: 34, nv: 6, bead: 0.0052, thick: 0.007 }), (s) => [[`upperarm_${s}`, k ? 1 : 0.85], [`clavicle_${s}`, k ? 0 : 0.15]]]),
    ];
    for (const s of ["l", "r"]) for (const [p, by] of guard) { const o = new THREE.Group(); o.add(p.clone()); if (s === "r") o.scale.x = -1; o.userData.cut = true; const how = by(s); o.userData.share = how.call ? how : () => how; f.bolt(`clavicle_${s}`, o); }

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
    const grows = growth({ fit, line: LINE });
    f.bolt("Head", grows.shell(under));
    const collar = { y: 1.47, z: -0.03, h: 0.05 };
    f.cloths.push(f.hair = new Hair({ bone: bones.Head, neck: bones.neck_01, collar, face, material: red, locks: tied(grows), skull: fit.skull }));
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0055, 8, 20), m.strap); tie.rotation.x = 0.25; const knot = grows.lay(KNOT.clone(), 0.017); f.bolt("Head", tie, knot.x, knot.y, knot.z - 0.004);
    /* and his chops: from the hair before the ear down to the corner of the jaw and forward along it, with the chin and the lip bare */
    const FRONT = 0.6, grown = beard({ at: spot, face, mood: moods.calm, seed: 11, moustache: 0, front: FRONT, n: 420, fat: 0.0115, long: 0.044, tufts: 6, gather: 0.1, wave: 0.0012, wide: [0.002, 0.0042], flare: 0.5, hang: (a) => mix(0.008, 0.026, ease(0.62, 1.1, a)),
      upper: [[0, 0], [FRONT, -2], [0.78, 13], [0.95, 30], [1.08, 50], [1.17, 78], [1.22, 100], [1.28, 114], [1.75, 115]],
      lower: [[0, -14], [0.5, -12], [0.8, -8], [1.1, -1], [1.4, 12], [1.6, 28], [1.75, 48]] });
    for (const s of [1, -1]) f.bolt("Head", grown.shell(under, 0.0022, { from: () => (s > 0 ? FRONT : -1.68), to: () => (s > 0 ? 1.68 : -FRONT), nu: 36 }));
    f.bolt("Head", crop({ bone: bones.Head, neck: bones.neck_01, material: red, locks: grown.locks }));

    /* his axe */
    const etched = (flip) => gilding((x, w, h) => { if (flip) { x.translate(w, 0); x.scale(-1, 1); } x.fillRect(w * 0.79, 0, 4, h); x.save(); x.translate(w * 0.69, h); x.rotate(-PI / 2); vine(x, h * 0.03, 0, h * 0.94, w * 0.125); x.restore(); x.fillRect(w * 0.585, 0, 4, h); }, 1024);
    const gear = { wood: cloth(WOOD, { matter: "wood" }), grip: m.strap, iron: metal(0x55575e), blade: metal(IRON, { matter: "blade", gild: etched(true), gilt: 0x2d2a30 }), blade2: metal(IRON, { matter: "blade", gild: etched(false), gilt: 0x2d2a30 }) };
    const make = () => axe(gear, { haft: [-0.2, 0.6, 0.0155], head: 0.5, out: 0.165, top: [[0, 0.034], [0.4, 0.04], [1, 0.082]], foot: [[0, -0.034], [0.28, -0.036], [0.55, -0.075], [1, -0.165]], bow: 0.026, poll: 0.026, bend: 0.012 });
    f.arm(make(), { edge: 1, turns: true });
    f.reach = [[0, 0.32, 0.03], [0, 0.56, 0.16]];
    f.gear = () => { const g = new THREE.Group(); for (const [one] of guard) { const p = one.clone(); p.position.set(-0.2, -1.45, 0.06); g.add(p); } const b = loose(worn[0][0], cuffs, m.bronze); b.children[0].applyMatrix4(new THREE.Matrix4().makeRotationZ(-PI / 2)); return { axe: make(), guard: g, bracer: b }; };      // by themselves, for his sheet
      },
};
