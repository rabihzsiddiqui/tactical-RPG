/* a figure is made of thirty to ninety pieces: plates, straps, pouches, rims.
   Each was asked for on its own, once for the picture, once for its lines and
   once for his shadow, and with twelve people on the map that came to well
   over a thousand calls a frame. It is the asking that takes the time there,
   not the drawing.

   So for as long as he is small, all of his pieces are also kept as one: the
   points of the lightest lists from light.js, gathered in one set, that moves
   with one set of bones. Three kinds of lists run over it. For the picture
   there is one for nearly all of his paints, and one more for each that is
   too different, for his lines a single one, and for his shadow another. The pieces themselves stay where they are and what they were, only
   nobody is shown them until he is close enough for all of his detail. Even
   then his shadow is still thrown by what he is as one, all but his bare skin.

   A few stay as they are, because they change while the game runs: his faces,
   a bow as it bends, and whatever has holes in it. Hair and cloth are not on
   his bones and do not come into it at all. */

import * as THREE from "three";
import { INK_LAYER } from "../../remake/fighter.js";
import { inkAll, joins } from "../../remake/ink.js";
import { tagOf } from "../../remake/paint.js";
import { FINE, layerOf, layers } from "./layers.js";
import { sketch } from "./light.js";

const NOWHERE = new THREE.Matrix4();
/* skin is round, and a few millimetres decide whether it shades itself where the light only just comes past. So close to, its shadow is drawn from all of its shape */
export const bare = (o) => !!o.material.defines?.INK_DRAWN;
const same = (a, b) => a.elements.every((x, i) => Math.abs(x - b.elements[i]) < 1e-6);

/* wear: what lighten() found. features: what Proportions reshapes on his head as he grows; this adds its own copies of them to that list */
export function bundle(fighter, wear, features) {
  const { root, rig, archery } = fighter, light = new Map(wear), parts = [];
  root.updateMatrixWorld(true);
  const gather = (o) => {
    if (!o.visible || o.userData.mood || (archery && o === archery.stave)) return;
    if (o.isMesh && !o.material.alphaTest && !o.material.transparent && !o.material.userData.crease) parts.push({ o, g: light.get(o) ?? o.geometry });
    o.children.forEach(gather);
  };
  gather(root);

  /* the bones: every one that any piece hangs on, as that piece was bound to it. A piece that is not bound to any hangs on itself */
  const bones = [], inverses = [];
  const slot = (bone, inverse) => {
    let i = bones.findIndex((b, n) => b === bone && (inverses[n] === inverse || same(inverses[n], inverse)));
    if (i < 0) { i = bones.push(bone) - 1; inverses.push(inverse); }
    return i;
  };

  /* the points, only those that the lighter lists still use */
  const position = [], normal = [], uv = [], skinIndex = [], skinWeight = [], part = [], ink = [], p = new THREE.Vector3(), into = new THREE.Matrix4(), turn = new THREE.Matrix3();
  const sets = new Map(), rows = [], all = [], dark = [], near = [], copies = [], covered = [];
  const sketched = sketch(fighter);
  for (const { o, g } of parts) {
    const clad = o.castShadow && !bare(o), few = sketched(o, g);
    const A = g.attributes, at = new Map(), taken = [], first = position.length / 3, tag = tagOf(o), slots = [], own = o.isSkinnedMesh ? 0 : slot(o, NOWHERE);
    if (o.isSkinnedMesh) turn.setFromMatrix4(o.bindMatrix);
    else {      // bones turn the way a surface faces without heed to how they stretch it. What was not on one before has that put right beforehand
      const n = new THREE.Matrix3().setFromMatrix4(into.copy(rig.matrixWorld).invert().multiply(o.matrixWorld)).invert();
      turn.copy(n).multiply(n.clone().transpose());
    }
    const joined = joins(o.material);
    let row = joined ? rows.findIndex(([m, shaded]) => m === o.material && shaded === o.receiveShadow) : 0;
    if (row < 0) row = rows.push([o.material, o.receiveShadow]) - 1;
    const ways = new Map(few.corners && Array.from(few.corners, (c, k) => [c, few.turned.subarray(k * 3, k * 3 + 3)]));
    const put = (index, ways) => Array.from(index, (i, c) => {
      const way = ways?.get(c), k = way ? `${i} ${way.map((v) => Math.round(v * 20))}` : i;
      if (at.has(k)) return at.get(k);
      const n = first + at.size;
      at.set(k, n); taken.push(i);
      p.fromBufferAttribute(A.position, i); if (o.isSkinnedMesh) p.applyMatrix4(o.bindMatrix); position.push(p.x, p.y, p.z);
      (way ? p.fromArray(way) : p.fromBufferAttribute(A.normal, i)).applyMatrix3(turn).normalize(); normal.push(p.x, p.y, p.z);
      uv.push(A.uv ? A.uv.getX(i) : 0, A.uv ? A.uv.getY(i) : 0);
      for (let k = 0; k < 4; k++) {
        const w = o.isSkinnedMesh ? A.skinWeight.getComponent(i, k) : k ? 0 : 1, b = o.isSkinnedMesh && w > 0 ? A.skinIndex.getComponent(i, k) : -1;
        skinWeight.push(w); skinIndex.push(b < 0 ? own : (slots[b] ??= slot(o.skeleton.bones[b], o.skeleton.boneInverses[b])));
      }
      part.push(tag(A.part ? A.part.getX(i) : 0)); ink.push(row);
      return n;
    });
    const list = put(few.index, ways);
    const key = joined ? "joined" : [o.material.uuid, o.receiveShadow, o.renderOrder].join();
    if (!sets.has(key)) sets.set(key, { like: o, joined, list: [] });
    for (const to of [sets.get(key).list, all, ...(o.castShadow ? [dark] : [])]) for (const i of list) to.push(i);
    if (clad) { covered.push(o); for (const i of put(g.index?.array ?? few.index)) near.push(i); }
    for (const f of features) if (f.mesh === o && f.attr === A.position) {
      const pick = (from) => { const q = new Float32Array(taken.length * 3); taken.forEach((i, n) => { for (let c = 0; c < 3; c++) q[n * 3 + c] = from[i * 3 + c]; }); return q; };
      copies.push({ start: first * 3, count: at.size * 3, from: pick(f.from), to: pick(f.to) });
    }
  }

  const points = {
    position: new THREE.Float32BufferAttribute(position, 3), normal: new THREE.Float32BufferAttribute(normal, 3), uv: new THREE.Float32BufferAttribute(uv, 2),
    skinIndex: new THREE.Uint16BufferAttribute(skinIndex, 4), skinWeight: new THREE.Float32BufferAttribute(skinWeight, 4), part: new THREE.Float32BufferAttribute(part, 1), ink: new THREE.Float32BufferAttribute(ink, 1),
  };
  const skeleton = new THREE.Skeleton(bones, inverses), Index = position.length / 3 < 65536 ? THREE.Uint16BufferAttribute : THREE.Uint32BufferAttribute;
  const mesh = (list, material, order) => {
    const g = new THREE.BufferGeometry();
    for (const k in points) g.setAttribute(k, points[k]);
    g.setIndex(new Index(list, 1));
    const m = new THREE.SkinnedMesh(g, material);
    m.bind(skeleton, new THREE.Matrix4());
    m.frustumCulled = false; m.renderOrder = order;
    m.userData.figure = m.userData.bundle = true;
    rig.add(m);
    return m;
  };
  const paint = rows.length ? inkAll(rows, { layers, layer: layerOf, fine: FINE }) : null;
  if (paint) fighter.mats.push(paint);
  const plain = parts[0].o, paints = [...sets.values()].map(({ like, joined, list }) => { const m = mesh(list, joined ? paint : like.material, like.renderOrder); m.receiveShadow = joined || like.receiveShadow; return m; });
  const lines = mesh(all, plain.material, plain.renderOrder); lines.layers.set(INK_LAYER);
  const shade = mesh(dark, plain.material, plain.renderOrder), closer = mesh(near, plain.material, plain.renderOrder); shade.castShadow = closer.castShadow = true;
  for (const c of copies) features.push({ mesh: lines, from: c.from, to: c.to, attr: { array: points.position.array.subarray(c.start, c.start + c.count), set needsUpdate(_) { points.position.addUpdateRange(c.start, c.count); points.position.needsUpdate = true; } } });

  const drawn = [...paints, lines], pieces = parts.map(({ o }) => [o, o.layers.mask]);
  let on = null;
  return {
    skeleton,
    /* whether each of his pieces throws a shadow of its own close to, for a picture of him that leaves some of them out */
    apart: false,
    /* whether he is shown as one, or as his pieces */
    set on(is) {
      if (is === on) return;
      on = is; shade.visible = closer.visible = false;
      for (const m of drawn) m.visible = is;
      for (const [o, mask] of pieces) o.layers.mask = is ? 0 : mask;
    },
    /* while his shadow is being drawn, and only then */
    set dark(is) {
      shade.visible = is && on;
      if (on || (is && this.apart) || is === closer.visible) return;
      closer.visible = is;
      for (const o of covered) o.castShadow = !is;      // only that: the picture itself comes right after, and he is still in it
    },
  };
}
