/* how a unit stands about on the map. The guard it stands in in a fight was
   made for a tall body with long legs. On a short thick one with a big head
   it looks cramped: the hind leg and the back of the armour push through the
   cape. So each has an idle of its own there, drawn for its chibi build: Kaelen
   upright and light, rocking on his feet, Garrick planted wide, heaving
   with every breath, Bram square and steady, his lance stood beside him like a
   post, putting his weight on the one leg and then on the other, the Soldier
   propped on his spear and half asleep on his feet, the Sniper dead still but
   for his head, which turns slowly as he looks for someone, the Mercenary
   lounging, one hand on his hip and the flat of his sword bouncing on his shoulder.
   Doran has his axe across his thighs in both hands, and now and then has a
   look at its edge. The heavy Brigand rocks on wide
   legs and laughs at something, the thin one stoops with his arms hanging, and
   cannot keep still.

   There is still only one clip. It has two sets of values, the map's and the
   fight's, and to() mixes them, so a unit goes from the one way of standing
   to the other as it changes build; see proportions.js.

   In a fight they keep the guard they were given, but each of them shifts
   about in it as he would, see FIGHT. And nobody has the stock walk as it is:
   GAIT has what each of them makes of it. Seen from close by a foot must not
   slide, so in both of these the feet stay where the clip has them and the
   legs bend to it. All of it is worked out while the game loads. What plays
   afterwards is an ordinary clip, and costs what that costs.

   Whoever is worn out has another one, laid over this, see worn.js. */

import * as THREE from "three";
import { LIMP, limpBy, steps } from "./limp.js";
import { Prop, WORN, arms, hanging, wornBy } from "./worn.js";

const FPS = 30;
const EULER = new THREE.Euler(), Q = () => new THREE.Quaternion();
const turnBy = (x, y, z) => Q().setFromEuler(EULER.set(x, y, z, "YXZ"));

/* from: the stock idle it is drawn over. turn: how far he is turned from
   whoever he faces. rounds: how many times the fight's idle goes round in one
   round of this. The rest is set in turn(s), where s goes from 0 to 1 in one
   round: what is added to a bone, as [lean forward, twist, tip sideways] in
   radians, and hips, how he shifts them, [across, back, up] in metres. At AT
   he stands his tallest, for that is when his feet are measured. arm: how he
   holds his arms, for someone who does not hold them there as he does in the
   fight, and to another way he has of holding them, with much(s) for how far
   he has gone over to it. For a weapon that takes two hands: haft(s) is where
   on it the other one is, see Fighter.clasp(), and fists keeps both closed */
const AT = 0.32;
const SOON = 0.4;           // seconds of it that are kept ready while he changes from one way of standing to the other. A picture never takes as long
const wave = (s, n = 1, late = 0) => Math.sin((s * n - late) * Math.PI * 2), dip = (s, n) => (1 - Math.cos(s * n * Math.PI * 2)) / 2;
/* the Soldier's long watch: he sinks slowly onto his spear until his chin is nearly on his chest, is up again with a start, and looks to the one side and the other */
const { smoothstep } = THREE.MathUtils;
const nod = (s) => smoothstep(s, 0.02, 0.52) * (1 - smoothstep(s, 0.56, 0.64));
const peer = (s) => smoothstep(s, 0.6, 0.68) * (1 - smoothstep(s, 0.72, 0.82) * 2) + smoothstep(s, 0.72, 0.82) * smoothstep(s, 0.88, 0.99);
/* the Sniper keeps so still that only his head is seen to move, slowly round to the one side, where it stays, and round to the other */
const watch = (s) => smoothstep(s, 0.14, 0.27) - 2 * smoothstep(s, 0.46, 0.66) + smoothstep(s, 0.86, 0.99);
/* he lifts the blade off his shoulder and lets it drop back, twice, and then leaves it there for the rest of the round */
const tap = (s) => { const t = s * 6; return t > 1 && t < 3 ? Math.sin((t % 1) * Math.PI) ** 2 : 0; };
/* Doran has the head of his axe up before him for a third of the round, and while it is there he turns the haft over in his hands and back, to see both sides of the edge. It drops the last bit into his palm */
const judge = (s) => ease(0.42, 0.52, s) - ease(0.78, 0.86, s), roll = (s) => ease(0.54, 0.61, s) - ease(0.67, 0.75, s), settle = (s) => Math.sin(ease(0.83, 0.93, s) * Math.PI);
/* in a fight his front hand goes down the haft and back up under the head */
const slide = (s) => ease(0.42, 0.54, s) - ease(0.66, 0.76, s);
/* a laugh, that shakes him for a third of the round and dies away */
const laugh = (s) => { const t = (s - 0.45) / 0.35; return t > 0 && t < 1 ? Math.sin(t * Math.PI) * Math.sin(t * Math.PI * 12) : 0; };
/* there and back in quick jerks: at one side, at the other, and still in between */
const jerk = (s, late = 0) => { const t = (((s - late) % 1) + 1) % 1; return ease(0.1, 0.16, t) - ease(0.3, 0.36, t) - ease(0.55, 0.6, t) + ease(0.84, 0.92, t); };
const ease = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const MAP = {
  kaelen: {
    from: "Idle_Loop", turn: -0.22, rounds: 1,
    hips: (s) => [0.016 * wave(s), 0, -0.03 * dip(s, 2)],
    add: (s) => ({
      spine_01: [0.03 * dip(s, 2), 0.05 * wave(s), -0.05 * wave(s)], spine_03: [-0.05 - 0.05 * wave(s, 2, 0.15), 0.04 * wave(s, 1, 0.08), 0.03 * wave(s)],
      upperarm_l: [0.05 * wave(s, 2, 0.2), 0, 0], upperarm_r: [0.06 * wave(s, 2, 0.25), 0, 0], hand_r: [0.07 * wave(s, 2, 0.35), 0, 0],
      neck_01: [0.03 * wave(s, 2, 0.3), 0, 0.03 * wave(s, 1, 0.1)],
    }),
  },
  garrick: {
    from: "Idle_Loop", turn: -0.1, rounds: 2,
    hips: (s) => [0.01 * wave(s), 0, -0.022 * dip(s, 1)],
    add: (s) => ({
      spine_01: [0.06 + 0.03 * dip(s, 1), 0, 0.02 * wave(s)], spine_02: [0.05 - 0.05 * wave(s, 1, 0.2), 0, 0], spine_03: [0.04 - 0.08 * wave(s, 1, 0.25), 0.03 * wave(s), 0],
      upperarm_l: [0.04 * wave(s, 1, 0.3), 0, 0], upperarm_r: [-0.35 + 0.05 * wave(s, 1, 0.3), 0.5, 0], hand_r: [0.3, 0.25, 0],      // the axe out to his side, clear of the big helm
      neck_01: [0.05 * wave(s, 1, 0.4), 0, 0],
      thigh_l: [0, 0, -0.13], foot_l: [0, 0, 0.13], thigh_r: [0, 0, 0.13], foot_r: [0, 0, -0.13],
    }),
  },
  bram: {
    from: "Idle_Loop", turn: -0.22, rounds: 2,
    hips: (s) => [0.024 * wave(s), 0, -0.014 * dip(s, 2)],
    add: (s) => ({
      spine_01: [0.02 + 0.02 * dip(s, 2), 0, -0.06 * wave(s)], spine_02: [-0.03 * wave(s, 2, 0.18), 0, 0.02 * wave(s)], spine_03: [-0.03 - 0.05 * wave(s, 2, 0.2), 0.05 * wave(s, 1, 0.1), 0.04 * wave(s)],
      upperarm_l: [0.05 * wave(s, 2, 0.28), 0, 0], upperarm_r: [0.03 * wave(s, 2, 0.28), 0, 0],
      neck_01: [0.04 * wave(s, 2, 0.35), 0.1 * wave(s, 1, 0.22), 0.02 * wave(s)],
      thigh_l: [0, -0.26, -0.11], foot_l: [0, 0, 0.11], thigh_r: [0, 0, 0.13], foot_r: [0, 0, -0.13],
    }),
    arm: {
      upperarm_r: [0.151, 0.4505, -0.6076, -0.6365], lowerarm_r: [0.4915, 0.068, 0.0385, 0.8674], hand_r: [0.3142, 0.2027, 0.3887, 0.8421],
      upperarm_l: [-0.1918, 0.6624, -0.5313, 0.492], lowerarm_l: [0.7819, -0.0493, -0.0623, 0.6183], hand_l: [0, -0.0795, 0, 0.9968],
    },
  },
  nessa: {
    from: "Idle_Loop", turn: -0.22, rounds: 1,
    hips: (s) => [0.012 * wave(s), 0, -0.02 * dip(s, 2)],
    add: (s) => ({
      spine_01: [0.02 * dip(s, 2), 0.04 * wave(s), -0.04 * wave(s)], spine_03: [-0.04 - 0.04 * wave(s, 2, 0.15), 0.04 * wave(s, 1, 0.08), 0.03 * wave(s)],
      neck_01: [0.03 * wave(s, 2, 0.3), 0.06 * wave(s, 1, 0.2), 0.02 * wave(s, 1, 0.1)],
      upperarm_l: [0.04 * wave(s, 2, 0.22), 0, 0], upperarm_r: [0.05 * wave(s, 2, 0.25), 0, 0], hand_l: [0.05 * wave(s, 2, 0.35), 0, 0],
    }),
    arm: {
      upperarm_l: [-0.3338, 0.465, -0.5113, 0.641], lowerarm_l: [0.3291, -0.1319, -0.0465, 0.9339], hand_l: [0.2882, -0.1635, -0.0649, 0.9413],
      upperarm_r: [-0.1999, 0.7036, -0.6634, -0.1579], lowerarm_r: [0.2254, 0.0568, 0.0132, 0.9725], hand_r: [0, 0.0583, 0, 0.9983],
    },
  },
  /* her weight goes slowly round from the one foot to the other, and the hand that holds nothing plays over the air as over a flame */
  ilya: {
    from: "Idle_Loop", turn: -0.22, rounds: 2,
    hips: (s) => [0.02 * wave(s), 0.012 * wave(s, 1, 0.25), -0.016 * dip(s, 2)],
    add: (s) => ({
      spine_01: [0.015 * dip(s, 2), 0.05 * wave(s, 1, 0.1), -0.05 * wave(s)], spine_03: [-0.04 - 0.035 * wave(s, 2, 0.15), 0.05 * wave(s, 1, 0.2), 0.035 * wave(s)],
      neck_01: [0.03 * wave(s, 2, 0.3), 0.05 * wave(s, 1, 0.3), 0.045 * wave(s, 1, 0.12)],
      upperarm_l: [0.03 * wave(s, 2, 0.25), 0, 0], upperarm_r: [0.07 * wave(s, 2, 0.3), 0, 0], lowerarm_r: [0.12 * wave(s, 2, 0.4), 0, 0], hand_r: [0.2 * wave(s, 2, 0.5), 0.1 * wave(s, 1, 0.3), 0],
    }),
    /* ilya */ arm: {
      upperarm_l: [-0.4546, 0.2381, -0.3216, 0.7958], lowerarm_l: [0.5968, -0.1055, -0.0796, 0.7914], hand_l: [0.0042, -0.1192, -0.2637, 0.9572],
      upperarm_r: [-0.0883, 0.6466, -0.7043, -0.2793], lowerarm_r: [0.2312, 0.0095, 0.0022, 0.9729], hand_r: [0, 0.0097, 0, 1],
    },
  },
  /* she leans on her staff a little, and looks about her for whoever needs her */
  mira: {
    from: "Idle_Loop", turn: -0.18, rounds: 2,
    hips: (s) => [-0.012 + 0.01 * wave(s), 0, -0.018 * dip(s, 2)],
    add: (s) => ({
      spine_01: [0.03 + 0.015 * dip(s, 2), 0, 0.03 + 0.025 * wave(s)], spine_03: [-0.03 - 0.045 * wave(s, 2, 0.18), 0.03 * wave(s, 1, 0.1), -0.03 * wave(s)],
      neck_01: [0.03 * wave(s, 2, 0.35), 0.16 * wave(s, 1, 0.22), 0.02 * wave(s)],
      upperarm_l: [0.04 * wave(s, 2, 0.28), 0, 0], upperarm_r: [0.02 * wave(s, 2, 0.28), 0, 0],
    }),
    /* mira */ arm: {
      upperarm_l: [-0.1713, 0.6471, -0.6236, 0.4039], lowerarm_l: [0.4257, -0.0371, -0.0175, 0.904], hand_l: [0, -0.041, 0, 0.9992],
      upperarm_r: [0.1859, 0.41, -0.6694, -0.591], lowerarm_r: [0.5672, 0.0743, 0.0515, 0.8186], hand_r: [0.0537, 0.0922, 0.3617, 0.9262],
    },
  },
  soldier: {
    from: "Idle_Loop", turn: 0.2, rounds: 2,
    hips: (s) => [-0.03 - 0.01 * nod(s), 0, -0.012 - 0.016 * nod(s)],
    add: (s) => ({
      spine_01: [0.02 + 0.04 * nod(s), 0, 0.05 + 0.02 * nod(s)], spine_03: [0.02 + 0.07 * nod(s) - 0.02 * wave(s, 2, 0.2), 0.05, 0.03],
      upperarm_l: [0.03 * wave(s, 2, 0.25), 0, 0], upperarm_r: [-0.06 * nod(s), 0, 0],
      neck_01: [0.04 + 0.2 * nod(s), 0.24 * peer(s), 0.03],
    }),
    arm: {
      upperarm_r: [0.2008, 0.2222, -0.496, -0.815], lowerarm_r: [0.6705, 0.1665, 0.1582, 0.7055], hand_r: [-0.0706, 0.1821, 0.2906, 0.9367],
      upperarm_l: [-0.2161, 0.6287, -0.5866, 0.4625], lowerarm_l: [0.1829, -0.1059, -0.0198, 0.9772], hand_l: [0, -0.1077, 0, 0.9942],
    },
  },
  sniper: {
    from: "Idle_Loop", turn: -0.22, rounds: 2,
    hips: (s) => [0.006 * watch(s), 0, -0.004 * dip(s, 2)],
    add: (s) => ({ spine_03: [0.02 + 0.015 * wave(s, 2), 0.06 * watch(s - 0.02), 0], neck_01: [0.03, 0.42 * watch(s), 0.05 * watch(s)] }),
    arm: {
      upperarm_l: [-0.326, 0.4678, -0.5382, 0.6206], lowerarm_l: [0.2641, -0.0834, -0.0229, 0.9606], hand_l: [0.3403, -0.1011, -0.0262, 0.9345],
      upperarm_r: [-0.1962, 0.7151, -0.6655, -0.0851], lowerarm_r: [0.1555, 0.0533, 0.0084, 0.9864], hand_r: [0, 0.054, 0, 0.9985],
    },
  },
  mercenary: {
    from: "Idle_Loop", turn: 0.2, rounds: 2,
    hips: (s) => [-0.026 - 0.016 * wave(s), 0, -0.02 * dip(s, 1)],
    add: (s) => ({
      spine_01: [-0.05 + 0.02 * dip(s, 2), 0.05 * wave(s), 0.07 + 0.05 * wave(s)], spine_03: [-0.06 - 0.04 * wave(s, 2, 0.2), 0.05 * wave(s, 1, 0.1), -0.05 - 0.03 * wave(s)],
      upperarm_l: [0.03 * wave(s, 2, 0.25), 0, 0], upperarm_r: [0.03 * wave(s, 2, 0.25), 0, 0], hand_r: [0.13 * tap(s), 0, 0],
      neck_01: [0.03 * wave(s, 2, 0.3), 0.14 * wave(s, 1, 0.2), 0.05 + 0.04 * wave(s, 1, 0.15)],
    }),
    arm: {
      upperarm_r: [-0.356, -0.3517, 0.5561, 0.6636], lowerarm_r: [0.8991, 0.0969, 0.2539, 0.3431], hand_r: [-0.121, 0.2686, 0.042, 0.9547],
      upperarm_l: [-0.0139, 0.8447, -0.5134, 0.1504], lowerarm_l: [0.4684, 0.323, 0.1891, 0.8003], hand_l: [0, 0.3743, 0, 0.9273],
    },
  },
  // the axe low across his thighs in both hands. Every so often he brings the head up, turns the edge to the light, and lets it drop back
  doran: {
    from: "Idle_Loop", turn: -0.2, rounds: 3, fists: true,
    haft: (s) => 0.36 - 0.05 * judge(s) + 0.03 * roll(s),
    hips: (s) => [-0.03 + 0.012 * wave(s), 0, -0.022 - 0.014 * dip(s, 3)],
    add: (s) => ({
      pelvis: [0, 0, -0.05], spine_01: [0.05 + 0.015 * dip(s, 3), 0, 0.06 - 0.02 * wave(s)], spine_03: [0.02 - 0.045 * wave(s, 3, 0.2), 0.05 * wave(s, 1, 0.1), 0.02 * wave(s)],
      upperarm_r: [0.15 + 0.03 * wave(s, 3, 0.25), 0, 0], hand_r: [0.05 * wave(s, 3, 0.35) - 0.12 * settle(s), 0.5 * roll(s), 0],
      neck_01: [0.03 + 0.03 * wave(s, 3, 0.3) + 0.12 * judge(s), 0.1 * wave(s, 1, 0.35) * (1 - judge(s)) + 0.16 * judge(s), 0.02 * wave(s) - 0.06 * roll(s)],
      thigh_l: [0, 0, -0.07], foot_l: [0, 0, 0.07], thigh_r: [0, 0, 0.07], foot_r: [0, 0, -0.07],
    }),
    arm: {
      upperarm_r: [-0.1691, 0.6122, -0.7212, -0.2765], lowerarm_r: [0.406, -0.1528, -0.0691, 0.8983], hand_r: [0.2053, -0.1529, 0.084, 0.963],
      upperarm_l: [0.1234, -0.8205, 0.496, -0.2558], lowerarm_l: [0.6153, -0.3094, -0.2857, 0.6663], hand_l: [0.5898, -0.3938, 0.1749, 0.683],
    },
    to: { much: judge, upperarm_r: [-0.1073, 0.5948, -0.7255, -0.3292], lowerarm_r: [0.5562, -0.0633, -0.0425, 0.8276], hand_r: [0.1787, -0.0617, 0.0833, 0.9784] },
  },
  brigand: {
    from: "Idle_Loop", turn: 0.15, rounds: 2,
    hips: (s) => [0.03 * wave(s), 0, -0.03 - 0.012 * dip(s, 2) + 0.006 * laugh(s)],
    add: (s) => ({
      spine_01: [-0.08 + 0.015 * dip(s, 2), 0.03 * wave(s), -0.08 * wave(s)], spine_02: [-0.02 - 0.02 * laugh(s), 0, 0.02 * wave(s)], spine_03: [0.02 - 0.05 * wave(s, 2, 0.2) - 0.035 * laugh(s), 0.04 * wave(s, 1, 0.1), 0.05 * wave(s, 1, 0.04)],
      upperarm_l: [0.03 * wave(s, 2, 0.25), 0, 0], upperarm_r: [0.03 * laugh(s), 0, 0], hand_r: [0.05 * laugh(s - 0.02), 0, 0],
      neck_01: [-0.05 * dip(s, 1) + 0.05 * laugh(s), 0, 0.05 * wave(s, 1, 0.1)],
      thigh_l: [0, 0, -0.17], foot_l: [0, 0, 0.17], thigh_r: [0, 0, 0.17], foot_r: [0, 0, -0.17],
    }),
    arm: {
      upperarm_r: [0.353, 0.3398, -0.585, -0.6463], lowerarm_r: [0.8898, 0.1079, 0.2777, 0.3457], hand_r: [-0.1497, 0.2883, 0.0808, 0.9423],
      upperarm_l: [-0.0483, 0.7985, -0.5485, 0.2433], lowerarm_l: [0.4597, 0.3117, 0.1763, 0.8127], hand_l: [0, 0.3581, 0, 0.9337],
    },
  },
  brigand2: {
    from: "Idle_Loop", turn: 0.12, rounds: 1,
    hips: (s) => [0.014 * jerk(s), 0.01, -0.05 - 0.016 * dip(s, 3)],
    add: (s) => ({
      spine_01: [0.13 + 0.02 * dip(s, 3), 0.07 * jerk(s, 0.02), -0.04 * jerk(s)], spine_02: [0.08, 0, 0], spine_03: [0.1 - 0.04 * wave(s, 3, 0.2), 0.08 * jerk(s, 0.03), 0.03 * jerk(s, 0.02)],
      upperarm_l: [0.05 * wave(s, 1, 0.1), 0, 0.03 * jerk(s, 0.06)], upperarm_r: [0.04 * wave(s, 1, 0.35), 0, 0.03 * jerk(s, 0.06)], hand_r: [0.05 * wave(s, 1, 0.5), 0.08 * jerk(s, 0.08), 0],
      neck_01: [-0.08, 0.2 * jerk(s), 0.1 * jerk(s, 0.02)],
      thigh_l: [0, 0, -0.08], foot_l: [0, 0, 0.08], thigh_r: [0, 0, 0.08], foot_r: [0, 0, -0.08],
    }),
    arm: {
      upperarm_r: [-0.155, 0.6044, -0.7326, -0.2719], lowerarm_r: [0.1125, 0.1735, 0.02, 0.9782], hand_r: [-0.1909, 0.1631, 0.0733, 0.9652],
      upperarm_l: [0.0284, 0.5909, -0.7003, 0.3995], lowerarm_l: [0.1014, -0.1115, -0.0114, 0.9885], hand_l: [0, -0.1121, 0, 0.9937],
    },
  },
};

/* what each of them does in his guard in a fight, laid over it the same way as above. Kaelen is calm, and has nothing here. feet: where a foot
   goes instead of where the guard has it, [across, back, turned], in metres and radians, and in a walk also how much higher and how much further up with its toes. knees: how far each knee goes out over the toes of its foot, from
   0, where the guard has it, to 1. Feet that are moved need that, or his knees fall in between them */
const FIGHT = {
  // the whole suit heaves
  garrick: {
    hips: (s) => [0.02 * wave(s), 0, -0.03 * dip(s, 2)],
    add: (s) => ({ spine_01: [0.03 * dip(s, 2), 0, -0.035 * wave(s)], spine_02: [-0.03 * wave(s, 2, 0.18), 0, 0], spine_03: [-0.05 * wave(s, 2, 0.24), 0.06 * wave(s, 1, 0.1), 0.02 * wave(s)], upperarm_l: [0.09 * wave(s, 2, 0.32), 0, 0], neck_01: [0.05 * wave(s, 2, 0.4), 0, 0.04 * wave(s, 1, 0.2)] }),
  },
  // low behind his shield on wide legs, the front foot at the enemy and the hind one turned out, with his knees over his toes. His weight goes from the one to the other
  bram: {
    feet: { l: [0.03, -0.1, 0.34], r: [-0.08, 0.12, 0.22] }, knees: 1,
    hips: (s) => [0.012 * wave(s), -0.026 * wave(s), -0.13 - 0.02 * dip(s, 2)],
    add: (s) => ({ pelvis: [0, 0.15, 0.015 * wave(s)], spine_01: [0.06 + 0.03 * dip(s, 2), -0.15, -0.03 * wave(s)], spine_03: [-0.035 * wave(s, 2, 0.2), 0.04 * wave(s, 1, 0.12), 0.015 * wave(s)], upperarm_l: [0.05 * wave(s, 2, 0.3), 0.04 * wave(s, 1, 0.2), 0], upperarm_r: [0, 0, -0.06], lowerarm_r: [0, 0, -0.025], neck_01: [-0.03 + 0.03 * wave(s, 2, 0.35), 0, 0.02 * wave(s)] }),
  },
  // on the balls of her feet
  nessa: {
    hips: (s) => [0.028 * wave(s), 0, -0.022 * dip(s, 3)],
    add: (s) => ({ pelvis: [0, 0.03 * wave(s), 0.04 * wave(s)], spine_01: [0.02 * dip(s, 3), 0.03 * wave(s, 1, 0.05), -0.07 * wave(s)], spine_03: [-0.03 * wave(s, 3, 0.15), 0.05 * wave(s, 1, 0.1), 0.03 * wave(s)], upperarm_l: [0.05 * wave(s, 3, 0.25), 0, 0], upperarm_r: [0.06 * wave(s, 3, 0.3), 0, 0], neck_01: [0.02 * wave(s, 3, 0.3), 0, 0.03 * wave(s, 1, 0.1)] }),
  },
  // round in a slow ring, with her free hand playing over the air
  ilya: {
    hips: (s) => [0.034 * wave(s), 0.018 * wave(s, 1, 0.25), -0.018 * dip(s, 2)],
    add: (s) => ({ pelvis: [0, 0.03 * wave(s, 1, 0.2), 0.045 * wave(s)], spine_01: [0.02 * dip(s, 2), 0.05 * wave(s, 1, 0.1), -0.08 * wave(s)], spine_03: [-0.04 * wave(s, 2, 0.15), 0.06 * wave(s, 1, 0.2), 0.03 * wave(s)], upperarm_l: [0.05 * wave(s, 2, 0.25), 0, 0], upperarm_r: [0.1 * wave(s, 2, 0.3), 0, 0], lowerarm_r: [0.14 * wave(s, 2, 0.4), 0, 0], hand_r: [0.22 * wave(s, 2, 0.5), 0.1 * wave(s, 1, 0.3), 0], neck_01: [0.02 * wave(s, 2, 0.3), 0, 0.04 * wave(s, 1, 0.12)] }),
  },
  mira: {
    hips: (s) => [0.024 * wave(s), 0, -0.02 * dip(s, 2)],
    add: (s) => ({ pelvis: [0, 0, 0.03 * wave(s)], spine_01: [0.02 * dip(s, 2), 0, -0.05 * wave(s)], spine_03: [-0.045 * wave(s, 2, 0.18), 0.04 * wave(s, 1, 0.1), 0.02 * wave(s)], upperarm_l: [0.06 * wave(s, 2, 0.28), 0, 0], lowerarm_l: [0.05 * wave(s, 2, 0.36), 0, 0], neck_01: [0.03 * wave(s, 2, 0.35), 0, 0.03 * wave(s, 1, 0.2)] }),
  },
  // he would rather be somewhere else, and cannot get his feet to agree with the rest of him
  soldier: {
    hips: (s) => [0.02 * wave(s) + 0.01 * jerk(s, 0.1), 0.012 * wave(s, 3), -0.02 * dip(s, 4)],
    add: (s) => ({ pelvis: [0, 0.03 * jerk(s), 0.02 * wave(s)], spine_01: [0.02 * dip(s, 4), 0, -0.04 * wave(s)], spine_03: [0.02 - 0.025 * wave(s, 4, 0.15), 0.05 * jerk(s, 0.02), 0], upperarm_l: [0.05 * wave(s, 4, 0.25), 0.04 * jerk(s, 0.04), 0], neck_01: [0.04, 0.08 * jerk(s, 0.03), 0.02 * wave(s, 3)] }),
  },
  // one slow breath, and nothing else
  sniper: {
    hips: (s) => [0.008 * wave(s), 0, -0.01 * dip(s, 2)],
    add: (s) => ({ spine_01: [0.012 * dip(s, 2), 0, -0.012 * wave(s)], spine_03: [-0.03 * wave(s, 2, 0.15), 0.02 * wave(s), 0], upperarm_l: [0.03 * wave(s, 2, 0.25), 0, 0], upperarm_r: [0.03 * wave(s, 2, 0.25), 0, 0], neck_01: [0.02 * wave(s, 2, 0.3), 0, 0.03 * wave(s, 1, 0.1)] }),
  },
  // he lounges, hip out, and lets the point of his sword nod
  mercenary: {
    hips: (s) => [-0.012 - 0.036 * wave(s), 0, -0.024 * dip(s, 1)],
    add: (s) => ({ pelvis: [0, 0.05 * wave(s), -0.05 * wave(s)], spine_01: [-0.02 + 0.02 * dip(s, 2), 0.04 * wave(s), 0.09 * wave(s)], spine_03: [-0.02 - 0.04 * wave(s, 2, 0.2), 0.05 * wave(s, 1, 0.1), -0.04 * wave(s)], upperarm_r: [0.04 * wave(s, 2, 0.25), 0, 0], hand_r: [0.07 * wave(s, 2, 0.35), 0, 0], neck_01: [0.02 * wave(s, 2, 0.3), 0, 0.06 * wave(s, 1, 0.15)] }),
  },
  // sat back on his hind leg with the head of the axe between him and the other, easy in the knees, as if there were a tree before him. His front hand is never long in one place
  doran: {
    feet: { l: [0.06, -0.1, 0.1], r: [-0.08, 0.14, -0.05] }, knees: 0.8,
    hips: (s) => [-0.02 + 0.018 * wave(s, 2), 0.05 - 0.02 * slide(s), -0.12 - 0.014 * dip(s, 3)],
    add: (s) => ({
      pelvis: [0.06, 0, -0.03 + 0.02 * wave(s, 2)], spine_01: [0.15 + 0.02 * dip(s, 3), 0, 0.03 - 0.04 * wave(s, 2)], spine_02: [0.08, 0, 0],
      spine_03: [0.04 - 0.035 * wave(s, 3, 0.2), 0.04 * wave(s, 2, 0.1) + 0.05 * slide(s), 0.02 * wave(s, 2)],
      upperarm_r: [0.03 * wave(s, 3, 0.3), 0, 0], hand_r: [0.04 * wave(s, 2, 0.3) + 0.09 * slide(s), 0, 0], neck_01: [-0.13 + 0.02 * wave(s, 3, 0.35), 0, 0.03 + 0.02 * wave(s, 2)],
    }),
    haft: (s) => 0.34 - 0.12 * slide(s),
  },
  // from leg to leg, and his belly goes with him
  brigand: {
    hips: (s) => [0.045 * wave(s), 0, -0.028 * dip(s, 2)],
    add: (s) => ({ pelvis: [0, 0, 0.05 * wave(s)], spine_01: [-0.02 + 0.02 * dip(s, 2), 0.04 * wave(s), -0.1 * wave(s)], spine_03: [-0.05 * wave(s, 2, 0.2) - 0.03 * laugh(s), 0.05 * wave(s, 1, 0.1), 0.05 * wave(s, 1, 0.04)], upperarm_l: [0.05 * wave(s, 2, 0.28), 0, 0], upperarm_r: [0.04 * wave(s, 2, 0.28), 0, 0], neck_01: [0.04 * laugh(s), 0, 0.06 * wave(s, 1, 0.1)] }),
  },
  // he bobs, and never keeps to one spot
  brigand2: {
    hips: (s) => [0.026 * jerk(s), 0.01 * wave(s, 2), -0.045 * dip(s, 4)],
    add: (s) => ({ pelvis: [0, 0.05 * jerk(s), 0], spine_01: [0.04 * dip(s, 4), 0.04 * jerk(s, 0.02), -0.05 * jerk(s)], spine_03: [-0.04 * wave(s, 4, 0.2), 0.08 * jerk(s, 0.03), 0], upperarm_l: [0.08 * wave(s, 4, 0.2), 0, 0.03 * jerk(s, 0.06)], upperarm_r: [0.06 * wave(s, 4, 0.3), 0, 0], neck_01: [0, 0.1 * jerk(s), 0.09 * jerk(s, 0.02)] }),
  },
};
/* and what each makes of the stock walk. s goes from 0 to 1 over two steps. RIGHT is when he has all his weight on that foot:
   on() is 1 then, and -1 half a round later on the other, and drop() how far he is down into the step, twice a round */
const RIGHT = 0.65, on = (s, late = 0) => Math.cos((s - RIGHT - late) * Math.PI * 2), drop = (s, late = 0) => (1 + Math.cos((s - RIGHT + 0.12 - late) * Math.PI * 4)) / 2;
/* how one of his feet goes in that, s from when the other one comes down: out to the side, and on its way through lower and flatter than most lift theirs */
const plod = (s, side) => { const t = ((s % 1) + 1) % 1, through = smoothstep(t, 0.06, 0.24) * (1 - smoothstep(t, 0.3, 0.46)); return [0.035 * side, 0, 0.13 * side, -0.055 * through, 0.3 * through]; };
const GAIT = {
  // every step comes down like a gate
  garrick: {
    hips: (s) => [-0.035 * on(s), 0, -0.02 - 0.03 * drop(s)],
    add: (s) => ({ pelvis: [0, 0, 0.05 * on(s)], spine_01: [0.12 + 0.04 * drop(s, 0.05), -0.05 * on(s, 0.05), -0.02 * on(s)], spine_03: [0.06 - 0.04 * drop(s, 0.1), -0.12 * on(s, 0.1), -0.09 * on(s, 0.06)], upperarm_l: [0.1 * on(s, 0.1), 0, 0.08], neck_01: [-0.13, 0.12 * on(s, 0.1), 0.08 * on(s, 0.1)] }),
  },
  // in step under a hundredweight of plate: his feet wide apart and turned out, never far off the ground, all of him over the one before the other leaves it, and his knees give under it. What he carries jolts with every step, and he nods under it
  bram: {
    feet: { l: (s) => plod(s - 0.5, 1), r: (s) => plod(s, -1) }, knees: 0.8,
    hips: (s) => [-0.04 * on(s, 0.06), 0, -0.03 - 0.026 * drop(s, 0.03)],
    add: (s) => ({
      pelvis: [0.02, 0.05 * on(s, 0.2), 0.055 * on(s, 0.04)], spine_01: [0.02 + 0.02 * drop(s, 0.05), -0.05 * on(s, 0.2), -0.045 * on(s)], spine_03: [-0.03 + 0.05 * drop(s, 0.09), 0.02 * on(s), -0.03 * on(s, 0.05)], neck_01: [0.03 + 0.03 * drop(s, 0.14), 0, 0.02 * on(s)],
      upperarm_l: [0.07 * drop(s, 0.13), 0, 0], lowerarm_l: [0.05 * drop(s, 0.16), 0, 0], upperarm_r: [0.05 * drop(s, 0.12), 0, 0], hand_r: [0.07 * drop(s, 0.17), 0, 0.03 * on(s, 0.12)],
    }),
  },
  // as if the ground were giving a little
  nessa: {
    hips: (s) => [-0.016 * on(s), 0, 0.012 - 0.022 * drop(s)],
    add: (s) => ({ pelvis: [0, 0.05 * on(s, 0.2), 0.06 * on(s)], spine_01: [0.03, -0.05 * on(s, 0.2), -0.07 * on(s)], spine_03: [-0.02 + 0.03 * drop(s, 0.1), -0.05 * on(s, 0.22), 0], upperarm_l: [0.05 * on(s, 0.15), 0, 0], neck_01: [-0.02 - 0.02 * drop(s, 0.12), 0.05 * on(s, 0.22), 0.02 * on(s)] }),
  },
  // she hardly touches it
  ilya: {
    hips: (s) => [-0.022 * on(s), 0, 0.006 - 0.008 * drop(s)],
    add: (s) => ({ pelvis: [0, 0.08 * on(s, 0.2), 0.07 * on(s)], spine_01: [-0.03, -0.08 * on(s, 0.2), -0.08 * on(s)], spine_03: [-0.02, -0.04 * on(s, 0.25), -0.01 * on(s)], upperarm_r: [0.08 * on(s, 0.3), 0, 0], lowerarm_r: [0.1 * on(s, 0.4), 0, 0], neck_01: [0.03, 0.04 * on(s, 0.25), 0.04 * on(s, 0.1)] }),
  },
  // on her staff at every other step
  mira: {
    hips: (s) => [-0.014 * on(s), 0, -0.014 * drop(s) - 0.006 * Math.max(0, on(s))],
    add: (s) => ({ pelvis: [0, 0.03 * on(s, 0.2), 0.04 * on(s)], spine_01: [0.05 + 0.025 * Math.max(0, on(s, 0.05)), -0.03 * on(s, 0.2), -0.03 * on(s)], spine_03: [0.01, -0.03 * on(s, 0.2), -0.03 * Math.max(0, on(s))], upperarm_l: [0.04 * on(s, 0.2), 0, 0], neck_01: [-0.04, 0.03 * on(s, 0.2), 0.02 * on(s)] }),
  },
  // a long day already
  soldier: {
    hips: (s) => [-0.024 * on(s), 0, -0.024 - 0.012 * drop(s)],
    add: (s) => ({ pelvis: [0, 0, 0.04 * on(s)], spine_01: [0.1, 0, -0.02 * on(s)], spine_03: [0.07 + 0.03 * drop(s, 0.1), -0.03 * on(s, 0.1), -0.03 * on(s, 0.08)], upperarm_l: [0.05 * on(s, 0.15), 0, 0], neck_01: [-0.04 + 0.06 * drop(s, 0.18), 0, 0.03 * on(s, 0.12)] }),
  },
  // low and level, on the hunt
  sniper: {
    hips: (s) => [-0.012 * on(s), 0, -0.055 + 0.008 * drop(s)],
    add: (s) => ({ pelvis: [0.04, 0.03 * on(s, 0.2), 0], spine_01: [0.1, -0.03 * on(s, 0.2), 0], spine_03: [0.06, -0.04 * on(s, 0.2), 0], neck_01: [-0.14, 0.05 * on(s, 0.2), 0] }),
  },
  // all shoulders and hips, and time to spare
  mercenary: {
    hips: (s) => [-0.034 * on(s), 0, -0.01 - 0.014 * drop(s)],
    add: (s) => ({ pelvis: [-0.03, 0.09 * on(s, 0.2), 0.07 * on(s)], spine_01: [-0.05, -0.08 * on(s, 0.22), -0.06 * on(s)], spine_03: [-0.05 + 0.02 * drop(s, 0.1), -0.12 * on(s, 0.25), -0.05 * on(s, 0.06)], upperarm_l: [0.12 * on(s, 0.25), 0, 0.05], neck_01: [0.08, 0.12 * on(s, 0.25), 0.05 + 0.04 * on(s, 0.1)] }),
  },
  // broad and rolling, as on a deck
  doran: {
    hips: (s) => [-0.034 * on(s), 0, -0.014 - 0.018 * drop(s)],
    add: (s) => ({ pelvis: [0, 0.03 * on(s, 0.2), 0.05 * on(s)], spine_01: [0.04, -0.04 * on(s, 0.2), -0.02 * on(s)], spine_03: [0.02 * drop(s, 0.1), -0.1 * on(s, 0.2), -0.08 * on(s, 0.05)], upperarm_l: [0.1 * on(s, 0.2), 0, 0.06], neck_01: [-0.02, 0.1 * on(s, 0.2), 0.07 * on(s, 0.08)] }),
  },
  // his belly first
  brigand: {
    hips: (s) => [-0.05 * on(s), -0.01, -0.024 - 0.02 * drop(s)],
    add: (s) => ({ pelvis: [-0.05, 0.05 * on(s, 0.2), 0.08 * on(s)], spine_01: [-0.07, -0.04 * on(s, 0.2), 0.02 * on(s)], spine_03: [0.02 + 0.03 * drop(s, 0.12), -0.07 * on(s, 0.2), 0.02 * on(s, 0.05)], upperarm_l: [0.1 * on(s, 0.2), 0, 0.12], neck_01: [0.06, 0.06 * on(s, 0.2), -0.05 * on(s, 0.1)] }),
  },
  // stooped, and quick, and looking behind him
  brigand2: {
    hips: (s) => [-0.018 * on(s), 0.01, -0.075 + 0.022 * drop(s, 0.12)],
    add: (s) => ({ pelvis: [0.06, 0.04 * on(s, 0.2), 0], spine_01: [0.25, -0.05 * on(s, 0.2), 0], spine_02: [0.12, 0, 0], spine_03: [0.14 + 0.03 * drop(s, 0.1), -0.08 * on(s, 0.2), -0.03 * on(s)], upperarm_l: [-0.12 + 0.14 * on(s, 0.25), 0, 0.05], upperarm_r: [-0.06, 0, 0], neck_01: [-0.36, 0.16 * on(s, 0.3), 0.06 * on(s, 0.1)] }),
  },
};

/* a clip's value at one time, for a bone */
const reader = (clip) => {
  const read = Object.fromEntries(clip.tracks.map((t) => [t.name, [t.createInterpolant(), t.times[t.times.length - 1]]]));
  return (name, time) => { const [r, end] = read[name] ?? []; return r ? Array.from(r.evaluate(Math.min(time, end))) : null; };
};

/* a row like those above, drawn over its stock idle. For each track of the
   fight's stance it gives back that track's values on the map; the sword arm
   keeps to the grip it has in the fight */
const ARM = new Set(["upperarm_r", "lowerarm_r", "hand_r"]), FINGER = /^(thumb|index|middle|ring|pinky)_/;
function draw(fighter, M, long, times) {
  const under = fighter.stock[M.from], stock = reader(under), real = reader(fighter.clips.Stance), aside = Q().setFromAxisAngle(new THREE.Vector3(0, 0, 1), M.turn), q = Q(), other = Q();
  const moves = times.map((t) => { const s = ((t - AT) / long + 1) % 1; return { hips: M.hips(s), add: Object.fromEntries(Object.entries(M.add(s)).map(([b, v]) => [b, turnBy(...v)])) }; });
  return ({ name }) => {
    const [bone, what] = name.split("."), out = [];
    times.forEach((t, i) => {
      const own = M.arm?.[bone] ?? fighter.grip?.[bone], v = what === "quaternion" && own ? [...own] : ARM.has(bone) || (M.fists && FINGER.test(bone)) ? real(name, 0) : stock(name, (t / long) * under.duration) ?? real(name, 0);
      if (what === "position" && bone === "pelvis") moves[i].hips.forEach((d, a) => { v[a] += d; });
      if (what === "quaternion") {
        q.fromArray(v);
        if (M.to?.[bone]) q.slerp(other.fromArray(M.to[bone]), M.to.much(((t - AT) / long + 1) % 1));
        if (bone === "pelvis") q.premultiply(aside);
        if (moves[i].add[bone]) q.multiply(moves[i].add[bone]);
        q.toArray(v);
        if (i && v.reduce((a, x, k) => a + x * out[out.length - 4 + k], 0) < 0) v.forEach((x, k) => { v[k] = -x; });
      }
      out.push(...v);
    });
    return out;
  };
}

/* lays something over a clip while his feet stay where that has them: M.hips and M.add are as in MAP, at(t) says how far round it is by
   then. read is the clip, see reader(). Gives back what each of the bones it touches comes to, by the name of the track. It works in the
   space of the bone everything hangs from, with the joints as far apart as they were made */
const UPRIGHT = new THREE.Vector3(0, 0, 1), LEG = ["thigh", "calf", "foot"], from = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3(), knee = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), by = new THREE.Quaternion();
const facing = (down, out) => new THREE.Matrix4().makeBasis(down, out, a.crossVectors(down, out));
/* how a leg lies: along it from the hip to the ankle, and the way its knee goes out from there */
const plane = (hip, knee, ankle) => { const down = ankle.clone().sub(hip).normalize(), out = knee.clone().sub(hip); return facing(down, out.addScaledVector(down, -out.dot(down)).normalize()); };
function overlay(bones, read, times, M, at) {
  const out = {}, put = (name, q) => { const v = q.toArray(), o = (out[name] ??= []), n = o.length - 4; if (n >= 0 && v[0] * o[n] + v[1] * o[n + 1] + v[2] * o[n + 2] + v[3] * o[n + 3] < 0) v.forEach((x, i) => { v[i] = -x; }); o.push(...v); };
  for (const t of times) {
    const s = at(t), add = M.add(s), p0 = from.clone().fromArray(read("pelvis.position", t)), p1 = p0.clone().add(a.fromArray(M.hips(s))), q0 = Q().fromArray(read("pelvis.quaternion", t)), q1 = q0.clone();
    for (const n in add) { const q = n === "pelvis" ? q1 : Q().fromArray(read(`${n}.quaternion`, t)); q.multiply(turnBy(...add[n])); if (n !== "pelvis") put(`${n}.quaternion`, q); }
    (out["pelvis.position"] ??= []).push(...p1.toArray()); put("pelvis.quaternion", q1);
    for (const side of ["l", "r"]) {
      const [thigh, calf, foot] = LEG.map((n) => ({ off: bones[`${n}_${side}`].position, q: Q().fromArray(read(`${n}_${side}.quaternion`, t)) }));
      // where the clip has the leg
      const h0 = thigh.off.clone().applyQuaternion(q0).add(p0), qt = q0.clone().multiply(thigh.q), k0 = calf.off.clone().applyQuaternion(qt).add(h0), qc = qt.clone().multiply(calf.q), f0 = foot.off.clone().applyQuaternion(qc).add(k0), qf = qc.clone().multiply(foot.q), knee0 = b.subVectors(k0, h0).normalize().clone(), shin0 = b.subVectors(f0, k0).normalize().clone();
      const was = M.knees && plane(h0, k0, f0);
      // or where he puts it instead
      const own = typeof M.feet?.[side] === "function" ? M.feet[side](s) : M.feet?.[side];
      if (own) {
        const [across, back, turned, up = 0, tip = 0] = own;
        f0.x += across; f0.y += back; f0.z += up;
        if (tip) qf.premultiply(by.setFromAxisAngle(a.set(-1, 0, 0).applyQuaternion(qf), tip));
        qf.premultiply(by.setFromAxisAngle(UPRIGHT, turned));
      }
      // and where it goes for the foot to be there still, from other hips. The knee looks the way it did, or out over his toes
      const h1 = thigh.off.clone().applyQuaternion(q1).add(p1), up = calf.off.length(), low = foot.off.length();
      dir.subVectors(f0, h1); const far = Math.min(dir.length(), (up + low) * 0.9995); dir.normalize();
      pole.subVectors(k0, h1).addScaledVector(dir, -a.subVectors(k0, h1).dot(dir)).normalize();
      if (M.knees) {
        a.set(1, 0, 0).applyQuaternion(qf).cross(UPRIGHT);      // which way his toes point, also when he is right up on them
        pole.lerp(a.addScaledVector(dir, -a.dot(dir)).normalize(), M.knees).normalize();
        // the whole leg goes round with it, or his kneecap would stay where it was
        by.setFromRotationMatrix(was.transpose().premultiply(facing(dir, pole)));
        for (const q of [qt, qc]) q.premultiply(by);
        for (const v of [knee0, shin0]) v.applyQuaternion(by);
      }
      const on = (up * up + far * far - low * low) / (2 * far);
      knee.copy(h1).addScaledVector(dir, on).addScaledVector(pole, Math.sqrt(Math.max(0, up * up - on * on)));
      qt.premultiply(by.setFromUnitVectors(knee0, b.subVectors(knee, h1).normalize()));
      qc.premultiply(by.setFromUnitVectors(shin0, b.copy(h1).addScaledVector(dir, far).sub(knee).normalize()));
      put(`thigh_${side}.quaternion`, q1.clone().invert().multiply(qt)); put(`calf_${side}.quaternion`, qt.clone().invert().multiply(qc)); put(`foot_${side}.quaternion`, qc.clone().invert().multiply(qf));
    }
  }
  return out;
}
/* the walk he goes with, "Walk". Has to be made before he is stretched into a chibi */
function gait(fighter) {
  const stock = fighter.clips.Walk_Loop, M = GAIT[fighter.key];
  if (!M) { fighter.clips.Walk = stock; return; }
  const times = ticks(stock.duration), own = overlay(fighter.bones, reader(stock), times, M, (t) => t / stock.duration);
  fighter.clips.Walk = new THREE.AnimationClip("Walk", stock.duration, stock.tracks.map((was) => (own[was.name] ? new was.constructor(was.name, times, own[was.name]) : was)));
}
/* and before a critical blow he gathers himself on the legs he has in his guard, or his feet would come together under him first */
function braced(fighter, F) {
  const was = fighter.clips.Brace, times = ticks(was.duration), low = Object.entries(F.add(AT)).filter(([bone]) => /^(pelvis|spine)/.test(bone));
  const own = overlay(fighter.bones, reader(was), times, { ...F, hips: () => F.hips(AT), add: () => Object.fromEntries(low) }, () => AT);
  fighter.clips.Brace = new THREE.AnimationClip("Brace", was.duration, was.tracks.map((t) => (own[t.name] ? new t.constructor(t.name, times, own[t.name]) : t)));
}
const ticks = (long) => { const n = Math.round(long * FPS); return Array.from({ length: n + 1 }, (_, i) => (i / n) * long); };

/* another way of standing that is only ever seen on the map, as a clip of its own */
export function mapClip(fighter, name, M) {
  const long = fighter.clips.Stance.duration * M.rounds, times = ticks(long), values = draw(fighter, M, long, times);
  fighter.clips[name] = new THREE.AnimationClip(name, long, fighter.clips.Stance.tracks.map((was) => new was.constructor(was.name, times, values(was))));
}

/* A clip with two sets of values, the map's and the fight's. tracks: for each of its tracks what that is like, and both of its sets */
class Both {
  constructor(fighter, name, long, times, tracks) {
    Object.assign(this, { fighter, name, long, last: times.length - 1, parts: [], k: 1 });
    fighter.clips[name] = new THREE.AnimationClip(name, long, tracks.map(({ was, one, other }) => {
      const turns = was.name.endsWith(".quaternion"), size = turns ? 4 : 3;
      // the shorter way round from the one to the other
      if (turns) for (let i = 0; i < one.length; i += 4) if (one[i] * other[i] + one[i + 1] * other[i + 1] + one[i + 2] * other[i + 2] + one[i + 3] * other[i + 3] < 0) for (let k = i; k < i + 4; k++) other[k] = -other[k];
      const track = new was.constructor(was.name, one.length > size ? times : [0], one);
      this.parts.push({ values: track.values, real: Float32Array.from(one), map: Float32Array.from(other), turns, size });
      return track;
    }));
  }

  /* 0 is how he stands on the map, 1 in a fight. On the way from one to the other that changes in every picture, and there are a hundred moments in it for
     each of his bones. So then only those are worked out that come up before the next picture, and its beginning, which is looked at by itself: see
     during() in fighter.js */
  to(k) {
    if (k === this.k) return;
    this.k = k;
    const { name, last, long, fighter: { mixer, clips } } = this;
    if (k <= 0 || k >= 1) { this.blend(k, 0, last); return; }
    const now = Math.floor((mixer.existingAction(clips[name])?.time ?? 0) / long * last), soon = Math.ceil(SOON / long * last);
    this.blend(k, 0, 1); this.blend(k, Math.max(0, now - 1), Math.min(last, now + soon));
    if (now + soon > last) this.blend(k, 0, Math.min(last, now + soon - last));      // it goes round
  }
  /* from one of its moments to another */
  blend(k, from, to) {
    for (const { values, real, map, turns, size } of this.parts) {
      const end = Math.min(values.length, (to + 1) * size);
      for (let i = from * size; i < end; i++) values[i] = map[i] + (real[i] - map[i]) * k;
      if (turns) for (let i = from * size; i < end; i += 4) { const l = Math.hypot(values[i], values[i + 1], values[i + 2], values[i + 3]); for (let j = i; j < i + 4; j++) values[j] /= l; }
    }
  }
}

export class Idle {
  /* takes the place of the fighter's own stance, which is what it is at 1 */
  constructor(fighter) {
    const M = MAP[fighter.key], fight = fighter.clips.Stance, long = fight.duration * M.rounds, times = ticks(long), real = reader(fight), map = draw(fighter, M, long, times);
    const again = (name, t) => real(name, t % fight.duration || (t && fight.duration)), F = FIGHT[fighter.key], guard = (times) => (F ? overlay(fighter.bones, again, times, F, (t) => ((t - AT) / long + 1) % 1) : {}), own = guard(times);
    this.fighter = fighter;
    if (M.haft) fighter.second = (time) => { const s = ((time - AT) / long + 1) % 1; return THREE.MathUtils.lerp(M.haft(s), F.haft(s), this.k); };
    // how he stands at his tallest, on the map and in a fight. That is what he goes down from when he is worn out, see tires()
    const calm = guard([AT]), low = draw(fighter, M, long, [AT]);
    this.well = [(name) => low({ name }), (name) => calm[name] ?? again(name, AT)];
    gait(fighter);
    if (F?.knees) braced(fighter, F);
    this.stance = new Both(fighter, "Stance", long, times, fight.tracks.map((was) => ({ was, one: own[was.name] ?? times.flatMap((t) => again(was.name, t)), other: map(was) })));
    this.k = 1;
  }

  /* and how he stands once there is little life left in him, "Worn", see worn.js. sizes: his measures on the map and in a fight, see arms() there */
  tires(sizes) {
    const { fighter } = this, W = WORN[fighter.key], { bones, clips, key } = fighter;
    if (!W) return;
    this.short = {};
    const times = ticks(W.long), at = (t) => (t / W.long) % 1, [map, fight] = ["map", "fight"].map((where, i) => {
      const M = wornBy(key, where), read = this.well[i], out = overlay(bones, read, times, M, at);
      this.short[where] = arms(fighter, M, read, times, at, out, sizes[i]);
      return (name) => out[name] ?? read(name);
    });
    const whole = (v, n) => (v.length > n ? v : times.flatMap(() => [...v]));
    this.worn = new Both(fighter, "Worn", W.long, times, clips.Stance.tracks.map((was) => {
      let one = [...fight(was.name)], other = [...map(was.name)];
      if (one.length !== other.length) { const n = was.name.endsWith(".quaternion") ? 4 : 3; one = whole(one, n); other = whole(other, n); }
      return { was, one, other };
    }));
    if (LIMP[key]) this.limps(sizes);
    const hangs = hanging(key);
    fighter.droop = (time) => hangs(time, this.k);
    fighter.prop = Prop.for(fighter);
    this.to(this.k);
  }

  /* and how he walks then, "Limp", see limp.js */
  limps(sizes) {
    const { fighter } = this, { bones, clips, key } = fighter, { duration: long, tracks } = clips.Walk, times = ticks(long), stock = reader(clips.Walk), step = steps(key), at = (t) => step(t / long), read = (name, t = 0) => stock(name, at(t) * long);
    const [map, fight] = ["map", "fight"].map((where, i) => {
      const M = limpBy(key, where), out = overlay(bones, read, times, M, at);
      this.short[`${where} limp`] = arms(fighter, M, read, times, at, out, sizes[i]);
      return (name) => { const own = out[name]; return !own ? times.flatMap((t) => read(name, t)) : own.length > 4 ? own : times.flatMap(() => own); };
    });
    this.limp = new Both(fighter, "Limp", long, times, tracks.map((was) => ({ was, one: fight(was.name), other: map(was.name) })));
  }

  to(k) { this.k = k; this.stance.to(k); this.worn?.to(k); this.limp?.to(k); if (this.fighter.prop) this.fighter.prop.k = k; }
}
