/* hair down to the waist. Hair in hair.js is a chain for every lock, which is
   right for what lies about a face and too much for this. Here a sheet of
   cloth hangs from the head and is never drawn: it only says where the hair is.
   A hundred locks are laid along it, each a flat blade that runs out to a point,
   the shape hair.js gives them too, so the one goes over into the other. A lock
   can also be plaited: two that wind about each other. */

import * as THREE from "three";
import { seeded } from "./ornament.js";
import { ACROSS, blades } from "./blades.js";
import { Train, mix } from "./robes.js";

const { PI, cos, max, min, pow, sin, sqrt } = Math;
const ROWS = 22;      // joints in a lock
const FAR = { rows: 7, every: 2, broad: 1.6 };      // and on the map: every so many-th lock, so much broader
const c = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Vector3();

export class Mane extends Train {
  /* locks: how many. ends: between which parts of the way down they end. wide: of one lock, in metres, from and to.
     deep: how far off the sheet the outermost lie. under: how many broad ones there are below those.
     root: over how much of the way down they begin, one here and one there, and how far beneath the sheet, so that they come out from under what is over them. plait: where across the sheet a plait hangs, if there is one, and how thick it is */
  constructor({ heart, material, locks = 90, under = 0, ends = [0.72, 1], wide = [0.008, 0.017], deep = 0.02, root = [0, 0], plait = null, seed = 3, ...o }) {
    super({ ...o, material });
    this.sheet = this.mesh; this.joints = ROWS; this.heart = heart; this.sunk = root[1];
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
    this.beads = [];
  }
  thin(on) {
    if (on === !!this.few) return;
    super.thin(on);
    if (!this.sparser) {
      // the plait and the broad ones underneath all stay
      let n = 0;
      const strands = this.strands.filter((l) => l.plait || l.off < 0 || n++ % FAR.every === 0).map((l) => (l.plait || l.off < 0 ? l : { ...l, wide: l.wide * FAR.broad }));
      this.sparser = [strands, FAR.rows, blades(strands, FAR.rows)]; this.dense = [this.strands, ROWS, this.mesh.geometry];
    }
    [this.strands, this.joints, this.mesh.geometry] = on ? this.sparser : this.dense;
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
    const at = this.attr.array, N = this.sheet.geometry.attributes.normal.array, { position, normal } = drawn.geometry.attributes, p = position.array, m = normal.array, big = this.size(), rows = this.joints;
    // which side of the sheet is the outer one goes by how it was hung. It is the one away from the head
    const k0 = (this.cols + (this.cols >> 1)) * 3; c.setFromMatrixPosition(this.heart.matrixWorld);
    const flip = (at[k0] - c.x) * N[k0] + (at[k0 + 2] - c.z) * N[k0 + 2] < 0 ? -1 : 1;
    let v = 0;
    for (const l of this.strands) {
      for (let i = 0; i <= rows; i++) {
        const t = i / rows, y = mix(l.from ?? 0, l.end, t), out = l.from === undefined || !this.sunk ? 1 : min(1, t * 7), grow = mix(big, 1, min(1, t * 2.6)), coil = l.plait ? t * 46 * l.end + l.at : 0;
        const u = min(1, max(0, l.u + l.lean * t + l.wave * sin(l.at + t * l.beat) * t));
        this.read(at, u, y, c); this.read(N, u, y, n).multiplyScalar(flip).normalize();
        this.read(at, u, min(1, y + 0.03), d).sub(this.read(at, u, max(0, y - 0.03), q));      // down it
        w.crossVectors(d, n).normalize();                                                       // and across it, the way that its face looks out
        if (l.plait) c.addScaledVector(w, sin(coil) * l.plait * 0.55 * grow);
        c.addScaledVector(n, (l.off * (0.35 + 0.65 * min(1, t * 4)) - this.sunk * pow(1 - out, 2) + (l.plait ? cos(coil) * l.plait * 0.5 : 0)) * grow);
        const by = l.twist * t + (l.plait ? 0.9 * cos(coil) : 0), C = cos(by), S = sin(by);
        q.copy(w).multiplyScalar(C).addScaledVector(n, S);
        const width = l.wide * grow * (l.plait ? (t > 0.97 ? 0.3 : 0.62) : mix(0.75, 1, min(1, t * 5)) * mix(0.15, 1, out) * max(0.05, 1 - pow(max(0, t - 0.45) / 0.55, 1.7)));
        for (let j = 0; j <= ACROSS; j++, v += 3) {
          const s = j / ACROSS * 2 - 1, hump = (1 - s * s) * width * 0.35;
          for (let k = 0; k < 3; k++) { const N_ = n.getComponent(k); p[v + k] = c.getComponent(k) + q.getComponent(k) * s * width + N_ * hump; m[v + k] = N_ * 0.86 + q.getComponent(k) * s * 0.5; }
          const f = 1 / (sqrt(m[v] ** 2 + m[v + 1] ** 2 + m[v + 2] ** 2) || 1); m[v] *= f; m[v + 1] *= f; m[v + 2] *= f;
        }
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
