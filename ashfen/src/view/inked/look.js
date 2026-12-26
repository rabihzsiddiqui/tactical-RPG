/* the inked look: everything scene.js needs to play the battle as a hand
   drawn, dark fantasy picture in the manner of 1990s animation, instead of
   the voxel one. scene.js runs the game either way. When it is given this it
   leaves its own terrain, units, sky, camera, blows and post pass unbuilt
   and asks here for each instead.

     board.js        the map
     gouache.js      the paint it is made of
     figure.js       a unit, one of the bodies from src/remake
     proportions.js  chibi and real, and every build between
     exchange.js     the camera's way down and back, and the blows
     moves.js        the swordplay
     paper.js        ink lines, paper grain, the passes of a frame

   scene.js counts in tiles and the figures are made in metres. The board
   and all scene.js puts on it hang in groups scaled up by TILE; the figures
   and the camera are in metres. */

import * as THREE from "three";
import { CX, CZ, inB, lvlH } from "../../core/map.js";
import { loadWardrobe } from "../../remake/fighter.js";
import { createFx } from "../../remake/fx.js";
import { buildBoard } from "./board.js";
import { createExchange } from "./exchange.js";
import { Figure, TILE } from "./figure.js";
import { keepPortrait } from "../portrait.js";
import { wash } from "./gouache.js";
import { createPaper, BAR_LAYER } from "./paper.js";

/* what takes long to make is made once, and used again after a restart */
let kit = null, board = null;
const figures = {};
const keyOf = (u) => (u.lord ? "kaelen" : "garrick");

export async function loadLook(units, onProgress = () => {}) {
  kit ??= await loadWardrobe((p) => onProgress(p * 0.5));
  const breathe = () => new Promise((r) => setTimeout(r));      // let the loading line be drawn between one long job and the next
  let done = 0;
  for (const u of units) { await breathe(); figures[keyOf(u)] ??= new Figure(kit, keyOf(u)); onProgress(0.5 + 0.4 * (++done / units.length)); }
  await breathe();
  board ??= buildBoard();
  onProgress(1);
}

const SUN = [6, 8, 5];
/* washes over the tiles a unit can reach and the ones it can strike */
const TINT = { move: [0x3f66a8, 0.52], attack: [0xa8323a, 0.5], heal: [0x4f8a5c, 0.5], threat: [0x8a2c44, 0.36] };

export function createLook({ renderer, scene, isEnabled }) {
  const table = new THREE.Group();                 // what scene.js puts on the board, in tiles
  table.scale.setScalar(TILE); board.scale.setScalar(TILE);
  scene.add(board, table);
  scene.remove(...scene.children.filter((o) => o.isLight));

  /* one sun for the shadows, and light without shadow from the other sides,
     so that what is turned away is still in its own colour and not in ink */
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  for (const [x, y, z, i] of [[-6, 3, 9, 0.26], [-8, 4, -3, 0.24], [6, 2, -9, 0.22]]) { const l = new THREE.DirectionalLight(0xb9b4d8, i); l.position.set(x, y, z); scene.add(l); }
  /* its shadows are cut hard, so their map has to be as fine as the picture.
     In the 1 to 1 scene it only has to cover the two of them */
  const shade = (at, wide) => {
    const c = sun.shadow.camera, d = new THREE.Vector3(...SUN).normalize().multiplyScalar(60);
    if (Math.abs(c.right - wide) > 0.01) { Object.assign(c, { left: -wide, right: wide, top: wide, bottom: -wide, near: 5, far: 120 }); c.updateProjectionMatrix(); }
    sun.target.position.copy(at); sun.position.copy(at).add(d);
  };

  const paper = createPaper(renderer);
  const fx = createFx(paper.depth, [], { weather: false });
  const ground = (x, z) => { const a = Math.round(x + CX), b = Math.round(z + CZ); return inB(a, b) ? lvlH(a, b) : 0; };
  const { director, attacks } = createExchange({ fx, isEnabled, ground, onHit: (v) => { paper.sheet.uHit.value = v; } });
  const view = { w: 640, h: 420, dw: 640, dh: 420 }, centre = new THREE.Vector3(), head = new THREE.Vector3(), cast = [];
  let time = 0, near = 0;

  const wetMat = ([color, alpha]) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uAlpha: { value: alpha } },
    vertexShader: `varying vec2 vUv; varying vec2 vP; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vP = w.xz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; varying vec2 vUv, vP; uniform vec3 uColor; uniform float uTime, uAlpha;
      float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 e = min(vUv, 1.-vUv); float d = min(e.x, e.y) - .035 - .03*n(vP*5.);
        float w = max(fwidth(d), 1e-4), in1 = smoothstep(-w, w, d), rim = 1.-smoothstep(.03-w, .03+w, d);
        float brush = .82 + .18*smoothstep(.35,.45,n(vP*vec2(2.,11.)));
        gl_FragColor = vec4(mix(uColor, uColor*1.9+.05, rim*.7), in1*mix(uAlpha*brush, .85, rim)); }`,
  });

  return {
    table, director, attacks, barLayer: BAR_LAYER, scale: TILE,
    pace: 2.3,                                     // tiles a second on foot: they have legs now, and these are their strides
    tint: (name) => wetMat(TINT[name]),

    figure(u) {
      const f = figures[keyOf(u)];
      f.root.removeFromParent();
      f.root.position.set(u.x - CX, lvlH(u.x, u.y), u.y - CZ); f.root.rotation.set(0, 0, 0);
      f.reset();
      cast.push(f); scene.add(f.group);
      return f;
    },

    size(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * Math.min(1, 1600 / (w * Math.min(window.devicePixelRatio || 1, 2)));
      Object.assign(view, { w, h, dw: Math.round(w * dpr), dh: Math.round(h * dpr) });
      renderer.setSize(view.dw, view.dh, false);
      paper.size(view.dw, view.dh);
    },
    aim(camera, orbit, dtMs) { camera.aspect = view.w / view.h; director.apply(camera, orbit, dtMs, view); },

    /* dt is the animation's time, which stands still in a hit stop */
    frame(camera, units, dt, dtMs, lines) {
      time += dtMs / 1000;
      const { mix } = director;
      for (const u of units) { const v = u.view; v.walk(u.anim.state === "walk"); if (dt > 0) v.step(dt); }
      if (dt > 0) fx.step(dt, time);
      near = THREE.MathUtils.smoothstep(mix, 0.1, 0.95);
      paper.sheet.uHit.value = Math.max(0, paper.sheet.uHit.value - dtMs / 1000 * 2.6);
      wash.uTime.value = time; wash.uClose.value = near;
      const dist = camera.position.distanceTo(director.target);
      director.between(wash.uGone.value);
      const k = near, wide = Math.exp(THREE.MathUtils.lerp(Math.log(26), Math.log(7), k));
      shade(centre.copy(director.target).multiplyScalar(k), wide);
      for (const f of cast) f.fighter.hair?.draw(2 * camera.position.distanceTo(f.fighter.point("Head", head)) * Math.tan(camera.fov * Math.PI / 360) / view.dh);
      paper.render(scene, fx.scene, camera, { dist, near, lines });
    },

    /* the faces on the panels: the same figures at their real proportions,
       alone on plain colour, through the same passes. The player's looks
       right and the enemy's left, as portrait.js has it */
    portraits(units) {
      const px = 224, lens = new THREE.PerspectiveCamera(16, 1, 0.1, 60), wall = new THREE.Mesh(new THREE.SphereGeometry(30), new THREE.MeshBasicMaterial({ side: THREE.BackSide }));
      board.visible = table.visible = false;
      scene.add(wall);
      renderer.setSize(px, px, false); paper.size(px, px);
      for (const u of units) {
        const v = u.view, f = v.fighter, side = u.team === "player" ? 1 : -1;
        for (const o of cast) o.group.visible = o === v;
        v.build.to(1); f.root.position.set(0, 0, 0); f.root.rotation.y = 0.62 * side; f.lift = 1; f.settle(); f.step(0.001);
        f.point("Head", head);
        lens.position.set(head.x + 0.1 * side, head.y + 0.09, head.z + (u.lord ? 1.75 : 2.7)); lens.lookAt(head.x + 0.02 * side, head.y + (u.lord ? 0.03 : 0.08), head.z); lens.updateMatrixWorld();
        wall.material.color.set(u.team === "player" ? 0x8492b0 : 0xa27a74); wall.position.copy(head);
        shade(head, 3);
        f.hair?.draw(2 * lens.position.distanceTo(head) * Math.tan(lens.fov * Math.PI / 360) / px);
        paper.render(scene, null, lens, { dist: lens.position.distanceTo(head), near: 1 });
        keepPortrait(u, renderer.domElement.toDataURL("image/jpeg", 0.92));
        v.reset();
      }
      wall.removeFromParent(); wall.geometry.dispose(); wall.material.dispose();
      for (const o of cast) o.group.visible = true;
      board.visible = table.visible = true;
      this.size(view.w, view.h);
    },

    /* everything that only shows in a fight, drawn once out of sight, or the first blow would stutter while it is made */
    warm(camera) {
      fx.ready(cast.map((f) => f.fighter));
      for (const f of cast) for (const o of f.fighter.faces) o.visible = true;
      paper.render(scene, fx.scene, camera, { dist: 30, near: 1 });
      fx.calm();
      for (const f of cast) f.fighter.mood("calm");
    },

    dispose() {
      for (const f of cast) { f.group.removeFromParent(); f.root.removeFromParent(); }
      board.removeFromParent();
      paper.dispose();
    },
  };
}
