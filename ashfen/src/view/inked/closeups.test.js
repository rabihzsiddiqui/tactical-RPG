import { describe, test, expect } from "vitest";
import * as THREE from "three";
import { CLOSE } from "./closeups.js";
import { WARDROBE } from "../../remake/fighter.js";

const angle = (a, b) => new THREE.Vector3(...a).angleTo(new THREE.Vector3(...b)) * 180 / Math.PI;
const each = Object.entries(CLOSE).flatMap(([key, sides]) => Object.entries(sides).map(([side, L]) => [`${key} from the ${side}`, L]));

describe("the moment before a critical blow", () => {
  test("everyone who can strike has a picture of his own, from either side", () => {
    expect(Object.keys(CLOSE).sort()).toEqual(Object.keys(WARDROBE).filter((k) => k !== "mira").sort());      // she only heals
    for (const sides of Object.values(CLOSE)) expect(Object.keys(sides).sort()).toEqual(["left", "right"]);
  });
  test.each(each)("%s: a weapon is held by its haft, with its edge out to one side of that", (_, L) => {
    for (const arm of [L.r, L.l]) if (arm?.blade) expect(Math.abs(angle(arm.blade, arm.edge) - 90)).toBeLessThan(45);
  });
  test.each(each)("%s: his face is towards us, and the lens near enough for it to stand out from what is behind", (_, L) => {
    expect(Math.abs(L.head[0])).toBeLessThan(0.6);
    expect(L.lens[1]).toBeLessThan(1.4);
  });
});
