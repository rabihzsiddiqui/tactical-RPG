/* Kaelen's hair: five hundred and some locks, each its own small chain, so it
   sways when he breathes and streams when he moves.

   First every lock is grown. It leaves the scalp the way it is combed, away
   from the parting and back, stands up off it a little, and is bent over by
   its own weight as it gets longer, the way hair falls: one unbroken curve
   from root to tip. comb() is the flow they all share, so that neighbours lie
   together and the whole head runs one way. They are rooted all over: along
   the hairline, down the temples, above the ears and round the nape, and
   reach() draws them in to the outline his sheet gives them.

   Then it is let go. That shape is what a lock springs back to, stiffly at
   the root and hardly at all at the tip. Between the two the points keep the
   speed they had, as in cloth.js, and the wind leans on them.

   All of it is modelled in the head's bind space and lives in the world. */

import * as THREE from "three";
import { settled } from "./tape.js";
import { paced } from "./cloth.js";
import { seeded } from "./ornament.js";
import { flare, moulded } from "./armour.js";

export const SKULL = { c: new THREE.Vector3(0, 1.721, -0.015), r: new THREE.Vector3(0.081, 0.084, 0.101) };
const V = (x, y, z) => new THREE.Vector3(x, y, z), a = V(), b = V();
const { sin, cos, min, max, pow, abs, hypot, sqrt, round, sign, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const eased = (from, to, v) => { const t = min(1, max(0, (v - from) / (to - from))); return t * t * (3 - 2 * t); };
const outward = (p) => p.clone().sub(SKULL.c).divide(SKULL.r).divide(SKULL.r).normalize();
/* how far p is out from the skull's middle, 1 being on its surface */
const depth = (p, fat) => p.clone().sub(SKULL.c).divide(SKULL.r.clone().addScalar(fat)).length();

/* a place on the scalp: out is how far down the side from the parting, back
   how far from straight up toward the nape (less than zero is toward the
   brow), both in radians, and s which side, 1 being his left. The parting is
   on his left at the brow and has come to nothing by the crown. from() is
   the same place measured from the middle of his head */
const PARTING = 0.36, EAR = 1.3;
const from = (s, out, back) => { const at = PARTING * (1 - eased(-0.45, 0.45, back)); return at + s * out * (1 - s * at / EAR); };
const scalp = (s, out, back, fat = 0) => { const th = from(s, out, back); return V(sin(th), cos(th) * cos(back), -cos(th) * sin(back)).multiply(SKULL.r.clone().addScalar(fat)).add(SKULL.c); };

/* which way hair is combed there: off the parting at the front, more and
   more straight back behind it */
function comb(s, out, back, parted) {
  const th = from(s, out, back), side = V(cos(th), -sin(th) * cos(back), sin(th) * sin(back)).multiplyScalar(s), rear = V(0, -sin(back), -cos(back));
  const k = mix(1, eased(-0.55, 0.6, back), parted);
  return side.multiplyScalar(mix(1, 0.12, k)).addScaledVector(rear, mix(0.3, 1, k)).normalize();
}

export const CAP = 0.0105;         // how far off the skull the cap lies that the locks grow from
const N = 18, ACROSS = 4;   // joints in a lock, and strips across it
const FAR = [3, 3, 4, 1.7], DOT = 0.012;      // what is left of it on the map, as cut() has it, and how wide a dot of the screen is there, in metres. See carved()
/* and how the loose ends of that swing: how fast, how soon it dies down, how much of his own movement they feel, how far they go at the most, against
   the size of his head, how far they turn back to straight down when that tips, how much of the wind is left by the time it has bent a whole lock, and
   how late each half of them is */
const SWING = { stiff: 90, tame: 6.6, felt: 0.35, most: 0.055, hang: 0.6, wind: 0.45, late: [0, 1.7] };

/* how far up the collar p is, 1 being its top edge, and how much further out
   than the collar there. Less than nothing is inside it */
function beyond(p, { y, z, h }) {
  const x = p.x / 1.08, back = p.z - z + 0.018, th = Math.atan2(x, back), up = (p.y - y) / flare(th, 1, h)[1];
  return [up, hypot(x, back) - flare(th, min(1, max(0, up)), h)[0]];
}

/* hair longer than that lies on his chest and his back. body: his trunk as a
   table of how far out it is, round him and down him, so that it is quick to
   look up; see rest(). trunk(th, y) is a place on it, th going round from the
   front to his left, and z the middle of it */
const ROUND = 32, DOWN = 24;
export function bodyOf(trunk, { from: high = 1.57, to: low = 1.15, z = -0.037 } = {}) {
  const r = new Float32Array((ROUND + 1) * (DOWN + 1));
  for (let j = 0; j <= DOWN; j++) {
    // its middle need not be where theirs is, so the ring is read again by how far round it is from there
    const ring = Array.from({ length: 2 * ROUND + 1 }, (_, i) => { const p = trunk((i / ROUND - 1) * PI, mix(high, low, j / DOWN)); return [i === 0 ? -PI : i === 2 * ROUND ? PI : Math.atan2(p.x, p.z - z), hypot(p.x, p.z - z)]; });
    for (let i = 0, k = 0; i <= ROUND; i++) { const th = (i / ROUND) * 2 * PI - PI; while (k < 2 * ROUND - 1 && ring[k + 1][0] < th) k++; const [a, b] = [ring[k], ring[k + 1]]; r[j * (ROUND + 1) + i] = mix(a[1], b[1], min(1, max(0, (th - a[0]) / (b[0] - a[0])))); }
  }
  return { high, low, z, r };
}
const outside = ({ high, low, z, r }, p) => {
  const u = (Math.atan2(p[0], p[2] - z) / (2 * PI) + 0.5) * ROUND, v = min(1, max(0, (high - p[1]) / (high - low))) * DOWN, i = min(ROUND - 1, Math.floor(u)), j = min(DOWN - 1, Math.floor(v)), k = j * (ROUND + 1) + i;
  return mix(mix(r[k], r[k + 1], u - i), mix(r[k + ROUND + 1], r[k + ROUND + 2], u - i), v - j);
};

/* the outline the hair keeps to, measured on his sheet from the front: a dome
   over the crown, then almost straight down beside the face, never much more
   than half a face wider than it on either side. 1 is on it, less is inside */
const DOME = { y: 1.742, z: -0.022, wide: 0.116, high: 0.122, front: 0.15, back: 0.132 };
/* the middle of it at p's height. Lower down it is carried back a little, all together */
const core = (p) => a.set(0, min(p.y, DOME.y), DOME.z - max(0, DOME.y - p.y) * 0.42);
function reach(p) {
  const c = core(p), more = 1 + eased(0, 0.12, c.y < DOME.y ? DOME.y - c.y : 0) * 0.07;
  const FULL = 2.4;   // 2 would be an egg. This has more hair over the temples
  return pow(pow(abs(p.x - c.x) / (DOME.wide * more), FULL) + pow(abs(p.y - c.y) / DOME.high, FULL) + pow(abs(p.z - c.z) / ((p.z > c.z ? DOME.front : DOME.back) * more), FULL), 1 / FULL);
}

/* hair that is tucked back over the ear: how far forward it may be at the
   height y, given how far forward it was over the brow */
const TUCKED = -0.062;      // how far back it is once it is all the way behind it
const behind = (y, brow) => mix(brow, TUCKED, pow(min(1, max(0, (1.8 - y) / 0.095)), 1.4));

/* grows one lock until its tip is down at the height `end`. layer: how far
   out toward that outline it lies. lift: how much it stands up at the root,
   and rise: how much of that is straight up, whichever way the scalp faces.
   sweep: how far it is combed back there. weight: how soon it bends over.
   drift: how much the air has carried it back by the tip. flick: how the tip
   turns out. frame: how far forward it may hang over the brow. tuck: below
   that it goes back over the ear, dip lower than its
   neighbours. parted: 1 to be
   combed off the parting, 0 straight back. */
function grow({ s, out, back, collar, layer = 0.85, end, lift, rise = 0, sweep = 0, weight = 0.12, drift = 0.03, flick = 0, frame = 0.06, tuck = true, dip = 0, parted = 1, stray = 0, most = 0.42 }, rnd) {
  const path = [scalp(s, out, back, CAP)], ds = 0.009, d = comb(s, out, back, parted).addScaledVector(V(0, -sin(back) * 0.4, -1), sweep).normalize().addScaledVector(outward(path[0]), lift);
  d.y += rise;
  d.add(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(stray)).normalize();
  const guess = max(0.1, path[0].y - end + 0.05);
  for (let went = 0; went < most && path.at(-1).y > end; went += ds) {
    const p = path.at(-1), t = went / guess, far = min(1, t);
    const [up, off] = beyond(p, collar);
    if (up < 0.95 && abs(off) < 0.014 || up < 0.5 && off < 0) break;   // down inside the collar: any longer and it would come out through it
    d.y -= weight * (0.7 + t);
    d.z -= drift * t;
    d.addScaledVector(b.set(p.x, 0, p.z - DOME.z).normalize(), flick * far * far * 0.35);
    const low = eased(1.77, 1.715, p.y);
    // tucked behind the ear by leaning and not by a jerk
    const rim = tuck ? behind(p.y - dip, frame) : frame;
    if (p.z > rim) d.z -= (tuck ? 5 : 7) * (p.z - rim) * (0.3 + low);
    d.normalize();
    const q = p.clone().addScaledVector(d, ds);
    // over the skull and never through it, nor into the cheek
    const room = mix(0.004, 0.016, layer) * min(1, 0.4 + went * 14), k = depth(q, room);
    if (k < 1 && q.y > SKULL.c.y - 0.03) q.sub(SKULL.c).divideScalar(k).add(SKULL.c);
    const wall = 0.076 + room * 0.6;
    if (q.z > -0.05 && abs(q.x) < wall) q.x = mix(q.x, s * wall, low * 0.3);
    // and drawn in to the outline, all but the tip
    const most = layer + flick * far * far, r = reach(q);
    if (r > most) { core(q); q.sub(a).multiplyScalar(mix(1, most / r, 0.6)).add(a); }
    d.lerp(q.clone().sub(p).normalize(), 0.7).normalize();
    path.push(q);
  }
  for (let pass = 0; pass < 14; pass++) for (let i = 1; i < path.length - 1; i++) path[i].multiplyScalar(2).add(path[i - 1]).add(path[i + 1]).multiplyScalar(0.25);
  return new THREE.CatmullRomCurve3(path).getSpacedPoints(N);
}

/* every lock on his head: { path, wide, twist, tint, lee: how much of the wind it gets, over: whether it hangs over the collar,
   brow: if it is tucked behind the ear, how far forward it may be above, hold: how much of it, from the root, is fast to his head,
   hang: its row of HANG, cheek: which side of his face it hangs down, if it starts out lying on the skin there,
   ear: whether it is one of those that hang over an ear, -1 his right one and 1 his left } */
function style(seed, collar, face) {
  const rnd = seeded(seed), locks = [], any = (a, b) => a + rnd() * (b - a);
  /* locks gather into points: each follows the one that leads its bunch, more
     and more toward the tip */
  let lead = null;
  const add = (o) => {
    o.dip ??= any(-0.016, 0.01);   // or they would all turn back at one height, like the rim of a helmet
    const path = o.path ?? grow({ ...o, collar }, rnd);
    if (o.bunch) { if (o.bunch === 1) lead = path; else path.forEach((p, i) => p.lerp(lead[i], 0.85 * pow(i / N, 1.3))); }
    const [up, off] = beyond(path[N], collar), over = up < 0.85 && off > 0.012;
    locks.push({ path, over, wide: o.wide, brow: o.path || o.tuck === false ? null : o.frame ?? 0.06, dip: o.dip, hold: o.hold ?? 0, cheek: o.cheek ?? 0,
      hang: o.hang ?? (o.cheek ? 3 : o.path ? 1 : o.tuck !== false && path[0].z > 0 ? 2 : 0), lee: o.lee ?? (o.path ? 0 : o.tuck === false ? 0.3 : 1),
      ear: (o.tuck === false || !!o.cheek) && path[N / 2].z < (o.cheek ? -0.01 : 0) ? sign(path[N / 2].x) : 0, twist: o.twist ?? any(-0.35, 0.35), tint: rnd() * 3 });
  };
  for (const s of [1, -1]) {
    // lowest, from above the ear round to the nape: close to the neck and into the collar
    for (let i = 0; i < 20; i++) { const back = mix(0.15, 2.0, (i + rnd() * 0.6) / 20), low = eased(1.1, 1.8, back); add({ s, out: any(1.0, 1.3) * mix(1, i % 2 ? 0.5 : 0.12, low), back, layer: any(0.66, 0.74), end: any(1.535, 1.57), lift: 0.1, lee: 0.5, twist: 0, wide: any(0.013, 0.02) }); }
    // the middle of the nape
    for (let i = 0; i < 6; i++) add({ s, out: i * 0.07, back: any(1.8, 2.0), layer: 0.64, end: any(1.535, 1.56), lift: 0.05, lee: 0.2, twist: 0, wide: 0.018 });
    // from the edge of the hair at the temple: back over the top of the ear
    for (let i = 0; i < 16; i++) { const t = (i + rnd() * 0.5) / 16, bunch = i % 3 + 1; add({ s, bunch, out: mix(0.4, 1.3, t), back: mix(-0.86, -0.32, t), layer: any(0.78, 0.88), end: any(1.55, 1.62), lift: any(0.15, 0.3), sweep: mix(0.7, 1.3, t), lee: 0.6, weight: any(0.09, 0.12), drift: 0.04, wide: any(0.009, 0.014), stray: 0.12 }); }
    // the mass of it, in rows from the sides up to the parting, each lying over the last and cut a little shorter
    for (const [row, out, n, end] of [[0, 1.12, 10, 1.55], [1, 0.84, 13, 1.54], [2, 0.56, 14, 1.545], [3, 0.3, 14, 1.55], [4, 0.09, 14, 1.56]].map(([row, out, n, end]) => [row, out, s < 0 ? round(n * 1.2) : n, end])) for (let i = 0, cut = 0; i < n; i++) {
      const t = (i + rnd() * 0.7) / n, back = mix([-0.1, -0.45, -0.68, -0.76, -0.8][row], 1.35, pow(t, 0.95)), bunch = i % 3 + 1;
      if (bunch === 1) cut = any(-0.045, 0.055);   // each bunch ends where it likes, or the hem would look trimmed
      add({ s, bunch, out: out + any(-0.09, 0.09), back, layer: 0.8 + row * 0.04 + rnd() * 0.05, end: end + cut + (bunch - 1) * 0.018 - eased(0.2, 1, back) * 0.018, lift: mix(0.2, 0.75, row / 4) * mix(1, 0.6, eased(-0.5, 0.3, back)) * any(0.8, 1.2), rise: row * 0.16, sweep: 0.5, weight: any(0.1, 0.14), drift: any(0.03, 0.07) * eased(-0.7, 0, back), flick: any(0, 0.25), wide: any(0.01, 0.017), stray: 0.15 });
    }
    // his bangs, from the hairline: straight up off the brow, over in an arch, and down. They cross the ends of
    // the circlet and go back over the ear, but for two on his left that fall loose before it
    const n = s < 0 ? 16 : 11;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), out = mix(0.02, 0.7, u), back = -Math.acos(min(1, 0.6 / cos(from(s, out, -1)))), loose = s > 0 && (i === 3 || i === 6);
      add({ s, out, back: back + any(0, 0.08), layer: any(0.92, 1), end: loose ? any(1.61, 1.69) : any(1.55, 1.61), lift: any(0.5, 0.7), rise: mix(1.4, 0.5, u) * any(0.85, 1.15), sweep: loose ? -0.2 : 0.1, weight: any(0.13, 0.16), drift: loose ? 0 : 0.03, flick: any(0, 0.08), wide: loose ? any(0.003, 0.006) : any(0.009, 0.014), frame: mix(0.07, 0.045, u), tuck: !loose, stray: 0.1 });
    }
    // and in front of those, some that turn over sooner and come down slantwise, off the parting and over the corner of his forehead
    for (let i = 0; i < 9; i++) {
      const u = i / 8, out = mix(0.0, s < 0 ? 0.5 : 0.35, u), back = -Math.acos(min(1, 0.59 / cos(from(s, out, -1))));
      add({ s, out, back, layer: 0.95, end: any(1.56, 1.63), lift: any(0.3, 0.45), rise: mix(1.1, 0.35, u) * any(0.85, 1.15), sweep: -0.25, weight: s < 0 ? any(0.17, 0.23) : any(0.25, 0.33), drift: 0.03, flick: 0, wide: any(0.006, 0.011), frame: 0.07, stray: 0.08 });
    }
    // and a curtain of them that is never tucked back: up off the parting, over, and down past his cheek to the collar
    if (s > 0) for (let i = 0; i < 11; i++) {
      const u = i / 10, out = mix(0.0, 0.4, u), back = -Math.acos(min(1, 0.6 / cos(from(s, out, -1))));
      add({ s, out, back: back + any(0, 0.1), layer: any(0.98, 1.06), end: any(1.565, 1.65), lift: any(0.6, 0.8), rise: any(0.9, 1.3), weight: any(0.13, 0.17), drift: 0, flick: any(0.1, 0.4), wide: any(0.006, 0.012), frame: mix(0.06, 0.035, u), tuck: false, hold: 0.35, stray: 0.1 });
    }
    // on his right, the side a fight is seen from, it is thinner and lies closer: between the corner of his eye and his ear, to about the jaw
    else for (let i = 0; i < 21; i++) {
      const u = (i + rnd() * 0.5) / 21, out = mix(0.45, 0.95, u), back = -Math.acos(min(1, 0.6 / cos(from(s, out, -1))));
      add({ s, bunch: i % 3 + 1, out, back: back + any(0, 0.12), layer: any(0.8, 0.88), end: any(1.58, 1.64), lift: any(0.4, 0.6), rise: any(0.4, 0.7), weight: any(0.13, 0.17), drift: 0.02, flick: any(0, 0.12), wide: any(0.007, 0.011), frame: mix(0.05, 0.0, u), tuck: false, hold: 0.35, hang: 3, stray: 0.1 });
    }
    // up the parting, close together, so that it shows as a line and not as a bald strip. It is short: a hand's breadth back it has closed
    for (let i = 0; i < 12; i++) add({ s, out: any(0.0, 0.05), back: mix(-0.92, -0.3, (i + rnd()) / 12), layer: any(0.9, 1), end: any(1.58, 1.68), lift: any(0.4, 0.6), rise: any(0.8, 1.2), sweep: 0.3, weight: any(0.12, 0.15), drift: 0.03, flick: any(0, 0.15), wide: any(0.008, 0.012), twist: 0, stray: 0.08 });
    // right on top, where the two sides would leave a notch between them
    for (let i = 0; i < 6; i++) add({ s, out: any(0, 0.14), back: mix(-0.25, 0.5, (i + rnd()) / 6), layer: any(1.03, 1.07), end: any(1.57, 1.65), lift: any(0.4, 0.55), rise: any(0.9, 1.2), parted: 0, weight: any(0.1, 0.12), drift: 0.04, wide: any(0.014, 0.018), twist: 0, stray: 0.05 });
    // the crown: up and straight back, across the end of the parting, so that his head is round and has no dip in the middle
    for (let i = 0; i < 16; i++) add({ s, out: any(0, s < 0 ? 0.6 : 0.3), back: mix(-0.6, 0.45, (i + rnd()) / 16), layer: any(0.99, 1.06), end: any(1.56, 1.66), lift: any(0.35, 0.55), rise: any(0.9, 1.3), parted: 0.15, weight: any(0.1, 0.13), drift: any(0.03, 0.06), flick: any(0, 0.15), wide: any(0.011, 0.017), twist: 0, stray: 0.12 });
    // wisps that leave the mass part way down and curl out at the tip
    for (let i = 0; i < 16; i++) { const back = any(-0.6, 1.5); add({ s, out: any(0.3, 1.2), back, layer: any(0.92, 1), end: any(1.565, 1.64), lift: any(0.2, 0.5), sweep: 0.4, weight: any(0.09, 0.12), drift: any(0.02, 0.08) * eased(-0.6, 0, back), flick: any(0.15, 0.4), wide: any(0.004, 0.008), stray: 0.2 }); }
    // finer ones between, that break up the edges
    for (let i = 0; i < 16; i++) { const back = any(-0.6, 1.5); add({ s, out: any(0.05, 1.15), back, layer: any(0.9, 1.02), end: any(1.53, 1.66), lift: any(0.3, 0.6), sweep: 0.3, weight: any(0.11, 0.15), drift: any(0.02, 0.06) * eased(-0.6, 0, back), flick: any(0.05, 0.3), wide: any(0.003, 0.006), stray: 0.3 }); }
    // and single hairs that leave it low down, near the collar. Higher up they would stand out from his head like wire
    for (let i = 0; i < 4; i++) add({ s, out: any(0.7, 1.15), back: any(0.1, 1.3), layer: 1.04, end: any(1.56, 1.6), lift: any(0.2, 0.4), sweep: 0.4, weight: any(0.1, 0.12), drift: any(0.03, 0.06), flick: any(0.25, 0.45), wide: any(0.0016, 0.0022), stray: 0.15 });
  }
  // sideburns, on the skin itself, so that the side of his face is never bare, whatever the wind does with the rest:
  // broad where they leave the temple, down before the ear, and to a point at the corner of his jaw
  for (const s of [1, -1]) {
    const skin = moulded(face, { z: -0.01, from: s * 1.82, to: s * 0.95, top: () => 1.755, bottom: () => 1.622, lift: () => 0, reach: 0.15, nu: 20, nv: 20, smooth: 2 });
    /* u: 0 along the ear, 1 along their front edge. v: how far down */
    const on = (u, v, off) => { const p = skin(0.02 + u * mix(0.96, 0.4, pow(v, 0.9)), v); p.x += s * off; return p; };
    for (let i = 0; i < 46; i++) {
      const u = (i + rnd() * 0.6) / 46, stop = mix(1, 0.62, pow(u, 0.8)) + any(-0.1, 0);
      add({ path: new THREE.CatmullRomCurve3([0, 0.35, 0.7, 1].map((t) => on(u, stop * t, mix(0.006, 0.0015, t)))).getSpacedPoints(N), wide: any(0.0035, 0.0055), twist: 0, hold: 1 });
    }
    // the long ones grow out of the same patch. They lie on it as far as the middle of the ear, and only from there down do they hang free
    const n = s > 0 ? 10 : 13;
    for (let i = 0; i < n; i++) {
      const u = (i + rnd() * 0.7) / n, leave = mix(0.6, 0.34, u) + any(-0.05, 0.05), end = s > 0 ? any(1.57, 1.635) : any(1.575, 1.64);
      const path = [0, 0.33, 0.66, 1].map((t) => on(u, leave * t, mix(0.008, 0.005, t))), held = new THREE.CatmullRomCurve3(path).getLength();
      const from = path[3], out = any(0.002, 0.012), aft = any(-0.014, 0.008);
      for (let k = 1; k <= 5; k++) {
        const t = k / 5, p = V(from.x + s * out * t, mix(from.y, end, t), from.z + aft * t), [up, off] = beyond(p, collar);
        if (up < 0.95 && abs(off) < 0.014) break;
        path.push(p);
      }
      const whole = new THREE.CatmullRomCurve3(path);
      add({ path: whole.getSpacedPoints(N), cheek: s, hold: held / whole.getLength(), lee: 0.28, wide: s > 0 ? any(0.004, 0.009) : any(0.003, 0.0075), twist: any(-0.2, 0.2) });
    }
  }
  // a few single ones that have slipped forward and lie along his cheek, on the side a fight is seen from
  {
    const skin = moulded(face, { z: -0.01, from: -1.5, to: -0.62, top: () => 1.755, bottom: () => 1.615, lift: () => 0.004, reach: 0.15, nu: 20, nv: 20, smooth: 2 });
    for (const [u0, u1, end] of [[0.42, 0.6, 0.86], [0.3, 0.36, 1]]) add({ path: new THREE.CatmullRomCurve3([0, 0.3, 0.6, 0.85, 1].map((t) => skin(mix(u0, u1, sin(t * 2.2) / 0.81 * 0.9), 0.05 + (end - 0.05) * t))).getSpacedPoints(N), wide: any(0.0014, 0.002), twist: 0, hold: 0.5, cheek: -1, lee: 0.12 });
  }
  // thin strands that have come loose and hang down across the brow
  const over = (x, y, d) => { const r = SKULL.r.clone().addScalar(d), u = (x - SKULL.c.x) / r.x, v = (y - SKULL.c.y) / r.y; return V(x, y, SKULL.c.z + r.z * Math.sqrt(max(0.02, 1 - u * u - v * v))); };
  for (const [x0, y0, x1, y1, x2, y2, wide] of [
    [-0.031, 1.786, -0.043, 1.761, -0.049, 1.737, 0.0017], [-0.05, 1.778, -0.066, 1.755, -0.079, 1.722, 0.0027],
    [0.034, 1.785, 0.046, 1.759, 0.053, 1.73, 0.0019], [0.053, 1.776, 0.066, 1.75, 0.073, 1.718, 0.0024],
  ]) add({ path: new THREE.CatmullRomCurve3([over(x0, y0, 0.01), over(x1, y1, 0.017), over(mix(x1, x2, 0.6), mix(y1, y2, 0.5), 0.02), over(x2, y2, 0.022)]).getSpacedPoints(N), wide, twist: 0 });
  return locks;
}

/* the cap underneath, so no scalp shows between locks. Fixed to the head */
export function cap(mat, fit) {
  const g = new THREE.SphereGeometry(1, 48, 24, 0, PI * 2, 0, PI * 0.62);
  const C = g.attributes.position;
  for (let i = 0; i < C.count; i++) {
    const p = V(C.getX(i), C.getY(i), C.getZ(i));
    // the hairline: high over the brow, with a peak in the middle, level along the top of the ear, and down to the nape behind
    const line = 0.58 - 0.66 * eased(0.74, 0.26, p.z) - 0.67 * eased(-0.16, -0.42, p.z) - (p.z > 0 ? 0.05 * Math.exp(-Math.pow(p.x / 0.2, 2)) : 0);
    if (p.y < line) { p.y = line; const f = Math.sqrt(max(0, 1 - line * line)) / max(1e-3, hypot(p.x, p.z)); p.x *= f; p.z *= f; }
    p.multiply(SKULL.r.clone().addScalar(CAP)).add(SKULL.c);
    fit?.(p);
    C.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.userData.light = true;   // its shadow falls on the face in red streaks that read as wounds
  return m;
}

/* where along a lock it stops tipping with the head and starts to hang, where it
   hangs altogether, and how nearly straight down that is: for one that falls
   free, one that lies on the skin, one held up by the ear on its way back, and
   one before the ear. That one tips further with him, or it would hang across
   his eye whenever he leans into a blow */
const HANG = [[0.05, 0.6, 0.9], [0.05, 0.6, 0.1], [0.4, 0.85, 0.85], [0.45, 0.9, 0.5]];
const STEP = 1 / 90, KEEP = 0.9;   // seconds a step, and how much of its speed a point has left after one
const LONG = 2;                    // how many of those steps are taken in one for someone who stands about far off
const UP = new THREE.Vector3(0, 1, 0), tipped = new THREE.Quaternion(), level = new THREE.Quaternion(), between = new THREE.Quaternion();
const along = new THREE.Vector3(), n = new THREE.Vector3(), out = new THREE.Vector3(), to = V(), c = V(), one = V(), root = new THREE.Matrix4(), NONE = new Float32Array(0);
/* the point that is being moved, and the same one in the head's own space. There are ten thousand of them, a few
   times each in a frame, so all that is done to them is written out in plain numbers, with nothing new made for it */
const at = new Float64Array(3), own = new Float64Array(3);
const through = (e, p, q) => { const x = p[0], y = p[1], z = p[2]; q[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
const FAT = 0.006;      // how much hair there is on the head at the least, that no lock may go through

/* works like a Cloth: step(), settle(), blow, and a mesh to put in the scene.
   Only its drawing waits, for draw(), until the camera is where it will be */
export class Hair {
  constructor({ bone, neck, collar, face, material, seed = 10, locks = style(seed, collar, face), skull = SKULL }) {
    this.mid = skull.c; this.fat = skull.r.clone().addScalar(FAT);
    this.bone = bone;
    this.blow = new THREE.Vector3(0, 0, -1);
    this.air = new THREE.Vector3(); this.calmer = 1;      // the wind out of doors, as a Cloth has it
    this.gust = 0; this.gustTo = 0;   // 0 the air of the ruin, 1 a gale from below, as a critical blow gathers
    this.time = 0; this.left = 0;
    this.calm = this.once = false; this.pace = 1;      // whether he stands about far off, and whether that is on a phone, see paced() in cloth.js
    this.posed = 0;       // for his portrait, 1 if he looks right in it and -1 if left: out of the wind, and the hair over the ear on our side put away behind it
    this.bind = bone.matrixWorld.clone().invert();
    this.collar = collar; this.neck = neck; this.neckBind = neck.matrixWorld.clone().invert(); this.body = new THREE.Matrix4(); this.unbody = new THREE.Matrix4();
    this.now = new THREE.Matrix4(); this.back = new THREE.Matrix4();
    this.joint(locks);
    this.whole = this.head = this.cut(1, 1, 1, 1);
    this.mesh = new THREE.Mesh(this.whole.shape, material);
    this.mesh.frustumCulled = false;
    this.mesh.userData.light = true;
  }

  /* everything about it that goes by how many joints a lock has */
  joint(locks) {
    this.locks = locks;
    const n = (this.n = locks[0].path.length - 1), M = n + 1, count = locks.length * M;
    this.turns = HANG.map(() => Array.from({ length: M }, () => new THREE.Matrix4()));
    this.to = new Float32Array(count * 3); this.pos = new Float32Array(count * 3); this.old = new Float32Array(count * 3);
    /* what is the same at every step, for each joint: the way it was grown on from the one above, how much
       of the wind it feels and how late, and how hard it is drawn back to its place. Less than 0 is fast to his head */
    this.on = new Float64Array(count * 3); this.bend = new Float64Array(count); this.late = new Float64Array(count); this.pull = new Float64Array(count).fill(-1);
    this.long = new Float64Array(count);      // and how far it is from the one above. That goes by his size
    this.locks.forEach(({ path, hold }, k) => {
      for (let i = 1; i <= n; i++) {
        const j = k * M + i, u = (i / n - hold) / (1 - hold);
        this.on.set([path[i].x - path[i - 1].x, path[i].y - path[i - 1].y, path[i].z - path[i - 1].z], j * 3);
        if (u > 0) { this.bend[j] = pow(u, 1.6); this.late[j] = u * 2.6; this.pull[j] = mix(0.42, 0.05, pow(u, 0.7)); }
      }
    });
    this.fast = new Map([[1, this.pull]]);      // the same for longer steps, by how long they are
    // how wide a lock is along its length: soon full, then running out to a long point
    const taper = Array.from({ length: M }, (_, i) => { const u = i / n; return max(0.05, mix(0.5, 1, eased(0, 0.2, u)) * (1 - pow(max(0, u - 0.3) / 0.7, 1.5))); });
    /* and for draw(): how wide it is at each, and how far its face is turned round it there, as a cosine and a sine */
    this.blade = new Float64Array(count * 3);
    locks.forEach((l, k) => { for (let i = 0; i <= n; i++) this.blade.set([l.wide * taper[i], cos(l.twist * i / n), sin(l.twist * i / n)], (k * M + i) * 3); });
  }

  /* for a phone. Whoever fights has fifty thousand points in his hair, and all of them are worked out and handed to the graphics card for every
     picture, for two people at once. On a screen as large as a hand a lock with half the joints and half the strips across is still a smooth curve.
     Call it when carved() has been, for that goes by all of them */
  coarse() {
    this.joint(this.locks.map((l) => ({ ...l, path: l.path.filter((_, i) => i % 2 === 0) })));
    this.whole.shape.dispose();
    this.whole = this.head = this.cut(1, 1, 2, 1); this.mesh.geometry = this.whole.shape;
  }

  /* a head of hair made of every so many-th lock, drawn at every so many-th
     joint and strip across, each lock so much wider than it is */
  cut(every, rows, cols, wide) {
    const of = this.locks.map((_, k) => k).filter((k) => k % every === 0), uv = [], idx = [], R = this.n / rows, C = ACROSS / cols, shape = new THREE.BufferGeometry();
    of.forEach((k, n) => {
      for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++) uv.push((j / C) * 0.35 + this.locks[k].tint, i / R * (this.locks[k].grain ?? 1));
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const v = (n * (R + 1) + i) * (C + 1) + j; idx.push(v, v + 1, v + C + 1, v + 1, v + C + 2, v + C + 1); }
    });
    for (const k of ["position", "normal"]) shape.setAttribute(k, new THREE.BufferAttribute(new Float32Array(uv.length / 2 * 3), 3));
    shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    shape.setIndex(idx);
    return { of, every, rows, cols, wide, shape };
  }

  /* On the map his whole head is some thirty dots across, and nobody can tell
     a lock from the next. So there his hair is one still piece, as it lies
     when it has come to rest, carved once and carried by his head. Two bones
     more swing about that, and the loose ends of the locks hang on those, half
     of them on each. That is all there is to move, however many locks he has.
     It comes back as a mesh that view/inked/bundle.js can put in with the rest
     of him. Call it on a chibi in his stance */
  carved() {
    const whole = this.head, M = (this.n / FAR[1] + 1) * (ACROSS / FAR[2] + 1);
    this.head = this.cut(...FAR); this.settle(); this.draw(DOT);
    const { shape: g, of, rows, cols } = this.head, { position: P, normal: Q } = g.attributes, on = new Uint16Array(P.count * 4), by = new Float32Array(P.count * 4);
    for (let v = 0; v < P.count; v++) {
      const L = of[Math.floor(v / M)], i = Math.floor(v % M / (ACROSS / cols + 1)) * rows;
      a.fromBufferAttribute(P, v).applyMatrix4(this.back); P.setXYZ(v, a.x, a.y, a.z);
      b.fromBufferAttribute(Q, v).transformDirection(this.back); Q.setXYZ(v, b.x, b.y, b.z);
      // what lies on his head stays there, and only what hangs down from it swings
      const loose = this.bend[L * (this.n + 1) + i] * eased(1, 1.5, a.sub(this.mid).divide(this.fat).length());
      on[v * 4 + 1] = 1 + L % 2; by[v * 4] = 1 - loose; by[v * 4 + 1] = loose;
    }
    g.setAttribute("skinIndex", new THREE.BufferAttribute(on, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(by, 4));
    this.head = whole;
    this.swings = SWING.late.map((late) => { const bone = new THREE.Bone(); bone.matrixAutoUpdate = false; return { bone, late, off: V(), speed: V() }; });
    this.swing(0);
    g.computeBoundingBox();
    const m = (this.still = new THREE.SkinnedMesh(g, this.mesh.material));
    m.bind(new THREE.Skeleton([this.bone, ...this.swings.map((s) => s.bone)], [this.bind, ...this.swings.map((s) => s.bone.matrix.clone().invert().multiply(this.now))]), new THREE.Matrix4());
    Object.assign(m.userData, { light: true, as: this.mesh.userData.as ?? this.mesh.id });
    return m;
  }

  /* where his head has got to, and how it is turned */
  follow() {
    const D = this.now.multiplyMatrices(this.bone.matrixWorld, this.bind);
    this.size = D.getMaxScaleOnAxis();
    this.back.copy(D).invert();
    out.copy(this.mid).applyMatrix4(D);
    D.decompose(a, tipped, b);
    along.set(0, 0, 1).applyQuaternion(tipped);
    level.setFromAxisAngle(UP, Math.atan2(along.x, along.z));
  }

  /* moves those two bones on */
  swing(dt) {
    this.follow();
    const { size, blow, air, calmer, was } = this, moved = was ? a.subVectors(out, was) : a.set(0, 0, 0), jump = moved.length() > 0.8, most = SWING.most * size;
    (this.was ??= V()).copy(out);
    this.time += dt;
    const t = this.time, breath = 0.5 + 0.5 * sin(t * 0.9) * sin(t * 0.37 + 1), n = Math.ceil(dt / 0.02), h = min(dt, 0.1) / n;
    between.slerpQuaternions(tipped, level, SWING.hang); one.setScalar(size);
    for (const { bone, late, off, speed } of this.swings) {
      const wave = sin(t * 1.7 - late), aside = 0.016 * sin(t * 1.1 + late * 1.7), lean = (0.04 * breath + 0.016 * wave) * calmer, side = 0.048 + 0.018 * wave;      // the wind, as in substep()
      to.set(blow.x * lean + blow.z * aside + air.x * side, 0, blow.z * lean - blow.x * aside + air.z * side).multiplyScalar(size * SWING.wind);
      if (jump || !dt) { off.copy(dt ? to : off.set(0, 0, 0)); speed.set(0, 0, 0); }
      else {
        off.addScaledVector(moved, -SWING.felt);
        for (let i = 0; i < n; i++) { speed.addScaledVector(c.subVectors(to, off), SWING.stiff * h).multiplyScalar(1 / (1 + SWING.tame * h)); off.addScaledVector(speed, h); }
        off.clampLength(0, most);
      }
      bone.matrix.compose(c.copy(out).add(off), between, one).multiply(root.makeTranslation(-this.mid.x, -this.mid.y, -this.mid.z));
      bone.matrixWorld.copy(bone.matrix);
    }
  }

  /* for when he is seen from far off, where that piece is shown in place of
     all this. Coming back, every lock starts from where that had it */
  thin(on) {
    if (!this.still || on === !!this.kept) return;
    this.mesh.visible = !on; this.still.visible = on; this.was = null;
    if (on) { this.kept = [this.pos, this.old]; this.pos = this.old = NONE; return; }
    [this.pos, this.old] = this.kept; this.kept = null;
    this.readBones();
    const { pos, old, to, bend, pace } = this, h = STEP * pace;
    for (let j = 0; j < bend.length; j++) {
      const { off, speed } = this.swings[Math.floor(j / (this.n + 1)) % 2], by = bend[j];
      for (let k = 0; k < 3; k++) { const x = (pos[j * 3 + k] = to[j * 3 + k] + off.getComponent(k) * by); old[j * 3 + k] = x - speed.getComponent(k) * by * h; }
    }
  }

  /* takes a box out to the tips of it */
  span(box) {
    if (this.kept) { const { boundingBox: { min: A, max: B } } = this.still.geometry; for (let i = 0; i < 8; i++) box.expandByPoint(a.set(i & 1 ? A.x : B.x, i & 2 ? A.y : B.y, i & 4 ? A.z : B.z).applyMatrix4(this.now)); return; }
    for (const k of this.head.of) box.expandByPoint(a.fromArray(this.pos, (k * (this.n + 1) + this.n) * 3));
  }

  /* where every joint wants to be. A root goes wherever the head goes, but
     down stays down: when he bows his head only the start of a lock tips with
     it, and the rest hangs as before. */
  readBones() {
    this.follow();
    const { to, locks, n, now: D } = this;
    this.unbody.copy(this.body.multiplyMatrices(this.neck.matrixWorld, this.neckBind)).invert();
    this.turns.forEach((row, k) => row.forEach((m, i) => m.makeRotationFromQuaternion(between.slerpQuaternions(tipped, level, eased(...HANG[k], i / n) * HANG[k][2]))));
    const { on, long, size } = this, passes = 4 * (n / N) ** 2;
    for (const L of this.head.of) {
      const { path, hang, brow, dip } = locks[L], turns = this.turns[hang];
      let j = L * (n + 1) * 3;
      a.copy(path[0]).applyMatrix4(D);
      at[0] = a.x; at[1] = a.y; at[2] = a.z;
      for (let i = 0; i <= n; i++, j += 3) {
        if (i) {
          const e = turns[i].elements, x = on[j], y = on[j + 1], z = on[j + 2];
          at[0] += (e[0] * x + e[4] * y + e[8] * z) * size; at[1] += (e[1] * x + e[5] * y + e[9] * z) * size; at[2] += (e[2] * x + e[6] * y + e[10] * z) * size;
          this.clear(brow, dip);
        }
        to[j] = at[0]; to[j + 1] = at[1]; to[j + 2] = at[2];
      }
      // where the ear turns a lock back, it turns in a curve
      if (brow !== null) for (let pass = 0; pass < passes; pass++) for (let c = j - n * 3; c < j - 3; c++) to[c] = (to[c - 3] + 2 * to[c] + to[c + 3]) / 4;
      for (let i = n; i > 0; i--) { j -= 3; const x = to[j] - to[j - 3], y = to[j + 1] - to[j - 2], z = to[j + 2] - to[j - 1]; long[j / 3] = sqrt(x * x + y * y + z * z); }
    }
  }

  /* moves the point out of the head, if it is in it. And the ear holds back
     what is tucked behind it, or all of it would swing forward when he bows */
  clear(brow, dip) {
    through(this.back.elements, at, own);
    const { mid, fat } = this, x = (own[0] - mid.x) / fat.x, y = (own[1] - mid.y) / fat.y, z = (own[2] - mid.z) / fat.z, kk = x * x + y * y + z * z;
    if (kk < 1) {
      const by = mix(1, sqrt(kk), eased(mid.y - 0.05, mid.y - 0.02, own[1]));
      at[0] = (at[0] - out.x) / by + out.x; at[1] = (at[1] - out.y) / by + out.y; at[2] = (at[2] - out.z) / by + out.z;
    }
    if (brow === null || own[1] >= 1.745 || own[1] <= 1.58 || own[2] <= min(brow, TUCKED)) return;
    const past = own[2] - behind(own[1] - dip, brow), held = 0.6 * eased(1.745, 1.7, own[1]) * eased(1.58, 1.64, own[1]);
    if (past > 0 && held > 0) { own[2] -= past * held; through(this.now.elements, own, at); }
  }

  /* what hangs down the side of his face is never blown into his cheek, and
     goes over the outside of his ear. x: where it hangs in still air */
  skim(side, x) {
    through(this.back.elements, at, own);
    const least = max(abs(x), mix(0, 0.089, eased(-0.012, -0.034, own[2]) * eased(1.625, 1.65, own[1]) * eased(1.735, 1.712, own[1])));
    if (own[0] * side < least) { own[0] = least * side; through(this.now.elements, own, at); }
  }

  /* and what hangs over the collar stays on the outside of it, however he
     bows. Else it would go down inside and come out through the cloth */
  rest() {
    through(this.unbody.elements, at, own);
    const lies = this.collar.body;
    if (lies) {
      const z = own[2] - lies.z, r = hypot(own[0], z), need = (outside(lies, own) + 0.014) * eased(lies.high + 0.05, lies.high - 0.03, own[1]);
      if (r < need) {
        // behind him it only goes back, and stays where it is from side to side, or it would part down the middle of his neck
        const k = need / max(0.02, r), back = eased(0.01, -0.05, z);
        own[0] *= mix(k, 1, back); own[2] = lies.z + mix(z * k, -sqrt(max(0, need * need - own[0] * own[0])), back); through(this.body.elements, own, at);
      }
      return;
    }
    if (own[2] >= 0.05) return;
    const { z } = this.collar, [up, off] = beyond(n.set(own[0], own[1], own[2]), this.collar), near = eased(1.2, 1, up) * eased(0.05, 0.02, n.z), gap = 0.012 * near - off;
    if (near <= 0 || gap <= 0) return;
    const r = hypot(n.x, n.z - z), more = 1 + gap * near / max(0.03, r);
    own[0] *= more; own[2] = z + (n.z - z) * more;
    through(this.body.elements, own, at);
  }

  settle(steps = 40) { if (this.kept) { this.was = null; this.swing(1 / 60); return; } this.gust = this.gustTo; this.readBones(); this.pos.set(this.to); this.old.set(this.to); this.was = null; settled(this, () => { for (let i = 0; i < steps; i++) this.substep(); }); this.draw(); }
  drop() { this.settle(12); }      // in the middle of a battle, as in cloth.js

  substep() {
    const { pos, old, to, locks, bend, late, long, posed, size, pace, n } = this, bx = this.blow.x, bz = this.blow.z, { air: { x: ax, z: az }, calmer } = this;
    if (!this.fast.has(pace)) this.fast.set(pace, this.pull.map((by) => (by < 0 ? by : 1 - pow(1 - by, pace))));
    const pull = this.fast.get(pace), keep = pow(KEEP, pace), even = 1 - pow(0.4, pace * (n / N) ** 2);
    this.time += STEP * pace;
    const t = this.time, breath = 0.5 + 0.5 * sin(t * 0.9) * sin(t * 0.37 + 1), wild = this.gust, tame = 1 - wild;
    const beat = t * mix(1.7, 13, wild), swing = t * mix(1.1, 9, wild), wide = mix(0.016, 0.025, wild);
    for (const L of this.head.of) {
      const first = L * (n + 1), k = first * 3;
      const { lee, over, brow, dip, cheek, path } = locks[L];   // the wind would press what hangs over his brow into it, so that only stirs from side to side
      pos[k] = to[k]; pos[k + 1] = to[k + 1]; pos[k + 2] = to[k + 2];
      // gusts travel across the head, so neighbours bend together
      const phase = to[k] * 9 + to[k + 1] * 7 + to[k + 2] * 9, aside = wide * mix(0.06, 1, lee) * sin(swing + phase * 1.7);
      for (let i = 1; i <= n; i++) {
        const g = first + i, j = g * 3, h = j - 3, by = pull[g];
        if (by < 0) { for (let c = j; c < j + 3; c++) pos[c] = old[c] = to[c]; continue; }
        const far = posed ? 0 : bend[g] * size, wave = sin(beat - late[g] + phase);
        const lean = ((0.01 + 0.04 * breath + 0.016 * wave) * calmer * tame + (0.26 + 0.04 * wave) * wild) * lee, side = (0.048 + 0.018 * wave) * tame * lee, up = ((0.008 * breath + 0.006 * wave) * tame + (0.13 + 0.04 * wave) * wild) * lee;
        let x = pos[j] + (pos[j] - old[j]) * keep, y = pos[j + 1] + (pos[j + 1] - old[j + 1]) * keep, z = pos[j + 2] + (pos[j + 2] - old[j + 2]) * keep;
        old[j] = pos[j]; old[j + 1] = pos[j + 1]; old[j + 2] = pos[j + 2];
        x += (to[j] + (bx * lean + bz * aside + ax * side) * far - x) * by;
        y += (to[j + 1] + up * far - y) * by;
        z += (to[j + 2] + (bz * lean - bx * aside + az * side) * far - z) * by;
        // as long as it was grown, measured from the joint above
        const dx = x - pos[h], dy = y - pos[h + 1], dz = z - pos[h + 2], f = long[g] / (sqrt(dx * dx + dy * dy + dz * dz) || 1e-6);
        at[0] = pos[h] + dx * f; at[1] = pos[h + 1] + dy * f; at[2] = pos[h + 2] + dz * f;
        this.clear(brow, dip);
        if (cheek) this.skim(cheek, path[i].x);
        if (over && (i > n / 2 || this.collar.body)) this.rest();
        pos[j] = at[0]; pos[j + 1] = at[1]; pos[j + 2] = at[2];
      }
      // it bends along its whole length, and never in a zigzag where one joint has been pushed aside and the next has not
      for (let c = k + 3; c < k + n * 3; c++) pos[c] = mix(pos[c], to[c] + (pos[c - 3] - to[c - 3] + pos[c + 3] - to[c + 3]) / 2, even);
    }
  }

  step(dt) {
    if (this.kept) { if (dt > 0) this.swing(dt); return; }
    const pace = paced(dt, this.calm ? LONG : 1, this.once, STEP), ratio = pace / this.pace, { pos, old } = this, h = STEP * pace;
    if (ratio !== 1) { for (let i = 0; i < old.length; i++) old[i] = pos[i] + (old[i] - pos[i]) * ratio; this.pace = pace; }      // how fast each point goes is counted in steps
    this.readBones();
    const jump = hypot(this.pos[0] - this.to[0], this.pos[1] - this.to[1], this.pos[2] - this.to[2]);
    if (jump > 0.8) { this.drop(); return; }
    // most of a dash is taken by the hair as a whole, or it would stand out behind him like wire. Going backward,
    // nearly all of it is, or it would lie across his eyes
    if (this.was) {
      a.subVectors(out, this.was);
      a.multiplyScalar(0.72 + 0.24 * max(0, a.dot(this.blow)) / (a.length() + 1e-6));
      for (const q of [this.pos, this.old]) for (const L of this.head.of) for (let i = L * (this.n + 1) * 3, end = i + (this.n + 1) * 3; i < end; i += 3) { q[i] += a.x; q[i + 1] += a.y; q[i + 2] += a.z; }
    } else this.was = new THREE.Vector3();
    this.was.copy(out);
    this.gust += (this.gustTo - this.gust) * min(1, dt * (this.gustTo > this.gust ? 11 : 4));
    this.left = min(this.left + dt, 0.05);
    if (this.once) { this.substep(); this.left = 0; } else while (this.left >= h) { this.substep(); this.left -= h; }
  }

  /* each lock is a flat blade that swells and runs out to a point, the shape
     a brush makes, its face turned out from the head. It is lit half as
     itself and half as part of one round mass, or every lock would flash on
     its own like a shard of glass. pixel: how wide one is where he stands. A
     tip finer than that would break up into a row of dots. */
  draw(pixel = 0) {
    if (this.kept) return;
    out.copy(this.mid).applyMatrix4(this.now);      // the middle of this head, not of whichever was moved last
    const under = this.collar?.body ? -0.05 * this.size : -Infinity;      // hair that lies on his back has its face turned out from that, where the head would have it look down into him
    const { pos, size, blade, n, posed } = this, { of, rows, cols, wide, shape } = this.head, P = shape.attributes.position, Q = shape.attributes.normal, p = P.array, q = Q.array, { x: ox, y: oy, z: oz } = out;
    // what is the same for every blade: how far across it each point is, how much of its width that is raised there, and how much its face shows of the lock itself
    const strips = ACROSS / cols, side = [], hump = [], own = [], least = pixel * 0.8;
    for (let g = 0; g <= strips; g++) { const s = (g / strips) * 2 - 1; side.push(s); hump.push((1 - s * s) * 0.32); own.push(0.45 / sqrt(1 + s * s * 0.36)); }      // n and the way across are square to each other
    let v = 0;
    for (const k of of) {
      const base = k * (n + 1), away = posed && this.locks[k].ear === -posed;
      for (let i = 0; i <= n; i += rows) {
        const j = (base + i) * 3, h = i ? j - 3 : j, m = i < n ? j + 3 : j, X = pos[j], Y = pos[j + 1], Z = pos[j + 2];
        // d: along the lock. a: out from the head. n: its face, which is as much of a as is square to d, turned round it
        let dx = pos[m] - pos[h], dy = pos[m + 1] - pos[h + 1], dz = pos[m + 2] - pos[h + 2], f = 1 / (sqrt(dx * dx + dy * dy + dz * dz) || 1);
        dx *= f; dy *= f; dz *= f;
        let ax = X - ox, ay = max(under, Y - oy), az = Z - oz;
        f = 1 / (sqrt(ax * ax + ay * ay + az * az) || 1); ax *= f; ay *= f; az *= f;
        f = ax * dx + ay * dy + az * dz;
        let nx = ax - dx * f, ny = ay - dy * f, nz = az - dz * f;
        f = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= f; ny *= f; nz *= f;
        const sx = dy * nz - dz * ny, sy = dz * nx - dx * nz, sz = dx * ny - dy * nx, C = blade[j + 1], S = blade[j + 2];
        const cx = sx * C - nx * S, cy = sy * C - ny * S, cz = sz * C - nz * S;     // across it
        nx = nx * C + sx * S; ny = ny * C + sy * S; nz = nz * C + sz * S;
        const w = away ? 0 : max(blade[j] * wide * size, least);
        ax *= 0.55; ay *= 0.55; az *= 0.55;
        for (let g = 0; g <= strips; g++, v += 3) {
          const s = side[g], t = s * w, up = hump[g] * w, e = own[g], r = s * 0.6 * e;
          p[v] = X + cx * t + nx * up; p[v + 1] = Y + cy * t + ny * up; p[v + 2] = Z + cz * t + nz * up;
          const bx = nx * e + cx * r + ax, by = ny * e + cy * r + ay, bz = nz * e + cz * r + az, u = 1 / (sqrt(bx * bx + by * by + bz * bz) || 1);
          q[v] = bx * u; q[v + 1] = by * u; q[v + 2] = bz * u;
        }
      }
    }
    P.needsUpdate = Q.needsUpdate = true;
  }
}

/* hair too short to hang or to blow about. It is grown like any other and
   combed once, and from then on it is one still piece that goes where his head
   goes. far is a lighter shape of it, for the map; see lighten() in
   view/inked/light.js. grown: it follows his face when that changes, as a
   beard has to. tip: half as wide as every lock still is at its very end */
export function crop({ material, tip = 0.0015, ...o }) {
  const hair = new Hair({ ...o, material }), shape = (tip, ...how) => { hair.head = hair.cut(...how); hair.readBones(); hair.pos.set(hair.to); hair.draw(tip); return hair.head.shape; };
  const m = new THREE.Mesh(shape(tip, 1, 3, 2, 1), material);
  Object.assign(m.userData, { light: true, grown: true, far: shape(0.0015, 3, 6, 4, 1.7) });
  return m;
}
