/* what a unit does when it is picked on the map: the weapon goes up, high
   over his shoulder, on round behind it, and comes down into a guard, on bent
   knees and ready to go, until he is sent off or let go of again. It is all
   one movement and never comes to a stop: in the guard the point of the
   weapon goes on drawing slow rings in the air.

   The body is a clip of its own, "Ready", made as the idles in idle.js are.
   The arms are posed on top of it by Fighter.hold(), so that the weapon goes
   where it is told to and its edge is always away from his hand. On the way
   out they come down the shortest way into whatever he does next, a walk, an
   idle or a blow. */

import * as THREE from "three";
import { ARCHER, HIP, bowPose } from "../../remake/archery.js";
import { tracks } from "../../remake/track.js";
import { mapClip } from "./idle.js";

const UP_IN = 0.32, DOWN_IN = 0.34, CUT_IN = 0.12;   // seconds for the arms to go over to this from the clip, to go back, and to go back when a blow will not wait
const { smoothstep } = THREE.MathUtils;
const wave = (s, late = 0) => Math.sin((s - late) * Math.PI * 2);

/* body: a row like the ones in idle.js. arms: [seconds since he was picked,
   pose for hold()]; the last is the guard. The map is seen from high in the
   south, and a blade that points at the lens is hardly seen at all, so there
   are two sets: toward is for when he faces us, across for every other way.
   ring: how wide the rings are that he draws in the guard, against the length
   of the weapon, and round how long one takes, in seconds */
const LEFT = { low: { upper: [0.4, -1, 0], fore: [0.15, -0.7, 0.7], thumb: [-0.6, 0.6, 0.3] }, up: { upper: [0.5, -1, 0.1], fore: [-0.05, -0.2, 1], thumb: [-0.6, 0.8, 0] } };
const sweep = { twist: 0, l: LEFT.low, r: { upper: [0.6, -1, -0.2], fore: [0.5, -0.8, 0.5], blade: [0.5, -0.3, 1], edge: [0.3, -1, 0] } };
export const READY = {
  kaelen: {
    body: {
      from: "Idle_Loop", turn: -0.4, rounds: 1,
      hips: (s) => [0.01 * wave(s), 0, -0.07 - 0.012 * wave(s, 0.1)],
      add: (s) => ({
        spine_01: [0.1 + 0.02 * wave(s), 0, 0], spine_03: [-0.04 - 0.03 * wave(s, 0.15), 0, 0], neck_01: [-0.04, 0, 0],
        thigh_l: [0, 0, -0.16], foot_l: [0, 0, 0.16], thigh_r: [0, 0, 0.16], foot_r: [0, 0, -0.16],
      }),
    },
    toward: [
      [0, sweep],
      [0.42, { twist: -0.15, l: LEFT.up, r: { upper: [0.9, 0.6, 0.1], fore: [0.3, 1, 0.3], blade: [0.35, 1, -0.2], edge: [0.5, 0.1, 1] } }],
      [0.8, { twist: -0.2, l: LEFT.up, r: { upper: [0.95, 0.4, 0], fore: [0.35, 1, 0.25], blade: [0.65, 0.95, -0.7], edge: [0.5, 0.2, 1] } }],
      [1.4, { twist: -0.1, l: LEFT.up, r: { upper: [1, -0.35, 0], fore: [0.5, 0.6, 0.8], blade: [0.5, 1, 0.1], edge: [0.4, -0.1, 1] } }],
    ],
    across: [
      [0, sweep],
      [0.42, { twist: -0.05, l: LEFT.up, r: { upper: [1, 0.35, 0.7], fore: [0.35, 0.85, 0.75], blade: [0.2, 0.95, 0.8], edge: [0.2, -0.5, 1] } }],
      [0.8, { twist: -0.12, l: LEFT.up, r: { upper: [1, 0.2, 0.6], fore: [0.4, 0.9, 0.6], blade: [0.1, 1, 0.25], edge: [0.2, -0.4, 1] } }],
      [1.4, { twist: 0, l: LEFT.up, r: { upper: [1, -0.45, 0.6], fore: [0.35, 0.15, 1], blade: [0.12, 0.7, 1], edge: [0.1, -0.9, 0.8] } }],
    ],
    ring: 0.24, round: 2.4,
  },
};
READY.garrick = READY.mercenary = READY.kaelen;

/* his lance goes up off the ground and level over his head, and comes down
   under his arm with the shield before him */
export const SHIELD = { low: { upper: [0.9, -1, 0.1], fore: [-0.8, 0, 1], thumb: [-0.12, 1, -0.05] }, up: { upper: [0.45, -0.75, 0.7], fore: [-0.2, 0.25, 1], thumb: [-0.05, 1, -0.2] } };
const post = { twist: 0, l: SHIELD.low, r: { upper: [1, -0.8, -0.15], fore: [0.9, -0.1, 0.7], blade: [0.04, 1, 0], edge: [0, 0, 1] } };
READY.bram = {
  body: {
    from: "Idle_Loop", turn: -0.35, rounds: 1,
    hips: (s) => [0.008 * wave(s), 0, -0.075 - 0.01 * wave(s, 0.1)],
    add: (s) => ({
      spine_01: [0.12 + 0.02 * wave(s), 0, 0], spine_03: [-0.02 - 0.03 * wave(s, 0.15), 0, 0], neck_01: [-0.05, 0, 0],
      thigh_l: [0, 0, -0.18], foot_l: [0, 0, 0.18], thigh_r: [0, 0, 0.18], foot_r: [0, 0, -0.18],
    }),
  },
  toward: [
    [0, post],
    [0.4, { twist: -0.1, l: SHIELD.low, r: { upper: [1, 0.4, 0], fore: [0.75, 1, 0.1], blade: [0.35, 1, -0.2], edge: [0, 0.2, 1] } }],
    [0.8, { twist: -0.2, l: SHIELD.up, r: { upper: [1, 0.25, -0.1], fore: [0.7, 1, 0.2], blade: [0.7, 0.8, 0.1], edge: [0.1, -0.3, 1] } }],
    [1.4, { twist: -0.15, l: SHIELD.up, r: { upper: [1, -0.55, -0.3], fore: [0.6, 0.1, 0.9], blade: [0.5, 0.9, 0.45], edge: [0, -0.45, 1] } }],
  ],
  across: [
    [0, post],
    [0.4, { twist: -0.1, l: SHIELD.low, r: { upper: [1, 0.5, 0.1], fore: [0.3, 1, 0.15], blade: [0.15, 1, 0.1], edge: [0, -0.1, 1] } }],
    [0.8, { twist: -0.2, l: SHIELD.up, r: { upper: [1, 0.35, -0.2], fore: [0.25, 1, 0.2], blade: [0.1, 0.45, 1], edge: [0, -1, 0.45] } }],
    [1.4, { twist: -0.1, l: SHIELD.up, r: { upper: [1, -0.8, -0.35], fore: [0.5, -0.05, 1], blade: [0.12, 0.3, 1], edge: [0, -1, 0.3] } }],
  ],
  ring: 0.12, round: 2.8,
};

/* she has an arrow out of her quiver and on the string, half drawn, and the bow looks about for its mark */
const half = (upper, fore, blade) => bowPose(-0.05, upper, fore, blade, { upper: [1, -0.25, 0.1], fore: [0, 0, 1], thumb: [0, 1, 0], hook: 1, draw: 0.12 }, 1);
const archer = ({ rest, reach, pull, bring, nock }, last) => {
  const aside = { ...rest, r: { ...rest.r, upper: [1, -0.75, -0.15], fore: [0.6, -0.9, 0.2] } };      // her hand comes to a quiver from outside, for on the map it hangs where one at the hip is
  return [[0, aside], [0.36, reach], [0.44, reach], [0.66, pull], [0.82, bring], [0.98, nock], [1.4, last]];
};
const bowUp = (poses) => ({ toward: archer(poses, half([0.45, -0.6, 0.8], [-0.15, 0.05, 1], [0.4, 1, 0.05])), across: archer(poses, half([0.3, -0.6, 0.9], [-0.25, 0.05, 1], [0.16, 1, 0.08])) });      // from ARCHER or HIP
READY.nessa = {
  body: {
    from: "Idle_Loop", turn: -0.5, rounds: 1,
    hips: (s) => [0.01 * wave(s), 0, -0.06 - 0.01 * wave(s, 0.1)],
    add: (s) => ({
      spine_01: [0.05 + 0.02 * wave(s), 0, 0], spine_03: [-0.02 - 0.03 * wave(s, 0.15), 0, 0], neck_01: [-0.03, 0, 0],
      thigh_l: [0, 0, -0.14], foot_l: [0, 0, 0.14], thigh_r: [0, 0, 0.14], foot_r: [0, 0, -0.14],
    }),
  },
  ...bowUp(HIP),
  ring: 0.1, round: 3,
};
READY.soldier = READY.bram;
/* His front foot is not turned in, for he stands wider. And he does not twirl a thing like that. While he waits it stands on the ground beside him. To have it up he gets
   his back under it, hauls it over his shoulder and lets it fall into his guard, and it goes on down further than he would like before he has it where he wants it */
READY.bram = {
  ...READY.bram, body: { ...READY.bram.body, add: (s) => ({ ...READY.soldier.body.add(s), thigh_l: [0, -0.3, -0.15], foot_l: [0, 0, 0.15] }) },
  stands: { foot: [0.5, 0.16], elbow: [1, -0.6, -0.5], pose: { twist: 0, l: SHIELD.low, r: { upper: [1, -0.8, -0.15], fore: [0.9, -0.1, 0.7], blade: [0.04, 1, -0.04], edge: [0, 0, 1] } } },
  // his back meanwhile, as bends in fighter.js: forward, round to his left, over onto his right side
  back: [[0, [0, 0, 0]], [0.2, [0.17, -0.06, 0.13]], [0.62, [-0.2, -0.12, -0.12]], [0.78, [-0.14, -0.06, -0.06]], [1, [0.24, 0.12, 0.05]], [1.2, [0.07, 0.03, 0]], [1.55, [0, 0, 0]]],
  toward: [
    [0, post],
    [0.2, { twist: -0.05, l: SHIELD.low, r: { upper: [1, -0.75, -0.1], fore: [0.85, 0, 0.6], blade: [0.12, 1, -0.12], edge: [0, 0.1, 1] } }],
    [0.62, { twist: -0.22, l: SHIELD.low, r: { upper: [1, 0.4, 0], fore: [0.7, 1, 0.1], blade: [0.2, 1, -0.5], edge: [0, 0.4, 1] } }],
    [0.76, { twist: -0.22, l: SHIELD.low, r: { upper: [1, 0.42, 0], fore: [0.7, 1, 0.2], blade: [0.35, 1, -0.15], edge: [0, 0.1, 1] } }],
    [1, { twist: -0.05, l: SHIELD.up, r: { upper: [1, -0.75, -0.25], fore: [0.6, -0.15, 0.9], blade: [0.6, 0.55, 0.75], edge: [0, -0.7, 0.6] } }],
    [1.2, { twist: -0.15, l: SHIELD.up, r: { upper: [1, -0.5, -0.3], fore: [0.6, 0.14, 0.9], blade: [0.48, 0.98, 0.4], edge: [0, -0.4, 1] } }],
    [1.55, { twist: -0.15, l: SHIELD.up, r: { upper: [1, -0.55, -0.3], fore: [0.6, 0.1, 0.9], blade: [0.5, 0.9, 0.45], edge: [0, -0.45, 1] } }],
  ],
  across: [
    [0, post],
    [0.2, { twist: -0.05, l: SHIELD.low, r: { upper: [1, -0.75, -0.1], fore: [0.85, 0, 0.6], blade: [0.08, 1, -0.12], edge: [0, 0.1, 1] } }],
    [0.62, { twist: -0.24, l: SHIELD.low, r: { upper: [1, 0.45, 0.05], fore: [0.35, 1, 0.1], blade: [0.12, 1, -0.55], edge: [0, 0.5, 1] } }],
    [0.76, { twist: -0.24, l: SHIELD.low, r: { upper: [1, 0.45, 0], fore: [0.3, 1, 0.25], blade: [0.12, 1, -0.05], edge: [0, 0, 1] } }],
    [1, { twist: 0, l: SHIELD.up, r: { upper: [1, -0.95, -0.25], fore: [0.5, -0.38, 1], blade: [0.12, -0.12, 1], edge: [0, -1, -0.12] } }],
    [1.2, { twist: -0.1, l: SHIELD.up, r: { upper: [1, -0.78, -0.35], fore: [0.5, 0, 1], blade: [0.12, 0.38, 1], edge: [0, -1, 0.38] } }],
    [1.55, { twist: -0.1, l: SHIELD.up, r: { upper: [1, -0.8, -0.35], fore: [0.5, -0.05, 1], blade: [0.12, 0.3, 1], edge: [0, -1, 0.3] } }],
  ],
};
READY.sniper = { ...READY.nessa, ...bowUp(ARCHER) };

/* her branch goes up over her head and comes down before her, its coal to the front, and her free hand opens beside it */
const bough = (twist, upper, fore, blade, r) => ({ twist, l: { upper, fore, blade, edge: [0, -blade[2], blade[1]] }, r });
const calm = (turn, sink) => ({
  from: "Idle_Loop", turn, rounds: 1,
  hips: (s) => [0.012 * wave(s), 0, sink - 0.01 * wave(s, 0.1)],
  add: (s) => ({
    spine_01: [0.05 + 0.02 * wave(s), 0, 0], spine_03: [-0.03 - 0.03 * wave(s, 0.15), 0, 0], neck_01: [-0.03, 0, 0],
    thigh_l: [0, 0, -0.12], foot_l: [0, 0, 0.12], thigh_r: [0, 0, 0.12], foot_r: [0, 0, -0.12],
  }),
});
const hang = bough(0, [0.8, -1, 0.25], [0.6, 0.05, 0.9], [0.28, 1, 0.12], { upper: [0.6, -1, 0.05], fore: [0.35, -0.75, 0.7], thumb: [-0.4, 0.6, 0.5] });
READY.ilya = {
  body: calm(-0.45, -0.05),
  toward: [
    [0, hang],
    [0.42, bough(0.1, [1, 0.35, 0.2], [0.5, 1, 0.3], [0.55, 1, -0.05], { upper: [0.6, -0.9, 0.4], fore: [0, 0.2, 1], thumb: [-0.5, 0.7, 0] })],
    [0.85, bough(-0.1, [1, 0, 0.45], [0.45, 0.8, 0.7], [0.5, 1, 0.2], { upper: [0.9, -0.7, 0.1], fore: [0.4, 0.5, 0.8], thumb: [-0.3, 0.7, -0.6] })],
    [1.4, bough(-0.2, [0.95, -0.55, 0.5], [0.45, 0.35, 1], [0.42, 1, 0.3], { upper: [1, -0.65, -0.1], fore: [0.6, 0.65, 0.6], thumb: [-0.2, 0.6, -0.9] })],
  ],
  across: [
    [0, hang],
    [0.42, bough(0.1, [1, 0.35, 0.4], [0.35, 1, 0.4], [0.35, 1, 0.05], { upper: [0.6, -0.9, 0.4], fore: [0, 0.2, 1], thumb: [-0.5, 0.7, 0] })],
    [0.85, bough(-0.1, [0.9, 0, 0.7], [0.25, 0.7, 0.9], [0.2, 1, 0.35], { upper: [0.9, -0.7, 0.1], fore: [0.4, 0.5, 0.8], thumb: [-0.3, 0.7, -0.6] })],
    [1.4, bough(-0.25, [0.8, -0.5, 0.85], [0.2, 0.3, 1], [0.15, 1, 0.55], { upper: [1, -0.6, -0.35], fore: [0.5, 0.65, 0.5], thumb: [-0.2, 0.6, -0.9] })],
  ],
  ring: 0.14, round: 3.2,
};

/* her staff leaves the ground, goes up into the light and comes down to a slant across her, in both hands or nearly */
const pole = (twist, upper, fore, blade, l) => ({ twist, l, r: { upper, fore, blade, edge: [0, -blade[2], blade[1]] } });
const lean = pole(0, [0.85, -1, 0.15], [0.75, 0, 0.8], [0.1, 1, 0.04], { upper: [0.5, -1, 0.05], fore: [-0.45, -0.55, 0.75], thumb: [-0.4, 1, 0.2] });
READY.mira = {
  body: calm(-0.35, -0.045),
  toward: [
    [0, lean],
    [0.42, pole(-0.05, [1, 0.25, 0.3], [0.55, 1, 0.4], [0.25, 1, 0], { upper: [0.55, -0.9, 0.4], fore: [-0.3, 0.1, 1], thumb: [-0.3, 1, 0] })],
    [0.85, pole(-0.1, [1, 0, 0.35], [0.6, 0.8, 0.6], [0.4, 1, 0.1], { upper: [0.6, -0.7, 0.6], fore: [-0.3, 0.4, 1], thumb: [-0.3, 1, -0.2] })],
    [1.4, pole(-0.1, [1, -0.6, 0.3], [0.6, 0.25, 0.9], [0.4, 1, 0.22], { upper: [0.6, -0.8, 0.5], fore: [-0.35, 0.45, 1], thumb: [-0.3, 0.9, -0.4] })],
  ],
  across: [
    [0, lean],
    [0.42, pole(-0.05, [1, 0.25, 0.5], [0.4, 1, 0.5], [0.15, 1, 0.05], { upper: [0.55, -0.9, 0.4], fore: [-0.3, 0.1, 1], thumb: [-0.3, 1, 0] })],
    [0.85, pole(-0.05, [0.95, 0, 0.6], [0.4, 0.7, 0.8], [0.12, 1, 0.3], { upper: [0.6, -0.7, 0.6], fore: [-0.3, 0.4, 1], thumb: [-0.3, 1, -0.2] })],
    [1.4, pole(-0.05, [0.9, -0.6, 0.55], [0.35, 0.2, 1], [0.1, 1, 0.42], { upper: [0.6, -0.8, 0.5], fore: [-0.35, 0.45, 1], thumb: [-0.3, 0.9, -0.4] })],
  ],
  ring: 0.09, round: 3.4,
};
/* his left hand lets go of the axe, and the right one swings it up over his shoulder and down again before him, where the left one
   has hold of it once more. It stays low all the while: up there with the axe its arm would go through his neck.
   haft: where on it that hand is, and clasp: how much it has hold of it, see Fighter.clasp() */
const OPEN = { upper: [0.6, -1, 0.1], fore: [0.12, -0.35, 1], thumb: [-0.5, 0.8, 0.2] }, OUT = { upper: [0.75, -0.9, -0.05], fore: [0.4, -0.45, 0.85], thumb: [-0.5, 0.8, 0.2] };
const swung = (twist, l, clasp, upper, fore, blade, edge) => ({ twist, l: { ...l, haft: 0.34, clasp }, r: { upper, fore, blade, edge } });
const level = swung(0, OPEN, 1, [0.68, -1, 0.24], [-0.05, -0.42, 1], [-1, 0.2, 0.2], [0.2, -0.6, 1]);
READY.doran = {
  body: {
    from: "Idle_Loop", turn: -0.35, rounds: 1, fists: true,
    hips: (s) => [-0.01 + 0.012 * wave(s), 0, -0.085 - 0.012 * wave(s, 0.1)],
    add: (s) => ({
      spine_01: [0.14 + 0.02 * wave(s), 0, 0.02], spine_03: [0.02 - 0.03 * wave(s, 0.15), 0, 0], neck_01: [-0.07, 0, 0],
      thigh_l: [0, 0, -0.2], foot_l: [0, 0, 0.2], thigh_r: [0, 0, 0.2], foot_r: [0, 0, -0.2],
    }),
  },
  toward: [
    [0, level],
    [0.16, swung(0, OPEN, 0, [0.75, -0.9, 0.3], [0.15, -0.1, 1], [-0.45, 0.6, 0.7], [0.1, -0.7, 1])],
    [0.42, swung(-0.05, OUT, 0, [1, -0.25, 0.3], [0.45, 0.8, 0.6], [0.45, 1, 0.3], [0.3, -0.3, 1])],
    [0.78, swung(-0.18, OUT, 0, [1, -0.1, 0], [0.4, 1, 0.1], [0.8, 0.8, -0.6], [0.5, 0.4, 1])],
    [1.1, swung(0, OPEN, 0, [0.9, -0.6, 0.3], [0.3, 0.4, 1], [0.35, 0.9, 0.7], [0.2, -0.6, 1])],
    [1.42, swung(0.02, OPEN, 1, [0.72, -1, 0.36], [0, -0.3, 1], [-0.7, 0.55, 0.55], [0.15, -0.7, 1])],
  ],
  across: [
    [0, level],
    [0.16, swung(0, OPEN, 0, [0.75, -0.9, 0.3], [0.15, -0.1, 1], [-0.45, 0.6, 0.7], [0.1, -0.7, 1])],
    [0.42, swung(-0.05, OUT, 0, [1, -0.2, 0.4], [0.4, 0.85, 0.6], [0.3, 1, 0.45], [0.2, -0.45, 1])],
    [0.78, swung(-0.18, OUT, 0, [1, -0.1, 0.1], [0.35, 1, 0.15], [0.5, 1, -0.6], [0.3, 0.5, 1])],
    [1.1, swung(0, OPEN, 0, [0.9, -0.6, 0.3], [0.25, 0.35, 1], [0.2, 0.85, 0.9], [0.1, -0.8, 0.9])],
    [1.42, swung(0.02, OPEN, 1, [0.75, -1, 0.2], [0, -0.3, 1], [-0.4, 0.55, 0.9], [0.05, -0.8, 0.7])],
  ],
  ring: 0.12, round: 2.6,
};

READY.brigand = READY.brigand2 = READY.kaelen;

const mix = (a, b, k) => (typeof a === "number" ? THREE.MathUtils.lerp(a, b, k) : Array.isArray(a) ? a.map((x, i) => mix(x, b[i], k)) : Object.fromEntries(Object.keys(a).map((n) => [n, mix(a[n], b[n], k)])));
/* his arms with the ring laid over them, s of the way round it and so wide. The wrist of the arm with the weapon leads, its
   forearm and then its elbow come after in smaller ones, and the other arm goes the other way to keep the balance */
const by = ([out, up, ahead], x, y, z) => [out + x, up + y, ahead + z];
const circle = (pose, s, wide) => {
  const { twist, l, r } = pose, at = (late, size) => [wide * size * wave(s + 0.25, late), wide * size * wave(s, late)], [a, b] = at(0, 1), [c, d] = at(0.1, 0.45), [e, f] = at(0.2, 0.3);
  const lead = (p) => ({ ...p, upper: by(p.upper, 0, f, e), fore: by(p.fore, c, d, 0), blade: by(p.blade, a, 0, b) }), other = (p) => ({ ...p, upper: by(p.upper, 0, -f, 0), fore: by(p.fore, 0, -d, e) });
  return { ...pose, twist: twist - f * 0.5, l: l.blade ? lead(l) : other(l), r: r.blade ? lead(r) : other(r) };
};

const LIFTS = 0.28, SETS = 0.4;      // seconds for him to have a weapon that stands on the ground off it, and back there
const BACK = [["spine_01", 0.3], ["spine_02", 0.3], ["spine_03", 0.4]];
const foot = new THREE.Vector3(), fist = new THREE.Vector3(), out = new THREE.Vector3(), ahead = new THREE.Vector3();

export class Ready {
  constructor(fighter) {
    const R = (this.row = READY[fighter.key]);
    this.f = fighter;
    this.toward = tracks(R.toward); this.across = tracks(R.across);
    this.last = R.toward.at(-1)[0];
    if (R.back) this.back = tracks(R.back);
    if (R.stands) this.low = lowest(fighter.weapon);
    mapClip(fighter, "Ready", R.body);
    this.reset();
  }
  /* on: how far his arms are in all this. up: how much of that is his guard, and the rest of it is that he has his weapon on the ground. t: how long ago he was picked.
     raised: how far off the ground that weapon is while he takes a step with it, metres */
  reset() { this.on = this.t = this.raised = 0; this.up = this.row.stands ? 0 : 1; }

  /* where his fist has to be, in the world, for the foot of his weapon to stand on the ground where it should */
  planted() {
    const { f: { root, weapon, feet }, row: { stands: { foot: [side, front], pose: { r: { blade } } } } } = this, { position: p, quaternion: q } = root;
    const long = foot.set(0, this.low, 0).applyMatrix4(weapon.matrixWorld).distanceTo(fist.setFromMatrixPosition(weapon.matrixWorld)) / Math.hypot(...blade);
    out.set(-1, 0, 0).applyQuaternion(q); ahead.set(0, 0, 1).applyQuaternion(q);
    foot.copy(p).addScaledVector(out, side).addScaledVector(ahead, front); foot.y += THREE.MathUtils.clamp(feet.slope(foot.x, foot.z) - feet.slope(p.x, p.z), -0.3, 0.3) + this.raised;
    return foot.addScaledVector(out, blade[0] * long).addScaledVector(ahead, blade[2] * long).setY(foot.y + blade[1] * long).clone();
  }

  /* picked: whether he is. rush: whether a blow is about to have his arms. yaw: which way he is turned, 0 when it is to us. waits: whether he only stands about on the map */
  step(dt, picked, rush, yaw, waits) {
    const { f, row: { ring, round, stands } } = this, there = picked || !!(stands && waits);
    if (picked && !(this.on && this.up)) this.t = 0;
    if (!there && !this.on) return;
    this.on = THREE.MathUtils.clamp(this.on + (there ? dt / UP_IN : -dt / (rush ? CUT_IN : DOWN_IN)), 0, 1);
    if (stands && there) this.up = THREE.MathUtils.clamp(this.up + (picked ? dt / LIFTS : -dt / SETS), 0, 1);
    this.t += dt;
    this.bent = this.back && !rush && this.up && this.on ? this.bends() : null;
    if (this.back && !rush) f.flex = this.bent;
    if (!this.on) { f.pose = { on: 0 }; return; }
    const { t, last } = this, up = smoothstep(this.up, 0, 1), on = smoothstep(this.on, 0, 1);
    let pose = stands?.pose;
    if (up) {
      const guard = mix(this.across(this.t), this.toward(this.t), smoothstep(Math.cos(yaw), 0.3, 0.9));
      // the ring begins while the weapon is still on its way down, and goes the same way it does, so that the one runs over into the other
      const whole = circle(guard, (t - last) / round, ring * smoothstep(t, last * 0.4, last));
      pose = up < 1 ? mix(pose, whole, up) : whole;
    }
    f.pose = { ...pose, on, ...(up < 1 && { r: { ...pose.r, fist: this.planted(), elbow: stands.elbow, grip: 1 - up } }) };
  }

  bends() {
    const v = this.back(this.t), k = smoothstep(this.on, 0, 1) * smoothstep(this.up, 0, 1);
    return Object.fromEntries(BACK.map(([bone, share]) => [bone, v.map((x) => x * share * k)]));
  }
}

/* how far down a weapon goes from the middle of the fist it is in, by its own measure */
function lowest(weapon) {
  let low = 0;
  weapon.updateWorldMatrix(true, true);
  const into = weapon.matrixWorld.clone().invert(), p = new THREE.Vector3(), m = new THREE.Matrix4();
  weapon.traverse((o) => { const at = o.geometry?.attributes.position; if (!at) return; m.multiplyMatrices(into, o.matrixWorld); for (let i = 0; i < at.count; i++) low = Math.min(low, p.fromBufferAttribute(at, i).applyMatrix4(m).y); });
  return low;
}
