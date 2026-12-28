/* how finely the battle is drawn, and who decides it: the player, in
   Options, or the game ("Auto"), which starts on what this machine was last
   seen to keep up with and goes down a step when it misses frames. */

/* widest: the most pixels across, and most: how many in all, which is what
   counts in a window that is nearly square, like an unfolded phone. samples: how many to a pixel's edge. moon,
   lamp: how wide their shadow maps are. hairs: how many the brush over the
   backdrop has to a side. taps: how many times the picture is laid over
   itself for the smear of the camera's fall. turf: how much of the grass there is at their feet */
export const FINISH = {
  High: { widest: 2048, most: 2.6e6, samples: 4, moon: 2048, lamp: 2048, hairs: 3, taps: 22, turf: 1 },
  Medium: { widest: 1600, most: 1.45e6, samples: 2, moon: 2048, lamp: 1024, hairs: 2, taps: 16, turf: 0.85 },
  Low: { widest: 1200, most: 0.82e6, samples: 0, moon: 1536, lamp: 1024, hairs: 1, taps: 12, turf: 0.55 },
};
/* the way down: a level, and how much of its width */
const STEPS = [["High", 1], ["Medium", 1], ["Low", 1], ["Low", 0.8], ["Low", 0.64], ["Low", 0.5]];

const KEPT = "tactical-rpg-graphics-fit-2";      // the step Auto was last on
const TRIED = "tactical-rpg-graphics-tried-2";   // and the size of the window measure() last found one for
const clamp = (i) => Math.max(0, Math.min(STEPS.length - 1, i));
const recall = () => {
  const kept = localStorage.getItem(KEPT);
  return kept === null ? (matchMedia("(pointer: coarse)").matches ? 1 : 0) : clamp(Math.round(+kept) || 0);      // a phone or a tablet starts in the middle
};

const LATE_MS = 19;         // a frame that took longer than this was not there in time for a screen that shows sixty a second
const LOOK = 60;            // how many frames are looked at before anything is decided
const MANY = 0.25;          // and how many of them may be late
const REST = 20;            // frames to leave out after a step, while its pictures and shadows are made anew
const AIM_MS = 14;          // what one picture of a fight may take, from first to last

export class Finish {
  constructor() { this.choice = "Auto"; this.at = this.top = recall(); this.stuck = false; this.clear(); }
  clear(skip = 0) { this.n = -skip; this.late = this.sum = 0; }
  get now() { const [level, scale] = this.choice === "Auto" ? STEPS[this.at] : [this.choice, 1]; return { ...FINISH[level], level, scale }; }

  /* "Auto" or one of FINISH. Answers whether that is news */
  choose(choice) {
    if (choice === this.choice) return false;
    this.choice = choice; this.stuck = false; this.top = this.at; this.clear(REST);
    return true;
  }
  step(i) { this.at = i; localStorage.setItem(KEPT, i); }

  /* a frame that took so long. calm: whether this is a moment to change in.
     Answers whether it did. It goes by how many frames were late, not how
     late: one long wait while something is made says nothing about the rest */
  count(ms, calm) {
    if (this.choice !== "Auto" || this.stuck) return false;
    if (++this.n <= 0) return false;
    this.sum += ms;
    if (ms > LATE_MS) this.late++;
    if (this.n < LOOK || !calm) return false;
    const mean = this.sum / this.n, many = this.late > this.n * MANY;
    this.clear(many ? REST : 0);
    if (!many) return false;
    if (this.at === this.top) this.first = mean;
    if (this.at < STEPS.length - 1) { this.step(this.at + 1); return true; }
    /* all the way down and no faster for it: it is not the drawing that is
       slow, or the screen shows no more than this, so it may as well look good */
    this.stuck = true;
    if (mean < this.first * 0.9) return false;
    this.step(this.top);
    return true;
  }

  /* tries the levels on a fight, from the finest down, and stays with the
     first that is quick enough. ms: draws one at { level, scale } and says
     how long it took. from: which of the levels is the finest worth a try */
  async measure(ms, from = 0) {
    let i = from, took = 0;
    for (; i < 3; i++) { took = await ms({ ...FINISH[STEPS[i][0]], level: STEPS[i][0], scale: 1 }); if (took <= AIM_MS) break; }
    if (i === 3) { i = 2; while (i < STEPS.length - 1 && took * STEPS[i][1] ** 2 > AIM_MS) i++; }      // what is left to save is in the number of pixels
    this.step(i); this.top = i; this.stuck = false; this.clear(REST);
  }
  /* whether that has been done for a window of this size, on this visit or an earlier one */
  tried(w, h) { return localStorage.getItem(TRIED) === `${w}x${h}`; }
  note(w, h) { localStorage.setItem(TRIED, `${w}x${h}`); }
}
