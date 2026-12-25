/* short, unruly hair, built lock by lock. The free models only have hair
   that is long and combed, or nearly none.

   Every lock starts on the scalp and is walked outward a step at a time,
   combed away from the crown, held off the skull and off the face, and
   pulled down once it is past the ears. Each is a flat blade that swells
   and then runs out to a point, the shape a brush makes. */

import * as THREE from "three";
import { seeded } from "./ornament.js";

const SKULL = { c: new THREE.Vector3(0, 1.721, -0.015), r: new THREE.Vector3(0.081, 0.084, 0.101) };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* how far p is out from the skull's middle, 1 being on its surface */
const depth = (p, fat) => p.clone().sub(SKULL.c).divide(SKULL.r.clone().addScalar(fat)).length();
/* 0 to 1 as v goes from one value to the other, evenly or with soft ends */
const step01 = (from, to, v) => Math.min(1, Math.max(0, (v - from) / (to - from)));
const eased = (from, to, v) => THREE.MathUtils.smoothstep(step01(from, to, v), 0, 1);
const outward = (p) => p.clone().sub(SKULL.c).divide(SKULL.r).divide(SKULL.r).normalize();
const onSkull = (az, el, fat) => V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiply(SKULL.r.clone().addScalar(fat)).add(SKULL.c);

export function tousled({ mat, seed = 7, floor = 1.535 }) {
  const rnd = seeded(seed), pos = [], uv = [], idx = [], N = 14, W = 4;
  const crown = onSkull(2.6, 1.25, 0);

  /* one lock along a path: a blade that swells and runs out to a point */
  const blade = (path, wide, twist, tint) => {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const t = i / N, along = path[Math.min(N, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize(), up = outward(path[i]);
      const n = up.addScaledVector(along, -up.dot(along)).normalize().applyAxisAngle(along, twist * t);
      const across = along.clone().cross(n), w = wide * Math.pow(Math.sin(Math.PI * Math.min(1, 0.24 + 0.76 * Math.pow(t, 0.9))), 0.8);
      for (let k = 0; k <= W; k++) {
        const s = (k / W) * 2 - 1, p = path[i].clone().addScaledVector(across, s * w).addScaledVector(n, (1 - s * s) * w * 0.32);
        pos.push(p.x, p.y, p.z); uv.push(k / W * 0.35 + tint, t);
      }
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < W; k++) {
      const a = base + i * (W + 1) + k;
      idx.push(a, a + 1, a + W + 1, a + 1, a + W + 2, a + W + 1);
    }
  };

  const lock = ({ az, el, fat, len, wide, kick, sweep = 0, front = 0.004, side = 0.074, fall = 1.5, wind = 0, comb = null, rise = 0 }) => {
    const path = [onSkull(az, el, fat)], step = len / N;
    const heading = comb ? comb.clone() : path[0].clone().sub(crown).normalize();
    heading.x += sweep;
    for (let i = 0; i < N; i++) {
      const p = path[i], n = outward(p), t = i / N;
      // along the skull at first, then more and more down, or away on the wind
      const d = heading.clone().addScaledVector(n, -heading.dot(n)).normalize();
      d.y -= (0.23 + t) * fall;
      d.z -= (0.25 + t) * wind;
      d.addScaledVector(n, 0.1 + kick * Math.pow(t, 3));
      d.y += rise * Math.max(0, 1 - 4 * t);
      d.x *= 1 - 0.5 * wind * t;
      const q = p.clone().addScaledVector(d.normalize(), step);
      const k = depth(q, fat);
      if (k < 1) q.sub(SKULL.c).divideScalar(k).add(SKULL.c);
      // the face stays clear, from the front and from the side: hair that
      // comes down over the brow is drawn out to the temple and back to the ear
      // (and lower down there, so it covers the top of the ear and no more)
      const s = Math.sign(q.x || az || 1), turn = front < 0 ? 1.772 - 0.008 * step01(0.07, 0.02, q.z) : 1.77, low = step01(turn, turn - 0.05, q.y);
      const ear = THREE.MathUtils.lerp(0.1, front, low), temple = side + fat;
      if (low > 0 && q.z > ear) {
        q.z += (ear - q.z) * 0.6 * low;
        if (Math.abs(q.x) < temple) q.x += (s * temple - q.x) * 0.7 * low;
      }
      if (q.y < floor) q.y = floor + (q.y - floor) * 0.3;
      path.push(q);
    }
    // iron out the corners where it was pushed off the face
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < N; i++) path[i].multiplyScalar(2).add(path[i - 1]).add(path[i + 1]).multiplyScalar(0.25);
    blade(path, wide, (rnd() - 0.5) * 0.7, az);
  };

  // the cap underneath, so no scalp shows between locks
  const cap = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const C = cap.attributes.position;
  for (let i = 0; i < C.count; i++) {
    const p = V(C.getX(i), C.getY(i), C.getZ(i));
    // the hairline: high over the brow, with a peak in the middle, level along the top of the ear, and down to the nape behind
    const line = 0.58 - 0.66 * eased(0.74, 0.2, p.z) - 0.67 * eased(-0.16, -0.42, p.z) - (p.z > 0 ? 0.05 * Math.exp(-Math.pow(p.x / 0.2, 2)) : 0);
    if (p.y < line) { p.y = line; const f = Math.sqrt(Math.max(0, 1 - line * line)) / Math.max(1e-3, Math.hypot(p.x, p.z)); p.x *= f; p.z *= f; }
    p.multiply(SKULL.r.clone().addScalar(0.011)).add(SKULL.c);
    C.setXYZ(i, p.x, p.y, p.z);
  }
  cap.computeVertexNormals();

  const spread = (i, n) => ((i + rnd() * 0.8) / n) * Math.PI * 2 - Math.PI;
  // long ones underneath, round the sides and back
  for (let i = 0; i < 26; i++) { const az = 1.05 + ((i + rnd()) / 26) * (Math.PI * 2 - 2.1); lock({ az, el: 0.1 + rnd() * 0.35, fat: 0.009, len: 0.18 + rnd() * 0.05, wide: 0.02 + rnd() * 0.008, kick: 0.4 + rnd() * 0.8, front: -0.072, wind: Math.cos(az) < -0.6 ? 0.1 : 0.5 }); }
  // the middle layer, lifting off them
  for (let i = 0; i < 34; i++) { const az = spread(i, 34); if (Math.abs(az) < 0.5) continue; lock({ az, el: 0.5 + rnd() * 0.45, fat: 0.022, len: 0.19 + rnd() * 0.09, wide: 0.016 + rnd() * 0.009, kick: 0.25 + rnd() * 0.55, sweep: (rnd() - 0.5) * 0.5, front: -0.066, fall: 1.05 + rnd() * 0.4, wind: 0.75 }); }
  // the top, combed to either side of a parting that runs from the brow back to the crown
  // (every fourth one a thin strand that stands up off the rest)
  for (const s of [1, -1]) for (let i = 0; i < 22; i++) {
    const t = i / 21, up = 0.8 + t * 1.3, back = up > Math.PI / 2, thin = i % 4 === 2;
    lock({
      az: s * (back ? Math.PI - 0.1 : 0.1), el: back ? Math.PI - up : up, fat: 0.022 + rnd() * 0.012, len: 0.21 + rnd() * 0.09, wide: thin ? 0.0028 : 0.013 + rnd() * 0.008,
      kick: 0.1 + rnd() * 0.6, rise: (thin ? 0.6 : 0.2) + rnd() * 0.6, comb: V(s, 0, 0.1 - 0.7 * t + (rnd() - 0.5) * 0.6), front: -0.06, fall: 1.0 + rnd() * 0.4, wind: 0.5 + rnd() * 0.5,
    });
  }
  // the parting: locks that rise off the brow, turn over and frame the face
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) lock({ az: s * (0.1 + i * 0.13), el: 1.02 - i * 0.05 + rnd() * 0.08, fat: 0.027 - i * 0.002, len: 0.19 + rnd() * 0.05, wide: 0.011 + rnd() * 0.005, kick: 0.5 + rnd() * 0.7, sweep: s * (1.5 + rnd() * 0.5), front: (i < 2 ? 0.008 : -0.064) + rnd() * 0.014, side: 0.056 + i * 0.004, fall: i < 3 ? 1.3 : 0.8, wind: 0.15 * i });
  // flyaways, thin and long, out on the wind behind him
  for (let i = 0; i < 24; i++) { const az = 1.2 + rnd() * 3.9; lock({ az, el: 0.15 + rnd() * 0.6, fat: 0.03, len: 0.22 + rnd() * 0.08, wide: 0.004 + rnd() * 0.004, kick: 0.4 + rnd() * 0.7, sweep: (rnd() - 0.5) * 0.8, front: -0.05, fall: 0.9 + rnd() * 0.5, wind: 0.8 }); }
  // the nape, hanging straight down inside the collar
  for (let i = 0; i < 22; i++) { const az = Math.PI + (((i + rnd()) / 22) * 2 - 1) * 1.25; lock({ az, el: -0.1 + rnd() * 0.45, fat: 0.007 + rnd() * 0.012, len: 0.17 + rnd() * 0.05, wide: 0.014 + rnd() * 0.007, kick: 0.1 + rnd() * 0.25, fall: 3, wind: 0.05 }); }
  // everything above is drawn back behind the ears. Only one thin strand hangs in front of each
  for (const s of [1, -1]) {
    const y = 1.78, z = 0.026, c = new THREE.CatmullRomCurve3([V(s * 0.073, y, z + 0.004), V(s * 0.0835, y - 0.045, z), V(s * 0.0835, y - 0.09, z - 0.008), V(s * 0.0745, y - 0.135, z - 0.004)]);
    blade(c.getPoints(N), 0.0052, 0, s);
  }
  // thin strands that have come loose and hang down across the brow
  for (const [x0, y0, x1, y1, x2, y2, w] of [
    [-0.022, 1.79, -0.05, 1.762, -0.079, 1.68, 0.0032], [-0.014, 1.791, -0.036, 1.766, -0.05, 1.722, 0.0021],
    [0.024, 1.789, 0.053, 1.76, 0.08, 1.675, 0.003], [0.036, 1.785, 0.058, 1.754, 0.066, 1.708, 0.0021],
  ]) {
    const off = (x, y, d) => { const q = V(x, y, 0).sub(SKULL.c).divide(SKULL.r); return SKULL.c.z + SKULL.r.z * Math.sqrt(Math.max(0.04, 1 - q.x * q.x - q.y * q.y)) + d; };
    const c = new THREE.CatmullRomCurve3([V(x0, y0, off(x0, y0, 0.008)), V(x1, y1, off(x1, y1, 0.012)), V((x1 + x2) / 2 * 1.02, (y1 + y2) / 2, off((x1 + x2) / 2, (y1 + y2) / 2, 0.012)), V(x2, y2, off(x2, y2, 0.012))]);
    blade(c.getPoints(N), w, 0, x0 * 9);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // light it halfway to one round mass, or every lock flashes on its own like a shard of glass
  const P = g.attributes.position, S = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const n = V(S.getX(i), S.getY(i), S.getZ(i)).multiplyScalar(0.45).addScaledVector(outward(V(P.getX(i), P.getY(i), P.getZ(i))), 0.55).normalize();
    S.setXYZ(i, n.x, n.y, n.z);
  }
  const hair = new THREE.Group();
  hair.add(new THREE.Mesh(cap, mat), new THREE.Mesh(g, mat));
  // its shadow falls on the face in red streaks that read as wounds
  for (const m of hair.children) m.userData.light = true;
  return hair;
}
