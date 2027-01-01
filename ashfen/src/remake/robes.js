/* what someone in robes wears, whoever it is: a robe that closes on itself
   and reaches the floor, wide sleeves that hang from the elbow, a sash and its
   ends, and a drape over the shoulders. Ilya and Mira are dressed with these.

   What lies close to the body is a garment of nessa.js's tailor(), bound to
   several bones. What hangs is a Cloth. Two things a cape never has to do are
   added to it here: to be sewn into a tube, and to stay round an arm. */

import * as THREE from "three";
import { settled } from "./tape.js";
import { bearing } from "./bearing.js";
import { Cloth } from "./cloth.js";
import { lift } from "./nessa.js";

const { PI, abs, cos, max, min, pow, sin, sqrt } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const mix = (a, b, t) => a + (b - a) * t, bump = (x, w) => Math.exp(-(x / w) * (x / w));
export const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const a = V(0, 0, 0), b = V(0, 0, 0);

/* ----------------------------------------------------------- what hangs */

/* a sheet sewn to itself: its last column is its first over again. pleats:
   [how many, how deep at the hem, in metres]: soft folds that are only drawn
   on it, for a tube this wide would hang as smooth as a bell */
class Sewn extends Cloth {
  constructor({ pleats = null, ...o }) { super(o); this.pleats = pleats; }
  fewest = { long: 6, wide: 6, folds: 0 };
  sew(q) {
    const w = this.cols * 3;
    for (let i = w; i < q.length; i += w) for (let k = i; k < i + 3; k++) q[k] = q[k + w - 3] = (q[k] + q[k + w - 3]) / 2;
  }
  // each time its threads have pulled, or each side of the seam is pushed out past a leg by itself, and half way between the two is inside it
  join() { this.sew(this.pos); }
  substep() { super.substep(); this.sew(this.pos); this.sew(this.old); }
  shade() {
    super.shade();
    this.even();
    if (this.pleats && !this.few) {      // too fine for the few threads there are on the map
      const [n, deep] = this.pleats, { rows, cols } = this, at = this.attr.array, N = this.mesh.geometry.attributes.normal.array;
      for (let r = 1, i = cols * 3; r < rows; r++) for (let c = 0; c < cols; c++, i += 3) {
        const t = r / (rows - 1), th = c / (cols - 1) * 2 * PI, out = deep * pow(t, 0.8) * (0.7 * cos(th * n + 0.8 + 0.7 * sin(th)) + 0.45 * cos(th * (n - 3) + 2 - t));
        for (let k = 0; k < 3; k++) at[i + k] += N[i + k] * out;
      }
      super.shade(); this.even();
    }
  }
  /* both sides of the seam face the same way, or a pleat would part them and let the dark inside show */
  even() {
    const N = this.mesh.geometry.attributes.normal.array, w = this.cols * 3;
    for (let i = 0; i < N.length; i += w) {
      const j = i + w - 3, x = N[i] + N[j], y = N[i + 1] + N[j + 1], z = N[i + 2] + N[j + 2], l = sqrt(x * x + y * y + z * z) || 1;
      N[i] = N[j] = x / l; N[i + 1] = N[j + 1] = y / l; N[i + 2] = N[j + 2] = z / l;
    }
  }
}

/* a skirt sewn all the way round, for someone who may fall. Upright it hangs
   and is kept outside the legs. That goes by height, so once she goes over
   backward there would be nothing left to hold it to them, and it would drop off
   her legs in a heap at her waist. From there on each row is drawn in round
   the legs, wherever they point, and spreads out where it meets the ground.

   Until then each of its threads keeps to its own side of the line half way
   between her legs, in front of it or behind, as her thighs and shins are
   turned. When she ducks and comes up again fast, the front of it would
   otherwise be left behind her knees and hang there */
class Skirt extends Sewn {
  constructor({ pelvis, trail, ...o }) {
    super(o);
    this.pelvis = pelvis; bearing(pelvis, turn).invert(); this.up = V(0, 1, 0).applyQuaternion(turn); this.front = V(0, 0, 1).applyQuaternion(turn);
    // the line half way between her legs, and how high each joint on it and each row was when it was cut
    this.trail = trail.map(([A, B]) => ({ A, B, l: V(0, 0, 0), r: V(0, 0, 0), at: V(0, 0, 0), y: A.getWorldPosition(a).y }));
    this.thick = this.stout = 1; this.over = 0;
    this.lap = new Float32Array(this.pos.length);
    this.sides = this.trail.slice(0, 2).map(({ A, B }) => ({
      way: this.rest[0].map(() => V(0, 0, 0)),
      from: [A, B].map((bone) => { bearing(bone, turn).invert(); return { bone, dirs: this.rest[0].map((_, c) => { const th = about(c / (this.cols - 1)); return V(sin(th), 0, cos(th)).applyQuaternion(turn); }) }; }),
    }));
    this.place();
  }
  pick(rs, cs) {
    const o = super.pick(rs, cs);
    return { ...o, lap: new Float32Array(o.pos.length), high: rs.map((r) => this.high[r]), beside: rs.map((r) => this.beside[r]),
      sides: this.sides.map(({ from }) => ({ way: cs.map(() => V(0, 0, 0)), from: from.map(({ bone, dirs }) => ({ bone, dirs: cs.map((c) => dirs[c]) })), at: cs.map((c) => c / cs.at(-1)) })) };
  }
  /* for each row how high it was cut, which of those it is beside, and how far down that */
  place() {
    const [H, K, F] = this.trail.map((k) => k.y);
    this.high = this.rest.map((row) => row.reduce((s, p) => s + p.y, 0) / row.length);
    this.beside = this.high.map((y) => (y > H ? null : y > K ? [0, (H - y) / (H - K)] : [1, min(1, (K - y) / (K - F))]));
  }
  refit(A) {
    const then = super.refit(A);
    this.stout = max(1, A.clear(this.trail[0].A, this.trail[1].A, 0.125).r / 0.125); for (const k of this.trail) k.y = A.high(k.y);
    return () => { then(); this.place(); };
  }
  tailor(wide, tall, thick) { super.tailor(wide, tall, thick); this.thick = thick * this.stout; }
  readBones() {
    super.readBones();
    bearing(this.pelvis, turn);
    this.over = max(ease(0.2, 0.55, a.copy(this.front).applyQuaternion(turn).y), ease(0.6, 0.3, a.copy(this.up).applyQuaternion(turn).y));      // going over backward shows sooner than a bow
    for (const k of this.trail) { k.l.setFromMatrixPosition(k.A.matrixWorld); k.r.setFromMatrixPosition(k.B.matrixWorld); k.at.addVectors(k.l, k.r).multiplyScalar(0.5); }
    if (this.over) this.wrap();
    this.sides.forEach(({ way, from }, s) => {
      down.subVectors(this.trail[s + 1].at, this.trail[s].at).normalize();
      for (const w of way) w.set(0, 0, 0);
      for (const { bone, dirs } of from) { bearing(bone, turn); dirs.forEach((v, c) => way[c].add(a.copy(v).applyQuaternion(turn))); }
      for (const w of way) w.addScaledVector(down, -w.dot(down)).normalize();
    });
  }
  wrap() {
    const { trail, high, cols, rows, lap, centre, thick, sides: [{ at }] } = this;
    side.subVectors(trail[0].l, trail[0].r).normalize();
    for (let r = 1; r < rows; r++) {
      let k = -1; while (k + 2 < trail.length && trail[k + 1].y > high[r]) k++;
      const A = trail[k], B = trail[k + 1], from = A ? A.at : centre, t = ((A ? A.y : high[0]) - high[r]) / ((A ? A.y : high[0]) - B.y);
      down.subVectors(B.at, from); mid.copy(from).addScaledVector(down, t); down.normalize();
      ahead.crossVectors(down, side).normalize();
      // where her left leg is from there. The other is as far off on the other side
      leg.copy(B.l).sub(B.at).multiplyScalar(A ? t : 1); if (A) leg.addScaledVector(a.copy(A.l).sub(A.at), 1 - t);
      const lx = leg.dot(side), lz = leg.dot(ahead), fat = (0.125 + 0.025 * r / rows) * thick;
      for (let c = 0, i = r * cols * 3; c < cols; c++, i += 3) {
        const th = about(at ? at[c] : c / (cols - 1)), s = sin(th), z = cos(th), far = abs(lx * s + lz * z) + fat;
        lap[i] = mid.x + (side.x * s + ahead.x * z) * far; lap[i + 1] = max(this.floor + 0.03, mid.y + (side.y * s + ahead.y * z) * far); lap[i + 2] = mid.z + (side.z * s + ahead.z * z) * far;
        // near the ground it lies spread
        const low = ease(0.2, 0.03, lap[i + 1] - this.floor) * (1 - abs(down.y)) * 0.07 * r / rows * Math.sign(s);
        lap[i] += side.x * low; lap[i + 2] += side.z * low;
      }
    }
  }
  substep() {
    super.substep();
    const { pos, old, lap, cols, trail, thick } = this, k = this.over * 0.4;
    if (this.over < 0.5) this.beside.forEach((on, r) => {
      if (!on) return;
      const [s, t] = on, { way } = this.sides[s], off = 0.03 * thick;
      mid.lerpVectors(trail[s].at, trail[s + 1].at, t);
      for (let c = 0, i = r * cols * 3; c < cols; c++, i += 3) {
        const w = way[c], by = off - (pos[i] - mid.x) * w.x - (pos[i + 1] - mid.y) * w.y - (pos[i + 2] - mid.z) * w.z;
        if (by > 0) this.shove(i, w.x * by, w.y * by, w.z * by);
      }
    });
    if (!this.over) return;
    for (let i = this.cols * 3; i < pos.length; i++) { const by = (lap[i] - pos[i]) * k; pos[i] += by; old[i] += by * 0.9; }
  }
}
const turn = new THREE.Quaternion(), side = V(0, 0, 0), down = V(0, 0, 0), ahead = V(0, 0, 0), mid = V(0, 0, 0), leg = V(0, 0, 0);

/* round the figure from behind, over the left side to the front, and on: u is 0.5 straight ahead */
const about = (u) => (u - 0.5) * 2 * PI;

/* the skirt of a robe, all the way round and down to the floor. trunk(th, y,
   off) is the body it hangs from. wide, deep: how far from the middle its hem
   is, to the side and ahead. top, foot: how high it begins and ends, or how high
   at each way round, for one that is longer behind. shin: how much
   further than her legs are thick it is held off them below the knee, for one that
   comes down to the floor and has to lie over her shoes */
export function skirt({ bones, trunk, top = 1.07, foot = 0.04, wide = 0.31, deep = 0.3, back = deep, cols = 49, rows = 14, scale = 1.07, material, pleats = [9, 0.02], wind = 0.35, slim = 1, shin = 0 }) {
  const rest = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    const th = about(c / (cols - 1)), t = r / (rows - 1), end = foot.call ? foot(th) : foot, from = top.call ? top(th) : top, p = trunk(th, from, -0.006), s = sin(th), k = cos(th), n = 2.3;
    const far = pow(pow(abs(s) / wide, n) + pow(abs(k) / (k > 0 ? deep : back), n), -1 / n);
    const open = 0.15 * pow(t, 0.62) + 0.85 * t;      // straight down from her hips, that are under it already, to the hem
    return V(mix(p.x, s * far, open), mix(from, end, t), mix(p.z, k * far, open));
  }));
  const legs = ["l", "r"].flatMap((s) => [[bones[`thigh_${s}`], bones[`calf_${s}`], 0.104 * slim], [bones[`calf_${s}`], bones[`foot_${s}`], 0.088 * slim, 0, shin]]);
  const pairs = ["thigh", "calf", "foot"].map((n) => [bones[`${n}_l`], bones[`${n}_r`]]);
  return new Skirt({ rest, bones: Array(cols).fill(bones.pelvis), capsules: legs, wind, scale, spread: 0.08, pleats, about: pairs, pelvis: bones.pelvis, trail: pairs, material });
}

/* a wide sleeve, hanging from just above the elbow. Each of its threads keeps
   to its own side of the arm, however fast that goes, or the sleeve would be
   pulled off over it. */
class Bell extends Sewn {
  constructor({ arm: [A, B], sides, off, ...o }) {
    super(o);
    Object.assign(this, { A, B, off });
    // where each point was cut and which side of the arm it is on, as its forearm has them
    this.cut = this.rest.flat().map((p) => A.worldToLocal(p.clone()));
    const at = A.getWorldPosition(V(0, 0, 0));
    this.sides = sides.map((v) => A.worldToLocal(v.clone().add(at)).normalize());
    this.way = sides.map(() => V(0, 0, 0)); this.from = V(0, 0, 0); this.along = V(0, 0, 0);
  }
  refit(A) {
    const then = super.refit(A);
    return () => { this.cut = then().flat().map((p) => this.A.worldToLocal(p.clone())); };
  }
  pick(rs, cs) { return { ...super.pick(rs, cs), cut: rs.flatMap((r) => cs.map((c) => this.cut[r * this.cols + c])), sides: cs.map((c) => this.sides[c]), way: cs.map((c) => this.way[c]) }; }
  readBones() {
    super.readBones();
    this.from.setFromMatrixPosition(this.A.matrixWorld); this.along.setFromMatrixPosition(this.B.matrixWorld).sub(this.from);
    this.long = this.along.length() || 1e-6; this.along.divideScalar(this.long);
    this.sides.forEach((v, c) => { const w = this.way[c].copy(v).transformDirection(this.A.matrixWorld); w.addScaledVector(this.along, -w.dot(this.along)).normalize(); });
  }
  settle(steps = 160) {
    this.readBones();
    this.cut.forEach((p, i) => a.copy(p).applyMatrix4(this.A.matrixWorld).toArray(this.pos, i * 3));
    this.old.set(this.pos);
    settled(this, () => { for (let i = 0; i < steps; i++) this.substep(); });
    this.write();
  }
  substep() {
    super.substep();
    const { pos, cols, way, from, along, long, off } = this;
    for (let i = cols * 3, c = 0; i < pos.length; i += 3, c = (c + 1) % cols) {
      const x = pos[i] - from.x, y = pos[i + 1] - from.y, z = pos[i + 2] - from.z, t = x * along.x + y * along.y + z * along.z;
      if (t > long * 1.35) continue;      // past his hand it hangs as it likes
      const w = way[c], out = off * this.thick - (x * w.x + y * w.y + z * w.z);
      if (out > 0) this.shove(i, w.x * out, w.y * out, w.z * out);
    }
  }
  thick = 1;
  /* an arm hangs, so what was along it when it was cut is up and down now */
  tailor(wide, tall, thick) {
    this.fitted = [wide, tall, thick];
    const { cols, scale } = this, flat = this.rest.flat(), { from, to, long } = this.links;
    const span = (i, j) => Math.hypot((flat[i].x - flat[j].x) * tall, (flat[i].y - flat[j].y) * wide, (flat[i].z - flat[j].z) * wide) * scale;
    for (let l = 0; l < long.length; l++) long[l] = span(from[l], to[l]);
    for (let i = cols; i < flat.length; i++) { this.hang[i] = span(i, i - cols); this.far[i] = this.far[i - cols] + this.hang[i]; }
    for (const k of this.capsules) { k.made ??= k.r; k.r = k.made * mix(1, thick, 0.6); }
    this.thick = mix(1, thick, 0.6);
  }
}

/* s: 1 for the left arm. J, E, W: his shoulder, elbow and wrist in the bind
   pose. from: where on the arm it starts, in metres before the elbow. long:
   how far it reaches from there over the back of his hand, and drop, how much
   further below it. wide: how wide its mouth is */
export function bell({ bones, s, E, W, from = 0.03, r = 0.062, long = 0.29, drop = 0.13, wide = 0.135, cols = 17, rows = 9, scale = 1.04, material, wind = 0.25 }) {
  const S = s > 0 ? "l" : "r", A = bones[`lowerarm_${S}`], x0 = E.x - s * from;
  /* th from the inside of the arm round by the thumb, so that the seam is where nobody sees it */
  const side = (u) => { const th = PI + u * 2 * PI; return V(0, cos(th), -s * sin(th)); };
  const rest = Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, c) => {
    const t = i / (rows - 1), v = side(c / (cols - 1)), under = max(0, -v.z), k = mix(r, wide, pow(t, 0.85)), l = long + drop * pow(under, 1.3);
    return V(x0 + s * l * t, E.y + v.y * k, mix(E.z, W.z, min(1, t)) + v.z * k * 1.05);
  }));
  const share = [[A, 0.6], [bones[`upperarm_${S}`], 0.4]];
  return new Bell({ arm: [A, bones[`hand_${S}`]], sides: Array.from({ length: cols }, (_, c) => side(c / (cols - 1))), off: 0.04, rest, bones: Array(cols).fill(share), capsules: [[A, bones[`hand_${S}`], 0.044, 0.45]], wind, scale, material });
}

/* the ends of a sash, or a panel, lying on a skirt: a strip of it from column
   c0 to c1, so far down, drawn a little off it. So it goes wherever the skirt
   goes and never through it. It works like a Cloth and has nothing to move */
export class Laid {
  constructor({ on, u: [u0, u1], v: [v0, v1], off = 0.007, cols = 4, rows = 16, narrow = 0, material }) {
    Object.assign(this, { on, u0, u1, v0, v1, off, cols, rows, narrow, blow: V(0, 0, 0), air: V(0, 0, 0), floor: 0, pos: [], old: [] });
    const g = new THREE.PlaneGeometry(1, 1, cols, rows);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
  }
  settle() { this.write(); }
  step() { this.write(); }
  read(from, u, v, out) {
    const { cols, rows } = this.on, x = min(cols - 1.001, max(0, u * (cols - 1))), y = min(rows - 1.001, max(0, v * (rows - 1))), c = Math.floor(x), r = Math.floor(y), s = x - c, t = y - r, i = (r * cols + c) * 3, j = i + cols * 3;
    for (let k = 0; k < 3; k++) out.setComponent(k, (from[i + k] * (1 - s) + from[i + 3 + k] * s) * (1 - t) + (from[j + k] * (1 - s) + from[j + 3 + k] * s) * t);
    return out;
  }
  write() {
    const { cols, rows, u0, u1, v0, v1, off, narrow } = this, P = this.mesh.geometry.attributes.position, N = this.mesh.geometry.attributes.normal, from = this.on.mesh.geometry.attributes;
    for (let r = 0, i = 0; r <= rows; r++) for (let c = 0; c <= cols; c++, i++) {
      const t = r / rows, m = (u0 + u1) / 2, half = (u1 - u0) / 2 * (1 - narrow * t), u = m + (c / cols * 2 - 1) * half, v = mix(v0, v1, t);
      this.read(from.position.array, u, v, a); this.read(from.normal.array, u, v, b).normalize();
      a.addScaledVector(b, off + 0.004 * (1 - pow(c / cols * 2 - 1, 2)));
      P.setXYZ(i, a.x, a.y, a.z); N.setXYZ(i, b.x, b.y, b.z);
    }
    P.needsUpdate = N.needsUpdate = true;
  }
}

/* the skirts of a coat, or its petals. They lie on the skirt under them and go
   where it goes, and their lower edges lift and stir a little, more so when she
   moves. reach(th) says how far down it comes at each way round, and how freely it
   lifts there; u is how much of the way round it goes */
export class Petals extends Laid {
  constructor({ reach, u = [0, 1], cols = 120, ...o }) { super({ ...o, u, v: [0, 1], cols, rows: 14 }); this.reach = reach; this.time = 0; this.was = V(0, 0, 0); this.stir = 0; this.whole = { cols, rows: 14, off: this.off, shape: this.mesh.geometry }; }
  /* and with a third of the points on the map, a little further off it, or it would come through between them */
  thin(on) {
    const { cols, off } = this.whole;
    this.few ??= { cols: Math.ceil(cols / 3), rows: 5, off: off * 2, shape: new THREE.PlaneGeometry(1, 1, Math.ceil(cols / 3), 5) };
    const { shape, ...how } = on ? this.few : this.whole;
    Object.assign(this, how); this.mesh.geometry = shape;
  }
  step(dt) {
    const at = this.on.centre; this.time += dt;
    this.stir += (min(1, at.distanceTo(this.was) / max(dt, 1e-3) / 3) - this.stir) * min(1, dt * 5); this.was.copy(at);
    this.write();
  }
  write() {
    const { cols, rows, off, on, u0, u1 } = this, P = this.mesh.geometry.attributes.position, N = this.mesh.geometry.attributes.normal, from = on.mesh.geometry.attributes;
    for (let r = 0, i = 0; r <= rows; r++) for (let c = 0; c <= cols; c++, i++) {
      const u = mix(u0, u1, c / cols), t = r / rows, [far, k] = this.reach((u - 0.5) * 2 * PI), v = far * t;
      this.read(from.position.array, u, v, a); this.read(from.normal.array, u, v, b).normalize();
      const lift = pow(t, 2.4) * k * (0.022 + 0.05 * this.stir + (0.007 + 0.014 * this.stir) * sin(this.time * (2 + 3 * this.stir) + u * 21));
      a.addScaledVector(b, off * (0.5 + 0.5 * min(1, t * 6)) + lift);
      P.setXYZ(i, a.x, a.y, a.z); N.setXYZ(i, b.x, b.y + 0.25 * t * k, b.z);
    }
    P.needsUpdate = N.needsUpdate = true;
  }
}

/* what hangs from the head and down over the back: a long veil, or long hair.
   On the map a head is three times too large for the rest of the body, so this
   is cut by two measures, the upper rows by the head and the lower ones by the
   body. size() is how much larger than real the head is. back is as for any
   cape, its last two the neck and the head. skull: capsules that grow with the
   head, and capsules those that go with the body */
export class Train extends Cloth {
  constructor({ size, skull = [], capsules = [], back = null, ...o }) {
    super({ ...o, back, capsules: [...skull, ...capsules] });
    this.size = size; this.skulls = skull.length; this.onHead = true;
  }
  fewest = { long: 9, wide: 5, folds: 0 };
  tailor(wide, tall, thick) {
    this.fitted = [wide, tall, thick];
    const h = this.size(), { cols, rows, scale } = this, flat = this.rest.flat(), { from, to, long } = this.links, last = (this.back?.length ?? 0) - 1;
    // how much of a row goes by the head and how much by the body
    const by = (i) => ease(0.42, 0.12, Math.floor(i / cols) / (rows - 1)), span = (i, j) => { const k = (by(i) + by(j)) / 2, w = mix(wide, h, k), t = mix(tall, h, k); return Math.hypot((flat[i].x - flat[j].x) * w, (flat[i].y - flat[j].y) * t, (flat[i].z - flat[j].z) * w) * scale; };
    for (let l = 0; l < long.length; l++) long[l] = span(from[l], to[l]);
    for (let i = cols; i < flat.length; i++) { this.hang[i] = span(i, i - cols); this.far[i] = this.far[i - cols] + this.hang[i]; }
    this.capsules.forEach((k, i) => { k.made ??= k.r; k.r = k.made * (i < this.skulls ? h : thick); });
    this.back?.forEach((k, i) => { k.made ??= k.gap; k.gap = k.made * (i >= last ? h : i === last - 1 ? (h + thick) / 2 : thick); });
  }
}

/* ------------------------------------------------------- what lies close */

/* which of the spine a point at that height goes with */
const SPINE = [["pelvis", 1.03, 1.1], ["spine_01", 1.1, 1.2], ["spine_02", 1.15, 1.37], ["spine_03", 9, 10]];
export const upright = (y) => { let left = 1; return SPINE.map(([n, from, to]) => { const k = left * (1 - ease(from, to, y)); left -= k; return [n, k]; }); };

/* a body as an outline at every height: half its width, how far it comes
   forward and back, and where its middle is. th is round from the front to the left */
export const trunkOf = ({ wide, front, back, z }, n = 2.25) => (th, y, off = 0) => {
  const s = sin(th), c = cos(th), r = pow(pow(abs(s) / wide(y), n) + pow(abs(c) / (c > 0 ? front : back)(y), n), -1 / n) + off;
  return V(s * r, y, z(y) + c * r);
};

/* the arm of a robe from the shoulder to the wrist. r(t) is how thick it is t
   metres from the shoulder, and end how far short of the wrist it stops */
export function armOf({ s, J, E, W, r, end = 0.012, start = 0.05 }) {
  const S = s > 0 ? "l" : "r", x0 = J.x - s * start, x1 = W.x - s * end, elbow = abs(E.x - J.x);
  const on = (u, v) => {
    const th = s * u * 2 * PI, x = mix(x0, x1, v), t = (x - J.x) * s;
    const k = r(t) + 0.004 * sin(t * 150 + 1.6 * cos(th)) * bump(t - elbow, 0.045) + 0.0025 * sin(th * 3 + t * 14);
    return V(x, J.y + cos(th) * k, mix(J.z, W.z, ease(0, abs(W.x - J.x), t)) + sin(th) * k);
  };
  const by = (u, v) => { const t = (mix(x0, x1, v) - J.x) * s, k = ease(elbow - 0.035, elbow + 0.035, t), c = 0.7 * (1 - ease(-0.05, 0.045, t)); return [[`clavicle_${S}`, c], [`upperarm_${S}`, (1 - c) * (1 - k)], [`lowerarm_${S}`, k]]; };
  return { on, by };
}

/* cloth laid over the shoulders, from the neck out and down over the arms, as
   it lies when they hang. th is round from the front to the left. v goes from
   the neck to 1 at the elbows; a garment that is shorter stops before. joint:
   the shoulder. side, front, back: how far out it comes */
export function drape({ joint, side = 0.3, front = 0.186, back = 0.165, neck = 0.076, high = 1.566, deep = 0.172, folds = 1 }) {
  const arm = (th, v) => 0.82 * ease(0.3, 1, abs(sin(th))) * ease(0.22, 0.92, v), clav = (th, v) => 0.6 * ease(0.35, 0.9, abs(sin(th))) * ease(0.05, 0.4, v), down = lift(joint);
  const at = (th, v, off = 0) => {
    const s = sin(th), c = cos(th), k = abs(s), phi = v * mix(1.72, 1.98, k), far = 1 / pow(pow(k / side, 3) + pow(abs(c) / (c > 0 ? front : back), 3), 1 / 3);
    const fall = pow(v, 1.7) * folds, fold = fall * (0.0085 * sin(th * 7 + 0.7) + 0.005 * sin(th * 11 + 2.1)) * mix(1, 0.6, k);
    const r = neck + (far - neck) * pow(sin(min(phi, 1.72)), 0.92) + fold + off * sin(min(phi, PI / 2));
    return V(s * r, high - (1 - cos(phi)) * mix(deep, deep * 0.965, k) + 0.006 * fall * sin(th * 5 + 1) + off * cos(phi), -0.036 + 0.006 * v + c * r);
  };
  return {
    at: (th, v, off) => down(at(th, v, off), arm(th, v)), hung: at,
    by: (th, v) => { const k = arm(th, v), l = clav(th, v) * (1 - k), S = sin(th) > 0 ? "l" : "r"; return [[`upperarm_${S}`, k], [`clavicle_${S}`, l], ["spine_03", 1 - k - l]]; },
  };
}

/* how the fingers of a hand lie in every clip, for one that holds something
   flat or lies open and never makes a fist: { bone: quaternion }, for f.grip in
   fighter.js. curl is how far each joint is bent, from the knuckle on, in radians.
   fan: how far they are spread, from one finger to the next */
export function fingers(bones, s, curl, thumb = [0, 0, 0], fan = 0) {
  const q = new THREE.Quaternion(), X = V(1, 0, 0), Z = V(0, 0, 1), out = {};
  for (const [i, n] of ["index", "middle", "ring", "pinky", "thumb"].entries()) for (const j of [0, 1, 2]) {
    const name = `${n}_0${j + 1}_${s}`, to = bones[name].quaternion.clone();
    if (fan && !j && n !== "thumb") to.multiply(q.setFromAxisAngle(Z, (i - 1.3) * fan * (s === "l" ? 1 : -1)));
    out[name] = to.multiply(q.setFromAxisAngle(X, n === "thumb" ? thumb[j] : curl[j] * (1 + i * 0.08))).toArray();
  }
  return out;
}
