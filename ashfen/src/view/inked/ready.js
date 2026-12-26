/* what a unit does when it is picked on the map: the weapon goes up, high
   over his shoulder, and comes down into a guard that he holds, on bent
   knees and ready to go, until he is sent off or let go of again.

   The body is a clip of its own, "Ready", made as the idles in idle.js are.
   The arms are posed on top of it by Fighter.hold(), so that the weapon goes
   where it is told to and its edge is always away from his hand. On the way
   out they come down the shortest way into whatever he does next, a walk, an
   idle or a blow. */

import * as THREE from "three";
import { tracks } from "../../remake/track.js";
import { mapClip } from "./idle.js";

const UP_IN = 0.16, DOWN_IN = 0.34, CUT_IN = 0.12;   // seconds for the arms to go over to this from the clip, to go back, and to go back when a blow will not wait
const { smoothstep } = THREE.MathUtils;
const wave = (s, late = 0) => Math.sin((s - late) * Math.PI * 2);

/* body: a row like the ones in idle.js. arms: [seconds since he was picked,
   pose for hold()]; the last is the guard. The map is seen from high in the
   south, and a blade that points at the lens is hardly seen at all, so there
   are two sets: toward is for when he faces us, across for every other way.
   sway: how far his forearms and the weapon's point move with each breath
   while he holds it, and breath how long one takes, in seconds */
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
      [0.3, { twist: -0.15, l: LEFT.up, r: { upper: [0.9, 0.6, 0.1], fore: [0.3, 1, 0.3], blade: [0.35, 1, -0.2], edge: [0.5, 0.1, 1] } }],
      [0.55, { twist: -0.15, l: LEFT.up, r: { upper: [0.9, 0.6, 0.1], fore: [0.3, 1, 0.3], blade: [0.35, 1, -0.2], edge: [0.5, 0.1, 1] } }],
      [0.95, { twist: -0.1, l: LEFT.up, r: { upper: [1, -0.35, 0], fore: [0.5, 0.6, 0.8], blade: [0.5, 1, 0.1], edge: [0.4, -0.1, 1] } }],
    ],
    across: [
      [0, sweep],
      [0.3, { twist: -0.05, l: LEFT.up, r: { upper: [1, 0.35, 0.7], fore: [0.35, 0.85, 0.75], blade: [0.2, 0.95, 0.8], edge: [0.2, -0.5, 1] } }],
      [0.55, { twist: -0.05, l: LEFT.up, r: { upper: [1, 0.35, 0.7], fore: [0.35, 0.85, 0.75], blade: [0.2, 0.95, 0.8], edge: [0.2, -0.5, 1] } }],
      [0.95, { twist: 0, l: LEFT.up, r: { upper: [1, -0.45, 0.6], fore: [0.35, 0.15, 1], blade: [0.12, 0.7, 1], edge: [0.1, -0.9, 0.8] } }],
    ],
    sway: 0.05, breath: 2.4,
  },
};
READY.garrick = READY.kaelen;

const mix = (a, b, k) => (typeof a === "number" ? THREE.MathUtils.lerp(a, b, k) : Array.isArray(a) ? a.map((x, i) => mix(x, b[i], k)) : Object.fromEntries(Object.keys(a).map((n) => [n, mix(a[n], b[n], k)])));
/* his arms in the guard, breathing */
const breathe = (pose, by) => ({ ...pose, l: { ...pose.l, fore: lift(pose.l.fore, by) }, r: { ...pose.r, fore: lift(pose.r.fore, by), blade: tip(pose.r.blade, by * 1.4) } });
const lift = ([out, up, ahead], by) => [out, up + by, ahead], tip = ([out, up, ahead], by) => [out, up, ahead - by];

export class Ready {
  constructor(fighter) {
    const R = (this.row = READY[fighter.key]);
    this.f = fighter;
    this.toward = tracks(R.toward); this.across = tracks(R.across);
    this.last = R.toward.at(-1)[0];
    mapClip(fighter, "Ready", R.body);
    this.reset();
  }
  reset() { this.on = this.t = 0; }

  /* picked: whether he is. rush: whether a blow is about to have his arms. yaw: which way he is turned, 0 when it is to us */
  step(dt, picked, rush, yaw) {
    if (picked && !this.on) this.t = 0;
    if (!picked && !this.on) return;
    this.on = THREE.MathUtils.clamp(this.on + (picked ? dt / UP_IN : -dt / (rush ? CUT_IN : DOWN_IN)), 0, 1);
    this.t += dt;
    if (!this.on) { this.f.pose = { on: 0 }; return; }
    const { sway, breath } = this.row, held = Math.max(0, this.t - this.last), pose = mix(this.across(this.t), this.toward(this.t), smoothstep(Math.cos(yaw), 0.3, 0.9));
    this.f.pose = { ...breathe(pose, sway * wave(held / breath) * smoothstep(held, 0, 0.5)), on: smoothstep(this.on, 0, 1) };
  }
}
