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
import { playBowDraw, playBowLoose, playCritCharge, playCritLightning, playFlameThrown, playFlameWake, playSwing } from "../audio.js";
import { CAST, MEND, pours, touch } from "./magic.js";
import { TILE, land } from "./figure.js";
import { even, rise, tread } from "./relief.js";
import { closeup } from "./closeups.js";
import { DRIVE, Drive } from "./drive.js";
import { LUNGE, Lunge } from "./lunge.js";
import { add, bend, HEAD, Planted, SPINE, stoops } from "./rooted.js";
import { Slump } from "./slump.js";
import { Stride } from "./stride.js";
import { Struck } from "./struck.js";
import { SWALLOW, Swallow } from "./swallow.js";
import { Thanks } from "./thanks.js";
import { WHIRL, Whirl } from "./whirl.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const { lerp, smoothstep, clamp } = THREE.MathUtils;
const easeOutQuad = (k) => 1 - (1 - k) * (1 - k);
const wait = (ms) => tween(ms, () => {});
const on = V(0, 0, 0), on2 = V(0, 0, 0), lean = new THREE.Matrix4();

const GLARE = 660, GLARE_S = GLARE / 1000;   // how long the critical close-up lasts once he has looked up, ms

/* when an archer is in each of her poses, ARCHER or HIP, in seconds. draw: when she begins to pull the string. loose: when the arrow goes. down: when her arms are back at her sides.
   second: when another one follows it, for who has had two between her fingers from the start */
const NEXT = 0.52;      // how soon after the first that is, seconds
const shots = ({ rest, reach, pull, bring, nock, full, held, gone, after }) => {
  const shot = (at, loose, down) => ({ draw: at.at(-2)[0], loose, down, at: tracks([...at, [loose, held], [loose + 0.09, gone], [loose + 0.42, after], [down, rest]]) });
  const both = (at, loose) => ({ draw: at.at(-2)[0], loose, second: loose + NEXT, down: loose + NEXT + 0.93, at: shot([...at, [loose, held], [loose + 0.09, gone], [loose + 0.24, nock], [loose + 0.43, full]], loose + NEXT, loose + NEXT + 0.93).at });
  const first = [[0, rest], [0.31, reach], [0.38, reach], [0.52, pull], [0.66, bring], [0.8, nock], [1.14, full]], crit = [[0, nock], [RISE, full]];
  return {
    first: shot(first, 1.32, 2.25),
    again: shot([[0, rest], [0.24, reach], [0.3, reach], [0.42, pull], [0.53, bring], [0.64, nock], [0.92, full]], 1.04, 1.95),
    on: shot([[0, after], [0.22, reach], [0.28, reach], [0.4, pull], [0.51, bring], [0.62, nock], [0.9, full]], 1.02, 1.93),      // one that follows upon another, with the bow still up
    crit: shot(crit, RISE + GLARE_S + 0.16, RISE + GLARE_S + 1.15),      // from the string on, for the rest of it is not seen
    twin: both(first, 1.32), critTwin: both(crit, RISE + GLARE_S + 0.16),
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

/* or up beside him, after a blow that a shield has thrown back up, or it would come down once more on the way */
const ALOFT = { ...ASIDE, r: { upper: [0.65, -0.8, 0.25], fore: [0.25, 0.55, 0.8], blade: [0.3, 1, -0.15], edge: [0, 0.15, 1] } };

/* a critical blow that comes down from above, with all of him behind it, in seconds and metres. crouch: before he leaves the ground.
   air: until he is back on it, which is when the blow lands. from: where in the clip he begins, with the weapon on its way up, and
   go: where it starts to come down. far: how far off he jumps from, high: how high, sink: how far he goes into his knees as he lands */
const LEAP = { crouch: 0.13, air: 0.46, from: 0.06, go: 0.22, far: 2.3, high: 0.68, sink: 0.13 };
/* see SWING in duel.js for what each of these is. lunge: one of LUNGE, for a thrust, and then only rot is needed
   besides. after: how a light way home begins, if not with DROP.
   loud: his face shows it when he strikes. fade: how long he takes to be in the swing, seconds.
   twin: the second of two blows that follow on each other with nothing in between, see flow(), or true for someone who shoots or throws.
   Only for those who are quick enough for that. whirl: he gets into it with a turn all the way round, see whirl.js. Without that it is only for after a critical one.
   rising: what such a second one is if it is critical, see swallow.js, for someone who does not cut away to his face for it. reach: how far from the other
   his hips are when it lands. face: where that is from his hips once he is down. near: where the camera is from there when it gets to him, when he bares his
   teeth and when it leaves him, [[toward the enemy, up, toward us], fov, roll, what it looks at: [toward the enemy, up, and the first one in a tall window]],
   for when his chest is to us (front) and when he is seen over his shoulder (over).
   leaves: on which side of him a blow leaves his blade, if not on his right */
const SWING = {
  kaelen: {
    first: { clip: "Dash_Cut", go: 0.18, at: 0.33, close: 1.2, coil: 0.75, hold: 0.18, rot: -0.12, fade: 0.08 },
    again: { clip: "Sword_Regular_A", go: 0.12, at: 0.25, close: 1.3, coil: 0.7, hold: 0.22, loose: 1, rot: 0.5, fade: 0.08, leaves: "left" },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 2.95, hold: 0.27, rot: 1.2, leaves: "left" },
    rising: { ...SWALLOW, reach: 1, rot: 1.05, face: [0.19, 0.61, 0.27], near: { front: [[[0.85, -0.15, 0.85], 42, -0.1, [-0.1, -0.08]], [[0.72, -0.15, 0.72], 42, 0.05, [-0.12, -0.06]], [[0.66, -0.15, 0.68], 40, 0.08, [-0.12, -0.05]]], over: [[[0.85, -0.05, 0.8], 44, -0.1, [0, -0.08, 0.09]], [[0.75, -0.05, 0.68], 44, 0.05, [0, -0.06, 0.09]], [[0.7, -0.05, 0.64], 42, 0.08, [0, -0.05, 0.09]]] } },
    twin: { clip: "Sword_Regular_B", at: 0.25, close: 1.62, hold: 0.22, rot: -0.12, whirl: true, stance: [[0.64, 0.6, 0.06], [0.05, 0.03, -0.28], [0.93, 0.02, 0.19]] },
    back: { light: true, coil: 80, kick: 120, fly: 205, land: 145, rise: 255, end: LOW }, trail: 0xbcd8ff, ghost: 0x3f74ff, bolt: 0x5a86ff,
  },
  garrick: {
    first: { clip: "Sword_Attack", stops: [0.02, 0.49, 0.2], go: 0.24, at: 0.42, close: 1.42, coil: 0.8, hold: 0.28, rot: -0.8 },
    again: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.5, coil: 0.5, hold: 0.3, loose: 1, rot: 0.5 },
    crit: { clip: "Sword_Attack", at: 0.42, close: 1.42, leap: LEAP, hold: 0.42, rot: -0.8 },
    back: { sink: 0.12, coil: 130, kick: 170, high: 0.03, clear: 0.1, give: 0.22, rise: 440 }, trail: 0xff8a4a, ghost: 0x9a2410, bolt: 0xff4a1c,
  },
  bram: {
    first: { lunge: DRIVE.first, rot: 0 }, again: { lunge: DRIVE.again, rot: 0 }, crit: { lunge: DRIVE.crit, rot: 0 }, force: 1.5, thrown: 1.2,
    loud: true, back: { sink: 0.12, coil: 130, kick: 170, high: 0.03, clear: 0.1, give: 0.22, rise: 440, heel: 0.42 }, trail: 0xc4ccd8, ghost: 0x50688c, bolt: 0x8fb0e8,
  },
  ilya: { cast: CAST, twin: true, bare: true, trail: 0xffa04a, ghost: 0x8a2c10, bolt: 0xff7a2c },
  mira: { mend: MEND, bare: true, trail: 0xbfe6ff, ghost: 0x3a6c86, bolt: 0x8fd0ff },
  nessa: { shot: shots(HIP), stand: { wide: 0.17, sink: 0.055, kick: 0.13 }, twin: true, bare: true, trail: 0xdfe8bc, ghost: 0x3f7a4c, bolt: 0x5fce7e },
  soldier: {
    first: { lunge: LUNGE.over, rot: 0 }, again: { lunge: LUNGE.under, rot: 0 }, crit: { lunge: LUNGE.leap, rot: 0 },
    loud: true, back: { sink: 0.12, coil: 120, kick: 160, high: 0.03, clear: 0.1, give: 0.2, rise: 410 }, trail: 0xffb8b4, ghost: 0x801024, bolt: 0xe8204a,
  },
  sniper: { shot: shots(ARCHER), stand: { wide: 0.25, sink: 0.1, kick: 0.06 }, bare: true, trail: 0xffb0a8, ghost: 0x7a1020, bolt: 0xe01c40 },
  mercenary: {
    first: { clip: "Sword_Regular_A", stops: [0.02, 0.69, -0.15, -0.35], go: 0.11, at: 0.25, close: 1.5, coil: 0.7, hold: 0.22, loose: 1, rot: 0.5, after: RAISED },
    again: { clip: "Sword_Regular_B", go: 0.12, at: 0.25, close: 1.75, coil: 0.75, hold: 0.2, rot: -0.12 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.2, hold: 0.27, rot: 1.2 },
    twin: { clip: "Sword_Regular_B", stops: [0, 0.32], go: 0.12, at: 0.25, close: 1.92, coil: 0.62, hold: 0.22, rot: -0.12, stance: [[0.78, 0.67, 0.08], [-0.06, 0.05, -0.34], [1.1, 0.02, 0.25]] },
    back: { light: true, coil: 80, kick: 120, fly: 205, land: 145, rise: 255, end: LEVEL }, trail: 0xffb8b4, ghost: 0x801024, bolt: 0xe8204a,
  },
  doran: {
    first: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.6, coil: 0.6, hold: 0.24, loose: 1, rot: 0.5 },
    again: { clip: "Sword_Attack", go: 0.24, at: 0.42, close: 1.5, coil: 0.8, hold: 0.28, rot: -0.8 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.4, hold: 0.32, rot: 1.2 },
    loud: true, back: { sink: 0.12, coil: 120, kick: 160, high: 0.04, clear: 0.11, give: 0.2, rise: 400, arms: ASIDE }, trail: 0xffd9a0, ghost: 0x8a4a18, bolt: 0xffb347,
  },
  brigand: {
    first: { clip: "Sword_Attack", stops: [0.008, -0.16], go: 0.24, at: 0.42, close: 1.5, coil: 0.7, hold: 0.3, rot: -0.8 },
    again: { clip: "Sword_Regular_A", go: 0.11, at: 0.25, close: 1.6, coil: 0.55, hold: 0.26, loose: 1, rot: 0.5 },
    crit: { clip: "Sword_Attack", at: 0.42, close: 1.5, leap: { ...LEAP, crouch: 0.17, high: 0.5, sink: 0.17 }, hold: 0.42, rot: -0.8 },
    loud: true, back: { sink: 0.14, coil: 140, kick: 180, high: 0.02, clear: 0.08, give: 0.24, rise: 460, arms: ASIDE }, trail: 0xff9a8a, ghost: 0x7a1420, bolt: 0xff3020,
  },
  brigand2: {
    first: { clip: "Sword_Regular_A", stops: [0.02, 0.44, -0.2, -0.35], go: 0.11, at: 0.25, close: 1.7, coil: 0.75, hold: 0.2, loose: 1, rot: 0.5, after: RAISED },
    again: { clip: "Sword_Regular_B", go: 0.12, at: 0.25, close: 1.8, coil: 0.75, hold: 0.2, rot: -0.12 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.5, hold: 0.27, rot: 1.2 },
    loud: true, back: { light: true, coil: 70, kick: 110, fly: 210, land: 140, rise: 250, end: LOW }, trail: 0xffb0a0, ghost: 0x6c1220, bolt: 0xf0283c,
  },
};
/* what each of those who go at the enemy for it has in his hand, for the sound it makes, see WEAPONS in audio.js. And how long before it lands that is asked for,
   in seconds: early enough for all of it to be heard, and late enough to keep to the picture */
const ARMS = { kaelen: "sword", mercenary: "sword", bram: "lance", soldier: "lance", garrick: "axe", doran: "axe", brigand: "axe", brigand2: "axe" }, SOON = 0.2;
const swings = (A, due, crit) => wait(Math.max(0, due - SOON * 1000)).then(() => playSwing(ARMS[A.key], Math.min(due / 1000, SOON), crit));      // due: how long until it lands, ms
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
  /* the height of the ground, so far along it, and so far aside. how: rise for the slope of a stair, tread for its steps */
  rise(x, z = 0, how = rise) { land.find(on.copy(this.x).multiplyScalar(x).addScaledVector(this.z, z).add(on2.setFromMatrixPosition(this.out)), on); return how(on.x, on.z) * TILE - this.low; }
  tread(x, z = 0) { return this.rise(x, z, tread); }
  /* how far someone who stands at x may be driven on along it before there is no more ground to stand on, as on the bank of the river. No further than upto */
  room(x, upto = 1.8) { let d = 0; for (let y = this.rise(x), y2; d < upto && Math.abs((y2 = this.rise(x + d + 0.1)) - y) < 0.2; d += 0.1) y = y2; return d; }
  /* whether it goes on level for so far from x */
  level(x, far) { const y = this.rise(x); for (let d = 0.2; d < far; d += 0.2) if (Math.abs(this.rise(x + d) - y) > 0.02) return false; return true; }
  /* its frame, tipped the way the ground goes, for dust and wind */
  tipped(out) { return out.copy(this.out).multiply(lean.makeShear(this.step / this.len, 0, 0, 0, 0, 0)); }
  /* a figure's own left, up and ahead, along the line */
  own(f, v) { const w = v.clone().applyQuaternion(f.root.quaternion); return V(w.dot(this.x), w.y, w.dot(this.z)); }
  put(fig, x, y, z = 0) { fig.shift.copy(this.world(x, y, z)).sub(land.place(fig.root.position)); }
}

/* whether he goes at the enemy for it, and does not stand still to shoot, to throw or to heal */
export const charges = (key) => { const { shot, cast, mend } = SWING[key]; return !shot && !cast && !mend; };
const LABOURS = 0.1, COMES_UP = 0.85, SKIPS = 0.5;    // how much longer he gathers himself for a swing if he can hardly stand, seconds, how much of that it takes him to come up into it, and how much of the way from his guard into it he leaves out then
const EAGER = 1.5;        // how much quicker he gets out of a swing's first moment, his body gathered for it, if he is walking already
/* where he is to be in his walk as he goes into his first blow, see `turned` in figure.js. It is the foot he pushes himself off from that has just come down,
   for the other one takes the next step, see stride.js. Kaelen goes down so low that his legs are the clip's all the way */
const COMES = { Sword_Attack: 0.57, Sword_Regular_A: 0.07, Dash_Cut: 0.72 }, LUNGES = 0.57;
export const comes = (key) => { const { first } = SWING[key]; return first.lunge ? LUNGES : COMES[first.clip]; };

/* Someone who has walked right into his blow started from wherever he was by then, but he goes home to his place in front of the enemy.
   Gives back the line from there. For the moment nothing moves by it */
function homeward({ fx }, line, A, D) {
  if (!A.home) return line;
  const at = line.world(0, 0).add(A.shift), low = line.low + line.up;
  A.root.position.copy(A.home); A.home = null;
  const back = new Line(A, D);
  back.up = low - back.low;
  back.tipped(fx.frame);
  A.shift.copy(at).sub(land.place(A.root.position));
  return back;
}

/* On a slope or beside steps he does not come to stand there as on a floor. So he is told how he will, before he leaps, or his feet would find that ground only once he is home */
function footed({ x, out }, A) {
  if (even(A.root.position.x, A.root.position.z)) return;
  const f = A.fighter, { position } = f.root, was = position.clone(), yaw = Math.atan2(x.x, x.z);
  position.setFromMatrixPosition(out);
  f.feet.lands(f.stance(yaw), position, yaw);
  position.copy(was); f.root.updateMatrixWorld(true);
  const { still } = f.feet;
  f.feet.plant(); f.feet.still = still;      // that took him out of the pose he is in, and this frame has yet to be drawn
}

/* Where along the line he strikes from, and how far he slides on from there. On a stair his front foot has to come down whole on one step, so he may be a hand's breadth
   nearer or further off for it, and he stays where he is then, or he would slide over the edge. Some clips leap by themselves, two metres and more, and leave his root behind.
   The ground he is on then is what is under his hips: starts and ahead are how far on those are as it begins and when it lands. On level ground it is all the same */
const BOOT = [-0.24, 0.18];      // from the ball of a foot to its heel and to its toes, with a little to spare, metres
function vantage(line, f, { clip, at, go, leap, jars }, spot) {
  const over = jars ? -SLIP : SLIP;
  if (leap || !line.step) return { spot, over, starts: 0, ahead: 0 };
  const [left, right, hips] = f.footing(clip, at).map((p) => p.z), fore = spot + Math.max(left, right), leaps = go ? { starts: 0, ahead: 0 } : { starts: f.footing(clip, 0)[2].z, ahead: hips };
  if (![0.4, 0.5, 0.6].some((k) => Math.abs(line.tread(line.len * k) - line.rise(line.len * k)) > 0.01)) return { spot, over, ...leaps };      // a slope
  const by = [0, -4, 4, -8, 8, -12, 12, -16, 16, -20, 20].find((cm) => Math.abs(line.tread(fore + cm / 100 + BOOT[0]) - line.tread(fore + cm / 100 + BOOT[1])) < 0.01) ?? 0;
  return { spot: spot + by / 100, over: 0, ...leaps };
}

/* leaves afterimages behind while something moves */
const haunt = (fx, f, ms, n, col, bright) => { let next = 0; return tween(ms, (k) => { if (k * n >= next && next < n) { next++; fx.ghost(f, col, 0.3, bright); } }); };
const puff = (fx, p, way, n) => fx.puff(p.x, p.z, way, n);

/* A foot that somebody shoves himself off backwards with: he goes over the heel of it, and the toes come up. up: how far, radians.
   What it gives back moves the print of that foot, so that the heel stays where it is */
function rocker({ joints, heel }, print) {
  const p = V(0, 0, 0), points = heel.map((h) => h.clone().applyMatrix4(joints[2].matrixWorld)), ground = Math.min(...points.map((q) => q.y)), end = V(0, 0, 0), far = V(0, 0, 0);
  for (const q of points) if (q.y < ground + 0.03 && p.subVectors(q, print).setY(0).length() > far.length()) { far.copy(p); end.copy(q); }
  const long = far.length(), way = far.multiplyScalar(-1 / long).clone(), high = print.y - end.y;
  return (up) => { const c = Math.cos(up), s = Math.sin(up); print.copy(end).addScaledVector(way, long * c - high * s); print.y += long * s + high * c; };
}

/* Garrick kicks himself back to where he came from: he sinks over his near
   foot, drives off it until the leg is straight, comes down on the hind one
   and slides to a stop with his weight in the knee, then rises. worn: he can hardly
   stand, and this was his last one, so he goes right on down from there, see slump.js */
async function springBack(stage, line, A, sw, spear, worn) {
  const { fx, cam } = stage;
  const f = A.fighter, { feet } = f, S = SWING[A.key], { sink, coil, kick, high, clear, give, rise, heel, arms: held } = S.back, arms = sw.jars ? ALOFT : held, step = line.up;
  const world = feet.mark(), prints = world.map((p) => line.local(p)), { push } = feet; footed(line, A);
  const near = prints[0].x > prints[1].x ? 0 : 1, far = 1 - near;
  const hind = feet.legs[0].own.ball.z < feet.legs[1].own.ball.z ? 0 : 1, fore = 1 - hind;   // as he stands at home
  const from = line.local(push.hip), stood = line.own(f, push.stood ?? feet.stood), way = from.x - stood.x, skid = way * 0.2;
  const low = V(from.x - way * 0.1, from.y - sink, from.z), up = V(from.x - way * 0.5, Math.max(0.78, from.y - step - 0.06) + step, from.z), touch = V(stood.x + skid, stood.y - give * 0.5, stood.z);
  const pace = 2 * Math.abs(up.x - low.x) / kick;   // metres a millisecond, by the end of the push
  const air = clamp(Math.abs(up.x - touch.x) / pace, 170, 300), slid = clamp(4 * skid / pace, 120, 400);
  const fall = (t) => step * (1 - smoothstep(t, coil + kick * 0.6, coil + kick + air));      // the ground he is over, if it is not level
  f.play("NinjaJump_Land", { fade: (coil + kick) / 1000, from: 0.1, speed: 0.12 });
  const bent = f.now, foot = V(0, 0, 0);
  const once = [
    [coil, () => cam.home(420)],
    [coil + kick, () => { puff(fx, prints[near], 1, 20); fx.streak(prints[near].x, lerp(up.x, 0, 0.7), S.trail); cam.shake(0.6); haunt(fx, f, air, 3, S.ghost, 0.55); if (sinks) sinks.begins(0); else f.idle(0); }],
    [coil + kick + air, () => { push.aloft = false; cam.shake(0.6); }],
    ...[0, 0.15, 0.3, 0.45].map((t) => [coil + kick + air + t * slid, () => { for (const b of ["ball_l", "ball_r"]) { f.point(b, foot); puff(fx, line.local(foot), 1, 5); } }]),
  ];
  const lands = coil + kick + air, sinks = worn && new Slump(stage, line, A, { from: lands, down: rise * 0.38, up: rise * 1.1, set: touch.y - stood.y, falls: (up.y - touch.y + 4 * high) / air }), hip = V(0, 0, 0), rests = V(0, 0, 0);
  const total = Math.max(lands + Math.max(slid, rise), sinks?.end ?? 0), lets = sinks ? [lands - 60, lands + rise * 0.62] : [lands + rise * 0.35, total];      // when his arms let go of what they were doing
  push.over = !!sw.lunge;
  const rocks = heel && rocker(feet.legs[near], world[near]), flat = rocks ? 0.1 : 0.2, keeps = (t) => 1 - smoothstep(t, ...(rocks ? [coil + kick * 0.6, coil + kick + air * 0.75] : [coil + kick + air * 0.3, coil + kick + air]));      // how firmly that foot keeps to its place. A leg that was let go of all at once would snap shut
  const ahead = sw.lunge || sw.clip === "Sword_Attack" ? null : track([[0, 0], [coil + kick, 1], [coil + kick + air, 1], [total, 0]]);      // the other swings leave him with a knee turned out, which would flick round all at once
  await tween(total, (all) => {
    const now = all * total;
    let t = now;
    if (ahead) push.knee = ahead(now);
    while (once.length && t >= once[0][0]) once.shift()[1]();
    const rouse = (w) => { f.now.setEffectiveWeight(w); bent.setEffectiveWeight(1 - w); };   // how far he has come up out of his bow
    line.put(A, skid, fall(now));
    if (arms) f.pose = { on: all < 1 ? smoothstep(now, 0, coil + kick) * (1 - smoothstep(now, ...lets)) : 0, ...arms };
    if (t < coil) hip.lerpVectors(from, low, easeInOutQuad(t / coil));
    else if ((t = (t - coil) / kick) < 1) {
      hip.set(lerp(low.x, up.x, t * t), lerp(low.y, up.y, smoothstep(t, 0, 1)), low.z);
      push.lean = -0.4 * smoothstep(t, 0.1, 1);   // his back opens with the leg
      if (rocks) { rocks(-(push.tip[near] = -heel * smoothstep(t, 0.3, 1))); push.hold[near] = keeps(now); } else push.tip[near] = smoothstep(t, 0.3, 1);
      push.tip[far] = 0.8 * smoothstep(t, 0.1, 0.8);
      push.hold[far] = 1 - 0.5 * smoothstep(t, 0.6, 1);
    } else if ((t = (t - 1) * kick / air) < 1) {
      hip.lerpVectors(up, touch, t); hip.y += high * 4 * t * (1 - t);
      push.lean = -0.4 * (1 - smoothstep(t, 0, 0.9));
      push.hold[near] = keeps(now);
      push.hold[far] = 0.5 * (1 - smoothstep(t, 0, 0.5));
      push.tip[near] = rocks ? lerp(-heel, near === hind ? 0.6 : flat, smoothstep(t, 0.15, 1)) : lerp(1, near === hind ? 0.6 : 0.2, t); push.tip[far] = lerp(0.8, far === hind ? 0.6 : 0.2, t);
      push.lift[hind] = clear * Math.sin(Math.PI * t); push.lift[fore] = clear * Math.sin(Math.PI * 0.8 * t);
      rouse((sinks ? 0.45 : 0.35) * smoothstep(t, 0, 1));
    } else {
      const ms = (t - 1) * air, sunk = smoothstep(ms, 0, rise * 0.28), back = smoothstep(ms, rise * 0.28, rise), x = lerp(skid, 0, easeOutQuart(Math.min(1, ms / slid)));
      line.put(A, x, 0);
      hip.set(x + stood.x - 0.1 * sunk * (1 - back), stood.y - give * (0.5 + 0.5 * sunk) * (1 - back), stood.z);
      push.lean = 0.08 * sunk * (1 - back);
      push.hold[0] = push.hold[1] = 0;
      push.tip[hind] = 0.6 * (1 - smoothstep(ms, 0, 70)); push.tip[fore] = (fore === near ? flat : 0.2) * (1 - smoothstep(ms, 0, 90));
      push.lift[hind] = 0; push.lift[fore] = clear * Math.sin(Math.PI * 0.8) * (1 - smoothstep(ms, 0, 80));
      if (sinks) { sinks.hips(now, rests); hip.set(x + stood.x + rests.x, stood.y + rests.y, stood.z + rests.z); push.lean = 0.05 * sunk * (1 - back); rouse(lerp(0.45, 1, smoothstep(ms, 0, rise * 0.7))); }
      else rouse(lerp(0.35, 1, back));
    }
    push.hip.copy(hip).applyMatrix4(line.out);
    if (push.own || sinks) push.on = 1 - smoothstep(now, total - 160, total);      // toes on the very edge of a step may be on it or not from one breath to the next
    if (spear) spear.ease(now / 1000, total / 1000, sinks ? lets.map((ms) => ms / 1000) : undefined);
    if (sinks) { const flex = { ...(spear && f.flex) }; sinks.lay(flex, now, push.lean); f.flex = all < 1 ? flex : null; sinks.thuds(now); }
  });
  bent.stop();
  feet.push = null;
}

/* Kaelen and the Mercenary go home in one unhurried breath. How fast his hips go is drawn
   once, from the push to the last of it, and where they are follows from
   that; his arms and his blade trail toward the enemy and come down last. worn: as in springBack() */
async function dashBack(stage, line, A, sw, spear, worn) {
  const { fx, cam } = stage;
  const f = A.fighter, { feet } = f, S = SWING[A.key], { coil, kick, fly, land, rise } = S.back, step = line.up;
  const world = feet.mark(), start = world.map((p) => line.local(p)), { push } = feet, from = line.local(push.hip); footed(line, A);
  const a = start[0].x > start[1].x ? 0 : 1, b = 1 - a;   // the leg that pushes, and the other
  const end = (push.own ?? feet.legs.map((l) => l.own)).map(({ ball }) => line.own(f, ball)), stood = line.own(f, push.stood ?? feet.stood);
  const hind = end[0].x < end[1].x ? 0 : 1, fore = 1 - hind;   // as he stands at home
  const T1 = coil, T2 = T1 + kick, T3 = T2 + fly, T4 = T3 + land, T5 = T4 + rise;   // the push, off the floor, the first foot down, the second, standing
  const sinks = worn && new Slump(stage, line, A, { from: T3, down: land + 70, up: rise * 1.9, set: 0.95 - stood.y, falls: 0.0005 }), ends = Math.max(T5, sinks?.end ?? 0), rests = V(0, 0, 0);

  const pace = track([[0, 0], [T1 * 0.6, -0.04], [T1, 0.08], [T2, 1], [T3, 0.86], [T4, 0.3], [T4 + rise * 0.4, -0.035], [T5, 0]]), gone = [0];
  for (let t = 1; t <= T5 + 1; t++) gone.push(gone[t - 1] + pace(t - 0.5));
  const hipX = (t) => { const i = Math.min(Math.floor(t), Math.floor(T5)); return from.x + (stood.x - from.x) * lerp(gone[i], gone[i + 1], t - i) / gone[Math.floor(T5) + 1]; };
  const hipY = track([[0, from.y - step], [T1 * 0.7, from.y - step - 0.02], [T2, 0.88], [T2 + fly * 0.5, 1.01], [T3, 0.95], [T4 + 30, 0.86], [T5, stood.y]]);
  const lean = track([[0, 0], [T2 - 40, 0.06], [T2 + fly * 0.4, 0.16], [T4 + 20, -0.05], [T5, 0]]);
  const risen = track(sinks ? [[T1 * 0.5, 0], [T3, 0.6], [T4 + 60, 1]] : [[T1 * 0.5, 0], [T3, 1]]);   // out of his bow, into the stance

  /* on the map he has less far to go, so his legs open less */
  const open = clamp(Math.abs(from.x - stood.x) / 2.2, 0.55, 1), ahead = (t, by) => [t, hipX(t) + by * open], paths = [];
  const down = [0, 0], held = [0, 0];   // when each foot comes down, and when it left
  down[fore] = a === fore ? T4 : T3; down[hind] = a === hind ? T4 : T3 + land * 0.4;
  held[a] = T2; held[b] = T1 * 0.5;
  const skid = push.own ? 0 : -0.12;   // the front one brushes back over the floor a little, but not over the edge of a step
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
  const hold = track([[0, 0], [T2 + 50, 1], ...(sinks ? [[T3, 1], [T4 + rise * 0.8, 0]] : [[T4 + rise * 0.3, 1], [T5, 0]])]);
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
    [T1 * 0.5, () => { cam.home(T5 - T1); if (sinks) sinks.begins(0); else f.idle(0); }],
    [T2, () => { puff(fx, start[a], 1, 20); fx.streak(start[a].x, lerp(hipX(T2), 0, 0.85), S.trail); haunt(fx, f, fly + land * 0.5, 4, S.ghost, 0.6); }],
    [down[fore], () => puff(fx, end[fore], -1, 5)],
    [down[hind], () => puff(fx, end[hind], -1, 8)],
    [T4 - 10, () => fx.trail(f, S.trail, 0.4)],
    [T4 + rise * 0.45, () => fx.endTrail()],
  ].sort((x, y) => x[0] - y[0]);
  await tween(ends, (all) => {
    const t = all * ends, over = step * (1 - smoothstep(t, T2, T3));
    while (once.length && t >= once[0][0]) once.shift()[1]();
    line.put(A, 0, over);
    if (sinks) sinks.hips(t, rests);
    push.hip.copy(line.world(hipX(Math.min(t, T5)) + rests.x, (sinks && t > T3 ? stood.y + rests.y : hipY(t)) + over, lerp(from.z, stood.z, easeInOutQuad(all)) + rests.z));
    push.lean = lean(t); push.knee = knee(t); push.on = 1 - smoothstep(t, ends - rise * 0.5, ends); f.pose = { on: hold(t), ...pose(t) };
    if (sinks) { const flex = {}; sinks.lay(flex, t, push.lean); f.flex = all < 1 ? flex : null; sinks.thuds(t); }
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

const nod = ([out, up, ahead], c, s) => [out, up * c - ahead * s, ahead * c + up * s];
/* the moment before a critical blow: eyes down while the weapon comes up and
   the camera swings in, then he looks at the enemy, and the picture jumps in
   to his face as the lightning runs behind it. How each of them holds himself
   in it, and from where he is seen, is in closeups.js */
async function closeUp({ fx, cam }, line, A) {
  const f = A.fighter, S = SWING[A.key], h = V(0, 0, 0), right = cam.right(line.x);
  f.gather(); f.step(0);
  const pic = closeup(line, A, cam, right);
  playCritCharge(RISE);
  cam.cut(pic.view("cut"));
  cam.move(pic.view("rise"), RISE * 1000);
  await tween(RISE * 1000, (k) => pic.pose(easeOutCubic(Math.min(1, k * 1.1))));
  f.glare();
  playCritLightning();
  fx.lightning(f.point("Head", h).clone().setY(h.y + 0.07), S.bolt, GLARE / 1000 + 0.2, right, pic.behind);
  const glint = pic.glint();
  if (glint) { const [heel, tip, k, size] = glint; fx.glint(heel, tip, k, S.trail, size); }
  cam.shake(0.5);
  cam.move(pic.view("jump"), 110, easeOutCubic).then(() => cam.move(pic.view("end"), GLARE - 110));
  await tween(GLARE, (k) => { pic.pose(1, easeOutCubic(k)); pic.lit(S.bolt, k * GLARE / 1000); });
  fx.calm();
  pic.release();
}

/* how whoever a blow is meant for comes out of it: a miss is one he has slipped, and one that does no damage he has stopped, on his
   shield or on his weapon, if he has either */
const fate = (D, { hit, dmg }) => (!hit ? "slip" : dmg === 0 && !SWING[D.key].bare ? "block" : "hurt");

/* a shield he fails to get past keeps him that much further off, and a blow that is slipped falls short, so that the longest blades go by
   before the other and not through his coat. Someone who is a wall holds his far out to meet it, see struck.js. Metres */
const bars = (ends, { f, own }) => (ends === "slip" ? 0.2 : ends === "block" && f.shield ? (own.wall ? 0.58 : 0.32) : 0);
/* Someone who goes to meet it with a great shield, see wall in struck.js, stops it before it is all the way round: so much sooner, in seconds, and that much further off, metres.
   There it stays for as long as the picture does, and then it is thrown back the way it came. By clip, for that is what it depends on, and by whose weapon it is */
const short = (sw, wall) => { const [sooner, off, turn = 0, lift = 0] = (wall && sw.stops) || []; return off == null ? sw : { ...sw, at: sw.at - sooner, close: sw.close + off, after: DROP, jars: true, turn, lift }; };
/* bends him forward or back, for someone who stands lower or higher */
const tip = (f, to, ms) => { const was = f.pitch; return tween(ms, (k) => { f.pitch = lerp(was, to, easeInOutQuad(k)); }); };

/* One blow, from the first step to back where he stood. hit, dmg, crit and dead
   say how it goes, again if he has already struck once in this exchange,
   and next is how long until the blow after this one, in seconds from the
   end of it, if that is a critical: its buildup begins while they stand.
   then says how that one goes, if it is by the same one and follows at once.
   onImpact runs at the frame of contact. */
export async function strike(stage, A, D, how) {
  if (A.flow) { const on = A.flow; A.flow = null; return on(how); }
  if (SWING[A.key].shot) return shoot(stage, A, D, how);
  if (SWING[A.key].cast) return cast(stage, A, D, how);
  const { crit, again } = how, ends = fate(D, how), { fx, cam } = stage, line = new Line(A, D), S = SWING[A.key], a = A.fighter, d = D.fighter, near = crit && cam.live, { step } = line;
  const lead = 0.13;   // lead: the ribbon only draws the blow, not the windup
  const pitch = (to, ms) => tip(a, to, ms);
  line.tipped(fx.frame);
  A.busy = D.busy = true;
  const pace = near ? 0 : A.led;      // he is still walking, at so many metres a second
  A.led = 0; A.gait = "idle";
  if (A.low) stoops(A);      // for the way home. It has to be found out while he still stands
  const foe = new Struck(stage, line, D), barred = bars(ends, foe), sw = short(S[near ? "crit" : again ? "again" : "first"], ends === "block" && foe.own.wall);
  const rises = A.firms() && !near;      // whoever can hardly stand gathers himself for it on his way up out of that, and is not in his guard first
  if (rises) { if (sw.lunge) A.rallies(sw.lunge.draw + sw.lunge.drive * 0.5); a.mood("fierce"); }
  if (near) await closeUp(stage, line, A);
  const spear = sw.lunge && new (sw.lunge.close ? Drive : Lunge)(line, A, sw.lunge, { pace, to: d.point("spine_03", V(0, 0, 0)).addScaledVector(line.x, (ends === "block" ? -0.22 : -0.14) - barred).setY(d.point("spine_03").y - (sw.lunge.low ?? 0)), ends, near: cam.toward.dot(line.z) > 0 });
  const hold = spear ? spear.all - spear.at : sw.hold, { spot, over, starts, ahead } = spear ? { spot: spear.spot, over: 0, ahead: 0 } : vantage(line, a, sw, line.len - sw.close - barred);
  line.up = line.rise(Math.max(0, spot + over + ahead));      // how high he is when he strikes, against where he came from
  const bow = spear ? 0 : Math.atan2(line.up - step, sw.close - ahead) * AIM + (sw.lift ?? 0);

  let stride = pace && sw.go && sw.clip !== "Dash_Cut" && new Stride(line, A, sw.clip, sw.go, pace);
  if (stride && !stride.fits) { stride.release(); stride = null; }
  const gathers = stride ? stride.time : sw.go / (sw.coil * (pace ? EAGER : 1)) + (rises ? LABOURS : 0), run = stride ? stride.run : pace * gathers * 2;      // how long he gathers himself for a swing, seconds, and how far that takes him if he is walking
  const due = (spear ? spear.at : sw.leap ? sw.leap.crouch + sw.leap.air : sw.go ? gathers + sw.at - sw.go : sw.at) * 1000;      // until it lands
  if (sw.turn) wait(due - 110).then(() => tween(110, (k) => { A.whirl = sw.turn * k * k; })).then(() => tween(hold * 1000 - 40, (k) => { A.whirl = sw.turn * (1 - easeInOutQuad(k)); }));
  if (near) { const jumps = sw.leap || spear; cam.shot(jumps ? "leap" : "low", line.x, true); if (jumps) cam.shot("low", line.x, false, due); } else cam.shot(again ? "low" : "close", line.x);
  ready(stage, line, foe, ends, due);
  swings(A, due, crit);
  if (S.loud && !near) a.mood("fierce");
  if (spear) await plunge(stage, line, A, spear);
  else if (sw.leap) await leap(stage, line, A, sw, { spot, bow, pitch });
  else if (!sw.go) {
    /* a leap of its own, which begins on the cut */
    const low = line.rise(Math.max(0, spot + starts));
    if (ahead) a.feet.roams = { sunk: 0, edges: [0, 0] };
    line.put(A, spot, low);
    a.play(sw.clip, { fade: 0.09 });
    pitch(bow, sw.at * 1000);
    tween(sw.at * 1000, (k) => line.put(A, spot, lerp(low, line.up, smoothstep(k, 0.35, 0.9))));
    await wait((sw.at - lead) * 1000);
    fx.trail(a, S.trail, 0.75);
    haunt(fx, a, 200, 4, S.ghost, 0.6);
    await wait(lead * 1000);
  } else {
    const from = rises ? sw.go * SKIPS : 0;
    a.play(sw.clip, { fade: pace ? 0.1 : rises ? gathers * COMES_UP : sw.fade ?? 0.14, from, speed: (sw.go - from) / gathers });
    if (stride) tween(stride.all * 1000, (k) => stride.step(k * stride.all));
    /* he gathers himself, quicker and quicker if he walks, and dashes. All in one piece, or he would stand still for a frame between the two */
    const till = gathers * 1000, ms = (sw.at - sw.go) * 1000;
    let off = false;
    await tween(till + ms, (k) => {
      const t = k * (till + ms) - till, u = clamp(t / till + 1, 0, 1), way = !pace ? 0 : stride ? stride.x(u) : run * lerp(u, u * u, 0.5), x = t < 0 ? way : lerp(run, spot, easeOutQuad(t / ms));
      if (t >= 0 && !off) {
        off = true;
        if (step) a.feet.roams = { sunk: 0, edges: [0, 0] };
        a.now.timeScale = 1;
        pitch(bow, ms);
        fx.puff(run, 0, -1, 12);
        fx.streak(run - 0.3, spot + 0.5, S.trail);
        fx.trail(a, S.trail, 0.6);
        haunt(fx, a, ms, 3, S.ghost, 1);
      }
      if (off || pace) line.put(A, x, line.rise(x));
    });
  }
  await lands(stage, line, A, foe, sw, how, { ends, spot, hold, over, barred, spear, ahead });
}

/* The frame of contact and all that comes after it, until he is back where he stood, or on his way into the next one. sw: which of his blows
   it is. how: as in strike(). spot: where he strikes from, hold: how long he stays there, over: how far he slides on, ahead: how far from there the leap in his clip has taken him */
async function lands(stage, line, A, foe, sw, { dmg, crit, dead, next, last, then, onImpact }, { ends, spot, hold, over, barred, spear, ahead = 0 }) {
  const { fx, cam } = stage, S = SWING[A.key], a = A.fighter, d = foe.D.fighter, at = V(0, 0, 0), flows = then && S.twin && !spear && !sw.leap;
  d.point("spine_03", at); at.addScaledVector(line.x, -0.22 - barred).addScaledVector(cam.toward, 0.1); at.y += ends === "hurt" ? 0.08 : 0.2;
  if (spear) spear.tip(spear.at, at).addScaledVector(cam.toward, 0.1);
  const spray = line.way(1, 0.25).addScaledVector(cam.toward, 0.2);
  onImpact();
  if (!spear) a.follow({ loose: sw.loose, jars: sw.jars && sw.at });
  if (sw.leap) crash(stage, line, A, sw, spot);
  if (!spear && !flows) tween(hold * 1000 - 20, (k) => { const x = spot + over * easeOutCubic(k); line.put(A, x, line.rise(x + ahead)); });      // his weight is still going forward
  if (flows) foe.held = true;
  take(stage, line, foe, { ends, dmg, crit, dead, at, spray, rot: sw.rot, way: spear ? line.way(...spear.aim(spear.at)) : a.way.clone().applyQuaternion(a.root.quaternion), force: S.force ?? (S.back.light ? 1 : 1.2), thrown: S.thrown });
  if (flows) return flow(stage, line, A, foe, { crit, then, next, spot, ahead, leaves: sw.leaves });
  await wait(80);
  fx.endTrail();
  await wait(hold * 1000 - 80);
  await leaves(stage, line, A, foe, sw, { dead, next, last, spear });
}
/* and he goes home */
async function leaves(stage, line, A, foe, sw, { dead, next, last, spear }) {
  const { cam } = stage, S = SWING[A.key];
  if (dead) await wait(220); else foe.recover();
  if (!spear) tip(A.fighter, 0, 260);
  await (S.back.light ? dashBack : springBack)(stage, homeward(stage, line, A, foe.D), A, sw, spear, A.low && last);
  A.shift.set(0, 0, 0);
  A.sags();      // but for whoever has another one coming
  await foe.over;
  if (next != null && cam.live) playCritCharge(0.15 + next + RISE);
  if (!dead) await wait(150);
  A.busy = false; foe.D.busy = false;
}

/* Two blows from the same one with nothing in between are one attack: he does not go home after the first, but straight on into the second,
   which finds the other still reeling from it, or still on the way out of it. So the second begins before scene.js asks for
   it. By the time it does, the number of the first is up, and it only has to say what to do when the second lands. If that is a critical one,
   the picture jumps to his face from where the first has left him, and he is home again before it is back on the two of them. Unless he has one of his own for it, see rising() */
const CLEARS = 0.55;                // how much further off from someone who will slip the second one it is struck. He has no room to leap as far as he does from a first one, metres
const READS = 190, HEARD = 60;      // how long the first is to be seen before a close-up cuts in, and before scene.js goes on, ms
async function flow(stage, line, A, foe, { crit, then, next, spot, ahead, leaves }) {
  const { fx, cam } = stage, { D } = foe, a = A.fighter, slide = (ms) => tween(ms, (k) => { const x = spot + SLIP * easeOutCubic(k); line.put(A, x, line.rise(x + ahead)); });
  const own = then.crit && SWING[A.key].rising;
  if (then.crit && cam.live && !own) {
    slide(80 + READS);
    await wait(80);
    fx.endTrail();
    await wait(READS);
    playCritCharge(next + RISE);
    A.flow = (how) => { foe.forget(); homeward(stage, line, A, D); A.shift.set(0, 0, 0); a.pitch = 0; a.flex = a.feet.roams = null; A.place(); D.place(); return strike(stage, A, D, how); };
    return;
  }
  let tell;
  const told = new Promise((ok) => { tell = ok; }), over = (own ? rising : twin)(stage, line, A, foe, { crit, how: { ...then, next: null }, told, slide, leaves });
  A.flow = ({ onImpact }) => { tell(onImpact); return over; };
  await wait(HEARD);
}
/* The critical second one, for whoever has one that grows out of the first, see swallow.js. Nothing is cut away from: as he goes down the camera comes in to his
   face, goes back out as he comes up, and is there when it lands */
const SHOWN = 70, NEARS = 0.85, LEAVES = 90;      // how long the first is seen before he is on his way into it, ms, how much of his way down the camera takes to get to him, and how long before he is off it leaves him again, ms
const WHOLE = 0.25;      // how much there is to be seen on either side of his face in a narrow window, metres
async function rising(stage, line, A, foe, { how, told, slide, leaves: lead = "right" }) {
  const { fx, cam } = stage, { D } = foe, S = SWING[A.key], sw = S.rising, a = A.fighter, d = D.fighter, ends = fate(D, how), barred = bars(ends, foe), near = cam.live, right = cam.right(line.x), h = V(0, 0, 0);
  slide(SHOWN);
  await wait(SHOWN);
  fx.endTrail();
  const kind = near ? sw : { ...sw, wind: 0.2, glare: 0.04 }, foes = line.local(d.point("spine_03", h)).x;
  a.play("Stance", { fade: 0.2, loop: true, speed: 0.8 });
  const it = new Swallow(line, A, kind, { lead, meets: foes - sw.reach - barred, seen: near ? -0.3 * right : 0 }), { down, go, at, all } = it, ms = (t) => t * 1000, tops = line.world(0, it.y(it.top) + (line.step ? 0.3 : 0.15)).y;
  tween(ms(all) + 100, (k) => {
    const t = (k * (ms(all) + 100)) / 1000;
    it.step(t); if (k === 1) A.whirl = 0;
    A.peak = t < it.top ? tops : undefined;      // so that there is room over his head in the picture before he gets there
  });
  line.up = it.up;
  ready(stage, line, foe, ends, ms(at));
  swings(A, ms(at), true);
  if (near) {
    /* where his face will be by then */
    const { face: [x, y, z], near: { front, over } } = sw, turn = lead === "right" ? 1 : -1, shots = right * turn < 0 ? over : front, from = V(0, 0, 0);
    const look = ([[px, py, pz], fov, roll, [ax, ay, slim = ax]], on = 0) => {
      const face = from.clone().add(line.way(-0.05 * on, -0.05 * on, 0.05 * on * turn));      // he goes on down a little while we look at him
      return { pos: face.clone().addScaledVector(line.x, px).addScaledVector(cam.toward, pz).add(V(0, py, 0)), at: face.addScaledVector(line.x, lerp(ax, slim, cam.narrow)).add(V(0, ay - 0.1 * cam.narrow, 0)), fov: fov * lerp(1, 1.45, cam.narrow), roll: roll * right, wide: WHOLE };
    };
    from.copy(line.world(it.x(down) + x, it.y(down) + y, it.z(down) + z * turn));
    playCritCharge(down);
    a.mood("lowered");
    cam.move(look(shots[0]), ms(down) * NEARS);
    await wait(ms(down));
    a.glare();
    playCritLightning();
    a.point("Head", from);
    fx.lightning(from.clone().setY(from.y + 0.07), S.bolt, kind.glare + 0.05, right, 1.6);      // behind his sword as well
    const [heel, tip] = a.reach.map((p) => a.blade.localToWorld(V(...p)));
    fx.glint(heel, tip, shots === over ? 0.75 : 0.2, S.trail, 1);
    cam.shake(0.5);
    cam.move(look(shots[1], 0.3), 110, easeOutCubic).then(() => cam.move(look(shots[2], 1), ms(kind.glare) - 110 - LEAVES)).then(() => cam.shot("rise", line.x, false, ms(kind.rise) + LEAVES, 0, easeOutQuad));
  } else await wait(ms(down));
  await wait(ms(go - down));
  if (near) fx.calm();
  for (const z of [-0.25, 0.25]) { fx.puff(it.x(go), z, -1, 14); fx.puff(it.x(go), z, 1, 8); }
  fx.trail(a, S.trail, 0.9);
  haunt(fx, a, ms(at - go + 0.3), 6, S.ghost, 0.9);
  cam.shake(0.6);
  await wait(ms(at - go));
  const onImpact = await told, p = d.point("spine_03", V(0, 0, 0));
  p.addScaledVector(line.x, -0.2 - barred).addScaledVector(cam.toward, 0.1); p.y += ends === "hurt" ? 0.05 : 0.2;
  foe.held = false;
  onImpact();
  take(stage, line, foe, { ends, dmg: how.dmg, crit: true, dead: how.dead, at: p, spray: line.way(0.7, 0.9).addScaledVector(cam.toward, 0.2), rot: sw.rot, way: line.way(0.45, 0.75, lead === "right" ? -0.5 : 0.5).normalize(), force: 1 });
  await wait(ms(all - at) * 0.72);
  fx.endTrail();
  await wait(ms(all - at) * 0.28);
  for (const z of [-0.25, 0.2]) fx.puff(it.x(all), z, -1, 12);
  cam.shake(0.8);
  a.follow();
  await wait(130);
  await leaves(stage, line, A, foe, sw, { dead: how.dead, next: how.next, last: how.last });
}
async function twin(stage, line, A, foe, { crit, how, told, slide }) {
  const { fx, cam } = stage, { D } = foe, S = SWING[A.key], a = A.fighter, ends = fate(D, how), sw = short(S.twin, ends === "block" && foe.own.wall), barred = bars(ends, foe), rest = crit ? 170 : 45;
  slide(rest);
  await wait(rest);
  fx.endTrail();
  const spot = line.len + foe.went - sw.close - barred - (ends === "slip" ? CLEARS : 0), from = line.local(a.root.position).x, step = line.rise(line.len + foe.went);
  line.up = line.rise(Math.max(0, spot + SLIP));
  const bow = Math.atan2(line.up - step, sw.close) * AIM;
  let due;
  if (sw.whirl || crit) {
    const it = new Whirl(line, A, { ...WHIRL, lands: sw.at, stance: sw.stance }, { spot }), { all, on: past } = it.kind;
    due = all * 1000;
    a.play(sw.clip, { fade: 0.16, speed: 0 });
    fx.puff(from, -0.2, -1, 12); fx.puff(from + 0.2, 0.2, -1, 10);
    tween((all + past) * 1000, (k) => { const t = k * (all + past); it.step(t); if (k === 1) A.whirl = 0; });
    wait(due * 0.3).then(() => { fx.trail(a, S.trail, 0.75); haunt(fx, a, due * 0.65, 5, S.ghost, 0.8); });
    wait(due - 20).then(() => { fx.puff(spot + 0.9, 0.2, 1, 12); fx.puff(spot, -0.2, -1, 9); });
    tip(a, bow, due);
  } else {
    const coil = (sw.go / sw.coil) * 1000, ms = (sw.at - sw.go) * 1000;
    due = coil + ms;
    a.play(sw.clip, { fade: 0.08, speed: sw.coil });
    wait(coil).then(() => {
      a.now.timeScale = 1;
      fx.puff(from, 0, -1, 12);
      fx.trail(a, S.trail, 0.7);
      haunt(fx, a, ms, 3, S.ghost, 1);
      tip(a, bow, ms);
    });
    tween(due, (k) => { const x = lerp(from, spot, smoothstep(k, 0.35, 1)); line.put(A, x, line.rise(x)); });
  }
  cam.shot("low", line.x, false, due, foe.went * 0.5);
  ready(stage, line, foe, ends, due);
  swings(A, due, how.crit);
  await wait(due);
  a.now.timeScale = 1;
  const onImpact = await told;
  foe.held = false;
  await lands(stage, line, A, foe, sw, { ...how, onImpact }, { ends, spot, hold: sw.hold, over: sw.jars ? -SLIP : SLIP, barred });
}

/* the thrust itself, see lunge.js: the light along the shaft and the dust under his feet. It ends on the frame of contact, and he goes on by himself */
async function plunge({ fx, cam }, line, A, it) {
  const { draw, drive, out, high } = it.kind, S = SWING[A.key], from = V(0, 0, 0), to = V(0, 0, 0), off = draw + drive * 0.4, foot = (i, t) => it.prints[i].x + it.go[i](t, {}).x;
  tween(it.all * 1000, (k) => {
    const t = k * it.all;
    it.step(t);
    if (t > off && t < it.at + 0.05) fx.wake(it.tip(Math.max(off, t - 0.09), from), it.tip(t, to), S.trail, high ? 1.7 : 1.2); else if (t >= it.at + 0.05) fx.endWake();
  });
  wait(draw * 1000).then(() => { fx.puff(foot(it.hind, draw), it.prints[it.hind].z, -1, high ? 20 : 14); fx.streak(-0.3 + (it.kind.start ?? 0), it.spot + 0.5, S.trail); haunt(fx, A.fighter, drive * 1000, high ? 4 : 3, S.ghost, 0.9); });
  const heavy = !!it.kind.close, comes = (t) => { const x = foot(1 - it.hind, t), { z } = it.prints[1 - it.hind]; fx.puff(x, z, 1, high ? 18 : 9); if (heavy) { fx.puff(x, z + 0.12, -1, 12); fx.puff(x, z - 0.12, 1, 10); } if (high || heavy) cam.shake(high ? 1 : 0.7); };
  wait((it.at + 0.01) * 1000).then(() => comes(it.at));
  wait((it.at + out) * 1000).then(() => fx.puff(foot(it.hind, it.at + out), it.prints[it.hind].z, -1, heavy ? 10 : 6));
  await wait(it.at * 1000);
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
const FLUNG = 3.5;      // how much level ground there has to be behind whoever is thrown off his feet at the top of a slope or at the foot of one, metres
const SLIPS = 250, GUARDS = 170, GETS_UP = 260;      // how long before the blow lands someone who slips it is on the way out of it, and someone who stops it has his shield on the way up, the last if he can hardly stand, ms
/* what he does about it before it is there. due: how long that is, ms. shot: whether it is something that flies */
function ready({ fx, cam }, line, foe, ends, due, shot = false) {
  if (!foe.feet) foe.wary(due);      // not while he still has to do with the one before
  if (ends === "slip") {
    const lead = Math.min(SLIPS, due);
    wait(due - lead).then(() => { const ghosts = (ms, n) => haunt(fx, foe.f, ms, n, SWING[foe.D.key].ghost, 0.9); foe.slip({ lead, aside: -cam.right(line.x), shot, ghosts }); ghosts(lead + 130, 5); });      // away from the lens, so that he is seen past whoever comes by
  }
  if (ends === "block") { const lead = Math.min(foe.hunched ? GETS_UP : GUARDS, due); wait(due - lead).then(() => foe.guard(lead)); }
}
function take({ fx, cam }, line, foe, { ends, dmg, crit, dead, at, spray, rot, way, force, slash = true, thrown = 0 }) {
  const { D } = foe, d = D.fighter;
  if (ends === "hurt") {
    fx.burst(at, spray, { n: crit ? 70 : 34, crit, rot: rot * cam.right(line.x), slash });
    const much = thrown ? 1.5 : 1;
    if (thrown) fx.burst(at.clone().addScaledVector(line.x, 0.3), line.way(1.7, 0.3), { n: crit ? 44 : 28, slash: false });      // and it goes out through his back
    cam.shake((crit ? 1.5 : 0.95) * much); cam.punch(crit ? 1.2 : 0.8);
    if (D.team === "player") cam.hit(0.45);
    cam.strike(crit ? 1 : dead ? 0.8 : 0.4, crit);
    d.flash(0.028, 0.017, 0.010);
    const stop = () => hitStop((crit ? 150 : 85) * much);
    if (foe.stops) wait(foe.stops).then(stop); else stop();      // by then it has got to him, and what the picture stops on is that
    tween(190, (k) => d.flash(0.028 * (1 - k), 0.017 * (1 - k), 0.010 * (1 - k)));
    if (dead) {
      D.fallen = true;
      const flung = crit && cam.live && foe.free > 1.3 && (!line.step || line.level(line.len, FLUNG)), rest = line.step ? -0.1 : -0.5;      // so that he lies on his own tile in the end, and not down the steps
      cam.shot(flung ? "flung" : "fall", line.x, false, flung ? 700 : 1300, foe.driven * 0.5);
      if (flung) foe.fly({ way, rest }); else foe.fall({ way, rest });
    } else {
      const far = thrown * (crit ? 1.4 : 1);
      foe.hurt({ way: thrown ? line.way(1, 0.35).normalize() : way, crit, force: dmg === 0 ? force * 0.6 : force, thrown: far });
      if (far) cam.shot("low", line.x, false, 420, far * 0.45);
    }
  } else if (ends === "block") {
    // turned aside on the flat of the blade, or taken on the shield
    fx.burst(at, spray, { n: crit ? 44 : 26, rot: 1.1, slash });
    cam.shake(crit ? 1.1 : 0.6); cam.punch(crit ? 0.8 : 0.5);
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

/* Whoever stands still for it and can hardly stand at all sinks out of it as the arms come down, if it was the last one. how: as in strike(), end: when the arms would be at rest again, seconds */
function spent(stage, line, A, { last }, end) {
  if (A.low) stoops(A);      // even if another one is to come. By that one he will be in the middle of it
  return A.low && last ? new Slump(stage, line, A, { from: (end - 0.54) * 1000, down: 290, up: 520, slow: true }) : null;
}

/* how an archer stands for it: the hind foot goes back, the weight goes down onto it as the string is drawn, and comes forward again with a
   jerk when it is let go. sw: one of shots(). wide: how far back, sink: how far down, metres. kick: how much of that jerk goes into the back.
   set: whether the feet are there already. stays: whether they are to be there for another one */
function braced({ draw, loose, second, down }, { wide, sink, kick }, set, stays) {
  const d = Math.max(draw, 0.3), goes = second ? [loose, second] : [loose], last = goes.at(-1);
  const rest = [...goes.flatMap((t) => [[t - 0.03, -0.075, -sink], [t + 0.06, -0.01, -sink * 0.72]]), [last + 0.32, -0.045, -sink * 0.95], [second ? last + 0.4 : down - 0.75, -0.045, -sink * 0.9], ...(stays ? [] : [[down - 0.05, 0, 0]])], home = (move) => (stays ? [] : [move]);
  return {
    end: down,
    hips: [...(set ? [[0, -0.045, -sink * 0.9]] : [[0, 0, 0], [d - 0.12, -0.05, -sink * 0.4]]), [d + 0.08, -0.03, -sink * 0.7], ...rest],
    back: [[0, 0], [d, 0.03], ...goes.flatMap((t) => [[t - 0.03, -0.04], [t + 0.05, -0.04 - kick]]), [last + 0.3, 0.02], [down - 0.1, 0]],
    nod: [...goes.flatMap((t) => [[t, 0], [t + 0.07, kick * 0.8]]), [last + 0.3, -0.02], [down - 0.1, 0]],
    feet: [[set ? [-1, 0, -wide, 0, 0, 0] : [0.05, d - 0.08, -wide, 0, 0.08, 0.35], ...home([down - 0.62, down - 0.24, 0, 0, 0.06, 0.3])], [set ? [-1, 0, 0.05, 0, 0, 0] : [d - 0.14, d + 0.1, 0.05, 0, 0.03, 0], ...home([down - 0.36, down - 0.08, 0, 0, 0.03, 0.2])]],
  };
}
/* One shot, from the hand to the quiver until her arms are down again. She
   stays where she stands, and so does the one she shoots at. The camera
   watches her draw, goes over with the arrow, and is there when it strikes.
   more: whether the next blow is one of hers as well. What each of the other
   arguments means, see strike(). exchange.js has the arrows
   taken away again, on the camera's way back up.
   If that next one follows at once, both are one move, as in flow(): she lets
   go of the first and has the second on the string while that is still in the
   air. A critical one cuts in to her face instead */
async function shoot(stage, A, D, how) {
  const { crit, dead, again, more, next, then } = how, { fx, cam } = stage, line = new Line(A, D), S = SWING[A.key], a = A.fighter, { archery } = a;
  const near = crit && cam.live, going = a.pose.on > 0.9, cuts = then?.crit && cam.live, both = then && S.twin && !cuts, stays = more && !both;
  const sw = S.shot[both ? (near ? "critTwin" : "twin") : near ? "crit" : going ? "on" : again ? "again" : "first"];
  const up = Math.atan2(line.step, line.len) + ARC * 4;
  line.tipped(fx.frame);
  A.busy = D.busy = true;
  A.rallies();
  const foe = new Struck(stage, line, D);
  const end = stays ? sw.loose + 0.55 : sw.down;      // with another to come the bow stays up
  const sinks = !stays && spent(stage, line, A, both ? then : how, end), all = sinks ? Math.max(end, sinks.end / 1000) : end;
  let over = false;
  if (A.gait === "walk") { A.gait = "idle"; a.idle(0.5); }      // straight out of her last step
  const stand = (a.planted ?? new Planted(line, A).sets(near)).begin(braced(sw, S.stand, a.planted || near, stays));
  a.planted = stays ? stand : null;
  if (sinks) { stand.slump = sinks; stand.end = all; }
  const arms = tween(all * 1000, (k) => {
    if (over) return;
    const t = k * all;
    stand.step(t, stays);
    a.pose = { on: (near || going ? 1 : smoothstep(t, 0, 0.1)) * (stays ? 1 : 1 - (sinks ? sinks.much(t * 1000) : smoothstep(k, 0.86, 1))), ...raise(sw.at(t), up) };
    a.pitch = -up * 0.6 * a.pose.arrow * a.pose.on;
  });
  if (sw.draw) wait(sw.draw * 1000).then(playBowDraw); else playBowDraw();
  if (near) { await closeUp(stage, line, A); cam.shot("behind", line.x, true); await wait((sw.loose - RISE) * 1000 - GLARE); }
  else { cam.shot("aim", line.x, false, 520); await wait(sw.loose * 1000); }

  // and is lowered again, once the last one is there. loose: when that went, fly: how long it took
  const lower = async (loose, fly, { crit, dead }) => {
    const stay = (crit ? 420 : 330) + (dead ? 260 : 0);
    await wait(crit ? 420 : 330);
    if (dead) await wait(260); else foe.recover();
    if (near && !sinks) a.idle(0.4);
    if (stays) { cam.shot("aim", line.x, false, 520); await wait(360); }
    else {
      const left = (end - loose - fly) * 1000 - stay;
      cam.home(Math.max(500, left));
      await wait(Math.max(dead ? 0 : 430, left));
      await arms;
      a.pose = { on: 0 }; a.pitch = 0;
    }
    if (next != null && cam.live) playCritCharge(0.15 + next + RISE);
    if (!dead) await foe.over;
    if (!dead && !stays) await wait(150);
    if (!cam.live) archery.gather();
    A.busy = false; D.busy = false;
  };
  if (cuts) {
    foe.held = true;
    await arrow(stage, line, A, foe, how, { near });
    await wait(READS);
    playCritCharge(next + RISE);
    A.flow = (how) => { over = true; foe.forget(); D.place(); archery.takes(); return strike(stage, A, D, how); };
    return;
  }
  if (both) {
    let tell;
    const told = new Promise((ok) => { tell = ok; }), last = (async () => {
      await wait((sw.second - sw.loose) * 1000);
      await lower(sw.second, await arrow(stage, line, A, foe, { ...then, onImpact: told.then((lands) => () => { foe.held = false; lands(); }) }, { stays: near }), then);
    })();
    foe.held = true;
    if (!near) cam.shot("behind", line.x, false, 300);
    wait(150).then(playBowDraw);
    A.flow = ({ onImpact }) => { tell(onImpact); return last; };
    await arrow(stage, line, A, foe, how, { near, another: true, stays: !near });
    await wait(HEARD);
    return;
  }
  await lower(sw.loose, await arrow(stage, line, A, foe, how, { near }), { crit, dead });
}
/* One arrow, from the string until it is there. Gives back how long that took, in seconds. another: she has a second one in her hand already.
   stays: the camera does not go with it. onImpact may still have to be asked for, see flow() */
async function arrow(stage, line, A, foe, { hit, dmg, crit, dead, onImpact }, { near = false, another = false, stays = false }) {
  const { fx, cam } = stage, { D } = foe, S = SWING[A.key], a = A.fighter, d = D.fighter, { archery } = a, ends = fate(D, { hit, dmg }), from = V(0, 0, 0), to = V(0, 0, 0), p = V(0, 0, 0), way = V(0, 0, 0);
  playBowLoose(crit);
  const one = archery.loose(another), long = 0.7 * one.scale.y;
  from.copy(one.position);
  d.point("spine_03", to); to.addScaledVector(line.x, -EDGE - (foe.own.wall && ends === "block" ? bars(ends, foe) : 0)); to.y += 0.06;
  const slips = ends === "slip", past = slips ? 5 : 0;      // one that nothing stops flies on
  way.subVectors(to, from); const whole = way.length(), fly = clamp(whole / QUICK, SOONEST, LATEST), at = to.clone();
  const place = (k, out) => { out.lerpVectors(from, to, k).addScaledVector(way.clone().normalize(), -long * Math.min(1, k)); out.y += ARC * whole * 4 * k * (1 - k); return out; };
  const nose = V(0, 0, 0);
  fx.streak(0.5, Math.min(4, line.len * 0.5), S.trail);
  cam.shake(crit ? 0.7 : 0.35);
  if (near) a.mood("fierce");
  if (!stays) cam.follow(line.x, fly * 1000);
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
  (await onImpact)();
  const spray = line.way(1, 0.25).addScaledVector(cam.toward, 0.2);
  if (ends === "hurt") spray.addScaledVector(line.x, -1.6);
  take(stage, line, foe, { ends, dmg, crit, dead, at, spray, rot: 0.15, way: line.way(1, 0, 0.45).normalize(), force: 0.85 });      // off the middle of his chest, so that it turns him
  if (slips) flight.then(() => { one.visible = false; fx.endWake(); });
  else if (ends === "hurt") d.bones.spine_03.attach(one);      // it stays in him
  else glance(line, one, at, cam.toward);
  fx.endWake();
  return fly;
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
const hurled = ({ take, loose, second }, end) => (second ? {
  end,
  hips: [[0, 0, 0], [take - 0.05, -0.03, -0.015], [loose - 0.16, -0.13, -0.075], [loose + 0.03, 0.15, -0.05], [loose + 0.18, 0.2, -0.11], [second - 0.17, 0.13, -0.09], [second + 0.03, 0.31, -0.06], [second + 0.2, 0.36, -0.125], [second + 0.5, 0.32, -0.1], [end - 0.05, 0, 0]],
  back: [[0, 0], [loose - 0.16, -0.1], [loose + 0.08, 0.13], [second - 0.17, 0.02], [second + 0.07, 0.15], [second + 0.35, 0.1], [end - 0.1, 0]],
  feet: [[[loose - 0.1, second - 0.12, 0, 0, 0, 0.45], [second - 0.1, second + 0.16, 0.14, 0, 0.02, 0.4], [end - 0.42, end - 0.14, 0, 0, 0.05, 0.3]], [[loose - 0.17, loose + 0.05, 0.31, 0, 0.12, -0.25], [second - 0.16, second + 0.04, 0.47, 0, 0.07, -0.2], [end - 0.62, end - 0.32, 0, 0, 0.07, 0.25]]],
} : {
  end,
  hips: [[0, 0, 0], [take - 0.05, -0.03, -0.015], [loose - 0.16, -0.13, -0.075], [loose + 0.03, 0.15, -0.05], [loose + 0.2, 0.23, -0.115], [Math.min(loose + 0.5, end - 0.45), 0.2, -0.095], [end - 0.05, 0, 0]],
  back: [[0, 0], [loose - 0.16, -0.1], [loose + 0.08, 0.13], [loose + 0.35, 0.09], [end - 0.1, 0]],
  feet: [[[loose - 0.1, end - 0.25, 0, 0, 0, 0.55]], [[loose - 0.17, loose + 0.05, 0.31, 0, 0.12, -0.25], [end - 0.5, end - 0.16, 0, 0, 0.07, 0.25]]],
});
/* One spell of fire. She reaches up to the coal in the crook of her branch,
   takes the flame out of it, winds up and throws it, and it bursts where it
   lands, or goes by and burns out. From two tiles off or from one, it is the
   same, and she stays where she stands. For what each of the arguments
   means, see strike() and shoot(). If the next one is hers as well, she has
   it alight in her hand while the first is still on its way */
async function cast(stage, A, D, how) {
  const { crit, dead, again, more, next, then } = how, { fx, cam } = stage, { spells } = fx, line = new Line(A, D), S = SWING[A.key], a = A.fighter, d = D.fighter;
  const near = crit && cam.live, cuts = then?.crit && cam.live, both = then && S.twin && !cuts, stays = more && !both, sw = S.cast[both ? (near ? "critTwin" : "twin") : near ? "crit" : again ? "again" : "first"];
  const p = V(0, 0, 0), was = V(0, 0, 0), tail = V(0, 0, 0), coal = V(0, 0, 0), goes = both ? [sw.loose, sw.second] : [sw.loose], last = goes.at(-1);
  const up = Math.atan2(line.step, line.len);
  line.tipped(fx.frame);
  A.busy = D.busy = true;
  const foe = new Struck(stage, line, D);
  let thrown = 0, spark = 0, over = false;      // thrown: how many have left her hand
  A.gait = "idle"; if (A.firms()) a.mood("fierce");
  if (!near) a.play("Spell_Simple_Enter", { fade: 0.25, speed: 0.53 / sw.take });
  const end = stays ? sw.loose + 0.8 : sw.down, sinks = !stays && spent(stage, line, A, both ? then : how, end), all = sinks ? Math.max(end, sinks.end / 1000) : end, stand = new Planted(line, A).sets(near).begin(hurled(sw, end));
  if (sinks) { stand.slump = sinks; stand.end = all; }
  const arms = tween(all * 1000, (k) => {
    if (over) return;
    const t = k * all, pose = sw.at(t), n = thrown, { crit: hot } = (n && then) || how, big = hot ? 1.5 : 1;
    stand.step(t);
    if (pose.touch > 0.001) { const { upper, fore } = touch(a, a.blade.localToWorld(coal.copy(a.fire))); pose.r.upper = pose.r.upper.map((x, i) => lerp(x, upper[i], pose.touch)); pose.r.fore = pose.r.fore.map((x, i) => lerp(x, fore[i], pose.touch)); }
    a.pose = { on: (near ? 1 : smoothstep(t, 0, 0.16)) * (1 - (sinks ? sinks.much(t * 1000) : smoothstep(t, end - 0.4, end))), ...pose };
    a.pitch = pose.lean - up * 0.5 * smoothstep(t, sw.take, sw.loose) * a.pose.on;
    a.posing?.pose();
    /* the flame: it wakes on the coal, goes over into her hand and grows there until she lets go of it. A second one wakes in the hand itself */
    a.blade.localToWorld(coal.copy(a.fire));
    const lit = n ? smoothstep(t, sw.loose + 0.13, sw.loose + 0.36) : smoothstep(t, sw.take - 0.26, sw.take), held = n ? 1 : smoothstep(t, sw.take, sw.take + 0.12), gone = n === goes.length;
    spells.halo(coal, 0.42 * big, 0xff7a2a, smoothstep(t, sw.take - 0.26, sw.take) * (gone ? Math.max(0, 1 - (t - last) * 4) : 1) * (near && t < sw.loose - 0.35 ? 0.3 : 0.8));
    if (gone || (n && !lit)) return;
    palm(a, p); p.y += 0.05 * held;
    p.lerpVectors(coal, p, held);
    if (near && !n) p.y += 0.27 * Math.sin(Math.PI * held);      // over her head, and not across her face
    // its tongues go up, and are left behind by a hand that moves
    tail.set(0, 0.26 * big, 0); if (t > 0.05) tail.addScaledVector(on.subVectors(was, p).clampLength(0, 0.12), 3.2);
    was.copy(p);
    spells.flame(p, lit * lerp(0.05, near && !n ? 0.12 : 0.115, n ? smoothstep(t, sw.loose + 0.2, sw.second - 0.1) : smoothstep(t, near ? sw.loose - 0.4 : sw.take, sw.loose - 0.1)), tail, near && !n ? 0.42 : 1, n);
    const warm = lit * (0.8 + 0.2 * Math.sin(t * 40)) * big; a.flash(0.016 * warm, 0.006 * warm, 0.001 * warm);
    if (t > spark && lit > 0.5) { spark = t + 0.03; spells.scatter(p, { n: 1, spread: 0.05, wild: 0.35, lift: 2.4, life: 0.6 }); }
  });
  wait((near ? sw.loose - 0.4 : sw.take - 0.26) * 1000).then(playFlameWake);      // before a critical she has it in her hand already, and there it flares up as she winds up for the throw
  if (near) { await closeUp(stage, line, A); a.play("Spell_Simple_Idle_Loop", { fade: 0.12, loop: true }); if (cam.far) cam.shot("behind", line.x, true); else cam.shot("low", line.x, true); await wait((sw.loose - RISE) * 1000 - GLARE - 70); }
  else { cam.shot(cam.far ? "aim" : again ? "low" : "close", line.x, false, 520); await wait(sw.loose * 1000 - 70); }
  a.play("Spell_Simple_Shoot", { fade: 0.07, speed: 0.9 });
  haunt(fx, a, 160, 2, S.ghost, 0.6);
  await wait(70);

  // and stands as before, once the last one is there. loose: when that went, fly: how long it took
  const lower = async (loose, fly, { crit, dead }) => {
    const stay = crit ? 460 : 360;
    await wait(stay);
    if (dead) await wait(260); else foe.recover();
    if (stays) { cam.shot(cam.far ? "aim" : "close", line.x, false, 480); await arms; if (cam.far) await wait(340); }      // it has all the way back to her to go
    else {
      if (!sinks) a.idle(0.45);
      const left = (end - loose - fly) * 1000 - stay - (dead ? 260 : 0);
      cam.home(Math.max(500, left));
      await wait(Math.max(dead ? 0 : 430, left));
      await arms;
      a.pose = { on: 0 }; a.pitch = 0;
    }
    if (!dead) await foe.over;
    spells.halo(coal, 0, 0, 0); d.flash(0, 0, 0);
    if (next != null && cam.live) playCritCharge(0.15 + next + RISE);
    if (!dead && !stays) await wait(150);
    A.busy = false; D.busy = false;
  };
  const leaves = () => { thrown++; a.flash(0, 0, 0); if (near) a.mood("fierce"); };
  if (cuts) {
    foe.held = true;
    leaves();
    await flame(stage, line, A, foe, how, {});
    await wait(READS);
    playCritCharge(next + RISE);
    A.flow = (how) => { over = true; stand.release(); a.pose = { on: 0 }; a.pitch = 0; foe.forget(); D.place(); return strike(stage, A, D, how); };
    return;
  }
  if (both) {
    let tell;
    const told = new Promise((ok) => { tell = ok; }), rest = (async () => {
      await wait((sw.second - sw.loose) * 1000 - 120);
      haunt(fx, a, 160, 2, S.ghost, 0.6);
      await wait(120);
      leaves();
      if (!cam.far) cam.shot("low", line.x, false, 420, foe.went * 0.5);
      await lower(sw.second, await flame(stage, line, A, foe, { ...then, onImpact: told.then((lands) => () => { foe.held = false; lands(); }) }, { n: 1, stays: near }), then);
    })();
    foe.held = true;
    leaves();
    if (!near && cam.far) cam.shot("behind", line.x, false, 320);
    wait(130).then(playFlameWake);
    A.flow = ({ onImpact }) => { tell(onImpact); return rest; };
    await flame(stage, line, A, foe, how, { stays: !near });
    await wait(HEARD);
    return;
  }
  leaves();
  await lower(sw.loose, await flame(stage, line, A, foe, how, {}), { crit, dead });
}
/* One flame, from her hand until it has struck. As arrow(). n: which of the two that there are */
async function flame(stage, line, A, foe, { hit, dmg, crit, dead, onImpact }, { n = 0, stays = false }) {
  const { fx, cam } = stage, { spells } = fx, { D } = foe, S = SWING[A.key], a = A.fighter, d = D.fighter, ends = fate(D, { hit, dmg }), big = crit ? 1.5 : 1, from = V(0, 0, 0), to = V(0, 0, 0), p = V(0, 0, 0), was = V(0, 0, 0), tail = V(0, 0, 0);
  palm(a, from);
  d.point("spine_03", to); to.addScaledVector(line.x, -EDGE); to.y += 0.04;
  const slips = ends === "slip", past = slips ? 4.5 : 0, whole = from.distanceTo(to), fly = clamp(whole / FLY, LEAST, MOST), total = 1 + past / whole, size = 0.15 * big, at = to.clone();
  const place = (k, out) => { out.lerpVectors(from, to, k); out.y += 0.05 * whole * k * (1 - k) + 0.05 * Math.sin(k * 9) * (1 - k); out.addScaledVector(line.z, 0.06 * Math.sin(k * 7) * (1 - k)); return out; };
  spells.scatter(from, { n: 10, v: line.way(2.2, 0.6), wild: 0.9 });
  playFlameThrown(crit);
  cam.shake(crit ? 0.8 : 0.4);
  if (cam.far && !stays) cam.follow(line.x, fly * 1000);
  let shed = 0;
  const flight = tween(fly * total * 1000, (e) => {
    const k = e * total, left = k <= 1 ? 1 : 1 - (k - 1) / (total - 1);      // what has gone by burns out
    if (k >= 1 && !slips) return;
    place(k, p); place(Math.max(0, k - 0.03), was);
    tail.subVectors(was, p).normalize().multiplyScalar(size * lerp(1.5, 5.5, smoothstep(k, 0, 0.3)));
    spells.flame(p, size * lerp(0.8, 1, smoothstep(k, 0, 0.3)) * Math.sqrt(left), tail, 1, n);
    if (left > 0.3) fx.wake(on.copy(p).addScaledVector(tail, Math.min(3, k * whole / tail.length())).clone(), p, S.trail, 0.9 * big * left);
    if (k * whole > shed) { shed = k * whole + 0.22; spells.scatter(p, { n: 2, spread: size * 0.6, wild: 0.5, lift: 1.6, life: 0.55, size: 0.014 * big }); }
  });
  ready(stage, line, foe, ends, fly * 1000, true);
  if (slips) flight.then(() => { spells.douse(n); fx.endWake(); });
  await wait(fly * 1000);

  // and is there
  (await onImpact)();
  const spray = line.way(0.7, 0.5).addScaledVector(cam.toward, 0.3);
  if (ends === "hurt") {
    spells.douse(n); fx.endWake();
    spells.blast(at, crit ? 1.7 : 1.1, crit ? 0.74 : 0.56);
    spells.scatter(at, { n: crit ? 46 : 26, spread: 0.16, v: line.way(1.1, 1.2), wild: crit ? 2.6 : 1.9, lift: 1.5, drag: 2.6, life: 0.95, size: 0.02 });
  } else if (!slips) {
    // caught on whatever he holds: it breaks on that, and what is left of it goes up and out
    spells.douse(n); fx.endWake();
    spells.blast(at, 0.62, 0.36);
    spells.scatter(at, { n: 22, spread: 0.08, v: line.way(-1.2, 2.2), wild: 1.5, lift: 1.2, drag: 2, life: 0.8 });
  } else fx.endWake();
  take(stage, line, foe, { ends, dmg, crit, dead, at, spray, rot: 0.4, way: line.way(1, 0.35).normalize(), slash: false });
  if (ends === "hurt") tween(620, (k) => { const w = (1 - k) * (0.75 + 0.25 * Math.sin(k * 50)) * big; if (k > 0.3) d.flash(0.05 * w, 0.017 * w, 0.004 * w); if (k < 0.7 && Math.random() < 0.4) spells.scatter(d.point("spine_02", p), { n: 1, spread: 0.2, wild: 0.3, lift: 2.6, life: 0.7 }); });
  return fly;
}

/* Healing. She swings her staff over toward whoever is hurt, the stone in it
   wakes, and its light goes across, winds down round them and into the ground
   at their feet, where it spreads. onImpact runs when it reaches them */
const BALM = 0x7fe8b4, STONE = 0x8fd4ff;
const SOAKS = 340, HEEDS = 700, SEEN = 220;      // how long somebody has been healed before they say thank you, how long before the end of that the camera goes back to both, and when she can be seen in it and answers, ms
export async function mend(stage, A, D, { onImpact }) {
  const { fx, cam } = stage, { spells } = fx, line = new Line(A, D), sw = SWING[A.key].mend, a = A.fighter, d = D.fighter, stone = V(0, 0, 0), p = V(0, 0, 0), up = V(0, 0, 0), was = V(0, 0, 0);
  line.tipped(fx.frame);
  A.busy = D.busy = true;
  A.rallies();
  if (A.gait === "walk") { A.gait = "idle"; a.idle(0.3); }
  cam.shot("mend", line.x, false, 660);
  const sinks = spent(stage, line, A, { last: true }, sw.down), all = sinks ? Math.max(sw.down, sinks.end / 1000) : sw.down;
  const stand = new Planted(line, A).sets().begin({ ...sw.body, end: sw.down }), looks = [[0.14, "lowered"], [0.6, "calm"]], feet = d.root.position.clone();
  let spark = 0, before = [0, 0], pour = null;
  const far = (t) => t < sw.there ? clamp((t - sw.send) / (sw.there - sw.send), 0, 1) ** 1.15 : 2 - (1 - clamp((t - sw.there) / (sw.lands - sw.there), 0, 1)) ** 1.2;      // how far the light has come by then, see pours()
  a.blade.localToWorld(was.copy(a.stone));
  if (sinks) { stand.slump = sinks; stand.end = all; }
  const arms = tween(all * 1000, (k) => {
    const t = k * all;
    stand.step(t);
    const lit = smoothstep(t, 0.2, sw.send) * (1 - smoothstep(t, sw.there + 0.4, sw.down - 0.3));
    while (looks.length && t >= looks[0][0]) a.mood(looks.shift()[1]);
    a.pose = { on: smoothstep(t, 0, 0.2) * (1 - (sinks ? sinks.much(t * 1000) : smoothstep(t, sw.down - 0.5, sw.down))), ...sw.at(t) };
    // the bones have not moved yet, so the stone is where it was in the last picture, and as much further as it has gone since the one before that
    a.blade.localToWorld(p.copy(a.stone)); stone.copy(p).addScaledVector(up.subVectors(p, was), clamp((t - before[1]) / Math.max(1e-3, before[1] - before[0]), 0, 1.5)); was.copy(p); before = [before[1], t];
    const flare = Math.exp(-(((t - sw.send) / 0.11) ** 2));
    spells.halo(stone, lerp(0.3, 0.62, lit) + 0.26 * flare, STONE, lit * (0.85 + 0.7 * flare), true);
    a.flash(0.002 * lit * (1 + flare), 0.006 * lit * (1 + flare), 0.01 * lit * (1 + flare));
    if (t > spark && t < sw.send && lit > 0.05) {      // motes come together at the stone
      spark = t + 0.03; const w = Math.random() * 6.3, r = 0.35 + Math.random() * 0.35;
      spells.scatter(p.copy(stone).add(up.set(Math.cos(w) * r, (Math.random() - 0.6) * 0.6, Math.sin(w) * r)), { n: 1, spread: 0.02, to: stone, life: 0.4, color: Math.random() < 0.4 ? BALM : STONE, bright: 1.7, size: 0.014 });
    }
    // its light goes out of it over to them, winds down round them, and is gone into the ground
    if (!pour) return;
    const head = far(t), tail = far(t - sw.trails * (1 - 0.5 * smoothstep(t, sw.lands - 0.15, sw.lands + 0.1)));
    spells.weave((n, u, out) => pour(lerp(tail, head, u), n, t, out), { wide: 0.055 * Math.min(1, (head - tail) * 3), thin: [1, 0.45, 0.4], from: tail < 0.3 ? STONE : BALM, to: BALM, gain: tail < 2 ? 1.25 : 0 });
    if (t > spark && head > 0.8 && head < 2) { spark = t + 0.022; spells.scatter(pour(head, 0, t, p), { n: 1, spread: 0.05, wild: 0.4, lift: 0.9, drag: 1.6, life: 0.9, color: BALM, bright: 2.2, size: 0.02 }); }
  });
  await wait(sw.send * 1000);
  d.point("spine_03", p); feet.x = lerp(feet.x, p.x, 0.5); feet.z = lerp(feet.z, p.z, 0.5);      // round their body, which is not quite over the middle of their feet
  const { x: broad, y: high } = d.rig.scale, wide = lerp(1, 1.5, smoothstep(broad / high, 1.2, 1.6));      // on the map they are drawn wider than they are tall
  pour = pours({ stone, way: line.x, near: cam.toward, feet, tall: d.point("Head", up).y - feet.y + 0.2, wide });
  cam.shot("mended", line.x, false, (sw.there - sw.send) * 1000 + 160);
  await wait((sw.there - sw.send) * 1000);

  // it is there, and goes through whoever it is meant for
  onImpact();
  D.rallies(SOAKS / 1000, true);
  wait((sw.lands - sw.there) * 1000 - 60).then(() => spells.grace(feet, BALM, 1.3, lerp(1, wide, 0.5)));
  let rise = 0;
  const glow = tween(1050, (k) => {
    const w = smoothstep(k, 0, 0.1) * (1 - smoothstep(k, 0.35, 1));
    d.flash(0.01 * w, 0.024 * w, 0.017 * w); d.pitch = -0.13 * smoothstep(k, 0, 0.3) * (1 - smoothstep(k, 0.55, 1));      // a breath, and their back straightens
    if (k > 0.4 && k * 1050 > rise) { rise = k * 1050 + 24; const at = Math.random() * 6.3; spells.scatter(up.set(feet.x + Math.cos(at) * 0.42, feet.y + 0.05 + Math.random() * 0.4, feet.z + Math.sin(at) * 0.42), { n: 1, spread: 0.03, v: V(-Math.sin(at) * 0.5, 0.6, Math.cos(at) * 0.5), wild: 0.1, lift: 1.7, drag: 0.7, life: 1.1, sway: 2.2, color: BALM, bright: 2.2, size: 0.02 }); }
  });
  // and before it has quite gone they thank her for it, each in a way of their own, see thanks.js
  await wait(SOAKS);
  const thanks = new Thanks(stage, line, D, a.point("spine_03").clone());
  cam.shot(thanks.own.shot ?? "thanks", line.x, false, 620);
  const told = thanks.play();
  await glow;
  d.pitch = 0;
  await arms;
  a.pose = { on: 0 }; a.flash(0, 0, 0); spells.halo(stone, 0, 0, 0);
  await wait(Math.max(0, thanks.ms - HEEDS - (all - sw.there) * 1000 + SOAKS));
  cam.home(HEEDS);
  await Promise.all([told, cam.live && wait(SEEN).then(() => new Thanks(stage, line, A, p, -1).play())]);
  A.busy = false; D.busy = false;
}
