/* the weapon triangle, standing on the map in its bottom-left corner: a
   medallion for each of the three weapons and an arrow from each to the
   one it beats. It is part of the full window's HUD (FieldHud.jsx), and
   Options in the menu can take it off.

   It answers to whoever is being looked at. The weapon of the unit last
   tapped lights in that side's colour, and so do the two arrows that touch
   it: green where the match-up is good for the player, red where it is
   not. With a forecast up both weapons light, and only the arrow between
   them. A bow, a tome or a staff is outside the triangle and lights
   nothing. The medallions are forged and the arrows are blades, in the same
   gilt as the frames (gilt.js).

   A click opens the rest over it: the three match-ups in words, what they
   are worth, how the unit being looked at stands against the other side,
   and the way into the manual. The figures come from strikeCalc in
   core/combat.js, which has them written into its sums and not to hand;
   the manual's Combat page quotes the same ones. */

import { useState } from "react";
import { wep, triBonus } from "../core/combat.js";
import { BEATS } from "../core/data.js";
import { C, SERIF, DISPLAY, LIFE, rgba } from "./theme.js";
import { GILT, INK } from "./gilt.js";
import WeaponIcon from "./WeaponIcon.jsx";
import { FADE_MS, Rule } from "./UnitHud.jsx";
import { UNIT_W } from "./FieldHud.jsx";

const BOX = [120, 112];   // its drawing's own units
const R = 20;             // a medallion's radius in them
const GAP = 5;            // clear space between a medallion and an arrow's end
const BOW = 7;            // how far an arrow bends outward
const INSET = 8;          // px from the map's edges, the Menu button's own
const WIDTH = 252;        // px, the detail panel
const ICON = 23;          // a weapon's glyph, in the drawing's units
const DISCS = { none: ["#241c38", "#0f0c19"], player: ["#4f83cc", "#274b88"], enemy: ["#cf5548", "#8a1f28"] };   // a medallion's ground, light and deep

/* clockwise, so that every arrow runs clockwise too */
const AT = { sword: [60, 22], axe: [99, 89], lance: [21, 89] };
const NAMES = { sword: "Sword", axe: "Axe", lance: "Lance" };
const ORDER = ["sword", "axe", "lance"];

const SMALL = { fontFamily: SERIF, fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: C.rule };

/* added to App.jsx's style block. --tri is the emblem's width
   (HudLayer.jsx). The panel stands on the emblem, or beside it and over
   the unit panel where the view is too low for both, and scrolls sooner than leave the window. */
export const TRIANGLE_CSS = `
  .wtri { position: absolute; left: calc(${INSET}px + var(--in-l, 0px)); bottom: calc(${INSET}px + var(--in-b, 0px)); z-index: 18;
    transition: opacity ${FADE_MS}ms ease-out; }
  .wtri.off { opacity: 0; visibility: hidden; transition: opacity ${FADE_MS}ms ease-in, visibility 0s linear ${FADE_MS}ms; }
  .wtri-btn { display: block; padding: 0; background: none; border: none; outline: none; cursor: pointer;
    touch-action: manipulation; -webkit-tap-highlight-color: transparent; user-select: none; }
  .wtri-btn > svg { display: block; overflow: visible; width: var(--tri); height: auto; }
  .wtri-ring { stroke: ${C.gold}; stroke-opacity: 0.35; stroke-width: 0.8; }
  .wtri-btn:hover .wtri-ring, .wtri-btn:focus-visible .wtri-ring, .wtri.open .wtri-ring, .wtri-disc.player .wtri-ring, .wtri-disc.enemy .wtri-ring { stroke: ${C.parch}; stroke-opacity: 0.85; stroke-width: 1.2; }
  .wtri-arrow { transition: opacity ${FADE_MS}ms; }
  .wtri-more { position: absolute; left: 0; bottom: calc(100% + 8px); box-sizing: border-box; width: ${WIDTH}px; padding: 12px 13px 13px;
    max-height: calc(var(--view-h) - var(--tri) - ${INSET * 3}px - var(--in-t, 0px) - var(--in-b, 0px)); overflow-y: auto;
    background: ${rgba(C.table, 0.92)}; border: 1px solid rgba(0,0,0,0.7);
    outline: 1px solid ${rgba(C.gold, 0.7)}; outline-offset: -4px;
    animation: wtriIn ${FADE_MS}ms ease-out; }
  @keyframes wtriIn { from { opacity: 0; transform: translateY(6px); } }
  @container hud (max-height: 540px) {
    .wtri.open { z-index: 20; }
    .hud:has(.wtri-more) .fhud-hint { left: calc(var(--tri) + ${WIDTH + INSET * 3}px); }
    .wtri-more { left: calc(100% + 8px); bottom: 0; max-height: calc(var(--view-h) - ${INSET * 2}px - var(--in-t, 0px) - var(--in-b, 0px)); }
  }
  /* and beside the unit panel too, where that one, opened, reaches down to where it would stand */
  @container hud (min-width: 640px) and (max-height: 720px) {
    .hud:has(.uhud.open:not(.off)) .wtri-more { left: max(calc(100% + 12px), ${UNIT_W + 14}px); bottom: 0; }
    .hud:has(.uhud.open:not(.off)):has(.wtri-more) .fhud-hint { left: ${INSET + UNIT_W + 14 + WIDTH + INSET}px; }
  }
  .wtri-link { padding: 0; background: none; border: none; border-bottom: 1px solid ${rgba(C.gold, 0.6)}; cursor: pointer;
    font-family: ${SERIF}; font-size: 13px; line-height: 18px; color: ${C.gold}; touch-action: manipulation; }
  .wtri-link:hover, .wtri-link:focus-visible { color: ${C.parch}; border-color: ${C.parch}; }
  .wtri-x { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; margin: -7px -8px -7px 0; padding: 0;
    background: none; border: none; color: ${C.rule}; cursor: pointer; touch-action: manipulation; }
  .wtri-x:hover, .wtri-x:focus-visible { color: ${C.gold}; }
  @media (prefers-reduced-motion: reduce) { .wtri-more { animation: none; } }
`;

/* from one medallion to the next, bent a little away from the middle: a blade
   that swells toward its barbed head, which is turned the way the bend ends */
function arrow(from, to) {
  const [x0, y0] = AT[from], [x1, y1] = AT[to];
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  const ax = x0 + ux * (R + GAP), ay = y0 + uy * (R + GAP), bx = x1 - ux * (R + GAP), by = y1 - uy * (R + GAP);
  const cx = (ax + bx) / 2 + uy * BOW, cy = (ay + by) / 2 - ux * BOW;   // clockwise, so outward is to the left of the way it runs
  const turn = Math.atan2(by - cy, bx - cx), left = [], right = [];
  for (let i = 0; i <= 8; i++) {
    const k = i / 8, j = 1 - k, tx = j * (cx - ax) + k * (bx - cx), ty = j * (cy - ay) + k * (by - cy), t = Math.hypot(tx, ty), w = 0.3 + 1.7 * k;
    const x = j * j * ax + 2 * j * k * cx + k * k * bx, y = j * j * ay + 2 * j * k * cy + k * k * by;
    left.push(`${(x + ty / t * w).toFixed(1)} ${(y - tx / t * w).toFixed(1)}`); right.unshift(`${(x - ty / t * w).toFixed(1)} ${(y + tx / t * w).toFixed(1)}`);
  }
  return { shaft: "M" + [...left, ...right].join("L") + "Z", head: `translate(${bx} ${by}) rotate(${turn * 180 / Math.PI})` };
}
const ARROWS = ORDER.map((from) => ({ from, to: BEATS[from], ...arrow(from, BEATS[from]) }));
/* the thorn on the outside of each medallion, away from the middle of the three */
const MIDDLE = [(AT.sword[0] + AT.axe[0] + AT.lance[0]) / 3, (AT.sword[1] + AT.axe[1] + AT.lance[1]) / 3];
const outward = ([x, y]) => Math.atan2(y - MIDDLE[1], x - MIDDLE[0]) * 180 / Math.PI;

/* how an arrow is drawn while `eye` is looked at, against `foe` if there is
   a forecast: plain, out of it, or good or bad for the player */
function tone({ from, to }, eye, foe) {
  if (!eye || !AT[wep(eye).type]) return foe ? "out" : "plain";
  const e = wep(eye).type, f = foe && wep(foe).type;
  if (foe ? !(from === e && to === f) && !(from === f && to === e) : from !== e && to !== e) return "out";
  return (from === e) === (eye.team === "player") ? "good" : "bad";
}
/* light, deep and how much of it shows */
const TONES = { plain: [GILT[0], GILT[1], 1], out: ["#6d6353", "#4a4236", 0.6], good: [...LIFE.mend, 1], bad: [...LIFE.enemy, 1] };

function Emblem({ eye, foe }) {
  const lit = {};
  for (const u of [foe, eye]) if (u) lit[wep(u).type] = u.team;
  return (
    <svg viewBox={`0 0 ${BOX[0]} ${BOX[1]}`} aria-hidden="true">
      <defs>
        <linearGradient id="wtri-gilt" x1="0" x2="0" y1="0" y2="1"><stop stopColor={GILT[0]} /><stop offset="0.5" stopColor={GILT[1]} /><stop offset="1" stopColor={GILT[2]} /></linearGradient>
        {/* two flat tones that meet in a hard edge, as on the health bars */}
        {Object.entries(DISCS).map(([k, [light, deep]]) => (
          <linearGradient key={k} id={"wtri-" + k} x1="0.35" x2="0.65" y1="0" y2="1"><stop offset="0.44" stopColor={light} /><stop offset="0.44" stopColor={deep} /></linearGradient>
        ))}
      </defs>
      {ARROWS.map((a) => {
        const [light, deep, opacity] = TONES[tone(a, eye, foe)];
        return (
          <g key={a.from} className="wtri-arrow" style={{ opacity }} stroke={INK} strokeWidth="4" strokeLinejoin="round" paintOrder="stroke">
            <path d={a.shaft} fill={light} />
            <g transform={a.head}><path d="M7 0 L-6 -6.4 L-2.6 0 L-6 6.4 Z" fill={light} /><path d="M7 0 L-2.6 0 L-6 6.4 Z" fill={deep} stroke="none" /></g>
          </g>
        );
      })}
      {ORDER.map((t) => (
        <g key={t} transform={`translate(${AT[t][0]} ${AT[t][1]})`} className={"wtri-disc" + (lit[t] ? " " + lit[t] : "")}>
          <g transform={`rotate(${outward(AT[t])})`} stroke={INK} strokeWidth="3" paintOrder="stroke"><path d={`M${R + 8} 0 L${R - 2} -5 L${R - 2} 5 Z`} fill={GILT[1]} /><path d={`M${R + 8} 0 L${R - 2} -5 L${R - 2} 0 Z`} fill={GILT[0]} stroke="none" /></g>
          <circle r={R + 1.6} fill={INK} />
          <circle r={R - 1} fill={`url(#wtri-${lit[t] ?? "none"})`} stroke="url(#wtri-gilt)" strokeWidth="2.2" />
          <circle r={R - 4.2} fill="none" className="wtri-ring" />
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
    <div className="grid items-center" style={{ gridTemplateColumns: "1fr auto 1fr", columnGap: 8, lineHeight: "22px", fontFamily: SERIF }}>
      <span style={side}><WeaponIcon type={from} size={14} color={C.gold} />{NAMES[from]}</span>
      <span style={{ ...SMALL, letterSpacing: "0.12em" }}>beats</span>
      <span style={{ ...side, justifyContent: "flex-end" }}>{NAMES[BEATS[from]]}<WeaponIcon type={BEATS[from]} size={14} color={C.gold} /></span>
    </div>
  );
}

function Worth({ k, dmg, hit, color }) {
  return (
    <div className="flex items-baseline justify-between" style={{ fontFamily: SERIF, fontSize: 13, lineHeight: "18px", color: C.parchDim }}>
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
        {!inside ? <div>Bows, tomes and staves stand outside the triangle.</div>
          : !strong && !weak ? <div>No edge either way against anyone here.</div>
            : <>
                {strong && <div>Has the edge on {strong}</div>}
                {weak && <div>At a loss against {weak}</div>}
              </>}
      </div>
      <button className="wtri-link" style={{ marginTop: 8 }} onClick={onManual}>How combat works</button>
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
