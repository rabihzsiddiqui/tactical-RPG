/* the canvas a number in the inked battle is drawn on, see toll.js and pyre.js. scene.js
   (toll()) says where it goes, keeps it beside whoever it belongs to while the
   camera moves, and has it drawn, all through `hold` */

import { pyre } from "./pyre.js";
import { blow, heal } from "./toll.js";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* f: scene.js's { id, text, kind, hold }. hold.size: how large, hold.sharp: device px to one of the html's */
export default function Toll({ f: { id, text, kind, hold } }) {
  const on = (el) => {
    if (!el || hold.draw) return;      // react calls this again each time the page is worked out anew
    const S = hold.sharp * hold.size, art = (kind === "heal" ? heal : hold.burns ? pyre : blow)(text, S, { ...hold.how, crit: kind === "crit", seed: id, still: still() }), c = el.getContext("2d"), [w, h] = art.half;
    el.width = Math.ceil(2 * w * S); el.height = Math.ceil(2 * h * S); el.style.width = 2 * w * hold.size + "px"; el.style.height = 2 * h * hold.size + "px"; el.style.margin = `${-h * hold.size}px 0 0 ${-w * hold.size}px`;
    hold.draw = (x, y, t) => {
      el.style.transform = `translate(${x}px, ${y}px)`;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height); c.setTransform(S, 0, 0, S, el.width / 2, el.height / 2);
      if (t < art.ms) art.draw(c, t);
    };
  };
  return <canvas ref={on} className="toll" role="img" aria-label={text} />;
}
