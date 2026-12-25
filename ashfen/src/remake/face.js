/* Kaelen's head, built to the outlines of the heads on his character sheet.

   The free head is another man, and no amount of pushing made it him. This
   one is modelled from measurements. The front and side heads on the sheet
   were traced, stood upright (he is looking down about sixteen degrees in
   both), and turned into the tables below: how far forward the face comes
   at each height, how wide it is, and where the edge of the jaw runs.

   Then it is painted. The brows, lids, mouth and the line of the nose are
   brush strokes on a texture wrapped round the front of the head, also
   traced, because on the sheet that is all they are.

   Metres from the head bone: x to his left, y up, z forward. The lashes are
   at y 0.10 and the point of the chin at -0.018. */

import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { canvas, texture } from "./ornament.js";

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bell = (x, w) => Math.exp(-(x / w) * (x / w));

/* a smooth curve through [input, output] pairs */
function through(pts) {
  const m = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], h = x1 - x0, t = (x - x0) / h, u = 1 - t;
      return y0 * (1 + 2 * t) * u * u + m[i - 1] * h * t * u * u + y1 * t * t * (3 - 2 * t) - m[i] * h * t * t * u;
    }
    return pts[pts.length - 1][1];
  };
}

/* the profile, from the point of the chin to the crown, without nose or lips */
const FRONT = through([[-0.018, 0.09], [-0.0155, 0.0965], [-0.012, 0.101], [-0.006, 0.1035], [0.002, 0.1035], [0.0155, 0.1035], [0.036, 0.1042], [0.056, 0.1035], [0.075, 0.1005], [0.093, 0.1025], [0.103, 0.1045], [0.11, 0.106], [0.12, 0.105], [0.1355, 0.1005], [0.15, 0.0945], [0.17, 0.082], [0.19, 0.062], [0.2, 0.045], [0.207, 0.025], [0.21, 0]]);
/* how far the mouth stands out from that */
const LIPS = through([[0.006, 0], [0.0155, 0.003], [0.0215, 0.0083], [0.027, 0.0065], [0.032, 0.011], [0.037, 0.0083], [0.042, 0.0055], [0.056, 0]]);
/* half the width of the face, ear to ear */
const WIDE = through([[-0.018, 0.034], [-0.012, 0.0372], [0, 0.0455], [0.01, 0.0535], [0.02, 0.0612], [0.035, 0.0702], [0.052, 0.0757], [0.073, 0.0782], [0.1, 0.0785], [0.13, 0.0775], [0.15, 0.0745], [0.17, 0.067], [0.19, 0.053], [0.2, 0.04], [0.207, 0.023], [0.21, 0]]);
const BACK = through([[-0.018, 0.05], [0.02, 0.06], [0.05, 0.072], [0.1, 0.088], [0.13, 0.0915], [0.15, 0.09], [0.17, 0.081], [0.19, 0.062], [0.2, 0.046], [0.207, 0.026], [0.21, 0]]);
/* 2 is an ellipse from above. Lower is a wedge, higher a box. */
const SQUARE = through([[-0.018, 1.5], [0, 1.6], [0.02, 1.85], [0.05, 2.1], [0.08, 2.25], [0.1, 2.35], [0.13, 2.4], [0.2, 2.1]]);
/* the edge of the jaw: its height at each turn away from the front */
const JAW = through([[0, -0.018], [0.22, -0.0155], [0.43, -0.012], [0.84, -0.0005], [1.22, 0.01], [1.43, 0.02], [1.64, 0.038], [2.2, 0.036], [3.15, 0.036]]);
/* the ridge of the nose runs straight from the brow to the tip */
const RIDGE = through([[0.0405, 0.108], [0.044, 0.1175], [0.0485, 0.1305], [0.0528, 0.1352], [0.059, 0.133], [0.075, 0.1225], [0.095, 0.1045], [0.1, 0.103]]);
const NOSE = through([[0.0405, 0.0085], [0.046, 0.0102], [0.055, 0.0086], [0.072, 0.0066], [0.095, 0.006]]);

const radius = (turn, y) => {
  const n = SQUARE(y), d = Math.abs(turn) < Math.PI / 2 ? FRONT(y) : BACK(y);
  return Math.pow(Math.pow(Math.abs(Math.sin(turn)) / Math.max(1e-5, WIDE(y)), n) + Math.pow(Math.abs(Math.cos(turn)) / Math.max(1e-5, d), n), -1 / n);
};

/* a point on the skin */
function skinAt(turn, y) {
  const r = radius(turn, y), x = Math.sin(turn) * r, a = Math.abs(x);
  let z = Math.cos(turn) * r;
  if (Math.abs(turn) < 1.5) {
    const t = a / NOSE(y);
    if (y > 0.0405 && y < 0.1) z += Math.max(0, RIDGE(y) - FRONT(y)) * Math.max(0, 1.02 - Math.sqrt(t * t + 0.016));
    z += LIPS(y) * bell(a, 0.021);
    z -= 0.005 * bell(a - 0.042, 0.02) * bell(y - 0.1, 0.008) + 0.003 * bell(a - 0.0165, 0.006) * bell(y - 0.099, 0.008);   // the sockets
    z += 0.0015 * bell(a - 0.05, 0.014) * bell(y - 0.078, 0.01) - 0.0022 * bell(a - 0.043, 0.013) * bell(y - 0.042, 0.015);   // cheekbone and hollow
    z += 0.0016 * bell(a, 0.013) * bell(y + 0.004, 0.009);   // the chin's own knob
  }
  return new THREE.Vector3(x, y, z);
}

/* which way round the head a point seen from in front lies */
function turnOf(x, y) {
  let lo = 0, hi = Math.PI / 2;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (radius(m, y) * Math.sin(m) < Math.abs(x)) lo = m; else hi = m; }
  return lo * Math.sign(x || 1);
}

/* the painting. It wraps the front of the head: SPAN radians either side,
   from LOW to HIGH. */
const SPAN = 1.7, LOW = -0.03, HIGH = 0.17, W = 2048, H = 1408;
const uvOf = (turn, y) => [clamp(turn / SPAN / 2 + 0.5), clamp((y - LOW) / (HIGH - LOW))];

function paint({ skin, ink }) {
  return texture(canvas(W, H, (x) => {
    x.fillStyle = skin;
    x.fillRect(0, 0, W, H);
    const px = (a, y) => { const [u, v] = uvOf(turnOf(a, y), y); return [u * W, (1 - v) * H]; };
    /* a brush stroke through [x, y, half its width] */
    const stroke = (pts, fill, alpha = 1, fat = 1) => {
      const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal"), L = [], R = [];
      for (let i = 0; i <= 60; i++) {
        const p = c.getPoint(i / 60), t = c.getTangent(i / 60), l = Math.hypot(t.x, t.y) || 1, w = Math.max(0, p.z) * fat;
        L.push(px(p.x - (t.y / l) * w, p.y + (t.x / l) * w)); R.unshift(px(p.x + (t.y / l) * w, p.y - (t.x / l) * w));
      }
      x.globalAlpha = alpha; x.fillStyle = fill; x.beginPath();
      for (const q of [...L, ...R]) x.lineTo(...q);
      x.closePath(); x.fill(); x.globalAlpha = 1;
    };
    /* thin colour, soft at its edges: the same stroke many times, ever narrower */
    const wash = (pts, fill, alpha) => { for (let i = 1; i <= 12; i++) stroke(pts, fill, alpha / 7, i / 9); };
    const both = (f) => { f((p) => p); f((p) => p.map(([a, y, w]) => [-a, y, w])); };
    const ochre = "#a35f36", rust = "#8a3f28", line = "#4a2418";

    both((s) => {
      wash(s([[0.0195, 0.1, 0.002], [0.04, 0.1045, 0.005], [0.062, 0.105, 0.004]]), rust, 0.5);             // under the brow
      wash(s([[0.03, 0.0925, 0.001], [0.045, 0.093, 0.0026], [0.06, 0.0965, 0.001]]), rust, 0.3);           // under the eye
      wash(s([[0.0115, 0.098, 0.002], [0.0098, 0.077, 0.0026], [0.0115, 0.055, 0.003]]), ochre, 0.4);       // beside the nose
    });
    wash([[-0.012, 0.044, 0.002], [0, 0.0395, 0.004], [0.012, 0.044, 0.002]], ochre, 0.5);
    wash([[-0.012, 0.0175, 0.001], [0, 0.0165, 0.003], [0.012, 0.0175, 0.001]], ochre, 0.6);

    both((s) => {
      // the eye: a long narrow blade, half of the iris hidden by the lid
      const lid = [[0.0195, 0.0962], [0.028, 0.0988], [0.04, 0.1], [0.053, 0.1], [0.0655, 0.0994]];
      stroke(s([[0.021, 0.0959, 0.0004], [0.031, 0.0966, 0.0018], [0.043, 0.0972, 0.0024], [0.055, 0.0978, 0.0017], [0.0635, 0.099, 0.0003]]), "#cfb394");
      stroke(s([[0.034, 0.0973, 0.0006], [0.037, 0.0968, 0.0025], [0.0415, 0.0968, 0.003], [0.046, 0.0972, 0.0025], [0.049, 0.0978, 0.0006]]), "#4a2418");
      stroke(s([[0.0382, 0.0974, 0.0004], [0.0415, 0.0974, 0.0022], [0.0448, 0.0976, 0.0004]]), ink);
      stroke(s(lid.map(([a, y], i) => [a, y, [0.0007, 0.0021, 0.0027, 0.0026, 0.0003][i]])), ink);
      stroke(s([[0.03, 0.0939, 0.0001], [0.041, 0.0939, 0.0006], [0.053, 0.0951, 0.0009], [0.062, 0.0978, 0.0004]]), line);
      stroke(s([[0.025, 0.1016, 0.0002], [0.041, 0.1038, 0.0006], [0.06, 0.1036, 0.0002]]), line, 0.8);
      // the brow: a straight heavy bar, blunt by the nose, running out to a point
      stroke(s([[0.012, 0.1036, 0.0012], [0.0155, 0.1058, 0.0036], [0.026, 0.1085, 0.0043], [0.042, 0.1105, 0.004], [0.057, 0.111, 0.0028], [0.0715, 0.1098, 0.0003]]), ink);
      // the wing of the nose
      stroke(s([[0.0035, 0.0418, 0.0003], [0.0072, 0.0424, 0.001], [0.0108, 0.0458, 0.0003]]), line);
    });
    // one side of the nose is drawn, brow to nostril, and the other is left to the light
    stroke([[-0.0135, 0.1035, 0.0004], [-0.0098, 0.096, 0.0008], [-0.0078, 0.082, 0.0005], [-0.0078, 0.066, 0.0004], [-0.0092, 0.052, 0.0008], [-0.0075, 0.0438, 0.0008], [-0.004, 0.0418, 0.0002]], line);
    // the mouth, level and shut, and the shadow of the lower lip
    stroke([[-0.0228, 0.0263, 0.0002], [-0.013, 0.0276, 0.0009], [-0.004, 0.0282, 0.0011], [0, 0.0274, 0.001], [0.004, 0.0282, 0.0011], [0.013, 0.0276, 0.0009], [0.0228, 0.0263, 0.0002]], ink);
    stroke([[-0.0095, 0.0173, 0.0002], [0, 0.0164, 0.0009], [0.0095, 0.0173, 0.0002]], line, 0.9);

    // the contour of the jaw, and everything under it in shade
    x.beginPath(); x.moveTo(0, H);
    const edge = Array.from({ length: 121 }, (_, i) => { const t = (i / 60 - 1) * SPAN, [u, v] = uvOf(t, JAW(Math.abs(t))); return [u * W, (1 - v) * H]; });
    for (const q of edge) x.lineTo(...q);
    x.lineTo(W, H); x.closePath(); x.fillStyle = "#7d4a2f"; x.fill();
    x.beginPath(); for (const q of edge) x.lineTo(q[0], q[1] - 3);
    x.lineWidth = 11; x.strokeStyle = line; x.stroke();
  }));
}

/* a grid of points as a mesh: at(i, j) gives [position, uv] */
function grid(nu, nv, at) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, t] = at(i / nu, j / nv); pos.push(p.x, p.y, p.z); uv.push(...t); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* The packed heads keep their points as small integers and undo that in
   the bones. This rewrites a mesh in plain metres in the bind pose. */
function thaw(m) {
  m.updateMatrixWorld(true);
  const n = m.geometry.attributes.position.count, pos = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) m.getVertexPosition(i, v).toArray(pos, i * 3);
  m.geometry = m.geometry.clone();
  m.geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  m.bind(new THREE.Skeleton(m.skeleton.bones), new THREE.Matrix4());
}

/* old: the free head. Its neck and ears are kept, and the rest is drawn in
   until it is hidden inside the new one. at: where the head bone is.
   make(map): the skin material for a painted texture.
   Gives back { head, face }: everything to fix to the head bone, and the
   one mesh of it that a circlet can be fitted to. */
export function carve({ old, at, make, skin, ink }) {
  const mat = make(paint({ skin, ink })), out = new THREE.Group();
  const rows = (v) => 1 - Math.pow(1 - v, 1.25);   // closer together toward the chin
  const place = (p) => p.add(at);
  const turn = (u) => { const s = u * 2 - 1; return Math.sign(s) * Math.PI * Math.pow(Math.abs(s), 1.6); };
  const face = new THREE.Mesh(grid(128, 100, (u, v) => {
    const t = turn(u), y = mix(0.2099, JAW(Math.abs(t)), rows(v));
    return [place(skinAt(t, y)), uvOf(t, y)];
  }), mat);
  // the underside: from the edge of the jaw in and up toward the throat
  const under = new THREE.Mesh(grid(96, 5, (u, v) => {
    const t = turn(u), y = JAW(Math.abs(t)), p = skinAt(t, y), k = 1 - 0.62 * v;
    return [place(new THREE.Vector3(p.x * k, y + 0.004 * Math.sin(v * 2.2) - 0.001 * v, (p.z - 0.01) * k + 0.01)), [0.5, 0.004]];
  }), mat);
  out.add(face, under);

  thaw(old);
  const P = old.geometry.attributes.position, I = old.geometry.index, p = new THREE.Vector3(), ear = [];
  const local = (i) => new THREE.Vector3().fromBufferAttribute(P, i).sub(at);
  for (let k = 0; k < I.count; k += 3) {
    const t = [local(I.getX(k)), local(I.getX(k + 1)), local(I.getX(k + 2))];
    if (t.every((q) => Math.abs(q.x) > 0.0705 && q.y > 0.045 && q.y < 0.12 && Math.abs(q.z) < 0.03)) ear.push(...t);
  }
  const raw = new THREE.BufferGeometry().setFromPoints(ear.map((q) => place(new THREE.Vector3(q.x + Math.sign(q.x) * 0.002, q.y - 0.006, q.z - 0.012))));
  const lobes = mergeVertices(raw, 1e-5);
  lobes.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: lobes.attributes.position.count }, () => [0.5, 0.95]).flat(), 2));
  lobes.computeVertexNormals();
  out.add(new THREE.Mesh(lobes, mat));
  for (let i = 0; i < P.count; i++) {
    p.copy(local(i));
    const t = ease(-0.034, -0.004, p.y);
    p.set(p.x * mix(1, 0.72, t), mix(p.y, 0.09 + (p.y - 0.09) * 0.78, t), p.z * mix(1, 0.72, t)).add(at);
    P.setXYZ(i, p.x, p.y, p.z);
  }
  old.geometry.computeVertexNormals();
  for (const m of out.children) m.userData.light = true;
  return { head: out, face };
}
