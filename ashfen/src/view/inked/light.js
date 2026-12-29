/* the lighter figure a unit is while it stands on the map. Up there it is a
   hand high and most of its triangles are smaller than a dot of the screen,
   yet all of them are gone through three times a frame: for the picture, its
   shadow and its lines. So each piece also gets a short list of triangles
   that runs over the same points and stays within a hair's breadth of the
   real shape. The points are shared, so nothing about how it moves or changes
   build is different, and a piece goes from one list to the other in a frame.

   Hair and cloth have ways of their own to do with less; see thin() in
   remake/hair.js and remake/cloth.js. */

import * as THREE from "three";
import { MeshoptSimplifier } from "meshoptimizer/simplifier";
import { kept } from "../../remake/tape.js";

/* how far a piece may stray from its shape, in metres as it was made. A dot
   of the screen is one or two centimetres there. The head is three times its
   size on the map, and a weapon is a good deal thicker than it is */
const STRAY = 0.003, HEAD = 0.0008, ARMS = 0.0015;
export const FEW = 400;            // triangles. Below this there is nothing to win
/* and the picture of him on the map can do with less than his shadow in a fight: half a dot, with the paint a little out of place at a seam */
const FAR = 1.4, STRICT = 5, FEWEST = 60;
/* what a face that is turned another way counts for against one that is out of its place, and paint that is: how many metres for all of it */
const TURNED = 0.002, SLIPPED = 0.02;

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

/* Where two faces meet at a seam there are several points in one place, one for each. Once faces may be joined across it, a corner can end up with
   the point of the wrong one: dark, as if seen from within, or painted from another part of the picture. So every corner takes the
   ones that look the way the face does and lie together in the picture. And where a rim is gone there may be none that looks that way: such
   a corner is told how it is turned, by the faces round it. Gives back [the points, which corners those are, three numbers for each] */
const ASKEW = 0.4;
function matched(index, points, extra) {
  const places = new Map(), place = new Int32Array(points.length / 3), here = [], round = [];
  for (let i = 0; i < place.length; i++) {
    const k = `${Math.round(points[i * 3] * 1e5)},${Math.round(points[i * 3 + 1] * 1e5)},${Math.round(points[i * 3 + 2] * 1e5)}`;
    if (!places.has(k)) { places.set(k, here.length); here.push([]); round.push([]); }
    here[place[i] = places.get(k)].push(i);
  }
  const out = index.slice(), faces = [], corners = [], turned = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const apart = (i, j) => Math.hypot(extra[i * 5 + 3] - extra[j * 5 + 3], extra[i * 5 + 4] - extra[j * 5 + 4]);
  const askew = (i, n) => 1 - (n.x * extra[i * 5] + n.y * extra[i * 5 + 1] + n.z * extra[i * 5 + 2]);
  for (let t = 0; t < index.length; t += 3) {
    a.fromArray(points, index[t] * 3); b.fromArray(points, index[t + 1] * 3).sub(a); c.fromArray(points, index[t + 2] * 3).sub(a);
    const wide = new THREE.Vector3().crossVectors(b, c), n = wide.clone().normalize(), [A, B, C] = [0, 1, 2].map((k) => here[place[index[t + k]]]);
    faces.push({ wide, n });
    for (let k = 0; k < 3; k++) round[place[index[t + k]]].push(t / 3);
    let least = Infinity;
    if (A.length * B.length * C.length > 1) for (const i of A) for (const j of B) for (const k of C) {
      const wrong = askew(i, n) + askew(j, n) + askew(k, n) + 12 * (apart(i, j) + apart(j, k) + apart(k, i));
      if (wrong < least) { least = wrong; out[t] = i; out[t + 1] = j; out[t + 2] = k; }
    }
  }
  for (let k = 0; k < out.length; k++) {
    const { n } = faces[(k - (k % 3)) / 3];
    if (n.lengthSq() < 0.5 || askew(out[k], n) < ASKEW) continue;
    a.set(0, 0, 0);
    for (const f of round[place[index[k]]]) if (faces[f].n.dot(n) > 1 - ASKEW) a.add(faces[f].wide);
    a.normalize(); corners.push(k); turned.push(a.x, a.y, a.z);
  }
  return [out, corners, turned];
}

/* the same points, by another list */
const through = (geometry, index) => {
  const g = new THREE.BufferGeometry();
  for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
  return g.setIndex(index);
};
/* outer: how many of its points, from the first, are on the outside, for a piece with a lining. Two sheets so close together
   would come through one another, and from up there the inner one is not seen. loose: whether the paint may slip a little where
   two faces meet, as it may on stone, which has a seam along every edge. far: those of its triangles to go through for him on the map. There
   the paint may slip as well, but the corners are put right, and it also says how some of them are turned */
export function lighter(geometry, stray, outer, loose) {
  const { index } = kept(`lighter ${geometry.index.count} ${stray}`, () => shorten(geometry, stray, outer, loose));
  return through(geometry, new THREE.BufferAttribute(index, 1));
}
function shorten(geometry, stray, outer, loose, far) {
  const { position, normal, uv } = geometry.attributes, all = far ?? geometry.index.array, out = outer ? all.filter((_, i) => all[i - (i % 3)] < outer && all[i - (i % 3) + 1] < outer && all[i - (i % 3) + 2] < outer) : all;
  // only the points that are left, or the simplifier would take the ones that are not for the other side of a seam
  const list = single(out, geometry.attributes), used = [...new Set(list)], at = new Map(used.map((i, k) => [i, k])), n = used.length, points = new Float32Array(n * 3), extra = new Float32Array(n * 5);
  used.forEach((i, k) => {
    p.fromBufferAttribute(position, i).toArray(points, k * 3);
    extra.set([normal.getX(i), normal.getY(i), normal.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0], k * 5);
  });
  const [few] = n < 3 ? [[]] : MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(list, (i) => at.get(i)), points, 3, extra, 5, [TURNED, TURNED, TURNED, SLIPPED, SLIPPED].map((k) => (far ? k * STRICT : k)), null, 0, stray, ["ErrorAbsolute", "Prune", ...(loose || far ? ["Permissive"] : [])]);
  const [final, corners, turned] = far ? matched(few, points, extra) : [few], index = final.map((k) => used[k]);
  return { index: position.count < 65536 ? new Uint16Array(index) : index, ...(far && { corners: new Uint32Array(corners), turned: new Float32Array(turned) }) };
}

/* whether a point of it is on his head, and whether any is */
const above = (o, head) => {
  const { skinIndex, skinWeight } = o.geometry.attributes, of = o.isSkinnedMesh ? o.skeleton.bones.indexOf(head) : -1;
  return (i) => { for (let k = 0; k < 4 && of >= 0; k++) if (skinIndex.getComponent(i, k) === of && skinWeight.getComponent(i, k) > 0.5) return true; return false; };
};
const heady = (o, head) => {
  const up = above(o, head);
  if (o.isSkinnedMesh) for (let i = 0; i < o.geometry.attributes.position.count; i += 7) if (up(i)) return true;
  return false;
};
const packed = (o) => !(o.geometry.attributes.position.array instanceof Float32Array);
/* the bones of something that was made in metres */
const plainly = (fighter) => {
  let plain = null;
  fighter.rig.traverse((o) => { if (o.isSkinnedMesh && !packed(o) && o.skeleton.bones.length > (plain?.bones.length ?? 0)) plain = o.skeleton; });
  return plain;
};
const allowed = (o, fighter) => (heady(o, fighter.bones.Head) ? HEAD : o.isSkinnedMesh ? STRAY : ARMS);

const join = (a, b) => { const c = new a.constructor(a.length + b.length); c.set(a); c.set(b, a.length); return c; };

/* what is left of a piece when all of him is drawn at once on the map, see bundle.js: a list that runs over the points of g, which is its lighter
   shape if it has one, and how some corners of it are turned, for which there is no such point. Hair stays as it is, for each of its locks is a thing of its own, and there would be holes in it */
export function sketch(fighter) {
  const plain = plainly(fighter);
  return (o, g) => {
    const as = { index: g.index?.array ?? Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i) };
    if (as.index.length < FEWEST * 3 || (o.userData.light && o.material.userData.hair)) return as;
    const metre = packed(o) ? measure(o, plain) : 1;
    if (!metre) return as;
    // the head is three times its size, so what is on it is gone through by itself
    const up = above(o, fighter.bones.Head), on = (yes) => as.index.filter((_, i, all) => up(all[i - (i % 3)]) === yes), stray = (o.isSkinnedMesh ? STRAY : ARMS) * FAR / metre;
    return kept(`sketch ${as.index.length} ${stray}`, () => {
      const [high, low] = [shorten(g, HEAD / metre, 0, true, on(true)), shorten(g, stray, 0, true, on(false))], first = high.index.length;
      return { index: join(high.index, low.index), corners: join(high.corners, low.corners.map((c) => c + first)), turned: join(high.turned, low.turned) };
    });
  };
}

/* both sets of shapes for all a fighter wears: [mesh, on the map, close to].
   Run it on a chibi, or his face would be judged by its other shape */
export function lighten(fighter) {
  const out = [], plain = plainly(fighter);
  fighter.rig.traverse((o) => {
    const g = o.geometry;
    const { far, few } = o.userData;
    if (far || few) { out.push([o, far ?? through(g, few), g]); return; }      // it came with one
    if (!o.isMesh || !o.visible || !g.index || g.index.count < FEW * 3) return;
    const metre = packed(o) ? measure(o, plain) : 1;
    if (metre) out.push([o, lighter(g, allowed(o, fighter) / metre, o.userData.outer), g]);
  });
  return out;
}
