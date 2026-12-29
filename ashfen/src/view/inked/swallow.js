/* a critical blow that grows out of the one before it. The first cut has
   carried his blade round behind him and left him low over his front leg, and
   that is as good as a wind-up. So he does not stand up again: he sinks a
   little further, turns his wrist over, looks up at the enemy from down there,
   and then cuts back the way he came, from the ground up. He goes up with it,
   once round in the air, and comes down low.

   The clips have nothing like it, so all of him is posed here: his hips and
   his feet as in whirl.js, his back and his head by which way they are to
   point (see carried() in rooted.js), his arms as in hold() in fighter.js. For
   the last of it he is given over to the clip that he goes home from.

   Times are in seconds from the start of it. x runs toward the enemy, y up
   and z off to his right, as in Line. */

import { track, tracks } from "../../remake/track.js";
import { footing, Rooted } from "./rooted.js";

const smooth = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const TURN = Math.PI * 2, RAISED = 0.3;      // how much further up his back is than that clip has it where the ground is not level, for he would have his face in it, radians

/* wind: until he is all the way down. glare: how long he stays there, looking. rise: from there until it lands. air: until he is on the floor again.
   deep: how high his hips are at the bottom of it, meets: when it lands, and high: at the top. away: how far back he comes down from where it has landed.
   ends: the clip he comes down in, from when on, and where that has his hips, his left foot and his right one, from his root: [ahead, up, to his right], metres */
export const SWALLOW = {
  wind: 0.3, glare: 0.44, rise: 0.17, air: 0.5, deep: 0.44, meets: 0.84, high: 1.6, away: 0.42,
  ends: { clip: "Sword_Regular_B", from: 0.27, stance: [[0.64, 0.6, 0.06], [0.05, 0.03, -0.28], [0.93, 0.02, 0.19]] },
};

/* his left arm, as [to his left, up, ahead]. REACH: his fist held out to us, where we see him over that shoulder while he is down */
const REACH = { upper: [0.45, -0.5, 0.7], fore: [-0.25, 0.55, 0.75], thumb: [-0.15, 0.85, -0.5] }, FREE = { upper: [0.35, -0.75, 0.7], fore: [0.05, -0.3, 1], thumb: [-0.6, 0.8, 0] };
const FLUNG = { upper: [0.85, -0.45, -0.45], fore: [0.7, -0.5, 0.1], thumb: [-0.4, 0.9, 0] }, TUCKED = { upper: [0.7, -0.55, 0.15], fore: [-0.25, 0.05, 1], thumb: [-0.3, 0.9, 0] };
/* by where the first blow has left his blade. turn: which way round he goes, 1 is to his left. The rest are [time from when it lands, ...] or, for the first
   two, how it is when he is down and when he goes. chest and look: [round to his left, how far it leans ahead, over to his right], hips: how they are bent, the same way about.
   His right arm is [to his right, up, ahead]. drawn: how it is while he is down, over: the same if he has turned his back to us and is seen over his shoulder, and
   arm: from there on. Both are made for the close-up of his face, so the blade is where it can be seen beside him and is no further from where the cut begins than one swing */
const LEADS = {
  // out behind his right side: up from there, across to the left and over his head. Seen over his shoulder he has it up behind that
  right: {
    turn: 1,
    chest: [[-0.95, 0.78, 0.1], [-1.12, 0.84, 0.12], [-0.07, [-0.45, 0.42, 0.05]], [0, [0.3, 0.08, -0.1]], [0.08, [0.75, -0.2, -0.2]], [0.3, [0.3, 0.05, 0]], [0.5, [0, 0.5, 0]]],
    look: [[0, -0.2, 0.08], [0, -0.32, 0.12], [0, [0, -0.05, 0]], [0.12, [0.4, -0.1, 0]], [0.5, [0, 0, 0]]],
    hips: [[0.35, -0.4, 0], [0.4, -0.5, 0], [0, [0, 0.2, 0]], [0.12, [-0.15, 0.3, 0]], [0.5, [0.2, 0, 0]]],
    drawn: [
      { upper: [0.55, -0.6, -0.5], fore: [0.75, -0.3, -0.3], blade: [0.3, 0.38, -0.85], edge: [0.75, -0.62, -0.02] },
      { upper: [0.5, -0.6, -0.6], fore: [0.72, -0.3, -0.4], blade: [0.25, 0.42, -0.87], edge: [0.77, -0.62, -0.08] },
    ],
    over: [
      { upper: [0.65, 0, -0.5], fore: [0.5, 0.35, -0.7], blade: [-0.25, 0.4, -0.9], edge: [-0.4, -0.75, -0.25] },
      { upper: [0.6, 0.05, -0.6], fore: [0.45, 0.4, -0.75], blade: [-0.3, 0.45, -0.88], edge: [-0.4, -0.75, -0.28] },
    ],
    arm: [
      [-0.075, { upper: [0.85, -0.5, 0.1], fore: [0.8, -0.38, 0.45], blade: [0.95, -0.28, 0.2], edge: [0, 0.15, 1] }],
      [0, { upper: [0.4, -0.35, 1], fore: [0.2, -0.05, 1], blade: [0.12, 0.08, 1], edge: [-0.7, 0.7, 0] }],
      [0.07, { upper: [0.05, 0.6, 0.85], fore: [-0.15, 0.85, 0.55], blade: [-0.5, 0.85, 0.3], edge: [-0.55, 0.2, -0.8] }],
      [0.17, { upper: [0.45, 0.85, 0.15], fore: [0.35, 1, -0.05], blade: [0.1, 0.9, -0.55], edge: [0.6, 0.3, -0.7] }],
      [0.33, { upper: [0.95, -0.02, -0.12], fore: [1, 0.3, -0.05], blade: [1, 0.02, -0.25], edge: [0.1, -0.3, 1] }],
    ],
  },
  // down across him to his left: back up from there, and over to the right. Seen over his shoulder he has it upright before his face
  left: {
    turn: -1,
    chest: [[0.85, 0.78, -0.1], [1, 0.84, -0.12], [-0.07, [0.4, 0.42, -0.05]], [0, [-0.3, 0.08, 0.1]], [0.08, [-0.7, -0.2, 0.2]], [0.3, [-0.3, 0.05, 0]], [0.5, [0, 0.5, 0]]],
    look: [[0, -0.2, -0.08], [0, -0.32, -0.12], [0, [0, -0.05, 0]], [0.12, [-0.4, -0.1, 0]], [0.5, [0, 0, 0]]],
    hips: [[0.35, 0.4, 0], [0.4, 0.5, 0], [0, [0, -0.2, 0]], [0.12, [-0.15, -0.3, 0]], [0.5, [0.2, 0, 0]]],
    drawn: [
      { upper: [-0.4, -0.7, 0.6], fore: [-0.9, -0.3, 0.2], blade: [-0.65, 0.3, -0.7], edge: [-0.6, -0.75, 0.24] },
      { upper: [-0.45, -0.7, 0.55], fore: [-0.95, -0.28, 0.1], blade: [-0.58, 0.34, -0.74], edge: [-0.62, -0.77, 0.14] },
    ],
    over: [
      { upper: [-0.3, -0.25, 0.85], fore: [-0.7, 0.6, -0.1], blade: [-0.2, 0.85, -0.25], edge: [-0.65, -0.1, 0.7] },
      { upper: [-0.36, -0.22, 0.82], fore: [-0.75, 0.6, -0.2], blade: [-0.22, 0.82, -0.36], edge: [-0.68, -0.1, 0.66] },
    ],
    arm: [
      [-0.075, { upper: [-0.2, -0.5, 0.9], fore: [-0.5, -0.35, 0.8], blade: [-0.85, -0.25, 0.45], edge: [0.35, 0.15, 0.9] }],
      [0, { upper: [0.25, -0.35, 1], fore: [0.15, -0.05, 1], blade: [0.05, 0.08, 1], edge: [0.7, 0.7, 0] }],
      [0.07, { upper: [0.7, 0.5, 0.6], fore: [0.7, 0.75, 0.3], blade: [0.7, 0.8, 0], edge: [0.5, 0.2, -0.8] }],
      [0.17, { upper: [0.8, 0.6, 0], fore: [0.7, 0.75, -0.2], blade: [0.6, 0.6, -0.6], edge: [0.3, 0.1, -0.9] }],
      [0.33, { upper: [0.95, -0.02, -0.12], fore: [1, 0.3, -0.05], blade: [1, 0.02, -0.25], edge: [-0.1, -0.3, -1] }],
    ],
  },
};

export class Swallow extends Rooted {
  /* lead: one of LEADS. meets: how far along the line his hips are to be when it lands. seen: how far round to his left he turns his face while he is down, for the camera, radians */
  constructor(line, A, kind, { lead, meets, seen = 0 }) {
    super(line, A, -1);
    const { f } = this, { wind, glare, rise, air, deep, high, away, ends: { stance } } = kind, how = LEADS[lead];
    f.feet.push = null;      // from where the first blow has left him
    this.hold();
    const { hips, prints } = this, down = wind, go = wind + glare, at = go + rise, all = at + air, top = at + air * 0.4, fore = prints[0].x > prints[1].x ? 0 : 1, x1 = meets - away;
    Object.assign(this, { A, kind, how, steep: 0, down, go, at, all, top, fore, late: false, bow: f.pitch });
    this.out = line.local(f.root.position); this.spot = x1 - stance[0][0];
    const { soles, sits, ...ground } = footing(line, this.spot, stance);
    Object.assign(this, ground);
    const low = line.rise(hips.x), mid = line.rise(Math.max(0, meets));
    this.x = track([[0, hips.x], [down, hips.x - 0.07], [go, hips.x - 0.1], [at, meets], [at + 0.12, meets + 0.03], [all, x1]]);
    this.y = track([[0, hips.y], [down, low + deep + 0.03], [go, low + deep], [at, mid + kind.meets], [top, mid + high], [all, sits + stance[0][1]]]);
    this.z = track([[0, hips.z], [go, hips.z], [all, stance[0][2]]]);
    this.round = track([[0, 0], [go, 0], [at, 0.2], [at + air * 0.5, 3.5], [all, TURN - 0.12], [all + 0.1, TURN]]);
    const keys = ([a, b, ...rest]) => tracks([[0, a], [down, a], [go, b], ...rest.map(([t, v]) => [at + t, v])]);
    const [a, b, ...rest] = how.look, aside = ([x, ...v]) => [x + seen, ...v], behind = seen * how.turn > 0, [c, d, ...on] = how.chest, over = ([x, y, z]) => (behind ? [x * 0.85, y * 0.85, z - 0.3 * how.turn] : [x, y, z]);      // the shoulder that is toward us then is let down, or his collar would be before his mouth
    this.trunk = keys([over(c), over(d), ...on]);
    this.look = keys([aside(a), aside(b), ...rest]); this.bent = keys(how.hips);
    this.right = keys([...(behind ? how.over : how.drawn), ...how.arm]); this.left = keys([...(behind && lead === "right" ? [REACH, REACH] : [FREE, FREE]), [0, FLUNG], [0.12, TUCKED], [0.33, FLUNG]]);
    /* his feet. The hind one swings through as he goes up and pulls the knee after it, the front one is what he pushes himself off with. Off the floor
       they are where they are from his hips, [to his right, up, ahead], and go round with him */
    const side = (i) => (i ? 1 : -1);
    this.steps = prints.map((p, i) => {
      const [ahead, up, aside] = stance[1 + i], land = { x: this.spot + ahead, y: soles[i] + up, z: aside }, hip = stance[0], end = [aside - hip[2], up - hip[1], ahead - hip[0]], pushes = i === fore;
      const leaves = pushes ? at + 0.03 : go + 0.02, lands = all - (i ? 0 : 0.05);
      const from = tracks(pushes ? [[at, [0.1 * side(i), -0.86, -0.3]], [at + 0.16, [0.1 * side(i), -0.8, -0.32]], [at + 0.3, [0.13 * side(i), -0.62, -0.12]], [lands, end]]
        : [[go, [0.12 * side(i), -0.5, -0.4]], [at, [0.13 * side(i), -0.42, 0.24]], [at + 0.18, [0.13 * side(i), -0.4, 0.26]], [at + 0.32, [0.14 * side(i), -0.52, 0.05]], [lands, end]]);
      const tip = track(pushes ? [[go, 0], [at, 0.5], [at + 0.15, 0.7], [lands - 0.08, 0.3], [lands, 0]] : [[go, 0.1], [at, 0.35], [lands - 0.1, 0.3], [lands, 0]]);
      return (t, w, out) => {
        const [r, y, a] = from(t), c = Math.cos(w), s = Math.sin(w), off = smooth(t, leaves, leaves + 0.09), down = smooth(t, lands - 0.1, lands);
        const X = this.x(t) + a * c + r * s, Y = this.y(t) + y, Z = this.z(t) - a * s + r * c, set = (n, v) => { const q = p[n] + (v - p[n]) * off; return q + (land[n] - q) * down - p[n]; };
        out.x = set("x", X); out.y = set("y", Y); out.z = set("z", Z); out.tip = tip(t);
        return out;
      };
    });
    this.feetAt = [{}, {}];
  }

  step(t) {
    const { A, f, line, out, spot, up, how, at, all, kind: { ends } } = this, w = how.turn * this.round(t), flex = { pelvis: this.bent(t) };
    A.whirl = w;
    if (this.done) return;
    const k = smooth(t, this.go, all), given = smooth(t, all - 0.17, all);      // how far he has been given over to the clip he comes down in
    line.put(A, out.x + (spot - out.x) * k, out.y + (up - out.y) * k);
    if (!this.late && t > at + 0.18) { this.late = true; f.play(ends.clip, { from: ends.from, fade: all - at - 0.2, speed: 0.12 }); f.mood("fierce"); }
    const on = smooth(t, 0, 0.16) * (1 - given);
    f.pose = { on, twist: 0, steady: true, l: this.left(t), r: this.right(t) };
    if (t >= all) { this.done = true; f.pose = { on: 0 }; if (this.keeps) f.flex = null; else { this.release(); return; } }
    f.pitch = this.bow * (1 - smooth(t, 0, 0.2)) - (this.keeps ? this.rakes + RAISED : 0) * given;
    flex.pelvis = flex.pelvis.map((v) => v * on);
    this.carried(flex, this.trunk(t), this.look(t), on);
    this.place({ x: this.x(t) - this.hips.x, y: this.y(t) - this.hips.y, z: this.z(t) - this.hips.z, flex }, this.steps.map((go, i) => go(t, w, this.feetAt[i])), this.keeps ? 1 : 1 - given);
  }
}
