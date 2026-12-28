/* what grows and lies about at the feet of two who fight: low grass in
   clumps, broad leaves, a few pale flowers, small stones. None of it is on
   the map, where a blade would be finer than a dot. It is laid out anew for
   each fight, only as far as the camera will see, and comes up out of the
   ground while everything is a blur. Each spot of the map has its own dice,
   so the same ground looks the same every time one fights on it.

   Nobody's feet may be lost in it, so it is kept short in front of the two
   of them and the further from them the taller, and where they stand, or
   may come to lie, there is next to none.

   It is one mesh of blades and one of stones, painted with programs that the
   pines and the steps have already, so there is no shader to make for it.
   The grass throws no shadow and has no ink round it. The wind moves it, see
   remake/wind.js. What is painted on the ground between is in dabs.js. */

import * as THREE from "three";
import { CX, CZ, cell, inB } from "../../core/map.js";
import { INK_LAYER } from "../../remake/fighter.js";
import { LIFE, TILE } from "./figure.js";
import { INKS, gouache, paintOf } from "./gouache.js";
import { before, clearing, earth, level, tread, wet } from "./relief.js";

const { lerp, smoothstep } = THREE.MathUtils;
const REAL = TILE * LIFE;             // metres to a tile in a fight
const STEP = 0.34;                    // metres from one spot where something may grow to the next
const BLADES = 13000, STONES = 200;   // the most there can be of either
const BACK = 15, SIDE = 5.5;          // how many metres of it there are behind the two who fight, and on either side of them
const MOST = 600;                     // square metres that may be sown as thick as it should be. If there are more it is sown thinner
const AWAY_MS = 2;                    // how long a frame may be kept from its work by the sowing, while there is nothing to be seen of it yet
const DEEP = 0.42;                    // metres it comes up out of the ground
const RAGGED = 0.34;                  // how far grass comes over the edge of a path, and the other way round, in tiles
const LEAN = 0.3;                     // how far the tip of a blade goes over in a full gust, against how long it is

/* what grows on each kind of ground. much: how thick. high: its longest, in metres. foot and tip: the
   colours a blade runs through. broad: how much of it is leaves. bloom, stones: how many there are of those */
const c = (hex, by = 1) => new THREE.Color(hex).multiplyScalar(by);
const SOIL = {
  grass: { much: 1, high: 0.40, foot: c(INKS.grass[1], 0.40), tip: [c(INKS.grass[2], 1.1), c(INKS.grass[2], 1.5), c(0xb4b688, 1.35)], broad: 0.16, bloom: [c(0xf4ecdc, 1.7), c(0xd8c8f0, 1.4)], stones: 0.014 },
  wood: { much: 1.1, high: 0.40, foot: c(INKS.wood[1], 0.40), tip: [c(INKS.wood[2], 1.0), c(INKS.wood[2], 1.45), c(0x8f9f74, 1.3)], broad: 0.34, bloom: [c(0xf4ecdc, 1.7)], stones: 0.014 },
  hill: { much: 0.75, high: 0.30, foot: c(INKS.hill[1], 0.40), tip: [c(INKS.hill[2], 1.0), c(INKS.hill[2], 1.35), c(0xc4ba8a, 1.25)], broad: 0.08, bloom: [c(0xf4ecdc, 1.7)], stones: 0.035 },
  burnt: { much: 0.85, high: 0.38, foot: c(INKS.burnt[1], 0.38), tip: [c(INKS.burnt[2], 1.15), c(INKS.burnt[2], 1.6), c(0xc4a884, 1.6)], broad: 0, bloom: null, stones: 0.04 },
  path: { much: 0.16, high: 0.24, foot: c(INKS.path[1], 0.45), tip: [c(INKS.grass[2], 1.0), c(INKS.path[2], 1.1)], broad: 0, bloom: null, stones: 0.06 },
};
const ROCK = [c(0x86867c), c(0x74756e), c(0x9a988c)];

/* dice that lie on the ground: the same for the same spot. n: which throw */
const dice = (i, j, n) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(n, 2147483647 ^ 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ease = (f) => f * f * (3 - 2 * f);
const noise = (x, y, n) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return lerp(lerp(dice(i, j, n), dice(i + 1, j, n), u), lerp(dice(i, j + 1, n), dice(i + 1, j + 1, n), u), v); };

/* one geometry with room for so many pieces of a kind, written over again and again */
function room(pieces, points, corners, attributes) {
  const g = new THREE.BufferGeometry(), idx = new Uint16Array(pieces * corners.length);
  for (let i = 0; i < pieces; i++) for (let k = 0; k < corners.length; k++) idx[i * corners.length + k] = i * points + corners[k];
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  for (const [name, Type, size] of attributes) g.setAttribute(name, new THREE.BufferAttribute(new Type(pieces * points * size), size, Type !== Float32Array).setUsage(THREE.DynamicDrawUsage));
  g.setDrawRange(0, 0);
  return g;
}

/* a small stone */
const STONE = (() => { const p = new THREE.IcosahedronGeometry(1, 0).attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]); })();

export function createTurf(board) {
  /* a blade has five points, two at the foot, two on the way and the tip, and both its sides are drawn: paint that does that by itself takes the back for unlit */
  const face = [0, 1, 3, 0, 3, 2, 2, 3, 4], grass = room(BLADES, 5, [...face, ...face.map((_, i) => face[i - (i % 3) + 2 - (i % 3)])], [["position", Float32Array, 3], ["stir", Float32Array, 4], ["normal", Int8Array, 4], ["color", Float32Array, 3]]);
  const stone = room(STONES, STONE.length, STONE.map((_, i) => i), [["position", Float32Array, 3], ["normal", Int8Array, 4], ["color", Float32Array, 3]]);
  // it stays where it is when what stands between the camera and a fight steps aside, for it is kept low there
  const paint = gouache("prop", { stands: true, sway: true }), was = paint.onBeforeCompile;
  paint.onBeforeCompile = (sh, r) => { was(sh, r); sh.uniforms.uGone = { value: new THREE.Vector3(0, 0, 1) }; };
  const plants = new THREE.Mesh(grass, paint), pebbles = new THREE.Mesh(stone, gouache("prop")), all = [plants, pebbles];
  for (const m of all) { m.receiveShadow = true; m.frustumCulled = false; m.visible = false; board.add(m); }
  pebbles.layers.enable(INK_LAYER);

  let key = "", work = null, blades = 0, stones = 0, toward = null;
  const col = new THREE.Color(), up = new THREE.Vector3();

  /* one blade: from (x, z), in metres, going the way of a, its tip so high and so far over, and so wide */
  const blade = (x, y, z, a, high, over, wide, foot, tip, tipped = 1, mid = 0.55, sunk = 0.03) => {
    if (blades === BLADES) return;
    const { position: P, stir: S, normal: N, color: C } = grass.attributes, dx = Math.cos(a), dz = Math.sin(a), sx = -dz * wide / 2, sz = dx * wide / 2, b = blades++ * 5;
    const far = Math.max(0, high) * LEAN / REAL;
    const point = (i, out, h, w, k) => {
      const o = b + i, light = k * k * (3 - 2 * k);
      P.array[o * 3] = (x + dx * out + sx * w) / REAL; P.array[o * 3 + 1] = y + h / TILE; P.array[o * 3 + 2] = (z + dz * out + sz * w) / REAL;
      S.array[o * 4] = x / REAL; S.array[o * 4 + 1] = z / REAL; S.array[o * 4 + 2] = far * k * k; S.array[o * 4 + 3] = 0.5 * k;
      col.lerpColors(foot, tip, light);
      N.array[o * 4] = up.x * 127; N.array[o * 4 + 1] = up.y * 127; N.array[o * 4 + 2] = up.z * 127;
      col.toArray(C.array, o * 3);
    };
    point(0, 0, -sunk, -0.6, 0); point(1, 0, -sunk, 0.6, 0);
    point(2, over * 0.32, high * mid, -1, tipped * 0.62); point(3, over * 0.32, high * mid, 1, tipped * 0.62);
    point(4, over, high, 0, tipped);
  };

  /* what there is at one spot. y: how high the ground is there, in the board's own measure. most: how long anything may be */
  const plant = (i, j, x, y, z, soil, thick, most) => {
    let n = 1; const r = () => dice(i, j, n++), some = (a, b) => lerp(a, b, r());
    const { foot, tip, high, broad, bloom } = soil, long = Math.min(most, high * lerp(0.42, 1, thick) * some(0.75, 1.15)), of = () => tip[Math.min(tip.length - 1, Math.floor(r() ** 1.6 * tip.length))];
    /* it is lit like the ground it grows from, but every blade is turned a little from it, so that some of them catch the moon and some do not */
    const turn = () => up.set(some(-0.42, 0.42), 1, some(-0.42, 0.42)).normalize();
    const start = r() * 6.283;
    if (r() < broad) {
      const leaves = 5 + Math.floor(r() * 3), size = Math.min(most, some(0.08, 0.15));
      for (let k = 0; k < leaves; k++) { turn(); const l = size * some(0.8, 1.2); blade(x, y, z, start + k / leaves * 6.283 + some(-0.3, 0.3), l * some(0.5, 0.8), l * some(0.6, 0.9), size * 0.45, foot, of(), 0.8, 0.7); }
      return;
    }
    const many = 4 + Math.round(thick * 5), wide = 0.05 + thick * 0.10;
    for (let k = 0; k < many; k++) {
      const a = start + k / many * 6.283 + some(-0.5, 0.5), out = Math.sqrt(r()) * wide, l = long * some(0.55, 1.1);
      turn(); blade(x + Math.cos(a) * out, y, z + Math.sin(a) * out, a + some(-0.6, 0.6), l * some(0.8, 1), l * some(0.2, 0.75), some(0.024, 0.042) * (0.6 + l), foot, of(), some(0.7, 1));
    }
    if (bloom && noise(x * 0.42, z * 0.42, 91) > 0.62 && r() < 0.6) {
      const across = Math.atan2(-toward.x, toward.z);      // they look at the camera, near enough
      for (let f = 1 + Math.floor(r() * 3); f > 0; f--) {
        const a = r() * 6.283, l = Math.min(most * 1.1, long * some(0.8, 1.15)), over = l * some(0.1, 0.35), X = x + Math.cos(a) * 0.05, Z = z + Math.sin(a) * 0.05, petal = some(0.022, 0.034), pale = bloom[Math.floor(r() * bloom.length)], spin = r() * 6.283;
        turn(); blade(X, y, Z, a, l, over, 0.012, foot, tip[0], 0.6);
        up.set(0, 1, 0);
        for (let k = 0; k < 5; k++) { const b = spin + k * 1.257; blade(X + Math.cos(a) * over, y + l / TILE, Z + Math.sin(a) * over, across, Math.sin(b) * petal, Math.cos(b) * petal, petal * 0.95, pale, pale, 1, 0.55, 0); }
      }
    }
  };

  const lay = (x, y, z, i, j, size) => {
    if (stones === STONES) return;
    const { position: P, normal: N, color: C } = stone.attributes, b = stones++ * STONE.length, a = dice(i, j, 40) * 6.283, flat = lerp(0.45, 0.75, dice(i, j, 41)), long = lerp(0.8, 1.4, dice(i, j, 42)), skew = lerp(-0.35, 0.35, dice(i, j, 43)), shade = ROCK[Math.floor(dice(i, j, 44) * 3)];
    const ca = Math.cos(a), sa = Math.sin(a), at = STONE.map(([px, py, pz]) => { const X = (px * long + py * skew) * size, Z = (pz + py * skew * 0.6) * size; return [X * ca - Z * sa, (py * flat + 0.12) * size, X * sa + Z * ca]; });      // a good part of it is in the ground
    for (let k = 0; k < at.length; k += 3) {
      const [p, q, r] = [at[k], at[k + 1], at[k + 2]].map((v) => new THREE.Vector3(...v)), n = q.clone().sub(p).cross(r.clone().sub(p)).normalize(); n.y += 0.25; n.normalize();
      [p, q, r].forEach((v, m) => {
        const o = b + k + m;
        P.array[o * 3] = (x + v.x) / REAL; P.array[o * 3 + 1] = y + v.y / TILE; P.array[o * 3 + 2] = (z + v.z) / REAL;
        N.array[o * 4] = n.x * 127; N.array[o * 4 + 1] = n.y * 127; N.array[o * 4 + 2] = n.z * 127;
        shade.toArray(C.array, o * 3);
      });
    }
  };

  /* mid: the middle of the fight, in tiles. half: metres from there to either of the two. way: from the one to the other.
     toward: the way to the camera, along an axis of the map. reach: how many metres off that is */
  function* sow({ mid, half, way, reach, much, ...at }) {
    toward = at.toward; blades = stones = 0;
    const mx = mid.x * REAL, mz = mid.z * REAL, wide = half + SIDE, far = wide + BACK * 0.55, thin = much * Math.min(1, MOST / (2 * wide * (reach + BACK)));
    const deep = (s) => (toward.x ? [toward.x * s, 0] : [0, toward.z * s]), a = deep(-BACK), b = deep(reach);
    const span = (m, p, q, across) => (across ? [m - far, m + far] : [m + Math.min(p, q), m + Math.max(p, q)]).map((v) => Math.floor(v / STEP));
    const [i0, i1] = span(mx, a[0], b[0], !toward.x), [j0, j1] = span(mz, a[1], b[1], !toward.z);
    for (let j = j0; j <= j1; j++, yield) for (let i = i0; i <= i1; i++) {
      const x = (i + dice(i, j, 0)) * STEP, z = (j + dice(i, j, 60)) * STEP, dx = x - mx, dz = z - mz, front = dx * toward.x + dz * toward.z, side = Math.abs(dx * toward.z - dz * toward.x);
      if (side > wide + Math.max(0, -front) * 0.55) continue;
      const X = x / REAL, Z = z / REAL, soil = SOIL[paintOf(Math.round(X + CX + (dice(i, j, 63) - 0.5) * RAGGED), Math.round(Z + CZ + (dice(i, j, 64) - 0.5) * RAGGED))];
      if (!soil || wet(Math.round(X + CX), Math.round(Z + CZ))) continue;
      // in clumps, with bare ground between them
      const clump = noise(x * 0.62, z * 0.62, 90) * 0.65 + noise(x * 1.9, z * 1.9, 92) * 0.35, thick = smoothstep(clump, 0.42, 0.72), p = dice(i, j, 61);
      const grows = p < thin * soil.much * (0.05 + thick * 0.8) * (front < -5 ? 0.6 : 1), lies = p > 1 - thin * soil.stones * (1.6 - thick);
      if (!grows && !lies) continue;
      // not on the steps of the keep, nor on the bank where a bridge comes down
      const e = earth(X, Z), near = (u, v) => { const n = Math.round(X + CX + u), m = Math.round(Z + CZ + v); return wet(n, m) && (u ? 1 : inB(n, m) && cell(n, m).bridge ? 2 : 1); };
      if (tread(X, Z) - e > 1e-3 || near(0, 0.14) === 2 || near(0, -0.14) === 2 || near(0, 0.02) || near(0, -0.02) || near(0.02, 0) || near(-0.02, 0)) continue;
      const y = clearing.at ? e - before(X, Z) * Math.max(0, e - level(X, Z)) : e;
      // how far it is from the line between the two of them, on which they stand and fall
      const along = dx * way.x + dz * way.z, off = Math.abs(dx * way.z - dz * way.x), clear = Math.hypot(Math.max(0, Math.abs(along) - half - 2), off);
      if (lies) { const big = dice(i, j, 62); if (clear > 0.7) lay(x, y, z, i, j, lerp(0.025, 0.075, big * big) * (clear > 2.5 && big > 0.8 ? 1.7 : 1)); continue; }
      if (clear < 0.55) continue;
      plant(i, j, x, y, z, soil, thick, front > 0 ? 0.05 + 0.075 * clear : 0.1 + 0.12 * clear);
    }
    for (const [g, n] of [[grass, blades * 5], [stone, stones * STONE.length]]) for (const at of Object.values(g.attributes)) { at.clearUpdateRanges(); at.addUpdateRange(0, n * at.itemSize); at.needsUpdate = true; }
    grass.setDrawRange(0, blades * 18); stone.setDrawRange(0, stones * STONE.length);
  }

  return {
    meshes: all,
    /* ground: what sow() wants to know, or null if nobody fights. near: 0 over the map, 1 in the fight. s: how large the land lies.
       much: how much of it there should be, which is asked when it is sown and not in the middle of a fight */
    lay(ground, near, s, much = 1) {
      const up = smoothstep(near, 0.25, 0.8);
      for (const m of all) { m.visible = !!ground && up > 0; m.scale.y = 1 / s; m.position.y = -(1 - up) * DEEP / TILE / s; }
      if (!ground) return;
      const next = [ground.mid.x, ground.mid.z, ground.half, ground.reach, ground.toward.x, ground.toward.z].map((v) => v.toFixed(2)).join();
      if (next !== key) { key = next; work = sow({ ...ground, mid: ground.mid.clone(), much }); }
      for (const from = performance.now(); work && (up > 0 || performance.now() - from < AWAY_MS);) if (work.next().done) work = null;
    },
  };
}
