/* the inked look: everything scene.js needs to play the battle as a hand
   drawn, dark fantasy night in the manner of 1990s animation, instead of
   the voxel one. scene.js runs the game either way. When it is given this it
   leaves its own terrain, units, sky, camera, blows and post pass unbuilt
   and asks here for each instead.

     board.js        the map
     bridge.js       the two bridges on it
     clearing.js     hills that come down when they are in front of a fight
     skyline.js      the city and the mountain north of it, in small
     shapes.js       what those two put their pieces together with
     relief.js       how high the ground is, slopes and steps
     night.js        the keep on it, the moon, the candles, the far towers
     afar.js         all of that in one go, for its lines and shadows on the map
     horizon.js      what is painted to the west and the east of them
     gouache.js      the paint it is made of
     dabs.js         the brush dabs on the ground, seen from close by
     turf.js         grass, flowers and stones at the feet of two who fight
     figure.js       a unit, one of the bodies from src/remake
     ready.js        the stance a unit takes when it is selected
     proportions.js  chibi and real, and every build between
     light.js        how little of it is drawn on the map
     marks.js        the marks round those who can still act
     reach.js        where somebody can go, and whom he can strike
     bars.js         how much life each of them has left
     sight.js        who is in the picture at all
     exchange.js     the walk up, the camera's way down and back, the blows
     framing.js      how near the camera can be with both of them in the picture
     moves.js        the swordplay, and the bow, the fire and the healing
     magic.js        what the arms do for those last two
     gale.js         the wind, as lines in the air. What stirs in it goes by remake/wind.js
     lunge.js        a thrust with a spear
     struck.js       what a blow does to whoever it is meant for
     slump.js        and how somebody worn out goes down after one of his own
     rooted.js       hips and feet moved by hand, for that and for shots and spells
     makeway.js      stepping aside on the map for somebody who has to come by
     berth.js        and where to
     idle.js         how each of them stands, on the map and in a fight, and walks
     worn.js         and how with little life left
     limp.js         and how he walks then
     paper.js        ink lines, motion blur, paper grain, the passes of a frame
     finish.js       how finely all of it is drawn
     prepare.js      getting all of it ready without holding up the page

   scene.js counts in tiles and the figures are made in metres. The board
   and all scene.js puts on it hang in groups scaled up as `land` says, by
   TILE on the map and by a good deal more in a fight; the figures and the
   camera are in metres. */

import * as THREE from "three";
import { loadWardrobe } from "../../remake/fighter.js";
import { createAsh } from "../../remake/ash.js";
import { createFx } from "../../remake/fx.js";
import { LEAN } from "../../remake/lean.js";
import { createAfar } from "./afar.js";
import { buildBoard } from "./board.js";
import { createClearing } from "./clearing.js";
import { createExchange } from "./exchange.js";
import { LIFE, TICK, TILE, land } from "./figure.js";
import { weary } from "./worn.js";
import { NO_OUTLINE_LAYER } from "../meshes.js";
import { keepPortrait } from "../portrait.js";
import { preloadCritical, preloadWeapons } from "../audio.js";
import { Finish } from "./finish.js";
import { createGale } from "./gale.js";
import { wash } from "./gouache.js";
import { ready } from "./light.js";
import { createMarks } from "./marks.js";
import { buildHall, createNight } from "./night.js";
import { createPaper } from "./paper.js";
import { press } from "./layers.js";
import { drained, forged, hung, painted } from "./prepare.js";
import { createBar } from "./bars.js";
import { createReach } from "./reach.js";
import { climb, foothold } from "./relief.js";
import { createWay } from "./makeway.js";
import { createSight } from "./sight.js";
import { sew, tailors } from "./tailors.js";
import { createTurf } from "./turf.js";

/* what takes long to make is made once, and used again after a restart. So are the passes of a picture and all that is only ever in the air, for
   each of those has programs of its own, and how finely it is drawn and how large goes on as it was */
let kit = null, board = null, hall = null, afar = null, clear = null, turf = null, paper = null, finish = null, fx = null, ash = null, gale = null;
const figures = {}, view = { w: 640, h: 420, dw: 640, dh: 420 };
const posed = new Set();                              // whose portraits are done
let drawn = false;                                    // whether everything there is has been drawn once, see prepare()
export { easel } from "./prepare.js";
const { clamp, lerp, smoothstep } = THREE.MathUtils;
/* whose body a unit has: the one made for his name. There are two Brigands, and the second has a body of his own */
const BODY = { u10: "brigand2" };
const keyOf = (u) => BODY[u.id] ?? u.name.toLowerCase();
/* who wears steel over the chest, where a blow lands. It rings on them, and cuts through everyone else, see playBlow in audio.js */
const PLATED = new Set(["kaelen", "bram", "nessa", "garrick", "soldier"]);

/* One at a time. React mounts everything twice while it is being worked on, and
   two of these side by side would each build a keep, one for the board and the
   other for the light, which then has the wrong one to look after */
let last = Promise.resolve();
export const loadLook = (...how) => (last = last.catch(() => {}).then(() => load(...how)));
async function load(units, onProgress = () => {}) {
  preloadCritical();
  /* the figures that are not made yet are worked on by several workers at once, see tailors.js. The land is made here meanwhile */
  const without = [...new Set(units.map(keyOf))].filter((k) => !figures[k]), at = tailors(without, { small: LEAN });
  let far = 0;
  const step = (k) => onProgress(Math.min(1, far += k));
  try {
    kit ??= await loadWardrobe();
    await ready;
    step(0.1);
    await painted();
    hall ??= await buildHall();
    step(0.08);
    await painted();
    if (!board) { board = buildBoard(); board.add(hall.group); clear = createClearing(board, [...board.userData.ground, { mesh: hall.floor, block: 4 }]); afar = createAfar(board); }
    await painted();
    turf ??= createTurf(board);
    step(0.07);
    // in this order, whoever is done first: they take turns to move, and that goes by who was made when
    for (const k of without) { const tape = await at.tape(k); await painted(); figures[k] = sew(kit, k, tape); step(0.75 / without.length); }
  } finally { at.close(); }
  onProgress(1);
  preloadWeapons();      // not before the figures are here, which everything else waits for
}

/* how each one sits for the picture on his panel. turn: which way he stands,
   from facing us, radians. look: which way he looks, if that is another; then
   chin is how high. from: where the lens is from his head, across, up and
   toward us. at: what it is pointed at, across and up. bare: without what they
   carry, for a staff beside a face throws its shadow over it. Kaelen has his back
   half to us and looks along the picture, his eyes very slightly down.
   All of that is for the way his side looks. The one that looks the other way is
   worked out from it, always with bare hands, for what is clear of his face from
   the one side is right before it from the other. other: what is different there */
const PORTRAIT = {
  kaelen: { turn: 2.38, look: 0.99, chin: -0.15, from: [0, 0.025, 1.56], at: [0, 0.044] },
  garrick: { turn: 0.62, from: [0.1, 0.102, 1.81], at: [0.02, 0.113] },
  bram: { turn: 1.35, look: 0.95, chin: -0.1, from: [0, 0.048, 1.84], at: [0, 0.048] },
  nessa: { turn: 1.35, look: 0.95, chin: -0.1, from: [0, 0.046, 1.77], at: [0, 0.069] },
  ilya: { turn: 1.35, look: 0.95, chin: 0, from: [0, 0.046, 1.85], at: [0, 0.051], bare: true },
  mira: { turn: 1.35, look: 0.95, chin: -0.06, from: [0, 0.042, 1.66], at: [0, 0.042], bare: true },
  soldier: { turn: 1.35, look: 0.95, chin: -0.1, from: [0, 0.09, 1.47], at: [0, 0.085], other: { turn: 1.35 } },
  sniper: { turn: 1.35, look: 0.95, chin: -0.1, from: [0, 0.094, 1.52], at: [0, 0.088], other: { turn: 1.35 } },
  mercenary: { turn: 1.05, look: 0.8, chin: 0.02, from: [0, 0.048, 1.86], at: [0, 0.06] },
  doran: { turn: 1.2, look: 0.85, chin: -0.05, from: [0, 0.047, 1.75], at: [0, 0.053] },
  brigand: { turn: 0.9, look: 0.7, chin: -0.05, from: [0, 0.052, 1.8], at: [0, 0.041] },
  brigand2: { turn: 1.1, look: 0.8, chin: -0.05, from: [0, 0.034, 1.66], at: [0, 0.039] },
};
const MOST = 16;              // marks on the map at once: one for each of the company, and one for whoever is picked
const PACE = 2.9;             // tiles a second over the map. His steps do not keep up with that, see walk() in figure.js
const LEAST_MS = 9.5;         // on a phone, the least there is from one picture to the next. Its screen may show 120 a second, and to draw as many only makes it hot, and then slow
const SHUTTER_MS = 80;        // how long the shutter is open while the camera falls
const RUN_MS = 250;           // about how long each level of detail is tried for, see rehearse()
const still = matchMedia("(prefers-reduced-motion: reduce)");     // for whoever has asked their machine for less of that, neither of these two
const STAYS = 0.02;           // metres that somebody may have gone since the shadows were drawn, and still count as standing there
const SHOCK_MS = 60, LINES_MS = 330;      // how long the picture is flat ink when a critical lands, and how long lines run in on a blow

export function createLook({ renderer, scene, isEnabled }) {
  const table = new THREE.Group();                 // what scene.js puts on the board, in tiles
  scene.add(board, table);
  scene.matrixAutoUpdate = false;                  // it never moves, and three.js would think it did, in every picture, and go through everything in it
  scene.remove(...scene.children.filter((o) => o.isLight));
  const night = createNight(scene, hall);
  /* the lines and the bars are drawn as layers of their own. A light that is not in those as well is gone for three.js in the meantime, and coming back
     to it, it would ask after the program of every paint again, in every frame */
  scene.traverse((o) => { if (o.isLight) o.layers.enableAll(); });

  if (!paper) {
    paper = createPaper(renderer); finish = new Finish();
    fx = createFx(paper.depth, hall.flames, { gone: wash.uGone, glow: wash.uGlow }); ash = createAsh(paper.depth); gale = createGale(paper.depth);
    fx.scene.add(ash.flakes, gale.strokes);
  }
  fx.clear(); ash.clear(); paper.clear();          // of the last battle something may still be in the air
  const marks = createMarks(MOST);
  marks.mesh.layers.set(NO_OUTLINE_LAYER); table.add(marks.mesh);
  const cast = [];                                  // everyone on the board
  const sight = createSight(scene, night.lights, cast, afar);
  const { director, attacks } = createExchange({ fx, cast, isEnabled, onHit: (v) => { paper.sheet.uHit.value = v; }, onStrike: (k, great) => { if (!still.matches) blow = { k, great, t: 0 }; } });
  const middle = new THREE.Vector3(), head = new THREE.Vector3();
  /* dark: how long ago the shadows on the map were drawn. skipped: whether the last picture went without something that a phone only does in every other one.
     calm: whether it was the map with nobody doing more than stand about. blow: the last one that landed, how strong it was and how long ago */
  let time = 0, row = null, dark = 0, skipped = false, calm = false, blow = null;

  /* the land as it lies now, and all that stands on it */
  const lay = (near = 0) => {
    clear(director.front, near);
    const at = land.lay(wash.uLand.value);
    for (const g of [board, table]) { g.position.set(at.x, at.y, at.z); g.scale.setScalar(at.w); }
    table.scale.y = TILE; board.userData.level(land.s); turf.lay(director.field, near, land.s, row?.turf);
    board.updateMatrixWorld();
  };
  /* and the light on it. near: 0 over the map, 1 in a fight. wide: how many metres of it need shadows */
  const light = (near, where, wide, hold) => {
    night.set({ near, ...where, wide, time, hold });
    wash.uTime.value = time; wash.uClose.value = near;
    fx.hall.matrixAutoUpdate = false; fx.hall.matrix.copy(hall.group.matrixWorld); fx.hall.matrixWorldNeedsUpdate = true;
    fx.wick.value = land.s / LIFE; fx.air.visible = near > 0.5;
    board.userData.recede(near, where.yaw);        // what is far off makes way for the painted backdrop, which comes up behind it
    afar.on = near === 0 && land.s === 1;
  };
  lay();

  const reach = createReach();
  reach.mesh.traverse((o) => o.layers.set(NO_OUTLINE_LAYER)); table.add(reach.mesh);

  /* everything the way FINISH has it */
  const refine = (to = finish.now) => { row = to; night.finish(row); look.size(view.w, view.h); return paper.finish(row); };
  /* everything that only shows in the middle of a blow, out at once or away again */
  const bare = (on) => {
    if (on) fx.ready(cast.map((f) => f.fighter)); else fx.calm();
    for (const { fighter: f } of cast) if (on) for (const o of f.faces) o.visible = true; else f.mood("calm");
  };
  /* the portraits' own lens and wall, and whether the canvas is being used for them, or for anything else that is not the game */
  const PX = 224, lens = new THREE.PerspectiveCamera(16, 1, 0.1, 60), wall = new THREE.Mesh(new THREE.SphereGeometry(30), new THREE.MeshBasicMaterial({ side: THREE.BackSide }));
  let posing = false;
  const small = () => { renderer.setSize(PX, PX, false); paper.size(PX, PX); };
  /* shows nobody but him, or nobody at all, and gives back how to undo it */
  const alone = (who, land = false) => {
    const was = [board, table, ...cast.map((o) => o.group)].map((o) => [o, o.visible]);
    for (const o of cast) o.group.visible = o === who;
    board.visible = table.visible = land;
    return () => { for (const [o, v] of was) o.visible = v; };
  };
  const onto = new THREE.Vector3(), way = createWay(PACE);

  const look = {
    table, director, attacks, bar: createBar, pace: PACE,
    least: LEAN ? LEAST_MS : 0,
    how: () => `${view.dw} x ${view.dh}, ${row.level}`,
    /* how far along the last step to a fight the camera's fall begins. at is the tile he steps onto; if it is lower or higher
       than the enemy's he has less far to go from there */
    leave: (at, foe) => (climb(at, foe) ? 0.08 : 0.35),
    over: (v, lift, out) => { land.place(v.root.position, out).y += lift * TILE; },    // a point so many tiles above a unit's feet, in the scene
    /* the top of their head, in the scene, over their chest and not over the middle of the tile: they step about in a fight. It nods with them, so `high` is
       how far above their feet it was at the most, and gives back how far that is by now */
    crown(v, out, high = 0) {
      const { fighter: f } = v, feet = land.place(v.root.position, onto).y;
      high = Math.max(high, f.point("Head", out).y + 0.26 * f.rig.scale.y - feet);
      f.point("spine_03", out).y = feet + high;
      return high;
    },
    reach, mark: marks.mark,
    /* somebody sets out on a walk of scene.js: whoever is on his way makes room for him. give(dt) lets them take their steps, and
       way() has the walker where he is between two tiles, k from 0 to 1: how high, and how far beside the straight line */
    clear: way.clear, give: way.step, way: way.way,
    /* and where he stands on one */
    stand: (u, out) => foothold(u.x, u.y, out),
    plated: (u) => PLATED.has(keyOf(u)),

    figure(u) {
      const f = figures[keyOf(u)];
      f.team = u.team;
      f.root.removeFromParent();
      foothold(u.x, u.y, f.root.position); f.root.rotation.set(0, 0, 0);
      f.reset(posed.has(u.id));      // if his portraits are still to be done he comes to rest after that
      cast.push(f); scene.add(f.screen);
      return f;
    },

    /* whoever is beaten falls to ash where he lies, and is gone from the map */
    crumble: (v) => ash.take(v.fighter),

    size(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2, row.widest / w, Math.sqrt(row.most / (w * h)));
      Object.assign(view, { w, h, dw: Math.round(w * dpr), dh: Math.round(h * dpr) });
      if (posing) return;
      if (!paper.away) renderer.setSize(view.dw, view.dh, false);      // that wipes the canvas, and what is on it may be in sight
      paper.size(view.dw, view.dh);
    },
    aim(camera, orbit, dtMs) { camera.aspect = view.w / view.h; director.apply(camera, orbit, dtMs, view); },

    /* dt is the animation's time, which stands still in a hit stop, and dtMs the clock's, which never goes further than 50 at once. graphics: "Auto", or a row
       of FINISH by name. wait: how long ago the last picture really was, and soonest: how long ago it would have been without the drawing */
    frame(camera, units, dt, dtMs, { outlines: lines, graphics = "Auto" }, wait, soonest) {
      if (!paper.away && (finish.choose(graphics) || finish.count(wait, calm, soonest))) refine();
      time += dtMs / 1000;
      const { mix } = director, near = smoothstep(mix, 0.1, 0.95), dist = camera.position.distanceTo(director.target);
      lay(near);
      table.visible = mix < 0.15;                // marks, bars and washes belong to the map, and would grow with it
      if (table.visible) { marks.draw(time); reach.step(Math.max(dtMs, 0) / 1000); }
      sight.on = true; sight.aim(camera);
      /* over the map, while nobody does more than stand about, the lines go once more in every other picture on a phone, for all that moves there is the grass.
         So whoever sways does that in the ones in between, or his lines would be a little off him, and their shadows are drawn in these */
      const again = LEAN && calm && dt > 0 && (skipped = !skipped);
      for (const u of units) {
        const v = u.view, { state } = u.anim;
        if (!v.group.visible) continue;         // he has fallen to ash
        if (state !== "led") v.led = state === "walk" && !(u.anim.walk?.t < 0) ? PACE * TILE : 0;      // he may have to wait for somebody to make way, see makeway.js
        v.picked = state === "ready" && mix === 0;
        v.low = weary(u);
        v.walk(v.led); v.place();
        if (!sight.wants(v)) { v.doze(); continue; }
        v.rouse();
        // whoever looks on while two others fight only stands about too, but on a computer that may show
        const idle = !v.led && !v.picked && !v.busy && !v.fallen && !v.gives;
        v.stale = dt <= 0;
        const by = dt <= 0 ? 0 : (v.away && !v.gives) || (LEAN && idle && v.adrift) ? v.drift(dt) : v.due(dt, idle && (mix === 0 || (LEAN && mix === 1 && !director.fights(v))), again);
        if (by) v.step(by);
      }
      sight.sort();
      if (dt > 0) { fx.step(dt, time); ash.step(dt); gale.step(dt, camera, mix, director.scene(middle), director.target); }
      paper.sheet.uHit.value = Math.max(0, paper.sheet.uHit.value - Math.max(dtMs, 0) / 1000 * 2.6);
      // by the clock, for the animation stands still just then
      if (blow) { blow.t += Math.max(dtMs, 0); const { uShock, uLines } = paper.sheet; uShock.value = blow.great && blow.t < SHOCK_MS ? 1 : 0; uLines.value = blow.k * Math.max(0, 1 - blow.t / LINES_MS) * 0.8; if (blow.t > LINES_MS) blow = null; }
      director.between(wash.uGone.value);
      // while nobody does more than stand about, their shadows can do with half as many drawings as they have themselves, and on a phone a quarter
      calm = mix === 0 && dt > 0 && cast.every((v) => v.calm || v.dozing || !v.group.visible);
      /* and on a phone the moon may skip every other picture for as long as nobody goes anywhere, on the map and in a fight, where it only throws the long shadows
         on the ground, and the lamp those on the two of them. Whoever does takes his along, and so does everyone while the land spreads */
      const stays = LEAN && cast.every((v) => !v.group.visible || v.fighter.root.position.distanceToSquared(v.shade) < STAYS ** 2);
      const hold = calm ? (dark += dt) < TICK || (LEAN && !again) : stays && (skipped = !skipped);
      if (!hold) { dark = 0; for (const v of cast) v.shade.copy(v.fighter.root.position); }
      light(near, director.scene(middle), Math.exp(lerp(Math.log(26), Math.log(11), near)), hold);
      for (const f of cast) if (f.group.visible && f.seen && f.moved) { f.moved = false; f.fighter.hair?.draw(2 * camera.position.distanceTo(f.fighter.point("Head", head)) * Math.tan(camera.fov * Math.PI / 360) / view.dh); }
      for (const f of cast) f.only(true);
      paper.render(scene, fx.scene, camera, { dist, near, lines: lines !== false, again: again && calm, time, bars: table.visible, spark: fx.spark, shut: (mix > 0 && mix < 1) || director.swift ? SHUTTER_MS / Math.max(dtMs, 1) : 0 });
      for (const f of cast) f.only(false);
    },

    /* the faces on the panels: the same figures at their real proportions,
       alone on plain colour, through the same passes. Everyone is drawn twice,
       looking right and looking left, since the two on the panel of a fight look at
       each other whichever side they stand on. He turns round for it: turned over,
       the picture would have his parting, his scars and his plate on the wrong side.
       own: the way his side looks, or the other */
    portrait(u, own) {
      const v = u.view, f = v.fighter, carried = [f.weapon, f.shield, f.archery?.string].filter(Boolean), side = (u.team === "player") === own ? 1 : -1, P = { ...PORTRAIT[keyOf(u)] };
      if (!own) Object.assign(P, { turn: P.turn - 2 * side * f.turned, bare: true }, P.other);      // he stands with one side forward, and has to turn less, or more, to be seen the same from the other
      const back = alone(v);
      scene.add(wall);
      v.grow(1); f.breeze = null; f.root.position.set(0, 0, 0); f.root.rotation.y = P.turn * side; f.lift = 1;
      if (P.look) { f.look = P.look * side; f.chin = P.chin; if (f.hair) f.hair.posed = side; }
      f.settle(); for (let i = 0; i < 40; i++) f.step(1 / 60);      // until he has turned his head and his hair has come to rest
      f.point("Head", head);
      for (const o of carried) o.visible = !P.bare;
      v.one.apart = !!P.bare;
      lens.position.set(head.x + P.from[0] * side, head.y + P.from[1], head.z + P.from[2]); lens.lookAt(head.x + P.at[0] * side, head.y + P.at[1], head.z); lens.updateMatrixWorld();
      wall.material.color.set(u.team === "player" ? 0x1c2436 : 0x361a20); wall.position.copy(head);
      light(1, { mid: head.clone().setY(head.y - 1.5), yaw: 0, glow: 1, flip: side < 0 }, 3);      // whichever way he looks, the lamp is on his face
      f.hair?.draw(2 * lens.position.distanceTo(head) * Math.tan(lens.fov * Math.PI / 360) / PX);
      paper.render(scene, null, lens, { dist: lens.position.distanceTo(head), near: 1, plain: true });
      keepPortrait(u, side > 0, renderer.domElement.toDataURL("image/jpeg", 0.92));
      f.look = null; v.one.apart = false; for (const o of carried) o.visible = true; if (f.hair) f.hair.posed = 0;
      if (!own) v.reset();      // the second is taken from where he stood for the first
      wall.removeFromParent(); back();
    },
    /* those of everyone who has none yet. between: waited for after each, and an answer of true stops it there */
    async portraits(units, between = painted) {
      const without = units.filter((u) => !posed.has(u.id)).flatMap((u) => [[u, true], [u, false]]);
      if (!without.length) return;
      sight.on = false; posing = true;
      paper.finish({ ...row, samples: 4 }); small();
      try { for (const [i, [u, own]] of without.entries()) { look.portrait(u, own); if (!own) posed.add(u.id); if (await between((i + 1) / without.length)) return; } }
      finally { posing = false; refine(); }
    },

    /* everything there is, made ready and drawn once out of sight, or the game would stand still for a moment when it is first needed: the
       programs, the pictures, what only shows in a fight, the smear of the camera's fall, and the washes over the tiles. All of it in short
       steps, so that the page goes on. onProgress: how far along it is, 0 to 1. gone: whether it is still wanted.

       It is drawn on the game's own canvas, small, and stretched over the window, so only the title card keeps it out of sight. After a restart
       there is no card, and no need: all of it is still there, and the paints are only told about the new scene's lights */
    async prepare(units, onProgress = () => {}, gone = () => false) {
      const part = (from, to) => (k) => onProgress(lerp(from, to, k)), made = new Set(), eye = new THREE.PerspectiveCamera(40, 1, 0.5, 200);
      eye.position.set(0, 42, 42); eye.lookAt(0, 0, 0); eye.updateMatrixWorld();
      const take = (what, target) => { renderer.setRenderTarget(target); for (const m of renderer.compile(what, eye, what === fx.scene ? null : scene)) made.add(m); renderer.setRenderTarget(null); };
      const all = cast.map((f) => f.fighter);
      sight.on = false;
      light(1, { mid: middle.set(0, 0, 0), yaw: 0, glow: 1 }, 26);

      // the programs are asked for all at once, for they can be made side by side
      take(board, paper.sheets.scene); take(table, paper.sheets.scene); take(scene, paper.sheets.scene);
      await painted();
      if (drawn) return;
      ash.show(all, true); take(scene, paper.sheets.scene); ash.show(all, false);
      await painted();
      // the images a dash leaves behind are made here, and are as detailed as he is at that moment
      for (const f of cast) f.detail(true);
      bare(true); take(fx.scene, paper.sheets.ink); bare(false);
      for (const f of cast) f.detail(false);
      for (const m of paper.make()) made.add(m);
      if (gone()) return;
      await forged(renderer, made, part(0, 0.35));
      if (gone()) return;
      await hung(renderer, made, part(0.35, 0.6));
      press(renderer);
      if (gone()) return;

      await look.portraits(units, async (k) => { part(0.6, 0.85)(k); await drained(renderer); return gone(); });
      if (gone()) return;

      /* then the way each of them is up on the map, which is also how he falls to ash, and what only shows on him in a fight */
      const draw = (near, shut = 0) => { lay(0); light(near, { mid: middle.set(0, 0, 0), yaw: 0, glow: near }, 26); paper.render(scene, fx.scene, eye, { dist: 30, near, shut, bars: true }); };
      const steps = cast.map((f) => () => {
        const back = alone(f);
        f.detail(true);
        fx.ready([f.fighter]); for (const o of f.fighter.faces) o.visible = true;
        draw(1);
        fx.calm(); f.fighter.mood("calm");
        f.detail(false); draw(0);
        ash.show([f.fighter], true); draw(0); ash.show([f.fighter], false);
        back();
      });
      steps.push(() => {
        const back = alone(null, true), hidden = [];
        for (const g of [board, table]) g.traverse((o) => { if (!o.visible) hidden.push(o); });
        for (const o of hidden) o.visible = true;
        draw(0); for (let i = 0; i < 2; i++) draw(1, 1);      // it takes two for a smear
        for (const o of hidden) o.visible = false;
        back();
      });
      posing = true; small();
      try {
        for (const [i, step] of steps.entries()) {
          step();
          part(0.85, 1)((i + 1) / steps.length);
          await drained(renderer);
          if (gone()) return;
        }
      } finally { posing = false; refine(); }
      lay(0);
      drawn = true;
    },

    /* "Optimize first". Goes down to a fight from each side before there is one, where nobody sees it, so that the
       machine has been through all of it once, and then tries how fine a picture it can keep up with. That second
       part is left out if it has been done for a window of this size, unless it is asked for again */
    async rehearse(camera, orbit, units, options, { size = view, onProgress = () => {}, again = true } = {}) {
      const [a, b] = ["player", "enemy"].map((team) => units.find((u) => u.team === team && u.hp > 0));
      if (!a || !b) return;
      const was = [a, b].map((u) => [u, u.view.root.position.clone(), u.view.root.rotation.y, u.anim.state]);
      const picture = () => { look.aim(camera, orbit, 0); look.frame(camera, units, 1 / 60, 17, options); };
      const SIDES = [[0, 1], [0, -1], [-1, 0]], WAY = [0.2, 0.5, 0.8, 1], pane = `${size.w}x${size.h}`, share = again || !finish.tried(pane) ? 0.55 : 1;
      let done = 0;
      paper.away = true;
      look.size(size.w, size.h);
      try {
        for (const [x, y] of SIDES) {
          const src = { ...a, x: b.x + x, y: b.y + y };
          for (const k of WAY) {
            director.pose(src, b, k);
            if (k < 0.5) for (const v of [a.view, b.view]) { v.place(); v.fighter.settle(); }
            if (k === 1) bare(true);
            picture(); paper.wait();
            onProgress(share * (++done / (SIDES.length * WAY.length)));
            await painted();
          }
          bare(false);
        }
        if (share < 1) {
          done = share;
          await finish.measure(async (to) => {
            await refine(to);
            let one = 0;
            for (let i = 0; i < 2; i++) { const t = performance.now(); picture(); paper.wait(); one = performance.now() - t; await painted(); }      // the first is still getting ready
            /* then a few without a wait in between. In the game the code is at work on the next one while the card still draws the last, so what counts
               is the slower of the two, and not both together */
            const n = clamp(Math.round(RUN_MS / one), 2, 12), begin = performance.now();
            for (let i = 0; i < n; i++) picture();
            paper.wait();
            const took = (performance.now() - begin) / n;
            onProgress(done = lerp(done, 1, 0.4));
            await painted();
            return took;
          }, pane, LEAN ? 1 : 0);
        }
      } finally {
        paper.away = false;
        director.pose();
        for (const [u, at, turn, state] of was) { u.view.root.position.copy(at); u.view.root.rotation.y = turn; u.anim.state = state; u.view.reset(); }
        refine();
      }
    },

    dispose() {
      for (const f of cast) { f.screen.removeFromParent(); f.root.removeFromParent(); }
      board.removeFromParent();
      land.spread(1); night.dispose();
    },
  };
  refine();
  return look;
}
