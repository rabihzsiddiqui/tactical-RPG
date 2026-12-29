/* the number that says how much life somebody got back, in the inked battle:
   beaten metal with the light of the heal still in it, between two sprigs
   that grow up from a stone under it. The same for Mira's staff, a vulnerary
   and the throne. The original game has its plain one, see Floaters.jsx.

   scene.js (mended()) says where it goes and keeps it beside whoever it belongs to while
   the camera moves (`hold`). All that moves in it are transforms and
   opacities, and the sprigs are pictures by then (bake() in gothic.js), so
   nothing is painted again while it is up. */

import { INK, BALM, SPRIG, GEM } from "./gilt.js";

export const MENDED_MS = 1150;               // all of it. scene.js takes it away after the same time
export const MENDED = { w: 108, h: 58 };     // px, the room it needs on the map. In a fight it is NEAR times that
export const NEAR = 1.3;

const GLOW = "127,232,180";                  // the light itself, as in view/inked/moves.js
const wide = SPRIG[0] / 2, high = SPRIG[1] / 2;

/* added to gothic.js's sheet */
export const MENDED_CSS = `
  .mended { position: absolute; z-index: 12; left: 0; top: 0; width: 0; height: 0; pointer-events: none; will-change: transform; }
  .mended > div { position: absolute; width: 0; height: 0; animation: mendedAll ${MENDED_MS}ms linear both; }
  .mended.near > div { zoom: ${NEAR}; }
  .mended i { position: absolute; display: block; }
  .mended-shade { left: -62px; top: -40px; width: 124px; height: 80px; background: radial-gradient(closest-side, rgba(5,12,14,0.58), rgba(5,12,14,0.4) 45%, rgba(5,12,14,0)); }
  .mended-glow { left: -70px; top: -52px; width: 140px; height: 104px; background: radial-gradient(closest-side, rgba(${GLOW},0.75), rgba(${GLOW},0.28) 42%, rgba(${GLOW},0)); animation: mendedGlow 620ms ease-out both; }
  .mended-beam { bottom: -20px; width: 1.5px; height: 62px; transform-origin: 50% 100%; background: linear-gradient(to top, rgba(${GLOW},0), rgba(${GLOW},0.8) 30%, rgba(217,255,233,0)); animation: mendedBeam 760ms ease-out both; }
  .mended-sprig { left: 0; top: -${high - 21}px; width: ${wide}px; height: ${high}px; background: var(--sprig) 0 0 / 100% 100%; transform-origin: 0 80%; animation: mendedGrow 380ms cubic-bezier(0.16, 0.84, 0.3, 1) both; }
  .mended-sprig.left { --side: -1; }
  .mended-gem { left: -${GEM[0] / 4}px; top: ${12 - GEM[1] / 4}px; width: ${GEM[0] / 2}px; height: ${GEM[1] / 2}px; background: var(--gem) 0 0 / 100% 100%; animation: mendedGem 240ms ease-out both; }
  .mended p { position: absolute; margin: 0; transform: translate(-50%, -50%); top: -8px; white-space: nowrap; font-family: var(--display-face); font-weight: 700; font-size: 29px; line-height: 1; letter-spacing: 0.01em; }
  .mended p span { position: relative; display: inline-block; animation: mendedNumber 260ms cubic-bezier(0.16, 0.84, 0.3, 1) both; }
  .mended p span > * { font-weight: inherit; }
  .mended-ink { color: ${INK}; -webkit-text-stroke: 4px ${INK}; }
  .mended-metal, .mended-lit { position: absolute; left: 0; top: 0; }
  .mended-metal { color: transparent; background: linear-gradient(#fbf6e2 0 40%, #cfeecb 52%, ${BALM[1]} 90%); -webkit-background-clip: text; background-clip: text; }
  .mended-lit { color: #f2fff7; animation: mendedCool 520ms ease-out both; }
  .mended-mote { width: 4px; height: 4px; margin: -2px; background: ${BALM[0]}; clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%); animation: mendedMote 900ms ease-out both; }

  @keyframes mendedAll { 0% { opacity: 0; transform: translateY(5px); } 8% { opacity: 1; } 24% { transform: translateY(0); } 72% { opacity: 1; transform: translateY(-2px); } 100% { opacity: 0; transform: translateY(-12px); } }
  @keyframes mendedGlow { 0% { opacity: 0; transform: scale(0.4); } 22% { opacity: 1; } 100% { opacity: 0.22; transform: scale(1.1); } }
  @keyframes mendedBeam { 0% { opacity: 0; transform: scaleY(0.1); } 25% { opacity: 1; } 100% { opacity: 0; transform: translateY(-20px) scaleY(1); } }
  @keyframes mendedGrow { 0% { opacity: 0; transform: scaleX(var(--side, 1)) rotate(34deg) scale(0.3); } 40% { opacity: 1; } 100% { transform: scaleX(var(--side, 1)); } }
  @keyframes mendedGem { 0% { opacity: 0; transform: scale(0.3); } 100% { transform: none; } }
  @keyframes mendedNumber { 0% { opacity: 0; transform: translateY(8px) scale(0.86); } 100% { transform: none; } }
  @keyframes mendedCool { 0%, 25% { opacity: 1; } 100% { opacity: 0; } }
  @keyframes mendedMote { 0% { opacity: 0; transform: translate(0, 6px); } 25% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--drift), -34px) scale(0.5); } }
  @keyframes mendedFade { 0% { opacity: 0; } 15%, 70% { opacity: 1; } 100% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .mended > div { animation-name: mendedFade; }
    .mended :is(.mended-glow, .mended-beam, .mended-mote, .mended-lit) { display: none; }
    .mended :is(.mended-sprig, .mended-gem, p span) { animation: none; }
    .mended-sprig.left { transform: scaleX(-1); }
  }
`;

/* where the strokes of light stand and the motes come from, px from the middle, and when, ms */
const BEAMS = [[-41, 60], [-17, 0], [9, 110], [36, 30]];
const MOTES = [[-46, 8, 90, -5], [-24, 16, 220, 4], [4, 18, 40, -4], [27, 14, 280, 5], [47, 4, 150, 3]];

/* f: scene.js's { text, near, x, y, hold } */
export default function Mended({ f }) {
  return (
    <div className={"mended" + (f.near ? " near" : "")} ref={(el) => { f.hold.el = el; }} style={{ transform: `translate(${f.x}px, ${f.y}px)` }}>
      <div>
        <i className="mended-shade" /><i className="mended-glow" />
        {BEAMS.map(([x, ms]) => <i key={x} className="mended-beam" style={{ left: x, animationDelay: ms + "ms" }} />)}
        <i className="mended-sprig left" /><i className="mended-sprig" /><i className="mended-gem" />
        <p><span><b className="mended-ink">{f.text}</b><b className="mended-metal" aria-hidden="true">{f.text}</b><b className="mended-lit" aria-hidden="true">{f.text}</b></span></p>
        {MOTES.map(([x, y, ms, drift]) => <i key={x} className="mended-mote" style={{ left: x, top: y, "--drift": drift + "px", animationDelay: ms + "ms" }} />)}
      </div>
    </div>
  );
}
