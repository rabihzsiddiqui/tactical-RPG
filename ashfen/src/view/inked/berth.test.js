/* whoever makes way for another one, on every tile of the map and whichever
   way that one comes and goes: he stays on his own tile, there is room between
   the two of them, and he steps on nobody, into nothing, and off nothing */

import { describe, expect, it } from "vitest";
import { CLIMB, CX, CZ, MH, MW, cell, inB, lvlH, walkable } from "../../core/map.js";
import { DIRS } from "../../core/util.js";
import { berth, shifts } from "./berth.js";
import { FALLEN, WOOD, foothold, footing, rise } from "./relief.js";

const TILE = 2.2, WIDE = 0.55;       // metres
const goes = (a, b) => inB(b.x, b.y) && walkable(b.x, b.y) && Math.abs(lvlH(a.x, a.y) - lvlH(b.x, b.y)) <= CLIMB;
const steps = (t) => DIRS.map(([dx, dy]) => ({ x: t.x + dx, y: t.y + dy })).filter((b) => goes(t, b));

/* every way over every tile */
const ways = [];
for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (walkable(x, y)) {
  const here = { x, y }, next = steps(here);
  for (const from of next) for (const to of next) if (from !== to) ways.push([from, here, to]);
}
const stands = (t) => { const { x, z } = foothold(t.x, t.y); return { x, z, wide: WIDE }; };
const makes = (way, others = []) => berth(way, { wide: WIDE, reach: () => 0.8 }, { wide: WIDE, reach: () => 0.7 }, others);
const named = ([a, b, c]) => `${a.x},${a.y} ${b.x},${b.y} ${c.x},${c.y}`;
const far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

describe("berth", () => {
  const all = ways.map((way) => ({ way, name: named(way), spot: makes(way) }));

  it("keeps him on his own tile, on ground as high as before", () => {
    for (const { way: [, { x, y }], name, spot } of all) {
      expect(`${name}: ${Math.round(spot.x + CX)},${Math.round(spot.z + CZ)}`.replace("-0", "0")).toBe(`${name}: ${x},${y}`);
      expect(Math.abs(rise(spot.x, spot.z) - foothold(x, y).y), name).toBeLessThan(0.15);
    }
  });

  it("leaves room between the two of them all the way", () => {
    for (const { name, spot } of all) {
      let least = Infinity;
      for (let k = -1; k <= 1; k += 0.05) least = Math.min(least, far(spot, spot.passes(k)) * TILE);
      expect(least, name).toBeGreaterThan(0.95);
    }
  });

  it("has whoever comes by start and end where he would have anyway", () => {
    for (const { way: [a, , c], name, spot } of all) {
      expect(far(spot.passes(-1), foothold(a.x, a.y)), name).toBeLessThan(1e-9);
      expect(far(spot.passes(1), foothold(c.x, c.y)), name).toBeLessThan(1e-9);
    }
  });

  it("keeps him out of trees and off fallen rock", () => {
    for (const { way: [, { x, y }], name, spot } of all) {
      const near = [...(cell(x, y).tree ? WOOD.map(([dx, dz]) => ({ x: x + dx - CX, z: y + dz - CZ })) : []), ...FALLEN.map(([fx, fy]) => ({ x: fx - CX, z: fy - CZ }))];
      for (const p of near) expect(far(spot, p), name).toBeGreaterThan(0.14);
    }
  });

  it("keeps both of them off the brink of the river and inside the railing of a bridge", () => {
    const dry = (p, by, name) => { for (let a = 0; a < 16; a++) expect(footing(p.x + by * Math.sin(a * Math.PI / 8), p.z + by * Math.cos(a * Math.PI / 8)), name).toBeGreaterThan(-0.05); };
    for (const { name, spot } of all) {
      dry(spot, 0.14, name);
      for (let k = -1; k <= 1; k += 0.1) dry(spot.passes(k), 0.1, name);
    }
  });

  it("steps on nobody, however many stand round him", () => {
    for (const way of ways) {
      const [from, here, to] = way, others = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const t = { x: here.x + dx, y: here.y + dy };
        if ((dx || dy) && inB(t.x, t.y) && walkable(t.x, t.y) && ![from, to].some((q) => q.x === t.x && q.y === t.y)) others.push(stands(t));
      }
      const spot = makes(way, others);
      for (const o of others) expect(far(spot, o) * TILE, named(way)).toBeGreaterThan(2 * WIDE);
    }
  });

  /* three broad ones side by side on a bridge, which is two tiles wide */
  it("has whoever stands beside him on a bridge move over, and stay on it", () => {
    const wide = 0.75, him = { wide, reach: () => 0.8 }, walker = { wide, reach: () => 0.9 }, over = ways.filter(([a, b, c]) => cell(b.x, b.y).bridge && a.x === b.x && c.x === b.x);
    expect(over.length).toBeGreaterThan(0);
    for (const way of over) {
      const [, here] = way, side = [-1, 1].map((d) => ({ x: here.x + d, y: here.y })).find((t) => cell(t.x, t.y).bridge), beside = { ...stands(side), wide };
      const tight = berth(way, him, walker, [beside]), name = named(way);
      expect(tight.short, name).toBeGreaterThan(0.02);
      const to = shifts(side, him, walker, [-0.8, -0.4, 0, 0.4, 0.8].map(tight.passes), [{ x: tight.x, z: tight.z, wide, more: tight.short }]), roomy = berth(way, him, walker, [{ ...beside, ...to }]);
      expect(Math.round(to.x + CX), name).toBe(side.x);
      expect(footing(to.x + 0.1, to.z), name).toBeGreaterThan(-0.05);
      expect(footing(to.x - 0.1, to.z), name).toBeGreaterThan(-0.05);
      expect(roomy.short, name).toBeLessThan(tight.short);
      expect(roomy.room, name).toBeGreaterThan(tight.room - 0.01);
    }
  });
});
