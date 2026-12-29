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
import { HEAD, Rooted, SPINE, bend } from "./rooted.js";

const { clamp, lerp, smoothstep } = THREE.MathUtils;

/* what his shield does: before him while he draws back, and out of the way as the spear goes in, for the balance. Seen from the side of the
   spear he has it at his other flank, and seen from the shield's own side it is flung out behind him, or there would be nothing to see of the
   thrust. Its poses are as in hold() */
const FRONT = { upper: [0.5, -1, 0.5], fore: [-0.3, -0.02, 1], thumb: [0, 1, -0.05] }, FLANK = { upper: [0.55, -1, -0.5], fore: [0.75, 0.05, 0.6], thumb: [0.05, 1, 0] }, BEHIND = { upper: [0.62, -0.8, -0.85], fore: [0.5, -0.8, -0.45], thumb: [0.2, 0.4, 1] };
/* how he stands when it is over, which is how he holds it in his stance */
const GUARD = { upper: [0.4, -1, -0.45], fore: [0.12, -0.1, 1], blade: [0.02, 0.16, 1], elbow: [0.5, -0.5, -1] };

/* draw: until he has it all the way back. drive: from there until it lands. out: how long after that he begins to pull, and hold: until he has it
   back and kicks himself off home. from: where his fist is when it is drawn back: [ahead, up, off to his right], up from his shoulder and the others from the middle of his hips as he stands.
   elbow: which way that points, [out, up, ahead], drawn back and then stretched. deep: how far it goes in. turn: how far his shoulders are turned away,
   and how far round behind it they are in the end. bow: how far he leans, drawn back and then stretched. sink: how far down into his knees.
   reach: how much further ahead of his hips than his arm is long his fist is when it lands. start: how far behind his place he begins, and high: how high he jumps, for one that he leaps into */
export const LUNGE = {
  // from beside his ribs, level
  under: { draw: 0.36, drive: 0.17, out: 0.15, hold: 0.31, from: [-0.47, -0.33, 0.38], elbow: [[0.5, 0.1, -1], [0.35, -1, 0]], deep: 0.3, turn: [-0.85, 0.66], bow: [0.14, 0.36], sink: 0.22, reach: 0.075 },
  // from beside his ear, over the rim of a shield
  over: { draw: 0.38, drive: 0.16, out: 0.15, hold: 0.31, from: [-0.36, 0.08, 0.43], elbow: [[1, 0.05, -0.5], [0.9, -0.5, 0]], deep: 0.28, turn: [-0.8, 0.62], bow: [-0.06, 0.36], sink: 0.19, reach: 0.075 },
  // the same with a leap in front of it, and all of him behind it
  leap: { draw: 0.16, drive: 0.36, out: 0.2, hold: 0.42, from: [-0.37, 0.1, 0.47], elbow: [[1, 0.05, -0.5], [0.9, -0.4, 0]], deep: 0.42, turn: [-0.7, 0.66], bow: [-0.22, 0.4], sink: 0.24, reach: 0.06, start: -1.15, high: 0.2 },
};

/* And one who has a hundredweight of steel behind it, and a shield that weighs as much as a child. He comes in behind the shield with his shoulder in it, and
   brings his foot down like a hammer. It does not end there when the point does: all of him goes on into it, and whoever he has hit goes along. Then he has to
   wrench it out again, with his whole back, and its head drops when it comes free. The shield is slow to get out of the way and slow to come back, which is
   heft.js. lifts: how high he brings his knee before he puts that foot down. sags: how far the head of the spear drops, radians. on: until he is all the way in. dips: how far his fist drops on
   its way past his ribs, metres, or it would go through his armpit and his elbow would be flung round.
   past: which way that points then. clears: how far out to
   the side he takes it as he pulls, metres, where his head comes up right beside it */
const HEAVY = { lifts: 0.3, sags: 0.24, on: 0.17 };
export const WEIGHTY = {
  under: { ...LUNGE.under, ...HEAVY, draw: 0.34, drive: 0.19, out: 0.25, hold: 0.47, from: [-0.5, -0.3, 0.38], elbow: [[1, -0.5, 0], [0.45, -1, 0]], past: [1, -0.35, -0.3], dips: 0.15, deep: 0.52, turn: [-1, 0.78], bow: [0.2, 0.52], sink: 0.27 },
  over: { ...LUNGE.over, ...HEAVY, draw: 0.36, drive: 0.18, out: 0.25, hold: 0.47, clears: 0.17, deep: 0.5, turn: [-0.95, 0.74], bow: [-0.12, 0.56], sink: 0.26 },
  leap: { ...LUNGE.leap, ...HEAVY, from: [-0.31, 0.1, 0.47], draw: 0.17, drive: 0.4, out: 0.3, hold: 0.56, clears: 0.17, deep: 0.56, turn: [-0.85, 0.74], bow: [-0.32, 0.56], sink: 0.33, start: -1.3, high: 0.34 },
};
/* his shield then: at his side, close in and up before him, to be run in behind, and hauled round to his hip as the spear goes past it */
export const WARD = { upper: [0.35, -1, 0.45], fore: [-0.75, 0.12, 0.8], thumb: [0, 1, -0.12] };
const RAM = { upper: [0.3, -0.85, 0.85], fore: [-0.85, 0.2, 0.75], thumb: [0, 1, -0.22] }, HIP = { upper: [0.5, -1, -0.4], fore: [0.42, -0.08, 0.9], thumb: [0.1, 1, 0.05] }, HAUNCH = { upper: [0.62, -0.85, -0.75], fore: [0.35, -0.45, 0.35], thumb: [0.15, 0.7, 0.6] };

/* a foot that is put down hard: up by the middle of the way, and then it falls */
const stamps = (from, to, high) => (t) => { const u = (t - from) / (to - from); return u <= 0 || u >= 1 ? 0 : high * (u < 0.55 ? smoothstep(u, 0, 0.55) : 1 - ((u - 0.55) / 0.45) ** 2); };

/* how long the arm is that these places are meant for, metres. A shorter one does not go back as far */
const USUAL = 0.53;
/* how far behind him his hind foot is before he pushes himself off it, metres */
const BRACE = -0.44;
/* and if he comes walking: how far his hips are past the foot he stands on when the other one comes down, and how far ahead of them that is */
const PAST = 0.2, AHEAD = 0.34;

export class Lunge extends Rooted {
  /* to: the place it is meant for, in the world. stop: whether it is stopped there, by a shield or a blade. near: whether we are on the side of his spear. pace: how fast he comes walking into it, metres a second. long: from his fist to the point, metres */
  constructor(line, A, kind, { to, stop, near, pace = 0 }) {
    super(line, A, -1);
    this.hold();
    const { f, hips, prints, hind } = this, fore = 1 - hind;
    /* whoever comes walking takes one more step as he draws back: past the foot he has just put down, which stays where it is, and on. Then he goes over the
       new one, and it is the first that reaches out for the lunge. past: how far his hips get by then */
    const past = pace && prints[fore].x + PAST - hips.x;
    if (pace) kind = { ...kind, draw: clamp(past / (pace * 1.6), 0.2, 0.3) };
    Object.assign(this, { A, kind, steep: Infinity });
    const { draw, drive, out, hold, from, elbow, deep, turn, bow, sink, reach, start = 0, high = 0, on = 0 } = kind;
    /* long arms and high shoulders go further than short ones */
    const [top, joint, wrist, hip] = ["upperarm_r", "lowerarm_r", "hand_r", "pelvis"].map((n) => f.point(n, new THREE.Vector3())), arm = top.distanceTo(joint) + joint.distanceTo(wrist);
    this.up = top.y - hip.y + from[1]; this.back = (from[0] * arm) / USUAL;
    const at = draw + drive, all = at + hold, [heel, home] = [draw + drive * 0.12, at - 0.012];
    this.at = at; this.all = all;
    /* the line it runs on */
    const a = new THREE.Vector3(hips.x + this.back + start, hips.y + this.up, hips.z + from[2]), b = line.local(to);
    this.long = f.blade.localToWorld(new THREE.Vector3(...f.reach[1])).distanceTo(f.weapon.getWorldPosition(new THREE.Vector3()));
    const way = b.clone().sub(a), far = way.length() - this.long;
    way.normalize(); this.end = b; this.far = far; this.way = new THREE.Vector3();
    const lands = a.x + way.x * far, body = lands - arm - reach - (line.local(top).x - hips.x) * 0.56, went = body - hips.x, more = stop ? (on ? 0.18 : 0.02) : deep;
    this.spot = went;
    /* how far along it his fist is: hardly on at first, for his arm stays back until his body has got going */
    this.s = track([[0, 0.4], [draw * 0.6, 0.12], [draw * 0.97, 0], [draw + drive * 0.5, far * (high ? 0.41 : 0.3)], [at, far], [at + 0.05, far + more * 0.85], [at + out, far + more], [at + out + 0.13, far - 0.62], [all, far - 0.7]]);
    this.x = track([[0, start], ...(pace ? [[draw, past]] : [[draw * 0.6, start - 0.11], [draw * 0.95, start - 0.18]]), [draw + drive * 0.5, lerp(pace ? past : start, went, 0.52)], [at, went], [at + 0.06, went + more * 0.85], [at + out, went + more], [all, went - 0.06]], pace);
    this.y = track([[0, 0], [draw * 0.6, -sink * 0.5], [draw * 0.97, -sink * 0.72], [draw + drive * 0.5, high ? 0 : -sink * 0.5], [at, -sink * 0.85], [at + 0.08, -sink], [at + out, -sink], [all, -sink * 0.7]]);
    this.jump = (t) => { const u = (t - draw) / (at - draw); return high && u > 0 && u < 1 ? high * 4 * u * (1 - u) : 0; };
    this.turns = track([[0, 0], [draw * 0.6, turn[0] * 0.7], [draw, turn[0]], [draw + drive * 0.25, turn[0] * 0.95], [at, turn[1] * 0.75], [at + 0.06, turn[1]], [at + out, turn[1]], [all, -0.12]]);
    this.leans = track([[0, 0], [draw * 0.85, bow[0]], [draw + drive * 0.5, bow[1] * 0.6], [at, bow[1]], [at + out, bow[1] * 1.05], [all, bow[1] * 0.35]]);
    this.bent = track([[draw * 0.7, 0], [at, 1], [at + out, 1], [at + out + 0.12, 0]]);
    this.grip = track([[0, 0], [draw * 0.85, 1], [all, 1]]);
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
    this.sags = this.drops = this.aside = () => 0;
    if (on) this.weighs({ at, all, far, more, went, near, fore, home, heel, high });
    this.feet = [{}, {}];
  }

  /* all that is different for somebody heavy, from the moment it lands on. See HEAVY */
  weighs({ at, all, far, more, went, near, fore, home, heel, high }) {
    const { draw, drive, out, turn, bow, sink, lifts, sags, on, dips = 0, clears = 0 } = this.kind, deep = at + on, free = at + out, loose = free + 0.15;
    const then = (was, keys) => { const first = was(at), next = track([[at, first], ...keys], (first - was(at - 0.01)) / 0.01); return (t) => (t < at ? was(t) : next(t)); };      // goes on as fast as it was going
    this.s = then(this.s, [[at + 0.05, far + more * 0.45], [deep, far + more], [free, far + more * 0.98], [free + 0.07, far + more * 0.84 - clears * 0.8], [loose, far - 0.5], [all, far - 0.66]]);
    this.x = then(this.x, [[at + 0.05, went + more * 0.45], [deep, went + more], [free, went + more * 1.03], [loose, went + more - 0.28], [all, went + more - 0.36]]);
    const y = this.y, rears = track([[draw, 0], [draw + drive * 0.55, 0.09], [at, 0]]);      // up over that knee, and down with it
    this.y = then((t) => y(t) + rears(t), [[at + 0.09, -sink * 1.2], [deep + 0.03, -sink * 0.98], [free + 0.02, -sink * 1.1], [loose, -sink * 0.45], [all, -sink * 0.75]]);
    this.turns = then(this.turns, [[at + 0.09, turn[1] * 1.12], [deep, turn[1]], [free, turn[1] * 1.04], [loose + 0.02, -0.55], [all, -0.2]]);
    this.leans = then(this.leans, [[at + 0.09, bow[1] * 1.2], [deep, bow[1]], [free, bow[1] * 1.1], [loose, -0.2], [all, bow[1] * 0.3]]);
    this.bent = track([[draw * 0.7, 0], [at, 1], [free, 1], [loose, 0]]);
    this.aside = track([[free - 0.04, 0], [free + 0.08, clears], [loose, clears], [all, clears * 0.4]]);
    this.grip = () => 1;      // his arm sets out for it at once, or it would be straight for a moment between the one and the other, and turn over
    this.sags = track([[free + 0.08, 0], [loose + 0.07, sags], [all, sags * 0.5]]); this.drops = track([[draw + drive * 0.1, 0], [draw + drive * 0.55, dips], [at, 0], [free + 0.05, 0], [loose + 0.09, 0.27], [all, 0.24]]);
    const back = near ? HIP : HAUNCH;
    this.shield = tracks([[0, WARD], [draw * 0.8, RAM], [draw + drive * 0.55, RAM], [at + 0.13, back], [free + 0.02, back], [all - 0.02, WARD]]);
    const [drawn, long] = this.kind.elbow, { past } = this.kind;
    this.elbow = tracks([...(past ? [[draw * 0.4, GUARD.elbow]] : []), [draw * (past ? 0.8 : 0.6), drawn], ...(past ? [[draw + drive * 0.1, drawn], [draw + drive * 0.45, past], [draw + drive * 0.6, past]] : []), [at, long], [free, long], ...(past ? [[loose - 0.02, past]] : []), [all, drawn]]);
    const step = this.go[fore], up = stamps(heel, home, lifts + high * 0.5), flat = step(home, {}).y;
    this.go[fore] = (t, o) => { step(t, o); if (t > heel && t < home) o.y = up(t) + flat * smoothstep(t, heel, home) + (1 - smoothstep(t, heel, lerp(heel, home, 0.3))) * step(heel, {}).y; return o; };
    const drags = this.go[1 - fore], tail = track([[at + 0.05, 0], [deep + 0.03, more * 0.5]]);
    this.go[1 - fore] = (t, o) => { drags(t, o); o.x += tail(t); return o; };
  }

  /* where the point is, in the world */
  tip(t, out) { return out.copy(this.end).addScaledVector(this.aim(t), this.s(t) - this.far).applyMatrix4(this.line.out); }
  /* and which way it looks: from that side of him, wherever he has got to, at the enemy. A line that stayed behind would go through his neck once he is past it */
  aim(t) {
    const { hips, end, way, up, back, kind: { from: [, , off] } } = this;
    return way.set(end.x - hips.x - this.x(t) - back, end.y - hips.y - this.y(t) * 0.5 - this.jump(t) - up, end.z - hips.z - off).normalize();
  }

  step(t) {
    const { f, line, kind } = this, way = this.aim(t), flex = {}, x = this.x(t), twist = this.turns(t), lean = this.leans(t), slope = Math.atan2(way.y, way.x);
    const ground = line.rise(Math.max(0, x));
    line.put(this.A, x, ground);
    bend(flex, SPINE, lean - slope * 0.5 * this.bent(t), twist * 0.35, 0); bend(flex, HEAD, -lean * 0.75, -twist * 0.35, 0);
    this.turned?.(t);
    this.place({ x, y: this.y(t) + this.jump(t), flex }, this.go.map((go, i) => go(t, this.feet[i])));
    const w = this.grip(t), g = GUARD, sag = this.sags(t), blade = [way.z, way.y - sag, way.x].map((v, i) => lerp(g.blade[i], v, w));
    this.point = this.end.clone().addScaledVector(way, this.s(t) - this.far - this.long); this.point.y -= this.drops(t); this.point.z += this.aside(t); this.point.applyMatrix4(line.out);
    f.pose = { on: smoothstep(t, 0, kind.draw * (kind.on ? 0.75 : 0.5)), twist: twist * 0.65, steady: !!kind.on, l: this.shield(t), r: { upper: g.upper, fore: g.fore, blade, edge: [0, -blade[2], blade[1]], fist: this.point, elbow: this.elbow(t), grip: w, swift: kind.on && 17 } };
  }

  /* he is on his way home and has it in his guard again by and by. Both arms keep to that until he stands, or his spear and his shield would dip
     with his back as he lands. t: how long he has been on his way, total: how long it takes him */
  ease(t, total) {
    const { f } = this, { push } = f.feet;
    this.was ??= { pose: f.pose, flex: f.flex, off: this.point.clone().sub(push.hip) };
    const { pose, flex, off } = this.was, e = smoothstep(t, 0, 0.28), g = GUARD, left = 1 - smoothstep(t, 0, 0.25);
    if (t >= total) { f.pose = { on: 0 }; f.flex = null; return; }
    /* the leap back tips him over backwards from the hips, and his arms with them. Not what he holds: that stays on the enemy */
    const c = Math.cos(push.lean), n = Math.sin(push.lean), level = ([out, up, ahead]) => [out, up * c + ahead * n, ahead * c - up * n];
    const blade = pose.r.blade.map((v, i) => lerp(v, g.blade[i], e)), { l, r } = pose;
    f.pose = {
      on: 1 - smoothstep(t, total - 0.22, total), twist: pose.twist * left, steady: pose.steady,
      l: { upper: level(l.upper), fore: level(l.fore), thumb: level(l.thumb) },
      r: { ...r, upper: level(g.upper), fore: level(g.fore), blade: level(blade), edge: level([0, -blade[2], blade[1]]), fist: off.clone().add(push.hip), grip: r.grip * (1 - e), elbow: pose.steady ? r.elbow.map((v, i) => lerp(v, g.elbow[i], smoothstep(t, 0, 0.16))) : r.elbow },
    };
    f.flex = Object.fromEntries(Object.entries(flex).map(([bone, v]) => [bone, v.map((a) => a * left)]));
  }
}
