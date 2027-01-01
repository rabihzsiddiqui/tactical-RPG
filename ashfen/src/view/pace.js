/* when the next picture is due.

   A browser asks for one every time the screen can show one, up to 240 times
   a second. If the machine makes most of them in time and misses the rest, a
   movement goes in long and short steps, and looks worse than fewer pictures
   evenly spaced. So a picture is drawn on every beat of the screen, on every
   other one, or on every third, and so on, whichever the machine can keep up
   with. When it falls behind it takes the next slower beat, and after a while
   it tries the quicker one again, each time it was in vain a little later.

   It never goes slower of its own accord than about sixty a second: from
   there on every picture counts. */

const SLOWEST = 17.5;            // milliseconds between two pictures
const BEATS = 40, PICTURES = 50; // how many beats the screen's rate is taken from, and how many pictures it is judged by
const LATE = 0.16, WELL = 0.04;  // the share of them that came late from which it is too quick, and up to which all is well
const REST = 4000, LONGEST = 64000;  // milliseconds until the quicker beat is tried again, the first time and at the most
const OWN = 3, SIXTY = 1000 / 60;    // milliseconds the browser itself is at work on a picture, about, and between two of them at sixty a second

/* least: how many milliseconds there are between two pictures at the least */
export function createPace(least) {
  const beats = [];
  let last = 0, drawn = -Infinity, beat = 0, every = 1, seen = 0, late = 0, rest = REST, again = 0, trying = false;
  const first = () => Math.max(1, Math.ceil((least - 0.6) / beat));
  const anew = () => { seen = late = 0; };
  const judge = (now) => {
    const share = late / seen;
    anew();
    if (share > LATE && (every + 1) * beat <= SLOWEST) {
      every++;
      if (trying) rest = Math.min(LONGEST, rest * 2);
      trying = false; again = now + rest;
    } else if (trying) { if (share <= WELL) { trying = false; rest = REST; again = now + rest; } }
    else if (share <= WELL && every > first() && now > again) { every--; trying = true; }
  };
  return {
    /* whether to draw one now. To be asked on every beat, with its time */
    due(now) {
      const gap = now - last;
      last = now;
      if (gap > 0 && gap < 60) beats.push(gap);
      if (beats.length >= BEATS) {       // the quick ones are the screen's own, the others were held up
        const quick = beats.sort((a, b) => a - b)[BEATS >> 2], times = Math.round(quick / beat);
        beats.length = 0;
        if (!beat || Math.abs(quick - Math.max(1, times) * beat) > beat * 0.15) { beat = quick; every = first(); anew(); }   // twice as long is the same screen, and a machine that always misses one
      }
      const wait = now - drawn;
      if (!beat) { if (wait < least) return false; drawn = now; return true; }
      if (wait < (every - 0.5) * beat) return false;
      drawn = now; seen++;
      if (wait > (every + 0.5) * beat) late++;
      if (seen >= PICTURES) judge(now);
      return true;
    },
    /* how long after the last one a picture can come at the soonest, if the page's own work on it takes so long and the drawing nothing. More than sixty
       a second are not asked for. A screen shows no fewer than that either: if it looks slower, that is the drawing holding up the browser */
    soonest(work) { const b = Math.min(beat || SIXTY, SIXTY); return Math.max(SIXTY, Math.ceil((work + OWN) / b) * b); },
    /* the screen's own rate, a second, or 0 if it is not known yet */
    get rate() { return beat && Math.round(1000 / beat); },
  };
}
