/* a unit on the board, for scene.js: the same handful of fields a voxel
   unit's view has, with one of the remake's figures behind them.

   scene.js moves `root` about in tiles, as it does for every unit. The
   figure is made in metres and lives beside the board in the scene, so it
   follows that marker, scaled up. A blow carries the figure away from its
   marker for a moment; that is `shift`, in metres, and moves.js owns it. */

import * as THREE from "three";
import { mend } from "../../remake/ash.js";
import { Fighter } from "../../remake/fighter.js";
import { LEAN } from "../../remake/lean.js";
import { gust } from "../../remake/wind.js";
import { bare, bundle } from "./bundle.js";
import { lighten } from "./light.js";
import { when } from "./limp.js";
import { Proportions } from "./proportions.js";
import { Ready } from "./ready.js";
import { clearing, cloth, even, footing, highest, lowered, rise } from "./relief.js";
import { fuse } from "./shapes.js";

const { clamp } = THREE.MathUtils;

export const TILE = 2.2;          // metres to a tile, on the map
/* A map is not to scale: a man on it is as tall as a wood. LIFE is how much
   larger the land really is than it is drawn there. land.s runs from 1, the
   map, to LIFE, the place itself, spreading out from one point of it, at,
   which stays where it was. The figures keep their size throughout, and so
   does what is up and down: a hill is as high as a man's hip, and as the
   land spreads its sides only become less steep. */
export const LIFE = 4;
export const land = {
  at: new THREE.Vector3(), s: 1,
  spread(s, at) { this.s = s; if (at) this.at.copy(at); },
  /* from tiles to metres, and back */
  place(p, out = new THREE.Vector3()) { const y = p.y * TILE; return out.copy(p).sub(this.at).multiplyScalar(TILE * this.s).addScaledVector(this.at, TILE).setY(y); },
  find(w, out = new THREE.Vector3()) { const y = w.y / TILE; return out.copy(w).addScaledVector(this.at, -TILE).divideScalar(TILE * this.s).add(this.at).setY(y); },
  /* the same as x, y, z and a size, for a group or a shader. What stands on the land grows with it */
  lay(out) { return out.set(this.at.x, 0, this.at.z, 0).multiplyScalar(TILE * (1 - this.s)).setW(TILE * this.s); },
};

const STRIDE = { kaelen: 0.98, garrick: 1.21, bram: 1.27, nessa: 0.95, ilya: 0.98, mira: 0.93, soldier: 1.1, sniper: 1.18, mercenary: 1.03, doran: 1.14, brigand: 1.2, brigand2: 1.01 };   // metres a second the walk covers as it was made, on their legs
const BRISK = 1.9, HOBBLE = 1.6;                  // and how much quicker than that it may go before it stops looking like walking, or a limp like one
const WIND = 3;                                   // the most wind walking may blow through his cape and hair, in metres a second
const CLOSE = 0.3;                                // how far along from chibi to real he is when he takes on all his detail: halfway down, in the thick of the blur
const go = new THREE.Vector3(), sole = new THREE.Vector3(), spot = new THREE.Vector3();
/* how high the ground is under a point of a boot, in metres, and how high it would be there without its steps */
const lies = (how) => (x, z) => { land.find(sole.set(x, 0, z), sole); return (how(sole.x, sole.z) - lowered(sole.x, sole.z)) * TILE; };
const top = (x, z) => { land.find(sole.set(x, 0, z), sole); return highest(sole.x, sole.z) * TILE; };
const under = lies(footing), slope = lies(rise), about = { steps: under, cloth: lies(cloth), top };
const REACH = 1;                      // how far from him what he holds can be up on the map, tiles

/* the corners of a box round everything that hangs from o, in its own space */
const corners = (o) => {
  const back = new THREE.Matrix4(), all = new THREE.Box3();
  o.updateWorldMatrix(true, true); back.copy(o.matrixWorld).invert();
  o.traverse((c) => { if (c.isMesh) { c.geometry.computeBoundingBox(); all.union(c.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, c.matrixWorld))); } });
  return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? all.max.x : all.min.x, i & 2 ? all.max.y : all.min.y, i & 4 ? all.max.z : all.min.z));
};
const SETTLED = LEAN ? 0.3 : 0.8;        // seconds he has to have stood still before he takes it easy
export const TICK = LEAN ? 0.062 : 0.031;      // and then this many go by between one move and the next, or as many as a frame takes. He sways by less than a dot in that time, or two on a phone
const TURNS = LEAN ? 4 : 2;                    // in how many groups they take turns, so that they do not all move in the same frame
const FLESH = 0.42;         // metres that he may be thick about one of his joints. That is his head on the map, which is far larger than it should be
const UP_IN = 0.24;            // seconds in which someone who is worn out is up in his guard
const DOWN_IN = 0.6;           // and in which he is down again
const hem = new THREE.Box3(), NOWHERE = new THREE.Vector3();

/* What is bound to his bones lies in the rig just as the rig itself does. So one matrix will do for all of it, and one for the way back, where
   three.js would work out both again for each piece, every time his pose is put right */
const share = (rig) => {
  const back = new THREE.Matrix4(), all = rig.updateMatrixWorld, skeletons = new Set();
  let moved = 0;
  rig.updateMatrixWorld(true);
  rig.traverse((o) => { if (o.isSkinnedMesh) skeletons.add(o.skeleton); });
  // nor does he move between the passes of a frame, and three.js would ask his bones where they are in each
  for (const s of skeletons) { const { update } = s; let at = -1; s.update = () => { if (at !== moved) { at = moved; update.call(s); } }; }
  rig.traverse((o) => {
    if (!o.isSkinnedMesh || o.children.length || o.matrixWorld.elements.some((x, i) => Math.abs(x - rig.matrixWorld.elements[i]) > 1e-6)) return;
    o.matrixWorld = rig.matrixWorld; o.bindMatrixInverse = back; o.updateMatrixWorld = () => {};
  });
  rig.updateMatrixWorld = (force) => { moved++; all.call(rig, force); back.copy(rig.matrixWorld).invert(); };
  rig.updateMatrixWorld(true);
};

let made = 0;

export class Figure {
  constructor(kit, key) {
    this.key = key;
    this.stride = STRIDE[key];
    this.fighter = new Fighter(kit, key);
    this.build = new Proportions(this.fighter);
    this.build.to(0);
    this.ready = new Ready(this.fighter);
    this.fighter.feet.slope = slope;
    this.spot = new THREE.Vector3(Infinity, 0, 0); this.even = this.open = false;      // where he was when it was last looked whether the ground is level round him, whether it is, and whether it is as far as what he holds can reach
    this.picked = false;           // whether he is the one the player has selected
    // his weapon is made of twenty pieces that never move against each other
    const { blade } = this.fighter, still = (of, but) => { const out = []; const look = (o) => { if (o === but || o.userData.moves) return; if (o.isMesh && !o.isSkinnedMesh) out.push(o); o.children.forEach(look); }; look(of); return out; };
    fuse(still(blade), blade, { apart: true }); fuse(still(blade.parent, blade), blade.parent, { apart: true });
    if (this.fighter.shield) fuse(still(this.fighter.shield), this.fighter.shield, { apart: true });
    this.wear = lighten(this.fighter);
    if (this.fighter.hair) this.carve();
    if (LEAN) { this.fighter.hair?.coarse(); for (const c of this.fighter.cloths) c.once = true; }
    this.fighter.group.traverse((o) => { if (o.isMesh) o.renderOrder -= 5; });     // painted before what is behind him, which then need not be painted there
    this.one = bundle(this.fighter, this.wear, this.build.features);
    share(this.fighter.rig);
    /* three.js puts things in order by the middle of each, and for that would go through every point of all his clothes, once, a tenth of a second for some.
       Among what covers what is behind it the order does not show, so a rough guess will do */
    this.fighter.rig.traverse((o) => { if (o.isSkinnedMesh && !o.material.transparent) o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2); });
    this.root = new THREE.Group(); // the marker, in tiles
    this.group = this.fighter.group;
    this.shift = new THREE.Vector3();
    this.gait = "idle";
    this.busy = false;             // a blow or a fall has the body, so leave its clips alone
    this.fallen = false;
    this.low = false;              // there is less than half of his life left in him, and he stands and walks like it, see worn.js
    this.firm = this.fought = false;      // and he has pulled himself together all the same, for a blow, see rallies(). fought: whether he was in the middle of one a frame ago
    this.keeps = false;            // whether the next one in this fight is his, so that he stays like that until then
    this.mats = [];                // what scene.js would tint or fade. Nothing does, here
    this.haze = { value: new THREE.Vector3() };
    this.veil = 1;
    this.last = new THREE.Vector3(); // where he stood a frame ago, in metres
    this.shade = new THREE.Vector3(); // and where he did when the shadows were last drawn, see look.js
    this.faced = 0;                // and which way he was turned
    /* what sight.js goes by. screen is what he is hidden with when he is out of the picture: group.visible says whether there is anyone left to
       hide. hull and ball hold all of him, in metres, as measure() found it. dozing: nothing about him is being worked out */
    this.screen = new THREE.Group().add(this.group);
    this.seen = true; this.dozing = false;
    this.hull = new THREE.Box3(); this.ball = new THREE.Sphere();
    this.frame = Object.values(this.fighter.bones).filter((b) => /^(Head|pelvis|spine_03|(hand|lowerarm|calf|foot|ball)_[lr])$/.test(b.name));
    this.held = [this.fighter.weapon, this.fighter.shield].filter(Boolean).map((of) => ({ of, ends: corners(of) }));
    /* Fighter.step() leaves every matrix of his up to date, so three.js need not go through them all again before it draws, unless he was only
       moved and not stepped */
    this.stale = false;
    this.quiet = this.owed = this.tick = 0;      // how long he has stood still, and once that is long enough, how long it is since he last moved
    this.turn = made++ % TURNS * TICK / TURNS;
    this.calm = false;
    this.moved = true;             // whether he has, since he was last drawn
    const { root } = this.fighter, through = root.updateMatrixWorld;
    root.updateMatrixWorld = (force) => { if (force || this.stale) through.call(root, force); };
    this.screen.updateMatrixWorld = (force) => { if (!this.dozing) this.group.updateMatrixWorld(force); };
    this.all = this.screen.children; this.sorted = null; this.found = [];      // see only()
    this.screen.matrixAutoUpdate = this.group.matrixAutoUpdate = false;      // or three.js would take both for moved in every picture, and all of him with them
    this.off = false; this.odd = made % 2 > 0;   // whether he has only been taken along, and whether he was moved last, see drift()
    this.adrift = false;           // whether the land is spreading under him while two others go to fight
    this.away = false;             // and whether he fades meanwhile, for he is not to be seen in that
    this.gives = this.slips = null;             // what he does to make way for somebody, and to get by where it is tight, see makeway.js
    this.whirl = 0;                // how far round he is turned from the way he faces, in radians, in the middle of a blow. See whirl.js
    this.flow = null;              // what is to be done when his next blow is asked for, if he is on the way into it already. See flow() in moves.js
    this.thrown = 0;               // how far from where he stood he is to lie on the map, if a blow has thrown him further than that. See struck.js
    this.home = null;              // his place before the enemy, in tiles, if he walks right into a blow and has not got there. See homeward() in moves.js
    this.led = 0;                  // his pace in metres a second while exchange.js walks him, instead of scene.js
    this.haste = 0;                // how many more steps he takes then than belong to that pace, in turns of his walk a second
    /* scene.js also swings the limbs of a voxel body from here. A figure has
       clips for that, so these are only something for it to turn */
    this.parts = Object.fromEntries(["legL", "legR", "armL", "armR", "weapon", "body"].map((n) => [n, new THREE.Object3D()]));
  }

  /* his hair as it is on the map: a still piece, as it lies while he stands there in his stance. Nobody is shown it but as a part of him as one */
  carve() {
    const { fighter: f } = this, { cloths, lift } = f;
    f.cloths = []; f.idle(0); for (let i = 0; i < 20; i++) f.step(0.05);
    f.windward(f.hair);
    const still = f.hair.carved();
    still.layers.mask = 0; f.rig.add(still); f.group.add(...still.skeleton.bones.slice(1));
    f.cloths = cloths; f.mixer.stopAllAction(); f.now = null; f.lift = lift;
  }

  /* back to a living unit on its tile, for a new battle. settle: whether his hair and all he wears has to come to rest there */
  reset(settle = true) {
    const { fighter: f } = this;
    f.posing?.release();
    mend(f); this.group.visible = true;
    f.feet.push = f.feet.roams = null; f.flex = f.planted = null; f.pose = { on: 0 }; f.pitch = f.peers = 0; f.flash(0, 0, 0); f.archery?.gather(); f.breeze = null;
    f.mixer.stopAllAction(); f.now = null; f.restless = "Stance";
    f.heeds = f.heed = 0; this.gait = "idle"; this.busy = this.fallen = this.picked = this.low = this.firm = this.fought = this.keeps = false; this.led = this.haste = this.thrown = this.whirl = 0; this.flow = this.home = this.gives = this.slips = null; this.shift.set(0, 0, 0);
    this.ready.reset();
    this.grow(0);
    f.idle(0); f.mixer.update(0.4);
    this.place(); this.last.copy(f.root.position); this.dozing = false; this.quiet = 0; this.rest(false);
    if (settle) f.settle();
  }

  /* 0 is the chibi, 1 the real build */
  grow(k) { this.build.to(k); this.detail(k > CLOSE); }

  /* three.js goes through all there is four times for a picture: for the paint, the lines, the bars, and once more for each shadow. Of somebody on the map
     that is a hundred and fifty things, his bones and the pieces that are drawn as one there, to get to the ten that are seen. So while a picture is
     drawn it finds only what there is to draw. What he is made of stays as it was, and is there again afterwards */
  only(on) {
    if (!on) { this.screen.children = this.all; return; }
    if (!this.sorted) {
      this.sorted = [];
      const news = () => { this.sorted = null; }, seen = (o) => o.layers.mask || o.children.some(seen), look = (o, within) => {
        if (o.isMesh || o.isPoints || o.isLine) { if (seen(o)) this.sorted.push([o, within]); return; }
        if (!o.userData.told) { o.userData.told = true; o.addEventListener("childadded", news); o.addEventListener("childremoved", news); }
        for (const c of o.children) look(c, o.isBone ? within : [...within, o]);
      };
      look(this.group, []);
    }
    this.found.length = 0;
    for (const [o, within] of this.sorted) if (within.every((g) => g.visible)) this.found.push(o);
    this.screen.children = this.found;
  }

  /* everything he is made of, or as much as shows from over the map */
  detail(all) {
    if (this.whole !== all) this.sorted = null;
    this.one.on = !all; this.whole = all; this.rough = false;
    for (const [mesh, light, whole] of this.wear) mesh.geometry = all ? whole : light;
    for (const c of this.fighter.cloths) c.thin?.(!all);
  }

  place() {
    const { root } = this.fighter;
    if (this.off) { this.off = false; this.aside(NOWHERE); this.group.updateMatrix(); this.group.matrixWorld.copy(this.group.matrix); }
    land.place(this.root.position, root.position).add(this.shift);
    root.position.y -= lowered(this.root.position.x, this.root.position.z) * TILE;
    root.rotation.y = this.root.rotation.y + this.whirl;
    // where it is level round him his feet need not ask about every point of a boot. In a blow they go further than that
    const { x, z } = this.root.position;
    if (x !== this.spot.x || z !== this.spot.z) { this.spot.set(x, 0, z); this.even = even(x, z); this.open = this.even && even(x, z, REACH) && even(x, z, 0.75 * REACH); }
    this.fighter.feet.large = land.s;
    if (this.fighter.heft) this.fighter.heft.on = this.busy;
    const still = !this.busy && !clearing.k && !this.shift.x && !this.shift.z;
    this.fighter.feet.under = still && this.even ? null : under; this.fighter.feet.about = still && this.open ? null : about;
  }

  /* the place he belongs to, in tiles. He may have stepped aside from it for somebody */
  own(out) { out.copy(this.root.position); return this.gives ? out.sub(this.gives.at) : out; }

  /* how much quicker or slower than it was made his walk goes at that pace */
  quick(speed) { return clamp(speed / this.stride, 0.55, this.low ? HOBBLE : BRISK); }
  /* and how far he is in it, from 0, as his left foot comes down, over 0.5, where his right one does, to 1 */
  get turned() { const { fighter: f } = this; return this.gait === "walk" ? f.now.time / f.clips.Walk.duration : 0; }
  /* the clip he walks with. Somebody who has little life left in him limps, see limp.js */
  get walks() { return this.low && this.fighter.clips.Limp ? "Limp" : "Walk"; }
  /* how far he is in the clip once he is that far in his steps. The beat of a limp is not even */
  when(step) { return this.walks === "Limp" ? when(this.key, step) : step; }

  /* walking, at so many metres a second over the ground, or standing. On the
     map that is more than any walk covers, so there his steps only quicken
     as far as still looks like walking */
  walk(speed) {
    const gait = speed > 0 ? "walk" : "idle", quick = this.quick(speed), { fighter: f } = this;
    if (this.fought && !this.busy && !this.keeps) this.firm = false;
    this.fought = this.busy;
    const stand = this.picked && gait === "idle" && !this.busy ? "Ready" : this.low && !this.firm ? "Worn" : "Stance", settled = f.restless === stand;
    f.restless = stand;
    if (this.busy || this.fallen) return;
    if (gait !== this.gait || (gait === "idle" && !settled)) {
      this.gait = gait;
      if (speed > 0) { f.play(this.walks, { loop: true, speed: quick, fade: 0.2 }); if (this.low) f.mood("fierce"); } else f.idle(this.picked ? 0.22 : 0.4);
    } else if (speed > 0) f.now.timeScale = Math.max(0.1, quick + this.haste * f.clips.Walk.duration);
  }

  /* Worn out or not, for a blow of his own he pulls himself together: he comes up into his guard, in so many seconds, and stays there until it is over.
     He does not wait for that, but strikes on his way up, see hunch in rooted.js. For one that is coming at him he stays down. eased: whether it is
     because he has been healed. Gives back whether he had to */
  rallies(fade = UP_IN, eased = false) {
    const { fighter: f } = this;
    if (!this.firms()) return false;
    f.idle(fade); if (!eased) f.mood("fierce");
    return true;
  }
  /* the same for someone who goes straight on into something else. Gives back whether he was worn out until now */
  firms() {
    const { fighter: f } = this;
    this.firm = true;
    if (f.restless === "Worn") f.restless = "Stance";
    return f.now.getClip() === f.clips.Worn;
  }
  /* and then he goes down again, unless the next blow is his as well. anyway: the one he has just taken leaves him no choice */
  sags(fade = DOWN_IN, anyway = false) {
    const { fighter: f } = this;
    if (this.keeps && !anyway) return;
    this.firm = false;
    if (!this.low || this.fallen) return;
    f.restless = "Worn";
    if (f.now.getClip() === f.clips.Stance) f.idle(fade);
  }

  /* a box and a ball round him as he is now */
  measure() {
    const box = this.hull.makeEmpty();
    for (const b of this.frame) box.expandByPoint(spot.setFromMatrixPosition(b.matrixWorld));
    box.expandByScalar(FLESH);
    for (const { of, ends } of this.held) if (of.visible) for (const p of ends) box.expandByPoint(spot.copy(p).applyMatrix4(of.matrixWorld));
    // of what hangs on him every few points will do, with some room to spare
    hem.makeEmpty();
    for (const c of this.fighter.cloths) {
      if (c.span) { c.span(hem); continue; }
      const { pos } = c;
      for (let i = 0, n = 3 * Math.ceil(pos.length / 600); i < pos.length; i += n) hem.expandByPoint(spot.fromArray(pos, i));
    }
    if (!hem.isEmpty()) box.union(hem.expandByScalar(0.15));
    box.getBoundingSphere(this.ball);
  }

  /* whether he is drawn, and whether what is drawn now is his shadow */
  shown(on) { this.screen.visible = on; this.one.dark = false; this.plainly(false); }
  shaded(on) { this.screen.visible = this.one.dark = on; if (on) this.plainly(true); }
  /* close to he has all of his detail, but his shadow does not show it: it is drawn from the lists for the map, a few millimetres off at most.
     Most of him is drawn as one there, see bundle.js, and this is for what is not, but for his bare skin */
  plainly(is) {
    if (is === this.rough || (is && !this.whole)) return;
    this.rough = is;
    for (const [mesh, light, whole] of this.wear) mesh.geometry = (is && !bare(mesh)) || !this.whole ? light : whole;
  }

  /* out of the picture he stops where he is, hair and cape and all. When he is wanted again they come along from there to wherever
     he has got to by then, and he goes on as if he had never been away. Whoever fades does not go on, see drift() */
  doze() { if (!this.dozing) { this.dozing = true; this.slept = this.build.k; } }
  rouse() {
    if (!this.dozing) return;
    this.dozing = this.odd = false; this.quiet = 0;
    if (this.away) return;
    if (Math.abs(this.build.k - this.slept) > 0.2) { this.fighter.root.updateMatrixWorld(true); this.fighter.settle(true); this.last.copy(this.fighter.root.position); return; }      // he has grown since, and it would no longer fit him
    const { root, cloths } = this.fighter, by = root.rotation.y - this.faced, c = Math.cos(by), s = Math.sin(by), { x: ax, y: ay, z: az } = this.last, { x, y, z } = root.position;
    const along = (q) => { for (let i = 0; i < q.length; i += 3) { const px = q[i] - ax, pz = q[i + 2] - az; q[i] = x + px * c + pz * s; q[i + 1] += y - ay; q[i + 2] = z + pz * c - px * s; } };
    for (const { pos, old, was } of cloths) { along(pos); if (old !== pos) along(old); if (was) { const q = was.toArray(); along(q); was.fromArray(q); } }
    this.last.copy(root.position);
  }

  /* how much time he is to be moved by in a frame of dt seconds, if at all. idle: whether he is only standing about on the map. waits: whether that is
     better left to the next one, see again in look.js */
  due(dt, idle, waits) {
    const still = idle && this.root.rotation.y === this.faced && this.fighter.root.position.equals(this.last);
    this.quiet = still ? this.quiet + dt : 0;
    this.rest(this.quiet > SETTLED);
    if (!this.calm) return dt;
    this.owed += dt;
    if ((this.tick += dt) < (LEAN && this.build.k > CLOSE ? TICK / 2 : TICK) || waits) return 0;
    const all = this.owed;
    this.owed = this.tick = 0;
    return all;
  }
  /* the same for someone who only stands there while the land carries him off under the camera, on a phone. That is all in a blur, so he moves in every
     other frame, and in between he is taken along as he is, with his hair and his cape and all. Whoever fades is only taken along */
  drift(dt) {
    this.owed += dt;
    if ((this.odd = !this.odd) && !this.away) { const all = this.owed; this.owed = 0; return all; }
    const { root } = this.fighter;
    this.aside(spot.subVectors(root.position, this.last)); this.group.updateMatrix(); root.position.copy(this.last);
    this.off = true;
    return 0;
  }
  /* puts all of him so far from where he was last worked out. His head has a place of its own in the world, see poise() in fighter.js */
  aside(by) {
    const { position: p } = this.group, { elements: e } = this.fighter.bones.Head.matrixWorld;
    e[12] += by.x - p.x; e[13] += by.y - p.y; e[14] += by.z - p.z; p.copy(by);
  }
  rest(calm) {
    if (calm === this.calm) return;
    this.calm = calm; this.owed = 0; this.tick = this.turn;
    for (const c of this.fighter.cloths) c.calm = calm;
  }

  step(dt) {
    this.moved = true;
    this.place();
    this.carry(dt); this.faced = this.root.rotation.y;
    if (this.fallen) this.build.lie(); else this.build.regard(this.root.rotation.y + (this.gives ? this.whirl + this.fighter.peers : 0));
    const waits = this.gait === "idle" && !this.busy;
    this.ready.step(dt, this.picked && waits, this.busy, this.root.rotation.y, waits && !this.fallen && this.build.k < 0.02 && this.fighter.restless !== "Worn");
    if (this.fighter.prop) this.fighter.prop.raised = this.ready.raised;
    if (!this.busy) (this.gives ?? this.slips)?.bends();
    this.fighter.breeze = 0.25 + 0.75 * gust(this.root.position.x, this.root.position.z);
    this.fighter.step(dt);
  }

  /* over the map he covers more ground than his steps do, and a cape that
     felt all of it would stand up behind his head. Whatever is above WIND
     moves it along with him instead. The same goes for someone who only
     stands there while his tile is carried off */
  carry(dt) {
    const { cloths, root } = this.fighter;
    go.subVectors(root.position, this.last);
    this.last.copy(root.position);
    const over = 1 - WIND * dt / (go.length() || 1);
    if ((this.gait !== "walk" && !this.adrift && !this.gives) || this.busy || over <= 0) return;
    go.multiplyScalar(over);
    for (const { pos, old, was } of cloths) {
      was?.add(go);
      for (const q of [pos, old]) for (let i = 0; i < q.length; i += 3) { q[i] += go.x; q[i + 1] += go.y; q[i + 2] += go.z; }
    }
  }
}
