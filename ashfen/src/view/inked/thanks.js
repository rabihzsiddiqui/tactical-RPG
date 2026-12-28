/* what somebody does when Mira has healed them: each of them has a way of
   saying thank you that is theirs and nobody else's.

   Kaelen turns his blade away from her, lays his hand on his heart and closes
   his eyes. Bram comes to attention, and the foot of his lance strikes the
   ground. Nessa goes up on her toes and flicks two fingers at her from her
   brow. Doran rolls the shoulder that hurt until it is as good as new, laughs
   and puts up his fist. Ilya breathes over her palm, and what was a small
   flame goes over to Mira as a swarm of sparks.

   None of this is a clip. The stance goes on underneath, and the arms, the
   back, the hips and the feet are led by hand, as in struck.js. Times are in
   seconds and places in metres. */

import * as THREE from "three";
import { tracks } from "../../remake/track.js";
import { tween } from "../anim.js";
import { SHIELD } from "./ready.js";
import { touch } from "./magic.js";
import { HEAD, Rooted, SPINE, add, bend, course } from "./rooted.js";

const { lerp, smoothstep } = THREE.MathUtils;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const spot = V(), tail = V(), was = V(), fist = V(), across = V(), UP = V(0, 1, 0), round = new THREE.Quaternion(), rolls = new THREE.Quaternion();
const PACE = 1.18;           // how much quicker all of it goes than the times below say
const LANCE = 0.86;          // how much of his lance is below his fist
const BACK = 0.45;           // how long before the end the arms begin to go back to where the stance has them

/* his shield down at his side, so that it hides neither his face nor his chest */
const SIDE = { upper: [0.6, -1, -0.12], fore: [0.12, -0.8, 0.7], thumb: [-0.05, 0.7, 0.8] };
/* the axe before him as in his stance, on its way up, and over his right shoulder with its head behind him, out of the way of his neck.
   His left hand has let go of it and does something of its own */
const AXE = {
  low: { upper: [0.6, -0.79, -0.11], fore: [0.02, -0.32, 0.95], blade: [-0.31, 0.44, 0.84], edge: [0.09, -0.87, 0.48] },
  up: { upper: [0.7, -0.9, 0.2], fore: [0.2, 0.55, 0.85], blade: [0.2, 1, 0.2], edge: [0, -0.2, 1] },
  over: { upper: [0.7, -1, 0.3], fore: [0.3, 0.9, 0.72], blade: [0.42, 0.34, -1], edge: [0.3, 1, 0.45] },
};
const ROLLED = { upper: [0.7, -1, 0.05], fore: [0.3, 0.1, 1], thumb: [-0.4, 1, 0] }, OPEN = { upper: [0.6, -1, 0.1], fore: [0.12, -0.35, 1], thumb: [-0.5, 0.8, 0.2] };
const axe = (l, r = AXE.over) => ({ twist: 0, l: { ...l, haft: 0.34, clasp: 0 }, r });

/* Bram comes to attention out of his wide stance. His weight goes over onto the front leg first, the heel of the hind one comes up, and that foot steps
   in beside the other. As it lands his hips face her, they are over the middle of both feet, and his knees are straight. On the way back his hips go
   first as well, and the foot reaches back after them and comes down on its toes.
   Everything here is counted from where his stance has him by then: ahead, and to his right. Gives where his hips go, [ahead, to his right, up], what
   his feet do, how far each of them is turned, how far his hips are, and how much his knees point straight ahead */
const APART = 0.24, TOES = [-0.13, 0.2];       // how far his feet are apart when he stands at attention, in his own measure, and which way the front one points then and the hind one, radians to his right
const STRAIGHT = 0.985;                      // and how straight his legs are, 1 is all the way
function attention({ f, line, back, prints, hind, steep }) {
  const { x: wide, y: tall } = f.rig.scale, fore = 1 - hind;      // on the map he is drawn wider than he is tall
  const own = (p) => ({ ahead: -p.x * back, right: -p.z * back, y: p.y }), at = (n) => own(line.local(f.point(n, V())));
  const feet = [fore, hind].map((i, k) => {      // the front one, and the hind one
    const { print: { ankle }, at: [thigh, calf, foot] } = f.feet.legs[i], long = Math.hypot(ankle.x, ankle.z) * wide, now = Math.atan2(ankle.x, -ankle.z);
    return { ...own(prints[i]), long, now, by: TOES[k] - now, high: ankle.y * tall, leg: (thigh.distanceTo(calf) + calf.distanceTo(foot)) * tall };
  });
  const [front, rear] = feet, goal = { ahead: front.ahead + 0.01, right: front.right + APART * wide };
  const hips = [at("thigh_l"), at("thigh_r")], middle = (k) => (hips[0][k] + hips[1][k]) / 2, face = Math.atan2(hips[0].ahead - hips[1].ahead, hips[1].right - hips[0].right);
  const go = goal.ahead - rear.ahead, over = goal.right - rear.right, ahead = front.ahead - middle("ahead") - 0.4 * front.long, right = front.right + APART * wide / 2 - middle("right");
  const climbs = line.step ? line.rise(-goal.ahead * back) - line.rise(prints[hind].x) : 0;      // place() lifts his hips by half of that already
  const up = front.y + front.high + STRAIGHT * Math.min(front.leg, rear.leg) - middle("y") - (Math.abs(climbs) < steep ? climbs / 2 : 0);
  const steps = [
    tracks([[0, [0, 0, 0, 0, 0]], [0.3, [0, 0, 0, 0, 0]], [0.44, [0, 0, 0, 0.16, 0.55]], [0.6, [0, 0, 0, 0, 1]], [1.7, [0, 0, 0, 0, 1]], [1.88, [0, 0, 0, 0.14, 0.45]], [2.06, [0, 0, 0, 0, 0]]]),
    tracks([[0, [0, 0, 0, 0, 0]], [0.1, [0, 0, 0, 0, 0]], [0.28, [0.04, 0, 0.015, 0.6, 0.05]], [0.45, [0.62, 0.3, 0.075, 0.42, 0.7]], [0.56, [0.96, 0.9, 0.035, 0.04, 1]], [0.61, [1, 1, 0, 0, 1]],
      [1.64, [1, 1, 0, 0, 1]], [1.76, [0.95, 1, 0.02, 0.3, 0.92]], [1.92, [0.48, 0.52, 0.06, 0.4, 0.48]], [2.08, [0.03, 0.03, 0.006, 0.4, 0.04]], [2.2, [0, 0, 0, 0, 0]]]),
  ];
  return {
    hips: tracks([[0, [0, 0, 0]], [0.12, [ahead * 0.06, right * 0.2, -0.015]], [0.3, [ahead * 0.45, right * 0.65, -0.02]], [0.5, [ahead * 0.88, right * 0.95, up * 0.55]], [0.64, [ahead, right, up * 0.95]], [0.76, [ahead, right, up]],
      [1.54, [ahead, right, up]], [1.72, [ahead * 0.86, right, up * 0.45]], [1.92, [ahead * 0.42, right * 0.7, -0.01]], [2.12, [ahead * 0.05, right * 0.1, -0.02]], [2.28, [0, 0, 0]]]),
    faces: ((k) => (t) => face * k(t))(tracks([[0, 0], [0.16, 0.05], [0.6, 1], [1.62, 1], [2.1, 0]])),
    knees: tracks([[0, 0], [0.34, 0.5], [1.9, 0.5], [2.3, 0.1]]),
    foot: (k, t) => { const [part, side, high, tip, turned] = steps[k](t); return { x: k * part * go, z: k * side * over, y: high, tip, turned: turned * feet[k].by, way: feet[k].now + turned * feet[k].by }; },
  };
}

/* long: how long it takes in all. shot: which one of those in exchange.js they are seen in, if it is not the usual.
   arms: poses for hold() in fighter.js on the way. up: how soon they are in the first of them.
   hand: an empty hand that goes to a place on them, [which, the bone that is on, where from there as [to their left, up, ahead], how much of the way it is
   there by then, which way the elbow points].
   hips: [toward her, up, to their left], or what works that out from how far the front foot is from the hind one. spine, head and limbs: bends, as [forward, round to their left, over onto their right side].
   legs: for one whose steps are more than that, what works out his hips and both of his feet, see attention().
   feet: the moves of the hind foot and of the front one, as in course(), or what works them out from how far the front one is from the hind one.
   face: which one they show from when on. deeds: what else happens, and when. each: and what goes on all the while */
export const THANKS = {
  kaelen: {
    long: 2.3, up: 0.42,
    arms: [
      [0, { twist: 0, l: { upper: [0.45, -0.95, 0.3], fore: [-0.35, -0.1, 0.9], thumb: [0.1, 1, 0.2] }, r: { upper: [0.5, -1, 0.1], fore: [0.3, -0.75, 0.6], blade: [0.35, -0.4, 1], edge: [0.1, -1, -0.4] } }],
      [0.55, { twist: -0.1, l: { upper: [0.42, -0.8, 0.45], fore: [-0.8, 0.4, 0.45], thumb: [0.2, 1, 0.3] }, r: { upper: [0.62, -1, -0.12], fore: [0.5, -0.85, 0.25], blade: [0.8, -0.62, 0.35], edge: [-0.2, -0.2, 1] } }],
      [1.75, { twist: -0.1, l: { upper: [0.42, -0.8, 0.45], fore: [-0.8, 0.4, 0.45], thumb: [0.2, 1, 0.3] }, r: { upper: [0.62, -1, -0.12], fore: [0.5, -0.85, 0.25], blade: [0.8, -0.62, 0.35], edge: [-0.2, -0.2, 1] } }],
      [2.3, { twist: 0, l: { upper: [0.45, -0.95, 0.3], fore: [-0.1, -0.5, 0.9], thumb: [0.1, 1, 0.2] }, r: { upper: [0.5, -1, 0.1], fore: [0.3, -0.75, 0.6], blade: [0.35, -0.4, 1], edge: [0.1, -1, -0.4] } }],
    ],
    hand: ["l", "spine_03", [0.045, 0.09, 0.185], [[0.18, 0], [0.62, 1], [1.62, 1], [2.05, 0]], [0.75, -1, 0.1]],
    hips: [[0, [0, 0, 0]], [0.6, [0.03, 0.012, 0]], [1.6, [0.03, 0.008, 0]], [2.2, [0, 0, 0]]],
    spine: [[0, [0, 0, 0]], [0.55, [-0.06, 0.5, 0]], [0.95, [0.05, 0.55, 0]], [1.4, [0.05, 0.55, 0]], [1.75, [-0.03, 0.4, 0]], [2.25, [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.55, [-0.05, -0.36, 0]], [0.95, [0.18, -0.38, 0.05]], [1.4, [0.18, -0.38, 0.05]], [1.75, [-0.06, -0.3, 0]], [2.25, [0, 0, 0]]],
    face: [[0.62, "glad"], [1.75, "calm"]],
  },
  bram: {
    long: 2.3, up: 0.34, shot: "attention",
    arms: [
      [0, { twist: 0, l: SHIELD.low, r: { upper: [0.75, -1, 0.15], fore: [0.35, 0.05, 1], blade: [0.1, 1, 0.25], edge: [0, -0.25, 1] } }],
      [0.42, { twist: 0, l: SIDE, r: { upper: [0.75, -0.8, 0.3], fore: [0.3, 0.3, 1], blade: [0.03, 1, 0.05], edge: [0, -0.05, 1] } }],
      [0.62, { twist: 0, l: SIDE, r: { upper: [0.7, -1, 0.15], fore: [0.3, 0.05, 1], blade: [0.03, 1, 0.02], edge: [0, -0.02, 1] } }],
      [1.7, { twist: 0, l: SIDE, r: { upper: [0.7, -1, 0.15], fore: [0.3, 0.05, 1], blade: [0.03, 1, 0.02], edge: [0, -0.02, 1] } }],
      [2.3, { twist: 0, l: SHIELD.low, r: { upper: [0.75, -1, 0.15], fore: [0.35, 0.05, 1], blade: [0.1, 0.7, 0.8], edge: [0, -0.8, 0.7] } }],
    ],
    /* his fist is as high over the ground as the lance is long below it, and a hand's breadth more before it strikes */
    each(t, me, pose) {
      const { f } = me, { r } = pose, high = LANCE * f.weapon.getWorldScale(spot).y;
      me.raised ??= tracks([[0, 0.1], [0.42, 0.17], [0.6, 0.004], [2.3, 0.004]]); me.holds ??= tracks([[0, 0], [0.36, 1], [1.72, 1], [2.05, 0]]);
      const { y } = f.root.position;
      r.fist = me.beside(f.point("upperarm_r", fist), 0.27, 0, 0.2).setY(y + high + me.raised(t)); r.elbow = [0.9, -0.7, -0.5]; r.grip = me.holds(t);
    },
    legs: attention,
    spine: [[0, [0, 0, 0]], [0.42, [-0.1, 0.3, 0]], [0.64, [-0.02, 0.34, 0]], [0.8, [-0.06, 0.34, 0]], [1.6, [-0.05, 0.32, 0]], [2.15, [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.45, [-0.08, -0.24, 0]], [0.66, [0.04, -0.26, 0]], [0.8, [0, -0.26, 0]], [1.05, [0.24, -0.26, 0]], [1.3, [0.24, -0.26, 0]], [1.55, [-0.02, -0.24, 0]], [2.15, [0, 0, 0]]],
    face: [[0.95, "glad"], [1.6, "calm"]],
    deeds: [[0.6, (me) => { me.f.weapon.localToWorld(spot.set(0, -LANCE, 0)); const p = me.line.local(spot); me.fx.puff(p.x, p.z, 1, 9); me.fx.puff(p.x, p.z, -1, 9); me.cam.shake(0.45); }]],
  },
  nessa: {
    long: 2.0, up: 0.3,
    arms: [
      [0, { twist: 0, l: { upper: [0.46, -1, 0.3], fore: [0.16, -0.62, 0.9], blade: [0.05, 0.9, 0.48], edge: [0, -0.48, 0.9] }, r: { upper: [0.6, -0.8, 0.2], fore: [0.1, 0.2, 1], thumb: [-0.5, 0.8, 0] } }],
      [0.42, { twist: 0.12, l: { upper: [0.62, -1, -0.12], fore: [0.5, -0.85, 0.3], blade: [0.42, 0.42, 1], edge: [0.1, -1, 0.42] }, r: { upper: [1, 0.05, 0.35], fore: [-0.62, 0.75, 0.3], thumb: [-0.5, -0.4, -0.7] } }],
      [0.72, { twist: 0.12, l: { upper: [0.62, -1, -0.12], fore: [0.5, -0.85, 0.3], blade: [0.42, 0.42, 1], edge: [0.1, -1, 0.42] }, r: { upper: [1, 0.05, 0.35], fore: [-0.62, 0.75, 0.3], thumb: [-0.5, -0.4, -0.7] } }],
      [0.9, { twist: -0.06, l: { upper: [0.64, -1, -0.2], fore: [0.52, -0.85, 0.22], blade: [0.46, 0.36, 1], edge: [0.1, -1, 0.36] }, r: { upper: [1, -0.05, 0.5], fore: [0.5, 0.72, 0.85], thumb: [-0.9, 0.1, 0.1] } }],
      [1.35, { twist: -0.04, l: { upper: [0.64, -1, -0.2], fore: [0.52, -0.85, 0.22], blade: [0.46, 0.36, 1], edge: [0.1, -1, 0.36] }, r: { upper: [1, -0.2, 0.42], fore: [0.5, 0.7, 0.85], thumb: [-0.9, 0.1, 0.1] } }],
      [2.0, { twist: 0, l: { upper: [0.46, -1, 0.3], fore: [0.16, -0.62, 0.9], blade: [0.05, 0.9, 0.48], edge: [0, -0.48, 0.9] }, r: { upper: [0.5, -1, 0.05], fore: [0.15, -0.8, 0.5], thumb: [-0.5, 0.4, 0.8] } }],
    ],
    hand: ["r", "Head", [-0.085, 0.115, 0.075], [[0.12, 0], [0.42, 1], [0.68, 1], [0.82, 0]], [1, -0.2, -0.1]],
    hips: [[0, [0, 0, 0]], [0.3, [-0.01, -0.03, 0.01]], [0.86, [0.06, 0.05, 0.03]], [1.1, [0.05, 0.01, 0.035]], [1.5, [0.04, 0, 0.035]], [1.95, [0, 0, 0]]],
    spine: [[0, [0, 0, 0]], [0.36, [0.04, 0.1, 0.04]], [0.86, [-0.07, -0.08, -0.08]], [1.4, [-0.03, -0.05, -0.08]], [1.95, [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.4, [0.1, -0.05, 0.04]], [0.86, [-0.08, 0.02, 0.2]], [1.4, [-0.04, 0.02, 0.2]], [1.95, [0, 0, 0]]],
    feet: () => [[[0.62, 0.9, -0.03, 0, 0, 0.55], [1.0, 1.25, 0, 0, 0, 0]], [[0.7, 0.9, 0, 0, 0, 0.35], [0.95, 1.2, 0, 0, 0, 0]]],
    face: [[0.5, "glad"], [1.5, "calm"]],
  },
  ilya: {
    long: 2.5, up: 0.38,
    arms: [
      [0, { twist: 0, l: { upper: [0.42, -1, 0.4], fore: [0.12, 0.2, 1], blade: [0.14, 1, 0.2], edge: [0, -0.2, 1] }, r: { upper: [0.45, -1, 0.1], fore: [0, -0.3, 1], thumb: [0.5, 0.8, 0] } }],
      [0.5, { twist: 0.1, l: { upper: [0.6, -1, 0.05], fore: [0.4, -0.2, 0.9], blade: [0.35, 1, 0.15], edge: [0, -0.15, 1] }, r: { upper: [0.42, -0.8, 0.62], fore: [-0.3, 0.3, 0.9], thumb: [1, 0.2, 0.05] } }],
      [1.02, { twist: 0.1, l: { upper: [0.6, -1, 0.05], fore: [0.4, -0.2, 0.9], blade: [0.35, 1, 0.15], edge: [0, -0.15, 1] }, r: { upper: [0.42, -0.78, 0.66], fore: [-0.28, 0.32, 0.9], thumb: [1, 0.2, 0.05] } }],
      [1.4, { twist: 0.2, l: { upper: [0.6, -1, -0.05], fore: [0.42, -0.25, 0.9], blade: [0.38, 1, 0.1], edge: [0, -0.1, 1] }, r: { upper: [0.3, -0.42, 1], fore: [0.02, 0.28, 1], thumb: [1, 0.1, 0] } }],
      [1.85, { twist: 0.18, l: { upper: [0.6, -1, -0.05], fore: [0.42, -0.25, 0.9], blade: [0.38, 1, 0.1], edge: [0, -0.1, 1] }, r: { upper: [0.34, -0.5, 1], fore: [0.08, 0.2, 1], thumb: [1, 0.1, 0] } }],
      [2.5, { twist: 0, l: { upper: [0.42, -1, 0.4], fore: [0.12, 0.2, 1], blade: [0.14, 1, 0.2], edge: [0, -0.2, 1] }, r: { upper: [0.45, -1, 0.1], fore: [0.1, -0.7, 0.7], thumb: [0.2, 0.8, 0.4] } }],
    ],
    hips: [[0, [0, 0, 0]], [0.5, [-0.015, -0.015, -0.01]], [1.02, [-0.02, 0.012, -0.01]], [1.4, [0.07, 0, 0]], [1.85, [0.06, 0, 0]], [2.4, [0, 0, 0]]],
    spine: [[0, [0, 0, 0]], [0.5, [0.04, 0, 0]], [1.0, [-0.05, 0, 0.02]], [1.4, [0.1, 0.05, 0]], [1.8, [0.05, 0.03, -0.03]], [2.4, [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.5, [0.26, -0.05, 0.03]], [0.95, [0.16, -0.05, 0.03]], [1.3, [0.16, 0, 0]], [1.75, [-0.05, 0, 0.12]], [2.4, [0, 0, 0]]],
    feet: () => [[[1.08, 1.4, 0, 0, 0, 0.35], [1.9, 2.2, 0, 0, 0, 0]], []],
    face: [[0.3, "lowered"], [1.36, "glad"], [2.05, "calm"]],
    /* the flame wakes in her palm, and when she breathes over it all of it goes over to whoever has healed her */
    each(t, me) {
      const { f, fx: { spells } } = me, lit = smoothstep(t, 0.35, 0.75) * (1 - smoothstep(t, 1.12, 1.34));
      if (t > 1.6) return;
      f.point("hand_r", was); f.point("middle_01_r", spot); spot.lerp(was, -0.35); spot.y += 0.055;
      const blown = smoothstep(t, 1.02, 1.25);
      tail.copy(me.line.x).multiplyScalar(-0.3 * blown).setY(0.13 * (1 - blown) + 0.05);
      spells.flame(spot, 0.042 * lit, tail);
      if (t > 0.66) { const glow = lit * smoothstep(t, 0.66, 0.95); f.flash(0.008 * glow, 0.003 * glow, 0.0006 * glow); }      // before that the healing still shines on her
      if (t > 1.08 && t < 1.5 && t > (me.spark ?? 0)) { me.spark = t + 0.014; spells.scatter(spot, { n: 2, spread: 0.035, to: me.to, life: 0.75 + Math.random() * 0.4, color: Math.random() < 0.5 ? 0xffb14a : 0xffe29a, bright: 2.3, size: 0.021 }); }
    },
  },
  doran: {
    long: 2.6, up: 0.32,
    arms: [
      [0, axe(OPEN, AXE.low)],
      [0.2, axe(OPEN, AXE.low)],
      [0.42, axe(ROLLED, AXE.up)],
      [0.62, axe(ROLLED)],
      [0.8, axe({ upper: [1, -0.5, -0.45], fore: [0.35, -0.2, 1], thumb: [-0.4, 1, 0] })],
      [1.0, axe({ upper: [0.8, -0.75, 0.35], fore: [0.25, 0.1, 1], thumb: [-0.4, 1, 0] })],
      [1.26, axe({ upper: [1, -0.3, 0.2], fore: [0.3, 1, 0.3], thumb: [-0.5, 0, -1] })],
      [1.4, axe({ upper: [1, -0.42, 0.24], fore: [0.34, 1, 0.38], thumb: [-0.5, 0, -1] })],
      [1.54, axe({ upper: [1, -0.28, 0.22], fore: [0.28, 1, 0.28], thumb: [-0.5, 0, -1] })],
      [1.8, axe({ upper: [1, -0.34, 0.24], fore: [0.3, 1, 0.32], thumb: [-0.5, 0, -1] })],
      [2.0, axe({ upper: [1, -0.65, 0.1], fore: [0.6, 0.35, 0.8], thumb: [-0.5, 0.7, -0.4] })],
      [2.2, axe({ upper: [0.85, -0.9, 0.2], fore: [0.2, 0.1, 1], thumb: [-0.4, 1, 0] }, AXE.up)],
      [2.4, axe(OPEN, AXE.low)],
      [2.6, axe(OPEN, AXE.low)],
    ],
    hips: [[0, [0, 0, 0]], [0.55, [0, 0.02, 0.02]], [1.0, [0, 0, 0.02]], [1.26, [0.03, 0.03, 0.03]], [1.85, [0.03, 0.02, 0.03]], [2.4, [0, 0, 0]]],
    spine: [[0, [0, 0, 0]], [0.55, [0.04, 0.08, 0]], [0.8, [-0.04, 0.2, 0]], [1.0, [0.03, 0, 0]], [1.26, [-0.12, -0.05, -0.04]], [1.85, [-0.1, -0.05, -0.04]], [2.4, [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.52, [0.14, 0.42, 0]], [1.0, [0.12, 0.4, 0]], [1.24, [-0.08, 0, -0.08]], [1.85, [-0.06, 0, -0.08]], [2.4, [0, 0, 0]]],
    limbs: { clavicle_l: [[0.4, [0, 0, 0]], [0.58, [-0.12, 0, -0.16]], [0.74, [0.1, 0, -0.18]], [0.9, [0.1, 0, 0.06]], [1.06, [0, 0, 0]]] },
    face: [[1.12, "glad"], [2.0, "calm"]],
  },
  /* a nod, for whoever has no way of their own yet */
  anyone: {
    long: 1.2,
    hips: [[0, [0, 0, 0]], [1.1, [0, 0, 0]]],
    spine: [[0, [0, 0, 0]], [0.45, [0.05, 0, 0]], [1.1, [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.45, [0.2, 0, 0]], [0.7, [0.2, 0, 0]], [1.1, [0, 0, 0]]],
    face: [],
  },
  /* and what she answers: it was nothing */
  mira: {
    long: 0.92,
    hips: [[0, [0, 0, 0]], [0.34, [0, -0.012, 0.012]], [0.88, [0, 0, 0]]],
    spine: [[0, [0, 0, 0]], [0.34, [0.05, 0, -0.03]], [0.56, [0.05, 0, -0.03]], [0.88, [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.32, [0.32, 0, 0.16]], [0.56, [0.28, 0, 0.16]], [0.88, [0, 0, 0]]],
    face: [[0.13, "glad"], [0.74, "calm"]],
  },
};

export class Thanks extends Rooted {
  /* unit: whoever does it, and to: the place it is meant for, in the world. back: which way along the line is behind them, see Rooted */
  constructor({ fx, cam }, line, unit, to, back = 1) {
    super(line, unit, back);
    const own = THANKS[unit.key] ?? THANKS.anyone;
    Object.assign(this, { fx, cam, own, to });
    this.arms = own.arms && tracks(own.arms); this.bends = tracks(own.spine); this.nods = tracks(own.head);
    this.limbs = Object.entries(own.limbs ?? {}).map(([bone, keys]) => [bone, tracks(keys)]);
    this.ms = own.long * 1000 / PACE;
    this.there = own.hand && tracks(own.hand[3]);
  }

  /* moves a place in the world so far to their right, up and ahead of them */
  beside(p, right, up, ahead) { const { line: { x, z }, back } = this; return p.addScaledVector(z, -right * back).addScaledVector(x, -ahead * back).setY(p.y + up); }

  /* their arms by then. One that goes to a place on them is worked out from where that is now, so it stays there while they breathe, whatever their build */
  pose(t) {
    const { f, own } = this, pose = this.arms(t), w = this.there?.(t) ?? 0;
    if (w > 0) {
      const [side, bone, at, , elbow] = own.hand, arm = pose[side], to = touch(f, spot.fromArray(at).applyMatrix4(f.bones[bone].matrixWorld), side, elbow);
      for (const n of ["upper", "fore"]) { const l = Math.hypot(...arm[n]); arm[n] = arm[n].map((v, i) => lerp(v / l, to[n][i], w)); }
    }
    return pose;
  }

  /* sets a foot down turned, k is 0 for the front one and 1 for the hind one, and has it come up over its own toes. push.tip does that about a line
     straight across the body, and would roll a foot that points to the side over onto its edge */
  sole(k, { turned, way, tip, y }) {
    const { foot, toe, ankle } = this.soles[k], { print } = this.f.feet.legs[k ? this.hind : 1 - this.hind];
    round.setFromAxisAngle(UP, -turned); across.set(Math.cos(way), 0, Math.sin(way));
    print.toe.copy(toe).premultiply(round).premultiply(rolls.setFromAxisAngle(across, tip * Math.min(1, y / 0.05)));      // his toes stay flat for as long as they are on the ground
    rolls.setFromAxisAngle(across, tip);
    print.foot.copy(foot).premultiply(round).premultiply(rolls);
    print.ankle.copy(ankle).applyQuaternion(round).applyQuaternion(rolls);
  }

  play() {
    this.hold();
    const { own, f, hind, prints, back } = this, { long } = own, fore = 1 - hind, go = [], at = [{}, {}], faces = [...own.face], deeds = [...own.deeds ?? []];
    const apart = [prints[fore].x - prints[hind].x, prints[fore].z - prints[hind].z], [behind, front] = own.feet?.(apart) ?? [[], []];
    const legs = own.legs?.(this), goes = legs ? (t) => { const [ahead, right, up] = legs.hips(t); return [ahead, up, -right]; } : tracks(own.hips);
    go[hind] = course(behind); go[fore] = course(front);
    if (legs) {
      Object.assign(f.feet.push, { like: null, over: false });      // his steps are made to fit his legs, so nothing has to keep a knee from snapping straight
      this.soles = [fore, hind].map((i) => { const { foot, toe, ankle } = f.feet.legs[i].print; return { foot: foot.clone(), toe: toe.clone(), ankle: ankle.clone() }; });
      [fore, hind].forEach((i, k) => { go[i] = (t) => { const s = legs.foot(k, t); this.sole(k, s); return { x: -s.x * back, z: -s.z * back, y: s.y, tip: 0 }; }; });
    }
    return tween(this.ms, (k) => {
      const t = k * long, flex = {}, [near, up, left] = goes(t);
      while (faces.length && t >= faces[0][0]) f.mood(faces.shift()[1]);
      bend(flex, SPINE, ...this.bends(t)); bend(flex, HEAD, ...this.nods(t));
      if (legs) { const by = legs.faces(t); f.feet.push.knee = legs.knees(t); add(flex, "pelvis", 0, by, 0); bend(flex, SPINE, 0, -by, 0); }      // his chest stays as it is
      for (const [bone, by] of this.limbs) add(flex, bone, ...by(t));
      const pose = this.arms ? this.pose(t) : null;
      own.each?.(t, this, pose);
      if (pose) f.pose = { ...pose, on: smoothstep(t, 0, own.up) * (1 - smoothstep(t, long - BACK, long)) };
      this.place({ x: -near * back, y: up, z: left * back, flex }, go.map((g, i) => g(t, at[i])), legs ? 1 : smoothstep(t, 0, 0.16) * (1 - smoothstep(t, long - 0.2, long)));
      if (legs) f.feet.push.hip.lerp(spot.copy(f.feet.rest).setY(f.feet.rest.y + f.feet.raised), smoothstep(t, long - 0.25, long));      // his feet are where his stance has them by then, on stairs as well, so only his hips have to go back to it
      while (deeds.length && t >= deeds[0][0]) deeds.shift()[1](this);
      if (k < 1) return;
      this.release(); f.mood("calm");
      if (pose) f.pose = { on: 0 };
    });
  }
}
