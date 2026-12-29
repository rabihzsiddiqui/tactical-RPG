import { describe, expect, it } from "vitest";
import { createBar } from "./bars.js";
import { HP_BAR_W } from "../meshes.js";

/* how long the pale part of a bar can be seen after a blow, in ms, at 60 pictures a second */
const drains = (from, to) => {
  const bar = createBar("enemy"), { uHp, uWas } = bar.group.material.uniforms, step = 1000 / 60;
  bar.fill.scale.x = HP_BAR_W * from; for (let i = 0; i < 60; i++) bar.step(step / 1000);
  bar.fill.scale.x = HP_BAR_W * to;
  let ms = 0; while (uWas.value > uHp.value && ms < 5000) { bar.step(step / 1000); ms += step; }
  return { ms, was: uWas.value, hp: uHp.value };
};

describe("the health bars on the map", () => {
  it("have run down within a sixth of a second or so, however much a blow took", () => {
    for (const [from, to] of [[1, 0.95], [1, 0.4], [0.6, 0.001]]) {
      const { ms, was, hp } = drains(from, to);
      expect(ms).toBeLessThan(184); expect(ms).toBeGreaterThan(100); expect(was).toBe(hp);
    }
  });
  it("show a second blow on top of the first", () => {
    const bar = createBar("player"), { uWas } = bar.group.material.uniforms;
    bar.fill.scale.x = HP_BAR_W * 0.7; bar.step(0.03); expect(uWas.value).toBe(1);
    bar.fill.scale.x = HP_BAR_W * 0.4; bar.step(0.03); expect(uWas.value).toBe(1);
    bar.step(0.3); expect(uWas.value).toBeCloseTo(0.4);
  });
});
