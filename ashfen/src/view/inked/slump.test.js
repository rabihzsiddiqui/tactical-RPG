import { describe, test, expect } from "vitest";
import * as THREE from "three";
import { Slump } from "./slump.js";
import { WAYS } from "./struck.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), WORN = 0.19;
/* somebody whose hips are so much lower once he is worn out, and a line that runs the way he looks */
const someone = (key) => ({ key, build: { k: 1 }, fighter: { feet: { still: 1, plant() {} }, prop: null, during: (clip) => [clip === "Worn" ? V(0.02, 1 - WORN, 0.05) : V(0, 1, 0), V(0.2, 1.5, 0)] } });
const line = { own: (_, { x, y, z }) => V(z, y, -x) };

describe("the way down after a blow of his own", () => {
  test.each(Object.keys(WAYS))("%s: goes straight down, a little too far, and up to where he stays", (key) => {
    const set = -0.1, low = new Slump(null, line, someone(key), { from: 500, down: 170, up: 480, set }), at = V(0, 0, 0), high = [];
    for (let t = 500; t <= low.end; t += 10) high.push(low.hips(t, at).y);
    const deepest = Math.min(...high), turn = high.indexOf(deepest);
    expect(high[0]).toBeCloseTo(set);
    expect(low.hips(low.end, at).y).toBeCloseTo(-WORN);
    expect(at.x).toBeCloseTo(0.05); expect(at.z).toBeCloseTo(-0.02);
    expect(deepest).toBeLessThan(-WORN - 0.04);
    expect(deepest).toBeGreaterThan(-WORN - 0.15);      // any lower and he would be on his knees
    for (let i = 1; i < high.length; i++) expect(i <= turn ? high[i] <= high[i - 1] + 1e-6 : high[i] >= high[i - 1] - 1e-6).toBe(true);
    expect(low.much(low.from)).toBe(0);
    expect(low.much(low.from + 300)).toBe(1);      // what he holds is where he leans on it by the time he pushes himself up
  });
});
