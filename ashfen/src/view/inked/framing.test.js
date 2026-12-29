/* whether both who fight are whole in the picture, over the panel, in every
   sort of window and from every side the shots of exchange.js look from */

import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { Framing } from "./framing.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = 0.075;                    // HUD_ROOM in exchange.js

/* where a point is in the picture, 0 to 1 from the left and from the top */
function seen(framing, from, dist, fov, aspect, point) {
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 100);
  camera.position.copy(framing.at).addScaledVector(from, dist);
  camera.lookAt(framing.at);
  camera.setViewOffset(aspect * 1000, 1000, 0, UP * 1000, aspect * 1000, 1000);
  camera.updateMatrixWorld();
  const p = point.clone().project(camera);
  return { x: p.x * 0.5 + 0.5, y: 0.5 - p.y * 0.5 };
}

describe("Framing", () => {
  const windows = [["phone", 412 / 900, 0.86, 45], ["fold", 4 / 3, 0.88, 32], ["wide", 16 / 9, 0.88, 30]];
  const pairs = [["face to face", 2.95, 0], ["on steps", 3.6, 0.6], ["two tiles off", 9.2, 0]];
  for (const [window, aspect, foot, fov] of windows) for (const [pair, apart, climb] of pairs) for (const yaw of [0, -0.6, -1.2, 0.9]) {
    it(`${window}, ${pair}, from ${yaw}`, () => {
      const framing = new Framing(), from = V(Math.sin(yaw) * Math.cos(0.12), Math.sin(0.12), Math.cos(yaw) * Math.cos(0.12));
      const who = [-1, 1].map((s) => { const floor = 1 + s * climb / 2; return { floor, hips: V(s * apart / 2, floor + 0.95, 0) }; });
      const lens = { fov, aspect, room: 0.6, legs: 0, foot, up: UP };
      const first = framing.aim(who, from, { ...lens, dt: 0.016 });
      let dist = first;
      for (let i = 0; i < 90; i++) dist = framing.aim(who, from, { ...lens, dt: 0.016 });
      expect(Math.abs(dist - first)).toBeLessThan(first * 0.03);      // it is where it should be from the first
      for (const { floor, hips } of who) for (const y of [floor, floor + 1.85]) {
        const at = seen(framing, from, dist, fov, aspect, V(hips.x, y, hips.z));
        expect(at.x).toBeGreaterThan(0.02); expect(at.x).toBeLessThan(0.98);
        expect(at.y).toBeGreaterThan(0); expect(at.y).toBeLessThan(foot + 0.03);
      }
    });
  }

  it("jumps in on a blow and is back soon after", () => {
    const framing = new Framing(), from = V(0, 0, 1), who = [V(-1, 1, 0), V(1, 1, 0)].map((hips) => ({ hips, floor: 0 })), lens = { fov: 30, aspect: 1.6, room: 0.6, legs: 0, foot: 0.88, up: UP, dt: 0.016 };
    const far = framing.aim(who, from, lens);
    framing.punch(1);
    expect(framing.aim(who, from, lens)).toBeLessThan(far * 0.88);
    for (let i = 0; i < 90; i++) framing.aim(who, from, lens);
    expect(framing.aim(who, from, lens)).toBeCloseTo(far, 1);
  });
});
