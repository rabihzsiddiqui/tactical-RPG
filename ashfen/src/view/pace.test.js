import { describe, expect, it } from "vitest";
import { createPace } from "./pace.js";

/* a screen with so many beats a second, and a machine that takes cost(k) milliseconds for its k-th picture. Gives back the waits between pictures */
function run(rate, cost, least = 0, seconds = 20, shaky = 0) {
  const pace = createPace(least), beat = 1000 / rate, waits = [];
  let now = 0, drawn = 0, k = 0, n = 0;
  while (now < seconds * 1000) {
    let busy = 0;
    if (pace.due(now + shaky * Math.sin(n++ * 2.4))) { waits.push(now - drawn); drawn = now; busy = cost(k++); }
    now = Math.max(1, Math.ceil(busy / beat - 1e-6)) * beat + now;
  }
  return { waits, pace };
}
const share = (waits, ms) => waits.filter((w) => Math.abs(w - ms) < 0.5).length / waits.length;
const settled = (waits) => waits.slice(waits.length >> 1);

describe("pace", () => {
  it("draws on every beat of a 60 Hz screen", () => {
    expect(share(settled(run(60, () => 5).waits), 1000 / 60)).toBe(1);
  });
  it("does not halve a 60 Hz screen when pictures come late", () => {
    const { waits } = run(60, (k) => (k % 2 ? 20 : 10));
    expect(share(settled(waits), 1000 / 60)).toBeGreaterThan(0.45);
  });
  it("keeps to half of a 120 Hz screen on a phone", () => {
    expect(share(settled(run(120, () => 5, 9.5).waits), 1000 / 60)).toBe(1);
  });
  it("draws on every beat of a 90 Hz phone", () => {
    expect(share(settled(run(90, () => 5, 9.5).waits), 1000 / 90)).toBe(1);
  });
  it("draws on every beat of a 144 Hz screen when the machine keeps up", () => {
    expect(share(settled(run(144, () => 4, 5.5).waits), 1000 / 144)).toBe(1);
  });
  it("draws on every other beat of a 240 Hz screen", () => {
    expect(share(settled(run(240, () => 3, 5.5).waits), 1000 / 120)).toBe(1);
  });
  it("evens out a machine that misses every third beat of a 144 Hz screen", () => {
    const { waits } = run(144, (k) => (k % 3 ? 5 : 9), 5.5, 60);
    expect(share(settled(waits), 1000 / 72)).toBeGreaterThan(0.9);
  });
  it("does the same when the browser's clock is not quite even", () => {
    const { waits } = run(144, (k) => (k % 3 ? 5 : 9), 5.5, 60, 0.8);
    expect(share(settled(waits), 1000 / 72)).toBeGreaterThan(0.9);
  });
  it("goes back to the quick beat when it can", () => {
    const { waits } = run(144, (k) => (k < 600 && k % 3 === 0 ? 9 : 4), 5.5, 40);
    expect(share(waits.slice(-500), 1000 / 144)).toBe(1);
  });
  it("knows how soon a picture could come if there were nothing to draw", () => {
    const phone = run(120, () => 5, 9.5).pace;
    expect(phone.soonest(5)).toBeCloseTo(1000 / 60);
    expect(phone.soonest(15)).toBeCloseTo(3000 / 120);
    expect(run(60, () => 5).pace.soonest(15)).toBeCloseTo(2000 / 60);
    expect(createPace(0).soonest(5)).toBeCloseTo(1000 / 60);      // before it knows the screen
    expect(run(20, () => 5).pace.soonest(5)).toBeCloseTo(1000 / 60);      // or where the drawing is so slow that the browser asks for fewer
  });
  it("knows the rate of the screen", () => {
    expect(run(165, (k) => (k % 2 ? 4 : 8), 5.5).pace.rate).toBe(165);
  });
});
