import { describe, expect, it } from "vitest";
import { createBar } from "./bars.js";
import { HP_BAR_W } from "../meshes.js";

describe("the health bars on the map", () => {
  it("are as full as somebody is at once, after a blow, another one and a heal", () => {
    const bar = createBar("enemy"), { uniforms } = bar.group.material;
    for (const hp of [1, 0.7, 0.05, 0.9]) { bar.fill.scale.x = HP_BAR_W * hp; expect(uniforms.uHp.value).toBeCloseTo(hp); }
    expect(Object.keys(uniforms)).toEqual(["uHp", "uLight", "uDeep"]);      // nothing else that could still show what they had
  });
});
