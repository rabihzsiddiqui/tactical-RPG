/* whether this is a phone or a tablet. Those have a good graphics card for
   their size but little room to cool it, so a few things that nobody would
   see the lack of on a hand-sized screen are done the cheap way there: the
   large paintings at half the size, the paper's and the paint's grain out of
   a small picture in place of a sum, and sixty pictures a second at most.

   ?lean and ?lean=0 at the end of the address set it by hand, to compare. */

const asked = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("lean");
export const LEAN = asked !== null ? asked !== "0" : typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
