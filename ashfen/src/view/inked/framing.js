/* how near the camera may come to the two who fight. A shot in exchange.js
   says from which side they are looked at, how high and through what lens.
   How far off that is, and what is in the middle of the picture, is worked
   out here from where the two of them are at that moment: as near as it can
   be with both of them whole, over the panel at the foot of the picture. So
   as one of them comes at the other the picture closes in with him, and it
   opens again as he goes home.

   It goes by where their hips are, and is always a little late, as anyone
   would be who had to follow them with a camera in his hands. While a blow
   stands still at the moment it lands, the picture still moves. */

import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const { lerp } = THREE.MathUtils;
const LATE = 0.085, WARY = 0.045;     // how long it takes to come most of the way to where it should be, seconds. The second is for when it has to open up, or whoever leaps home is out of the picture before it has caught up with him
const LIES = 1.15;                   // how many metres there are to be on either side of the hips of somebody who lies on the ground
const TALL = 1.92, OVER = 0.98;      // how much room upwards somebody takes, in metres, and how much of that is over his hips
const EDGE = 0.03;                   // the part of the picture that is left free at the top
const SKY = 0.17;                    // how much further down than the middle they are where there is height to spare, as a part of it
const PUNCH = 0.17, SPENT = 0.2;     // how far it jumps in when a blow lands, as a part of the way, and how soon that is over, seconds

export class Framing {
  constructor() {
    this.at = V(0, 0, 0); this.dist = 1;
    this.cut = true;                 // whether it is to be there at once
    this.push = 0;                   // how much there is left of the last blow
    this.to = V(0, 0, 0); this.across = V(0, 0, 0); this.off = V(0, 0, 0);
  }

  /* a blow has landed. k: how hard */
  punch(k) { this.push = Math.max(this.push, k); }

  /* who: for both of them, where their hips are, how high the ground is under them, in the world, how much taller than most they are, whether they lie on it, and, for someone on his way up, how high he is going to get, peak. from: the way from what is looked at
     to the camera, of length 1. room: how many metres there are to be on either side of each. legs: how much of their legs may be left out. foot: how far down the picture goes before
     the panel begins, and up: how far its middle has been moved up, both as parts of its height. dt in seconds */
  aim(who, from, { fov, aspect, room, legs, foot, up, dt }) {
    const { to, across, off } = this, high = Math.tan(fov * Math.PI / 360), wide = high * aspect, tall = 2 * high * (foot - EDGE);
    const cos = Math.hypot(from.x, from.z), sin = from.y;
    across.crossVectors(UP, from).normalize();
    to.copy(who[0].hips).lerp(who[1].hips, 0.5);
    /* the nearer of the two takes up more of the picture and stands lower in it, so neither how far off it has to be nor
       what is in the middle can be told at once. Both are put right a few times over: l, r, lo and hi are how far the
       two of them reach to either side and down and up from the middle, as they are seen, and each has with it how far off
       that is from the camera. What is near moves a good deal more in the picture for the same step, so it is by that and
       not by how far off the middle is that a step has to be measured, or it swings to and fro and never settles */
    let dist = this.cut ? 12 : this.dist;
    for (let i = 0; i < 6; i++) {
      let l = Infinity, r = -Infinity, lo = Infinity, hi = -Infinity, least = 0, dl = 1, dr = 1, dlo = 1, dhi = 1;
      for (const { hips, floor, lies, more = 0, peak = -Infinity } of who) {
        const aside = lies ? Math.max(room, LIES) : room;
        off.subVectors(hips, to);
        const x = off.dot(across), near = (off.x * from.x + off.z * from.z) / cos, down = floor + legs - to.y, top = Math.max(floor + TALL, hips.y + OVER, peak + OVER) + more - to.y, z = near * cos;
        const d = Math.max(0.5, dist - z);
        least = Math.max(least, (Math.abs(x) + aside) / wide + z);
        const left = (x - aside) / d, right = (x + aside) / d, low = (down * cos - near * sin) / d, over = (top * cos - near * sin) / d;
        if (left < l) { l = left; dl = d; } if (right > r) { r = right; dr = d; }
        if (low < lo) { lo = low; dlo = d; } if (over > hi) { hi = over; dhi = d; }
      }
      const next = Math.max(least, dist + ((hi - lo) / tall - 1) * Math.min(dlo, dhi));
      // where there is more height than they need, most of what is over goes to the sky
      const spare = Math.max(0, foot - EDGE - (hi - lo) / (2 * high)), middle = (0.5 - up - (EDGE + foot) / 2 - spare * SKY) * 2 * high;
      to.addScaledVector(across, (l + r) / (1 / dl + 1 / dr)); to.y += ((lo + hi) / 2 - middle) * 2 / (1 / dlo + 1 / dhi) / cos;
      dist = next;
    }
    const k = this.cut ? 1 : 1 - Math.exp(-dt / (dist > this.dist ? WARY : LATE));
    this.cut = false;
    this.at.lerp(to, k); this.dist = lerp(this.dist, dist, k);
    this.push *= Math.exp(-dt / SPENT);
    return this.dist * (1 - PUNCH * this.push);
  }
}
