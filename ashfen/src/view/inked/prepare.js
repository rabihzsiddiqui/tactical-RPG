/* getting ready without the page standing still. Making a hundred programs and
   sending the pictures and the shapes to the graphics card used to be one long
   job, in which nothing on the page moved and no press of a button did anything.
   Here it is many short ones, and between any two of them the browser has time
   to draw the page and the graphics card has time to catch up. */

import * as THREE from "three";

const SLICE_MS = 10;                // how long one job may hold up the page, if it can be helped
const LONGEST_MS = 20000;           // and how long to wait for the programs, in case a driver never says that it is done

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* until the browser has drawn the page once. A page that is not in sight is never drawn, so not for ever */
export const painted = () => new Promise((r) => { const t = setTimeout(r, 120); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); })); });

/* the one canvas everything is drawn on, and kept over a restart, or every program and picture would have to be made again */
let renderer = null;
export function easel() {
  if (!renderer) {
    // it only ever takes a finished picture, so it needs no depth of its own. Of two graphics cards, the fast one
    renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    // asking each program whether it is all right means waiting for it. In a build they are
    renderer.debug.checkShaderErrors = !!import.meta.env?.DEV;
    renderer.setOpaqueSort(byPaint);
  }
  return renderer;
}

/* what is alike is drawn one after the other: first by program, for going from one to another is what costs the most, and then as three.js has it */
const numbers = new Map(), kinds = new WeakMap();
const kindOf = (m) => {
  const known = kinds.get(m);
  if (known?.version === m.version) return known.n;
  const key = `${m.type}|${m.customProgramCacheKey()}|${!!m.map}|${!!m.normalMap}|${m.alphaTest > 0}|${m.side}`;
  if (!numbers.has(key)) numbers.set(key, numbers.size);
  kinds.set(m, { version: m.version, n: numbers.get(key) });
  return numbers.get(key);
};
export function byPaint(a, b) {
  if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
  if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
  if (a.material !== b.material) return kindOf(a.material) - kindOf(b.material) || a.material.id - b.material.id;
  return a.z - b.z || a.id - b.id;
}
/* and while all of them are drawn with one paint, for the lines, what matters is only what kind of thing they are, for each kind has a program of its own */
const kindred = (o) => (o.isSkinnedMesh ? 0 : o.isInstancedMesh ? (o.instanceColor ? 1 : 2) : 3);
export const byKind = (a, b) => a.groupOrder - b.groupOrder || kindred(a.object) - kindred(b.object) || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id;

/* until the graphics card has done all it was asked for. The page goes on meanwhile */
export async function drained(r = renderer) {
  const gl = r.getContext(), sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const begun = performance.now();
  do await painted(); while (sync && gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost() && performance.now() - begun < 4000);
  gl.deleteSync(sync);
}

/* until all the programs these materials want are there. onProgress: how many of them are, 0 to 1 */
export async function forged(r, materials, onProgress = () => {}) {
  const programs = new Set(), begun = performance.now();
  for (const m of materials) for (const p of r.properties.get(m).programs?.values() ?? []) programs.add(p);
  const all = programs.size;
  for (;;) {
    for (const p of programs) if (p.isReady()) programs.delete(p);
    onProgress(all ? 1 - programs.size / all : 1);
    if (!programs.size || performance.now() - begun > LONGEST_MS) return;
    await wait(30);
  }
}

/* sends every picture these materials use to the graphics card, a few at a time */
export async function hung(r, materials, onProgress = () => {}) {
  const pictures = new Set();
  const add = (t) => { if (Array.isArray(t)) t.forEach(add); else if (t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.image) pictures.add(t); };
  for (const m of materials) {
    for (const k in m) add(m[k]);
    for (const k in m.userData) add(m.userData[k]);
    for (const u of Object.values(r.properties.get(m).uniforms ?? {})) add(u?.value);
  }
  const all = pictures.size;
  let done = 0, begun = performance.now();
  for (const t of pictures) {
    r.initTexture(t);
    onProgress(++done / all);
    if (performance.now() - begun > SLICE_MS) { await drained(r); begun = performance.now(); }
  }
}
