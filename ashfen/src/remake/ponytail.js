/* long hair, tied up at the back of the head. The Tail in tail.js moves it as
   one chain of joints, and here a hundred locks are laid round that, each a flat
   blade that runs out to a point, as in hair.js: close together where they are
   tied, then spreading, and each let go a little later than the last.

   It works like a Cloth: step(), settle(), blow, and a mesh for the scene. */

import * as THREE from "three";
import { seeded } from "./ornament.js";
import { Tail } from "./tail.js";

const ROWS = 24, ACROSS = 2;      // joints in a lock, and strips across it
const FEW = 40;
const { cos, max, min, pow, sin, sqrt } = Math;
const V = () => new THREE.Vector3(), mix = (a, b, t) => a + (b - a) * t;
const b = V(), n = V(), w = V(), q = V(), c = V(), side = V(), up = V();

export class Ponytail extends Tail {
  /* as a Tail. radius is that of the whole of it. locks: how many. ends: between
     which parts of the way down they end. wide: of one lock, in metres, from and to.
     curl: how far each waves from side to side, and bow, how far all of it does */
  constructor({ locks = 110, ends = [0.5, 1], wide = [0.007, 0.015], curl = 0.012, bow = 0, seed = 8, ...o }) {
    super(o); this.bow = bow;
    const rnd = seeded(seed), any = (a, b) => a + rnd() * (b - a), uv = [], idx = [];
    this.strands = Array.from({ length: locks }, (_, i) => {
      const ring = i % 5 ? sqrt(any(0.35, 1)) : any(0, 0.5);      // most of them on the outside, where they are seen
      return { th: i * 2.4 + any(-0.4, 0.4), ring, end: any(...ends) * mix(1, 0.94, ring), wide: any(...wide), curl: any(0.4, 1) * curl, at: i * 2.4 * 0.35 + any(-0.7, 0.7), beat: any(8, 10), twist: any(-0.5, 0.5), tint: rnd() * 3 };
    });
    // some single hairs that have come away from it
    for (let i = 0; i < 12; i++) this.strands.push({ th: any(0, 6.3), ring: any(1.02, 1.2), end: any(0.5, 0.95), wide: any(0.0016, 0.003), curl: any(1, 1.8) * curl, at: any(0, 6), beat: any(3, 6), twist: 0, tint: rnd() * 3 });
    this.strands.forEach(({ tint }, k) => {
      for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= ACROSS; j++) uv.push(j / ACROSS * 0.35 + tint, i / ROWS);
      for (let i = 0; i < ROWS; i++) for (let j = 0; j < ACROSS; j++) { const v = (k * (ROWS + 1) + i) * (ACROSS + 1) + j; idx.push(v, v + 1, v + ACROSS + 1, v + 1, v + ACROSS + 2, v + ACROSS + 1); }
    });
    const g = new THREE.BufferGeometry();
    for (const k of ["position", "normal"]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(uv.length / 2 * 3), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mesh.geometry.dispose(); this.mesh.geometry = g; this.mesh.userData.light = true;
    this.line = Array.from({ length: ROWS * 3 + 1 }, () => ({ p: V(), d: V(), side: V(), up: V() }));
  }

  /* for when she is seen from far off: a third of the locks, and broader ones */
  thin(on) {
    if (on === !!this.few) return;
    this.few = on ? FEW : 0;
    this.mesh.geometry.setDrawRange(0, on ? FEW * ROWS * ACROSS * 6 : Infinity);
  }

  write() {
    const { curve, pos, mesh, size, flat, line, time, few } = this, strands = few ? this.strands.slice(0, few) : this.strands, broad = few ? 1.75 : 1, P = mesh.geometry.attributes.position, Q = mesh.geometry.attributes.normal, p = P.array, m = Q.array, L = line.length - 1;
    curve.points.forEach((o, i) => o.fromArray(pos, i * 3));
    // where it goes over from the knot it falls in a round, whatever corner the chain makes there
    line.forEach((o, i) => { curve.getPoint(i / L, o.p); });
    for (let k = 0; k < 30; k++) for (let i = 1; i < L * 0.45; i++) line[i].p.multiplyScalar(2).add(line[i - 1].p).add(line[i + 1].p).multiplyScalar(0.25);
    line.forEach((o, i) => { o.d.subVectors(line[min(L, i + 1)].p, line[max(0, i - 1)].p).normalize(); });
    line.forEach((o, i) => {
      o.side.copy(this.left3).addScaledVector(o.d, -this.left3.dot(o.d)).normalize(); o.up.crossVectors(o.d, o.side);
      const t = i / L, by = this.bow * size * min(1, t * 3); o.p.addScaledVector(o.side, by * sin(t * 7.5 - 1 + 0.2 * sin(time * 0.8))).addScaledVector(o.up, by * 0.7 * sin(t * 8.5 + 0.6));
    });
    let v = 0;
    for (const l of strands) {
      const C0 = cos(l.th), S0 = sin(l.th);
      for (let i = 0; i <= ROWS; i++) {
        const t = i / ROWS, y = pow(t, 1.4) * l.end, x = y * L, k = min(L - 1, Math.floor(x)), f = x - k, A = line[k], B = line[k + 1], r = this.radius(y) * size, sway = l.curl * t * sin(l.at + y * l.beat + 0.25 * sin(time * 1.3 + l.at)) * size;
        c.lerpVectors(A.p, B.p, f); b.lerpVectors(A.d, B.d, f).normalize(); side.lerpVectors(A.side, B.side, f); up.lerpVectors(A.up, B.up, f);
        // out: away from the middle of the tail. w: across the lock
        n.copy(side).multiplyScalar(C0 * flat).addScaledVector(up, S0).normalize();
        c.addScaledVector(side, C0 * l.ring * r + sway).addScaledVector(up, S0 * l.ring * r * flat);
        w.crossVectors(b, n).normalize();
        const by = l.twist * t, C = cos(by), S = sin(by), width = l.wide * broad * size * mix(0.7, 1, min(1, t * 5)) * max(0.05, 1 - pow(max(0, t - 0.45) / 0.55, 1.6));
        q.copy(w).multiplyScalar(C).addScaledVector(n, S);
        for (let j = 0; j <= ACROSS; j++, v += 3) {
          const s = j / ACROSS * 2 - 1, hump = (1 - s * s) * width * 0.35;
          p[v] = c.x + q.x * s * width + n.x * hump; p[v + 1] = c.y + q.y * s * width + n.y * hump; p[v + 2] = c.z + q.z * s * width + n.z * hump;
          const X = n.x * 0.86 + q.x * s * 0.5, Y = n.y * 0.86 + q.y * s * 0.5, Z = n.z * 0.86 + q.z * s * 0.5, u = 1 / (sqrt(X * X + Y * Y + Z * Z) || 1);
          m[v] = X * u; m[v + 1] = Y * u; m[v + 2] = Z * u;
        }
      }
    }
    P.needsUpdate = Q.needsUpdate = true;
  }
}
