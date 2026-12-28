/* what the ground shows of itself to whoever stands on it: a square of
   brush dabs that is laid over it again and again. It is painted once, on
   the way in, so that all of it costs a fight one look into a picture where
   it would take some twenty sums for every dot.

   There are four pictures in it, one a colour, and gouache.js cuts each
   where it wants its edge. Anything less than half is nothing:
     red      where the brush came with a lighter tone: blades, moss, the dry crust of a path
     green    where it came with a darker one: what lies under those, hollows, cracks
     blue     small stones, a light face over a dark foot. Half is neither
     alpha    where turf is worn through to the earth */

import * as THREE from "three";
import { seeded } from "../../remake/ornament.js";

const SIZE = 1024;                // dots to a side
export const DABS = 1.41;         // how many times it lies along a tile, which is about six metres each
const { lerp } = THREE.MathUtils;

/* a sheet to paint on that goes on at the left where it ends at the right.
   at(x, y, r, draw) calls draw as often as a thing of that size at that place needs it */
function sheet(ground) {
  const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
  c.width = c.height = SIZE;
  g.fillStyle = ground; g.fillRect(0, 0, SIZE, SIZE);
  const at = (x, y, r, draw) => {
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
      const X = x + i * SIZE, Y = y + j * SIZE;
      if (X < -r || Y < -r || X > SIZE + r || Y > SIZE + r) continue;
      g.save(); g.translate(X, Y); draw(g); g.restore();
    }
  };
  return { g, at, read: () => g.getImageData(0, 0, SIZE, SIZE).data };
}

let made = null;
export function dabs() {
  if (made) return made;
  const rnd = seeded(77), some = (a, b) => lerp(a, b, rnd()), light = sheet("#000"), dark = sheet("#000"), grit = sheet("#808080"), worn = sheet("#000");
  /* one touch of the brush: put down thick and drawn off to a point */
  const touch = (g, long, wide, bend) => { g.beginPath(); g.moveTo(-wide * 0.4, 0); g.quadraticCurveTo(bend - wide, -long * 0.55, bend * 2, -long); g.quadraticCurveTo(bend + wide, -long * 0.45, wide * 0.5, 0); g.closePath(); g.fill(); };
  /* a patch with a ragged edge: the same one every time for the same number */
  const patch = (g, r, n, low, seed) => { const s = seeded(seed); g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = r * lerp(low, 1.12, s()); g.lineTo(Math.cos(a) * k, Math.sin(a) * k); } g.closePath(); g.fill(); };

  light.g.fillStyle = dark.g.fillStyle = "#fff";
  /* turf in clumps, with a hollow under each, and single blades between them */
  for (let k = 0; k < 95; k++) {
    const x = rnd() * SIZE, y = rnd() * SIZE, r = some(16, 46), n = 6 + Math.floor(r * 0.36), turn = rnd() * 6.283, seeds = Array.from({ length: n }, () => [rnd() * 6.283, Math.sqrt(rnd()) * r, some(16, 38), some(2.8, 5.6), some(-8, 8), rnd()]);
    dark.at(x, y, r * 2, (g) => { g.rotate(turn); g.scale(1, 0.55); patch(g, r * 0.85, 11, 0.6, k + 3); });
    for (const [a, d, long, wide, bend, which] of seeds) {
      const X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d;
      (which < 0.7 ? light : dark).at(X, Y, 55, (g) => { g.rotate(turn + (a - 3.14) * 0.32); touch(g, long, wide, bend); });
    }
  }
  for (let k = 0; k < 420; k++) { const a = rnd() * 6.283, long = some(14, 38), wide = some(2.4, 5), bend = some(-7, 7); (k % 3 ? light : dark).at(rnd() * SIZE, rnd() * SIZE, 45, (g) => { g.rotate(a); touch(g, long, wide, bend); }); }
  // cracks, or the marks of whoever walked here
  dark.g.strokeStyle = "#fff"; dark.g.lineCap = "round";
  for (let k = 0; k < 44; k++) { const a = rnd() * 6.283, w = some(2, 4.4), way = Array.from({ length: 6 }, (_, i) => [i * some(13, 24), some(-11, 11)]); dark.at(rnd() * SIZE, rnd() * SIZE, 140, (g) => { g.rotate(a); g.lineWidth = w; g.beginPath(); way.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }); }

  /* stones, thrown about in handfuls */
  for (let k = 0; k < 42; k++) {
    const x = rnd() * SIZE, y = rnd() * SIZE, wide = some(24, 110);
    for (let i = 0; i < 9; i++) {
      const X = x + some(-1, 1) * wide, Y = y + some(-1, 1) * wide * 0.7, r = some(3, 6.5) + (i ? 0 : some(3, 8)), a = rnd() * 6.283, flat = some(0.55, 0.9), n = k * 9 + i;
      const lump = (color, by, off) => grit.at(X + off, Y + off, 28, (g) => { g.rotate(a); g.scale(1, flat); g.fillStyle = color; patch(g, r * by, 7, 0.7, n); });
      lump("#000", 1.12, r * 0.42); lump("#fff", 1, 0);      // the moon is in the north-west
    }
  }

  /* bare earth: a few large patches, softer toward the edge so that it can be cut wider or closer */
  for (let k = 0; k < 15; k++) {
    const x = rnd() * SIZE, y = rnd() * SIZE, r = some(50, 125), flat = some(0.45, 0.8), turn = rnd() * 3.14, s = k * 7 + 5;
    for (let step = 0; step < 6; step++) worn.at(x, y, r * 1.6, (g) => { g.rotate(turn); g.scale(1, flat); g.fillStyle = `rgba(255,255,255,${0.17 + step * 0.045})`; patch(g, r * (1.25 - step * 0.17), 17, 0.72, s + step); });
  }

  const data = new Uint8Array(SIZE * SIZE * 4);
  [light, dark, grit, worn].forEach((s, c) => { const from = s.read(); for (let i = 0; i < SIZE * SIZE; i++) data[i * 4 + c] = from[i * 4]; });
  made = new THREE.DataTexture(data, SIZE, SIZE);
  made.wrapS = made.wrapT = THREE.RepeatWrapping;
  made.minFilter = THREE.LinearMipmapLinearFilter; made.magFilter = THREE.LinearFilter;
  made.generateMipmaps = true; made.anisotropy = 2; made.needsUpdate = true;
  return made;
}
