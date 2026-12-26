/* one fight, on the real rules. The numbers, the odds and the order of
   blows all come from src/core, exactly as they do for the board; this
   turns the events it returns into swordplay. */

import * as THREE from "three";
import { ROSTER, makeUnit } from "../core/data.js";
import { resolveAttack } from "../core/game.js";
import { forecastOf } from "../core/combat.js";
import { RISE } from "./fighter.js";
import { track, tracks } from "./track.js";
import { tween, hitStop, resetTweens, easeOutCubic, easeOutQuart, easeInOutQuad } from "../view/anim.js";
import { playAttackHit, playCritHit, playMiss, playNoDamage, playDeath, playFinalHit, playVictory, playDefeat, playPlayerPhase, playEnemyPhase, playZoomIn } from "../view/audio.js";

/* the two tiles of Ashfen Pass they stand on, a flat stretch of the road,
   so terrain favours neither */
const SPOT = { kaelen: { x: 5, y: 7 }, garrick: { x: 6, y: 7 } };
const easeOutQuad = (k) => 1 - (1 - k) * (1 - k);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = (ms) => tween(ms, () => {});

/* how each of them swings. Times are in seconds into the clip: up to go he
   gathers himself where he stands, from go to at he crosses the ground, and
   at is the moment of contact. close is how near that brings him. The
   critical blow is a two metre leap of its own, so it starts part way over
   and needs no dash. back is the kick that sends him home: how far he sinks
   before it, how long the sinking and the kick take in ms, how far behind the
   kicking foot his hips are and how high when it leaves the floor, how much
   he rises after that and how far he picks up his feet, how far he slides on
   landing, how far his knees give there and how long he takes to come up
   again. The light ones do not slide: fly is how long they are off the floor
   before one foot catches them, and land how long until they are down on both and
   at their lowest; see dashBack(). near is his critical close-up: how far above the head bone to look,
   and the lens. */
const SWING = {
  kaelen: {
    first: { clip: "Dash_Cut", go: 0.18, at: 0.33, close: 1.2, coil: 0.75, hold: 0.36, rot: -0.12 },
    again: { clip: "Sword_Regular_A", go: 0.12, at: 0.25, close: 1.3, coil: 0.7, hold: 0.34, rot: 0.5 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 2.95, hold: 0.42, rot: 1.2 },
    back: { light: true, sink: 0.07, coil: 130, kick: 120, off: [0.88, 0.82], fly: 200, land: 140, rise: 300 }, trail: 0xbcd8ff, ghost: 0x3f74ff, bolt: 0x5a86ff, near: [0.05, 13.4],
  },
  garrick: {
    first: { clip: "Sword_Attack", go: 0.24, at: 0.42, close: 1.42, coil: 0.8, hold: 0.4, rot: -0.8 },
    again: { clip: "Sword_Attack", go: 0.24, at: 0.42, close: 1.42, coil: 0.8, hold: 0.4, rot: -0.8 },
    crit: { clip: "Sword_Regular_C", at: 0.66, close: 3.4, hold: 0.42, rot: 1.2 },
    back: { sink: 0.16, coil: 130, kick: 170, off: [0.8, 0.8], high: 0.03, clear: 0.12, skid: 0.45, give: 0.28, rise: 440, heavy: true }, trail: 0xff8a4a, ghost: 0x9a2410, bolt: 0xff4a1c, near: [0.13, 20],
  },
};
const GLARE = 660;   // how long the critical close-up lasts once he has looked up, ms

/* the shots, for an attacker on the left; mirrored when it is Garrick */
export const SHOTS = {
  wide: { pos: [0.15, 1.42, 7.3], at: [0.05, 1.12, 0], fov: 27 },
  title: { pos: [-3.4, 0.85, 7.6], at: [0.1, 1.75, -1], fov: 34 },
  close: { pos: [-2.7, 1.5, 4.9], at: [0.0, 1.12, 0], fov: 30 },
  low: { pos: [-2.1, 0.42, 4.1], at: [0.1, 1.3, 0], fov: 34 },
  fall: { pos: [-1.9, 1.0, 5.4], at: [0.4, 0.75, 0], fov: 29 },
};
const mirror = (s, m) => (m ? { ...s, roll: -(s.roll ?? 0), pos: [-s.pos[0], s.pos[1], s.pos[2]], at: [-s.at[0], s.at[1], s.at[2]] } : s);

export function createDuel(stage, onChange, rng = Math.random) {
  let state, busy = false, over = null, quiet = false, run = 0;
  const { fighters, home, fx } = stage;
  const key = (id) => (state.units.find((u) => u.id === id).lord ? "kaelen" : "garrick");
  const unit = (k) => state.units.find((u) => (k === "kaelen" ? u.lord : u.boss));
  const hp = {};
  const pop = [];

  const emit = (extra = {}) => {
    const K = unit("kaelen"), G = unit("garrick");
    const f = forecastOf(K, G);
    onChange({ kaelen: { ...K, hp: hp.kaelen }, garrick: { ...G, hp: hp.garrick }, forecast: { kaelen: f.a, garrick: f.d }, busy, over, quiet, pops: [...pop], ...extra });
  };

  const reset = () => {
    run++;
    resetTweens();
    state = {
      units: ROSTER.filter((d) => d.lord || d.boss).map((d, i) => { const u = makeUnit(d, i); return Object.assign(u, SPOT[u.lord ? "kaelen" : "garrick"]); }),
      log: [], status: "playing", turn: 1, phase: "player",
    };
    hp.kaelen = unit("kaelen").hp; hp.garrick = unit("garrick").hp;
    pop.length = 0; busy = quiet = false; over = null; fx.endTrail(); fx.calm();
    for (const [k, f] of Object.entries(fighters)) { f.root.position.set(home[k], 0, 0); f.flash(0, 0, 0); f.feet.push = null; f.pose = { on: 0 }; f.mixer.stopAllAction(); f.idle(0); f.step(0.02); }
    emit();
  };

  const at = new THREE.Vector3(), to = new THREE.Vector3(), scr = new THREE.Vector3();
  let popId = 0;
  const number = (k, text, kind) => {
    fighters[k].point("Head", scr); scr.y += 0.32;
    scr.project(stage.camera);
    const p = { id: ++popId, text, kind, x: (scr.x * 0.5 + 0.5) * 100, y: (0.5 - scr.y * 0.5) * 100 };
    pop.push(p); emit();
    wait(1100).then(() => { pop.splice(pop.indexOf(p), 1); emit(); });
  };

  const slide = (f, x, ms, ease = easeInOutQuad) => { const x0 = f.root.position.x; return tween(ms, (k) => { f.root.position.x = x0 + (x - x0) * ease(k); }); };

  /* leaves afterimages behind while something moves */
  const haunt = (f, ms, n, col, bright) => { let next = 0; return tween(ms, (k) => { if (k * n >= next && next < n) { next++; fx.ghost(f, col, 0.3, bright); } }); };

  /* kicks himself back to where he came from. He sinks over the foot that
     is nearest the enemy and drives off it: the foot stays on its print and
     the leg opens out behind the push until it is straight, and only then
     does he leave the floor, low and as fast as the leg threw him. He flies
     bent forward, comes down on his back foot, and his weight goes on over it
     and into the knee while he slides. Out of that he rises into his stance. */
  async function springBack(k) {
    const f = fighters[k], { feet } = f, { sink, coil, kick, off, high, clear, skid, give, rise, heavy } = SWING[k].back, s = Math.sign(home[k]);
    const { lerp, smoothstep, clamp } = THREE.MathUtils, land = home[k] - s * skid;
    const prints = feet.mark().map((p) => p.x), near = prints[0] * s < prints[1] * s ? 0 : 1, far = 1 - near, { push } = feet;
    const hind = feet.legs[0].own.ball.z < feet.legs[1].own.ball.z ? 0 : 1, fore = 1 - hind;   // as he stands at home
    const from = push.hip.clone(), low = V(prints[near] + s * 0.34, from.y - sink, from.z), up = V(prints[near] + s * off[0], off[1], from.z);
    const stood = feet.stood.clone().applyQuaternion(f.root.quaternion), touch = V(land + stood.x, stood.y - give * 0.5, stood.z);
    const pace = 2 * Math.abs(up.x - low.x) / kick;   // metres a millisecond, by the end of the push
    const air = clamp(Math.abs(up.x - touch.x) / pace, 150, 330), slid = 4 * skid / pace;
    f.play("NinjaJump_Land", { fade: (coil + kick) / 1000, from: 0.1, speed: 0.12 });
    const bent = f.now;

    /* one tween for all of it. Between two there is always a moment lost, and at this speed it shows as a hitch */
    const once = [
      [coil, () => stage.move(SHOTS.wide, 420)],
      [coil + kick, () => {
        fx.puff(prints[near], 0, -s, heavy ? 20 : 14);
        fx.streak(prints[near], lerp(up.x, land, 0.7), SWING[k].trail);
        stage.shake(heavy ? 0.6 : 0.4);
        haunt(f, air, 3, SWING[k].ghost, 0.55);
        f.idle(0);
      }],
      [coil + kick + air, () => { push.aloft = false; stage.shake(heavy ? 0.6 : 0.3); }],
      ...[0, 0.12, 0.24, 0.36, 0.48].map((t) => [coil + kick + air + t * slid, () => { for (const foot of ["ball_l", "ball_r"]) { f.point(foot, to); fx.puff(to.x, to.z, -s, heavy ? 5 : 3); } }]),
    ];
    const total = coil + kick + air + Math.max(slid, rise);
    await tween(total, (all) => {
      let t = all * total;
      while (once.length && t >= once[0][0]) once.shift()[1]();
      if (t < coil) { f.root.position.x = land; push.hip.lerpVectors(from, low, easeInOutQuad(t / coil)); return; }
      t = (t - coil) / kick;
      if (t < 1) {
        push.hip.set(lerp(low.x, up.x, t * t), lerp(low.y, up.y, smoothstep(t, 0, 1)), low.z);
        push.lean = -0.4 * smoothstep(t, 0.1, 1);   // his back opens with the leg
        push.tip[near] = smoothstep(t, 0.3, 1);
        push.tip[far] = 0.8 * smoothstep(t, 0.1, 0.8);
        push.hold[far] = 1 - 0.5 * smoothstep(t, 0.6, 1);
        return;
      }
      const rouse = (w) => { f.now.setEffectiveWeight(w); bent.setEffectiveWeight(1 - w); };   // how far he has come up out of his bow
      t = (t - 1) * kick / air;
      if (t < 1) {
        push.hip.lerpVectors(up, touch, t); push.hip.y += high * 4 * t * (1 - t);
        push.lean = -0.4 * (1 - smoothstep(t, 0, 0.9));
        push.hold[near] = 1 - smoothstep(t, 0.3, 1);
        push.hold[far] = 0.5 * (1 - smoothstep(t, 0, 0.5));
        push.tip[near] = lerp(1, near === hind ? 0.6 : 0.2, t); push.tip[far] = lerp(0.8, far === hind ? 0.6 : 0.2, t);
        push.lift[hind] = clear * Math.sin(Math.PI * t); push.lift[fore] = clear * Math.sin(Math.PI * 0.8 * t);
        rouse(0.35 * smoothstep(t, 0, 1));
        return;
      }
      const ms = (t - 1) * air, sunk = smoothstep(ms, 0, rise * 0.28), back = smoothstep(ms, rise * 0.28, rise);
      f.root.position.x = lerp(land, home[k], easeOutQuart(Math.min(1, ms / slid)));
      push.hip.set(f.root.position.x + stood.x + s * 0.1 * sunk * (1 - back), stood.y - give * (0.5 + 0.5 * sunk) * (1 - back), stood.z);
      push.lean = 0.08 * sunk * (1 - back);
      push.hold[0] = push.hold[1] = 0;
      push.tip[hind] = 0.6 * (1 - smoothstep(ms, 0, 70)); push.tip[fore] = 0.2 * (1 - smoothstep(ms, 0, 90));
      push.lift[hind] = 0; push.lift[fore] = clear * Math.sin(Math.PI * 0.8) * (1 - smoothstep(ms, 0, 80));
      rouse(lerp(0.35, 1, back));
    });
    bent.stop();
    feet.push = null;
  }

  /* the moment before a critical blow. He gathers himself with his eyes down
     while the weapon comes up, then looks at the enemy, and the picture jumps
     in to his face as the lightning runs behind it. */
  async function closeUp(a, s) {
    const A = fighters[a], h = new THREE.Vector3(), [up, lens] = SWING[a].near;
    /* a shot from in front of him and to his right, by where his head is: how far ahead, up and aside, and where to look */
    const shot = ([x, y, z], [ax, ay], fov, roll) => ({ pos: [h.x + s * x, h.y + y, h.z + z], at: [h.x + s * ax, h.y + ay, h.z], fov, roll: roll * s });
    A.gather(); A.step(0);
    A.point("Head", h);
    playZoomIn();
    quiet = true; emit();
    stage.cut(shot([1.5, -0.2, 1.3], [0.08, -0.08], 31, -0.1));
    stage.move(shot([1.4, -0.12, 1.2], [0.08, -0.03], 27, -0.07), RISE * 1000);
    await wait(RISE * 1000);
    A.glare();
    fx.lightning(A.point("Head", h).clone().setY(h.y + 0.07), SWING[a].bolt, GLARE / 1000 + 0.2, s);   // it is still at its height when the picture cuts away
    const [heel, tip] = A.reach.map((p) => A.blade.localToWorld(new THREE.Vector3(...p)));
    fx.glint(heel, tip, 0.2, SWING[a].trail, 1);
    stage.shake(0.5);
    stage.move(shot([1.25, 0.03, 1.1], [0.09, up], lens * 1.12, 0.05), 110, easeOutCubic).then(() => stage.move(shot([1.2, 0.03, 1.06], [0.09, up], lens, 0.07), GLARE - 110));
    await wait(GLARE);
    fx.calm();
    quiet = false; emit();
  }

  /* Home again, for the quick ones. The same push, but he is thrown out of it:
     fast at once and slower all the way home, bent a little forward, the leg
     that kicked straight out toward its print and the other knee up in front of
     him. That one comes down and catches him, the one that kicked is set down in
     front, and he sinks between them before he steps up into his stance. Each
     foot's whole path is drawn here, as places in front of his hips and above
     the floor, and so are his arms and his blade. */
  async function dashBack(k) {
    const f = fighters[k], { feet } = f, { sink, coil, kick, off, fly, land, rise } = SWING[k].back, s = Math.sign(home[k]);
    const { lerp } = THREE.MathUtils, prints = feet.mark(), { push } = feet, from = push.hip.clone();
    const a = prints[0].x * s < prints[1].x * s ? 0 : 1, b = 1 - a;   // the leg that kicks, and the one that catches him
    const start = prints.map((p) => p.clone()), end = feet.legs.map((l) => l.own.ball.clone().applyQuaternion(f.root.quaternion).add(V(home[k], 0, 0)));
    const stood = feet.stood.clone().applyQuaternion(f.root.quaternion).add(V(home[k], 0, 0));
    const T1 = coil, T2 = T1 + kick, T3 = T2 + fly, T4 = T3 + land, T5 = T4 + rise;   // the push, off the floor, caught, down on both feet and as low as he goes, standing
    const set = T1 * 0.7;   // he is down over his foot by then, and holds it a moment: the kick is the sharper for it
    const back = b === (end[0].x * s > end[1].x * s ? 0 : 1);   // whether the leg that catches him is the one that stays behind

    const caught = end[b].x - (back ? 0.16 : 0) * s, rest = caught + (back ? 0 : 0.12) * s;   // where that foot comes down, and where his hips come to a stop over it
    const low = start[a].x + s * 0.2, up = start[a].x + s * off[0], way = rest - up, pull = 2 * (up - low) / kick * (T4 - T2) / way;
    const stand = track([[T4 + 20, 0], [T4 + rise * 0.6, 0.8], [T5, 1]]);
    const hipX = (t) => {
      if (t < T1) return lerp(from.x, low, easeInOutQuad(Math.min(1, t / set)));
      if (t < T2) return lerp(low, up, ((t - T1) / kick) ** 2);
      return up + way * (1 - (1 - Math.min(1, (t - T2) / (T4 - T2))) ** pull) + (stood.x - rest) * stand(t);
    };
    const ahead = (t, by) => [t, hipX(t) - s * by];
    const hipY = track([[0, from.y], [set, from.y - sink], [T1, from.y - sink], [T2, off[1]], [T2 + fly * 0.5, off[1] + 0.07], [T3, off[1] + 0.02], [T4 - 10, off[1] - 0.08], [T4 + 40, off[1] - 0.075], [T4 + rise * 0.75, stood.y + 0.012], [T5, stood.y]]);
    const lean = track([[0, 0], [T1, 0.08], [T2, -0.06], [T2 + 60, 0.16], [T3, 0.14], [T4 - 20, -0.02], [T4 + rise * 0.4, 0.06], [T5, 0]]);
    const risen = track([[T1, 0], [T2, 0.45], [T3, 0.8], [T4, 1]]);   // out of his bow, into the stance
    const paths = [];
    paths[a] = {   // straight from the push, swinging up before him as he flies, and set down in front of him
      x: track([[0, start[a].x], [T2, start[a].x], ahead(T2 + 50, 0.96), ahead(T2 + fly * 0.5, 0.92), ahead(T3, 0.86), ahead(T4 - 40, 0.5), ahead(T4 + 50, 0.44), ...(back ? [] : [ahead(T4 + rise * 0.5, 0.08)]), [T5 - 50, end[a].x], [T5, end[a].x]]),
      y: track([[0, start[a].y], [T2, start[a].y], [T2 + fly * 0.5, 0.6], [T3, 0.42], [T4 - 40, end[a].y], [T4 + 50, end[a].y], [T4 + rise * 0.5, end[a].y + (back ? 0.02 : 0.1)], [T5 - 50, end[a].y], [T5, end[a].y]]),
      tip: track([[0, 0], [T2, 0], [T2 + fly * 0.5, -1.15], [T3, -0.9], [T4 - 40, -0.12], [T4, 0], [T4 + 50, 0], [T4 + rise * 0.5, back ? 0.1 : 0.4], [T5 - 50, 0]]),   // square to the shin all the way, and down on its heel
      like: track([[T2, 0], [T2 + 80, 1]]),
    };
    paths[b] = {   // forward, with the knee up, then back under him to catch him
      x: track([[0, start[b].x], ahead(T1, -0.5), ahead(T2, 0.15), ahead(T2 + fly * 0.5, 0.27), [T3, caught], [T4, caught], [T5 - 50, end[b].x], [T5, end[b].x]]),
      y: track([[0, start[b].y], [T1, 0.14], [T2, 0.32], [T2 + fly * 0.5, 0.42], [T3, end[b].y], [T4, end[b].y], [T4 + rise * 0.4, end[b].y + (back ? 0.03 : 0)], [T5 - 50, end[b].y], [T5, end[b].y]]),
      tip: track([[0, 0], [T1, 0.5], [T2, 0.4], [T2 + fly * 0.5, 0.3], [T3, 0.3], [T3 + 70, 0], [T4, 0], [T4 + rise * 0.4, back ? 0.25 : 0], [T5 - 50, 0]]),
      like: track([[0, 0], [T2, 1]]),
    };
    const knee = track([[0, 0], [T1, 1.5], [T4, 1.5], [T5, 0]]);
    /* his arms balance him and never stop moving: the empty one reaches out
       before him, then folds and is a fist in front of his chest when he
       lands. The other is drawn back and bent, with the blade level past his
       hip. When he is caught the point dips, and then it swings up */
    const hold = track([[T1 * 0.5, 0], [T2 + 20, 1], [T4 + 50, 1], [T5, 0]]);
    const pose = tracks([
      [T2 + 20, { twist: -0.1, l: { upper: [0.2, -0.2, 1], fore: [0, 0.05, 1], thumb: [-0.5, 1, 0] }, r: { upper: [0.45, -0.45, -0.9], fore: [0.12, -1, -0.1], blade: [0.12, -0.05, 1], edge: [0, -1, 0] } }],
      [T3 - 30, { twist: -0.3, l: { upper: [0.28, -0.5, 0.85], fore: [-0.1, 0.35, 1], thumb: [-0.5, 1, -0.2] }, r: { upper: [0.45, -0.3, -1], fore: [0.12, -1, -0.3], blade: [0.12, -0.2, 1], edge: [0, -1, 0] } }],
      [T3 + 30, { twist: -0.2, l: { upper: [0.3, -0.7, 0.8], fore: [-0.12, 0.7, 0.85], thumb: [-0.6, 0.6, -0.5] }, r: { upper: [0.4, -0.55, -0.9], fore: [0.12, -1, -0.2], blade: [0.12, -0.16, 1], edge: [0, -1, 0] } }],
      [T4, { twist: 0.06, l: { upper: [0.32, -0.95, 0.75], fore: [-0.15, 1, 0.45], thumb: [-0.6, 0.1, -1] }, r: { upper: [0.35, -1, -0.8], fore: [0.12, -1, 0.05], blade: [0.12, 0.24, 1], edge: [0, -1, 0.2] } }],
      [T4 + rise * 0.35, { twist: 0, l: { upper: [0.32, -1, 0.6], fore: [-0.1, 0.8, 0.7], thumb: [-0.6, 0.2, -0.8] }, r: { upper: [0.35, -1, -0.6], fore: [0.12, -1, 0.15], blade: [0.12, 0.14, 1], edge: [0, -1, 0.1] } }],
    ]);

    const turned = T1 + kick * 0.5;   // out of the blow by then. Any sooner and he would spin out of his cape
    f.play("NinjaJump_Land", { fade: turned / 1000, from: 0.1, speed: 0.12 });
    const bent = f.now;
    push.like = [0, 0];
    const once = [
      [0, () => { f.root.position.x = home[k]; }],
      [T1, () => { stage.move(SHOTS.wide, 420); f.idle(0); }],
      [T2, () => {
        fx.puff(start[a].x, 0, -s, 24);
        fx.streak(start[a].x, lerp(up, home[k], 0.85), SWING[k].trail);
        fx.burst(V(start[a].x, 0.04, start[a].z), V(-s, 0, 0), { n: 18, flash: false });   // steel on stone
        stage.shake(0.6);
        haunt(f, fly + land, 5, SWING[k].ghost, 0.6);
      }],
      [T3, () => { stage.shake(0.25); fx.puff(end[b].x, end[b].z, -s, 5); }],
      [T4, () => { stage.shake(0.3); fx.puff(end[a].x, end[a].z, s, 8); }],
    ];
    await tween(T5, (all) => {
      const t = all * T5;
      while (once.length && t >= once[0][0]) once.shift()[1]();
      push.hip.set(hipX(t), hipY(t), lerp(from.z, stood.z, all));
      push.lean = lean(t); push.knee = knee(t); f.pose = { on: hold(t), ...pose(t) };
      paths.forEach((p, i) => {
        push.like[i] = p.like(t); push.tip[i] = p.tip(t);
        prints[i].set(p.x(t), p.y(t), lerp(start[i].z, end[i].z, push.like[i]));
      });
      if (t >= T1) { const k = Math.min(1, t / turned); f.now.setEffectiveWeight(k * risen(t)); bent.setEffectiveWeight(k * (1 - risen(t))); }
    });
    bent.stop();
    feet.push = null;
  }

  async function strike(e, nth, last) {
    const a = key(e.srcId), d = key(e.tgtId), A = fighters[a], D = fighters[d], s = a === "kaelen" ? 1 : -1;
    const sw = SWING[a][e.crit ? "crit" : nth ? "again" : "first"];
    if (e.crit) {
      await closeUp(a, s);
      stage.cut(mirror(SHOTS.low, s < 0));
    } else stage.move(mirror(nth ? SHOTS.low : SHOTS.close, s < 0), 420);

    const spot = D.root.position.x - s * sw.close, lead = 0.13;   // the ribbon only draws the blow, not the windup
    if (!sw.go) {
      A.root.position.x = spot;   // on the cut, where it cannot be seen
      A.play(sw.clip, { fade: 0.09 });
      await wait((sw.at - lead) * 1000);
      fx.trail(A, SWING[a].trail, 0.75);
      haunt(A, 200, 4, SWING[a].ghost, 0.6);
      await wait(lead * 1000);
    } else {
      A.play(sw.clip, { fade: 0.08, speed: sw.coil });
      await wait((sw.go / sw.coil) * 1000);
      A.now.timeScale = 1;
      const x = A.root.position.x, ms = (sw.at - sw.go) * 1000;
      fx.puff(x, 0, -s, 12);
      fx.streak(x - s * 0.3, spot + s * 0.5, SWING[a].trail);
      fx.trail(A, SWING[a].trail, 0.6);
      haunt(A, ms, 3, SWING[a].ghost, 1);
      await slide(A, spot, ms, easeOutQuad);
    }

    // contact
    D.point("spine_03", at); at.y += 0.08; at.x -= s * 0.22; at.z += 0.1;
    to.set(s, 0.25, 0.2);
    if (e.hit) {
      const dead = e.hpAfter <= 0;
      if (e.dmg === 0) playNoDamage(); else if (e.crit) playCritHit(); else if (dead) playFinalHit(); else playAttackHit();
      hp[d] = e.hpAfter;
      fx.burst(at, to, { n: e.crit ? 70 : 34, crit: e.crit, rot: sw.rot * s });
      number(d, String(e.dmg), e.crit ? "crit" : "hit");
      stage.shake(e.crit ? 1.5 : 0.95);
      stage.hit(d === "kaelen" ? 0.5 : 0.14);
      D.flash(0.13, 0.065, 0.035);
      hitStop(e.crit ? 150 : 85);
      tween(190, (k) => D.flash(0.13 * (1 - k), 0.065 * (1 - k), 0.035 * (1 - k)));
      if (dead) {
        playDeath();
        stage.move(mirror(SHOTS.fall, s < 0), 1300);
        slide(D, D.root.position.x + s * 0.5, 620, easeOutCubic);
        D.play("Death01", { fade: 0.08, speed: 0.92 });
      } else {
        D.play(e.crit ? "Hit_Head" : "Hit_Chest", { fade: 0.05, speed: 0.75 });
        slide(D, D.root.position.x + s * (e.crit ? 0.3 : 0.16), 220, easeOutCubic);
      }
    } else {
      // turned aside on the flat of the blade
      playMiss();
      D.play("Sword_Block", { fade: 0.04, speed: 1.1 });
      fx.burst(at.setY(at.y + 0.12), to, { n: 14, rot: 1.1 });
      number(d, "Miss", "miss");
      slide(D, D.root.position.x + s * 0.28, 200, easeOutCubic);
    }
    await wait(80);
    fx.endTrail();
    await wait(sw.hold * 1000 - 80);
    const dead = e.hit && e.hpAfter <= 0;
    if (dead) await wait(350);
    else { D.idle(0.35); slide(D, home[d], 430); }
    await (SWING[a].back.light ? dashBack : springBack)(a);
    await wait(dead ? 1100 : last ? 150 : 180);
  }

  async function exchange(from, to) {
    const mine = run;
    const res = resolveAttack(state, unit(from).id, unit(to).id, rng);
    const strikes = res.events.filter((e) => e.type === "strike");
    const struck = {};
    for (let i = 0; i < strikes.length; i++) {
      const e = strikes[i], k = e.srcId;
      await strike(e, struck[k] || 0, i === strikes.length - 1);
      if (mine !== run) return;
      struck[k] = 1;
    }
    state = { ...res.state, status: "playing" };
  }

  const finish = () => {
    if (hp.kaelen > 0 && hp.garrick > 0) return false;
    over = hp.kaelen > 0 ? "win" : "lose";
    if (over === "win") playVictory(); else playDefeat();
    busy = false;
    emit({ banner: null });
    return true;
  };

  reset();
  return {
    reset() { stage.cut(SHOTS.wide); reset(); },
    async attack() {
      if (busy || over) return;
      const mine = run;
      busy = true;
      emit();
      await exchange("kaelen", "garrick");
      if (mine !== run || finish()) return;
      stage.move(SHOTS.wide, 700);
      await wait(500);
      playEnemyPhase();
      emit({ banner: { text: "Garrick advances", side: "enemy" } });
      await wait(1150);
      emit({ banner: null });
      await exchange("garrick", "kaelen");
      if (mine !== run || finish()) return;
      await stage.move(SHOTS.wide, 700);
      playPlayerPhase();
      busy = false;
      emit();
    },
  };
}
