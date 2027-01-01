/* the shape long hair is drawn with: flat blades, one for each lock, so many
   joints long and ACROSS strips wide. Where they are is up to tresses.js and
   ponytail.js. */

import * as THREE from "three";

export const ACROSS = 2;

export function blades(strands, rows) {
  const uv = [], idx = [], g = new THREE.BufferGeometry();
  strands.forEach(({ tint }, k) => {
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= ACROSS; j++) uv.push(j / ACROSS * 0.35 + tint, i / rows);
    for (let i = 0; i < rows; i++) for (let j = 0; j < ACROSS; j++) { const v = (k * (rows + 1) + i) * (ACROSS + 1) + j; idx.push(v, v + 1, v + ACROSS + 1, v + 1, v + ACROSS + 2, v + ACROSS + 1); }
  });
  for (const k of ["position", "normal"]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(uv.length / 2 * 3), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g.setIndex(idx);
}
