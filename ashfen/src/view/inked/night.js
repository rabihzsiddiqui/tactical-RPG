/* night on Ashfen Pass, out of the first duel: the ruined keep with its
   arcade and its candles, the moon over the towers, and the light they all
   give. The pieces are the very ones /remake.html is built from.

   The keep is made in metres and stands on the map in small, like everything
   else there, so when the land spreads out to its true size it comes out at
   the size it was made, with the fight on its floor. */

import * as THREE from "three";
import { CX, CZ, cell } from "../../core/map.js";
import { createBackdrop } from "../../remake/backdrop.js";
import { INK_LAYER } from "../../remake/fighter.js";
import { inkShared } from "../../remake/ink.js";
import { createKeep } from "../../remake/keep.js";
import { burnish, surround } from "../../remake/matter.js";
import { LIFE, TILE, land } from "./figure.js";
import { wash } from "./gouache.js";
import { createHorizon } from "./horizon.js";
import { FEW, lighter, ready } from "./light.js";
import { fuse } from "./shapes.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { lerp, smoothstep } = THREE.MathUtils;
const KEEP = { x: 6, y: 1 };                 // Garrick's tile
const BEHIND = 2;                            // metres from a fight to the camera's side of it, from where on a candle is not in the picture
const PAVED = [[5, 1], [6, 1], [7, 1], [6, 2]];      // the tiles its floor lies on
const REAL = TILE * LIFE;                    // metres to a tile once the land is at its true size
const HOME = 1.53;                           // where Garrick stands in the hall, along its length, as in the first duel
const WEST = -9.15;                          // how far along the west end the bays there are shifted
const DOOR = 1.4;                            // the middle of the bay that is left open as a doorway, on the way up to Garrick from the north
const WIDE = 1.15;                           // and half its width
const ENDS = [-6, 0, 6, Infinity];           // where one stretch of the ruin ends and the next begins
const STRAY = 0.01;                          // metres a stone may be off its shape on the map
const LOW = 0.62;                            // how tall the ruin is on the map, against what it should be, so as not to hide the tiles behind it

/* leaves out whatever of a material is on the camera's side of a fight: the
   same as `stands` paint does, see uGone in gouache.js */
function steps(m) {
  if (m.userData.gone) return m;
  const was = m.onBeforeCompile;
  m.userData.gone = wash.uGone;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    sh.uniforms.uGone = wash.uGone;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vGone;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        { vec4 at = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            at = instanceMatrix*at;
          #endif
          vGone = (modelMatrix*at).xz; }`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vGone; uniform vec3 uGone;")
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n if (dot(vGone, uGone.xy) > uGone.z) discard;");
  };
  const key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => key() + was.toString() + "steps";
  return m;
}

export async function buildHall() {
  const group = new THREE.Group(), keep = await createKeep(group), made = [...group.children];

  /* its floor, but only on the tiles that are stone, for those are its floor here */
  const [floor] = keep.floor, stone = burnish(floor.material.clone(), 0.12), P = floor.geometry.parameters, pos = [], uv = [], idx = [];
  group.remove(...keep.floor);
  for (const t of [stone.map, stone.normalMap, stone.roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; }
  for (const [x, y] of PAVED) {
    if (!cell(x, y)) continue;
    const X = HOME + (x - KEEP.x) * REAL, Z = (y - KEEP.y) * REAL, b = pos.length / 3, r = REAL * 0.5;
    for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const px = X + i * r, pz = Z + j * r;
      pos.push(px, 0.012, pz);
      uv.push((px - floor.position.x) / P.width + 0.5, 0.5 - (pz - floor.position.z) / P.height);
    }
    idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  }
  const flags = new THREE.BufferGeometry();
  flags.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  flags.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  flags.setIndex(idx); flags.computeVertexNormals();
  Object.assign(stone, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const paved = new THREE.Mesh(flags, stone);
  paved.receiveShadow = true;
  group.add(paved);

  const drift = made.find((o) => o.isInstancedMesh && o.material.emissive.r > 0), thorns = made.find((o) => o.isInstancedMesh && o !== drift);
  const masonry = made.find((o) => o.geometry.type === "BufferGeometry" || o.geometry.attributes.uv).material, box = new THREE.Box3(), m = new THREE.Matrix4();
  /* a long block of it, x0 to x1 */
  const block = (x0, x1, y0, y1, z0, z1) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, 8, 1, 1).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, (p.getX(i) + p.getZ(i)) * 0.32, p.getY(i) * 0.32);
    const b = new THREE.Mesh(g, masonry);
    b.castShadow = b.receiveShadow = true;
    return b;
  };
  /* takes out whatever fills an arch or lies across the foot of it, and
     gives back what is left. The piers, the arches and the wall over them stay */
  const open = (parts, x) => parts.filter((o) => {
    if (o.isInstancedMesh) return true;
    box.setFromObject(o);
    const thin = box.max.z - box.min.z < 0.45 && box.min.x > x - 1.6 && box.max.x < x + 1.6 && box.max.y < 6 && box.min.z < -5, low = box.max.y < 0.62 && box.min.x < x + WIDE && box.max.x > x - WIDE && box.max.z < -4;
    return !thin && !low;
  });

  /* the arcade stands on the edge of the paving, over the steps, so it needs
     something under it, with a gap where the steps come up through the doorway */
  const kept = open(made, DOOR), gone = made.filter((o) => !kept.includes(o));
  group.remove(...gone);
  for (const [x0, x1] of [[-11.85, DOOR - WIDE], [DOOR + WIDE, 11.85]]) group.add(block(x0, x1, -3.2, -0.02, -6.2, -4.3), block(x0, x1, -0.23, 0.27, -6.15, -4.55));
  // the thorns that hung on what was there
  for (let i = 0; i < thorns.count; i++) { thorns.getMatrixAt(i, m); const [x, y, z] = m.elements.slice(12); if (y < 0.6 && z > -4.95 && x > DOOR - WIDE - 2 && x < DOOR + WIDE + 0.4) thorns.setMatrixAt(i, m.makeScale(0, 0, 0)); }
  // and the candles in the way move over beside it
  const flames = keep.flames.map((f) => f.clone()), inWay = (x, z) => x > DOOR - WIDE + 0.2 && x < DOOR + WIDE && z < -4, SHIFT = 1.3;
  for (let i = 0; i < drift.count; i++) { drift.getMatrixAt(i, m); if (inWay(m.elements[12], m.elements[14])) { m.elements[12] += SHIFT; drift.setMatrixAt(i, m); } }
  for (const f of flames) if (inWay(f.x, f.z)) f.x += SHIFT;

  /* and it turns the corner: two bays of it again across the west end, for
     whoever looks that way, with the candles that stand before them. One of
     the two is a doorway as well */
  const bays = new THREE.Group(), WAY = -9.1, lit = V(0, 0, 0);
  for (const o of open(made, WAY)) {
    if (o.isInstancedMesh) continue;
    box.setFromObject(o);
    if (box.min.z < -6.4 || box.max.z > (o.isMesh ? -4.2 : -2.4) || box.min.x < -11.6 || box.max.x > -3) continue;
    const c = o.clone(); c.position.z += 5.3; bays.add(c);
  }
  for (const [x0, x1] of [[-11.6, WAY - WIDE], [WAY + WIDE, -3.1]]) bays.add(block(x0, x1, -0.1, 0.27, -0.6, 0.6));
  bays.rotation.y = Math.PI / 2;
  bays.position.set(HOME - 1.5 * REAL + 0.7, 0, WEST);
  bays.updateMatrix();
  /* the candles along the foot of the wall are all one mesh, so theirs is made again */
  const spots = [], here = (x) => x < -3 && Math.abs(x - WAY) > WIDE;
  for (let i = 0; i < drift.count; i++) { drift.getMatrixAt(i, m); if (here(m.elements[12])) spots.push(m.clone().premultiply(new THREE.Matrix4().makeTranslation(0, 0, 5.3))); }
  const candles = new THREE.InstancedMesh(drift.geometry, drift.material, spots.length);
  spots.forEach((s, i) => candles.setMatrixAt(i, s));
  bays.add(candles);
  for (const f of keep.flames) if (here(f.x)) flames.push(lit.copy(f).setZ(f.z + 5.3).applyMatrix4(bays.matrix).clone());
  group.add(bays);

  const masses = [], thicket = [];
  group.traverse((o) => {
    if (!o.isMesh) return;
    if (o !== paved) for (const m of [o.material].flat()) steps(m);
    if (!o.material.transparent) o.layers.enable(INK_LAYER);
    o.renderOrder = -3;            // after the figures and before the ground, so that little is painted that will be painted over
    // all but the banners, which stir in the wind each in its own way, and the floor, which has a paint of its own and is let down now and then: see clearing.js
    if (o === paved) return;
    if (o.material === thorns.material) thicket.push(o); else if (!o.isInstancedMesh && !(o.material.alphaTest > 0)) masses.push(o);
  });
  /* the thorns are finer than a dot of the screen on the map, so they are only drawn in a fight */
  const fine = new THREE.Group();
  group.add(fine);
  /* both in a few stretches, so that a fight that has one end of the ruin behind it leaves out the other */
  group.updateMatrixWorld(true);
  const middle = new THREE.Vector3(), stretches = (all) => { const out = ENDS.map(() => []); for (const o of all) out[ENDS.findIndex((x) => box.setFromObject(o).getCenter(middle).x < x)].push(o); return out; };
  for (const some of stretches(thicket.filter((o) => o !== thorns))) fuse(some, fine);
  fine.add(thorns);
  // the stones have a shorter list of triangles too, for the map, where one of them is a few dots across
  const sizes = [];
  await ready;
  for (const some of [...stretches(masses.filter((o) => o.material === masonry)), masses.filter((o) => o.material !== masonry)]) for (const o of fuse(some, group)) if (o.geometry.index.count > FEW * 3) sizes.push([o, lighter(o.geometry, STRAY, 0, true), o.geometry]);
  const near = (is) => { for (const [o, far, whole] of sizes) o.geometry = is ? whole : far; };
  group.position.set(KEEP.x - CX - HOME / REAL, cell(KEEP.x, KEEP.y).h, KEEP.y - CZ);
  /* how much candlelight there is at a point, 1 to 0. at: the point as it
     lies once the land is at its true size, in the metres of a fight. yaw:
     which way round it the camera looks from. All of it among the candles and
     on the paving, and none a few steps out into the night. Candles behind
     the camera do not count, for nobody could tell where the light came from */
  const spot = V(0, 0, 0), half = REAL / 2;
  const glow = (at, yaw) => {
    spot.copy(at).addScaledVector(land.at, -TILE).divideScalar(REAL).add(land.at);
    const x = HOME + (spot.x + CX - KEEP.x) * REAL, z = (spot.z + CZ - KEEP.y) * REAL;
    const flame = Math.min(...flames.map((f) => ((f.x - x) * Math.sin(yaw) + (f.z - z) * Math.cos(yaw) > BEHIND ? Infinity : Math.hypot(f.x - x, f.z - z))));
    const inside = Math.max(...PAVED.map(([i, j]) => half - Math.max(Math.abs(x - HOME - (i - KEEP.x) * REAL), Math.abs(z - (j - KEEP.y) * REAL))));
    return Math.max(1 - smoothstep(flame, 4, 10), smoothstep(inside, -1.5, 0));
  };
  return { group, floor: paved, fine, near, flames, glow, step: keep.step };
}

/* where the light of the candles comes from, in the hall, how strong it is,
   and how many times that on the map, where it has to be seen from far off.
   The red one is the mountain's, and the last is for the west end */
const POOLS = [
  { at: [-1.65, 0.75, -3.7], power: 9, map: 3 }, { at: [-5.2, 0.8, -3.5], power: 9, map: 3 }, { at: [2.35, 1.5, -3.2], power: 11, map: 3 }, { at: [-3.55, 1.9, -3.1], power: 8, map: 3 },
  { at: [7.5, 1.6, -6.4], power: 24, map: 0.6, color: 0xff4a18 },
  { at: [-8.2, 2.6, -1.4], power: 48, map: 0, reach: 13 },
];
const FADE = 1.9;
/* the lamp beside the camera, among the candles and out under the moon. There
   it only picks the two of them out of the dark, and the ground takes none of
   it, or it would lie at their feet like the light of a torch nobody holds */
const LAMP = { candle: new THREE.Color(0xffb066), moon: new THREE.Color(0xc2d0ea), dim: 0.9 };
const OVER = 0.09;                           // seconds it takes to turn from one into the other, about
const MOON_HIGH = V(-0.5, 0.95, -0.62).normalize(), MOON_LOW = V(-0.5, 0.45, -0.8).normalize();   // over the map, and over the fight

/* what is painted all round it, far off. Its pictures are large, so there is only one, and after a restart it is hung into the new scene */
let far = null, backdrop = null;
function paintFar() {
  far = new THREE.Group(); backdrop = createBackdrop(far);
  createHorizon(far);
  // painted first, whatever else is in the picture, and never in front of any of it
  for (const o of far.children) Object.assign(o.material, { transparent: false, depthTest: false, blending: o.material.map ? THREE.CustomBlending : THREE.NoBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  far.traverse((o) => { o.frustumCulled = false; });
}

export function createNight(scene, hall) {
  scene.fog = new THREE.FogExp2(0x14100f, 0);
  scene.add(new THREE.HemisphereLight(0x32465c, 0x2a1410, 0.75));

  const moon = new THREE.DirectionalLight(0x86b4d8, 1.1);
  moon.castShadow = true;
  moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
  scene.add(moon, moon.target);

  /* one light low from beside the camera, which is what the first duel is lit
     by. In the hall it is warm, for it stands for the candles, and away from
     them it is pale: see LAMP. On the map there is none, and the units get a
     little warmth from fill instead, which the ground does not take */
  const key = new THREE.SpotLight(LAMP.candle, 0, 26, 0.62, 0.55, 1.75);
  key.castShadow = true;
  key.shadow.camera.near = 2; key.shadow.camera.far = 20;
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.025;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xffdcb4, 0);
  scene.add(fill, fill.target);

  const pools = POOLS.map(({ color = 0xff9440 }) => { const l = new THREE.PointLight(color, 0, 1, FADE); scene.add(l); return l; });

  if (!far) paintFar();
  scene.add(far);

  const sharpen = ({ shadow }, px) => {
    if (shadow.mapSize.x === px) return;
    shadow.mapSize.set(px, px);
    shadow.map?.dispose(); shadow.map = null;
    shadow.needsUpdate = true;         // once at the least, whatever set() says
  };
  let lit = 1, then = 0;               // how much candlelight there is where the lamp shines, and when that was worked out
  const dir = V(0, 0, 0), low = V(0, 0, 0), spin = new THREE.Quaternion(), UP = V(0, 1, 0);
  const cast = (light, wide, reach) => {
    const c = light.shadow.camera;
    if (Math.abs(c.right - wide) > 0.01) { Object.assign(c, { left: -wide, right: wide, top: wide, bottom: -wide, near: 1, far: reach * 2 }); c.updateProjectionMatrix(); }
  };

  return {
    lights: [moon, key],         // the two that throw shadows
    /* how wide the shadow maps are, a row of FINISH */
    finish(row) { sharpen(moon, row.moon); sharpen(key, row.lamp); },
    /* near: 0 over the map, 1 in the hall. mid: the point between the two who
       fight. yaw: which way round it the camera looks from. flip: whether
       Kaelen is on the right, for the lamp shines in his face. wide: how
       much of the ground needs shadows. lamp: for two who are far
       apart, which of them it shines on. Then it stands between them, off
       times as far away as it usually does. glow: how much candlelight
       there is, if that is not to go by the place. hold: whether the moon's
       shadows may stay as they were drawn last */
    set({ near, mid, yaw, flip = false, lamp, off = 1, glow, wide, time, hold = false }) {
      moon.shadow.autoUpdate = !hold;
      // a shot may go from one who stands in the dark to one among the candles, and the light goes over with it
      const there = glow ?? (near > 0 ? hall.glow(lamp ?? mid, yaw) : lit);
      lit = near < 1 || glow !== undefined ? there : lerp(there, lit, Math.exp((then - time) / OVER));
      then = time;
      spin.setFromAxisAngle(UP, yaw);
      // the moon keeps to the north, on whichever side of it is behind the two of them
      low.copy(MOON_LOW); if (yaw < 0) low.x = -low.x;
      dir.lerpVectors(MOON_HIGH, low, near).normalize();
      inkShared.uMoonDir.value.copy(dir);
      surround(dir, lit * smoothstep(near, 0.3, 1), glow !== undefined);      // like the lamp: over the map the candles light what is near them, and nothing else shows them
      cast(moon, wide, 60);
      moon.target.position.copy(mid); moon.position.copy(mid).addScaledVector(dir, 60);
      moon.intensity = lerp(1.5, 1.1, near * lit);       // where there is nothing else it is as bright as over the map

      wash.uGlow.value = lit;
      key.color.lerpColors(LAMP.moon, LAMP.candle, lit);
      key.intensity = 330 * lerp(LAMP.dim, 1, lit) * off ** 1.75 * smoothstep(near, 0.3, 1);
      key.shadow.autoUpdate = key.intensity > 0;     // out on the map and for the first of the way down, so there is no shadow of it to draw
      key.target.position.set(-0.2, 0.9, 0).applyQuaternion(spin).add(lamp ?? mid);
      key.position.set(lamp ? 0 : flip ? -4.6 : 4.6, 4.7, 6.6).multiplyScalar(off).applyQuaternion(spin).add(mid);
      fill.intensity = 1.5 * (1 - near);
      fill.target.position.copy(mid); fill.position.set(5, 7, 9).applyQuaternion(spin.setFromAxisAngle(UP, yaw * near)).add(mid);

      const size = land.s / LIFE;
      hall.group.scale.set(1, lerp(LOW, 1, near), 1).divideScalar(REAL);
      hall.group.position.y = cell(KEEP.x, KEEP.y).h / land.s;      // its floor stays as high as it was while it grows
      hall.fine.visible = near > 0; hall.near(near > 0);
      hall.group.updateWorldMatrix(true, true);
      pools.forEach((l, i) => {
        const { at, power, map, reach = 7.5 } = POOLS[i];
        l.position.set(...at).applyMatrix4(hall.group.matrixWorld);
        l.distance = reach * size * lerp(1.5, 1, near);
        l.intensity = power * lerp(map, 1, near) * size ** FADE * (0.86 + 0.1 * Math.sin(time * 9.1 + i * 2) * Math.sin(time * 5.3 + i) + 0.08 * Math.sin(time * 17 + i * 5));
      });
      hall.step(time);

      scene.fog.density = 0.021 * near;
      far.visible = near > 0.02;
      far.position.copy(mid);
      backdrop.step(time);
    },
    /* the lights go with the scene, and their shadow maps with them, which take up a good deal of the graphics card's memory */
    dispose() { moon.dispose(); key.dispose(); far.removeFromParent(); scene.fog = null; },
  };
}
