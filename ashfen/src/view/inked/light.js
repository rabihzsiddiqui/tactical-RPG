/* the lighter figure a unit is while it stands on the map. Up there it is a
   hand high and most of its triangles are smaller than a dot of the screen,
   yet all of them are gone through three times a frame: for the picture, its
   shadow and its lines. So each piece also gets a short list of triangles
   that runs over the same points and stays within a hair's breadth of the
   real shape. The points are shared, so nothing about how it moves or changes
   build is different, and a piece goes from one list to the other in a frame.

   Hair and cloth have ways of their own to do with less; see thin() in
   remake/hair.js, and ease in remake/cloth.js. */

import * as THREE from "three";
import { MeshoptSimplifier } from "meshoptimizer/simplifier";

/* how far a piece may stray from its shape, in metres as it was made. A dot
   of the screen is one or two centimetres there. The head is three times its
   size on the map, and a weapon is a good deal thicker than it is */
const STRAY = 0.003, HEAD = 0.0008, ARMS = 0.0015;
const FEW = 400;            // triangles. Below this there is nothing to win

export const ready = MeshoptSimplifier.ready;

/* outer: how many of its points, from the first, are on the outside, for a piece with a lining. Two sheets so close together
   would come through one another, and from up there the inner one is not seen */
function lighter(geometry, stray, outer) {
  const { position, normal, uv } = geometry.attributes, n = position.count, extra = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) extra.set([normal.getX(i), normal.getY(i), normal.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0], i * 5);
  const list = outer ? geometry.index.array.filter((_, i, all) => all[i - (i % 3)] < outer && all[i - (i % 3) + 1] < outer && all[i - (i % 3) + 2] < outer) : geometry.index.array;
  const [index] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(list), position.array, 3, extra, 5, [0.002, 0.002, 0.002, 0.02, 0.02], null, 0, stray, ["ErrorAbsolute", "Prune"]);
  const g = new THREE.BufferGeometry();
  for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
  return g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(index) : index, 1));
}

/* both sets of shapes for all a fighter wears: [mesh, on the map, close to].
   Run it on a chibi, or his face would be judged by its other shape */
export function lighten(fighter) {
  const out = [], head = fighter.bones.Head;
  fighter.rig.traverse((o) => {
    const g = o.geometry;
    if (o.userData.far) { out.push([o, o.userData.far, g]); return; }      // it came with one
    if (!o.isMesh || !o.visible || !g.index || g.index.count < FEW * 3 || !(g.attributes.position.array instanceof Float32Array)) return;
    const { skinIndex, skinWeight } = g.attributes, of = o.isSkinnedMesh && o.skeleton.bones.indexOf(head);
    let up = false;       // whether any of it is on his head
    if (o.isSkinnedMesh) for (let i = 0; i < skinIndex.count && !up; i += 7) for (let k = 0; k < 4; k++) if (skinIndex.getComponent(i, k) === of && skinWeight.getComponent(i, k) > 0.5) up = true;
    out.push([o, lighter(g, up ? HEAD : o.isSkinnedMesh ? STRAY : ARMS, o.userData.outer), g]);
  });
  return out;
}
