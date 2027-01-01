/* a thrust with a spear, moved by hand from the ground up.

   What makes a thrust is that the shaft runs along itself. So nothing here is
   posed: his fist is on a straight line from beside him to whoever it is
   meant for, the spear lies on that line from the first moment to the last,
   and his arm has to follow. See hold() in fighter.js. Behind it
   comes the rest of him, one after the other: he sinks onto his hind leg with
   his shoulders turned away, pushes himself off it, his hips go first, his
   front foot reaches out and comes down, his shoulders come round, and his arm
   goes out last and fastest. Then he has it out again the way it went in.

   Times are in seconds from the start of the blow. x runs toward the enemy,
   y up and z off to his right, as in Line. */

import * as THREE from "three";
import { track, tracks } from "../../remake/track.js";
import { HEAD, Rooted, SPINE, add, bend, stoops } from "./rooted.js";

const { clamp, lerp, smoothstep } = THREE.MathUtils;

/* what his shield does: before him while he draws back, and out of the way as the spear goes in, for the balance. Seen from the side of the
   spear he has it at his other flank, and seen from the shield's own side it is flung out behind him, or there would be nothing to see of the
   thrust. Its poses are as in hold() */
const FRONT = { upper: [0.5, -1, 0.5], fore: [-0.3, -0.02, 1], thumb: [0, 1, -0.05] }, FLANK = { upper: [0.55, -1, -0.5], fore: [0.75, 0.05, 0.6], thumb: [0.05, 1, 0] }, BEHIND = { upper: [0.62, -0.8, -0.85], fore: [0.5, -0.8, -0.45], thumb: [0.2, 0.4, 1] };
/* how he stands when it is over, which is how he holds it in his stance */
export const GUARD = { upper: [0.4, -1, -0.45], fore: [0.12, -0.1, 1], blade: [0.02, 0.16, 1], elbow: [0.5, -0.5, -1] };

/* draw: until he has it all the way back. drive: from there until it lands. out: how long after that he begins to pull, and hold: until he has it
   back and kicks himself off home. from: where his fist is when it is drawn back: [ahead, up, off to his right], up from his shoulder and the others from the middle of his hips as he stands.
   elbow: which way that points, [out, up, ahead], drawn back and then stretched. deep: how far it goes in. turn: how far his shoulders are turned away,
   and how far round behind it they are in the end. bow: how far he leans, drawn back and then stretched. sink: how far down into his knees.
   reach: how much further ahead of his hips than his arm is long his fist is when it lands. start: how far behind his place he begins, and high: how high he jumps, for one that he leaps into.
   rolls: how far his fist is turned round the shaft, drawn back and then stretched, see edged(). lifts: how far under the line to the enemy his fist is when it lands, see lifts below.
   cut: he starts out of a cut, and has it drawn back already. steady: how fast his elbow may go round, radians a second.
   Overhand his fist comes at the shaft from below and has it on his palm, with the butt over his shoulder and the point going down into them. Held from above, as he holds it at his hip,
   it would go through his wrist. He turns his fist by way of the outside. The other way round, his forearm would be wound up all the way when he is home, and let go in a few frames */
export const LUNGE = {
  // from beside his ribs, level
  under: { draw: 0.36, drive: 0.17, out: 0.15, hold: 0.31, from: [-0.47, -0.33, 0.38], elbow: [[0.5, 0.1, -1], [0.35, -1, 0]], deep: 0.3, turn: [-0.85, 0.66], bow: [0.14, 0.36], sink: 0.22, reach: 0.075 },
  // from beside his ear, over the rim of a shield
  over: { draw: 0.38, drive: 0.16, out: 0.15, hold: 0.31, from: [-0.36, 0.08, 0.43], elbow: [[0.45, -1, -0.35], [0.6, -1, 0]], steady: 17, rolls: [-3.4, -3.1], lifts: -0.16, deep: 0.28, turn: [-0.8, 0.62], bow: [-0.06, 0.36], sink: 0.19, reach: 0.075 },
  // the same with a leap in front of it, and all of him behind it
  leap: { draw: 0.16, drive: 0.36, out: 0.2, hold: 0.42, from: [-0.37, 0.1, 0.47], elbow: [[0.45, -1, -0.35], [0.6, -1, 0]], steady: 17, rolls: [-3.4, -3.1], lifts: -0.16, deep: 0.42, turn: [-0.7, 0.66], bow: [-0.22, 0.4], sink: 0.24, reach: 0.06, start: -1.15, high: 0.2, cut: true },
};

/* the ways his arms point, for a body that is tipped forward from the hips by so much, and them with it */
export const leveled = (lean) => { const c = Math.cos(lean), n = Math.sin(lean); return ([out, up, ahead]) => [out, up * c + ahead * n, ahead * c - up * n]; };

/* which way the back of his fist looks while the spear points along blade: down, or so far round the shaft from there by way of his chest, radians */
const edged = ([, up, ahead], roll) => { const c = Math.cos(roll); return [-Math.sin(roll), -ahead * c, up * c]; };

/* how long the arm is that these places are meant for, metres. A shorter one does not go back as far */
const USUAL = 0.53;
/* how far round his hand is from his elbow as he begins, for somebody who comes up out of a crouch: his spear stands on the ground then, and his arm could be wound up either way, radians */
const ROUND = 0.6;
/* how far behind him his hind foot is before he pushes himself off it, metres */
const BRACE = -0.44;
/* and if he comes walking: how far his hips are past the foot he stands on when the other one comes down, and how far ahead of them that is */
const PAST = 0.2, AHEAD = 0.34;

export class Lunge extends Rooted {
  /* to: the place it is meant for, in the world. ends: what comes of it, see fate() in moves.js. near: whether we are on the side of his spear. pace: how fast he comes walking into it, metres a second. long: from his fist to the point, metres */
  constructor(line, A, kind, { to, ends, near, pace = 0 }) {
    super(line, A, -1);
    this.hold();
    const { f, hips, prints, hind } = this, fore = 1 - hind;
    /* whoever comes walking takes one more step as he draws back: past the foot he has just put down, which stays where it is, and on. Then he goes over the
       new one, and it is the first that reaches out for the lunge. past: how far his hips get by then */
    const past = pace && prints[fore].x + PAST - hips.x;
    if (pace) kind = { ...kind, draw: clamp(past / (pace * 1.6), 0.2, 0.3) };
    Object.assign(this, { A, kind, steep: Infinity });
    const { draw, drive, out, hold, from, elbow, deep, turn, bow, sink, reach, start = 0, high = 0, close } = kind, stop = ends === "block";
    /* long arms and high shoulders go further than short ones */
    const [top, joint, wrist, hip] = ["upperarm_r", "lowerarm_r", "hand_r", "pelvis"].map((n) => f.point(n, new THREE.Vector3())), arm = top.distanceTo(joint) + joint.distanceTo(wrist);
    if (this.began) this.round = ROUND;
    if (this.began) top.copy(stoops(A).shoulder).applyQuaternion(f.root.quaternion).add(hip.copy(line.world(hips.x, hips.y, hips.z)));      // he will be up in his guard by then
    this.up = top.y - hip.y + from[1]; this.back = (from[0] * arm) / USUAL;
    const at = draw + drive, all = at + hold, [heel, home] = [draw + drive * 0.12, at - 0.012];
    this.at = at; this.all = all;
    /* the line it runs on */
    const a = new THREE.Vector3(hips.x + this.back + start, hips.y + this.up, hips.z + from[2]), b = line.local(to);
    this.long = f.blade.localToWorld(new THREE.Vector3(...f.reach[1])).distanceTo(f.weapon.getWorldPosition(new THREE.Vector3()));
    const way = b.clone().sub(a), far = way.length() - this.long;
    way.normalize(); this.end = b; this.far = far; this.way = new THREE.Vector3();
    const lands = a.x + way.x * far, body = close ? lands - close : lands - arm - reach - (line.local(top).x - hips.x) * 0.56, went = body - hips.x, more = stop ? 0.02 : deep;
    this.spot = went;
    /* how far along it his fist is: hardly on at first, for his arm stays back until his body has got going */
    this.s = track([[0, kind.cut ? 0.2 : 0.4], [draw * 0.6, 0.12], [draw * 0.97, 0], [draw + drive * 0.5, far * (high ? 0.41 : 0.3)], [at, far], [at + 0.05, far + more * 0.85], [at + out, far + more], [at + out + 0.13, far - 0.62], [all, far - 0.7]]);
    this.x = track([[0, start], ...(pace ? [[draw, past]] : [[draw * 0.6, start - 0.11], [draw * 0.95, start - 0.18]]), [draw + drive * 0.5, lerp(pace ? past : start, went, 0.52)], [at, went], [at + 0.06, went + more * 0.85], [at + out, went + more], [all, went - 0.06]], pace);
    this.y = track([[0, 0], [draw * 0.6, -sink * 0.5], [draw * 0.97, -sink * 0.72], [draw + drive * 0.5, high ? 0 : -sink * 0.5], [at, -sink * 0.85], [at + 0.08, -sink], [at + out, -sink], [all, -sink * 0.7]]);
    this.jump = (t) => { const u = (t - draw) / (at - draw); return high && u > 0 && u < 1 ? high * 4 * u * (1 - u) : 0; };
    this.turns = track([[0, 0], [draw * 0.6, turn[0] * 0.7], [draw, turn[0]], [draw + drive * 0.25, turn[0] * 0.95], [at, turn[1] * 0.75], [at + 0.06, turn[1]], [at + out, turn[1]], [all, -0.12]]);
    this.leans = track([[0, 0], [draw * 0.85, bow[0]], [draw + drive * 0.5, bow[1] * 0.6], [at, bow[1]], [at + out, bow[1] * 1.05], [all, bow[1] * 0.35]]);
    this.bent = track([[draw * 0.7, 0], [at, 1], [at + out, 1], [at + out + 0.12, 0]]);
    this.grip = track([[0, kind.cut ? 1 : 0], [draw * 0.85, 1], [all, 1]]);
    this.shield = tracks([[0, FRONT], [draw, FRONT], [at + 0.02, near ? FLANK : BEHIND], [at + out + 0.02, near ? FLANK : BEHIND], [all, FRONT]]);
    this.elbow = tracks([[draw * 0.6, elbow[0]], [at, elbow[1]], [at + out, elbow[1]], [all, elbow[0]]]);
    /* his feet: the hind one steps back first, if he stands too narrow to push off from it. The front one goes out and lands on its heel, just before the point does. The other one is dragged after him on its toes */
    const lead = Math.max(0.3, body + 0.52 - prints[fore].x), trail = Math.max(0, body - 0.62 - prints[hind].x), s = start, up = high ? 0.16 : 0.1, wide = s + Math.min(0, BRACE - prints[hind].x);
    const foot = (x, y, tip) => { const [X, Y, P] = [track(x), track(y), track(tip)]; return (t, o) => Object.assign(o, { x: X(t), z: 0, y: Y(t), tip: P(t) }); };
    this.go = [];
    this.go[fore] = foot([[0, s], [heel, s], [home, lead], [all, lead]], [[heel, 0], [lerp(heel, home, 0.45), up + high * 0.8], [home, 0]], [[draw * 0.5, 0], [heel, -0.12], [lerp(heel, home, 0.7), -0.34], [home, -0.2], [at + 0.05, 0]]);
    this.go[hind] = foot([[0, s], [draw * 0.1, s], [draw * 0.62, wide], [heel + drive * 0.3, wide], [at + 0.05, s < 0 ? trail : trail * 0.85], [at + 0.13, trail]], [[0, 0], [draw * 0.1, 0], [draw * 0.36, (s - wide) * 0.18], [draw * 0.62, 0], [heel + drive * 0.3, 0], [lerp(heel, at, 0.75), 0.03 + high * 1.1], [at + 0.02, 0]], [[draw * 0.8, 0], [heel + drive * 0.3, 0.75], [at, 0.62], [at + out, 0.6], [all, 0.35]]);
    if (pace) {
      const flat = [0, 1].map((i) => line.own(f, f.feet.legs[i].own.ball).y - prints[i].y), lands = draw * 0.92, there = hips.x + past + AHEAD - prints[hind].x, drags = Math.max(there, trail);      // flat: how far each is above the floor where it is now
      this.go[fore] = foot([[0, 0], [draw, 0], [home, lead], [all, lead]], [[0, 0], [draw, flat[fore]], [lerp(draw, home, 0.45), 0.13], [home, flat[fore]]], [[draw * 0.35, 0], [draw, 0.6], [lerp(draw, home, 0.6), -0.1], [home, -0.2], [at + 0.05, 0]]);
      this.go[hind] = foot([[0, 0], [lands, there], [at - drive * 0.2, there], [at + 0.13, drags], [all, drags]], [[0, 0], [lands * 0.5, flat[hind] * 0.5 + 0.1], [lands, flat[hind]], [all, flat[hind]]], [[0, 0], [lands * 0.6, -0.2], [lands, 0], [draw + drive * 0.2, 0], [at, 0.62], [at + out, 0.6], [all, 0.35]]);
      this.turned = (t) => { f.feet.push.like[hind] = smoothstep(t, 0, lands); };
    }
    const { rolls = [0, 0], lifts = 0, cut } = kind;
    this.rolls = track([[0, cut ? rolls[0] : 0], [draw * 0.3, rolls[0] * (cut ? 1 : 0.55)], [draw * 0.6, rolls[0]], [draw + drive * 0.2, rolls[0]], [at, rolls[1]], [at + out, rolls[1]], [all, rolls[0] * 0.9]]);
    this.lifts = track([[draw + drive * 0.25, 0], [at, lifts], [at + out, lifts], [all, 0]]);
    this.makes({ ends, a, at, far, lands, went, near, fore, home, heel, pace, past });
    this.feet = [{}, {}];
  }

  /* for somebody who does it in another way: what he makes of all that, see drive.js. Then how far his whole body tips forward from his hips and how far they
     are turned, how far the head of the spear sags, and how far down and out to his side he takes his fist off the line. lifts: how far his fist is under that line while the
     point stays on it. guard: how he holds his spear when he stands */
  makes() {}
  get guard() { return GUARD; }
  tilts() { return 0; }
  hipped() { return 0; }
  sags() { return 0; }
  drops() { return 0; }
  aside() { return 0; }

  /* where the point is, in the world */
  tip(t, out) { return out.copy(this.end).addScaledVector(this.aim(t), this.s(t) - this.far).applyMatrix4(this.line.out); }
  /* and which way it looks: from that side of him, wherever he has got to, at the enemy. A line that stayed behind would go through his neck once he is past it */
  aim(t) {
    const { hips, end, way, up, back, kind: { from: [, , off] } } = this;
    return way.set(end.x - hips.x - this.x(t) - back, end.y - hips.y - this.y(t) * 0.5 - this.jump(t) - up, end.z - hips.z - off).normalize();
  }

  step(t) {
    const { f, line, kind } = this, way = this.aim(t), flex = {}, x = this.x(t), twist = this.turns(t), tilt = this.tilts(t), lean = this.leans(t) - tilt, slope = Math.atan2(way.y, way.x), level = leveled(tilt);
    const ground = line.rise(Math.max(0, x));
    line.put(this.A, x, ground);
    bend(flex, SPINE, lean - slope * 0.5 * this.bent(t), twist * 0.35, 0); bend(flex, HEAD, -(lean + tilt) * 0.75, -twist * 0.35, 0); add(flex, "pelvis", 0, this.hipped(t), 0);
    this.turned?.(t);
    this.place({ x, y: this.y(t) + this.jump(t), lean: tilt, flex }, this.go.map((go, i) => go(t, this.feet[i])));
    const w = this.grip(t), g = this.guard, sag = this.sags(t), up = way.clone().setY(way.y + this.lifts(t) / this.long).normalize(), blade = [up.z, up.y - sag, up.x].map((v, i) => lerp(g.blade[i], v, w));
    this.point = this.end.clone().addScaledVector(way, this.s(t) - this.far).addScaledVector(up, -this.long); this.point.y -= this.drops(t); this.point.z += this.aside(t); this.point.applyMatrix4(line.out);
    const { upper, fore, thumb } = this.shield(t), { steady } = kind;
    f.pose = { on: kind.cut ? 1 : smoothstep(t, 0, kind.draw * (steady ? 0.75 : 0.5)), twist: twist * 0.65, steady: !!steady, l: { upper: level(upper), fore: level(fore), thumb: level(thumb) }, r: { upper: level(g.upper), fore: level(g.fore), blade: level(blade), edge: level(edged(blade, this.rolls(t))), fist: this.point, elbow: level(this.elbow(t)), grip: w, swift: steady, round: this.round } };
  }

  /* he is on his way home and has it in his guard again by and by. Both arms keep to that until he stands, or his spear and his shield would dip
     with his back as he lands. t: how long he has been on his way, total: how long it takes him, frees: from when until when they let go of it */
  ease(t, total, frees = [total - 0.22, total]) {
    const { f } = this, { push } = f.feet;
    this.was ??= { pose: f.pose, flex: f.flex, off: this.point.clone().sub(push.hip) };
    const { pose, flex, off } = this.was, e = smoothstep(t, 0, 0.28), g = this.guard, left = 1 - smoothstep(t, 0, 0.25);
    if (t >= total) { f.pose = { on: 0 }; f.flex = null; return; }
    /* the leap back tips him over backwards from the hips, and his arms with them. Not what he holds: that stays on the enemy */
    const level = leveled(push.lean);
    const blade = pose.r.blade.map((v, i) => lerp(v, g.blade[i], e)), { l, r } = pose;
    f.pose = {
      on: 1 - smoothstep(t, ...frees), twist: pose.twist * left, steady: pose.steady,
      l: { upper: level(l.upper), fore: level(l.fore), thumb: level(l.thumb) },
      r: { ...r, upper: level(g.upper), fore: level(g.fore), blade: level(blade), edge: level(edged(blade, this.rolls(this.all) * (1 - e))), fist: off.clone().add(push.hip), grip: r.grip * (1 - e), elbow: pose.steady ? r.elbow.map((v, i) => lerp(v, g.elbow[i], smoothstep(t, 0, 0.16))) : r.elbow },
    };
    f.flex = Object.fromEntries(Object.entries(flex).map(([bone, v]) => [bone, v.map((a) => a * left)]));
  }
}
