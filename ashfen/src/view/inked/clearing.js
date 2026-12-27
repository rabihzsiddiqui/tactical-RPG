/* the land between the camera and a fight, let down to the level the two of
   them stand on: see clearing in relief.js, which says by how much. The
   points themselves are moved, so the lines and the shadows know of it too.
   It is worked out once for each fight and then blended in, while the camera
   is on its way and everything is a blur.

   If that takes the keep out of the picture its candles are out of it too,
   and their light goes with them: see uDoused in gouache.js. */

import * as THREE from "three";
import { before, clearing, level } from "./relief.js";
import { TILE } from "./figure.js";
import { wash } from "./gouache.js";

const { smoothstep } = THREE.MathUtils;
const FLOOR = 0.6;               // how high that of the keep is
const UNDER = 0.05;              // tiles that what is laid on the ground goes further down than the ground, so as not to lie in one place with it

/* parts: { mesh, block } of the ground and of what is laid on it, in tiles or, if it hangs in the ruin, in metres. block: how many points one
   piece of that has, such as a step, for those go down whole. The ground has none and slopes away */
export function createClearing(board, parts) {
  const at = new THREE.Vector3(), middle = new THREE.Vector3(), here = new THREE.Matrix4(), back = new THREE.Matrix4();
  let down = [], key = "", k = 0;

  const plan = () => {
    board.updateWorldMatrix(true, true);
    back.copy(board.matrixWorld).invert();
    down = parts.flatMap(({ mesh, block }) => {
      const { position: P, normal: N } = mesh.geometry.attributes, metres = mesh.parent !== board, list = [], size = block ?? 1;
      here.multiplyMatrices(back, mesh.matrixWorld);
      const point = (i) => { at.fromBufferAttribute(P, i); return metres ? at.applyMatrix4(here).setY(FLOOR) : at; };
      for (let i = 0; i < P.count; i += size) {
        middle.set(0, 0, 0);
        for (let j = 0; j < size; j++) middle.addScaledVector(point(i + j), 1 / size);
        if (block && !before(middle.x, middle.z)) continue;
        for (let j = 0; j < size; j++) {
          const { x, y, z } = point(i + j), d = block ? Math.max(0, y - level(x, z)) + UNDER : before(x, z) * Math.max(0, y - level(x, z));
          if (d > 1e-4) list.push(i + j, d * (metres ? TILE : 1));
        }
      }
      if (!list.length) return [];
      const was = P.array.slice(), stood = N.array.slice(), to = new THREE.BufferGeometry().setIndex(mesh.geometry.index), y = was.slice();
      for (let n = 0; n < list.length; n += 2) y[list[n] * 3 + 1] -= list[n + 1];
      to.setAttribute("position", new THREE.BufferAttribute(y, 3)); to.computeVertexNormals();
      return [{ P, N, was, stood, y, n: to.attributes.normal.array, keep: !!block }];
    });
  };
  const lay = (to) => {
    for (const { P, N, was, stood, y, n } of down) {
      for (let i = 0; i < was.length; i++) { P.array[i] = was[i] + (y[i] - was[i]) * to; N.array[i] = stood[i] + (n[i] - stood[i]) * to; }
      P.needsUpdate = N.needsUpdate = true;
    }
    clearing.k = k = to;
    wash.uDoused.value = down.some((d) => d.keep) ? to : 0;
  };

  /* front: where the fight is and which way the camera is from there, or null. near: 0 over the map, 1 in the fight */
  return (front, near) => {
    const next = front ? [front.at.x, front.at.z, front.toward.x, front.toward.z].map((v) => v.toFixed(3)).join() : "";
    if (next !== key) {
      if (k) lay(0);
      key = next; clearing.at = front?.at ?? null; clearing.toward = front?.toward ?? null; down = [];
      if (front) plan();
    }
    const to = front ? smoothstep(near, 0.2, 0.75) : 0;
    if (to !== k) lay(to);
  };
}
