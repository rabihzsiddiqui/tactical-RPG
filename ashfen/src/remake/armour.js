/* the metal and trim the free outfits do not have. The base figures are
   plain rangers; what makes them read as gothic is bolted on here.

   Everything is modelled in the figure's own space in its bind pose (arms
   straight out, feet at 0, crown near 1.8, facing +z) and then handed to a
   bone, so a pauldron can be placed by looking at a T-pose. */

import * as THREE from "three";
import { seeded } from "./ornament.js";

/* a plate beaten to fit. Rays are cast at the body from outside, toward an
   upright axis through the torso or a thigh, and where they land is
   smoothed until the buckles and creases under the plate are gone. Gives
   back f(u, v) for sheet(): u runs round the body, v from the top edge to
   the bottom one.

   The packed files store positions as small integers and undo that inside
   the bones' bind matrices, so the raw numbers mean nothing here. The
   points are read through the skin, in the bind pose. */
export function moulded(src, { x = 0, z = 0, from, to, top, bottom, lift, reach = 0.26, nu = 22, nv = 14, smooth = 5 }) {
  src.updateMatrixWorld(true);
  const n = src.geometry.attributes.position.count, I = src.geometry.index, pts = [];
  for (let i = 0; i < n; i++) pts.push(src.getVertexPosition(i, new THREE.Vector3()));
  const ray = new THREE.Ray(), hit = new THREE.Vector3(), w = nu + 1;
  // only the triangles near enough to be hit, or a boot takes a second to read
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= nu; i++) { lo = Math.min(lo, bottom(i / nu), top(i / nu)); hi = Math.max(hi, bottom(i / nu), top(i / nu)); }
  const near = [];
  for (let k = 0; k < I.count; k += 3) {
    const t = [pts[I.getX(k)], pts[I.getX(k + 1)], pts[I.getX(k + 2)]];
    if (t.every((p) => p.y < lo) || t.every((p) => p.y > hi) || t.every((p) => Math.hypot(p.x - x, p.z - z) > reach + 0.05)) continue;
    near.push(t);
  }
  let r = new Float64Array(w * (nv + 1));
  const yAt = (u, v) => top(u) + (bottom(u) - top(u)) * v;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const th = from + (to - from) * (i / nu), y = yAt(i / nu, j / nv);
    ray.direction.set(-Math.sin(th), 0, -Math.cos(th));
    ray.origin.set(x, y, z).addScaledVector(ray.direction, -0.6);
    let best = 0;
    for (const [a, b, c] of near) {
      if ((a.y < y && b.y < y && c.y < y) || (a.y > y && b.y > y && c.y > y)) continue;
      if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
      // near side only, and within reach, or a ray for one thigh finds the other
      const R = Math.sin(th) * (hit.x - x) + Math.cos(th) * (hit.z - z);
      if (R > best && R < reach) best = R;
    }
    r[j * w + i] = best;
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

/* breast and back, and a cuisse for each thigh. bulk pushes everything
   further off the body. */
export function harness(body, legs, { mat, trim, bulk = 1 }) {
  const c = (u) => Math.abs(u * 2 - 1);                    // 0 at the middle of the plate, 1 at its sides
  const chest = plate(moulded(body, {
    from: -1.32, to: 1.32, z: -0.01,
    top: (u) => 1.448 + 0.022 * Math.pow(c(u), 0.8) - 0.15 * Math.pow(Math.max(0, c(u) - 0.5) / 0.5, 1.5),
    bottom: (u) => 1.105 + 0.055 * Math.pow(c(u), 0.9),
    lift: (u, v) => bulk * (0.014 + 0.024 * Math.exp(-Math.pow(c(u) / 0.16, 2)) * Math.sin(Math.min(1, v * 1.1 + 0.12) * Math.PI) + 0.008 * Math.sin(v * Math.PI)),
  }), { mat, trim });
  const back = plate(moulded(body, {
    from: Math.PI - 1.25, to: Math.PI + 1.25, z: -0.01,
    top: (u) => 1.43 - 0.1 * Math.pow(Math.max(0, c(u) - 0.5) / 0.5, 1.6), bottom: (u) => 1.15 + 0.03 * c(u),
    lift: () => 0.007,   // close to the body whatever the bulk, or its edge cuts through the cape
  }), { mat, trim });
  const thigh = (s) => plate(moulded(legs, {
    x: s * 0.1, z: -0.005, from: s > 0 ? -0.95 : -1.45, to: s > 0 ? 1.45 : 0.95,
    top: (u) => 0.845 + 0.03 * Math.sin((s > 0 ? u : 1 - u) * 2.4), bottom: (u) => 0.585 + 0.045 * c(u),
    lift: (u) => bulk * (0.014 + 0.013 * Math.exp(-Math.pow(c(u) / 0.2, 2))), nu: 16, nv: 10, reach: 0.125,
  }), { mat, trim, nu: 20, nv: 12, bead: 0.004 });
  return { chest, back, thighL: thigh(1), thighR: thigh(-1) };
}

/* a surface from a grid function f(u, v) -> Vector3, given thickness by
   repeating it slightly smaller underneath */
export function sheet(f, nu, nv, thick = 0.006) {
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
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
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

/* a shoulder: overlapping lames, each a slice of a flattened dome that
   sweeps up to a point at its outer edge. s is +1 for the left arm. */
export function pauldron(s, { mat, trim, lames = 3, size = 1, flare = 0.05, spikes = 0 }) {
  const g = new THREE.Group();
  for (let k = 0; k < lames; k++) {
    const R = (0.118 - k * 0.012) * size, out = 0.012 + k * 0.047 * size;
    const f = (u, v) => {
      const th = (u - 0.5) * Math.PI * 1.16;               // front to back over the shoulder
      const round = Math.pow(Math.max(0, Math.cos(th * 0.8)), 0.55);
      const ph = 0.12 + v * (k ? 0.62 : 0.95) * (0.3 + 0.7 * round); // from the neck side out and down, less far at the ends
      const peak = Math.pow(Math.max(0, Math.cos(th)), 3) * v * v;
      const r = R * (1 + 0.1 * v);
      return new THREE.Vector3(
        s * (out + Math.sin(ph) * r * 1.02 + peak * flare * size * (k ? 0.4 : 1)),
        Math.cos(th) * Math.cos(ph * 0.72) * r * 1.02 + peak * flare * size * (k ? 0.1 : 0.9) - k * 0.026 * size,
        Math.sin(th) * r * (1.02 - 0.12 * v),
      );
    };
    const geo = sheet(s > 0 ? (u, v) => f(1 - u, v) : f, 18, 8, 0.008 * size);
    g.add(new THREE.Mesh(geo, mat));
    // the rolled gilt edge
    const pts = [];
    for (let i = 0; i <= 24; i++) pts.push(f(i / 24, 1));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0052 * size, 6), trim));
  }
  for (let i = 0; i < spikes; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.016 * size, (0.11 - i * 0.02) * size, 7), trim);
    c.position.set(s * (0.05 + i * 0.045) * size, (0.128 - i * 0.02) * size, 0);
    c.rotation.z = -s * (0.25 + i * 0.35);
    g.add(c);
  }
  return g;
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

/* Garrick's helm: a closed bascinet with a keeled face, a slit with
   something burning behind it, a gilt brow and a pair of swept horns.
   Built round the origin at the base of the skull. */
export function warHelm({ mat, trim, bone, glow }) {
  const g = new THREE.Group();
  const f = (u, v) => {
    const th = (u - 0.5) * Math.PI * 2, y = 0.255 * v - 0.055;
    const t = (y + 0.055) / 0.255;
    const dome = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.45) / 0.55), 2.3)));
    const keel = Math.pow(Math.max(0, Math.cos(th)), 6) * (0.034 * Math.sin(Math.min(1, t * 1.25) * Math.PI) + 0.006);
    const r = 0.104 * dome * (0.93 + 0.07 * Math.sin(t * 3));
    return new THREE.Vector3(Math.sin(th) * r * 0.9, y, Math.cos(th) * r * 1.1 + keel * dome + 0.012);
  };
  g.add(new THREE.Mesh(sheet(f, 40, 22, 0.004), mat));
  const line = (pts, r, m) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, r, 6), m));
  const on = (th, v, out = 0) => { const p = f(th / (Math.PI * 2) + 0.5, v); const o = p.clone().setY(0).normalize(); return p.addScaledVector(o, out); };
  // the eye slits, angled down to the nose, each dark with a coal in it that only burns when he is roused
  const dark = new THREE.MeshBasicMaterial({ color: 0x020102 });
  for (const s of [1, -1]) {
    const lid = [], coal = [];
    for (let i = 0; i <= 8; i++) { const th = s * (0.09 + i * 0.085), v = 0.535 + i * 0.0075; lid.push(on(th, v, 0.0015)); if (i > 1 && i < 7) coal.push(on(th, v, 0.0095)); }
    line(lid, 0.0088, dark);
    line(coal, 0.0042, glow);
    const brow = [];
    for (let i = 0; i <= 10; i++) brow.push(on(s * (0.02 + i * 0.12), 0.60 + i * 0.012 + (i === 0 ? -0.05 : 0), 0.004));
    line(brow, 0.0062, trim);
    // breaths, in the lower face
    for (let k = 0; k < 4; k++) line([on(s * (0.22 + k * 0.1), 0.16 + k * 0.012, 0.002), on(s * (0.2 + k * 0.1), 0.34, 0.002)], 0.0032, dark);
    g.add(new THREE.Mesh(horn([
      new THREE.Vector3(s * 0.075, 0.115, 0.03), new THREE.Vector3(s * 0.15, 0.135, 0.02), new THREE.Vector3(s * 0.222, 0.2, -0.01),
      new THREE.Vector3(s * 0.225, 0.31, -0.025), new THREE.Vector3(s * 0.165, 0.42, 0.005),
    ], 0.031, 0.002, 34, 60), bone));
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.007, 7, 18), trim);
    cuff.position.set(s * 0.1, 0.121, 0.028);
    cuff.rotation.y = Math.PI / 2;
    g.add(cuff);
  }
  const ridge = [];
  for (let i = 0; i <= 14; i++) ridge.push(on(0, i / 14 * 0.985, 0.002));
  for (let i = 13; i >= 6; i--) ridge.push(on(Math.PI, i / 14 * 0.985, 0.002));
  line(ridge, 0.005, trim);
  const hem = [];
  for (let i = 0; i <= 24; i++) hem.push(on((i / 24 - 0.5) * Math.PI * 2, 0.01, 0.002));
  line(hem, 0.006, trim);
  return g;
}

/* a mantle of fur: tapered tufts laid in rows round the shoulders, darker
   underneath. Merged into one geometry; it moves with the chest. */
export function fur({ rows = 5, n = 46, r0 = 0.1, r1 = 0.235, y = 1.5, drop = 0.13, len = 0.11, seed = 4 }) {
  const rnd = seeded(seed), pos = [], nor = [], uv = [], idx = [];
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), dir = new THREE.Vector3(), v = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const t = r / (rows - 1), th = ((i + (r % 2) / 2 + rnd() * 0.6) / n) * Math.PI * 2;
    const rad = r0 + (r1 - r0) * t, sx = Math.sin(th), cz = Math.cos(th);
    const px = sx * rad * 1.12, pz = cz * rad * 0.72 - 0.02, py = y - drop * t * t - Math.abs(sx) * 0.012;
    dir.set(sx * 0.9, -0.55 - t * 0.75 + rnd() * 0.3, cz * 0.8).normalize();
    q.setFromUnitVectors(up, dir);
    const L = len * (0.7 + rnd() * 0.7), w = 0.017 + rnd() * 0.012, b = pos.length / 3;
    for (let k = 0; k < 5; k++) { const an = (k / 5) * Math.PI * 2; v.set(Math.cos(an) * w, 0, Math.sin(an) * w).applyQuaternion(q); nn.copy(v).normalize(); pos.push(px + v.x, py + v.y, pz + v.z); nor.push(nn.x, nn.y, nn.z); uv.push(k / 5, 0); }
    v.copy(dir).multiplyScalar(L).add(nn.set((rnd() - 0.5) * 0.03, -0.012, (rnd() - 0.5) * 0.03));
    pos.push(px + v.x, py + v.y, pz + v.z); nor.push(sx, 0.3, cz); uv.push(0.5, 1);
    for (let k = 0; k < 5; k++) idx.push(b + k, b + ((k + 1) % 5), b + 5);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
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
