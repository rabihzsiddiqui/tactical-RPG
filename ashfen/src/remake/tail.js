/* the long point of a hood: a tapering tube of cloth that hangs down behind
   and swings. It is a chain of joints, moved as in cloth.js by the speed they
   had, kept at their distances, drawn back at the root toward the way it was
   sewn on, and held off the wearer's back.

   It works like a Cloth: step(), settle(), blow, and a mesh for the scene. */

import * as THREE from "three";
import { settled } from "./tape.js";
import { bearing } from "./bearing.js";
import { paced } from "./cloth.js";

const STEP = 1 / 90, ITER = 6, KEEP = 0.93, GRAVITY = -9.8, ROUND = 12, FINE = 4;
const { cos, sin, max, min, pow, sqrt, PI } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z), a = V(0, 0, 0), b = V(0, 0, 0), n = V(0, 0, 0), side = V(0, 0, 0), up = V(0, 0, 0), turn = new THREE.Quaternion();

export class Tail {
  /* path: where its joints are in the bind pose, from the hood to the tip, all on the one bone.
     radius: how thick it is, by how far along it, 0 to 1. flat: how much thinner it is from front to back.
     back: [[bone, gap], ...] from the hips up: how far off each it has to stay.
     aside: how far to his left it is drawn on its way down, so that it clears what he carries there */
  constructor({ bone, path, radius, flat = 0.6, back, aside = 0, material, wind = 1 }) {
    const N = (this.N = path.length - 1);
    Object.assign(this, { bone, radius, flat, aside, wind, time: 0, left: 0, pace: 1, once: false, floor: 0, flare: 0, short: 1, onHead: true });
    this.blow = V(0, 0, -1); this.air = V(0, 0, 0); this.calmer = 1;      // as a Cloth has them
    this.bind = bone.matrixWorld.clone().invert(); this.now = new THREE.Matrix4();
    this.path = path;
    this.pos = new Float32Array((N + 1) * 3); this.old = new Float32Array((N + 1) * 3); this.to = new Float32Array((N + 1) * 3);
    this.back = back.map(([bone, gap]) => ({ bone, gap, fwd: V(0, 0, -1).applyQuaternion(bearing(bone, turn).invert()), n: V(0, 0, 0), at: V(0, 0, 0) }));
    const rings = N * FINE, uv = [], idx = [];
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= ROUND; j++) uv.push(j / ROUND, 1 - i / rings);
    for (let i = 0; i < rings; i++) for (let j = 0; j < ROUND; j++) { const v = i * (ROUND + 1) + j; idx.push(v, v + 1, v + ROUND + 1, v + 1, v + ROUND + 2, v + ROUND + 1); }
    const g = new THREE.BufferGeometry(), count = (rings + 1) * (ROUND + 1) * 3;
    for (const k of ["position", "normal"]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(count), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.curve = new THREE.CatmullRomCurve3(path.map((p) => p.clone()));
  }

  /* its wearer's back has been drawn over, see anatomy.js. It hangs from his head, which has not */
  refit(A) { for (const k of this.back) k.gap = A.behind(k.bone, k.gap); }

  /* on a chibi the head is three times its size, and this would trail on the ground */
  tailor(wide, tall) { this.short = min(1, tall / max(wide, 1e-3) * 1.05); }

  readBones() {
    const D = this.now.multiplyMatrices(this.bone.matrixWorld, this.bind), { to, path, N } = this;
    this.size = D.getMaxScaleOnAxis();
    for (let i = 0; i <= N; i++) a.copy(path[i]).applyMatrix4(D).toArray(to, i * 3);
    // straight back from him, and to his left
    this.back.forEach((k) => { k.at.setFromMatrixPosition(k.bone.matrixWorld); k.n.copy(k.fwd).applyQuaternion(bearing(k.bone, turn)); });
    this.left3 = (this.left3 ?? V(0, 0, 0)).set(-this.back[1].n.z, 0, this.back[1].n.x).normalize();
  }

  settle(steps = 200) {
    this.readBones();
    this.pos.set(this.to); this.old.set(this.to);
    settled(this, () => { for (let i = 0; i < steps; i++) this.substep(); });
    this.write();
  }

  substep() {
    const { pos, old, to, N, path, back, size, floor, pace } = this, h = STEP * min(pace, 1.5), drop = GRAVITY * 1.4 * h * h, keep = pow(KEEP, pace);
    this.time += STEP * pace;
    const gust = (0.5 + 0.5 * sin(this.time * 0.9) * sin(this.time * 0.37 + 1)) * this.wind * h * h * this.calmer, push = 2 * this.wind * h * h;
    for (let i = 2; i <= N; i++) {
      const j = i * 3, wob = sin(this.time * 2.1 + i * 0.5);
      for (let c = 0; c < 3; c++) {
        const v = (pos[j + c] - old[j + c]) * keep;
        old[j + c] = pos[j + c];
        pos[j + c] += v + (c === 1 ? drop : gust * (1.2 + wob) * (c ? this.blow.z : this.blow.x) + push * (1.1 + 0.6 * wob) * (c ? this.air.z : this.air.x));
      }
      // sewn on at the root, so there it keeps the way it was made
      const hold = 1 - pow(1 - 0.35 * pow(max(0, 1 - i / (N * 0.45)), 2), pace);
      for (let c = 0; c < 3; c++) pos[j + c] += (to[j + c] - pos[j + c]) * hold;
    }
    for (let it = 0; it < ITER; it++) {
      for (let c = 0; c < 6; c++) pos[c] = to[c];
      for (let i = 1; i <= N; i++) {
        const j = i * 3, k = j - 3, x = pos[j] - pos[k], y = pos[j + 1] - pos[k + 1], z = pos[j + 2] - pos[k + 2], l = sqrt(x * x + y * y + z * z) || 1e-6;
        const long = path[i].distanceTo(path[i - 1]) * size * this.short, f = (long - l) / l, mine = i === 1 ? 0 : i === 2 ? 1 : 0.6, theirs = i < 3 ? 0 : 0.4;
        pos[j] += x * f * mine; pos[j + 1] += y * f * mine; pos[j + 2] += z * f * mine;
        pos[k] -= x * f * theirs; pos[k + 1] -= y * f * theirs; pos[k + 2] -= z * f * theirs;
      }
      // off his back, and a little to one side
      for (let i = 2; i <= N; i++) {
        const j = i * 3, y = pos[j + 1];
        let k = 0; while (k + 2 < back.length && back[k + 1].at.y < y) k++;
        const A = back[k], B = back[k + 1], t = min(1, max(0, (y - A.at.y) / (B.at.y - A.at.y || 1)));
        a.lerpVectors(A.at, B.at, t); n.lerpVectors(A.n, B.n, t).normalize();
        const far = (pos[j] - a.x) * n.x + (pos[j + 1] - a.y) * n.y + (pos[j + 2] - a.z) * n.z, want = A.gap + (B.gap - A.gap) * t - far;
        if (want > 0) this.shove(j, n.x * want, n.y * want, n.z * want);
        if (this.aside) {
          const at = min(1, i / (N * 0.55)), off = this.aside * at * at - ((pos[j] - a.x) * this.left3.x + (pos[j + 2] - a.z) * this.left3.z);
          this.shove(j, this.left3.x * off * 0.06, 0, this.left3.z * off * 0.06);
        }
        if (pos[j + 1] < floor + 0.03) pos[j + 1] = floor + 0.03;
      }
    }
  }

  /* being pushed does not count as speed; see cloth.js */
  shove(i, x, y, z) {
    const { pos, old } = this, ll = x * x + y * y + z * z || 1e-12;
    pos[i] += x; pos[i + 1] += y; pos[i + 2] += z;
    const v = ((pos[i] - old[i]) * x + (pos[i + 1] - old[i + 1]) * y + (pos[i + 2] - old[i + 2]) * z) / ll;
    if (v > 0) { old[i] += x * v; old[i + 1] += y * v; old[i + 2] += z * v; }
  }

  step(dt) {
    this.readBones();
    const pace = paced(dt, 1, this.once, STEP), ratio = pace / this.pace, h = STEP * pace, { pos, old, to, was } = this;
    if (ratio !== 1) { for (let i = 0; i < old.length; i++) old[i] = pos[i] + (old[i] - pos[i]) * ratio; this.pace = pace; }
    // carried along with him for the most part, or every stride would crack it like a whip
    if (was) {
      a.fromArray(to).sub(was);
      if (a.length() > 0.8) { this.was.fromArray(to); return this.settle(80); }
      a.multiplyScalar(0.6);
      for (let i = 6; i < pos.length; i += 3) for (const q of [pos, old]) { q[i] += a.x; q[i + 1] += a.y; q[i + 2] += a.z; }
    } else this.was = V(0, 0, 0);
    this.was.fromArray(to);
    this.left = min(this.left + dt, 0.05);
    if (this.once) { this.substep(); this.left = 0; } else while (this.left >= h) { this.substep(); this.left -= h; }
    this.write();
  }

  write() {
    const { curve, pos, N, mesh, size, flat } = this, P = mesh.geometry.attributes.position, Q = mesh.geometry.attributes.normal, rings = N * FINE;
    curve.points.forEach((p, i) => p.fromArray(pos, i * 3));
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, r = this.radius(t) * size;
      curve.getPoint(t, a); curve.getTangent(t, b);
      side.copy(this.left3).addScaledVector(b, -this.left3.dot(b)).normalize(); up.crossVectors(b, side);
      for (let j = 0; j <= ROUND; j++) {
        const th = (j / ROUND) * 2 * PI, k = i * (ROUND + 1) + j, c = cos(th), s = sin(th);
        P.setXYZ(k, a.x + (side.x * c + up.x * s * flat) * r, a.y + (side.y * c + up.y * s * flat) * r, a.z + (side.z * c + up.z * s * flat) * r);
        n.copy(side).multiplyScalar(c * flat).addScaledVector(up, s).normalize();
        Q.setXYZ(k, n.x, n.y, n.z);
      }
    }
    P.needsUpdate = Q.needsUpdate = true;
  }
}
