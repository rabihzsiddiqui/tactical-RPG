/* draws a unit as a reference sheet, picture by picture, with the passes the
   battle is drawn with. See README.md */

import * as THREE from "three";
import { INK_LAYER, loadWardrobe } from "../../src/remake/fighter.js";
import { inkShared } from "../../src/remake/ink.js";
import { Figure } from "../../src/view/inked/figure.js";
import { ready } from "../../src/view/inked/light.js";
import { createPaper } from "../../src/view/inked/paper.js";

/* ?unit=bram draws another unit than Kaelen, &shots=0,3 only those of its pictures, and &fine=1 draws them roughly */
const asked = new URLSearchParams(location.search), unit = asked.get("unit") ?? "kaelen", some = asked.get("shots")?.split(",").map(Number);
const { PAGE, SHOTS } = await import(`./${unit}.js`);

const FINE = Number(asked.get("fine") ?? 2);      // every picture is drawn this many times too large and laid down smaller, for clean edges
const PEN = 2, GRAIN = 1.3;   // how thick the lines are on the sheet and how coarse its paper is, in pixels
const WALL = 0x9a9aa0, HAIR = [41, 31, 40];
const V = (...a) => new THREE.Vector3(...a);

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0x32465c, 0x2a1410, 0.75));
const moonDir = V(-0.5, 0.45, -0.8).normalize(), moon = new THREE.DirectionalLight(0x86b4d8, 1.1);
moon.position.copy(moonDir).multiplyScalar(60);
inkShared.uMoonDir.value.copy(moonDir);
const lamp = new THREE.SpotLight(0xffe0c0, 0, 26, 0.62, 0.55, 1.75);
lamp.position.set(-4.6, 4.7, 6.6); lamp.target.position.set(-0.2, 0.9, 0);
Object.assign(lamp.shadow.camera, { near: 2, far: 20 }); Object.assign(lamp.shadow, { bias: -0.0006, normalBias: 0.025 }); lamp.shadow.mapSize.set(2048, 2048);
const wall = new THREE.Mesh(new THREE.SphereGeometry(40), new THREE.MeshBasicMaterial({ color: WALL, side: THREE.BackSide }));
scene.add(moon, moon.target, lamp, lamp.target, wall);

const paper = createPaper(renderer);
paper.sheet.uGrain = { value: GRAIN * FINE };
await ready;
const kit = await loadWardrobe(() => {});
const figure = new Figure(kit, unit), { fighter: f, group } = figure;
figure.reset(); figure.grow(1);
const cape = f.cloths.find((c) => c.back && c !== f.hair);
scene.add(group);
const things = f.gear?.() ?? {};       // what he carries, by itself
for (const o of Object.values(things)) o.traverse((c) => { if (c.isMesh) { c.castShadow = c.receiveShadow = c.userData.figure = true; c.layers.enable(INK_LAYER); } });
await paper.finish({ samples: 4, hairs: 3, taps: 12 });

/* the three plates that close his throat: the dark steel on his chest that reaches no lower than his collarbones */
const gorget = new Set();
f.rig.traverse((o) => {
  if (!o.isSkinnedMesh || o.material.color.getHexString() !== "3f4f70") return;
  const { part, position, skinIndex } = o.geometry.attributes, low = new Map();
  for (let i = 0; i < part.count; i++) if (o.skeleton.bones[skinIndex.getX(i)].name === "spine_03") low.set(part.getX(i), Math.min(low.get(part.getX(i)) ?? 9, position.getY(i)));
  for (const [k, y] of low) if (y > 1.4) gorget.add(k);
});

/* leaves only what rides on these bones, and of that only what keep says. Gives back how to undo it */
function strip(only, keep = () => true, hide) {
  const undo = [], cloths = f.cloths.map((c) => c.mesh);
  for (const c of f.cloths) if ((c !== f.hair && !c.onHead) || !only.includes("Head")) hide(c.mesh);      // what hangs from his head stays with it
  f.rig.traverse((o) => {
    if (!o.isMesh || !o.visible || cloths.includes(o)) return;
    if (!o.isSkinnedMesh) { let b = o.parent; while (b && !b.isBone) b = b.parent; if (!only.includes(b?.name)) hide(o); return; }
    const g = o.geometry, { skinIndex, skinWeight, part } = g.attributes, color = o.material.color.getHexString(), index = [];
    const stays = (i) => {
      let k = 0;
      for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, k)) k = j;
      const bone = o.skeleton.bones[skinIndex.getComponent(i, k)].name;
      return only.includes(bone) && keep({ bone, color, gorget: !!part && gorget.has(part.getX(i)) });
    };
    for (let k = 0; k < g.index.count; k += 3) { const t = [0, 1, 2].map((n) => g.index.getX(k + n)); if (t.every(stays)) index.push(...t); }
    o.geometry = new THREE.BufferGeometry().setIndex(index);
    for (const n in g.attributes) o.geometry.setAttribute(n, g.attributes[n]);
    undo.push(() => { o.geometry = g; });
  });
  return undo;
}

/* one picture, w by h, of what is `span` metres tall round the point `at`, or
   round that point counted from a bone.
     turned    how far to his right his body is turned in his idle stance
     yaw       which way he is turned. He looks straight ahead of him
     pose      his arms, as Fighter.hold() has them, or his idle stance
     steps     how many frames his hair and cloth get to settle
     only      the bones whose plates and flesh are shown, and keep, which of those
     cape, weapon, hat     whether he has them; capeOnly, sword: that and nothing else
     gear      only that piece of what he carries, turned so
     mood      his face
     power     of the lamp, and from, how far to the side it hangs
     shade     whether it casts shadows */
function shot(w, h, left, top, { turned = 0.5, yaw = turned, at, bone, span, pose, steps = 60, only, keep, cape: worn = true, weapon = true, hat = true, capeOnly, sword, gear, turn, mood = "calm", from = -4.6, shade = true, power = 330 }) {
  renderer.setSize(w, h, false); paper.size(w, h); inkShared.uPx.value = PEN * FINE;
  paper.sheet.uOff.value.set(left, PAGE[1] * FINE - top - h);       // so that the grain runs on from one picture into the next
  const hidden = [], hide = (o) => { if (o.visible) { o.visible = false; hidden.push(o); } }, undo = [];

  f.root.position.set(0, 0, 0); f.root.rotation.y = yaw; f.lift = 1;
  f.look = yaw - turned; f.chin = 0; if (f.hair) f.hair.posed = true;
  for (const c of f.cloths) if (c !== f.hair) c.wind = 0;
  f.pose = pose ? { on: 1, ...pose } : { on: 0 };
  f.mixer.stopAllAction(); f.now = null; f.idle(0); f.mixer.update(0.4);
  f.step(1 / 60); f.settle(); for (let i = 0; i < steps; i++) f.step(1 / 60);      // a step before he settles, for his legs to have come round with him

  f.mood(mood);
  if (!worn) hide(cape.mesh);
  if (!hat && f.hat) hide(f.hat);
  if (!weapon) for (const o of [f.weapon, f.shield, f.archery?.mesh]) if (o) hide(o);
  if (only) undo.push(...strip(only, keep, hide));
  if (capeOnly) group.traverse((o) => { if (o.isMesh && o !== cape.mesh) hide(o); });
  if (sword) {      // on its side, and tipped back a little so that the blade shines
    const copy = f.weapon.clone(), stand = new THREE.Group();
    copy.position.set(0, 0, 0); copy.scale.setScalar(1); copy.rotation.set(0, Math.PI / 2, Math.PI / 2, "ZYX"); copy.visible = true;
    stand.rotation.x = -0.6; stand.add(copy); scene.add(stand);
    hide(group); undo.push(() => stand.removeFromParent());
  }
  if (gear) { const o = things[gear]; o.rotation.set(...turn); scene.add(o); hide(group); undo.push(() => o.removeFromParent()); }

  const mid = V(...at), lens = new THREE.PerspectiveCamera(10, w / h, 0.5, 80), dist = span / 2 / Math.tan(lens.fov * Math.PI / 360);
  if (bone) mid.add(f.point(bone));
  lens.position.copy(mid).setZ(mid.z + dist); lens.updateMatrixWorld();
  lamp.position.x = from; lamp.intensity = power; lamp.castShadow = shade && !capeOnly;
  f.hair?.draw(span / h);
  paper.render(scene, null, lens, { dist, near: 1, plain: true });

  for (const back of undo) back();
  for (const o of hidden) o.visible = true;
}

const page = document.getElementById("page"), ink = page.getContext("2d", { willReadFrequently: true });
[page.width, page.height] = PAGE;
const lay = (x, y, w, h, o) => {
  shot(w * FINE, h * FINE, x * FINE, y * FINE, o);
  ink.drawImage(renderer.domElement, x, y, w, h);
  if (!o.fill) return;
  const [fx, fy, fw, fh] = o.fill.map((n) => n / FINE), left = Math.round(x + fx), top = Math.round(y + fy), spot = ink.getImageData(left, top, fw, fh), { data } = spot;
  for (let i = 0; i < data.length; i += 4) if (data[i + 2] >= data[i] - 4 && data[i] + data[i + 1] + data[i + 2] > 95) data.set(HAIR, i);      // whatever is not skin
  ink.putImageData(spot, left, top);
};
ink.imageSmoothingQuality = "high";
for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) lay(x * PAGE[0] / 2, y * PAGE[1] / 2, PAGE[0] / 2, PAGE[1] / 2, { at: [0, 30, 0], span: 2, only: [], weapon: false, steps: 1 });      // bare paper
for (const s of SHOTS.filter((_, i) => !some || some.includes(i))) { lay(...s); await new Promise((r) => setTimeout(r)); }
document.title = "ready";
