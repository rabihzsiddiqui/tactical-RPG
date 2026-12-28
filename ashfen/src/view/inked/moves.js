/* the swordplay, on any line across the board.

   These are the moves of the duel at /remake.html, from remake/duel.js: the
   dash, the blow, the critical close-up, Garrick's heavy spring back and
   Kaelen's light one, which the Mercenary has as well. There they run along
   the world's x axis, between two fixed places. Here a fight can face any of
   four ways, and with the cinematics off it is fought on the map, where the
   two are closer together and one may stand higher than the other. So every
   move is worked out on a line of its own: x runs from where the attacker
   stands toward the enemy, y up from the ground under him, z off to his
   right. A Line carries that to the world and back, and knows how the ground
   goes up or down along it.

   duel.js is still being tuned, so it has been left alone and this is a
   second copy of its timings. Once the backdash is settled the two should
   become one. */

import * as THREE from "three";
import { ARCHER, HIP } from "../../remake/archery.js";
import { RISE } from "../../remake/fighter.js";
import { track, tracks } from "../../remake/track.js";
import { tween, hitStop, easeOutCubic, easeOutQuart, easeInOutQuad } from "../anim.js";
import { playBowDraw, playBowLoose, playCritCharge, playCritLightning } from "../audio.js";
import { CAST, MEND, touch } from "./magic.js";
import { TILE, land } from "./figure.js";
import { rise } from "./relief.js";
import { add, bend, HEAD, Planted, SPINE } from "./rooted.js";
import { Struck } from "./struck.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const { lerp, smoothstep, clamp } = THREE.MathUtils;
const easeOutQuad = (k) => 1 - (1 - k) * (1 - k);
const wait = (ms) => tween(ms, () => {});
const on = V(0, 0, 0), on2 = V(0, 0, 0), lean = new THREE.Matrix4();

const GLARE = 660, GLARE_S = GLARE / 1000;   // how long the critical close-up lasts once he has looked up, ms

/* the arms of someone who thrusts instead of swinging, over the legs and the
   back of a stock swing, as poses for Fighter.hold(). Times are in seconds
   into the clip, as in SWING. The point goes on into the enemy after it has
   landed, and up, as he sinks into his knee behind it. Then he has it out
   again, and the last pose is his guard, which is how he stands anyway, so
   he keeps that all the way home */
const COVER = { upper: [0.35, -0.75, 0.7], fore: [-0.35, 0.35, 1], thumb: [0.05, 1, -0.3] }, OPEN = { upper: [0.9, -0.75, -0.1], fore: [0.5, -0.25, 1], thumb: [-0.1, 1, 0.2] };      // his shield before him, and swung aside
const thrust = (twist, l, upper, fore, blade) => ({ twist, l, r: { upper, fore, blade, edge: [0, -blade[2], blade[1]] } });
const guard = thrust(0, COVER, [0.4, -1, -0.45], [0.12, -0.1, 1], [0.02, 0.16, 1]);
const THRUST = {
  under: tracks([
    [0, guard],
    [0.24, thrust(-0.45, COVER, [0.55, -0.6, -1], [0.1, -0.3, 1], [0.02, 0.12, 1])],
    [0.44, thrust(0.3, OPEN, [0.14, -0.2, 1], [-0.02, 0.2, 1], [-0.02, 0.18, 1])],
    [0.66, thrust(0.6, OPEN, [0.06, 0.06, 1], [-0.07, 0.24, 1], [-0.05, 0.34, 1])],
    [1, guard],
  ]),
  over: tracks([
    [0, guard],
    [0.24, thrust(-0.4, COVER, [1, 0.25, -0.6], [0.05, 1, 0.05], [-0.05, -0.02, 1])],
    [0.44, thrust(0.3, OPEN, [0.28, 0.5, 1], [-0.02, 0.2, 1], [-0.02, 0.05, 1])],
    [0.66, thrust(0.6, OPEN, [0.12, 0.5, 1], [-0.07, 0.24, 1], [-0.05, 0.3, 1])],
    [1, guard],
  ]),
  leap: tracks([
    [0, thrust(-0.2, COVER, [1, 0.15, -0.35], [0.05, 1, 0.35], [-0.1, -0.1, 1])],
    [0.5, thrust(-0.5, COVER, [1, 0.6, -0.5], [0.1, 1, -0.1], [-0.05, -0.2, 1])],
    [0.66, thrust(0.3, OPEN, [0.26, 0.5, 1], [-0.02, 0.25, 1], [-0.02, 0.12, 1])],
    [0.92, thrust(0.6, OPEN, [0.1, 0.6, 1], [-0.07, 0.4, 1], [-0.05, 0.44, 1])],
    [1.3, guard],
  ]),
};
/* the Soldier thrusts the same way, but he is seen from his shield's side, and behind that there would be nothing to see
   of it. So his goes out behind him as the spear goes in, for the balance. when: draws back, is in, comes out, is done */
const FRONT = { upper: [0.5, -1, 0.5], fore: [-0.3, -0.02, 1], thumb: [0, 1, -0.05] }, BEHIND = { upper: [0.6, -0.75, -0.8], fore: [0.45, -0.9, -0.25], thumb: [0.2, 0.3, 1] };
const flung = (arms, when) => { const l = tracks(when.map((t, i) => [t, i % 3 ? BEHIND : FRONT])); return (t) => ({ ...arms(t), l: l(t) }); };
const STAB = { under: flung(THRUST.under, [0.16, 0.42, 0.68, 0.98]), over: flung(THRUST.over, [0.16, 0.42, 0.68, 0.98]), leap: flung(THRUST.leap, [0.42, 0.66, 0.92, 1.28]) };
/* when an archer is in each of her poses, ARCHER or HIP, in seconds. draw: when she begins to pull the string. loose: when the arrow goes. down: when her arms are back at her sides */
const shots = ({ rest, reach, pull, bring, nock, full, held, gone, after }) => {
  const shot = (at, loose, down) => ({ draw: at.at(-2)[0], loose, down, at: tracks([...at, [loose, held], [loose + 0.09, gone], [loose + 0.42, after], [down, rest]]) });
  return {
    first: shot([[0, rest], [0.31, reach], [0.38, reach], [0.52, pull], [0.66, bring], [0.8, nock], [1.14, full]], 1.32, 2.25),
    again: shot([[0, rest], [0.24, reach], [0.3, reach], [0.42, pull], [0.53, bring], [0.64, nock], [0.92, full]], 1.04, 1.95),
    on: shot([[0, after], [0.22, reach], [0.28, reach], [0.4, pull], [0.51, bring], [0.62, nock], [0.9, full]], 1.02, 1.93),      // one that follows upon another, with the bow still up
    crit: shot([[0, nock], [RISE, full]], RISE + GLARE_S + 0.16, RISE + GLARE_S + 1.15),      // from the string on, for the rest of it is not seen
  };
};
/* poses on the light way home. In the first of it the blade drops to his side, or stays up if it has ended up over
   his head, for it would go through him on the way down. The last is just before he stands as he always does:
   Kaelen's blade low before him, the Mercenary's level and his hand back on his hip */
const DROP = { twist: 0, l: { upper: [0.4, -0.9, 0.5], fore: [0.1, -0.5, 1], thumb: [-0.6, 0.8, 0] }, r: { upper: [0.4, -1, 0.1], fore: [0.2, -0.8, 0.6], blade: [0.12, -0.5, 1], edge: [0, -1, -0.4] } };
const RAISED = { twist: 0, l: { upper: [0.4, -0.9, 0.5], fore: [0.1, -0.5, 1], thumb: [-0.6, 0.8, 0] }, r: { upper: [0.5, -0.5, 0.7], fore: [0.15, 0.3, 1], blade: [0.1, 1, 0.5], edge: [0, -0.5, 1] } };
const LOW = { twist: 0.03, l: { upper: [0.3, -1, -0.12], fore: [0.12, -1, 0.35], thumb: [-0.6, 0.4, 0.6] }, r: { upper: [0.4, -1, -0.15], fore: [0.25, -1, 0.3], blade: [0.2, -0.62, 1], edge: [0, -1, -0.5] } };
const LEVEL = { twist: 0.03, l: { upper: [0.7, -1, -0.3], fore: [-0.45, -0.6, 0.4], thumb: [-0.3, 0.4, -0.8] }, r: { upper: [0.28, -1, 0.25], fore: [0.08, -0.12, 1], blade: [0, 0.08, 1], edge: [0, -1, 0.08] } };
/* and on the heavy way home for someone with an axe, whose hands would else go to his knees, and it between them: out at his side, its head toward the enemy */
const ASIDE = { twist: -0.12, l: { upper: [0.7, -0.8, 0.35], fore: [0.15, -0.1, 1], thumb: [-0.7, 0.7, 0] }, r: { upper: [0.75, -1, 0], fore: [0.5, -0.5, 0.9], blade: [0.35, 0.05, 1], edge: [0, -1, 0.05] } };
const HOME = 0.75, LETGO = 0.3;    // seconds he keeps his guard after the blow has run out, on the way home, and how many more it takes him to let go of it

/* a critical blow that comes down from above, with all of him behind it, in seconds and metres. crouch: before he leaves the ground.
   air: until he is back on it, which is when the blow lands. from: where in the clip he begins, with the weapon on its way up, and
   go: where it starts to come down. far: how far off he jumps from, high: how high, sink: how far he goes into his knees as he lands */
const LEAP = { crouch: 0.13, air: 0.46, from: 0.06, go: 0.22, far: 2.3, high: 0.68, sink: 0.13 };
/* see SWING in duel.js for what each of these is. arms: one of THRUST or STAB. after: how a light way home begins, if not with DROP.
   loud: his face shows it when he strikes. fade: how long he takes to be in the swing, seconds */
const SWING = {
  kaelen: {
    first: { clip: "Dash_Cut", go: 0.18, at: 0.33, close: 1.2, coil: 0.75, hold: 0.18, rot: -0.12, fade: 0.08 },
    again: { clip: "Sword_Regular_A", go: 0.12, at: 0.25, close: 1.3, coil: 0.7, hold: 0.22, loose: 1, rot: 0.5, fade: 0.08 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 2.95, hold: 0.27, rot: 1.2 },
    back: { light: true, coil: 80, kick: 120, fly: 205, land: 145, rise: 255, end: LOW }, trail: 0xbcd8ff, ghost: 0x3f74ff, bolt: 0x5a86ff, near: [0.063, 16.6],
  },
  garrick: {
    first: { clip: "Sword_Attack", go: 0.24, at: 0.42, close: 1.42, coil: 0.8, hold: 0.28, rot: -0.8 },
    again: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.5, coil: 0.5, hold: 0.3, loose: 1, rot: 0.5 },
    crit: { clip: "Sword_Attack", at: 0.42, close: 1.42, leap: LEAP, hold: 0.42, rot: -0.8 },
    back: { sink: 0.12, coil: 130, kick: 170, high: 0.03, clear: 0.1, give: 0.22, rise: 440 }, trail: 0xff8a4a, ghost: 0x9a2410, bolt: 0xff4a1c, near: [0.147, 22.3],
  },
  bram: {
    first: { clip: "Sword_Attack", go: 0.24, at: 0.44, close: 2.3, coil: 0.75, hold: 0.24, rot: 0, arms: THRUST.under },
    again: { clip: "Sword_Attack", go: 0.24, at: 0.44, close: 2.2, coil: 0.8, hold: 0.24, rot: 0, arms: THRUST.over },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 4.6, hold: 0.26, rot: 0, arms: THRUST.leap },
    loud: true, back: { sink: 0.12, coil: 130, kick: 170, high: 0.03, clear: 0.1, give: 0.22, rise: 440 }, trail: 0xc4ccd8, ghost: 0x50688c, bolt: 0x8fb0e8, near: [0.085, 17.8],
  },
  ilya: { cast: CAST, bare: true, trail: 0xffa04a, ghost: 0x8a2c10, bolt: 0xff7a2c, near: [0.068, 19.7] },
  mira: { mend: MEND, bare: true, trail: 0xbfe6ff, ghost: 0x3a6c86, bolt: 0x8fd0ff, near: [0.034, 17] },
  nessa: { shot: shots(HIP), stand: { wide: 0.17, sink: 0.055, kick: 0.13 }, bare: true, trail: 0xdfe8bc, ghost: 0x3f7a4c, bolt: 0x5fce7e, near: [0.057, 18.7] },
  soldier: {
    first: { clip: "Sword_Attack", go: 0.24, at: 0.44, close: 2.2, coil: 0.8, hold: 0.24, rot: 0, arms: STAB.over },
    again: { clip: "Sword_Attack", go: 0.24, at: 0.44, close: 2.3, coil: 0.75, hold: 0.24, rot: 0, arms: STAB.under },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 4.6, hold: 0.26, rot: 0, arms: STAB.leap },
    loud: true, back: { sink: 0.12, coil: 120, kick: 160, high: 0.03, clear: 0.1, give: 0.2, rise: 410 }, trail: 0xffb8b4, ghost: 0x801024, bolt: 0xe8204a, near: [0.034, 15.6, [1.2, -0.2, 1.06]],
  },
  sniper: { shot: shots(ARCHER), stand: { wide: 0.25, sink: 0.1, kick: 0.06 }, bare: true, trail: 0xffb0a8, ghost: 0x7a1020, bolt: 0xe01c40, near: [0.035, 17.9] },
  mercenary: {
    first: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.5, coil: 0.7, hold: 0.22, loose: 1, rot: 0.5, after: RAISED },
    again: { clip: "Sword_Regular_B", go: 0.12, at: 0.25, close: 1.75, coil: 0.75, hold: 0.2, rot: -0.12 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.2, hold: 0.27, rot: 1.2 },
    back: { light: true, coil: 80, kick: 120, fly: 205, land: 145, rise: 255, end: LEVEL }, trail: 0xffb8b4, ghost: 0x801024, bolt: 0xe8204a, near: [0.06, 16.5],
  },
  doran: {
    first: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.6, coil: 0.6, hold: 0.24, loose: 1, rot: 0.5 },
    again: { clip: "Sword_Attack", go: 0.24, at: 0.42, close: 1.5, coil: 0.8, hold: 0.28, rot: -0.8 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.4, hold: 0.32, rot: 1.2 },
    loud: true, back: { sink: 0.12, coil: 120, kick: 160, high: 0.04, clear: 0.11, give: 0.2, rise: 400, arms: ASIDE }, trail: 0xffd9a0, ghost: 0x8a4a18, bolt: 0xffb347, near: [0.058, 16.1],
  },
  brigand: {
    first: { clip: "Sword_Attack", go: 0.24, at: 0.42, close: 1.5, coil: 0.7, hold: 0.3, rot: -0.8 },
    again: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.6, coil: 0.55, hold: 0.26, loose: 1, rot: 0.5 },
    crit: { clip: "Sword_Attack", at: 0.42, close: 1.5, leap: { ...LEAP, crouch: 0.17, high: 0.5, sink: 0.17 }, hold: 0.42, rot: -0.8 },
    loud: true, back: { sink: 0.14, coil: 140, kick: 180, high: 0.02, clear: 0.08, give: 0.24, rise: 460, arms: ASIDE }, trail: 0xff9a8a, ghost: 0x7a1420, bolt: 0xff3020, near: [0.058, 16.1, [1.46, 0.03, 0.66]],
  },
  brigand2: {
    first: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.7, coil: 0.75, hold: 0.2, loose: 1, rot: 0.5, after: RAISED },
    again: { clip: "Sword_Regular_B", go: 0.12, at: 0.25, close: 1.8, coil: 0.75, hold: 0.2, rot: -0.12 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.5, hold: 0.27, rot: 1.2 },
    loud: true, back: { light: true, coil: 70, kick: 110, fly: 210, land: 140, rise: 250, end: LOW }, trail: 0xffb0a0, ghost: 0x6c1220, bolt: 0xf0283c, near: [0.056, 15.5],
  },
};
const SLIP = 0.13;   // how far he slides on over the floor after a blow lands, in metres
const AIM = 0.75;    // how much of the way up or down to the enemy his back bends into a blow, the rest is in his arm

/* where a fight is fought. a stands at x 0 and d at x len */
class Line {
  constructor(a, d) {
    const from = land.place(a.root.position), to = land.place(d.root.position);
    this.x = to.clone().sub(from).setY(0).normalize();
    this.z = this.x.clone().cross(UP);
    this.out = new THREE.Matrix4().makeBasis(this.x, UP, this.z).setPosition(from);
    this.in = this.out.clone().invert();
    this.step = to.y - from.y;           // how much higher the enemy stands
    this.low = from.y;
    this.len = to.sub(from).setY(0).length();
  }
  world(x, y, z = 0) { return V(x, y, z).applyMatrix4(this.out); }
  way(x, y, z = 0) { return V(0, y, 0).addScaledVector(this.x, x).addScaledVector(this.z, z); }
  local(v) { return v.clone().applyMatrix4(this.in); }
  /* the height of the ground, so far along it */
  rise(x) { land.find(on.copy(this.x).multiplyScalar(x).add(on2.setFromMatrixPosition(this.out)), on); return rise(on.x, on.z) * TILE - this.low; }
  /* how far someone who stands at x may be driven on along it before there is no more ground to stand on, as on the bank of the river. No further than upto */
  room(x, upto = 1.8) { let d = 0; for (let y = this.rise(x), y2; d < upto && Math.abs((y2 = this.rise(x + d + 0.1)) - y) < 0.2; d += 0.1) y = y2; return d; }
  /* its frame, tipped the way the ground goes, for dust and wind */
  tipped(out) { return out.copy(this.out).multiply(lean.makeShear(this.step / this.len, 0, 0, 0, 0, 0)); }
  /* a figure's own left, up and ahead, along the line */
  own(f, v) { const w = v.clone().applyQuaternion(f.root.quaternion); return V(w.dot(this.x), w.y, w.dot(this.z)); }
  put(fig, x, y, z = 0) { fig.shift.copy(this.world(x, y, z)).sub(land.place(fig.root.position)); }
}

/* leaves afterimages behind while something moves */
const haunt = (fx, f, ms, n, col, bright) => { let next = 0; return tween(ms, (k) => { if (k * n >= next && next < n) { next++; fx.ghost(f, col, 0.3, bright); } }); };
const puff = (fx, p, way, n) => fx.puff(p.x, p.z, way, n);

/* Garrick kicks himself back to where he came from: he sinks over his near
   foot, drives off it until the leg is straight, comes down on the hind one
   and slides to a stop with his weight in the knee, then rises. */
async function springBack({ fx, cam }, line, A, sw) {
  const f = A.fighter, { feet } = f, S = SWING[A.key], { sink, coil, kick, high, clear, give, rise, arms } = S.back, step = line.up;
  const world = feet.mark(), prints = world.map((p) => line.local(p)), { push } = feet, near = prints[0].x > prints[1].x ? 0 : 1, far = 1 - near;
  const hind = feet.legs[0].own.ball.z < feet.legs[1].own.ball.z ? 0 : 1, fore = 1 - hind;   // as he stands at home
  const from = line.local(push.hip), stood = line.own(f, feet.stood), way = from.x - stood.x, skid = way * 0.2;
  const low = V(from.x - way * 0.1, from.y - sink, from.z), up = V(from.x - way * 0.5, Math.max(0.78, from.y - step - 0.06) + step, from.z), touch = V(stood.x + skid, stood.y - give * 0.5, stood.z);
  const pace = 2 * Math.abs(up.x - low.x) / kick;   // metres a millisecond, by the end of the push
  const air = clamp(Math.abs(up.x - touch.x) / pace, 170, 300), slid = clamp(4 * skid / pace, 120, 400);
  const fall = (t) => step * (1 - smoothstep(t, coil + kick * 0.6, coil + kick + air));      // the ground he is over, if it is not level
  f.play("NinjaJump_Land", { fade: (coil + kick) / 1000, from: 0.1, speed: 0.12 });
  const bent = f.now, foot = V(0, 0, 0);
  const once = [
    [coil, () => cam.home(420)],
    [coil + kick, () => { puff(fx, prints[near], 1, 20); fx.streak(prints[near].x, lerp(up.x, 0, 0.7), S.trail); cam.shake(0.6); haunt(fx, f, air, 3, S.ghost, 0.55); f.idle(0); }],
    [coil + kick + air, () => { push.aloft = false; cam.shake(0.6); }],
    ...[0, 0.15, 0.3, 0.45].map((t) => [coil + kick + air + t * slid, () => { for (const b of ["ball_l", "ball_r"]) { f.point(b, foot); puff(fx, line.local(foot), 1, 5); } }]),
  ];
  const total = coil + kick + air + Math.max(slid, rise), hip = V(0, 0, 0);
  const ahead = sw.clip === "Sword_Attack" ? null : track([[0, 0], [coil + kick, 1], [coil + kick + air, 1], [total, 0]]);      // the other swings leave him with a knee turned out, which would flick round all at once
  await tween(total, (all) => {
    const now = all * total;
    let t = now;
    if (ahead) push.knee = ahead(now);
    while (once.length && t >= once[0][0]) once.shift()[1]();
    const rouse = (w) => { f.now.setEffectiveWeight(w); bent.setEffectiveWeight(1 - w); };   // how far he has come up out of his bow
    line.put(A, skid, fall(now));
    if (arms) f.pose = { on: all < 1 ? smoothstep(now, 0, coil + kick) * (1 - smoothstep(now, coil + kick + air + rise * 0.35, total)) : 0, ...arms };
    if (t < coil) hip.lerpVectors(from, low, easeInOutQuad(t / coil));
    else if ((t = (t - coil) / kick) < 1) {
      hip.set(lerp(low.x, up.x, t * t), lerp(low.y, up.y, smoothstep(t, 0, 1)), low.z);
      push.lean = -0.4 * smoothstep(t, 0.1, 1);   // his back opens with the leg
      push.tip[near] = smoothstep(t, 0.3, 1);
      push.tip[far] = 0.8 * smoothstep(t, 0.1, 0.8);
      push.hold[far] = 1 - 0.5 * smoothstep(t, 0.6, 1);
    } else if ((t = (t - 1) * kick / air) < 1) {
      hip.lerpVectors(up, touch, t); hip.y += high * 4 * t * (1 - t);
      push.lean = -0.4 * (1 - smoothstep(t, 0, 0.9));
      push.hold[near] = 1 - smoothstep(t, 0.3, 1);
      push.hold[far] = 0.5 * (1 - smoothstep(t, 0, 0.5));
      push.tip[near] = lerp(1, near === hind ? 0.6 : 0.2, t); push.tip[far] = lerp(0.8, far === hind ? 0.6 : 0.2, t);
      push.lift[hind] = clear * Math.sin(Math.PI * t); push.lift[fore] = clear * Math.sin(Math.PI * 0.8 * t);
      rouse(0.35 * smoothstep(t, 0, 1));
    } else {
      const ms = (t - 1) * air, sunk = smoothstep(ms, 0, rise * 0.28), back = smoothstep(ms, rise * 0.28, rise), x = lerp(skid, 0, easeOutQuart(Math.min(1, ms / slid)));
      line.put(A, x, 0);
      hip.set(x + stood.x - 0.1 * sunk * (1 - back), stood.y - give * (0.5 + 0.5 * sunk) * (1 - back), stood.z);
      push.lean = 0.08 * sunk * (1 - back);
      push.hold[0] = push.hold[1] = 0;
      push.tip[hind] = 0.6 * (1 - smoothstep(ms, 0, 70)); push.tip[fore] = 0.2 * (1 - smoothstep(ms, 0, 90));
      push.lift[hind] = 0; push.lift[fore] = clear * Math.sin(Math.PI * 0.8) * (1 - smoothstep(ms, 0, 80));
      rouse(lerp(0.35, 1, back));
    }
    push.hip.copy(hip).applyMatrix4(line.out);
  });
  bent.stop();
  feet.push = null;
}

/* Kaelen and the Mercenary go home in one unhurried breath. How fast his hips go is drawn
   once, from the push to the last of it, and where they are follows from
   that; his arms and his blade trail toward the enemy and come down last. */
async function dashBack({ fx, cam }, line, A, sw) {
  const f = A.fighter, { feet } = f, S = SWING[A.key], { coil, kick, fly, land, rise } = S.back, step = line.up;
  const world = feet.mark(), start = world.map((p) => line.local(p)), { push } = feet, from = line.local(push.hip);
  const a = start[0].x > start[1].x ? 0 : 1, b = 1 - a;   // the leg that pushes, and the other
  const end = feet.legs.map((l) => line.own(f, l.own.ball)), stood = line.own(f, feet.stood);
  const hind = end[0].x < end[1].x ? 0 : 1, fore = 1 - hind;   // as he stands at home
  const T1 = coil, T2 = T1 + kick, T3 = T2 + fly, T4 = T3 + land, T5 = T4 + rise;   // the push, off the floor, the first foot down, the second, standing

  const pace = track([[0, 0], [T1 * 0.6, -0.04], [T1, 0.08], [T2, 1], [T3, 0.86], [T4, 0.3], [T4 + rise * 0.4, -0.035], [T5, 0]]), gone = [0];
  for (let t = 1; t <= T5 + 1; t++) gone.push(gone[t - 1] + pace(t - 0.5));
  const hipX = (t) => { const i = Math.min(Math.floor(t), Math.floor(T5)); return from.x + (stood.x - from.x) * lerp(gone[i], gone[i + 1], t - i) / gone[Math.floor(T5) + 1]; };
  const hipY = track([[0, from.y - step], [T1 * 0.7, from.y - step - 0.02], [T2, 0.88], [T2 + fly * 0.5, 1.01], [T3, 0.95], [T4 + 30, 0.86], [T5, stood.y]]);
  const lean = track([[0, 0], [T2 - 40, 0.06], [T2 + fly * 0.4, 0.16], [T4 + 20, -0.05], [T5, 0]]);
  const risen = track([[T1 * 0.5, 0], [T3, 1]]);   // out of his bow, into the stance

  /* on the map he has less far to go, so his legs open less */
  const open = clamp(Math.abs(from.x - stood.x) / 2.2, 0.55, 1), ahead = (t, by) => [t, hipX(t) + by * open], paths = [];
  const down = [0, 0], held = [0, 0];   // when each foot comes down, and when it left
  down[fore] = a === fore ? T4 : T3; down[hind] = a === hind ? T4 : T3 + land * 0.4;
  held[a] = T2; held[b] = T1 * 0.5;
  const skid = -0.12;   // the front one brushes back over the floor a little
  [a, b].forEach((i) => {
    const [on, off] = [down[i], held[i]], slides = i === fore && a !== fore ? skid : 0;
    const way = i === a ? [ahead(T2 + fly * 0.45, 0.66), ahead(T3, i === hind ? 0.42 : 0.5), ...(i === hind ? [ahead(lerp(T3, T4, 0.5), 0.02)] : [])]
      : i === fore ? [ahead(T2, -0.2), ahead(T2 + fly * 0.5, 0.08)] : [ahead(T2, -0.34), ahead(T3, -0.4)];
    const high = i === a ? [[T2 + fly * 0.45, 0.27], [T3, 0.2], ...(i === hind ? [[lerp(T3, T4, 0.6), 0.12]] : [])]
      : [[T2, 0.2], [T2 + fly * 0.4, i === fore ? 0.36 : 0.32]];
    paths[i] = {
      x: track([[0, start[i].x], [off, start[i].x], ...way, [on, end[i].x - slides], ...(slides ? [[on + land * 0.9, end[i].x]] : []), [T5, end[i].x]]),
      y: track([[0, start[i].y - step], [off, start[i].y - step], ...high, [on, end[i].y], [T5, end[i].y]]),
      over: (t) => step * (1 - smoothstep(t, off, on)),
      tip: track(i === a ? [[off - 50, 0], [off + 10, 0.25], [T2 + fly * 0.5, -0.2], [T3, -0.1], [on - 30, i === hind ? 0.5 : 0.1], [on + 110, 0]] : [[0, 0], [T1, 0.35], [T2 + fly * 0.3, 0.5], [on, 0.4], [on + 110, 0]]),
      like: track([[off, 0], [off + 120, 1]]),
    };
  });
  const knee = track([[0, 0], [T2, 1.2], [T4, 1.2], [T5, 0]]);
  const hold = track([[0, 0], [T2 + 50, 1], [T4 + rise * 0.3, 1], [T5, 0]]);
  const pose = tracks([
    [T1, sw.after ?? DROP],
    [T2 + fly * 0.35, { twist: -0.24, l: { upper: [0.5, -0.65, 0.6], fore: [0.15, -0.12, 1], thumb: [-0.6, 0.8, 0] }, r: { upper: [0.5, -1, 0.2], fore: [0.25, -0.35, 1], blade: [0.2, 0.25, 1], edge: [0, -1, 0.2] } }],
    [T3 + 20, { twist: -0.2, l: { upper: [0.5, -0.8, 0.35], fore: [0.18, -0.35, 1], thumb: [-0.6, 0.8, 0] }, r: { upper: [0.5, -1, 0.1], fore: [0.3, -0.15, 1], blade: [0.25, 0.75, 1], edge: [0, -1, 0.7] } }],
    [T4, { twist: -0.04, l: { upper: [0.4, -1, 0.05], fore: [0.15, -0.8, 0.7], thumb: [-0.6, 0.6, 0.3] }, r: { upper: [0.5, -1, -0.05], fore: [0.3, -0.45, 0.9], blade: [0.28, 0.5, 1], edge: [0, -1, 0.4] } }],
    [T4 + rise * 0.4, S.back.end],
  ]);

  const blow = f.now, out = T2 + 80;   // he unwinds from the blow into the leap, slow at first
  f.play("NinjaJump_Land", { fade: out / 1000, from: 0.1, speed: 0.12 });
  const bent = f.now;
  blow.setEffectiveWeight(1); bent.setEffectiveWeight(0);      // the two are mixed below, and not by play()
  push.like = [0, 0];
  const once = [
    [T1 * 0.5, () => { cam.home(T5 - T1); f.idle(0); }],
    [T2, () => { puff(fx, start[a], 1, 20); fx.streak(start[a].x, lerp(hipX(T2), 0, 0.85), S.trail); haunt(fx, f, fly + land * 0.5, 4, S.ghost, 0.6); }],
    [down[fore], () => puff(fx, end[fore], -1, 5)],
    [down[hind], () => puff(fx, end[hind], -1, 8)],
    [T4 - 10, () => fx.trail(f, S.trail, 0.4)],
    [T4 + rise * 0.45, () => fx.endTrail()],
  ].sort((x, y) => x[0] - y[0]);
  await tween(T5, (all) => {
    const t = all * T5, over = step * (1 - smoothstep(t, T2, T3));
    while (once.length && t >= once[0][0]) once.shift()[1]();
    line.put(A, 0, over);
    push.hip.copy(line.world(hipX(t), hipY(t) + over, lerp(from.z, stood.z, easeInOutQuad(all))));
    push.lean = lean(t); push.knee = knee(t); push.on = 1 - smoothstep(t, T5 - rise * 0.5, T5); f.pose = { on: hold(t), ...pose(t) };
    paths.forEach((p, i) => {
      push.like[i] = p.like(t); push.tip[i] = p.tip(t);
      world[i].copy(line.world(p.x(t), p.y(t) + p.over(t), lerp(start[i].z, end[i].z, push.like[i])));
    });
    const k = smoothstep(t, 0, out), up = f.now === bent ? 0 : risen(t);
    blow.setEffectiveWeight(1 - k); bent.setEffectiveWeight(k * (1 - up));
    if (f.now !== bent) f.now.setEffectiveWeight(k * up);
  });
  bent.stop(); blow.stop();
  feet.push = null;
}

/* has his arms do what a row of SWING says, from the start of its clip until he has let go of it. It runs beside the blow */
const nod = ([out, up, ahead], c, s) => [out, up * c - ahead * s, ahead * c + up * s];
function wield(f, { arms, go = 0, at, coil = 1, hold }) {
  const began = go / coil, end = at + hold + HOME, all = began - go + end + LETGO;
  return tween(all * 1000, (k) => {
    const s = k * all, t = s < began ? s * coil : s - began + go, pose = arms(t), c = Math.cos(f.pitch), d = Math.sin(f.pitch);
    for (const n of ["upper", "fore", "blade", "edge"]) pose.r[n] = nod(pose.r[n], c, d);      // hold() has its own idea of what is ahead, so he has to be bent with them
    f.pose = { on: k < 1 ? smoothstep(s, 0, 0.12) * (1 - smoothstep(t, end, end + LETGO)) : 0, ...pose };
  });
}

/* the moment before a critical blow: eyes down while the weapon comes up,
   then he looks at the enemy, and the picture jumps in to his face as the
   lightning runs behind it. near: how far over the middle of his head it is
   aimed, its field of view, and where from: ahead of him, up, and out to our side.
   That is given for someone whose eyes a brim or a haft would hide */
async function closeUp({ fx, cam }, line, A) {
  const f = A.fighter, S = SWING[A.key], h = V(0, 0, 0), [up, lens, [x, y, z] = [1.2, 0.03, 1.06]] = S.near, right = cam.right(line.x);
  const at = (x, y, z = 0) => h.clone().addScaledVector(line.x, x).addScaledVector(cam.toward, z).add(V(0, y, 0));
  const shot = ([x, y, z], [ax, ay], fov, roll) => ({ pos: at(x, y, z), at: at(ax, ay), fov, roll: roll * right });
  f.gather(); f.step(0);
  f.point("Head", h);
  playCritCharge(RISE);
  cam.cut(shot([1.5, -0.2, 1.3], [0.08, -0.08], 31, -0.1));
  cam.move(shot([1.4, -0.12, 1.2], [0.08, -0.03], 27, -0.07), RISE * 1000);
  await wait(RISE * 1000);
  f.glare();
  playCritLightning();
  fx.lightning(f.point("Head", h).clone().setY(h.y + 0.07), S.bolt, GLARE / 1000 + 0.2, right);
  const [heel, tip] = f.archery ? f.archery.head() : f.reach.map((p) => f.blade.localToWorld(V(...p)));
  fx.glint(heel, tip, f.archery ? 1 : 0.2, S.trail, 1);
  cam.shake(0.5);
  cam.move(shot([x + 0.05, y, z + 0.04], [0.09, up], lens * 1.12, 0.05), 110, easeOutCubic).then(() => cam.move(shot([x, y, z], [0.09, up], lens, 0.07), GLARE - 110));
  await wait(GLARE);
  fx.calm();
}

/* how whoever a blow is meant for comes out of it: a miss is one he has slipped, and one that does no damage he has stopped, on his
   shield or on his weapon, if he has either */
const fate = (D, { hit, dmg }) => (!hit ? "slip" : dmg === 0 && !SWING[D.key].bare ? "block" : "hurt");

/* One blow, from the first step to back where he stood. hit, dmg, crit and dead
   say how it goes, again if he has already struck once in this exchange,
   and next is how long until the blow after this one, in seconds from the
   end of it, if that is a critical: its buildup begins while they stand.
   onImpact runs at the frame of contact. */
export async function strike(stage, A, D, how) {
  if (SWING[A.key].shot) return shoot(stage, A, D, how);
  if (SWING[A.key].cast) return cast(stage, A, D, how);
  const { dmg, crit, dead, again, next, onImpact } = how, ends = fate(D, how), { fx, cam } = stage, line = new Line(A, D), S = SWING[A.key], a = A.fighter, d = D.fighter;
  const near = crit && cam.live, sw = S[near ? "crit" : again ? "again" : "first"], { step } = line;
  const barred = ends === "block" && d.shield ? 0.32 : 0;      // a shield he fails to get past keeps him that much further off
  const spot = line.len - sw.close - barred, lead = 0.13, at = V(0, 0, 0);   // lead: the ribbon only draws the blow, not the windup
  line.up = line.rise(spot + SLIP);      // how high he is when he strikes, against where he came from
  const bow = Math.atan2(line.up - step, sw.close) * AIM, pitch = (to, ms) => { const was = a.pitch; return tween(ms, (k) => { a.pitch = lerp(was, to, easeInOutQuad(k)); }); };
  line.tipped(fx.frame);
  A.busy = D.busy = true;
  const foe = new Struck(stage, line, D);
  if (near) { await closeUp(stage, line, A); cam.shot(sw.leap ? "leap" : "low", line.x, true); if (sw.leap) cam.shot("low", line.x, false, (sw.leap.crouch + sw.leap.air) * 1000); } else cam.shot(again ? "low" : "close", line.x);

  const due = (sw.leap ? sw.leap.crouch + sw.leap.air : sw.go ? sw.go / sw.coil + sw.at - sw.go : sw.at) * 1000;      // until it lands
  foe.wary(due);
  ready(stage, line, foe, ends, due);
  if (sw.arms) wield(a, sw);
  if (S.loud && !near) a.mood("fierce");
  if (sw.leap) await leap(stage, line, A, sw, { spot, bow, pitch });
  else if (!sw.go) {
    /* a two metre leap of its own, so it starts from a step behind him. On the cut, where that cannot be seen */
    const low = line.rise(Math.max(0, spot - 1.8));
    line.put(A, spot, low);
    a.play(sw.clip, { fade: 0.09 });
    pitch(bow, sw.at * 1000);
    tween(sw.at * 1000, (k) => line.put(A, spot, lerp(low, line.up, smoothstep(k, 0.35, 0.9))));
    await wait((sw.at - lead) * 1000);
    fx.trail(a, S.trail, 0.75);
    haunt(fx, a, 200, 4, S.ghost, 0.6);
    await wait(lead * 1000);
  } else {
    a.play(sw.clip, { fade: sw.fade ?? 0.14, speed: sw.coil });
    await wait((sw.go / sw.coil) * 1000);
    a.now.timeScale = 1;
    const ms = (sw.at - sw.go) * 1000;
    pitch(bow, ms);
    fx.puff(0, 0, -1, 12);
    fx.streak(-0.3, spot + 0.5, S.trail);
    fx.trail(a, S.trail, 0.6);
    haunt(fx, a, ms, 3, S.ghost, 1);
    await tween(ms, (k) => { const e = easeOutQuad(k); line.put(A, spot * e, line.rise(spot * e)); });
  }

  // contact
  d.point("spine_03", at); at.addScaledVector(line.x, -0.22 - barred).addScaledVector(cam.toward, 0.1); at.y += ends === "hurt" ? 0.08 : 0.2;
  const spray = line.way(1, 0.25).addScaledVector(cam.toward, 0.2);
  onImpact();
  a.follow({ loose: sw.loose, straight: !!sw.arms });
  if (sw.leap) crash(stage, line, A, sw, spot);
  tween(sw.hold * 1000 - 20, (k) => { const x = spot + SLIP * easeOutCubic(k); line.put(A, x, line.rise(x)); });      // his weight is still going forward
  take(stage, line, foe, { ends, dmg, crit, dead, at, spray, rot: sw.rot, way: a.way.clone().applyQuaternion(a.root.quaternion), force: S.back.light ? 1 : 1.2 });
  await wait(80);
  fx.endTrail();
  await wait(sw.hold * 1000 - 80);
  if (dead) await wait(220); else foe.recover();
  pitch(0, 260);
  await (S.back.light ? dashBack : springBack)(stage, line, A, sw);
  A.shift.set(0, 0, 0);
  await foe.over;
  if (next != null && cam.live) playCritCharge(0.15 + next + RISE);
  if (!dead) await wait(150);
  A.busy = false; D.busy = false;
}

/* off the ground with both feet and down on the enemy, weapon first. See LEAP. It ends on the frame of contact */
async function leap({ fx, cam }, line, A, { clip, at, leap: { crouch, air, from, go, far, high } }, { spot, bow, pitch }) {
  const a = A.fighter, start = spot - far, low = line.rise(Math.max(0, start)), all = crouch + air, falls = at - go;
  a.play(clip, { fade: 0.09, from, speed: (go - from) / (all - falls) });
  wait((all - falls) * 1000).then(() => { a.now.timeScale = 1; fx.trail(a, SWING[A.key].trail, 0.75); haunt(fx, a, falls * 1000, 3, SWING[A.key].ghost, 0.8); pitch(bow, falls * 1000); });
  wait(crouch * 1000).then(() => { for (const z of [-0.2, 0.2]) fx.puff(start, z, -1, 14); cam.shake(0.5); haunt(fx, a, (air - falls) * 1000, 3, SWING[A.key].ghost, 0.5); });
  await tween(all * 1000, (k) => {
    const t = k * all, u = clamp((t - crouch) / air, 0, 1), up = Math.sin(Math.PI * u) ** 0.7, down = Math.sin(Math.PI * Math.min(1, t / crouch)), flex = {};
    line.put(A, start + far * u, lerp(low, line.up, smoothstep(u, 0.4, 1)) + 4 * high * u * (1 - u));
    /* his back is an open bow on the way up and shut by the time he is down, one knee is drawn up before him and the other leg is left behind */
    bend(flex, SPINE, 0.3 * down - 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.25)) + 0.2 * smoothstep(u, 0.7, 1), 0, 0);
    bend(flex, HEAD, -0.1 * down + 0.25 * up - 0.1 * smoothstep(u, 0.7, 1), 0, 0);
    add(flex, "thigh_l", -0.95 * up - 0.5 * down, 0, 0); add(flex, "calf_l", 1.25 * up + 0.9 * down, 0, 0);
    add(flex, "thigh_r", 0.2 * up - 0.5 * down, 0, 0); add(flex, "calf_r", 1.1 * up + 0.9 * down, 0, 0);
    a.flex = flex;
  });
}
/* and what he comes down with: his knees take it, and the ground shows it */
function crash({ fx, cam }, line, A, { hold, leap: { sink } }, spot) {
  const all = hold - 0.02, stand = new Planted(line, A).begin({ end: all, hips: [[0, 0, 0], [0.1, 0.06, -sink], [all, 0.1, -sink * 0.75]], back: [[0, 0.2], [0.1, 0.26], [all, 0]], nod: [[0, -0.1], [all, 0]], feet: [[[0, all, SLIP, 0, 0, 0.3]], [[0, all, SLIP, 0, 0, 0]]] });
  cam.shake(2);
  for (const [z, way, n] of [[-0.32, -1, 16], [0.32, -1, 16], [-0.2, 1, 18], [0.2, 1, 18]]) fx.puff(spot + 0.25, z, way, n);
  tween(all * 1000, (k) => { if (k < 1) stand.step(k * all, true); else A.fighter.flex = null; });
}

/* what a blow does to whoever it was meant for, from the frame of contact on: the light and the noise of it, struck.js has the
   rest. at: where it lands, spray: which way the sparks go, way: which way the weapon does, force: how hard, against a sword */
const SLIPS = 190, GUARDS = 170;      // how long before the blow lands someone who slips it is on the way out of it, and someone who stops it has his shield on the way up, ms
/* what he does about it before it is there. due: how long that is, ms. shot: whether it is something that flies */
function ready({ fx, cam }, line, foe, ends, due, shot = false) {
  foe.wary(due);
  if (ends === "slip") {
    const lead = Math.min(SLIPS, due);
    wait(due - lead).then(() => { foe.slip({ lead, aside: -cam.right(line.x), shot }); haunt(fx, foe.f, lead + 130, 5, SWING[foe.D.key].ghost, 0.9); });      // away from the lens, so that he is seen past whoever comes by
  }
  if (ends === "block") { const lead = Math.min(GUARDS, due); wait(due - lead).then(() => foe.guard(lead)); }
}
function take({ fx, cam }, line, foe, { ends, dmg, crit, dead, at, spray, rot, way, force, slash = true }) {
  const { D } = foe, d = D.fighter;
  if (ends === "hurt") {
    fx.burst(at, spray, { n: crit ? 70 : 34, crit, rot: rot * cam.right(line.x), slash });
    cam.shake(crit ? 1.5 : 0.95);
    cam.hit(D.team === "player" ? 0.5 : 0.14);
    d.flash(0.13, 0.065, 0.035);
    const stop = () => hitStop(crit ? 150 : 85);
    if (foe.stops) wait(foe.stops).then(stop); else stop();      // by then it has got to him, and what the picture stops on is that
    tween(190, (k) => d.flash(0.13 * (1 - k), 0.065 * (1 - k), 0.035 * (1 - k)));
    if (dead) {
      D.fallen = true;
      const flung = crit && cam.live && !line.step && foe.free > 1.3, rest = line.step ? -0.1 : -0.5;      // so that he lies on his own tile in the end, and not down the steps
      cam.shot(flung ? "flung" : "fall", line.x, false, flung ? 700 : 1300);
      if (flung) foe.fly({ way, rest }); else foe.fall({ way, rest });
    } else foe.hurt({ way, crit, force: dmg === 0 ? force * 0.6 : force });
  } else if (ends === "block") {
    // turned aside on the flat of the blade, or taken on the shield
    fx.burst(at, spray, { n: crit ? 44 : 26, rot: 1.1, slash });
    cam.shake(crit ? 1.1 : 0.6);
    hitStop(crit ? 110 : 60);
    foe.parry({ way, force: crit ? force * 1.4 : force });
  }
}

/* arms that aim ahead, aimed up by an angle instead, as far as they are up at all */
const raise = (pose, by) => {
  const c = Math.cos(by * pose.arrow), s = -Math.sin(by * pose.arrow);
  for (const [side, ways] of [["l", ["upper", "fore", "blade", "edge"]], ["r", ["upper", "fore"]]]) for (const n of ways) pose[side][n] = nod(pose[side][n], c, s);
  return pose;
};
const QUICK = 30, SOONEST = 0.17, LATEST = 0.36;   // how fast an arrow goes, metres a second, and the least and the most time it is given, seconds
const ARC = 0.022;                                  // how high it rises on the way, by how far it goes
const EDGE = 0.24;                                  // how far before the middle of someone's chest it strikes

/* how an archer stands for it: the hind foot goes back, the weight goes down onto it as the string is drawn, and comes forward again with a
   jerk when it is let go. sw: one of shots(). wide: how far back, sink: how far down, metres. kick: how much of that jerk goes into the back.
   set: whether the feet are there already */
function braced({ draw, loose, down }, { wide, sink, kick }, set) {
  const d = Math.max(draw, 0.3), rest = [[loose - 0.03, -0.075, -sink], [loose + 0.06, -0.01, -sink * 0.72], [loose + 0.32, -0.045, -sink * 0.95], [down - 0.75, -0.045, -sink * 0.9], [down - 0.05, 0, 0]];
  return {
    end: down,
    hips: [...(set ? [[0, -0.045, -sink * 0.9]] : [[0, 0, 0], [d - 0.12, -0.05, -sink * 0.4]]), [d + 0.08, -0.03, -sink * 0.7], ...rest],
    back: [[0, 0], [d, 0.03], [loose - 0.03, -0.04], [loose + 0.05, -0.04 - kick], [loose + 0.3, 0.02], [down - 0.1, 0]],
    nod: [[loose, 0], [loose + 0.07, kick * 0.8], [loose + 0.3, -0.02], [down - 0.1, 0]],
    feet: [[set ? [-1, 0, -wide, 0, 0, 0] : [0.05, d - 0.08, -wide, 0, 0.08, 0.35], [down - 0.62, down - 0.24, 0, 0, 0.06, 0.3]], [set ? [-1, 0, 0.05, 0, 0, 0] : [d - 0.14, d + 0.1, 0.05, 0, 0.03, 0], [down - 0.36, down - 0.08, 0, 0, 0.03, 0.2]]],
  };
}
/* One shot, from the hand to the quiver until her arms are down again. She
   stays where she stands, and so does the one she shoots at. The camera
   watches her draw, goes over with the arrow, and is there when it strikes.
   more: whether the next blow is one of hers as well. What each of the other
   arguments means, see strike(). exchange.js has the arrows
   taken away again, on the camera's way back up */
async function shoot(stage, A, D, how) {
  const { dmg, crit, dead, again, more, next, onImpact } = how, ends = fate(D, how), { fx, cam } = stage, line = new Line(A, D), S = SWING[A.key], a = A.fighter, d = D.fighter, { archery } = a;
  const near = crit && cam.live, going = a.pose.on > 0.9, sw = S.shot[near ? "crit" : going ? "on" : again ? "again" : "first"], from = V(0, 0, 0), to = V(0, 0, 0), p = V(0, 0, 0), way = V(0, 0, 0);
  const up = Math.atan2(line.step, line.len) + ARC * 4;
  line.tipped(fx.frame);
  A.busy = D.busy = true;
  const foe = new Struck(stage, line, D);
  const end = more ? sw.loose + 0.55 : sw.down;      // with another to come the bow stays up
  const stand = (a.planted ?? new Planted(line, A)).begin(braced(sw, S.stand, a.planted || near));
  a.planted = more ? stand : null;
  const arms = tween(end * 1000, (k) => {
    const t = k * end;
    stand.step(t, more);
    a.pose = { on: (near || going ? 1 : smoothstep(t, 0, 0.1)) * (more ? 1 : 1 - smoothstep(k, 0.86, 1)), ...raise(sw.at(t), up) };
    a.pitch = -up * 0.6 * a.pose.arrow * a.pose.on;
  });
  if (sw.draw) wait(sw.draw * 1000).then(playBowDraw); else playBowDraw();
  if (near) { await closeUp(stage, line, A); cam.shot("behind", line.x, true); await wait((sw.loose - RISE) * 1000 - GLARE); }
  else { cam.shot("aim", line.x, false, 520); await wait(sw.loose * 1000); }

  // it goes
  playBowLoose();
  const one = archery.loose(), long = 0.7 * one.scale.y;
  from.copy(one.position);
  d.point("spine_03", to); to.addScaledVector(line.x, -EDGE); to.y += 0.06;
  const slips = ends === "slip", past = slips ? 5 : 0;      // one that nothing stops flies on
  way.subVectors(to, from); const whole = way.length(), fly = clamp(whole / QUICK, SOONEST, LATEST), at = to.clone();
  const place = (k, out) => { out.lerpVectors(from, to, k).addScaledVector(way.clone().normalize(), -long * Math.min(1, k)); out.y += ARC * whole * 4 * k * (1 - k); return out; };
  const nose = V(0, 0, 0);
  fx.streak(0.5, Math.min(4, line.len * 0.5), S.trail);
  cam.shake(crit ? 0.7 : 0.35);
  if (near) a.mood("fierce");
  cam.follow(line.x, fly * 1000);
  const total = 1 + past / whole;
  const flight = tween(fly * total * 1000, (e) => {
    const k = e * total;
    place(k, p); place(k + 0.01, nose);
    archery.lay(one, p, way.subVectors(nose, p).normalize());
    fx.wake(p.clone().addScaledVector(way, -Math.min(crit ? 4.5 : 3, whole * k)), nose.copy(p).addScaledVector(way, long), S.trail, crit ? 1.6 : 1);
    way.subVectors(to, from);
  });
  ready(stage, line, foe, ends, fly * 1000, true);
  await wait(fly * 1000);

  // and is there
  onImpact();
  const spray = line.way(1, 0.25).addScaledVector(cam.toward, 0.2);
  if (ends === "hurt") spray.addScaledVector(line.x, -1.6);
  take(stage, line, foe, { ends, dmg, crit, dead, at, spray, rot: 0.15, way: line.way(1, 0, 0.45).normalize(), force: 0.85 });      // off the middle of his chest, so that it turns him
  if (slips) flight.then(() => { one.visible = false; });
  else if (ends === "hurt") d.bones.spine_03.attach(one);      // it stays in him
  else glance(line, one, at, cam.toward);
  fx.endWake();
  await wait(crit ? 420 : 330);
  if (dead) await wait(260); else foe.recover();
  if (near) a.idle(0.4);
  if (more) { cam.shot("aim", line.x, false, 520); await wait(360); }
  else {
    const left = (end - sw.loose - fly) * 1000 - (crit ? 420 : 330) - (dead ? 260 : 0);
    cam.home(Math.max(500, left));
    await wait(Math.max(dead ? 0 : 430, left));
    await arms;
    a.pose = { on: 0 }; a.pitch = 0;
  }
  if (next != null && cam.live) playCritCharge(0.15 + next + RISE);
  if (!dead) await foe.over;
  if (!dead && !more) await wait(150);
  if (!cam.live) archery.gather();
  A.busy = false; D.busy = false;
}

/* an arrow turned aside: up and away, over and over, until it lies on the ground */
function glance(line, one, at, toward) {
  const v = line.way(-2.4, 4.2).addScaledVector(toward, 1.5), p = at.clone(), q0 = one.quaternion.clone(), turn = new THREE.Quaternion(), flat = new THREE.Quaternion().setFromUnitVectors(UP, line.way(-0.6, 0.02, 0.8).normalize());
  const floor = line.low + line.step + 0.03, air = (v.y + Math.sqrt(v.y * v.y + 19.6 * Math.max(0, at.y - floor))) / 9.8, half = 0.36 * one.scale.y, mid = V(0, 0, 0);
  return tween(air * 1000, (k) => {
    const t = k * air;
    p.copy(at).addScaledVector(v, t); p.y = Math.max(floor, at.y + v.y * t - 4.9 * t * t);
    one.quaternion.copy(q0).premultiply(turn.setFromAxisAngle(line.z, 15 * t)).slerp(flat, smoothstep(k, 0.75, 1));
    one.position.copy(p).sub(mid.set(0, half, 0).applyQuaternion(one.quaternion));      // it turns about its middle
    one.position.y = Math.max(one.position.y, floor);
  });
}

/* the fire is in her hand, or at the end of her branch, and gives off sparks */
const FLY = 15, LEAST = 0.2, MOST = 0.62;      // how fast it goes once it is thrown, metres a second, and the least and the most time it is given, seconds
const palm = (f, out) => { f.point("hand_r", out); return out.lerp(f.point("middle_01_r", on2), 1.25); };

/* her weight goes back with the arm, and all of it comes forward behind the throw: a step, the hips after it, and the heel of the hind foot off the
   ground. Then she takes the step back. end: when she stands as before, in seconds */
const hurled = ({ take, loose }, end) => ({
  end,
  hips: [[0, 0, 0], [take - 0.05, -0.03, -0.015], [loose - 0.16, -0.13, -0.075], [loose + 0.03, 0.15, -0.05], [loose + 0.2, 0.23, -0.115], [Math.min(loose + 0.5, end - 0.45), 0.2, -0.095], [end - 0.05, 0, 0]],
  back: [[0, 0], [loose - 0.16, -0.1], [loose + 0.08, 0.13], [loose + 0.35, 0.09], [end - 0.1, 0]],
  feet: [[[loose - 0.1, end - 0.25, 0, 0, 0, 0.55]], [[loose - 0.17, loose + 0.05, 0.31, 0, 0.12, -0.25], [end - 0.5, end - 0.16, 0, 0, 0.07, 0.25]]],
});
/* One spell of fire. She reaches up to the coal in the crook of her branch,
   takes the flame out of it, winds up and throws it, and it bursts where it
   lands, or goes by and burns out. From two tiles off or from one, it is the
   same, and she stays where she stands. For what each of the arguments
   means, see strike() and shoot() */
async function cast(stage, A, D, how) {
  const { dmg, crit, dead, again, more, next, onImpact } = how, ends = fate(D, how), { fx, cam } = stage, { spells } = fx, line = new Line(A, D), S = SWING[A.key], a = A.fighter, d = D.fighter;
  const near = crit && cam.live, sw = S.cast[near ? "crit" : again ? "again" : "first"], big = crit ? 1.5 : 1;
  const from = V(0, 0, 0), to = V(0, 0, 0), p = V(0, 0, 0), was = V(0, 0, 0), tail = V(0, 0, 0), coal = V(0, 0, 0);
  const up = Math.atan2(line.step, line.len);
  line.tipped(fx.frame);
  A.busy = D.busy = true;
  const foe = new Struck(stage, line, D);
  let gone = false, spark = 0;
  if (!near) a.play("Spell_Simple_Enter", { fade: 0.25, speed: 0.53 / sw.take });
  const end = more ? sw.loose + 0.8 : sw.down, stand = new Planted(line, A).begin(hurled(sw, end));
  const arms = tween(end * 1000, (k) => {
    const t = k * end, pose = sw.at(t);
    stand.step(t);
    if (pose.touch > 0.001) { const { upper, fore } = touch(a, a.blade.localToWorld(coal.copy(a.fire))); pose.r.upper = pose.r.upper.map((x, i) => lerp(x, upper[i], pose.touch)); pose.r.fore = pose.r.fore.map((x, i) => lerp(x, fore[i], pose.touch)); }
    a.pose = { on: (near ? 1 : smoothstep(t, 0, 0.16)) * (1 - smoothstep(t, end - 0.4, end)), ...pose };
    a.pitch = pose.lean - up * 0.5 * smoothstep(t, sw.take, sw.loose) * a.pose.on;
    /* the flame: it wakes on the coal, goes over into her hand and grows there until she lets go of it */
    a.blade.localToWorld(coal.copy(a.fire));
    const lit = smoothstep(t, sw.take - 0.26, sw.take), held = smoothstep(t, sw.take, sw.take + 0.12);
    spells.halo(coal, 0.42 * big, 0xff7a2a, lit * (gone ? Math.max(0, 1 - (t - sw.loose) * 4) : 1) * (near && t < sw.loose - 0.35 ? 0.3 : 0.8));
    if (gone) return;
    palm(a, p); p.y += 0.05 * held;
    p.lerpVectors(coal, p, held);
    // its tongues go up, and are left behind by a hand that moves
    tail.set(0, 0.26 * big, 0); if (t > 0.05) tail.addScaledVector(on.subVectors(was, p).clampLength(0, 0.12), 3.2);
    was.copy(p);
    spells.flame(p, lit * lerp(0.05, near ? 0.12 : 0.115, smoothstep(t, near ? sw.loose - 0.4 : sw.take, sw.loose - 0.1)), tail, near ? 0.6 : 1);
    const warm = lit * (0.8 + 0.2 * Math.sin(t * 40)) * big; a.flash(0.016 * warm, 0.006 * warm, 0.001 * warm);
    if (t > spark && lit > 0.5) { spark = t + 0.03; spells.scatter(p, { n: 1, spread: 0.05, wild: 0.35, lift: 2.4, life: 0.6 }); }
  });
  if (near) { await closeUp(stage, line, A); a.play("Spell_Simple_Idle_Loop", { fade: 0.12, loop: true }); if (cam.far) cam.shot("behind", line.x, true); else cam.shot("low", line.x, true); await wait((sw.loose - RISE) * 1000 - GLARE - 70); }
  else { cam.shot(cam.far ? "aim" : again ? "low" : "close", line.x, false, 520); await wait(sw.loose * 1000 - 70); }
  a.play("Spell_Simple_Shoot", { fade: 0.07, speed: 0.9 });
  haunt(fx, a, 160, 2, S.ghost, 0.6);
  await wait(70);

  // it goes
  gone = true; a.flash(0, 0, 0);
  if (near) a.mood("fierce");
  palm(a, from);
  d.point("spine_03", to); to.addScaledVector(line.x, -EDGE); to.y += 0.04;
  const slips = ends === "slip", past = slips ? 4.5 : 0, whole = from.distanceTo(to), fly = clamp(whole / FLY, LEAST, MOST), total = 1 + past / whole, size = 0.15 * big, at = to.clone();
  const place = (k, out) => { out.lerpVectors(from, to, k); out.y += 0.05 * whole * k * (1 - k) + 0.05 * Math.sin(k * 9) * (1 - k); out.addScaledVector(line.z, 0.06 * Math.sin(k * 7) * (1 - k)); return out; };
  spells.scatter(from, { n: 10, v: line.way(2.2, 0.6), wild: 0.9 });
  cam.shake(crit ? 0.8 : 0.4);
  if (cam.far) cam.follow(line.x, fly * 1000);
  let shed = 0;
  const flight = tween(fly * total * 1000, (e) => {
    const k = e * total, left = k <= 1 ? 1 : 1 - (k - 1) / (total - 1);      // what has gone by burns out
    if (k >= 1 && !slips) return;
    place(k, p); place(Math.max(0, k - 0.03), was);
    tail.subVectors(was, p).normalize().multiplyScalar(size * lerp(1.5, 5.5, smoothstep(k, 0, 0.3)));
    spells.flame(p, size * lerp(0.8, 1, smoothstep(k, 0, 0.3)) * Math.sqrt(left), tail);
    if (left > 0.3) fx.wake(on.copy(p).addScaledVector(tail, Math.min(3, k * whole / tail.length())).clone(), p, S.trail, 0.9 * big * left);
    if (k * whole > shed) { shed = k * whole + 0.22; spells.scatter(p, { n: 2, spread: size * 0.6, wild: 0.5, lift: 1.6, life: 0.55, size: 0.014 * big }); }
  });
  ready(stage, line, foe, ends, fly * 1000, true);
  if (slips) flight.then(() => spells.douse());
  await wait(fly * 1000);

  // and is there
  onImpact();
  const spray = line.way(0.7, 0.5).addScaledVector(cam.toward, 0.3);
  if (ends === "hurt") {
    spells.douse(); fx.endWake();
    spells.blast(at, crit ? 1.7 : 1.1, crit ? 0.74 : 0.56);
    spells.scatter(at, { n: crit ? 46 : 26, spread: 0.16, v: line.way(1.1, 1.2), wild: crit ? 2.6 : 1.9, lift: 1.5, drag: 2.6, life: 0.95, size: 0.02 });
  } else if (!slips) {
    // caught on whatever he holds: it breaks on that, and what is left of it goes up and out
    spells.douse(); fx.endWake();
    spells.blast(at, 0.62, 0.36);
    spells.scatter(at, { n: 22, spread: 0.08, v: line.way(-1.2, 2.2), wild: 1.5, lift: 1.2, drag: 2, life: 0.8 });
  } else fx.endWake();
  take(stage, line, foe, { ends, dmg, crit, dead, at, spray, rot: 0.4, way: line.way(1, 0.35).normalize(), slash: false });
  if (ends === "hurt") tween(620, (k) => { const w = (1 - k) * (0.75 + 0.25 * Math.sin(k * 50)) * big; if (k > 0.3) d.flash(0.05 * w, 0.017 * w, 0.004 * w); if (k < 0.7 && Math.random() < 0.4) spells.scatter(d.point("spine_02", p), { n: 1, spread: 0.2, wild: 0.3, lift: 2.6, life: 0.7 }); });
  const stay = crit ? 460 : 360;
  await wait(stay);
  if (dead) await wait(260); else foe.recover();
  if (more) { cam.shot(cam.far ? "aim" : "close", line.x, false, 480); await arms; if (cam.far) await wait(340); }      // it has all the way back to her to go
  else {
    a.idle(0.45);
    const left = (end - sw.loose - fly) * 1000 - stay - (dead ? 260 : 0);
    cam.home(Math.max(500, left));
    await wait(Math.max(dead ? 0 : 430, left));
    await arms;
    a.pose = { on: 0 }; a.pitch = 0;
  }
  if (!dead) await foe.over;
  spells.halo(coal, 0, 0, 0); d.flash(0, 0, 0);
  if (next != null && cam.live) playCritCharge(0.15 + next + RISE);
  if (!dead && !more) await wait(150);
  A.busy = false; D.busy = false;
}

/* Healing. She lifts her staff over the two of them, the stone in it wakes,
   and its light goes across and comes down on whoever is hurt. onImpact runs
   when it is there */
const BALM = 0x7fe8b4, STONE = 0x8fd4ff;
/* up on her toes under the staff, and a step toward whoever is hurt as the light goes over */
const reaching = ({ send, down }) => ({
  end: down,
  hips: [[0, 0, 0], [0.36, -0.03, -0.045], [send - 0.2, 0.01, 0.035], [send + 0.06, 0.13, -0.05], [send + 0.65, 0.16, -0.06], [down - 0.7, 0.14, -0.05], [down - 0.05, 0, 0]],
  back: [[0, 0], [0.36, 0.05], [send - 0.2, -0.07], [send + 0.1, 0.07], [down - 0.7, 0.06], [down - 0.05, 0]],
  feet: [[[0.36, send, 0, 0, 0, 0.4], [send, down - 0.5, 0, 0, 0, 0.4]], [[0.36, send - 0.18, 0, 0, 0, 0.35], [send - 0.18, send + 0.06, 0.23, 0, 0.07, 0.1], [down - 0.62, down - 0.24, 0, 0, 0.05, 0.25]]],
});
export async function mend(stage, A, D, { onImpact }) {
  const { fx, cam } = stage, { spells } = fx, line = new Line(A, D), sw = SWING[A.key].mend, a = A.fighter, d = D.fighter, stone = V(0, 0, 0), p = V(0, 0, 0), up = V(0, 0, 0);
  line.tipped(fx.frame);
  A.busy = D.busy = true;
  let spark = 0;
  a.play("Spell_Simple_Enter", { fade: 0.3, speed: 0.7 });
  cam.shot("mend", line.x, false, 760);
  const stand = new Planted(line, A).begin(reaching(sw));
  const arms = tween(sw.down * 1000, (k) => {
    stand.step(k * sw.down);
    const t = k * sw.down, pose = sw.at(t), lit = smoothstep(t, 0.25, sw.send) * (1 - smoothstep(t, sw.there + 0.5, sw.down - 0.2));
    a.pose = { on: smoothstep(t, 0, 0.2) * (1 - smoothstep(t, sw.down - 0.45, sw.down)), ...pose }; a.pitch = pose.lean;
    a.blade.localToWorld(stone.copy(a.stone));
    const flare = 1 + 1.1 * Math.exp(-(((t - sw.send) / 0.13) ** 2));
    spells.halo(stone, lerp(0.35, 0.8, lit) * (0.8 + 0.2 * flare), STONE, lit * 0.9 * flare);
    a.flash(0.002 * lit * flare, 0.006 * lit * flare, 0.01 * lit * flare);
    if (t > spark && t < sw.send && lit > 0.05) {      // motes come together at the stone
      spark = t + 0.035; const w = Math.random() * 6.3, r = 0.35 + Math.random() * 0.3;
      spells.scatter(p.copy(stone).add(up.set(Math.cos(w) * r, (Math.random() - 0.6) * 0.6, Math.sin(w) * r)), { n: 1, spread: 0.02, to: stone, life: 0.4, color: STONE, bright: 1.6, size: 0.012 });
    }
  });
  await wait(sw.send * 1000);
  d.point("spine_03", p); p.y += 0.1;
  for (const [n, late] of [[26, 0.05], [22, 0.22]]) spells.scatter(stone, { n, spread: 0.08, to: p, late, life: sw.there - sw.send, color: n === 26 ? BALM : STONE, bright: 2.2, size: 0.026 });
  cam.shot("mended", line.x, false, (sw.there - sw.send) * 1000 + 160);
  await wait((sw.there - sw.send) * 1000);

  // it is there, and goes through whoever it is meant for
  onImpact();
  const feet = d.root.position.clone();
  spells.grace(feet, BALM, 1.5);
  spells.scatter(p, { n: 22, spread: 0.12, wild: 1.3, lift: 0.8, drag: 2.4, life: 0.9, color: BALM, bright: 2.2, size: 0.022 });
  let rise = 0;
  await tween(1050, (k) => {
    const w = smoothstep(k, 0, 0.1) * (1 - smoothstep(k, 0.35, 1));
    d.flash(0.01 * w, 0.024 * w, 0.017 * w); d.pitch = -0.13 * smoothstep(k, 0, 0.3) * (1 - smoothstep(k, 0.55, 1));      // a breath, and their back straightens
    if (k * 1050 > rise && k < 0.75) { rise = k * 1050 + 24; const at = Math.random() * 6.3; spells.scatter(up.set(feet.x + Math.cos(at) * 0.42, feet.y + 0.1 + Math.random() * 0.5, feet.z + Math.sin(at) * 0.42), { n: 1, spread: 0.03, v: V(-Math.sin(at) * 0.5, 0.6, Math.cos(at) * 0.5), wild: 0.1, lift: 1.7, drag: 0.7, life: 1.1, sway: 2.2, color: BALM, bright: 2.2, size: 0.024 }); }
  });
  d.pitch = 0; d.flash(0, 0, 0);
  a.idle(0.5); cam.home(620);
  await arms;
  a.pose = { on: 0 }; a.pitch = 0; a.flash(0, 0, 0); spells.halo(stone, 0, 0, 0);
  A.busy = false; D.busy = false;
}
