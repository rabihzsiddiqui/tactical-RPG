/* The Mercenary, an enemy swordsman of about thirty-five and the most
   dangerous of Garrick's men on the field. He is made from the same head and
   body as Kaelen and Bram and goes through the same paint and ink. What is his own is
   here: a long crimson coat over black leather, two dark shoulder plates with
   thorns cut into them, a straight sword, black hair combed back, and an old
   cut down one cheek of a clean shaven face. fighter.js has him in its WARDROBE.

   Allies wear tulips and scrolls. He wears thorns, as every enemy is to. */

import * as THREE from "three";
import { cut, moulded, plate, sheet } from "./armour.js";
import { bespoke, boots, strapOn } from "./bespoke.js";
import { Cloth } from "./cloth.js";
import { girt, hanging, rucked, seam } from "./drapery.js";
import { MOODS, carve, fitted, neck, through } from "./face.js";
import { NAPE, eyes, man } from "./features.js";
import { CAP, Hair, SKULL, cap, crop } from "./hair.js";
import { tailor, upright } from "./nessa.js";
import { briar, canvas, gilding, seeded, texture } from "./ornament.js";
import { beard, coarse, locksOf } from "./rough.js";

const { PI, abs, atan2, cos, max, min, pow, sin } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, mid = (u) => abs(u * 2 - 1), bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const SKIN = "#c08d66", BARE = 0xc08d66, SHADE = 0x6b3f48;
const CRIMSON = 0x5f111b, LINING = 0x2a1319, LEATHER = 0x33262a, BOOTS = 0x3a2c2c, TROUSERS = 0x2b252d, IRON = 0x474750, SILVER = 0x9b988f, STEEL = 0xc6c8cb, GRIP = 0x7a1a20, HAIR = 0x1f1b21;
/* the coat's own collar: where it stands and how high. His hair has to know */
const COLLAR = { y: 1.476, z: -0.008, h: 0.066 };

/* ------------------------------------------------------------------ face */

/* a hard, handsome face with the years of it in his jaw: broad cheekbones and flat planes down from them, a square chin, a long straight nose
   with a blunt front, heavy brows that lie right on the lids, and narrow eyes as pale as his sword. He is clean shaven */
const { calm: cold, lowered: closed, fierce: cruel } = eyes({
  inner: [20.6, 94.6], outer: [54.8, 96.2], top: 4.6, low: 2, peak: 0.4, sag: 0.62, square: 0.52, ink: [0.7, 2, 1.9], wing: [3, -0.7], fold: 2.7, iris: 7.8, tall: 1.04, veil: 1.9, up: 0.6, under: 0.8,
  brow: [[7.6, 97.8, 0.5], [11, 99.6, 2.4], [20, 102.6, 4.1], [33, 106.6, 4.4], [47, 110.4, 3.6], [59, 111.9, 2.1], [70, 109.6, 0.2]],
  fierce: { top: 5, low: 2.6, iris: 6, veil: 0.6, fold: 2 },
});
const shape = {
  size: [1.04, 1.03, 1.05, 1.02], skull: [130, -2, 77, 70, 92], back: NAPE,
  wide: through([[-24, 26], [-20, 33], [-16, 38], [-8, 44.6], [0, 50.4], [8, 55.2], [16, 59.4], [24, 62.4], [36, 66], [50, 69.6], [64, 73.4], [82, 77.5], [96, 76.5], [110, 73.5], [124, 70], [152, 58]]),
  fore: through([[-24, 88], [-18, 96.5], [-12, 100.5], [-5, 101.5], [4, 99.5], [14, 98], [22, 99.5], [30, 101.5], [42, 100], [62, 96.5], [84, 92], [98, 88], [106, 88.5], [111, 91.5], [117, 98], [123, 99.5], [130, 97], [142, 88], [160, 67]]),
  jawline: through([[-26, 63], [-14, 50], [0, 38], [16, 25.5], [32, 13.5], [48, 3], [62, -5], [76, -12.5], [92, -20.5]]), ridge: [15, 108, 89], socket: [35, 98, 101, 21, 9.5, 14], cheek: [39, 87, 51, 20, 18, 28], deepset: -1.2,
  nose: through([[38, 120], [44, 125], [50, 126.4], [54, 125.4], [59, 122.6], [66, 118.6], [74, 114.6], [82, 110.6], [90, 105.8], [98, 100.2], [106, 96], [112, 94.4], [118, 91]]),
  flat: through([[42, 7.4], [54, 7], [64, 4.8], [76, 3.8], [90, 4], [104, 7]]), wall: through([[42, 2.1], [56, 2.4], [80, 2.3], [100, 1.45]]), keel: through([[94, 42], [102, 42.4], [109, 43.4], [115, 44.8], [121, 47], [125, 50.4], [128, 55]]), wings: 14, flank: 1.06, bridge: 0.9,
  hues: ["#0b0c10", "#3f4853", "#a9b8c2"], mouth: 29,
  hand: man({
    lashes: [2, 2.6, 1], socket: 0.8, bristle: 1.15, tuft: 0.9, pout: 1, feather: 0,
    crown: [[-80, 118], [-62, 130], [-48, 148], [-32, 158], [-24, 138, 1], [-17, 154], [-4, 150], [14, 152], [22, 136, 1], [30, 156], [48, 148], [62, 130], [80, 118]],
    hollow: [[[19.2, 92.4, 1], [31, 90.2], [42.5, 91.2, 1], [32.4, 79], [24.4, 66, 1], [20.8, 75], [18.4, 85]]],
    cheek: [[57, 150, 1], [62.5, 127, 1], [69, 104, 1], [68, 87, 1], [50.5, 58, 1], [54, 44, 1], [50, 22, 1], [42, 3, 1], [30, -9, 1], [16, -22]],
    nose: [[8.6, 106, 1], [6.6, 97], [5, 82], [4.6, 68], [6.4, 58], [6.8, 48.4, 1], [12, 44.4], [23, 40.6, 1], [19.4, 49], [16.4, 56], [13.4, 66], [12, 77], [13.6, 87], [19, 93, 1], [14.5, 101]],
    lines: [[[23.4, 51.5, 0.1], [27.6, 46, 0.7], [30.2, 39, 0.55], [31, 33.5, 0.1]]],
  }),
};
/* an old cut down his left cheek: the side he is seen from in a fight */
const scar = [[55.6, 85, 0.1], [52.6, 76, 0.5], [49, 66.5, 0.72], [44.8, 56.5, 0.66], [41.6, 46.5, 0.5], [39.6, 37, 0.1]];
/* he looks at people from under his lids, one brow up, and smiles with the one corner of his mouth */
const level = cold.brow.map(([x, y, w]) => [x, y - 1.6, w]), raised = cold.brow.map(([x, y, w], i) => [x, y + [0.4, 0.6, 1.6, 2.6, 1.8, 0.4, 0][i], w]);
const flat = [[[0, 32.6, 99.8], [22, 26.6, 82], 2.7, 0.6], [[0, 25, 99], [20, 24.6, 82], 3.7, 0.6]];
const curled = [[[0, 32.6, 99.8], [25.5, 32, 80], 2.7, 0.6], [[0, 25, 99], [23, 29.4, 80], 3.7, 0.6]];
const smile = through([[0, 29], [5, 28.7], [14, 28.9], [23, 31.6], [30, 36]]), shut = through([[0, 29], [4, 29.1], [14, 27.8], [28, 25.6]]);
const calm = { ...MOODS.calm, ...shape, ...cold, scar, brow: raised, lips: curled, parting: smile, right: { brow: level, lips: flat, parting: shut } };
const moods = {
  calm,
  lowered: { ...MOODS.lowered, ...shape, ...closed, scar, lips: curled, parting: smile, right: { lips: flat, parting: shut } },
  // his teeth on the side of the scar, and hardly any on the other
  fierce: {
    ...MOODS.fierce, ...shape, ...cruel, scar, corner: 28,
    lips: [[[0, 36.4, 99.4], [27, 35.4, 79.6], 2.7, 0.8], [[0, 17.4, 96.4], [26, 30, 79], 3.6, 0.8]],
    gape: [through([[0, 33.6], [8, 35], [16, 35.2], [22, 34.6], [28, 34]]), through([[0, 21], [9, 20.4], [17, 22.8], [23, 28], [28, 33.4]])],
    right: { brow: cruel.brow.map(([x, y, w]) => [x, y - 1.6, w]), lips: [[[0, 36.4, 99.4], [22, 28.8, 82], 2.7, 0.7], [[0, 17.4, 96.4], [20, 25.2, 82], 3.6, 0.7]], gape: [through([[0, 33.6], [7, 32.4], [13, 29.6], [19, 27.6], [28, 26.8]]), through([[0, 21], [7, 22.6], [13, 25], [19, 27], [28, 26.8]])] },
  },
};

/* ------------------------------------------------------------------ hair */

const outward = (p) => p.clone().sub(SKULL.c).divide(SKULL.r).divide(SKULL.r).normalize();
const depth = (p, fat) => p.clone().sub(SKULL.c).divide(SKULL.r.clone().addScalar(fat)).length();
/* a place on the scalp: a is how far down the side, b how far from straight up toward the nape. Less than 0 is toward the brow */
const scalp = (a, b, fat = CAP) => V(sin(a), cos(a) * cos(b), -cos(a) * sin(b)).multiply(SKULL.r.clone().addScalar(fat)).add(SKULL.c);

/* combed straight back off the brow and the temples, over the crown, and down
   behind to just above the collar. Each lock lies a little further out than
   the ones it grows behind, and a few have fallen forward */
function swept() {
  const rnd = seeded(17), any = (a, b) => a + rnd() * (b - a), out = [], N = 18;
  const add = (path, o) => out.push({ path: new THREE.CatmullRomCurve3(path).getSpacedPoints(N), over: false, brow: null, dip: 0, hold: 0.3, cheek: 0, hang: 0, lee: 0.7, ear: false, twist: any(-0.3, 0.3), tint: rnd() * 3, ...o });
  let lead = null;
  /* lies: how far off the scalp it runs. lift: how much it stands up at the root before it is laid over. end: how low it goes */
  const back = (a, b, { lies, lift = 0, end, wide, bunch = 1, flick = 0, ...o }) => {
    const p = [scalp(a, b, CAP - 0.002)], ds = 0.008, side = any(-0.1, 0.1), d = V(0, 0, 0), n = V(0, 0, 0);
    for (let went = 0; went < 0.34 && p.at(-1).y > end; went += ds) {
      const q = p.at(-1), y = q.y - SKULL.c.y, z = q.z - SKULL.c.z, over = atan2(-z, max(y, -0.02));
      // back over the skull, and from the back of it straight down
      d.set(side - q.x * mix(0.5, 1.8, ease(0.6, 1.6, over)), -sin(over), -cos(over)).normalize();
      d.lerp(V(-d.x, -0.3, -1).normalize(), 0.85 * ease(1.0, 1.3, abs(a)));      // but not round the ear: over the top of that it goes straight
      d.lerp(V(-q.x * 3.2, -1, mix(0.05, 0.5, ease(-0.045, -0.09, z)) - flick * 0.5 * ease(0.12, 0.2, went)), ease(1.15, 1.75, over)).normalize();
      n.copy(outward(q));
      d.addScaledVector(n, lift * max(0, 1 - went / 0.045)).normalize();
      const next = q.clone().addScaledVector(d, ds), room = mix(0.002, lies, ease(0, 0.05, went)), k = depth(next, CAP + room);
      if (k < 1 || next.y > SKULL.c.y - 0.03) next.sub(SKULL.c).multiplyScalar(k < 1 ? 1 / k : mix(1, 1 / k, ease(0.03, 0.07, went) * 0.55)).add(SKULL.c);
      p.push(next);
    }
    for (let pass = 0; pass < 8; pass++) for (let i = 1; i < p.length - 1; i++) p[i].multiplyScalar(2).add(p[i - 1]).add(p[i + 1]).multiplyScalar(0.25);
    const path = new THREE.CatmullRomCurve3(p).getSpacedPoints(N);
    if (bunch === 1) lead = path; else path.forEach((q, i) => q.lerp(lead[i], 0.7 * pow(i / N, 1.4)));
    add(path, { wide, ...o });
  };
  /* the hairline: how far forward it reaches at a. It follows the edge of the cap (see cap() in hair.js), a little
     lower over the brow, with a peak in the middle and the corners set back */
  const edge = (y, z, a) => y - (0.53 - 0.62 * ease(0.74, 0.26, z) - 0.04 * bump(a, 0.12) + 0.05 * bump(abs(a) - 0.52, 0.16));
  const line = (a) => { for (let b = -1.5; b < 0; b += 0.01) if (edge(cos(a) * cos(b), -cos(a) * sin(b), a) > 0) return b; return 0; };
  for (const s of [1, -1]) {
    // under everything, round the back and the nape
    for (let i = 0; i < 34; i++) back(s * any(0, 1.25), any(1.0, 2.0), { lies: 0.003, end: any(1.598, 1.622), wide: any(0.007, 0.011), lee: 0.25 });
    // over the ears, in rows, close to the head
    for (let i = 0; i < 40; i++) { const t = (i + rnd()) / 40, a = s * mix(1.45, 0.8, t), b = any(-0.3, 0.5); back(a, max(b, line(a) + 0.03), { lies: mix(0.002, 0.007, t), lift: 0.1, end: any(1.618, 1.645), wide: any(0.006, 0.01), bunch: i % 3 + 1, lee: 0.35 }); }
    // the top, in rows from the crown to the brow: highest over the middle
    for (let r = 0; r < 7; r++) for (let i = 0, n = 11; i < n; i++) {
      const t = r / 7, a = s * ((i + any(0.1, 0.9)) / n) * 0.95, round = 1 - pow(abs(a) / 1.05, 2), b = mix(0.7, line(a), t) + any(-0.04, 0.04);
      back(a, max(b, line(a)), { lies: mix(0.007, 0.014, t) * mix(0.5, 1.15, round) + any(-0.002, 0.003), lift: mix(0.2, 0.6, t) * round, end: any(1.6, 1.625) + 0.09 * pow(rnd(), 2.2), wide: any(0.0055, 0.0105), bunch: i % 3 + 1, lee: 0.6, flick: any(0, 0.5) });
    }
    // and all along the edge, from the peak over his brow down the temple to the ear, where they show from root to tip
    for (let i = 0; i < 46; i++) {
      const t = (i + rnd() * 0.8) / 46, a = s * 1.42 * t, round = 1 - pow(t, 1.4);
      back(a, line(a) + any(-0.015, 0.03), { lies: mix(0.004, 0.018, round) + any(-0.002, 0.003), lift: mix(0.15, 1.0, round) * any(0.8, 1.15), end: any(1.6, 1.63) + 0.09 * pow(rnd(), 2), wide: any(0.004, 0.0085), bunch: i % 3 + 1, lee: mix(0.35, 0.7, round), flick: any(0, 0.5) });
    }
    // a few fine ones on the outside, that break up the outline
    for (let i = 0; i < 9; i++) { const a = s * any(0.05, 1.0); back(a, mix(line(a), 0.5, rnd()), { lies: any(0.013, 0.02), lift: any(0.4, 0.8), end: any(1.615, 1.65), wide: any(0.0018, 0.003), flick: any(0.2, 0.6), lee: 0.6 }); }
  }
  // the ones that have fallen forward: off the hairline, over, and down past the corner of an eye
  const fell = (pts, wide) => add(pts.map(([x, y, z]) => V(x, y, z)), { wide, twist: 0, hold: 0.45, hang: 1, lee: 0.25 });
  fell([[0.024, 1.778, 0.056], [0.031, 1.784, 0.075], [0.039, 1.768, 0.087], [0.045, 1.742, 0.092], [0.047, 1.716, 0.088]], 0.0036);
  fell([[0.034, 1.775, 0.052], [0.043, 1.779, 0.069], [0.052, 1.76, 0.08], [0.059, 1.732, 0.083], [0.061, 1.698, 0.078]], 0.004);
  fell([[0.029, 1.777, 0.054], [0.034, 1.78, 0.074], [0.037, 1.764, 0.087], [0.037, 1.746, 0.0915]], 0.0018);
  fell([[-0.034, 1.775, 0.052], [-0.043, 1.778, 0.068], [-0.052, 1.76, 0.079], [-0.058, 1.735, 0.081]], 0.0026);
  return out;
}

/* a narrow sideburn, from under his hair down before the ear to a point at the lobe of it */
function sideburns(at, face, mat) {
  const { on, shell } = beard({ at, face, mood: calm, moustache: 0, n: 0, hang: () => 0, upper: [[1.1, 141], [1.75, 141]], lower: [[1.1, 118], [1.2, 104], [1.28, 86], [1.36, 69], [1.42, 61], [1.75, 61]] }), { any, lock } = locksOf(9), locks = [], N = 46;
  for (const s of [1, -1]) for (let i = 0; i < N; i++) {
    const u = (i + any(0, 1)) / N, from = mix(1.33, 1.52, u), to = mix(from, 1.42, 0.62), top = any(130, 143), foot = mix(94, 58, ease(0, 0.6, u)) + any(-5, 3), high = any(0.0014, 0.0032);
    locks.push(lock([0, 0.25, 0.5, 0.75, 1].map((t) => on(s * mix(from, to, t * t * 0.4 + t * 0.6), mix(top, foot, t), 0.0006 + high * sin(PI * min(1, t * 0.9 + 0.08)))), { wide: any(0.0012, 0.0024), hair: "beard" }));
  }
  return { locks, under: [1, -1].map((s) => shell(mat, 0.0008, { from: (k) => (s > 0 ? mix(1.4, 1.34, k) : -1.52), to: (k) => (s > 0 ? 1.52 : -mix(1.4, 1.34, k)), nu: 12 })) };
}

/* ----------------------------------------------------------------- cloth */

/* one skirt of the coat: plain crimson, darker toward the hem, with thorns
   along the hem and up both of its edges */
const skirts = () => texture(canvas(1024, 1024, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h), rnd = seeded(41), css = (c, k) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
  g.addColorStop(0, css(CRIMSON, 1)); g.addColorStop(1, css(CRIMSON, 0.62));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { x.fillStyle = rnd() > 0.5 ? "rgba(255,225,210,0.02)" : "rgba(0,0,0,0.055)"; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 4, 80 + rnd() * 320); }
  const hem = 84, side = 50;
  x.fillStyle = "rgba(22,6,12,0.66)"; x.fillRect(0, h - hem, w, hem); x.fillRect(0, 0, side, h - hem); x.fillRect(w - side, 0, side, h - hem);
  x.fillStyle = x.strokeStyle = css(SILVER, 0.92);
  briar(x, 10, h - hem / 2 - 3, 0, w - 24, 58);
  for (const e of [side / 2, w - side / 2]) briar(x, e, h - hem - 6, -PI / 2, h - hem - 60, 34, e < w / 2 ? 1 : -1);
  x.fillRect(0, h - 9, w, 9); x.fillRect(0, 0, 8, h); x.fillRect(w - 8, 0, 8, h);
  hanging(x, w, h, { n: 7, seed: 9 });
}));
/* the upper part of it. Its picture goes across whatever piece it is on; back: with the seam down his spine and the yoke over his shoulders */
const upper = (seed, back) => texture(canvas(1024, 1024, (x, w, h) => {
  x.fillStyle = `#${new THREE.Color(CRIMSON).getHexString()}`; x.fillRect(0, 0, w, h);
  girt(x, w, h, { n: back ? 8 : 5, wide: back ? 0.17 : 0.2, seed, arms: back ? [0.03, 0.97] : [seed % 2 ? 0.98 : 0.02], high: 0.34 });
  if (!back) return;
  const yoke = Array.from({ length: 21 }, (_, i) => [w * i / 20, h * (0.2 + 0.07 * sin(PI * i / 20))]);
  for (const [pts, d] of [[yoke, 0], [yoke.map(([a, b]) => [a, b + 13]), 1], [[[w / 2 - 6, h * 0.27], [w / 2 - 6, h]], 1], [[[w / 2 + 6, h * 0.27], [w / 2 + 6, h]], 0]]) seam(x, pts, d ? css2(SILVER, 0.5) : "rgba(20,4,10,0.8)", d ? 3 : 6, d ? [12, 9] : []);
}));
const css2 = (c, k) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;

/* ----------------------------------------------------------------- plates */

/* a shoulder plate: a cap over the joint whose outer edge is drawn out into a
   short point. s: 1 for his left. from, to: how far from its top it runs, in radians */
const shoulder = (s, { size, from, to, point }) => {
  const LEAN = 0.5, c = cos(LEAN), n = sin(LEAN);
  return (u, v) => {
    const a = u * 2 * PI - PI, ph = mix(from, to, v), beak = pow(max(0, cos(a)), 7) * pow(v, 2.2) * point, inner = max(0, -cos(a));
    const x = (sin(ph) * cos(a) * 0.118 * (1 - 0.22 * inner) + beak) * size, y = (cos(ph) * 0.084 + beak * 0.95 + 0.012 * inner * v) * size, z = -s * sin(ph) * sin(a) * 0.128 * size;
    return V(s * (0.178 + x * c + y * n), 1.456 + y * c - x * n, -0.054 + z);
  };
};
/* a plate whose sides meet, as if it were beaten out of one piece: without the crease where they do, and the pit at the top of it */
function round(plate, nu, nv) {
  const N = plate.children[0].geometry.attributes.normal, w = nu + 1, n = V(0, 0, 0), sum = V(0, 0, 0);
  for (const from of [0, w * (nv + 1)]) {
    for (let j = 0; j <= nv; j++) { const row = from + j * w; sum.fromBufferAttribute(N, row + 1).add(n.fromBufferAttribute(N, row + nu - 1)).normalize(); for (const i of [0, nu]) N.setXYZ(row + i, sum.x, sum.y, sum.z); }
    sum.set(0, 0, 0); for (let i = 0; i <= nu; i++) sum.add(n.fromBufferAttribute(N, from + (nv - 1) * w + i));
    sum.normalize(); for (let i = 0; i <= nu; i++) N.setXYZ(from + nv * w + i, sum.x, sum.y, sum.z);
  }
  return plate;
}
/* thorns round the lower edge of it, and a second ring of them higher up */
const thorned = () => texture(canvas(2048, 512, (x, w, h) => {
  x.fillStyle = "#000"; x.fillRect(0, 0, w, h);
  x.fillStyle = x.strokeStyle = "#fff";
  briar(x, 40, h * 0.7, 0, w - 90, 92);
  x.fillRect(0, h * 0.52, w, 7); x.fillRect(0, h * 0.88, w, 7);
}), { srgb: false });

/* ------------------------------------------------------------------ sword */

const lathe = (pts, mat, n = 20) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), mat);
const tube = (pts, r, mat, n = 40) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, r, 8), mat);

/* a plain straight longsword, two-edged, a hollow down the middle of it. Grip
   at the origin, blade along +y, edges along z. The arms of the guard sweep up toward the blade */
function longsword(m) {
  const g = new THREE.Group(), blade = new THREE.Group(), LEN = 0.96;
  blade.name = "blade"; g.add(blade);
  const half = (v) => 0.0265 * (1 - 0.3 * v) * pow(max(0, 1 - pow(v, 16)), 0.8) * (v > 0.9 ? 1 - ease(0.9, 1, v) * 0.75 : 1);
  const f = (side) => (u, v) => { const k = abs(u * 2 - 1), hollow = 0.0022 * bump(k, 0.26) * (1 - ease(0.6, 0.74, v)); return V(side * (0.0052 * (1 - pow(k, 1.5)) - hollow) * (1 - v * 0.5), 0.07 + v * LEN, (u - 0.5) * 2 * half(v)); };
  for (const s of [1, -1]) blade.add(new THREE.Mesh(sheet(s > 0 ? f(s) : (u, v) => f(s)(1 - u, v), 12, 40, 0.0002), m.bright));
  g.add(tube([[0, -0.115, 0], [0, -0.05, 0], [0, 0.02, 0], [0, 0.066, 0]], 0.0138, m.grip));
  g.add(tube(Array.from({ length: 61 }, (_, i) => { const t = i / 60, a = t * PI * 18; return [cos(a) * 0.0146, -0.112 + t * 0.17, sin(a) * 0.0146]; }), 0.0016, m.wrap, 180));
  const arm = (s) => { const c = new THREE.CatmullRomCurve3([V(0, 0.066, 0), V(0, 0.068, s * 0.045), V(0, 0.084, s * 0.085), V(0, 0.118, s * 0.108)]); return sheet((u, v) => { const p = c.getPoint(v), a = u * 2 * PI, r = mix(0.0088, 0.0058, v) + 0.0028 * bump(v - 0.97, 0.05); return p.add(V(cos(a) * r, sin(a) * r * 0.9, sin(a) * r * 0.5 * -s)); }, 10, 18, 0.0002); };
  for (const s of [1, -1]) g.add(new THREE.Mesh(arm(s), m.iron));
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.0175, 14, 10), m.iron); boss.position.y = 0.067; boss.scale.set(0.85, 0.8, 1.2); g.add(boss);
  const pommel = lathe([[0.0005, -0.158], [0.008, -0.155], [0.0165, -0.145], [0.0195, -0.133], [0.0165, -0.121], [0.0145, -0.114], [0.0158, -0.109], [0.013, -0.104]], m.iron); g.add(pommel);
  return g;
}

/* --------------------------------------------------------------- dressing */

export const mercenary = {
  skin: BARE, skinShade: SHADE, gloves: 0x2a2024,
  dye: { cloth: BOOTS, leather: BOOTS, metal: SILVER },
  build: [0.97, 1.14, 0.97], head: 1.13,
  thick: { upperarm: 1.1, lowerarm: 1.04, thigh: 1.02 },
  // side on, the way one waits for somebody who is late: the point of his sword at the other's chest and his left hand on his hip
  stance: { from: "Idle_Loop", turn: 0.8, arm: {
    upperarm_r: [-0.2916, -0.3753, 0.5931, 0.6499], lowerarm_r: [0.5449, 0.0508, 0.0331, 0.8363], hand_r: [-0.4522, 0.0318, 0.0709, 0.8885],
    upperarm_l: [0.2794, 0.8719, -0.3992, 0.0477], lowerarm_l: [0.6885, 0.2452, 0.2691, 0.6273], hand_l: [0, 0.364, 0, 0.9314],
  } },
  // he strolls with it on his shoulder
  carry: { Walk_Loop: { upperarm_r: [-0.4114, -0.2261, 0.5571, 0.685], lowerarm_r: [0.8991, 0.0969, 0.2539, 0.3431], hand_r: [-0.121, 0.2686, 0.042, 0.9547] } },
  // a salute before a critical blow, and he does not mean it
  brace: { arm: { upperarm_r: [0.0162, -0.5566, 0.6032, 0.5711], lowerarm_r: [0.809, -0.187, -0.3465, 0.4365], hand_r: [-0.577, 0.1121, -0.5184, 0.6211] }, lean: 0.04, twist: 0.2 },
  chin: -0.3,
  dress(f, { ink, body, legs, parts, bones }) {
    const part = (end) => Object.entries(parts).find(([n]) => n.endsWith(end))[1];
    for (const n of ["_Belt_1", "_Belt_2", "_Bracer", "_Boots"]) part(n).visible = false;
    const iron = (o = {}) => ink({ kind: "metal", matter: "iron", lit: true, color: IRON, gilt: SILVER, gloss: 1.1, sheen: 0.36, ...o }), cloth = (color, o = {}) => ink({ kind: "cloth", color, ...o });
    const m = { iron: iron(), cap: iron({ gild: thorned() }), shin: iron({ gild: gilding((x, w, h) => { briar(x, w * 0.5, h * 0.9, -PI / 2, h * 0.74, 60); }, 512) }), silver: iron({ color: SILVER, sheen: 1 }), coat: cloth(CRIMSON), facing: cloth(LINING), leather: cloth(LEATHER, { matter: "leather" }), strap: cloth(0x231a1d, { matter: "leather" }), scarf: cloth(0x2b242e), sole: cloth(0x4a383a, { matter: "leather" }) };

    /* what he is made from: the tunic becomes the coat, its sleeves end under the elbow, and from there his arms are bare down to the gloves */
    cut(body, (v) => v.y > 1.05 && v.y < 1.46);
    body.material = m.coat;
    legs.material = cloth(TROUSERS, { normalMap: legs.material.normalMap, normalScale: 1.25 });
    const arms = part("_Arms_1"), normal = arms.material.normalMap, P = arms.geometry.index, v = V(0, 0, 0), sorted = [[], [], []];
    for (let k = 0; k < P.count; k += 3) { const t = [0, 1, 2].map((n) => P.getX(k + n)), out = max(...t.map((i) => abs(arms.getVertexPosition(i, v).x))); sorted[out < 0.51 ? 0 : out < 0.645 ? 1 : 2].push(...t); }
    [cloth(CRIMSON, { normalMap: normal, normalScale: 1 }), ink({ kind: "skin", color: BARE, shade: SHADE }), cloth(0x2a2024)].forEach((mat, i) => {
      const o = i ? arms.clone() : arms; o.geometry = arms.geometry.clone().setIndex(sorted[i]); o.material = mat;
      if (i) { arms.parent.add(o); o.bind(arms.skeleton, arms.bindMatrix); }
    });

    /* the leather over his chest, down to the belt, laced shut down the middle */
    const chest = moulded(body, { from: -1.0, to: 1.0, z: -0.01, smooth: 40, top: (u) => 1.448 + 0.02 * mid(u), bottom: () => 1.06, lift: (u, v) => 0.012 + 0.008 * bump(mid(u), 0.3) * sin(min(1, v * 1.1) * PI) });
    f.bolt("spine_03", plate(chest, { mat: m.leather, trim: m.strap, edge: "none", nu: 50, nv: 34 }));
    for (const u of [0.5, 0.36, 0.64]) f.bolt("spine_03", tubeOn((t) => chest(mix(0.5, u, 0.35 + 0.65 * ease(0, 0.5, t)), t * 0.985 + 0.005), 0.0028, m.strap));
    for (const y of [0.4, 0.56, 0.72]) {
      const band = (u, v) => chest(mix(0.27, 0.73, u), y + (v - 0.5) * 0.062).add(V(0, 0, 0.0055));
      f.bolt("spine_03", plate(band, { mat: m.strap, trim: m.strap, edge: "none", nu: 24, nv: 3, thick: 0.004 }));
      const b = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0038, 6, 4), m.silver); b.rotation.z = PI / 4; f.bolt("spine_03", b, ...band(0.5, 0.5).add(V(0, 0, 0.005)).toArray());
    }

    /* the coat over it, open in front. Its edge is turned back into a lapel that shows the lining */
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", side = (u) => (s > 0 ? u : 1 - u);
      const front = moulded(body, { from: s > 0 ? 0.42 : -1.62, to: s > 0 ? 1.62 : -0.42, z: -0.01, smooth: 30, nu: 30, top: (u) => 1.468 - 0.13 * pow(max(0, side(u) - 0.42) / 0.58, 1.5), bottom: () => 1.045, lift: (u) => 0.021 * (1 - ease(0.6, 1, side(u))) + 0.004 });
      const at = (k, v) => front(side(k), v);       // k: 0 at its front edge
      // the edge of it stays with the leather, and round his side it bends with his back, as what is behind it does. All of it stiff, it hung over the belt there like a flap
      const cloak = plate(front, { mat: cloth(0xffffff, { map: upper(s > 0 ? 3 : 4) }), trim: m.silver, edge: "none", nu: 30, nv: 24, thick: 0.006 });
      cloak.userData.share = (x, y, z) => { const k = ease(0.75, 1.5, atan2(abs(x), z + 0.01)); return upright(y).map(([b, w]) => [b, w * k + (b === "spine_03" ? 1 - k : 0)]); };
      f.bolt("spine_03", cloak);
      f.bolt("spine_03", tubeOn((t) => at(0, t), 0.0046, m.silver));
      const wide = (v) => 0.36 * pow(1 - v, 0.8) + 0.01, lapel = (u, v) => { const p = at(wide(v) * (s > 0 ? u : 1 - u), v * 0.66), o = V(p.x, 0, p.z + 0.01).normalize(); return p.addScaledVector(o, 0.008 + 0.01 * (s > 0 ? u : 1 - u)); };
      f.bolt("spine_03", plate(lapel, { mat: m.facing, trim: m.silver, nu: 14, nv: 20, bead: 0.0036, thick: 0.005 }));

      f.bolt(`clavicle_${S}`, plate(shoulder(s, { size: 1.0, from: 1.2, to: 1.86, point: 0.022 }), { mat: m.iron, trim: m.silver, edge: "foot", nu: 52, nv: 9, bead: 0.0056 }));
      f.bolt(`clavicle_${S}`, round(plate(shoulder(s, { size: 1.08, from: 0.002, to: 1.42, point: 0.056 }), { mat: m.cap, trim: m.silver, edge: "foot", nu: 60, nv: 20, bead: 0.0066 }), 60, 20));

      /* the arm lies along x in the bind pose. ring() is a band round it: from and to are how far out from the middle of him, r how thick there */
      const ring = (from, to, r) => (u, v) => { const a = u * 2 * PI * s, x = mix(from, to, v), R = r(v); return V(s * x, 1.455 + sin(a) * R, -0.071 + cos(a) * R); };
      f.bolt(`lowerarm_${S}`, plate(ring(0.466, 0.516, (v) => 0.0585 + 0.0085 * sin(v * PI) + 0.002 * v), { mat: m.coat, trim: m.coat, edge: "none", nu: 28, nv: 8, thick: 0.008 }));
      f.bolt(`lowerarm_${S}`, plate(ring(0.508, 0.53, (v) => 0.0595 + 0.0065 * sin(v * PI)), { mat: m.facing, trim: m.facing, edge: "none", nu: 28, nv: 6, thick: 0.007 }));
      f.bolt(`lowerarm_${S}`, plate(ring(0.6, 0.678, (v) => mix(0.054, 0.0405, ease(0, 0.8, v))), { mat: m.leather, trim: m.strap, edge: "none", nu: 28, nv: 8, thick: 0.004 }));
      f.bolt(`lowerarm_${S}`, plate(ring(0.648, 0.664, () => 0.0455), { mat: m.strap, trim: m.strap, edge: "none", nu: 28, nv: 3, thick: 0.004 }));
    }

    // its back, cut in two with a yoke across the shoulders
    const behind = moulded(body, { from: 1.5, to: 2 * PI - 1.5, z: -0.01, smooth: 30, nu: 40, top: () => 1.46, bottom: () => 1.05, lift: () => 0.012 });
    tailor(f, bones).wear(behind, (u, v) => upright(mix(1.46, 1.05, v)), cloth(0xffffff, { map: upper(6, true) }), { nu: 44, nv: 26, thick: 0.004 });
    body.visible = false;      // the coat and the leather have all of him

    // over his shoulders, from inside the foot of the collar out under the plates, on the slope of his neck. Behind it ends in one seam on the back of the coat
    const yoke = (u, v) => {
      const th = mix(0.7, 2 * PI - 0.7, u), c = cos(th), side = abs(sin(th)), w = ease(0.07, -0.4, c), p = V(sin(th) * mix(0.09, 0.196, v), 1.512 - 0.008 * ease(0, 0.1, v) - 0.026 * side * ease(0.25, 0.7, v) - 0.075 * pow(v, 7), c * mix(0.074, c < 0 ? 0.134 : 0.105, v) - 0.03);
      if (!w) return p;
      const e = behind(min(1, max(0, (th - 1.5) / (2 * PI - 3))), 0.075), n = V(e.x, 0, e.z + 0.03).normalize(), end = e.addScaledVector(n, 0.0055), from = V(sin(th) * 0.09, 1.512, c * 0.074 - 0.03), bend = from.clone().lerp(end, 0.7).setY(1.502), a = 1 - v;
      return p.lerp(from.multiplyScalar(a * a).addScaledVector(bend, 2 * a * v).addScaledVector(end, v * v), w);
    };
    f.bolt("spine_03", plate(yoke, { mat: m.coat, trim: m.coat, edge: "none", nu: 56, nv: 14, thick: 0.004 }));

    // the collar, and a black scarf that fills the throat of it
    const stand = (u, v) => {
      const th = mix(0.66, 2 * PI - 0.66, u), back = 0.5 - 0.5 * cos(th), out = 0.004 + 0.014 * back;
      return V(sin(th) * (0.106 + out * v), COLLAR.y + v * COLLAR.h * mix(0.62, 1.1, back), cos(th) * (0.084 + 0.008 * back + out * v) - 0.03);
    };
    f.bolt("neck_01", plate(stand, { mat: m.coat, trim: m.coat, edge: "none", nu: 48, nv: 6, thick: 0.006 }));
    f.bolt("neck_01", tubeOn((t) => (t < 0.12 ? stand(0, t / 0.12) : t > 0.88 ? stand(1, (1 - t) / 0.12) : stand((t - 0.12) / 0.76, 1)), 0.0034, m.silver));
    f.bolt("neck_01", plate((u, v) => { const th = (u - 0.5) * 2 * PI, R = (0.076 + 0.018 * pow(v, 1.3) + 0.02 * pow(v, 6) + 0.011 * ((v * 2.999) % 1)) * (1 - 0.2 * v * ease(0.1, -0.5, cos(th))); return V(sin(th) * (R * 1.02 + 0.022), mix(1.524 - 0.014 * cos(th), 1.424, v) + 0.012 * sin(th - 0.7) * (1 - v), cos(th) * R * 1.02 - 0.03 + 0.03 * v); }, { mat: m.scarf, trim: m.scarf, edge: "none", nu: 60, nv: 27, thick: 0.004 }));

    /* two belts: one for the coat, and under that the sword's, close on his hips and slung low on his left. It is only there where the coat is open, or it would come
       through the skirts of that, that lie on him just as close */
    const his = bespoke(f, bones), belt = moulded(body, { from: -PI, to: PI, z: -0.01, nu: 44, smooth: 12, top: () => 1.092, bottom: () => 1.052, lift: () => 0.03 });
    const slung = (u, v) => { const th = mix(-0.5, 1.05, u), y = 1.1 - 0.036 * v - 0.055 * (0.5 + 0.5 * sin(th)); return his.trunk(th, max(y, 1.05), 0.008 - 0.022 * (ease(-0.26, -0.44, th) + ease(0.7, 1.05, th))).setY(y); };
    const low = plate(slung, { mat: m.sole, trim: m.sole, edge: "none", nu: 30, nv: 3, thick: 0.005 }); low.userData.cut = true; f.bolt("pelvis", low);
    f.bolt("pelvis", plate(belt, { mat: m.strap, trim: m.strap, edge: "none", nu: 64, nv: 4, thick: 0.005 }));
    for (const [at, size, tip, cut] of [[belt(0.5, 0.5), 0.029, 0, false], [slung(0.26, 0.5), 0.0245, -0.17, true]]) {
      const b = new THREE.Mesh(new THREE.TorusGeometry(size, 0.0046, 6, 4), m.silver), turn = new THREE.Group(); b.rotation.z = PI / 4; turn.add(b); turn.scale.set(1.15, 1, 1); turn.rotation.set(0, atan2(at.x, at.z), tip);
      turn.userData.cut = cut; f.bolt("pelvis", turn, at.x * 1.04, at.y, at.z + 0.005);
    }

    /* riding boots to under the knee, and over each shin a plate like those on his shoulders, held by three straps */
    const { knee, ankle } = his.B, high = knee - 0.055;
    boots(his, { mat: cloth(0xffffff, { matter: "leather", map: coarse({ field: 0x2a2023, foot: 0.95, w: 512, h: 512, seed: 7, folds: (x, w, h) => rucked(x, w, h, { at: 0.52, n: 8, seed: 5 }) }) }), under: m.strap, top: high, peak: 0.03, off: 0.0055, long: 0.283, wide: 0.0485, toe: 2.1, heel: 0.016, sole: 0.014, cuff: m.strap, lie: (th, y) => 0.004 * sin(y * 160 + 2 * sin(th + 0.4)) * bump(y - ankle - 0.038, 0.026) });
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", shin = (u, v) => { const a = mix(-1, 1, u), th = a * 0.92 * s, tip = pow(1 - abs(a), 1.4); return his.leg(s, th, mix(high + 0.012 + 0.034 * tip, ankle + 0.092 - 0.03 * tip, v), 0.0125 + 0.007 * bump(a, 0.14) + 0.005 * ease(0.94, 1, v)); }, o = plate(shin, { mat: m.shin, trim: m.silver, nu: 26, nv: 20, bead: 0.0036, thick: 0.004 });
      o.userData.cut = true; f.bolt(`calf_${S}`, o);
      for (const y of [high - 0.06, (high + ankle) / 2 - 0.002, ankle + 0.075]) {
        strapOn(his, s, y, m.strap, { wide: 0.021, off: 0.009 });
        const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.0042, 6, 4), m.silver); clasp.rotation.set(0, s * 1.5, 0); clasp.rotateZ(PI / 4); clasp.userData.cut = true; f.bolt(`calf_${S}`, clasp, ...his.leg(s, s * 1.5, y, 0.0135).toArray());
      }
    }

    /* his head */
    const at = bones.Head.getWorldPosition(V(0, 0, 0)), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
    const fit = fitted(moods.calm, at, SKULL), { head, face } = carve({ at, skin: SKIN, ink: "#17100f", moods, make: (map, crease) => pale({ map, crease }) });
    f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: bones.neck_01.getWorldPosition(V(0, 0, 0)), at, make: (map) => pale({ map }), skin: "#bb8860", nape: 0.016, girth: 1.22, trap: 0.055, tuck: 0.007, of: head, thick: f.thick.neck }));
    f.bolt("Head", head);
    const black = ink({ kind: "hair", loose: true, color: HAIR, shade: 0x302c46 }), stubble = ink({ kind: "hair", loose: true, color: 0x2a2125, shade: 0x302c46 });
    f.bolt("Head", cap(black, fit));
    f.cloths.push(f.hair = new Hair({ bone: bones.Head, neck: bones.neck_01, collar: COLLAR, face, material: black, locks: swept().map((l) => ({ ...l, path: l.path.map(fit) })), skull: fit.skull }));
    const { locks, under } = sideburns(at, face, stubble);
    for (const o of under) f.bolt("Head", o);
    f.bolt("Head", crop({ bone: bones.Head, neck: bones.neck_01, material: stubble, locks }));

    /* the skirts of the coat, from the belt to the calf. There are two, that lap over each other behind, so that
       the coat is open there as a rider's is */
    const COLS = 19, ROWS = 14, GAP = 0.3, LAP = 0.09, skirt = ink({ kind: "cloth", map: skirts(), lining: LINING });
    for (const s of [1, -1]) f.cloths.push(new Cloth({
      rest: Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => {
        const t = r / (ROWS - 1), k = c / (COLS - 1), th = s > 0 ? mix(GAP, PI + LAP, k) : mix(-PI - LAP, -GAP, k), fold = 1 + 0.075 * ease(0, 0.6, t) * sin(c * PI / 2), out = (1 + 0.8 * t) * fold * (s > 0 ? 1.02 : 1);
        return V(sin(th) * 0.158 * out, 1.064 - t * 0.754, cos(th) * 0.13 * out - 0.006 - 0.02 * t);
      })),
      bones: Array(COLS).fill(bones.pelvis), capsules: ["l", "r"].flatMap((n) => [[bones[`thigh_${n}`], bones[`calf_${n}`], 0.112], [bones[`calf_${n}`], bones[`foot_${n}`], 0.122]]),
      about: ["thigh", "calf", "foot"].map((n) => [bones[`${n}_l`], bones[`${n}_r`]]), wind: 0.45, scale: 1.04, material: skirt,
    }));

    const gear = { bright: iron({ matter: "blade", color: STEEL, sheen: 1 }), iron: iron({ color: 0x5a5a62 }), grip: cloth(GRIP, { matter: "leather" }), wrap: cloth(0x3d0d12, { matter: "leather" }) };
    f.arm(longsword(gear), {});
    f.reach = [[0, 0.2, 0], [0, 1.02, 0]];
    f.gear = () => ({ sword: longsword(gear), plate: shoulderAlone(m) });      // by themselves, for his sheet
  },
};

/* a bead along a line that lies on some surface: at(t), t from 0 to 1 */
function tubeOn(at, r, mat, n = 40) { return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => at(i / 23))), n, r, 6), mat); }

/* his left shoulder plate, with nobody in it */
function shoulderAlone(m) {
  const g = new THREE.Group();
  for (const [o, mat, bead, nv] of [[{ size: 1.0, from: 1.2, to: 1.86, point: 0.022 }, m.iron, 0.0056, 9], [{ size: 1.08, from: 0.002, to: 1.42, point: 0.056 }, m.cap, 0.0066, 20]]) g.add(plate(shoulder(1, o), { mat, trim: m.silver, edge: "foot", nu: 60, nv, bead }));
  g.children.forEach((c) => c.position.set(-0.19, -1.46, 0.054));
  return g;
}
