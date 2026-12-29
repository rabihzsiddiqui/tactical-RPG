import { describe, it, expect } from "vitest";
import { seeded, splash } from "./toll.js";

describe("the blood off a blow", () => {
  const right = splash(4, 60, 40, 13, 0), far = (s, on) => { const q = s.tongues.filter((t) => Math.cos(t.a) > 0.3 === on && Math.abs(Math.cos(t.a)) > 0.3); return q.reduce((sum, t) => sum + t.far, 0) / q.length; };

  it("is the same every time for the same number", () => {
    expect(splash(4, 60, 40, 13, 0)).toEqual(right);
    expect(splash(5, 60, 40, 13, 0)).not.toEqual(right);
  });

  it("flies the way the blow went, whatever its chance", () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = splash(seed, 60, 40, 13, 0);
      expect(far(s, true)).toBeGreaterThan(far(s, false));
      expect(s.loose.reduce((sum, q) => sum + Math.cos(q.a), 0)).toBeGreaterThan(0);
    }
  });

  it("goes round in order, so that its edge never crosses itself", () => {
    for (let seed = 1; seed < 40; seed++) {
      const { tongues } = splash(seed, 60, 40, 17, 2);
      for (let i = 1; i < tongues.length; i++) expect(tongues[i].a).toBeGreaterThan(tongues[i - 1].a);
      for (const t of tongues) expect(t.far).toBeGreaterThan(0.17);
    }
  });

  it("draws its chance evenly from 0 to 1", () => {
    const r = seeded(9), all = Array.from({ length: 4000 }, r);
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0); expect(Math.max(...all)).toBeLessThan(1);
    expect(all.reduce((a, b) => a + b) / all.length).toBeCloseTo(0.5, 1);
  });
});
