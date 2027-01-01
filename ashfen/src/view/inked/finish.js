/* how finely the battle is drawn, and who decides it: the player, in Options,
   or the game ("Auto").

   Auto goes for looks. It is always one of the three below, whole, so it can
   never look worse than Low does. It starts with the finest, or on a phone
   with the middle one, and takes a lower one only where the game is slow and
   is really faster with that. Often it is not: where it is the figures' own
   movements that take long, a coarser picture comes no sooner, it is only
   coarser. */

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
const LEVELS = Object.keys(FINISH), LAST = LEVELS.length - 1;
const rowOf = (level) => ({ ...FINISH[level], level });

/* what is known of this machine. at: the level Auto starts with. floor: the lowest that is any use, for those below it are no faster here. size: of
   the window measure() last tried them in */
const KEPT = "tactical-rpg-graphics-auto";
const recall = () => { try { return JSON.parse(localStorage.getItem(KEPT)); } catch { return null; } };

const WORTH = 0.8;          // a lower level has to do with this much of the time, or less, to be worth it: a quarter more pictures a second
const LOOK = 60;            // how many frames are looked at before anything is decided
const REST = 20;            // frames to leave out after a step, while its pictures and shadows are made anew
const ENOUGH_MS = 17;       // what one picture of a fight may take

export class Finish {
  constructor() {
    this.kept = { at: matchMedia("(pointer: coarse)").matches ? 1 : 0, floor: LAST, ...recall() };      // a phone or a tablet starts in the middle
    this.choice = "Auto"; this.at = this.kept.at;
    this.trying = false;      // whether the level it is on is only being tried
    this.clear();
  }
  /* before: how long a frame took in the last stretch of them, if a lower level might do better */
  clear(rest = 0) { this.took = []; this.least = 0; this.rest = rest; this.before = 0; }
  keep(what) { localStorage.setItem(KEPT, JSON.stringify(Object.assign(this.kept, what))); }
  get now() { return rowOf(this.choice === "Auto" ? LEVELS[this.at] : this.choice); }

  /* "Auto" or one of FINISH. Answers whether that is news */
  choose(choice) {
    if (choice === this.choice) return false;
    if (this.trying) this.back();
    this.choice = choice; this.clear(REST);
    return true;
  }
  /* it was only being tried. Always true, for the level has changed */
  back() { this.at--; this.trying = false; this.clear(REST); return true; }

  /* a frame that took so long. calm: whether that was the map, with nobody
     doing more than stand about. Only those count, for they are all alike, and
     one stretch of them can be held against the next. soonest: how long it
     would have taken if the drawing took no time at all. If even that would be
     no better there is nothing to gain. If it would, twice in a row, the next
     level down is given a try, and unless it is clearly faster that is the end
     of it, on later visits too. A step that was worth it is for this visit: a
     phone may only have been hot. Answers whether the level changed */
  count(ms, calm, soonest) {
    if (this.choice !== "Auto") return false;
    if (!calm) return this.trying && this.back();
    if ((this.at === this.kept.floor && !this.trying) || this.rest-- > 0) return false;
    this.least += soonest;
    if (this.took.push(ms) < LOOK) return false;
    const most = this.took.sort((a, b) => a - b).slice(0, LOOK * 0.9), mean = most.reduce((a, b) => a + b) / most.length;      // one long wait while something is made says nothing about the rest
    const { before } = this, hope = this.least / LOOK <= mean * WORTH;
    this.clear();
    if (this.trying) {
      if (mean > before * WORTH) { this.back(); this.keep({ floor: this.at }); return true; }
      this.trying = false;
    } else if (hope) {
      if (before) { this.at++; this.trying = true; this.clear(REST); }
      this.before = mean;
      return this.trying;
    }
    return false;
  }

  /* tries the levels on a fight and stays with the finest that is quick
     enough, or no slower than the lowest. It goes up from that one, for a
     machine is slower at first than once it has got going, and that must not
     count against the finer ones. ms: draws one of them and says how long a
     picture took. size: of the window. from: which is the finest worth a try */
  async measure(ms, size, from = 0) {
    const took = (i) => ms(rowOf(LEVELS[i])), slow = (await took(from)) > ENOUGH_MS;
    let at = from;
    if (slow) {
      const most = Math.max(ENOUGH_MS, (await took(at = LAST)) / WORTH);
      while (at > from && (await took(at - 1)) <= most) at--;
    }
    this.at = at; this.trying = false; this.clear(REST);
    this.keep({ at, floor: slow ? at : LAST, size });
  }
  /* whether that has been done for a window of this size, on this visit or an earlier one */
  tried(size) { return this.kept.size === size; }
}
