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
import { RISE } from "../../remake/fighter.js";
import { track, tracks } from "../../remake/track.js";
import { tween, hitStop, easeOutCubic, easeOutQuart, easeInOutQuad } from "../anim.js";
import { playCritCharge, playCritLightning } from "../audio.js";
import { TILE, land } from "./figure.js";
import { rise } from "./relief.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const { lerp, smoothstep, clamp } = THREE.MathUtils;
const easeOutQuad = (k) => 1 - (1 - k) * (1 - k);
const wait = (ms) => tween(ms, () => {});
const on = V(0, 0, 0), on2 = V(0, 0, 0), lean = new THREE.Matrix4();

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

/* see SWING in duel.js for what each of these is. arms: one of THRUST. after: how a light way home begins, if not with DROP */
const SWING = {
  kaelen: {
    first: { clip: "Dash_Cut", go: 0.18, at: 0.33, close: 1.2, coil: 0.75, hold: 0.18, rot: -0.12 },
    again: { clip: "Sword_Regular_A", go: 0.12, at: 0.25, close: 1.3, coil: 0.7, hold: 0.22, loose: 1, rot: 0.5 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 2.95, hold: 0.27, rot: 1.2 },
    back: { light: true, coil: 80, kick: 120, fly: 205, land: 145, rise: 255, end: LOW }, trail: 0xbcd8ff, ghost: 0x3f74ff, bolt: 0x5a86ff, near: [0.05, 13.4],
  },
  garrick: {
    first: { clip: "Sword_Attack", go: 0.24, at: 0.42, close: 1.42, coil: 0.8, hold: 0.28, rot: -0.8 },
    again: { clip: "Sword_Attack", go: 0.24, at: 0.42, close: 1.42, coil: 0.8, hold: 0.28, rot: -0.8 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.4, hold: 0.34, rot: 1.2 },
    back: { sink: 0.12, coil: 130, kick: 170, high: 0.03, clear: 0.1, give: 0.22, rise: 440 }, trail: 0xff8a4a, ghost: 0x9a2410, bolt: 0xff4a1c, near: [0.13, 20],
  },
  bram: {
    first: { clip: "Sword_Attack", go: 0.24, at: 0.44, close: 2.3, coil: 0.75, hold: 0.24, rot: 0, arms: THRUST.under },
    again: { clip: "Sword_Attack", go: 0.24, at: 0.44, close: 2.2, coil: 0.8, hold: 0.24, rot: 0, arms: THRUST.over },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 4.6, hold: 0.26, rot: 0, arms: THRUST.leap },
    back: { sink: 0.12, coil: 130, kick: 170, high: 0.03, clear: 0.1, give: 0.22, rise: 440 }, trail: 0xc4ccd8, ghost: 0x50688c, bolt: 0x8fb0e8, near: [0.05, 14],
  },
  mercenary: {
    first: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.5, coil: 0.7, hold: 0.22, loose: 1, rot: 0.5, after: RAISED },
    again: { clip: "Sword_Regular_B", go: 0.12, at: 0.25, close: 1.75, coil: 0.75, hold: 0.2, rot: -0.12 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.2, hold: 0.27, rot: 1.2 },
    back: { light: true, coil: 80, kick: 120, fly: 205, land: 145, rise: 255, end: LEVEL }, trail: 0xffb8b4, ghost: 0x801024, bolt: 0xe8204a, near: [0.05, 14],
  },
  doran: {
    first: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.6, coil: 0.6, hold: 0.24, loose: 1, rot: 0.5 },
    again: { clip: "Sword_Attack", go: 0.24, at: 0.42, close: 1.5, coil: 0.8, hold: 0.28, rot: -0.8 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.4, hold: 0.32, rot: 1.2 },
    back: { sink: 0.12, coil: 120, kick: 160, high: 0.04, clear: 0.11, give: 0.2, rise: 400, arms: ASIDE }, trail: 0xffd9a0, ghost: 0x8a4a18, bolt: 0xffb347, near: [0.05, 14],
  },
  brigand: {
    first: { clip: "Sword_Attack", go: 0.24, at: 0.42, close: 1.5, coil: 0.7, hold: 0.3, rot: -0.8 },
    again: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.6, coil: 0.55, hold: 0.26, loose: 1, rot: 0.5 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.5, hold: 0.34, rot: 1.2 },
    back: { sink: 0.14, coil: 140, kick: 180, high: 0.02, clear: 0.08, give: 0.24, rise: 460, arms: ASIDE }, trail: 0xff9a8a, ghost: 0x7a1420, bolt: 0xff3020, near: [0.05, 14],
  },
  brigand2: {
    first: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.7, coil: 0.75, hold: 0.2, loose: 1, rot: 0.5, after: RAISED },
    again: { clip: "Sword_Regular_B", go: 0.12, at: 0.25, close: 1.8, coil: 0.75, hold: 0.2, rot: -0.12 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.5, hold: 0.27, rot: 1.2 },
    back: { light: true, coil: 70, kick: 110, fly: 210, land: 140, rise: 250, end: LOW }, trail: 0xffb0a0, ghost: 0x6c1220, bolt: 0xf0283c, near: [0.05, 14],
  },
};
const SLIP = 0.13;   // how far he slides on over the floor after a blow lands, in metres
const AIM = 0.75;    // how much of the way up or down to the enemy his back bends into a blow, the rest is in his arm
const GLARE = 660;   // how long the critical close-up lasts once he has looked up, ms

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
  /* its frame, tipped the way the ground goes, for dust and wind */
  tipped(out) { return out.copy(this.out).multiply(lean.makeShear(this.step / this.len, 0, 0, 0, 0, 0)); }
  /* a figure's own left, up and ahead, along the line */
  own(f, v) { const w = v.clone().applyQuaternion(f.root.quaternion); return V(w.dot(this.x), w.y, w.dot(this.z)); }
  put(fig, x, y) { fig.shift.copy(this.world(x, y)).sub(land.place(fig.root.position)); }
}

/* leaves afterimages behind while something moves */
const haunt = (fx, f, ms, n, col, bright) => { let next = 0; return tween(ms, (k) => { if (k * n >= next && next < n) { next++; fx.ghost(f, col, 0.3, bright); } }); };
const puff = (fx, p, way, n) => fx.puff(p.x, p.z, way, n);

/* Garrick kicks himself back to where he came from: he sinks over his near
   foot, drives off it until the leg is straight, comes down on the hind one
   and slides to a stop with his weight in the knee, then rises. */
async function springBack({ fx, cam }, line, A) {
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
  await tween(total, (all) => {
    const now = all * total;
    let t = now;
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
   lightning runs behind it. toward is the way from the fight to the camera */
async function closeUp({ fx, cam }, line, A) {
  const f = A.fighter, S = SWING[A.key], h = V(0, 0, 0), [up, lens] = S.near, right = cam.right(line.x);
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
  const [heel, tip] = f.reach.map((p) => f.blade.localToWorld(V(...p)));
  fx.glint(heel, tip, 0.2, S.trail, 1);
  cam.shake(0.5);
  cam.move(shot([1.25, 0.03, 1.1], [0.09, up], lens * 1.12, 0.05), 110, easeOutCubic).then(() => cam.move(shot([1.2, 0.03, 1.06], [0.09, up], lens, 0.07), GLARE - 110));
  await wait(GLARE);
  fx.calm();
}

/* One blow, from the first step to back where he stood. hit, crit and dead
   say how it goes, again if he has already struck once in this exchange,
   and next is how long until the blow after this one, in seconds from the
   end of it, if that is a critical: its buildup begins while they stand.
   onImpact runs at the frame of contact. */
export async function strike(stage, A, D, { hit, crit, dead, again, next, onImpact }) {
  const { fx, cam } = stage, line = new Line(A, D), S = SWING[A.key], a = A.fighter, d = D.fighter;
  const near = crit && cam.live, sw = S[near ? "crit" : again ? "again" : "first"], { step } = line;
  const barred = !hit && d.shield ? 0.32 : 0;      // a shield he fails to get past keeps him that much further off
  const spot = line.len - sw.close - barred, lead = 0.13, at = V(0, 0, 0);   // lead: the ribbon only draws the blow, not the windup
  line.up = line.rise(spot + SLIP);      // how high he is when he strikes, against where he came from
  const bow = Math.atan2(line.up - step, sw.close) * AIM, pitch = (to, ms) => { const was = a.pitch; return tween(ms, (k) => { a.pitch = lerp(was, to, easeInOutQuad(k)); }); };
  line.tipped(fx.frame);
  A.busy = D.busy = true;
  if (near) { await closeUp(stage, line, A); cam.shot("low", line.x, true); } else cam.shot(again ? "low" : "close", line.x);

  if (sw.arms) wield(a, sw);
  if (!sw.go) {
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
    a.play(sw.clip, { fade: 0.08, speed: sw.coil });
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
  const yd = step, back = (x, ms) => { const x0 = line.local(d.root.position).x; return tween(ms, (k) => line.put(D, x0 + (x - x0) * easeOutCubic(k), yd)); };
  d.point("spine_03", at); at.addScaledVector(line.x, -0.22 - barred).addScaledVector(cam.toward, 0.1); at.y += hit ? 0.08 : 0.2;
  const spray = line.way(1, 0.25).addScaledVector(cam.toward, 0.2);
  onImpact();
  a.follow({ loose: sw.loose, straight: !!sw.arms });
  tween(sw.hold * 1000 - 20, (k) => { const x = spot + SLIP * easeOutCubic(k); line.put(A, x, line.rise(x)); });      // his weight is still going forward
  if (hit) {
    fx.burst(at, spray, { n: crit ? 70 : 34, crit, rot: sw.rot * cam.right(line.x) });
    cam.shake(crit ? 1.5 : 0.95);
    cam.hit(D.team === "player" ? 0.5 : 0.14);
    d.flash(0.13, 0.065, 0.035);
    hitStop(crit ? 150 : 85);
    tween(190, (k) => d.flash(0.13 * (1 - k), 0.065 * (1 - k), 0.035 * (1 - k)));
    if (dead) {
      D.fallen = true;
      cam.shot("fall", line.x, false, 1300);
      // his feet go from under him, toward us, so that he comes to rest on his own tile
      const x0 = line.local(d.root.position).x;
      tween(760, (k) => line.put(D, lerp(x0 + 0.2 * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k), line.len - (step ? 0.1 : 0.5), smoothstep(k, 0.25, 1)), yd));      // and not down the steps
      d.play("Death01", { fade: 0.08, speed: 0.92 });
    } else {
      d.play(crit ? "Hit_Head" : "Hit_Chest", { fade: 0.05, speed: 0.75 });
      back(line.len + (crit ? 0.3 : 0.16), 220);
    }
  } else {
    // turned aside on the flat of the blade, or taken on the shield
    if (d.shield) d.play("Shield_OneShot", { fade: 0.05, speed: 0.9, from: 0.06 }); else d.play("Sword_Block", { fade: 0.04, speed: 1.1 });
    fx.burst(at, spray, { n: 14, rot: 1.1 });
    back(line.len + 0.28, 200);
  }
  await wait(80);
  fx.endTrail();
  await wait(sw.hold * 1000 - 80);
  if (dead) await wait(220);
  else { d.idle(0.35); back(line.len, 430); }
  pitch(0, 260);
  await (S.back.light ? dashBack : springBack)(stage, line, A, sw);
  A.shift.set(0, 0, 0);
  if (next != null && cam.live) playCritCharge(0.15 + next + RISE);
  if (!dead) await wait(150);
  A.busy = false; D.busy = false;
}
