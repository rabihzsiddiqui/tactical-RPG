/* what the pieces of the board are put together with */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/* gives every point of a geometry one colour, or one each from a function */
export function dye(geo, color) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) { c.set(typeof color === "function" ? color(i) : color); c.toArray(a, i * 3); }
  geo.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return geo;
}

export const place = (geo, { at = [0, 0, 0], turn = [0, 0, 0], size = 1 }) =>
  geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), Array.isArray(size) ? new THREE.Vector3(...size) : new THREE.Vector3(size, size, size)));

/* one geometry, flat faced, from many of them */
export const join = (parts) => {
  const g = mergeGeometries(parts.map((p) => { const o = p.index ? p.toNonIndexed() : p; o.deleteAttribute("uv"); o.deleteAttribute("normal"); return o; }));
  g.computeVertexNormals();
  return g;
};
