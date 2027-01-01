import { LEVEL_NAME } from "../core/map.js";
import { GAME_TITLE, TAGLINE } from "./meta.js";
import { C, SERIF, INKED, rgba } from "./theme.js";
import { Btn } from "./primitives.jsx";
import Version from "./Version.jsx";

/* the very first thing a visitor sees, and also the deliberate user gesture
   that unlocks audio (audio.js's global pointerdown listener fires on this
   click, since nothing on the page is interactive before it).

   Title and level are separate lines on purpose: the game is the big name,
   Ashfen Pass is the map it currently ships with, and more levels are
   planned under the same title. */
/* `loading` is how much of the board is ready, 0 to 1, while Begin has to
   wait for it, below 0 if it could not be loaded, and null otherwise. Only
   the inked game has anything to wait for, /?original does not.

   `optimize` is there with it too: `state` is "no", "busy" or "done", `at` is
   how far along it is, 0 to 1, and `on` does it. It is not offered to someone
   who has it done every time (`always`): then Begin sees to it first. */

/* how far along something is. The light that runs over it is moved by the
   browser itself, away from the page's own work, so it goes on even while
   the page is too busy to do anything else */
function Bar({ label, at }) {
  return (
    <div className="tbar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(at * 100)}>
      <div style={{ fontFamily: SERIF, fontSize: 13, color: C.parchDim, marginBottom: 7 }}>{label} {Math.round(at * 100)}%</div>
      <div className="tbar-way"><div className="tbar-done" style={{ transform: `scaleX(${Math.max(0.02, at)})` }} /><div className="tbar-run" /></div>
    </div>
  );
}
/* goes into App's style block. A button gives way under the finger at once, whatever the page is doing */
export const TITLE_CSS = `
  .tbtns button { transition: transform 90ms, filter 90ms; }
  .tbtns button:active { transform: scale(0.95); filter: brightness(1.35); }
  .tbar { width: 230px; padding: 2px 0; }
  .tbar-way { position: relative; height: 5px; overflow: hidden; border-radius: 3px; background: ${rgba(C.rule, 0.35)}; }
  .tbar-done { position: absolute; inset: 0; background: ${C.gold}; transform-origin: 0 50%; transition: transform 0.4s ease-out; will-change: transform; }
  .tbar-run { position: absolute; inset: 0; width: 30%; will-change: transform; animation: tbarRun 1.3s linear infinite;
    background: linear-gradient(90deg, transparent, ${rgba(C.parch, 0.75)}, transparent); }
  @keyframes tbarRun { from { transform: translateX(-100%); } to { transform: translateX(340%); } }
`;

export default function TitleCard({ onBegin, onHelp, loading = null, optimize = null }) {
  const offer = optimize && loading === null && !optimize.always, busy = optimize?.state === "busy";
  return (
    <div className={"fixed inset-0 flex items-center justify-center" + (INKED ? " nightfall" : "")}
      style={{ zIndex: 60, background: INKED ? undefined : C.table }}>
      <div className="flex flex-col items-center text-center" style={{ padding: "0 24px", maxWidth: 420 }}>
        <div style={{ fontFamily: SERIF, fontSize: 11, letterSpacing: "0.28em", color: C.gold, marginBottom: 10 }}>
          ROUT THE ENEMY COMPANY
        </div>
        <div className="metal" style={{ fontFamily: SERIF, fontSize: 44, color: C.parch, lineHeight: 1.1 }}>
          {GAME_TITLE}
        </div>
        {INKED && <div className="crest" />}
        <div style={{ fontFamily: SERIF, fontSize: 13, color: C.parchDim, marginTop: INKED ? 8 : 14 }}>
          {TAGLINE}
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 11, letterSpacing: "0.18em", color: C.rule, marginTop: 18, marginBottom: 26 }}>
          LEVEL &middot; {LEVEL_NAME.toUpperCase()}
        </div>
        <div className="tbtns flex flex-wrap items-center justify-center gap-2" style={{ minHeight: 40 }}>
          {loading === null && !busy
            ? <Btn strong on={onBegin}>Begin</Btn>
            : loading < 0
              ? <span role="status" style={{ fontFamily: SERIF, fontSize: 13, color: C.parchDim, padding: "6px 12px" }}>Could not load the battle. Reload to try again.</span>
              : <Bar label={busy ? "Optimizing" : "Preparing"} at={busy ? optimize.at : loading} />}
          {offer && optimize.state === "no" && <Btn on={optimize.on}>Optimize first</Btn>}
          {/* offered before the first click on purpose: someone who has never
              played a grid tactics game should be able to read the rules
              without first committing to a battle they can't yet follow */}
          <Btn on={onHelp}>How to play</Btn>
        </div>
        {/* holds its line from the start, so the buttons stay where they are */}
        {optimize && !optimize.always && (
          <div role="status" style={{ fontFamily: SERIF, fontSize: 12, color: C.parchDim, marginTop: 14, minHeight: 18 }}>
            {loading !== null ? "" : busy ? "Trying out a fight to see how finely it can be drawn." : optimize.state === "done" ? "Ready and optimized" : "Optimizing takes a few seconds and helps prevent stutters."}
          </div>
        )}
      </div>
      <Version />
    </div>
  );
}
