import { describe, it, expect } from "vitest";
import { hearth, plot, PYRE_MS, through } from "./pyre.js";

const BEAT = 1000 / 60;

describe("how the fire goes through the letters", () => {
  it("leaves them whole long enough to be read, and nothing of them at the end", () => {
    for (let t = 0; t <= 420; t += 10) expect(through(t)).toBeLessThanOrEqual(0);
    expect(through(920)).toBeGreaterThan(1); expect(PYRE_MS).toBeGreaterThan(920);
  });

  it("never goes back", () => {
    for (let t = 0; t < PYRE_MS; t += 5) expect(through(t + 5)).toBeGreaterThanOrEqual(through(t));
  });
});

describe("the fire on a number", () => {
  /* two upright bars for a number, burnt from below, and the fire on them picture by picture */
  function burn({ crit = false, way = 1, by = [0, 0] } = {}) {
    const wide = crit ? 70 : 42, high = crit ? 35 : 27, grid = plot(wide, crit), { W, H, x, y } = grid, lit = Uint8Array.from({ length: W * H }, (_, n) => { const a = Math.abs(x(n % W)); return a > 3 && a < wide / 2 && Math.abs(y((n / W) | 0)) < high / 2; });
    const { show, step } = hearth(grid, lit, (_, y) => 0.5 - y / high, { wide, high, way, by }), seen = [];
    for (let t = BEAT; t < PYRE_MS + 150; t += BEAT) { step(t, through(t - 150)); seen.push(show.slice()); }
    return { ...grid, high, seen };
  }
  const chances = Array.from({ length: 12 }, (_, i) => [(i * 7.3) % 60, (i * 23.9) % 60]), most = (all) => all.reduce((a, b) => Math.max(a, b), 0);

  it("is the same every time for the same number", () => {
    expect(burn({ by: chances[3] }).seen[30]).toEqual(burn({ by: chances[3] }).seen[30]);
    expect(burn({ by: chances[3] }).seen[30]).not.toEqual(burn({ by: chances[4] }).seen[30]);
  });

  it("leans the way the blow went", () => {
    for (const by of chances) {
      const [right, left] = [1, -1].map((way) => { const { seen, W, x, y, high } = burn({ way, by }); let sum = 0, all = 0; seen[10].forEach((h, n) => { if (y((n / W) | 0) < -high / 2) { sum += h * x(n % W); all += h; } }); return sum / all; });
      expect(right - left).toBeGreaterThan(3);
    }
  });

  it("stands well above the letters while they can be read", () => {
    for (const by of chances) for (const crit of [false, true]) {
      const { seen, W, y, high } = burn({ by, crit });
      for (let i = 12; i < 34; i++) { let top = 0; seen[i].forEach((h, n) => { if (h > 0.2) top = Math.min(top, y((n / W) | 0)); }); expect(top).toBeLessThan(-high / 2 - 18); }
    }
  });

  it("is never cut off by the edge of its picture", () => {
    for (const by of chances) for (const crit of [false, true]) for (const way of [1, -1]) {
      const { seen, W, H } = burn({ by, crit, way }); let edge = 0;
      for (const s of seen) { for (let i = 0; i < W; i++) edge = Math.max(edge, s[W + i], s[(H - 2) * W + i]); for (let j = 0; j < H; j++) edge = Math.max(edge, s[j * W + 1], s[j * W + W - 2]); }
      expect(edge).toBe(0);
    }
  });

  it("is out before the number is taken away", () => {
    for (const by of chances) for (const crit of [false, true]) { const { seen } = burn({ by, crit }); expect(most(seen[20])).toBeGreaterThan(0.6); expect(most(seen.at(-1))).toBeLessThan(0.1); }
  });
});
