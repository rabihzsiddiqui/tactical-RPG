/* how fast the game is running, in a line at the top of the picture, for
   whoever has it switched on in Options: how many pictures a second, how
   long the longest wait for one was, how long the page itself is at work on
   one, how much it asks of the graphics card for it, how finely it is
   drawn, and on which card. Good for a screenshot when it runs badly on some machine. */

const EVERY_MS = 1000;

/* the card's name, as short as it goes: "ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)" is too long for the line */
export function cardOf(renderer) {
  const gl = renderer.getContext(), more = gl.getExtension("WEBGL_debug_renderer_info"), full = String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return shortened(full);
}
export const shortened = (full) => (/^ANGLE \([^,]*, (?:ANGLE Metal Renderer: )?(.*?)(?: \(0x| Direct3D| OpenGL|, |\)$)/.exec(full)?.[1] ?? full).replace(/, or similar$/, "").slice(0, 40);

export function createSpeed(parent, renderer) {
  let el = null, begun = 0, n = 0, work = 0, longest = 0;
  const clear = (now) => { begun = now; n = work = longest = 0; };
  const off = () => { el?.remove(); el = null; renderer.info.autoReset = true; };
  return {
    /* once a picture, when it is done. now: when it was begun, and wait: how long after the last one. how: what the game says about how it is drawn */
    show(on, now, wait, how) {
      if (!on) { if (el) off(); return; }
      if (!el) {
        el = document.createElement("div");
        el.style.cssText = "position:absolute;top:calc(4px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:20;padding:2px 8px;pointer-events:none;width:max-content;max-width:calc(100% - 16px);text-align:center;font:600 12px/1.4 ui-monospace,Menlo,Consolas,monospace;color:#f4ead2;background:rgba(12,10,18,.72);border-radius:4px";
        el.textContent = "Measuring";
        parent.appendChild(el);
        renderer.info.autoReset = false;      // or it would only know of the last thing that was drawn
        clear(now); renderer.info.reset();
        return;
      }
      n++; work += performance.now() - now; longest = Math.max(longest, wait);
      if (now - begun >= EVERY_MS) {
        el.textContent = `${Math.round(n * 1000 / (now - begun))} fps, longest ${Math.round(longest)} ms, script ${(work / n).toFixed(1)} ms, ${renderer.info.render.calls} calls, ${how()}`;
        clear(now);
      }
      renderer.info.reset();
    },
    dispose: off,
  };
}
