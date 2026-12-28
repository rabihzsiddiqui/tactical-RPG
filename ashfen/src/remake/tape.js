/* the long sums that go into a figure, worked out on another core.

   A figure cannot be built anywhere but on the page: it is three thousand
   objects that all know each other. But nearly all of the time it takes goes
   into a few sums that come down to plain numbers, and into painting its
   cloth. So a worker builds the very same figure first, with a tape running,
   and every one of those results goes on the tape in the order it came. The
   page then builds the figure from the tape: whenever it comes to one of
   those sums, the answer is already there. Nothing may depend on chance while
   it is built, or the two would not come to the same places.

   Without a tape everything is worked out on the spot, as ever. */

let list = null, at = 0, playing = false, deep = 0;

/* what goes on the tape is how it was at that moment. The figure goes on to change the very same lists as it grows and shrinks */
const still = (v) => (ArrayBuffer.isView(v) ? v.slice() : v && Object.getPrototypeOf(v) === Object.prototype ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, still(x)])) : v);

/* name: which sum this is, and enough of what went into it to notice if the two have come apart.
   make: works it out. It has to come to something that can be sent from one thread to another: numbers, lists of them, or a picture */
export function kept(name, make) {
  if (!list || deep) return make();
  if (playing) {
    const [was, value] = list[at] ?? [];
    if (was === name) { at++; return value; }
    // it should never come to this. Whatever is still to be made is made here, and comes out the same
    console.warn("not on the tape:", name, "but", was);
    list = null;
    return make();
  }
  deep++;                                   // what is made on the way to it is in it already
  try { const value = make(); list.push([name, still(value)]); return value; }
  finally { deep--; }
}

/* the same for a cloth or a head of hair that has to come to rest first: where all its points are then. run: lets it fall */
export function settled(o, run) {
  if (!list || deep) { run(); return; }
  const { pos, old, time } = kept(`settle ${o.pos.length}`, () => { run(); return { pos: o.pos.slice(), old: o.old.slice(), time: o.time }; });
  o.pos.set(pos); o.old.set(old); o.time = time;
}

export const record = () => { list = []; playing = false; };
export const play = (tape) => { list = tape; at = 0; playing = true; };
export const stop = () => { list = null; };

/* takes the tape out, ready to be sent: [tape, what is handed over and not copied]. The paintings go as finished pictures, the right way up
   for the graphics card. small: for a phone, where the large ones are sent at half the size */
const LARGE = 1024 * 512;
export async function cut(small = false) {
  const tape = list, hand = new Set();
  list = null;
  const add = (v) => { if (ArrayBuffer.isView(v)) hand.add(v.buffer); else if (v && typeof v === "object") Object.values(v).forEach(add); };
  for (const entry of tape) {
    const c = entry[1];
    if (c instanceof OffscreenCanvas) {
      const half = small && c.width * c.height >= LARGE;
      entry[1] = await createImageBitmap(c, { imageOrientation: "flipY", premultiplyAlpha: "none", ...(half ? { resizeWidth: c.width >> 1, resizeHeight: c.height >> 1, resizeQuality: "high" } : {}) });
      hand.add(entry[1]);
      c.width = c.height = 0;
    } else add(c);
  }
  return [tape, [...hand]];
}
