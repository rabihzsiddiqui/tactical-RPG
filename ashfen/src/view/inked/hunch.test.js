import { describe, test, expect } from "vitest";
import * as THREE from "three";
import { Rooted } from "./rooted.js";
import { Struck } from "./struck.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), LOW = 0.2, AHEAD = 0.05;
/* somebody who stands so much lower, and a little ahead, while he is worn out. worn.on: how much of him does */
const someone = (worn) => {
  const Worn = {}, push = { hip: V(AHEAD * worn.on, 1 - LOW * worn.on, 0), tip: [0, 0] };
  const feet = { still: 1, plant() {}, push: null, mark() { this.push = push; return [V(0.2, 0, 0.1), V(-0.2, 0, -0.1)]; } };
  return { key: "soldier", build: { k: 1 }, fighter: {
    feet, clips: { Worn }, root: new THREE.Object3D(), flex: null, mixer: { existingAction: () => ({ time: 1, getEffectiveWeight: () => worn.on }) },
    during: (clip) => [clip === "Worn" ? V(AHEAD, 1 - LOW, 0) : V(0, 1, 0), V(0, 1.5, 0)],
  } };
};
const line = { len: 1.6, step: 0, local: (p) => p.clone(), world: (x, y, z = 0) => V(x, y, z), rise: () => 0, room: () => 3 };

describe("a blow that begins with somebody hunched over", () => {
  test("his own: he comes up out of that as he strikes, and does not sink back into it", () => {
    const worn = { on: 1 }, he = someone(worn), body = new Rooted(line, he, -1), { feet } = he.fighter;
    body.hold();
    expect(body.hips.y).toBeCloseTo(1);      // counted from his guard
    for (const [on, y] of [[1, 1 - LOW], [0.5, 1 - LOW / 2], [0, 1], [0.7, 1]]) {
      worn.on = on; body.place({ x: 0, y: 0 }, null);
      expect(feet.push.hip.y).toBeCloseTo(y);
    }
  });
  test("one that he takes: he stays down there", () => {
    const worn = { on: 1 }, he = someone(worn), body = new Struck({}, line, he), { feet } = he.fighter;
    body.hold();
    for (const on of [1, 0.4, 1]) { worn.on = on; body.place({ x: 0, y: 0 }, null); expect(feet.push.hip.y).toBeCloseTo(1 - LOW * on); expect(feet.push.hip.x).toBeCloseTo(AHEAD * on); }
    body.place({ x: 0, y: -LOW }, null, 1, true);      // and nothing is added for one that has it in it already
    expect(feet.push.hip.y).toBeCloseTo(1 - LOW);
  });
  test("somebody who is well is not moved by any of this", () => {
    const he = someone({ on: 0 }), body = new Rooted(line, he, -1);
    body.hold(); body.place({ x: 0.1, y: -0.05 }, null);
    expect(he.fighter.feet.push.hip.toArray()).toEqual([0.1, 0.95, 0]);
  });
});
