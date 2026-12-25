/* capes and coat skirts: a sheet of points joined by stiff threads, pinned
   along its top row to bones and left to hang. Verlet integration, so a
   point's speed is only the difference between where it is and where it
   was, and the threads are satisfied by moving their two ends until they
   fit. Limbs push it out as capsules.

   Runs on a fixed step whatever the frame rate, or a slow machine would
   get softer cloth than a fast one. */

import * as THREE from "three";

const STEP = 1 / 90, ITER = 5, DRAG = 0.962, GRAVITY = -9.8;
const TOP = 3.2 * STEP;   // the fastest a thread may travel, metres a step: heavy cloth, not silk

const a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), d = new THREE.Vector3();

export class Cloth {
  /* rest: rows of Vector3, in the figure's own space in its bind pose; row
     0 is pinned. bones: per column, the bone that holds its pin.
     capsules: [boneA, boneB, radius] or [boneA, boneB, radius, extend]
     back: { bone, gap }, for a cape: a wall down the wearer's back that the
     sheet may not pass, so it can never slip through to the front */
  constructor({ rest, bones, capsules, material, back = null, closed = false, wind = 1, scale = 1 }) {
    this.rows = rest.length; this.cols = rest[0].length;
    this.capsules = capsules.map(([A, B, r, ext = 0]) => ({ A, B, r: r * scale, ext, a: new THREE.Vector3(), b: new THREE.Vector3() }));
    this.wind = wind; this.time = 0; this.left = 0;
    /* which way it blows. The figure sets this to come from in front of it,
       so a cape streams out behind whoever is wearing it. */
    this.blow = new THREE.Vector3(1, 0, 0);
    if (back) this.back = { ...back, fwd: new THREE.Vector3(0, 0, 1).applyQuaternion(back.bone.getWorldQuaternion(new THREE.Quaternion()).invert()), n: new THREE.Vector3(), at: new THREE.Vector3(), q: new THREE.Quaternion() };
    const n = this.rows * this.cols;
    this.pos = new Float32Array(n * 3);
    this.old = new Float32Array(n * 3);
    this.pins = [];
    rest.forEach((row, r) => row.forEach((v, c) => {
      const i = (r * this.cols + c) * 3;
      this.pos.set([v.x, v.y, v.z], i);
      if (r === 0) this.pins.push({ bone: bones[c], local: bones[c].worldToLocal(v.clone()), world: new THREE.Vector3() });
    }));
    this.old.set(this.pos);
    this.links = [];
    const link = (r1, c1, r2, c2, k) => {
      const i = r1 * this.cols + c1, j = r2 * this.cols + c2;
      this.links.push([i * 3, j * 3, rest[r1][c1].distanceTo(rest[r2][c2]) * scale, k]);
    };
    const wrap = (c) => (closed ? c % this.cols : c);
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      if (r + 1 < this.rows) link(r, c, r + 1, c, 1);
      if (closed || c + 1 < this.cols) link(r, c, r, wrap(c + 1), 0.8);
      if (r + 1 < this.rows && (closed || c + 1 < this.cols)) { link(r, c, r + 1, wrap(c + 1), 0.35); link(r, wrap(c + 1), r + 1, c, 0.35); }
      if (r + 2 < this.rows) link(r, c, r + 2, c, 0.25);
      if (c + 2 < this.cols) link(r, c, r, c + 2, 0.25);
    }
    const g = new THREE.BufferGeometry();
    this.attr = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    g.setAttribute("position", this.attr);
    const uv = [], idx = [];
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) uv.push(c / (this.cols - 1), 1 - r / (this.rows - 1));
    for (let r = 0; r + 1 < this.rows; r++) for (let c = 0; c + 1 < this.cols; c++) {
      const i = r * this.cols + c;
      idx.push(i, i + this.cols, i + 1, i + 1, i + this.cols, i + this.cols + 1);
    }
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
  }

  /* drops the sheet from its pins as they stand now, straight down, and
     lets it settle. Called once the figure has struck its first pose. */
  settle(steps = 160) {
    this.readBones();
    for (let c = 0; c < this.cols; c++) {
      const w = this.pins[c].world;
      let y = w.y;
      for (let r = 0; r < this.rows; r++) {
        const i = (r * this.cols + c) * 3;
        const flare = r * 0.03;
        this.pos.set([w.x + (w.x - this.centre.x) * flare, y, w.z + (w.z - this.centre.z) * flare], i);
        y -= 0.05;
      }
    }
    this.old.set(this.pos);
    for (let i = 0; i < steps; i++) this.substep();
    this.write();
  }

  readBones() {
    this.centre = this.centre || new THREE.Vector3();
    this.centre.set(0, 0, 0);
    for (const q of this.pins) { q.world.copy(q.local).applyMatrix4(q.bone.matrixWorld); this.centre.add(q.world); }
    this.centre.divideScalar(this.pins.length);
    if (this.back) {
      const k = this.back;
      k.n.copy(k.fwd).applyQuaternion(k.bone.getWorldQuaternion(k.q)).setY(0).normalize().negate();
      k.at.setFromMatrixPosition(k.bone.matrixWorld);
    }
    for (const k of this.capsules) {
      k.a.setFromMatrixPosition(k.A.matrixWorld);
      k.b.setFromMatrixPosition(k.B.matrixWorld);
      if (k.ext) k.b.addScaledVector(d.subVectors(k.b, k.a), k.ext);
    }
  }

  substep() {
    const { pos, old, cols } = this;
    this.time += STEP;
    const t = this.time, g = GRAVITY * STEP * STEP;
    const gust = (0.55 + 0.45 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1)) * this.wind * 1.5 * STEP * STEP;
    for (let i = cols * 3; i < pos.length; i += 3) {
      const wob = Math.sin(t * 2.3 + pos[i] * 5 + pos[i + 1] * 3);
      let vx = pos[i] - old[i], vy = pos[i + 1] - old[i + 1], vz = pos[i + 2] - old[i + 2];
      const slow = DRAG * Math.min(1, TOP / (Math.hypot(vx, vy, vz) || 1));
      vx *= slow; vy *= slow; vz *= slow;
      old[i] = pos[i]; old[i + 1] = pos[i + 1]; old[i + 2] = pos[i + 2];
      const f = gust * (1.6 + wob * 1.3), s = gust * wob * 0.9;
      pos[i] += vx + f * this.blow.x + s * this.blow.z;
      pos[i + 1] += vy + g;
      pos[i + 2] += vz + f * this.blow.z + s * this.blow.x;
    }
    for (let it = 0; it < ITER; it++) {
      for (let c = 0; c < cols; c++) { const w = this.pins[c].world, i = c * 3; pos[i] = w.x; pos[i + 1] = w.y; pos[i + 2] = w.z; }
      for (const [i, j, len, k] of this.links) {
        const dx = pos[j] - pos[i], dy = pos[j + 1] - pos[i + 1], dz = pos[j + 2] - pos[i + 2];
        const dist = Math.hypot(dx, dy, dz) || 1e-6;
        const f = ((dist - len) / dist) * 0.5 * k;
        pos[i] += dx * f; pos[i + 1] += dy * f; pos[i + 2] += dz * f;
        pos[j] -= dx * f; pos[j + 1] -= dy * f; pos[j + 2] -= dz * f;
      }
      for (const k of this.capsules) {
        d.subVectors(k.b, k.a);
        const ll = d.lengthSq() || 1e-6;
        for (let i = cols * 3; i < pos.length; i += 3) {
          p.set(pos[i], pos[i + 1], pos[i + 2]);
          a.subVectors(p, k.a);
          const u = Math.min(1, Math.max(0, a.dot(d) / ll));
          b.copy(k.a).addScaledVector(d, u);
          a.subVectors(p, b);
          const m = a.length();
          if (m < k.r) {
            a.multiplyScalar(k.r / (m || 1e-6)).add(b);
            pos[i] = a.x; pos[i + 1] = a.y; pos[i + 2] = a.z;
          }
        }
      }
      if (this.back) {
        const { n, at, gap } = this.back;
        for (let i = cols * 3; i < pos.length; i += 3) {
          const u = Math.abs(((i / 3) % cols) / (cols - 1) * 2 - 1);
          const want = gap - Math.max(0, u - 0.55) * 0.3;     // the edges may wrap a little round the sides
          const s = (pos[i] - at.x) * n.x + (pos[i + 2] - at.z) * n.z;
          if (s < want) { pos[i] += n.x * (want - s); pos[i + 2] += n.z * (want - s); }
        }
      }
      for (let i = cols * 3 + 1; i < pos.length; i += 3) if (pos[i] < 0.03) pos[i] = 0.03;
    }
  }

  step(dt) {
    this.readBones();
    // a cut or a teleport is not wind: carry the whole sheet with the pins
    const jump = Math.hypot(this.pos[0] - this.pins[0].world.x, this.pos[1] - this.pins[0].world.y, this.pos[2] - this.pins[0].world.z);
    if (jump > 0.8) { this.settle(60); this.was = null; return; }
    /* half of any dash is taken by the sheet as a whole and only the rest
       is felt as wind, or a sprint would throw a cape over its owner's head */
    if (this.was) {
      a.subVectors(this.centre, this.was).multiplyScalar(0.62);
      for (let i = this.cols * 3; i < this.pos.length; i += 3) for (const q of [this.pos, this.old]) { q[i] += a.x; q[i + 1] += a.y; q[i + 2] += a.z; }
    } else this.was = new THREE.Vector3();
    this.was.copy(this.centre);
    this.left = Math.min(this.left + dt, 0.05);
    while (this.left >= STEP) { this.substep(); this.left -= STEP; }
    this.write();
  }

  write() {
    this.attr.array.set(this.pos);
    this.attr.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}
