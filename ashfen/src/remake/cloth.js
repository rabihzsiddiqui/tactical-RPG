/* capes and coat skirts: a sheet of points joined by stiff threads, pinned
   along its top row to bones and left to hang. Verlet integration, so a
   point's speed is only the difference between where it is and where it
   was, and the threads are satisfied by moving their two ends until they
   fit. Limbs push it out as capsules.

   Runs on a fixed step whatever the frame rate, or a slow machine would
   get softer cloth than a fast one. */

import * as THREE from "three";
import { bearing } from "./bearing.js";

const STEP = 1 / 90, ITER = 5, FEW = 3, DRAG = 0.962, GRAVITY = -9.8;
const TOP = 3.2 * STEP;   // the fastest a thread may travel, metres a step: heavy cloth, not silk

const turn = new THREE.Quaternion();
const a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), d = new THREE.Vector3();

export class Cloth {
  /* rest: rows of Vector3, in the figure's own space in its bind pose; row
     0 is pinned. bones: per column, the bone that holds its pin, or several
     that share it: [[bone, how much], ...]
     capsules: [boneA, boneB, radius] or [boneA, boneB, radius, extend]
     back: [[bone, gap], ...] for a cape, from the hips up to the neck: how far
     off each the wearer's back is, armour and all. The sheet lies on that and
     never passes it. It bends as he does: a flat wall behind his hips, when
     he bowed, held the cape out from his shoulders like the lid of a box
     quick: for the cape of someone who springs backward fast. It goes with him
     more as a whole, or it would be pressed against him and crumple up to his
     waist, and the wind of the dash before that leaves it sooner
     low: for a tabard. A knee that comes up fast would toss it over his belt,
     and it would hang there in a bunch, so it stays below that and falls fast */
  constructor({ rest, bones, capsules, material, back = null, quick = false, low = false, closed = false, wind = 1, scale = 1 }) {
    this.rows = rest.length; this.cols = rest[0].length;
    this.capsules = capsules.map(([A, B, r, ext = 0]) => ({ A, B, r: r * scale, ext, a: new THREE.Vector3(), b: new THREE.Vector3() }));
    this.rest = rest; this.scale = scale; this.floor = 0;   // the height of the ground it may not sink into
    this.ease = false;   // for when he is seen from far off: fewer rounds of pulling the threads to length, which leaves them a little looser
    this.flare = 0;      // how much further off him a cape hangs for each metre below his hips, to clear a skirt that stands out from them
    this.wind = wind; this.quick = quick; this.low = low; this.carried = quick ? 0.98 : back ? 0.62 : 0.9; this.time = 0; this.left = 0;
    this.rush = 0;   // the wind of his own dash, 0 to 1. It dies down over half a second, so a cape still flies while he holds the blow
    /* which way it blows. The figure sets this to come from in front of it,
       so a cape streams out behind whoever is wearing it. */
    this.blow = new THREE.Vector3(1, 0, 0);
    if (back) {
      this.back = back.map(([bone, gap]) => ({ bone, gap: gap * scale, fwd: new THREE.Vector3(0, 0, -1).applyQuaternion(bearing(bone, turn).invert()), n: new THREE.Vector3(), at: new THREE.Vector3() }));
      this.level = new THREE.Vector3(); this.go = new THREE.Vector3();   // straight back from him, and how he is moving, a step
    }
    const n = this.rows * this.cols;
    this.pos = new Float32Array(n * 3);
    this.old = new Float32Array(n * 3);
    this.pins = [];
    rest.forEach((row, r) => row.forEach((v, c) => {
      const i = (r * this.cols + c) * 3;
      this.pos.set([v.x, v.y, v.z], i);
      if (r === 0) this.pins.push({ holds: (Array.isArray(bones[c]) ? bones[c] : [[bones[c], 1]]).map(([bone, k]) => ({ bone, k, local: bone.worldToLocal(v.clone()) })), world: new THREE.Vector3() });
    }));
    this.old.set(this.pos);
    this.links = [];
    const link = (r1, c1, r2, c2, k) => {
      const i = r1 * this.cols + c1, j = r2 * this.cols + c2;
      this.links.push([i * 3, j * 3, rest[r1][c1].distanceTo(rest[r2][c2]) * scale, k, i, j]);
    };
    // how long the thread above each point is, and how far that leaves the point from its pin
    this.hang = new Float32Array(n); this.far = new Float32Array(n);
    for (let r = 1; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const i = r * this.cols + c;
      this.hang[i] = rest[r][c].distanceTo(rest[r - 1][c]) * scale; this.far[i] = this.far[i - this.cols] + this.hang[i];
    }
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

  /* cuts the sheet for a wearer of other proportions: how wide and how tall
     he is against the way he was made, and how thick. Can be called every
     frame while he changes. The pins are on his bones, and move by themselves */
  tailor(wide, tall, thick) {
    const { cols, scale } = this, flat = this.rest.flat(), span = (i, j) => Math.hypot((flat[i].x - flat[j].x) * wide, (flat[i].y - flat[j].y) * tall, (flat[i].z - flat[j].z) * wide) * scale;
    for (const l of this.links) l[2] = span(l[4], l[5]);
    for (let i = cols; i < flat.length; i++) { this.hang[i] = span(i, i - cols); this.far[i] = this.far[i - cols] + this.hang[i]; }
    for (const k of this.capsules) { k.made ??= k.r; k.r = k.made * thick; }
    if (this.back) for (const k of this.back) { k.made ??= k.gap; k.gap = k.made * thick; }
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
    for (const q of this.pins) {
      q.world.set(0, 0, 0);
      for (const { bone, k, local } of q.holds) q.world.addScaledVector(a.copy(local).applyMatrix4(bone.matrixWorld), k);
      this.centre.add(q.world);
    }
    this.centre.divideScalar(this.pins.length);
    if (this.back) {
      this.back.forEach((k, i) => {
        k.at.setFromMatrixPosition(k.bone.matrixWorld);
        // the last is his neck, which turns with his head. His back does not
        if (i && i === this.back.length - 1) k.n.copy(this.back[i - 1].n);
        else k.n.copy(k.fwd).applyQuaternion(bearing(k.bone, turn));
      });
      this.level.copy(this.back[0].n).setY(0).normalize();   // below the hips it hangs, however far he leans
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
    const t = this.time, g = GRAVITY * (this.low ? 2.5 : this.back ? 1.7 : 1) * STEP * STEP;   // a cape is lined, and falls like it
    const gust = (0.55 + 0.45 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1)) * this.wind * 1.5 * STEP * STEP;
    const rush = this.rush * 26 * STEP * STEP;
    for (let i = cols * 3; i < pos.length; i += 3) {
      const wob = Math.sin(t * 2.3 + pos[i] * 5 + pos[i + 1] * 3);
      let vx = pos[i] - old[i], vy = pos[i + 1] - old[i + 1], vz = pos[i + 2] - old[i + 2];
      const slow = DRAG * Math.min(1, TOP / (Math.hypot(vx, vy, vz) || 1));
      vx *= slow; vy *= slow; vz *= slow;
      if (this.back) {   // when he pulls up short his cape does not run on into his back: the air between holds it off
        const into = (this.go.x - vx) * this.level.x + (this.go.z - vz) * this.level.z;
        if (into > 0) { vx += this.level.x * into * 0.3; vz += this.level.z * into * 0.3; }
      }
      old[i] = pos[i]; old[i + 1] = pos[i + 1]; old[i + 2] = pos[i + 2];
      const f = gust * (1.6 + wob * 1.3) + rush * (1 + wob * 0.25), s = gust * wob * 0.9 + rush * wob * 0.2;
      pos[i] += vx + f * this.blow.x + s * this.blow.z;
      pos[i + 1] += vy + g;
      pos[i + 2] += vz + f * this.blow.z - s * this.blow.x;
    }
    for (let it = this.ease ? ITER - FEW : 0; it < ITER; it++) {
      for (let c = 0; c < cols; c++) { const w = this.pins[c].world, i = c * 3; pos[i] = w.x; pos[i + 1] = w.y; pos[i + 2] = w.z; }
      for (const [i, j, len, k] of this.links) {
        const dx = pos[j] - pos[i], dy = pos[j + 1] - pos[i + 1], dz = pos[j + 2] - pos[i + 2];
        const dist = Math.hypot(dx, dy, dz) || 1e-6;
        const f = ((dist - len) / dist) * 0.5 * k;
        pos[i] += dx * f; pos[i + 1] += dy * f; pos[i + 2] += dz * f;
        pos[j] -= dx * f; pos[j + 1] -= dy * f; pos[j + 2] -= dz * f;
      }
      if (this.low) for (let i = cols * 3; i < pos.length; i += 3) {
        const over = pos[i + 1] - this.pins[(i / 3) % cols].world.y;
        if (over > 0) this.shove(i, 0, -over, 0);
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
            this.shove(i, a.x - pos[i], a.y - pos[i + 1], a.z - pos[i + 2]);
          }
        }
      }
      if (this.back) {
        this.taut();
        this.lean();
      }
      for (let i = cols * 3 + 1; i < pos.length; i += 3) if (pos[i] < this.floor + 0.03) pos[i] = this.floor + 0.03;
    }
  }

  /* moves a point out of something, and stops it dead against it. Being
     pushed must not count as speed, or he would kick his own cape into the
     air, and it must not go on pressing in, or it would crawl up his back */
  shove(i, x, y, z) {
    const { pos, old } = this, l = Math.hypot(x, y, z) || 1e-6;
    pos[i] += x; pos[i + 1] += y; pos[i + 2] += z;
    const v = ((pos[i] - old[i]) * x + (pos[i + 1] - old[i + 1]) * y + (pos[i + 2] - old[i + 2]) * z) / (l * l);
    old[i] += x * v; old[i + 1] += y * v; old[i + 2] += z * v;
  }

  /* threads do not stretch. Pulling two points together a little at a time
     lets the top ones grow under the weight of all the rest, so each point is
     also brought to within reach of the one above, and of its pin */
  taut() {
    const { pos, cols, hang, far } = this;
    for (let k = cols; k < hang.length; k++) for (const [o, most] of [[(k % cols) * 3, far[k] * 1.01], [(k - cols) * 3, hang[k] * 1.04]]) {
      const i = k * 3, dx = pos[i] - pos[o], dy = pos[i + 1] - pos[o + 1], dz = pos[i + 2] - pos[o + 2], len = Math.hypot(dx, dy, dz);
      if (len <= most) continue;
      const f = most / len;
      pos[i] = pos[o] + dx * f; pos[i + 1] = pos[o + 1] + dy * f; pos[i + 2] = pos[o + 2] + dz * f;
    }
  }

  /* lays the sheet on his back: each point is measured off the nearest place
     on his spine, straight out from it */
  lean() {
    const { pos, cols, back, level } = this;
    for (let i = cols * 3; i < pos.length; i += 3) {
      p.set(pos[i], pos[i + 1], pos[i + 2]);
      let near = Infinity, k = 0, t = 0;
      for (let q = 0; q + 1 < back.length; q++) {
        d.subVectors(back[q + 1].at, back[q].at);
        const u = Math.min(1, Math.max(0, a.subVectors(p, back[q].at).dot(d) / d.lengthSq())), m = a.addScaledVector(d, -u).lengthSq();
        if (m < near) { near = m; k = q; t = u; }
      }
      const A = back[k], B = back[k + 1];
      b.lerpVectors(A.n, B.n, t);
      if (k === 0 && t === 0) b.lerp(level, Math.min(1, Math.max(0, (A.at.y - p.y) / 0.15)));
      b.normalize();
      const u = Math.abs(((i / 3) % cols) / (cols - 1) * 2 - 1);
      const want = A.gap + (B.gap - A.gap) * t - Math.max(0, u - 0.55) * 0.3     // the edges may wrap a little round the sides
        + (k === 0 && t === 0 ? this.flare * Math.max(0, A.at.y - p.y) : 0);
      const s = a.lerpVectors(A.at, B.at, t).sub(p).dot(b) + want;
      if (s > 0) this.shove(i, b.x * s, b.y * s, b.z * s);
      // and however he drops or spins, it streams out behind him and not up over his head
      const over = pos[i + 1] - (this.pins[(i / 3) % cols].world.y - 0.12 * this.far[i / 3]);
      if (over > 0) this.shove(i, 0, -over, 0);
    }
  }

  step(dt) {
    this.readBones();
    // a cut or a teleport is not wind: carry the whole sheet with the pins
    const jump = Math.hypot(this.pos[0] - this.pins[0].world.x, this.pos[1] - this.pins[0].world.y, this.pos[2] - this.pins[0].world.z);
    if (jump > 0.8) { this.rush = 0; this.settle(60); this.was = null; return; }
    /* half of any dash is taken by the sheet as a whole and only the rest
       is felt as wind, or a sprint would throw a cape over its owner's head */
    if (this.was) {
      a.subVectors(this.centre, this.was);
      if (this.back) {
        this.go.copy(a).multiplyScalar(0.38 * STEP / Math.max(STEP, dt));
        const speed = -(a.x * this.blow.x + a.z * this.blow.z) / Math.max(STEP, dt);
        this.rush = Math.max(this.rush * Math.exp(-dt * (this.quick && speed < -1 ? 12 : 2.6)), Math.min(1, Math.max(0, speed - 2) / 5));
      }
      a.multiplyScalar(a.x * this.blow.x + a.z * this.blow.z < 0 ? 0.62 : this.carried);   // a skirt or a tabard would stick out in front of him when he springs backward
      if (this.back && a.y < 0) a.y *= 1.5;   // it drops with him, or it would land after he does and in a heap
      for (let i = this.cols * 3; i < this.pos.length; i += 3) for (const q of [this.pos, this.old]) { q[i] += a.x; q[i + 1] += a.y; q[i + 2] += a.z; }
    } else this.was = new THREE.Vector3();
    this.was.copy(this.centre);
    this.left = Math.min(this.left + dt, 0.05);
    while (this.left >= STEP) { this.substep(); this.left -= STEP; }
    this.write();
  }

  /* what is drawn has its creases eased, twice over. The points themselves stay where they are */
  write() {
    const { rows, cols } = this, out = this.attr.array;
    out.set(this.pos);
    if (this.back) for (let pass = 0; pass < 2; pass++) for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 3, side = c > 0 && c + 1 < cols, deep = r + 1 < rows;
      for (let q = i; q < i + 3; q++) {
        const across = side ? (out[q - 3] + out[q + 3]) / 2 : out[q], down = deep ? (out[q - cols * 3] + out[q + cols * 3]) / 2 : out[q];
        out[q] = out[q] * 0.4 + (side && deep ? (across + down) / 2 : side ? across : down) * 0.6;
      }
    }
    this.attr.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}
