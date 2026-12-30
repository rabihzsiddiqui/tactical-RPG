/* how somebody stands who has less than half of his life left. Everyone has
   a way of his own to be worn out, on the map and in a fight: see WORN.

   Each of them is a clip like any other, "Worn", laid over the way he stands
   when he is well: his feet stay exactly where they are in that, his knees
   give, his back goes down, and he fights for breath. So whatever comes next,
   a blow, a walk or a guard, finds his feet in their places. It is all worked
   out while the game loads, and costs nothing afterwards, but for those who
   lean on something on a slope or on steps, see Prop. idle.js puts it together,
   figure.js says when he stands like that. He does not get up into his guard
   for a blow first, neither for his own nor for one that is coming at him: all
   of that begins in the way he stands here, see hunch in rooted.js. His head,
   and the face that goes with it, are in fighter.js, see wilts(). */

import * as THREE from "three";
import { fingers } from "../../remake/robes.js";

/* whether somebody is as far gone as that */
export const weary = ({ hp, maxHp }) => hp > 0 && hp * 2 < maxHp;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const wave = (s, n = 1, late = 0) => Math.sin((s * n - late) * Math.PI * 2);
/* a breath, n of them to a round, from 0, when there is none left in him, to 1: in with a jerk, and slowly out again */
const IN = 0.38;
const pant = (s, n, late = 0) => { const t = (((s * n - late) % 1) + 1) % 1; return (1 - Math.cos((t < IN ? t / IN : 1 + (t - IN) / (1 - IN)) * Math.PI)) / 2; };
const ease = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/* something he does once in a round: comes between a and b, stays, and is over between c and d */
const once = (s, a, b, c, d) => ease(a, b, s) * (1 - ease(c, d, s));

/* long: how long a round is, in seconds of the clip, which runs at 0.8 of that.
   hips, and add for what each of his bones does, are as in idle.js, and so is
   knees. bow: how far each of those is bent all the while, to which add comes.
   shrug: how far his shoulders are pulled up and how far forward, radians.
   hangs: how far his head hangs, from 0, where he looks at whoever is opposite,
   to 1, where he looks at the ground.

   arms: every way is [out to that side, up, ahead], as in hold() in fighter.js.
   An arm is one of these:
     upper, fore       which way the two halves of it point. It goes with his
                       chest from there, and breathes with it
     on, elbow         the bone his hand lies on, and where from there the hollow
                       of it is, [to his left, up, ahead]; and which way the elbow
                       points. fingers and thumb go by that bone as well. curl:
                       how far it closes on what is under it, see fingers() in robes.js
     stands, elbow     what he holds stands on the ground, that far out and ahead
                       of him, and he leans on it. head: on its head, and not on
                       its foot
     haft              it has hold of what the other one holds, so far up from
                       there, metres
   blade and edge: which way what he holds points in all that. map and fight:
   what is different there. On the map he does not bow as low, or there is
   nothing to be seen of him from above but his head. more: how many times as
   large as in a fight his movements are, for he is small there */
export const WORN = {
  // bent over the arm he presses to his side, with his sword trailing. Every so often he gets his head up and looks at them
  kaelen: {
    long: 4.8,
    hangs: (s) => 0.95 - 0.85 * once(s, 0.4, 0.48, 0.84, 0.95),
    hips: (s) => [-0.03 + 0.014 * wave(s), 0.06, -0.13 - 0.03 * (1 - pant(s, 4))],
    shrug: (s) => [0.1 + 0.18 * pant(s, 4, 0.04), 0.25],
    bow: { pelvis: [0.2, 0.04, -0.05], spine_01: [0.27, 0.05, -0.09], spine_02: [0.23, 0.05, -0.08], spine_03: [0.18, 0.03, -0.04], neck_01: [0.12, 0, 0.06] },
    add: (s) => {
      const up = once(s, 0.38, 0.48, 0.84, 0.96);
      return {
        pelvis: [0, 0, 0.02 * wave(s)], spine_01: [-0.05 * pant(s, 4) - 0.05 * up, 0, 0.03 * wave(s)], spine_02: [-0.06 * pant(s, 4, 0.03), 0, 0], spine_03: [-0.1 * pant(s, 4, 0.06) - 0.06 * up, 0, 0],
        neck_01: [-0.28 * up + 0.07 * pant(s, 4, 0.12), 0, 0], upperarm_r: [0.05 * pant(s, 4, 0.1), 0, 0], hand_r: [0.06 * pant(s, 4, 0.2), 0, 0],
      };
    },
    arms: {
      l: { on: "spine_02", at: [-0.05, 0.06, 0.13], fingers: [-1, 0.05, -0.35], thumb: [0, 1, 0.1], curl: [0.2, 0.3, 0.2], elbow: [1, -0.6, 0.2] },
      r: { upper: [0.3, -1.02, -0.04], fore: [0.1, -1.05, 0.07], blade: [0.34, -0.75, 0.78], edge: [0.01, -0.7, -0.71] },
    },
    map: {
      hangs: 0.7, hips: (s) => [-0.02 + 0.012 * wave(s), 0.045, -0.09 - 0.022 * (1 - pant(s, 4))], bow: { pelvis: [0.08, 0, -0.03], spine_01: [0.12, 0.03, -0.05], spine_02: [0.1, 0.03, -0.04], spine_03: [0.1, 0, 0], neck_01: [0.12, 0, 0.03] },
      arms: {
        l: { on: "spine_02", at: [0.01, 0.03, 0.17], fingers: [-1, 0, -0.15], thumb: [0, 1, 0.1], curl: [0.25, 0.35, 0.25], elbow: [1.15, -0.6, 0.3] },
        r: { upper: [0.87, -1.57, -0.09], fore: [0.58, -1.38, 0.31], blade: [0.14, -0.15, 0.52], edge: [0.13, -0.95, -0.3] },
      },
    },
  },
  // his axe is what keeps him up. He stands propped on it like on a stick, and the whole suit heaves. Its head is up as in his guard: with the head on the
  // ground it went all the way round for every blow and back again
  garrick: {
    long: 5.4,
    hangs: (s) => 0.9 - 0.8 * once(s, 0.56, 0.64, 0.88, 0.97),
    hips: (s) => [-0.05, 0.04, -0.08 - 0.032 * (1 - pant(s, 3))],
    shrug: (s) => [0.08 + 0.2 * pant(s, 3, 0.04), 0.15],
    bow: { pelvis: [0.14, 0, 0.06], spine_01: [0.16, 0, 0.08], spine_02: [0.16, 0, 0.04], spine_03: [0.12, 0, 0], neck_01: [0.15, 0, 0.04] },
    add: (s) => {
      const up = once(s, 0.54, 0.64, 0.88, 0.98);
      return {
        spine_01: [-0.05 * pant(s, 3), 0, 0], spine_02: [-0.07 * pant(s, 3, 0.03), 0, 0], spine_03: [-0.13 * pant(s, 3, 0.06) - 0.06 * up, 0, 0],
        neck_01: [-0.25 * up + 0.09 * pant(s, 3, 0.12), 0, 0], upperarm_l: [0.08 * pant(s, 3, 0.12), 0, 0], lowerarm_l: [0.05 * pant(s, 3, 0.18), 0, 0],
      };
    },
    arms: {
      l: { upper: [0.45, -1, 0.2], fore: [0.32, -1, 0.5], thumb: [-0.5, 0.3, 0.8] },
      r: { stands: [0.42, 0.4], blade: [-0.03, 0.95, 0.55], edge: [0.44, -0.44, 0.78], elbow: [1.41, -0.27, -0.84] },
    },
    map: {
      hangs: 0.6, bow: { pelvis: [0.06, 0, 0.04], spine_01: [0.08, 0, 0.06], spine_02: [0.08, 0, 0.03], spine_03: [0.06, 0, 0], neck_01: [0.05, 0, 0] },
      arms: {
        l: { upper: [0.95, -1, 0.08], fore: [0.16, -1, 0.18], thumb: [-0.5, 0.3, 0.8] },
        r: { stands: [0.78, 0.44], blade: [0.67, 0.83, 0.88], edge: [-0.14, -0.67, 0.73], elbow: [0.72, -0.52, -0.89] },
      },
    },
  },
  // hanging on his lance, which he has stood on the ground before him, and the shield drags his other arm down
  bram: {
    long: 5.6,
    hangs: (s) => 0.95 - 0.8 * once(s, 0.56, 0.64, 0.87, 0.97),
    hips: (s) => [-0.03 + 0.012 * wave(s), 0.05, -0.08 - 0.03 * (1 - pant(s, 3))],
    shrug: (s) => [0.08 + 0.18 * pant(s, 3, 0.04), 0.18],
    bow: { pelvis: [0.16, 0, 0.03], spine_01: [0.24, 0, 0.05], spine_02: [0.2, 0, 0.03], spine_03: [0.16, 0, 0], neck_01: [0.18, 0, 0.03] },
    add: (s) => {
      const up = once(s, 0.54, 0.64, 0.87, 0.98);
      return {
        spine_01: [-0.05 * pant(s, 3), 0, 0.02 * wave(s)], spine_02: [-0.06 * pant(s, 3, 0.03), 0, 0], spine_03: [-0.11 * pant(s, 3, 0.06) - 0.06 * up, 0, 0],
        neck_01: [-0.25 * up + 0.08 * pant(s, 3, 0.12), 0, 0], upperarm_l: [0.07 * pant(s, 3, 0.12), 0, 0], lowerarm_l: [0.05 * pant(s, 3, 0.18), 0, 0],
      };
    },
    arms: {
      l: { upper: [0.7, -1, 0.1], fore: [0.2, -0.85, 0.6], thumb: [-0.1, 0.6, 0.8] },
      r: { stands: [0.3, 0.24], blade: [0, 1, 0.12], edge: [0, -0.12, 1], elbow: [1, -0.6, -0.1] },
    },
    map: {
      hangs: 0.6, bow: { pelvis: [0.06, 0, 0.04], spine_01: [0.1, 0, 0.06], spine_02: [0.08, 0, 0.04], spine_03: [0.08, 0, 0], neck_01: [0.06, 0, 0] },
      arms: {
        l: { upper: [0.91, -1, 0.29], fore: [0.02, -0.5, 0.94], thumb: [0, 1, 0.5] },
        r: { stands: [0.69, 0.36], blade: [0.12, 1, 0.02], edge: [0, 0, 1], elbow: [1.05, -0.76, -0.19] },
      },
    },
  },
  // she holds her bow arm, high up where it hurts, and has her weight on the one leg
  nessa: {
    long: 4.4,
    hangs: (s) => 0.85 - 0.75 * once(s, 0.46, 0.53, 0.82, 0.92),
    hips: (s) => [0.035 + 0.014 * wave(s), 0.03, -0.075 - 0.024 * (1 - pant(s, 4))],
    shrug: (s) => [0.14 + 0.16 * pant(s, 4, 0.04), 0.28],
    bow: { pelvis: [0.14, 0, 0.05], spine_01: [0.18, 0.06, -0.05], spine_02: [0.17, 0.08, -0.05], spine_03: [0.16, 0.08, -0.04], neck_01: [0.16, 0, -0.1] },
    add: (s) => {
      const up = once(s, 0.44, 0.53, 0.82, 0.94);
      return {
        spine_01: [-0.05 * pant(s, 4), 0, 0.02 * wave(s)], spine_02: [-0.05 * pant(s, 4, 0.03), 0, 0], spine_03: [-0.09 * pant(s, 4, 0.06) - 0.05 * up, 0, 0],
        neck_01: [-0.25 * up + 0.05 * pant(s, 4, 0.12), 0, 0.05 * wave(s, 1, 0.2)], hand_l: [0.05 * pant(s, 4, 0.2), 0, 0],
      };
    },
    arms: {
      l: { upper: [0.42, -1, 0.2], fore: [0.05, -1, 0.35], blade: [-0.06, 0.45, 0.9], edge: [0, -0.9, 0.45] },
      r: { on: "upperarm_l", at: [-0.07, 0.15, 0.07], fingers: [-0.85, 0.1, -0.45], thumb: [0, -1, 0], curl: [0.5, 0.7, 0.45], elbow: [0.6, -1, 0.3] },
    },
    map: {
      hangs: 0.65, bow: { pelvis: [0.06, 0, 0.04], spine_01: [0.08, 0.05, -0.05], spine_02: [0.08, 0.06, -0.04], spine_03: [0.08, 0.06, -0.03], neck_01: [0.08, 0, -0.08] },
      arms: {
        l: { upper: [0.47, -1.1, 0.28], fore: [0.13, -0.59, 0.41], blade: [-0.08, 0.31, 0.86], edge: [-0.01, -0.94, 0.34] },
        r: { on: "upperarm_l", at: [-0.06, 0.13, 0.08], fingers: [-0.85, 0.1, -0.45], thumb: [0, -1, 0], curl: [0.5, 0.7, 0.45], elbow: [0.6, -1, 0.3] },
      },
    },
  },
  // giddy: she goes slowly round on her feet as if the ground were moving, an arm held tight about her waist
  ilya: {
    long: 6.4,
    hangs: (s) => 0.8 - 0.65 * once(s, 0.52, 0.62, 0.84, 0.95),
    hips: (s) => [0.055 * wave(s, 2), 0.035 + 0.03 * wave(s, 2, 0.25), -0.075 - 0.018 * (1 - pant(s, 5))],
    shrug: (s) => [0.1 + 0.13 * pant(s, 5, 0.04), 0.26],
    bow: { pelvis: [0.12, 0, 0], spine_01: [0.17, 0, 0], spine_02: [0.16, 0, 0], spine_03: [0.14, 0, 0], neck_01: [0.16, 0, 0] },
    add: (s) => {
      const up = once(s, 0.5, 0.62, 0.84, 0.96);
      return {
        pelvis: [0, 0, 0.05 * wave(s, 2)], spine_01: [-0.035 * pant(s, 5) + 0.04 * wave(s, 2, 0.3), 0, -0.11 * wave(s, 2, 0.04)], spine_02: [-0.04 * pant(s, 5, 0.03), 0, 0.05 * wave(s, 2, 0.08)], spine_03: [-0.08 * pant(s, 5, 0.06) - 0.05 * up, 0, 0.07 * wave(s, 2, 0.12)],
        neck_01: [-0.2 * up, 0, 0.16 * wave(s, 2, 0.18)], upperarm_l: [0.06 * wave(s, 2, 0.2), 0, 0], hand_l: [0.08 * wave(s, 2, 0.3), 0, 0],
      };
    },
    arms: {
      l: { upper: [0.37, -0.85, 0.11], fore: [0.43, -1.2, 0.17], blade: [-0.18, -0.55, 0.84], edge: [0.05, -0.84, -0.54] },
      r: { on: "spine_01", at: [0.05, 0.08, 0.13], fingers: [1, 0.1, 0.05], thumb: [0, 1, 0.1], curl: [0.2, 0.3, 0.25], elbow: [1, -0.5, 0.1] },
    },
    map: {
      hangs: 0.65, bow: { pelvis: [0.05, 0, 0], spine_01: [0.08, 0, 0], spine_02: [0.08, 0, 0], spine_03: [0.08, 0, 0], neck_01: [0.08, 0, 0] },
      arms: {
        l: { upper: [0.8, -1.3, 0.22], fore: [0.31, -0.72, 0.16], blade: [-0.02, -0.07, 0.38], edge: [0.01, -0.98, -0.19] },
        r: { on: "spine_01", at: [0.04, 0.08, 0.15], fingers: [1, 0.1, 0.05], thumb: [0, 1, 0.1], curl: [0.2, 0.3, 0.25], elbow: [1, -0.5, 0.1] },
      },
    },
  },
  // both hands on her staff, and what weight there is of her with them
  mira: {
    long: 5.2,
    hangs: (s) => 0.95 - 0.8 * once(s, 0.5, 0.59, 0.82, 0.94),
    hips: (s) => [-0.01 + 0.01 * wave(s), 0.05, -0.1 - 0.024 * (1 - pant(s, 4))],
    shrug: (s) => [0.12 + 0.14 * pant(s, 4, 0.04), 0.3],
    bow: { pelvis: [0.2, 0, 0.02], spine_01: [0.22, 0, 0.02], spine_02: [0.18, 0, 0], spine_03: [0.14, 0, 0], neck_01: [0.16, 0, 0.05] },
    add: (s) => {
      const up = once(s, 0.48, 0.59, 0.82, 0.95);
      return {
        spine_01: [-0.04 * pant(s, 4), 0, 0.02 * wave(s)], spine_02: [-0.05 * pant(s, 4, 0.03), 0, 0], spine_03: [-0.09 * pant(s, 4, 0.06) - 0.05 * up, 0, 0],
        neck_01: [-0.25 * up + 0.05 * pant(s, 4, 0.12), 0, 0.04 * wave(s)],
      };
    },
    arms: {
      l: { haft: 0.1, elbow: [1, -0.8, 0] },
      r: { stands: [0.06, 0.33], blade: [0, 1, -0.02], edge: [0, 0.02, 1], elbow: [1, -0.7, -0.1] },
    },
    map: {
      hangs: 0.6, bow: { pelvis: [0.08, 0, 0], spine_01: [0.1, 0, 0], spine_02: [0.09, 0, 0], spine_03: [0.08, 0, 0], neck_01: [0.05, 0, 0.04] },
      arms: {
        l: { haft: 0.1, elbow: [1, -0.8, 0] },
        r: { stands: [0.08, 0.6], blade: [0, 1, 0.05], edge: [0, -0.05, 1], elbow: [1, -0.7, -0.1] },
      },
    },
  },
  // it is only his spear that keeps him up. His helmet shakes a little, but what he holds must not, or his shield flutters at us on the map
  soldier: {
    long: 4.6,
    hangs: (s) => 0.9 - 0.65 * once(s, 0.45, 0.5, 0.64, 0.72),
    hips: (s) => [-0.04 + 0.0015 * wave(s, 26), 0.03, -0.12 - 0.024 * (1 - pant(s, 4)) - 0.0015 * wave(s, 23)],
    shrug: (s) => [0.2 + 0.09 * pant(s, 4, 0.04), 0.3],
    bow: { pelvis: [0.12, 0, 0.05], spine_01: [0.18, 0, 0.07], spine_02: [0.18, 0, 0.05], spine_03: [0.16, 0, 0.02], neck_01: [0.12, 0, 0] },
    add: (s) => ({
      pelvis: [0, 0.002 * wave(s, 24), 0], spine_01: [-0.022 * pant(s, 4), 0, 0], spine_02: [-0.028 * pant(s, 4, 0.03), 0, 0], spine_03: [-0.055 * pant(s, 4, 0.06), 0, 0],
      neck_01: [0.04 * pant(s, 4, 0.12) - 0.18 * once(s, 0.44, 0.5, 0.64, 0.74), 0.018 * wave(s, 24, 0.1), 0], upperarm_l: [-0.08 * pant(s, 4, 0.04), 0, 0],
    }),
    arms: {
      l: { upper: [0.5, -1, 0.35], fore: [0, -0.45, 1], thumb: [0, 1, 0.4] },
      r: { stands: [0.19, 0.47], blade: [-0.18, 0.57, 0.16], edge: [-0.03, -0.28, 0.96], elbow: [1.35, -0.62, -0.58] },
    },
    map: {
      hangs: 0.6, bow: { pelvis: [0.05, 0, 0.04], spine_01: [0.08, 0, 0.05], spine_02: [0.08, 0, 0.04], spine_03: [0.08, 0, 0], neck_01: [0.04, 0, 0] },
      arms: {
        l: { upper: [0.5, -1, 0.35], fore: [0, -0.45, 1], thumb: [0, 1, 0.4] },
        r: { stands: [0.75, 0.39], blade: [0.22, 1.09, 0.23], edge: [-0.01, -0.2, 0.98], elbow: [0.74, -0.7, -0.53] },
      },
    },
  },
  // he has been hit in the leg. He stands on the other one, with a hand clamped on the wound, and makes no sound
  sniper: {
    long: 5.4,
    hangs: (s) => 0.75 - 0.7 * once(s, 0.4, 0.5, 0.82, 0.93),
    hips: (s) => [0.05, 0.05, -0.12 - 0.02 * (1 - pant(s, 3))],
    shrug: (s) => [0.06 + 0.12 * pant(s, 3, 0.04), 0.2],
    bow: { pelvis: [0.24, 0, 0.06], spine_01: [0.24, 0, 0.08], spine_02: [0.19, 0, 0.06], spine_03: [0.12, 0, 0.02], neck_01: [0.06, 0, -0.06] },
    add: (s) => {
      const up = once(s, 0.38, 0.5, 0.82, 0.94);
      return {
        spine_01: [-0.04 * pant(s, 3), 0, 0], spine_02: [-0.05 * pant(s, 3, 0.03), 0, 0], spine_03: [-0.08 * pant(s, 3, 0.06) - 0.05 * up, 0, 0],
        neck_01: [-0.16 * up + 0.05 * pant(s, 3, 0.12), 0, 0], upperarm_l: [0.04 * pant(s, 3, 0.15), 0, 0],
      };
    },
    arms: {
      l: { upper: [0.5, -1, 0.15], fore: [0.42, -1, 0.4], blade: [-0.27, 0.6, 0.8], edge: [0, -0.8, 0.6] },
      r: { on: "thigh_r", at: [0.01, 0.36, -0.09], fingers: [0.42, 0.72, 0.04], thumb: [1.41, -0.38, -0.15], curl: [0.3, 0.45, 0.35], elbow: [1.27, 0.27, 0.18] },
    },
    map: {
      hangs: 0.6, bow: { pelvis: [0.12, 0, 0.05], spine_01: [0.12, 0, 0.07], spine_02: [0.1, 0, 0.05], spine_03: [0.08, 0, 0], neck_01: [0, 0, -0.04] },
      arms: {
        l: { upper: [0.45, -0.53, 0.1], fore: [0.6, -0.94, 1.28], blade: [-0.08, 0.41, 0.5], edge: [-0.01, -0.77, 0.64] },
        r: { on: "thigh_r", at: [-0.01, 0.34, -0.1], fingers: [0.71, 0.66, 0.11], thumb: [1.58, -0.34, 0.48], curl: [0.3, 0.45, 0.35], elbow: [1.09, -0.02, -0.07] },
      },
    },
  },
  // propped on his sword as if it were a stick, with a hand to his ribs, and he can still laugh about it
  mercenary: {
    long: 5.8,
    hangs: (s) => 0.85 - 0.85 * once(s, 0.48, 0.57, 0.84, 0.95),
    hips: (s) => [-0.06 + 0.012 * wave(s), 0.04, -0.1 - 0.026 * (1 - pant(s, 3))],
    shrug: (s) => [0.05 + 0.15 * pant(s, 3, 0.04), 0.14],
    bow: { pelvis: [0.18, 0, 0.08], spine_01: [0.22, 0, 0.1], spine_02: [0.2, 0, 0.06], spine_03: [0.16, 0, -0.02], neck_01: [0.12, 0, -0.05] },
    add: (s) => {
      const up = once(s, 0.46, 0.57, 0.84, 0.96), ha = Math.sin(ease(0.6, 0.82, s) * Math.PI) * Math.sin(s * Math.PI * 2 * 22);
      return {
        spine_01: [-0.05 * pant(s, 3) - 0.05 * up, 0, 0.02 * wave(s)], spine_02: [-0.05 * pant(s, 3, 0.03) + 0.014 * ha, 0, 0], spine_03: [-0.1 * pant(s, 3, 0.06) - 0.08 * up + 0.026 * ha, 0, 0],
        neck_01: [-0.32 * up + 0.06 * pant(s, 3, 0.12) + 0.035 * ha, 0, 0.12 * up],
      };
    },
    arms: {
      l: { on: "spine_01", at: [0.11, 0.12, 0.14], fingers: [-0.85, -0.1, 0.4], thumb: [0.1, 1, 0.1], curl: [0.2, 0.3, 0.25], elbow: [0.8, -1, -0.3] },
      r: { stands: [0.38, 0.45], head: true, blade: [-0.39, -1.7, 0.08], edge: [0.37, -0.04, 0.93], elbow: [0.78, -0.1, -0.33] },
    },
    map: {
      hangs: 0.6, bow: { pelvis: [0.06, 0, 0.05], spine_01: [0.1, 0, 0.08], spine_02: [0.1, 0, 0.05], spine_03: [0.08, 0, 0], neck_01: [0.05, 0, 0] },
      arms: {
        l: { on: "spine_01", at: [0.11, 0.13, 0.15], fingers: [-0.85, -0.1, 0.4], thumb: [0.1, 1, 0.1], curl: [0.2, 0.3, 0.25], elbow: [0.8, -1, -0.3] },
        r: { stands: [0.76, 0.41], head: true, blade: [-0.49, -1.33, 0.03], edge: [0.16, -0.04, 0.99], elbow: [0.8, -0.09, -0.38] },
      },
    },
  },
  // with a forearm laid across the knee before him, while the axe drags the other arm down. He has done a day's work, and blows like a horse
  doran: {
    long: 5,
    hangs: (s) => 0.85 - 0.8 * once(s, 0.5, 0.58, 0.86, 0.96),
    hips: (s) => [0.03, 0.04, -0.07 - 0.036 * (1 - pant(s, 3))],
    shrug: (s) => [0.08 + 0.22 * pant(s, 3, 0.04), 0.15],
    bow: { pelvis: [0.22, 0, -0.04], spine_01: [0.2, 0, -0.07], spine_02: [0.18, 0, -0.05], spine_03: [0.12, 0, 0], neck_01: [0, 0, 0.05] },
    add: (s) => {
      const up = once(s, 0.48, 0.58, 0.86, 0.97);
      return {
        pelvis: [-0.03 * pant(s, 3), 0, 0], spine_01: [-0.06 * pant(s, 3), 0, 0], spine_02: [-0.07 * pant(s, 3, 0.03), 0, 0], spine_03: [-0.12 * pant(s, 3, 0.06) - 0.05 * up, 0, 0],
        neck_01: [-0.2 * up + 0.09 * pant(s, 3, 0.12), 0, 0], upperarm_r: [0.07 * pant(s, 3, 0.12), 0, 0], hand_r: [0.06 * pant(s, 3, 0.2), 0, 0],
      };
    },
    arms: {
      l: { on: "thigh_l", at: [-0.21, 0.41, -0.18], fingers: [-0.98, 0.33, -0.08], thumb: [-0.26, -0.92, -0.16], curl: [0.4, 0.55, 0.45], elbow: [0.5, -1, 0.1] },
      r: { upper: [0.37, -0.68, -0.18], fore: [0.03, -0.7, 0], blade: [0.14, -0.65, 0.73], edge: [-0.17, -0.75, -0.64] },
    },
    map: {
      hangs: 0.6, bow: { pelvis: [0.12, 0, -0.03], spine_01: [0.12, 0, -0.05], spine_02: [0.1, 0, -0.03], spine_03: [0.1, 0, 0], neck_01: [-0.04, 0, 0.03] },
      arms: {
        l: { on: "thigh_l", at: [-0.01, 0.49, -0.15], fingers: [-0.45, 0.98, 0.2], thumb: [-0.99, -0.39, -0.01], curl: [0.4, 0.5, 0.35], elbow: [1.36, 0.06, -0.19] },
        r: { upper: [0.86, -1.36, -0.16], fore: [0.38, -1.24, 0.05], blade: [0.28, -0.34, 1], edge: [0.06, -0.94, -0.34] },
      },
    },
  },
  // doubled up over his belly with an arm round it, rocking from the one leg to the other
  brigand: {
    long: 5.2,
    hangs: (s) => 0.8 - 0.6 * once(s, 0.48, 0.56, 0.78, 0.9),
    hips: (s) => [0.05 * wave(s, 2), 0.05, -0.1 - 0.03 * (1 - pant(s, 4))],
    shrug: (s) => [0.12 + 0.16 * pant(s, 4, 0.04), 0.22],
    bow: { pelvis: [0.24, 0.04, -0.03], spine_01: [0.3, 0.05, -0.05], spine_02: [0.26, 0.04, -0.04], spine_03: [0.18, 0, 0], neck_01: [0.05, 0, 0.04] },
    add: (s) => {
      const up = once(s, 0.46, 0.56, 0.78, 0.92);
      return {
        pelvis: [0, 0, 0.05 * wave(s, 2)], spine_01: [-0.05 * pant(s, 4), 0, -0.09 * wave(s, 2)], spine_02: [-0.05 * pant(s, 4, 0.03), 0, 0], spine_03: [-0.09 * pant(s, 4, 0.06) - 0.04 * up, 0, 0.05 * wave(s, 2, 0.06)],
        neck_01: [-0.2 * up + 0.05 * pant(s, 4, 0.12), 0, 0.08 * wave(s, 2, 0.12)], upperarm_r: [0.08 * pant(s, 4, 0.12), 0, 0.05 * wave(s, 2, 0.1)], hand_r: [0.08 * wave(s, 2, 0.2), 0, 0],
      };
    },
    arms: {
      l: { on: "spine_01", at: [-0.02, 0.03, 0.25], fingers: [-1, -0.05, 0], thumb: [0, 1, 0.1], curl: [0.25, 0.3, 0.2], elbow: [1, -0.4, 0.3] },
      r: { upper: [0.45, -0.97, -0.06], fore: [0.2, -1.12, 0.01], blade: [0.22, -0.73, 0.7], edge: [0, -0.69, -0.72] },
    },
    map: {
      hangs: 0.6, bow: { pelvis: [0.08, 0, 0], spine_01: [0.12, 0.03, -0.03], spine_02: [0.1, 0.03, -0.02], spine_03: [0.1, 0, 0], neck_01: [0.02, 0, 0] },
      arms: {
        l: { on: "spine_01", at: [0.02, 0.05, 0.26], fingers: [-1, -0.05, 0], thumb: [0, 1, 0.1], curl: [0.25, 0.3, 0.2], elbow: [1, -0.4, 0.3] },
        r: { upper: [1.14, -0.94, -0.65], fore: [1.68, -1.44, -0.99], blade: [0.45, -0.75, 0.9], edge: [0.59, -0.47, -0.65] },
      },
    },
  },
  // he makes himself small, holds the arm he fights with, and looks for a way out
  brigand2: {
    long: 4.2,
    hangs: (s) => 0.35 + 0.1 * wave(s, 2),
    hips: (s) => [0.024 * wave(s, 2), 0.05, -0.16 - 0.026 * (1 - pant(s, 6))],
    shrug: (s) => [0.16 + 0.14 * pant(s, 6, 0.04), 0.28],
    bow: { pelvis: [0.2, 0, 0], spine_01: [0.2, -0.06, 0], spine_02: [0.16, -0.07, 0], spine_03: [0.1, -0.06, 0], neck_01: [-0.04, 0, 0] },
    add: (s) => {
      const look = ease(0.12, 0.18, s) * (1 - ease(0.36, 0.42, s)) - ease(0.55, 0.61, s) * (1 - ease(0.82, 0.88, s));
      return {
        spine_01: [-0.03 * pant(s, 6), 0.05 * look, 0], spine_02: [-0.04 * pant(s, 6, 0.03), 0, 0], spine_03: [-0.07 * pant(s, 6, 0.06), 0.06 * look, 0],
        neck_01: [0.03 * pant(s, 6, 0.12), 0.35 * look, 0.1 * look], hand_r: [0.04 * wave(s, 12), 0, 0],
      };
    },
    arms: {
      l: { on: "upperarm_r", at: [0.04, 0.15, 0.09], fingers: [1.11, 0.09, -0.8], thumb: [-0.05, -1.05, 0.06], curl: [0.5, 0.7, 0.45], elbow: [0.78, -1.28, 0.06] },
      r: { upper: [0.46, -1.02, 0.1], fore: [0.17, -0.8, 0.12], blade: [0.25, -0.77, 0.93], edge: [0.04, -0.76, -0.65] },
    },
    map: {
      hangs: 0.8, bow: { pelvis: [0.1, 0, 0], spine_01: [0.12, -0.05, 0], spine_02: [0.12, -0.06, 0], spine_03: [0.1, -0.06, 0], neck_01: [-0.06, 0, 0] },
      arms: {
        l: { on: "upperarm_r", at: [0.12, 0.14, 0.08], fingers: [0.41, 0.06, -0.3], thumb: [-0.1, -1.26, -0.16], curl: [0.5, 0.7, 0.45], elbow: [0.64, -1.03, 0.08] },
        r: { upper: [0.79, -1.31, -0.07], fore: [0.31, -1.73, 0.11], blade: [0.16, -0.28, 0.55], edge: [0.11, -0.87, -0.49] },
      },
    },
  },
};
const plus = (a = [0, 0, 0], b = [0, 0, 0]) => a.map((x, i) => x + b[i]);
/* the same movement so many times as large, about the middle of it */
const TRIES = 48;
const larger = (f, much) => { const all = Array.from({ length: TRIES }, (_, i) => f(i / TRIES)), mid = all[0].map((_, j) => all.reduce((sum, v) => sum + v[j], 0) / TRIES); return (s) => f(s).map((x, j) => mid[j] + (x - mid[j]) * much); };
/* the row of somebody as it is on the map, or in a fight */
export function wornBy(key, where) {
  const W = WORN[key], own = W[where] ?? {}, { bow = {}, add, hips, more = where === "map" ? MORE : 1, ...row } = { knees: 0.8, ...W, ...own, arms: { ...W.arms, ...own.arms } };
  const bones = [...new Set([...Object.keys(bow), ...Object.keys(add(0))])], by = Object.fromEntries(bones.map((n) => [n, larger((s) => plus(bow[n], add(s)[n]), more)]));
  return { ...row, hips: larger(hips, more), add: (s) => Object.fromEntries(bones.map((n) => [n, by[n](s)])) };
}
const MORE = 1.6;
/* and how far his head hangs, s of the way round and k of the way from the map into a fight */
export const hanging = (key) => { const { long, hangs, map } = WORN[key], low = map?.hangs ?? 1; return (time, k) => hangs((time / long) % 1) * (low + (1 - low) * k); };

/* the measures of somebody on the map or in a fight. scale: how his rig is stretched. bulk: what gives the flesh of a bone, [across, along]. weapon: how long what
   he holds is, against how it was made. stand: how high he has to stand for his soles to touch */
const ELBOW = [1, -0.7, -0.2];      // which way an elbow points, where nothing else is said
const across = (v, from) => v.addScaledVector(from, -v.dot(from)).normalize(), basis = (x, y) => Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));

/* how a straight arm of two pieces goes to a place, with its elbow that way: the ways the two of them point, or as near as it gets */
function bent(to, one, two, elbow) {
  const l = to.length(), far = Math.min(l, (one + two) * 0.995), dir = to.clone().divideScalar(l), on = (one * one - two * two + far * far) / (2 * far), off = Math.sqrt(Math.max(0, one * one - on * on));
  const upper = dir.clone().multiplyScalar(on).addScaledVector(across(elbow.clone(), dir), off), fore = dir.multiplyScalar(far).sub(upper);
  return [upper.normalize(), fore.normalize(), l - far];
}

/* What the bones of his arms come to in each of these moments. out: what the rest of him does in them, by the name of the track, see overlay() in idle.js,
   and read: what he has where that says nothing. Works in the space of the rig, before anything is stretched */
export function arms(fighter, { arms: how, shrug, add }, read, times, at, out, { scale, bulk, long, stand }) {
  const { bones, weapon, along: lies } = fighter, [sx, sy, sz] = scale, armed = weapon.parent === bones.hand_l ? "l" : "r";
  const local = (bone, i) => { const v = out[`${bone}.quaternion`]; return v?.length > i * 4 ? Q().fromArray(v, i * 4) : Q().fromArray(read(`${bone}.quaternion`)); };
  const off = (bone) => { const b = bones[bone], [w, l] = bulk(b.parent); return V(b.position.x * w, b.position.y * l, b.position.z * w); };
  const way = (s, [o, up, ahead]) => V((s === "l" ? o : -o) / sx, up / sy, ahead / sz).normalize();
  const lean = Math.atan2(lies.y, lies.z), kept = {}, [w, l] = bulk(bones.hand_r), grip = V(weapon.position.x * w, weapon.position.y * l, weapon.position.z * w);
  /* a hand that has hold of something: along: which way that points, sharp: which way its edge does */
  const fist = (along, sharp) => { const e = across(sharp.clone(), along), y = along.clone().multiplyScalar(Math.sin(lean)).addScaledVector(e, Math.cos(lean)), z = along.clone().multiplyScalar(Math.cos(lean)).addScaledVector(e, -Math.sin(lean)); return basis(y.clone().cross(z), y); };
  const short = { l: 0, r: 0 };
  for (const side of ["l", "r"]) {
    const { curl = how[side].haft && FIST, clamps = [0.1, 0.3, 0.3], fan = 0 } = how[side];
    if (curl) for (const [bone, q] of Object.entries(fingers(made(fighter), side, curl, clamps, fan))) out[`${bone}.quaternion`] = q;
  }
  times.forEach((t, i) => {
    const s = at(t), more = add(s), root = Q().fromArray(read("root.quaternion")), spot = V().fromArray(read("root.position") ?? [0, 0, 0]);
    // his back, from his hips up, and his legs, if a hand is to lie there
    const chain = { root: { p: spot, q: root } };
    const hang = (bone, from, place) => { const { p, q } = chain[from]; chain[bone] = { p: (place ?? off(bone)).applyQuaternion(q).add(p), q: q.clone().multiply(local(bone, i)) }; };
    hang("pelvis", "root", V().fromArray(out["pelvis.position"], i * 3));
    hang("spine_01", "pelvis"); hang("spine_02", "spine_01"); hang("spine_03", "spine_02");
    for (const s of ["l", "r"]) hang(`thigh_${s}`, "pelvis");
    const chest = chain.spine_03.q, [lifts, rolls] = shrug?.(s) ?? [0, 0];
    let held = null;
    for (const side of armed === "l" ? ["l", "r"] : ["r", "l"]) {
      const sign = side === "l" ? 1 : -1, own = how[side], names = ["upperarm", "lowerarm", "hand"].map((n) => `${n}_${side}`), clavicle = `clavicle_${side}`;
      hang(clavicle, "spine_03");
      const c = chain[clavicle], ahead = V(0, 0, 1).applyQuaternion(chest), up = V(0, 1, 0).applyQuaternion(chest);
      c.q.premultiply(Q().setFromAxisAngle(ahead, sign * lifts)).premultiply(Q().setFromAxisAngle(up, -sign * rolls));
      put(out, clavicle, i, chest.clone().invert().multiply(c.q));
      const S = off(names[0]).applyQuaternion(c.q).add(c.p), one = off(names[1]).length(), two = off(names[2]).length();
      let to;
      if (own.upper) {      // from the first moment on it goes with his chest
        if (!kept[side]) {
          const upper = way(side, own.upper), fore = way(side, own.fore), hand = own.blade ? fist(way(side, own.blade), way(side, own.edge)) : palm(fore, way(side, own.thumb));
          kept[side] = turns(upper, fore, hand, c.q);
        }
        to = kept[side];
      } else {
        let hand, H, elbow = way(side, own.elbow ?? ELBOW);
        if (own.on) {
          const { p, q } = chain[own.on], v = (a) => V(...a).normalize().applyQuaternion(q), fingers = v(own.fingers), thumb = across(v(own.thumb), fingers), [w, l] = bulk(bones[`hand_${side}`]);
          hand = palm(fingers, thumb);
          H = V(...own.at).applyQuaternion(q).add(p).addScaledVector(fingers, -0.075 * l).addScaledVector(fingers.clone().cross(thumb), -sign * 0.022 * w);      // the wrist, for the hollow of the hand to be there
        } else if (own.stands) {
          const d = way(side, own.blade), [o, a] = own.stands, far = ends(weapon, own.head) * long;
          hand = fist(d, way(side, own.edge));
          const foot = V(sign * o / sx, (CLEAR - stand) / sy, a / sz);
          held = { at: foot.addScaledVector(d, own.head ? -far : far), along: d };
          H = held.at.clone().sub(grip.clone().applyQuaternion(hand));
        } else {      // on the haft of what the other one has
          const mark = held.at.clone().addScaledVector(held.along, own.haft * long), own2 = V(-grip.x, grip.y, grip.z);
          let fore = mark.clone().sub(S).normalize();
          for (let n = 0; n < 4; n++) { hand = fist(held.along, across(fore.clone(), held.along)); H = mark.clone().sub(own2.clone().applyQuaternion(hand)); fore = bent(H.clone().sub(S), one, two, elbow)[1]; }
        }
        const [upper, fore, miss] = bent(H.clone().sub(S), one, two, elbow);
        short[side] = Math.max(short[side], miss);
        to = turns(upper, fore, hand, c.q);
      }
      names.forEach((n, k) => { const q = to[k].clone(); if (own.upper && more[n]) q.multiply(Q().setFromEuler(new THREE.Euler(...more[n], "YXZ"))); put(out, n, i, q); hang(n, k ? names[k - 1] : clavicle); });
      if (side === armed && !held) { const { p, q } = chain[names[2]]; held = { at: grip.clone().applyQuaternion(q).add(p), along: lies.clone().applyQuaternion(q) }; }      // held up in the air, it is wherever that arm has it
    }
  });
  return short;
}
/* What he leans on stands on the ground, and where that is not level, higher or lower than he does. So his hand goes up or down with it, and the other one as well if that
   has hold of it too. That can only be worked out as he stands there, but on level ground nothing has to be.
   k: how far he is from the map into a fight. raised: how far off the ground it is, in metres, while he takes a step aside with it, see makeway.js */
const REACH = 0.7, QUICK = 14;      // metres it may be higher or lower, for beyond that there is no ground but a river, and how quickly his hand is there: most of the way in 1 / QUICK seconds
const SWAYS = [[0, 0], [0.08, 0], [-0.08, 0], [0, 0.08], [0, -0.08]];      // and how far its end goes to and fro as he does, metres. At the edge of a step it stands on the higher one, or it would hop up and down there
const spot = V(), pole = V(), hinge = V(), hand = Q(), into = new THREE.Matrix4(), here = new THREE.Matrix4();
export class Prop {
  static for(fighter) { const [map, fight] = ["map", "fight"].map((where) => wornBy(fighter.key, where).arms), side = ["l", "r"].find((s) => fight[s].stands); return side ? new Prop(fighter, side, map, fight) : null; }
  constructor(fighter, side, map, fight) {
    Object.assign(this, { fighter, map, fight, k: 1, by: 0, raised: 0, went: new Map() });
    this.stands = [map, fight].map((arms) => arms[side].stands); this.sign = side === "l" ? 1 : -1;
    this.hands = ["l", "r"].filter((s) => fight[s].stands || fight[s].haft);
  }
  /* worn: how far he is into standing like that. Once his arms are busy with a blow it no longer stands there */
  step(dt, worn) {
    const { fighter, k, went, stands: [[o, a], [o1, a1]] } = this, { feet, rig, root, bones } = fighter, much = feet.leans ? worn : worn * Math.max(0, 1 - 2 * fighter.pose.on);
    if (!much) { this.by = 0; went.clear(); return; }
    let to = this.raised;
    if (feet.under) {
      spot.set(this.sign * (o + (o1 - o) * k), 0, a + (a1 - a) * k).applyQuaternion(root.quaternion).add(root.position);
      const up = Math.max(...SWAYS.map(([x, z]) => feet.under(spot.x + x, spot.z + z))) - root.position.y;
      if (Math.abs(up) < REACH) to += up - feet.raised;
    }
    this.by += (to - this.by) * (dt ? 1 - Math.exp(-dt * QUICK) : 1);
    if (Math.abs(this.by) < 0.002) { went.clear(); return; }
    for (const s of this.hands) {
      const [S, E, H] = ["upperarm", "lowerarm", "hand"].map((n) => bones[`${n}_${s}`]);
      H.updateWorldMatrix(true, false); into.copy(rig.matrixWorld).invert();
      const [from, elbow, wrist] = [S, E, H].map((b) => V().setFromMatrixPosition(here.multiplyMatrices(into, b.matrixWorld)));
      hand.setFromRotationMatrix(here);
      const [m, f] = [this.map, this.fight].map((arms) => arms[s].elbow ?? ELBOW), [x, y, z] = m.map((v, i) => v + (f[i] - v) * k), { scale } = rig;
      wrist.y += this.by / scale.y;
      const [upper, fore] = bent(wrist.sub(from), from.distanceTo(elbow), elbow.distanceTo(V().setFromMatrixPosition(here)), pole.set((s === "l" ? x : -x) / scale.x, y / scale.y, z / scale.z));
      fighter.lay(s, hinge.crossVectors(upper, fore).normalize(), upper, fore, hand, much, went);
    }
  }
}
const FIST = [1.25, 1.5, 0.9];      // how far the fingers go round something as thick as a staff
/* his bones as they were made, before any clip has moved them */
const made = (fighter) => { const all = {}; fighter.kit.ranger_m.scene.traverse((o) => { if (o.isBone) all[o.name] = o; }); return all; };
const CLEAR = 0.02;      // how far off the ground the end of a weapon that stands there is, metres
/* a hand that lies open, with its fingers and its thumb that way */
const palm = (fingers, thumb) => basis(fingers.clone().cross(across(thumb.clone(), fingers)), fingers);
/* the three turns of an arm, each from the one before, the first from what it hangs from */
function turns(upper, fore, hand, from) {
  const hinge = upper.clone().cross(fore).normalize(), round = across(V(1, 0, 0).applyQuaternion(hand), fore), far = Math.atan2(hinge.clone().cross(round).dot(fore), hinge.dot(round));
  const all = [basis(hinge, upper), basis(hinge.clone().applyAxisAngle(fore, far / 2), fore), hand];
  return all.map((q, i) => (i ? all[i - 1] : from).clone().invert().multiply(q));
}
/* notes what a bone comes to at moment i, by the shorter way from the one before */
function put(out, bone, i, q) {
  const o = (out[`${bone}.quaternion`] ??= []), n = i * 4, v = q.toArray();
  if (i && v[0] * o[n - 4] + v[1] * o[n - 3] + v[2] * o[n - 2] + v[3] * o[n - 1] < 0) v.forEach((x, k) => { v[k] = -x; });
  v.forEach((x, k) => { o[n + k] = x; });
}
/* how far a weapon goes from the middle of the fist it is in, up to its head or down to its foot, by its own measure */
function ends(weapon, head) {
  const all = (weapon.userData.ends ??= (() => {
    let low = 0, high = 0;
    weapon.updateWorldMatrix(true, true);
    const into = weapon.matrixWorld.clone().invert(), p = V(), m = new THREE.Matrix4();
    weapon.traverse((o) => { const a = o.geometry?.attributes.position; if (!a) return; m.multiplyMatrices(into, o.matrixWorld); for (let i = 0; i < a.count; i++) { const { y } = p.fromBufferAttribute(a, i).applyMatrix4(m); low = Math.min(low, y); high = Math.max(high, y); } });
    return [low, high];
  })());
  return head ? all[1] : -all[0];
}
