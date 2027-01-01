/* what an archer needs besides the bow itself: the string, which her fingers
   take back and let go of; the limbs, which bend after it; and the arrows, one
   in her hand at a time and the others wherever she has sent them.

   All of it follows her hands. Fighter.hold() poses her arms, and while a pose
   has a `hook` for the right one, reach() below finds how that arm must lie
   for the fist to be on the string, wherever the bow has got to by then. So a
   drawn bow is always drawn along its own middle, however long her arms are.
   clear() then takes the arm out of her chest and her head, should it have
   got into them, so the poses need not be made again for another build.

   It hangs in Fighter.cloths and works like a Cloth: step(), settle(), and a
   mesh for the scene. The string and the arrows are in world space, for an
   arrow leaves her. */

import * as THREE from "three";
import { bearing } from "./bearing.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const SIDES = 5, MOST = 0.62;          // how far a limb may bend, radians from its root to its tip
const RING = 0.085, HUM = 24;          // how soon a loosed string is still again, in seconds, and how fast it shakes
const ABOVE = 0.03;                    // how much higher on the string than the middle of her fist the arrow is, between her fingers
const SLEEVE = 0.052, FIST = 0.05;     // how thick her arm and her hand are, from the middle out, for her body to be kept clear of them
const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), d = V(0, 0, 0), e = V(0, 0, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4(), toRig = new THREE.Matrix4();

/* An archer's arms, from the one pose of hers to the next: how she stands
   anyway, the hand gone back to the quiver and up out of it again, the arrow
   on the string, drawn, and let go. She aims straight ahead */
export const bowPose = (twist, upper, fore, blade, r, arrow = 0) => ({ twist, l: { upper, fore, blade, edge: [0, -blade[2], blade[1]] }, r: { hook: 0, draw: 0, ...r }, arrow });
export const ARCHER = {
  rest: bowPose(0, [0.46, -1, 0.3], [0.16, -0.62, 0.9], [0.05, 0.9, 0.48], { upper: [0.42, -1, -0.1], fore: [0.1, -1, 0.35], thumb: [-0.5, 0.3, 1] }),
  reach: bowPose(-0.2, [0.3, -0.8, 0.8], [-0.2, -0.2, 1], [0.1, 1, 0.5], { upper: [0.75, 0.85, 0.15], fore: [-0.42, 0.1, -1], thumb: [0, -1, -0.3] }, 0),
  pull: bowPose(-0.25, [0.27, -0.65, 0.9], [-0.18, 0, 1], [0.1, 1, 0.3], { upper: [0.75, 1, 0.25], fore: [-0.3, 0.75, -0.6], thumb: [0, -0.5, -1] }, 0.12),
  bring: bowPose(0.05, [0.32, -0.76, 0.75], [-0.35, 0.02, 0.95], [0.1, 1, 0.2], { upper: [1, 0.25, 0.45], fore: [-0.1, 0.35, 1], thumb: [0, 0.7, -0.4] }, 0.5),
  nock: bowPose(0.3, [0.35, -0.85, 0.6], [-0.5, 0.05, 0.9], [0.1, 1, 0.12], { upper: [1, -0.5, 0.2], fore: [-0.4, 0.2, 1], thumb: [0, 1, 0], hook: 1 }, 1),
  // the bow leans over to the side of the string, which would go through the face otherwise
  full: bowPose(-0.7, [-0.18, 0.31, 1], [-0.2, 0.25, 1], [-0.2, 1, 0], { upper: [1, 0.48, -0.42], fore: [0, 0, 1], thumb: [0, 1, 0], hook: 1, draw: 0.455 }, 1),
  held: bowPose(-0.73, [-0.18, 0.31, 1], [-0.2, 0.26, 1], [-0.21, 1, 0], { upper: [1, 0.48, -0.48], fore: [0, 0, 1], thumb: [0, 1, 0], hook: 1, draw: 0.47 }, 1),
  gone: bowPose(-0.78, [-0.06, 0.28, 1], [-0.1, 0.2, 1], [0.1, 0.92, 0.42], { upper: [1, 0.12, -0.75], fore: [0.8, 0.35, -0.3], thumb: [-0.4, 0.4, -1], draw: 0.5 }, 1),
  after: bowPose(-0.55, [0.1, 0.05, 1], [-0.05, 0, 1], [0.12, 0.85, 0.6], { upper: [1, -0.35, -0.65], fore: [0.5, 0.15, 0.5], thumb: [-0.4, 0.8, -0.3] }, 1),
};

/* the same with the quiver at the hip: her hand goes down behind her for the arrow, and brings it up along her side */
export const HIP = {
  ...ARCHER,
  reach: bowPose(0.3, [0.4, -0.8, 0.7], [-0.1, -0.3, 1], [0.1, 1, 0.5], { upper: [0.7, -0.3, -0.7], fore: [-0.5, -0.6, -0.6], thumb: [0, -0.6, 0.8] }, 0),
  pull: bowPose(0.1, [0.3, -0.7, 0.85], [-0.18, -0.1, 1], [0.1, 1, 0.3], { upper: [0.7, 0.1, -0.7], fore: [0.25, 0.4, -0.5], thumb: [-0.6, 0.6, 0.4] }, 0.12),
  bring: bowPose(0.2, [0.33, -0.78, 0.72], [-0.35, -0.02, 0.95], [0.1, 1, 0.2], { upper: [1, -0.2, 0.05], fore: [0.45, 0.05, 0.9], thumb: [0, 0.6, 0.6] }, 0.5),
};

export class Archery {
  /* stave: what bends, her fist at its origin and the limbs along y. nock: where the string is tied, y up from there and z ahead.
     root: how far up a limb begins to give. rest: where on the stave an arrow lies. thick: of the string.
     round: how wide an arrow swings on its way from the quiver to the bow.
     arrow: makes one, its nock at the origin and its point along +y. from: [bone, the way arrows point in the quiver, in the bind pose] */
  constructor({ fighter, stave, nock, root = 0.075, rest = [0.022, 0.046, 0.012], thick = 0.0024, material, arrow, from: [bone, down], round = 0.9, many = 3 }) {
    Object.assign(this, { f: fighter, stave, nock, root, rest: V(...rest), thick, bone, round });
    this.down = down.clone().normalize().applyQuaternion(bearing(bone, q).invert());
    fighter.rig.updateMatrixWorld(true);
    this.measure();
    this.pos = this.old = new Float32Array(0);      // nothing for a gust to move
    this.blow = V(0, 0, 0); this.air = V(0, 0, 0); this.floor = 0;
    this.middle = V(0, 0, nock.z); this.held = 0; this.since = 9; this.empty = false; this.far = 0; this.bent = [0, 0];
    this.arrows = Array.from({ length: many }, () => { const g = arrow(); g.visible = false; return g; });
    this.next = 0;                 // which of them she takes next
    const uv = [], idx = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j <= SIDES; j++) uv.push(j / SIDES, i / 2);
    for (let i = 0; i < 2; i++) for (let j = 0; j < SIDES; j++) { const v = i * (SIDES + 1) + j; idx.push(v, v + SIDES + 1, v + 1, v + 1, v + SIDES + 1, v + SIDES + 2); }
    const g = new THREE.BufferGeometry();
    for (const k of ["position", "normal"]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * (SIDES + 1) * 3), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.string = new THREE.Mesh(g, material);
    this.mesh = new THREE.Group();
    this.mesh.add(this.string, ...this.arrows);
  }

  /* where her joints are in the bind pose. They may be moved once more before she is done, see anatomy.js */
  measure() { this.back = Object.fromEntries(["spine_02", "spine_03", "neck_01", "Head", "upperarm_r"].map((n) => [n, this.f.bones[n].matrixWorld.clone().invert()])); }
  refit() { return () => this.measure(); }

  /* the middle of her right fist, in that hand's space. It holds as the left one does */
  fist(out) { const { x, y, z } = this.f.weapon.position; return out.set(-x, y, z); }

  /* the ways her right arm has to point for that fist to be on the string, drawn back by so many metres. upper says where her elbow
     should rather be, thumb how the hand is turned. Everything is in the rig's own space, before it is stretched */
  reach({ upper, thumb, draw }) {
    const { bones, rig } = this.f, [arm, fore, hand] = ["upperarm_r", "lowerarm_r", "hand_r"].map((n) => bones[n]);
    toRig.copy(rig.matrixWorld).invert();
    arm.parent.updateWorldMatrix(true, false); this.stave.updateWorldMatrix(true, false);
    const from = a.copy(arm.position).applyMatrix4(arm.parent.matrixWorld).applyMatrix4(toRig), to = b.set(0, 0, this.nock.z - draw).applyMatrix4(this.stave.matrixWorld).applyMatrix4(toRig);
    const long = fore.position.length(), short = hand.position.length(), fist = this.fist(c), out = upper.clone(), on = to.clone().sub(from).normalize();
    for (let i = 0; i < 5; i++) {      // where the wrist has to be depends on how the hand lies, and that on where the elbow is
      const up = thumb.clone().addScaledVector(on, -thumb.dot(on)).normalize(), side = on.clone().cross(up);
      const wrist = to.clone().addScaledVector(side, -fist.x).addScaledVector(on, -fist.y).addScaledVector(up.crossVectors(side, on), -fist.z).sub(from);
      const far = clamp(wrist.length(), Math.abs(long - short) + 1e-3, (long + short) * 0.998), way = wrist.clone().normalize(), along = (long * long + far * far - short * short) / (2 * far);
      const pole = upper.clone().addScaledVector(way, -upper.dot(way)).normalize();
      out.copy(way).multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, long * long - along * along)));
      on.copy(way).multiplyScalar(far).sub(out).normalize();
    }
    return [out.normalize(), on];
  }

  /* what of her is in the way of that arm: her chest, her neck and her head, each a round of its own, { at: its middle, half: half its width and
     height and depth }, as they are in the bind pose. They are measured on whatever she wears, so a broad man in a hood keeps his arms further off */
  girth() {
    const { back } = this, at = (n) => V(0, 0, 0).setFromMatrixPosition(m.copy(back[n]).invert()), shoulder = at("upperarm_r"), wide = Math.abs(shoulder.x), low = at("spine_02").y, top = at("Head").y;
    const parts = { chest: { bones: ["spine_03", "spine_02"], from: low, to: shoulder.y }, neck: { bones: ["neck_01"], from: shoulder.y, to: top }, head: { bones: ["Head"], from: -Infinity, to: Infinity } };
    for (const one of Object.values(parts)) one.box = new THREE.Box3();
    this.f.rig.traverse((o) => {
      if (!o.isSkinnedMesh || o.userData.bundle) return;
      const { position, skinIndex, skinWeight } = o.geometry.attributes, { bones, boneInverses } = o.skeleton;
      const whose = bones.map((b, i) => { const one = Object.values(parts).find((p) => p.bones.includes(b.name)); return one && { one, to: back[b.name].clone().invert().multiply(boneInverses[i]).multiply(o.bindMatrix) }; });
      for (let i = 0; i < position.count; i++) {
        const it = skinWeight.getX(i) > 0.6 && whose[skinIndex.getX(i)];
        if (it && (a.fromBufferAttribute(position, i).applyMatrix4(it.to), a.y > it.one.from && a.y < it.one.to && Math.abs(a.x) < wide)) it.one.box.expandByPoint(a);
      }
    });
    return Object.values(parts).map(({ bones: [bone], box }) => ({ bone, at: box.getCenter(V(0, 0, 0)), half: box.getSize(V(0, 0, 0)).multiplyScalar(0.5), to: new THREE.Matrix4(), from: new THREE.Matrix4() }));
  }

  /* takes her right arm out of them, wherever a pose or a stretch has put it. upper and fore are the ways it points, as above */
  clear(upper, fore) {
    const { rig, bones, head } = this.f, [arm, low, hand] = ["upperarm_r", "lowerarm_r", "hand_r"].map((n) => bones[n]);
    this.body ??= this.girth();
    toRig.copy(rig.matrixWorld).invert();
    bones.Head.parent.updateWorldMatrix(true, false); arm.parent.updateWorldMatrix(true, false);
    for (const { bone, to, from } of this.body) {
      if (bone === "Head") to.compose(a.copy(bones.Head.position).applyMatrix4(bones.Head.parent.matrixWorld), bearing(bones.Head, q), b.setScalar(head));      // it is stretched by itself, see poise()
      else to.copy(bones[bone].matrixWorld);
      from.copy(to.premultiply(toRig).multiply(this.back[bone])).invert();
    }
    const from = a.copy(arm.position).applyMatrix4(arm.parent.matrixWorld).applyMatrix4(toRig), long = low.position.length(), short = hand.position.length() + this.fist(c).y;
    const elbow = b.copy(from).addScaledVector(upper, long), fist = c.copy(elbow).addScaledVector(fore, short);
    for (let i = 0; i < 3; i++) {
      for (const { bone, at, half, to, from: into } of this.body) for (const [p, thick] of [[elbow, SLEEVE], [fist, FIST]]) {
        const v = d.copy(p).applyMatrix4(into).sub(at), up = bone === "Head" ? v.y / (half.y + thick) : Math.max(0, Math.abs(v.y) - half.y) / thick;      // a head is an egg, the others are posts
        const far = Math.hypot(v.x / (half.x + thick), v.z / (half.z + thick)), whole = Math.hypot(far, up);
        if (whole >= 1) continue;
        if (bone === "Head") v.divideScalar(Math.max(whole, 0.2)); else { const by = Math.sqrt(1 - up * up) / Math.max(far, 0.2); v.x *= by; v.z *= by; }
        p.copy(v.add(at)).applyMatrix4(to);
      }
      elbow.sub(from).setLength(long).add(from);
      fist.sub(elbow).setLength(short).add(elbow);
    }
    upper.subVectors(elbow, from).normalize(); fore.subVectors(fist, elbow).normalize();
  }

  /* lets go: gives back the arrow that was on the string, to be flown by whoever asked for it. another: she has the next one between her
     fingers already, and need not go to the quiver for it */
  loose(another = false) {
    const one = this.arrows[this.next];
    this.next = (this.next + 1) % this.arrows.length;
    this.far = this.nock.z - this.middle.z; this.since = 0; this.empty = !another;      // until her hand has been back to the quiver
    return one;
  }
  /* she has been to the quiver for the next one while the picture was somewhere else */
  takes() { this.empty = false; }
  /* the two ends of the one she has now, in the scene */
  head() { const one = this.arrows[this.next]; one.updateWorldMatrix(true, false); return [0.3, 0.76].map((y) => V(0, y, 0).applyMatrix4(one.matrixWorld)); }
  /* and all of them back in the quiver */
  gather() { for (const one of this.arrows) { this.mesh.add(one); one.visible = false; one.scale.setScalar(1); } this.next = 0; this.since = 9; this.empty = false; }

  settle() { this.body ??= this.girth(); this.step(0); }
  step(dt) {
    const { stave, middle, nock, f: { pose, bones } } = this, hook = (pose.r?.hook ?? 0) * pose.on, one = this.arrows[this.next], laid = (pose.arrow ?? 0) * pose.on;
    this.since += dt;
    a.copy(this.fist(a)).applyMatrix4(bones.hand_r.matrixWorld);
    const fist = b.copy(a).applyMatrix4(m.copy(stave.matrixWorld).invert());
    if (laid < 0.01) this.empty = false;
    this.held = !this.empty && hook > 0.98 && this.since > RING;
    if (this.held) middle.copy(fist);
    else middle.set(0, 0, nock.z - this.far * 0.16 * Math.exp(-this.since / RING) * Math.cos(this.since * HUM * Math.PI * 2));
    this.bend();
    this.draw();
    a.copy(this.fist(a)).applyMatrix4(bones.hand_r.matrixWorld);      // again, for those two have used it
    one.visible = !this.empty && laid > 0.015 && this.since > RING / 2;
    if (!one.visible) return;
    // out of the quiver, round on the outside of her, onto the bow
    const nockAt = c.copy(a).lerp(d.copy(middle).setY(middle.y + ABOVE).applyMatrix4(stave.matrixWorld), smoothstep(hook, 0.9, 1));
    d.copy(this.down).applyQuaternion(bearing(this.bone, q));
    e.copy(this.rest).applyMatrix4(stave.matrixWorld).sub(nockAt).normalize();
    const k = smoothstep(pose.arrow, 0, 1);
    d.lerp(e, k).addScaledVector(e.set(-1, 0.25, 0).applyQuaternion(this.f.root.quaternion), Math.sin(Math.PI * k) * this.round).normalize();
    this.lay(one, nockAt, d);
  }
  /* puts an arrow somewhere, its nock at at, pointing along way */
  lay(one, at, way) {
    const { rig, weapon: { scale: { x, y } } } = this.f, thick = x * Math.max(1, rig.scale.x);      // on a chibi it would be too thin to see
    one.position.copy(at); one.quaternion.setFromUnitVectors(UP, way); one.scale.set(thick, y, thick);
  }

  /* each limb gives as far as it has to for its half of the string to reach. A
     point of it turns about its root, more the further out it is */
  bend() {
    const { nock, root, middle } = this, half = nock.y;
    const tip = (by, out) => { const y = nock.y - root, z = nock.z; return out.set(0, root + y * Math.cos(by) + z * Math.sin(by), z * Math.cos(by) - y * Math.sin(by)); };
    this.tips ??= [V(0, 0, 0), V(0, 0, 0)];
    let moved = false;
    [1, -1].forEach((s, i) => {
      const to = d.copy(middle); to.y *= s;
      let lo = 0, hi = MOST;
      if (this.held && tip(0, e).distanceTo(to) > half) for (let k = 0; k < 12; k++) { const by = (lo + hi) / 2; if (tip(by, e).distanceTo(to) > half) lo = by; else hi = by; }
      if (!this.held) lo = 0.05 * (nock.z - middle.z) / 0.1;      // it shakes with the string
      moved ||= Math.abs(lo - this.bent[i]) > 1e-4;
      this.bent[i] = lo;
      tip(lo, this.tips[i]).y *= s;
    });
    if (!moved) return;
    this.limbs ??= this.whole();
    const full = nock.y - root;
    for (const { was, turned, position, normal, to } of this.limbs) {
      for (let i = 0; i < position.count; i++) {
        const x = was[i * 3], y = was[i * 3 + 1], z = was[i * 3 + 2], s = y < 0 ? -1 : 1, up = y * s - root;
        const by = up > 0 ? this.bent[y < 0 ? 1 : 0] * up / full : 0, co = Math.cos(by), si = Math.sin(by);
        a.set(x, up > 0 ? s * (root + up * co + z * si) : y, up > 0 ? z * co - up * si : z).applyMatrix4(to);
        position.setXYZ(i, a.x, a.y, a.z);
        const ny = turned[i * 3 + 1] * s, nz = turned[i * 3 + 2];
        a.set(turned[i * 3], s * (ny * co + nz * si), nz * co - ny * si).transformDirection(to);
        normal.setXYZ(i, a.x, a.y, a.z);
      }
      position.needsUpdate = normal.needsUpdate = true;
    }
  }
  /* everything on the stave as it is unstrung, in the stave's space. It is looked up when first wanted, for by then its pieces have been put together */
  whole() {
    const out = [], back = this.stave.matrixWorld.clone().invert();
    this.stave.traverse((o) => {
      if (!o.isMesh) return;
      const { position, normal } = o.geometry.attributes, from = m.multiplyMatrices(back, o.matrixWorld).clone(), was = new Float32Array(position.count * 3), turned = was.slice();
      for (let i = 0; i < position.count; i++) { a.fromBufferAttribute(position, i).applyMatrix4(from).toArray(was, i * 3); a.fromBufferAttribute(normal, i).transformDirection(from).toArray(turned, i * 3); }
      out.push({ was, turned, position, normal, to: from.clone().invert() });
    });
    return out;
  }

  /* the string, from tip to tip by way of her fingers */
  draw() {
    const { position, normal } = this.string.geometry.attributes, { x } = this.f.weapon.scale, M = this.stave.matrixWorld, thick = this.thick * lerp(1, x, 0.6);
    const at = [this.tips[0], this.middle, this.tips[1]].map((p) => p.clone().applyMatrix4(M)), side = a.set(1, 0, 0).transformDirection(M);
    at.forEach((p, i) => {
      const along = b.subVectors(at[Math.min(2, i + 1)], at[Math.max(0, i - 1)]).normalize(), out = c.crossVectors(along, side).normalize();
      for (let j = 0; j <= SIDES; j++) {
        const th = j / SIDES * Math.PI * 2, n = i * (SIDES + 1) + j;
        d.copy(side).multiplyScalar(Math.cos(th)).addScaledVector(out, Math.sin(th));
        normal.setXYZ(n, d.x, d.y, d.z); d.multiplyScalar(thick).add(p); position.setXYZ(n, d.x, d.y, d.z);
      }
    });
    position.needsUpdate = normal.needsUpdate = true;
  }
}
