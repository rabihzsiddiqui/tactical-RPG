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
   jams when it is driven back into his shoulder, and heaves when he throws the other off with it. See bears().
   stock: a blow that hurts him is left to the stock clip, and he does not show that he sees one coming.
   after: something of his own once he has his feet under him again: [bone, which of its three ways, how far, how often, from, to], the times as parts of ms */
const BAR = { twist: 0, l: { upper: [0.6, -0.5, 0.6], fore: [-0.2, 0.4, 1], thumb: [-0.2, 1, 0.2], haft: 0.36 }, r: { upper: [0.5, -0.45, 1.1], fore: [-0.05, 0.12, 1], blade: [-1, 0.45, 0.25], edge: [0.1, -0.2, 1] } };
const UPRIGHT = { upper: [0.55, -1, -0.35], fore: [0.35, 0.35, 0.9], blade: [0.12, 1, -0.25], edge: [0, 0.25, 1] };
const WALL = {
  set: { twist: 0, l: { upper: [0.2, -0.8, 0.8], fore: [-1, 0.45, 0.35], thumb: [0, 1, -0.1] }, r: UPRIGHT },
  jams: { twist: 0.1, l: { upper: [0.32, -1, 0.35], fore: [-0.95, 0.6, 0.38], thumb: [0, 1, -0.2] }, r: UPRIGHT },
  heaves: { twist: -0.25, l: { upper: [0.1, -0.3, 1], fore: [-0.9, 0.16, 0.8], thumb: [0, 1, -0.02] }, r: { ...UPRIGHT, upper: [0.6, -1, -0.6], blade: [0.2, 1, -0.4] } },
};
const WAYS = {
  // the one who does take it as the stock clip has it, hardly troubled. See jolt()
  kaelen: { stock: true, give: 0.36, sink: 0.12 },
  // it stops against him. Only his shoulders give, and then he rolls his neck
  garrick: { feet: "slide", give: 0.2, sink: 0.16, ms: 1000, back: 0.75, turn: 0.9, head: 0.95, fold: 0.85, arms: [0.4, 0.8], wary: 0.7, after: ["neck_01", 2, 0.2, 1, 0.5, 1] },
  bram: { feet: "slide", give: 0.27, sink: 0.16, ms: 960, back: 0.65, turn: 0.75, head: 0.85, fold: 0.9, arms: [0.35, 0.3], clear: 0.2, wary: 1, level: 0.75, wall: WALL },
  nessa: { feet: "skip", give: 0.46, sink: 0.12, ms: 940, back: 0.95, turn: 1.1, head: 1, fold: 0.85, arms: [0.8, 0.5], wary: 1 },
  // she is thrown round by it, and it takes her a while
  ilya: { feet: "step", give: 0.44, sink: 0.13, ms: 1080, back: 1, turn: 1.4, head: 1.15, fold: 1, arms: [0.95, 0.4], wary: 0.9 },
  mira: { feet: "step", give: 0.42, sink: 0.15, ms: 1100, back: 0.95, turn: 1.1, head: 1.1, fold: 1.25, arms: [0.35, 0.9], wary: 1.2 },
  // he stumbles, and shakes his helmet straight
  soldier: { feet: "step", give: 0.4, sink: 0.17, ms: 1040, back: 0.9, turn: 0.95, head: 1.2, fold: 1.1, arms: [0.5, 0.6], wary: 1.15, rests: { upperarm_r: [0, 0, -0.45], lowerarm_r: [-0.6, -0.3, 0.2], hand_r: [-0.5, 0, 0.4] }, after: ["neck_01", 1, 0.2, 2, 0.52, 0.9] },
  sniper: { feet: "skip", give: 0.4, sink: 0.15, ms: 940, back: 0.8, turn: 1.1, head: 0.7, fold: 0.9, arms: [0.7, 0.4], wary: 0.45 },
  // his head flies round, and comes back slowly, tilted, as if it had been a joke
  mercenary: { feet: "step", give: 0.38, sink: 0.1, ms: 1040, back: 1.15, turn: 1.3, head: 1.4, fold: 0.45, arms: [0.55, 0.9], wary: 0.4, after: ["neck_01", 2, 0.16, 0.5, 0.45, 1] },
  doran: { feet: "slide", give: 0.26, sink: 0.17, ms: 1000, back: 0.8, turn: 0.9, head: 1, fold: 0.95, arms: [0.2, 0.4], wary: 0.9, after: ["neck_01", 1, 0.2, 2, 0.5, 0.88], bar: BAR },
  // all belly: he folds up over it, and rocks
  brigand: { feet: "slide", give: 0.22, sink: 0.18, ms: 1060, back: 0.6, turn: 0.7, head: 1, fold: 1.5, arms: [0.55, 0.8], clear: 0.3, wary: 0.5, after: ["spine_02", 2, 0.07, 1.5, 0.45, 1] },
  // light as he is, he is flung, and is up again in a scramble
  brigand2: { feet: "skip", give: 0.54, sink: 0.24, ms: 960, back: 1.2, turn: 1.3, head: 1.3, fold: 1.4, arms: [0.8, 1.1], wary: 1.2 },
};
const REELS = 0.042;           // how far he has gone with the blow when the picture stands still on it, seconds
const SHIELD = 0.22;           // how far up he brings his shield, over what the clip does, radians
const NEAR = 3.4;              // the two of them stand closer than this if the other one has come up to him, metres
const SEES = 250;              // how long before it lands he sees it coming, at the most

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
    this.stops = this.own.stock ? 0 : REELS * 1000;      // how long after it has landed the picture stands still on it, ms
  }

  /* how far aside each foot goes when he goes that far, the hind one and then the front one. The front one is home again first, so the hind
     one hardly goes along when that is toward it, or he would stand there with his legs crossed. a, b: how much of it is theirs otherwise */
  astride(side, a, b) { const { prints, hind } = this; return side * (prints[hind].z - prints[1 - hind].z) < 0 ? [0.15 * side, side] : [a * side, b * side]; }

  /* his weapon held away from his legs, see clear in WAYS. k: how much of it, from 0 to 1 */
  apart(flex, k) { const { own, f } = this, left = f.weapon.parent === f.bones.hand_l; if (own.clear) add(flex, left ? "upperarm_l" : "upperarm_r", 0, 0, (left ? 1 : -1) * own.clear * k); }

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

  /* it has landed. way: which way the weapon was going, in the world. force: how hard, against a sword. For a blow that kills him see fall() */
  hurt(how) { if (this.own.stock) this.jolt(how); else this.reel(how); }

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
  recover() { if (this.jolted) { this.jolted = false; this.f.idle(0.35); this.shove(this.line.len, 430); } }
  shove(x, ms) { const { line, D } = this, from = line.local(this.f.root.position); return tween(ms, (k) => { const e = easeOutCubic(k); line.put(D, lerp(from.x, x, e), line.step, lerp(from.z, 0, e)); }); }

  reel({ way, crit = false, force = 1 }) {
    this.hold();
    const mine = ++this.turn, { own, now, f, fx, line, hind } = this, fore = 1 - hind, from = structuredClone(now), was = this.feet ?? [], o = this.driven;
    this.square();
    /* the blow, as he feels it: partly straight at him, partly the way the edge was going */
    const j = V(way.dot(line.z), way.y, -way.dot(line.x)).multiplyScalar(0.62).add(V(0, 0, -0.62)); j.normalize();
    const much = (crit ? 1.5 : 1) * force, give = Math.min(own.give * force * (crit ? 1.75 : 1) * (own.feet === "slide" && crit ? 1.25 : 1), Math.max(0.05, this.free - o) / 1.35), T = own.ms * (crit ? 1.32 : 1), down = own.sink * (crit ? 1.75 : 1) * (1 + 0.6 * Math.max(0, -j.y)), side = 0.16 * j.x * much, [far, near] = this.astride(side, 1.2, 0.7);
    const s = T / 1000, light = own.feet === "skip", slides = own.feet === "slide";
    const low = 0.44 + (crit ? 0.06 : 0);                // when he begins to come up out of it, as a part of T
    const x = track([[0, from.x], [45, o + give * 0.22 + (from.x - o) * 0.5], [170 * s, o + give * 0.82], [330 * s, o + give], [low * T, o + give * 0.98], [0.72 * T, (o + give) * 0.42], [T, 0]]);
    const y = track([[0, from.y], [70, 0.035 * j.y + (light ? 0.05 : 0.012)], [280 * s, -down], [low * T, -down * 0.92], [0.7 * T, -down * 0.4], [T, 0]]);
    const z = track([[0, from.z], [200 * s, from.z + side], [low * T, from.z + side * 0.9], [T, 0]]);
    const lean = track([[0, from.lean], [80, -0.14 * own.back * much], [300 * s, 0.1 * own.fold * much], [T * 0.9, 0]]);
    // out and back, and then over the other way: his back, his head after it, and his arms last
    const back = track([[0, 0], [42, 0.8], [100 * s, 1], [320 * s, -0.8 * own.fold], [low * T, -0.62 * own.fold], [0.8 * T, 0.06], [T, 0]]);
    const round = track([[0, 0], [42, 0.75], [130 * s, 1], [340 * s, 0.6], [low * T, 0.42], [0.82 * T, -0.04], [T, 0]]);
    const nod = track([[0, 0], [38, 0.45], [150 * s, -1], [350 * s, 0.75], [low * T, 0.5], [0.72 * T, -0.1], [T, 0]]);
    const spun = track([[0, 0], [38, -0.25], [160 * s, 1], [330 * s, 0.7], [0.7 * T, -0.05], [T, 0]]);
    const fling = track([[0, 0], [45, 0.35], [150 * s, 1], [340 * s, -0.35], [low * T, -0.12], [0.75 * T, 0.05], [T, 0]]), lash = track([[0, 0], [60, 0.15], [210 * s, 1], [390 * s, -0.45], [0.62 * T, 0.1], [T, 0]]);
    const keep = track([[0, 1], [140, 0]]);             // what is left of how he stood when it came
    const B = [(-0.55 * j.y + 0.95 * j.z) * 0.42 * own.back * much, 0.75 * j.x * own.turn * much, -0.4 * j.x * own.turn * much], H = [0.5 * own.head * much, 0.75 * j.x * own.head * much, -0.3 * j.x * own.head * much];
    /* his feet. What he is driven back he walks up again, the front foot first */
    const up = low * T, g = give, aside = from.z, one = 0.42 * (T - up) + up, mid = up + 0.3 * (T - up), end = 0.94 * T, feet = [];
    feet[hind] = course(slides ? [[30, 330 * s, o + g, aside + far, 0, 0], [mid, end, 0, 0, 0.05, 0.3]]
      : [[light ? 10 : 35, 235 * s, o + g * 1.12 + 0.06, aside + far, light ? 0.13 : 0.09, 0.4], ...(crit ? [[235 * s, 420 * s, o + g * 1.25 + 0.06, aside + far, 0, 0]] : []), [mid, end, 0, 0, 0.08, 0.35]], was[hind]);
    feet[fore] = course(slides ? [[30, 350 * s, o + g * 0.95, aside + near, 0, 0], [up, one + 60, 0, 0, 0.05, 0.2]]
      : light ? [[25, 300 * s, o + g * 0.86, aside + near, 0.16, 0.5], [up, one + 60, 0, 0, 0.09, 0.2]] : [[90 * s, 370 * s, o + g * 0.66, aside + near, 0.012, 0.55], [up, one + 60, 0, 0, 0.08, 0.2]], was[fore]);
    const at = [{}, {}], dust = [[slides ? 60 : 235 * s, hind, crit ? 16 : 9], ...(crit || slides ? [[180 * s, hind, 7], [280 * s, fore, 7]] : [[300 * s, fore, 5]])];
    const { after } = own, left = f.weapon.parent === f.bones.hand_l;
    let opened = false;
    const posed = f.pose.on ? f.pose : null;      // he was still behind his shield from the one before
    f.mood("lowered");
    this.went = o + give;
    return (this.over = tween(T, (k) => {
      if (mine !== this.turn) return;
      if (posed) f.pose = { ...posed, on: posed.on * (1 - smoothstep(k * T, 0, 160)) };
      const t = this.lapse(k * T, low * T), flex = {}, b = back(t), r = round(t), n = nod(t), q = spun(t), a = fling(t), l = lash(t), w = keep(t);
      if (!opened && t > low * T) { opened = true; f.mood("fierce"); }      // his eyes were shut, and now he is angry
      bend(flex, SPINE, B[0] * b, B[1] * r, B[2] * r);
      bend(flex, HEAD, H[0] * n, H[1] * q, H[2] * q);
      const [armed, bare] = own.arms, [L, R] = left ? [armed, bare] : [bare, armed];
      for (const [o, much1, out] of [["l", L * much, 1], ["r", R * much, -1]]) {
        add(flex, `clavicle_${o}`, 0, 0, 0.1 * out * a * much1);
        add(flex, `upperarm_${o}`, -0.7 * a * much1, 0.3 * j.x * a * much1, 0.42 * out * Math.max(-0.2, a) * much1);
        add(flex, `lowerarm_${o}`, -0.5 * l * much1, 0, 0);
        add(flex, `hand_${o}`, -0.22 * l * much1, 0, 0);
      }
      this.apart(flex, Math.min(1, Math.max(0, -y(t)) / own.sink));
      if (own.level) add(flex, `hand_${left ? "l" : "r"}`, -own.level * (B[0] * b + lean(t) - (0.7 * a + 0.72 * l) * armed * much), 0, 0);
      if (after) { const [bone, i, far, often, a0, a1] = after, u = (k - a0) / (a1 - a0); if (u > 0 && u < 1) { const v = [0, 0, 0]; v[i] = far * Math.sin(u * often * Math.PI * 2) * Math.sin(u * Math.PI); add(flex, bone, ...v); } }
      if (w > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * w));
      Object.assign(now, { x: x(t), y: y(t), z: z(t), lean: lean(t), flex });
      this.place(now, feet.map((go, i) => go(t, at[i])), 1 - smoothstep(k, 0.8, 1));
      while (dust.length && t > dust[0][0]) { const [, i, n1] = dust.shift(), p = this.prints[i]; fx.puff(p.x + at[i].x, p.z + at[i].z, 1, n1); }
      if (k === 1) { this.release(); f.mood("calm"); }
    }));
  }

  /* he means to stop it: his shield, or his weapon, is up before it is there, and he is down behind it with his chin on his chest and his
     weight forward into it. The clip has his arms, and this the rest of him. ms: how long it is until it is there */
  guard(ms) {
    this.hold();
    const mine = ++this.turn, { own, now, f } = this, from = structuredClone(now), down = 0.09 + own.sink * 0.4, was = this.feet, stands = was?.map((p) => ({ ...p })) ?? null, o = this.driven;
    this.square();
    const wall = own.wall && tracks([[0, f.pose.on ? { twist: f.pose.twist, l: f.pose.l, r: f.pose.r } : own.wall.set], [1, own.wall.set]]), had = own.wall ? f.pose.on : 0;
    if (own.wall) f.idle(0.1); else if (f.shield) f.play("Shield_OneShot", { fade: 0.07, from: 0.06 }); else if (!own.bar) f.play("Sword_Block", { fade: 0.07 });
    f.mood("fierce");
    return tween(ms, (k) => {
      if (mine !== this.turn) return;
      const e = 1 - (1 - k) ** 2, flex = {};
      bend(flex, SPINE, 0.2 * e, 0, 0); bend(flex, HEAD, 0.08 * e, 0, 0);
      if (wall) f.pose = { ...wall(e), on: lerp(had, 1, e) }; else if (f.shield) add(flex, "upperarm_l", -SHIELD * e, 0, 0);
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
      else if (!lowered && t > 400) { lowered = true; f.idle(0.35); }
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

  /* The same behind a great shield. The blow jams it into his shoulder and drives all of him back with his heels dug in, and he sinks down under it. Then it
     is his turn: he puts his foot down ahead of him, and throws the other off with the whole of his weight behind the shield. Against what came from
     far off he only stands */
  bears({ way, force }) {
    this.hold();
    const mine = ++this.turn, { own: { give, sink, wall }, now, f, cam, hind, line } = this, fore = 1 - hind, from = structuredClone(now), was = this.feet ?? [], o = this.driven, near = line.len < NEAR;
    const T = near ? 1080 : 900, jx = way.dot(line.z), g = Math.min((0.3 + 0.5 * give) * force, Math.max(0.05, this.free - o)), down = 0.17 + sink * 0.5, held = { twist: f.pose.twist ?? 0, l: f.pose.l ?? wall.set.l, r: f.pose.r ?? wall.set.r }, on = near ? 0.18 : 0.98;      // on: where he is once he has thrown him off, as a part of how far he was driven
    const HIT = 60, HEAVE = 330, THERE = 440;
    const x = track([[0, from.x], [HIT, o + g * 0.45], [220, o + g], [HEAVE - 20, o + g * 1.04], [THERE, o + g * on], [THERE + 110, o + g * on * 0.9], [T, 0]]), z = track([[0, from.z], [T, 0]]);
    const y = track([[0, from.y], [130, -down], [HEAVE, -down * 1.05], [THERE - 30, near ? -down * 0.5 : -down * 0.8], [THERE + 60, near ? -down * 0.85 : -down * 0.6], [T, 0]]), lean = track([[0, from.lean], [HIT, -0.12], [230, -0.02], [HEAVE, 0.03], [THERE, near ? 0.24 : 0.05], [THERE + 120, near ? 0.18 : 0.02], [T, 0]]);
    const pose = tracks([[0, held], [HIT, wall.jams], [HEAVE - 30, wall.jams], [THERE, near ? wall.heaves : wall.set], [THERE + 100, near ? wall.heaves : wall.set], [T, wall.set]]);
    const jar = track([[0, 0], [HIT - 10, 1], [220, 0.15], [HEAVE, 0.3], [THERE, near ? -0.9 : 0], [THERE + 110, near ? -0.7 : 0], [T * 0.9, 0]]), nods = track([[0, 0], [45, -0.3], [120, 1], [260, 0.1], [T, 0]]), keep = track([[0, 1], [160, 0]]), feet = [], at = [{}, {}];
    feet[hind] = course([[15, 260, o + g, 0, 0, 0.12], [THERE + 170, THERE + 400, 0, 0, 0.05, 0.3]], was[hind]);
    feet[fore] = course([[15, 240, o + g * 0.96, 0, 0, 0], ...(near ? [[HEAVE - 10, THERE, 0, 0, 0.17, 0.05]] : [[520, 740, 0, 0, 0.05, 0.2]])], was[fore]);
    const once = [[30, () => this.dust(hind, at, 14)], [90, () => this.dust(fore, at, 9)], [170, () => this.dust(hind, at, 10)], ...(near ? [[THERE, () => { this.dust(fore, at, 16, -1); cam.shake(0.55); }]] : [])];
    this.went = o + g;
    return (this.over = tween(T, (k) => {
      if (mine !== this.turn) return;
      const t = this.lapse(k * T, HEAVE - 40), flex = {}, a = jar(t), n = nods(t), w = keep(t);
      f.pose = { ...pose(t), on: 1 - smoothstep(t, T - 380, T - 20) };
      bend(flex, SPINE, -0.3 * a, 0.25 * jx * Math.max(0, a) + 0.3 * Math.min(0, a), 0);
      bend(flex, HEAD, 0.22 * n + 0.12 * Math.min(0, a), -0.2 * jx * Math.max(0, a) - 0.25 * Math.min(0, a), 0);
      if (w > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * w));
      Object.assign(now, { x: x(t), y: y(t), z: z(t), lean: lean(t), flex });
      this.place(now, feet.map((go, i) => go(t, at[i])), 1 - smoothstep(k, 0.84, 1));
      while (once.length && t > once[0][0]) once.shift()[1]();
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
    let dash = go.dash;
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
