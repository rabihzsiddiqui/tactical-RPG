/* Where hair that is cropped, or drawn back off the face, grows. All of its edge is
   seen, so it has to be a hairline: a soft peak over the brow, drawn back at the
   temples, down before the ear, over it, and down again behind to the nape.

   The edge is a height for every way round the head. What lies inside of it is
   on the skin of this very head, not on a ball about it, and thins out to
   nothing at the edge. Locks are combed over that: from a root they follow a
   direction round the head, so far above the skin as they are told. */

import * as THREE from "three";
import { through } from "./face.js";
import { kept } from "./tape.js";

const { abs, atan2, cos, hypot, max, min, sin, sqrt, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z), RAD = PI / 180;

/* the whole of that edge: front, from the middle of the brow to where it comes down before the ear, then round the ear and down to the nape.
   All of it is [degrees round from the middle of the brow, millimetres above the head bone]. ear: as the face has it. low: how far it comes down
   before the ear, and nape: behind */
export const hairline = (front, { ear = {}, low = 82, nape = 29 } = {}) => {
  const top = 73 - (ear.low ?? 0) + 31 * (ear.big ?? 1);
  return [...front, [77, low + 2], [83, low], [88, mix(low, top, 0.28)], [92, mix(low, top, 0.85)], [97, top + 3], [104, top - 1], [110, mix(nape, top, 0.82)], [116, mix(nape, top, 0.58)], [125, mix(nape, top, 0.34)], [136, nape + 11], [152, nape + 3], [180, nape]];
};

/* fit: from fitted() in face.js. line: from hairline(). thick: how much
   hair there is, in metres, and soft: how far inside the edge it has all of that */
export function growth({ fit, line, thick = 0.0075, soft = 0.026 }) {
  const { mid, foot } = fit, L = through(line), edge = (deg) => foot + L(abs(deg)) / 1000;
  /* a place h over the skin, th degrees round and e of the way up from level to straight up, in radians */
  const over = (th, e, h) => { const c = cos(e), x = sin(th * RAD) * c, y = sin(e), z = cos(th * RAD) * c, r = fit.far(x, y, z) + h; return V(mid.x + x * r, mid.y + y * r, mid.z + z * r); };
  /* how far up that is for a height */
  const up = (th, y) => { let a = -1.3, b = PI / 2; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (over(th, m, 0).y < y) a = m; else b = m; } return (a + b) / 2; };
  const on = (th, y, h = 0) => over(th, up(th, y), h);
  // the edge as it lies on his head, to tell how far in from it a place is
  const rim = []; for (let d = 0; d <= 180; d += 2) rim.push(on(d, edge(d)));
  const turn = (p) => atan2(p.x - mid.x, p.z - mid.z) / RAD;
  const inside = (p) => {
    const x = abs(p.x - mid.x) + mid.x; let near = 1;
    for (let i = 1; i < rim.length; i++) { const a = rim[i - 1], b = rim[i], ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, t = min(1, max(0, ((x - a.x) * ux + (p.y - a.y) * uy + (p.z - a.z) * uz) / (ux * ux + uy * uy + uz * uz))), X = a.x + ux * t - x, Y = a.y + uy * t - p.y, Z = a.z + uz * t - p.z; near = min(near, X * X + Y * Y + Z * Z); }
    return sqrt(near) * (p.y < edge(turn(p)) ? -1 : 1);
  };
  const deep = (p) => thick * sqrt(ease(-0.001, soft, inside(p)));      // how much of it there is at p
  /* puts p so far over the skin, the way it is from the middle of his head */
  const lay = (p, h) => { const x = p.x - mid.x, y = p.y - mid.y, z = p.z - mid.z, r = hypot(x, y, z) || 1, k = (fit.far(x / r, y / r, z / r) + h) / r; return p.set(mid.x + x * k, mid.y + y * k, mid.z + z * k); };
  /* the way straight out of the skin at p */
  const out = (p) => {
    const q = lay(p.clone(), 0), o = q.clone().sub(mid).normalize(), a = V(o.z, 0, -o.x).normalize(), b = o.clone().cross(a), beside = (d) => lay(q.clone().addScaledVector(d, 0.005), 0).sub(q);
    const n = beside(a).cross(beside(b)).normalize();
    return n.dot(o) < 0 ? n.negate() : n;
  };
  /* nothing that is combed back goes through his ear: it goes round it */
  const E = { y: foot + (76 - (fit.ear.low ?? 0)) / 1000, z: -((fit.ear.back ?? 12) + 4) / 1000, up: 0.0315 * (fit.ear.big ?? 1), along: 0.0205 * (fit.ear.big ?? 1) };
  const clear = (q) => { const z = (q.z - fit.z - E.z) / E.along, y = (q.y - E.y) / E.up, r = hypot(z, y); if (r < 1 && abs(q.x - mid.x) > 0.045) { q.z += (z / (r || 1) - z) * E.along; q.y += (y / (r || 1) - y) * E.up; } return q; };
  /* a lock from p: way(q, t) is which way it is combed at q, t of the way along it, and high(t, q) how far over the skin it runs there. until: where it is cut off */
  const comb = (p, long, way, high, { n = 7, until = null } = {}) => {
    const q = p.clone(), path = [lay(q, high(0, q)).clone()];
    for (let i = 1; i <= n; i++) {
      const o = out(q), d = way(q, (i - 0.5) / n); d.addScaledVector(o, -d.dot(o)).normalize();
      lay(clear(q.addScaledVector(d, long / n)), high(i / n, q)); path.push(q.clone());
      if (i > 1 && until?.(q)) break;
    }
    return path;
  };
  /* a lock over the skull from one place to a knot, standing off it most in the middle of the way. high: how much, root: how much of the hair that grows there it lies on at its start */
  const drawn = (from, knot, { high, root = 0.2, n = 9, last = 0.55, soon = 0.9 }) => {
    const path = [], end = lay(knot.clone(), 0).sub(mid).normalize(), start = from.clone().sub(mid).normalize();
    for (let i = 0; i < n; i++) { const t = i / n, q = lay(start.clone().lerp(end, t).add(mid), 0); path.push(lay(q, t ? deep(q) * min(1, root + t * 3.5) + 0.001 + high * Math.pow(sin(min(1, t * 1.12) * PI * 0.62), soon) * (1 - last * ease(0.75, 1, t)) : deep(q) * root + 0.0003)); }
    return path;
  };
  /* a long lock, off the parting to its own side and down over the head, and from the widest of that on straight down. side: 1 to the left. back: how strongly it is drawn back on the way, and
     turn: from where to where behind that comes to an end. spread: how far it keeps from the middle there. layer: how far over the skin it lies, rise: how much it stands up at the root, root: how much of the hair that grows there it begins on, end: how low it goes. sway(d, went, free) turns the way it goes,
     and keep(q, d) moves a place of it to where it may be, or gives back false where it stops. free is 1 once it hangs. Gives back its path, and how much of that lies on the head */
  const fall = (p, { side, back = 0.22, turn: [from, to] = [0.2, -0.5], spread = 0.12, layer, rise = 0.004, root = 0, end, most = 0.72, sway = null, keep = null, over: ears = true }) => {
    const q = lay(p.clone(), 0), path = [lay(q, deep(q) * root + 0.0006).clone()], ds = 0.011, d = V(0, 0, 0), l = V(0, 0, 0);
    let went = 0, free = 0, head = 0;
    for (; went < most && q.y > end; went += ds) {
      const n = l.copy(q).sub(mid).normalize(), behind = ease(from, to, n.z), past = max(ease(0.03, 0.07, abs(q.x - mid.x)), behind), was = q.x;
      free = max(free, ease(-0.05, -0.42, n.y) * past);
      if (free < 1) {
        // over the brow to the side first, and only past the corner of the eye down
        d.set(side * (mix(1, 0.1, past) + spread * behind * max(0, 1 - n.x * side * 1.5)) + n.x * 0.5 * behind, mix(-0.32, -1.05, past), -back * (1 - behind) * mix(0.5, 1, past));
        const o = out(q); d.addScaledVector(o, -d.dot(o)).normalize().lerp(l.set(0, -1, 0), free); head = went;
      } else d.set(0, -1, 0);
      sway?.(d, went, free, q); q.addScaledVector(d.normalize(), ds);
      if (free < 1) {
        const deeper = deep(q), ear = ears ? 0.012 * Math.exp(-(((q.y - E.y) / 0.034) ** 2) - ((q.z - fit.z - E.z) / 0.026) ** 2) : 0;
        lay(l.copy(q), deeper * min(1, root + went / 0.03) + layer * min(1, (went + 0.004) / 0.02) + ear + rise * sin(PI * min(1, went / 0.07)));
        if (free > 0) { l.lerp(q, free); if (abs(l.x) < abs(was)) l.x = mix(l.x, was, 0.85); }
        q.copy(l);
      }
      if (keep?.(q, free) === false) break;
      path.push(q.clone());
    }
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < path.length - 1; i++) path[i].multiplyScalar(2).add(path[i - 1]).add(path[i + 1]).multiplyScalar(0.25);
    return { path, hold: min(0.6, max(0.12, head / went - 0.06)) };
  };
  /* the dark of it, close on his head, so that no skin shows between the locks */
  const shell = (mat, nu = 64, nv = 8) => {
    const W = nu + 1, { pos, nor, uv } = kept("growth", () => {
      // more of its columns where the edge is steep, and as many on the one side as on the other
      const far = [0], at = [], P = [], Q = [], T = []; for (let d = 1; d <= 180; d++) far.push(far[d - 1] + 1 + min(4, abs(L(d) - L(d - 1)) * 0.45));
      for (let i = 0, d = 1; i <= nu / 2; i++) { const to = (far[180] * i) / (nu / 2); while (d < 180 && far[d] < to) d++; at.push(d - 1 + (to - far[d - 1]) / (far[d] - far[d - 1])); }
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const k = i - nu / 2, th = (k < 0 ? -1 : 1) * at[abs(k)], v = j < 2 ? j * 0.012 : 0.012 + 0.988 * Math.pow((j - 1) / (nv - 1), 1.35), e = mix(up(th, edge(th)), PI / 2 - 0.02, v), p = over(th, e, 0);
        Q.push(...out(p).toArray()); T.push(th / 360 + 0.5, e / PI + 0.5); P.push(...lay(p, j ? max(0.0011, deep(p) * 0.85) : -0.0015).toArray());
      }
      return { pos: new Float32Array(P), nor: new Float32Array(Q), uv: new Float32Array(T) };
    }), g = new THREE.BufferGeometry(), idx = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + W; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    for (let i = 1; i < nu - 1; i++) idx.push(nv * W, nv * W + i, nv * W + i + 1);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat);
    Object.assign(m.userData, { light: true, grown: true });
    return m;
  };
  return { on, over, up, edge, inside, deep, lay, out, comb, drawn, fall, shell, turn, mid };
}
