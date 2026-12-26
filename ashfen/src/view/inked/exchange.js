/* the fight, seen: the camera's fall from the board to the two of them, the
   change from chibi to real proportions on the way, the blows, and the same
   again backward. scene.js asks for two things here, a director and an
   attack player, and these answer to the same names as the ones in
   camera.js and attacks.js, so it plays core's events just as it always
   did and does not know what it is looking at.

   mix runs from 0, over the board, to 1, in the 1 to 1 scene. Everything
   that changes on the way hangs off that one number. */

import * as THREE from "three";
import { tween, easeInOutQuad } from "../anim.js";
import { TILE } from "./figure.js";
import { strike } from "./moves.js";

const FLY_MS = 1450, SWING_MS = 650;       // the fall takes this long, and up to this much more if it has half way round to go
const UP_MS = 1250;
const HUD_ROOM = 0.075;                    // the battle panel lies over the foot of the picture, so the picture moves up by this much of its height
const NEAREST = 0.55;                      // metres the lens keeps from the ground

/* the shots, as in duel.js but closer, for two who are one tile apart. x runs
   along the pair, toward whoever is struck, z toward the camera, from the
   ground halfway between them */
const SHOTS = {
  wide: { pos: [0, 1.45, 6.9], at: [0, 1.06, 0], fov: 27 },
  close: { pos: [-2.2, 1.55, 5.1], at: [0.05, 1.08, 0], fov: 29 },
  low: { pos: [-1.8, 0.62, 4.5], at: [0.1, 1.2, 0], fov: 33 },
  fall: { pos: [-1.7, 1.15, 5.5], at: [0.35, 0.8, 0], fov: 29 },
};
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const { lerp, smoothstep, clamp } = THREE.MathUtils;
const slow = (k) => { const e = k * k * k * (k * (k * 6 - 15) + 10); return lerp(e, easeInOutQuad(k), 0.35); };   // off gently, on gently

/* a view as a point looked at and where the camera is round it */
const polar = (pos, at) => { const d = pos.clone().sub(at), dist = d.length(); return { at: at.clone(), dist, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(clamp(d.y / dist, -1, 1)) }; };

export function createExchange({ fx, isEnabled, ground, onHit }) {
  const shot = { pos: V(0, 5, 10), at: V(0, 0, 0), fov: 30, roll: 0 };
  let mix = 0, up = 0, shake = 0, time = 0, cutId = 0, pair = null, struck = new Set();
  const target = V(0, 0, 0), jolt = V(0, 0, 0);

  const move = (s, ms, ease = easeInOutQuad) => {
    const id = ++cutId, p0 = shot.pos.clone(), a0 = shot.at.clone(), f0 = shot.fov, r0 = shot.roll;
    return tween(ms, (k) => {
      if (id !== cutId) return;
      const e = ease(k);
      shot.pos.lerpVectors(p0, s.pos, e); shot.at.lerpVectors(a0, s.at, e); shot.fov = lerp(f0, s.fov, e); shot.roll = lerp(r0, s.roll ?? 0, e);
    });
  };
  const cut = (s) => { cutId++; shot.pos.copy(s.pos); shot.at.copy(s.at); shot.fov = s.fov; shot.roll = s.roll ?? 0; };
  /* one of SHOTS, for a blow struck along dir */
  const framed = (name, dir) => {
    const s = SHOTS[name], out = ([x, y, z]) => pair.mid.clone().addScaledVector(dir, x).addScaledVector(pair.toward, z).add(V(0, y, 0));
    return { pos: out(s.pos), at: out(s.at), fov: s.fov, roll: 0 };
  };

  /* what moves.js may do with the camera. With the cinematics off, or on
     the board, there is no shot to move, and it all comes to nothing */
  const cam = {
    get live() { return !!pair && mix > 0.99; },
    get toward() { return pair ? pair.toward : V(0, 0, 1); },
    right: (dir) => (!pair || dir.dot(pair.x) > 0 ? 1 : -1),        // whether that way runs to the right of the picture
    move(s, ms, ease) { return pair ? move(s, ms, ease) : Promise.resolve(); },
    cut(s) { if (pair) cut(s); },
    shot(name, dir, now = false, ms = 420) { if (!pair) return; if (now) cut(framed(name, dir)); else move(framed(name, dir), ms); },
    home(ms) { if (pair) move(framed("wide", pair.x), ms); },
    shake(v) { if (isEnabled()) shake = Math.max(shake, pair ? v : v * 0.5); },
    hit: onHit,
  };

  const build = (k) => { for (const v of pair.both) if (!v.fallen) v.build.to(k); };

  const director = {
    get enabled() { return isEnabled(); },
    get active() { return mix > 0; },
    get mix() { return mix; },
    target,
    /* the ground between the camera and the two of them, for look.js to
       clear of trees and walls. It is swept from beyond the edge of the
       board to just in front of them on the way down */
    between(out) {
      if (!pair) return out.set(0, 0, 1);
      return out.set(pair.toward.x, pair.toward.z, pair.mid.dot(pair.toward) + lerp(30, 0.55, smoothstep(mix, 0.1, 0.8)));
    },
    shake() {},                // the blows see to their own
    /* the player's unit is on the left whichever way the two of them stand,
       as on the battle panel, so the camera goes to whichever side that takes */
    async flyIn(src, tgt, { leftIsSource }) {
      const l = (leftIsSource ? src : tgt).view, r = (leftIsSource ? tgt : src).view;
      const a = l.root.position.clone().multiplyScalar(TILE), b = r.root.position.clone().multiplyScalar(TILE), x = b.clone().sub(a).setY(0).normalize();
      pair = { both: [l, r], x, toward: x.clone().cross(UP), mid: a.add(b).multiplyScalar(0.5) };
      struck = new Set();
      cut(framed("wide", x));
      const round = Math.abs(Math.atan2(pair.toward.x, pair.toward.z)) / Math.PI;
      await tween(FLY_MS + SWING_MS * round, (k) => { mix = slow(k); build(smoothstep(k, 0.12, 0.94)); });
      mix = 1; build(1);
    },
    async flyOut() {
      const round = Math.abs(Math.atan2(pair.toward.x, pair.toward.z)) / Math.PI;
      await tween(UP_MS + SWING_MS * round, (k) => { mix = 1 - slow(k); build(1 - smoothstep(k, 0.06, 0.88)); });
      build(0);
      mix = 0; pair = null;
    },
    /* orbit is where scene.js has the camera over the board, in tiles */
    apply(camera, orbit, dtMs, h) {
      const dt = dtMs / 1000;
      time += dt;
      shake = Math.max(0, shake - dt * 3.2);
      const A = polar(orbit.pos.clone().multiplyScalar(TILE), orbit.target.clone().multiplyScalar(TILE));
      let roll = 0;
      if (mix > 0) {
        /* on a narrow screen, step back until both of them fit */
        const back = Math.max(1, 1.5 / camera.aspect), B = polar(shot.pos.clone().sub(shot.at).multiplyScalar(lerp(1, back, 1 - smoothstep(shot.at.distanceTo(shot.pos), 3, 1.5))).add(shot.at), shot.at);
        const turn = THREE.MathUtils.euclideanModulo(B.yaw - A.yaw + Math.PI, Math.PI * 2) - Math.PI;
        A.at.lerp(B.at, mix); A.dist = Math.exp(lerp(Math.log(A.dist), Math.log(B.dist), mix));
        A.yaw += turn * mix; A.pitch = lerp(A.pitch, B.pitch, mix);
        camera.fov = lerp(orbit.fov, shot.fov, mix);
        roll = shot.roll * mix;
      } else camera.fov = orbit.fov;
      up = mix * HUD_ROOM;
      target.copy(A.at);
      camera.position.set(Math.sin(A.yaw) * Math.cos(A.pitch), Math.sin(A.pitch), Math.cos(A.yaw) * Math.cos(A.pitch)).multiplyScalar(A.dist).add(A.at);
      if (mix > 0) {
        camera.position.y = Math.max(camera.position.y, ground(camera.position.x / TILE, camera.position.z / TILE) * TILE + NEAREST);
        camera.position.x += Math.sin(time * 0.31) * 0.04 * mix; camera.position.y += Math.sin(time * 0.43 + 1) * 0.02 * mix;     // a hand holds it
      }
      if (shake > 0) camera.position.add(jolt.set(Math.sin(time * 91), Math.sin(time * 113 + 2), 0).multiplyScalar(shake * shake * 0.007 * A.dist));
      camera.near = lerp(2, 0.2, smoothstep(mix, 0, 0.5)); camera.far = 260;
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
      begin() { struck = new Set(); },
      async play(src, tgt, { hit, crit, dead, onImpact }) {
        const again = struck.has(src.id);
        struck.add(src.id);
        await strike({ fx, cam }, src.view, tgt.view, { hit, crit, dead, again, onImpact });
      },
    },
  };
}
