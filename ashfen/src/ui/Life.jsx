/* a health bar on a panel of the inked battle, drawn like the ones under the
   figures on the map (view/inked/bars.js): a slim strip that runs out to a
   point at both ends, light above and deep below.

   On the panel of a fight it drains: what a blow takes stays there pale for a
   moment and then runs out too. Every part of it is as long as the strip and
   slides along it, so that a blow moves it without anything being painted
   again. The panels over the map show what he has left at once. */

import { LIFE } from "./theme.js";

const HIGH = 9;       // px, the gilt line round it included
const TIP = 5;        // px each end takes to run to its point
const FALLS = 90;     // ms the life takes to drop to where a blow leaves it
const STAYS = 120, RUNS = 180;   // ms what is lost can be seen for, and takes to run out, however much it is

const POINTED = `polygon(0 50%, ${TIP}px 0, calc(100% - ${TIP}px) 0, 100% 50%, calc(100% - ${TIP}px) 100%, ${TIP}px 100%)`;

/* added to gothic.js's sheet */
export const LIFE_CSS = `
  .life { position: relative; flex: 1 1 0; min-width: 0; height: ${HIGH}px; clip-path: ${POINTED}; background: linear-gradient(#b99a62, #5d4424); }
  .life.right { transform: scaleX(-1); }
  .life-way { position: absolute; inset: 1px; overflow: hidden; clip-path: ${POINTED}; background: ${LIFE.none}; }
  .life-way i { position: absolute; inset: 0; clip-path: polygon(0 0, 100% 0, calc(100% - 4px) 100%, 0 100%); }
  .life-way .was { background: ${LIFE.lost}; }
  .life.drain i { transition: transform ${FALLS}ms ease-out; }
  .life.drain .was { transition: transform ${RUNS}ms ease-in ${STAYS}ms; }
  @media (prefers-reduced-motion: reduce) { .life.drain i, .life.drain .was { transition: none; } }
`;

const flat = ([light, deep]) => `linear-gradient(${light} 0 52%, ${deep} 52%)`;
const upTo = (k) => ({ transform: `translateX(${(Math.max(0, Math.min(1, k)) - 1) * 100}%)` });

/* all of them from 0 to 1. `loss` is what may be lost of `hp`, and `gain` what
   may be added to it: they pulse. `drain` lets it move, in a fight. `right`
   runs it from the right to the left */
export default function Life({ team, hp, loss = 0, gain = 0, drain, right }) {
  const tone = flat(LIFE[team] ?? LIFE.enemy);
  return (
    <div className={"life" + (drain ? " drain" : "") + (right ? " right" : "")}>
      <div className="life-way">
        {!loss && !gain && <i className="was" style={upTo(hp)} />}
        {gain > 0 && <i className="hp-mend" style={{ ...upTo(hp + gain), background: flat(LIFE.mend) }} />}
        {loss > 0 && <i className="hp-risk" style={{ ...upTo(hp), background: tone }} />}
        <i style={{ ...upTo(hp - loss), background: tone }} />
      </div>
    </div>
  );
}
