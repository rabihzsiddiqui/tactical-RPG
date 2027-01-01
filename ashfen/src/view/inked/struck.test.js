import { describe, test, expect } from "vitest";
import { WAYS } from "./struck.js";
import { WARDROBE } from "../../remake/fighter.js";

describe("the blow that leaves somebody worn out", () => {
  test("everyone has a way of his own to take it", () => {
    expect(Object.keys(WAYS).sort()).toEqual(Object.keys(WARDROBE).sort());
    expect(new Set(Object.values(WAYS).map(({ gives }) => JSON.stringify(gives))).size).toBe(Object.keys(WAYS).length);
  });
  test.each(Object.entries(WAYS))("%s: his knees give, he goes back a step, and he is there before the camera leaves", (_, { gives }) => {
    const { round = [0, 0], sink, goes, ms } = gives;
    expect(round).toHaveLength(2);
    expect(sink).toBeGreaterThan(0);
    expect(sink).toBeLessThan(0.3);      // any lower and it looks as if he knelt to the one who struck him
    expect(goes).toBeGreaterThan(0);
    expect(ms).toBeGreaterThan(300);
    expect(ms).toBeLessThan(2000);
  });
});
