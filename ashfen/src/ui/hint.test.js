import { describe, test, expect } from "vitest";
import { reachTiles } from "../core/path.js";
import { hintFor } from "./hint.js";

/* on map row 5 x=4..7 are all Plain, so with 3 steps and a sword he reaches x=8 */
const unit = (over = {}) => ({ id: "u", team: "player", x: 4, y: 5, hp: 20, maxHp: 20, mov: 3, weaponKey: "ironSword", acted: false, ...over });
const picked = (u, ...others) => {
  const units = [u, ...others];
  return hintFor({ status: "playing", phase: "player", units, sel: { id: u.id, mode: "move", ...reachTiles(u, units) } });
};

describe("the hint for a unit that is picked", () => {
  test("names the enemy as well as the tiles", () => {
    expect(picked(unit(), unit({ id: "e", team: "enemy", x: 8 }))).toBe("Tap blue to move, or an enemy to attack.");
  });

  test("but not if none can be reached this turn", () => {
    expect(picked(unit(), unit({ id: "e", team: "enemy", x: 9 }))).toBe("Tap blue to move.");
    expect(picked(unit(), unit({ id: "e", team: "enemy", x: 6, hp: 0 }))).toBe("Tap blue to move.");
  });

  test("a healer is sent to whoever is hurt", () => {
    const healer = unit({ weaponKey: "heal" }), foe = unit({ id: "e", team: "enemy", x: 8 });
    expect(picked(healer, foe, unit({ id: "a", x: 7, hp: 5 }))).toBe("Tap blue to move, or an ally to heal.");
    expect(picked(healer, foe, unit({ id: "a", x: 7 }))).toBe("Tap blue to move.");
  });
});
