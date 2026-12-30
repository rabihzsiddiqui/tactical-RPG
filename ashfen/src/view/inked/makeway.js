/* nobody walks through anybody. Whoever stands where another one has to come
   by makes way for him: he is off the middle of his tile before that one gets
   there, one foot after the other, and stands turned to him to let him past.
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
import { berth } from "./berth.js";
import { TILE, land } from "./figure.js";
import { aside, even, foothold, rise } from "./relief.js";
import { HEAD, SPINE, add, bend } from "./rooted.js";

/* how each of them does it.
   wide: how much room their body takes, from the middle of it. walks: how far they reach to their left and to their right as they walk, with all
   they carry. out, back: how long the step takes them. light: from 0, for one who always has a foot on the ground, to 1, for one who all but hops.
   high: how far they come off the ground in that, and sink: how far they go down into their knees as they come down. lean: how far they lean into
   it, radians. turn: the furthest they turn to whoever comes by, and look: how much their eyes go along with that one */
const MANNER = {
  kaelen: { wide: 0.5, walks: [0.55, 0.56], out: 0.34, back: 0.4, light: 0.6, high: 0.05, sink: 0.05, lean: 0.16, turn: 0.75, look: 1 },
  bram: { wide: 0.68, walks: [1.05, 0.98], out: 0.38, back: 0.46, light: 0, high: 0.01, sink: 0.08, lean: 0.12, turn: 0.45, look: 0.8 },
  doran: { wide: 0.62, walks: [0.7, 1.12], out: 0.36, back: 0.42, light: 0.3, high: 0.03, sink: 0.07, lean: 0.18, turn: 0.6, look: 1 },
  nessa: { wide: 0.45, walks: [0.73, 0.44], out: 0.3, back: 0.36, light: 1, high: 0.1, sink: 0.07, lean: 0.14, turn: 0.8, look: 0.9 },
  ilya: { wide: 0.55, walks: [0.84, 0.41], out: 0.38, back: 0.46, light: 0.2, high: 0.02, sink: 0.03, lean: 0.1, turn: 0.9, look: 0.8 },
  mira: { wide: 0.5, walks: [0.47, 1.03], out: 0.31, back: 0.38, light: 0.8, high: 0.05, sink: 0.05, lean: 0.12, turn: 0.8, look: 1 },
  garrick: { wide: 0.78, walks: [0.83, 1.25], out: 0.4, back: 0.5, light: 0, high: 0, sink: 0.08, lean: 0.1, turn: 0.35, look: 0.6 },
  soldier: { wide: 0.65, walks: [0.86, 1.05], out: 0.33, back: 0.38, light: 0.5, high: 0.04, sink: 0.05, lean: 0.08, turn: 0.3, look: 0.4 },
  sniper: { wide: 0.5, walks: [0.78, 0.57], out: 0.34, back: 0.42, light: 0.3, high: 0.01, sink: 0.12, lean: 0.14, turn: 0.6, look: 0.5 },
  mercenary: { wide: 0.55, walks: [0.67, 0.98], out: 0.36, back: 0.46, light: 0.3, high: 0.03, sink: 0.05, lean: 0.1, turn: 0.7, look: 1 },
  brigand: { wide: 0.7, walks: [0.76, 1.61], out: 0.38, back: 0.46, light: 0.1, high: 0.02, sink: 0.09, lean: 0.2, turn: 0.4, look: 0.8 },
  brigand2: { wide: 0.5, walks: [0.55, 0.95], out: 0.28, back: 0.34, light: 1, high: 0.11, sink: 0.12, lean: 0.2, turn: 0.6, look: 1 },
};
const SOON = 1.3;                // tiles before the middle of his tile whoever comes by is when he sets out
const PAST = 0.45;               // and how far past him, when he goes back
const FIRST = 0.15;              // seconds whoever sets out waits, if there is somebody right before him
const GOES = 0.24;               // how long it takes until nothing of this is left, for someone who has to walk or fight himself meanwhile
const TURNS = 7.4;               // how much of the way he still has to turn he turns in a second, see animUnit() in scene.js
const SLICE = Math.PI / 24;      // how finely it is looked how far what he carries goes, all round him

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const UP = new THREE.Vector3(0, 1, 0), V = () => new THREE.Vector3(), from = V(), to = V(), at = V();
const round = (by) => THREE.MathUtils.euclideanModulo(by + Math.PI, Math.PI * 2) - Math.PI;
const keyOf = (t) => t.x + t.y * 64;

/* what somebody carries, as points from where he stands: the corners of each thing, and three more along it */
const carried = ({ held, fighter: { root } }) => held.filter(({ of }) => of.visible).flatMap(({ of, ends }) => {
  const at = ends.map((p) => p.clone().applyMatrix4(of.matrixWorld).sub(root.position)), [tip] = at, butt = at.reduce((a, b) => (tip.distanceTo(b) > tip.distanceTo(a) ? b : a));
  return [...at, ...[0.25, 0.5, 0.75].map((k) => tip.clone().lerp(butt, k))];
});
/* and the same for him turned that far, as [x, z] */
const turned = (points, by) => { const s = Math.sin(by), c = Math.cos(by); return points.map((p) => [p.x * c + p.z * s, p.z * c - p.x * s]); };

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

export function createWay(pace) {
  const givers = new Set();
  return {
    /* u sets out along W, a walk of scene.js, and there are these units: whoever is on his way makes room for him */
    clear(u, W, units) {
      const tiles = [W.from, ...W.path], others = units.filter((o) => o.id !== u.id && o.hp > 0), all = W.path.length, { wide, walks } = MANNER[u.view.key];
      const people = others.map((o) => { const { x, z } = foothold(o.x, o.y); return { o, x, z, wide: MANNER[o.view.key].wide }; });
      const puts = (p, x, z, points, by = 0) => Object.assign(p, { x, z, has: turned(points, by).map(([a, b]) => [x + a / TILE, z + b / TILE]) });
      for (let n = 0; n < all - 1; n++) {
        const tile = W.path[n], own = people.find(({ o }) => o.x === tile.x && o.y === tile.y);
        if (!own) continue;
        const { o } = own, v = o.view, giver = v.gives ?? new Giver(o), how = giver.how, points = carried(v), home = foothold(tile.x, tile.y);
        givers.add(giver);
        const beside = people.filter((p) => p !== own && Math.hypot(p.x - home.x, p.z - home.z) < 2);
        for (const p of beside) if (!p.has) puts(p, p.x, p.z, carried(p.o.view));
        // he can turn so far, and then what he carries goes so far that way from him. It is asked for all over his tile, so it is noted down for every way round
        const turns = [0, 0.5, -0.5, 1, -1].map((k) => k * how.turn), held = turns.map((by) => turned(points, by - giver.turn)), far = [];
        const reach = (x, z) => (far[Math.round(Math.atan2(x, z) / SLICE) + 24] ??= Math.min(...held.map((ps) => ps.reduce((most, p) => Math.max(most, p[0] * x + p[1] * z), 0))));
        const spot = berth(tiles.slice(n, n + 3), { wide: how.wide, reach }, { wide, reach: (left) => walks[left ? 0 : 1], was: W.swerves?.get(keyOf(tiles[n])) }, beside);
        const { at } = giver, x1 = spot.x - home.x, z1 = spot.z - home.z;
        // and how much too near that comes to whoever comes by, at any time from when that one sets out for his tile until he is off it, or to anybody beside him
        const early = n ? SOON : 1 + FIRST * pace, nears = (by, ps) => {
          let most = 0;
          for (let k = -1; k <= 1; k += 0.2) {
            const p = (early + k) / pace / how.out, e = smoothstep(p, 0.02, 0.92), w = spot.passes(k), x = (w.x - home.x - lerp(at.x, x1, e)) * TILE, z = (w.z - home.z - lerp(at.z, z1, e)) * TILE;
            for (const [a, b] of turned(points, (by - giver.turn) * smoothstep(p, 0.06, 0.94))) most = Math.max(most, wide + 0.15 - Math.hypot(x - a, z - b));
          }
          for (const q of beside) for (const [a, b] of ps) most = Math.max(most, q.wide - Math.hypot((q.x - spot.x) * TILE - a, (q.z - spot.z) * TILE - b));
          return most;
        };
        // he turns the way that keeps it off them, and rather to him than from him
        const [, turn] = turns.map((by, i) => [1.2 * nears(by, held[i]) + 0.12 * Math.abs(round(spot.faces - o.anim.targetYaw - by)) + 0.03 * Math.abs(by), by]).sort((a, b) => a[0] - b[0])[0];
        puts(own, spot.x, spot.z, points, turn - giver.turn);
        (W.swerves ??= new Map()).set(keyOf(tile), spot.swerve);
        // how many tiles he has gone by now, and once he is through, or his walk is another one's business, more than it takes
        const gone = () => (u.anim.walk === W ? all - W.path.length + W.t : Infinity);
        giver.calls.push({ x: x1, z: z1, turn, view: u.view, gone, since: n ? n + 1 - SOON : -1, until: n + 1 + spot.ahead + PAST });
        if (!n) W.t = -FIRST * pace;
      }
    },
    /* everybody who is out of his place, dt seconds later */
    step(dt) { if (dt > 0) for (const g of givers) if (g.v.gives !== g || !g.step(dt)) { g.ends(); givers.delete(g); } },
    /* where W has its walker, k of the way from the one tile to the next, and how far that turns him from the straight way, in W.veer */
    way(W, k, out) {
      const { from: a, to: b, swerves } = W;
      foothold(a.x, a.y, from); foothold(b.x, b.y, to);
      out.lerpVectors(from, to, k).x += aside(a, b) * Math.sin(Math.PI * k);
      W.veer = 0;
      const s0 = swerves?.get(keyOf(a)), s1 = swerves?.get(keyOf(b));
      if (s0 || s1) {
        const e = smoothstep(k, 0, 1), x = (s1?.x ?? 0) - (s0?.x ?? 0), z = (s1?.z ?? 0) - (s0?.z ?? 0), quick = 6 * k * (1 - k);
        out.x += (s0?.x ?? 0) + x * e; out.z += (s0?.z ?? 0) + z * e;
        to.sub(from); W.veer = round(Math.atan2(to.x + x * quick, to.z + z * quick) - Math.atan2(to.x, to.z));
      }
      return out.setY(rise(out.x, out.z));
    },
  };
}
