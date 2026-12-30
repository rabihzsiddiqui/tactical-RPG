import { beforeEach, describe, test, expect, vi } from "vitest";
import { FINISH, Finish } from "./finish.js";

const kept = new Map();
vi.stubGlobal("localStorage", { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) });
let touch = false;
vi.stubGlobal("matchMedia", () => ({ matches: touch }));
beforeEach(() => { kept.clear(); touch = false; });

/* so many frames, and every level they were drawn at, one after the other. ms: how long each takes, or by level. soonest: and how long without the drawing */
const run = (f, n, ms, { calm = true, soonest = 16.7 } = {}) => {
  const seen = [f.now.level];
  for (let i = 0; i < n; i++) if (f.count(typeof ms === "function" ? ms(i) : ms[f.now.level] ?? ms, calm, soonest)) seen.push(f.now.level);
  return seen;
};
/* a machine whose code takes so long for a picture, and whose card so long at each level. They work side by side */
const machine = (code, card) => { const drawn = []; return Object.assign(async ({ level }) => { drawn.push(level); return Math.max(code, card[level]); }, { drawn }); };

describe("Auto", () => {
  test("starts high, and in the middle on a phone", () => {
    expect(new Finish().now.level).toBe("High");
    touch = true;
    expect(new Finish().now.level).toBe("Medium");
  });
  test("leaves a machine alone that keeps up, a hitch now and then included", () => {
    expect(run(new Finish(), 2000, (i) => (i % 10 ? 16.7 : 50))).toEqual(["High"]);
  });
  test("goes down while that makes it faster, for this visit", () => {
    const f = new Finish();
    expect(run(f, 2000, { High: 40, Medium: 25, Low: 16.7 })).toEqual(["High", "Medium", "Low"]);
    expect(new Finish().now.level).toBe("High");
  });
  test("is never less than Low", () => {
    const f = new Finish();
    run(f, 5000, { High: 200, Medium: 120, Low: 70 });
    expect(f.now).toEqual({ ...FINISH.Low, level: "Low" });
  });
  test("does not even try a lower one where the code alone takes that long", () => {
    touch = true;
    expect(run(new Finish(), 5000, 33.3, { soonest: 33.3 })).toEqual(["Medium"]);
    expect(run(new Finish(), 5000, 27, { soonest: 25 })).toEqual(["Medium"]);
  });
  test("goes back up when a lower one is no faster, and does not try again on the next visit", () => {
    touch = true;
    expect(run(new Finish(), 5000, 25)).toEqual(["Medium", "Low", "Medium"]);
    expect(run(new Finish(), 5000, 25)).toEqual(["Medium"]);
  });
  test("a little faster is not worth it", () => {
    touch = true;
    expect(run(new Finish(), 5000, { Medium: 25, Low: 21 })).toEqual(["Medium", "Low", "Medium"]);
  });
  test("is not led astray by one slow stretch, or by a long wait in one", () => {
    touch = true;
    expect(run(new Finish(), 600, (i) => (i < 60 ? 33 : 16.7))).toEqual(["Medium"]);
    expect(run(new Finish(), 600, (i) => (i === 100 ? 5000 : 25))).toEqual(["Medium", "Low", "Medium"]);
  });
  test("goes by the map while nobody moves, and by nothing else", () => {
    expect(run(new Finish(), 500, 40, { calm: false })).toEqual(["High"]);
  });
  test("stops trying as soon as somebody does", () => {
    const f = new Finish(), ms = { High: 40, Medium: 16.7 };
    expect(run(f, 130, ms)).toEqual(["High", "Medium"]);
    expect(run(f, 1, ms, { calm: false })).toEqual(["Medium", "High"]);
    expect(run(f, 1000, ms)).toEqual(["High", "Medium"]);
  });
  test("keeps to what the player chose, and does not count it for a try of its own", () => {
    const f = new Finish();
    run(f, 130, 40);
    expect(f.now.level).toBe("Medium");
    f.choose("Low");
    expect(run(f, 1000, 50)).toEqual(["Low"]);
    f.choose("Auto");
    expect(f.now.level).toBe("High");
  });
});

describe("Optimize first", () => {
  test("takes the finest that is quick enough", async () => {
    const f = new Finish(), fast = machine(9, { High: 12, Medium: 7, Low: 4 });
    await f.measure(fast, "800x600");
    expect(f.now.level).toBe("High");
    expect(fast.drawn).toEqual(["High"]);
    await f.measure(machine(9, { High: 24, Medium: 14, Low: 8 }), "800x600");
    expect(f.now.level).toBe("Medium");
  });
  test("stays with the finest where it is the code that is slow", async () => {
    touch = true;
    const f = new Finish();
    await f.measure(machine(26, { High: 20, Medium: 12, Low: 7 }), "800x600", 1);
    expect(f.now.level).toBe("Medium");
    expect(run(f, 1000, 30)).toEqual(["Medium"]);      // and knows it from then on
    expect(run(new Finish(), 1000, 30)).toEqual(["Medium"]);
  });
  test("takes Low where the card is slow, and nothing less", async () => {
    const f = new Finish();
    await f.measure(machine(12, { High: 160, Medium: 90, Low: 50 }), "800x600");
    expect(f.now).toEqual({ ...FINISH.Low, level: "Low" });
  });
  test("does not hold it against a level that it was drawn first", async () => {
    const slow = machine(20, { Medium: 12, Low: 7 });
    let n = 0;
    const f = new Finish();
    await f.measure(async (row) => (await slow(row)) * (n++ ? 1 : 1.6), "800x600", 1);
    expect(f.now.level).toBe("Medium");
  });
  test("is remembered, with the window it was done for", async () => {
    const f = new Finish();
    expect(f.tried("800x600")).toBe(false);
    await f.measure(machine(10, { High: 40, Medium: 25, Low: 14 }), "800x600");
    const next = new Finish();
    expect(next.now.level).toBe("Low");
    expect(next.tried("800x600")).toBe(true);
    expect(next.tried("600x800")).toBe(false);
  });
});
