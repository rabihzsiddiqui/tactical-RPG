/* Cloth and leather cut to whoever wears it. What tailor() in nessa.js makes
   lies on the body of the kit and is drawn over again with it. That will do for
   a sleeve, but a boot, a leg wrapped in strips or a plate over the chest shows
   the shape of what is in it, and so these are laid on his own body as bodies.js
   has it, and stay as they were cut.

   Everything is in the space he is in once he has that body: arms straight out,
   in metres before he is made taller. Left and right are both modelled, s is 1
   for his left. See Anatomy.on() for what an angle is on each limb. */

import * as THREE from "three";
import { CUT } from "./anatomy.js";
import { through } from "./face.js";
import { tailor, upright } from "./nessa.js";
import { canvas, seeded, texture } from "./ornament.js";
import { kept } from "./tape.js";

const { PI, abs, cos, max, min, pow, sign, sin, sqrt } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* what they are made with: the tailor's tools, for points on him as he is. off is how far outside of what bodies.js has him wear there.
   over(p) is where a place on the kit's trunk comes to be on his */
export function bespoke(f, bones) {
  const A = f.anatomy, T = tailor(f, bones, CUT), to = (n) => A.joint(bones[n], T.at(n));
  const side = (limb) => (s, th, at, off = 0) => { const p = A.on(limb, th, at, off); p.x *= s; return p; };
  return { ...T, A, B: A.B, at: to, trunk: (th, y, off = 0) => A.on("trunk", th, y, off), leg: side("leg"), arm: side("arm"), upright: (y) => upright(A.low(y)), over: (p) => V(...A.move(0, 1, p.x, p.y, p.z)) };
}

/* ------------------------------------------------------------------ boots */

/* where a foot goes, from the heel at 0 to the toe at 1: over the instep, and down behind the heel and along the sole. How far along it each is, and
   how high, for one that is as long as 0.27. Both are told by the same w, so that a ring from the one to the other goes round it like a sock */
const FOOT = {
  over: [[0, 0.4, 0.122], [0.15, 0.415, 0.11], [0.3, 0.452, 0.099], [0.42, 0.505, 0.088], [0.52, 0.57, 0.0765], [0.64, 0.665, 0.0625], [0.76, 0.77, 0.0515], [0.88, 0.885, 0.0425], [0.96, 0.965, 0.0325], [1, 1, 0.02]],
  under: [[0, 0.02, 0.122], [0.15, 0.022, 0.08], [0.3, 0, 0.042], [0.42, 0.045, 0.012], [0.52, 0.2, 0.01], [0.64, 0.42, 0.01], [0.76, 0.655, 0.01], [0.88, 0.855, 0.01], [0.96, 0.955, 0.012], [1, 0.998, 0.016]],
  wide: through([[0, 0.7], [0.1, 0.71], [0.2, 0.72], [0.34, 0.66], [0.45, 0.68], [0.6, 0.89], [0.72, 1], [0.82, 0.99], [0.91, 0.9], [1, 0.82]]),
  bend: through([[0, 0], [0.35, 0.003], [0.7, 0], [0.88, -0.005], [1, -0.01]]),      // the great toe is on the inside, and the longest
};

/* his boots. Each is one skin from the toe up to the top of the shaft and shut all round, on a sole of its own.
     top, off   how high the shaft goes, and how far off his leg it is. peak: how much higher than that it is cut in front, and lower behind
     long, wide his foot, and half of how broad it is at the ball
     toe        how it ends: 2.6 for a round one, less for a point
     tall       how high it stands over the instep, against others
     heel, sole how high the heel is and how thick the sole
     lie(th, y) what the leather does by itself on the shaft
     cuff       a cord round the top
   Gives back the shaft of both, for laces and straps to lie on: leg(u, v), v from top down to the ankle, and which bones it goes with */
export function boots(k, { mat, under, top = 0.4, peak = 0, off = 0.004, long = 0.27, wide = 0.048, toe = 2.6, tall = 1, heel = 0, sole = 0.013, lie = () => 0, cuff, cuffs = 0.005, nu = 32, nv = 30, back = 0.185 }) {
  const { A: anatomy, B, wear, hem, leg } = k, z0 = anatomy.J.foot_l.z - back * long, foot = anatomy.J.foot_l.z, ya = B.ankle + 0.036, size = long / 0.27, out = {};
  // his ankle, where the shaft goes over into the foot
  const ring = (th, y) => leg(1, th, y, off + lie(th, y)), side = ring(PI / 2, ya), other = ring(-PI / 2, ya), ahead = ring(0, ya).z, behind = ring(PI, ya).z, broad = (side.x - other.x) / 2, mid = (side.x + other.x) / 2;
  const rises = (t) => heel * ease(0.62, 0.3, t), rows = (all, z) => [through(all.map(([w, t], i) => [w, i ? z0 + t * long : z])), through(all.map(([w, t, y], i) => [w, i ? y * (y > 0.03 ? mix(1, size, 0.6) * tall : 1) + rises(t) + sole - 0.012 : ya]))];
  const [fz, fy] = rows(FOOT.over, ahead), [bz, by] = rows(FOOT.under, behind);
  const round = (t) => (t < 0.13 ? sqrt(max(0, 1 - pow(1 - max(0, t) / 0.13, 2))) : t > 0.68 ? pow(max(0, 1 - pow(min(1, (t - 0.68) / 0.32), toe)), 0.52) : 1), half = (t) => wide * FOOT.wide(t) * round(t);
  const shoe = (th, w) => {
    const [z1, y1, z2, y2] = [fz(w), fy(w), bz(w), by(w)], t = ((z1 + z2) / 2 - z0) / long, down = cos(th) < 0, n = mix(2, down ? 3.4 : 2.3, ease(0.1, 0.5, w)), s = sin(th), c = cos(th), r = pow(pow(abs(s), n) + pow(abs(c), n), -1 / n);
    const across = mix(broad, max(0.0015, half(t)), ease(0, 0.42, w)), x = mix(mid, B.hip[0] + FOOT.bend(t), ease(0, 0.5, w)), crease = 0.0022 * sin(w * 52 + th) * bump(w - 0.66, 0.07) * max(0, c);
    return V(x + s * r * across, (y1 + y2) / 2 + c * r * (y1 - y2) / 2 + crease, (z1 + z2) / 2 + c * r * (z1 - z2) / 2);
  };
  const ankle = (th, y) => { const p = ring(th, y), q = ease(ya + 0.07, ya, y); return q ? p.lerp(shoe(th, 0).setY(y), q) : p; };
  const by1 = foot + 0.112 * size, by2 = by1 + 0.05 * size;
  const holds = (S) => (p) => { const a = ease(0.15, 0.07, p.y), b = ease(by1, by2, p.z); return [[`calf_${S}`, 1 - a], [`foot_${S}`, a * (1 - b)], [`ball_${S}`, a * b]]; };
  for (const [s, S] of [[1, "l"], [-1, "r"]]) {
    const turn = (u) => (u - 0.5) * 2 * PI * s, set = (p) => { p.x *= s; return p; }, share = holds(S), cutAt = (top - ya) / (top - ya + 0.24 * size);
    const skin = (u, v) => set(v < cutAt ? ankle(turn(u), mix(top + peak * cos(turn(u)), ya, v / cutAt)) : shoe(turn(u), pow((v - cutAt) / (1 - cutAt), 0.9)));
    wear(skin, (u, v) => share(skin(u, v)), mat, { nu, nv, thick: 0.002, round: true });
    /* the sole, that stands out a little all round, and the heel under it. Each is a rim, and closed underneath: [how high, how far in from the rim, 1 for the middle
       of the foot], row by row. The sole goes in under the shoe at the top as well, or whoever lifts his heel shows daylight between the two */
    const slab = (all, t0, t1, out = 0.003) => (u, v) => {
      const [y, k] = all[Math.round(v * (all.length - 1))], a = (u % 1) * 2 * PI * s, t = mix(t0, t1, (1 - cos(a)) / 2), l = y === null ? 0 : y + rises(t), e = sign(sin(a)) * (half(min(0.997, max(0.004, t))) + out * ease(0, 0.02, abs(sin(a))));
      return set(V(B.hip[0] + FOOT.bend(t) + e * (1 - k), l, z0 + (t * (1 + 0.007 / long) - 0.0035 / long) * long + (0.003 - out) * cos(a) + (k < 1 ? k * (0.5 - t) * long : 0)));
    };
    const tread = slab([[sole + 0.004, 0.09], [sole + 0.004, 0], [0, 0], [0, 1]], 0, 1);
    wear(tread, (u, v) => share(tread(u, v)), under, { nu: 44, nv: 3, thick: 0, round: true });
    if (heel) wear(slab([[0.004, 0], [null, 0], [null, 1]], 0, 0.27, 0.0016), () => [[`foot_${S}`, 1]], under, { nu: 26, nv: 2, thick: 0, round: true });
    const shaft = (u, v) => set(ankle(turn(u), mix(top, 0.05, v) < ya ? ya : mix(top, 0.05, v)));
    if (cuff) hem((u) => skin(u, 0), (u) => share(skin(u, 0)), 0, cuffs, cuff, { n: 34, round: true });
    out[s] = { leg: shaft, share: (u, v) => share(shaft(u, v)), shoe: (th, w) => set(shoe(th * s, w)), holds: share };
  }
  return out;
}

/* a strap round one of his legs: at which height, how wide, how far off, and how much it goes up in front */
export function strapOn(k, s, y, mat, { wide = 0.022, off = 0.008, tip = 0, thick = 0.004 } = {}) {
  const S = s > 0 ? "l" : "r", on = (u, v) => { const th = (u - 0.5) * 2 * PI * s; return k.leg(s, th, y + tip * cos(th) + (0.5 - v) * wide, off); };
  return k.wear(on, () => [[`calf_${S}`, 1]], mat, { nu: 30, nv: 2, thick, round: true });
}

/* ------------------------------------------------------------------ wraps */

/* a strip of cloth wound round a limb, each turn over the edge of the last. Every turn is a ring that closes on itself, or there
   would be a place where the pen sees one turn go over into the next.
     on(th, at, off) is a place on that, and share(p) which bones it goes with. It goes up from to to from
     n     how many turns, and turn which way round they go
     step  how far the free edge of a turn, the lower one, stands off the one it lies on
     lean  how much each goes up on one side, and wild how uneven he was about it */
export function wound(k, on, share, mat, { from, to, n, step = 0.0045, lean = 0.012, wild = 0.4, seed = 1, off = 0.001, turn = 1, sides = 22 }) {
  const pitch = (from - to) / n, any = (i) => { const q = sin(i * 12.9898 + seed * 78.233) * 43758.5453; return q - Math.floor(q) - 0.5; };
  const edge = (i, th) => (i < 1 ? to : i >= n ? from : to + pitch * (i + wild * any(i)) + lean * (1 + any(i + 40) * wild * 2) * cos(th - 0.9 - any(i + 80) * wild * 2));
  // from under the turn above it down to its free edge, and round that back to the limb. How far down, how far off, how high up the picture
  const rows = [[0, 0.12, 1], [0.38, 0.62, 0.62], [1, 1, 0.02], [1, 0, 0]], w = sides + 1, N = n * rows.length * w;
  const { pos, nor } = kept(`wound ${N}`, () => {
    const pos = new Float32Array(N * 3); let c = 0;
    for (let i = 0; i < n; i++) for (const [down, out] of rows) for (let j = 0; j < w; j++) {
      const th = (j % sides) / sides * 2 * PI - 2.2, p = on(th, mix(min(from, edge(i + 1, th) + pitch * 0.3), edge(i, th), down), off + step * (i ? out : min(out, 0.3)));      // the lowest goes into his shoe
      pos[c++] = p.x; pos[c++] = p.y; pos[c++] = p.z;
    }
    const g = woven(pos, n, rows.length, w); g.computeVertexNormals(); const nor = g.attributes.normal.array;
    for (let r = 0; r < n * rows.length; r++) { const a = r * w * 3, b = a + sides * 3, m = V(nor[a] + nor[b], nor[a + 1] + nor[b + 1], nor[a + 2] + nor[b + 2]).normalize(); m.toArray(nor, a); m.toArray(nor, b); }
    return { pos, nor };
  });
  const g = woven(pos, n, rows.length, w), uv = new Float32Array(N * 2), part = new Float32Array(N), p = V(0, 0, 0);
  for (let i = 0, c = 0; i < n; i++) for (const [, , up] of rows) for (let j = 0; j < w; j++, c++) { uv[c * 2] = i * 0.37 + j / sides * turn * TURN; uv[c * 2 + 1] = up; part[c] = 1 + i; }
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("part", new THREE.BufferAttribute(part, 1));
  return k.bind(g, (i) => share(p.fromArray(pos, i * 3)), mat);
}
const TURN = 4 / 3;      // how much of the picture's length goes round once: see linen(), of which three quarters are one
function woven(pos, n, rows, w) {
  const g = new THREE.BufferGeometry(), idx = [];
  for (let i = 0; i < n; i++) for (let r = 0; r < rows - 1; r++) for (let j = 0; j < w - 1; j++) { const a = (i * rows + r) * w + j, c = a + w; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
/* what such a strip looks like: in the shade of the turn above it along its upper edge, and puckered where it was pulled tight. A picture is as long as a turn and a third, so that no two lie alike */
export function linen({ field, dark, seed = 1, w = 512, h = 64 }) {
  const rnd = seeded(seed), t = texture(canvas(w, h, (x) => {
    x.fillStyle = field; x.fillRect(0, 0, w, h);
    x.fillStyle = dark; x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= 32; i++) x.lineTo(i * w / 32, h * (0.36 + 0.07 * sin(i * PI / 8) + 0.05 * sin(i * PI / 16 * 3))); x.lineTo(w, 0); x.fill();
    for (let i = 0; i < 11; i++) {      // folds, broad at the one edge and gone before the other
      const a = (i + rnd()) * w / 11, up = rnd() < 0.5, l = h * (0.45 + 0.4 * rnd()), s = (rnd() - 0.5) * 46, y0 = up ? h * 0.25 : h, y1 = up ? h * 0.25 + l : h - l, b = 5 + 9 * rnd();
      x.beginPath(); x.moveTo(a - b, y0); x.quadraticCurveTo(a + s * 0.2, (y0 + y1) / 2, a + s, y1); x.quadraticCurveTo(a + s * 0.4 + b * 0.5, (y0 + y1) / 2, a + b, y0); x.fill();
    }
  }), { repeat: true });
  t.repeat.set(0.75, 1); return t;
}
