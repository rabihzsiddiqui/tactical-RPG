/* Kaelen's face, after the heads on his character sheet. The free head is
   a square-jawed everyman. This narrows it to a long wedge with a straight
   nose and a pointed chin, half closes the eyes, and then draws on it.

   The drawing is the important part. Brows, lashes, the mouth and the edge
   of the nose are strokes laid on the skin, thick and thin like a pen's,
   because that is what the face on the sheet is made of.

   Numbers here are metres from the head bone: x to his left, y up, z
   forward. Eyes are at y 0.10, the mouth at 0.027, the chin at -0.012. */

import * as THREE from "three";

const bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/* how wide the face is at each height, against how wide it was */
const WIDTH = [[-0.03, 0.56], [-0.012, 0.5], [0.0, 0.58], [0.027, 0.75], [0.055, 0.88], [0.1, 0.97], [0.16, 1]];
function widthAt(y) {
  if (y <= WIDTH[0][0]) return WIDTH[0][1];
  for (let i = 1; i < WIDTH.length; i++) if (y <= WIDTH[i][0]) return mix(WIDTH[i - 1][1], WIDTH[i][1], (y - WIDTH[i - 1][0]) / (WIDTH[i][0] - WIDTH[i - 1][0]));
  return 1;
}

/* moves one point of the head. `ball` for the eyeballs, which go where the
   sockets go but are not squeezed with the lids. */
function sculpt(p, ball) {
  const s = Math.sign(p.x) || 1, front = ease(-0.02, 0.05, p.z);
  let { x, y, z } = p;
  x *= mix(1, widthAt(y), front);
  // the nose: half as wide, straight from the brow, sharp at the tip
  const nose = ease(0.036, 0.05, y) * (1 - ease(0.085, 0.112, y)) * bump(x, 0.024) * ease(0.085, 0.1, z);
  if (!ball) {
    x *= 1 - 0.46 * nose;
    z += 0.005 * bump(x, 0.007) * bump(y - 0.088, 0.02) + 0.0025 * bump(x, 0.007) * bump(y - 0.06, 0.01);
    y -= 0.002 * bump(x, 0.01) * bump(y - 0.058, 0.01);
    // the mouth: smaller, its lips thinner and set back
    const lips = bump(y - 0.027, 0.012) * bump(x, 0.034) * ease(0.06, 0.085, z);
    y = mix(y, 0.0265, 0.45 * lips); x *= 1 - 0.16 * lips; z -= 0.0025 * lips;
    // cheekbones out, hollows under them
    const cheek = front * bump(Math.abs(x) - 0.052, 0.018);
    x += s * 0.0025 * cheek * bump(y - 0.077, 0.014);
    x -= s * 0.003 * cheek * bump(y - 0.04, 0.018);
    // the lids, drawn nearly together and tilted up at the outer corner
    const lid = bump(Math.abs(x) - 0.033, 0.024) * bump(y - 0.1, 0.014) * ease(0.05, 0.075, z);
    y = mix(y, 0.0985, 0.34 * lid) + 0.0032 * lid * ((Math.abs(x) - 0.033) / 0.016);
    z += 0.0014 * lid;
    // a heavier brow, so the eyes sit in its shadow
    z += 0.0035 * bump(y - 0.118, 0.008) * bump(Math.abs(x) - 0.03, 0.026) * front;
  }
  // a longer jaw, with the chin brought forward
  const chin = front * (1 - ease(-0.012, 0.058, y));
  y -= 0.011 * chin; z += 0.007 * chin * bump(x, 0.03);
  return p.set(x, y, z);
}

/* The packed heads keep their points as small integers and undo that in
   the bones. This rewrites a mesh in plain metres in the bind pose, so its
   points can be moved. */
function thaw(m) {
  m.updateMatrixWorld(true);
  const n = m.geometry.attributes.position.count, pos = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) m.getVertexPosition(i, v).toArray(pos, i * 3);
  m.geometry = m.geometry.clone();
  m.geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  m.bind(new THREE.Skeleton(m.skeleton.bones), new THREE.Matrix4());
}

/* normals for a drawn face: mostly those of a smooth egg, with a little of
   the real shape, or the light breaks up into patches over the cheeks */
function soften(g, head) {
  const P = g.attributes.position, I = g.index, at = new Map(), key = (i) => `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), N = new Float32Array(P.count * 3);
  for (let k = 0; k < I.count; k += 3) {
    const t = [I.getX(k), I.getX(k + 1), I.getX(k + 2)];
    a.fromBufferAttribute(P, t[0]); b.fromBufferAttribute(P, t[1]).sub(a); c.fromBufferAttribute(P, t[2]).sub(a); b.cross(c);
    for (const i of t) { const q = key(i); if (!at.has(q)) at.set(q, new THREE.Vector3()); at.get(q).add(b); }
  }
  for (let i = 0; i < P.count; i++) {
    a.copy(at.get(key(i))).normalize();
    b.fromBufferAttribute(P, i).sub(head);
    const egg = c.set(b.x / 0.0056, (b.y - 0.09) / 0.014, (b.z - 0.015) / 0.0105).normalize();
    a.lerp(egg, 0.42 * ease(-0.03, 0.0, b.y) * ease(0.02, 0.06, b.z)).normalize().toArray(N, i * 3);
  }
  g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
}

/* the wash under the jaw. On paper the neck is always a shade darker than
   the face, or the chin has no edge. */
function shadeNeck(g, head) {
  const P = g.attributes.position, C = new Float32Array(P.count * 3), wash = [0.6, 0.4, 0.33];
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i) - head.y, z = P.getZ(i) - head.z, jaw = mix(0.014, -0.022, ease(0.02, 0.095, z)), t = 1 - ease(jaw - 0.012, jaw - 0.002, y);
    for (let k = 0; k < 3; k++) C[i * 3 + k] = mix(1, wash[k], t);
  }
  g.setAttribute("color", new THREE.BufferAttribute(C, 3));
}

/* the front of the face at (x, y): the nearest surface to someone facing him */
function surface(meshes) {
  const tris = [];
  for (const { geometry: g } of meshes) {
    const P = g.attributes.position, I = g.index, v = (i) => new THREE.Vector3().fromBufferAttribute(P, i);
    for (let k = 0; k < I.count; k += 3) { const t = [v(I.getX(k)), v(I.getX(k + 1)), v(I.getX(k + 2))]; if (t[0].z > 0.02) tris.push(t); }
  }
  return (x, y) => {
    let best = -Infinity;
    for (const [a, b, c] of tris) {
      const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
      if (!d) continue;
      const i = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d, j = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d, k = 1 - i - j;
      if (i < -1e-4 || j < -1e-4 || k < -1e-4) continue;
      best = Math.max(best, i * a.z + j * b.z + k * c.z);
    }
    return best;
  };
}

/* one pen stroke through [x, y, half its width], laid on the skin */
function stroke(points, on, head, lift = 0.0017) {
  const line = new THREE.CatmullRomCurve3(points.map(([x, y, w]) => new THREE.Vector3(x, y, w)), false, "centripetal");
  const N = 40, pos = [], uv = [], idx = [];
  let z = 0;
  for (let i = 0; i <= N; i++) {
    const p = line.getPoint(i / N), t = line.getTangent(i / N), l = Math.hypot(t.x, t.y) || 1;
    for (const s of [1, 0, -1]) {
      const x = p.x - (t.y / l) * s * p.z, y = p.y + (t.x / l) * s * p.z, hit = Math.max(...[-0.0022, 0, 0.0022].map((d) => on(x + head.x, y + head.y + d)));   // over a crease, not into it
      if (hit > -1) z = hit;
      pos.push(x + head.x, y + head.y, z + lift); uv.push(i / N, s * 0.5 + 0.5);
    }
  }
  for (let i = 0; i < N; i++) for (const k of [0, 1]) { const a = i * 3 + k; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* skin, eyes: the two meshes to reshape. head: where the head bone is.
   ink, lip, line: materials for the brows and lashes, the lips, and the
   soft lines. Gives back the strokes, to be fixed to the head. */
export function carve({ skin, eyes, head, ink, lip, line }) {
  for (const m of [skin, eyes]) {
    thaw(m);
    const P = m.geometry.attributes.position, p = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).sub(head);
      if (p.y > -0.03) { sculpt(p, m === eyes).add(head); P.setXYZ(i, p.x, p.y, p.z); }
    }
  }
  soften(skin.geometry, head);
  shadeNeck(skin.geometry, head);
  eyes.geometry.computeVertexNormals();

  const on = surface([skin, eyes]), out = new THREE.Group();
  const draw = (mat, pts, both = true, lift) => {
    for (const s of both ? [1, -1] : [1]) out.add(new THREE.Mesh(stroke(pts.map(([x, y, w]) => [x * s, y, w]), on, head, lift), mat));
  };
  // brows: low, straight, heaviest at the nose and running out to a point
  draw(ink, [[0.0105, 0.1055, 0.002], [0.018, 0.1082, 0.0046], [0.034, 0.1134, 0.0043], [0.049, 0.1178, 0.0028], [0.063, 0.1175, 0.0003]], true, 0.002);
  // the upper lashes, one thick line past the outer corner
  draw(ink, [[0.0165, 0.0958, 0.0006], [0.023, 0.1002, 0.0018], [0.033, 0.1027, 0.0025], [0.043, 0.1028, 0.003], [0.0565, 0.104, 0.0004]], true, 0.002);
  draw(ink, [[0.029, 0.0922, 0.0002], [0.04, 0.0926, 0.0009], [0.05, 0.0982, 0.0006]], true, 0.0016);   // and a few below
  // the nose: the shadow down one side and one nostril's curve each side
  draw(line, [[-0.0085, 0.106, 0.0003], [-0.0066, 0.09, 0.0012], [-0.006, 0.074, 0.0008], [-0.0074, 0.061, 0.0002]], false);
  draw(line, [[0.0018, 0.0463, 0.0005], [0.0062, 0.0474, 0.0014], [0.0098, 0.0515, 0.0004]]);
  // the mouth: one level line, turned down at the ends, and the lip's shadow
  draw(ink, [[-0.0195, 0.0222, 0.0004], [-0.011, 0.0238, 0.0013], [0, 0.0231, 0.0011], [0.011, 0.0238, 0.0013], [0.0195, 0.0222, 0.0004]], false);
  draw(lip, [[-0.0135, 0.0215, 0.0002], [0, 0.0198, 0.0017], [0.0135, 0.0215, 0.0002]], false, 0.0013);
  draw(line, [[-0.007, 0.0128, 0.0001], [0, 0.0122, 0.0013], [0.007, 0.0128, 0.0001]], false);
  for (const m of out.children) m.userData.light = true;
  return out;
}
