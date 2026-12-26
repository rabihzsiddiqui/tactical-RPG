/* the sheet the HUD is laid out on when the map has the whole window
   (FieldHud.jsx). Every panel is drawn at one size, for a view BASE.h
   high, and the sheet is stretched to the window, so the HUD takes up the
   same share of a big screen as of a small one. The size setting in the
   menu's Options multiplies that.

   Inside it a px, --view-h and --in-* are all the sheet's own, before the
   stretch. scene.js hands its points over in the same measure, by the
   `hudRef` App.jsx gives it. It has a transform, so `fixed` in it means
   the sheet, and its size is what @container hud goes by. */

import { useEffect, useState } from "react";

const BASE = { w: 900, h: 560 };    // the view the panels are drawn for: the HUD grows with whichever side of the window is the shorter against it
const LEAST = { w: 360, h: 430 };   // and no setting leaves the panels less room than this, or they would not fit
export const HUD_SIZES = [["Small", 0.8], ["Medium", 1], ["Large", 1.15], ["Largest", 1.3]];
export const HUD_MEDIUM = 1;        // which of them it starts on

/* added to App.jsx's style block. The sheet takes no taps itself, so the
   map gets whatever falls between the panels. */
export const HUD_LAYER_CSS = `
  .hud { position: absolute; top: 0; left: 0; width: calc(100% / var(--hud)); height: calc(100% / var(--hud));
    transform: scale(var(--hud)); transform-origin: 0 0; pointer-events: none; container: hud / size;
    --view-h: calc(100vh / var(--hud)); --win-h: var(--view-h); --tri: clamp(92px, calc(var(--view-h) * 0.19), 112px);
    --in-t: calc(env(safe-area-inset-top, 0px) / var(--hud)); --in-r: calc(env(safe-area-inset-right, 0px) / var(--hud));
    --in-b: calc(env(safe-area-inset-bottom, 0px) / var(--hud)); --in-l: calc(env(safe-area-inset-left, 0px) / var(--hud)); }
  @supports (height: 100dvh) { .hud { --view-h: calc(100dvh / var(--hud)); } }
  :where(.hud) > * { pointer-events: auto; }
`;

const measure = (size) => {
  const w = window.innerWidth, h = window.innerHeight;
  const fit = Math.max(1, Math.min(w / BASE.w, h / BASE.h));
  const most = Math.max(1, Math.min(w / LEAST.w, h / LEAST.h));
  return Math.round(Math.min(fit * HUD_SIZES[size][1], most) * 100) / 100;
};

/* how far the sheet is stretched, kept up with the window */
export function useHudScale(size) {
  const [, redraw] = useState(0);
  useEffect(() => {
    const on = () => redraw((n) => n + 1);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return measure(size);
}

/* `on` is false in the original game, which has no such sheet. `above`
   lifts one sheet over another, for what covers the map entirely */
export default function HudLayer({ on, scale, above, children }) {
  if (!on) return children;
  return <div className="hud" style={{ "--hud": scale, zIndex: above ? 60 : undefined }}>{children}</div>;
}
