/* where somebody goes who stands in another one's way, and how far that one
   goes round him: a wide berth, for as long as it takes to get by.

   core/path.js leads a walk through a man of one's own side only where there
   is no other way. Nobody walks through him, though. He leaves the middle of
   his tile for a corner of it that is out of the way, and whoever comes by
   keeps a little to the other side. Which corner is worked out here, by trying
   all of the tile: one that leaves room between the two of them, that has
   nobody else in it and no tree, no rock and no wall, where the ground is
   level, and that is not further off than it need be.

   Places are in tiles, centred like the board scene.js knows, and widths in
   metres. */

import { CX, CZ, MW, cell, inB } from "../../core/map.js";
import { FALLEN, WOOD, bridged, foothold, railed, rise, rough, wet } from "./relief.js";

const TILE = 2.2;                // metres to a tile, as in figure.js
const MOST = 0.47;               // tiles from the middle of his own that he may go. Half a one more and he would be on the next, for whoever asks where he is
const FINE = 6;                  // and in how many steps that is tried
const AIR = 0.24;                // metres there should be between two who pass each other, over what they are wide
const CHEST = 0.4;               // and between somebody's middle and what the other one carries
const SWERVES = [0, 0.05, 0.1, 0.15, 0.2];      // how far whoever comes by may go round him, in tiles
const NARROW = [...SWERVES, 0.25, 0.3];          // and on a bridge or beside the river, where he cannot go so far himself
const STAIR = 0.08;              // how much higher or lower than he stands he may well step, in tiles
const TRUNK = 0.13, STONE = 0.09, WALL = 0.12, RAIL = 0.07, BANK = 0.04;     // how wide those are, in tiles
/* the ruin: along the north side of the keep's floor, and round the corner at the west end of it. See buildHall() in night.js */
const WALLS = [[4.5, 0.41, 7.2, 0.41], [4.58, 0.4, 4.58, 1.28]];

const over = (x) => Math.max(0, x);
const smooth = (k) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
const unit = (x, z) => { const l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; };

/* whatever stands within a tile of that one, as [x, z, how wide] */
function things(x, y) {
  const out = [], put = (px, py, wide) => { if (Math.abs(px - x) < 1.2 && Math.abs(py - y) < 1.2) out.push([px - CX, py - CZ, wide]); };
  for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) if (inB(i, j) && cell(i, j).tree) for (const [dx, dz] of WOOD) put(i + dx, j + dz, TRUNK);
  for (const [px, py] of FALLEN) put(px, py, STONE);
  // the railings of a bridge, from one end of it to the other, and the brink of the river
  for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) if (wet(i, j)) for (let k = -5; k <= 5; k++) {
    if (bridged(i, j)) for (const s of railed(i, j)) put(i + s * 0.5, j + k * 0.105, RAIL);
    else for (const s of [-0.5, 0.5]) put(i + k * 0.1, j + s, BANK);
  }
  for (const [x0, y0, x1, y1] of WALLS) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.1); for (let i = 0; i <= n; i++) put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, WALL); }
  return out;
}

/* how bad the ground is to stand on at each of the spots of a tile that are tried, most of all where he would have to climb to it, and whether it is level at
   all of them. That takes the longest of all this, so it is done once for every tile */
const grounds = new Map();
function ground(x, y) {
  const key = x + y * MW;
  if (!grounds.has(key)) {
    const { y: level } = foothold(x, y), all = [];
    for (let j = -FINE; j <= FINE; j++) for (let i = -FINE; i <= FINE; i++) { const X = x - CX + i / FINE * MOST, Z = y - CZ + j / FINE * MOST; all.push(rough(X, Z, level) + 12 * over(Math.abs(rise(X, Z) - level) - STAIR)); }
    grounds.set(key, { all, flat: Math.max(...all) < 0.004 });
  }
  return grounds.get(key);
}

/* The way from one place over the next to the one after, with a bend of so many tiles to side at the middle one, k from -1 to 1. That is
   how look.js has a walker go, see makeway.js */
const passes = ([a, b, c], side, by, k) => {
  const [p, q, t] = k < 0 ? [a, b, 1 + k] : [b, c, k], e = by * smooth(1 - Math.abs(k));
  return { x: p.x + (q.x - p.x) * t + side.x * e, z: p.z + (q.z - p.z) * t + side.z * e };
};
const ALONG = [-0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8];

/* way: the three tiles, from the one before his to the one after. wide: what he is wide himself, and reach(x, z) how far what he carries goes
   that way from him, if he turns with it as he should. walker: the same for whoever comes by, reach(left) being that to either side of him,
   and was how far he goes round somebody on the tile before that, if he does, for he does not weave more than he must.
   others: everyone else, as { x, z, wide, has }, has being the points of what that one carries, [x, z] in tiles.
   Gives back where to, how far whoever comes by goes round him and where that one is k of a tile past the middle of his, how much room there is between them,
   and how far past it that one is, in tiles, by when he can come back */
export function berth(way, { wide, reach }, walker, others) {
  const spots = way.map((t) => foothold(t.x, t.y)), [a, h, c] = spots, { x: tx, y: ty } = way[1], X = tx - CX, Z = ty - CZ;
  const d1 = unit(h.x - a.x, h.z - a.z), d2 = unit(c.x - h.x, c.z - h.z), turns = Math.abs(d1.x * d2.x + d1.z * d2.z) < 0.5;
  const near = things(tx, ty), tight = [-1, 0, 1].some((by) => wet(tx, ty + by)), { all: uneven, flat } = ground(tx, ty);
  // the side whoever comes by goes to: the inside of a corner, and on a straight way the other one than he does
  const inside = unit(d2.x - d1.x, d2.z - d1.z), lines = {};
  // whoever stands where he goes on to makes way for him as well, by the time he is there
  const next = others.find((o) => Math.hypot(o.x - c.x, o.z - c.z) < 0.1), { was } = walker;
  const line = (side, by) => (lines[`${side.x.toFixed(2)} ${side.z.toFixed(2)} ${by}`] ??= (() => {
    const at = ALONG.map((k) => passes(spots, side, by, k));
    let bad = 0;
    if (by) for (const p of at) {
      for (const o of others) if (o !== next) bad += 2 * over((o.wide + walker.wide) / TILE - Math.hypot(p.x - o.x, p.z - o.z));
      for (const [x, z, w] of near) bad += 3 * over(w + 0.12 - Math.hypot(p.x - x, p.z - z));
      if (!flat) bad += 0.25 * Math.max(0, rough(p.x, p.z, rise(p.x, p.z), 0.25) - rough(p.x - side.x * by, p.z - side.z * by, rise(p.x, p.z), 0.25));
    }
    return { at, bad };
  })());
  // how much too near he comes to somebody there, in tiles: to him, to what that one carries, or with what he carries himself
  const crowds = (o, x, z) => {
    const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz);
    let most = (o.wide + wide + AIR * 0.5) / TILE - d;
    if (d > 1.5) return over(most);
    for (const [px, pz] of o.has ?? []) most = Math.max(most, wide / TILE - Math.hypot(x - px, z - pz));
    return over(Math.max(most, (CHEST + reach(dx / d, dz / d)) / TILE - d));
  };
  let best = null, least = Infinity;
  for (let j = -FINE; j <= FINE; j++) for (let i = -FINE; i <= FINE; i++) {
    const x = X + i / FINE * MOST, z = Z + j / FINE * MOST, dx = x - h.x, dz = z - h.z, far = Math.hypot(dx, dz);
    // what is wrong with the place itself
    let bad = 0.3 * far + 0.02 * dz + 0.55 * uneven[(j + FINE) * (2 * FINE + 1) + i + FINE] + 0.25 * over(-(dx * d1.x + dz * d1.z));      // he does not go toward whoever is coming. And behind that one he is less in front of him in the picture
    for (const o of others) bad += 8 * crowds(o, x, z);
    for (const [px, pz, w] of near) bad += 8 * over(w + wide * 0.6 / TILE - Math.hypot(x - px, z - pz));
    if (bad >= least) continue;
    const left = d1.z * dx - d1.x * dz, side = turns ? inside : { x: -Math.sign(left || 1) * d1.z, z: Math.sign(left || 1) * d1.x };
    for (const by of tight ? NARROW : SWERVES) {
      const { at, bad: worse } = line(side, by);
      let sep = Infinity, to = h;
      for (const p of at) { const d = Math.hypot(p.x - x, p.z - z); if (d < sep) { sep = d; to = p; } }
      const w = unit(to.x - x, to.z - z), room = sep * TILE;
      const carries = walker.reach(left > 0);
      const all = bad + worse + 0.4 * by + (was ? 0.2 * Math.hypot(side.x * by - was.x, side.z * by - was.z) : 0) + 3.6 * over(wide + walker.wide + AIR - room) + 0.45 * over(reach(w.x, w.z) + carries - room) + 1.5 * over(CHEST + carries - room);
      if (all < least - 1e-9) { least = all; best = { x, z, side, by, sep, faces: Math.atan2(w.x, w.z), ahead: over(dx * d2.x + dz * d2.z) }; }
    }
  }
  return { x: best.x, z: best.z, swerve: { x: best.side.x * best.by, z: best.side.z * best.by }, passes: (k) => passes(spots, best.side, best.by, k), faces: best.faces, room: best.sep * TILE, ahead: best.ahead, bad: least };
}
