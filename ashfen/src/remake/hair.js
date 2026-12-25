/* Kaelen's hair: a hundred and some locks, each its own small chain, so it
   sways when he breathes and streams when he moves.

   First every lock is grown. It leaves the scalp the way it is combed, away
   from the parting and back, stands up off it a little, and is bent over by
   its own weight as it gets longer, the way hair falls: one unbroken curve
   from root to tip. comb() is the flow they all share, so that neighbours lie
   together and the whole head runs one way.

   Then it is let go. That shape is what a lock springs back to, stiffly at
   the root and hardly at all at the tip. Between the two the points keep the
   speed they had, as in cloth.js, and the wind leans on them.

   All of it is modelled in the head's bind space and lives in the world. */

import * as THREE from "three";
import { seeded } from "./ornament.js";

const SKULL = { c: new THREE.Vector3(0, 1.721, -0.015), r: new THREE.Vector3(0.081, 0.084, 0.101) };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { sin, cos, min, max, pow, abs, hypot, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const eased = (from, to, v) => THREE.MathUtils.smoothstep(min(1, max(0, (v - from) / (to - from))), 0, 1);
const outward = (p) => p.clone().sub(SKULL.c).divide(SKULL.r).divide(SKULL.r).normalize();
/* how far p is out from the skull's middle, 1 being on its surface */
const depth = (p, fat) => p.clone().sub(SKULL.c).divide(SKULL.r.clone().addScalar(fat)).length();

/* a place on the scalp: out is how far down the side from the parting, back
   how far from straight up toward the nape (less than zero is toward the
   brow), both in radians, and s which side */
const scalp = (s, out, back, fat = 0) => V(s * sin(out), cos(out) * cos(back), -cos(out) * sin(back)).multiply(SKULL.r.clone().addScalar(fat)).add(SKULL.c);

/* which way hair is combed there: off the parting at the front, more and
   more straight back behind it */
function comb(s, out, back) {
  const side = V(s * cos(out), -sin(out) * cos(back), sin(out) * sin(back)), rear = V(0, -sin(back), -cos(back));
  const k = eased(-0.55, 0.6, back);
  return side.multiplyScalar(mix(1, 0.12, k)).addScaledVector(rear, mix(0.3, 1, k)).normalize();
}

const N = 13, ACROSS = 4;   // joints in a lock, and strips across it
const COLLAR = 1.615;       // where the collar begins to hold hair away from the neck

/* grows one lock until its tip is down at the height `end`. lift: how much it
   stands up at the root. weight: how soon it bends over. drift: how much the
   air has carried it back by the tip. flick: how the tip turns out. frame: it
   hangs in front of the ear and not behind it. */
function grow({ s, out, back, fat = 0.014, end, lift, weight = 0.12, drift = 0.03, flick = 0, frame = false, stray = 0, most = 0.42 }, rnd) {
  const path = [scalp(s, out, back, 0.003)], ds = 0.009, d = comb(s, out, back).addScaledVector(outward(path[0]), lift);
  d.add(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(stray)).normalize();
  const guess = max(0.1, path[0].y - end + 0.05);
  for (let went = 0; went < most && path.at(-1).y > end; went += ds) {
    const p = path.at(-1), t = went / guess;
    d.y -= weight * (0.7 + t);
    d.z -= drift * t;
    const low = eased(1.77, 1.715, p.y);
    // what does not frame the face is tucked behind the ear, by leaning and not by a jerk
    const rim = frame ? 0.036 : mix(0.045, -0.045, low);
    if (p.z > rim) d.z -= 7 * (p.z - rim) * (0.3 + low);
    d.addScaledVector(V(p.x, 0, p.z + 0.03).normalize(), flick * t * t);
    d.normalize();
    const q = p.clone().addScaledVector(d, ds);
    // over the skull and never through it, nor into the cheek
    const room = fat * min(1, 0.4 + went * 14), k = depth(q, room);
    if (k < 1 && q.y > SKULL.c.y - 0.03) q.sub(SKULL.c).divideScalar(k).add(SKULL.c);
    const wall = 0.076 + room * 0.6;
    if (q.z > -0.05 && abs(q.x) < wall) q.x = mix(q.x, s * wall, low * 0.3);
    // it lies on the collar, which turns it outward
    const r = hypot(q.x, q.z + 0.017), hold = mix(0.07, 0.128 + fat * 0.6, eased(COLLAR, 1.565, q.y));
    if (r < hold && q.y < COLLAR) { q.x *= hold / r; q.z = (q.z + 0.017) * hold / r - 0.017; }
    d.lerp(q.clone().sub(p).normalize(), 0.7).normalize();
    path.push(q);
  }
  for (let pass = 0; pass < 6; pass++) for (let i = 1; i < path.length - 1; i++) path[i].multiplyScalar(2).add(path[i - 1]).add(path[i + 1]).multiplyScalar(0.25);
  return new THREE.CatmullRomCurve3(path).getSpacedPoints(N);
}

/* every lock on his head: { path, wide, twist, tint } */
function style(seed) {
  const rnd = seeded(seed), locks = [], any = (a, b) => a + rnd() * (b - a);
  /* locks gather into points: each follows the one that leads its bunch, more
     and more toward the tip */
  let lead = null;
  const add = (o) => {
    const path = o.path ?? grow(o, rnd);
    if (o.bunch) { if (o.bunch === 1) lead = path; else path.forEach((p, i) => p.lerp(lead[i], 0.62 * pow(i / N, 1.3))); }
    locks.push({ path, wide: o.wide, close: !!o.path, twist: o.twist ?? any(-0.35, 0.35), tint: rnd() * 3 });
  };
  for (const s of [1, -1]) {
    // underneath, close to the head and down to the collar
    for (let i = 0; i < 14; i++) { const back = mix(0.5, 1.95, (i + rnd() * 0.6) / 14); add({ s, out: any(0.7, 1.05) * mix(1, i % 2 ? 0.45 : 0.1, eased(1, 1.7, back)), back, fat: 0.008, end: any(1.53, 1.58), lift: 0.1, wide: any(0.02, 0.026) }); }
    // the mass of it, in rows from the sides up to the parting, each lying over the last and cut a little shorter
    for (const [row, out, n, end] of [[0, 0.95, 9, 1.545], [1, 0.62, 13, 1.54], [2, 0.32, 14, 1.55], [3, 0.09, 14, 1.56]]) for (let i = 0; i < n; i++) {
      const t = (i + rnd() * 0.7) / n, back = mix([-0.2, -0.6, -0.72, -0.76][row], 1.35, pow(t, 0.95)), bunch = i % 3 + 1;
      add({ s, bunch, out: out + any(-0.09, 0.09), back, fat: 0.014 + row * 0.005 + rnd() * 0.003, end: end + (bunch - 1) * 0.026 + any(-0.035, 0.05), lift: mix(0.22, 0.55, row / 3) * mix(1, 0.3, eased(-0.5, 0.2, back)) * any(0.8, 1.2), weight: any(0.13, 0.17), drift: any(0.05, 0.11) * eased(-0.7, 0, back), flick: any(0.02, 0.2) * eased(-0.5, 0.2, back), wide: any(0.013, 0.02), stray: 0.15 });
    }
    // from the hairline itself: up off the brow, over, and down past the temple
    for (let i = 0; i < 9; i++) { const out = 0.03 + i * 0.095, back = -Math.acos(min(1, 0.6 / cos(out))); add({ s, out, back: back + any(0, 0.08), fat: any(0.016, 0.022), end: i < 3 ? any(1.64, 1.68) : any(1.56, 1.62), lift: any(0.35, 0.6), weight: any(0.1, 0.13), drift: i < 3 ? 0 : 0.04, flick: any(0, 0.06), wide: i < 3 ? any(0.006, 0.009) : any(0.01, 0.014), frame: i < 3, stray: 0.1 }); }
    // finer ones between, that break up the edges
    for (let i = 0; i < 16; i++) { const back = any(-0.55, 1.4); add({ s, out: any(0.05, 0.9), back, fat: any(0.02, 0.03), end: any(1.54, 1.66), lift: any(0.4, 0.8), weight: any(0.11, 0.15), drift: any(0.03, 0.08) * eased(-0.6, 0, back), flick: any(0.02, 0.14), wide: any(0.0035, 0.007), stray: 0.3 }); }
    // and single hairs that stand up off the crown and turn over
    for (let i = 0; i < 4; i++) add({ s, out: any(0.02, 0.4), back: any(-0.45, 0.6), fat: 0.025, end: any(1.7, 1.77), lift: any(0.9, 1.5), weight: any(0.13, 0.18), drift: any(0.02, 0.1), flick: any(0, 0.1), wide: any(0.0018, 0.0026), stray: 0.5, most: any(0.12, 0.2) });
    // one thin strand in front of the ear
    const y = 1.78, z = 0.026, c = new THREE.CatmullRomCurve3([V(s * 0.073, y, z + 0.004), V(s * 0.0845, y - 0.045, z), V(s * 0.0875, y - 0.09, z - 0.004), V(s * 0.085, y - 0.135, z)]);
    add({ path: c.getPoints(N), wide: 0.0052, twist: 0 });
  }
  // thin strands that have come loose and hang down across the brow
  const over = (x, y, d) => { const r = SKULL.r.clone().addScalar(d), u = (x - SKULL.c.x) / r.x, v = (y - SKULL.c.y) / r.y; return V(x, y, SKULL.c.z + r.z * Math.sqrt(max(0.02, 1 - u * u - v * v))); };
  for (const [x0, y0, x1, y1, x2, y2, wide] of [
    [-0.022, 1.79, -0.051, 1.766, -0.069, 1.722, 0.003], [-0.014, 1.791, -0.036, 1.768, -0.049, 1.737, 0.0021],
    [0.027, 1.788, 0.06, 1.759, 0.077, 1.712, 0.003], [0.016, 1.79, 0.037, 1.77, 0.047, 1.743, 0.002],
  ]) add({ path: new THREE.CatmullRomCurve3([over(x0, y0, 0.01), over(x1, y1, 0.017), over(mix(x1, x2, 0.6), mix(y1, y2, 0.5), 0.02), over(x2, y2, 0.022)]).getSpacedPoints(N), wide, twist: 0 });
  return locks;
}

/* the cap underneath, so no scalp shows between locks. Fixed to the head */
export function cap(mat) {
  const g = new THREE.SphereGeometry(1, 48, 24, 0, PI * 2, 0, PI * 0.62);
  const C = g.attributes.position;
  for (let i = 0; i < C.count; i++) {
    const p = V(C.getX(i), C.getY(i), C.getZ(i));
    // the hairline: high over the brow, with a peak in the middle, level along the top of the ear, and down to the nape behind
    const line = 0.58 - 0.66 * eased(0.74, 0.2, p.z) - 0.67 * eased(-0.16, -0.42, p.z) - (p.z > 0 ? 0.05 * Math.exp(-Math.pow(p.x / 0.2, 2)) : 0);
    if (p.y < line) { p.y = line; const f = Math.sqrt(max(0, 1 - line * line)) / max(1e-3, hypot(p.x, p.z)); p.x *= f; p.z *= f; }
    p.multiply(SKULL.r.clone().addScalar(0.011)).add(SKULL.c);
    C.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.userData.light = true;   // its shadow falls on the face in red streaks that read as wounds
  return m;
}

const STEP = 1 / 90, KEEP = 0.9;   // seconds a step, and how much of its speed a point has left after one
const UP = new THREE.Vector3(0, 1, 0), tipped = new THREE.Quaternion(), level = new THREE.Quaternion(), between = new THREE.Quaternion();
/* the same as depth() for a head with 6 mm of hair on it, and without making anything new, since it is asked thousands of times a frame */
const within = (p) => hypot((p.x - SKULL.c.x) / (SKULL.r.x + 0.006), (p.y - SKULL.c.y) / (SKULL.r.y + 0.006), (p.z - SKULL.c.z) / (SKULL.r.z + 0.006));
const a = new THREE.Vector3(), b = new THREE.Vector3(), along = new THREE.Vector3(), n = new THREE.Vector3(), across = new THREE.Vector3(), out = new THREE.Vector3();

/* works like a Cloth: step(), settle(), blow, and a mesh to put in the scene.
   Only its drawing waits, for draw(), until the camera is where it will be */
export class Hair {
  constructor({ bone, material, seed = 10 }) {
    this.bone = bone;
    this.blow = new THREE.Vector3(0, 0, -1);
    this.gust = 0; this.gustTo = 0;   // 0 the air of the ruin, 1 a gale from below, as a critical blow gathers
    this.time = 0; this.left = 0;
    this.locks = style(seed);
    const M = N + 1, count = this.locks.length * M;
    this.bind = bone.matrixWorld.clone().invert();
    this.now = new THREE.Matrix4(); this.back = new THREE.Matrix4();
    this.turns = [0, 1].map(() => Array.from({ length: M }, () => new THREE.Matrix4()));   // for locks that hang free, and for those that lie on the brow
    this.to = new Float32Array(count * 3); this.pos = new Float32Array(count * 3); this.old = new Float32Array(count * 3);
    const uv = [], idx = [];
    this.locks.forEach((l, k) => {
      for (let i = 0; i <= N; i++) for (let j = 0; j <= ACROSS; j++) uv.push((j / ACROSS) * 0.35 + l.tint, i / N);
      for (let i = 0; i < N; i++) for (let j = 0; j < ACROSS; j++) { const v = (k * M + i) * (ACROSS + 1) + j; idx.push(v, v + 1, v + ACROSS + 1, v + 1, v + ACROSS + 2, v + ACROSS + 1); }
    });
    // how wide a lock is along its length: full a third of the way down, then out to a point
    this.taper = Array.from({ length: M }, (_, i) => max(0.05, pow(sin(PI * min(1, 0.12 + 0.88 * pow(i / N, 0.8))), 0.8)));
    const g = new THREE.BufferGeometry();
    for (const k of ["position", "normal"]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(count * (ACROSS + 1) * 3), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.userData.light = true;
  }

  /* where every joint wants to be. A root goes wherever the head goes, but
     down stays down: when he bows his head only the start of a lock tips with
     it, and the rest hangs as before. */
  readBones() {
    const { to, locks } = this, D = this.now.multiplyMatrices(this.bone.matrixWorld, this.bind);
    this.size = D.getMaxScaleOnAxis();
    this.back.copy(D).invert();
    out.copy(SKULL.c).applyMatrix4(D);
    D.decompose(a, tipped, b);
    along.set(0, 0, 1).applyQuaternion(tipped);
    level.setFromAxisAngle(UP, Math.atan2(along.x, along.z));
    this.turns.forEach((row, k) => row.forEach((m, i) => m.makeRotationFromQuaternion(between.slerpQuaternions(tipped, level, eased(0.05, 0.6, i / N) * [0.9, 0.1][k]))));
    let j = 0;
    for (const { path, close } of locks) {
      const turns = this.turns[close ? 1 : 0];
      a.copy(path[0]).applyMatrix4(D);
      for (let i = 0; i <= N; i++, j += 3) {
        if (i) { a.addScaledVector(b.subVectors(path[i], path[i - 1]).applyMatrix4(turns[i]), this.size); this.clear(a); }
        to[j] = a.x; to[j + 1] = a.y; to[j + 2] = a.z;
      }
    }
  }

  /* moves p out of the head, if it is in it */
  clear(p) {
    n.copy(p).applyMatrix4(this.back);
    const k = within(n);
    if (k < 1 && n.y > SKULL.c.y - 0.04) p.sub(out).divideScalar(k).add(out);
  }

  settle() { this.gust = this.gustTo; this.readBones(); this.pos.set(this.to); this.old.set(this.to); this.was = null; for (let i = 0; i < 40; i++) this.substep(); this.draw(); }

  substep() {
    const { pos, old, to, locks } = this;
    this.time += STEP;
    const t = this.time, breath = 0.5 + 0.5 * sin(t * 0.9) * sin(t * 0.37 + 1), wild = this.gust;
    for (let k = 0, L = 0; k < pos.length; k += (N + 1) * 3, L++) {
      const lee = locks[L].close ? 0 : 1;   // the wind would press what hangs over his brow into it, so that only stirs from side to side
      pos[k] = to[k]; pos[k + 1] = to[k + 1]; pos[k + 2] = to[k + 2];
      // gusts travel across the head, so neighbours bend together
      const phase = to[k] * 9 + to[k + 1] * 7 + to[k + 2] * 9;
      for (let i = 1; i <= N; i++) {
        const j = k + i * 3, h = j - 3, u = i / N, bend = pow(u, 1.6) * this.size;
        const wave = sin(t * mix(1.7, 13, wild) - u * 2.6 + phase), lean = ((0.015 + 0.075 * breath + 0.024 * wave) * (1 - wild) + (0.17 + 0.035 * wave) * wild) * lee;
        const up = ((0.02 * breath + 0.009 * wave) * (1 - wild) + (0.1 + 0.04 * wave) * wild) * lee, aside = mix(0.016, 0.025, wild) * mix(0.35, 1, lee) * sin(t * mix(1.1, 9, wild) + phase * 1.7);
        const pull = mix(0.42, 0.05, pow(u, 0.7));
        let x = pos[j] + (pos[j] - old[j]) * KEEP, y = pos[j + 1] + (pos[j + 1] - old[j + 1]) * KEEP, z = pos[j + 2] + (pos[j + 2] - old[j + 2]) * KEEP;
        old[j] = pos[j]; old[j + 1] = pos[j + 1]; old[j + 2] = pos[j + 2];
        x += (to[j] + (this.blow.x * lean + this.blow.z * aside) * bend - x) * pull;
        y += (to[j + 1] + up * bend - y) * pull;
        z += (to[j + 2] + (this.blow.z * lean - this.blow.x * aside) * bend - z) * pull;
        // as long as it was grown, measured from the joint above
        const len = hypot(to[j] - to[h], to[j + 1] - to[h + 1], to[j + 2] - to[h + 2]);
        const dx = x - pos[h], dy = y - pos[h + 1], dz = z - pos[h + 2], f = len / (hypot(dx, dy, dz) || 1e-6);
        a.set(pos[h] + dx * f, pos[h + 1] + dy * f, pos[h + 2] + dz * f);
        this.clear(a);
        pos[j] = a.x; pos[j + 1] = a.y; pos[j + 2] = a.z;
      }
    }
  }

  step(dt) {
    this.readBones();
    const jump = hypot(this.pos[0] - this.to[0], this.pos[1] - this.to[1], this.pos[2] - this.to[2]);
    if (jump > 0.8) { this.settle(); return; }
    // most of a dash is taken by the hair as a whole, or it would stand out behind him like wire
    if (this.was) {
      a.subVectors(out, this.was).multiplyScalar(0.72);
      for (const q of [this.pos, this.old]) for (let i = 0; i < q.length; i += 3) { q[i] += a.x; q[i + 1] += a.y; q[i + 2] += a.z; }
    } else this.was = new THREE.Vector3();
    this.was.copy(out);
    this.gust += (this.gustTo - this.gust) * min(1, dt * (this.gustTo > this.gust ? 11 : 4));
    this.left = min(this.left + dt, 0.05);
    while (this.left >= STEP) { this.substep(); this.left -= STEP; }
  }

  /* each lock is a flat blade that swells and runs out to a point, the shape
     a brush makes, its face turned out from the head. It is lit half as
     itself and half as part of one round mass, or every lock would flash on
     its own like a shard of glass. pixel: how wide one is where he stands. A
     tip finer than that would break up into a row of dots. */
  draw(pixel = 0) {
    const { pos } = this, P = this.mesh.geometry.attributes.position, Q = this.mesh.geometry.attributes.normal;
    let v = 0;
    this.locks.forEach((l, k) => {
      const base = k * (N + 1);
      for (let i = 0; i <= N; i++) {
        const j = (base + i) * 3, h = (base + max(0, i - 1)) * 3, m = (base + min(N, i + 1)) * 3;
        along.set(pos[m] - pos[h], pos[m + 1] - pos[h + 1], pos[m + 2] - pos[h + 2]).normalize();
        a.set(pos[j] - out.x, pos[j + 1] - out.y, pos[j + 2] - out.z).normalize();
        n.copy(a).addScaledVector(along, -a.dot(along)).normalize().applyAxisAngle(along, l.twist * i / N);
        across.crossVectors(along, n);
        const w = max(l.wide * this.taper[i] * this.size, pixel * 0.8);
        for (let q = 0; q <= ACROSS; q++, v++) {
          const s = (q / ACROSS) * 2 - 1, hump = (1 - s * s) * w * 0.32;
          P.array[v * 3] = pos[j] + across.x * s * w + n.x * hump; P.array[v * 3 + 1] = pos[j + 1] + across.y * s * w + n.y * hump; P.array[v * 3 + 2] = pos[j + 2] + across.z * s * w + n.z * hump;
          b.copy(n).addScaledVector(across, s * 0.6).normalize().multiplyScalar(0.45).addScaledVector(a, 0.55).normalize();
          Q.array[v * 3] = b.x; Q.array[v * 3 + 1] = b.y; Q.array[v * 3 + 2] = b.z;
        }
      }
    });
    P.needsUpdate = Q.needsUpdate = true;
  }
}
