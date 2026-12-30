/* nobody walks through anybody. Whoever stands where another one has to come
   by makes way for him: he is off the middle of his tile before that one gets
   there, one foot after the other, and stands turned to him to let him past.
   Where there is not enough room for that, as with three side by side on a
   bridge, whoever stands beside them moves over as well.
   His eyes go along with him, and then he is back in his place. Whoever comes
   by does his share as well and goes a little round him.

   Who may go where is core's business, and none of this changes it. Where to
   he steps is in berth.js. scene.js says who sets out and along which tiles,
   see clear(), and lets everybody take their steps in every frame, see step().
   What comes out of that is how far from his place each of them is, which
   scene.js adds to it as it does with anything that moves a unit about, and
   where his feet and his hips are, which are moved by hand meanwhile.

   Places are in tiles and what belongs to a body is in metres. Times are in
   seconds, but how far along a walker is is counted in tiles from where he set
   out, for that is what his walk goes by. */

import * as THREE from "three";
import { track } from "../../remake/track.js";
import { berth, shifts, swerve, veers } from "./berth.js";
import { TILE, land } from "./figure.js";
import { aside, even, foothold, footing, rise } from "./relief.js";
import { HEAD, SPINE, add, bend } from "./rooted.js";

/* how each of them does it.
   wide: how much room their body takes, from the middle of it. sweep: what the things they carry sweep over as they walk, seen from above:
   the corners of it round by the left, as [to their left, ahead]. out, back: how long the step takes them. light: from 0, for one who always has a
   foot on the ground, to 1, for one who all but hops.
   high: how far they come off the ground in that, and sink: how far they go down into their knees as they come down. lean: how far they lean into
   it, radians. turn: the furthest they turn to whoever comes by, and look: how much their eyes go along with that one. slips: how far they turn a
   shoulder where it is tight, if not SLIPS: the butt of a long axe comes out behind them as its head goes in */
const MANNER = {
  kaelen: { wide: 0.5, sweep: [[-0.16, 1.96], [0.1, 1.9], [0.14, 1.19], [-0.15, -0.28], [-0.44, -0.39], [-0.7, 1.3], [-0.45, 1.83]], out: 0.34, back: 0.4, light: 0.6, high: 0.05, sink: 0.05, lean: 0.16, turn: 0.75, look: 1 },
  bram: { wide: 0.68, sweep: [[-0.59, 1.13], [0.97, 0.85], [1.14, 0.32], [1.06, 0.15], [0.77, 0.1], [-1.01, 0.25], [-1.09, 0.64], [-1.04, 0.86]], out: 0.38, back: 0.46, light: 0, high: 0.01, sink: 0.08, lean: 0.12, turn: 0.45, look: 0.8 },
  doran: { wide: 0.62, sweep: [[-0.54, 1.45], [-0.32, 1.41], [-0.25, -0.14], [-0.72, -0.33], [-1.16, 1.07], [-1.1, 1.22]], out: 0.36, back: 0.42, light: 0.3, high: 0.03, sink: 0.07, lean: 0.18, turn: 0.6, look: 1 },
  nessa: { wide: 0.45, sweep: [[0.35, 1.38], [0.47, 1.33], [0.8, -0.37], [0.51, -1.28], [0.32, -1.39], [0.19, -1.37], [-0.08, 1.2]], out: 0.3, back: 0.36, light: 1, high: 0.1, sink: 0.07, lean: 0.14, turn: 0.8, look: 0.9 },
  ilya: { wide: 0.55, sweep: [[0.43, 1.31], [0.88, 1.15], [0.93, 0.69], [0.55, 0.16], [0.15, 0.2], [0.04, 0.59], [0.22, 1.25]], out: 0.38, back: 0.46, light: 0.2, high: 0.02, sink: 0.03, lean: 0.1, turn: 0.9, look: 0.8 },
  mira: { wide: 0.5, sweep: [[-0.43, 0.98], [-0.13, 0.09], [-0.59, -0.15], [-1.12, 0.67]], out: 0.31, back: 0.38, light: 0.8, high: 0.05, sink: 0.05, lean: 0.12, turn: 0.8, look: 1 },
  garrick: { wide: 0.78, sweep: [[0.06, 2.63], [0.3, 2.56], [-0.34, -1.64], [-0.53, -1.69], [-0.78, -1.54], [-1.35, 1.23], [-0.89, 2.15]], out: 0.4, back: 0.5, light: 0, high: 0, sink: 0.08, lean: 0.1, turn: 0.35, look: 0.6, slips: 0 },
  soldier: { wide: 0.7, sweep: [[-0.55, 1.34], [0.75, 0.79], [0.98, -0.03], [-0.6, -0.16], [-0.91, -0.11], [-1.1, 0.92], [-1.05, 1.09]], out: 0.33, back: 0.38, light: 0.5, high: 0.04, sink: 0.05, lean: 0.08, turn: 0.3, look: 0.4 },
  sniper: { wide: 0.55, sweep: [[0.28, 1.41], [0.44, 1.34], [0.85, -0.47], [0.55, -1.37], [0.38, -1.47], [0.2, -1.45], [-0.02, 1.3]], out: 0.34, back: 0.42, light: 0.3, high: 0.01, sink: 0.12, lean: 0.14, turn: 0.6, look: 0.5 },
  mercenary: { wide: 0.55, sweep: [[-0.34, 0.73], [-0.22, 0.69], [-0.88, -1.29], [-1.03, -1.27], [-1.12, -0.74], [-0.73, 0.59]], out: 0.36, back: 0.46, light: 0.3, high: 0.03, sink: 0.05, lean: 0.1, turn: 0.7, look: 1 },
  brigand: { wide: 0.7, sweep: [[-0.21, 1.09], [-0.08, 1.03], [-1.13, -0.65], [-1.29, -0.73], [-1.48, -0.68], [-1.69, -0.2], [-1.11, 0.86]], out: 0.38, back: 0.46, light: 0.1, high: 0.02, sink: 0.09, lean: 0.2, turn: 0.4, look: 0.8 },
  brigand2: { wide: 0.55, sweep: [[-0.55, 0.97], [-0.32, -0.42], [-0.53, -0.54], [-0.98, 0.46], [-0.88, 0.87]], out: 0.28, back: 0.34, light: 1, high: 0.11, sink: 0.12, lean: 0.2, turn: 0.6, look: 1 },
};
const SOON = 1.3;                // tiles before the middle of his tile whoever comes by is when he sets out
const PAST = 0.45;               // and how far past him, when he goes back
const FIRST = 0.85;              // how much of his step whoever stands right before somebody has done by when that one sets out
const LATER = 0.2;               // seconds between whoever stands beside them, who moves over before him and goes back after him, and him
const LEAST = 0.04;              // tiles that has to be, for him to move at all
const STEP = 0.05;               // how much lower than he stands himself, in tiles, his feet may be
const SLIPS = 0.75;              // how far he turns a shoulder forward to slip through, radians
const TIGHT = 0.02;              // tiles there may be too little room before whoever stands beside them moves over too
const GOES = 0.24;               // how long it takes until nothing of this is left, for someone who has to walk or fight himself meanwhile
const TURNS = 7.4;               // how much of the way he still has to turn he turns in a second, see animUnit() in scene.js
const SLICE = Math.PI / 24;      // how finely it is looked how far what he carries goes, all round him

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const UP = new THREE.Vector3(0, 1, 0), V = () => new THREE.Vector3(), from = V(), to = V(), at = V();
const round = (by) => THREE.MathUtils.euclideanModulo(by + Math.PI, Math.PI * 2) - Math.PI;
const ahead = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
const keyOf = (t) => t.x + t.y * 64;

/* what somebody carries, as points from where he stands: the corners of each thing, and three more along it */
const carried = ({ held, fighter: { root } }) => held.filter(({ of }) => of.visible).flatMap(({ of, ends }) => {
  const at = ends.map((p) => p.clone().applyMatrix4(of.matrixWorld).sub(root.position)), [tip] = at, butt = at.reduce((a, b) => (tip.distanceTo(b) > tip.distanceTo(a) ? b : a));
  return [...at, ...[0.25, 0.5, 0.75].map((k) => tip.clone().lerp(butt, k))];
});
/* and the same for him turned that far, as [x, z] */
const turned = (points, by) => { const s = Math.sin(by), c = Math.cos(by); return points.map((p) => [p.x * c + p.z * s, p.z * c - p.x * s]); };

/* and where he stands, as [x, z] in tiles from his middle: the knee, the heel and the ball of each foot */
const FEET = ["calf_l", "foot_l", "ball_l", "calf_r", "foot_r", "ball_r"];
const stood = ({ fighter: { root, bones } }) => FEET.map((b) => { const { elements: e } = bones[b].matrixWorld; return [(e[12] - root.position.x) / TILE, (e[14] - root.position.z) / TILE]; });

/* one step of that kind, k from 0 to 1. His weight sets out first, and he sinks into his knees for that and again when he comes down */
const HIPS = track([[0, 0], [0.12, 0.05], [0.5, 0.58], [0.82, 0.97], [1, 1]]), LEANS = track([[0, 0], [0.24, 1], [0.58, 0.15], [0.78, -0.35], [1, 0]]);
const rises = ({ high, sink }) => track([[0, 0], [0.14, -0.6 * sink], [0.42, high], [0.68, -sink], [1, 0]]);
/* and a foot in it: when it leaves the ground and when it is down again, how high it goes and how far up on its toes */
const swings = (off, on, high, toe, out) => (k) => {
  const e = smoothstep(k, off, on), u = clamp((k - off) / (on - off), 0, 1);
  out.e = e; out.y = high * Math.sin(Math.PI * u ** 0.85);
  out.tip = u <= 0 ? toe * smoothstep(k, off - 0.2, off) : lerp(toe, 0, smoothstep(u, 0.1, 0.9));
  return out;
};

class Giver {
  constructor(u) {
    const { view: v, anim } = u;
    Object.assign(this, { v, anim, tile: { x: u.x, y: u.y }, how: MANNER[v.key], calls: [], flex: {} });
    this.at = V();               // how far he is from his place
    this.turn = 0;               // and how far round he is turned from the way he faces
    this.place = null;           // where he goes, or stands: one of his calls, or null for his own place
    this.go = null;              // the step he is in
    this.left = 1;               // how much of all this there still is, once he has something else to do
    v.gives = this;
  }

  /* his own place by now: on his tile, or wherever the camera's fall has him, if he is taken to a fight meanwhile. See stand() in exchange.js */
  home() { const { v, anim, tile } = this; return anim.state === "led" ? v.root.position.clone() : foothold(tile.x, tile.y); }

  /* sets out for a place that far from his own, to stand there turned that far */
  sets({ x, z, turn }, time) {
    const { v, how, anim } = this, f = v.fighter, { feet, root } = f, { x: x0, z: z0 } = this.at;
    const base = root.position.clone(), prints = feet.mark(), { push } = feet, now = v.root.rotation.y, yaw = now + round(anim.targetYaw - now) * (1 - Math.exp(-TURNS * time)) + turn;
    this.push = push; Object.assign(push, { aloft: false, over: true, like: [0, 0], bears: [0, 0] });
    const home = this.home(), X = home.x + x, Z = home.z + z, floor = rise(X, Z) * TILE;
    let feetTo, hipTo;
    if (even(X, Z)) { feetTo = feet.legs.map(({ own }) => own.ball.clone().applyAxisAngle(UP, yaw)); hipTo = feet.stood.clone().applyAxisAngle(UP, yaw); }
    else {
      // where the ground is not level he is put there for a moment, to see how he would stand
      const was = v.root.position.clone(), { whirl } = v;
      v.root.position.set(X, floor / TILE, Z); v.whirl = 0; v.place();
      const found = f.stance(yaw);
      feet.lands(found, root.position, yaw);
      feetTo = found.spots.map((s) => s.ball.clone().sub(root.position)); hipTo = found.hip.clone().sub(root.position);
      v.root.position.copy(was); v.whirl = whirl; v.place();
    }
    const dx = (x - x0) * TILE, dz = (z - z0) * TILE, far = Math.hypot(dx, dz) || 1, ahead = prints.map((p) => ((p.x - base.x) * dx + (p.z - base.z) * dz) / far), first = +(ahead[1] > ahead[0]);
    const { light } = how, high = 0.05 + 0.06 * Math.min(1.2, far), feetGo = [{}, {}].map((out, i) => (i === first ? swings(0.05, lerp(0.47, 0.58, light), high, 0.25, out) : swings(lerp(0.5, 0.36, light), 0.93, high, 0.6, out)));
    this.go = {
      t: 0, time, x0, z0, x, z, turn0: this.turn, turn, faces: anim.targetYaw, feet: feetGo, rises: rises(how), way: [dx / far, dz / far], strength: Math.min(1, far / 0.7),
      // where his feet and his hips are and where they go, from where he stands: [x, z], and how high, in the world
      from: prints.map((p) => p.clone().sub(base).setY(p.y)), to: feetTo.map((p) => p.clone().setY(p.y + floor)), hip: push.hip.clone().sub(base).setY(push.hip.y), hipTo: hipTo.setY(hipTo.y + floor),
    };
  }

  /* puts him where he is by then */
  moves(dt) {
    const { go, push, v, how } = this, k = Math.min(1, (go.t += dt) / go.time), e = smoothstep(k, 0.02, 0.92), home = this.home(), M = TILE * land.s;
    this.at.set(lerp(go.x0, go.x, e), 0, lerp(go.z0, go.z, e)); this.at.y = rise(home.x + this.at.x, home.z + this.at.z) - home.y;
    this.turn = lerp(go.turn0, go.turn, smoothstep(k, 0.06, 0.94));
    land.place(at.copy(home).add(this.at), at);
    // in metres from where he stands by now, whatever the land does meanwhile
    const put = (a, b, by, out) => out.set(at.x + lerp(a.x + (go.x0 - this.at.x) * M, b.x + (go.x - this.at.x) * M, by), lerp(a.y, b.y, by), at.z + lerp(a.z + (go.z0 - this.at.z) * M, b.z + (go.z - this.at.z) * M, by));
    v.fighter.feet.legs.forEach(({ print }, i) => { const s = go.feet[i](k); put(go.from[i], go.to[i], s.e, print.ball).y += s.y; push.tip[i] = s.tip; push.like[i] = s.e; push.bears[i] = 1 - smoothstep(s.y, 0, 0.04); });
    put(go.hip, go.hipTo, HIPS(k), push.hip).y += go.rises(k) * go.strength;
    push.on = 1 - smoothstep(k, 0.84, 1);
    // he leans the way he goes, and back again as he comes to a stand
    const yaw = v.root.rotation.y + this.turn, s = Math.sin(yaw), c = Math.cos(yaw), [wx, wz] = go.way, by = LEANS(k) * how.lean * go.strength, ahead = by * (wx * s + wz * c), right = by * (wz * s - wx * c);
    this.flex = {}; bend(this.flex, SPINE, ahead, 0, right); bend(this.flex, HEAD, -0.5 * ahead, 0, -0.6 * right);
    v.ready.raised = 0.12 * Math.sin(Math.PI * k);
    if (k === 1) { this.releases(); this.go = null; }
  }
  /* his legs are the clip's again */
  releases() { const { feet } = this.v.fighter; if (feet.push === this.push) feet.push = null; this.push = null; this.flex = {}; this.v.ready.raised = 0; }

  /* he has to walk or to fight himself: whatever is left of it goes while he does */
  leaves(dt) {
    const { v, push } = this, { feet, root } = v.fighter;
    if (this.left === 1) Object.assign(this, { off: this.at.clone(), round: this.turn, own: push && [...feet.legs.map(({ print }) => print.ball), push.hip].map((p) => [p, p.clone().sub(root.position)]) });
    this.left = Math.max(0, this.left - dt / GOES);
    const by = smoothstep(this.left, 0, 1);
    this.at.copy(this.off).multiplyScalar(by).setY(0); this.turn = this.round * by; this.flex = {};
    if (!push) return;
    push.on = Math.min(push.on, Math.max(0, this.left * 2 - 1));
    if (!push.on || v.busy || feet.push !== push) this.releases(); else { land.place(at.copy(v.root.position), at); for (const [p, rel] of this.own) p.copy(rel).add(at); }
  }

  /* how his back and his neck are bent in it, over what the way he stands does with them */
  bends() {
    const { fighter: f, ready: { bent } } = this.v, flex = {};
    for (const by of [bent, this.flex]) for (const bone in by) add(flex, bone, ...by[bone]);
    f.flex = flex;
  }

  /* gives back whether there is any more of it */
  step(dt) {
    const { v, anim, calls, how } = this, { fighter: f } = v, { push } = f.feet;
    // whoever is taken to a fight, or healed where he is, goes back to his place meanwhile and lets nobody by any more, for as long as nobody else needs his feet
    const taken = v.busy ? !push || push === this.push : anim.state === "led" && !v.led, stands = !v.busy && (anim.state === "idle" || anim.state === "ready");
    if (taken) calls.length = 0;
    while (calls.length && calls[0].gone() >= calls[0].until) calls.shift();
    if (!(stands || taken) || v.fallen || this.left < 1) { this.leaves(dt); if (!this.left) return false; }
    else {
      const place = calls.find((c) => c.gone() >= c.since) ?? null;
      // if somebody has him look another way in the middle of a step, he sets out anew from where he has got to
      if (place !== this.place || (this.go && Math.abs(round(this.go.faces - anim.targetYaw)) > 0.1)) { this.place = place; this.sets(place ?? { x: 0, z: 0, turn: 0 }, place ? how.out : how.back); }
      if (this.go) this.moves(dt);
      if (!this.go && !this.place && !calls.length && Math.abs(f.peers) < 0.01) return false;
    }
    // he looks at whoever comes by, as far round as his neck goes
    let look = 0;
    if (this.place && this.left === 1) { const { position: p } = this.place.view.root, { position: q } = v.root, by = round(Math.atan2(p.x - q.x, p.z - q.z) - v.root.rotation.y - this.turn); if (Math.abs(by) < 2.5) look = how.look * clamp(by, -1.1, 1.1); }
    f.peers += (look - f.peers) * (1 - Math.exp(-dt * (look ? 11 : 7)));
    anim.offset.copy(this.at); v.whirl = this.turn;
    return true;
  }
  /* he is as he was. If he has been put back to how he stands at first meanwhile, see reset() in figure.js, he only has to be in his place as well */
  ends() {
    const { v, anim } = this;
    anim.offset.set(0, 0, 0);
    if (v.gives !== this) return;
    if (this.push) this.releases();
    v.whirl = 0; v.fighter.peers = 0; v.gives = null;
    if (!v.busy) v.fighter.flex = null;
  }
}

/* whoever comes by with something that sticks out further than there is room turns that shoulder forward for as long as it takes, and slips through */
class Slip {
  constructor(u, W) {
    const how = MANNER[u.view.key], { sweep } = how;
    Object.assign(this, { how, v: u.view, anim: u.anim, W, all: W.path.length, side: Math.sign(-sweep.reduce((sum, [x]) => sum + x, 0)), at: [], on: 0 });
    u.view.slips = this;
  }
  step(dt) {
    const { v, anim, W, all, at } = this, gone = all - W.path.length + W.t, walks = anim.walk === W;
    const on = walks ? Math.max(...at.map(([n, by]) => by * smoothstep(gone, n - 1, n - 0.4) * (1 - smoothstep(gone, n + 0.45, n + 0.95)))) : 0;
    this.on = walks ? on : Math.max(0, this.on - dt * 4);      // his walk can end in a fight before that is over
    return v.slips === this && !v.busy && (walks || this.on > 0);
  }
  bends() { const { v, on, side } = this, by = (this.how.slips ?? SLIPS) * on * side, { bent } = v.ready, flex = {}; for (const bone in bent) add(flex, bone, ...bent[bone]); bend(flex, SPINE, 0, by, 0); bend(flex, HEAD, 0, -0.85 * by, 0); v.fighter.flex = flex; }
  ends() { const { v } = this; if (v.slips !== this) return; v.slips = null; if (!v.busy) v.fighter.flex = null; }
}

export function createWay(pace) {
  const givers = new Set(), slips = new Set();
  return {
    /* u sets out along W, a walk of scene.js, and there are these units: whoever is on his way makes room for him */
    clear(u, W, units) {
      const tiles = [W.from, ...W.path], others = units.filter((o) => o.id !== u.id && o.hp > 0), all = W.path.length, { wide, sweep } = MANNER[u.view.key], tip = Math.max(...sweep.map(([, z]) => z)), reach = (left) => Math.max(wide, ...sweep.map(([x]) => (left ? x : -x)));
      const people = others.map((o) => { const { x, z } = foothold(o.x, o.y); return { o, x, z, wide: MANNER[o.view.key].wide }; }), inWay = (p) => W.path.some((t) => t.x === p.o.x && t.y === p.o.y);
      const puts = (p, x, z, points, by = 0) => Object.assign(p, { x, z, has: turned(points, by).map(([a, b]) => [x + a / TILE, z + b / TILE]), feet: stood(p.o.view).map(([a, b]) => [x + a, z + b]) });
      // what there is to know of somebody who has to step aside. He can turn so far, and then what he carries goes so far that way from him. It is asked for all over his tile, so it is noted down for every way round
      const mover = ({ o }) => {
        const v = o.view, giver = v.gives ?? new Giver(o), { how } = giver, points = carried(v), turns = [0, 0.5, -0.5, 1, -1].map((k) => k * how.turn), feet = stood(v), held = turns.map((by) => ({ points: turned(points, by - giver.turn), feet: turned(feet.map(([a, b]) => ({ x: a * TILE, z: b * TILE })), by - giver.turn) })), far = [];
        givers.add(giver);
        const goes = (x, z) => (far[Math.round(Math.atan2(x, z) / SLICE) + 24] ??= Math.min(...held.map(({ points: ps }) => ps.reduce((most, p) => Math.max(most, p[0] * x + p[1] * z), 0))));
        return { giver, how, points, turns, held, home: foothold(o.x, o.y), wide: how.wide, feet, reach: goes };
      };
      let slip = null;
      for (let n = 0; n < all - 1; n++) {
        const tile = W.path[n], own = people.find(({ o }) => o.x === tile.x && o.y === tile.y);
        if (!own) continue;
        const him = mover(own), by = { wide, sweep, reach, was: W.swerves?.get(keyOf(tiles[n])) }, near = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 2, moved = new Map();
        const beside = people.filter((p) => p !== own && near(p, him.home));
        for (const p of beside) if (!p.has) puts(p, p.x, p.z, carried(p.o.view));
        const finds = () => berth(tiles.slice(n, n + 3), him, by, beside);
        let spot = finds();
        if (spot.short > TIGHT) {
          for (const p of beside) if (!inWay(p) && Math.abs(p.o.x - tile.x) + Math.abs(p.o.y - tile.y) === 1) {
            const m = mover(p), { x, z } = shifts(p.o, m, by, [-0.8, -0.4, 0, 0.4, 0.8].map(spot.passes), [{ ...puts({ ...own }, spot.x, spot.z, him.points), more: spot.short }, ...people.filter((q) => q !== p && q !== own && near(q, p))]);
            if (Math.hypot(x - m.home.x, z - m.home.z) > LEAST) { moved.set(p, m); puts(p, x, z, m.points); }
          }
          if (moved.size) spot = finds();
        }
        // the first of them has gone most of the way by when whoever comes by sets out
        const later = moved.size ? LATER : 0, wait = n ? 0 : later + FIRST * him.how.out;
        if (!n) W.t = -wait * pace;
        const soon = Math.max(SOON, tip / TILE + 0.9), early = n ? soon : 1 + wait * pace, gone = () => (u.anim.walk === W ? all - W.path.length + W.t : Infinity);      // how many tiles he has gone by now, and once he is through, or his walk is another one's business, more than it takes
        // he goes back once neither of them can reach the other any more with what he carries
        const { x: ax, z: az } = foothold(tiles[n + 2].x, tiles[n + 2].y), past = Math.max(PAST + 0.45 * Math.max(0, reach(true) - 0.6, reach(false) - 0.6), (him.reach(...ahead(ax - him.home.x, az - him.home.z)) + wide + 0.25) / TILE);
        const sends = (p, { giver, how, points, turns, held, home }, x, z, faces, ways, rest, first = false) => {
          const { at } = giver, x1 = x - home.x, z1 = z - home.z;
          // how much too near what he carries comes to whoever comes by, at any time from when that one sets out for his tile until he is off it, or to anybody beside him
          const nears = (by, ps) => {
            let most = 0;
            for (let k = -1; k <= 1; k += 0.2) {
              const f = (early + k) / pace / how.out, e = smoothstep(f, 0.02, 0.92), w = spot.passes(k), px = (w.x - home.x - lerp(at.x, x1, e)) * TILE, pz = (w.z - home.z - lerp(at.z, z1, e)) * TILE;
              for (const [a, b] of turned(points, (by - giver.turn) * smoothstep(f, 0.06, 0.94))) most = Math.max(most, wide + 0.15 - Math.hypot(px - a, pz - b));
            }
            for (const q of rest) for (const [a, b] of ps) most = Math.max(most, q.wide - Math.hypot((q.x - x) * TILE - a, (q.z - z) * TILE - b));
            return most;
          };
          // how many of his feet would be off the edge of something
          const level = rise(x, z), over = (feet) => 0.4 * feet.filter(([a, b], i) => i % 3 && footing(x + a / TILE, z + b / TILE) < level - STEP).length;
          // he turns the way that keeps it off them, and rather to him than from him
          const [, turn] = turns.map((by, i) => [1.2 * nears(by, held[i].points) + (ways?.[i] ?? 0) + over(held[i].feet) + (faces === null ? 0 : 0.12 * Math.abs(round(faces - giver.anim.targetYaw - by))) + 0.03 * Math.abs(by), by]).sort((a, b) => a[0] - b[0])[0];
          puts(p, x, z, points, turn - giver.turn);
          giver.calls.push({ x: x1, z: z1, turn, view: u.view, gone, since: (n ? n + 1 - soon : later * pace + W.t) - first * later * pace, until: n + 1 + spot.ahead + past + 2 * first * later * pace });
        };
        sends(own, him, spot.x, spot.z, spot.faces, spot.ways, beside);
        for (const [p, m] of moved) sends(p, m, p.x, p.z, null, null, [own, ...people.filter((q) => q !== p && q !== own && near(q, p))], true);
        if (spot.cuts > 0) { slip ??= new Slip(u, W); slips.add(slip); slip.at.push([n + 1, smoothstep(spot.cuts, 0, 0.2)]); }
        (W.swerves ??= new Map()).set(keyOf(tile), spot.swerve);
      }
    },
    /* everybody who is out of his place, dt seconds later */
    step(dt) {
      if (dt <= 0) return;
      for (const g of givers) if (g.v.gives !== g || !g.step(dt)) { g.ends(); givers.delete(g); }
      for (const s of slips) if (!s.step(dt)) { s.ends(); slips.delete(s); }
    },
    /* where W has its walker, k of the way from the one tile to the next, and how far that turns him from the straight way, in W.veer */
    way(W, k, out) {
      const { from: a, to: b, swerves } = W;
      foothold(a.x, a.y, from); foothold(b.x, b.y, to);
      out.lerpVectors(from, to, k).x += aside(a, b) * Math.sin(Math.PI * k);
      W.veer = 0;
      const s0 = swerves?.get(keyOf(a)), s1 = swerves?.get(keyOf(b));
      if (s0 || s1) {
        const e = swerve(k, !!s0, !!s1), x = (s1?.x ?? 0) - (s0?.x ?? 0), z = (s1?.z ?? 0) - (s0?.z ?? 0), quick = veers(k, !!s0, !!s1);
        out.x += (s0?.x ?? 0) + x * e; out.z += (s0?.z ?? 0) + z * e;
        to.sub(from); W.veer = round(Math.atan2(to.x + x * quick, to.z + z * quick) - Math.atan2(to.x, to.z));
      }
      return out.setY(rise(out.x, out.z));
    },
  };
}
