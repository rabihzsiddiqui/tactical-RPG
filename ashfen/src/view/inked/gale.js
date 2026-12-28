/* the wind, drawn: thin pale strokes that run through the air with it, now
   straight, now over in a loop, now curling up at the end. Each comes slowly
   out of nothing, runs its way and is gone again as slowly, and no two are of
   one length. A few go together, as if drawn with one sweep of the hand.

   One mesh, one call, for all of them. Where a stroke goes is worked out in
   the shader from the handful of numbers that it was sent off with, so in most
   frames nothing is done here but the clock.

   They are made in metres. Over the map they keep to the board, and in a
   fight they are finer and pass behind the two of them. On the way from one
   to the other there are none. */

import * as THREE from "three";
import { MW, MH } from "../../core/map.js";
import { SOFT } from "../../remake/fx.js";
import { WAY } from "../../remake/wind.js";
import { TILE } from "./figure.js";

const GROUPS = 6, EACH = 3;                  // how many sweeps of the hand are in the air at once at the most, and strokes in each
const FINE = 72;                             // joints in a stroke
const COLOR = 0xb4cbe0, FAINT = 0.78;        // moonlight, and how much of it
const { lerp, smoothstep } = THREE.MathUtils;
const any = (a, b) => a + Math.random() * (b - a);

/* long: metres that a stroke goes with the wind. round: how wide its loop is, from the middle. thick: at its thickest.
   life: seconds from first to last. rest: seconds before the next. sway: how far it rises and falls on its way */
const MAP = { long: [6, 11], round: [0.6, 1.05], thick: [0.06, 0.095], life: [4.2, 6.5], rest: [0.3, 3], sway: [0.1, 0.3] };
const FIGHT = { long: [5, 9], round: [0.34, 0.66], thick: [0.014, 0.024], life: [4, 6], rest: [0.6, 3.4], sway: [0.06, 0.2] };
/* straight, over in a loop, curled up at the end. turns: how often it goes round. from, to: over which part of the
   way. shrink: how much closer it winds. on: how far it still goes on with the wind from there. seen: how much of the
   way is in sight at once, which has to be more than the bend, or that would be a ring on its own */
const KINDS = [
  { odds: 0.4, turns: 0, from: [0.4, 0.4], to: 1, shrink: 0, on: 1, seen: [0.35, 0.62] },
  { odds: 0.32, turns: 1, from: [0.28, 0.5], to: 0.34, shrink: 0, on: 0.85, seen: [0.6, 0.78] },
  { odds: 0.28, turns: 1.6, from: [0.44, 0.54], to: 0.46, shrink: 0.78, on: 0.1, seen: [0.72, 0.92] },
];

/* depth: what fx.js reads to go behind things */
export function createGale(depth) {
  const N = GROUPS * EACH, g = new THREE.InstancedBufferGeometry(), at = [], idx = [];
  for (let i = 0; i <= FINE; i++) { at.push(i / FINE, -1, 0, i / FINE, 1, 0); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx);
  const give = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * size), size); g.setAttribute(name, a); return a; };
  const told = { from: give("aFrom", 4), path: give("aPath", 4), turn: give("aTurn", 4), live: give("aLive", 4) };
  g.instanceCount = N;
  const now = { value: 0 }, gain = { value: 0 }, aside = { value: new THREE.Vector3(1, 0, 0) }, lift = { value: new THREE.Vector3(0, 1, 0) };
  const strokes = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...depth, uNow: now, uGain: gain, uAside: aside, uLift: lift, uWay: { value: WAY }, uCol: { value: new THREE.Color(COLOR) } },
    /* aFrom: where it sets out, and how thick it is. aPath: how far it goes, how wide its loop is, and between which parts of the way that lies.
       aTurn: how often round, how much closer, how far on, and how far up and down. aLive: when it began, how long it lasts, how much of the way is seen at once, and a number of its own */
    vertexShader: `attribute vec4 aFrom, aPath, aTurn, aLive; uniform float uNow, uGain; uniform vec3 uWay, uAside, uLift; uniform vec2 uRes; varying float vZ, vA, vS, vE;
      vec3 way(float u){
        float e = smoothstep(aPath.z, aPath.w, u), a = e*aTurn.x*6.28318, r = aPath.y*(1. - aTurn.y*e), s = aLive.w*6.28318;
        float on = min(u, aPath.z) + max(0., u - aPath.z)*aTurn.z;
        return aFrom.xyz + uWay*aPath.x*on + uAside*r*sin(a) + uLift*(aTurn.x > 0. ? aPath.y - r*cos(a) : 0.)
          + uLift*aTurn.w*sin(on*(5. + 3.*aLive.w) + s) + vec3(-uWay.z, 0., uWay.x)*aTurn.w*sin(on*4. + s*2.); }
      void main(){
        float k = (uNow - aLive.x)/aLive.y, s = position.x, seen = aLive.z;
        float u = mix(-.02, 1.02, k)*(1. + seen) - seen*(1. - s);      // its head runs ahead, and is out at the end before the tail is
        vec4 mv = viewMatrix*vec4(way(clamp(u, 0., 1.)), 1.), fore = viewMatrix*vec4(way(clamp(u, 0., 1.) + .004), 1.);
        vec2 d = fore.xy/-fore.z - mv.xy/-mv.z; d /= max(length(d), 1e-6);
        float dot1 = -mv.z*2./(projectionMatrix[1][1]*uRes.y);          // how large a dot of the screen is there
        float body = pow(max(0., sin(3.14159*pow(s, 1.35))), .8), wide = aFrom.w*body;
        vA = uGain*body*smoothstep(0., .14, u)*smoothstep(1., .86, u)*smoothstep(0., .32, k)*smoothstep(1., .62, k)*min(1., .35 + wide/dot1);
        wide = max(wide, dot1*1.1); vE = dot1/wide; vS = position.y; vZ = -mv.z;
        mv.xy += vec2(-d.y, d.x)*position.y*wide*.5;
        gl_Position = k <= 0. || k >= 1. || uGain <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying float vA, vS, vE; uniform vec3 uCol; ${SOFT}
      void main(){ gl_FragColor = vec4(uCol, ${FAINT}*vA*smoothstep(1., 1. - clamp(vE*2., .3, 1.), abs(vS))*clear(.25)); }`,
  }));
  strokes.frustumCulled = false;

  /* sends off one group of them. where(long, at, bends): a place to set out from, for one that goes so far, and whether it goes round */
  const groups = Array.from({ length: GROUPS }, (_, i) => ({ i, next: 0, at: new THREE.Vector3() }));
  const send = (group, how, where, begin) => {
    let odds = Math.random();
    const kind = KINDS.find((q) => (odds -= q.odds) < 0) ?? KINDS[0], long = any(...how.long) * (kind.on < 0.5 ? 0.75 : 1), round = any(...how.round), life = any(...how.life), begins = any(...kind.from), seed = Math.random(), sway = any(...how.sway);
    where(long, group.at, kind.turns > 0);
    let last = 0;
    for (let n = 0; n < EACH; n++) {
      // the second goes close beside the first and round with it. The last is a short straight one below them
      const j = group.i * EACH + n, less = n ? any(0.6, 0.9) : 1, late = n ? any(0.1, 0.5) : 0, off = [0, round * any(0.12, 0.22), -round * any(0.3, 0.7)][n], lasts = life * lerp(0.8, 1, less), bends = n < 2 && kind.turns;
      told.from.setXYZW(j, group.at.x + (n === 2 ? WAY.x * long * any(0, 0.4) : 0), group.at.y + off * 0.8, group.at.z + off * 0.6, any(...how.thick) * (n ? 0.55 : 1));
      told.path.setXYZW(j, long * (bends ? 1 : less), round * (n ? 0.82 : 1), begins, Math.min(1, begins + kind.to));
      told.turn.setXYZW(j, bends, kind.shrink, bends ? kind.on : 1, sway);
      told.live.setXYZW(j, begin + late, lasts, any(...kind.seen) * (n ? 0.75 : 1), seed);
      last = Math.max(last, late + lasts);
    }
    for (const a of Object.values(told)) a.needsUpdate = true;
    group.next = begin + last + any(...how.rest);
  };

  /* over the board: anywhere the camera sees of it, but not where another has only just gone */
  const spot = new THREE.Vector3(), W = MW * TILE / 2, H = MH * TILE / 2;
  const over = (middle) => (long, out) => {
    let best = -1;
    for (let i = 0; i < 6; i++) {
      const x = THREE.MathUtils.clamp(middle.x + any(-12, 12), -W - 1, W + 1), z = THREE.MathUtils.clamp(middle.z + any(-8.5, 8.5), -H, H);
      const near = Math.min(20, ...groups.map((q) => (q.at === out ? 20 : Math.hypot(q.at.x + WAY.x * 3 - x, (q.at.z - z) * 1.6))));
      if (near > best) { best = near; spot.set(x, any(0.9, 2.3), z); }
    }
    out.copy(spot).addScaledVector(WAY, -long * 0.45);
  };
  /* behind the two who fight, all of the way. Whatever goes round does so over their heads, or half of a loop would look out from behind one of them */
  const behind = ({ mid, yaw }) => (long, out, bends) => {
    const sin = Math.sin(yaw), cos = Math.cos(yaw), nearer = WAY.x * sin + WAY.z * cos;      // how much of the way is toward the camera
    const across = any(-3.6, 3.6), back = any(1.4, 6);
    out.copy(mid).addScaledVector(WAY, -long * 0.45);
    const before = (out.x - mid.x) * sin + (out.z - mid.z) * cos, move = -back - Math.max(before, before + nearer * long);
    out.x += sin * move + cos * across; out.z += cos * move - sin * across; out.y += bends ? any(1.95, 2.9) : any(0.45, 2.9);
  };

  let fight = null;
  return {
    strokes,
    /* near: 0 over the map, 1 in a fight. place: the middle of that, and which way round it the camera looks, as director.scene has them */
    step(dt, camera, near, place, middle) {
      now.value += dt;
      const is = near > 0.5;
      if (is !== fight) { fight = is; for (const q of groups) { q.next = now.value + (q.i / GROUPS) * 4.5 + any(0, 0.5); for (let n = 0; n < EACH; n++) told.live.setX(q.i * EACH + n, -99); } told.live.needsUpdate = true; }
      gain.value = is ? smoothstep(near, 0.93, 1) : 1 - smoothstep(near, 0, 0.2);
      if (gain.value <= 0) return;
      for (const q of groups) if (now.value >= q.next && (!is || q.i % 2 === 0)) send(q, is ? FIGHT : MAP, is ? behind(place) : over(middle), now.value);
      // a loop lies flat to whoever looks at it, and still runs with the wind
      const e = camera.matrixWorld.elements;
      lift.value.set(e[4], e[5], e[6]);
      aside.value.set(e[0], e[1], e[2]); if (aside.value.dot(WAY) < 0) aside.value.negate();
    },
  };
}
