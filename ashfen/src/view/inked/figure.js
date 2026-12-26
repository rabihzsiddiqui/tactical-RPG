/* a unit on the board, for scene.js: the same handful of fields a voxel
   unit's view has, with one of the remake's figures behind them.

   scene.js moves `root` about in tiles, as it does for every unit. The
   figure is made in metres and lives beside the board in the scene, so it
   follows that marker, scaled up. A blow carries the figure away from its
   marker for a moment; that is `shift`, in metres, and moves.js owns it. */

import * as THREE from "three";
import { Fighter } from "../../remake/fighter.js";
import { Proportions } from "./proportions.js";

export const TILE = 2.2;          // metres to a tile
const GAIT = { kaelen: { clip: "Jog_Fwd_Loop", speed: 1.35 }, garrick: { clip: "Walk_Loop", speed: 2 } };

export class Figure {
  constructor(kit, key) {
    this.key = key;
    this.fighter = new Fighter(kit, key);
    this.build = new Proportions(this.fighter);
    this.root = new THREE.Group(); // the marker, in tiles
    this.group = this.fighter.group;
    this.shift = new THREE.Vector3();
    this.gait = "idle";
    this.busy = false;             // a blow or a fall has the body, so leave its clips alone
    this.fallen = false;
    this.mats = [];                // what scene.js would tint or fade. Nothing does, here
    this.haze = { value: new THREE.Vector3() };
    this.veil = 1;
    /* scene.js also swings the limbs of a voxel body from here. A figure has
       clips for that, so these are only something for it to turn */
    this.parts = Object.fromEntries(["legL", "legR", "armL", "armR", "weapon", "body"].map((n) => [n, new THREE.Object3D()]));
  }

  /* back to a living unit on its tile, for a new battle */
  reset() {
    const { fighter: f } = this;
    f.feet.push = null; f.pose = { on: 0 }; f.flash(0, 0, 0);
    f.mixer.stopAllAction(); f.now = null; f.restless = "Stance";
    this.gait = "idle"; this.busy = this.fallen = false; this.shift.set(0, 0, 0);
    this.build.to(0);
    f.idle(0); f.mixer.update(0.4);
    this.place();
    f.settle();
  }

  place() {
    const { root } = this.fighter;
    root.position.copy(this.root.position).multiplyScalar(TILE).add(this.shift);
    root.rotation.y = this.root.rotation.y;
  }

  /* walking or standing, by the state scene.js keeps */
  walk(on) {
    const gait = on ? "walk" : "idle", { fighter: f } = this;
    if (gait === this.gait || this.busy || this.fallen) return;
    this.gait = gait;
    if (on) f.play(GAIT[this.key].clip, { loop: true, speed: GAIT[this.key].speed, fade: 0.14 });
    else f.idle(0.24);
  }

  step(dt) {
    this.place();
    this.fighter.step(dt);
  }
}
