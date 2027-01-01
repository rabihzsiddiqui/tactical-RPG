/* Someone who can hardly stand, see worn.js, is up in his guard for a blow of his own. When it is over he does not get up into that again
   first, only to sink out of it: he goes straight from the end of the blow down into the way he stands from then on. Whoever leaps home gives way as he
   lands, and whoever shoots, casts or heals as the arms come down. The knees go first, further than he wanted, then he catches
   himself and pushes himself up as far as he still can. For the same after a blow that he has taken, see buckles() in struck.js. */

import { track } from "../../remake/track.js";
import * as THREE from "three";
import { stoops } from "./rooted.js";
import { WAYS, glares, lowers } from "./struck.js";

const { clamp, smoothstep, lerp } = THREE.MathUtils;

const LOWEST = 0.06;      // how much further down than that his knees give, at the least, metres

export class Slump {
  /* from: when it begins, down: how long until he is down as far as he goes, up: and how long he takes to get up from there. set: how high his hips are as it begins, from where they are in his guard, and falls: how fast they are on their way down by then.
     slow: he has all that time for his arms and his back, and not only until he is down
     Times are in ms, and everything else is along the line of the fight, in metres */
  constructor(stage, line, unit, { from = 0, down, up, set = 0, falls = 0, slow = false }) {
    const { gives } = WAYS[unit.key], f = unit.fighter, low = from + down, at = (k) => low + up * k;
    this.rest = line.own(f, stoops(unit).at);
    const { rest } = this, deep = Math.min(rest.y - Math.max(LOWEST, gives.sink * 0.8), set - 0.04);
    Object.assign(this, { stage, line, unit, f, gives, from, low, deep, end: at(1), lies: [from, at(slow ? 0.36 : 0.12)], heavy: f.prop ? gives.thud ?? 0 : 0, at: new THREE.Vector3(), begun: false });
    this.x = track([[from, 0], [at(0.2), rest.x * 1.15], [at(1), rest.x]]);
    this.y = track([[from, set], [low, deep], [at(0.12), deep * 0.99], [at(0.55), lerp(deep, rest.y, 0.62)], [at(1), rest.y]], -falls);
    this.z = track([[from, 0], [low, gives.sways * 0.6], [at(0.4), rest.z - gives.sways * 0.45], [at(1), rest.z]]);
  }
  hips(t, out) { return out.set(this.x(t), this.y(t), this.z(t)); }
  /* how far he is into standing like that, from 0 to 1 */
  much(t) { return smoothstep(t, ...this.lies); }
  /* he lets go of his guard. fade: in how many seconds */
  begins(fade) {
    const { f, unit } = this;
    unit.sags(fade);
    if (f.now.getClip() !== f.clips.Worn) f.idle(fade);
    f.mood("lowered"); f.now.time = glares(f);
  }
  lay(flex, t, tilt = 0) { lowers(this.f, flex, this.gives, this.much(t), this.much(t) * clamp((this.rest.y - this.y(t)) / 0.2, 0, 1), tilt); }
  /* all of it for someone who has stood where he is all along, see Planted in rooted.js */
  step(t, flex) {
    if (t < this.from) return null;
    if (!this.begun) { this.begun = true; this.begins((this.lies[1] - this.from) / 1000); }
    this.lay(flex, t);
    this.thuds(t);
    return this.hips(t, this.at);
  }
  /* and what he leans on comes down on the ground */
  thuds(t) {
    const { heavy, line, stage: { fx, cam } } = this;
    if (!heavy || this.much(t) < 0.93) return;
    this.heavy = 0;
    const p = line.local(this.f.feet.end()); fx.puff(p.x, p.z, 1, Math.round(5 + 8 * heavy)); cam.shake(0.35 * heavy);
  }
}
