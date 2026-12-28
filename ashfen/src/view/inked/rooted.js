/* a body that is moved by hand from the ground up, whatever its clip does with
   its arms. struck.js uses it for whoever a blow lands on, and moves.js for
   whoever stands still to shoot, to throw or to heal, and has to put weight
   behind that. */

import { track } from "../../remake/track.js";
import * as THREE from "three";

const { lerp, smoothstep } = THREE.MathUtils;

/* how a bend of his back, or of his neck, is shared out over the bones in it. Bends are in radians: forward, round to his left, over onto his right side */
export const SPINE = [["spine_01", 0.3], ["spine_02", 0.3], ["spine_03", 0.4]], HEAD = [["neck_01", 0.55], ["Head", 0.45]];
export const add = (flex, bone, x, y, z) => { const v = (flex[bone] ??= [0, 0, 0]); v[0] += x; v[1] += y; v[2] += z; };
export const bend = (flex, part, x, y, z) => { for (const [bone, share] of part) add(flex, bone, x * share, y * share, z * share); };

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

/* someone on his feet, whose hips and feet are moved by hand along the line of the fight and not by his clip.
   back: which way along it is behind him, 1 for whoever is struck and -1 for whoever strikes */
export class Rooted {
  constructor(line, { fighter }, back = 1) { this.f = fighter; this.line = line; this.back = back; this.steep = 0.4; this.feet = null; }   // steep: the highest step he takes, metres. feet: where each of them is from its print, once they have moved

  /* his hips and his feet are his own from here on, and not the clip's */
  hold() {
    const { f, line } = this;
    if (f.feet.push) return;
    this.world = f.feet.mark(); this.prints = this.world.map((p) => line.local(p));
    f.feet.push.like = [0, 0]; f.feet.push.over = true;
    this.hips = line.local(f.feet.push.hip);
    this.hind = (this.prints[0].x - this.prints[1].x) * this.back > 0 ? 0 : 1;
  }
  /* and are given back */
  release() { this.f.feet.push = null; this.f.flex = null; this.feet = null; }

  /* puts him where he is by now. feet: where each of them is from its print, left then right, or null for where they were.
     on: 0 is as the clip has him */
  place({ x, y, z = 0, lean = 0, flex = null }, feet, on = 1) {
    const { f, line, world, prints, hips } = this, { push } = f.feet;
    let sunk = 0;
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

/* and how whoever strikes from where he stands puts his weight into it. Times are in seconds.
   hips: [time, ahead, up] through the whole of it. back, turn: bends of his back on the way, [time, how far forward] and [time, how far round to his left].
   nod: the same for his head. feet: the moves of the hind one and of the front one, as in course(). x runs toward the enemy.
   stay: he does not come back out of it at the end, for another is to follow */
export class Planted extends Rooted {
  constructor(line, unit) { super(line, unit, -1); this.at = [{}, {}]; }
  begin({ hips, back = [[0, 0]], turn = [[0, 0]], nod = [[0, 0]], feet: [hind, fore], end }) {
    this.hold();
    const by = (i) => track(hips.map((k) => [k[0], k[i]])), line = (keys) => (keys.length > 1 ? track(keys) : () => keys[0][1]);
    this.x = by(1); this.y = by(2); this.leans = line(back); this.turns = line(turn); this.nods = line(nod); this.end = end;
    this.go = []; this.go[this.hind] = course(hind); this.go[1 - this.hind] = course(fore);
    return this;
  }
  step(t, stay = false) {
    if (!stay && t >= this.end) return this.release();
    const flex = {};
    bend(flex, SPINE, this.leans(t), this.turns(t), 0); bend(flex, HEAD, this.nods(t), 0, 0);
    this.place({ x: this.x(t), y: this.y(t), flex }, this.go.map((go, i) => go(t, this.at[i])), stay ? 1 : 1 - smoothstep(t, this.end - 0.18, this.end));
  }
}
