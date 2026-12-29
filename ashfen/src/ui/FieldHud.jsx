/* what lies over the map when the map has the whole window, which so far is
   the inked test battle's, /?duel. The original game keeps its frame, with
   a header over the map and cards beside it, and uses none of this.

     top left      where this is, the turn, the phase, the foes left
     top right     Menu (PauseMenu.jsx), and under it the two switches that
                   have to stay one tap from the board
     bottom left   the weapon triangle (WeaponTriangle.jsx)
     bottom        the next thing to do
     bottom right  zoom (ZoomButtons.jsx)

   The corners are where the board leaves room: it narrows toward the top.
   What used to fill the cards is in the menu and the manual. The names and
   the hint have no panel round them, only the night darkened behind them,
   so that the picture is not boxed in. How it is all dressed is in gothic.js.
   All of it goes while a fight is on
   and comes back after. */

import { LEVEL_NAME } from "../core/map.js";
import { C, SERIF, DISPLAY, SCRIM_RGB, rgba } from "./theme.js";
import { RuleBtn } from "./primitives.jsx";
import { FADE_MS } from "./UnitHud.jsx";

const INSET = 8;       // px from the edges, the Menu button's own
const PLAQUE_H = 52;   // px, the names' height, which the unit panel opens under
export const UNIT_W = 244;    // px, the unit panel: "Mercenary" in capitals is wider in this lettering than in the original's, and the frame's corners want some room
const COLUMN = 76;     // px, the Menu button and the switches under it

/* added to App.jsx's style block after the other panels', since it moves
   some of them: .full is on the root when the map has the window. --in-*
   are what the device keeps for itself at each edge, 0 on most, and --tri
   is the weapon triangle's width, which the hint keeps clear of. Those and
   the scale of it all come from the sheet it lies on, HudLayer.jsx. */
export const FIELD_HUD_CSS = `
  .ashfen.full { --view-h: 100vh; }
  @supports (height: 100dvh) { .ashfen.full { --view-h: 100dvh; } }
  .full .pm-open { top: calc(${INSET}px + var(--in-t)); right: calc(${INSET}px + var(--in-r)); width: ${COLUMN}px; padding: 0 0 0 0.18em; }
  .full .uhud { top: calc(${INSET * 2 + PLAQUE_H}px + var(--in-t)); left: calc(${INSET}px + var(--in-l)); width: ${UNIT_W}px; }
  .full .zoom { top: auto; bottom: calc(${INSET}px + var(--in-b)); right: calc(${INSET}px + var(--in-r)); transform: none; }
  .fhud { position: absolute; transition: opacity ${FADE_MS}ms ease-out; }
  .fhud.off { opacity: 0; visibility: hidden; transition: opacity ${FADE_MS}ms ease-in, visibility 0s linear ${FADE_MS}ms; }
  .fhud-name { top: 0; left: 0; z-index: 17; box-sizing: border-box; pointer-events: none;
    height: calc(${INSET + PLAQUE_H + 26}px + var(--in-t)); width: calc(360px + var(--in-l));
    padding: calc(${INSET + 4}px + var(--in-t)) 0 0 calc(${INSET + 8}px + var(--in-l));
    background: radial-gradient(ellipse 100% 100% at 0 0, rgba(${SCRIM_RGB},0.86), rgba(${SCRIM_RGB},0.55) 45%, rgba(${SCRIM_RGB},0) 100%); }
  .fhud-side { top: calc(${INSET * 2 + 44}px + var(--in-t)); right: calc(${INSET}px + var(--in-r)); z-index: 18;
    display: flex; flex-direction: column; gap: ${INSET}px; width: ${COLUMN}px; }
  .fhud-side .rbtn { padding: 0 0 0 0.08em; font-size: 11px; letter-spacing: 0.08em; }
  .fhud-hint { left: calc(var(--tri) + 16px); right: calc(var(--tri) + 16px); bottom: calc(${INSET + 4}px + var(--in-b)); z-index: 17; pointer-events: none;
    display: flex; justify-content: center; }
  .fhud-hint span { padding: 7px 44px; text-align: center; text-wrap: balance; font-family: ${SERIF}; font-size: 14px; line-height: 19px;
    letter-spacing: 0.03em; text-shadow: 0 1px 2px rgba(0,0,0,0.9);
    background: radial-gradient(closest-side, rgba(${SCRIM_RGB},0.85), rgba(${SCRIM_RGB},0.6) 60%, rgba(${SCRIM_RGB},0)); }
  @container hud (max-width: 599px) {
    .fhud-hint { right: 60px; }
    .fhud-hint span { padding: 7px 14px; font-size: 13px; line-height: 17px; }
  }
`;

const LABEL = { fontFamily: SERIF, fontSize: 13, lineHeight: "18px", letterSpacing: "0.03em" };
const Dot = () => <span aria-hidden="true" style={{ width: 4, height: 4, transform: "rotate(45deg)", background: rgba(C.gold, 0.8) }} />;

/* `off` fades all of it out, for a fight and for the menu */
export default function FieldHud({ g, hint, nudge, off, onDanger, onAuto }) {
  const cls = (name) => `fhud ${name}` + (off ? " off" : "");
  const foes = g.units.filter((u) => u.team === "enemy" && u.hp > 0).length;
  const mine = g.phase === "player";
  return (
    <>
      <div className={cls("fhud-name")}>
        <div className="metal" style={{
          fontFamily: DISPLAY, fontWeight: 600, fontSize: 17, lineHeight: "22px", letterSpacing: "0.12em",
          textTransform: "uppercase",
        }}>{LEVEL_NAME}</div>
        <div className="flex items-center" style={{ ...LABEL, gap: 8, marginTop: 3, color: C.parchDim, textShadow: "0 1px 2px rgba(0,0,0,0.9)" }}>
          <span>Turn {g.turn}</span><Dot />
          <span style={{ color: mine ? C.blueLite : C.redLite }}>{mine ? "Player phase" : "Enemy phase"}</span><Dot />
          <span>{foes === 1 ? "1 foe left" : `${foes} foes left`}</span>
        </div>
      </div>

      <div className={cls("fhud-side")}>
        <RuleBtn on={onDanger} active={g.danger} title={g.danger ? "Hide where the enemy can strike" : "Show where the enemy can strike"}>Threat</RuleBtn>
        <RuleBtn on={onAuto} active={g.auto} title={g.auto ? "Stop auto battle" : "Let your side play itself"}>Auto</RuleBtn>
      </div>

      {/* a forecast says what to do on its own two buttons, and can reach down this far */}
      <div className={"fhud fhud-hint" + (off || g.forecast ? " off" : "")} role="status">
        <span style={{ color: nudge ? C.gold : C.parch, animation: nudge ? "hintPulse 1.1s ease-in-out infinite" : "none" }}>{hint}</span>
      </div>
    </>
  );
}
