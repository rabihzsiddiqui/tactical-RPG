import { beforeEach, describe, test, expect, vi } from "vitest";
import { Finish } from "./finish.js";

const kept = new Map();
vi.stubGlobal("localStorage", { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) });
let touch = false;
vi.stubGlobal("matchMedia", () => ({ matches: touch }));
beforeEach(() => { kept.clear(); touch = false; });

const run = (f, n, ms, calm = true) => { let changes = 0; for (let i = 0; i < n; i++) if (f.count(typeof ms === "function" ? ms(f, i) : ms, calm)) changes++; return changes; };

describe("how finely it is drawn", () => {
  test("starts high, and in the middle on a phone", () => {
    expect(new Finish().now.level).toBe("High");
    touch = true;
    expect(new Finish().now.level).toBe("Medium");
  });
  test("leaves a machine alone that keeps up, a hitch now and then included", () => {
    const f = new Finish();
    expect(run(f, 2000, (_, i) => (i % 10 ? 16.7 : 50))).toBe(0);
  });
  test("goes down until it keeps up, and remembers where that was", () => {
    const f = new Finish();
    run(f, 2000, (g) => (g.now.level === "Low" ? 16.7 : 25));
    expect(f.now).toMatchObject({ level: "Low", scale: 1 });
    expect(new Finish().now).toMatchObject({ level: "Low", scale: 1 });
  });
  test("does not change in the middle of the camera's fall", () => {
    expect(run(new Finish(), 500, 40, false)).toBe(0);
  });
  test("goes back up when drawing less did not help", () => {
    const f = new Finish();
    run(f, 3000, 33.3);
    expect(f.now).toMatchObject({ level: "High", scale: 1 });
    expect(run(f, 1000, 33.3)).toBe(0);
  });
  test("keeps to what the player chose", () => {
    const f = new Finish();
    f.choose("Medium");
    expect(run(f, 1000, 50)).toBe(0);
    expect(f.now.level).toBe("Medium");
  });
  test("takes the finest level a fight can be drawn at in time", async () => {
    const f = new Finish();
    await f.measure(async (row) => ({ High: 22, Medium: 13, Low: 8 })[row.level]);
    expect(f.now.level).toBe("Medium");
    await f.measure(async () => 24);
    expect(f.now).toMatchObject({ level: "Low", scale: 0.64 });
    await f.measure(async () => 5);
    expect(f.now.level).toBe("High");
  });
});
