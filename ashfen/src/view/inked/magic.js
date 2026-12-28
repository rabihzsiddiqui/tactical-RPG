/* how the arms of someone go who works with light and not with an edge: Ilya,
   who throws fire, and Mira, who heals. Poses for Fighter.hold(), and when
   they are in each of them, in seconds. moves.js plays them and has the
   light that goes with them. */

import * as THREE from "three";
import { RISE } from "../../remake/fighter.js";
import { tracks } from "../../remake/track.js";

const GLARE = 0.66;      // seconds a critical close-up lasts once she has looked up, as in moves.js

/* her branch is in the left hand and the right one is open. lean: how far she
   bends forward. touch: how far that hand has gone to the coal, wherever it is */
const fire = (twist, lean, [lu, lf, blade], [ru, rf, thumb], touch = 0) => ({ twist, lean, touch, l: { upper: lu, fore: lf, blade, edge: [0, -blade[2], blade[1]] }, r: { upper: ru, fore: rf, thumb } });
const REST = fire(0, 0, [[0.42, -1, 0.4], [0.12, 0.2, 1], [0.14, 1, 0.2]], [[0.45, -1, -0.1], [0.28, -0.75, 0.7], [-0.4, 0.6, 0.5]]);
const REACH = fire(0.12, -0.03, [[0.3, -1, 0.5], [-0.2, 0.05, 1], [-0.42, 1, 0.12]], [[0.2, -0.2, 1], [-0.3, 0.9, 0.5], [-0.3, 0.3, -1]], 0.6);
const TAKE = fire(0.18, 0.02, [[0.3, -1, 0.55], [-0.25, 0.05, 1], [-0.5, 1, 0.1]], [[0.2, 0, 1], [-0.3, 1, 0.5], [-0.3, 0.3, -1]], 1);
const DRAW = fire(-0.25, -0.04, [[0.25, -0.65, 1], [-0.1, 0.15, 1], [0, 1, 0.25]], [[0.8, -0.9, 0.3], [0.55, 0, 0.9], [-0.6, 0.7, -0.3]]);
const WIND = fire(-0.62, -0.1, [[0.12, -0.3, 1], [-0.05, 0.12, 1], [0.1, 1, 0.42]], [[1, 0.02, -0.55], [0.35, 1, -0.25], [-0.6, 0.3, -0.7]]);
const THROW = fire(0.42, 0.16, [[0.6, -0.8, 0.2], [0.35, 0, 1], [0.35, 1, 0.1]], [[0.12, 0.2, 1], [-0.05, 0.1, 1], [-0.9, 0.4, 0]]);
const AFTER = fire(0.6, 0.2, [[0.8, -0.85, -0.25], [0.55, -0.05, 0.8], [0.45, 1, 0]], [[-0.12, -0.12, 1], [-0.25, -0.3, 1], [-0.9, 0.1, 0]]);
const CUP = fire(-0.1, 0.02, [[0.6, -1, -0.35], [0.4, -0.5, 0.5], [0.45, 1, -0.55]], [[0.3, -1, 0.3], [-0.35, 0.12, 1], [-0.7, 0.3, -0.5]]);      // before her, where she looks down into it

/* and for a second one straight after the first: from where that has left it, her arm folds in front of her, low enough for the fire to stay out of her face, and flings it out backhanded */
const FOLD = fire(0.82, 0.08, [[0.85, -0.75, -0.4], [0.6, -0.1, 0.6], [0.45, 1, 0]], [[-0.12, -0.9, 0.75], [-0.75, -0.02, 0.65], [0.1, 1, 0.1]]);
const FLING = fire(-0.08, 0.17, [[0.6, -0.8, 0.2], [0.35, 0, 1], [0.35, 1, 0.1]], [[0.3, 0, 1], [0.08, 0.12, 1], [0.1, 1, -0.1]]);
const WIDE = fire(-0.42, 0.12, [[0.45, -0.8, 0.5], [0.1, 0, 1], [0.25, 1, 0.2]], [[0.9, -0.02, 0.5], [0.8, 0.05, 0.6], [0, 1, 0]]);

/* take: when the flame comes over into her hand. loose: when it leaves that. down: when her arms are at rest again. second: when another one
   leaves it, in a cast that is two */
const spell = (take, loose, down, at) => ({ take, loose, down, at: tracks(at) });
const NEXT = 0.62;      // how soon after the first that is, seconds
const both = (take, loose, at) => ({ ...spell(take, loose, loose + NEXT + 1.14, [...at, [loose, THROW], [loose + 0.17, AFTER], [loose + 0.38, FOLD], [loose + 0.48, FOLD], [loose + NEXT, FLING], [loose + NEXT + 0.2, WIDE], [loose + NEXT + 0.54, WIDE], [loose + NEXT + 1.14, REST]]), second: loose + NEXT });
export const CAST = {
  first: spell(0.52, 1.14, 2.3, [[0, REST], [0.34, REACH], [0.52, TAKE], [0.7, DRAW], [1.0, WIND], [1.14, THROW], [1.36, AFTER], [1.7, AFTER], [2.3, REST]]),
  again: spell(0.42, 0.96, 2.1, [[0, REST], [0.26, REACH], [0.42, TAKE], [0.58, DRAW], [0.83, WIND], [0.96, THROW], [1.18, AFTER], [1.5, AFTER], [2.1, REST]]),
  crit: spell(0.12, RISE + GLARE + 0.36, RISE + GLARE + 1.6, [[0, CUP], [RISE + GLARE, CUP], [RISE + GLARE + 0.22, WIND], [RISE + GLARE + 0.36, THROW], [RISE + GLARE + 0.58, AFTER], [RISE + GLARE + 0.95, AFTER], [RISE + GLARE + 1.6, REST]]),
  twin: both(0.52, 1.14, [[0, REST], [0.34, REACH], [0.52, TAKE], [0.7, DRAW], [1.0, WIND]]),
  critTwin: both(0.12, RISE + GLARE + 0.36, [[0, CUP], [RISE + GLARE, CUP], [RISE + GLARE + 0.22, WIND]]),
};

/* her staff is in the right hand, and the left one goes out to whoever she heals */
const staff = (twist, lean, [ru, rf, blade], [lu, lf, thumb]) => ({ twist, lean, l: { upper: lu, fore: lf, thumb }, r: { upper: ru, fore: rf, blade, edge: [0, -blade[2], blade[1]] } });
const STAND = staff(0, 0, [[0.45, -1, 0.2], [0.3, 0.1, 1], [0.06, 1, 0.04]], [[0.35, -1, 0], [-0.3, -0.35, 0.9], [-0.3, 1, 0]]);
const LIFT = staff(-0.15, -0.05, [[0.7, -0.3, 0.7], [0.25, 0.85, 0.7], [0.08, 1, 0.02]], [[0.45, -0.9, 0.4], [-0.35, 0.5, 0.8], [-0.4, 0.8, -0.3]]);
const HIGH = staff(-0.2, -0.08, [[0.6, 0.45, 0.8], [0.12, 1, 0.35], [0.05, 1, 0.08]], [[0.5, -0.6, 0.7], [-0.15, 0.45, 1], [-0.5, 0.8, 0]]);
const SEND = staff(0.18, 0.07, [[0.55, 0.3, 1], [0.2, 0.55, 1], [0.12, 1, 0.5]], [[0.3, -0.35, 1], [0, 0.12, 1], [-0.3, 1, -0.2]]);
const GIVE = staff(0.14, 0.05, [[0.55, 0.18, 1], [0.2, 0.5, 1], [0.12, 1, 0.45]], [[0.32, -0.42, 1], [0.02, 0.05, 1], [-0.3, 1, -0.2]]);
/* send: when the light leaves the stone. there: when it is with whoever it is meant for */
export const MEND = { send: 0.95, there: 1.42, down: 2.9, at: tracks([[0, STAND], [0.4, LIFT], [0.74, HIGH], [0.98, SEND], [1.6, GIVE], [2.2, GIVE], [2.9, STAND]]) };

/* the ways an upper arm and a forearm have to point for a hand to be at a place in the world. The elbow stays down and out, or goes where it is told, as [out to that side, up, ahead] */
const V = () => new THREE.Vector3(), S = V(), E = V(), H = V(), dir = V(), pole = V(), q = new THREE.Quaternion();
export function touch(f, to, side = "r", elbow = [0.7, -1, 0]) {
  const out = side === "l" ? 1 : -1;
  f.point(`upperarm_${side}`, S); f.point(`lowerarm_${side}`, E); f.point(`hand_${side}`, H);
  const one = S.distanceTo(E), two = E.distanceTo(H) + 0.075;      // to the palm and not to the wrist
  dir.subVectors(to, S); const far = Math.min(dir.length(), (one + two) * 0.995); dir.normalize();
  const along = (one * one - two * two + far * far) / (2 * far), off = Math.sqrt(Math.max(0, one * one - along * along));
  q.copy(f.root.quaternion); pole.set(elbow[0] * out, elbow[1], elbow[2]).applyQuaternion(q); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
  E.copy(S).addScaledVector(dir, along).addScaledVector(pole, off); H.copy(S).addScaledVector(dir, far);
  q.invert();
  const own = (v) => { v.normalize().applyQuaternion(q); return [out * v.x, v.y, v.z]; };
  return { upper: own(pole.subVectors(E, S)), fore: own(dir.subVectors(H, E)) };
}
