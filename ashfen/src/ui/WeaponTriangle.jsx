/* the weapon triangle, standing on the map in its bottom-left corner: a
   medallion for each of the three weapons and an arrow from each to the
   one it beats. It is part of the full window's HUD (FieldHud.jsx), and
   Options in the menu can take it off.

   It answers to whoever is being looked at. The weapon of the unit last
   tapped lights in that side's colour, and so do the two arrows that touch
   it: green where the match-up is good for the player, red where it is
   not. With a forecast up both weapons light, and only the arrow between
   them. A bow, a tome or a staff is outside the triangle and lights
   nothing.

   A click opens the rest over it: the three match-ups in words, what they
   are worth, how the unit being looked at stands against the other side,
   and the way into the manual. The figures come from strikeCalc in
   core/combat.js, which has them written into its sums and not to hand;
   the manual's Combat page quotes the same ones. */

import { useState } from "react";
import { wep, triBonus } from "../core/combat.js";
import { BEATS } from "../core/data.js";
import { C, SERIF, DISPLAY, rgba } from "./theme.js";
import WeaponIcon from "./WeaponIcon.jsx";
import { FADE_MS, Rule } from "./UnitHud.jsx";

const BOX = [120, 112];   // its drawing's own units
const R = 20;             // a medallion's radius in them
const GAP = 5;            // clear space between a medallion and an arrow's end
const BOW = 7;            // how far an arrow bends outward
const INSET = 8;          // px from the map's edges, the Menu button's own
const WIDTH = 252;        // px, the detail panel
const ICON = 25;          // a weapon's glyph, in the drawing's units

/* clockwise, so that every arrow runs clockwise too */
const AT = { sword: [60, 22], axe: [99, 89], lance: [21, 89] };
const NAMES = { sword: "Sword", axe: "Axe", lance: "Lance" };
const ORDER = ["sword", "axe", "lance"];

const SMALL = { fontFamily: SERIF, fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: C.rule };

/* added to App.jsx's style block. --tri is the emblem's width, which grows
   with the window (FIELD_HUD_CSS). The panel stands on the emblem, or
   beside it in a short window, and scrolls sooner than leave the window. */
export const TRIANGLE_CSS = `
  .wtri { position: absolute; left: calc(${INSET}px + var(--in-l, 0px)); bottom: calc(${INSET}px + var(--in-b, 0px)); z-index: 18;
    transition: opacity ${FADE_MS}ms ease-out; }
  .wtri.off { opacity: 0; visibility: hidden; transition: opacity ${FADE_MS}ms ease-in, visibility 0s linear ${FADE_MS}ms; }
  .wtri-btn { display: block; padding: 0; background: none; border: none; outline: none; cursor: pointer;
    touch-action: manipulation; -webkit-tap-highlight-color: transparent; user-select: none; }
  .wtri-btn > svg { display: block; overflow: visible; width: var(--tri); height: auto; }
  .wtri-disc { fill: ${rgba(C.table, 0.9)}; stroke: ${rgba(C.gold, 0.7)}; stroke-width: 1.4; transition: fill ${FADE_MS}ms, stroke ${FADE_MS}ms; }
  .wtri-btn:hover .wtri-disc, .wtri-btn:focus-visible .wtri-disc, .wtri.open .wtri-disc { stroke: ${C.gold}; stroke-width: 2; }
  .wtri-btn .wtri-disc.player { fill: ${C.blue}; stroke: ${C.blueLite}; stroke-width: 2; }
  .wtri-btn .wtri-disc.enemy { fill: ${C.red}; stroke: ${C.redLite}; stroke-width: 2; }
  .wtri-arrow { transition: opacity ${FADE_MS}ms; }
  .wtri-more { position: absolute; left: 0; bottom: calc(100% + 8px); box-sizing: border-box; width: ${WIDTH}px; padding: 12px 13px 13px;
    max-height: calc(var(--view-h) - var(--tri) - ${INSET * 3}px - var(--in-t, 0px) - var(--in-b, 0px)); overflow-y: auto;
    background: ${rgba(C.table, 0.92)}; border: 1px solid rgba(0,0,0,0.7);
    outline: 1px solid ${rgba(C.gold, 0.7)}; outline-offset: -4px;
    animation: wtriIn ${FADE_MS}ms ease-out; }
  @keyframes wtriIn { from { opacity: 0; transform: translateY(6px); } }
  @media (max-height: 520px) {
    .wtri-more { left: calc(100% + 8px); bottom: 0; max-height: calc(var(--view-h) - ${INSET * 2}px - var(--in-t, 0px) - var(--in-b, 0px)); }
  }
  .wtri-link { padding: 0; background: none; border: none; border-bottom: 1px solid ${rgba(C.gold, 0.6)}; cursor: pointer;
    font-family: ${SERIF}; font-size: 13px; line-height: 18px; color: ${C.gold}; touch-action: manipulation; }
  .wtri-link:hover, .wtri-link:focus-visible { color: ${C.parch}; border-color: ${C.parch}; }
  .wtri-x { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; margin: -7px -8px -7px 0; padding: 0;
    background: none; border: none; color: ${C.rule}; cursor: pointer; touch-action: manipulation; }
  .wtri-x:hover, .wtri-x:focus-visible { color: ${C.gold}; }
  @media (prefers-reduced-motion: reduce) { .wtri-more { animation: none; } }
`;

/* from one medallion to the next, bent a little away from the middle, with
   its head turned the way the bend ends */
function arrow(from, to) {
  const [x0, y0] = AT[from], [x1, y1] = AT[to];
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  const ax = x0 + ux * (R + GAP), ay = y0 + uy * (R + GAP), bx = x1 - ux * (R + GAP), by = y1 - uy * (R + GAP);
  const cx = (ax + bx) / 2 + uy * BOW, cy = (ay + by) / 2 - ux * BOW;   // clockwise, so outward is to the left of the way it runs
  const turn = Math.atan2(by - cy, bx - cx) * 180 / Math.PI;
  return { line: `M${ax} ${ay} Q${cx} ${cy} ${bx} ${by}`, head: `translate(${bx} ${by}) rotate(${turn})` };
}
const ARROWS = ORDER.map((from) => ({ from, to: BEATS[from], ...arrow(from, BEATS[from]) }));

/* how an arrow is drawn while `eye` is looked at, against `foe` if there is
   a forecast: plain, out of it, or good or bad for the player */
function tone({ from, to }, eye, foe) {
  if (!eye || !AT[wep(eye).type]) return foe ? "out" : "plain";
  const e = wep(eye).type, f = foe && wep(foe).type;
  if (foe ? !(from === e && to === f) && !(from === f && to === e) : from !== e && to !== e) return "out";
  return (from === e) === (eye.team === "player") ? "good" : "bad";
}
const TONES = { plain: [C.gold, 0.85], out: [C.rule, 0.35], good: [C.mend, 1], bad: [C.redLite, 1] };

function Emblem({ eye, foe }) {
  const lit = {};
  for (const u of [foe, eye]) if (u) lit[wep(u).type] = u.team;
  return (
    <svg viewBox={`0 0 ${BOX[0]} ${BOX[1]}`} aria-hidden="true">
      {ARROWS.map((a) => {
        const [color, opacity] = TONES[tone(a, eye, foe)];
        return (
          <g key={a.from} className="wtri-arrow" style={{ opacity }}>
            {/* twice: a dark line under the coloured one, to stand off grass and snow alike */}
            {[["rgba(6,8,13,0.85)", 7], [color, 2.6]].map(([c, w]) => (
              <g key={w} fill={c} stroke={c} strokeLinejoin="round">
                <path d={a.line} fill="none" strokeWidth={w} />
                <path d="M4 0 L-4 -4.6 L-4 4.6 Z" transform={a.head} strokeWidth={w - 2.4} />
              </g>
            ))}
          </g>
        );
      })}
      {ORDER.map((t) => (
        <g key={t} transform={`translate(${AT[t][0]} ${AT[t][1]})`}>
          <circle r={R} className={"wtri-disc" + (lit[t] ? " " + lit[t] : "")} />
          <g transform={`translate(${-ICON / 2} ${-ICON / 2})`}>
            <WeaponIcon type={t} size={ICON} color={C.parch} />
          </g>
        </g>
      ))}
    </svg>
  );
}

function Versus({ from }) {
  const side = { display: "flex", alignItems: "center", gap: 6, fontSize: 14, color: C.parch };
  return (
    <div className="grid items-center" style={{ gridTemplateColumns: "1fr auto 1fr", columnGap: 8, lineHeight: "24px", fontFamily: SERIF }}>
      <span style={side}><WeaponIcon type={from} size={14} color={C.gold} />{NAMES[from]}</span>
      <span style={{ ...SMALL, letterSpacing: "0.12em" }}>beats</span>
      <span style={{ ...side, justifyContent: "flex-end" }}>{NAMES[BEATS[from]]}<WeaponIcon type={BEATS[from]} size={14} color={C.gold} /></span>
    </div>
  );
}

function Worth({ k, dmg, hit, color }) {
  return (
    <div className="flex items-baseline justify-between" style={{ fontFamily: SERIF, fontSize: 13, lineHeight: "20px", color: C.parchDim }}>
      <span>{k}</span>
      <span style={{ color }}>{dmg} damage, {hit} hit</span>
    </div>
  );
}

/* the living on the other side that `u` has the better or the worse of */
const against = (u, units, want) => [...new Set(units
  .filter((o) => o.team !== u.team && o.hp > 0 && triBonus(wep(u).type, wep(o).type) === want)
  .map((o) => o.name))].join(", ");

function Detail({ who, units, onManual, onClose }) {
  const inside = !!AT[wep(who).type];
  const strong = against(who, units, 1), weak = against(who, units, -1);
  return (
    <div className="wtri-more" role="group" aria-label="Weapon triangle, in detail">
      <div className="flex items-center justify-between">
        <span style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 14, letterSpacing: "0.12em", textTransform: "uppercase", color: C.parch }}>
          Weapon triangle
        </span>
        <button className="wtri-x" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 10 10" width={11} height={11} aria-hidden="true"><path d="M1 1 L9 9 M9 1 L1 9" stroke="currentColor" strokeWidth="1.6" /></svg>
        </button>
      </div>
      <Rule />
      {ORDER.map((t) => <Versus key={t} from={t} />)}
      <Rule faint />
      <Worth k="With the edge" dmg="+1" hit="+15" color={C.mend} />
      <Worth k="Against it" dmg={"\u22121"} hit={"\u221215"} color={C.redLite} />
      <Rule faint />
      <div style={{ fontFamily: SERIF, fontSize: 13, lineHeight: "20px", color: C.parchDim }}>
        <div style={{ color: C.parch }}>{who.name}, {wep(who).name}</div>
        {!inside ? <div>Outside the triangle: no edge either way.</div>
          : !strong && !weak ? <div>No edge either way against anyone here.</div>
            : <>
                {strong && <div>Has the edge on {strong}</div>}
                {weak && <div>At a loss against {weak}</div>}
              </>}
      </div>
      <Rule faint />
      <p style={{ margin: "0 0 9px", fontFamily: SERIF, fontSize: 12, lineHeight: "17px", color: C.rule }}>
        Bows, tomes and staves stand outside it. Tomes strike Res and ignore terrain cover.
      </p>
      <button className="wtri-link" onClick={onManual}>How combat works</button>
    </div>
  );
}

/* `eye` is the unit being looked at, or null, and `foe` the one a forecast
   sets it against. `lord` stands in for `eye` in the detail while nobody is
   picked. `off` fades the whole of it out. */
export default function WeaponTriangle({ eye, foe, lord, units, open, off, onToggle, onManual }) {
  /* what it showed last, so that it does not go dark on its way out */
  const [last, setLast] = useState({ eye, foe });
  if (!off && (last.eye !== eye || last.foe !== foe)) setLast({ eye, foe });
  const now = off ? last : { eye, foe };
  return (
    <div className={"wtri" + (off ? " off" : "") + (open ? " open" : "")}>
      {open && !off && <Detail who={now.eye || lord} units={units} onManual={onManual} onClose={onToggle} />}
      <button className="wtri-btn" onClick={onToggle} aria-expanded={open} aria-label="Weapon triangle: sword beats axe, axe beats lance, lance beats sword"
        title={open ? undefined : "Weapon triangle"}>
        <Emblem eye={now.eye} foe={now.foe} />
      </button>
    </div>
  );
}
