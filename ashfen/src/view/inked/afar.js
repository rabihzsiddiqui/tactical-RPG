/* the land as it is drawn on the map. It is some thirty pieces, each in a
   paint of its own, and each of them went to the graphics card three times
   for one picture: for the paint, for the lines, and for the moon's shadows.
   But a line and a shadow do not care what a thing is painted with, and up
   there none of it moves, other than in the wind. So for those two all of it
   goes as one, or as two for the shadows, because of what is thin only the
   back is left out of them.

   In a fight the land spreads, and some of it keeps its height or steps out
   of the way. There, each piece is drawn by itself, as it always was.

   Left out are the banners, which have holes. */

import * as THREE from "three";
import { INK_LAYER } from "../../remake/fighter.js";
import { swept } from "./gouache.js";

const INKED = 1 << INK_LAYER;

/* on: whether that is how it is to be drawn. It is put together the first time it is, and the land has to lie as it does on the map by then */
export function createAfar(board) {
  let pieces = null, lines = null, shades = [], on = false;

  const gather = () => {
    pieces = [];
    const look = (o) => {
      if (!o.visible) return;
      const { material: m } = o;
      if (o.isMesh && !Array.isArray(m) && !m.transparent && !(m.alphaTest > 0) && (o.castShadow || o.layers.mask & INKED)) pieces.push({ o, mask: o.layers.mask, casts: o.castShadow });
      o.children.forEach(look);
    };
    board.children.forEach(look);
    pieces.sort((a, b) => a.o.renderOrder - b.o.renderOrder);

    const position = [], normal = [], stir = [], part = [], inked = [], front = [], both = [], p = new THREE.Vector3(), into = new THREE.Matrix4(), one = new THREE.Matrix4(), turn = new THREE.Matrix3();
    for (const { o, mask, casts } of pieces) {
      const { index, attributes: A } = o.geometry, many = index?.count ?? A.position.count, number = -1 - (o.id % 1000);      // the one pieces() in remake/paint.js would give it
      into.identity();
      for (let q = o; q !== board; q = q.parent) { if (q.matrixAutoUpdate) q.updateMatrix(); into.premultiply(q.matrix); }
      for (let n = 0; n < (o.count ?? 1); n++) {
        const m = o.isInstancedMesh ? (o.getMatrixAt(n, one), one.premultiply(into)) : into, at = new Int32Array(A.position.count).fill(-1);
        turn.getNormalMatrix(m);
        for (let k = 0; k < many; k++) {
          const i = index ? index.getX(k) : k;
          if (at[i] < 0) {
            at[i] = part.length; part.push(number);
            p.fromBufferAttribute(A.position, i).applyMatrix4(m); position.push(p.x, p.y, p.z);
            p.fromBufferAttribute(A.normal, i).applyMatrix3(turn); normal.push(p.x, p.y, p.z);
            for (let c = 0; c < 4; c++) stir.push(A.stir?.getComponent(i, c) ?? 0);
          }
          if (mask & INKED) inked.push(at[i]);
          if (casts) (o.material.side === THREE.DoubleSide ? both : front).push(at[i]);
        }
      }
    }
    const points = { position: new THREE.Float32BufferAttribute(position, 3), normal: new THREE.Float32BufferAttribute(normal, 3), stir: new THREE.Float32BufferAttribute(stir, 4), part: new THREE.Float32BufferAttribute(part, 1) };
    // none of them is painted, so any paint will do that has the same sides to it
    const add = (list, like) => {
      const g = new THREE.BufferGeometry();
      for (const k in points) g.setAttribute(k, points[k]);
      g.setIndex(new THREE.Uint32BufferAttribute(list, 1));
      const m = new THREE.Mesh(g, like.material);
      m.userData.bundle = true; m.visible = m.frustumCulled = m.matrixAutoUpdate = false;
      board.add(m); m.updateMatrixWorld(true);
      return m;
    };
    const like = (side) => pieces.find(({ o }) => o.material.side === side).o;
    lines = add(inked, like(THREE.FrontSide)); lines.layers.set(INK_LAYER);
    shades = [[front, THREE.FrontSide], [both, THREE.DoubleSide]].map(([list, side]) => Object.assign(add(list, like(side)), { castShadow: true, customDepthMaterial: swept }));
  };

  return {
    set on(is) {
      if (is === on) return;
      on = is;
      if (!pieces) gather();
      lines.visible = is;
      for (const { o, mask, casts } of pieces) { o.layers.mask = is ? mask & ~INKED : mask; o.castShadow = casts && !is; }
    },
    /* while the shadows are being drawn, and only then */
    set dark(is) { for (const m of shades) m.visible = is && on; },
  };
}
