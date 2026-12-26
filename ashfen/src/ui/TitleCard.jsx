import { LEVEL_NAME } from "../core/map.js";
import { GAME_TITLE, TAGLINE } from "./meta.js";
import { C, SERIF } from "./theme.js";
import { Btn } from "./primitives.jsx";

/* the very first thing a visitor sees, and also the deliberate user gesture
   that unlocks audio (audio.js's global pointerdown listener fires on this
   click, since nothing on the page is interactive before it).

   Title and level are separate lines on purpose: the game is the big name,
   Ashfen Pass is the map it currently ships with, and more levels are
   planned under the same title. */
/* `loading` is how much of the board is ready, 0 to 1, while Begin has to
   wait for it, below 0 if it could not be loaded, and null otherwise. Only
   the inked test battle, /?duel, has anything to wait for.

   `optimize` is there with it too: `state` is "no", "busy" or "done", and
   `on` does it. It is not offered to someone who has it done every time
   (`always`): then Begin sees to it first. */
export default function TitleCard({ onBegin, onHelp, loading = null, optimize = null }) {
  const offer = optimize && loading === null && !optimize.always, busy = optimize?.state === "busy";
  return (
    <div className="fixed inset-0 flex items-center justify-center"
      style={{ zIndex: 60, background: C.table }}>
      <div className="flex flex-col items-center text-center" style={{ padding: "0 24px", maxWidth: 420 }}>
        <div style={{ fontFamily: SERIF, fontSize: 11, letterSpacing: "0.28em", color: C.gold, marginBottom: 10 }}>
          ROUT THE ENEMY COMPANY
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 44, color: C.parch, lineHeight: 1.1 }}>
          {GAME_TITLE}
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 13, color: C.parchDim, marginTop: 14 }}>
          {TAGLINE}
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 11, letterSpacing: "0.18em", color: C.rule, marginTop: 18, marginBottom: 26 }}>
          LEVEL &middot; {LEVEL_NAME.toUpperCase()}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {loading === null && !busy
            ? <Btn strong on={onBegin}>Begin</Btn>
            : <span role="status" style={{ fontFamily: SERIF, fontSize: 13, color: C.parchDim, padding: "6px 12px" }}>
                {busy ? "Optimizing" : loading < 0 ? "Could not load the battle. Reload to try again." : `Preparing ${Math.round(loading * 100)}%`}
              </span>}
          {offer && optimize.state === "no" && <Btn on={optimize.on}>Optimize first</Btn>}
          {/* offered before the first click on purpose: someone who has never
              played a grid tactics game should be able to read the rules
              without first committing to a battle they can't yet follow */}
          <Btn on={onHelp}>How to play</Btn>
        </div>
        {/* holds its line from the start, so the buttons stay where they are */}
        {optimize && !optimize.always && (
          <div role="status" style={{ fontFamily: SERIF, fontSize: 12, color: C.parchDim, marginTop: 14, minHeight: 18 }}>
            {loading !== null ? "" : optimize.state === "done" ? "Ready and optimized" : "Optimizing takes a few seconds and helps prevent stutters."}
          </div>
        )}
      </div>
    </div>
  );
}
