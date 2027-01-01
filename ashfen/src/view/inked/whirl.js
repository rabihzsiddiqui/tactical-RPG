/* from one blow straight into the next, with a turn all the way round in
   between: the first cut carries him on round, off the floor, and comes out of
   it as the second.

   The clip of that second blow has his arms and his blade, held back on the
   way round so that it is let go at the end of it. The rest is done here: his
   hips go over in one low leap, and each foot goes round them, drawn in, from
   where it stood to where that clip has it when the blow lands. By then he is
   all the clip's again.

   Times are in seconds from the start of it. x runs toward the enemy, y up
   and z off to his right, as in Line. */

import { track } from "../../remake/track.js";
import { HEAD, Rooted, SPINE, bend } from "./rooted.js";

const smooth = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const TURN = Math.PI * 2;

/* all: until the blow lands. on: how long he goes on turning after that. high: how high his hips are at the top of it, metres.
   lands: when the blow does in its clip, and held: how long before that it begins to be held back. stance: where the clip has his
   hips and his feet, the hind one and the front one, as the blow lands: [ahead, up, to his right] from his root, metres */
export const WHIRL = { all: 0.46, on: 0.12, high: 1.06, held: 0.04 };
/* his blade goes up beside him on its way from the end of the one blow to the beginning of the other. Left alone it would go round under him. As in hold() in fighter.js */
const OVER = { twist: 0, l: { upper: [0.8, -0.55, 0.1], fore: [0.45, 0, 1], thumb: [-0.5, 0.8, 0] }, r: { upper: [0.85, 0.2, -0.3], fore: [0.15, 1, 0.15], blade: [0.12, 1, -0.35], edge: [0, 0.35, 1] } };

export class Whirl extends Rooted {
  /* spot: where along the line his root is to be when it lands */
  constructor(line, A, kind, { spot }) {
    super(line, A, -1);
    this.f.feet.push = null;      // from where the first blow has left him
    Object.assign(this, { A, kind, steep: Infinity, spot });
    this.hold();
    const { hips, prints, hind } = this, { all, on, high, held, lands, stance } = kind, up = line.rise(Math.max(0, spot)), from = line.local(this.f.root.position);
    const [hip, back, fore] = stance.map(([x, y, z]) => ({ x: spot + x, y: up + y, z }));
    this.out = from; this.up = up; this.all = all;
    this.turn = track([[0, 0], [all * 0.2, 0.09], [all * 0.55, 0.52], [all, 0.965], [all + on, 1]]);
    /* the clip gathers speed until it runs as it was made to, just before the blow lands */
    const pace = lands - held, full = all - held;
    this.time = (t) => (t < full ? pace * (t / full) ** (full / pace) : lands - all + t);
    this.x = track([[0, hips.x], [all * 0.2, hips.x + (hip.x - hips.x) * 0.12], [all * 0.85, hip.x - 0.03], [all, hip.x]]);
    this.y = track([[0, hips.y], [all * 0.14, hips.y - 0.03], [all * 0.52, high + (hips.y + hip.y - 1.3) * 0.5], [all, hip.y]]);
    this.z = track([[0, hips.z], [all, hip.z]]);
    this.lean = track([[0, 0], [all * 0.25, -0.05], [all * 0.55, -0.2], [all, 0]]);
    /* the hind foot of this stance may be the front one of the next. It is always the left one that ends up behind, for a cut from the left */
    const leaves = [], down = [];
    leaves[hind] = 0.05; leaves[1 - hind] = 0.17; down[0] = 0.84; down[1] = 1;
    this.go = prints.map((p, i) => {
      const end = i ? fore : back, a = { x: p.x - hips.x, z: p.z - hips.z }, b = { x: end.x - hip.x, z: end.z - hip.z }, r0 = Math.hypot(a.x, a.z), r1 = Math.hypot(b.x, b.z), w0 = Math.atan2(a.z, a.x);
      let w1 = Math.atan2(b.z, b.x); while (w1 < w0 + TURN * 0.5) w1 += TURN; while (w1 > w0 + TURN * 1.5) w1 -= TURN;      // round to his right, z being on that side
      const t0 = leaves[i] * all, t1 = down[i] * all;
      return (t, out) => {
        const k = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))), e = smooth(k, 0, 1), up = Math.sin(Math.PI * k), r = (r0 + (r1 - r0) * e) * (1 - 0.62 * up), w = w0 + (w1 - w0) * (0.35 * k + 0.65 * e);
        const X = k < 1 ? this.x(t) + Math.cos(w) * r : end.x, Z = k < 1 ? this.z(t) + Math.sin(w) * r : end.z, u = Math.min(1, k * 6);      // off its print at first, and round his hips from then on
        out.x = (k ? p.x + (X - p.x) * u : p.x) - p.x; out.z = (k ? p.z + (Z - p.z) * u : p.z) - p.z;
        out.y = (end.y - p.y) * e + (i === hind ? 0.42 : 0.3) * up; out.tip = 0.55 * Math.sin(Math.PI * Math.min(1, k * 1.15));
        return out;
      };
    });
    this.at = [{}, {}];
  }
  step(t) {
    const { A, all, line, out, spot, up, f } = this, e = this.turn(t), k = Math.min(1, t / all), flex = {};
    A.whirl = -TURN * e;
    if (this.done) return;
    line.put(A, out.x + (spot - out.x) * smooth(k, 0, 1), out.y + (up - out.y) * smooth(k, 0, 1));
    f.now.time = this.time(Math.min(t, all));
    f.pose = { ...OVER, on: smooth(t, 0, 0.09) * (1 - smooth(t, 0.1, 0.24)) };
    if (t >= all) { this.done = true; this.release(); return; }
    const over = Math.sin(Math.PI * k);
    bend(flex, SPINE, -0.12 * over, 0, 0); bend(flex, HEAD, 0.1 * over, 0.35 * Math.cos(Math.PI * k) * over, 0);
    this.place({ x: this.x(t) - this.hips.x, y: this.y(t) - this.hips.y, z: this.z(t) - this.hips.z, lean: this.lean(t), flex }, this.go.map((go, i) => go(t, this.at[i])), 1 - smooth(k, 0.86, 1));
  }
}
