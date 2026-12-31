import { describe, test, expect } from "vitest";
import { cloth, footing, highest } from "./relief.js";

/* What somebody holds is only looked at more closely where it is lower than that, so if it was too low anywhere a sword would go into the ground there */
describe("the highest the ground is near a point", () => {
  test("nothing near there is higher, on the whole map and past its edges", () => {
    const over = [], EDGE = 0.04 / 2.2;      // as far as feet.js looks round a point, see EDGE there
    for (let X = -7; X < 7; X += 0.0431) for (let Z = -6; Z < 6; Z += 0.0437) {
      const top = highest(X, Z);
      if (cloth(X, Z) > top || footing(X, Z) > top || footing(X + EDGE, Z + EDGE) > top || footing(X - EDGE, Z - EDGE) > top || footing(X + EDGE, Z - EDGE) > top || footing(X - EDGE, Z + EDGE) > top) over.push([X, Z]);
    }
    expect(over).toEqual([]);
  });
  test("and it is no higher than it has to be: on level ground it is the ground", () => {
    expect(highest(-4, 2) - cloth(-4, 2)).toBeLessThan(0.01);
  });
});
