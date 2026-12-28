/* the fight, seen: whoever attacks walks at the enemy, and while he is still
   walking the camera falls out of the sky to the two of them. On the way
   down the land spreads out to its true size, both change from chibi to
   real proportions, and he goes on walking, over the real ground, until he
   stands in front of him. If he stood beside him to begin with there is no
   walk, and the camera comes down on the two of them as they are. Then the
   blows, and the same again backward.
   If one of them stands higher than the other they do not fight in the
   middle of a tile but on the way between the two, one at the head of the
   slope or the steps and one at the foot.
   Whoever strikes from two tiles off, with a bow or a spell, stays there.
   Then each of the two stands on the tile that is his own, on the side of it
   that looks to the other, and there is a stretch of open ground between them
   that the camera has to cross.
   scene.js asks for two things here, a director and an attack player, and
   these answer to the same names as the ones in camera.js and attacks.js,
   so it plays core's events just as it always did and does not know what it
   is looking at.

   mix runs from 0, over the board, to 1, in the 1 to 1 scene. Everything
   that changes on the way hangs off that one number. */

import * as THREE from "three";
import { RISE } from "../../remake/fighter.js";
import { tween, easeInOutQuad, AFTER_BLOW_MS, AFTER_CRIT_MS } from "../anim.js";
import { fade } from "../../remake/ash.js";
import { LEAN } from "../../remake/lean.js";
import { playCritCharge } from "../audio.js";
import { CX, CZ } from "../../core/map.js";
import { LIFE, TILE, land } from "./figure.js";
import { mend, strike } from "./moves.js";
import { climb, foothold, lowered, paved, rise } from "./relief.js";

const FALL_MS = 1400, RISE_MS = 1300;
const GAP = 2.95;                          // metres between them when they fight, as in the first duel
const WIDER = 3.6;                         // and when there is a slope between them
const STEP = 1.2, SLOW = 0.55;             // how quick his steps are over the real ground, against the walk as it was made, and his pace as he comes to a stop, in metres a second
const LEFT = 1.4;                          // metres he has still to go when the camera is down
const SETTLE_MS = 380;                     // from his last step to the first blow
const HUD_ROOM = 0.075;                    // the battle panel lies over the foot of the picture, so the picture moves up by this much of its height
const NEAREST = 0.5;                       // metres the lens keeps from the ground

/* the shots of duel.js. x runs along the pair, toward whoever is struck, z
   toward the camera, from the ground halfway between them. In meet he is
   still on his way, and there is more of the place to see */
const SHOTS = {
  meet: { pos: [-1.5, 1.05, 8.4], at: [-0.75, 1.42, 0], fov: 33 },
  wide: { pos: [0.1, 1.42, 7.3], at: [0.03, 1.12, 0], fov: 27 },
  mend: { pos: [0.75, 1.3, 4.7], at: [-1.12, 1.5, 0], fov: 28 },      // someone who heals, and then whoever is healed
  mended: { pos: [-0.35, 1.25, 5.3], at: [1.2, 1.2, 0], fov: 29 },
  close: { pos: [-2.7, 1.5, 4.9], at: [0, 1.12, 0], fov: 30 },
  low: { pos: [-2.1, 0.5, 4.1], at: [0.1, 1.3, 0], fov: 34 },
  leap: { pos: [-1.2, 0.62, 6.6], at: [-0.45, 1.62, 0], fov: 35 },      // room over the two of them for someone who jumps. It closes in to low as he comes down
  fall: { pos: [-1.9, 1, 5.4], at: [0.4, 0.75, 0], fov: 29 },
  flung: { pos: [-1.5, 0.85, 6.2], at: [0.85, 0.85, 0], fov: 29 },     // the same, for someone who comes down a good way off
};
/* and those of a fight from afar. on: whether x is counted from the one who strikes, -1, or from the one who is struck, 1.
   z runs partly away from the line between them, if that does not lie straight across the picture */
const FAR_SHOTS = {
  wide: { pos: [0.1, 2.1, 1], at: [0, 1.25, 0], fov: 27, fit: 1.35 },      // as far off as it takes to have both in it, with so many metres to spare on either side
  aim: { on: -1, pos: [2.0, 1.32, 4.1], at: [0.32, 1.28, 0], fov: 31 },
  behind: { on: -1, pos: [-1.75, 1.72, 1.05], at: [3.4, 1.3, 0], fov: 36 },
  struck: { on: 1, pos: [-2.5, 1.35, 4.4], at: [-0.12, 1.15, 0], fov: 31 },
  fall: { on: 1, pos: [-2.1, 1, 5.2], at: [0.15, 0.75, 0], fov: 30 },
  flung: { on: 1, pos: [-1.8, 0.85, 6], at: [0.6, 0.85, 0], fov: 30 },
};
const CLEAR = 2.6;                         // and how far anyone else keeps back from the line between them
const FADE = [0.06, 0.55];                 // from when until when on the way down whoever is on the camera's side fades away. On the way up it is the same backwards
const OWN = 4.6;                           // metres from the middle of such a fight to either of them, at the least

export const afar = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 1;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const middle = (u) => { const p = V(u.x - CX, 0, u.y - CZ); return p.setY(rise(p.x, p.z)); };       // of the tile a unit is on
const tiled = ({ root: { position: p } }) => V(Math.round(p.x + CX) - CX, p.y, Math.round(p.z + CZ) - CZ);       // and the same from where he stands
const nextTo = (p, ...units) => units.some((u) => Math.max(Math.abs(p.x + CX - u.x), Math.abs(p.z + CZ - u.y)) < 1.5);        // whether that is on a tile beside one of theirs, corners too
const { lerp, smoothstep, clamp } = THREE.MathUtils;
const plunge = (k) => { const e = k * k * k * (k * (k * 6 - 15) + 10); return lerp(e, easeInOutQuad(k), 0.25); };   // off gently, then all at once

/* a view as a point looked at and where the camera is round it */
const polar = (pos, at) => { const d = pos.clone().sub(at), dist = d.length(); return { at: at.clone(), dist, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(clamp(d.y / dist, -1, 1)) }; };

/* the way he walks: from where he is on the map, through the middle of his
   own tile if that still lies ahead, to end, which is GAP from the enemy. It is drawn in
   tiles, and in the time it takes him the land grows under it, so how fast
   he gets along it is worked out beforehand, a step at a time: `more` is
   what he has to add to his pace on the way down to arrive with togo to go.
   begin: his pace as it starts, in metres a second */
function approach(from, via, end, begin, stride, togo) {
  const at = V(0, 0, 0);
  const path = from.distanceTo(via) < 0.02 ? new THREE.LineCurve3(from, end) : new THREE.QuadraticBezierCurve3(from, via, end);
  const len = path.getLength(), DT = 5;
  let brake = 300;                       // how soon he is down to the pace he wants, in ms
  const walk = (more, until) => {
    const gone = [0], pace = [begin];
    for (let t = DT, u = 0, v = begin; u < len - 1e-4 && t <= until; t += DT) {
      const down = Math.min(1, t / FALL_MS), left = (len - u) * TILE * LIFE ** plunge(down);
      const want = Math.max(SLOW, (stride * STEP + more * (1 - down)) * Math.min(1, 0.25 + left / 0.7));
      v += (want - v) * (1 - Math.exp(-DT / (begin > 0 ? brake : 200)));
      u = Math.min(len, u + (v / (TILE * LIFE ** plunge(down))) * (DT / 1000));
      gone.push(u); pace.push(v);
    }
    return { gone, pace };
  };
  const toGo = (more) => (len - walk(more, FALL_MS).gone.at(-1)) * TILE * LIFE;
  while (brake > 60 && toGo(-4) < togo) brake *= 0.75;       // on a short way he has to slow down sooner, or he would be there before the camera
  let lo = -4, hi = 4;
  for (let i = 0; i < 12; i++) { const more = (lo + hi) / 2; if (toGo(more) > togo) lo = more; else hi = more; }
  const { gone, pace } = walk(lo, 9000);
  const read = (a, t) => { const i = Math.min(a.length - 1, t / DT), n = Math.floor(i); return n >= a.length - 1 ? a[a.length - 1] : lerp(a[n], a[n + 1], i - n); };
  return {
    ms: Math.max(FALL_MS, gone.length * DT),
    at: (t) => path.getPointAt(Math.min(1, read(gone, t) / len), at),
    yaw: (t) => { const d = path.getTangentAt(Math.min(1, read(gone, t) / len)); return Math.atan2(d.x, d.z); },
    pace: (t) => (t > gone.length * DT ? 0 : read(pace, t)),
  };
}

export function createExchange({ fx, cast, isEnabled, onHit }) {
  const shot = { pos: V(0, 5, 10), at: V(0, 0, 0), fov: 30, roll: 0 };
  let mix = 0, up = 0, shake = 0, time = 0, cutId = 0, pair = null, struck = new Set(), coming = [], straight = new Set(), swift = false, odd = false, back = 1;      // back: how many times further off the camera is than it would be in a wide window
  const target = V(0, 0, 0), jolt = V(0, 0, 0), beam = V(0, 0, 0), spot = V(0, 0, 0), home = V(0, 0, 0);

  const move = (s, ms, ease = easeInOutQuad) => {
    const id = ++cutId, p0 = shot.pos.clone(), a0 = shot.at.clone(), f0 = shot.fov, r0 = shot.roll;
    return tween(ms, (k) => {
      if (id !== cutId) return;
      const e = ease(k);
      shot.pos.lerpVectors(p0, s.pos, e); shot.at.lerpVectors(a0, s.at, e); shot.fov = lerp(f0, s.fov, e); shot.roll = lerp(r0, s.roll ?? 0, e);
    });
  };
  const cut = (s) => { cutId++; shot.pos.copy(s.pos); shot.at.copy(s.at); shot.fov = s.fov; shot.roll = s.roll ?? 0; };
  /* one of SHOTS, for whoever comes along dir */
  const framed = (name, dir) => {
    const s = (pair.half && FAR_SHOTS[name]) || SHOTS[name], from = s.on ? pair.mid.clone().addScaledVector(dir, s.on * pair.half).setY(standing(s.on * dir.dot(pair.way))) : pair.mid;
    const back = s.fit ? (pair.half + s.fit) / (Math.tan(s.fov * Math.PI / 360) * 1.62) : 1, side = s.on ? pair.beside : pair.toward;
    const out = ([x, y, z]) => from.clone().addScaledVector(dir, x).addScaledVector(side, z * back).add(V(0, y, 0));
    return { pos: out(s.pos), at: out(s.at), fov: s.fov, roll: 0 };
  };
  /* how high the ground is under the one who stands that way along the line, in metres */
  const standing = (way) => pair.both[way < 0 ? 0 : 1].root.position.y * TILE;

  /* what moves.js may do with the camera. With the cinematics off, or on
     the board, there is no shot to move, and it all comes to nothing */
  const cam = {
    get live() { return !!pair && mix > 0.99; },
    get far() { return !!pair?.half; },          // whether they stand two tiles off
    get toward() { return pair ? pair.toward : V(0, 0, 1); },
    right: (dir) => (!pair || dir.dot(pair.x) > 0 ? 1 : -1),        // whether that way runs to the right of the picture
    move(s, ms, ease) { return pair ? move(s, ms, ease) : Promise.resolve(); },
    cut(s) { if (pair) cut(s); },
    /* on: how much further along dir than the shot is made for */
    shot(name, dir, now = false, ms = 420, on = 0) {
      if (!pair) return;
      const s = framed(name, dir);
      if (on) for (const p of [s.pos, s.at]) p.addScaledVector(dir, on);
      if (now) cut(s); else move(s, ms);
    },
    home(ms) { if (pair) move(framed("wide", pair.x), ms); },
    /* over to whoever is being shot at along dir, together with the arrow */
    follow(dir, ms) { if (!pair) return; move(framed("struck", dir), ms * 1.06, (k) => { swift = k < 0.85; return smoothstep(k, 0.12, 1); }); },
    shake(v) { if (isEnabled()) shake = Math.max(shake, pair ? v : v * 0.5); },
    hit: onHit,
  };

  /* k: from chibi to real. way: how much of the time on the way down has gone by, or is left on the way up.
     Whoever has fallen turns back into a chibi with the rest of them, and is one by the time he falls to ash */
  const build = (k, way = k) => {
    for (const v of pair.both) v.grow(k);
    odd = !odd;      // on a phone half of those at the back in one frame and half in the next, for as long as it is all a blur
    pair.behind.forEach((v, i) => { if (!LEAN || k <= 0 || k >= 1 || i % 2 === +odd) v.build.to(k); });
    for (const [v, z] of pair.between) {
      v.shift.copy(pair.beside).multiplyScalar(z * k);
      const p = v.root.position; land.find(land.place(p, spot).add(v.shift), spot); v.shift.y = (rise(spot.x, spot.z) - p.y) * TILE;      // there may be steps where he stands back to
    }
    fade(pair.before.map((v) => v.fighter), 1 - smoothstep(way, ...FADE));
    for (const v of cast) { v.adrift = k > 0 && k < 1 && !pair.both.includes(v); v.away = pair.before.includes(v) && way > 0; }
  };
  /* the others stay on their tiles, and by the time the camera is down those
     are as far off as they really are: at the back of the picture, or out of
     it. Whoever is at the back changes build along with the two who fight.
     Whoever is on the camera's side of them is left out of it, for in a
     narrow window the camera is further off than the next tile, and he would
     stand right before it. He keeps to his tile and fades on the way down,
     and is there again on the way up. So does everyone who is not on a tile
     next to one of the two: a fight has a few people in it and not a dozen,
     and nobody who is gone is moved or drawn */
  const around = () => {
    const { both, src, tgt, at, mid, toward, x } = pair;
    for (const v of cast) {
      if (both.includes(v) || v.fallen) continue;
      const go = tiled(v);
      if (!nextTo(go, src, tgt)) { pair.before.push(v); continue; }
      go.sub(at).multiplyScalar(TILE * LIFE).addScaledVector(at, TILE).sub(mid);
      const off = -go.dot(toward);
      if (off < -1) pair.before.push(v); else if (off > 1 && Math.abs(go.dot(x)) < 8 + off) pair.behind.push(v);
    }
  };

  /* keeps the two of them in place while the land spreads or closes up under
     them: a tile apart on the board, and as far as a fight needs in one. Only
     the point it spreads from stays where it is. If they are level that is
     the enemy, and if not it is the middle of the climb between them */
  const set = (v, from, metres, aside) => { const p = v.root.position; p.copy(pair.at).addScaledVector(pair.way, lerp(from, metres, mix) / (TILE * land.s)).addScaledVector(aside, 1 - mix); p.y = rise(p.x, p.z); };
  const stand = (who = 3) => {
    const { both: [A, D], src, tgt, at, foe, via, way, near, far } = pair, off = (p) => (p.x - at.x) * way.x + (p.z - at.z) * way.z;
    // on the map either of them may stand a little beside the middle of his tile
    if (who & 1) set(A, off(via) * TILE, near, foothold(src.x, src.y, home).sub(via));
    if (who & 2) set(D, off(foe) * TILE, far, foothold(tgt.x, tgt.y, home).sub(foe));
  };

  /* two who fight from afar. Each stands as near the middle as his own tile goes, where that is level. Whoever
     is on the line between them stands back from it, and whoever is in front of it, or not next to either of them, is left out of the picture */
  const apart = (src, tgt) => {
    const A = src.view, D = tgt.view, foe = middle(tgt), via = middle(src), { toward } = director.side(src, tgt);
    const at = via.clone().lerp(foe, 0.5), way = foe.clone().sub(via).setY(0).normalize(), most = foe.clone().sub(via).setY(0).length() / 2 * TILE * LIFE;
    const own = (s, home) => { let m = Math.min(OWN, most); while (m < most && Math.abs(rise(at.x + way.x * s * m / (TILE * LIFE), at.z + way.z * s * m / (TILE * LIFE)) - home.y) > 0.012) m += 0.1; return m; };
    const near = own(-1, via), far = own(1, foe), beside = toward.clone().addScaledVector(way, -toward.dot(way)).normalize();
    const mid = at.clone().multiplyScalar(TILE).addScaledVector(way, (far - near) / 2).setY((foe.y + via.y) / 2 * TILE);
    pair = { both: [A, D], src, tgt, foe, via, way, at, slope: null, near: -near, far, half: (near + far) / 2, x: V(toward.z, 0, -toward.x), toward, beside, mid, between: [], before: [], behind: [] };
    A.build.tilt = (foe.y - via.y) * TILE / (near + far) * 0.6; D.build.tilt = -A.build.tilt;
    for (const v of cast) {
      if (v === A || v === D || v.fallen) continue;
      const home = tiled(v), go = home.clone().sub(at).multiplyScalar(TILE * LIFE).addScaledVector(way, (near - far) / 2), off = -go.dot(beside), along = Math.abs(go.dot(way));
      if (off < -1.5 || !nextTo(home, src, tgt)) { pair.before.push(v); continue; }
      if (off < CLEAR) { if (along < pair.half + 1) pair.between.push([v, off - CLEAR + home.sub(v.root.position).dot(beside) * TILE * LIFE]); }
      else if (along > pair.half + 5 + off * 1.2) continue;
      pair.behind.push(v);
    }
  };

  /* the two who fight, where each of them is to stand, and which way the camera looks. src has yet to come up */
  const meet = (src, tgt) => {
    if (afar(src, tgt)) { apart(src, tgt); struck = new Set(); land.spread(1, pair.at); src.anim.state = tgt.anim.state = "led"; return pair; }
    const A = src.view, D = tgt.view, foe = middle(tgt), via = middle(src), { toward } = director.side(src, tgt);
    const way = foe.clone().sub(via).setY(0).normalize(), slope = climb(src, tgt), above = foe.y > via.y;
    const at = slope ? (above ? foe : via).clone().addScaledVector(way, above ? -slope : slope) : foe;
    pair = { both: [A, D], src, tgt, foe, via, way, at, slope, near: slope ? -WIDER / 2 : -GAP, far: slope ? WIDER / 2 : 0, x: V(toward.z, 0, -toward.x), toward, mid: at.clone().multiplyScalar(TILE).addScaledVector(way, slope ? 0 : -GAP / 2).setY((foe.y + (slope ? via.y : foe.y)) / 2 * TILE) };
    Object.assign(pair, { beside: toward, between: [], before: [], behind: [] });
    around();
    struck = new Set();
    land.spread(1, at);
    src.anim.state = tgt.anim.state = "led";       // from here on scene.js leaves them where they are
    if (slope) { A.build.tilt = (foe.y - via.y) * TILE / WIDER; D.build.tilt = -A.build.tilt; }      // they look each other in the eye
    return pair;
  };

  /* it is over, and everyone is as he was before it. Those at the back have grown as well, so no fight may be dropped for another without this */
  const part = () => {
    const { src, tgt, both: [A, D] } = pair;
    build(0);
    foothold(src.x, src.y, A.root.position); foothold(tgt.x, tgt.y, D.root.position); src.anim.state = tgt.anim.state = "idle";
    A.build.tilt = D.build.tilt = 0;
    mix = 0; pair = null; land.spread(1);
  };

  /* the moment before the first blow. If that is a critical, its buildup begins here */
  const breath = () => { if (coming[0]?.crit) playCritCharge(SETTLE_MS / 1000 + RISE); return tween(SETTLE_MS, () => {}); };

  const director = {
    get enabled() { return isEnabled(); },
    get active() { return mix > 0; },
    fights: (v) => !!pair?.both.includes(v),
    get mix() { return mix; },
    get swift() { return swift; },        // whether the camera goes so fast that it smears
    target,
    /* the ground between the camera and the two of them, for look.js to
       clear of trees and walls. It is swept from beyond the edge of the
       board to just in front of them on the way down */
    between(out) {
      if (!pair) return out.set(0, 0, 1);
      const { beside, mid, half } = pair;
      return out.set(beside.x, beside.z, mid.x * beside.x + mid.z * beside.z + lerp(60, half ? -CLEAR * 0.7 : 0.9, smoothstep(mix, 0.1, 0.8)));
    },
    /* which land is between the camera and the two of them, for clearing.js to take down. Not on the floor of the keep, nor on the steps up to it */
    get front() { return pair && !paved(pair.src.x, pair.src.y) && !paved(pair.tgt.x, pair.tgt.y) ? { at: pair.at, toward: pair.beside } : null; },
    /* the ground they fight on, in tiles, for turf.js to sow. reach: how much of it there is between them and the foot of the picture, in metres */
    get field() {
      if (!pair) return null;
      const { mid, at, half, way, toward, slope } = pair;
      return { mid: spot.copy(mid).addScaledVector(at, -TILE).divideScalar(TILE * LIFE).add(at), half: half || (slope ? WIDER : GAP) / 2, way, toward, reach: 0.72 * back * (half ? (half + FAR_SHOTS.wide.fit) / 0.39 : SHOTS.meet.pos[2]) };
    },
    /* what the light and the backdrop go by: the middle of the fight, which
       way round it the camera looks, and whether the player's man is on the right */
    scene(out) {
      if (!pair) return { mid: out.set(0, 0, 0), yaw: 0, flip: false };
      /* the lamp by the camera is too near to shine on two who are far apart, so it turns to whoever is looked at, and is further off and brighter while both are in the picture */
      let lamp = null, off = 1;
      if (pair.half) {
        off = clamp(shot.pos.distanceTo(shot.at) / 9, 1, 1.7);
        lamp = beam.copy(shot.at).sub(pair.mid); const x = clamp(lamp.dot(pair.way), -pair.half, pair.half);
        lamp.copy(pair.mid).addScaledVector(pair.way, x);
      }
      return { mid: out.copy(pair.mid), yaw: Math.atan2(pair.toward.x, pair.toward.z), flip: pair.way.dot(pair.x) > 0 !== (pair.src.team === "player"), lamp, off };
    },
    shake() {},                // the blows see to their own
    /* which side the camera comes down on: one that looks across the fight
       and not along it. If they stand east and west of each other that is the
       south, for the keep lies open there. If they stand north and south of
       each other it is whichever has the player on the left, so coming at an
       enemy from below is seen against the west, and from above against the
       east. mirror: whether that puts the attacker on the right */
    side(src, tgt) {
      if (Math.abs(tgt.x - src.x) >= Math.abs(tgt.y - src.y)) return { toward: V(0, 0, 1), mirror: tgt.x < src.x };
      const mirror = tgt.team === "player" && src.team !== "player", below = mirror ? tgt.y > src.y : src.y > tgt.y;
      return { toward: V(below ? 1 : -1, 0, 0), mirror };
    },
    /* src walks, tgt waits for him. led is his pace if he is walking already.
       If he has come to stand beside him before this, he stays where he is */
    async flyIn(src, tgt) {
      const A = src.view, from = A.root.position.clone(), { way, via, at, slope } = meet(src, tgt);
      if (pair.half || (!A.led && from.distanceTo(foothold(src.x, src.y, home)) < 0.02)) {
        src.anim.targetYaw = Math.atan2(way.x, way.z);
        cut(framed("wide", way));
        await tween(FALL_MS, (k) => { mix = plunge(k); land.spread(LIFE ** mix); build(smoothstep(k, 0.18, 0.95), k); stand(); });
        shake = Math.max(shake, 0.45);
        await breath();
        return;
      }
      const walk = approach(from, via, at.clone().addScaledVector(way, pair.near / (TILE * LIFE)), A.led, A.stride, slope ? LEFT / 2 : LEFT);
      const last = walk.ms - FALL_MS;
      let landed = false;
      cut(framed("meet", way));
      await tween(walk.ms, (k) => {
        const t = k * walk.ms, f = Math.min(1, t / FALL_MS);
        mix = plunge(f);
        land.spread(LIFE ** mix);
        build(smoothstep(f, 0.18, 0.95), f);
        const p = A.root.position.copy(walk.at(t)); p.y = rise(p.x, p.z); A.led = walk.pace(t);
        stand(2);
        src.anim.targetYaw = walk.yaw(t);
        if (f >= 1 && !landed) { landed = true; shake = Math.max(shake, 0.45); move(framed("wide", way), Math.max(300, last) + SETTLE_MS * 0.6); }
      });
      mix = 1; build(1); A.led = 0;
      await breath();
    },
    async flyOut() {
      const { both: [A, D] } = pair, flung = [A, D].filter((v) => v.thrown).map((v) => [v, v.shift.clone()]);
      await tween(RISE_MS, (k) => {
        mix = 1 - plunge(k);
        for (const [v, was] of flung) v.shift.copy(was).multiplyScalar(lerp(v.thrown / was.length(), 1, mix));      // whoever was thrown off his tile lies on it again
        if (mix < 0.4) for (const { fighter: f } of [A, D]) f.archery?.gather();
        land.spread(LIFE ** mix);
        build(1 - smoothstep(k, 0.05, 0.82), 1 - k);
        stand();
      });
      part();
    },
    /* a fight between the two of them as it is k of the way down to it, for
       look.js to draw before there has been one. Nothing is played. Without
       them there is none any more, and look.js puts them back */
    pose(src, tgt, k) {
      if (pair && pair.src !== src) part();
      if (!src) return;
      const { both: [A, D], way } = pair ?? meet(src, tgt);
      mix = k; land.spread(LIFE ** mix); build(k); stand();
      A.root.rotation.y = Math.atan2(way.x, way.z); D.root.rotation.y = A.root.rotation.y + Math.PI;
      cut(framed("wide", way));
    },
    /* orbit is where scene.js has the camera over the board, in tiles */
    apply(camera, orbit, dtMs, h) {
      const dt = dtMs / 1000;
      time += dt;
      shake = Math.max(0, shake - dt * 3.2);
      const A = polar(orbit.pos.clone().multiplyScalar(TILE), orbit.target.clone().multiplyScalar(TILE));
      let roll = 0;
      back = Math.max(1, 1.62 / camera.aspect);
      if (mix > 0) {
        /* on a narrow screen, step back until both of them fit, but not from a face */
        const B = polar(shot.pos.clone().sub(shot.at).multiplyScalar(lerp(1, back, smoothstep(shot.at.distanceTo(shot.pos), 1.5, 3))).add(shot.at), shot.at);
        const turn = THREE.MathUtils.euclideanModulo(B.yaw - A.yaw + Math.PI, Math.PI * 2) - Math.PI;
        A.at.lerp(B.at, mix); A.dist = Math.exp(lerp(Math.log(A.dist), Math.log(B.dist), mix));
        // nose down for most of the way, and level only at the last
        A.yaw += turn * mix; A.pitch = lerp(A.pitch, B.pitch, mix ** 1.7) + 0.22 * Math.sin(Math.PI * mix) * (1 - mix);
        camera.fov = lerp(orbit.fov, shot.fov, mix) + 9 * Math.sin(Math.PI * mix);
        roll = shot.roll * mix;
      } else camera.fov = orbit.fov;
      up = mix * HUD_ROOM;
      target.copy(A.at);
      camera.position.set(Math.sin(A.yaw) * Math.cos(A.pitch), Math.sin(A.pitch), Math.cos(A.yaw) * Math.cos(A.pitch)).multiplyScalar(A.dist).add(A.at);
      if (mix > 0) {
        land.find(camera.position, spot);
        camera.position.y = Math.max(camera.position.y, Math.max(0, rise(spot.x, spot.z) - lowered(spot.x, spot.z)) * TILE + NEAREST);
        camera.position.x += Math.sin(time * 0.31) * 0.05 * mix; camera.position.y += Math.sin(time * 0.43 + 1) * 0.025 * mix;     // a hand holds it
      }
      if (shake > 0) camera.position.add(jolt.set(Math.sin(time * 91), Math.sin(time * 113 + 2), 0).multiplyScalar(shake * shake * 0.007 * A.dist));
      camera.near = lerp(2, 0.2, smoothstep(mix, 0, 0.5)); camera.far = 400;
      camera.lookAt(A.at);
      camera.rotateZ(roll);
      const { w } = h;
      if (up > 0) camera.setViewOffset(w, h.h, 0, h.h * up, w, h.h); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    },
  };

  return {
    director, cam,
    attacks: {
      /* blows: the events of the exchange, in order */
      begin(blows) {
        struck = new Set(); coming = blows.filter((e) => e.type === "strike");
        // whether each is followed at once by another from the same one. After one that brings a new level there is something to read first
        straight = new Set(blows.filter((e, i) => e.type === "strike" && blows[i + 1]?.type === "strike" && blows[i + 1].srcId === e.srcId));
      },
      async play(src, tgt, { hit, dmg, crit, dead, onImpact }) {
        const again = struck.has(src.id), flows = straight.has(coming[0]);
        struck.add(src.id);
        coming = coming.slice(1);
        const [then] = coming;
        const both = [src.view, tgt.view];
        for (const v of both) v.detail(true);       // with the cinematics off it is fought up on the map
        await (src.team === tgt.team ? mend : strike)({ fx, cam }, src.view, tgt.view, { hit, dmg, crit, dead, again, more: then?.srcId === src.id, next: then?.crit ? (crit ? AFTER_CRIT_MS : AFTER_BLOW_MS) / 1000 : null,
          then: flows ? { hit: then.hit, dmg: then.dmg, crit: then.hit && then.crit, dead: then.hit && then.hpAfter <= 0 } : null, onImpact });
        if (!pair && !src.view.flow) for (const v of both) v.detail(false);
      },
    },
  };
}
