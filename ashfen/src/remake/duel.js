/* one fight, on the real rules. The numbers, the odds and the order of
   blows all come from src/core, exactly as they do for the board; this
   turns the events it returns into swordplay. */

import * as THREE from "three";
import { ROSTER, makeUnit } from "../core/data.js";
import { resolveAttack } from "../core/game.js";
import { forecastOf } from "../core/combat.js";
import { tween, hitStop, resetTweens, easeOutCubic, easeInOutQuad } from "../view/anim.js";
import { playAttackHit, playCritHit, playMiss, playNoDamage, playDeath, playFinalHit, playVictory, playDefeat, playPlayerPhase, playEnemyPhase, playZoomIn } from "../view/audio.js";

/* the two tiles of Ashfen Pass they stand on, a flat stretch of the road,
   so terrain favours neither */
const SPOT = { kaelen: { x: 5, y: 7 }, garrick: { x: 6, y: 7 } };
const wait = (ms) => tween(ms, () => {});

/* how each of them swings. at is the moment of contact, in seconds into
   the clip; close is how near they step before starting it. The critical
   blow is a two metre leap, so it starts from far out and needs no run. */
const SWING = {
  kaelen: {
    first: { clip: "Sword_Regular_A", rec: "Sword_Regular_A_Rec", at: 0.2, close: 1.36, speed: 1, rot: 0.5 },
    again: { clip: "Sword_Regular_B", rec: "Sword_Regular_B_Rec", at: 0.27, close: 1.32, speed: 1, rot: -0.35 },
    crit: { clip: "Sword_Regular_C", at: 0.62, close: 2.85, leap: true, speed: 1, rot: 1.2 },
    trail: 0xbcd8ff,
  },
  garrick: {
    first: { clip: "Sword_Attack", at: 0.5, close: 1.45, speed: 0.92, rot: -0.8 },
    again: { clip: "Sword_Attack", at: 0.5, close: 1.45, speed: 0.92, rot: -0.8 },
    crit: { clip: "Sword_Regular_C", at: 0.62, close: 3.35, leap: true, speed: 0.95, rot: 1.2 },
    trail: 0xff8a4a,
  },
};

/* the shots, for an attacker on the left; mirrored when it is Garrick */
export const SHOTS = {
  wide: { pos: [0.15, 1.42, 7.3], at: [0.05, 1.12, 0], fov: 27 },
  title: { pos: [-3.4, 0.85, 7.6], at: [0.1, 1.75, -1], fov: 34 },
  close: { pos: [-2.6, 1.55, 4.3], at: [0.15, 1.12, 0], fov: 29 },
  low: { pos: [-2.0, 0.42, 3.7], at: [0.2, 1.3, 0], fov: 34 },
  fall: { pos: [-1.9, 1.0, 5.4], at: [0.4, 0.75, 0], fov: 29 },
};
const mirror = (s, m) => (m ? { ...s, pos: [-s.pos[0], s.pos[1], s.pos[2]], at: [-s.at[0], s.at[1], s.at[2]] } : s);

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
    pop.length = 0; busy = quiet = false; over = null; fx.endTrail();
    for (const [k, f] of Object.entries(fighters)) { f.root.position.set(home[k], 0, 0); f.flash(0, 0, 0); f.idle(0); f.step(0.02); }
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

  /* a leap carries the body away from its root. Bring the root up under it
     at the rate the guard stance fades in, so the feet stay where they land. */
  const land = (f, ms) => { const on = f.point("pelvis", to).x - f.root.position.x; f.idle(ms / 1000); return slide(f, f.root.position.x + on, ms, (k) => k); };

  async function strike(e, nth, last) {
    const a = key(e.srcId), d = key(e.tgtId), A = fighters[a], D = fighters[d], s = a === "kaelen" ? 1 : -1;
    const sw = SWING[a][e.crit ? "crit" : nth ? "again" : "first"];
    if (e.crit) {
      playZoomIn();
      // the eyes, wherever the stance has put them
      const h = A.point("Head", at).clone(), look = [h.x + s * 0.05, h.y + 0.07, h.z];
      stage.cut({ pos: [h.x + s * 1.5, h.y + 0.02, h.z + 1.25], at: look, fov: 19 });
      stage.move({ pos: [h.x + s * 1.25, h.y + 0.05, h.z + 1.1], at: look, fov: 15 }, 620, easeOutCubic);
      quiet = true; emit();
      await wait(620);
      quiet = false; emit();
      stage.cut(mirror(SHOTS.low, s < 0));
    } else stage.move(mirror(nth ? SHOTS.low : SHOTS.close, s < 0), 520);

    const spot = D.root.position.x - s * sw.close;
    if (sw.leap) A.root.position.x = spot;   // on the cut, where it cannot be seen
    else {
      A.play("Sprint_Loop", { loop: true, fade: 0.1, speed: a === "kaelen" ? 1.15 : 0.8 });
      await slide(A, spot, a === "kaelen" ? 300 : 420);
    }
    const len = A.play(sw.clip, { fade: 0.09, speed: sw.speed });
    const lead = Math.min(170, (sw.at * 1000) / sw.speed);   // the ribbon only draws the blow, not the windup
    await wait((sw.at * 1000) / sw.speed - lead);
    fx.trail(A, SWING[a].trail, e.crit ? 0.75 : 0.6);
    await wait(lead);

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
    await wait(150);
    fx.endTrail();
    await wait(Math.max(0, len - (sw.at * 1000) / sw.speed - 150) * (sw.rec ? 1 : 0.55));
    if (e.hit && e.hpAfter <= 0) { if (sw.leap) land(A, 500); else A.idle(0.5); await wait(1500); return; }
    if (sw.leap) await land(A, 260);
    if (sw.rec) A.play(sw.rec, { fade: 0.05, speed: 1.35 });
    D.idle(0.35);
    await Promise.all([slide(A, home[a], 430), slide(D, home[d], 430)]);
    A.idle(0.25);
    await wait(last ? 120 : 200);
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
