/* short, unruly hair, built lock by lock. The free models only have hair
   that is long and combed, or nearly none.

   Every lock starts on the scalp and is walked outward a step at a time,
   combed away from the crown, held off the skull and off the face, and
   pulled down once it is past the ears. Each is a flat blade that swells
   and then runs out to a point, the shape a brush makes. */

import * as THREE from "three";
import { seeded } from "./ornament.js";

const SKULL = { c: new THREE.Vector3(0, 1.708, -0.014), r: new THREE.Vector3(0.081, 0.103, 0.107) };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* how far p is out from the skull's middle, 1 being on its surface */
const depth = (p, fat) => p.clone().sub(SKULL.c).divide(SKULL.r.clone().addScalar(fat)).length();
const outward = (p) => p.clone().sub(SKULL.c).divide(SKULL.r).divide(SKULL.r).normalize();
const onSkull = (az, el, fat) => V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiply(SKULL.r.clone().addScalar(fat)).add(SKULL.c);

export function tousled({ mat, seed = 7, floor = 1.535 }) {
  const rnd = seeded(seed), pos = [], uv = [], idx = [], N = 14, W = 4;
  const crown = onSkull(2.6, 1.25, 0);

  const lock = ({ az, el, fat, len, wide, kick, sweep = 0, front = 0.004, side = 0.074 }) => {
    const path = [onSkull(az, el, fat)], out = [], step = len / N;
    const heading = path[0].clone().sub(crown).normalize();
    heading.x += sweep;
    for (let i = 0; i < N; i++) {
      const p = path[i], n = outward(p), t = i / N;
      // along the skull at first, then more and more straight down
      const d = heading.clone().addScaledVector(n, -heading.dot(n)).normalize();
      d.y -= 0.35 + t * 1.5;
      d.addScaledVector(n, 0.1 + kick * Math.pow(t, 3));
      const q = p.clone().addScaledVector(d.normalize(), step);
      const k = depth(q, fat);
      if (k < 1) q.sub(SKULL.c).divideScalar(k).add(SKULL.c);
      // the face stays clear, from the front and from the side: hair that
      // comes down over the brow is drawn out to the temple and back to the ear
      const s = Math.sign(q.x || az || 1), low = Math.min(1, Math.max(0, (1.785 - q.y) / 0.05));
      const ear = THREE.MathUtils.lerp(0.1, front, low), temple = side + fat;
      if (low > 0 && q.z > ear) {
        q.z += (ear - q.z) * 0.6 * low;
        if (Math.abs(q.x) < temple) q.x += (s * temple - q.x) * 0.7 * low;
      }
      if (q.y < floor) q.y = floor + (q.y - floor) * 0.3;
      out.push(n); path.push(q);
    }
    out.push(outward(path[N]));
    // iron out the corners where it was pushed off the face
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < N; i++) path[i].multiplyScalar(2).add(path[i - 1]).add(path[i + 1]).multiplyScalar(0.25);
    const base = pos.length / 3, twist = (rnd() - 0.5) * 0.7;
    for (let i = 0; i <= N; i++) {
      const t = i / N, along = path[Math.min(N, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize();
      const n = out[i].clone().addScaledVector(along, -out[i].dot(along)).normalize().applyAxisAngle(along, twist * t);
      const across = along.clone().cross(n), w = wide * Math.pow(Math.sin(Math.PI * Math.min(1, 0.24 + 0.76 * Math.pow(t, 0.9))), 0.8);
      for (let k = 0; k <= W; k++) {
        const s = (k / W) * 2 - 1, p = path[i].clone().addScaledVector(across, s * w).addScaledVector(n, (1 - s * s) * w * 0.32);
        pos.push(p.x, p.y, p.z); uv.push(k / W * 0.35 + az, t);
      }
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < W; k++) {
      const a = base + i * (W + 1) + k;
      idx.push(a, a + 1, a + W + 1, a + 1, a + W + 2, a + W + 1);
    }
  };

  // the cap underneath, so no scalp shows between locks
  const cap = new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const C = cap.attributes.position;
  for (let i = 0; i < C.count; i++) {
    const p = V(C.getX(i), C.getY(i), C.getZ(i));
    // the hairline: high over the brow, with a peak in the middle, and down to the nape behind
    const line = THREE.MathUtils.lerp(0.68, -0.75, Math.min(1, Math.max(0, (0.74 - p.z) / 0.9))) - (p.z > 0 ? 0.13 * Math.exp(-Math.pow(p.x / 0.13, 2)) : 0);
    if (p.y < line) { p.y = line; const f = Math.sqrt(Math.max(0, 1 - line * line)) / Math.max(1e-3, Math.hypot(p.x, p.z)); p.x *= f; p.z *= f; }
    p.multiply(SKULL.r.clone().addScalar(0.011)).add(SKULL.c);
    C.setXYZ(i, p.x, p.y, p.z);
  }
  cap.computeVertexNormals();

  const spread = (i, n) => ((i + rnd() * 0.8) / n) * Math.PI * 2 - Math.PI;
  // long ones underneath, round the sides and back
  for (let i = 0; i < 26; i++) { const az = 1.05 + ((i + rnd()) / 26) * (Math.PI * 2 - 2.1); lock({ az, el: 0.1 + rnd() * 0.35, fat: 0.009, len: 0.19 + rnd() * 0.05, wide: 0.02 + rnd() * 0.008, kick: 0.4 + rnd() * 0.8 }); }
  // the middle layer
  for (let i = 0; i < 30; i++) { const az = spread(i, 30); if (Math.abs(az) < 0.5) continue; lock({ az, el: 0.55 + rnd() * 0.35, fat: 0.021, len: 0.2 + rnd() * 0.07, wide: 0.018 + rnd() * 0.009, kick: 0.5 + rnd() * 1.1, sweep: (rnd() - 0.5) * 0.5 }); }
  // the top, thrown back off the brow and falling either side of it
  for (let i = 0; i < 28; i++) { const az = spread(i, 28); lock({ az, el: 1.0 + rnd() * 0.35, fat: 0.032 + rnd() * 0.01, len: 0.16 + rnd() * 0.1, wide: 0.016 + rnd() * 0.01, kick: 0.6 + rnd() * 1.5, sweep: Math.abs(az) < 1.1 ? Math.sign(az) * (0.9 + rnd()) : (rnd() - 0.5) * 0.8 }); }
  // the parting: locks that rise off the brow, turn over and frame the face
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) lock({ az: s * (0.1 + i * 0.13), el: 1.02 - i * 0.05 + rnd() * 0.08, fat: 0.027 - i * 0.002, len: 0.2 + rnd() * 0.05, wide: 0.012 + rnd() * 0.005, kick: 0.25 + rnd() * 0.5, sweep: s * (1.5 + rnd() * 0.5), front: 0.045 + rnd() * 0.02, side: 0.045 + i * 0.004 });
  // flyaways, thin and long, caught by the wind behind him
  for (let i = 0; i < 14; i++) { const az = 1.3 + rnd() * 3.7; lock({ az, el: 0.15 + rnd() * 0.45, fat: 0.026, len: 0.2 + rnd() * 0.05, wide: 0.007 + rnd() * 0.003, kick: 1.5 + rnd() * 0.8, sweep: (rnd() - 0.5) * 0.8 }); }
  // a few thin strands loose over the temples
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) lock({ az: s * (0.45 + i * 0.16), el: 0.74 + rnd() * 0.12, fat: 0.012 + i * 0.002, len: 0.09 + rnd() * 0.05, wide: 0.006 + rnd() * 0.003, kick: 0.2 + rnd() * 0.5, sweep: s * (0.7 + rnd() * 0.6), front: 0.05 });

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const hair = new THREE.Group();
  hair.add(new THREE.Mesh(cap, mat), new THREE.Mesh(g, mat));
  // its shadow falls on the face in red streaks that read as wounds
  for (const m of hair.children) m.userData.light = true;
  return hair;
}
