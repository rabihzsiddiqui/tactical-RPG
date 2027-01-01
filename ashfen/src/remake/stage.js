/* renderer, lights, camera and the frame loop. duel.js tells it what
   happens; this only knows how to show it. */

import * as THREE from "three";
import { stepTweens, tween, easeInOutQuad } from "../view/anim.js";
import { createPainter } from "./paint.js";
import { createBackdrop } from "./backdrop.js";
import { createKeep, TILE } from "./keep.js";
import { createFx } from "./fx.js";
import { Fighter, INK_LAYER, loadWardrobe } from "./fighter.js";
import { inkShared } from "./ink.js";

/* where the pair stand off, either side of the seam between two tiles */
export const GAP = TILE * 1.9;

export async function createStage(mount, { quality = 1, onProgress } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  mount.appendChild(renderer.domElement);
  Object.assign(renderer.domElement.style, { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" });

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x14100f, 0.021);
  const camera = new THREE.PerspectiveCamera(27, 1.7, 0.1, 160);
  const painter = createPainter(renderer, { quality });

  /* one warm light low from the right, off the mountain and the candles,
     and a cold one behind from the left, off the moon. Almost nothing
     fills the shadows between them. */
  scene.add(new THREE.HemisphereLight(0x32465c, 0x2a1410, 0.75));
  const key = new THREE.SpotLight(0xffb066, 330, 26, 0.62, 0.55, 1.75);
  key.position.set(4.6, 4.7, 6.6);
  key.target.position.set(-0.2, 0.9, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 2; key.shadow.camera.far = 20;
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.025;
  scene.add(key, key.target);
  const moon = new THREE.DirectionalLight(0x86b4d8, 1.1);
  moon.position.copy(inkShared.uMoonDir.value).multiplyScalar(14);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -10, right: 10, top: 9, bottom: -7, near: 1, far: 34 });
  moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.03;
  scene.add(moon);
  const pools = [[-1.65, 0.75, -3.7, 9], [-5.2, 0.8, -3.5, 9], [2.35, 1.5, -3.2, 11], [7.5, 1.6, -6.4, 24], [-3.55, 1.9, -3.1, 8]].map(([x, y, z, i], k) => {
    const l = new THREE.PointLight(k === 3 ? 0xff4a18 : 0xff9440, i, 7.5, 1.9);
    l.position.set(x, y, z);
    l.userData.i = i;
    scene.add(l);
    return l;
  });

  const [kit, keep] = await Promise.all([loadWardrobe(onProgress), createKeep(scene)]);
  scene.traverse((o) => { if (o.isMesh && !o.material.transparent) o.layers.enable(INK_LAYER); });   // the masonry is inked too, but not the painted sky
  const backdrop = createBackdrop(scene);
  const fx = createFx(painter.depth, keep.flames);

  const fighters = { kaelen: new Fighter(kit, "kaelen"), garrick: new Fighter(kit, "garrick") };
  fighters.kaelen.root.rotation.y = Math.PI / 2;
  fighters.garrick.root.rotation.y = -Math.PI / 2;
  const home = { kaelen: -GAP / 2, garrick: GAP / 2 + 0.06 };
  for (const [k, f] of Object.entries(fighters)) { f.root.position.set(home[k], 0, 0); scene.add(f.group); f.settle(); }

  /* the camera is a point, what it looks at, a lens, and how far it is tipped over. A shot is one of
     those; moving between two is a tween. A slow sway sits on top. */
  const shot = { pos: new THREE.Vector3(), at: new THREE.Vector3(), fov: 27, roll: 0 };
  const shakeV = new THREE.Vector3(), headAt = new THREE.Vector3();
  let shake = 0, time = 0, cutId = 0;
  const cut = (s) => { cutId++; shot.pos.set(...s.pos); shot.at.set(...s.at); shot.fov = s.fov; shot.roll = s.roll ?? 0; };
  const move = (s, ms, ease = easeInOutQuad) => {
    const id = ++cutId, p0 = shot.pos.clone(), a0 = shot.at.clone(), f0 = shot.fov, r0 = shot.roll, p1 = new THREE.Vector3(...s.pos), a1 = new THREE.Vector3(...s.at);
    return tween(ms, (k) => { if (id !== cutId) return; const e = ease(k); shot.pos.lerpVectors(p0, p1, e); shot.at.lerpVectors(a0, a1, e); shot.fov = f0 + (s.fov - f0) * e; shot.roll = r0 + ((s.roll ?? 0) - r0) * e; });
  };

  let scale = quality > 0 ? 1 : 0.75;
  const size = () => {
    const w = mount.clientWidth || 1280, h = mount.clientHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, quality > 0 ? 1.5 : 1) * scale;
    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    painter.size(Math.round(w * dpr), Math.round(h * dpr));
    camera.aspect = w / h;
    /* the HUD takes the foot of the picture, and more of it on a phone.
       Slide the view up so nobody fights behind it. */
    const up = w < h ? 0.11 : h < 460 ? 0.09 : 0;
    if (up) camera.setViewOffset(w, h, 0, h * up, w, h); else camera.clearViewOffset();
  };
  size();
  const ro = new ResizeObserver(size);
  ro.observe(mount);

  /* hair is drawn last, when it is known how large it will be seen */
  const comb = () => { for (const f of Object.values(fighters)) f.hair?.draw(2 * camera.position.distanceTo(f.point("Head", headAt)) * Math.tan(camera.fov * Math.PI / 360) / renderer.domElement.height); };

  const step = (dt) => {
    const moved = stepTweens(dt * 1000) / 1000;
    time += dt;
    for (const f of Object.values(fighters)) if (moved > 0) f.step(moved);
    if (moved > 0) fx.step(moved, time);
    keep.step(time);
    backdrop.step(time);
    pools.forEach((l, i) => { l.intensity = l.userData.i * (0.86 + 0.1 * Math.sin(time * 9.1 + i * 2) * Math.sin(time * 5.3 + i) + 0.08 * Math.sin(time * 17 + i * 5)); });
    shake = Math.max(0, shake - dt * 3.2);
    painter.grade.uHit.value = Math.max(0, painter.grade.uHit.value - dt * 2.6);
    /* on a narrow screen, step back until both of them fit */
    const back = Math.max(1, 1.62 / camera.aspect);
    camera.fov = shot.fov;
    camera.position.copy(shot.pos).sub(shot.at).multiplyScalar(back).add(shot.at);
    camera.position.y = Math.max(camera.position.y, shot.pos.y);   // a low shot stepped back would end up under the floor
    camera.position.x += Math.sin(time * 0.31) * 0.05; camera.position.y += Math.sin(time * 0.43 + 1) * 0.025;
    if (shake > 0) camera.position.add(shakeV.set(Math.sin(time * 91), Math.sin(time * 113 + 2), 0).multiplyScalar(shake * shake * 0.09));
    camera.lookAt(shot.at);
    camera.rotateZ(shot.roll);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    comb();
  };
  const render = (at = shot.at) => painter.render(scene, fx.scene, camera, time, camera.position.distanceTo(at));

  fx.ready(Object.values(fighters));
  for (const f of Object.values(fighters)) for (const o of f.faces) o.visible = true;   // so that no expression has to load in mid fight
  step(0); render();
  fx.calm();
  for (const f of Object.values(fighters)) f.mood("calm");

  /* a face for the HUD: the same figure, alone in the dark, through the
     same passes */
  const portrait = (key, px = 300) => {
    const f = fighters[key], other = Object.values(fighters).filter((o) => o !== f);
    const keepView = [camera.position.clone(), camera.quaternion.clone(), camera.fov, camera.aspect];
    camera.clearViewOffset();
    other.forEach((o) => (o.group.visible = false));
    renderer.setSize(px, px, false); painter.size(px, px);
    inkShared.uPx.value = 0.8;
    f.lift = 1; f.step(0.001);
    const h = f.point("Head"), s = key === "kaelen" ? 1 : -1;
    camera.position.set(h.x + s * 1.15, h.y + 0.1, h.z + 1.45); camera.fov = key === "kaelen" ? 14.5 : 23; camera.aspect = 1;
    camera.lookAt(h.x + s * 0.01, h.y + (key === "kaelen" ? 0.055 : 0.1), h.z);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    comb();
    fx.scene.visible = false;
    render(h);
    const url = renderer.domElement.toDataURL("image/jpeg", 0.9);
    fx.scene.visible = true;
    other.forEach((o) => (o.group.visible = true));
    camera.position.copy(keepView[0]); camera.quaternion.copy(keepView[1]); camera.fov = keepView[2]; camera.aspect = keepView[3];
    size();
    return url;
  };

  /* draw smaller on a machine that cannot keep up: the worst of it is the
     brush filter, whose cost is per pixel. Judged over a second at a time,
     and never raised again, so it does not hunt up and down. */
  let raf = 0, last = 0, slow = 0, frames = 0;
  const loop = (t) => {
    raf = requestAnimationFrame(loop);
    const ms = t - last;
    last = t;
    if (ms > 0 && ms < 250) { slow += ms; frames++; }
    if (frames >= 50) { if (slow / frames > 24 && scale > 0.5) { scale *= 0.8; size(); } slow = frames = 0; }
    step(Math.min(0.05, ms / 1000 || 0));
    render();
  };

  return {
    fighters, home, fx, painter, portrait, cut, move, step, render, camera, shot,
    shake(v) { shake = Math.max(shake, v); },
    hit(v) { painter.grade.uHit.value = v; },
    start() { raf = requestAnimationFrame(loop); },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); painter.dispose(); renderer.dispose(); renderer.domElement.remove(); },
  };
}
