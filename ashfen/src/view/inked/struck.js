/* the other one: whoever a blow is meant for, from the moment he sees it
   coming until he stands as he did before.

   The stock clips for this are a third of a second long and hardly move him,
   so nothing of what is here is a clip. His stance goes on underneath, and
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
import { track } from "../../remake/track.js";
import { tween } from "../anim.js";

const { lerp, smoothstep, clamp } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* feet: how he keeps on them. "step": the hind foot goes back and catches him, the front one is dragged after it. "slide": he is too
   heavy for that, or too stubborn, and is driven over the floor as he stands. "skip": off the ground with both, and down on the hind one.
   give: how far he is driven back, metres. sink: how far down into his knees. ms: until he stands again. back, turn and head: how much of
   the blow goes into bending his back, turning him round and throwing his head. fold: how far he doubles up over it afterwards.
   arms: how far they are flung, the one with the weapon and the other.
   wary: how much he shows that he sees it coming. duck: how far he leans out of the way of what he slips.
   after: something of his own once he has his feet under him again: [bone, which of its three ways, how far, how often, from, to], the times as parts of ms */
const WAYS = {
  // hardly troubled: he turns with it, and has his eyes on the other again at once
  kaelen: { feet: "step", give: 0.36, sink: 0.12, ms: 920, back: 0.8, turn: 1.25, head: 0.8, fold: 0.75, arms: [0.45, 0.9], wary: 0.55, duck: 1 },
  // it stops against him. Only his shoulders give, and then he rolls his neck
  garrick: { feet: "slide", give: 0.15, sink: 0.13, ms: 1000, back: 0.55, turn: 0.7, head: 0.75, fold: 0.7, arms: [0.3, 0.6], wary: 0.7, duck: 0.7, after: ["neck_01", 2, 0.2, 1, 0.5, 1] },
  bram: { feet: "slide", give: 0.27, sink: 0.16, ms: 960, back: 0.65, turn: 0.75, head: 0.85, fold: 0.9, arms: [0.35, 0.3], wary: 1, duck: 0.7 },
  nessa: { feet: "skip", give: 0.46, sink: 0.12, ms: 940, back: 0.95, turn: 1.1, head: 1, fold: 0.85, arms: [0.8, 0.5], wary: 1, duck: 1.2 },
  // she is thrown round by it, and it takes her a while
  ilya: { feet: "step", give: 0.44, sink: 0.13, ms: 1080, back: 1, turn: 1.4, head: 1.15, fold: 1, arms: [0.95, 0.4], wary: 0.9, duck: 1.1 },
  mira: { feet: "step", give: 0.42, sink: 0.15, ms: 1100, back: 0.95, turn: 1.1, head: 1.1, fold: 1.25, arms: [0.35, 0.9], wary: 1.2, duck: 1 },
  // he stumbles, and shakes his helmet straight
  soldier: { feet: "step", give: 0.4, sink: 0.17, ms: 1040, back: 0.9, turn: 0.95, head: 1.2, fold: 1.1, arms: [0.5, 0.6], wary: 1.15, duck: 0.9, after: ["neck_01", 1, 0.2, 2, 0.52, 0.9] },
  sniper: { feet: "skip", give: 0.4, sink: 0.15, ms: 940, back: 0.8, turn: 1.1, head: 0.7, fold: 0.9, arms: [0.7, 0.4], wary: 0.45, duck: 1 },
  // his head flies round, and comes back slowly, tilted, as if it had been a joke
  mercenary: { feet: "step", give: 0.38, sink: 0.1, ms: 1040, back: 1.15, turn: 1.3, head: 1.4, fold: 0.45, arms: [0.55, 0.9], wary: 0.4, duck: 1.2, after: ["neck_01", 2, 0.16, 0.5, 0.45, 1] },
  doran: { feet: "slide", give: 0.26, sink: 0.17, ms: 1000, back: 0.8, turn: 0.9, head: 1, fold: 0.95, arms: [0.5, 0.75], wary: 0.9, duck: 0.8, after: ["neck_01", 1, 0.2, 2, 0.5, 0.88] },
  // all belly: he folds up over it, and rocks
  brigand: { feet: "slide", give: 0.22, sink: 0.18, ms: 1060, back: 0.6, turn: 0.7, head: 1, fold: 1.5, arms: [0.55, 0.8], wary: 0.5, duck: 0.7, after: ["spine_02", 2, 0.07, 1.5, 0.45, 1] },
  // light as he is, he is flung, and is up again in a scramble
  brigand2: { feet: "skip", give: 0.54, sink: 0.24, ms: 960, back: 1.2, turn: 1.3, head: 1.3, fold: 1.4, arms: [0.8, 1.1], wary: 1.2, duck: 1.2 },
};
const REELS = 0.042;           // how far he has gone with the blow when the picture stands still on it, seconds
const SEES = 250;              // how long before it lands he sees it coming, at the most
export const STOPS = REELS * 1000;

const SPINE = [["spine_01", 0.3], ["spine_02", 0.3], ["spine_03", 0.4]], HEAD = [["neck_01", 0.55], ["Head", 0.45]];
const add = (flex, bone, x, y, z) => { const v = (flex[bone] ??= [0, 0, 0]); v[0] += x; v[1] += y; v[2] += z; };

/* where a foot goes: from where it stands through some moves, each [from, until, how far back, how far to his left, how high, how far up on its toes].
   One that is not lifted slides, and slows down as it does */
const course = (moves) => (t, out) => {
  out.x = out.z = out.y = out.tip = 0;
  for (const [t0, t1, x, z, high, tip] of moves) {
    if (t <= t0) break;
    const k = Math.min(1, (t - t0) / (t1 - t0)), e = high ? k * k * (3 - 2 * k) : 1 - (1 - k) * (1 - k);
    out.x = lerp(out.x, x, e); out.z = lerp(out.z, z, e);
    const up = Math.sin(Math.PI * k);
    out.y = high * up; out.tip = tip * up;
  }
  return out;
};

export class Struck {
  constructor({ fx, cam }, line, D) {
    Object.assign(this, { fx, cam, line, D, f: D.fighter, own: WAYS[D.key] });
    this.now = { x: 0, y: 0, z: 0, lean: 0, flex: {} };
    this.turn = 0;                       // each thing he does takes over from the one before it
    this.over = Promise.resolve();
  }

  /* his hips and his feet are his own from here on, and not the clip's */
  hold() {
    const { f, line } = this;
    if (f.feet.push) return;
    this.world = f.feet.mark(); this.prints = this.world.map((p) => line.local(p));
    f.feet.push.like = [0, 0];
    this.hips = line.local(f.feet.push.hip);
    this.hind = this.prints[0].x > this.prints[1].x ? 0 : 1;
  }
  /* and are given back */
  release() { this.f.feet.push = null; this.f.flex = null; this.now = { x: 0, y: 0, z: 0, lean: 0, flex: {} }; }

  /* puts him where he is by now. feet: where each of them is from its print, left then right */
  place({ x, y, z, lean, flex }, feet, on = 1) {
    const { f, line, world, prints, hips } = this, { push } = f.feet;
    push.hip.copy(line.world(hips.x + x, hips.y + y, hips.z + z));
    push.lean = lean; push.on = on;
    if (feet) feet.forEach((at, i) => { const p = prints[i]; world[i].copy(line.world(p.x + at.x, p.y + at.y, p.z + at.z)); push.tip[i] = at.tip; });
    f.flex = flex;
  }

  /* he has seen it: his weight goes onto the hind leg, his knees give and his hands come up. ms: how long it is until it is there */
  wary(ms) {
    const mine = ++this.turn, { own } = this, w = own.wary * 1.5, long = Math.min(SEES, ms), wait = ms - long;
    return tween(ms, (k) => {
      if (mine !== this.turn) return;
      const t = k * ms - wait;
      if (t < 0) return;
      this.hold();
      const e = smoothstep(t, 0, long * 0.85), flex = {};
      for (const [b, share] of SPINE) add(flex, b, 0.16 * w * e * share, 0, 0);
      for (const [b, share] of HEAD) add(flex, b, -0.1 * w * e * share, 0, 0);
      add(flex, "upperarm_l", -0.22 * w * e, 0, 0.1 * w * e); add(flex, "upperarm_r", -0.16 * w * e, 0, -0.08 * w * e); add(flex, "lowerarm_l", -0.2 * w * e, 0, 0);
      this.now = { x: 0.07 * w * e, y: -0.065 * w * e, z: 0, lean: 0.05 * w * e, flex };
      this.place(this.now, null);
    });
  }

  /* it has landed. way: which way the weapon was going, in the world. For a blow that kills him see fall() */
  reel({ way, crit = false }) {
    this.hold();
    const mine = ++this.turn, { own, now, f, fx, line, hind } = this, fore = 1 - hind, from = structuredClone(now);
    /* the blow, as he feels it: partly straight at him, partly the way the edge was going */
    const j = V(way.dot(line.z), way.y, -way.dot(line.x)).multiplyScalar(0.62).add(V(0, 0, -0.62)); j.normalize();
    const much = crit ? 1.5 : 1, give = own.give * (crit ? 1.75 : 1) * (own.feet === "slide" && crit ? 1.25 : 1), T = own.ms * (crit ? 1.32 : 1), down = own.sink * (crit ? 1.75 : 1) * (1 + 0.6 * Math.max(0, -j.y)), side = 0.16 * j.x * much;
    const s = T / 1000, light = own.feet === "skip", slides = own.feet === "slide";
    const low = 0.44 + (crit ? 0.06 : 0);                // when he begins to come up out of it, as a part of T
    const x = track([[0, from.x], [45, give * 0.22 + from.x * 0.5], [170 * s, give * 0.82], [330 * s, give], [low * T, give * 0.98], [0.72 * T, give * 0.42], [T, 0]]);
    const y = track([[0, from.y], [70, 0.035 * j.y + (light ? 0.05 : 0.012)], [280 * s, -down], [low * T, -down * 0.92], [0.7 * T, -down * 0.4], [T, 0]]);
    const z = track([[0, 0], [200 * s, side], [low * T, side * 0.9], [T, 0]]);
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
    const up = low * T, g = give, one = 0.42 * (T - up) + up, mid = up + 0.3 * (T - up), end = 0.94 * T, feet = [];
    feet[hind] = course(slides ? [[30, 330 * s, g, side, 0, 0], [mid, end, 0, 0, 0.05, 0.3]]
      : [[light ? 10 : 35, 235 * s, g * 1.12 + 0.06, side * 1.2, light ? 0.13 : 0.09, 0.4], ...(crit ? [[235 * s, 420 * s, g * 1.25 + 0.06, side * 1.2, 0, 0]] : []), [mid, end, 0, 0, 0.08, 0.35]]);
    feet[fore] = course(slides ? [[30, 350 * s, g * 0.95, side, 0, 0], [up, one + 60, 0, 0, 0.05, 0.2]]
      : light ? [[25, 300 * s, g * 0.86, side, 0.16, 0.5], [up, one + 60, 0, 0, 0.09, 0.2]] : [[90 * s, 370 * s, g * 0.66, side * 0.7, 0.012, 0.55], [up, one + 60, 0, 0, 0.08, 0.2]]);
    const at = [{}, {}], dust = [[slides ? 60 : 235 * s, hind, crit ? 16 : 9], ...(crit || slides ? [[180 * s, hind, 7], [280 * s, fore, 7]] : [[300 * s, fore, 5]])];
    const { after } = own;
    let opened = false;
    f.mood("lowered");
    return (this.over = tween(T, (k) => {
      if (mine !== this.turn) return;
      const t = k * T, flex = {}, b = back(t), r = round(t), n = nod(t), q = spun(t), a = fling(t), l = lash(t), w = keep(t);
      if (!opened && t > low * T) { opened = true; f.mood("fierce"); }      // his eyes were shut, and now he is angry
      for (const [bone, share] of SPINE) add(flex, bone, B[0] * b * share, B[1] * r * share, B[2] * r * share);
      for (const [bone, share] of HEAD) add(flex, bone, H[0] * n * share, H[1] * q * share, H[2] * q * share);
      const [armed, bare] = own.arms, [L, R] = f.weapon.parent === f.bones.hand_l ? [armed, bare] : [bare, armed];
      for (const [o, much1, out] of [["l", L * much, 1], ["r", R * much, -1]]) {
        add(flex, `clavicle_${o}`, 0, 0, 0.1 * out * a * much1);
        add(flex, `upperarm_${o}`, -0.7 * a * much1, 0.3 * j.x * a * much1, 0.42 * out * Math.max(-0.2, a) * much1);
        add(flex, `lowerarm_${o}`, -0.5 * l * much1, 0, 0);
        add(flex, `hand_${o}`, -0.22 * l * much1, 0, 0);
      }
      if (after) { const [bone, i, far, often, a0, a1] = after, u = (k - a0) / (a1 - a0); if (u > 0 && u < 1) { const v = [0, 0, 0]; v[i] = far * Math.sin(u * often * Math.PI * 2) * Math.sin(u * Math.PI); add(flex, bone, ...v); } }
      if (w > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * w));
      Object.assign(now, { x: x(t), y: y(t), z: z(t), lean: lean(t), flex });
      this.place(now, feet.map((go, i) => go(t, at[i])), 1 - smoothstep(k, 0.8, 1));
      while (dust.length && t > dust[0][0]) { const [, i, n1] = dust.shift(), p = this.prints[i]; fx.puff(p.x + at[i].x, p.z + at[i].z, 1, n1); }
      if (k === 1) { this.release(); f.mood("calm"); }
    }));
  }

  /* he has turned it aside, on his weapon or his shield. A clip has his arms by now, and this is the rest of him: it still drives
     him back over the floor, with his weight in his knees, and he walks up again. way as in reel() */
  parry({ way }) {
    this.hold();
    const mine = ++this.turn, { own, now, f, fx, hind } = this, fore = 1 - hind, from = structuredClone(now), T = 760, jx = way.dot(this.line.z), g = 0.2 + 0.3 * own.give, down = 0.1 + own.sink * 0.35;
    const x = track([[0, from.x], [60, g * 0.35], [260, g], [400, g * 0.97], [T, 0]]), y = track([[0, from.y], [150, -down], [380, -down * 0.8], [T, 0]]), lean = track([[0, from.lean], [70, -0.06], [280, 0.1], [T, 0]]);
    const jar = track([[0, 0], [50, 1], [230, -0.55], [420, -0.2], [T, 0]]), keep = track([[0, 1], [160, 0]]), feet = [], at = [{}, {}], dust = [[60, hind], [130, fore], [210, hind]];
    feet[hind] = course([[20, 290, g, 0, 0, 0], [500, 720, 0, 0, 0.05, 0.3]]); feet[fore] = course([[20, 270, g * 0.96, 0, 0, 0], [380, 570, 0, 0, 0.05, 0.2]]);
    f.mood("fierce");
    return (this.over = tween(T, (k) => {
      if (mine !== this.turn) return;
      const t = k * T, flex = {}, a = jar(t), w = keep(t);
      for (const [bone, share] of SPINE) add(flex, bone, -0.26 * a * share, 0.3 * jx * a * share, 0);
      for (const [bone, share] of HEAD) add(flex, bone, 0.24 * a * share, -0.2 * jx * a * share, 0);
      if (w > 0) for (const bone in from.flex) if (!/arm|hand/.test(bone)) add(flex, bone, ...from.flex[bone].map((v) => v * w));
      Object.assign(now, { x: x(t), y: y(t), z: 0, lean: lean(t), flex });
      this.place(now, feet.map((go, i) => go(t, at[i])), 1 - smoothstep(k, 0.78, 1));
      while (dust.length && t > dust[0][0]) { const [, i] = dust.shift(), p = this.prints[i]; fx.puff(p.x + at[i].x, p.z + at[i].z, 1, 6); }
      if (k === 1) { this.release(); f.mood("calm"); }
    }));
  }

  /* he is out of its way before it lands: off both feet, back and aside, his chest and his head drawn away from the edge as it
     goes by, and then up again on the balls of his feet. lead: how long before that he begins, in ms. aside: to which side of him, 1 or -1 */
  slip({ lead, aside }) {
    this.hold();
    const mine = ++this.turn, { own, now, f, fx, hind } = this, fore = 1 - hind, from = structuredClone(now), T = 980, g = 0.66, side = 0.2 * aside, w = own.duck, by = lead + 40;
    const x = track([[0, from.x], [60, 0.1], [by, g * 0.66], [by + 150, g], [by + 260, g], [T, 0]]), y = track([[0, from.y], [50, -0.1], [by - 20, -0.02], [by + 170, -0.17], [by + 280, -0.13], [T, 0]]);
    const z = track([[0, 0], [by + 60, side], [by + 260, side], [T, 0]]), lean = track([[0, from.lean], [70, 0.08], [by, -0.2 * w], [by + 240, 0.05], [T, 0]]);
    const away = track([[0, 0], [60, -0.25], [by, 1], [by + 90, 0.95], [by + 300, -0.3], [T - 120, 0]]), later = track([[0, 0], [90, -0.2], [by + 50, 1], [by + 330, -0.25], [T - 80, 0]]), keep = track([[0, 1], [120, 0]]), feet = [], at = [{}, {}];
    feet[hind] = course([[45, by + 60, g * 1.08, side * 1.2, 0.13, 0.5], [by + 480, T - 60, 0, 0, 0.09, 0.4]]);
    feet[fore] = course([[70, by + 120, g * 0.9, side, 0.19, 0.6], [by + 290, by + 500, 0, 0, 0.09, 0.3]]);
    const dust = [[50, hind, -1, 8], [by + 60, hind, 1, 7], [by + 120, fore, 1, 5]];
    return (this.over = tween(T, (k) => {
      if (mine !== this.turn) return;
      const t = k * T, flex = {}, a = away(t) * w, l = later(t) * w, q = keep(t);
      for (const [bone, share] of SPINE) add(flex, bone, -0.5 * a * share, 0.35 * aside * a * share, -0.3 * aside * a * share);
      for (const [bone, share] of HEAD) add(flex, bone, 0.2 * a * share, -0.3 * aside * a * share, 0.1 * aside * l * share);
      for (const [o, out] of [["l", 1], ["r", -1]]) { add(flex, `upperarm_${o}`, -0.4 * l, 0, 0.42 * out * Math.max(-0.1, l)); add(flex, `lowerarm_${o}`, -0.25 * l, 0, 0); }
      if (q > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * q));
      Object.assign(now, { x: x(t), y: y(t), z: z(t), lean: lean(t), flex });
      this.place(now, feet.map((go, i) => go(t, at[i])), 1 - smoothstep(k, 0.8, 1));
      while (dust.length && t > dust[0][0]) { const [, i, to, n] = dust.shift(), p = this.prints[i]; fx.puff(p.x + at[i].x, p.z + at[i].z, to, n); }
      if (k === 1) this.release();
    }));
  }

  /* it was the last one. He is thrown back over his hind foot, and what holds him up goes out of him while he is still on the
     way. rest: where he is to lie in the end, against where he stood, in metres */
  fall({ way, rest }) {
    this.hold();
    ++this.turn;
    const { own, now, f, D, line, fx, hind } = this, from = structuredClone(now), T = 900, g = 0.3 + own.give * 0.5, jx = way.dot(line.z), up = way.y, at = [{}, {}], feet = [];
    const x = track([[0, from.x], [45, g * 0.3], [240, g], [420, g * 1.1]]), y = track([[0, from.y], [80, 0.03], [420, -0.16]]), lean = track([[0, from.lean], [90, -0.2], [420, -0.1]]);
    const back = track([[0, 0], [42, 0.8], [110, 1], [380, 0.25], [700, 0]]), nod = track([[0, 0], [38, 0.45], [160, -1], [420, 0.35], [800, 0]]), fling = track([[0, 0], [45, 0.3], [170, 1], [480, 0.2], [800, 0]]), keep = track([[0, 1], [140, 0]]);
    feet[hind] = course([[30, 210, g * 1.2, 0, 0.1, 0.4]]); feet[1 - hind] = course([[80, 380, g * 0.8, 0, 0.02, 0.5]]);
    f.mood("lowered");
    let gone = false, down = false;
    return (this.over = tween(T, (k) => {
      const t = k * T, flex = {}, b = back(t), n = nod(t), a = fling(t), w = keep(t);
      if (!gone && t > 170) { gone = true; f.play("Death01", { fade: 0.26, from: 0.3, speed: 1.05 }); }
      for (const [bone, share] of SPINE) add(flex, bone, (-0.5 - 0.2 * up) * b * share, 0.7 * jx * b * share, -0.3 * jx * b * share);
      for (const [bone, share] of HEAD) add(flex, bone, 0.6 * n * share, 0.6 * jx * b * share, 0);
      for (const [o, out] of [["l", 1], ["r", -1]]) { add(flex, `upperarm_${o}`, -0.75 * a, 0, 0.5 * out * a); add(flex, `lowerarm_${o}`, -0.45 * a, 0, 0); }
      if (w > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * w));
      if (t < 460) { Object.assign(now, { x: x(t), y: y(t), z: 0, lean: lean(t), flex }); this.place(now, feet.map((go, i) => go(t, at[i])), 1 - smoothstep(t, 230, 450)); }
      else { if (f.feet.push) f.feet.push = null; f.flex = k < 1 ? flex : null; }
      line.put(D, line.len + rest * smoothstep(t, 260, T), line.step);
      if (!down && t > 640) { down = true; for (const i of [0, 1]) fx.puff(line.len + 0.35, i * 0.4 - 0.2, 1, 9); }
    }));
  }

  /* and if it was a critical one it takes him off his feet altogether. He lands on his back a good way behind where he stood */
  fly({ way, rest }) {
    this.hold();
    ++this.turn;
    const { own, now, f, D, line, fx, cam } = this, from = structuredClone(now), jx = way.dot(line.z), far = 0.55 + own.give * 0.9, air = 430, high = 0.2 + own.give * 0.5, T = 1000;
    const back = track([[0, 0], [42, 0.8], [120, 1], [air, 0.5], [air + 120, -0.15], [T, 0]]), nod = track([[0, 0], [38, 0.45], [170, -1], [air, 0.6], [air + 70, -0.5], [air + 260, 0.1], [T, 0]]), fling = track([[0, 0], [45, 0.3], [180, 1], [air, 0.7], [air + 130, -0.1], [T, 0]]), keep = track([[0, 1], [140, 0]]);
    f.mood("lowered");
    let gone = false, down = false;
    D.rest = rest;                       // exchange.js lays him there on the way back up to the map
    return (this.over = tween(T, (k) => {
      const t = k * T, flex = {}, b = back(t), n = nod(t), a = fling(t), w = keep(t), u = clamp((t - 30) / air, 0, 1);
      if (!gone && t > 45) { gone = true; f.play("Death01", { fade: 0.16, from: 0.62, speed: 1.0 }); }
      for (const [bone, share] of SPINE) add(flex, bone, -0.6 * b * share, 0.9 * jx * b * share, 0);
      for (const [bone, share] of HEAD) add(flex, bone, 0.6 * n * share, 0.5 * jx * b * share, 0);
      for (const [o, out] of [["l", 1], ["r", -1]]) { add(flex, `upperarm_${o}`, -0.95 * a, 0, 0.6 * out * a); add(flex, `lowerarm_${o}`, -0.4 * a, 0, 0); }
      if (w > 0) for (const bone in from.flex) add(flex, bone, ...from.flex[bone].map((v) => v * w));
      f.flex = k < 1 ? flex : null;
      const on = 1 - smoothstep(t, 40, 170), slid = clamp((t - air) / 380, 0, 1);
      if (f.feet.push) { if (on > 0) this.place({ x: from.x + far * u, y: from.y + high * 4 * u * (1 - u), z: 0, lean: -0.25 * u, flex }, null, on); else f.feet.push = null; }
      line.put(D, line.len + far * u + 0.3 * (1 - (1 - slid) ** 2) - 0.25 * u, line.step + high * 4 * u * (1 - u) + 0.05 * Math.sin(Math.PI * clamp((t - air - 30) / 150, 0, 1)));
      if (!down && u >= 1) { down = true; cam.shake(0.9); for (const z of [-0.3, 0, 0.3]) fx.puff(line.len + far + 0.3, z, 1, 9); }
    }));
  }
}
