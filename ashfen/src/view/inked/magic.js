/* how the arms of someone go who works with light and not with an edge: Ilya,
   who throws fire, and Mira, who heals. Poses for Fighter.hold(), and when
   they are in each of them, in seconds. moves.js plays them and has the
   light that goes with them. */

import * as THREE from "three";
import { RISE } from "../../remake/fighter.js";
import { tracks } from "../../remake/track.js";

const V = () => new THREE.Vector3(), { clamp, lerp, smoothstep } = THREE.MathUtils;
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

/* Her staff is in the right hand, and the left one is open. She draws the staff back to her side, upright, while the light comes together in its stone and
   she looks down into her palm; it goes up over her shoulder, and as she steps toward them it comes over and forward, with the light leaving it at the
   end of that, and the open hand goes out with it. Then she lets both sink while she watches it go. The staff is out to the side of her or ahead of
   her all the way, for a lens that is on that side of her has to see her face */
export const staff = ([ru, rf, blade], [lu, lf, thumb]) => ({ twist: 0, l: { upper: lu, fore: lf, thumb }, r: { upper: ru, fore: rf, blade, edge: [0, -blade[2], blade[1]] } });
const STAND = staff([[0.45, -1, 0.2], [0.3, 0.1, 1], [0.06, 1, 0.04]], [[0.35, -1, 0], [-0.3, -0.35, 0.9], [-0.3, 1, 0]]);
const DRAWN = staff([[0.8, -0.6, 0], [0.55, 0.4, 0.6], [0.2, 1, -0.25]], [[0.35, -1, 0.35], [-0.5, 0.2, 0.9], [0.6, 0.9, 0.2]]);
const OVER = staff([[0.75, 0.3, 0.15], [0.15, 1, 0.3], [0.12, 1, -0.12]], [[0.4, -0.85, 0.55], [-0.35, 0.3, 1], [0.9, 0.6, 0]]);
const SENT = staff([[0.3, -0.2, 1], [0.1, 0.22, 1], [0, 0.9, 0.42]], [[0.3, -0.45, 1], [0.1, 0.22, 1], [1, 0.25, 0]]);
const SUNK = staff([[0.35, -0.42, 1], [0.12, -0.18, 1], [-0.02, 0.74, 0.68]], [[0.5, -0.5, 0.9], [0.35, 0.05, 1], [1, 0.4, 0]]);
export const AHEAD = [[0.55, -0.8, 0.55], [0.3, 0.15, 1], [0.08, 1, 0.1]];      // it stands before her, clear of her face for whoever sees her from that side
const WATCH = staff(AHEAD, [[0.45, -0.8, 0.6], [0.1, -0.12, 1], [0.8, 0.7, 0]]);
/* send: when the light leaves the stone. there: when it is with whoever it is meant for. lands: when it is on the ground at their feet. trails: how long it is, in seconds. body: what goes on under that, see Planted.begin() */
export const MEND = {
  send: 0.88, there: 1.36, lands: 1.84, trails: 0.34, down: 2.85,
  at: tracks([[0, STAND], [0.34, DRAWN], [0.6, OVER], [0.88, SENT], [1.12, SUNK], [1.75, WATCH], [2.2, WATCH], [2.85, STAND]]),
  body: {
    chest: [[0, [-0.78, 0.2, 0]], [0.34, [-1.05, -0.04, 0.04]], [0.6, [-0.85, -0.12, 0.02]], [0.88, [-0.3, 0.12, 0]], [1.12, [-0.22, 0.18, 0]], [1.75, [-0.42, 0.06, 0]], [2.3, [-0.6, 0.1, 0]], [2.8, [-0.78, 0.2, 0]]],
    look: [[0, [0, 0, 0]], [0.3, [0.08, 0.22, -0.04]], [0.6, [0.16, 0, 0]], [0.88, [0.2, -0.02, 0]], [1.3, [0.2, 0.04, -0.06]], [2.3, [0.14, 0.03, -0.05]], [2.8, [0, 0, 0]]],
    rises: [[0, 0], [0.3, 1], [2.3, 1], [2.8, 0]],
    pelvis: [[0, [0, 0, 0]], [0.34, [0, -0.1, -0.03]], [0.6, [-0.04, 0, 0]], [0.88, [0.02, 0.32, 0]], [1.12, [0.03, 0.36, 0]], [1.75, [0, 0.22, 0]], [2.3, [0, 0.1, 0]], [2.8, [0, 0, 0]]],
    hips: [[0, 0, 0], [0.32, -0.055, -0.035], [0.58, -0.01, 0.035], [0.88, 0.13, -0.03], [1.1, 0.165, -0.06], [1.75, 0.12, -0.02], [2.2, 0.1, -0.015], [2.78, 0, 0]],
    feet: [[[0.3, 0.86, 0, 0, 0, 0.45], [0.86, 2.3, 0, 0, 0, 0.4]], [[0.3, 0.64, 0, 0, 0, 0.4], [0.64, 0.92, 0.23, 0, 0.07, 0.1], [2.24, 2.6, 0, 0, 0.05, 0.25]]],
  },
};

/* The way that light takes: from the stone, 0, over in an arc to whoever is hurt, 1, past the far side of their head, and down round them to the ground, 2. It is in three
   strands that keep loosely together, and place(q, n, t, out) says where so much of the way is for one of them. way: from her to them, near: to the lens.
   wide: how much room they need all round, against a man in a fight */
const TURNS = 1.5, FULL = Math.PI * 2;
export function pours({ stone, way, near, feet, tall, wide = 1 }) {
  const over = V(), down = V(), out = V(), round = (s) => lerp(0.31, 0.5, s) * wide, falls = tall / (TURNS * FULL * round(0));
  return (q, n, t, at) => {
    const s = clamp(q - 1, 0, 1), turn = s * TURNS * FULL - Math.PI / 2;
    out.copy(way).multiplyScalar(Math.cos(turn)).addScaledVector(near, Math.sin(turn));
    at.copy(feet).addScaledVector(out, round(s)).y += 0.02 + tall * (1 - s);
    if (q < 1) {      // it comes in the way it will go on
      const r = 1 - q;
      over.copy(stone).addScaledVector(way, 0.45).y += 0.5; down.copy(at).addScaledVector(way, -0.95).y += 0.95 * falls;
      at.multiplyScalar(q * q * q).addScaledVector(stone, r * r * r).addScaledVector(over, 3 * r * r * q).addScaledVector(down, 3 * r * q * q);
    }
    if (n) { const open = 0.085 * smoothstep(q, 0, 0.5) * (1 - 0.8 * smoothstep(q, 1.6, 2)), a = n * 2.4 + q * 7 - t * 5; at.addScaledVector(out, open * Math.sin(a)).y += open * Math.cos(a); }
    return at;
  };
}

/* the ways an upper arm and a forearm have to point for a hand to be at a place in the world. The elbow stays down and out, or goes where it is told, as [out to that side, up, ahead] */
const S = V(), E = V(), H = V(), dir = V(), pole = V(), q = new THREE.Quaternion();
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
