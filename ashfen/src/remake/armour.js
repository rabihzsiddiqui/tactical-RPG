/* the metal and trim the free outfits do not have. The base figures are
   plain rangers; what makes them read as gothic is bolted on here.

   Everything is modelled in the figure's own space in its bind pose (arms
   straight out, feet at 0, crown near 1.8, facing +z) and then handed to a
   bone, so a pauldron can be placed by looking at a T-pose. */

import * as THREE from "three";
import { kept } from "./tape.js";

/* a plate beaten to fit. Rays are cast at the body from outside, toward an
   upright axis through the torso or a thigh, and where they land is
   smoothed until the buckles and creases under the plate are gone. Gives
   back f(u, v) for sheet(): u runs round the body, v from the top edge to
   the bottom one.

   The packed files store positions as small integers and undo that inside
   the bones' bind matrices, so the raw numbers mean nothing here. The
   points are read through the skin, in the bind pose. */
export function moulded(src, { x = 0, z = 0, from, to, top, bottom, lift, reach = 0.26, nu = 22, nv = 14, smooth = 5 }) {
  const w = nu + 1, yAt = (u, v) => top(u) + (bottom(u) - top(u)) * v;
  const r = kept(`moulded ${nu} ${nv}`, () => {
  src.updateMatrixWorld(true);
  const n = src.geometry.attributes.position.count, I = src.geometry.index, pts = [];
  for (let i = 0; i < n; i++) pts.push(src.getVertexPosition(i, new THREE.Vector3()));
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  // only the triangles near enough to be hit, or a boot takes a second to read
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= nu; i++) { lo = Math.min(lo, bottom(i / nu), top(i / nu)); hi = Math.max(hi, bottom(i / nu), top(i / nu)); }
  const near = [], out = pts.map((p) => Math.hypot(p.x - x, p.z - z) > reach + 0.05);
  for (let k = 0; k < I.count; k += 3) {
    const ia = I.getX(k), ib = I.getX(k + 1), ic = I.getX(k + 2), a = pts[ia], b = pts[ib], c = pts[ic];
    const foot = Math.min(a.y, b.y, c.y), head = Math.max(a.y, b.y, c.y);
    if (head < lo || foot > hi || (out[ia] && out[ib] && out[ic])) continue;
    near.push({ a, b, c, foot, head });
  }
  let r = new Float64Array(w * (nv + 1));
  const side = (p, s, c) => (p.x - x) * c - (p.z - z) * s;      // which side of the ray a point is on, seen from above, and how far
  for (let i = 0; i <= nu; i++) {
    // of those, the ones this column of rays can meet at all
    const th = from + (to - from) * (i / nu), s = Math.sin(th), c = Math.cos(th), few = near.filter((t) => {
      const a = side(t.a, s, c), b = side(t.b, s, c), d = side(t.c, s, c);
      return Math.min(a, b, d) < 1e-6 && Math.max(a, b, d) > -1e-6;
    });
    for (let j = 0; j <= nv; j++) {
      const y = yAt(i / nu, j / nv);
      ray.direction.set(-s, 0, -c);
      ray.origin.set(x, y, z).addScaledVector(ray.direction, -0.6);
      let best = 0;
      for (const t of few) {
        if (t.head < y || t.foot > y || !ray.intersectTriangle(t.a, t.b, t.c, false, hit)) continue;
        // near side only, and within reach, or a ray for one thigh finds the other
        const R = s * (hit.x - x) + c * (hit.z - z);
        if (R > best && R < reach) best = R;
      }
      r[j * w + i] = best;
    }
  }
  for (let pass = 0; pass < smooth; pass++) {
    const q = r.slice();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      let sum = 0, m = 0;
      for (const [di, dj, k] of [[0, 0, 2], [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]]) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a > nu || b > nv || !r[b * w + a]) continue;
        sum += r[b * w + a] * k; m += k;
      }
      if (m) q[j * w + i] = pass ? sum / m : Math.max(r[j * w + i], sum / m);
    }
    r = q;
  }
  return r;
  });
  const at = (u, v) => {
    const a = Math.min(nu - 1e-6, u * nu), b = Math.min(nv - 1e-6, v * nv), i = Math.floor(a), j = Math.floor(b), s = a - i, t = b - j;
    return (r[j * w + i] * (1 - s) + r[j * w + i + 1] * s) * (1 - t) + (r[(j + 1) * w + i] * (1 - s) + r[(j + 1) * w + i + 1] * s) * t;
  };
  return (u, v) => {
    const th = from + (to - from) * u, R = at(u, v) + lift(u, v);
    return new THREE.Vector3(x + Math.sin(th) * R, yAt(u, v), z + Math.cos(th) * R);
  };
}

/* a moulded plate and the rolled gilt edge round it. edge: "all", "foot"
   for the lower edge alone, or "none" */
export function plate(f, { mat, trim, nu = 34, nv = 20, thick = 0.007, bead = 0.0048, edge = "all" }) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(sheet((u, v) => f(u, 1 - v), nu, nv, thick), mat));
  if (edge === "none") return g;
  const pts = [], N = 22;
  if (edge === "foot") {
    for (let i = 0; i <= N; i++) pts.push(f(i / N, 1));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 40, bead, 5), trim));
    return g;
  }
  for (let i = 0; i < N; i++) pts.push(f(i / N, 0));
  for (let i = 0; i < N; i++) pts.push(f(1, i / N));
  for (let i = 0; i < N; i++) pts.push(f(1 - i / N, 1));
  for (let i = 0; i < N; i++) pts.push(f(0, 1 - i / N));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, "centripetal"), 110, bead, 5, true), trim));
  return g;
}

/* a surface from a grid function f(u, v) -> Vector3, given thickness by
   repeating it slightly smaller underneath */
export function sheet(f, nu, nv, thick = 0.006) {
  const { pos, uv, nor, idx } = kept(`sheet ${nu} ${nv}`, () => hammer(f, nu, nv, thick)), g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return g.setIndex(new THREE.BufferAttribute(idx, 1));
}
function hammer(f, nu, nv, thick) {
  const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [], e = 1e-3;
  const at = (u, v) => f(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)));
  for (const side of [0, 1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = at(u, v);
    if (side) {
      const n = at(u + e, v).sub(at(u - e, v)).cross(at(u, v + e).sub(at(u, v - e))).normalize();
      p.addScaledVector(n, -thick);
    }
    pos.push(p.x, p.y, p.z);
    uv.push(u, v);
  }
  const w = nu + 1, S = w * (nv + 1);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * w + i;
    idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w, S + a, S + a + w, S + a + 1, S + a + 1, S + a + w, S + a + w + 1);
  }
  const rim = (a, b) => idx.push(a, S + a, b, b, S + a, S + b);
  for (let i = 0; i < nu; i++) { rim(i + 1, i); rim(nv * w + i, nv * w + i + 1); }
  for (let j = 0; j < nv; j++) { rim(j * w, (j + 1) * w); rim((j + 1) * w + nu, j * w + nu); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { pos: g.attributes.position.array, uv: new Float32Array(uv), nor: g.attributes.normal.array, idx: g.index.array };
}

/* keeps only the part of a mesh where keep(point) holds, in the bind pose */
export function cut(m, keep) {
  const g = m.geometry.clone(), v = new THREE.Vector3(), kept = [], I = g.index;
  for (let i = 0; i < g.attributes.position.count; i++) kept.push(keep(m.getVertexPosition(i, v)));
  const idx = [];
  for (let k = 0; k < I.count; k += 3) { const t = [I.getX(k), I.getX(k + 1), I.getX(k + 2)]; if (t.some((i) => kept[i])) idx.push(...t); }
  g.setIndex(idx);
  m.geometry = g;
}

/* how far out a collar of height h stands, and how high, at th round from the
   front and v of the way up it. Hair that hangs over it needs to know too */
export const flare = (th, v, h) => { const back = Math.pow(0.5 - 0.5 * Math.cos(th), 1.4); return [0.079 + v * (0.035 + back * 0.05), v * h * (0.55 + back * 0.55)]; };

/* the standing collar, open at the throat and flared behind the head */
export function collar({ mat, trim, h = 0.15, open = 0.95 }) {
  const f = (u, v) => {
    const th = open + u * (Math.PI * 2 - open * 2);
    const [r, y] = flare(th, v, h);
    return new THREE.Vector3(Math.sin(th) * r * 1.08, y, Math.cos(th) * r - 0.018);
  };
  const g = new THREE.Group();
  g.add(new THREE.Mesh(sheet(f, 28, 5, 0.006), mat));
  const pts = [];
  for (let j = 0; j <= 6; j++) pts.push(f(0, j / 6));
  for (let i = 1; i <= 30; i++) pts.push(f(i / 30, 1));
  for (let j = 5; j >= 0; j--) pts.push(f(1, j / 6));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.0034, 5), trim));
  return g;
}

/* a tapering tube along a list of points, for horns and thorns */
export function horn(points, r0, r1 = 0.001, seg = 30, ring = 0) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(curve, seg, 1, 9);
  const P = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const t = i / seg, r = r0 + (r1 - r0) * Math.pow(t, 0.8) + (ring ? Math.max(0, Math.sin(t * ring)) * 0.004 * (1 - t) : 0);
    for (let k = 0; k <= 9; k++) {
      const j = i * 10 + k;
      v.fromBufferAttribute(P, j).sub(c).multiplyScalar(r).add(c);
      P.setXYZ(j, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

/* Kaelen's Shamshir. Grip at the origin, blade along +y, edge toward +z.
   The blade is a lens in section and curves back away from its edge. */
export function shamshir({ steel, trim, grip }) {
  const g = new THREE.Group(), blade = new THREE.Group();
  blade.name = "blade";
  g.add(blade);
  const LEN = 0.92, BEND = 0.17;
  const f = (side) => (u, v) => {
    const y = 0.075 + v * LEN, z = -BEND * Math.pow(v, 1.9);
    const w = 0.026 * (1 - 0.18 * v) * Math.sqrt(Math.max(0, 1 - Math.pow(v, 9))) * (1 + 0.25 * Math.sin(Math.max(0, v - 0.6) * 5.2));
    return new THREE.Vector3(side * 0.0048 * (1 - Math.pow(Math.abs(u * 2 - 1), 1.6)) * (1 - v * 0.6), y, z + (u - 0.45) * 2 * w);
  };
  for (const s of [1, -1]) {
    const face = sheet(s > 0 ? f(s) : (u, v) => f(s)(1 - u, v), 6, 40, 0.0002);
    blade.add(new THREE.Mesh(face, steel));
  }
  const tube = (pts, r, m, seg = 24) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 8), m); g.add(t); return t; };
  tube([[0, -0.085, 0.004], [0, -0.03, 0], [0, 0.03, 0], [0, 0.075, -0.002]], 0.0135, grip);
  // the grip is wrapped both ways, which leaves it covered in diamonds
  for (const d of [1, -1]) tube(Array.from({ length: 41 }, (_, i) => { const t = i / 40, a = d * t * Math.PI * 9; return [Math.cos(a) * 0.0142, -0.082 + t * 0.142, Math.sin(a) * 0.0142 + 0.003 * (1 - t)]; }), 0.0014, trim, 120);
  // the guard: two scrolls, the front one sweeping down over the knuckles
  tube([[0, 0.075, 0], [0, 0.083, 0.05], [0, 0.07, 0.085], [0, 0.03, 0.09], [0, -0.03, 0.075], [0, -0.075, 0.045], [0, -0.092, 0.012]], 0.0052, trim, 40);
  tube([[0, 0.075, 0], [0, 0.085, -0.045], [0, 0.105, -0.075], [0, 0.125, -0.062], [0, 0.118, -0.045]], 0.0056, trim, 30);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.021, 14, 10), trim);
  boss.position.y = 0.077; boss.scale.set(0.8, 0.8, 1.15); g.add(boss);
  // the pommel: a closed bud
  const pommel = new THREE.Mesh(new THREE.LatheGeometry([[0.001, -0.05], [0.007, -0.04], [0.019, -0.018], [0.021, -0.004], [0.013, 0.008], [0.017, 0.014], [0.012, 0.02]].map(([a, b]) => new THREE.Vector2(a, b)), 14), trim);
  pommel.position.set(0, -0.092, 0.006); g.add(pommel);
  return g;
}

/* Garrick's axe: a long haft, two crescent bits of different size and a
   spike. Same axes as the sword: grip at the origin, head along +y. */
export function greatAxe({ steel, trim, haft, gildMat }) {
  const g = new THREE.Group(), whole = new THREE.Group();
  g.name = "blade";   // the haft is round, so the whole axe turns in the hand; see whet() in fighter.js
  whole.add(g);
  const bit = (s, scale) => {
    const shape = new THREE.Shape();
    const S = (x, y) => [x * scale, y * scale];
    shape.moveTo(...S(0.018, 0.045));
    shape.bezierCurveTo(...S(0.08, 0.05), ...S(0.12, 0.1), ...S(0.155, 0.215));
    shape.bezierCurveTo(...S(0.225, 0.1), ...S(0.235, -0.09), ...S(0.17, -0.235));
    shape.bezierCurveTo(...S(0.155, -0.1), ...S(0.09, -0.055), ...S(0.018, -0.045));
    const e = new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.013, bevelSize: 0.017, bevelSegments: 2, curveSegments: 18 });
    e.translate(0, 0, -0.003);
    const P = e.attributes.position, U = e.attributes.uv;
    for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / (0.26 * scale), P.getY(i) / (0.48 * scale) + 0.5);
    const m = new THREE.Mesh(e, scale > 0.9 ? gildMat : steel);
    if (s < 0) m.rotation.y = Math.PI;
    m.rotation.y += Math.PI / 2;
    m.position.y = 0.72;
    return m;
  };
  g.add(bit(1, 1.12), bit(-1, 0.72));
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0175, 1.36, 10), haft);
  h.position.y = 0.16; g.add(h);
  for (const y of [-0.5, -0.3, 0.3, 0.52, 0.64, 0.8]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.0175, 0.0055, 7, 16), trim); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); }
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.021, 0.2, 6), steel);
  spike.position.y = 0.94; g.add(spike);
  const butt = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.1, 6), trim);
  butt.position.y = -0.57; butt.rotation.x = Math.PI; g.add(butt);
  return whole;
}
