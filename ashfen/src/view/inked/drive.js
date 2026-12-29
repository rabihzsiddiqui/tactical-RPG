/* how Bram strikes: once, and with everything he has.

   He is not quick, but there is a hundredweight of steel on him, and all of it is behind the point of his spear. He goes back onto his hind leg with the shaft
   drawn far past his ribs, and then all of him goes forward in one piece: the front foot falls like a hammer, his hips turn, his arm goes out straight, and from the
   heel he has pushed himself off with to the point of the spear he is one line. His weight carries him on into that until his knee has caught it.

   It is one thrust. From the moment he sets off the point gets faster until it lands and then slower until it stands still, and nothing comes after that but getting
   it back. So the blow has done all it does by the time it is there: it throws whoever it hits, see thrown in struck.js. For a critical one he takes a run at it.
   His shield has no part in any of it but to be out of the way: he strikes with the spear and with nothing else.

   What is posed and what is not is in lunge.js, which does everything that is the same for anyone with a spear. How the shield lags behind his arm and swings
   out is in heft.js. Times are in seconds, places in metres and turns in radians. */

import * as THREE from "three";
import { track, tracks } from "../../remake/track.js";
import { GUARD, Lunge } from "./lunge.js";

const { lerp, smoothstep } = THREE.MathUtils;

/* close: how far ahead of his hips his fist is when the point lands, and reach: how much further that gets while he goes on into it. deep: how far his hips go on, if it hits
   or goes by, and jars: how far if it is stopped. stride: how much longer his step is than a lancer's, for he has to have room to go on into. low: how far under the middle
   of a chest it goes in. dips: how far his fist drops on its way past his ribs, or it would go through his armpit. steady: how fast his elbow may go round, radians a
   second. out: how long he stays stretched out like that. For the rest see LUNGE */
const BLOW = {
  steady: 17, close: 0.84, reach: 0.11, deep: 0.32, jars: 0.14, stride: 0.2, low: 0.24, dips: 0.12, out: 0.3, hold: 0.6,
  from: [-0.5, -0.3, 0.38], elbow: [[1, -0.5, 0], [0.45, -1, 0]], turn: [-1.05, 0.74, 1.02], bow: [0.1, 0.42, 0.54], sink: 0.25,
};
export const DRIVE = {
  first: { ...BLOW, draw: 0.3, drive: 0.18 },
  again: { ...BLOW, draw: 0.32, drive: 0.18 },
  crit: { ...BLOW, draw: 0.17, drive: 0.35, start: -1.1, deep: 0.46, stride: 0.26, sink: 0.27, out: 0.36, hold: 0.68 },
};

/* the shield, as poses for hold() in fighter.js. WARD: in front of him, as in his stance (see stance.arm in bram.js, which has to be the same). FLUNG: thrown back behind him
   as his other shoulder goes forward, for the balance, and so that nothing hides the thrust from whichever side it is seen. HANGS: half way between the two, when it goes
   past his hip on a hanging arm. Without that his thumb would point along his forearm for a moment, and the shield would turn over in one frame */
export const WARD = { upper: [0.35, -1, 0.45], fore: [-0.75, 0.12, 0.8], thumb: [0, 1, -0.12] };
const HANGS = { upper: [0.45, -1, -0.05], fore: [0.2, -1, 0.25], thumb: [0, 0.2, 1] }, FLUNG = { upper: [0.5, -0.35, -1.05], fore: [0.35, -0.45, -0.95], thumb: [0, -0.9, 0.43] };
const swung = (k) => Object.fromEntries(Object.entries(HANGS).map(([n, half]) => [n, half.map((h, i) => { const a = WARD[n][i], b = FLUNG[n][i]; return lerp(lerp(a, 2 * h - (a + b) / 2, k), lerp(2 * h - (a + b) / 2, b, k), k); })]));   // from 0 in front of him to 1 behind him, in one bow

const FAST = 17;      // how fast his fist goes past him when the point lands, metres a second
/* a foot that is put down hard: up by the middle of the way, and then it falls */
const stamps = (from, to, high) => (t) => { const u = (t - from) / (to - from); return u <= 0 || u >= 1 ? 0 : high * (u < 0.55 ? smoothstep(u, 0, 0.55) : 1 - ((u - 0.55) / 0.45) ** 2); };

export class Drive extends Lunge {
  makes({ ends, at, lands, far, went, fore, home, heel, pace, past }) {
    const { kind, hips, all } = this, { draw, drive, turn, bow, sink, start = 0, dips, close, reach, stride, out } = kind;
    const more = ends === "block" ? kind.jars : kind.deep, goes = draw + drive * 0.5, still = at + 0.16, free = at + out, loose = free + 0.18;
    this.x = track([[0, start], ...(pace ? [[draw, past]] : [[draw * 0.5, start - 0.1], [draw * 0.92, start - 0.2]]), [goes, lerp(pace ? past : start, went, pace ? 0.42 : 0.35)], [lerp(goes, at, 0.5), lerp(pace ? past : start, went, pace ? 0.7 : 0.65)], [at, went], [at + 0.042, went + more * 0.6], [still, went + more], [free, went + more * 1.04], [loose, went + more - 0.22], [all, went + more - 0.34]], pace);
    this.y = track([[0, 0], [draw * 0.6, -0.1], [draw * 0.97, -0.15], [goes, -0.03], [at, -sink * 0.8], [at + 0.1, -sink * 1.2], [free, -sink * 1.24], [loose, -sink * 0.55], [all, -sink * 0.75]]);
    this.turns = track([[0, 0], [draw * 0.6, turn[0] * 0.65], [draw, turn[0]], [draw + drive * 0.3, turn[0] * 0.92], [at, turn[1]], [at + 0.08, turn[2]], [free, turn[2]], [loose + 0.03, -0.5], [all, -0.2]]);
    this.leans = track([[0, 0], [draw * 0.85, bow[0]], [goes, bow[1] * 0.85], [at, bow[1]], [at + 0.1, bow[2]], [free, bow[2]], [loose, -0.08], [all, bow[1] * 0.3]]);
    this.tilts = (t) => this.leans(t) * 0.62 * smoothstep(t, 0, draw * 0.5) * (1 - smoothstep(t, all - 0.16, all));
    this.hipped = (t) => this.turns(t) * 0.3 * (1 - smoothstep(t, all - 0.2, all));
    this.bent = () => 0;
    this.grip = () => 1;      // his arm sets out for it at once, or it would be straight for a moment between the one and the other, and turn over

    /* how far ahead of his hips his fist is. It stays behind until his body has got going, and then it is faster every moment until the point is there. What it meets takes nearly all of that away */
    const sets = draw * 0.97, back = -0.48, loads = track([[0, 0], [draw * 0.6, -0.38], [sets, back]]), pulls = track([[free, close + reach], [loose, 0.02], [all, -0.1]]), late = (FAST * (at - sets)) / (close - back);
    const ahead = (t) => (t < sets ? loads(t) : t < at ? lerp(back, close, ((t - sets) / (at - sets)) ** late) : t < free ? close + reach * (1 - Math.exp((at - t) / 0.03)) : pulls(t));
    this.s = (t) => far + (hips.x + this.x(t) + ahead(t) - lands) / Math.max(0.5, this.way.x);
    const u = [draw + drive * 0.05, at], dip = track([[u[0], 0], [lerp(...u, 0.5), dips], [u[1], 0]]), falls = track([[free + 0.05, 0], [loose + 0.09, 0.27], [all, 0.24]]);
    this.drops = (t) => dip(t) + falls(t);
    this.sags = track([[free + 0.08, 0], [loose + 0.07, 0.24], [all, 0.12]]);
    const flung = track([[0, 0], [draw * 0.85, 0], [at + 0.02, 1], [free, 1], [all - 0.02, 0]]); this.shield = (t) => swung(flung(t));
    const [drawn, long] = kind.elbow, by = [1, -0.35, -0.3];
    this.elbow = tracks([[draw * 0.4, GUARD.elbow], [draw * 0.8, drawn], [draw + drive * 0.1, drawn], [draw + drive * 0.45, by], [draw + drive * 0.6, by], [at, long], [free, long], [free + 0.13, by], [all, drawn]]);

    /* his feet. The front one comes down hard, far ahead of him, and the other one is dragged after */
    const step = this.go[fore], drags = this.go[1 - fore], up = stamps(heel, home, 0.3), low = step(home, {}).y, first = step(heel, {}).y, tail = track([[at + 0.03, 0], [at + 0.2, more * 0.6]]);
    this.go[fore] = (t, o) => { step(t, o); o.x += stride * smoothstep(t, heel, home); if (t > heel && t < home) o.y = up(t) + low * smoothstep(t, heel, home) + (1 - smoothstep(t, heel, lerp(heel, home, 0.3))) * first; return o; };
    this.go[1 - fore] = (t, o) => { drags(t, o); o.x += tail(t); return o; };
  }
}
