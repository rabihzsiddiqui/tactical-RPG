/* a body that is moved by hand from the ground up, whatever its clip does with
   its arms. struck.js uses it for whoever a blow lands on, and moves.js for
   whoever stands still to shoot, to throw or to heal, and has to put weight
   behind that. */

import { track, tracks } from "../../remake/track.js";
import * as THREE from "three";

const { clamp, lerp, smoothstep } = THREE.MathUtils;

/* how a bend of his back, or of his neck, is shared out over the bones in it. Bends are in radians: forward, round to his left, over onto his right side */
export const SPINE = [["spine_01", 0.3], ["spine_02", 0.3], ["spine_03", 0.4]], HEAD = [["neck_01", 0.55], ["Head", 0.45]];
export const add = (flex, bone, x, y, z) => { const v = (flex[bone] ??= [0, 0, 0]); v[0] += x; v[1] += y; v[2] += z; };
export const bend = (flex, part, x, y, z) => { for (const [bone, share] of part) add(flex, bone, x * share, y * share, z * share); };

/* a turn round to their left, then ahead, then over to their right; the same from a bend; and a turn as a bend */
const UP = new THREE.Vector3(0, 1, 0), still = new THREE.Quaternion(), line = new THREE.Vector3();
const angled = (left, ahead, over) => new THREE.Quaternion().setFromEuler(new THREE.Euler(ahead, left, over, "YXZ"));
const turning = (x, y, z) => { const l = Math.hypot(x, y, z); return new THREE.Quaternion().setFromAxisAngle(l ? line.set(x, y, z).divideScalar(l) : UP, l); };
const turned = ({ x, y, z, w }) => { const s = Math.hypot(x, y, z) * Math.sign(w || 1), k = Math.abs(s) < 1e-6 ? 0 : 2 * Math.atan2(Math.abs(s), Math.abs(w)) / s; return [x * k, y * k, z * k]; };

/* where a foot goes: from where it stands through some moves, each [from, until, how far back, how far to his left, how high, how far up on its toes].
   One that is not lifted slides, and slows down as it does. was: where it is by then, if that is not on its print */
export const course = (moves, was = null) => (t, out) => {
  out.x = was ? was.x : 0; out.z = was ? was.z : 0; out.y = out.tip = 0;
  for (const [t0, t1, x, z, high, tip] of moves) {
    if (t <= t0) break;
    const k = Math.min(1, (t - t0) / (t1 - t0)), e = high ? k * k * (3 - 2 * k) : 1 - (1 - k) * (1 - k);
    out.x = lerp(out.x, x, e); out.z = lerp(out.z, z, e);
    const up = Math.sin(Math.PI * k);
    out.y = high * up; out.tip = tip * up;
  }
  if (was?.y && t < 90) { out.y += was.y * (1 - t / 90); out.tip += was.tip * (1 - t / 90); }
  return out;
};

/* Where someone who comes down in the stance of a clip has his feet, on the ground that is there. spot: how far along the line his root is, stance: his hips, his left foot and his right one
   from there, [ahead, up, to his right]. The clip knows level ground only: left to itself it draws his feet in under him where the ground is not, as for someone who only stands there, and he would
   go down on his knees. up: the ground under his root, soles: that under each foot, sits: what his hips are to be counted from for a lunge there, rakes: how steep it is under him, radians.
   keeps: whether any of this matters, and he has to be held in that stance until he is on his way home */
const EDGE = 0.08;      // how much higher the ground at his toes is than under his foot where there is a step between the two, metres
export function footing(line, spot, stance) {
  const up = line.rise(Math.max(0, spot)), [, left, right] = stance;
  if (!line.step) return { up, soles: [up, up], sits: up, rakes: 0, keeps: false };
  const soles = [left, right].map(([ahead, , aside]) => { const [ball, toes] = [0, 0.12].map((on) => line.tread(spot + ahead + on, aside)); return toes - ball > EDGE ? toes : ball; });
  const [hind, fore] = left[0] < right[0] ? [0, 1] : [1, 0], rises = soles[fore] - soles[hind];
  return { up, soles, sits: soles[hind] + rises * (rises > 0 ? 0.8 : 0.3), rakes: Math.atan2(rises, Math.abs(right[0] - left[0])), keeps: true };
}

/* how far from his hips in his guard they are when he is worn out, and where his right shoulder is in his guard, from his hips, both from his root. It has to be asked for before a blow is there, for he is taken out of the pose he is in for it */
const stooped = new WeakMap();
export function stoops({ fighter: f, build: { k } }) {
  const known = stooped.get(f);
  if (known?.k === k) return known;
  const { still } = f.feet, at = (bone) => f.root.worldToLocal(f.point(bone)), [[up, shoulder], [low]] = ["Stance", "Worn"].map((clip) => f.during(clip, 0, () => [at("pelvis"), at("upperarm_r")])), found = { k, at: low.sub(up), shoulder: shoulder.sub(up) };
  f.feet.plant(); f.feet.still = still;      // and this frame has yet to be drawn
  stooped.set(f, found);
  return found;
}

/* someone on his feet, whose hips and feet are moved by hand along the line of the fight and not by his clip.
   back: which way along it is behind him, 1 for whoever is struck and -1 for whoever strikes */
export class Rooted {
  constructor(line, unit, back = 1) { const { fighter } = unit; this.unit = unit; this.f = fighter; this.began = 0; this.line = line; this.back = back; this.steep = 0.4; this.feet = null; }   // steep: the highest step he takes, metres. feet: where each of them is from its print, once they have moved

  /* Someone who can hardly stand does not get up into his guard first, neither to strike nor to be struck: whatever he does begins in the way he stands then, see worn.js.
     hunched: how much of him stands like that, from 0 to 1 */
  get hunched() { const { f } = this, act = f.mixer.existingAction(f.clips.Worn); return act?.time > 0 ? act.getEffectiveWeight() : 0; }      // before its first step it says 1
  /* and where his hips are then, against his guard */
  get hunch() { const { f, line, unit } = this; return line.local(line.world(0, 0).add(stoops(unit).at.clone().applyQuaternion(f.root.quaternion))); }
  /* how much of that is left in his hips. A blow of his own takes him out of it for good. began: how much it was the last time */
  get remains() { return (this.began &&= Math.min(this.began, this.hunched)); }

  /* his hips and his feet are his own from here on, and not the clip's. All that is done with his hips is counted from where they are in his guard */
  hold() {
    const { f, line } = this;
    if (f.feet.push) return;
    const { hunched } = this, low = hunched && this.hunch.multiplyScalar(-hunched);
    this.world = f.feet.mark(); this.prints = this.world.map((p) => line.local(p));
    f.feet.push.like = [0, 0]; f.feet.push.over = true;
    this.hips = line.local(f.feet.push.hip); if (hunched) this.hips.add(low);
    this.began = hunched;
    this.hind = (this.prints[0].x - this.prints[1].x) * this.back > 0 ? 0 : 1;
  }
  /* which way their chest is in their stance, in their own space, from one shoulder to the other and up along the back */
  chest() {
    const { f } = this;
    return f.during("Stance", 0, () => {
      const into = f.rig.matrixWorld.clone().invert(), at = (n) => f.point(n).applyMatrix4(into), up = at("neck_01").sub(at("spine_02")).normalize(), left = at("upperarm_l").sub(at("upperarm_r"));
      left.addScaledVector(up, -left.dot(up)).normalize();
      return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(left, up, left.clone().cross(up)));
    });
  }
  /* Bends the back and the neck of somebody who gets all the way out of their stance, so that the chest is told which way to be, and not how much further to
     go. chest: that, as [round to their left, how far it leans ahead, over to their right] from facing whoever is opposite and upright. look: the same for
     the head, from looking at them. on: how much of the way they are out of their stance. Whatever else bends them, their hips or a breath, is made up for */
  carried(flex, chest, look, on) {
    const { f } = this, pitch = angled(0, f.pitch, 0), whole = angled(...chest).multiply(pitch.clone().multiply(this.stood ??= this.chest()).invert()).slerp(still, 1 - on);
    bend(flex, SPINE, ...turned(whole.clone().multiply(turning(...flex.pelvis ?? [0, 0, 0]).invert())));
    bend(flex, HEAD, ...turned(angled(...look).multiply(angled(0, -f.pitch * on, 0)).multiply(whole.invert())));
  }
  /* and are given back */
  release() { this.f.feet.push = null; this.f.flex = null; this.feet = null; }

  /* puts him where he is by now. feet: where each of them is from its print, left then right, or null for where they were.
     on: 0 is as the clip has him. knows: whether that he cannot stand up straight is in x, y and z already. Otherwise his hips are further down the more he is
     hunched, or he would straighten up at once and, if he stays like that, sink into it again at the end */
  place({ x, y, z = 0, lean = 0, flex = null }, feet, on = 1, knows = false) {
    const { f, line, world, prints, hips } = this, left = knows ? 0 : this.remains, { push } = f.feet;
    let sunk = 0;
    if (left) { const by = this.hunch; x += by.x * left; y += by.y * left; z += by.z * left; }
    if (feet) this.feet = feet;
    this.feet?.forEach((at, i) => {
      const p = prints[i], by = line.step && at.x ? line.rise(p.x + at.x) - line.rise(p.x) : 0, up = Math.abs(by) < this.steep ? by : 0;      // on a slope a step goes up or down as well, but nobody steps into the river
      world[i].copy(line.world(p.x + at.x, p.y + at.y + up, p.z + at.z)); push.tip[i] = at.tip; sunk += up / 2;
    });
    push.hip.copy(line.world(hips.x + x, hips.y + y + sunk, hips.z + z));
    push.lean = lean; push.on = on;
    f.flex = flex;
  }
}

const V = (x, y, z) => new THREE.Vector3(x, y, z), NEAR = 0.06, ZERO = V(0, 0, 0);      // metres. NEAR: how far from its place in his stance a foot may be if he stands, for he is never quite still

/* and how whoever strikes from where he stands puts his weight into it. Times are in seconds.
   hips: [time, ahead, up] through the whole of it. back, turn: bends of his back on the way, [time, how far forward] and [time, how far round to his left].
   nod: the same for his head. feet: the moves of the hind one and of the front one, as in course(). x runs toward the enemy.
   chest, look, rises: instead of those bends, for someone whose chest is told which way to be, see carried(). pelvis: how his hips are bent then, see SPINE
   stay: he does not come back out of it at the end, for another is to follow. slump: how he goes down from it instead, if he can hardly stand, see slump.js */
export class Planted extends Rooted {
  constructor(line, unit) { super(line, unit, -1); this.at = [{}, {}]; this.late = null; this.slump = null; }
  hold() { super.hold(); this.f.feet.push.bears = [0, 0]; }
  /* Takes his stance, for someone who may still be in the middle of a step. Held as they were, his feet would be up on their toes from then on,
     or in the air, and point where he was going while his legs turn to the enemy. So whichever is up comes down where it belongs in his stance,
     and then the other one steps to its own place. at once: where a cut hides it. Someone who stands already stays as he is */
  sets(atOnce = false) {
    this.hold();
    const { f, line, prints, hips } = this, { legs } = f.feet, { spots, hip } = f.stance(Math.atan2(line.x.x, line.x.z)), to = spots.map((s) => line.local(s.ball));
    const far = prints.map((p, i) => p.distanceTo(to[i])), ground = (p) => (line.step ? line.rise(p.x) : 0);
    if (Math.max(...far) < NEAR) return this;
    const up = prints.map((p, i) => p.y - to[i].y), first = Math.abs(up[0] - up[1]) > 0.02 ? +(up[1] > up[0]) : +(far[1] > far[0]);
    const feet = legs.map(({ print }, i) => ({ foot: print.foot.clone(), toe: print.toe.clone(), ankle: print.ankle.clone(), off: V(prints[i].x - to[i].x, up[i] - ground(prints[i]) + ground(to[i]), prints[i].z - to[i].z), to: spots[i], high: 0.07 * smoothstep(far[i], 0.03, 0.2), from: 0, till: clamp(far[i] / 1.8, 0.16, 0.3) }));
    Object.assign(feet[1 - first], { from: feet[first].till - 0.02, till: feet[first].till + clamp(far[1 - first] / 1.6, 0.18, 0.3) });
    this.prints = to; this.hips = line.local(hip);
    this.hind = (to[0].x - to[1].x) * this.back > 0 ? 0 : 1;
    this.late = { feet, first, hips: hips.sub(this.hips), till: atOnce ? 0 : feet[1 - first].till };
    if (atOnce) { f.feet.push.sunk = null; this.comes(0); }
    return this;
  }
  /* how far he has got with that. Gives back how much of the way his hips have still to go */
  comes(t) {
    const { late, at } = this, { legs } = this.f.feet, done = t >= late.till;
    late.feet.forEach(({ foot, toe, ankle, off, to, high, from, till }, i) => {
      const { print } = legs[i], k = done ? 1 : clamp((t - from) / (till - from), 0, 1), e = i === late.first ? 1 - (1 - k) * (1 - k) : smoothstep(k, 0, 1), round = done ? 1 : smoothstep(t, 0, till);      // the first is on its way already, and the other one turns on its ball until it goes
      print.foot.slerpQuaternions(foot, to.foot, round); print.toe.slerpQuaternions(toe, to.toe, round); print.ankle.lerpVectors(ankle, to.ankle, round);
      at[i].x += off.x * (1 - e); at[i].z += off.z * (1 - e); at[i].y += off.y * (1 - e) + high * Math.sin(Math.PI * k);
    });
    if (done) this.late = null;
    return done ? 0 : 1 - smoothstep(t, 0, late.till);
  }
  begin({ hips, back = [[0, 0]], turn = [[0, 0]], nod = [[0, 0]], chest, look, rises, pelvis, feet: [hind, fore], end }) {
    this.hold();
    this.told = chest && { chest: tracks(chest), look: tracks(look), rises: track(rises), pelvis: tracks(pelvis) };
    const by = (i) => track(hips.map((k) => [k[0], k[i]])), line = (keys) => (keys.length > 1 ? track(keys) : () => keys[0][1]);
    this.x = by(1); this.y = by(2); this.leans = line(back); this.turns = line(turn); this.nods = line(nod); this.end = end;
    const { late } = this, moves = [];
    moves[this.hind] = hind; moves[1 - this.hind] = fore;
    this.stair = this.line.step ? moves.map((m, i) => this.treads(m, i)) : null;
    /* a step that begins before he has taken his stance is one with the step into it */
    this.go = moves.map((m, i) => {
      const own = late?.feet[i], [[from, , x, ...how], ...rest] = m;
      if (!own || !x || from >= own.till) return course(m);
      own.till = Math.max(own.till, own.from + 0.34); own.high = 0; late.till = Math.max(late.till, own.till);
      return course([[own.from, own.till, x, ...how], ...rest]);
    });
    return this;
  }
  /* On a stair a foot has to come down with its toes on the same step as its ball, or they would bend up against the next one. So it goes a
     little further, or less far, and higher, over the edges. Gives back where that is, and how much higher the step is there than the slope
     they all lie on, which is what place() goes by */
  treads(moves, i) {
    const { line, prints } = this, { print, toes } = this.f.feet.legs[i], { toe } = this.late?.feet[i].to ?? print, { x: at, y, z } = prints[i], step = moves.find((m) => m[2]);
    if (!step) return null;
    const { rig } = this.f.feet, round = rig.getWorldQuaternion(new THREE.Quaternion()), boot = toes.map((p) => line.local(p.clone().applyQuaternion(toe).multiply(rig.scale).applyQuaternion(round).add(line.world(0, 0))));      // the points of his toecap, from the ball of the foot
    const ahead = Math.max(...boot.map((p) => p.x)), sole = -Math.min(...boot.map((p) => p.y));
    const good = (x) => Math.abs(line.tread(at + x + ahead, z) - line.tread(at + x, z)) < 0.03, off = [...Array(11).keys()].flatMap((n) => [-n, n]).find((n) => good(step[2] + n / 100)) ?? 0, x = step[2] + off / 100;
    for (const m of moves) { if (m[2]) m[2] = x; if (m[4]) m[4] += 0.05; }
    const over = line.rise(at + x) - line.rise(at), d = line.tread(at + x, z) + sole - y - (Math.abs(over) < this.steep ? over : 0);
    return Math.abs(d) < 0.2 ? { x, d } : null;
  }
  step(t, stay = false) {
    if (!stay && t >= this.end) return this.release();
    const flex = {};
    if (this.told) { const { chest, look, rises, pelvis } = this.told; flex.pelvis = pelvis(t); this.carried(flex, chest(t), look(t), rises(t)); }
    else { bend(flex, SPINE, this.leans(t), this.turns(t), 0); bend(flex, HEAD, this.nods(t), 0, 0); }
    this.go.forEach((go, i) => { const at = this.at[i], on = this.stair?.[i]; go(t, at); at.on = on ? on.d * smoothstep(at.x / on.x, 0.4, 1) : 0; });
    const still = this.late ? this.comes(t) : 0, by = this.late?.hips ?? ZERO;
    this.at.forEach((at, i) => { this.f.feet.push.bears[i] = 1 - smoothstep(at.y, 0, 0.04); at.y += at.on; });
    const low = this.slump?.step(t * 1000, flex) ?? ZERO;
    this.place({ x: this.x(t) + by.x * still + low.x, y: this.y(t) + by.y * still + low.y, z: by.z * still + low.z, flex }, this.at, stay ? 1 : 1 - smoothstep(t, this.end - 0.18, this.end));
  }
}
