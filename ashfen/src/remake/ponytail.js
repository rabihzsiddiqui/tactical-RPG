/* long hair, tied up at the back of the head. The Tail in tail.js moves it as
   one chain of joints, and here a hundred locks are laid round that, each a flat
   blade that runs out to a point, as in hair.js: close together where they are
   tied, then spreading, and each let go a little later than the last.

   It works like a Cloth: step(), settle(), blow, and a mesh for the scene. */

import * as THREE from "three";
import { ACROSS, blades } from "./blades.js";
import { LEAN } from "./lean.js";
import { seeded } from "./ornament.js";
import { Tail } from "./tail.js";

const ROWS = LEAN ? 12 : 24;      // joints in a lock. On a phone half of them still make a smooth curve, see coarse() in hair.js
const FAR = { locks: 30, rows: 8, broad: 2 };      // and how many there are of each on the map, and how much broader they are
const { cos, max, min, pow, sin, sqrt } = Math;
const V = () => new THREE.Vector3(), mix = (a, b, t) => a + (b - a) * t;

export class Ponytail extends Tail {
  /* as a Tail. radius is that of the whole of it. locks: how many. ends: between
     which parts of the way down they end. wide: of one lock, in metres, from and to.
     curl: how far each waves from side to side, and bow, how far all of it does */
  constructor({ locks = 110, ends = [0.5, 1], wide = [0.007, 0.015], curl = 0.012, bow = 0, seed = 8, ...o }) {
    super(o); this.bow = bow;
    const rnd = seeded(seed), any = (a, b) => a + rnd() * (b - a);
    this.strands = Array.from({ length: locks }, (_, i) => {
      const ring = i % 5 ? sqrt(any(0.35, 1)) : any(0, 0.5);      // most of them on the outside, where they are seen
      return { th: i * 2.4 + any(-0.4, 0.4), ring, end: any(...ends) * mix(1, 0.94, ring), wide: any(...wide), curl: any(0.4, 1) * curl, at: i * 2.4 * 0.35 + any(-0.7, 0.7), beat: any(8, 10), twist: any(-0.5, 0.5), tint: rnd() * 3 };
    });
    // some single hairs that have come away from it
    for (let i = 0; i < 12; i++) this.strands.push({ th: any(0, 6.3), ring: any(1.02, 1.2), end: any(0.5, 0.95), wide: any(0.0016, 0.003), curl: any(1, 1.8) * curl, at: any(0, 6), beat: any(3, 6), twist: 0, tint: rnd() * 3 });
    /* its two forms: all of it, and what is left on the map, where fewer and broader locks will do. line is the middle of it, and passes how often that is eased */
    const form = (strands, rows, broad, passes) => ({ strands, rows, broad, passes, shape: blades(strands, rows), line: Array.from({ length: rows * 3 + 1 }, () => ({ p: V(), d: V(), side: V(), up: V() })), fixed: this.fixed(strands, rows, broad) });
    this.forms = [form(this.strands, ROWS, 1, LEAN ? 8 : 30), form(this.strands.slice(0, FAR.locks), FAR.rows, FAR.broad, 3)];
    this.mesh.geometry.dispose(); this.mesh.userData.light = true; this.thin(false);
  }

  /* what never changes about each joint of each lock, eleven numbers: where on the line it lies, how far on from there, how thick all of it is there, how far
     it goes from side to side, that wave as a sine and a cosine, how far its face is turned, as those too, how wide it is, and its place round the middle */
  fixed(strands, rows, broad) {
    const L = rows * 3, out = [];
    for (const l of strands) for (let i = 0; i <= rows; i++) {
      const t = i / rows, y = pow(t, 1.4) * l.end, x = y * L, k = min(L - 1, Math.floor(x)), by = l.twist * t, wave = l.at + y * l.beat;
      out.push(k, x - k, this.radius(y) * l.ring, l.curl * t, sin(wave), cos(wave), cos(by), sin(by), l.wide * broad * mix(0.7, 1, min(1, t * 5)) * max(0.05, 1 - pow(max(0, t - 0.45) / 0.55, 1.6)), cos(l.th), sin(l.th));
    }
    return Float64Array.from(out);
  }

  /* for when she is seen from far off */
  thin(on) { this.form = this.forms[on ? 1 : 0]; this.mesh.geometry = this.form.shape; }

  write() {
    const { curve, pos, mesh, size, flat, time, form: { strands, rows, passes, line, fixed } } = this, P = mesh.geometry.attributes.position, Q = mesh.geometry.attributes.normal, p = P.array, m = Q.array, L = line.length - 1;
    curve.points.forEach((o, i) => o.fromArray(pos, i * 3));
    // where it goes over from the knot it falls in a round, whatever corner the chain makes there
    line.forEach((o, i) => { curve.getPoint(i / L, o.p); });
    for (let k = 0; k < passes; k++) for (let i = 1; i < L * 0.45; i++) line[i].p.multiplyScalar(2).add(line[i - 1].p).add(line[i + 1].p).multiplyScalar(0.25);
    line.forEach((o, i) => { o.d.subVectors(line[min(L, i + 1)].p, line[max(0, i - 1)].p).normalize(); });
    line.forEach((o, i) => {
      o.side.copy(this.left3).addScaledVector(o.d, -this.left3.dot(o.d)).normalize(); o.up.crossVectors(o.d, o.side);
      const t = i / L, by = this.bow * size * min(1, t * 3); o.p.addScaledVector(o.side, by * sin(t * 7.5 - 1 + 0.2 * sin(time * 0.8))).addScaledVector(o.up, by * 0.7 * sin(t * 8.5 + 0.6));
    });
    let v = 0, e = 0;
    for (const l of strands) {
      const late = 0.25 * sin(time * 1.3 + l.at), SL = sin(late), CL = cos(late);
      for (let i = 0; i <= rows; i++, e += 11) {
        const k = fixed[e], f = fixed[e + 1], g = 1 - f, r = fixed[e + 2] * size, sway = fixed[e + 3] * (fixed[e + 4] * CL + fixed[e + 5] * SL) * size, C = fixed[e + 6], S = fixed[e + 7], width = fixed[e + 8] * size, C0 = fixed[e + 9], S0 = fixed[e + 10], A = line[k], B = line[k + 1];
        const sx = A.side.x * g + B.side.x * f, sy = A.side.y * g + B.side.y * f, sz = A.side.z * g + B.side.z * f, ux = A.up.x * g + B.up.x * f, uy = A.up.y * g + B.up.y * f, uz = A.up.z * g + B.up.z * f;
        const dx = A.d.x * g + B.d.x * f, dy = A.d.y * g + B.d.y * f, dz = A.d.z * g + B.d.z * f, aside = C0 * r + sway, over = S0 * r * flat;
        // n: away from the middle of the tail. w: across the lock, and q the same with its face turned
        let nx = sx * C0 * flat + ux * S0, ny = sy * C0 * flat + uy * S0, nz = sz * C0 * flat + uz * S0, by = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1);
        nx *= by; ny *= by; nz *= by;
        const cx = A.p.x * g + B.p.x * f + sx * aside + ux * over, cy = A.p.y * g + B.p.y * f + sy * aside + uy * over, cz = A.p.z * g + B.p.z * f + sz * aside + uz * over;
        let wx = dy * nz - dz * ny, wy = dz * nx - dx * nz, wz = dx * ny - dy * nx; by = 1 / (sqrt(wx * wx + wy * wy + wz * wz) || 1);
        wx *= by; wy *= by; wz *= by;
        const qx = wx * C + nx * S, qy = wy * C + ny * S, qz = wz * C + nz * S;
        for (let j = 0; j <= ACROSS; j++, v += 3) {
          const s = j / ACROSS * 2 - 1, to = s * width, hump = (1 - s * s) * width * 0.35, half = s * 0.5;
          p[v] = cx + qx * to + nx * hump; p[v + 1] = cy + qy * to + ny * hump; p[v + 2] = cz + qz * to + nz * hump;
          const X = nx * 0.86 + qx * half, Y = ny * 0.86 + qy * half, Z = nz * 0.86 + qz * half, u = 1 / (sqrt(X * X + Y * Y + Z * Z) || 1);
          m[v] = X * u; m[v + 1] = Y * u; m[v + 2] = Z * u;
        }
      }
    }
    P.needsUpdate = Q.needsUpdate = true;
  }
}
