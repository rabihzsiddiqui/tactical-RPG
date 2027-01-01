/* The two Brigands. They wear the crimson of Garrick's army, but what they
   have on is worn out, patched and torn, and bound up with whatever was to
   hand. One is short, with a belly like a barrel, a jaw twice as wide as his
   brow, a few bad teeth and one tuft of hair on a shaved head. The other is
   tall and bony, with long tangled hair, and has lost an ear. What they have in common with Doran is in rough.js.
   fighter.js has them in its WARDROBE. */

import * as THREE from "three";
import { plate, sheet } from "./armour.js";
import { bespoke, boots, linen, wound } from "./bespoke.js";
import { girt, hanging } from "./drapery.js";
import { MOODS, carve, fitted, neck, through } from "./face.js";
import { NAPE, breadth, eyes, jawline, profile, man } from "./features.js";
import { growth, hairline } from "./growth.js";
import { CAP, Hair, SKULL, bodyOf, cap, crop } from "./hair.js";
import { whole } from "./ink.js";
import { tailor } from "./nessa.js";
import { briar, canvas, gilding, seeded, texture } from "./ornament.js";
import { arms, axe, beard, belt, buckle, bump, chest, clasp, coarse, ease, flesh, hands, knife, locksOf, loose, mix, pelt, rooted, skirt, strapped, trousers, trunkOf, tunic, upright } from "./rough.js";

const { PI, abs, cos, floor, hypot, max, min, sin } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const CRIMSON = 0x4f141a, HEM = 0x2c0b10, LEATHER = 0x35231a, STRAP = 0x21150f, TROUSERS = 0x2f2622, WOOD = 0x4a3222, IRON = 0x54545a, SOLE = 0x17100d;

/* ------------------------------------------------------- what both have */

/* bare iron that has been left out in the rain. streaks run from the haft out, u, to the edge */
const rusted = (seed, much = 1) => texture(canvas(512, 512, (x, w, h) => {
  const rnd = seeded(seed);
  x.fillStyle = "#5d5c60"; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 150 * much; i++) {
    const cx = rnd() * w, cy = rnd() * h, r = 6 + rnd() * rnd() * 60, g = x.createRadialGradient(cx, cy, 0, cx, cy, r), c = rnd() > 0.45 ? "110,52,24" : "66,32,20";
    g.addColorStop(0, `rgba(${c},0.75)`); g.addColorStop(0.7, `rgba(${c},0.4)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  for (let i = 0; i < 260; i++) { x.fillStyle = rnd() > 0.5 ? "rgba(30,16,12,0.7)" : "rgba(150,82,40,0.6)"; x.beginPath(); x.arc(rnd() * w, rnd() * h, 0.8 + rnd() * 2.4, 0, 7); x.fill(); }
}));

/* a scrap of cloth sewn on over a knee. The trousers are the kit's, so it lies on whatever of them is near */
function patch({ wear }, legs, S, mat, { x, y, z, wide, high, tilt = 0 }) {
  const n = legs.geometry.attributes.position.count, s = S === "l" ? 1 : -1, near = [], p = V(0, 0, 0);
  for (let i = 0; i < n; i++) { legs.getVertexPosition(i, p); if (p.x * s > 0) near.push([Math.atan2(p.x - x * s, p.z - z), p.y, hypot(p.x - x * s, p.z - z)]); }
  const lie = (th, h) => { let sum = 0, all = 0; for (const [a, b, r] of near) { const k = Math.exp(-(((a - th) / 0.45) ** 2) - ((b - h) / 0.045) ** 2); sum += k * r; all += k; } return all ? sum / all : 0.07; };
  const on = (u, v) => { const a = (u - 0.5) * wide, b = (0.5 - v) * high, th = a * cos(tilt) + (b / 0.075) * sin(tilt), h = y + b * cos(tilt) - a * 0.075 * sin(tilt), r = lie(th, h) + 0.005; return V(x * s + sin(th) * r, h, z + cos(th) * r); };
  wear(on, (u, v) => { const k = ease(0.5, 0.58, on(0.5, v).y); return [[`thigh_${S}`, k], [`calf_${S}`, 1 - k]]; }, mat, { nu: 12, nv: 12, thick: 0.0015 });
}
const scrap = (color, thread = "#a08a6c") => texture(canvas(256, 256, (x, w, h) => {
  const rnd = seeded(8);
  x.fillStyle = color; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.fillStyle = rnd() > 0.5 ? "rgba(255,225,200,0.04)" : "rgba(0,0,0,0.12)"; x.fillRect(rnd() * w, rnd() * h, rnd() * 60, 2); }
  x.strokeStyle = thread; x.lineWidth = 7; x.lineCap = "round";
  for (let i = 0; i < 9; i++) for (const e of [0, 1]) { const t = (i + 0.5) / 9 * w, d = e ? w - 14 : 14, j = (rnd() - 0.5) * 10; x.beginPath(); x.moveTo(t, d - 13); x.lineTo(t + j, d + 13); x.stroke(); x.beginPath(); x.moveTo(d - 13, t); x.lineTo(d + 13, t + j); x.stroke(); }
}));

/* low shoes, and rags wound round his legs from there to the knee and tied. n: how many turns of them */
function shod(f, bones, m, { n, seed, tie = [0.066, 0.078], step = 0.006, off = 0.003, ...shoe }) {
  const own = bespoke(f, bones), { knee } = own.B;
  boots(own, { mat: m.leather, under: m.sole, top: 0.138, off: 0.008, cuff: m.strap, cuffs: 0.0036, ...shoe });
  for (const s of [1, -1]) {
    const S = s > 0 ? "l" : "r", on = (th, y, out) => own.leg(s, th * s, y, out), shank = () => [[`calf_${S}`, 1]];
    wound(own, on, shank, m.rag, { from: knee - 0.045, to: 0.12, n, step, off, wild: 0.75, lean: 0.016, seed: seed + s, turn: s });
    for (const [i, low] of tie.entries()) own.cord(Array.from({ length: 22 }, (_, k) => { const th = k / 22 * 2 * PI; return on(th, knee - low + 0.008 * sin(th * (2 + i)), off + step + 0.004); }), Array(22).fill(shank()), 0.0046, m.strap, { closed: true, n: 40 });
  }
}

/* thorns scratched into leather with the point of a knife */
const thorned = (n, tall) => gilding((x, w, h) => { for (const [y, d] of [[0.3, 0], [0.68, 0.5]]) for (let i = 0; i < n; i++) briar(x, w * (i + d + 0.03) / n, h * y, 0.1 * (i % 2 ? -1 : 1), w * 0.9 / n, h * tall, i % 2 ? -1 : 1); }, 1024);

/* round-headed iron nails over a belt, on(u, v). roots: where on it each point of them is */
function studs(on, { rows, n, r = 0.0062, clear = 0 }) {
  const pos = [], idx = [], uv = [], roots = [], e = 0.004, A = 9, B = 3;
  for (const v of rows) for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n; if (abs(u - 0.5) < clear) continue;
    const p = on(u, v), across = on(u + e, v).sub(on(u - e, v)).normalize(), down = on(u, v + 0.05).sub(on(u, v - 0.05)).normalize(), out = across.clone().cross(down).normalize(), b = pos.length / 3;
    if (out.dot(V(p.x, 0, p.z)) < 0) out.negate();
    for (let j = 0; j <= B; j++) for (let k = 0; k < A; k++) { const a = k / A * 2 * PI, t = j / B * PI / 2, q = p.clone().addScaledVector(across, cos(a) * cos(t) * r).addScaledVector(down, sin(a) * cos(t) * r).addScaledVector(out, sin(t) * r * 0.75); pos.push(q.x, q.y, q.z); uv.push(k / A, j / B); roots.push([u, v]); }
    for (let j = 0; j < B; j++) for (let k = 0; k < A; k++) { const a = b + j * A + k, c = b + j * A + (k + 1) % A; idx.push(a, a + A, c, c, a + A, c + A); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const P = g.attributes.normal, d = V(0, 0, 0); d.fromBufferAttribute(P, B * A); const o = V(pos[B * A * 3], 0, pos[B * A * 3 + 2]); if (d.dot(o) < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k], idx[k + 1]] = [idx[k + 1], idx[k]]; g.setIndex(idx); g.computeVertexNormals(); }
  return { g, roots };
}

/* ------------------------------------------------------------- the heavy one */

const SKIN = "#a9745a", BARE = 0xa9745a, BLACK = 0x2b2126;
const TRUNK = trunkOf({
  wide: [[0.76, 0.205], [0.86, 0.212], [0.96, 0.216], [1.06, 0.224], [1.14, 0.226], [1.22, 0.22], [1.32, 0.207], [1.4, 0.197], [1.45, 0.182], [1.49, 0.152], [1.53, 0.108], [1.58, 0.075]],
  front: [[0.76, 0.165], [0.86, 0.175], [0.96, 0.2], [1.04, 0.236], [1.12, 0.256], [1.2, 0.248], [1.28, 0.216], [1.36, 0.18], [1.42, 0.154], [1.47, 0.124], [1.51, 0.096], [1.55, 0.078], [1.58, 0.068]],
  back: [[0.76, 0.16], [0.86, 0.168], [0.96, 0.156], [1.06, 0.144], [1.16, 0.142], [1.28, 0.153], [1.4, 0.16], [1.46, 0.146], [1.5, 0.12], [1.54, 0.098], [1.58, 0.08]],
  z: [[0.88, -0.03], [1.0, -0.02], [1.1, -0.006], [1.2, 0], [1.34, -0.01], [1.46, -0.034], [1.56, -0.04]],
  n: 2.15,
});

/* his belly stands so far out from his spine that it has to go with more of it at once, or it would fold over whenever he leans */
const STOUT = [["pelvis", 0.96, 1.16], ["spine_01", 1.04, 1.3], ["spine_02", 1.14, 1.44], ["spine_03", 1.5, 1.58], ["neck_01", 9, 10]];

/* a head like a pear: next to nothing above the eyes, and wider and wider from there down. His cheeks hang over the corners
   of his jaw and push his eyes into slits, there is a second chin under the first, his nose is a snout with the nostrils to the front, and
   his mouth goes from ear to ear, with what teeth he has left standing in it as they like */
const { calm: dull, lowered: closed, fierce: raging } = eyes({
  inner: [20, 94], outer: [44.8, 98], top: 4.4, low: 2.4, peak: 0.42, sag: 0.5, square: 0.6, ink: [1.1, 2.4, 2.6], wing: [4, 1.4], fold: 0, iris: 5, tall: 1.28, inward: 0, under: 1.2, veil: 0.6,
  brow: [[6, 102.4, 1.2], [9.6, 103.4, 4.4], [17.6, 106.4, 5.6], [28.4, 111, 5], [38.4, 115, 3.4], [45.6, 116.4, 1.8], [52, 114.6, 0.2]],
  fierce: { top: 5.8, low: 3, iris: 4.3, veil: 0, ink: [0.8, 2, 2.2] },
});
const broad = {
  size: [1.28, 1.04, 0.84, 1.08], skull: [118, -4, 62, 68, 88], back: [94, -43, 60, 62, 62],
  wide: breadth({ chin: 1.64, jaw: 1.15, cheek: 0.955, temple: 0.81 }), fore: profile({ chin: 7, mouth: 7, eyes: 2, brow: 4, top: -12 }), jawline: jawline({ ear: 8, chin: 4, corner: 0.4 }), cheek: [38, 66, 56, 26, 25, 32],
  jowl: [46, 12, 42, 27.5, 33, 38], dewlap: [-24.5, 50, 47, 18.5, 43], ridge: [12.5, 108, 90], temple: [45, 112, 64],
  nose: through([[40, 113], [45, 116], [50, 118], [55, 118], [60, 115], [66, 110.8], [74, 106.8], [84, 103.6], [94, 101.4], [104, 98.6], [111, 95.4], [118, 92]]), bulb: 12, snub: 106, drop: -4,
  wall: through([[42, 0.78], [56, 0.95], [80, 1.4], [100, 1.4]]), keel: through([[94, 43], [101, 44.6], [107, 47], [113, 50], [118, 54.4], [122, 59]]), wings: 18.8, flank: 1.4, bridge: 0.9, socket: [30.5, 97.5, 103, 20, 10, 17], deepset: -1.5,
  bald: true, hues: ["#0f0806", "#4e2612", "#b0682e"], white: "#e9dcc4", ear: { big: 1.08, low: 4, off: 26 },
  hand: man({
    lashes: [1, 2.6, 1], socket: 0.9, feather: 4, snout: true, bag: 0.9, glints: 1, tone: [0.7, 0.54, 0.48],
    stubble: { colour: "#34202c", up: [[0, 9], [8, 12], [17, 19], [27, 24], [37, 24], [46, 31], [54, 48], [60.5, 70], [67, 90], [73, 97]], low: [[73, -4], [61, -9], [46, -15.4], [26, -19], [0, -20]], lip: [27, 36, 42.6] },
    cheek: [[90, 164, 1], [66, 149], [53, 131], [52.6, 112], [53.8, 101], [53.4, 91], [50.8, 81], [44.6, 73, 1], [49, 60], [51, 45], [49, 28], [42, 12], [32, -1], [22, -11, 1], [15, -24]],
    nose: [[7.2, 107, 1], [5, 97], [3.4, 82], [2.6, 68], [3.4, 57], [6, 50, 1], [12, 45], [22, 41, 1], [19, 50], [15.6, 57], [12, 67], [11, 77], [12.4, 87], [17, 93, 1], [13, 101]],
    hatch: [[52, 82, -14, -7, 5, -1.2, -3.2, 0.5], [6.8, 98, -0.4, -13, 3, 2.4, -1.4, 0.46]],
    lines: [[[2, 123, 0.1], [18, 126.6, 0.8], [34, 124.8, 0.7], [45, 119.6, 0.1]], [[4, 106, 0.1], [4.8, 112, 0.9], [7.2, 119, 0.1]], [[23, 62, 0.1], [31.6, 54, 1.1], [37, 41, 1.2], [38, 27, 0.9], [34.4, 15, 0.1]], [[0, -20.2, 1.1], [16, -20, 1.15], [34, -18.2, 1], [48, -14.4, 0.7], [58, -9.6, 0.1]]],
  }),
  age: [[[21.4, 87.6, 0.2], [32, 84.6, 0.7], [43.6, 88.4, 0.2]], [[24, 82, 0.1], [34, 79.6, 0.55], [42.6, 82.4, 0.1]], [[48, 99, 0.1], [53.4, 102, 0.5], [58, 106, 0.1]], [[48.6, 95.6, 0.1], [54.4, 95.4, 0.5], [58.8, 97, 0.1]]],
};
const chops = [[[0, 33.6, 100], [24, 32.6, 83], 3.8, 1], [[0, 21.6, 101.6], [22.4, 27.4, 83.6], 5, 1.2]];
const glower = {
  calm: {
    ...MOODS.calm, ...broad, ...dull, lips: chops, corner: 28.6,
    gape: [through([[0, 32], [8, 31.6], [18, 32.8], [24, 35.6], [28.6, 40]]), through([[0, 21.6], [8, 22], [18, 25.8], [24, 32], [28.6, 39.4]])],
    teeth: { upper: [[-0.66, -0.44, 3.8], [-0.42, -0.2, 4.6], [0.14, 0.4, 5], [0.42, 0.62, 3.6]], lower: [[-0.24, -0.04, 3.4], [-0.02, 0.2, 3.2], [0.22, 0.4, 2.8]], tusks: [[0.56, 2.8, 12], [-0.46, 2.4, 9]] },
  },
  lowered: { ...MOODS.lowered, ...broad, ...closed, lips: [[[0, 32, 99.6], [22.4, 25.4, 82], 3.4, 0.8], [[0, 23.8, 101.4], [20.6, 23.4, 83], 5, 1]], parting: through([[0, 28.4], [7, 28.8], [16, 27.4], [25, 23]]), mouth: 27 },
  fierce: {
    ...MOODS.fierce, ...broad, ...raging, jaw: 14, corner: 27,
    lips: [[[0, 38, 100.4], [24, 30, 81.6], 3.6, 1], [[0, 7, 97.6], [22.4, 17, 80.6], 4.8, 1.2]],
    gape: [through([[0, 34.6], [7, 35.6], [16, 34.6], [22.4, 31.4], [27, 25.6]]), through([[0, 9.6], [9, 10], [18, 13.4], [27, 24.8]])],
    teeth: { upper: [[-0.72, -0.46, 5], [-0.44, -0.22, 6.6], [0.14, 0.42, 7.4], [0.44, 0.64, 5]], lower: [[-0.3, -0.1, 4], [-0.08, 0.14, 4.4], [0.16, 0.34, 3.6]], tusks: [[0.56, 3, 12.5], [-0.5, 2.6, 9.5]], tongue: 0.5 },
  },
};

/* what is left of his hair after shaving: a shadow on the skin, down before the ears to his stubble, that thins out toward its edge */
const SHORN = hairline([[0, 200], [12, 200], [22, 186], [31, 172.5], [40, 164.5], [48, 151], [55, 137], [61, 124], [67, 109], [72, 97]], { ear: broad.ear, low: 88, nape: 44 });
const shaved = (shade, { up, edge }) => texture(canvas(1024, 512, (x, w, h) => {
  const rnd = seeded(12), ends = Array.from({ length: 97 }, (_, i) => { const th = i * 3.75 - 180; return (0.5 - up(th, edge(th)) / PI) * h; });
  x.fillStyle = shade; x.fillRect(0, 0, w, h);
  x.strokeStyle = SKIN; x.lineJoin = "round"; x.globalAlpha = 0.24; x.beginPath(); ends.forEach((y, i) => x.lineTo(i / 96 * w, y));
  for (let k = 1; k <= 8; k++) { x.lineWidth = 4.5 * k; x.stroke(); }
  for (let i = 0; i < 30000; i++) {
    const a = rnd() * w, b = rnd() * h, k = a / w * 96, j = min(95, floor(k)), deep = mix(ends[j], ends[j + 1], k - j) - b;      // how far in from the edge
    x.globalAlpha = 0.5 * ease(-2, 20, deep) * (0.6 + 0.4 * rnd()); x.fillStyle = rnd() > 0.3 ? "#18101a" : "#96644f"; x.fillRect(a, b, 0.9 + rnd() * 0.5, 1.1 + rnd() * 1.3);
  }
}));

/* the tuft on his crown: drawn together from all round it, bound with a strip of hide, and out of that every way. Gives back where it is bound, and which way it stands */
function topknot({ mid, over, lay }) {
  const { any, lock } = locksOf(31), out = [], top = over(180, 1.5, 0), way = top.clone().sub(mid).normalize(), foot = lay(top.clone(), -0.005), knot = foot.clone().addScaledVector(way, 0.018), a = V(1, 0, 0), b = way.clone().cross(a).normalize();
  for (let i = 0; i < 58; i++) {
    const th = any(0, 2 * PI), r = 0.0095 * Math.sqrt(any(0, 1)), x = cos(th) * r, z = sin(th) * r, long = any(0.05, 0.088), fan = any(1.6, 4.4), root = knot.clone().addScaledVector(a, x).addScaledVector(b, z);
    out.push(lock([0, 0.25, 0.5, 0.75, 1].map((t) => root.clone().addScaledVector(way, long * (t - 0.42 * t * t)).addScaledVector(a, x * fan * t).addScaledVector(V(0, -0.35, -1), (0.012 + long * 0.55) * t * t + z * fan * 0.4 * t)), { hold: 1, wide: any(0.003, 0.0062) }));
  }
  return { locks: out, foot, knot, way };
}

export const brigand = {
  skin: BARE, skinShade: 0x5c3038,
  dye: { cloth: CRIMSON, leather: LEATHER, metal: IRON },
  build: [1.21, 0.93, 1.21], head: 1.2,
  thick: { hand: 1.12, thigh: 1.12, calf: 1.08, foot: 1.04, neck: 1.22 },
  // legs wide, the axe low at his side, and an open hand held out: come on, then
  stance: { from: "Spell_Simple_Idle_Loop", grip: "Sword_Idle", turn: 0.4, arm: {
    upperarm_r: [-0.1034, 0.7526, -0.5579, -0.334], lowerarm_r: [0.347, 0.1244, 0.0465, 0.9284], hand_r: [-0.1378, 0.1062, 0.1657, 0.9707],
    upperarm_l: [-0.3016, 0.3935, -0.3749, 0.7834], lowerarm_l: [0.62, 0.042, 0.0333, 0.7827], hand_l: [0, 0.0536, 0, 0.9986],
  } },
  carry: { Walk_Loop: { upperarm_r: [0.2999, 0.2158, -0.5582, -0.7429], lowerarm_r: [0.7913, 0.1753, 0.2657, 0.522], hand_r: [0.0434, 0.3192, 0.0361, 0.946] } },
  // the axe upright by his face
  brace: { arm: { upperarm_r: [-0.2086, 0.5136, -0.753, -0.3545], lowerarm_r: [0.6406, 0.0916, 0.0774, 0.7583], hand_r: [0.2038, -0.0008, -0.4065, 0.8907] }, lean: 0.1, twist: 0.1 },
  chin: -0.12,
  dress(f, { ink, legs, parts, bones }) {
    for (const [n, o] of Object.entries(parts)) if (!/_Legs$|_Arms_[12]$/.test(n)) o.visible = false;
    const kit = tailor(f, bones), { at, hem } = kit, cloth = (color, o = {}) => ink({ kind: "cloth", color, ...o }), metal = (color, o = {}) => ink({ kind: "metal", matter: "rust", lit: true, color, gloss: 0.7, ...o }), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const m = { crimson: cloth(CRIMSON), edge: cloth(HEM), leather: cloth(LEATHER, { matter: "leather" }), strap: cloth(STRAP, { matter: "leather" }), sole: cloth(SOLE, { matter: "leather" }), rag: cloth(0xffffff, { map: linen({ field: "#6b5a46", dark: "#43362b", seed: 21 }) }), iron: metal(0xffffff, { map: rusted(4) }) };
    hands(parts, pale({ color: BARE }));
    const build = { size: 1.2, muscle: 0.8 }, bare = flesh(build, { skin: SKIN }), arm = arms(kit, build, (s) => pale({ map: bare(s < 0) }));

    /* a tunic with nothing left of its sleeves, stretched over his belly */
    const breast = pale({ map: chest({ skin: SKIN, slit: 1.4, hair: "#17121a" }), color: 0xfefefe });
    tunic(kit, TRUNK, { cloth: cloth(0xffffff, { map: coarse({ field: CRIMSON, foot: 0.85, seed: 2, folds: (x, w, h) => girt(x, w, h, { seed: 5, n: 13 }) }) }), edge: m.edge, slit: 1.4, throat: 0.7, belt: 0.98, spine: STOUT, sink: 0.045, bare: breast });
    skirt(f, bones, TRUNK, { ink, lining: 0x2a0a0e, top: 0.948, long: 0.393, flare: 0.4, open: -0.1, torn: true, legs: [0.13, 0.12], map: coarse({ field: CRIMSON, foot: 0.55, seed: 7, folds: (x, w, h) => hanging(x, w, h, { n: 12, seed: 4 }), frayed: 0.075, rents: [[0.14, 0.02, 0.4], [0.62, 0.016, 0.3], [0.9, 0.014, 0.22]], patches: [[0.25, 0.42, 0.075, 0.24, "#4a3a30"], [0.76, 0.5, 0.06, 0.2, "#3a2228"]] }) });
    trousers(legs, kit, cloth(TROUSERS, { normalMap: legs.material.normalMap, normalScale: 1.2 }), { low: 0.44 });
    patch(kit, legs, "l", cloth(0xffffff, { map: scrap("#57442f") }), { x: 0.1, y: 0.525, z: 0.0, wide: 1.25, high: 0.1, tilt: 0.12 });

    /* his belt, as wide as two hands and set with nails, under the belly */
    const share = (u, v) => upright(min(1.05, wide(u, v).y), STOUT), wide = belt(kit, TRUNK, 1.055, 0.93, m.leather, { off: 0.018, edge: m.strap, sag: 0.03, spine: STOUT, seam: 0.68 });
    const nails = studs(wide, { rows: [0.2, 0.8], n: 34, clear: 0.055 }), big = { wide: 0.085, high: 0.095, r: 0.008 };
    kit.bind(nails.g.clone(), (i) => share(...nails.roots[i]), m.iron);
    buckle(f, wide, m.iron, big);

    /* one shoulder of iron that he took off somebody, riveted in three pieces, and the strap across him that holds it. Its two ends meet under that */
    strapped(kit, TRUNK, [[-1.0, 1.5, 0.012], [-1.7, 1.515, 0.012], [-2.4, 1.47, 0.012], [-2.9, 1.39, 0.012], [-3.5, 1.3, 0.012], [-4.2, 1.21, 0.012], [-4.8, 1.17, 0.012], [-5.3, 1.2, 0.012], [-5.83, 1.29, 0.014], [-6.38, 1.38, 0.015], [-6.88, 1.455, 0.014]], m.strap, { wide: 0.046, n: 90, edge: m.leather, nails: m.iron, spine: STOUT, closed: true });
    const shoulder = metal(0xffffff, { map: rusted(6, 0.7), wash: 0.022, sheen: 0.45 }), cap = (k) => (u, v) => { const th = -(u * 2 * PI - PI / 2), ph = mix([0.02, 0.95, 1.3][k], [1.12, 1.45, 1.78][k], v), out = -sin(th), size = 1 + 0.05 * k, x = sin(ph) * sin(th) * mix(0.095, 0.116, 0.5 + 0.5 * out) * size, y = cos(ph) * 0.1 * size - 0.02 * k, z = sin(ph) * cos(th) * 0.122 * size, lean = 0.55; return V(-0.186 + x * cos(lean) - y * sin(lean), 1.45 + y * cos(lean) + x * sin(lean), -0.055 + z); };
    for (const k of [2, 1, 0]) {
      f.bolt("clavicle_r", plate(cap(k), { mat: shoulder, trim: m.iron, edge: "foot", nu: 50, nv: k ? 8 : 16, bead: 0.0058, thick: 0.008 }));
      for (let i = 0; i < 9; i++) { const p = cap(k)((i + 0.5) / 9, 0.8), o = new THREE.Mesh(new THREE.SphereGeometry(k ? 0.0066 : 0.0078, 8, 6), m.iron), c = cap(k)((i + 0.5) / 9, 0.6).sub(V(-0.186, 1.45, -0.055)).normalize(); f.bolt("clavicle_r", o, ...p.addScaledVector(c, 0.005).toArray()); }
    }
    // two knives at his belt, for when the axe is stuck in something
    for (const [th, tip] of [[1.0, 0.18], [1.3, 0.06]]) { const p = TRUNK(th, 0.955, 0.034), k = knife(m.strap, cloth(WOOD), m.iron, 0.17); k.rotation.set(0.12, th - PI / 2, tip, "YXZ"); f.bolt("pelvis", k, p.x, p.y, p.z); }

    const scored = cloth(LEATHER, { matter: "leather", gild: thorned(2, 0.2), gilt: 0x6e563c }), cuffs = [1, -1].map((s) => arm.wrap(s, 0.33, 0.476, (u, v) => 0.006 + 0.003 * ease(0.15, 0, v), scored, { nu: 40, nv: 16, thick: 0.005 }));
    for (const [on, by] of cuffs) for (const v of [0, 1]) hem(on, by, v, 0.0045, m.strap, { n: 40, round: true });

    shod(f, bones, m, { n: 7, seed: 4, long: 0.285, wide: 0.053, toe: 3 });

    /* his head */
    const spot = at("Head"), { head, face } = carve({ at: spot, skin: SKIN, ink: "#120d10", moods: glower, make: (map, crease) => pale({ map, crease }) });
    const throat = rooted(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: spot, make: (map) => pale({ map }), skin: "#a16c53", nape: 0.026, girth: 1.18, of: head, thick: f.thick.neck }), at("neck_01"));
    f.rig.add(throat);
    // and it goes over into his chest without a line between them
    const front = f.rig.children.find((o) => o.material === breast), { attributes: { position: { count } } } = front.geometry;
    Object.assign(front.userData, { as: throat.userData.as, plain: true }); front.geometry.setAttribute("part", new THREE.BufferAttribute(new Float32Array(count).fill(head.id % 1000), 1));
    const fit = fitted(glower.calm, spot, SKULL), shorn = growth({ fit, line: SHORN, thick: 0 });
    head.add(shorn.shell(whole(pale({ map: shaved("#7a5748", shorn) }), 0.8), 88, 18));      // as light or as dark as the face under it
    for (const o of head.children) if (o.userData.mood || o.userData.grown) o.userData.as = face.id;      // no line between the two
    f.bolt("Head", head);
    // and what he left standing: a tuft on his crown
    const black = ink({ kind: "hair", loose: true, color: BLACK, shade: 0x3a3040 }), { locks, foot, knot, way } = topknot(shorn), stand = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way);
    f.bolt("Head", crop({ bone: bones.Head, neck: bones.neck_01, material: black, locks, skull: fit.skull }));
    const base = new THREE.LatheGeometry([[0.0205, 0], [0.0188, 0.005], [0.0164, 0.0095], [0.0142, 0.014], [0.0122, 0.019], [0.0114, 0.025]].map(([r, y]) => new THREE.Vector2(r, y)), 26);
    for (const [g, mat, p] of [[base, black, foot], [new THREE.CylinderGeometry(0.0132, 0.0148, 0.011, 16, 1), m.strap, knot]]) { const o = new THREE.Mesh(g, mat); o.quaternion.copy(stand); f.bolt("Head", o, ...p.toArray()); }

    /* an axe that some smith knocked out in an afternoon */
    const gear = { wood: cloth(WOOD, { matter: "wood" }), grip: m.strap, iron: metal(0xffffff, { map: rusted(9, 1.4) }), blade: metal(0xffffff, { matter: "iron", map: rusted(21) }), blade2: metal(0xffffff, { matter: "iron", map: rusted(22) }) };
    const make = () => axe(gear, { haft: [-0.2, 0.55, 0.0175], head: 0.46, out: 0.15, top: [[0, 0.045], [0.4, 0.052], [1, 0.1]], foot: [[0, -0.045], [0.4, -0.055], [1, -0.115]], bow: 0.02, poll: 0.034, bend: 0.018, chips: [[0.2, 0.035, 0.013], [0.37, 0.022, 0.008], [0.66, 0.04, 0.016], [0.86, 0.02, 0.007]], turns: 7 });
    f.arm(make(), { edge: 1, turns: true });
    f.reach = [[0, 0.3, 0.03], [0, 0.52, 0.14]];
    f.gear = () => { const b = loose(cuffs[0][0], scored, m.strap), band = loose(wide, m.leather, m.strap, { nu: 90 }, [new THREE.Mesh(nails.g, m.iron), clasp(wide, m.iron, big)]); b.children[0].applyMatrix4(new THREE.Matrix4().makeRotationZ(-PI / 2)); return { axe: make(), bracer: b, belt: band }; };
  },
};

/* -------------------------------------------------------------- the thin one */

const SALLOW = "#ab8768", THIN = 0xab8768, HEMP = 0x7d6643, GREY = 0x47433f;
const LEAN = trunkOf({
  wide: [[0.8, 0.158], [0.88, 0.155], [0.96, 0.145], [1.04, 0.128], [1.12, 0.12], [1.2, 0.127], [1.3, 0.143], [1.38, 0.153], [1.44, 0.151], [1.49, 0.126], [1.53, 0.088], [1.58, 0.06]],
  front: [[0.8, 0.122], [0.88, 0.12], [0.96, 0.112], [1.04, 0.1], [1.12, 0.095], [1.2, 0.102], [1.3, 0.118], [1.38, 0.118], [1.44, 0.1], [1.49, 0.08], [1.53, 0.066], [1.58, 0.056]],
  back: [[0.8, 0.122], [0.88, 0.124], [0.96, 0.12], [1.04, 0.102], [1.12, 0.096], [1.2, 0.106], [1.3, 0.124], [1.4, 0.132], [1.46, 0.122], [1.5, 0.101], [1.53, 0.086], [1.58, 0.066]],
  z: [[0.88, -0.03], [1.0, -0.02], [1.1, -0.006], [1.2, 0], [1.34, -0.01], [1.46, -0.034], [1.56, -0.04]],
});

/* long and starved: a high narrow skull, a lantern jaw, a hook of a nose, one brow up, and pale
   eyes that stand too wide open, with white all the way round the iris */
const { calm: staring, lowered: closing, fierce: wild } = eyes({
  inner: [20, 97], outer: [61, 94], top: 6.4, low: 4.6, peak: 0.44, sag: 0.54, square: 0.7, ink: [0.8, 2.6, 3], wing: [6, -1.4], fold: 3.8, iris: 7.2, under: 1.1,
  brow: [[10.5, 104.4, 0.6], [14, 106.8, 2.3], [22, 111.8, 3], [34, 116.4, 2.8], [47, 116.6, 2.1], [59, 113, 1.3], [71, 106.6, 0.2]],
  fierce: { inner: [19, 96], outer: [61, 95], top: 5.6, low: 4, iris: 5.6 },
});
const gaunt = {
  size: [0.94, 1.09, 1.11, 1], skull: [132, -3, 74, 70, 91], back: NAPE,
  wide: breadth({ chin: 1.04, jaw: 0.93, cheek: 0.99, temple: 0.97 }), fore: profile({ chin: 6.5, mouth: 1, brow: 2 }), jawline: jawline({ ear: 0, chin: 2, corner: 1 }), cheek: [38, 86, 50, 20, 20, 29],
  nose: through([[40, 125], [46, 128.4], [50, 129.4], [54, 129.2], [59, 127], [65, 123.6], [73, 119.8], [81, 114.6], [92, 105], [111, 93.4], [118, 89]]), drop: 3,
  wings: 13, flank: 0.92, socket: [36, 98, 101, 21, 12, 14],
  hues: ["#0d1007", "#566c22", "#cfe37c"],
  hand: man({
    lashes: [3, 4, 3], feather: 6, tuft: 1.1,
    crown: [[-80, 84], [-68, 98], [-54, 115], [-38, 132], [-22, 145], [-6, 154], [6, 159, 1], [22, 153], [38, 143], [52, 126], [62, 108], [70, 92], [80, 80]],
    cheek: [[46, 150, 1], [54, 128], [61, 112], [64, 101], [62, 90], [55, 78], [45, 66], [36, 55], [25, 43, 1], [35, 43], [42, 35], [44, 24], [40, 12], [32, 1], [21, -9, 1], [15, -22]],
    hatch: [[62, 80, -23, -9, 7, -2, -2.7, 0.48], [8.4, 94, -1, -17, 3, 2.6, -1.2, 0.44], [64, 101, 10, 7, 3, 0.8, -4.2, 0.42]],
  }),
  age: [[[60, 70, 0.1], [55, 58, 0.65], [46, 43, 0.1]], [[22, 88, 0.2], [36, 84.4, 1.1], [52, 86, 0.2]], [[26, 90, 0.1], [40, 87.4, 0.5], [55, 88.6, 0.1]]],
};
const arch = staring.brow, bar = staring.brow.map(([x, y, w], i) => [x, y - [1, 1.6, 4, 5.4, 4.6, 2.6, 0.6][i], w * 1.1]);
const grin = [[[0, 32.8, 99.8], [31, 46, 76], 2.6, 0.6], [[0, 25.4, 98.6], [28, 41, 76], 3.1, 0.6]], shut = [[[0, 32.4, 99.8], [20, 27, 82], 2.5, 0.5], [[0, 25.6, 98.6], [18, 25.2, 82], 2.8, 0.5]];
const rises = through([[0, 28.9], [6, 29.2], [13, 32.4], [22, 39.8], [32, 51]]), level = through([[0, 28.9], [4, 29], [14, 28.2], [25, 26.4]]);
const leer = {
  calm: { ...MOODS.calm, ...gaunt, ...staring, notch: 0.7, brow: arch, lips: grin, parting: rises, mouth: 31, right: { brow: bar, lips: shut, parting: level, mouth: 25 } },
  lowered: { ...MOODS.lowered, ...gaunt, ...closing, lips: grin, parting: rises, mouth: 31, right: { brow: bar, lips: shut, parting: level, mouth: 25 } },
  // a grin on the one side only, up to the ear
  fierce: {
    ...MOODS.fierce, ...gaunt, ...wild, corner: 30,
    lips: [[[0, 36.6, 99.4], [30, 42.4, 77], 2.7, 0.8], [[0, 17.4, 95.8], [28, 37, 76.4], 3.2, 0.8]],
    gape: [through([[0, 33.8], [8, 35], [18, 36.8], [25, 39], [30, 42]]), through([[0, 20.2], [9, 20.6], [18, 25], [25, 33], [30, 41.4]])],
    right: { lips: [[[0, 36.6, 99.4], [21, 28.6, 81], 2.7, 0.8], [[0, 17.4, 95.8], [20, 25, 80], 3.2, 0.8]], gape: [through([[0, 33.8], [7, 33.6], [14, 30.8], [20, 27.4], [30, 27]]), through([[0, 20.2], [8, 21], [14, 23.6], [20, 27], [30, 27]])] },
  },
};

/* a place on the scalp: a is how far down the side, b how far from straight up toward the nape. Less than 0 is toward the brow */
const scalp = (a, b, fat = CAP) => V(sin(a), cos(a) * cos(b), -cos(a) * sin(b)).multiply(SKULL.r.clone().addScalar(fat)).add(SKULL.c);
/* where the hair begins at a, as a b for scalp(). It follows the edge of cap() in hair.js */
const brow = (a) => {
  for (let b = -1.5; b < 0; b += 0.01) { const y = cos(a) * cos(b), z = -cos(a) * sin(b); if (y - (0.53 - 0.62 * ease(0.74, 0.26, z) + 0.04 * bump(abs(a) - 0.52, 0.16)) > 0) return b; }
  return 0;
};

/* long, and never combed. On his right it hangs over his cheek and his
   chest; on his left he has pushed it back, and where the ear was shows.
   lies: a place on his trunk, by how far round and how high, that it falls on */
function tangled(lies) {
  const { any, lock } = locksOf(31), out = [];
  let lead = null;
  const fall = (a, b, { layer, end, wide, bunch = 1, rise = 0.3 }) => {
    const p = [scalp(a, b, CAP - 0.002)], ds = 0.011, d = V(0, 0, 0), n = V(0, 0, 0), s = a > 0.24 ? 1 : -1, ph = any(0, 7), curl = any(0.004, 0.0125), freq = any(14, 34), tucked = s > 0, aside = any(-0.12, 0.12);
    for (let went = 0; went < 0.7 && p.at(-1).y > end; went += ds) {
      const q = p.at(-1), low = ease(SKULL.c.y + 0.015, SKULL.c.y - 0.045, q.y);
      n.copy(q).sub(SKULL.c).divide(SKULL.r).divide(SKULL.r).normalize();
      // off the parting and down, close to his head, and further back on the side that he has pushed it from his face
      d.set(s * mix(1.1, 0.25, ease(0.2, 1, abs(a - 0.24))) * (1 - ease(0.7, 1.4, b)), -0.65, (tucked ? -1.25 : -0.22) * (1 - low) - 0.25 * ease(0.8, 1.6, b)).addScaledVector(n, rise * max(0, 1 - went / 0.05));
      d.addScaledVector(n, -d.dot(n) * (went > 0.05 ? 0.9 : 0)).normalize().lerp(V(aside * 0.5, -1, tucked ? -0.18 : 0.06 * sin(ph)), low).normalize();
      const next = q.clone().addScaledVector(d, ds);
      next.x += curl * sin(went * freq + ph) * ease(0.06, 0.25, went); next.z += curl * cos(went * freq * 0.8 + ph) * ease(0.06, 0.25, went);
      // over the skull, then outside his shoulders and his collar
      const room = CAP + mix(0.002, layer, ease(0, 0.06, went)), k = hypot((next.x - SKULL.c.x) / (SKULL.r.x + room), (next.y - SKULL.c.y) / (SKULL.r.y + room), (next.z - SKULL.c.z) / (SKULL.r.z + room));
      if (next.y > SKULL.c.y - 0.055 && k < 1) next.sub(SKULL.c).divideScalar(k).add(SKULL.c);
      if (next.y < 1.6) { const y = min(1.55, next.y), th = Math.atan2(next.x, next.z + 0.037), f = lies(th, y, 0.016 + layer * 0.8), r = hypot(next.x, next.z + 0.037), need = hypot(f.x, f.z + 0.037); if (r < need) { if (abs(sin(th)) > 0.72 && b < 1 && r < need * 0.86) break; const g = mix(1, need / max(r, 0.02), 0.55); next.x *= g; next.z = (next.z + 0.037) * g - 0.037; } }
      p.push(next);
    }
    for (let pass = 0; pass < 4; pass++) for (let i = 1; i < p.length - 1; i++) p[i].multiplyScalar(2).add(p[i - 1]).add(p[i + 1]).multiplyScalar(0.25);
    const it = lock(p, { wide, hold: 0.22, hang: 0, lee: 0.55, over: true, cheek: tucked ? 0 : -1, twist: any(-0.4, 0.4) });
    if (bunch === 1) lead = it.path; else it.path.forEach((q, i) => q.lerp(lead[i], 0.75 * (i / 18) ** 1.5));
    out.push(it);
  };
  // how low it hangs: to his chest and down his back, but no further than the top of his shoulder
  const down = (side) => mix(any(1.34, 1.43), any(1.49, 1.53), side);
  let i = 0;
  for (const s of [1, -1]) {
    for (let k = 0; k < 60; k++) fall(s * any(0, 1.3), any(1.0, 2.1), { layer: any(0.001, 0.008), end: any(1.24, 1.4), wide: any(0.006, 0.011), bunch: i++ % 3 + 1 });
    for (let k = 0; k < 56; k++) { const t = (k + any(0, 1)) / 56, a = s * mix(1.4, 0.3, t); fall(a, any(max(-0.5, brow(a) + 0.05), 0.9), { layer: mix(0.002, 0.014, t), end: down(any(0, 0.7)), wide: any(0.005, 0.0095), bunch: i++ % 4 + 1 }); }
  }
  for (let k = 0; k < 34; k++) fall(any(-0.3, 0.45), any(1.2, 2.2), { layer: any(0.001, 0.006), end: any(1.26, 1.42), wide: any(0.006, 0.011), bunch: i++ % 3 + 1 });
  // and all along his brow, off the parting to both sides, where they show from root to tip
  for (let k = 0; k < 70; k++) { const a = mix(-1.4, 1.1, (k + any(0, 0.9)) / 70); fall(a, brow(a) + any(-0.01, 0.06), { layer: any(0.004, 0.02) * (1 - abs(a) / 2), end: down(any(0, 0.6)) + (a > 0.85 ? 0.03 : 0), wide: any(0.003, 0.0075), bunch: i++ % 3 + 1, rise: any(0.5, 1.1) }); }
  // thin ends that stand away from the rest
  for (let k = 0; k < 20; k++) { const a = any(-1.3, 1.2); fall(a, any(brow(a) + 0.2, 1.4), { layer: any(0.01, 0.022), end: any(1.5, 1.62), wide: any(0.0016, 0.003), rise: 0.6 }); }
  return out;
}

export const brigand2 = {
  skin: THIN, skinShade: 0x5c3a3c,
  dye: { cloth: CRIMSON, leather: LEATHER, metal: IRON },
  build: [0.94, 1.18, 0.94], head: 1.04,
  thick: { thigh: 0.9, calf: 0.94, hand: 1, foot: 0.96, neck: 0.92 },
  // crouched and stooping, one long arm out before him and the hatchet cocked behind it
  stance: { from: "Sword_Idle", turn: 0.4, arm: {
    upperarm_r: [0.1486, 0.4615, -0.575, -0.659], lowerarm_r: [0.7865, 0.1129, 0.151, 0.5881], hand_r: [-0.2304, 0.1321, 0.2158, 0.9396],
    upperarm_l: [0.1417, 0.1131, -0.5612, 0.8076], lowerarm_l: [0.4237, 0.0776, 0.0365, 0.9017], hand_l: [0, 0.0858, 0, 0.9963],
  } },
  carry: { Walk_Loop: { upperarm_r: [0.0196, 0.5851, -0.6661, -0.4622], lowerarm_r: [0.2378, 0.1506, 0.0374, 0.9588], hand_r: [-0.1095, 0.1451, 0.0884, 0.9794] } },
  // the edge held up to his own grin
  brace: { arm: {
    upperarm_r: [-0.2627, 0.3543, -0.7661, -0.4676], lowerarm_r: [0.3988, 0.2299, 0.104, 0.8817], hand_r: [0.5053, 0.0226, -0.3682, 0.7802],
    upperarm_l: [-0.0099, 0.2169, -0.5603, 0.7993], lowerarm_l: [0.5168, 0.0809, 0.0491, 0.8508], hand_l: [0.0001, 0.0947, 0, 0.9955],
  }, lean: 0.16, twist: 0.1 },
  chin: -0.2,
  dress(f, { ink, legs, parts, bones }) {
    for (const [n, o] of Object.entries(parts)) if (!/_Legs$|_Arms_[12]$/.test(n)) o.visible = false;
    const kit = tailor(f, bones), { at, wear, cord } = kit, cloth = (color, o = {}) => ink({ kind: "cloth", color, ...o }), metal = (color, o = {}) => ink({ kind: "metal", matter: "rust", lit: true, color, gloss: 0.7, ...o }), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const m = { crimson: cloth(CRIMSON), edge: cloth(HEM), leather: cloth(LEATHER, { matter: "leather" }), strap: cloth(STRAP, { matter: "leather" }), sole: cloth(SOLE, { matter: "leather" }), rag: cloth(0xffffff, { map: linen({ field: "#4d4238", dark: "#2c2521", seed: 5 }) }), hemp: cloth(HEMP), hide: cloth(0x3a383d, { matter: "suede" }) };
    hands(parts, pale({ color: THIN }));
    const build = { size: 0.86, muscle: 1.05 }, bare = flesh(build, { skin: SALLOW }), arm = arms(kit, build, (s) => pale({ map: bare(s < 0) }));

    tunic(kit, LEAN, { cloth: cloth(0xffffff, { map: coarse({ field: CRIMSON, foot: 0.85, seed: 12, folds: (x, w, h) => girt(x, w, h, { seed: 9, n: 13, wide: 0.24 }) }) }), edge: m.edge, slit: 1.355, throat: 0.66, bare: pale({ map: chest({ skin: SALLOW, slit: 1.355 }), color: 0xfefefe }) });
    skirt(f, bones, LEAN, { ink, lining: 0x2a0a0e, top: 1.05, long: 0.47, flare: 0.6, open: -0.24, torn: true, legs: [0.112, 0.102], map: coarse({ field: CRIMSON, foot: 0.55, seed: 11, folds: (x, w, h) => hanging(x, w, h, { n: 11, seed: 6, wide: 0.24 }), frayed: 0.1, rents: [[0.27, 0.05, 0.86], [0.12, 0.014, 0.3], [0.55, 0.02, 0.36], [0.8, 0.016, 0.42]], patches: [[0.9, 0.4, 0.06, 0.22, "#43362e"], [0.42, 0.36, 0.05, 0.2, "#381d22"]] }) });
    trousers(legs, kit, cloth(TROUSERS, { normalMap: legs.material.normalMap, normalScale: 1.2 }), { low: 0.47, high: 0.98 });
    patch(kit, legs, "r", cloth(0xffffff, { map: scrap("#5a4a38") }), { x: 0.1, y: 0.535, z: 0.0, wide: 1.2, high: 0.1, tilt: -0.1 });

    /* a rope, twice round his waist and knotted, its ends hanging */
    const rope = (at2, turns, n, own = 1) => { for (const o of [0, PI]) { const pts = Array.from({ length: n + 1 }, (_, i) => at2(i / n, (i / n) * turns * 2 * PI + o)); cord(pts, pts.map((p) => upright(min(1.06, p.y))), 0.0062 * own, m.hemp, { n: n * 2, sides: 5 }); } };
    rope((t, k) => { const th = 0.35 + t * 4 * PI, p = LEAN(th, 1.082 - 0.042 * t + 0.006 * sin(th * 2), 0.0185 + 0.004 * cos(k)); p.y += 0.0042 * sin(k); return p; }, 34, 280);
    const K = LEAN(0.35, 1.062, 0.024);
    for (const [dx, long, sway] of [[-0.012, 0.2, -0.018], [0.014, 0.15, 0.02]]) rope((t, k) => V(K.x + dx + sway * t + 0.004 * cos(k), K.y - long * t, K.z + 0.012 + 0.035 * sin(t * 1.4) + 0.004 * sin(k)), long * 32, 40);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), m.hemp); knot.scale.set(1.1, 1.25, 0.8); f.bolt("pelvis", knot, K.x, K.y, K.z + 0.004);

    /* a ragged pelt over his left shoulder, and the strap that keeps it there */
    const shoulder = () => [["clavicle_l", 0.6], ["spine_03", 0.4]], over = (u, v) => { const th = u * 2 * PI - PI / 2, ph = mix(0.02, 1.62 + 0.16 * sin(u * 11) + 0.12 * sin(u * 23), v), out = sin(th), x = sin(ph) * out * (out > 0 ? 0.092 : 0.115), y = cos(ph) * 0.078 - 0.02 * v * max(0, -out), z = sin(ph) * cos(th) * 0.13; return V(0.168 + x * cos(0.5) + y * sin(0.5), 1.45 + y * cos(0.5) - x * sin(0.5), -0.052 + z); };
    wear(over, shoulder, m.hide, { nu: 48, nv: 14, thick: 0.004, round: true });
    const fur = ink({ kind: "hair", loose: true, color: GREY, shade: 0x4c4a5c }), away = (u, v) => over(u, min(1, v + 0.05)).sub(over(u, max(0, v - 0.05))).normalize().multiplyScalar(0.45 * v).add(V(0.75, -1, 0));      // all of it down his arm, as it lay on the animal, with no crown in it
    const hairs = { on: over, rows: 14, n: 70, long: 0.064, wide: 0.0058, seed: 9, lie: away, lift: 0.3 };
    pelt(kit, fur, { ...hairs, by: shoulder });
    const strap = (u, v) => { const th = (u - 0.5) * 2 * PI; return LEAN(th, 1.262 + 0.198 * sin(th) + (0.5 - v) * 0.034, 0.017); };
    wear(strap, (u, v) => upright(strap(u, v).y), m.strap, { nu: 80, nv: 3, thick: 0.004, round: true });

    /* strips of leather wound round his forearms */
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const t = 0.292 + i * 0.031; arm.wrap(s, t, t + 0.029, (u, v) => 0.0035 + 0.0022 * v, i % 2 ? m.leather : m.strap, { nu: 30, nv: 4, thick: 0.003, skew: (i % 2 ? 1 : -1) * 0.007 }); }
    shod(f, bones, m, { n: 9, seed: 9, step: 0.005, tie: [0.07, 0.17, 0.3], long: 0.268, wide: 0.045, toe: 2.3, top: 0.13 });

    /* his head, with the one ear */
    const spot = at("Head"), fit = fitted(leer.calm, spot, SKULL), { head, face } = carve({ at: spot, skin: SALLOW, ink: "#120f12", moods: leer, make: (map, crease) => pale({ map, crease }) });
    f.rig.add(rooted(neck({ bones: [bones.neck_01, bones.Head], foot: at("neck_01"), at: spot, make: (map) => pale({ map }), skin: "#a37d5a", nape: 0.02, of: head, thick: f.thick.neck }), at("neck_01")));
    const [ear] = head.children.filter((o) => o.userData.light); ear.removeFromParent();
    const scar = new THREE.Mesh(sheet((u, v) => { const th = u * 2 * PI, r = 1 - v, rim = 0.8 + 0.2 * sin(th * 3 + 1); return fit(V(spot.x + 0.0745 + 0.0042 * sin(v * PI) - 0.002 * (1 - v), spot.y + 0.077 + sin(th) * r * 0.019 * rim, spot.z - 0.015 + cos(th) * r * 0.0105 * rim)); }, 24, 8, 0.0002), pale({ color: 0x9a6048 }));
    scar.userData.light = true; head.add(scar);
    f.bolt("Head", head);
    const black = ink({ kind: "hair", loose: true, color: 0x221d26, shade: 0x322e42 }), under = ink({ kind: "hair", loose: true, color: 0x131017, shade: 0x322e42 });
    f.bolt("Head", cap(under, fit)).userData.grown = true;
    // his back and his chest as they are now, and over his shoulders up to the neck, told from where one of his bones was: his hair is grown and hung from the kit's
    const his = (bone) => { const at = V(0, 0, 0).setFromMatrixPosition(bone.matrixWorld), by = f.anatomy.joint(bone, at).sub(at); return (th, y, off = 0) => { const p = f.anatomy.on("trunk", th, min(1.46, y) + by.y, off).sub(by); return p.setY(y).lerp(V(sin(th) * (0.056 + off), y, -0.037 + cos(th) * (0.056 + off)), ease(1.475, 1.59, y)); }; };
    f.cloths.push(f.hair = new Hair({ bone: bones.Head, neck: bones.spine_03, collar: { y: 1.47, z: -0.03, h: 0.05, body: bodyOf(his(bones.spine_03)) }, face, material: black, locks: tangled(LEAN).map((l) => ({ ...l, path: l.path.map(fit) })), skull: fit.skull }));
    // a moustache one could count the hairs of
    f.bolt("Head", crop({ bone: bones.Head, neck: bones.neck_01, material: black, locks: beard({ at: spot, face, mood: leer.calm, seed: 3, upper: [[0, 0], [2, 0]], lower: [[0, 0], [2, 0]], moustache: 0.45, ends: [11, 0], strands: 11, bristle: [0.0014, 0.0026] }).locks }));

    /* a hatchet on a long handle */
    const gear = { wood: cloth(0x4e3a28, { matter: "wood" }), grip: m.hemp, iron: metal(0xffffff, { map: rusted(31, 1.5) }), blade: metal(0xffffff, { matter: "iron", map: rusted(41, 1.2) }), blade2: metal(0xffffff, { matter: "iron", map: rusted(42, 1.2) }) };
    const make = () => axe(gear, { haft: [-0.21, 0.66, 0.0135], head: 0.575, out: 0.112, top: [[0, 0.03], [0.5, 0.031], [1, 0.046]], foot: [[0, -0.03], [0.45, -0.036], [1, -0.082]], bow: 0.016, poll: 0.03, bend: -0.014, chips: [[0.3, 0.05, 0.007], [0.72, 0.06, 0.009]], grip: [-0.13, 0.13], wrap: 0.0036, turns: 17 });
    f.arm(make(), { edge: 1, turns: true });
    f.reach = [[0, 0.36, 0.03], [0, 0.6, 0.11]];
    f.gear = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(sheet((u, v) => over(u, 1 - v), 48, 14, 0.004), m.hide), new THREE.Mesh(pelt(null, fur, hairs), fur)); for (const o of g.children) o.position.set(-0.17, -1.44, 0.05); return { axe: make(), fur: g }; };
  },
};
