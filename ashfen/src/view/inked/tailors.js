/* builds the figures several at a time. The long sums for each are done by a
   worker, tailor.js, one to a core and a few cores left alone, and the page
   only puts together what they come to. Where there are no workers, or one of
   them fails, the page does it all, one figure after the other. */

import { play, stop } from "../../remake/tape.js";
import { Figure } from "./figure.js";

const MOST = 6, SPARE = 1;
const PATIENCE_MS = 60000;

/* keys: whose figures. onTape: called as each comes back. Answers with one promise for each, of his tape, or of nothing if there is none */
export function tailors(keys, { small = false } = {}) {
  const tapes = new Map(keys.map((k) => { const p = {}; p.done = new Promise((r) => { p.settle = r; }); return [k, p]; }));
  const n = Math.min(MOST, keys.length, (navigator.hardwareConcurrency ?? 4) - SPARE), todo = [...keys], at = new Set();
  const give = (k, tape = null) => tapes.get(k)?.settle(tape);
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || n < 1) { keys.forEach((k) => give(k)); return { tape: (k) => tapes.get(k).done, close() {} }; }
  const close = () => { clearTimeout(limit); for (const w of at) w.terminate(); at.clear(); keys.forEach((k) => give(k)); };
  const limit = setTimeout(close, PATIENCE_MS);
  for (let i = 0; i < n; i++) {
    let w, now = null;
    try { w = new Worker(new URL("./tailor.js", import.meta.url), { type: "module" }); } catch { break; }
    at.add(w);
    const next = () => { now = todo.shift(); if (now) w.postMessage({ key: now, small }); else { at.delete(w); w.terminate(); } };
    w.onmessage = ({ data }) => { if (data.error) console.warn("tailor", data.key, data.error); give(data.key, data.tape); next(); };
    w.onerror = (e) => { console.warn("tailor", e.message); at.delete(w); w.terminate(); if (now) give(now); if (!at.size) close(); };
    next();
  }
  if (!at.size) close();
  return { tape: (k) => tapes.get(k).done, close };
}

/* the figure itself, from what the worker made of it */
export function sew(kit, key, tape) {
  if (tape) play(tape);
  try { return new Figure(kit, key); } finally { stop(); }
}
