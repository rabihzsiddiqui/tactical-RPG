/* capes and coat skirts: a sheet of points joined by stiff threads, pinned
   along its top row to bones and left to hang. Verlet integration, so a
   point's speed is only the difference between where it is and where it
   was, and the threads are satisfied by moving their two ends until they
   fit. Limbs push it out as capsules.

   Runs on a fixed step whatever the frame rate, or a slow machine would
   get softer cloth than a fast one, as long as it is not too slow: see paced(). That is a few hundred thousand threads a
   second for every sheet, so what runs for each thread or point is written out
   in plain numbers, without a vector or an array made for it. */

import * as THREE from "three";
import { settled } from "./tape.js";
import { bearing } from "./bearing.js";

const STEP = 1 / 90, ITER = 5, FEW = 3, DRAG = 0.962, GRAVITY = -9.8;
const TOP = 3.2;          // the fastest a thread may travel, metres a second: heavy cloth, not silk
const LONG = 1.5;         // how many of those steps are taken in one for someone who stands about far off
const BETWEEN = 0.02;     // and how much further off a leg a skirt of few threads is held, or the leg would come through between them
const MOST = 3;           // and the most there ever are in one

/* how many short steps go in one, when dt has gone by since the last picture. A picture that comes late used to need more steps to catch up, which
   made the next one later still, and so a phone that was only a little too slow went down to half its speed. So when it is late the steps are made
   longer instead, and there are never more than two or three. at: how long they are at the least. once: on a phone, where there is a single step for
   each picture, as long as that. It is a short one while time runs slowly */
export const paced = (dt, at, once, step = STEP) => (once ? Math.round(min(MOST, max(0.25, dt / step)) * 4) / 4 : max(at, Math.ceil(min(dt, 0.05) / step * 2 - 1e-6) / 4));

const every = (n, least) => { const by = max(1, Math.floor((n - 1) / max(least - 1, (n - 1) / 3))), out = []; for (let i = 0; i < n - 1; i += by) out.push(i); if (n - 1 - out.at(-1) < by / 2 && out.length > 2) out.pop(); return [...out, n - 1]; };
/* and for each of all of them, between which two of those it lies and how far along */
const between = (of) => Array.from({ length: of.at(-1) + 1 }, (_, i) => { let k = 0; while (k + 2 < of.length && of[k + 1] <= i) k++; return [k, (i - of[k]) / (of[k + 1] - of[k])]; });

const turn = new THREE.Quaternion();
const a = new THREE.Vector3(), d = new THREE.Vector3();
const { sqrt, sin, min, max, abs, pow } = Math;

export class Cloth {
  /* rest: rows of Vector3, in the figure's own space in its bind pose; row
     0 is pinned. bones: per column, the bone that holds its pin, or several
     that share it: [[bone, how much], ...]
     capsules: [boneA, boneB, radius] or [boneA, boneB, radius, extend, more, ahead]. On a
     body of his own each has a lean and a full as well, by which that goes from the one
     to the other, for a thigh is thicker half way down than at the hip or at the knee.
     more: how much further it reaches than his body, for what he wears on that. ahead: how
     far before his bones it runs, for a thigh that is mostly in front of them
     back: [[bone, gap], ...] for a cape, from the hips up to the neck: how far
     off each the wearer's back is, armour and all. The sheet lies on that and
     never passes it. It bends as he does: a flat wall behind his hips, when
     he bowed, held the cape out from his shoulders like the lid of a box
     A third number is how far its edges come round his sides there, 0.3 for a cape
     quick: for the cape of someone who springs backward fast. It goes with him
     more as a whole, or it would be pressed against him and crumple up to his
     waist, and the wind of the dash before that leaves it sooner
     low: for a tabard. A knee that comes up fast would toss it over his belt,
     and it would hang there in a bunch, so it stays below that and falls fast
     spread: how much wider each row is let down than the one above when it is
     hung on him. A long skirt has to start out wide, or it falls between his legs
     sewn: { at(c), off } for a cape that lies on a harness, which is cut to his own body and not drawn over with it: where on that each
     thread is sewn on, and how far behind each bone of back it reaches. See refit()
     under: for a skirt that hangs out from under a harness: under(p) is, for a place p on it, one on the inside of the plate that lies over that, { at, n } with n the
     way out, or nothing where it is free. When he drops into a lunge the skirt stays behind in the air, and would come up and out through his plates
     about: [[bone, bone], ...] from the hips down, for a skirt long enough to
     get caught between his legs: it is kept outside both of them, whichever
     way they go, by pushing it off the line half way between each pair
     over: { from, to, deep, off, material }, for something that is tied round him over it, as a hide is. It lies on the sheet from so far across
     that to so far, and so far down, both as parts of all of it, and goes wherever that goes, so neither can come through the other */
  constructor({ rest, bones, capsules, material, back = null, sewn = null, quick = false, low = false, wind = 1, scale = 1, spread = 0.03, about = null, under = null, over = null }) {
    this.capsules = capsules.map(([A, B, r, ext = 0, more = 0, ahead = 0]) => ({ A, B, r: r * scale, lean: 0, full: 0, ext, more, a: new THREE.Vector3(), b: new THREE.Vector3(), ahead: ahead && new THREE.Vector3(0, 0, ahead).applyQuaternion(bearing(A, turn).invert()) }));
    this.scale = scale; this.sewn = sewn; this.under = under; this.over = over; this.lid = []; this.floor = 0;   // the height of the ground it may not sink into
    this.spread = spread;
    this.about = about?.map(([A, B]) => ({ A, B, at: new THREE.Vector3() }));
    this.calm = false;   // and while he only stands there: longer steps
    this.once = false;   // on a phone: one step a picture, see paced()
    this.pace = 1;
    this.flare = 0;      // how much further off him a cape hangs for each metre below his hips, to clear a skirt that stands out from them
    this.wind = wind; this.quick = quick; this.low = low; this.carried = quick ? 0.98 : back ? 0.62 : 0.9; this.time = 0; this.left = 0;
    this.rush = 0;   // the wind of his own dash, 0 to 1. It dies down over half a second, so a cape still flies while he holds the blow
    /* which way it blows. The figure sets this to come from in front of it,
       so a cape streams out behind whoever is wearing it. */
    this.blow = new THREE.Vector3(1, 0, 0);
    /* out of doors there is the wind as well, see wind.js. air: which way that goes and how hard, 0 to 1. calmer: how much is left of the
       breeze from in front of him, which stood for it before */
    this.air = new THREE.Vector3(); this.calmer = 1;
    if (back) {
      this.back = back.map(([bone, gap, wrap = 0.3]) => ({ bone, gap: gap * scale, wrap, fwd: new THREE.Vector3(0, 0, -1).applyQuaternion(bearing(bone, turn).invert()), n: new THREE.Vector3(), at: new THREE.Vector3() }));
      this.level = new THREE.Vector3(); this.go = new THREE.Vector3();   // straight back from him, and how he is moving, a step
    }
    Object.assign(this, this.weave(rest, rest[0].map((v, c) => ({ holds: (Array.isArray(bones[c]) ? bones[c] : [[bones[c], 1]]).map(([bone, k]) => ({ bone, k, local: bone.worldToLocal(v.clone()) })), world: new THREE.Vector3() }))));
    this.few = null;     // which of its threads are left while he is seen from far off, see thin()
    this.mesh = new THREE.Mesh(this.shape, material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    if (over) { this.coat = new THREE.Mesh(this.layer.shape, over.material); this.coat.frustumCulled = false; this.coat.receiveShadow = true; this.mesh.add(this.coat); }
  }

  /* everything about it that goes by how many threads it has. rest: where its points are in the bind pose, and pins: what holds the first row of them.
     down, across: where each row and each column lies in the pattern on it, if they are not evenly spaced. folds: how little a thread across it holds out
     against being pushed together, 0 to 1 */
  weave(rest, pins, down = rest.map((_, r) => r / (rest.length - 1)), across = rest[0].map((_, c) => c / (rest[0].length - 1)), folds = 0) {
    const rows = rest.length, cols = rest[0].length, n = rows * cols, { scale } = this, pos = new Float32Array(n * 3);
    rest.flat().forEach((v, i) => v.toArray(pos, i * 3));
    /* the threads: which two points each joins, how long it is and how stiff */
    const from = [], to = [], long = [], stiff = [], push = [];
    const link = (r1, c1, r2, c2, k) => { from.push(r1 * cols + c1); to.push(r2 * cols + c2); long.push(rest[r1][c1].distanceTo(rest[r2][c2]) * scale); stiff.push(k); push.push(c1 === c2 ? k : k * (1 - folds)); };
    // how long the thread above each point is, and how far that leaves the point from its pin
    const hang = new Float32Array(n), far = new Float32Array(n);
    for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      hang[i] = rest[r][c].distanceTo(rest[r - 1][c]) * scale; far[i] = far[i - cols] + hang[i];
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (r + 1 < rows) link(r, c, r + 1, c, 1);
      if (c + 1 < cols) link(r, c, r, c + 1, 0.8);
      if (r + 1 < rows && c + 1 < cols) { link(r, c, r + 1, c + 1, 0.35); link(r, c + 1, r + 1, c, 0.35); }
      if (r + 2 < rows) link(r, c, r + 2, c, 0.25);
      if (c + 2 < cols) link(r, c, r, c + 2, 0.25);
    }
    const shape = new THREE.BufferGeometry(), attr = new THREE.BufferAttribute(new Float32Array(n * 3), 3), uv = [], idx = [];
    shape.setAttribute("position", attr);
    shape.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) uv.push(across[c], 1 - down[r]);
    for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < cols; c++) {
      const i = r * cols + c;
      idx.push(i, i + cols, i + 1, i + 1, i + cols, i + cols + 1);
    }
    shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    shape.setIndex(idx);
    return { ...(this.over ? { layer: this.cover(down, across) } : {}), rows, cols, rest, pins, pos, old: pos.slice(), hang, far, attr, shape, links: { from: Uint16Array.from(from), to: Uint16Array.from(to), long: Float64Array.from(long), stiff: Float64Array.from(stiff), push: Float64Array.from(push) } };
  }

  /* what lies over it: each point of that is somewhere between four of the sheet's. at: the first of them, by: how far on from there it is, down and across */
  cover(down, across) {
    const { from, to, deep } = this.over, cols = across.length, at = [], by = [], uv = [], idx = [], shape = new THREE.BufferGeometry();
    const steps = (all, a, b) => [a, ...all.filter((x) => x > a + 0.01 && x < b - 0.01), b].map((x) => { let i = 0; while (i + 2 < all.length && all[i + 1] <= x) i++; return [i, (x - all[i]) / (all[i + 1] - all[i]), (x - a) / (b - a)]; });
    const R = steps(down, 0, deep), C = steps(across, from, to), n = C.length;
    R.forEach(([r, s, v], i) => C.forEach(([c, t, u], j) => {
      at.push(r * cols + c); by.push(s, t); uv.push(u, 1 - v);
      if (i && j) { const k = i * n + j; idx.push(k - n - 1, k - 1, k - n, k - n, k - 1, k); }
    }));
    for (const k of ["position", "normal"]) shape.setAttribute(k, new THREE.BufferAttribute(new Float32Array(at.length * 3), 3));
    shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); shape.setIndex(idx);
    return { shape, at: Uint16Array.from(at), by: Float32Array.from(by) };
  }
  lay() {
    const { layer: { shape: { attributes: { position, normal } }, at, by }, over: { off }, cols } = this, from = this.attr.array, face = this.shape.attributes.normal.array, P = position.array, N = normal.array;
    for (let i = 0; i < at.length; i++) {
      const s = by[i * 2], t = by[i * 2 + 1], a = at[i] * 3, b = a + 3, d = a + cols * 3, e = d + 3, ka = (1 - s) * (1 - t), kb = (1 - s) * t, kd = s * (1 - t), ke = s * t;
      for (let q = 0; q < 3; q++) { const n = N[i * 3 + q] = face[a + q] * ka + face[b + q] * kb + face[d + q] * kd + face[e + q] * ke; P[i * 3 + q] = from[a + q] * ka + from[b + q] * kb + from[d + q] * kd + from[e + q] * ke + n * off; }
    }
    position.needsUpdate = normal.needsUpdate = true;
  }

  /* On the map he is a hand high, and a tenth of the threads will do. Those
     are a sheet of their own, cut from the same cloth: every so many-th
     column and row of it, on the same pins. When one takes over from the
     other it starts out where that hangs, moving as that moved.
     Threads so far apart can lie in no folds, so they give way instead.
     pick() is what a sheet has for each of its threads. A kind of sheet that
     keeps more for them than this one does adds that to it */
  thin(on) {
    if (on === !!this.few) return;
    if (on) {
      if (!this.sparse) { const { long, wide } = this.fewest, rs = every(this.rows, long), cs = every(this.cols, wide); this.sparse = { ...this.pick(rs, cs), few: { rs, cs } }; }
      const { rs, cs } = this.sparse.few;
      this.whole = Object.fromEntries(Object.keys(this.sparse).map((k) => [k, this[k]]));
      for (const q of ["pos", "old"]) rs.forEach((r, i) => cs.forEach((c, j) => { for (let k = 0; k < 3; k++) this.sparse[q][(i * cs.length + j) * 3 + k] = this[q][(r * this.cols + c) * 3 + k]; }));
      Object.assign(this, this.sparse);
    } else {
      const { rs, cs } = this.few, { pos, old, cols } = this, to = this.whole, R = between(rs), C = between(cs);
      R.forEach(([r, s], i) => C.forEach(([c, t], j) => {
        const at = (i * C.length + j) * 3, a = (r * cols + c) * 3, b = a + 3, d = a + cols * 3, e = d + 3;
        for (let k = 0; k < 3; k++) for (const [q, o] of [[pos, to.pos], [old, to.old]]) o[at + k] = (q[a + k] * (1 - t) + q[b + k] * t) * (1 - s) + (q[d + k] * (1 - t) + q[e + k] * t) * s;
      }));
      Object.assign(this, to);
    }
    this.lying().geometry = this.shape; this.was = null; if (this.coat) this.coat.geometry = this.layer.shape;
    if (this.fitted) this.tailor(...this.fitted);      // only the one he has on is cut over while he grows
  }
  pick(rs, cs) { return this.weave(rs.map((r) => cs.map((c) => this.rest[r][c])), cs.map((c) => this.pins[c]), rs.map((r) => r / rs.at(-1)), cs.map((c) => c / cs.at(-1)), this.fewest.folds); }
  fewest = { long: 6, wide: 6, folds: 0.85 };      // how many are left along it and across, at the least. Of a sheet as wide as a skirt it is every third
  lying() { return this.mesh; }      // what is drawn of the sheet itself, if it is

  /* cuts it over again for a body that has been drawn over, see anatomy.js:
     the sheet as its wearer was, but where he is slimmer or longer now, so is
     that. What it gives back is for when his joints have been moved as well,
     for the pins go with those */
  refit(A) {
    const { sewn } = this, at = this.rest.map((row) => row.map((p, c) => A.sheet(p, this.pins[c].holds, this.back && this.rest[0][c])));
    if (sewn) {      // the rows below it hang flat, however far round him it goes itself, or there would be more cloth in them than there is room for
      const by = this.pins.map((_, c) => sewn.at(c).sub(at[0][c])), back = by.reduce((sum, d) => sum + d.z, 0) / by.length;
      at.forEach((row, r) => row.forEach((p, c) => p.add(by[c]).setZ(r ? p.z - by[c].z + back : p.z)));
    }
    for (const k of this.capsules) { Object.assign(k, A.clear(k.A, k.B, k.r)); k.r += k.more; k.made = undefined; }
    this.back?.forEach((k, i) => { k.gap = sewn ? sewn.off[i] * A.was[2] : A.behind(k.bone, k.gap); k.made = undefined; });
    return () => {
      this.pins.forEach((q, c) => { for (const h of q.holds) h.local = h.bone.worldToLocal(at[0][c].clone()); });
      this.rest = at.map((row) => row.map((p, c) => A.cut(p, this.pins[c].holds, !!this.back)));
      this.tailor(1, 1, 1);
      if (this.under) {      // it goes no higher there than it hangs, and what is below that no higher than the plates end
        const { bone } = this.pins[0].holds[0], back = bearing(bone, new THREE.Quaternion()).invert(), foot = at[0].map((p) => p.y), up = new THREE.Vector3(0, 1, 0).applyQuaternion(back);
        this.lid = at.slice(1).flatMap((row, r) => row.map((p, c) => {
          const q = this.under(p); if (q) foot[c] = p.y;
          return { i: ((r + 1) * this.cols + c) * 3, bone, at: q ? bone.worldToLocal(q.at) : null, n: q?.n.applyQuaternion(back), high: bone.worldToLocal(p.clone().setY(foot[c] + (q ? 0.015 : -0.02))), up, out: new THREE.Vector3(), over: new THREE.Vector3(), far: 0, top: 0 };
        }));
      }
      return at;
    };
  }

  /* cuts the sheet for a wearer of other proportions: how wide and how tall
     he is against the way he was made, and how thick. Can be called every
     frame while he changes. The pins are on his bones, and move by themselves */
  tailor(wide, tall, thick) {
    this.fitted = [wide, tall, thick];
    const { cols, scale } = this, flat = this.rest.flat(), span = (i, j) => Math.hypot((flat[i].x - flat[j].x) * wide, (flat[i].y - flat[j].y) * tall, (flat[i].z - flat[j].z) * wide) * scale;
    const { from, to, long } = this.links;
    for (let l = 0; l < long.length; l++) long[l] = span(from[l], to[l]);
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
        const flare = r * this.spread;
        this.pos.set([w.x + (w.x - this.centre.x) * flare, y, w.z + (w.z - this.centre.z) * flare], i);
        y -= 0.05;
      }
    }
    this.old.set(this.pos);
    settled(this, () => { for (let i = 0; i < steps; i++) this.substep(); });
    this.write();
  }

  /* the same in the middle of a battle, for someone who comes back into the picture or is all at once somewhere else, where
     a tenth of a second would be missed. A few of the threads find out how it hangs, and the rest only lie down between them */
  drop() {
    const all = !this.few;
    this.thin(true); this.settle(90);
    if (!all) return;
    this.thin(false); this.readBones();
    for (let i = 0; i < 12; i++) { if (i % 3 === 0) this.old.set(this.pos); this.substep(); }      // and stopped again and again, or it would swing from being laid out
    this.old.set(this.pos);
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
    if (!this.few && this.lid.length) bearing(this.lid[0].bone, turn);
    if (!this.few) for (const k of this.lid) {
      if (k.at) k.far = k.out.copy(k.n).applyQuaternion(turn).dot(a.copy(k.at).applyMatrix4(k.bone.matrixWorld));      // where it is free, that way stays no way at all
      k.top = k.over.copy(k.up).applyQuaternion(turn).dot(a.copy(k.high).applyMatrix4(k.bone.matrixWorld));
    }
    for (const k of this.about ?? []) k.at.setFromMatrixPosition(k.A.matrixWorld).add(a.setFromMatrixPosition(k.B.matrixWorld)).multiplyScalar(0.5);
    for (const k of this.capsules) {
      k.a.setFromMatrixPosition(k.A.matrixWorld);
      k.b.setFromMatrixPosition(k.B.matrixWorld);
      if (k.ext) k.b.addScaledVector(d.subVectors(k.b, k.a), k.ext);
      if (k.ahead) { d.copy(k.ahead).applyQuaternion(bearing(k.A, turn)).multiplyScalar(k.r / (k.made ?? k.r)); k.a.add(d); k.b.add(d); }
    }
  }

  substep() {
    const { pos, old, cols, links: { from, to, long, stiff, push }, pins, back, low, floor, about, pace } = this, n = pos.length, first = cols * 3, h = STEP * pace, hh = (STEP * min(pace, LONG)) ** 2, drag = pow(DRAG, pace), top = TOP * h;
    this.time += h;
    const t = this.time, g = GRAVITY * (low ? 2.5 : back ? 1.7 : 1) * hh;   // a cape is lined, and falls like it
    const gust = (0.55 + 0.45 * sin(t * 0.9) * sin(t * 0.37 + 1)) * this.wind * 1.5 * hh * this.calmer, ax = this.air.x * this.wind * 1.5 * hh, az = this.air.z * this.wind * 1.5 * hh;
    const rush = this.rush * 26 * hh, bx = this.blow.x, bz = this.blow.z;
    const lx = back ? this.level.x : 0, lz = back ? this.level.z : 0, gx = back ? this.go.x : 0, gz = back ? this.go.z : 0;
    for (let i = first; i < n; i += 3) {
      const wob = sin(t * 2.3 + pos[i] * 5 + pos[i + 1] * 3);
      let vx = pos[i] - old[i], vy = pos[i + 1] - old[i + 1], vz = pos[i + 2] - old[i + 2];
      const slow = drag * min(1, top / (sqrt(vx * vx + vy * vy + vz * vz) || 1));
      vx *= slow; vy *= slow; vz *= slow;
      if (back) {   // when he pulls up short his cape does not run on into his back: the air between holds it off
        const into = (gx - vx) * lx + (gz - vz) * lz;
        if (into > 0) { vx += lx * into * 0.3; vz += lz * into * 0.3; }
      }
      old[i] = pos[i]; old[i + 1] = pos[i + 1]; old[i + 2] = pos[i + 2];
      const f = gust * (1.6 + wob * 1.3) + rush * (1 + wob * 0.25), w = 1.5 + wob * 0.8, s = gust * wob * 0.9 + rush * wob * 0.2;
      pos[i] += vx + f * bx + s * bz + w * ax;
      pos[i + 1] += vy + g;
      pos[i + 2] += vz + f * bz - s * bx + w * az;
    }
    for (let it = this.few ? ITER - FEW : 0; it < ITER; it++) {      // from far off fewer rounds of pulling them to length will do
      for (let c = 0; c < cols; c++) { const w = pins[c].world, i = c * 3; pos[i] = w.x; pos[i + 1] = w.y; pos[i + 2] = w.z; }
      for (let l = 0; l < from.length; l++) {
        const i = from[l] * 3, j = to[l] * 3, dx = pos[j] - pos[i], dy = pos[j + 1] - pos[i + 1], dz = pos[j + 2] - pos[i + 2];
        const dist = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = ((dist - long[l]) / dist) * 0.5 * (dist < long[l] ? push[l] : stiff[l]);
        pos[i] += dx * f; pos[i + 1] += dy * f; pos[i + 2] += dz * f;
        pos[j] -= dx * f; pos[j + 1] -= dy * f; pos[j + 2] -= dz * f;
      }
      this.join();
      const solid = !this.once || (ITER - it) % 2;      // on a phone what is in its way only stops it in every other round, and in the last
      if (low) for (let i = first; i < n; i += 3) {
        const over = pos[i + 1] - pins[(i / 3) % cols].world.y;
        if (over > 0) this.shove(i, 0, -over, 0);
      }
      if (solid) for (const { a: A, b: B, r: real, lean, full, ahead } of this.capsules) {
        const wide = this.few && !back ? real + BETWEEN : real, more = real * lean, most = real * full, ax = A.x, ay = A.y, az = A.z, dx = B.x - ax, dy = B.y - ay, dz = B.z - az, ll = dx * dx + dy * dy + dz * dz || 1e-6, along = sqrt(ll) / 0.12;
        for (let i = first; i < n; i += 3) {
          const px = pos[i] - ax, py = pos[i + 1] - ay, pz = pos[i + 2] - az, u = min(1, max(0, (px * dx + py * dy + pz * dz) / ll)), r = wide + (more + most * u) * u;
          const x = px - dx * u, y = py - dy * u, z = pz - dz * u, m = x * x + y * y + z * z;
          if (about) { const slim = r * (0.7 + 0.3 * min(1, max(0, max((about[0].at.y - pos[i + 1]) / 0.12, ahead ? u * along : 0) - 0.5))); if (abs(y) < slim) this.clear(i, pos[i] - x, pos[i + 2] - z, slim * slim - y * y); continue; }      // slimmer at the hips, where it goes in under a coat or a belt. One that runs ahead of the bones is only so at the top of the thigh, or that would come through when it is raised
          if (m >= r * r) continue;
          const by = r / (sqrt(m) || 1e-6) - 1;
          this.shove(i, x * by, y * by, z * by);
        }
      }
      if (solid && !this.few) for (const { i, out: { x: ox, y: oy, z: oz }, far, over: { x: ux, y: uy, z: uz }, top } of this.lid) {
        const out = pos[i] * ox + pos[i + 1] * oy + pos[i + 2] * oz - far; if (out > 0) this.shove(i, -ox * out, -oy * out, -oz * out);
        const up = pos[i] * ux + pos[i + 1] * uy + pos[i + 2] * uz - top; if (up > 0) this.shove(i, -ux * up, -uy * up, -uz * up);
      }
      if (back) {
        this.taut();
        if (solid) this.lean();
      }
      for (let i = first + 1; i < n; i += 3) if (pos[i] < floor + 0.03) pos[i] = floor + 0.03;
    }
  }

  join() {}      // for a sheet that is sewn to itself: brings the two sides of its seam together

  /* moves a point out of something, and stops it dead against it. Being
     pushed must not count as speed, or he would kick his own cape into the
     air, and it must not go on pressing in, or it would crawl up his back */
  shove(i, x, y, z) {
    const { pos, old } = this, ll = x * x + y * y + z * z || 1e-12;
    pos[i] += x; pos[i + 1] += y; pos[i + 2] += z;
    const v = ((pos[i] - old[i]) * x + (pos[i + 1] - old[i + 1]) * y + (pos[i + 2] - old[i + 2]) * z) / ll;
    old[i] += x * v; old[i + 1] += y * v; old[i + 2] += z * v;
  }

  /* brings a point out past a leg that is at (x, z) at its height, straight away from the middle between the two */
  clear(i, x, z, rr) {
    const { pos, about } = this, y = pos[i + 1];
    let k = 0; while (k + 2 < about.length && about[k + 1].at.y > y) k++;
    const A = about[k].at, B = about[k + 1].at, t = min(1, max(0, (A.y - y) / (A.y - B.y || 1))), hx = A.x + (B.x - A.x) * t, hz = A.z + (B.z - A.z) * t;
    let ex = pos[i] - hx, ez = pos[i + 2] - hz; const l = sqrt(ex * ex + ez * ez) || 1e-6;
    ex /= l; ez /= l; x -= hx; z -= hz;
    const on = ex * x + ez * z, left = rr - x * x - z * z + on * on;
    if (left <= 0) return;
    const by = on + sqrt(left) - l;
    const k2 = min(1, left / (rr * 0.3));      // less and less toward the side of the leg, or the last of it would be torn from the next
    if (by > 0) this.shove(i, ex * by * k2, 0, ez * by * k2);
  }

  /* threads do not stretch. Pulling two points together a little at a time
     lets the top ones grow under the weight of all the rest, so each point is
     also brought to within reach of the one above, and of its pin */
  taut() {
    const { cols, hang, far } = this;
    for (let k = cols; k < hang.length; k++) { this.reach(k * 3, (k % cols) * 3, far[k] * 1.01); this.reach(k * 3, (k - cols) * 3, hang[k] * 1.04); }
  }
  reach(i, o, most) {
    const { pos } = this, dx = pos[i] - pos[o], dy = pos[i + 1] - pos[o + 1], dz = pos[i + 2] - pos[o + 2], ll = dx * dx + dy * dy + dz * dz;
    if (ll <= most * most) return;
    const f = most / sqrt(ll);
    pos[i] = pos[o] + dx * f; pos[i + 1] = pos[o + 1] + dy * f; pos[i + 2] = pos[o + 2] + dz * f;
  }

  /* lays the sheet on his back: each point is measured off the nearest place
     on his spine, straight out from it */
  lean() {
    const { pos, cols, back, level, pins, far, flare } = this;
    for (let i = cols * 3; i < pos.length; i += 3) {
      const px = pos[i], py = pos[i + 1], pz = pos[i + 2];
      let near = Infinity, k = 0, t = 0;
      for (let q = 0; q + 1 < back.length; q++) {
        const A = back[q].at, B = back[q + 1].at, dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, x = px - A.x, y = py - A.y, z = pz - A.z;
        const u = min(1, max(0, (x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz))), ex = x - dx * u, ey = y - dy * u, ez = z - dz * u, m = ex * ex + ey * ey + ez * ez;
        if (m < near) { near = m; k = q; t = u; }
      }
      const A = back[k], B = back[k + 1], end = k === 0 && t === 0;
      let nx = A.n.x + (B.n.x - A.n.x) * t, ny = A.n.y + (B.n.y - A.n.y) * t, nz = A.n.z + (B.n.z - A.n.z) * t;
      if (end) { const by = min(1, max(0, (A.at.y - py) / 0.15)); nx += (level.x - nx) * by; ny += (level.y - ny) * by; nz += (level.z - nz) * by; }
      const l = sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= l; ny /= l; nz /= l;
      const c = (i / 3) % cols, u = abs(c / (cols - 1) * 2 - 1);
      const want = A.gap + (B.gap - A.gap) * t - max(0, u - 0.55) * (A.wrap + (B.wrap - A.wrap) * t)     // the edges may wrap a little round the sides
        + (end ? flare * max(0, A.at.y - py) : 0);
      const s = (A.at.x + (B.at.x - A.at.x) * t - px) * nx + (A.at.y + (B.at.y - A.at.y) * t - py) * ny + (A.at.z + (B.at.z - A.at.z) * t - pz) * nz + want;
      if (s > 0) this.shove(i, nx * s, ny * s, nz * s);
      // and however he drops or spins, it streams out behind him and not up over his head
      const over = pos[i + 1] - (pins[c].world.y - 0.12 * far[i / 3]);
      if (over > 0) this.shove(i, 0, -over, 0);
    }
  }

  step(dt) {
    const pace = paced(dt, this.calm ? LONG : 1, this.once), ratio = pace / this.pace, { pos, old } = this;
    if (ratio !== 1) { for (let i = 0; i < old.length; i++) old[i] = pos[i] + (old[i] - pos[i]) * ratio; this.pace = pace; }      // how fast each point goes is counted in steps
    const h = STEP * pace;
    this.readBones();
    // a cut or a teleport is not wind: carry the whole sheet with the pins
    const jump = Math.hypot(this.pos[0] - this.pins[0].world.x, this.pos[1] - this.pins[0].world.y, this.pos[2] - this.pins[0].world.z);
    if (jump > 0.8) { this.rush = 0; this.drop(); this.was = null; return; }
    /* half of any dash is taken by the sheet as a whole and only the rest
       is felt as wind, or a sprint would throw a cape over its owner's head */
    if (this.was) {
      a.subVectors(this.centre, this.was);
      if (this.back) {
        this.go.copy(a).multiplyScalar(0.38 * h / Math.max(h, dt));
        const speed = -(a.x * this.blow.x + a.z * this.blow.z) / Math.max(h, dt);
        this.rush = Math.max(this.rush * Math.exp(-dt * (this.quick && speed < -1 ? 12 : 2.6)), Math.min(1, Math.max(0, speed - 2) / 5));
      }
      a.multiplyScalar(a.x * this.blow.x + a.z * this.blow.z < 0 ? 0.62 : this.carried);   // a skirt or a tabard would stick out in front of him when he springs backward
      if (this.back && a.y < 0) a.y *= 1.5;   // it drops with him, or it would land after he does and in a heap
      for (let i = this.cols * 3; i < this.pos.length; i += 3) for (const q of [this.pos, this.old]) { q[i] += a.x; q[i + 1] += a.y; q[i + 2] += a.z; }
    } else this.was = new THREE.Vector3();
    this.was.copy(this.centre);
    this.left = Math.min(this.left + dt, 0.05);
    if (this.once) { this.substep(); this.left = 0; } else while (this.left >= h) { this.substep(); this.left -= h; }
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
    this.shade();
    if (this.coat) this.lay();
  }

  /* the normals: each point's is the sum of those of the triangles round it, the large ones counting for more */
  shade() {
    const { rows, cols } = this, at = this.attr.array, N = this.mesh.geometry.attributes.normal, out = N.array.fill(0);
    const face = (i, j, k) => {
      const ax = at[k] - at[j], ay = at[k + 1] - at[j + 1], az = at[k + 2] - at[j + 2], bx = at[i] - at[j], by = at[i + 1] - at[j + 1], bz = at[i + 2] - at[j + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
      out[i] += x; out[i + 1] += y; out[i + 2] += z;
      out[j] += x; out[j + 1] += y; out[j + 2] += z;
      out[k] += x; out[k + 1] += y; out[k + 2] += z;
    };
    for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < cols; c++) {
      const i = (r * cols + c) * 3, below = i + cols * 3;
      face(i, below, i + 3); face(i + 3, below, below + 3);
    }
    for (let i = 0; i < out.length; i += 3) { const l = sqrt(out[i] * out[i] + out[i + 1] * out[i + 1] + out[i + 2] * out[i + 2]) || 1; out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; }
    // so few threads lie flat, and the light would show it. So each of them faces a little to one side or the other, as if there were folds between them
    if (this.few && this.back) for (let r = 1; r < rows; r++) for (let c = 1; c + 1 < cols; c++) {
      const i = (r * cols + c) * 3, x = at[i + 3] - at[i - 3], y = at[i + 4] - at[i - 2], z = at[i + 5] - at[i - 1], by = 0.7 * sin(c * 2.6 + 0.8 + r * 0.15) * r / (rows - 1) / (sqrt(x * x + y * y + z * z) || 1);
      out[i] += x * by; out[i + 1] += y * by; out[i + 2] += z * by;
    }
    N.needsUpdate = true;
  }
}
