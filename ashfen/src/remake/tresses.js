/* hair down to the waist. Hair in hair.js is a chain for every lock, which is
   right for what lies about a face and too much for this. Here a sheet of
   cloth hangs from the head and is never drawn: it only says where the hair is.
   A hundred locks are laid along it, each a flat blade that runs out to a point,
   the shape hair.js gives them too, so the one goes over into the other. A lock
   can also be plaited: two that wind about each other. */

import * as THREE from "three";
import { LEAN } from "./lean.js";
import { seeded } from "./ornament.js";
import { ACROSS, blades } from "./blades.js";
import { Train, mix } from "./robes.js";

const { PI, cos, max, min, pow, sin, sqrt } = Math;
const ROWS = LEAN ? 11 : 22;      // joints in a lock. On a phone half of them still make a smooth curve, see coarse() in hair.js
const FAR = { rows: 7, every: 2, broad: 1.6 };      // and on the map: every so many-th lock, so much broader
const c = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Vector3();

export class Mane extends Train {
  /* locks: how many. ends: between which parts of the way down they end. wide: of one lock, in metres, from and to.
     deep: how far off the sheet the outermost lie. under: how many broad ones there are below those.
     root: over how much of the way down they begin, one here and one there, and how far beneath the sheet, so that they come out from under what is over them. plait: where across the sheet a plait hangs, if there is one, and how thick it is */
  constructor({ heart, material, locks = 90, under = 0, ends = [0.72, 1], wide = [0.008, 0.017], deep = 0.02, root = [0, 0], plait = null, seed = 3, ...o }) {
    super({ ...o, material });
    this.sheet = this.mesh; this.heart = heart; this.sunk = root[1];
    const rnd = seeded(seed), any = (a, b) => a + rnd() * (b - a);
    this.strands = Array.from({ length: locks }, (_, i) => ({ u: (i + any(0.1, 0.9)) / locks, off: deep * pow(rnd(), 1.3), wide: any(...wide), end: any(...ends), lean: any(-0.05, 0.05), wave: any(0.004, 0.014), beat: any(3, 6), at: any(0, 6), twist: any(-0.5, 0.5), tint: rnd() * 3, plait: 0 }));
    const early = seeded(seed + 1);
    for (const l of this.strands) l.from = root[0] * early();
    // broad ones beneath them all, so that nothing shows through
    for (let i = 0; i < under; i++) this.strands.push({ u: (i + 0.5) / under, off: -0.003, wide: 0.9 / under * this.breadth(), end: ends[0] * 0.95, from: root[0] * 0.6, lean: 0, wave: 0.004, beat: 4, at: i, twist: 0, tint: rnd() * 3, plait: 0 });
    if (plait) for (const s of [0, 1]) this.strands.push({ u: plait[0], off: deep + plait[1] * 0.8, wide: plait[1], end: 0.86, lean: 0, wave: 0, beat: 0, at: s * PI, twist: 0, tint: s * 1.4, plait: plait[1] });
    // they lie over one another in no order, or each would cover the next like a row of tiles
    for (let i = this.strands.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [this.strands[i], this.strands[j]] = [this.strands[j], this.strands[i]]; }
    this.mesh = new THREE.Mesh(blades(this.strands, ROWS), material);
    this.mesh.frustumCulled = false; this.mesh.userData.light = true;
    this.beads = []; this.fixed = this.lie(this.strands, ROWS);
  }

  /* what never changes about each joint of each lock, thirteen numbers: between which points of the sheet it lies and how far on from there, across and down,
     and the same for a place a little further down and one a little further up, how much of the head's size it has, how far aside a plait goes there and how far
     off the sheet it is, how far its face is turned, as a cosine and a sine, and how wide it is */
  lie(strands, joints) {
    const { cols, rows, sunk } = this, out = [];
    for (const l of strands) for (let i = 0; i <= joints; i++) {
      const t = i / joints, y = mix(l.from ?? 0, l.end, t), from = l.from === undefined || !sunk ? 1 : min(1, t * 7), coil = l.plait ? t * 46 * l.end + l.at : 0, by = l.twist * t + (l.plait ? 0.9 * cos(coil) : 0);
      const x = min(cols - 1.001, max(0, min(1, max(0, l.u + l.lean * t + l.wave * sin(l.at + t * l.beat) * t)) * (cols - 1))), a = Math.floor(x);
      const down = (v) => { const y = min(rows - 1.001, max(0, v * (rows - 1))), b = Math.floor(y); return [(b * cols + a) * 3, y - b]; };
      out.push(x - a, ...down(y), ...down(min(1, y + 0.03)), ...down(max(0, y - 0.03)), min(1, t * 2.6),
        l.plait ? sin(coil) * l.plait * 0.55 : 0, l.off * (0.35 + 0.65 * min(1, t * 4)) - sunk * pow(1 - from, 2) + (l.plait ? cos(coil) * l.plait * 0.5 : 0), cos(by), sin(by),
        l.wide * (l.plait ? (t > 0.97 ? 0.3 : 0.62) : mix(0.75, 1, min(1, t * 5)) * mix(0.15, 1, from) * max(0.05, 1 - pow(max(0, t - 0.45) / 0.55, 1.7))));
    }
    return Float64Array.from(out);
  }
  thin(on) {
    if (on === !!this.few) return;
    super.thin(on);
    if (!this.sparser) {
      // the plait and the broad ones underneath all stay
      let n = 0;
      const strands = this.strands.filter((l) => l.plait || l.off < 0 || n++ % FAR.every === 0).map((l) => (l.plait || l.off < 0 ? l : { ...l, wide: l.wide * FAR.broad }));
      this.sparser = [strands, blades(strands, FAR.rows), this.lie(strands, FAR.rows)]; this.dense = [this.strands, this.mesh.geometry, this.fixed];
    }
    [this.strands, this.mesh.geometry, this.fixed] = on ? this.sparser : this.dense;
  }
  lying() { return this.sheet; }
  /* how broad the sheet is half way down, in metres */
  breadth() { const row = this.rest[this.rows >> 1]; return row.reduce((l, p, i) => l + (i ? p.distanceTo(row[i - 1]) : 0), 0); }
  /* threads something on to the plait, so far down */
  thread(mesh, v) { this.beads.push([mesh, v]); this.mesh.add(mesh); return mesh; }

  /* a place on the sheet, and which way is out from it there */
  read(array, u, v, out) {
    const { cols, rows } = this, x = min(cols - 1.001, max(0, u * (cols - 1))), y = min(rows - 1.001, max(0, v * (rows - 1))), a = Math.floor(x), b = Math.floor(y), s = x - a, t = y - b, i = (b * cols + a) * 3, j = i + cols * 3;
    for (let k = 0; k < 3; k++) out.setComponent(k, (array[i + k] * (1 - s) + array[i + 3 + k] * s) * (1 - t) + (array[j + k] * (1 - s) + array[j + 3 + k] * s) * t);
    return out;
  }
  write() {
    const drawn = this.mesh; this.mesh = this.sheet; super.write(); this.mesh = drawn;
    const at = this.attr.array, N = this.sheet.geometry.attributes.normal.array, { position, normal } = drawn.geometry.attributes, p = position.array, m = normal.array, big = this.size();
    // which side of the sheet is the outer one goes by how it was hung. It is the one away from the head
    const k0 = (this.cols + (this.cols >> 1)) * 3; c.setFromMatrixPosition(this.heart.matrixWorld);
    const flip = (at[k0] - c.x) * N[k0] + (at[k0 + 2] - c.z) * N[k0 + 2] < 0 ? -1 : 1;
    const { fixed } = this, row = this.cols * 3;
    for (let e = 0, v = 0; e < fixed.length; e += 13) {
      const s = fixed[e], r = 1 - s, t = fixed[e + 2], i = fixed[e + 1], j = i + row, ka = r * (1 - t), kb = s * (1 - t), kc = r * t, kd = s * t;
      // n: the way its face looks out, off the sheet
      let nx = (N[i] * ka + N[i + 3] * kb + N[j] * kc + N[j + 3] * kd) * flip, ny = (N[i + 1] * ka + N[i + 4] * kb + N[j + 1] * kc + N[j + 4] * kd) * flip, nz = (N[i + 2] * ka + N[i + 5] * kb + N[j + 2] * kc + N[j + 5] * kd) * flip;
      let f = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= f; ny *= f; nz *= f;
      // d: down it
      const a = fixed[e + 3], b = a + row, ta = fixed[e + 4], a0 = r * (1 - ta), a1 = s * (1 - ta), b0 = r * ta, b1 = s * ta, c = fixed[e + 5], d = c + row, tc = fixed[e + 6], c0 = r * (1 - tc), c1 = s * (1 - tc), d0 = r * tc, d1 = s * tc;
      const dx = at[a] * a0 + at[a + 3] * a1 + at[b] * b0 + at[b + 3] * b1 - at[c] * c0 - at[c + 3] * c1 - at[d] * d0 - at[d + 3] * d1;
      const dy = at[a + 1] * a0 + at[a + 4] * a1 + at[b + 1] * b0 + at[b + 4] * b1 - at[c + 1] * c0 - at[c + 4] * c1 - at[d + 1] * d0 - at[d + 4] * d1;
      const dz = at[a + 2] * a0 + at[a + 5] * a1 + at[b + 2] * b0 + at[b + 5] * b1 - at[c + 2] * c0 - at[c + 5] * c1 - at[d + 2] * d0 - at[d + 5] * d1;
      // w: across it, and q the same with its face turned
      let wx = dy * nz - dz * ny, wy = dz * nx - dx * nz, wz = dx * ny - dy * nx; f = 1 / (sqrt(wx * wx + wy * wy + wz * wz) || 1); wx *= f; wy *= f; wz *= f;
      const grow = big + (1 - big) * fixed[e + 7], aside = fixed[e + 8] * grow, off = fixed[e + 9] * grow, C = fixed[e + 10], S = fixed[e + 11], width = fixed[e + 12] * grow;
      const x = at[i] * ka + at[i + 3] * kb + at[j] * kc + at[j + 3] * kd + wx * aside + nx * off, y = at[i + 1] * ka + at[i + 4] * kb + at[j + 1] * kc + at[j + 4] * kd + wy * aside + ny * off, z = at[i + 2] * ka + at[i + 5] * kb + at[j + 2] * kc + at[j + 5] * kd + wz * aside + nz * off;
      const qx = wx * C + nx * S, qy = wy * C + ny * S, qz = wz * C + nz * S;
      for (let g = 0; g <= ACROSS; g++, v += 3) {
        const o = g / ACROSS * 2 - 1, to = o * width, hump = (1 - o * o) * width * 0.35, half = o * 0.5;
        p[v] = x + qx * to + nx * hump; p[v + 1] = y + qy * to + ny * hump; p[v + 2] = z + qz * to + nz * hump;
        const X = nx * 0.86 + qx * half, Y = ny * 0.86 + qy * half, Z = nz * 0.86 + qz * half, u = 1 / (sqrt(X * X + Y * Y + Z * Z) || 1);
        m[v] = X * u; m[v + 1] = Y * u; m[v + 2] = Z * u;
      }
    }
    for (const [mesh, t] of this.beads) {
      const l = this.strands.find((o) => o.plait), y = t * l.end;
      this.read(at, l.u, y, c); this.read(N, l.u, y, n).multiplyScalar(flip).normalize(); this.read(at, l.u, min(1, y + 0.04), q).sub(this.read(at, l.u, max(0, y - 0.04), w)).normalize();
      mesh.position.copy(c).addScaledVector(n, l.off); mesh.quaternion.setFromUnitVectors(DOWN, q); mesh.scale.setScalar(mix(big, 1, min(1, t * 2.6)));
    }
    position.needsUpdate = normal.needsUpdate = true;
  }
}
const DOWN = new THREE.Vector3(0, -1, 0);
