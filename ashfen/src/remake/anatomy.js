/* gives a figure a body of its own. Everyone is dressed on the one skeleton of
   the kit, whose waist sits low and whose limbs are plain tubes, and for a
   long time all they had of their own was how far that was stretched. Here,
   once a figure has all of its clothes on and before it moves, the whole of it
   is drawn over again: skin, cloth, plates, joints and what hangs from them, all
   by the one rule, so that whatever lay outside of something else still does.

   The rule is a row of bodies.js. It has where his joints come to be, and
   for his trunk, his neck, his thighs, calves, upper arms and forearms how much
   further out each side of them goes at each height: a chest that is deep and a
   waist that is not, a calf that is full behind and flat in front.

   All of it is in the figure's own space in the bind pose, arms straight out,
   and plain numbers wherever it runs for every point there is. */

import * as THREE from "three";
import { kept } from "./tape.js";

const { abs, atan2, cos, min, max, hypot, sin, PI } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* straight from one row to the next, and on past both ends */
function line(rows) {
  return (x) => { let r = 0; while (r + 2 < rows.length && rows[r + 1][0] < x) r++; const [a, b] = [rows[r], rows[r + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
}

/* how far out from the bone he is, clothes and all, on the kit and now: a table by how far along the bone and which way, read so that neither its
   rows nor its columns show. In every row the middle of him there comes first, for that is not always on the bone. A calf is behind it.
   from, step: where along the bone the rows are. axes: in how many directions a middle is told. round: how many ways there are, all the way round or,
   for what is the same on both sides, from straight ahead to straight behind */
class Skin {
  constructor(text, { from, step, axes, ways, closed }) {
    const raw = Uint8Array.from(atob(text), (c) => c.charCodeAt(0)), wide = 2 * axes + 2 * ways, rows = raw.length / wide, W = ways + 3;
    Object.assign(this, { from, step, rows, axes, W, per: closed ? ways / (2 * PI) : (ways - 1) / PI });
    // a row more at each end and a few columns, so that a place at the edge has neighbours like any other
    this.kit = new Float32Array((rows + 2) * W); this.own = new Float32Array((rows + 2) * W); this.mid = new Float32Array((rows + 2) * 2 * axes);
    const way = (j) => (closed ? (j + ways) % ways : abs(j) < ways ? abs(j) : 2 * (ways - 1) - j);
    for (let i = -1; i <= rows; i++) {
      const r = min(rows - 1, max(0, i)) * wide;
      for (let j = -1; j < W - 1; j++) { const at = (i + 1) * W + j + 1; this.kit[at] = raw[r + 2 * axes + way(j)] / 1000; this.own[at] = raw[r + 2 * axes + ways + way(j)] / 1000; }
      for (let k = 0; k < 2 * axes; k++) this.mid[(i + 1) * 2 * axes + k] = (raw[r + k] - 128) / 1000;
    }
    this.c = new Float64Array(2 * axes); this.was = this.is = 0;
  }
  /* the middle of him there, into c: on the kit, and then now */
  middle(at) {
    const { c, mid, axes } = this, t = min(this.rows - 1, max(0, (at - this.from) / this.step)), i = Math.round(t), u = t - i, n = 2 * axes, q = (this.q0 = (i + 1));
    const a = (this.a = (0.5 - u) * (0.5 - u) / 2), b = (this.b = 0.75 - u * u), d = (this.d = (0.5 + u) * (0.5 + u) / 2);
    for (let k = 0; k < n; k++) c[k] = a * mid[(q - 1) * n + k] + b * mid[q * n + k] + d * mid[(q + 1) * n + k];
    return c;
  }
  /* and how far out he is that way, into was and is. After middle(), for the same place */
  out(angle) {
    const { kit, own, W, q0, a, b, d } = this, f = (angle < 0 ? angle + 2 * PI : angle) * this.per, j = Math.round(f), v = f - j, l = (0.5 - v) * (0.5 - v) / 2, m = 0.75 - v * v, r = (0.5 + v) * (0.5 + v) / 2;
    const p = (q0 - 1) * W + j, q = p + W, s = q + W;
    this.was = a * (l * kit[p] + m * kit[p + 1] + r * kit[p + 2]) + b * (l * kit[q] + m * kit[q + 1] + r * kit[q + 2]) + d * (l * kit[s] + m * kit[s + 1] + r * kit[s + 2]);
    this.is = a * (l * own[p] + m * own[p + 1] + r * own[p + 2]) + b * (l * own[q] + m * own[q + 1] + r * own[q + 2]) + d * (l * own[s] + m * own[s + 1] + r * own[s + 2]);
  }
}

const LIMB = { thigh: "leg", calf: "leg", foot: "foot", ball: "foot", upperarm: "arm", lowerarm: "arm", hand: "hand", thumb: "hand", index: "hand", middle: "hand", ring: "hand", pinky: "hand", neck: "trunk", Head: "head" };
/* what a bone moves with, and which side of him: 0 trunk, 1 leg, 2 foot, 3 arm, 4 hand, 5 head. One he was given for something he carries goes with whatever that is on */
const KINDS = ["trunk", "leg", "foot", "arm", "hand", "head"];
function kindOf(bone) {
  for (let b = bone; b?.isBone; b = b.parent) { const kind = LIMB[b.name.split("_")[0]]; if (kind) return [KINDS.indexOf(kind), b.name.endsWith("_r") ? -1 : 1]; if (/^(pelvis|spine|clavicle|root)/.test(b.name)) break; }
  return [0, 1];
}

export class Anatomy {
  /* B: a row of bodies.js. bones: his, in the bind pose. was: how wide and how deep he had been stretched, against how tall, and how tall */
  constructor(bones, B, was) {
    const at = (n) => V(0, 0, 0).setFromMatrixPosition(bones[n].matrixWorld), J = Object.fromEntries(["thigh_l", "calf_l", "foot_l", "upperarm_l", "lowerarm_l", "hand_l", "neck_01", "Head"].map((n) => [n, at(n)]));
    this.B = B; this.J = J; this.was = was;
    this.fine = Math.cbrt(was[0] * was[1]);      // how large the things on him are: no more or less than when he was only stretched
    const up = [[0, 0], [J.foot_l.y, B.ankle], [J.calf_l.y, B.knee], [J.thigh_l.y, B.hip[1]], ...(B.belt ? [B.belt] : []), [J.upperarm_l.y, B.shoulder[1]], [J.neck_01.y, B.neck], [J.Head.y, B.head]], along = [[J.upperarm_l.x, B.shoulder[0]], [J.lowerarm_l.x, B.elbow], [J.hand_l.x, B.wrist]], back = (rows) => rows.map(([a, b]) => [b, a]);
    this.high = line(up); this.reach = line(along);
    this.low = line(back(up)); this.near = line(back(along));      // and from him back to the kit
    this.trunk = new Skin(B.trunk, { from: 0.9, step: 0.04, axes: 1, ways: 13, closed: false });
    this.leg = new Skin(B.leg, { from: 0.08, step: 0.06, axes: 2, ways: 16, closed: true });
    this.arm = new Skin(B.arm, { from: 0.15, step: 0.035, axes: 2, ways: 16, closed: true });
    this.mid = J.thigh_l.z; this.out = new Float64Array(3);
  }

  /* how many times as far out from the middle of him something is now that was r from it, that way round. What lies on him keeps its distance
     from him, so a plate is as thick as it was made and a rim as round, however much broader he is now. What is inside is drawn in or out with him */
  far(skin, r, angle) { skin.out(angle); return r > skin.was ? (skin.is + (r - skin.was) * this.fine) / r : skin.is / skin.was; }

  /* where a point that goes with that kind of bone comes to be, into out */
  move(kind, s, x, y, z, joint = false) {
    const { out, J, B, mid } = this;
    if (kind === 0) {
      const { trunk } = this, { trap } = B, a = abs(x), [c0, c1] = trunk.middle(y), d = z - mid - c0, r = hypot(x, d) || 1e-6;
      let k = this.far(trunk, r, atan2(a, d)), Z = mid + c1 + d * k, X = x * k; const Y = this.high(y);
      // what is close about his neck goes by that and not by his shoulders
      const neck = ease(1.42, 1.48, y) * ease(0.135, 0.085, hypot(x, z - J.neck_01.z));
      if (neck > 0) { X += (x * this.was[0] - X) * neck; Z += (mid + (z - mid) * this.was[1] - Z) * neck; }
      // out at the shoulder it goes over into his arm, and below the hip, away from the middle, into his leg, or a plate on the one would not lie on the other any more
      const arm = ease(J.upperarm_l.x * 0.45, J.upperarm_l.x, a) * ease(J.upperarm_l.y - 0.17, J.upperarm_l.y - 0.07, y), leg = ease(0.03, 0.12, a) * ease(J.thigh_l.y + 0.03, J.thigh_l.y - 0.09, y); k = max(arm, leg);
      if (k > 0) this.move(arm > leg ? 3 : 1, x < 0 ? -1 : 1, x, y, z);
      out[0] = X + (out[0] - X) * k; out[1] = Y + (out[1] - Y) * k; out[2] = Z + (out[2] - Z) * k;
      // the slope from his neck down to his shoulders, that all he wears there lies on. On the kit that is nearly level
      if (trap && y > 1.36 && !joint) out[1] += trap * ease(1.36, 1.45, y) * (1 - ease(0.07, J.upperarm_l.x, a)) * ease(0.075, -0.02, z);
    } else if (kind === 1) {
      const { leg } = this, bone = J.thigh_l.x, line = J.calf_l.z + (J.foot_l.z - J.calf_l.z) * 0.5, [cx, cz, ox, oz] = leg.middle(y), dx = x * s - bone - cx, d = z - line - cz, k = this.far(leg, hypot(dx, d) || 1e-6, atan2(dx, d));
      out[0] = s * (B.hip[0] + ox + dx * k); out[1] = this.high(y); out[2] = line + oz + d * k;
    } else if (kind === 2) {
      out[0] = s * (B.hip[0] + (x * s - J.foot_l.x) * B.foot[0]); out[1] = this.high(y); out[2] = J.foot_l.z + (z - J.foot_l.z) * B.foot[1];
    } else if (kind === 3) {
      const { arm } = this, a = x * s, [cz, cy, oz, oy] = arm.middle(a), dy = y - J.upperarm_l.y - cy, d = z - J.upperarm_l.z - cz, k = this.far(arm, hypot(dy, d) || 1e-6, atan2(d, dy));
      out[0] = s * this.reach(a); out[1] = B.shoulder[1] + oy + dy * k; out[2] = J.upperarm_l.z + oz + d * k;
    } else if (kind === 4) {
      out[0] = s * (B.wrist + (x * s - J.hand_l.x) * B.hand); out[1] = B.shoulder[1] + (y - J.hand_l.y) * B.hand; out[2] = J.hand_l.z + (z - J.hand_l.z) * B.hand;
    } else { out[0] = x; out[1] = y + B.head - J.Head.y; out[2] = z; }
    return out;
  }
  /* his own surface, for what is cut to him as he is and is not drawn over: a place on his trunk, on his left leg or along his left arm, off outside of
     what he has on there. th is how far round from the front, toward his left; on the arm, that is made straight out, from the side that looks away
     from him as it hangs, toward the elbow. at is how high that is on him, or how far out along the arm */
  on(limb, th, at, off = 0) {
    const { B, J, mid } = this, skin = this[limb];
    if (limb === "trunk") { const c = skin.middle(this.low(at))[1]; skin.out(abs(atan2(sin(th), cos(th)))); const r = skin.is + off; return V(sin(th) * r, at, mid + c + cos(th) * r); }
    if (limb === "leg") { const [, , x, z] = skin.middle(this.low(at)); skin.out(atan2(sin(th), cos(th))); const r = skin.is + off; return V(B.hip[0] + x + sin(th) * r, at, J.calf_l.z + (J.foot_l.z - J.calf_l.z) * 0.5 + z + cos(th) * r); }
    const [, , z, y] = skin.middle(this.near(at)); skin.out(atan2(-sin(th), cos(th))); const r = skin.is + off; return V(at, B.shoulder[1] + y + cos(th) * r, J.upperarm_l.z + z - sin(th) * r);
  }
  /* A cape that is sewn to a collar lies on it and on his chest, or on his back, and goes straight from the one to the other: it does not follow him into the
     hollow over his collarbones, nor in between her breasts. cape: { on(u, v), by(u, v) }, the whole of it as it was made, before its hem was cut, and which
     bones that goes with. What comes back takes a place on it, or on its hem, out to where that is then, into out */
  tent({ on, by }) {
    const { J, mid, was, out } = this, N = 72, M = 26, row = N + 1, z0 = mid + (J.neck_01.z - mid) * was[1], turn = (i) => (i / N - 0.5) * 2 * PI, side = [], high = [], deep = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      let x = 0, y = 0, z = 0; const p = on(i / N, j / M);
      for (const [name, k] of by(i / N, j / M)) if (k > 0) { const [kind, s] = kindOf({ isBone: true, name }), q = this.move(kind, s, p.x, p.y, p.z); x += q[0] * k; y += q[1] * k; z += q[2] * k; }
      side.push(x); high.push(y); deep.push(z - z0);
    }
    // how far out it is by how high and which way, from the collar down, and what is still to be added to that
    const top = max(...high), step = (top - min(...high)) / M, is = new Float32Array(row * (M + 1)), more = new Float32Array(row * (M + 1));
    for (let m = 0; m <= M; m++) {
      const y = top - m * step, ring = [];
      for (let i = 0; i <= N; i++) {
        const q = i * (M + 1); let j = 0; while (j < M && high[q + j + 1] > y) j++;
        const a = q + j, b = q + min(M, j + 1), k = min(1, max(0, (high[a] - y) / (high[a] - high[b] || 1))), x = side[a] + (side[b] - side[a]) * k, z = deep[a] + (deep[b] - deep[a]) * k;
        ring.push([i === 0 ? -PI : i === N ? PI : atan2(x, z), hypot(x, z)]);
      }
      for (let i = 0, k = 0; i <= N; i++) { const t = turn(i); while (k < N - 1 && ring[k + 1][0] < t) k++; const [[a, r], [b, q]] = ring.slice(k, k + 2); is[m * row + i] = r + (q - r) * min(1, max(0, (t - a) / (b - a || 1))); }
    }
    // the straight lines that lie over a row of places, [along, out]
    const over = (at, n) => { const on = []; for (let i = 0; i <= n; i++) { const c = at(i); while (on.length > 1) { const a = at(on.at(-2)), b = at(on.at(-1)); if ((b[1] - a[1]) * (c[0] - a[0]) > (c[1] - a[1]) * (b[0] - a[0])) break; on.pop(); } on.push(i); } return on; };
    // across, from the one breast to the other, and then down
    for (let m = 0; m <= M; m++) {
      const from = N / 2 - 7, at = (k) => { const r = is[m * row + from + k], t = turn(from + k); return [sin(t) * r, cos(t) * r]; }, on = over(at, 14);
      for (let k = 0; k + 1 < on.length; k++) for (let [a, b] = on.slice(k, k + 2), i = a + 1; i < b; i++) { const [x0, y0] = at(a), [x1, y1] = at(b), t = turn(from + i), q = m * row + from + i; more[q] = max(0, (x0 * (y1 - y0) - y0 * (x1 - x0)) / (sin(t) * (y1 - y0) - cos(t) * (x1 - x0)) - is[q]); }
    }
    for (let i = 0; i <= N; i++) {
      const much = max(ease(1.25, 0.65, abs(turn(i))), 0.8 * ease(2.1, 2.6, abs(turn(i)))), F = (m) => is[m * row + i] + more[m * row + i], on = over((m) => [m, F(m)], M), add = [];
      for (let k = 0; k + 1 < on.length; k++) for (let [a, b] = on.slice(k, k + 2), m = a + 1; m < b; m++) add.push([m, (F(a) + (F(b) - F(a)) * (m - a) / (b - a) - F(m)) * much]);
      for (const [m, x] of add) more[m * row + i] += x;
    }
    return (x, y, z) => {
      const f = (atan2(x, z - z0) / (2 * PI) + 0.5) * N, g = min(M, max(0, (top - y) / step)), i = Math.round(f), m = Math.round(g), v = f - i, w = g - m; let add = 0;
      for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) add += more[min(M, max(0, m + b)) * row + (i + a + N) % N] * (a ? (0.5 + a * v) * (0.5 + a * v) / 2 : 0.75 - v * v) * (b ? (0.5 + b * w) * (0.5 + b * w) / 2 : 0.75 - w * w);
      const k = 1 + add / (hypot(x, z - z0) || 1); out[0] = x * k; out[1] = y; out[2] = z0 + (z - z0) * k;
      return out;
    };
  }
  /* where a joint comes to be. Those of his arms and legs are where bodies.js has them, and not as far off the middle of the limb as they were in it */
  joint(bone, { x, y, z }) {
    const [kind, s] = kindOf(bone), { B, J } = this;
    if (kind === 1 && abs(x * s - J.thigh_l.x) < 2e-3) return V(s * B.hip[0], this.high(y), z);
    if (kind === 3 && abs(y - J.upperarm_l.y) < 2e-3) return V(s * this.reach(x * s), B.shoulder[1], z);
    return V(...this.move(kind, s, x, y, z, true));
  }
  /* and the same for what hangs from him, by the bones it is pinned to. A skirt keeps its distance from his hips all the way down, and is at least as
     wide at the hem as it was cut. A cape goes by his shoulders: pin is where its thread there is sewn on, and it hangs straight down from that */
  sheet({ x, y, z }, holds, pin = null) {
    const to = V(0, 0, 0), { J, mid, was: [, , tall] } = this;
    if (pin) { const top = this.sheet(pin, holds), k = abs(pin.x) > 0.02 ? top.x / pin.x : this.B.shoulder[0] / J.upperarm_l.x; return V(top.x + (x - pin.x) * k, top.y + this.high(y) - this.high(pin.y), top.z + z - pin.z); }
    for (const { bone, k } of holds) {
      const [kind, s] = kindOf(bone), low = kind ? 0 : ease(J.thigh_l.y, J.calf_l.y + 0.1, y), [X, Y, Z] = this.move(kind, s, x, y, z), wide = low ? 1 + max(0, hypot(x, z - mid) / tall / (hypot(X, Z - mid) || 1) - 1) * low : 1;
      to.x += X * wide * k; to.y += Y * k; to.z += (mid + (Z - mid) * wide) * k;
    }
    return to;
  }
  /* cloth is measured in the scene and not on him, so it is as much larger there as he is. How long a cape is has never gone by that */
  cut(p, holds, cape = false) {
    const { was: [, , tall] } = this;
    return kindOf(holds[0].bone)[0] === 5 ? p.clone() : V(p.x * tall, p.y * (cape ? 1 : tall), p.z * tall);
  }
  /* how far off him a cloth is to be kept now from one bone to the next, that was held r off them: { r, lean, full }, see Cloth. Off a limb it is a
     finger more than that is thick, or B.off, at the hip, half way down and at the knee. About his trunk it is as much further out as he is, but no further than
     his seat is deep, or a coat would be held off his back by the breadth of his hips, and what lies on his chest no further than that. In the scene,
     both of them */
  clear(A, B, r) {
    const [kind, s] = kindOf(A), { trunk, leg, arm, was: [wide, deep, tall], J } = this, a = V(0, 0, 0).setFromMatrixPosition(A.matrixWorld), b = V(0, 0, 0).setFromMatrixPosition(B.matrixWorld);
    if (kind === 5) return { r, lean: 0, full: 0 };
    if (kind === 0) {
      let was = 0, is = 0; trunk.middle(a.y); for (let i = 0; i < 8; i++) { trunk.out((i + 0.5) / 8 * PI); was += trunk.was; is += trunk.is; }
      const depth = (at) => { trunk.middle(at); trunk.out(0); const front = trunk.is; trunk.out(PI); return [front, trunk.is]; };
      return { r: min(r * is / was / ((wide + deep) / 2), (A.name === "pelvis" ? min(...depth(a.y)) : max(...depth(a.y), ...depth(1.34))) * tall + 0.012), lean: 0, full: 0 };
    }
    // how far off the line between the two joints it is at three places, on the side of it away from the other leg
    const from = this.joint(A, a), way = this.joint(B, b).sub(from), long = way.lengthSq(), p = V(0, 0, 0), q = V(0, 0, 0);
    const [top, mid, end] = [0, 0.42, 1].map((at) => {
      let most = 0; q.lerpVectors(a, b, at);
      for (let j = -1; j < 6; j++) {
        const t = j / 4 * PI;
        if (kind === 1) { const [, , x, z] = leg.middle(q.y); leg.out(t); p.set(s * (this.B.hip[0] + x + sin(t) * leg.is), this.high(q.y), J.calf_l.z + (J.foot_l.z - J.calf_l.z) * 0.5 + z + cos(t) * leg.is); }
        else { const [, , z, y] = arm.middle(abs(q.x)); arm.out(t); p.set(s * this.reach(abs(q.x)), this.B.shoulder[1] + y + cos(t) * arm.is, J.upperarm_l.z + z + sin(t) * arm.is); }
        p.sub(from); most = max(most, p.addScaledVector(way, -p.dot(way) / long).length());
      }
      return most * tall + (this.B.off ?? 0.014);
    });
    const full = ((mid - top) / 0.42 - (end - top)) / (0.42 - 1);
    return { r: top, lean: (end - top - full) / top, full: full / top };
  }
  /* how far behind a bone his back is now, armour and all, that was so far behind it. In the scene, both of them */
  behind(bone, gap) {
    if (kindOf(bone)[0] === 5) return gap;
    const { was: [, deep, tall] } = this, { y, z } = V(0, 0, 0).setFromMatrixPosition(bone.matrixWorld), spine = this.move(0, 1, 0, y, z)[2];
    return (spine - this.move(0, 1, 0, min(y, 1.46), z - gap / deep / tall)[2]) * tall;
  }
}

/* what is cut to him as he is, see on(). In place of where a thing by itself is, in a list of those */
export const CUT = "cut to him";

/* draws a figure over again. Runs once it is dressed and its plates are welded, in the bind pose and at the size it was made */
export function reshape(f, B, was) {
  const { rig, bones } = f, A = (f.anatomy = new Anatomy(bones, B, was)), all = [], loose = [], skins = new Map(), p = V(0, 0, 0), n = V(0, 0, 0), m = new THREE.Matrix3(), small = A.fine;
  rig.updateMatrixWorld(true);
  rig.traverse((o) => {
    if (o.isBone) all.push(o);
    else if (o.isSkinnedMesh) { if (!skins.has(o.skeleton)) skins.set(o.skeleton, []); skins.get(o.skeleton).push(o); }
    else if (o.parent.isBone) loose.push(o);
  });

  // every point, by the bones it is on. How the surface is turned is found by moving two points beside it as well
  const drawn = new Map(), tents = new Map();
  for (const [skeleton, meshes] of skins) for (const o of meshes) {
    const g = o.geometry, { skinIndex: I, skinWeight: W, normal } = g.attributes, count = I.count, kinds = skeleton.bones.map(kindOf), done = drawn.get(g), seats = o.userData.seats ?? [];
    if (done) { o.geometry = done; continue; }
    m.getNormalMatrix(o.bindMatrix);
    const { at, up } = kept(`reshape ${count}`, () => {
    const at = new Float32Array(count * 3), up = new Float32Array(count * 3);
    const cape = o.userData.tent, over = cape ? tents.get(cape) ?? tents.set(cape, A.tent(cape)).get(cape) : null;
    for (let i = 0, q = 0; i < count; i++) {
      o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld);
      // a thing by itself, a rivet or a pouch, is moved to its new place on him as one, and keeps its shape
      while (q < seats.length && i >= seats[q].to) q++;
      const thing = q < seats.length && i >= seats[q].from ? seats[q].seat : null;
      if (thing === CUT) { p.fromBufferAttribute(g.attributes.position, i).toArray(at, i * 3); n.fromBufferAttribute(normal, i).toArray(up, i * 3); continue; }
      if (thing) { const [kind, s] = kinds[I.getX(i)], [x, y, z] = A.move(kind, s, thing.x, thing.y, thing.z); p.sub(thing).multiplyScalar(small); p.set(p.x + x, p.y + y, p.z + z).toArray(at, i * 3); n.fromBufferAttribute(normal, i).applyMatrix3(m).normalize().toArray(up, i * 3); continue; }
      if (W.getX(i) > 0.999 && kinds[I.getX(i)][0] === 5) { p.fromArray(A.move(5, 1, p.x, p.y, p.z)).toArray(at, i * 3); n.fromBufferAttribute(normal, i).applyMatrix3(m).normalize().toArray(up, i * 3); continue; }
      n.fromBufferAttribute(normal, i).applyMatrix3(m);
      turnedBy(o, i, n); n.normalize();
      // two ways along the surface
      const { x, y, z } = p, { x: nx, y: ny, z: nz } = n, flat = abs(ny) > 0.8;
      let ax = flat ? 0 : nz, ay = flat ? -nz : 0, az = flat ? ny : -nx; const l = hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
      const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax, e = 1e-3;
      let X = 0, Y = 0, Z = 0, X1 = 0, Y1 = 0, Z1 = 0, X2 = 0, Y2 = 0, Z2 = 0, sum = 0;
      for (let j = 0; j < 4; j++) {
        const w = W.getComponent(i, j); if (w < 1e-4) continue;
        const [kind, s] = kinds[I.getComponent(i, j)]; sum += w;
        let q = A.move(kind, s, x, y, z); X += q[0] * w; Y += q[1] * w; Z += q[2] * w;
        q = A.move(kind, s, x + ax * e, y + ay * e, z + az * e); X1 += q[0] * w; Y1 += q[1] * w; Z1 += q[2] * w;
        q = A.move(kind, s, x + bx * e, y + by * e, z + bz * e); X2 += q[0] * w; Y2 += q[1] * w; Z2 += q[2] * w;
      }
      if (over) { let q = over(X, Y, Z); X = q[0]; Z = q[2]; q = over(X1, Y1, Z1); X1 = q[0]; Z1 = q[2]; q = over(X2, Y2, Z2); X2 = q[0]; Z2 = q[2]; }
      at[i * 3] = X / sum; at[i * 3 + 1] = Y / sum; at[i * 3 + 2] = Z / sum;
      X1 -= X; Y1 -= Y; Z1 -= Z; X2 -= X; Y2 -= Y; Z2 -= Z;
      const cx = Y1 * Z2 - Z1 * Y2, cy = Z1 * X2 - X1 * Z2, cz = X1 * Y2 - Y1 * X2, c = hypot(cx, cy, cz) || 1, side = cx * nx + cy * ny + cz * nz < 0 ? -1 : 1;
      up[i * 3] = cx / c * side; up[i * 3 + 1] = cy / c * side; up[i * 3 + 2] = cz / c * side;
    }
    return { at, up };
    });
    const own = new THREE.BufferGeometry();      // the kit's meshes are everyone's
    for (const k in g.attributes) own.setAttribute(k, g.attributes[k]);
    own.setIndex(g.index); own.groups = g.groups; own.userData = g.userData;
    own.setAttribute("position", new THREE.BufferAttribute(at, 3)); own.setAttribute("normal", new THREE.BufferAttribute(up, 3));
    drawn.set(g, own); o.geometry = own;
  }

  // what hangs from a cloth's pins, and what is bolted to a bone and was not welded, by where that was
  const pieces = loose.map((o) => ({ o, at: V(0, 0, 0).setFromMatrixPosition(o.matrixWorld), bone: o.parent }));
  const cut = f.cloths.map((c) => c.refit?.(A));

  // the joints, from the hips out. None of them is turned
  const to = new Map(all.map((b) => { const q = V(0, 0, 0).setFromMatrixPosition(b.matrixWorld); return [b, /^(root|pelvis)$/.test(b.name) ? V(q.x, b.name === "root" ? q.y : A.high(q.y), q.z) : A.joint(b, q)]; }));
  for (const b of all) { b.parent.updateWorldMatrix(true, false); b.position.copy(b.parent.worldToLocal(p.copy(to.get(b)))); b.updateMatrixWorld(true); }
  for (const { o, at, bone } of pieces) {
    const [kind, s] = kindOf(bone);
    if (o === f.weapon || o === f.shield) { o.position.multiplyScalar(B.hand); o.scale.multiplyScalar(small); } else o.position.copy(bone.worldToLocal(V(...A.move(kind, s, at.x, at.y, at.z))));
  }
  rig.updateMatrixWorld(true);

  // and what is on them is bound to them where they are now
  const one = new THREE.Matrix4();
  for (const [skeleton, meshes] of skins) {
    skeleton.boneInverses.forEach((q, i) => q.copy(skeleton.bones[i].matrixWorld).invert());
    for (const o of meshes) { o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); rig.add(o); o.updateMatrixWorld(true); o.bind(skeleton, one); }
  }
  for (const again of cut) again?.();
}

/* a normal the way the skin of the bind pose has it. thicken() may have stretched it */
const sum = new THREE.Matrix4(), bone = new THREE.Matrix4(), three = new THREE.Matrix3();
function turnedBy(o, i, n) {
  const { skinIndex: I, skinWeight: W } = o.geometry.attributes, { bones, boneInverses } = o.skeleton, e = sum.elements.fill(0);
  for (let j = 0; j < 4; j++) { const w = W.getComponent(i, j); if (!w) continue; const k = I.getComponent(i, j); bone.multiplyMatrices(bones[k].matrixWorld, boneInverses[k]); for (let q = 0; q < 16; q++) e[q] += bone.elements[q] * w; }
  n.applyMatrix3(three.getNormalMatrix(sum));
}
