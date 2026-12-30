/* which version of the remake this is, in small letters: set into the lower
   edge of the title card's frame, and at the foot of the menu. The number is
   worked out in ../../version.js, when the game is built or started. The
   original game shows none, and neither does a test page that is served
   without vite.config.js. */

import { C, SERIF, INKED } from "./theme.js";

const VERSION = import.meta.env.VITE_VERSION;

/* goes into App's style block. The frame's two lines run 25 and 30px from the
   bottom, see .nightfall in gothic.js, and the ground laid over them here is
   the card's own colour there */
export const VERSION_CSS = `
  .vers { font-family: ${SERIF}; font-size: 11px; line-height: 14px; letter-spacing: 0.18em; text-indent: 0.18em; text-align: center; text-transform: uppercase;
    white-space: nowrap; color: ${C.parchDim}; }
  .nightfall .vers { position: absolute; left: 50%; bottom: 27px; transform: translate(-50%, 50%); padding: 3px 20px;
    background: linear-gradient(to right, transparent, #0f0b19 16px, #0f0b19 calc(100% - 16px), transparent); }
  /* a phone on its side, inside a browser, leaves no room under the card's last line */
  @container hud (max-height: 359px) { .nightfall .vers { display: none; } }
  .pm-cmds .vers { padding: 5px 16px 7px; }
`;

export default function Version() {
  return INKED && VERSION ? <div className="vers">Version {VERSION}</div> : null;
}
