/* What he holds has a weight. His pose says where his hands ought to be, and
   without this they are there at once, as if a shield were made of paper.

   So each of the two is a mass on a spring that hangs from the place where
   that hand should be. When he throws himself forward it stays behind, when
   he comes to a stop it goes on, when he lands it sinks, and then it swings
   out. How far it is off is measured in the world, so it does not matter what
   moves him: a blow, a step, his own shoulders or a pose. His arm gives by
   that much, from the shoulder and in the elbow. A long thing does not like to
   be turned either, so the same goes for which way it lies in his fist. */

import * as THREE from "three";
import { bearing } from "./bearing.js";

const { clamp } = THREE.MathUtils, V = () => new THREE.Vector3();
const STEP = 1 / 240, JUMP = 0.6;      // seconds, and how far a hand may get in one frame before it counts as put somewhere else, metres
const root = new THREE.Quaternion(), held = new THREE.Quaternion(), now = new THREE.Quaternion(), above = new THREE.Quaternion(), turn = new THREE.Quaternion(), arm = V(), to = V(), axis = V(), upper = V(), fore = V(), shoulder = V(), elbow = V(), hand = V();

/* a turn as the way it goes round, as long as it is far, radians */
const about = (q, out) => { const l = Math.hypot(q.x, q.y, q.z) * (q.w < 0 ? -1 : 1); return out.set(q.x, q.y, q.z).multiplyScalar(Math.abs(l) < 1e-6 ? 0 : (2 * Math.atan2(Math.abs(l), Math.abs(q.w))) / l); };

/* own: for each hand that holds something heavy, { quick, tame, most, firm }. quick: how fast it swings, in radians a second, less is heavier.
   tame: how soon that dies down, 1 is without swinging at all. most: how far off it gets at the most, metres.
   firm: how much of its tilt his fist holds against, from 0 to 1. round: how quickly it swings when it is turned, and far: how far off it gets then, radians */
export class Heft {
  constructor(f, own) {
    this.f = f;
    this.on = false;      // only in a fight. On the map nobody would see it
    this.arms = Object.entries(own).map(([side, how]) => ({ side, ...how, off: V(), pace: V(), was: V(), went: V(), laid: V(), known: false, tilt: V(), spin: V(), lay: new THREE.Quaternion(), spun: V(), layed: new THREE.Quaternion() }));
  }

  get swings() { return this.on || this.arms.some((a) => a.known); }

  /* how far each of them is behind by now. Goes by where his hands were drawn the last time, less what was added to them */
  feel(dt) {
    if (dt < 1e-4) return;
    for (const a of this.arms) {
      const bone = this.f.bones[`hand_${a.side}`], at = this.f.point(`hand_${a.side}`, hand).sub(a.laid), far = at.distanceTo(a.was), lies = bearing(bone, now).premultiply(held.copy(a.layed).invert());
      if (!a.known || far > JUMP) { for (const v of [a.off, a.pace, a.went, a.tilt, a.spin, a.spun]) v.set(0, 0, 0); a.known = this.on; a.was.copy(at); a.lay.copy(lies); continue; }
      /* what the hand does all at once at the start of a frame, the mass has to make up for on its spring */
      const goes = to.subVectors(at, a.was).divideScalar(dt), tame = this.on ? a.tame : 1;
      const rolls = about(above.copy(lies).multiply(held.copy(a.lay).invert()), axis).divideScalar(dt);
      if (this.on) { a.pace.add(a.went).sub(goes); a.spin.add(a.spun).sub(rolls); } else if (a.off.length() + a.pace.length() + a.tilt.length() + a.spin.length() < 0.004) a.known = false;      // and out of it, what there still is dies down
      a.went.copy(goes); a.was.copy(at); a.spun.copy(rolls); a.lay.copy(lies);
      for (let left = dt; left > 0; left -= STEP) {
        const h = Math.min(STEP, left);
        a.pace.addScaledVector(a.off, -a.quick * a.quick * h).multiplyScalar(Math.exp(-2 * tame * a.quick * h));
        a.off.addScaledVector(a.pace, h);
        a.spin.addScaledVector(a.tilt, -a.round * a.round * h).multiplyScalar(Math.exp(-2 * tame * a.round * h));
        a.tilt.addScaledVector(a.spin, h);
      }
    }
  }

  /* and his arms give by that much. free: how much of it there is for his left and his right one, for a hand that has to be right where it is */
  lay(free) {
    const { f } = this, { bones } = f, turned = root.copy(f.root.quaternion).invert();
    for (const a of this.arms) {
      const [u, l, h] = ["upperarm", "lowerarm", "hand"].map((n) => `${n}_${a.side}`), k = free[a.side] ?? 1, far = a.off.length();
      a.laid.set(0, 0, 0); a.layed.identity();
      if ((far < 1e-4 && a.tilt.length() < 1e-4) || k < 1e-3) continue;
      bones[h].updateWorldMatrix(true, false);
      f.point(u, shoulder); f.point(l, elbow); f.point(h, hand); a.laid.copy(hand); bearing(bones[h], held);
      upper.subVectors(elbow, shoulder); fore.subVectors(hand, elbow); arm.subVectors(hand, shoulder);
      const long = arm.length(), want = to.copy(a.off).multiplyScalar(far && (k * Math.tanh(far / a.most) * a.most) / far).add(arm), folds = axis.crossVectors(upper, fore).length();
      // what is nearer or further his elbow takes
      if (folds > 1e-3) {
        f.bend(bones[l], axis.divideScalar(folds).applyQuaternion(turned), clamp((long - want.length()) * long / folds, -0.45, 0.45));
        bones[h].updateWorldMatrix(true, false);
        arm.subVectors(f.point(h, hand), shoulder);
      }
      // and the rest is in his shoulder
      const turns = axis.crossVectors(arm, want).length();
      if (turns > 1e-6) f.bend(bones[u], axis.divideScalar(turns).applyQuaternion(turned), arm.angleTo(want));
      // his fist keeps it from tipping over with the arm, as far as he can
      bones[h].updateWorldMatrix(true, false);
      f.held.push([bones[h], bones[h].quaternion.clone()]);
      const off = a.tilt.length();
      bearing(bones[h], now).slerp(held, a.firm); if (off > 1e-4) now.premultiply(turn.setFromAxisAngle(axis.copy(a.tilt).divideScalar(off), k * Math.tanh(off / a.far) * a.far));
      a.layed.copy(now).multiply(held.invert());
      bones[h].quaternion.copy(bearing(bones[h].parent, above).invert().multiply(now));
      bones[h].updateWorldMatrix(true, false);
      a.laid.subVectors(f.point(h, hand), a.laid);
    }
  }
}
