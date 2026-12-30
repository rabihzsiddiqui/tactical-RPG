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
const FOOT = 0.28;               // and from foot to foot
const FAR = 9;                   // the square of how many metres off nobody's weapon reaches
const VEER = 0.6;                // how much of that he turns his body
const SHIN = 0.2;                // and between his feet and what whoever comes by carries
const CUTS = 2.5;                // how bad it is, for each metre that is missing there
const FULL = 0.2;                // how far before and after the middle of his tile, in tiles, whoever comes by is as far round him as he goes
const SWERVES = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3];      // how far whoever comes by may go round him, in tiles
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

/* how much of the way from one bend to the next he has gone, k of a tile after the first. bent, bends: whether he goes round somebody there, and there */
export const swerve = (k, bent, bends) => smooth((k - (bent ? FULL : 0)) / (1 - (bent ? FULL : 0) - (bends ? FULL : 0)));
/* how far that place is outside of what a walker's weapon sweeps over, in metres, or how deep inside it if that is less than 0. sweep: the corners of
   that, one after the other, as [to his left, ahead]. x, z: the place from where he is, in tiles, and he walks the way of d */
function clear(sweep, x, z, d) {
  const l = (x * d.z - z * d.x) * TILE, a = (x * d.x + z * d.z) * TILE;
  let inside = -Infinity, off = Infinity;
  for (let i = 0; i < sweep.length; i++) {
    const [p, q] = sweep[i], [r, s] = sweep[(i + 1) % sweep.length], ex = r - p, ez = s - q, dl = l - p, da = a - q, long = ex * ex + ez * ez, t = Math.min(1, Math.max(0, (dl * ex + da * ez) / long));
    inside = Math.max(inside, (da * ex - dl * ez) / Math.sqrt(long));
    off = Math.min(off, (dl - ex * t) ** 2 + (da - ez * t) ** 2);
  }
  return inside < 0 ? inside : Math.sqrt(off);
}
/* how far his feet are in something there: over the edge of a bridge, or in a tree */
const trips = ({ feet = [] }, x, z, near) => {
  let most = 0;
  for (const [a, b] of feet) for (const [px, pz, w] of near) most = Math.max(most, w + 0.02 - Math.hypot(x + a - px, z + b - pz));
  return most;
};
/* and how far that turns him from the straight way there, to the side for each of what he goes ahead. He turns with it, but not all of it */
export const veers = (...at) => { const [k, ...rest] = at; return VEER * (swerve(k + 0.01, ...rest) - swerve(k - 0.01, ...rest)) / 0.02; };
/* The way from one place over the next to the one after, with a bend of so many tiles to side at the middle one, k from -1 to 1. That is
   how look.js has a walker go, see makeway.js */
const passes = ([a, b, c], side, by, k) => {
  const [p, q, t] = k < 0 ? [a, b, 1 + k] : [b, c, k], e = by * swerve(1 - Math.abs(k), false, true);
  return { x: p.x + (q.x - p.x) * t + side.x * e, z: p.z + (q.z - p.z) * t + side.z * e };
};
const ALONG = [-0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1];

/* how much too near one like him comes to somebody there, in tiles: to that one, to what that one carries, foot to foot, or with what he carries himself. more: how
   much more room than that there should be */
const crowds = (o, x, z, { wide, reach, feet = [], held }) => {
  const { more = 0 } = o, dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz);
  let most = (o.wide + wide + AIR * 0.5) / TILE + more - d;
  if (d > 1.5) return over(most);
  for (const [px, pz] of o.has ?? []) most = Math.max(most, wide / TILE - Math.hypot(x - px, z - pz));
  if (!held) for (const [px, pz] of o.feet ?? []) for (const [a, b] of feet) most = Math.max(most, FOOT / TILE - Math.hypot(x + a - px, z + b - pz));
  return over(Math.max(most, (CHEST + reach(dx / d, dz / d)) / TILE + more - d));
};

/* way: the three tiles, from the one before his to the one after. him: what he is wide, where his feet are, as [x, z] from his middle in tiles, and
   reach(x, z), how far what he carries goes that way from him, if he turns with it as he should. held: for each way he may turn, where the points of that are and where his feet,
   as [x, z] from his middle in metres. walker: how wide whoever comes by is, reach(left) how far what he carries goes to either side of him, sweep all that it sweeps over
   as he walks, see clear(), and was how far he goes round somebody on the tile before that, if he does, for he does not weave more than he must.
   others: everyone else, as { x, z, wide, has, feet }, has being the points of what that one carries, [x, z] in tiles.
   Gives back where to, how far whoever comes by goes round him and where that one is k of a tile past the middle of his, how much room there is between them,
   how far past it that one is, in tiles, by when he can come back, how much room is missing in all, in tiles, how far what whoever comes by carries goes into him, in metres, and
   how bad each of the ways he may turn is */
export function berth(way, him, walker, others) {
  const { wide, reach } = him;
  const spots = way.map((t) => foothold(t.x, t.y)), [a, h, c] = spots, { x: tx, y: ty } = way[1], X = tx - CX, Z = ty - CZ;
  const d1 = unit(h.x - a.x, h.z - a.z), d2 = unit(c.x - h.x, c.z - h.z), turns = Math.abs(d1.x * d2.x + d1.z * d2.z) < 0.5;
  const near = things(tx, ty), { all: uneven, flat } = ground(tx, ty);
  // the side whoever comes by goes to: the inside of a corner, and on a straight way the other one than he does
  const inside = unit(d2.x - d1.x, d2.z - d1.z), lines = {}, { sweep = [] } = walker, { held = [] } = him, beside = others.filter((o) => o.feet && Math.hypot(o.x - h.x, o.z - h.z) < 1.5);
  // how bad it is, at that place and by that line, for each way he may turn: what he carries goes into whoever comes by, or what that one carries into his legs, or he steps on somebody's foot
  const wrongs = (x, z, at, goes) => held.map(({ points, feet }) => {
    let pokes = 0, trips = 0, steps = 0;
    at.forEach((p, i) => {
      const px = (p.x - x) * TILE, pz = (p.z - z) * TILE;
      for (const [a, b] of points) { const d = (px - a) ** 2 + (pz - b) ** 2; if (d < (walker.wide + 0.1) ** 2) pokes = Math.max(pokes, walker.wide + 0.1 - Math.sqrt(d)); }
      if (sweep.length) for (const [a, b] of feet) if ((a - px) ** 2 + (b - pz) ** 2 < FAR) trips = Math.max(trips, SHIN - clear(sweep, (a - px) / TILE, (b - pz) / TILE, goes[i]));
    });
    for (const o of beside) for (const [px, pz] of o.feet) for (const [a, b] of feet) steps = Math.max(steps, FOOT - Math.hypot(x * TILE + a - px * TILE, z * TILE + b - pz * TILE));
    return { cost: CUTS * (pokes + trips) + 3.6 * steps, short: pokes + trips + steps, trips };
  });
  // whoever stands where he goes on to makes way for him as well, by the time he is there
  const next = others.find((o) => Math.hypot(o.x - c.x, o.z - c.z) < 0.1), { was } = walker;
  const line = (side, by) => (lines[`${side.x.toFixed(2)} ${side.z.toFixed(2)} ${by}`] ??= (() => {
    const at = ALONG.map((k) => passes(spots, side, by, k)), goes = ALONG.map((k) => { const d = k < 0 ? d1 : d2, e = by * veers(1 - Math.abs(k), false, true) * -Math.sign(k); return unit(d.x + side.x * e, d.z + side.z * e); });
    let bad = 0;
    if (sweep.length) for (const o of others) if (o !== next) { let near = CHEST; at.forEach((p, i) => { near = Math.min(near, clear(sweep, o.x - p.x, o.z - p.z, goes[i])); }); bad += CUTS * (CHEST - near); }
    if (by) for (const p of at) {
      for (const o of others) if (o !== next) bad += 2 * over((o.wide + walker.wide) / TILE - Math.hypot(p.x - o.x, p.z - o.z));
      for (const [x, z, w] of near) bad += 3 * over(w + 0.12 - Math.hypot(p.x - x, p.z - z));
      if (!flat) bad += 0.25 * Math.max(0, rough(p.x, p.z, rise(p.x, p.z), 0.25) - rough(p.x - side.x * by, p.z - side.z * by, rise(p.x, p.z), 0.25));
    }
    return { at, goes, bad };
  })());
  let best = null, least = Infinity;
  for (let j = -FINE; j <= FINE; j++) for (let i = -FINE; i <= FINE; i++) {
    const x = X + i / FINE * MOST, z = Z + j / FINE * MOST, dx = x - h.x, dz = z - h.z, far = Math.hypot(dx, dz);
    // what is wrong with the place itself
    let bad = 0.3 * far + 0.02 * dz + 0.55 * uneven[(j + FINE) * (2 * FINE + 1) + i + FINE] + 0.25 * over(-(dx * d1.x + dz * d1.z));      // he does not go toward whoever is coming. And behind that one he is less in front of him in the picture
    let tightly = 0;
    for (const o of others) tightly += crowds(o, x, z, him);
    bad += 8 * tightly;
    for (const [px, pz, w] of near) bad += 8 * over(w + wide * 0.6 / TILE - Math.hypot(x - px, z - pz));
    if (bad >= least || (bad += 8 * trips(him, x, z, near)) >= least) continue;
    const left = d1.z * dx - d1.x * dz, side = turns ? inside : { x: -Math.sign(left || 1) * d1.z, z: Math.sign(left || 1) * d1.x };
    for (const by of SWERVES) {
      const { at, goes, bad: worse } = line(side, by);
      let sep = Infinity, to = h;
      for (const p of at) { const d = Math.hypot(p.x - x, p.z - z); if (d < sep) { sep = d; to = p; } }
      const w = unit(to.x - x, to.z - z), room = sep * TILE;
      const carries = walker.reach(left > 0);
      let all = bad + worse + 0.4 * by + (was ? 0.2 * Math.hypot(side.x * by - was.x, side.z * by - was.z) : 0) + 4.5 * over(wide + walker.wide + AIR - room) + 0.45 * over(reach(w.x, w.z) + carries - room);
      if (all >= least - 1e-9) continue;
      // what the one carries does not go into the other one's chest
      let cuts = 0;
      if (sweep.length) at.forEach((p, i) => { cuts = Math.max(cuts, CHEST - clear(sweep, x - p.x, z - p.z, goes[i])); });
      all += CUTS * cuts;
      if (all >= least - 1e-9) continue;
      const ways = wrongs(x, z, at, goes), way = ways.reduce((m, q) => (q.cost < m.cost ? q : m), ways[0] ?? { cost: 0, short: 0, trips: 0 });
      all += way.cost;
      if (all < least - 1e-9) { least = all; best = { x, z, side, by, sep, faces: Math.atan2(w.x, w.z), ahead: over(dx * d2.x + dz * d2.z), ways, cuts: Math.max(cuts, way.trips), short: tightly + (over(wide + walker.wide + AIR - room) + cuts + way.short) / TILE }; }
    }
  }
  return { x: best.x, z: best.z, swerve: { x: best.side.x * best.by, z: best.side.z * best.by }, passes: (k) => passes(spots, best.side, best.by, k), faces: best.faces, room: best.sep * TILE, ahead: best.ahead, short: best.short, cuts: best.cuts, ways: best.ways.map(({ cost }) => cost), bad: least };
}

/* Where there is not enough room for the two of them, whoever stands beside that moves over too. tile: his. him and walker: as above. line: the places whoever
   comes by goes through, and others: everyone else, the one who makes way in the first place where he will be by then */
export function shifts({ x: tx, y: ty }, him, walker, line, others) {
  const h = foothold(tx, ty), X = tx - CX, Z = ty - CZ, near = things(tx, ty), { all: uneven } = ground(tx, ty);
  let best = null, least = Infinity;
  for (let j = -FINE; j <= FINE; j++) for (let i = -FINE; i <= FINE; i++) {
    const x = X + i / FINE * MOST, z = Z + j / FINE * MOST;
    let bad = 0.8 * Math.hypot(x - h.x, z - h.z) + 0.55 * uneven[(j + FINE) * (2 * FINE + 1) + i + FINE];
    for (const o of others) bad += 8 * crowds(o, x, z, { ...him, held: null });
    for (const [px, pz, w] of near) bad += 8 * over(w + him.wide * 0.6 / TILE - Math.hypot(x - px, z - pz));
    if (walker.sweep) for (let i = 1; i < line.length; i++) bad += CUTS / line.length * over(CHEST - clear(walker.sweep, x - line[i].x, z - line[i].z, unit(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z)));
    for (const p of line) { if (bad >= least) break; bad += 1.6 * over((him.wide + walker.wide + AIR) / TILE - Math.hypot(p.x - x, p.z - z)); }
    if (bad < least && (bad += 8 * trips(him, x, z, near)) < least) { least = bad; best = { x, z }; }
  }
  return best;
}
