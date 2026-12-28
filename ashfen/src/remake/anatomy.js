/* gives a figure a body of its own. Everyone is dressed on the one skeleton of
   the kit, whose waist sits low and whose limbs are plain tubes, and for a
   long time all they had of their own was how far that was stretched. Here,
   once a figure has all of its clothes on and before it moves, the whole of it
   is drawn over again: skin, cloth, plates, joints and what hangs from them, all
   by the one rule, so that whatever lay outside of something else still does.

   The rule is a row of bodies.js. It has where his joints come to be, and
   for his trunk, his neck, his thighs, calves, upper arms and forearms how much
   further out each side of them goes at each height: a chest that is deep and a
   waist that is not, a calf that is full behind and flat in front.

   All of it is in the figure's own space in the bind pose, arms straight out,
   and plain numbers wherever it runs for every point there is. */

import * as THREE from "three";
import { kept } from "./tape.js";

const { abs, min, max, hypot } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const N = 64;

/* rows of [where, a, b, c...] as one even table for each of a, b, c, eased between the rows */
function curves(rows) {
  const from = rows[0][0], to = rows.at(-1)[0], span = (to - from) || 1;
  const tables = rows[0].slice(1).map((_, k) => Float32Array.from({ length: N + 1 }, (_, i) => {
    const x = from + span * i / N; let r = 0;
    while (r + 2 < rows.length && rows[r + 1][0] < x) r++;
    if (rows.length === 1) return rows[0][k + 1];
    const at = (j) => rows[max(0, min(rows.length - 1, j))], [x0, x1] = [at(r)[0], at(r + 1)[0]], t = min(1, max(0, (x - x0) / (x1 - x0)));
    const slope = (j) => (at(j + 1)[k + 1] - at(j - 1)[k + 1]) / ((at(j + 1)[0] - at(j - 1)[0]) || 1) * (x1 - x0), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * at(r)[k + 1] + (t3 - 2 * t2 + t) * slope(r) + (3 * t2 - 2 * t3) * at(r + 1)[k + 1] + (t3 - t2) * slope(r + 1);
  }));
  return { tables, at: (k, x) => { const f = min(N, max(0, (x - from) / span * N)), i = min(N - 1, f | 0), q = tables[k]; return q[i] + (q[i + 1] - q[i]) * (f - i); } };
}
/* straight from one row to the next, and on past both ends */
function line(rows) {
  return (x) => { let r = 0; while (r + 2 < rows.length && rows[r + 1][0] < x) r++; const [a, b] = [rows[r], rows[r + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
}

const LIMB = { thigh: "leg", calf: "leg", foot: "foot", ball: "foot", upperarm: "arm", lowerarm: "arm", hand: "hand", thumb: "hand", index: "hand", middle: "hand", ring: "hand", pinky: "hand", neck: "trunk", Head: "head" };
/* what a bone moves with, and which side of him: 0 trunk, 1 leg, 2 foot, 3 arm, 4 hand, 5 head. One he was given for something he carries goes with whatever that is on */
const KINDS = ["trunk", "leg", "foot", "arm", "hand", "head"];
function kindOf(bone) {
  for (let b = bone; b?.isBone; b = b.parent) { const kind = LIMB[b.name.split("_")[0]]; if (kind) return [KINDS.indexOf(kind), b.name.endsWith("_r") ? -1 : 1]; if (/^(pelvis|spine|clavicle|root)/.test(b.name)) break; }
  return [0, 1];
}

export class Anatomy {
  /* B: a row of bodies.js. bones: his, in the bind pose */
  constructor(bones, B, was) {
    const at = (n) => V(0, 0, 0).setFromMatrixPosition(bones[n].matrixWorld), J = Object.fromEntries(["thigh_l", "calf_l", "foot_l", "upperarm_l", "lowerarm_l", "hand_l", "neck_01", "Head"].map((n) => [n, at(n)]));
    this.B = B; this.J = J; this.was = was;      // was: how wide and how deep he had been stretched, against how tall
    this.high = line([[0, 0], [J.foot_l.y, B.ankle], [J.calf_l.y, B.knee], [J.thigh_l.y, B.hip[1]], [J.upperarm_l.y, B.shoulder[1]], [J.neck_01.y, B.neck], [J.Head.y, B.head]]);
    this.reach = line([[J.upperarm_l.x, B.shoulder[0]], [J.lowerarm_l.x, B.elbow], [J.hand_l.x, B.wrist]]);
    this.trunk = curves(B.trunk); this.leg = curves(B.leg); this.arm = curves(B.arm);
    this.mid = J.thigh_l.z;
    this.out = new Float64Array(3);
  }

  /* where a point that goes with that kind of bone comes to be, into out */
  move(kind, s, x, y, z) {
    const { out, J, B, mid } = this;
    if (kind === 0) {
      const { trunk } = this, { trap } = B, d = z - mid, a = abs(x);
      const X = x * trunk.at(0, y), Y = this.high(y), Z = mid + d * trunk.at(d > 0 ? 1 : 2, y);
      // out at the shoulder it goes over into his arm, and below the hip, away from the middle, into his leg, or a plate on the one would not lie on the other any more
      const arm = ease(J.upperarm_l.x * 0.45, J.upperarm_l.x, a) * ease(J.upperarm_l.y - 0.17, J.upperarm_l.y - 0.07, y), leg = ease(0.03, 0.12, a) * ease(J.thigh_l.y + 0.03, J.thigh_l.y - 0.09, y), k = max(arm, leg);
      if (k > 0) this.move(arm > leg ? 3 : 1, x < 0 ? -1 : 1, x, y, z);
      out[0] = X + (out[0] - X) * k; out[1] = Y + (out[1] - Y) * k; out[2] = Z + (out[2] - Z) * k;
      // the slope from his neck down to his shoulders, that all he wears there lies on. On the kit that is nearly level
      if (trap && y > 1.36) out[1] += trap * ease(1.36, 1.45, y) * ease(0.03, 0.075, a) * (1 - ease(0.07, J.upperarm_l.x, a)) * ease(0.075, -0.02, z);
    } else if (kind === 1) {
      const { leg } = this, dx = x * s - J.thigh_l.x, k = min(1, max(0, (J.calf_l.y - y) / (J.calf_l.y - J.foot_l.y))), c = J.calf_l.z + (J.foot_l.z - J.calf_l.z) * k, d = z - c;
      out[0] = s * (B.hip[0] + dx * leg.at(dx < 0 ? 0 : 1, y)); out[1] = this.high(y); out[2] = c + d * leg.at(d > 0 ? 2 : 3, y);
    } else if (kind === 2) {
      out[0] = s * (B.hip[0] + (x * s - J.foot_l.x) * B.foot[0]); out[1] = this.high(y); out[2] = J.foot_l.z + (z - J.foot_l.z) * B.foot[1];
    } else if (kind === 3) {
      const { arm } = this, a = x * s, dy = y - J.upperarm_l.y, d = z - J.upperarm_l.z;
      out[0] = s * this.reach(a); out[1] = B.shoulder[1] + dy * arm.at(dy < 0 ? 0 : 1, a); out[2] = J.upperarm_l.z + d * arm.at(d > 0 ? 2 : 3, a);
    } else if (kind === 4) {
      out[0] = s * (B.wrist + (x * s - J.hand_l.x) * B.hand); out[1] = B.shoulder[1] + (y - J.hand_l.y) * B.hand; out[2] = J.hand_l.z + (z - J.hand_l.z) * B.hand;
    } else { out[0] = x; out[1] = y + B.head - J.Head.y; out[2] = z; }
    return out;
  }
  /* and the same for what hangs from him, by the bones it is pinned to. A cape goes by his shoulders all the way down.
     A skirt goes by his hips where it is sewn on, and is as wide at the hem as it ever was */
  sheet({ x, y, z }, holds, cape = false) {
    const to = V(0, 0, 0), { trunk, mid, J, was: [wide, deep] } = this;
    for (const { bone, k } of holds) {
      const [kind, s] = kindOf(bone), top = J.upperarm_l.y, d = z - mid, low = ease(J.thigh_l.y, J.calf_l.y + 0.1, y), on = (i, own) => { const f = trunk.at(i, y); return f + (own - f) * low; };
      const q = kind ? this.move(kind, s, x, y, z) : cape ? [x * trunk.at(0, top), this.high(y), mid + d * trunk.at(2, top)] : [x * on(0, wide), this.high(y), mid + d * on(d > 0 ? 1 : 2, deep)];
      to.x += q[0] * k; to.y += q[1] * k; to.z += q[2] * k;
    }
    return to;
  }
  /* cloth is measured in the scene and not on him, and there how thin he was stretched has never been taken off it */
  cut(p, holds) {
    const { was: [wide, deep], mid } = this, [kind] = kindOf(holds[0].bone);
    return kind === 5 ? p.clone() : kind === 3 ? V(p.x, p.y / wide, p.z / deep) : V(p.x / wide, p.y, mid + (p.z - mid) / deep);
  }
  /* how much stouter than he was he is at a bone, all round or only behind */
  stout(bone, behind = false) {
    const [kind] = kindOf(bone), { trunk, leg, arm, was: [wide, deep] } = this, { x, y } = V(0, 0, 0).setFromMatrixPosition(bone.matrixWorld);
    if (behind) return kind === 5 ? 1 : trunk.at(2, y) / deep;
    const of = (t, at, sides) => sides.reduce((s, i) => s + t.at(i, at), 0) / sides.length / ((wide + deep) / 2);
    return kind === 0 ? of(trunk, y, [0, 1, 2]) : kind === 1 ? of(leg, y - 0.12, [0, 1, 2, 3]) : kind === 3 ? of(arm, abs(x), [0, 1, 2, 3]) : 1;
  }
}

/* draws a figure over again. Runs once it is dressed and its plates are welded, in the bind pose and at the size it was made */
export function reshape(f, B, was) {
  const { rig, bones } = f, A = (f.anatomy = new Anatomy(bones, B, was)), all = [], loose = [], skins = new Map(), p = V(0, 0, 0), n = V(0, 0, 0), m = new THREE.Matrix3();
  const small = Math.cbrt(was[0] * was[1]);      // as large as things were on him before he was made as broad as he is tall
  rig.updateMatrixWorld(true);
  rig.traverse((o) => {
    if (o.isBone) all.push(o);
    else if (o.isSkinnedMesh) { if (!skins.has(o.skeleton)) skins.set(o.skeleton, []); skins.get(o.skeleton).push(o); }
    else if (o.parent.isBone) loose.push(o);
  });

  // every point, by the bones it is on. How the surface is turned is found by moving two points beside it as well
  const drawn = new Map();
  for (const [skeleton, meshes] of skins) for (const o of meshes) {
    const g = o.geometry, { skinIndex: I, skinWeight: W, normal } = g.attributes, count = I.count, kinds = skeleton.bones.map(kindOf), done = drawn.get(g), seats = o.userData.seats ?? [];
    if (done) { o.geometry = done; continue; }
    m.getNormalMatrix(o.bindMatrix);
    const { at, up } = kept(`reshape ${count}`, () => {
    const at = new Float32Array(count * 3), up = new Float32Array(count * 3);
    for (let i = 0, q = 0; i < count; i++) {
      o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld);
      // what he only carries is moved to its new place on him, and keeps its shape
      while (q < seats.length && i >= seats[q].to) q++;
      const thing = q < seats.length && i >= seats[q].from && kinds[I.getX(i)][0] === 0 ? seats[q].seat : null;
      if (thing) { const [x, y, z] = A.move(0, 1, thing.x, thing.y, thing.z); p.sub(thing).multiplyScalar(small); p.set(p.x + x, p.y + y, p.z + z).toArray(at, i * 3); n.fromBufferAttribute(normal, i).applyMatrix3(m).normalize().toArray(up, i * 3); continue; }
      if (W.getX(i) > 0.999 && kinds[I.getX(i)][0] === 5) { p.fromArray(A.move(5, 1, p.x, p.y, p.z)).toArray(at, i * 3); n.fromBufferAttribute(normal, i).applyMatrix3(m).normalize().toArray(up, i * 3); continue; }
      n.fromBufferAttribute(normal, i).applyMatrix3(m);
      turnedBy(o, i, n); n.normalize();
      // two ways along the surface
      const { x, y, z } = p, { x: nx, y: ny, z: nz } = n, flat = abs(ny) > 0.8;
      let ax = flat ? 0 : nz, ay = flat ? -nz : 0, az = flat ? ny : -nx; const l = hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
      const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax, e = 1e-3;
      let X = 0, Y = 0, Z = 0, X1 = 0, Y1 = 0, Z1 = 0, X2 = 0, Y2 = 0, Z2 = 0, sum = 0;
      for (let j = 0; j < 4; j++) {
        const w = W.getComponent(i, j); if (w < 1e-4) continue;
        const [kind, s] = kinds[I.getComponent(i, j)]; sum += w;
        let q = A.move(kind, s, x, y, z); X += q[0] * w; Y += q[1] * w; Z += q[2] * w;
        q = A.move(kind, s, x + ax * e, y + ay * e, z + az * e); X1 += q[0] * w; Y1 += q[1] * w; Z1 += q[2] * w;
        q = A.move(kind, s, x + bx * e, y + by * e, z + bz * e); X2 += q[0] * w; Y2 += q[1] * w; Z2 += q[2] * w;
      }
      at[i * 3] = X / sum; at[i * 3 + 1] = Y / sum; at[i * 3 + 2] = Z / sum;
      X1 -= X; Y1 -= Y; Z1 -= Z; X2 -= X; Y2 -= Y; Z2 -= Z;
      const cx = Y1 * Z2 - Z1 * Y2, cy = Z1 * X2 - X1 * Z2, cz = X1 * Y2 - Y1 * X2, c = hypot(cx, cy, cz) || 1, side = cx * nx + cy * ny + cz * nz < 0 ? -1 : 1;
      up[i * 3] = cx / c * side; up[i * 3 + 1] = cy / c * side; up[i * 3 + 2] = cz / c * side;
    }
    return { at, up };
    });
    const own = new THREE.BufferGeometry();      // the kit's meshes are everyone's
    for (const k in g.attributes) own.setAttribute(k, g.attributes[k]);
    own.setIndex(g.index); own.groups = g.groups; own.userData = g.userData;
    own.setAttribute("position", new THREE.BufferAttribute(at, 3)); own.setAttribute("normal", new THREE.BufferAttribute(up, 3));
    drawn.set(g, own); o.geometry = own;
  }

  // what hangs from a cloth's pins, and what is bolted to a bone and was not welded, by where that was
  const pieces = loose.map((o) => ({ o, at: V(0, 0, 0).setFromMatrixPosition(o.matrixWorld), bone: o.parent }));
  const cut = f.cloths.map((c) => c.refit?.(A));

  // the joints, from the hips out. None of them is turned
  const to = new Map(all.map((b) => { const q = V(0, 0, 0).setFromMatrixPosition(b.matrixWorld), [kind, s] = kindOf(b); return [b, V(...(/^(root|pelvis)$/.test(b.name) ? [q.x, b.name === "root" ? q.y : A.high(q.y), q.z] : A.move(kind, s, q.x, q.y, q.z)))]; }));
  for (const b of all) { b.parent.updateWorldMatrix(true, false); b.position.copy(b.parent.worldToLocal(p.copy(to.get(b)))); b.updateMatrixWorld(true); }
  for (const { o, at, bone } of pieces) {
    const [kind, s] = kindOf(bone);
    if (o === f.weapon || o === f.shield) { o.position.multiplyScalar(B.hand); o.scale.multiplyScalar(small); } else o.position.copy(bone.worldToLocal(V(...A.move(kind, s, at.x, at.y, at.z))));
  }
  rig.updateMatrixWorld(true);

  // and what is on them is bound to them where they are now
  const one = new THREE.Matrix4();
  for (const [skeleton, meshes] of skins) {
    skeleton.boneInverses.forEach((q, i) => q.copy(skeleton.bones[i].matrixWorld).invert());
    for (const o of meshes) { o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); rig.add(o); o.updateMatrixWorld(true); o.bind(skeleton, one); }
  }
  for (const again of cut) again?.();
}

/* a normal the way the skin of the bind pose has it. thicken() may have stretched it */
const sum = new THREE.Matrix4(), bone = new THREE.Matrix4(), three = new THREE.Matrix3();
function turnedBy(o, i, n) {
  const { skinIndex: I, skinWeight: W } = o.geometry.attributes, { bones, boneInverses } = o.skeleton, e = sum.elements.fill(0);
  for (let j = 0; j < 4; j++) { const w = W.getComponent(i, j); if (!w) continue; const k = I.getComponent(i, j); bone.multiplyMatrices(bones[k].matrixWorld, boneInverses[k]); for (let q = 0; q < 16; q++) e[q] += bone.elements[q] * w; }
  n.applyMatrix3(three.getNormalMatrix(sum));
}
