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
import { kept } from "../../remake/tape.js";

/* how far a piece may stray from its shape, in metres as it was made. A dot
   of the screen is one or two centimetres there. The head is three times its
   size on the map, and a weapon is a good deal thicker than it is */
const STRAY = 0.003, HEAD = 0.0008, ARMS = 0.0015;
export const FEW = 400;            // triangles. Below this there is nothing to win

export const ready = MeshoptSimplifier.ready;

const p = new THREE.Vector3(), q = new THREE.Vector3();

/* A garment made of two sheets, one for each side, lies in one place twice. Nothing can be taken off either while the other is there, and since all
   paint here shows from both sides, one will do: the later one, which is painted over the other as it is. This leaves out the triangles of which
   every point has another after it that faces the other way */
function single(index, { position, normal }) {
  const places = new Map(), under = new Uint8Array(position.count);
  for (const i of [...new Set(index)].sort((a, b) => b - a)) {
    p.fromBufferAttribute(position, i).multiplyScalar(1e5).round();
    const k = `${p.x},${p.y},${p.z}`, here = places.get(k);
    if (!here) { places.set(k, [i]); continue; }
    p.fromBufferAttribute(normal, i);
    if (here.some((j) => p.dot(q.fromBufferAttribute(normal, j)) < -0.9)) under[i] = 1;
    here.push(i);
  }
  return index.filter((_, i, all) => !(under[all[i - (i % 3)]] && under[all[i - (i % 3) + 1]] && under[all[i - (i % 3) + 2]]));
}

/* Some pieces have their points packed into small whole numbers, in a measure of their own that their bones put right. This is how many metres one of it is */
function measure(o, plain) {
  const { skinIndex } = o.geometry.attributes, { bones, boneInverses } = o.skeleton, i = skinIndex.getX(0), j = plain.bones.indexOf(bones[i]);
  return j < 0 ? 0 : new THREE.Matrix4().copy(plain.boneInverses[j]).invert().multiply(boneInverses[i]).getMaxScaleOnAxis();
}

/* outer: how many of its points, from the first, are on the outside, for a piece with a lining. Two sheets so close together
   would come through one another, and from up there the inner one is not seen. loose: whether the paint may slip a little where
   two faces meet, as it may on stone, which has a seam along every edge */
export function lighter(geometry, stray, outer, loose = false) {
  const { position } = geometry.attributes, index = kept(`lighter ${geometry.index.count} ${stray}`, () => shorten(geometry, stray, outer, loose));
  const g = new THREE.BufferGeometry();
  for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
  return g.setIndex(new THREE.BufferAttribute(index, 1));
}
function shorten(geometry, stray, outer, loose) {
  const { position, normal, uv } = geometry.attributes, all = geometry.index.array, out = outer ? all.filter((_, i) => all[i - (i % 3)] < outer && all[i - (i % 3) + 1] < outer && all[i - (i % 3) + 2] < outer) : all;
  // only the points that are left, or the simplifier would take the ones that are not for the other side of a seam
  const list = single(out, geometry.attributes), used = [...new Set(list)], at = new Map(used.map((i, k) => [i, k])), n = used.length, points = new Float32Array(n * 3), extra = new Float32Array(n * 5);
  used.forEach((i, k) => {
    p.fromBufferAttribute(position, i).toArray(points, k * 3);
    extra.set([normal.getX(i), normal.getY(i), normal.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0], k * 5);
  });
  const [few] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(list, (i) => at.get(i)), points, 3, extra, 5, [0.002, 0.002, 0.002, 0.02, 0.02], null, 0, stray, ["ErrorAbsolute", "Prune", ...(loose ? ["Permissive"] : [])]);
  const index = few.map((k) => used[k]);
  return position.count < 65536 ? new Uint16Array(index) : index;
}

/* both sets of shapes for all a fighter wears: [mesh, on the map, close to].
   Run it on a chibi, or his face would be judged by its other shape */
export function lighten(fighter) {
  const out = [], head = fighter.bones.Head, packed = (o) => !(o.geometry.attributes.position.array instanceof Float32Array);
  let plain = null;       // the bones of something that was made in metres
  fighter.rig.traverse((o) => { if (o.isSkinnedMesh && !packed(o) && o.skeleton.bones.length > (plain?.bones.length ?? 0)) plain = o.skeleton; });
  fighter.rig.traverse((o) => {
    const g = o.geometry;
    if (o.userData.far) { out.push([o, o.userData.far, g]); return; }      // it came with one
    if (!o.isMesh || !o.visible || !g.index || g.index.count < FEW * 3) return;
    const { skinIndex, skinWeight } = g.attributes, of = o.isSkinnedMesh && o.skeleton.bones.indexOf(head);
    let up = false;       // whether any of it is on his head
    if (o.isSkinnedMesh) for (let i = 0; i < skinIndex.count && !up; i += 7) for (let k = 0; k < 4; k++) if (skinIndex.getComponent(i, k) === of && skinWeight.getComponent(i, k) > 0.5) up = true;
    const metre = packed(o) ? measure(o, plain) : 1;
    if (metre) out.push([o, lighter(g, (up ? HEAD : o.isSkinnedMesh ? STRAY : ARMS) / metre, o.userData.outer), g]);
  });
  return out;
}
