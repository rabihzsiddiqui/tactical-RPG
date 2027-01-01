/* how high the ground lies at any point of the map, between the tiles as
   well as on them. core/map.js gives every tile one height. Here the ground
   goes from the one to the next without a cliff: earth and turf slope up to
   a hill, and the paved floor of the keep has stone steps all round it.

   Points are in tiles, centred like the board scene.js knows, and heights in
   tiles too. A river keeps its steep banks. */

import * as THREE from "three";
import { MW, MH, CX, CZ, cell, inB } from "../../core/map.js";

const { lerp, clamp, smoothstep, smootherstep } = THREE.MathUtils;
export const BED = -0.35;        // the river's
export const RIVER = 4;          // the row it runs along, in and out of the map
const SLOPE = 0.4;               // how much of the way from one tile's middle to the next a slope takes, half of it on either tile
export const LEDGE = 0.05;       // how far the paved floor goes on past its tiles before the first step down
export const TREAD = 0.075;       // how deep a step is
export const STEPS = 5;          // how many of them there are, the last down to the ground
const FEET = LEDGE + TREAD * (STEPS - 1);        // where they end

export const paved = (x, y) => inB(x, y) && cell(x, y).h >= 0.6;
export const wet = (x, y) => (inB(x, y) ? !!cell(x, y).water : y === RIVER);
const TOP = 0.6, FOOT = 0.3;     // a paved tile, and the hill it is built on
const base = (x, y) => (paved(x, y) ? FOOT : inB(x, y) ? cell(x, y).h : 0);
const paving = [];
for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (paved(x, y)) paving.push([x, y]);

/* the earth alone, without what is built on it */
export function earth(X, Z) {
  const x = X + CX, y = Z + CZ, i = Math.round(x), j = Math.round(y);
  if (wet(i, j)) return BED;
  // how much the next tile has to say here, the one across and the one up or down
  const to = (f) => 1 - smootherstep(0.5 + (0.5 - Math.abs(f)) / SLOPE, 0, 1), a = to(x - i), b = to(y - j), i2 = i + (x < i ? -1 : 1), j2 = j + (y < j ? -1 : 1);
  if (!a && !b) return base(i, j);
  const own = (n) => (wet(n, j) ? base(i, j) : base(n, j)), past = (n) => (wet(n, j2) ? own(n) : base(n, j2));
  return lerp(lerp(own(i), own(i2), a), lerp(past(i), past(i2), a), b);
}

/* how far outside the paving a point is */
function off(X, Z) {
  let d = Infinity;
  for (const [x, y] of paving) d = Math.min(d, Math.max(Math.abs(X + CX - x), Math.abs(Z + CZ - y)) - 0.5);
  return Math.max(0, d);
}
/* low: how high the steps begin, if they are on lower ground than that */
const over = (X, Z, share, low = BED) => { const e = earth(X, Z), x = Math.round(X + CX), y = Math.round(Z + CZ); return e === BED ? (inB(x, y) && cell(x, y).bridge ? cell(x, y).walk : e) : lerp(Math.max(e, low), TOP, share); };
/* They are all built as high as if there was a hill under them. There is one, but for the corner where it falls away to a plain, and there they end in a wall */
const built = (d) => (d < FEET ? FOOT : BED);

/* what a foot comes down on */
export const tread = (X, Z) => { const d = off(X, Z); return over(X, Z, d >= FEET ? 0 : d <= LEDGE ? 1 : 1 - Math.ceil((d - LEDGE) / TREAD) / STEPS, built(d)); };
/* a bridge has a railing along either side, and nobody stands on the kerb of it. How far from the middle of the last tile that begins, and on which sides
   of a tile there is one. See bridge.js */
const KERB = 0.43;
export const bridged = (x, y) => inB(x, y) && !!cell(x, y).bridge;
export const railed = (x, y) => (bridged(x, y) ? [-1, 1].filter((s) => !bridged(x + s, y)) : []);
/* so that is no ground for a boot either */
export const footing = (X, Z) => { const x = Math.round(X + CX), y = Math.round(Z + CZ), by = X + CX - x; return Math.abs(by) > KERB && bridged(x, y) && !bridged(x + Math.sign(by), y) ? BED : tread(X, Z); };
/* the way up or down as a walker has it: over the steps without a jolt */
export const rise = (X, Z) => over(X, Z, 1 - clamp(off(X, Z) / (FEET + TREAD / 2), 0, 1));
/* and what lies on it all like a cloth: from edge to edge of the steps */
export const cloth = (X, Z) => { const d = off(X, Z); return over(X, Z, 1 - clamp((d - LEDGE) / (TREAD * STEPS), 0, 1), built(d)); };

/* No point of a sword is worth a closer look while it is higher than any of the ground near there, and that is nearly all of them. So for every PATCH of the map,
   in tiles, this has the highest there is on it and a little way round it. Worked out when somebody first holds something over it */
const PATCH = 0.1, WIDTH = 256, tops = new Float32Array(WIDTH * WIDTH).fill(NaN);
export function highest(X, Z) {
  const i = Math.floor(X / PATCH), j = Math.floor(Z / PATCH), at = i + WIDTH / 2 + (j + WIDTH / 2) * WIDTH;
  if (Number.isNaN(tops[at])) {
    let h = -Infinity;
    for (let a = -1; a <= 6; a++) for (let b = -1; b <= 6; b++) { const x = (i + a / 5) * PATCH, z = (j + b / 5) * PATCH; h = Math.max(h, footing(x, z), cloth(x, z)); }
    tops[at] = h + 0.003;
  }
  return tops[at] ?? Infinity;
}

/* A hill between the camera and a fight would hide the two of them up to the
   knee, and end in the picture at a line. So on that side of a fight the land
   comes down to the height it has where they fight, from FROM tiles before
   them and all the way at TO. clearing.at is a point on the line between them
   and toward the way to the camera, or null if there is no fight. k: how far
   down it has come, 0 to 1. The keep's floor is left alone when it is what
   they fight on */
const FROM = 0.14, TO = 0.36;
export const clearing = { at: null, toward: null, k: 0 };
const ahead = (X, Z) => (X - clearing.at.x) * clearing.toward.x + (Z - clearing.at.z) * clearing.toward.z;
/* whether a point is on that side of the fight, 0 to 1, and the height it comes down to if it is higher */
export const before = (X, Z) => smoothstep(ahead(X, Z), FROM, TO);
export const level = (X, Z) => { const by = ahead(X, Z), { x, z } = clearing.toward; return Math.max(0, cloth(X - x * by, Z - z * by)); };
/* how much lower the ground lies there at the moment than it should */
export const lowered = (X, Z) => { const k = clearing.k && clearing.k * before(X, Z); return k && k * Math.max(0, cloth(X, Z) - level(X, Z)); };

/* Where a way from one tile to the next changes height, how far from the
   middle of the higher one the middle of the climb is. Null if it is level,
   or if they are not next to each other */
export function climb(from, to) {
  const h = (p) => (paved(p.x, p.y) ? TOP : base(p.x, p.y)), d = h(to) - h(from);
  if (!d || Math.abs(from.x - to.x) + Math.abs(from.y - to.y) !== 1) return null;
  return 0.5 + (paved(from.x, from.y) || paved(to.x, to.y) ? FEET / 2 + LEDGE / 2 : 0);
}

/* whether the ground is level for so many tiles all round a point */
const ROUND = Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]);
const unlevel = (X, Z, far) => { const h = rise(X, Z); let sum = 0; for (const [x, z] of ROUND) sum += Math.min(0.1, Math.abs(rise(X + x * far, Z + z * far) - h)); return sum; };
export const STANCE = 0.45;      // as far from him as any of them puts a foot on the map
export const even = (X, Z, far = STANCE) => unlevel(X, Z, far) < 0.004 && unlevel(X, Z, far / 2) < 0.004;
/* and how bad the ground is to stand on there, for someone who belongs at height h */
export const rough = (X, Z, h, far = STANCE) => unlevel(X, Z, far) + unlevel(X, Z, far * 0.7) + 8 * Math.abs(rise(X, Z) - h);

/* Where on a tile to stand. That is its middle, unless there are steps or a slope so near it that a foot would come down on them: then he
   keeps up to ASIDE tiles away from those, wherever there is the most level ground */
const ASIDE = 0.2, spots = new Map();
export function foothold(x, y, out = new THREE.Vector3()) {
  const key = x + y * 64, X = x - CX, Z = y - CZ;
  if (!spots.has(key)) {
    const h = rise(X, Z);
    let best = [X, Z], least = Infinity;
    if (!even(X, Z)) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      const a = X + i / 4 * ASIDE, b = Z + j / 4 * ASIDE, bad = rough(a, b, h) + 0.5 * ((a - X) ** 2 + (b - Z) ** 2);
      if (bad < least - 1e-6) { least = bad; best = [a, b]; }
    }
    spots.set(key, new THREE.Vector3(best[0], rise(...best), best[1]));
  }
  return out.copy(spots.get(key));
}

/* the ruin stands on the north edge of the paving, and its piers do not
   stand where the tiles would like them to. Whoever goes through there keeps
   to an opening: so many tiles to the right of the straight way */
const GAPS = { "5,0": 0.19, "7,0": -0.22 };
export const aside = (a, b) => (a.x === b.x ? GAPS[`${a.x},${Math.min(a.y, b.y)}`] ?? 0 : 0);

/* what stands on a tile where a man might step. The trees of a wood keep to the back and the sides of theirs, for a unit can stand in it:
   how far each is from the middle, and how tall. And there is fallen rock at the foot of the hills, in the corners of the tiles, where nobody walks or fights */
export const WOOD = [[-0.30, -0.24, 1.25], [0.27, -0.30, 1.5], [0.36, 0.16, 0.8]];
export const FALLEN = [[3.36, 1.42], [8.7, 2.4], [4.37, 3.3], [7.63, 3.3], [3.36, 0.4], [7.7, 0.36]];

/* whether a whole tile lies level, so that a wash on it can be one flat piece */
export function flat(x, y) {
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= 8; i++) if (Math.abs(cloth(x - CX - 0.5 + i / 8, y - CZ - 0.5 + j / 8) - cloth(x - CX, y - CZ)) > 1e-3) return false;
  return true;
}

/* the cloth as a picture, for shaders to lay the washes and the rings with */
const FINE = 24;
export const relief = { value: null };
export function drape(m) {
  if (!relief.value) {
    const w = (MW + 2) * FINE, h = (MH + 2) * FINE, data = new Uint16Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) data[j * w + i] = THREE.DataUtils.toHalfFloat(Math.max(0, cloth((i + 0.5) / FINE - 1 - MW / 2, (j + 0.5) / FINE - 1 - MH / 2)));
    const t = (relief.value = new THREE.DataTexture(data, w, h, THREE.RedFormat, THREE.HalfFloatType));
    t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  }
  m.uniforms.uRelief = relief;
  return m;
}
/* w is a point of a flat thing in the scene and c the middle of it. land is uLand of gouache.js */
export const DRAPE = `
  uniform sampler2D uRelief; uniform vec4 uLand;
  float gLie(vec2 p){ return texture2D(uRelief, ((p - uLand.xz)/uLand.w + vec2(${(MW / 2 + 1).toFixed(1)}, ${(MH / 2 + 1).toFixed(1)}))/vec2(${(MW + 2).toFixed(1)}, ${(MH + 2).toFixed(1)})).r; }`;
