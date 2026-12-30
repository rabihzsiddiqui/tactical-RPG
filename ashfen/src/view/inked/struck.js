/* the other one: whoever a blow is meant for, from the moment he sees it
   coming until he stands as he did before.

   The stock clips for this are a third of a second long and hardly move him,
   so but for Kaelen nothing of what is here is a clip. His stance goes on underneath, and
   on top of it his hips are thrown about, his feet have to follow and catch
   him, and his back, his head and his arms come after, each a little later than
   what it hangs from. Which way he goes is not written down anywhere: it
   comes from the way the weapon was going when it landed, so a cut from the
   side turns him, one from below lifts him and one from above presses him
   down. How he takes it does differ from one to the next, see WAYS.

   His root stays on its place all the while. x is how far he has been driven
   back from there, away from the enemy, y up, and z off to his own left, in
   metres. Times are in ms. Bends are in radians, as [forward, round to his
   left, over onto his right side], see flex in fighter.js. */

import * as THREE from "three";
import { track, tracks } from "../../remake/track.js";
import { easeOutCubic, tween } from "../anim.js";
import { away, under } from "./dodge.js";
import { leveled } from "./lunge.js";
import { Rooted, add, bend, course, HEAD, SPINE } from "./rooted.js";

const { smoothstep, clamp, lerp } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* feet: how he keeps on them. "step": the hind foot goes back and catches him, the front one is dragged after it. "slide": he is too
   heavy for that, or too stubborn, and is driven over the floor as he stands. "skip": off the ground with both, and down on the hind one.
   give: how far he is driven back, metres. sink: how far down into his knees. ms: until he stands again. back, turn and head: how much of
   the blow goes into bending his back, turning him round and throwing his head. fold: how far he doubles up over it afterwards.
   arms: how far they are flung, the one with the weapon and the other.
   clear: how far out he holds his weapon while he is down in his knees, so that it stays out of them.
   wary: how much he shows that he sees it coming.
   rests: how he bends his arm to have a long weapon upright behind his shield while he stops a blow. Level, it would go through whoever stands that close.
   bar: how he holds the haft against a blow he stops, for a weapon he has in both hands, as a pose for hold() in fighter.js.
   level: how much of what his back and his arm do his wrist makes up for, so that the head of a long spear does not fly up when he is thrown back.
   wall: for one with a great shield and the weight to stand behind it, how he holds both while he stops a blow, as poses for hold(): set before it is there,
   and jams when it is driven back into his shoulder. See braces() and bears().
   stock: a blow that hurts him is left to the stock clip, and he does not show that he sees one coming.
   gives: how he goes down under the one that leaves him with less than half of his life, see buckles(). sink: how much further his knees give then, goes: how
   much further back he stumbles, sways: how far he rocks from side to side until he has his balance, metres, a minus to begin on his right. ms: how long
   he takes to get up from there as far as he still can. round: how far ahead of him and how far out to his side what he holds goes on its way down, so that it stays off his legs, radians. thud: how hard what he leans on comes down on the ground. shakes: like after, but in those ms
   after: something of his own once he has his feet under him again: [bone, which of its three ways, how far, how often, from, to], the times as parts of ms */
const BAR = { twist: 0, l: { upper: [0.6, -0.5, 0.6], fore: [-0.2, 0.4, 1], thumb: [-0.2, 1, 0.2], haft: 0.36 }, r: { upper: [0.5, -0.45, 1.1], fore: [-0.05, 0.12, 1], blade: [-1, 0.45, 0.25], edge: [0.1, -0.2, 1] } };
const UPRIGHT = { upper: [0.55, -1, -0.35], fore: [0.35, 0.35, 0.9], blade: [0.12, 1, -0.25], edge: [0, 0.25, 1] };
const WALL = {
  set: { twist: -0.12, l: { upper: [0.55, -0.65, 0.8], fore: [-0.7, 0.4, 0.75], thumb: [0, 1, -0.02] }, r: UPRIGHT },
  jams: { twist: -0.06, l: { upper: [0.6, -0.9, 0.35], fore: [-0.72, 0.58, 0.55], thumb: [0, 1, -0.1] }, r: UPRIGHT },
};
const WIDE = [0.2, 0.17];      // how much further apart his feet are while he is a wall: the hind one back and the front one ahead, metres
export const WAYS = {
  // the one who does take it as the stock clip has it, hardly troubled. See jolt()
  kaelen: { stock: true, give: 0.36, sink: 0.12, feet: "step", ms: 960, back: 0.45, turn: 0.6, head: 0.4, fold: 0.7, arms: [0.1, 0.2], gives: { sink: 0.1, goes: 0.16, sways: 0.05, ms: 760 } },
  // it stops against him. Only his shoulders give, and then he rolls his neck
  garrick: { feet: "slide", give: 0.2, sink: 0.16, ms: 1000, back: 0.75, turn: 0.9, head: 0.95, fold: 0.85, arms: [0.4, 0.8], wary: 0.7, after: ["neck_01", 2, 0.2, 1, 0.5, 1], gives: { round: [0.7, 0.1], sink: 0.07, goes: 0.1, sways: -0.03, ms: 800, thud: 1 } },
  bram: { feet: "slide", give: 0.27, sink: 0.16, ms: 960, back: 0.65, turn: 0.75, head: 0.85, fold: 0.9, arms: [0.35, 0.3], clear: 0.2, wary: 1, level: 0.75, wall: WALL, gives: { round: [0, 0.3], sink: 0.08, goes: 0.1, sways: 0.03, ms: 800, thud: 0.9 } },
  nessa: { feet: "skip", give: 0.46, sink: 0.12, ms: 940, back: 0.95, turn: 1.1, head: 1, fold: 0.85, arms: [0.8, 0.5], wary: 1, gives: { sink: 0.1, goes: 0.2, sways: 0.06, ms: 720 } },
  // she is thrown round by it, and it takes her a while
  ilya: { feet: "step", give: 0.44, sink: 0.13, ms: 1080, back: 1, turn: 1.4, head: 1.15, fold: 1, arms: [0.95, 0.4], wary: 0.9, gives: { round: [0.15, 0.3], sink: 0.07, goes: 0.18, sways: 0.11, ms: 860 } },
  mira: { feet: "step", give: 0.42, sink: 0.15, ms: 1100, back: 0.95, turn: 1.1, head: 1.1, fold: 1.25, arms: [0.35, 0.9], wary: 1.2, gives: { round: [0.35, 0.2], sink: 0.08, goes: 0.14, sways: -0.04, ms: 840, thud: 0.4 } },
  // he stumbles, and shakes his helmet straight
  soldier: { feet: "step", give: 0.4, sink: 0.17, ms: 1040, back: 0.9, turn: 0.95, head: 1.2, fold: 1.1, arms: [0.5, 0.6], wary: 1.15, rests: { upperarm_r: [0, 0, -0.45], lowerarm_r: [-0.6, -0.3, 0.2], hand_r: [-0.5, 0, 0.4] }, after: ["neck_01", 1, 0.2, 2, 0.52, 0.9], gives: { sink: 0.1, goes: 0.2, sways: 0.06, ms: 800, thud: 0.6, shakes: ["neck_01", 1, 0.16, 2, 0.35, 0.85] } },
  sniper: { feet: "skip", give: 0.4, sink: 0.15, ms: 940, back: 0.8, turn: 1.1, head: 0.7, fold: 0.9, arms: [0.7, 0.4], wary: 0.45, gives: { sink: 0.12, goes: 0.12, sways: -0.05, ms: 700 } },
  // his head flies round, and comes back slowly, tilted, as if it had been a joke
  mercenary: { feet: "step", give: 0.38, sink: 0.1, ms: 1040, back: 1.15, turn: 1.3, head: 1.4, fold: 0.45, arms: [0.55, 0.9], wary: 0.4, after: ["neck_01", 2, 0.16, 0.5, 0.45, 1], gives: { sink: 0.08, goes: 0.16, sways: 0.05, ms: 820, thud: 0.5, shakes: ["neck_01", 2, 0.14, 0.5, 0.3, 1] } },
  doran: { feet: "slide", give: 0.26, sink: 0.17, ms: 1000, back: 0.8, turn: 0.9, head: 1, fold: 0.95, arms: [0.2, 0.4], wary: 0.9, after: ["neck_01", 1, 0.2, 2, 0.5, 0.88], bar: BAR, gives: { sink: 0.07, goes: 0.1, sways: -0.03, ms: 780, shakes: ["neck_01", 1, 0.2, 2, 0.3, 0.85] } },
  // all belly: he folds up over it, and rocks
  brigand: { feet: "slide", give: 0.22, sink: 0.18, ms: 1060, back: 0.6, turn: 0.7, head: 1, fold: 1.5, arms: [0.55, 0.8], clear: 0.3, wary: 0.5, after: ["spine_02", 2, 0.07, 1.5, 0.45, 1], gives: { sink: 0.07, goes: 0.1, sways: 0.07, ms: 860, shakes: ["spine_02", 2, 0.08, 1.5, 0.2, 1] } },
  // light as he is, he is flung, and is up again in a scramble
  brigand2: { feet: "skip", give: 0.54, sink: 0.24, ms: 960, back: 1.2, turn: 1.3, head: 1.3, fold: 1.4, arms: [0.8, 1.1], wary: 1.2, gives: { sink: 0.08, goes: 0.24, sways: -0.08, ms: 740 } },
};
const REELS = 0.042;           // how far he has gone with the blow when the picture stands still on it, seconds
const SHIELD = 0.22;           // how far up he brings his shield, over what the clip does, radians
const SEES = 250;              // how long before it lands he sees it coming, at the most

/* how far from his hips in his guard they are when he is worn out, from his root. It is asked for before the blow is there, for he has to be taken out of the pose he is in for it */
const stooped = new WeakMap();
export function stoops({ fighter: f, build: { k } }) {
  const known = stooped.get(f);
  if (known?.k === k) return known.at;
  const { still } = f.feet, [up, low] = ["Stance", "Worn"].map((clip) => f.during(clip, 0, () => f.root.worldToLocal(f.point("pelvis")))), at = low.sub(up);
  f.feet.plant(); f.feet.still = still;      // and this frame has yet to be drawn
  stooped.set(f, { k, at });
  return at;
}

/* What he holds is on its way down as well, from his guard to where he leans on it or lets it hang. It has to go round his legs, and to stay clear of his knees while they are bent.
   round: how far ahead of him and how far out to his side, see gives in WAYS. e: how far he is into standing like that, crouch: how much further down in his knees than he stands then, both from 0 to 1.
   tilt: how far his whole body is bent over, radians, for what stands on the ground stays upright */
export function lowers(f, flex, { round: [ahead, out] = [0, 0] }, e, crouch, tilt) {
  const left = f.weapon.parent === f.bones.hand_l, by = Math.sin(Math.PI * e);
  add(flex, `upperarm_${left ? "l" : "r"}`, -0.1 * crouch - ahead * by, 0, (left ? 1 : -1) * (0.26 * crouch + out * by));
  if (f.prop) add(flex, `hand_${left ? "l" : "r"}`, -tilt * e, 0, 0);
}

/* A little before the moment in the way he stands then at which he gets his head up to look at the other, in seconds of the clip. He is to do that as he pushes himself up */
export const glares = ({ droop, clips: { Worn: { duration } } }) => { for (let t = 0; t < duration; t += 0.05) if (droop(t) < droop(0) - 0.15) return Math.max(0, t - 0.4); return 0; };

export class Struck extends Rooted {
  constructor({ fx, cam }, line, D) {
    super(line, D);
    Object.assign(this, { fx, cam, D, own: WAYS[D.key] });
    this.now = { x: 0, y: 0, z: 0, lean: 0, flex: {} };
    this.free = Math.max(0.04, line.room(line.len) - 0.4);      // the ground there is behind his heels, metres
    this.held = false;                   // whether another blow follows at once, see lapse()
    this.turn = 0;                       // each thing he does takes over from the one before it
    this.went = 0;                       // how far back the last blow has put him, or will have by the time he is at the end of it, metres
    this.over = Promise.resolve();
    this.stoop = stoops(D);
    this.stops = this.own.stock ? 0 : REELS * 1000;      // how long after it has landed the picture stands still on it, ms
  }

  /* His hips are held where they were in his guard, and further down as he is worn out again, or he would straighten up first and sink into that at the end. See buckles() for the one that knows */
  place(now, feet, on, knows = false) {
    const { f, line } = this, act = !knows && f.mixer.existingAction(f.clips.Worn), worn = act?.time > 0 ? act.getEffectiveWeight() : 0;      // before its first step it says 1
    if (!worn) { super.place(now, feet, on); return; }
    const { x, y, z } = line.local(line.world(0, 0).add(this.stoop.clone().applyQuaternion(f.root.quaternion)));
    super.place({ ...now, x: now.x + x * worn, y: now.y + y * worn, z: (now.z ?? 0) + z * worn }, feet, on);
  }

  /* how far aside each foot goes when he goes that far, the hind one and then the front one. The front one is home again first, so the hind
     one hardly goes along when that is toward it, or he would stand there with his legs crossed. a, b: how much of it is theirs otherwise */
  astride(side, a, b) { const { prints, hind } = this; return side * (prints[hind].z - prints[1 - hind].z) < 0 ? [0.15 * side, side] : [a * side, b * side]; }

  /* his weapon held away from his legs, see clear in WAYS. k: how much of it, from 0 to 1 */
  apart(flex, k) { const { own, f } = this, left = f.weapon.parent === f.bones.hand_l; if (own.clear) add(flex, left ? "upperarm_l" : "upperarm_r", 0, 0, (left ? 1 : -1) * own.clear * k); }

  /* He has got away with it, and can let go of his guard. If he can hardly stand, he does so on his way home and not once he is there, or he would come up straight first.
     anew: another clip than that of his guard has him, and he has to be got out of it */
  tires(anew = false) {
    const { f, D } = this;
    if (!this.held) D.sags();
    if (anew) f.idle(0.35);
    if (f.now.getClip() === f.clips.Worn) f.now.time = glares(f);
  }

  /* he has seen it: his weight goes onto the hind leg, his knees give and his hands come up. ms: how long it is until it is there */
  wary(ms) {
    if (this.own.stock) return null;
    const mine = ++this.turn, { own } = this, w = own.wary * 1.5, long = Math.min(SEES, ms), wait = ms - long;
    return tween(ms, (k) => {
      if (mine !== this.turn) return;
      const t = k * ms - wait;
      if (t < 0) return;
      this.hold();
      const e = smoothstep(t, 0, long * 0.85), flex = {};
      bend(flex, SPINE, 0.16 * w * e, 0, 0);
      bend(flex, HEAD, -0.1 * w * e, 0, 0);
      add(flex, "upperarm_l", -0.22 * w * e, 0, 0.1 * w * e); add(flex, "upperarm_r", -0.16 * w * e, 0, -0.08 * w * e); add(flex, "lowerarm_l", -0.2 * w * e, 0, 0);
      this.now = { x: 0.07 * w * e, y: -0.065 * w * e, z: 0, lean: 0.05 * w * e, flex };
      this.place(this.now, null);
    });
  }

  /* it has landed. way: which way the weapon was going, in the world. force: how hard, against a sword. thrown: how far it throws him, for one that does, against somebody
     who is not much of a weight. For a blow that kills him see fall() */
  hurt(how) { if (this.D.low && !this.held) this.buckles(how); else if (this.own.stock) this.jolt(how); else this.reel(how); }

  /* as the stock clip has it: his chest or his head goes back, and he gives a hand's breadth of ground, and has it back with recover() */
  jolt({ crit }) {
    this.jolted = true;
    this.f.play(crit ? "Hit_Head" : "Hit_Chest", { fade: 0.05, speed: 0.75 });
    this.went = crit ? 0.3 : 0.16;
    this.shove(this.line.len + this.went, 220);
  }
  /* A second blow may be there before he has got over the first. What it does to him then begins from wherever it finds him: this is how far
     back that is, and nought for the first */
  get driven() { return this.feet ? this.now.x : 0; }
  /* He does not walk up again while the second one is on its way. held says that it is, and then hardly any time goes by for him any more once
     he has got to where the first has put him, after so many ms */
  lapse(t, there) { return this.held && t > there ? there + (t - there) * 0.2 : t; }
  /* and if nobody is looking, he simply stands there again */
  forget() {
    const { f, D } = this;
    this.turn++; this.jolted = false; this.over = Promise.resolve();
    this.release(); f.pose = { on: 0 }; D.shift.set(0, 0, 0); D.whirl = 0; f.idle(0); f.mood("calm");
  }
  recover() { if (this.jolted) { this.jolted = false; this.D.sags(); this.f.idle(0.35); this.shove(this.line.len, 430); } }
  shove(x, ms) { const { line, D } = this, from = line.local(this.f.root.position); return tween(ms, (k) => { const e = easeOutCubic(k); line.put(D, lerp(from.x, x, e), line.step, lerp(from.z, 0, e)); }); }

  reel({ way, crit = false, force = 1, thrown = 0 }) {
    this.hold();
    const mine = ++this.turn, { own, now, f, fx, line, hind } = this, fore = 1 - hind, from = structuredClone(now), was = this.feet ?? [], o = this.driven;
    this.square();
    /* the blow, as he feels it: partly straight at him, partly the way the edge was going */
    const j = V(way.dot(line.z), way.y, -way.dot(line.x)).multiplyScalar(0.62).add(V(0, 0, -0.62)); j.normalize();
    const much = (crit ? 1.5 : 1) * force, give = thrown ? Math.min(thrown * (0.42 + 1.55 * own.give), Math.max(0.05, line.room(line.len, 2.5) - 0.4 - o) / 1.2) : Math.min(own.give * force * (crit ? 1.75 : 1) * (own.feet === "slide" && crit ? 1.25 : 1), Math.max(0.05, this.free - o) / 1.35), T = own.ms * (crit ? 1.32 : thrown ? 1.15 : 1), down = own.sink * (crit ? 1.75 : 1) * (1 + 0.6 * Math.max(0, -j.y)), side = 0.16 * j.x * much, [far, near] = this.astride(side, 1.2, 0.7);
    const s = T / 1000, slides = own.feet === "slide", light = own.feet === "skip" || (thrown && !slides), flies = thrown && !slides ? 1 : 0;      // thrown that far, anyone who does not dig his heels in comes off the floor
    const low = 0.44 + (crit ? 0.06 : 0);                // when he begins to come up out of it, as a part of T
    const x = track([[0, from.x], [45, o + give * 0.22 + (from.x - o) * 0.5], [170 * s, o + give * 0.82], [330 * s, o + give], [low * T, o + give * 0.98], [0.72 * T, (o + give) * 0.42], [T, 0]]);
    const y = track([[0, from.y], [70, 0.035 * j.y + (light ? 0.05 : 0.012) + 0.03 * flies], ...(flies ? [[150 * s, 0.13]] : []), [(flies ? 310 : 280) * s, -down * (1 + 0.3 * flies)], [low * T, -down * 0.92], [0.7 * T, -down * 0.4], [T, 0]]);
    const z = track([[0, from.z], [200 * s, from.z + side], [low * T, from.z + side * 0.9], [T, 0]]);
    const lean = track(thrown ? [[0, from.lean], [50, 0.14], [150 * s, 0.22], [300 * s, 0.12], [low * T, 0.1 * own.fold], [T * 0.9, 0]] : [[0, from.lean], [80, -0.14 * own.back * much], [300 * s, 0.1 * own.fold * much], [T * 0.9, 0]]);
    /* one that throws him has gone in low down. He shuts over it like a knife, and it takes him off his feet from the middle: his hips go first, his head and his hands and his legs are left behind */
    const shuts = thrown && track([[0, 0], [42, 0.7], [130 * s, 0.9], [330 * s, 0.62], [low * T, 0.55 * own.fold], [0.8 * T, -0.05], [T, 0]]);
    // out and back, and then over the other way: his back, his head after it, and his arms last
    const back = track([[0, 0], [42, 0.8], [100 * s, 1], [320 * s, -0.8 * own.fold], [low * T, -0.62 * own.fold], [0.8 * T, 0.06], [T, 0]]);
    const round = track([[0, 0], [42, 0.75], [130 * s, 1], [340 * s, 0.6], [low * T, 0.42], [0.82 * T, -0.04], [T, 0]]);
    const nod = track(thrown ? [[0, 0], [42, -0.45], [150 * s, 0.6], [350 * s, 0.2], [low * T, 0.4], [0.72 * T, -0.1], [T, 0]] : [[0, 0], [38, 0.45], [150 * s, -1], [350 * s, 0.75], [low * T, 0.5], [0.72 * T, -0.1], [T, 0]]);
    const spun = track([[0, 0], [38, -0.25], [160 * s, 1], [330 * s, 0.7], [0.7 * T, -0.05], [T, 0]]);
    const fling = track([[0, 0], [45, 0.35], [150 * s, 1], [340 * s, -0.35], [low * T, -0.12], [0.75 * T, 0.05], [T, 0]]), lash = track([[0, 0], [60, 0.15], [210 * s, 1], [390 * s, -0.45], [0.62 * T, 0.1], [T, 0]]);
    const keep = track([[0, 1], [140, 0]]);             // what is left of how he stood when it came
    const B = [(-0.55 * j.y + 0.95 * j.z) * 0.42 * own.back * much, 0.75 * j.x * own.turn * much, -0.4 * j.x * own.turn * much], H = [0.5 * own.head * much, 0.75 * j.x * own.head * much, -0.3 * j.x * own.head * much];
    /* his feet. What he is driven back he walks up again, the front foot first */
    const up = low * T, g = give, aside = from.z, one = 0.42 * (T - up) + up, mid = up + 0.3 * (T - up), end = 0.94 * T, feet = [];
    feet[hind] = course(slides ? [[30, 330 * s, o + g, aside + far, 0, 0], [mid, end, 0, 0, 0.05, 0.3]]
      : [[flies ? 45 : light ? 10 : 35, (flies ? 260 : 235) * s, o + g * (flies ? 1 : 1.12) + 0.06, aside + far, light ? 0.13 + 0.12 * flies : 0.09, 0.4], ...(crit ? [[235 * s, 420 * s, o + g * 1.25 + 0.06, aside + far, 0, 0]] : []), [mid, end, 0, 0, 0.08, 0.35]], was[hind]);
    feet[fore] = course(slides ? [[30, 350 * s, o + g * 0.95, aside + near, 0, 0], [up, one + 60, 0, 0, 0.05, 0.2]]
      : light ? [[flies ? 60 : 25, (flies ? 320 : 300) * s, o + g * 0.86, aside + near, 0.16 + 0.16 * flies, 0.5], [up, one + 60, 0, 0, 0.09, 0.2]] : [[90 * s, 370 * s, o + g * 0.66, aside + near, 0.012, 0.55], [up, one + 60, 0, 0, 0.08, 0.2]], was[fore]);
    const at = [{}, {}], dust = [[slides ? 60 : 235 * s, hind, crit ? 16 : 9], ...(crit || slides ? [[180 * s, hind, 7], [280 * s, fore, 7]] : [[300 * s, fore, 5]])];
    const { after } = own, left = f.weapon.parent === f.bones.hand_l;
    let opened = false;
    const posed = f.pose.on ? f.pose : null;      // he was still behind his shield from the one before
    f.mood("lowered");
    this.went = o + give;
    return (this.over = tween(T, (k) => {
      if (mine !== this.turn) return;
      if (posed) f.pose = { ...posed, on: posed.on * (1 - smoothstep(k * T, 0, 160)) };
      const t = this.lapse(k * T, low * T), flex = {}, b = shuts ? shuts(t) : B[0] * back(t), r = round(t), n = nod(t), q = spun(t), a = fling(t), l = lash(t), w = keep(t);
      if (!opened && t > low * T) { opened = true; f.mood("fierce"); if (!this.held) this.D.sags(); }      // his eyes were shut, and now he is angry. If there is not much left in him, that is all he has
      bend(flex, SPINE, b, B[1] * r, B[2] * r);
      bend(flex, HEAD, H[0] * n, H[1] * q, H[2] * q);
      const [armed, bare] = own.arms, [L, R] = left ? [armed, bare] : [bare, armed];
      for (const [o, much1, out] of [["l", L * much, 1], ["r", R * much, -1]]) {
        add(flex, `clavicle_${o}`, 0, 0, 0.1 * out * a * much1);
        add(flex, `upperarm_${o}`, -0.7 * a * much1, 0.3 * j.x * a * much1, 0.42 * out * Math.max(-0.2, a) * much1);
        add(flex, `lowerarm_${o}`, -0.5 * l * much1, 0, 0);
        add(flex, `hand_${o}`, -0.22 * l * much1, 0, 0);
      }
      this.apart(flex, Math.min(1, Math.max(0, -y(t)) / own.sink));
      if (own.level) add(flex, `hand_${left ? "l" : "r"}`, -own.level * (b + lean(t) - (0.7 * a + 0.72 * l) * armed * much), 0, 0);
      if (after) { const [bone, i, far, often, a0, a1] = after, u = (k - a0) / (a1 - a0); if (u > 0 && u < 1) { const v = [0, 0, 0]; v[i] = far * Math.sin(u * often * Math.PI * 2) * Math.sin(u * Math.PI); add(flex, bone, ...v); } }
      if (w > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * w));
      Object.assign(now, { x: x(t), y: y(t), z: z(t), lean: lean(t), flex });
      this.place(now, feet.map((go, i) => go(t, at[i])), 1 - smoothstep(k, 0.8, 1));
      while (dust.length && t > dust[0][0]) { const [, i, n1] = dust.shift(), p = this.prints[i]; fx.puff(p.x + at[i].x, p.z + at[i].z, 1, n1); }
      if (k === 1) { this.release(); f.mood("calm"); }
    }));
  }

  /* The one that leaves him with less than half of his life. It throws him back like any other, but he does not get over it. His knees give, he stumbles a step further, and from where
     it has doubled him up he goes straight on into the way he stands from now on, see worn.js: his hand goes to where it hurts, or what he holds comes down on the ground for him
     to lean on. Then he pushes himself up as far as he still can, one heavy step after the other, and never stands up straight in between */
  buckles({ way, crit = false, force = 1, thrown = 0 }) {
    this.hold();
    const mine = ++this.turn, { own, now, f, D, fx, cam, line, hind } = this, { gives } = own, fore = 1 - hind, from = structuredClone(now), was = this.feet ?? [], o = this.driven;
    this.square();
    const j = V(way.dot(line.z), way.y, -way.dot(line.x)).multiplyScalar(0.62).add(V(0, 0, -0.62)); j.normalize();
    const much = (crit ? 1.5 : 1.15) * force, s = own.ms / 1000 * (crit ? 1.2 : thrown ? 1.1 : 1), light = own.feet === "skip" || (thrown && own.feet !== "slide"), slides = own.feet === "slide", room = Math.max(0.1, this.free - o);
    const g = Math.min(thrown ? thrown * (0.42 + 1.4 * own.give) : own.give * force * (crit ? 1.7 : 1.1), room * 0.68), on = Math.min(gives.goes * (crit ? 1.3 : 1), room - g), down = own.sink * (crit ? 1.5 : 1) * (1 + 0.5 * Math.max(0, -j.y)), deep = own.sink + gives.sink, side = 0.16 * j.x * much, [far, near] = this.astride(side, 1.2, 0.7);
    const rest = line.local(line.world(0, 0).add(this.stoop.clone().applyQuaternion(f.root.quaternion)));      // where his hips are once he stands like that
    const OUT = 330 * s, LETS = 200 * s, GOES = 440, SUNK = OUT + 210, LIES = SUNK + 190, T = LIES + gives.ms, at4 = (k) => LIES + gives.ms * k;      // he is out as far as it throws him, he goes over into it and for how long, he is down as far as he goes, and begins to come up
    const x = track([[0, from.x], [45, o + g * 0.22 + (from.x - o) * 0.5], [170 * s, o + g * 0.8], [OUT, o + g], [SUNK, o + g + on * 0.9], [LIES, o + g + on], [at4(0.45), (o + g + on) * 0.55 + rest.x * 0.45], [at4(0.9), rest.x], [T, rest.x]]);
    const y = track([[0, from.y], [70, 0.035 * j.y + (light ? 0.05 : 0.012)], [270 * s, -down], [SUNK, -deep], [LIES, -deep * 0.94], [at4(0.35), lerp(-deep, rest.y, 0.45)], [at4(0.6), lerp(-deep, rest.y, 0.6)], [at4(0.92), rest.y], [T, rest.y]]);
    const z = track([[0, from.z], [200 * s, from.z + side], [SUNK, from.z + side * 0.8 + gives.sways], [at4(0.3), from.z * 0.4 - gives.sways * 0.7], [at4(0.7), rest.z + gives.sways * 0.3], [T, rest.z]]);
    const lean = track([[0, from.lean], [80, (thrown ? 0.16 : -0.14 * own.back) * much], [280 * s, 0.08 * own.fold], [SUNK, 0.05], [LIES, 0.04], [at4(0.8), 0], [T, 0]]);
    /* out and back as in reel(). But when his back comes over again, it stays there. Most of that is the way he stands from then on, and this little on top of it: he is not to bow to
       the one who has struck him, so it is his knees that give, and his eyes stay up */
    const back = track([[0, 0], [42, 0.8], [100 * s, 1], [320 * s, -0.75 * own.fold], [SUNK, -0.4 * own.fold], [LIES, -0.3 * own.fold], [at4(0.5), -0.05], [at4(0.85), 0], [T, 0]]);
    const round = track([[0, 0], [42, 0.75], [130 * s, 1], [OUT, 0.55], [LIES, 0.25], [at4(0.6), 0], [T, 0]]), spun = track([[0, 0], [38, -0.25], [160 * s, 1], [OUT, 0.6], [LIES, 0.1], [at4(0.4), 0], [T, 0]]);
    const nod = track([[0, 0], [38, 0.45], [150 * s, -1], [350 * s, 0.5], [SUNK, 0.05], [LIES, -0.35], [at4(0.5), -0.3], [at4(0.95), 0], [T, 0]]);
    const fling = track([[0, 0], [45, 0.35], [150 * s, 1], [OUT, -0.2], [SUNK, 0], [T, 0]]), lash = track([[0, 0], [60, 0.15], [210 * s, 1], [380 * s, -0.3], [SUNK, 0], [T, 0]]), keep = track([[0, 1], [140, 0], [T, 0]]), goes = (t) => smoothstep(t, LETS, LETS + GOES);
    const B = [(-0.55 * j.y + 0.95 * j.z) * 0.42 * own.back * much, 0.75 * j.x * own.turn * much, -0.4 * j.x * own.turn * much], H = [0.5 * own.head * much, 0.75 * j.x * own.head * much, -0.3 * j.x * own.head * much];
    // the blow sends one foot back, the stumble the other one or both, and he brings them home again low over the ground
    const feet = [], back2 = o + g + on, aside = from.z, home = [[at4(0.12), at4(0.44), 0, 0, 0.035, 0.12], [at4(0.5), at4(0.86), 0, 0, 0.035, 0.25]];
    feet[hind] = course([slides ? [30, OUT, o + g, aside + far, 0, 0] : [light ? 10 : 35, 235 * s, o + g * 1.05 + 0.04, aside + far, light ? 0.13 : 0.09, 0.4], [OUT + 10, SUNK - 20, back2 * 1.1, aside + far, 0.045, 0.2], home[1]], was[hind]);
    feet[fore] = course([slides ? [30, 350 * s, o + g * 0.95, aside + near, 0, 0] : light ? [25, 300 * s, o + g * 0.86, aside + near, 0.15, 0.45] : [90 * s, 370 * s, o + g * 0.66, aside + near, 0.012, 0.5], [SUNK - 60, LIES - 10, back2 * (slides ? 0.95 : 0.8), aside + near, 0.03, 0.15], home[0]], was[fore]);
    const at = [{}, {}], left = f.weapon.parent === f.bones.hand_l, dust = [[slides ? 60 : 235 * s, hind, crit ? 14 : 8], [SUNK - 20, hind, 9], [LIES - 10, fore, 6], [at4(0.44), fore, 4], [at4(0.86), hind, 4]];
    let over = false, thud = f.prop && gives.thud, posed = f.pose.on ? f.pose : null;
    f.mood("lowered"); if (own.stock) f.play(crit || f.now.getClip() === f.clips.Hit_Chest ? "Hit_Head" : "Hit_Chest", { fade: 0.05, speed: 0.75 });      // the same one again would leap back to its beginning
    this.went = back2;
    return (this.over = tween(T, (k) => {
      if (mine !== this.turn) return;
      if (posed) f.pose = { ...posed, on: posed.on * (1 - smoothstep(k * T, 0, 160)) };
      const t = k * T, flex = {}, e = goes(t), b = B[0] * back(t), r = round(t), n = nod(t), q = spun(t), a = fling(t), l = lash(t), w = keep(t);
      if (!over && t > LETS) { over = true; D.sags(GOES / 1000, true); if (own.stock) f.idle(GOES / 1000); f.mood("lowered"); f.now.time = glares(f); }
      bend(flex, SPINE, b, B[1] * r, B[2] * r); bend(flex, HEAD, H[0] * n, H[1] * q, H[2] * q);
      const [armed, bare] = own.arms, [L, R] = left ? [armed, bare] : [bare, armed];
      for (const [o, much1, out] of [["l", L * much, 1], ["r", R * much, -1]]) {
        add(flex, `clavicle_${o}`, 0, 0, 0.1 * out * a * much1);
        add(flex, `upperarm_${o}`, -0.7 * a * much1, 0.3 * j.x * a * much1, 0.42 * out * Math.max(-0.2, a) * much1);
        add(flex, `lowerarm_${o}`, -0.5 * l * much1, 0, 0); add(flex, `hand_${o}`, -0.22 * l * much1, 0, 0);
      }
      this.apart(flex, Math.min(1, Math.max(0, -y(t)) / own.sink) * (1 - e));
      if (own.level) add(flex, `hand_${left ? "l" : "r"}`, -own.level * (b + lean(t) - (0.7 * a + 0.72 * l) * armed * much) * (1 - e), 0, 0);
      const crouch = e * clamp((rest.y - y(t)) / 0.2, 0, 1);
      lowers(f, flex, gives, e, crouch, b + lean(t));
      if (gives.shakes) { const [bone, i, far, often, a0, a1] = gives.shakes, u = ((t - LIES) / gives.ms - a0) / (a1 - a0); if (u > 0 && u < 1) { const v = [0, 0, 0]; v[i] = far * Math.sin(u * often * Math.PI * 2) * Math.sin(u * Math.PI); add(flex, bone, ...v); } }
      if (w > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * w));
      Object.assign(now, { x: x(t), y: y(t), z: z(t), lean: lean(t), flex });
      this.place(now, feet.map((go, i) => go(t, at[i])), 1 - smoothstep(k, 0.88, 1), true);
      while (dust.length && t > dust[0][0]) { const [, i, n1] = dust.shift(), p = this.prints[i]; fx.puff(p.x + at[i].x, p.z + at[i].z, 1, n1); }
      if (thud && t > LETS + GOES * 0.9) { const p = line.local(f.feet.end()); fx.puff(p.x, p.z, 1, Math.round(6 + 10 * thud)); cam.shake(0.45 * thud); thud = 0; }
      if (k === 1) this.release();
    }));
  }

  /* he means to stop it: his shield, or his weapon, is up before it is there, and he is down behind it with his chin on his chest and his
     weight forward into it. The clip has his arms, and this the rest of him. ms: how long it is until it is there */
  guard(ms) {
    if (this.own.wall) return this.braces(ms);
    this.hold();
    const mine = ++this.turn, { own, now, f } = this, from = structuredClone(now), down = 0.09 + own.sink * 0.4, was = this.feet, stands = was?.map((p) => ({ ...p })) ?? null, o = this.driven;
    this.square();
    if (f.shield) f.play("Shield_OneShot", { fade: 0.07, from: 0.06 }); else if (!own.bar) f.play("Sword_Block", { fade: 0.07 });
    f.mood("fierce");
    return tween(ms, (k) => {
      if (mine !== this.turn) return;
      const e = 1 - (1 - k) ** 2, flex = {};
      bend(flex, SPINE, 0.2 * e, 0, 0); bend(flex, HEAD, 0.08 * e, 0, 0);
      if (f.shield) add(flex, "upperarm_l", -SHIELD * e, 0, 0);
      if (own.bar) f.pose = { ...own.bar, on: e };
      for (const bone in own.rests) add(flex, bone, ...own.rests[bone].map((v) => v * e));
      for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * (1 - e)));
      this.now = { x: lerp(from.x, o - 0.05, e), y: lerp(from.y, -down, e), z: from.z, lean: lerp(from.lean, 0.06, e), flex };
      stands?.forEach((p, i) => { p.y = was[i].y * (1 - e); p.tip = was[i].tip * (1 - e); });      // down on the floor with both
      this.place(this.now, stands);
    });
  }
  /* and there it is. It drives him back over the floor all the same, with his heels dug in, and jars his arm, and then he lets the shield
     down and walks up again. way and force as in reel() */
  parry({ way, force = 1 }) {
    if (this.own.wall) return this.bears({ way, force });
    this.hold();
    const mine = ++this.turn, { own, now, f, fx, hind } = this, fore = 1 - hind, from = structuredClone(now), was = this.feet ?? [], o = this.driven, T = 900, jx = way.dot(this.line.z), g = Math.min((0.24 + 0.4 * own.give) * force, Math.max(0.05, this.free - o)), down = 0.12 + own.sink * 0.5, armed = f.weapon.parent === f.bones.hand_l ? "l" : "r", arm = f.shield ? "l" : armed;
    const x = track([[0, from.x], [60, o + g * 0.35], [280, o + g], [470, o + g * 0.98], [T, 0]]), z = track([[0, from.z], [T, 0]]), y = track([[0, from.y], [150, -down], [430, -down * 0.8], [700, -down * 0.2], [T, 0]]), lean = track([[0, from.lean], [60, -0.05], [280, 0.1], [650, 0], [T, 0]]);
    const jar = track([[0, 0], [45, 1], [230, -0.4], [430, 0], [T, 0]]), keep = track([[0, 1], [330, 0.7], [560, 0], [T, 0]]), feet = [], at = [{}, {}], dust = [[30, hind, 9], [110, fore, 6], [190, hind, 7], [270, fore, 4]];
    feet[hind] = course([[15, 310, o + g, 0, 0, 0], [620, 850, 0, 0, 0.05, 0.3]], was[hind]); feet[fore] = course([[15, 290, o + g * 0.96, 0, 0, 0], [490, 690, 0, 0, 0.05, 0.2]], was[fore]);
    this.went = o + g;
    let lowered = false;
    return (this.over = tween(T, (k) => {
      if (mine !== this.turn) return;
      const t = this.lapse(k * T, 380), flex = {}, a = jar(t), w = keep(t);
      if (own.bar) f.pose = { ...own.bar, on: 1 - smoothstep(t, 380, 760) };
      if (!lowered && t > 400) { lowered = true; this.tires(!own.bar); }
      bend(flex, SPINE, -0.24 * a, 0.3 * jx * a, 0);
      bend(flex, HEAD, 0.2 * a, -0.2 * jx * a, 0);
      add(flex, `upperarm_${arm}`, 0.3 * a, 0, 0); add(flex, `lowerarm_${arm}`, -0.45 * Math.max(0, a), 0, 0);
      if (w > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * w));
      const up = 1 - smoothstep(t, 420, 800) - w;      // he keeps it there until the other is on his way back
      if (up > 0) for (const bone in own.rests) add(flex, bone, ...own.rests[bone].map((v) => v * up));
      Object.assign(now, { x: x(t), y: y(t), z: z(t), lean: lean(t), flex });
      this.place(now, feet.map((go, i) => go(t, at[i])), 1 - smoothstep(k, 0.82, 1));
      while (dust.length && t > dust[0][0]) { const [, i, n] = dust.shift(), p = this.prints[i]; fx.puff(p.x + at[i].x, p.z + at[i].z, 1, n); }
      if (k === 1) { this.release(); f.mood("calm"); }
    }));
  }

  /* One who is a wall does not wait for it either. He goes to meet it: the hind foot far back, the front one put down hard, his shoulder behind the shield and one straight line
     from his heel up to it */
  braces(ms) {
    this.hold();
    const mine = ++this.turn, { own: { wall }, f, hind } = this, fore = 1 - hind, from = structuredClone(this.now), was = this.feet?.map((p) => ({ ...p })) ?? [], o = this.driven, had = f.pose.on, at = [{}, {}], feet = [];
    this.square();
    const pose = tracks([[0, had ? { twist: f.pose.twist, l: f.pose.l, r: f.pose.r } : wall.set], [ms * 0.8, wall.set]]), u = (k) => k * ms;
    feet[hind] = course([[0, u(0.6), o + WIDE[0], 0, 0.03, 0.35]], was[hind]); feet[fore] = course([[u(0.3), ms - 8, o - WIDE[1], 0, 0.12, -0.12]], was[fore]);
    f.idle(0.1); f.mood("fierce");
    return tween(ms, (k) => {
      if (mine !== this.turn) return;
      const e = smoothstep(k, 0, 1), t = k * ms, flex = {}, lean = lerp(from.lean, 0.3, e);
      this.stiff(flex, e, lean);
      for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * (1 - e)));
      this.shields(pose(t), lerp(had, 1, smoothstep(k, 0, 0.7)), lean);
      this.now = { x: lerp(from.x, o - 0.1, e), y: lerp(from.y, -0.17, e * e), z: from.z, lean, flex };
      this.place(this.now, feet.map((go, i) => go(t, at[i])));
      if (k === 1) this.dust(fore, at, 10, -1);
    });
  }
  /* his back is straight in it, and his head up, so that he looks over the rim. on: how much */
  stiff(flex, on, lean) { bend(flex, SPINE, 0.1 * on, 0, 0); bend(flex, HEAD, -0.55 * lean * on, 0, 0); }
  /* and both arms are where they are meant to be however far he leans */
  shields({ twist, l, r }, on, lean) {
    const level = leveled(lean), way = (o) => { const p = { ...o }; for (const k in p) if (Array.isArray(p[k])) p[k] = level(p[k]); return p; };
    this.f.pose = { on, twist, l: way(l), r: way(r) };
  }
  /* It is there, and he takes it with all he weighs. He is driven back with his heels in the ground and leans into it as he goes, until it is spent, and there he stands.
     Only then does he come up again, one foot after the other */
  bears({ way, force }) {
    this.hold();
    const mine = ++this.turn, { own: { give, wall }, now, f, cam, hind, line } = this, fore = 1 - hind, from = structuredClone(now), was = this.feet?.map((p) => ({ ...p })) ?? [], o = this.driven;
    const jx = way.dot(line.z), g = Math.min((0.17 + 0.5 * give) * force, Math.max(0.05, this.free - o)), [back, ahead] = WIDE, T = 980, HIT = 55, SPENT = 290, UP = 450;
    const x = track([[0, from.x], [HIT, o - 0.03 + g * 0.35], [SPENT, o + g], [UP, o + g * 1.03], [UP + 200, o + g * 0.5], [T, 0]]), z = track([[0, from.z], [T, 0]]);
    const y = track([[0, from.y], [HIT + 20, -0.24], [SPENT, -0.2], [UP, -0.21], [UP + 210, -0.08], [T, 0]]);
    const lean = track([[0, from.lean], [HIT, 0.1], [170, 0.36], [SPENT, 0.43], [UP, 0.38], [UP + 240, 0.06], [T, 0]]);
    const pose = tracks([[0, wall.set], [HIT, wall.jams], [SPENT, wall.jams], [UP + 60, wall.set], [T, wall.set]]);
    const jar = track([[0, 0], [HIT - 10, 1], [200, 0], [T, 0]]), nods = track([[0, 0], [40, -0.3], [110, 1], [240, 0.1], [T, 0]]), firm = track([[0, 1], [UP, 1], [T - 100, 0]]), feet = [], at = [{}, {}];
    feet[hind] = course([[10, SPENT, o + g + back, 0, 0, 0.1], [UP + 190, UP + 420, 0, 0, 0.06, 0.3]], was[hind]);
    feet[fore] = course([[10, SPENT - 10, o + g - ahead, 0, 0, 0], [UP - 20, UP + 170, 0, 0, 0.1, 0]], was[fore]);
    const once = [[25, () => this.dust(hind, at, 14)], [70, () => this.dust(fore, at, 9)], [140, () => this.dust(hind, at, 10)], [210, () => this.dust(fore, at, 7)], [UP + 172, () => { this.dust(fore, at, 9, -1); cam.shake(0.3); }]];
    this.went = o + g;
    let sunk = false;
    return (this.over = tween(T, (k) => {
      if (mine !== this.turn) return;
      const t = this.lapse(k * T, SPENT), flex = {}, a = jar(t), n = nods(t), tilt = lean(t);
      this.stiff(flex, firm(t), tilt);
      bend(flex, SPINE, -0.24 * a, 0.25 * jx * a, 0); bend(flex, HEAD, 0.24 * n, -0.2 * jx * a, 0);
      this.shields(pose(t), 1 - smoothstep(t, T - 360, T - 20), tilt);
      Object.assign(now, { x: x(t), y: y(t), z: z(t), lean: tilt, flex });
      this.place(now, feet.map((go, i) => go(t, at[i])), 1 - smoothstep(k, 0.84, 1));
      while (once.length && t > once[0][0]) once.shift()[1]();
      if (!sunk && t > UP - 40) { sunk = true; this.tires(); }
      if (k === 1) { f.pose = { on: 0 }; this.release(); f.mood("calm"); }
    }));
  }
  dust(i, at, n, way = 1) { const p = this.prints[i]; this.fx.puff(p.x + at[i].x, p.z + at[i].z, way, n); }

  /* he is out of its way before it lands, and back when it is over. How each of them does that is in dodge.js, and here it is only played. What
     hangs further out comes a little later: his hips, his back, and then his arms. lead: how long before that he begins, in ms. aside: to
     which side of him, 1 or -1. shot: whether it flies. ghosts: leaves afterimages of him for so long, and so many */
  slip({ lead, aside, shot = false, ghosts }) {
    this.hold();
    const mine = ++this.turn, { now, f, fx, D, prints, hips, hind } = this, from = structuredClone(now), side = 0.3 * aside, how = { from: { ...from, yaw: D.whirl }, was: this.feet?.map((p) => ({ ...p })) ?? [], o: this.driven, lead, aside, prints, hips, hind };
    const room = Math.max(0.1, this.free - how.o) / 1.12, go = shot ? under(D.key, { ...how, room }) : away(D.key, { ...how, room, near: how.o ? 0.6 : 9, side, feet: this.astride(side, 1.2, 1) });
    const { open, dust, pose } = go, at = [{}, {}], T = lead + go.end, armed = f.weapon.parent === f.bones.hand_l ? "l" : "r", keep = track([[0, 1], [150, 0]]);
    let dash = go.dash, sunk = false;
    this.went = go.went;
    return (this.over = tween(T, (k) => {
      if (mine !== this.turn) return;
      const t = this.lapse(k * T - lead, go.there), flex = {}, q = keep(t + lead), yaw = go.yaw(t), p = pose(t), late = pose(t - 45), last = pose(t - 85), chest = pose(t - 25);
      for (const [n, share, b] of [["spine_01", 0.3, p], ["spine_02", 0.3, chest], ["spine_03", 0.4, chest]]) add(flex, n, b.back[0] * share, open * b.back[1] * share, -aside * b.back[2] * share);
      const seen = -Math.sin(yaw + open * chest.back[1]) * 0.9;      // his eyes stay on the other, whichever way he is turned
      bend(flex, HEAD, p.head[0], seen, -aside * p.head[1]);
      for (const [s, out] of [["l", 1], ["r", -1]]) {
        const a = s === armed ? "arm" : "off";
        add(flex, `upperarm_${s}`, -late[a][0], 0, out * late[a][1]); add(flex, `lowerarm_${s}`, -late[a][2], 0, 0); add(flex, `hand_${s}`, -0.3 * (last[a][0] - late[a][0]), 0, 0);
      }
      this.apart(flex, go.bent(t));
      if (q > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * q));
      Object.assign(now, go.hips(t), { lean: p.lean + from.lean * q, flex });
      D.whirl = yaw;
      this.place(now, go.feet.map((step, i) => step(t, at[i])), 1 - smoothstep(k, 0.86, 1));
      while (dust.length && t > dust[0][0]) { const [, i, to, n] = dust.shift(), p = prints[i]; fx.puff(p.x + at[i].x, p.z + at[i].z, to, n); }
      if (dash && t > dash[0]) { ghosts(dash[1], 3); dash = null; }
      if (!sunk && t > go.home) { sunk = true; this.tires(); }
      if (k === 1) { D.whirl = 0; this.release(); }
    }));
  }
  /* whatever he does next, he is square to the other again soon */
  square() { const { D } = this, was = D.whirl, mine = this.turn; if (was) tween(150, (k) => { if (mine === this.turn) D.whirl = was * (1 - k); }); }

  /* it was the last one. He is thrown back over his hind foot, and what holds him up goes out of him while he is still on the
     way. rest: where he is to lie in the end, against where he stood, in metres */
  fall({ way, rest }) {
    this.hold();
    ++this.turn;
    const { own, now, f, D, line, fx, hind } = this, from = structuredClone(now), was = this.feet ?? [], o = this.driven, T = 900, g = Math.min(0.3 + own.give * 0.5, Math.max(0.05, this.free - o) / 1.25), lies = o ? Math.min(rest + o, -0.05) : rest, jx = way.dot(line.z), up = way.y, at = [{}, {}], feet = [];
    this.square();
    const x = track([[0, from.x], [45, o + g * 0.3], [240, o + g], [420, o + g * 1.1]]), z = track([[0, from.z], [420, from.z * 0.4]]), y = track([[0, from.y], [80, 0.03], [420, -0.16]]), lean = track([[0, from.lean], [90, -0.2], [420, -0.1]]);
    const back = track([[0, 0], [42, 0.8], [110, 1], [380, 0.25], [700, 0]]), nod = track([[0, 0], [38, 0.45], [160, -1], [420, 0.35], [800, 0]]), fling = track([[0, 0], [45, 0.3], [170, 1], [480, 0.2], [800, 0]]), keep = track([[0, 1], [140, 0]]);
    feet[hind] = course([[30, 210, o + g * 1.2, 0, 0.1, 0.4]], was[hind]); feet[1 - hind] = course([[80, 380, o + g * 0.8, 0, 0.02, 0.5]], was[1 - hind]);
    if (o) D.thrown = -rest;             // he has been driven further off than that, and lies there only on the map
    f.mood("lowered");
    let gone = false, down = false;
    return (this.over = tween(T, (k) => {
      const t = k * T, flex = {}, b = back(t), n = nod(t), a = fling(t), w = keep(t);
      if (!gone && t > 170) { gone = true; f.play("Death01", { fade: 0.26, from: 0.42, speed: 1.15 }); }
      bend(flex, SPINE, (-0.5 - 0.2 * up) * b, 0.7 * jx * b, -0.3 * jx * b);
      bend(flex, HEAD, 0.6 * n, 0.6 * jx * b, 0);
      for (const [o, out] of [["l", 1], ["r", -1]]) { add(flex, `upperarm_${o}`, -0.75 * a, 0, 0.5 * out * a); add(flex, `lowerarm_${o}`, -0.45 * a, 0, 0); }
      if (w > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * w));
      if (t < 460) { Object.assign(now, { x: x(t), y: y(t), z: z(t), lean: lean(t), flex }); this.place(now, feet.map((go, i) => go(t, at[i])), 1 - smoothstep(t, 230, 450)); }
      else { if (f.feet.push) f.feet.push = null; f.flex = k < 1 ? flex : null; }
      line.put(D, line.len + lies * smoothstep(t, 260, T), line.step);
      if (!down && t > 640) { down = true; for (const i of [0, 1]) fx.puff(line.len + 0.35, i * 0.4 - 0.2, 1, 9); }
    }));
  }

  /* and if it was a critical one it takes him off his feet altogether. He lands on his back a good way behind where he stood */
  fly({ way, rest }) {
    this.hold();
    ++this.turn;
    const { own, now, f, D, line, fx, cam } = this, from = structuredClone(now), o = this.driven, jx = way.dot(line.z), far = 0.55 + own.give * 0.9, air = 430, high = 0.2 + own.give * 0.5, T = 1000;
    this.square();
    const back = track([[0, 0], [42, 0.8], [120, 1], [air, 0.5], [air + 120, -0.15], [T, 0]]), nod = track([[0, 0], [38, 0.45], [170, -1], [air, 0.6], [air + 70, -0.5], [air + 260, 0.1], [T, 0]]), fling = track([[0, 0], [45, 0.3], [180, 1], [air, 0.7], [air + 130, -0.1], [T, 0]]), keep = track([[0, 1], [140, 0]]);
    f.mood("lowered");
    let gone = false, down = false;
    D.thrown = rest;                     // exchange.js lays him there on the way back up to the map
    return (this.over = tween(T, (k) => {
      const t = k * T, flex = {}, b = back(t), n = nod(t), a = fling(t), w = keep(t), u = clamp((t - 30) / air, 0, 1);
      if (!gone && t > 45) { gone = true; f.play("Death01", { fade: 0.16, from: 0.62, speed: 1.0 }); }
      bend(flex, SPINE, -0.6 * b, 0.9 * jx * b, 0);
      bend(flex, HEAD, 0.6 * n, 0.5 * jx * b, 0);
      for (const [o, out] of [["l", 1], ["r", -1]]) { add(flex, `upperarm_${o}`, -0.95 * a, 0, 0.6 * out * a); add(flex, `lowerarm_${o}`, -0.4 * a, 0, 0); }
      if (w > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * w));
      f.flex = k < 1 ? flex : null;
      const on = 1 - smoothstep(t, 40, 170), slid = clamp((t - air) / 380, 0, 1);
      if (f.feet.push) { if (on > 0) this.place({ x: from.x + far * u, y: from.y + high * 4 * u * (1 - u), z: from.z * (1 - u), lean: -0.25 * u, flex }, null, on); else f.feet.push = null; }
      line.put(D, line.len + o * smoothstep(t, 0, 150) + far * u + 0.3 * (1 - (1 - slid) ** 2) - 0.25 * u, line.step + high * 4 * u * (1 - u) + 0.05 * Math.sin(Math.PI * clamp((t - air - 30) / 150, 0, 1)));
      if (!down && u >= 1) { down = true; cam.shake(0.9); for (const z of [-0.3, 0, 0.3]) fx.puff(line.len + o + far + 0.3, z, 1, 9); }
    }));
  }
}
