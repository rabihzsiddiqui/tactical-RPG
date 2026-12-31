import { describe, test, expect } from "vitest";
import { LIMP, limpBy, steps, when } from "./limp.js";
import { WARDROBE } from "../../remake/fighter.js";

const keys = Object.keys(LIMP), each = keys.flatMap((key) => ["map", "fight"].map((where) => [`${key}, ${where === "map" ? "on the map" : "in a fight"}`, key, where]));
const round = Array.from({ length: 200 }, (_, i) => i / 200), mean = (list) => list.reduce((sum, x) => sum + x, 0) / list.length;
/* when his hurt foot comes down, and when the good one does, in his steps */
const falls = (key) => (LIMP[key].hurt === "l" ? [0, 0.5] : [0.5, 1]);

describe("how somebody walks who has little life left in him", () => {
  test("everyone has a limp of his own", () => {
    expect(keys.sort()).toEqual(Object.keys(WARDROBE).sort());
    expect(new Set(Object.values(LIMP).map(({ arms }) => JSON.stringify(arms))).size).toBe(keys.length);
  });
  test.each(keys)("%s: is off the hurt leg sooner than off the good one, and a round is still a round", (key) => {
    const [hurt, good] = falls(key), at = steps(key);
    expect(when(key, good) - when(key, hurt)).toBeLessThan(0.44);
    expect(at(0)).toBeCloseTo(0, 6); expect(at(1)).toBeCloseTo(1, 6);
    round.forEach((u) => expect(at(u + 0.005)).toBeGreaterThan(at(u)));      // and never goes backwards
  });
  test.each(keys)("%s: is as far in his steps as he should be when he is told when that is", (key) => {
    for (const step of [0, 0.13, 0.5, 0.78, 0.99, 1.3, 7.5]) expect(steps(key)(when(key, step) % 1)).toBeCloseTo(step % 1, 4);
  });
  test.each(each)("%s: goes down on the hurt leg, once in a round", (_, key, where) => {
    const { hips } = limpBy(key, where), high = round.map((s) => hips(s)[2]), low = round[high.indexOf(Math.min(...high))], [hurt] = falls(key);
    expect(Math.max(...high) - Math.min(...high)).toBeGreaterThan(where === "map" ? 0.1 : 0.03);      // from up there he is small
    expect(low - hurt).toBeGreaterThan(0); expect(low - hurt).toBeLessThan(0.3);
  });
  test.each(each)("%s: the end of a round runs over into the next one", (_, key, where) => {
    const { add, hips, feet } = limpBy(key, where), all = (s) => [...Object.values(add(s)).flat(), ...hips(s), ...Object.values(feet).flatMap((f) => f(s))];
    all(0).forEach((x, i) => expect(all(1)[i]).toBeCloseTo(x, 6));
  });
});

describe("and he can still fight", () => {
  test.each(each)("%s: his eyes are on the enemy, however bent he is", (_, key, where) => {
    const { add } = limpBy(key, where), nod = round.map((s) => Object.entries(add(s)).reduce((sum, [bone, [by]]) => (/^(pelvis|spine|neck)/.test(bone) ? sum + by : sum), 0));
    expect(Math.abs(mean(nod))).toBeLessThan(0.12);
    expect(Math.max(...nod)).toBeLessThan(0.25);
  });
  test.each(each)("%s: what he fights with does not hang down, and is held in one way only, with its edge out to one side", (_, key, where) => {
    const arms = Object.values(limpBy(key, where).arms), armed = arms.filter((arm) => arm.blade);
    expect(armed).toHaveLength(1);
    for (const arm of arms) expect(["upper", "on", "haft"].filter((k) => k in arm)).toHaveLength(1);
    const [a, b] = [armed[0].blade, armed[0].edge].map((v) => v.map((x) => x / Math.hypot(...v)));
    expect(a[1]).toBeGreaterThan(0);
    expect(Math.abs(a.reduce((sum, x, i) => sum + x * b[i], 0))).toBeLessThan(0.5);
  });
});
