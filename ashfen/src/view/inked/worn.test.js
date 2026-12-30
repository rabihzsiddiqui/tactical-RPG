import { describe, test, expect } from "vitest";
import { WORN, hanging, weary, wornBy } from "./worn.js";
import { WARDROBE } from "../../remake/fighter.js";

const each = Object.keys(WORN).flatMap((key) => ["map", "fight"].map((where) => [`${key}, ${where === "map" ? "on the map" : "in a fight"}`, key, where]));
const round = Array.from({ length: 200 }, (_, i) => i / 200);
/* how far forward his back is bent by all of its bones together, radians */
const bent = ({ add }, s) => { const by = add(s); return ["pelvis", "spine_01", "spine_02", "spine_03"].reduce((sum, bone) => sum + (by[bone]?.[0] ?? 0), 0); };

describe("when somebody is worn out", () => {
  test("with less than half of his life left, for as long as there is any", () => {
    for (const [hp, maxHp, worn] of [[14, 30, true], [9, 20, true], [11, 23, true], [1, 23, true], [15, 30, false], [10, 20, false], [12, 23, false], [30, 30, false], [0, 30, false]]) expect(weary({ hp, maxHp }), `${hp} of ${maxHp}`).toBe(worn);
  });
});

describe("how somebody stands who is worn out", () => {
  test("everyone has a way of his own, on the map and in a fight", () => {
    expect(Object.keys(WORN).sort()).toEqual(Object.keys(WARDROBE).sort());
    for (const [key, row] of Object.entries(WORN)) for (const where of [row, row.map]) expect(Object.keys(where.arms).sort(), key).toEqual(["l", "r"]);
    expect(new Set(Object.values(WORN).map(({ bow, arms }) => JSON.stringify([bow, arms]))).size).toBe(Object.keys(WORN).length);
  });
  test.each(each)("%s: the end of a round runs over into the next one", (_, key, where) => {
    const { add, hips, shrug } = wornBy(key, where), { long, hangs } = WORN[key], all = (s) => [...Object.values(add(s)).flat(), ...hips(s), ...shrug(s), hangs(s)];
    all(0).forEach((x, i) => expect(all(1)[i]).toBeCloseTo(x, 6));
    expect(long).toBeGreaterThan(3);
  });
  test.each(each)("%s: his head hangs no further than all the way", (_, key, where) => {
    const hangs = hanging(key), far = round.map((s) => hangs(s * WORN[key].long, +(where === "fight")));
    expect(Math.min(...far)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...far)).toBeLessThanOrEqual(1);
  });
  test.each(each)("%s: bent under it, but not as if he bowed to somebody", (_, key, where) => {
    const row = wornBy(key, where), far = round.map((s) => bent(row, s));
    expect(far.reduce((sum, x) => sum + x) / far.length).toBeGreaterThan(0.1);
    expect(Math.max(...far)).toBeLessThan(where === "map" ? 0.6 : 1);      // seen from above there would be nothing of him but his head
  });
  test.each(each)("%s: each of his arms is held in one way only, and what is in it has its edge out to one side", (_, key, where) => {
    for (const arm of Object.values(wornBy(key, where).arms)) {
      expect(["upper", "on", "stands", "haft"].filter((k) => k in arm)).toHaveLength(1);
      if (!arm.blade) continue;
      const [a, b] = [arm.blade, arm.edge].map((v) => v.map((x) => x / Math.hypot(...v))), across = a.reduce((sum, x, i) => sum + x * b[i], 0);
      expect(Math.abs(across)).toBeLessThan(0.5);
    }
  });
});
