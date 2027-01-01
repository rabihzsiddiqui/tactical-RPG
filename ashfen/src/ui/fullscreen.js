/* the whole screen for the game, where the browser gives it: not on an
   iPhone, and not inside another page that keeps it to itself. The older
   names are Safari's. */

import { useEffect, useState } from "react";

const here = typeof document !== "undefined";
export const CAN_FILL = here && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
export const isFilled = () => here && !!(document.fullscreenElement || document.webkitFullscreenElement);

const SLOW_MS = 1200;      // some browsers never say that it is done

/* takes the whole screen, or gives it back. Has to be called straight from
   a click. A browser may refuse, and then the game goes on in its window */
export async function fill(on) {
  if (!CAN_FILL || on === isFilled()) return;
  const root = document.documentElement;
  try {
    const done = on
      ? (root.requestFullscreen ? root.requestFullscreen({ navigationUI: "hide" }) : root.webkitRequestFullscreen())
      : (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen());
    await Promise.race([done, new Promise((r) => setTimeout(r, SLOW_MS))]);
    /* Escape is the menu's. Where a browser lets a page have it, it has to be
       held down to leave the full screen, and the browser says so */
    if (on) await navigator.keyboard?.lock?.(["Escape"]); else navigator.keyboard?.unlock?.();
  } catch { /* refused */ }
}

/* whether it has the screen now, however it came or went */
export function useFilled() {
  const [filled, setFilled] = useState(isFilled);
  useEffect(() => {
    const look = () => setFilled(isFilled());
    const names = ["fullscreenchange", "webkitfullscreenchange"];
    for (const n of names) document.addEventListener(n, look);
    return () => { for (const n of names) document.removeEventListener(n, look); };
  }, []);
  return filled;
}

/* how large the window will be then, in css px. Some give the screen's sides
   the same way round however it is held */
export function screenSize() {
  const long = Math.max(screen.width, screen.height), short = Math.min(screen.width, screen.height);
  return window.innerWidth > window.innerHeight ? { w: long, h: short } : { w: short, h: long };
}
