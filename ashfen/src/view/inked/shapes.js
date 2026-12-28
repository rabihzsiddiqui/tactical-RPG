/* what the pieces of the board are put together with */

import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

/* gives every point of a geometry one colour, or one each from a function */
export function dye(geo, color) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) { c.set(typeof color === "function" ? color(i) : color); c.toArray(a, i * 3); }
  geo.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return geo;
}

export const place = (geo, { at = [0, 0, 0], turn = [0, 0, 0], size = 1 }) =>
  geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), Array.isArray(size) ? new THREE.Vector3(...size) : new THREE.Vector3(size, size, size)));

/* marks a piece as one that is either in the picture or out of it, and never
   cut in two: paint made with `whole` goes by this point of it, x and z, and
   not by where each dot of it lies. See uGone in gouache.js */
export function whole(geo, x, z) {
  geo.setAttribute("whole", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).map((_, i) => [x, z, 1][i % 3]), 3));
  return geo;
}

/* lets a piece stir in the wind: paint made with `sway` moves each point of it as swayed in remake/wind.js says. x, z: its
   root. how: for a point of it how far it leans in a full gust, in its own units, and how much it flutters, 0 to 1 */
export function rooted(geo, x, z, how) {
  const P = geo.attributes.position, stir = new Float32Array(P.count * 4);
  for (let i = 0; i < P.count; i++) stir.set([x, z, ...how(P.getX(i), P.getY(i), P.getZ(i))], i * 4);
  geo.setAttribute("stir", new THREE.BufferAttribute(stir, 4));
  return geo;
}

/* one geometry, flat faced, from many of them */
export const join = (parts) => {
  const g = mergeGeometries(parts.map((p) => { const o = p.index ? p.toNonIndexed() : p; o.deleteAttribute("uv"); o.deleteAttribute("normal"); return o; }));
  g.computeVertexNormals();
  return g;
};

/* Many still meshes put together into as few as there are paints among them.
   Every mesh is a call of its own to the graphics card, once for the picture,
   once for its lines and once for each shadow, and a ruin of three hundred
   stones took longer to ask for than to draw. They are taken out from
   wherever they hang and come back in the space of root, by what they are
   painted with and whether they throw a shadow. The paint must not go by a
   mesh's own place. apart: for the pieces of a figure, which have a line
   between them; pieces() in remake/paint.js tells them apart by this number */
export function fuse(meshes, root, { apart = false } = {}) {
  const kinds = new Map(), back = new THREE.Matrix4();
  root.updateWorldMatrix(true, true);
  back.copy(root.matrixWorld).invert();
  for (const o of meshes) {
    const g = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(o.geometry.attributes)) {      // some of them are packed into small whole numbers
      const plain = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) plain[i * a.itemSize + c] = a.getComponent(i, c);
      g.setAttribute(k, new THREE.BufferAttribute(plain, a.itemSize));
    }
    g.setIndex(o.geometry.index ? Array.from(o.geometry.index.array) : null);
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, o.matrixWorld));
    if (apart) g.setAttribute("part", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1 + meshes.indexOf(o)), 1));
    const key = [o.material.uuid, o.castShadow, o.receiveShadow, Object.keys(g.attributes).sort()].join();
    if (!kinds.has(key)) kinds.set(key, { like: o, parts: [] });
    kinds.get(key).parts.push(g.index ? g : mergeVertices(g));
  }
  for (const o of meshes) o.removeFromParent();
  return [...kinds.values()].map(({ like, parts }) => {
    const m = new THREE.Mesh(mergeGeometries(parts), like.material);
    m.customDepthMaterial = like.customDepthMaterial; m.castShadow = like.castShadow; m.receiveShadow = like.receiveShadow; m.layers.mask = like.layers.mask; m.renderOrder = like.renderOrder; m.frustumCulled = like.frustumCulled; Object.assign(m.userData, like.userData);
    root.add(m);
    return m;
  });
}
