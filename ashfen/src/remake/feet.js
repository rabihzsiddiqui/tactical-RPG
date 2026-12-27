/* keeps a figure's feet on the floor and out of it, and his weapon as well.

   The stock clips were made for a body with thinner soles than these boots
   and greaves have, and a stretched rig reaches lower still. So the figure is
   stood as high as its own soles need, and then, wherever a clip or a blend
   between two of them would still push a foot through the floor, the toes
   bend and the knee gives until it only touches. A blade that would cut into
   the floor is lifted at the wrist. In the air none of this does anything.

   A foot can also be held on the print it stood in while the body goes away
   from it, so that whoever springs off the floor is seen to push; see mark(). */

import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const FLEX = 1.1;   // the furthest toes bend up, radians
const CLEAR = 0.012;   // how far off the floor a weapon is kept, metres
const JOINTS = ["thigh", "calf", "foot", "ball"];

/* the ways a foot can come down on something: flat, on an edge, on its heel or on its toes */
const WAYS = [V(0, -1, 0), ...[0.5, 1.1].flatMap((up) => Array.from({ length: 8 }, (_, i) => V(Math.sin(i * Math.PI / 4) * Math.sin(up), -Math.cos(up), Math.cos(i * Math.PI / 4) * Math.sin(up))))];

/* the few points of a boot that can be the first to touch, for each of the
   bones named, in that bone's space. Runs in the bind pose, over what is worn */
function soles(rig, names) {
  const best = names.map(() => WAYS.map(() => ({ far: -Infinity, at: V(0, 0, 0) }))), p = V(0, 0, 0);
  rig.traverse((o) => {
    if (!o.isSkinnedMesh || !o.visible) return;
    const { skinIndex: I, skinWeight: W } = o.geometry.attributes, of = o.skeleton.bones.map((b) => names.indexOf(b.name.replace("_leaf", "")));
    for (let i = 0; i < I.count; i++) {
      let k = 0;
      for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, k)) k = j;
      const n = of[I.getComponent(i, k)];
      if (n < 0) continue;
      o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld);
      WAYS.forEach((d, w) => { const far = p.dot(d), b = best[n][w]; if (far > b.far) { b.far = far; b.at.copy(p); } });
    }
  });
  return best.map((ways) => ways.filter((b) => b.far > -Infinity).map((b) => b.at));
}

/* and the points of a weapon that stick out furthest, in the space of of, leaving out whatever hangs from but */
const ROUND = [...WAYS, ...WAYS.map((d) => d.clone().negate()), V(1, 0, 0), V(-1, 0, 0), V(0, 0, 1), V(0, 0, -1)];
function ends(of, but) {
  const best = ROUND.map(() => ({ far: -Infinity, at: V(0, 0, 0) })), p = V(0, 0, 0);
  const look = (o) => {
    if (o === but) return;
    if (o.isMesh) for (let i = 0, P = o.geometry.attributes.position; i < P.count; i++) {
      of.worldToLocal(p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld));
      ROUND.forEach((d, w) => { const far = p.dot(d); if (far > best[w].far) { best[w].far = far; best[w].at.copy(p); } });
    }
    o.children.forEach(look);
  };
  look(of);
  return best.filter((b) => b.far > -Infinity).map((b) => b.at);
}

const toRig = new THREE.Matrix4(), m = new THREE.Matrix4(), t = V(0, 0, 0), to = V(0, 0, 0), dir = V(0, 0, 0), pole = V(0, 0, 0), knee = V(0, 0, 0), side = V(0, 0, 0), X = V(1, 0, 0), Z = V(0, 0, 1), here = V(0, 0, 0), drift = V(0, 0, 0), ankle = V(0, 0, 0), tread = V(0, 0, 0);
const hips = Q(), turn = Q();

/* a place for a foot: where its ball goes, how the ankle stands over that, and how foot and toes are turned */
const spot = () => ({ ball: V(0, 0, 0), ankle: V(0, 0, 0), foot: Q(), toe: Q() });

export class Feet {
  /* Runs in the bind pose, before the figure is stretched */
  constructor(rig, bones, weapon, blade) {
    this.rig = rig;
    this.hand = weapon.parent;
    this.pelvis = bones.pelvis;
    this.leant = false; this.upright = Q();
    this.push = null;   // see mark()
    this.rest = V(0, 0, 0);   // where the clip alone would have his hips
    this.stood = V(0, 0, 0);   // and where they are in his stance, from his root
    this.tilted = false; this.held = Q();
    this.arms = [[weapon, ends(weapon, blade)], [blade, ends(blade)]];   // the hilt, or the haft, and then the blade
    this.under = null;   // how high the ground lies at (x, z), for a figure on uneven ground. Null where it is level with his root
    this.stand = null;   // how far the clips have to be raised for this figure to stand on the floor. Until level() finds out, plant() leaves him as he was made
    this.legs = ["l", "r"].map((s) => {
      const joints = JOINTS.map((n) => bones[`${n}_${s}`]), [, , foot, ball] = joints;
      const [heel, toes] = soles(rig, [foot.name, ball.name]);
      for (const p of heel) foot.worldToLocal(p);
      for (const p of toes) ball.worldToLocal(p);
      return {
        joints, heel, toes, bent: false, print: spot(), own: spot(), was: joints.map(Q), turns: joints.map(Q), at: joints.map(() => V(0, 0, 0)),
        across: V(-1, 0, 0).applyQuaternion(ball.getWorldQuaternion(Q()).invert()),   // the line the toes bend about
      };
    });
  }

  /* the floor is wherever his root stands, so he can be put on a hill */
  get floor() { return this.rig.parent.position.y; }
  /* the height of the lowest of some points on a bone, off the floor */
  low(bone, points) { let y = Infinity; for (const p of points) y = Math.min(y, t.copy(p).applyMatrix4(bone.matrixWorld).y); return y - this.floor; }
  /* and of a boot's, off whatever is under each of them */
  clear(bone, points) { if (!this.under) return this.low(bone, points); let y = Infinity; for (const p of points) { t.copy(p).applyMatrix4(bone.matrixWorld); y = Math.min(y, t.y - this.under(t.x, t.z)); } return y; }
  lowest() { return Math.min(...this.legs.map(({ joints, heel, toes }) => Math.min(this.clear(joints[2], heel), this.clear(joints[3], toes)))); }

  /* takes the pose he is in, his stance, as standing on the floor */
  level() {
    const { rig } = this;
    rig.position.y = 0; rig.parent.updateMatrixWorld(true);
    rig.position.y = this.stand = -this.lowest(); rig.parent.updateMatrixWorld(true);
    for (const l of this.legs) rig.parent.worldToLocal(this.note(l, l.own));
    rig.parent.worldToLocal(this.stood.setFromMatrixPosition(this.pelvis.matrixWorld));
  }

  /* writes down where a foot is now */
  note(l, spot) {
    this.read(l);
    spot.ankle.subVectors(l.at[2], l.at[3]); spot.foot.copy(l.turns[2]); spot.toe.copy(l.turns[3]);
    return spot.ball.setFromMatrixPosition(l.joints[3].matrixWorld);
  }

  /* Notes where his feet stand and gives them back, left then right. From
     then until push is set to null the clip has no say in his legs. hip is
     where his hips are, and lean how far his body tips forward from there.
     hold is how firmly each foot keeps to its print, from 0 to 1. A leg that
     cannot reach its print any more stays stretched out toward it, and one
     that lets go of it comes round to where it belongs in his stance, lift
     metres above the floor. aloft carries that place along under his hips.
     tip is how far each foot is up on its toes, radians.

     What is given back are the prints themselves, and a foot goes along with
     its print when that is moved, so a whole step can be drawn with them. like
     says how far each foot is turned the way it is in his stance by then, and
     knee, from 0 up, how much his knees point ahead of him whatever the clip
     does with them, as they have to once a leg swings high. over is for
     someone who is moved by hand altogether: his knees go out over his toes as
     they bend, whatever way the clip has them. on goes down to 0
     to hand him back to the clip little by little. */
  mark() {
    this.push = { hip: V(0, 0, 0).setFromMatrixPosition(this.pelvis.matrixWorld), lean: 0, aloft: true, hold: [1, 1], lift: [0, 0], tip: [0, 0], like: null, knee: 0, over: false, on: 1 };
    return this.legs.map((l) => this.note(l, l.print));
  }

  /* gives the legs back as the clip had them. The mixer leaves alone what has
     not changed since its last frame, so this has to come before it runs */
  undo() {
    for (const l of this.legs) if (l.bent) { l.joints.forEach((b, i) => b.quaternion.copy(l.was[i])); l.bent = false; }
    if (this.leant) { this.pelvis.quaternion.copy(this.upright); this.leant = false; }
    if (this.tilted) { this.hand.quaternion.copy(this.held); this.tilted = false; }
  }

  /* leaves every matrix up to date */
  plant() {
    const { rig } = this;
    this.undo();
    rig.position.set(0, this.stand ?? 0, 0);
    rig.parent.updateMatrixWorld(true);
    if (this.stand === null) return;
    this.rest.setFromMatrixPosition(this.pelvis.matrixWorld);
    if (this.push) this.reach(); else this.settle();
    let moved = this.tilt(CLEAR);
    // a stretched arm turns his hand a little otherwise than it was told to, so look again
    for (let k = 0; moved && k < 2; k++) { rig.parent.updateMatrixWorld(true); if (!this.tilt(CLEAR - 0.001)) break; }
    for (const l of this.legs) moved = this.bend(l) || moved;
    if (moved) rig.parent.updateMatrixWorld(true);
  }

  settle() {
    const { rig } = this;
    // some clips hold him a few fingers' breadth up. Let him down, unless he is really leaving the ground, or has fallen on it
    const { smoothstep } = THREE.MathUtils, over = Math.max(0, this.lowest()), hip = this.legs[0].joints[0].matrixWorld.elements[13] - this.floor;
    const down = Math.min(this.stand, over * (1 - smoothstep(over, 0.07, 0.2)) * smoothstep(hip, 0.25, 0.5));
    if (down > 0) { rig.position.y -= down; rig.parent.updateMatrixWorld(true); }
  }

  /* puts his hips and his feet where push has them */
  reach() {
    const { rig, push } = this, root = rig.parent;
    this.upright.copy(this.pelvis.quaternion); this.leant = true;
    hips.setFromRotationMatrix(m.multiplyMatrices(toRig.copy(rig.matrixWorld).invert(), this.pelvis.parent.matrixWorld));
    this.pelvis.quaternion.premultiply(hips).premultiply(turn.setFromAxisAngle(X, push.lean)).premultiply(hips.invert());
    root.worldToLocal(to.copy(push.hip)); root.worldToLocal(t.copy(this.rest));
    rig.position.add(to.sub(t));
    root.updateMatrixWorld(true);
    root.localToWorld(drift.copy(this.stood)).sub(push.hip).multiplyScalar(push.aloft ? -1 : 0).setY(0);
    this.legs.forEach((l, i) => {
      const { print, own, at: [h, k, a], turns } = l, hold = push.hold[i], still = push.like ? 1 - push.like[i] : hold;
      this.read(l);
      turn.setFromAxisAngle(X, push.tip[i]);
      const over = (stands) => to.applyMatrix4(toRig).add(t.copy(stands).applyQuaternion(turn));   // the ankle, for a ball that is at to
      root.localToWorld(to.copy(own.ball)).add(drift).y += push.lift[i];
      here.copy(over(own.ankle));
      to.copy(print.ball);
      over(ankle.lerpVectors(own.ankle, print.ankle, push.like ? still : 1)).sub(h);
      const whole = h.distanceTo(k) + k.distanceTo(a), far = to.length() / whole;
      // a knee that comes out straight all at once is seen to snap, so the last of the way is given out slowly
      if (push.like && far > 0.92) to.setLength(whole * (0.995 - 0.075 * Math.exp((0.92 - far) / 0.075)));
      to.clampLength(0, whole * 0.995).add(h);
      to.lerpVectors(here, to, hold);
      turns[2].slerpQuaternions(own.foot, print.foot, still).premultiply(turn);
      turns[3].slerpQuaternions(own.toe, print.toe, still).premultiply(turn);
      tread.copy(ankle).setY(0).normalize().negate();
      if (tread.x * (i ? -1 : 1) < 0) tread.x *= 0.5;      // a foot that is turned in does not have to take the knee all the way in with it
      this.fold(l, push.knee, push.over ? tread : null);
      if (push.on < 1) l.joints.forEach((b, i) => b.quaternion.slerp(l.was[i], 1 - push.on));
    });
    if (push.on < 1) { rig.position.lerp(here.set(0, this.stand, 0), 1 - push.on); this.pelvis.quaternion.slerp(this.upright, 1 - push.on); }
    root.updateMatrixWorld(true);
  }

  /* The next two work in the rig's own space, where nothing is stretched.
     read() finds where a leg's joints are and how they are turned */
  read(l) {
    toRig.copy(this.rig.matrixWorld).invert();
    l.joints.forEach((b, i) => { m.multiplyMatrices(toRig, b.matrixWorld); l.at[i].setFromMatrixPosition(m); l.turns[i].setFromRotationMatrix(m); if (!l.bent) l.was[i].copy(b.quaternion); });
    l.bent = true;
  }

  /* and fold() bends it so that the ankle comes to to. The hip stays where it
     is, so the knee can only be in one place that is still in front. further
     turns it more to the front than the clip has it. toes: which way his foot
     points. With that, the knee goes out over it by as much as the leg is bent
     more than the clip has it, and never in toward the other one */
  fold({ joints, turns, at: [h, k, a] }, further = 0, toes = null) {
    const thigh = h.distanceTo(k), shin = k.distanceTo(a);
    hips.setFromRotationMatrix(m.multiplyMatrices(toRig, joints[0].parent.matrixWorld));
    dir.subVectors(to, h);
    const far = Math.min(thigh + shin - 1e-4, Math.max(Math.abs(thigh - shin) + 1e-4, dir.length()));
    dir.normalize();
    const on = (thigh * thigh + far * far - shin * shin) / (2 * far), out = Math.sqrt(Math.max(0, thigh * thigh - on * on));
    pole.subVectors(k, h);
    if (toes) {
      const was = t.subVectors(a, h).normalize();
      pole.addScaledVector(was, -pole.dot(was)).applyQuaternion(turn.setFromUnitVectors(was, dir));      // his knee as he had it, gone round with the leg
      pole.addScaledVector(toes.addScaledVector(dir, -toes.dot(dir)).normalize(), Math.max(0, out - pole.length()));
    } else pole.addScaledVector(Z, further);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    knee.copy(h).addScaledVector(dir, on).addScaledVector(pole, out);
    turns[0].premultiply(turn.setFromUnitVectors(k.clone().sub(h).normalize(), t.subVectors(knee, h).normalize()));
    turns[1].premultiply(turn.setFromUnitVectors(a.clone().sub(k).normalize(), t.subVectors(to, knee).normalize()));
    joints.forEach((b, i) => b.quaternion.copy(i ? turns[i - 1] : hips).invert().multiply(turns[i]));
  }

  /* lifts a foot out of the floor */
  bend(l) {
    const { joints, heel, toes, turns, at } = l, [, , foot, ball] = joints, { rig } = this;
    let lift = Math.max(0, -this.clear(foot, heel)), flex = 0;
    if (!lift && this.clear(ball, toes) >= 0) return false;

    this.read(l);

    // the toes first, as far as they go, and the leg takes up what is left
    const tall = rig.scale.y, ground = this.under ? Math.max(...toes.map((p) => { t.copy(p).applyMatrix4(ball.matrixWorld); return this.under(t.x, t.z); })) : this.floor, floor = (ground - rig.matrixWorld.elements[13] - lift) / tall;
    side.copy(l.across).applyQuaternion(turns[3]);
    const clear = (by) => { turn.setFromAxisAngle(side, by).multiply(turns[3]); let y = Infinity; for (const p of toes) y = Math.min(y, t.copy(p).applyQuaternion(turn).y); return y + at[3].y - floor; };
    if (clear(0) < 0) {
      let lo = 0; flex = FLEX;
      if (clear(FLEX) > 0) for (let i = 0; i < 12; i++) { const half = (lo + flex) / 2; if (clear(half) < 0) lo = half; else flex = half; }
      else lift -= clear(FLEX) * tall;
    }

    to.copy(at[2]); to.y += lift / tall;
    turns[3].premultiply(turn.setFromAxisAngle(side, flex));
    this.fold(l);
    return true;
  }

  /* turns the hand until the lowest point of what it holds is clear */
  tilt(least) {
    if (Math.min(...this.arms.map(([o, points]) => this.low(o, points))) >= least) return false;
    const { hand, rig } = this, points = [], [h] = this.legs[0].at, floor = (CLEAR + this.floor - rig.matrixWorld.elements[13]) / rig.scale.y;
    toRig.copy(rig.matrixWorld).invert();
    h.setFromMatrixPosition(m.multiplyMatrices(toRig, hand.matrixWorld));
    const now = Q().setFromRotationMatrix(m), arm = Q().setFromRotationMatrix(m.multiplyMatrices(toRig, hand.parent.matrixWorld));
    for (const [o, ps] of this.arms) { m.multiplyMatrices(toRig, o.matrixWorld); for (const p of ps) points.push(p.clone().applyMatrix4(m).sub(h)); }
    if (!this.tilted) this.held.copy(hand.quaternion);
    this.tilted = true;
    // lifting one point can put another lowest, so go round again
    for (let k = 0; k < 4; k++) {
      const p = points.reduce((a, b) => (b.y < a.y ? b : a)), l = p.length(), want = floor - h.y;
      if (p.y >= want - 1e-4) break;
      side.set(-p.z, 0, p.x).normalize();
      turn.setFromAxisAngle(side, Math.asin(Math.min(1, Math.max(-1, want / l))) - Math.asin(Math.max(-1, p.y / l)));
      for (const q of points) q.applyQuaternion(turn);
      now.premultiply(turn);
    }
    hand.quaternion.copy(arm.invert().multiply(now));
    return true;
  }
}
