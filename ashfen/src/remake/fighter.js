/* a figure: a body, a head and hair from the free packs, joined onto one
   skeleton, dressed, armed, and given cloth to wear. The WARDROBE table at
   the bottom is what makes one Kaelen and the other Garrick, so another
   unit is another entry there. */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { inkMaterial } from "./ink.js";
import { Cloth } from "./cloth.js";
import { brocade, chasing } from "./ornament.js";
import { harness, pauldron, collar, warHelm, fur, shamshir, greatAxe } from "./armour.js";

/* figures draw on this layer as well as the usual one. paint.js renders
   the layer alone to find their outlines. */
export const FIGURE_LAYER = 2;

const FILES = ["ranger_m", "head_m", "hair_long", "moves_1", "moves_2"];

export async function loadWardrobe(onProgress = () => {}) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  let done = 0;
  const files = await Promise.all(FILES.map(async (f) => {
    const g = await loader.loadAsync(`/remake/${f}.glb`);
    onProgress(++done / FILES.length);
    return g;
  }));
  const kit = Object.fromEntries(FILES.map((f, i) => [f, files[i]]));
  kit.clips = Object.fromEntries([...kit.moves_1.animations, ...kit.moves_2.animations].map((c) => [c.name, c]));
  return kit;
}

/* moves the skinned meshes of `from` onto the skeleton of `rig` */
function graft(from, rig, bones, dress) {
  const src = SkeletonUtils.clone(from.scene);
  src.updateMatrixWorld(true);
  const found = [];
  src.traverse((o) => { if (o.isSkinnedMesh) found.push(o); });
  for (const m of found) {
    m.skeleton = new THREE.Skeleton(m.skeleton.bones.map((b) => bones[b.name]), m.skeleton.boneInverses);
    m.material = dress(m);
    rig.add(m);
  }
  return found;
}

const UP = new THREE.Vector3(0, 1, 0), face = new THREE.Vector3(), aim = new THREE.Vector3(), still = new THREE.Quaternion();
const qp = new THREE.Quaternion(), qh = new THREE.Quaternion(), turn = new THREE.Quaternion();

export class Fighter {
  constructor(kit, key) {
    const W = WARDROBE[key];
    this.key = key;
    this.root = new THREE.Group();   // where the figure stands and which way it faces
    this.rig = SkeletonUtils.clone(kit.ranger_m.scene);
    this.root.add(this.rig);
    this.bones = {};
    this.rig.traverse((o) => { if (o.isBone) this.bones[o.name] = o; });
    this.mats = [];
    this.cloths = [];
    const ink = (o) => { const m = inkMaterial(o); this.mats.push(m); return m; };

    /* the outfit. Its sheet is dyed rather than repainted; see ink.js */
    const parts = {};
    this.rig.traverse((o) => { if (o.isSkinnedMesh) parts[o.name] = o; });
    const dyed = new Map();
    for (const [name, m] of Object.entries(parts)) {
      const was = m.material;
      if (!dyed.has(was.name)) dyed.set(was.name, /Regular/.test(was.name)
        ? W.gloves ? ink({ kind: "cloth", color: W.gloves }) : ink({ kind: "skin", map: was.map, color: W.skin, shade: W.skinShade, normalMap: was.normalMap, normalScale: 0.8 })
        : ink({ kind: "cloth", map: was.map, normalMap: was.normalMap, normalScale: 1.25, orm: was.metalnessMap, dye: W.dye }));
      m.material = dyed.get(was.name);
      if (/Hood|Pauldron/.test(name)) m.visible = false;
    }
    this.rig.updateMatrixWorld(true);
    const body = Object.entries(parts).find(([n]) => /_Body$/.test(n))[1];
    const legs = Object.entries(parts).find(([n]) => /_Legs$/.test(n))[1];

    /* head and hair */
    if (!W.masked) graft(kit.head_m, this.rig, this.bones, (m) => {
      const was = m.material;
      if (/Eyes/.test(was.name)) return ink({ kind: "cloth", map: was.map, color: W.eyes ?? 0xffffff, shade: 0x6a5c70 });
      if (/Hair/.test(was.name)) return ink({ kind: "cloth", color: W.brow ?? W.hair });
      return ink({ kind: "skin", map: was.map, color: W.skin, shade: W.skinShade, normalMap: was.normalMap, normalScale: 0.7 });
    });
    if (W.hairstyle) {
      const hm = ink({ kind: "hair", color: W.hair, shade: 0x3a3048, map: kit[W.hairstyle].scene.getObjectByProperty("isSkinnedMesh", true).material.map, normalMap: kit[W.hairstyle].scene.getObjectByProperty("isSkinnedMesh", true).material.normalMap, normalScale: 1.4 });
      for (const m of graft(kit[W.hairstyle], this.rig, this.bones, () => hm)) {
        /* the long hair was cut for the shorter female head. Move and
           stretch it in its own space before the skin takes hold of it. */
        const f = W.hairFit;
        const about = new THREE.Vector3(0, 1.66, 0);
        const fit = new THREE.Matrix4().makeTranslation(about.x + f.x, about.y + f.y, about.z + f.z)
          .multiply(new THREE.Matrix4().makeScale(...f.s)).multiply(new THREE.Matrix4().makeTranslation(-about.x, -about.y, -about.z));
        m.bindMatrix.premultiply(fit);
        m.bindMatrixInverse.copy(m.bindMatrix).invert();
      }
    }

    W.dress(this, { ink, body, legs, bones: this.bones });

    this.rig.scale.set(...W.build);
    this.bones.Head.scale.setScalar(W.head ?? 1);
    this.root.updateMatrixWorld(true);

    this.mixer = new THREE.AnimationMixer(this.rig);
    this.clips = kit.clips;
    this.now = null;
    this.restless = W.idle;
    this.lift = 1;                   // how far the head is raised out of the clip's pose
    this.chin = W.chin ?? 0;
    this.idle(0);
    this.mixer.update(0.4);
    this.root.updateMatrixWorld(true);

    this.group = new THREE.Group();   // what goes in the scene: the figure, plus cloth, which lives in world space
    this.group.add(this.root);
    for (const c of this.cloths) this.group.add(c.mesh);
    this.group.traverse((o) => {
      o.frustumCulled = false;
      if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.layers.enable(FIGURE_LAYER); }
    });
  }

  /* hands a piece modelled in bind space to a bone. Must run before the
     figure is posed or scaled. */
  bolt(bone, obj, x = 0, y = 0, z = 0) {
    obj.position.set(x, y, z);
    this.rig.add(obj);
    this.rig.updateMatrixWorld(true);
    this.bones[bone].attach(obj);
    return obj;
  }

  harness({ chest, back, thighL, thighR }) {
    this.bolt("spine_03", chest);
    if (back) this.bolt("spine_03", back);
    this.bolt("thigh_l", thighL); this.bolt("thigh_r", thighR);
  }

  arm(weapon, { pos, rot }) {
    this.weapon = weapon;
    weapon.position.set(...pos);
    weapon.rotation.set(...rot);
    this.bones.hand_r.add(weapon);
  }

  play(name, { fade = 0.12, speed = 1, loop = false, from = 0 } = {}) {
    const clip = this.clips[name];
    const next = this.mixer.clipAction(clip);
    next.reset();
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    next.clampWhenFinished = true;
    next.timeScale = speed;
    next.time = from;
    next.enabled = true;
    next.setEffectiveWeight(1);
    next.play();
    if (this.now && this.now !== next) next.crossFadeFrom(this.now, fade, false);
    this.now = next;
    return ((clip.duration - from) / speed) * 1000;
  }
  idle(fade = 0.3) { this.play(this.restless, { fade, loop: true, speed: 0.8 }); }

  flash(r, g, b) { for (const m of this.mats) m.userData.flash.value.setRGB(r, g, b); }

  settle() { this.root.updateMatrixWorld(true); for (const c of this.cloths) { this.windward(c); c.settle(); } }

  step(dt) {
    this.mixer.update(dt);
    this.lift += ((this.now === this.mixer.clipAction(this.clips[this.restless]) ? 1 : 0) - this.lift) * Math.min(1, dt * 7);
    this.gaze();
    this.root.updateMatrixWorld(true);
    for (const c of this.cloths) { this.windward(c); c.step(dt); }
  }
  windward(c) { c.blow.set(-Math.sin(this.root.rotation.y), 0, -Math.cos(this.root.rotation.y)).applyAxisAngle(UP, 0.35 * Math.sign(this.root.rotation.y)); }

  /* the stock guard stance looks at the floor. While standing, bring the
     head up to look at whoever is opposite. */
  gaze() {
    if (this.lift < 0.01) return;
    const h = this.bones.Head;
    this.root.updateMatrixWorld(true);
    h.parent.getWorldQuaternion(qp);
    h.getWorldQuaternion(qh);
    face.set(0, 0, 1).applyQuaternion(qh);
    aim.set(Math.sin(this.root.rotation.y), this.chin, Math.cos(this.root.rotation.y) + 0.22).normalize();
    turn.setFromUnitVectors(face, aim).slerp(still, 1 - this.lift * 0.85);
    h.quaternion.copy(qp.invert().multiply(turn.multiply(qh)));
  }

  point(bone, out = new THREE.Vector3()) { return out.setFromMatrixPosition(this.bones[bone].matrixWorld); }
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const limbs = (b, s = 1) => [
  [b.pelvis, b.spine_03, 0.15 * s], [b.spine_03, b.neck_01, 0.13 * s],
  [b.thigh_l, b.calf_l, 0.118 * s], [b.thigh_r, b.calf_r, 0.118 * s],
  [b.calf_l, b.foot_l, 0.078 * s], [b.calf_r, b.foot_r, 0.078 * s],
];

/* a cape's rest shape: a fan from the shoulder line, wider at the hem */
function capeRest({ cols, rows, half, top, len, flare, z = -0.15, curve = 0.06 }) {
  const rest = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1, t = r / (rows - 1);
      row.push(V(-u * half * (1 + flare * t), top - Math.abs(u) * Math.abs(u) * 0.035 - t * len, z + curve * u * u - t * 0.12));
    }
    rest.push(row);
  }
  return rest;
}

/* a skirt's: an open ring round the hips. gap is the opening, in radians
   either side of straight ahead */
function skirtRest({ cols, rows, y, rx, rz, len, flare, gap }) {
  const rest = [];
  for (let r = 0; r < rows; r++) {
    const row = [], t = r / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const th = gap + (c / (cols - 1)) * (Math.PI * 2 - gap * 2);
      row.push(V(Math.sin(th) * rx * (1 + flare * t), y - t * len, Math.cos(th) * rz * (1 + flare * t) - 0.005));
    }
    rest.push(row);
  }
  return rest;
}

const WARDROBE = {
  kaelen: {
    skin: 0xf6e2d2, skinShade: 0x6b3f48, eyes: 0xd8e4f4, hair: 0x5a4238, brow: 0x1d1410,
    hairstyle: "hair_long", hairFit: { x: 0, y: 0.047, z: 0.004, s: [1.1, 1.12, 1.08] },
    dye: { cloth: 0x222a44, leather: 0x231a1c, metal: 0xc09650 },
    build: [0.97, 1.06, 0.97], head: 0.97, idle: "Sword_Idle",
    dress(f, { ink, body, legs, bones }) {
      const chased = chasing({ big: 0.25 });
      const steel = ink({ kind: "metal", color: 0x5a6379, gild: chased, gilt: 0xe0b057 });
      const gold = ink({ kind: "metal", color: 0xd8a650 });
      const bright = ink({ kind: "metal", color: 0xdfe8f5, gloss: 1.4 });
      const wrap = ink({ kind: "cloth", color: 0x3a1218 });
      f.harness(harness(body, legs, { mat: steel, trim: gold }));
      for (const s of [1, -1]) f.bolt(s > 0 ? "upperarm_l" : "upperarm_r", pauldron(s, { mat: steel, trim: gold, lames: 3, size: s > 0 ? 1.0 : 0.88, flare: 0.075 }), s * 0.168, 1.452, -0.018);
      f.bolt("neck_01", collar({ mat: ink({ kind: "cloth", color: 0x151a2c, lining: 0x6a1420 }), trim: gold, h: 0.125 }), 0, 1.488, -0.008);
      const lining = 0x7c1322;
      const cape = brocade({ field: "#10162b", field2: "#070a16", seed: 11 });
      const shoulders = 15;
      const pin = (c) => (c < 4 ? bones.clavicle_l : c > shoulders - 5 ? bones.clavicle_r : bones.spine_03);
      f.cloths.push(new Cloth({
        rest: capeRest({ cols: shoulders, rows: 19, half: 0.19, top: 1.47, len: 1.28, flare: 1.05 }),
        bones: Array.from({ length: shoulders }, (_, c) => pin(c)), capsules: limbs(bones), back: { bone: bones.pelvis, gap: 0.13 }, wind: 1.5, scale: 1.03,
        material: ink({ kind: "cloth", map: cape, lining }),
      }));
      const coat = brocade({ field: "#1a2238", field2: "#0b0f1e", h: 512, sprigs: false, seed: 5 });
      f.cloths.push(new Cloth({
        rest: skirtRest({ cols: 25, rows: 11, y: 1.0, rx: 0.172, rz: 0.142, len: 0.52, flare: 0.75, gap: 0.42 }),
        bones: Array(25).fill(bones.pelvis), capsules: limbs(bones), wind: 0.8, scale: 1.03,
        material: ink({ kind: "cloth", map: coat, lining }),
      }));
      f.arm(shamshir({ steel: bright, trim: gold, grip: wrap }), { pos: [0, 0.085, 0.03], rot: [0, 0, 0] });
      f.reach = { base: 0.2, tip: 0.98 };
    },
  },

  garrick: {
    masked: true, gloves: 0x241a1a,
    dye: { cloth: 0x3c1418, leather: 0x1c1514, metal: 0x8a7a66 },
    build: [1.17, 1.13, 1.17], head: 1.0, idle: "Sword_Idle",
    dress(f, { ink, body, legs, bones }) {
      const chased = chasing({ big: 0.3, rim: 30 });
      const iron = ink({ kind: "metal", color: 0x3b3438, gild: chased, gilt: 0x9c6a34 });
      const dark = ink({ kind: "metal", color: 0x443c40 });
      const brass = ink({ kind: "metal", color: 0xa8763a });
      const edge = ink({ kind: "metal", color: 0xb9b4b4, gloss: 1.2 });
      const bone = ink({ kind: "cloth", color: 0x8d7a62 });
      const haft = ink({ kind: "cloth", color: 0x2a1a14 });
      f.coal = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 1.1, 0.25) });
      const plates = harness(body, legs, { mat: iron, trim: brass, bulk: 1.7 });
      delete plates.back;   // his cape lies flat over it, and its edge would only cut through
      f.harness(plates);
      for (const s of [1, -1]) f.bolt(s > 0 ? "upperarm_l" : "upperarm_r", pauldron(s, { mat: iron, trim: brass, lames: 4, size: 1.28, flare: 0.09, spikes: 3 }), s * 0.165, 1.452, -0.018);
      f.bolt("Head", warHelm({ mat: dark, trim: brass, bone, glow: f.coal }), 0, 1.632, 0.0);
      f.bolt("spine_03", new THREE.Mesh(fur({ y: 1.53, r0: 0.085, r1: 0.2 }), ink({ kind: "hair", color: 0x4a3a34, shade: 0x2a2028 })), 0, 0, 0);
      const shoulders = 13;
      const pin = (c) => (c < 3 ? bones.clavicle_l : c > shoulders - 4 ? bones.clavicle_r : bones.spine_03);
      f.cloths.push(new Cloth({
        rest: capeRest({ cols: shoulders, rows: 17, half: 0.18, top: 1.44, len: 1.22, flare: 1.1, z: -0.17 }),
        bones: Array.from({ length: shoulders }, (_, c) => pin(c)), capsules: limbs(bones, 1.15), back: { bone: bones.pelvis, gap: 0.16 }, wind: 1.3, scale: 1.14,
        material: ink({ kind: "cloth", map: brocade({ field: "#4a0c12", field2: "#1c0508", torn: 13, sides: false, seed: 23 }), alphaTest: 0.5, lining: 0x1d0a0c }),
      }));
      f.cloths.push(new Cloth({
        rest: skirtRest({ cols: 23, rows: 9, y: 1.0, rx: 0.178, rz: 0.15, len: 0.46, flare: 0.6, gap: 0.3 }),
        bones: Array(23).fill(bones.pelvis), capsules: limbs(bones, 1.15), wind: 0.6, scale: 1.14,
        material: ink({ kind: "cloth", map: brocade({ field: "#33090d", field2: "#120406", h: 512, torn: 8, sides: false, sprigs: false, seed: 31 }), alphaTest: 0.5, lining: 0x140708 }),
      }));
      f.arm(greatAxe({ steel: edge, trim: brass, haft, gildMat: ink({ kind: "metal", color: 0x8f8a8c, gild: chasing({ big: 0.2, rim: 4 }), gilt: 0x8a5a2c, gloss: 1.2 }) }), { pos: [0, 0.085, 0.03], rot: [0, 0, 0] });
      f.reach = { base: 0.45, tip: 0.95 };
    },
  },
};
