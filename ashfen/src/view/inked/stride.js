/* the last step of someone who comes walking into a blow, by the end of which he is in the first moment of its clip.

   His body goes over into the clip, but his legs may not: it begins with both feet on the ground, and those would slide along under him. So
   the foot he has just put down stays where it is, the other one goes past it and comes down where the clip has it by then, and he gets just
   as far as that takes him. */

import * as THREE from "three";
import { Rooted } from "./rooted.js";

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const LIFT = 0.1;              // how high the foot goes on the way, metres
const HANDS_OVER = 0.07;       // how long it takes until his legs are the clip's as well, seconds. By then he dashes

export class Stride extends Rooted {
  /* clip, at: which moment of it he is to be in. pace: how fast he comes, metres a second */
  constructor(line, A, clip, at, pace) {
    super(line, A, -1);
    this.hold();      // before he is looked at in the clip, or his feet are not where they were
    const f = A.fighter, places = f.footing(clip, at).map((p) => line.own(f, p));
    const { prints, hips, hind: free } = this, stands = 1 - free;
    Object.assign(this, { free, stands, to: places[free], ground: line.own(f, f.feet.legs[free].own.ball).y });
    this.fits = places[stands].x < places[free].x;                         // whether it is that foot he pushes himself off from
    this.run = clamp(prints[stands].x - places[stands].x, 0.2, 1);         // how far he has come by then
    this.time = clamp((this.run + places[2].x - hips.x) / (pace * 1.8), 0.18, 0.27);
    this.all = this.time + HANDS_OVER;
    this.even = clamp((pace * this.time) / this.run, 0, 1);                // he starts out as fast as he walks, and gets quicker
    Object.assign(f.feet.push, { free: true, aloft: false });
  }

  /* how far he is, k from 0 to 1 */
  x(k) { return this.run * lerp(k * k, k, this.even); }

  step(t) {
    const { f, line, world, prints, free, stands, to, run, time } = this, { push } = f.feet, k = Math.min(1, t / time), by = Math.min(1, k / 0.92), e = smoothstep(by, 0, 1), p = prints[free];
    if (t >= this.all) { this.release(); return; }
    const x = lerp(p.x, run + to.x, e);
    world[free].copy(line.world(x, lerp(p.y, this.ground + line.rise(x), e) + LIFT * Math.sin(Math.PI * by), lerp(p.z, to.z, e)));
    push.like[free] = e; push.tip[free] = -0.2 * Math.sin(Math.PI * by);
    push.tip[stands] = 0.6 * smoothstep(k, 0.35, 1);
    push.on = 1 - smoothstep(t, time - 0.02, this.all);
  }
}
