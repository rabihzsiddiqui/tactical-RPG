/* the dark that comes down over the whole window when a battle is begun again,
   and goes up on the fresh board. Taking the one away and setting the other up
   takes a moment, and is nothing to look at. restart() in App.jsx says when.

   It lies over the menu and under the manual, which may be open meanwhile, and
   takes every tap until it goes up. Nothing about it changes but how much
   shows through, so the browser draws it by itself, however busy the page is. */

import { C } from "./theme.js";

export const DOWN_MS = 240, UP_MS = 520;

/* added to App.jsx's style block, which has the two keyframes */
export const CURTAIN_CSS = `
  .curtain { position: absolute; inset: 0; z-index: 55; background: ${C.table}; animation: scrimIn ${DOWN_MS}ms ease-in both; }
  .curtain.up { animation: scrimOut ${UP_MS}ms ease-out both; pointer-events: none; }
`;

/* way: "down", which it stays, or "up" */
export default function Curtain({ way }) {
  return <div className={"curtain " + way} aria-hidden="true" />;
}
