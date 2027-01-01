/* a figure: a body and a head from the free packs, joined onto one
   skeleton, dressed, armed, and given cloth to wear. The WARDROBE table at
   the bottom is what makes one Kaelen and another Garrick, so another
   unit is another entry there. Those of the units that came after them are
   long enough for files of their own. */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { inkMaterial } from "./ink.js";
import { Cloth } from "./cloth.js";
import { brocade, gilding, crest, scroll } from "./ornament.js";
import { fullPlate, circlet, COLLAR } from "./fullplate.js";
import { Hair, cap } from "./hair.js";
import { Feet } from "./feet.js";
import { Anatomy, CUT, reshape } from "./anatomy.js";
import { BODIES } from "./bodies.js";
import { bearing } from "./bearing.js";
import { WAY } from "./wind.js";
import { carve, neck } from "./face.js";
import { cut, shamshir } from "./armour.js";
import { garrick } from "./garrick.js";
import { bram } from "./bram.js";
import { Heft } from "./heft.js";
import { nessa } from "./nessa.js";
import { ilya } from "./ilya.js";
import { mira } from "./mira.js";
import { sniper } from "./sniper.js";
import { soldier } from "./soldier.js";
import { mercenary } from "./mercenary.js";
import { doran } from "./doran.js";
import { brigand, brigand2 } from "./brigands.js";

/* figures draw on this layer as well as the usual one. paint.js renders
   the layer alone to find their outlines. */
export const INK_LAYER = 2;

const FILES = ["ranger_m", "moves_1", "moves_2"];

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
  kit.clips = Object.fromEntries(FILES.flatMap((f) => kit[f].animations).map((c) => [c.name, c]));
  return kit;
}

const UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(1, 0, 0), face = new THREE.Vector3(), aim = new THREE.Vector3(), still = new THREE.Quaternion();
const qp = new THREE.Quaternion(), qh = new THREE.Quaternion(), turn = new THREE.Quaternion(), tilted = new THREE.Euler();
const ELBOW = new THREE.Vector3(0.6, -0.9, -0.6);   // which way the elbow of a second hand hangs, as his chest has it, see clasp()
const line = new THREE.Vector3(), shape = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), spot = new THREE.Vector3(), size = new THREE.Vector3();

/* the clips that carry an axe at an enemy; see whet() */
const BLOWS = ["Sword_Regular_A", "Sword_Regular_C", "Sword_Attack", "Sword_Block"];

/* how a blow runs on after it has landed; see follow(). Each of BONES takes
   its share of the turn. The turn is a quick part and a slow one: how far, in
   radians, and in how many seconds most of it is spent */
const BONES = [["spine_01", 0.32], ["spine_03", 0.34], ["neck_01", -0.4], ["upperarm_r", 0.36]], WRIST = [["lowerarm_r", 0.5], ["hand_r", 0.45]], TURNS = [[0.6, 0.09], [0.42, 0.45]];
const basis = (x, y) => new THREE.Quaternion().setFromRotationMatrix(shape.makeBasis(x, y, x.clone().cross(y))), squared = (v, from) => v.clone().addScaledVector(from, -v.dot(from)).normalize();   // a turn from two of its axes, and one direction squared up with another
const TRUNK = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head"], LIMBS = ["l", "r"].flatMap((s) => ["clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf"].map((n) => `${n}_${s}`));
const HEEDS = 0.28;  // seconds in which he gets it up to look at somebody
const HANGS = 1.1;   // how far down he looks when his head hangs as low as it goes, for every metre ahead
const FAST = 18;   // how fast the point of a weapon goes, in metres a second, for as long as it is still the clip that swings it

/* the part of him a bone belongs to, whichever side it is on. Fingers go with the hand */
export const part = ({ name }) => (/^(thumb|index|middle|ring|pinky)_/.test(name) ? "hand" : name.replace("_leaf", "").replace(/_[lr]$/, ""));

/* the same angle as a, by whole turns, as close as it comes to b */
const near = (a, b) => a - Math.round((a - b) / (Math.PI * 2)) * Math.PI * 2;

/* how a unit stands when nothing is happening: one of the stock idles,
   turned a little from the enemy if need be so that the chest shows, with
   the sword arm set by hand. The arm is held at one angle to the chest, so
   it still rises and falls with the breath. Any other clip can be had with
   his arms set the same way. bow is for someone who stoops: how far each of
   these bones is bent forward out of the clip, radians. grip is for a clip
   with an open right hand: another one, to take his fingers from. close brings
   his feet nearer together, by so many radians at each hip */
export function posed(clips, { from, turn = 0, arm, bow = {}, grip, close = 0 }, name = "Stance") {
  const c = clips[from].clone(), q = new THREE.Quaternion(), by = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), turn);
  c.name = name;
  for (const t of c.tracks) {
    const bone = t.name.replace(".quaternion", ""), shut = grip && /^(thumb|index|middle|ring|pinky)_.*_r$/.test(bone) && clips[grip].tracks.find((o) => o.name === t.name), set = shut ? shut.values.slice(0, 4) : arm[bone], inward = close && /^(thigh|foot)_[lr]$/.test(bone) ? close * (bone[0] === "t" ? 1 : -1) * (bone.endsWith("l") ? 1 : -1) : 0, bent = t.name !== bone && (bow[bone] || inward) && new THREE.Quaternion().setFromEuler(new THREE.Euler(bow[bone] ?? 0, 0, inward));
    if (bent) { t.values = t.values.slice(); for (let i = 0; i < t.values.length; i += 4) q.fromArray(t.values, i).multiply(bent).toArray(t.values, i); }
    if (set) t.values = t.values.map((_, i) => set[i % 4]);
    else if (t.name === "pelvis.quaternion") for (let i = 0; i < t.values.length; i += 4) q.fromArray(t.values, i).premultiply(by).toArray(t.values, i);
  }
  return c;
}

/* the clips for longer legs than they were made for: his hips go as much
   higher, and as much further, as his legs are longer */
const HIP = 0.971;
const striding = (clips, by) => Object.fromEntries(Object.entries(clips).map(([name, clip]) => {
  const c = clip.clone();
  for (const t of c.tracks) if (t.name === "pelvis.position") t.values = t.values.map((v) => v * by);
  return [name, c];
}));

/* what he does while the picture closes in on him before a critical blow.
   Out of his stance the weapon sweeps up beside his face, shoulder first and
   wrist last, and gets there after RISE seconds, when his head comes up; see
   gather() and glare(). arm is where the sweep ends; lean and twist bend the back, forward
   and round to his left. */
export const RISE = 0.36;
function brace(stance, { arm, lean = 0.1, twist = 0 }) {
  const c = stance.clone(), a = new THREE.Quaternion(), b = new THREE.Quaternion(), fps = 60, n = Math.ceil(c.duration * fps);
  const late = { upperarm_r: 0, lowerarm_r: 0.05, hand_r: 0.1 };
  c.name = "Brace";
  c.tracks = c.tracks.map((t) => {
    const bone = t.name.replace(".quaternion", ""), bends = /^spine_0[123]$/.test(bone);
    if (!arm[bone] && !bends) return t;
    const pose = t.createInterpolant(), times = [], values = [];
    for (let i = 0; i <= n; i++) {
      const s = i / fps, k = THREE.MathUtils.smootherstep(s, late[bone] ?? 0, bends ? RISE + 0.1 : RISE - 0.1 + (late[bone] ?? 0));
      a.fromArray(pose.evaluate(Math.min(s, t.times[t.times.length - 1])));
      if (bends) a.multiply(b.setFromEuler(new THREE.Euler(lean * k, (twist / 3) * k, 0, "YXZ"))); else a.slerp(b.fromArray(arm[bone]), k);
      times.push(s); values.push(...a.toArray());
    }
    return new THREE.QuaternionKeyframeTrack(t.name, times, values);
  });
  return c;
}

export class Fighter {
  constructor(kit, key) {
    const W = WARDROBE[key];
    this.key = key;
    this.kit = kit;
    this.root = new THREE.Group();   // where the figure stands and which way it faces
    this.rig = SkeletonUtils.clone(kit.ranger_m.scene);
    this.root.add(this.rig);
    this.facing = new THREE.Vector3(0, 0, 1);
    this.bones = {};
    this.rig.traverse((o) => { if (o.isBone) this.bones[o.name] = o; });
    // a clone shares these with what it was cloned from, and so with everyone else. Each needs his own, for they are what his build is changed by
    this.rig.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.boneInverses = o.skeleton.boneInverses.map((m) => m.clone()); });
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
        ? W.gloves ? ink({ kind: "cloth", matter: "leather", color: W.gloves }) : ink({ kind: "skin", map: was.map, color: W.skin, shade: W.skinShade, normalMap: was.normalMap, normalScale: 0.8 })
        : ink({ kind: "cloth", map: was.map, normalMap: was.normalMap, normalScale: 1.25, orm: was.metalnessMap, dye: W.dye }));
      m.material = dyed.get(was.name);
      if (/Hood|Pauldron/.test(name)) m.visible = false;
    }
    this.rig.updateMatrixWorld(true);
    const body = Object.entries(parts).find(([n]) => /_Body$/.test(n))[1];
    const legs = Object.entries(parts).find(([n]) => /_Legs$/.test(n))[1];

    this.thick = W.thick ?? {};
    const own = BODIES[key], [wide, tall, deep] = W.build, slim = [wide / tall, deep / tall, tall];
    if (own) this.anatomy = new Anatomy(this.bones, own, slim);      // for plates that are cut to his own body, see on() there
    W.dress(this, { ink, body, legs, parts, bones: this.bones });
    this.weld(); this.sew();
    if (W.thick) this.thicken(W.thick);
    if (own) reshape(this, own, slim);
    this.feet = new Feet(this.rig, this.bones, { weapon: this.weapon, blade: this.blade, shield: this.shield, pole: W.pole });
    this.faces = this.rig.children.filter((o) => o.userData.mood);
    this.mood("calm");

    if (own) this.rig.scale.setScalar(tall); else this.rig.scale.set(wide, tall, deep);      // how slim he is has gone into his body by then
    this.head = W.head ?? 1;
    this.bones.Head.matrixWorldAutoUpdate = false;   // see poise()
    this.poise();
    this.root.updateMatrixWorld(true);

    this.mixer = new THREE.AnimationMixer(this.rig);
    /* the stock dash carries the body off by itself. Here it stays put, and duel.js does the carrying */
    const clips = own ? striding(kit.clips, own.hip[1] / HIP) : kit.clips, dash = clips.Sword_Dash_RM.clone();
    dash.tracks = dash.tracks.filter((t) => t.name !== "root.position");
    this.stock = clips;
    this.clips = { ...clips, Dash_Cut: dash, Stance: posed(clips, { ...W.stance, bow: W.bow, close: own?.close }) };
    for (const [n, arm] of Object.entries(W.carry ?? {})) this.clips[n] = posed(clips, { from: n, arm, bow: W.bow }, n);
    this.clips.Brace = brace(this.clips.Stance, W.brace);
    this.braced = W.brace.haft;      // and where his other hand is on the haft then, see clasp()
    if (this.grip) for (const t of this.clips.Stance.tracks) {      // and the hand with the staff stays closed on it, as it is while they stand, in clips made for empty hands
      const bone = t.name.replace(".quaternion", "");
      if (bone !== t.name && part({ name: bone }) === "hand" && !bone.startsWith("hand")) this.grip[bone] ??= t.values.slice(0, 4);
    }
    if (this.grip) for (const n in this.clips) this.clips[n] = posed(this.clips, { from: n, arm: this.grip }, n);      // fingers that are never a fist, see fingers() in robes.js
    this.now = null;
    this.restless = "Stance";
    this.turned = W.stance.turn ?? 0;      // how far to his left he stands turned in that, radians
    this.twists = this.turns ? Object.fromEntries(BLOWS.map((n) => [n, this.whet(n)])) : {};
    this.twist = this.twistWas = 0;
    this.lift = 1;                   // how far the head is raised out of the clip's pose
    this.chin = W.chin ?? 0;
    this.look = null;                // a way to look other than where he is turned, radians
    this.peers = 0;                  // and how far round to his left he looks from there, after somebody who comes by, radians
    this.bow = this.bowTo = 0;       // and how much lower than usual he then holds it
    this.heeds = this.heed = 0;      // whether he has got it up all the same to look at whoever is coming for him, and how far up that is by now
    this.droop = null;               // how far it hangs once he is worn out, from 0 to 1, by how far he is into standing like that, see view/inked/worn.js
    this.sag = 0;                    // and how far it does now
    this.prop = null;                // what he leans on then, see there as well
    this.breeze = null;              // the wind, see windward()
    this.pitch = 0;                  // how far he bends forward out of the clip, for a blow at someone who stands lower. Back, if it is below 0
    this.heft = W.heft ? new Heft(this, W.heft) : null;      // how what he holds hangs back and runs on, see heft.js
    this.pose = { on: 0 };           // where his arms go instead of where the clip has them; see hold()
    this.second = null;              // where on the haft his other hand is while he stands, for a weapon that takes two; see clasp()
    this.regard = null;              // which way his face is turned for good; see lookTo()
    this.open = null;                // how the fingers of his empty hand lie, if not as the clip has them: { to: { bone: quaternion }, on }. See fingers() in robes.js
    this.posing = null;              // the close-up he is in, which has the last word on all of these; see view/inked/closeups.js
    this.flex = null;                // how far some of his bones are bent out of wherever all of that has them; see sway()
    this.held = []; this.went = new Map(); this.clung = new Map();
    this.run = null;                 // the blow that is running on; see follow()
    this.fast = 0; this.tip = new THREE.Vector3(); this.way = new THREE.Vector3(0, 0, 1); this.round = new THREE.Vector3(1, 0, 0);   // where the point of his weapon is, from his own place, which way it goes, and what it swings about
    this.aside = W.brace.turn ?? 0;  // or, before a critical blow, how far toward us
    this.idle(0);
    this.mixer.update(0.4);
    this.feet.level();
    this.poise();

    this.group = new THREE.Group();   // what goes in the scene: the figure, plus cloth, which lives in world space
    this.group.add(this.root);
    for (const c of this.cloths) this.group.add(c.mesh);
    this.group.traverse((o) => {
      o.frustumCulled = false;
      if (o.isMesh) { o.castShadow = o.receiveShadow = !o.userData.light; o.userData.figure = true; o.layers.enable(INK_LAYER); }
    });
  }

  /* hands a piece modelled in bind space to a bone. Must run before the
     figure is posed or scaled. */
  bolt(bone, obj, x = 0, y = 0, z = 0) {
    obj.position.set(x, y, z);
    if (x || y || z) obj.userData.seat = new THREE.Vector3(x, y, z);      // a thing by itself, a pouch or a buckle, and not cut to his body like what is modelled where it lies
    this.rig.add(obj);
    this.rig.updateMatrixWorld(true);
    this.bones[bone].attach(obj);
    return obj;
  }

  /* a suit of armour is a hundred plates and rims, each riding one bone.
     Joins all that share a metal into one skinned mesh, so the suit costs
     a draw for each metal and not for each plate. What he holds stays loose.
     Runs in the bind pose, like everything that dresses the figure. */
  weld() {
    const bones = Object.values(this.bones), sets = new Map();
    this.rig.updateMatrixWorld(true);
    bones.forEach((bone, b) => {
      const gather = (o) => {
        if (o.isBone || o === this.weapon || o === this.shield || o === this.hat || o.userData.far) return;
        if (o.isMesh && !o.isSkinnedMesh && o.geometry.index && o.geometry.attributes.uv) {
          const key = o.material.uuid + !!o.userData.light;
          if (!sets.has(key)) sets.set(key, []);
          sets.get(key).push([o, b]);
        }
        o.children.forEach(gather);
      };
      bone.children.forEach(gather);
    });
    // a rivet, a buckle or a spike is a thing by itself as well, wherever it was modelled: it goes to its new place as one when his body is drawn over, and is not squeezed. See anatomy.js
    const whole = (o) => { while (!o.parent.isBone) o = o.parent; return o; }, round = new Map(), alone = new Map();
    for (const set of sets.values()) for (const [o] of set) {
      o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere();
      const ball = o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld), top = whole(o);
      alone.set(o, ball); if (round.has(top)) round.get(top).union(ball); else round.set(top, ball.clone());
    }
    const seat = (o) => { const top = whole(o), all = round.get(top), one = alone.get(o); return top.userData.cut ? CUT : top.userData.seat ?? (all.radius < 0.045 ? all.center : one.radius < 0.026 ? one.center : null); };
    const skeleton = new THREE.Skeleton(bones);   // remembers where every bone is now
    for (const set of sets.values()) {
      const one = new THREE.SkinnedMesh(mergeGeometries(set.map(([o, b]) => {
        const g = o.geometry.clone().applyMatrix4(o.matrixWorld), n = g.attributes.position.count;
        // a mirrored plate comes out facing inward unless its corners are read the other way round
        if (o.matrixWorld.determinant() < 0) for (let k = 0, I = g.index; k < I.count; k += 3) { const a = I.getX(k); I.setX(k, I.getX(k + 1)); I.setX(k + 1, a); }
        // a plate and its rim count as one piece, for the ink, but for what is made of several and says so itself
        const at = new Uint16Array(n * 4), w = new Float32Array(n * 4), part = new Float32Array(n).fill((o.parent.isBone ? o : o.parent).id % 1000);
        if (g.attributes.part) for (let k = 0; k < n; k++) part[k] += g.attributes.part.getX(k);
        const { share } = whole(o).userData, P = g.attributes.position;      // or it goes with more than one, each its part of the way: share says of a place on it which, and how much
        for (let k = 0; k < n; k++) { if (share) share(P.getX(k), P.getY(k), P.getZ(k)).forEach(([name, much], j) => { at[k * 4 + j] = bones.indexOf(this.bones[name]); w[k * 4 + j] = much; }); else { at[k * 4] = b; w[k * 4] = 1; } }
        g.setAttribute("skinIndex", new THREE.BufferAttribute(at, 4));
        g.setAttribute("skinWeight", new THREE.BufferAttribute(w, 4));
        g.setAttribute("part", new THREE.BufferAttribute(part, 1));
        return g;
      })), set[0][0].material);
      Object.assign(one.userData, set[0][0].userData, { seat: null });
      let from = 0;
      one.userData.seats = set.map(([o]) => ({ from, to: (from += o.geometry.attributes.position.count), seat: seat(o) })).filter((q) => q.seat);
      for (const [o] of set) { while (o.children.length) o.parent.attach(o.children[0]); o.removeFromParent(); }
      this.rig.add(one);
      one.bind(skeleton, new THREE.Matrix4());
    }
  }

  /* and all else he wears that is of one stuff in one, so that forty laces, straps and buckles cost a draw for each stuff as well. Each
     keeps a number of its own for the ink, or there would be no line between them. What is on his head stays by itself, for on the map
     that is drawn over: see warp() in view/inked/proportions.js. So does what says more of itself than reshape() has to know */
  sew() {
    const { rig, bones: { Head } } = this, sets = new Map(), kinds = [], one = new THREE.Matrix4(), same = (a, b) => a.elements.every((x, i) => Math.abs(x - b.elements[i]) < 1e-6);
    // the same bones, in the same places. Each pair of hands that made something for him has a skeleton of its own
    const kind = ({ bones, boneInverses }) => { const i = kinds.findIndex((k) => k.bones.length === bones.length && k.bones.every((b, j) => b === bones[j] && same(k.boneInverses[j], boneInverses[j]))); return i < 0 ? kinds.push({ bones, boneInverses }) - 1 : i; };
    for (const m of rig.children) {
      if (!m.isSkinnedMesh || !m.visible || !same(m.bindMatrix, one) || !same(m.matrix, one)) continue;
      const { geometry: { index, attributes }, userData, skeleton, material } = m, { skinIndex: I, skinWeight: W } = attributes, up = skeleton.bones.indexOf(Head);
      if (!index || Object.keys(userData).some((k) => !/^(light|tent|seats?|cut|share|few)$/.test(k))) continue;
      let head = false; for (let i = 0; i < I.array.length && !head; i++) head = I.array[i] === up && W.array[i] > 0.01;
      if (head) continue;
      attributes.part ??= new THREE.BufferAttribute(new Float32Array(I.count), 1);
      const key = [material.uuid, kind(skeleton), !!userData.light, Object.entries(attributes).map(([k, a]) => k + a.itemSize + a.array.constructor.name).sort()].join(), { tent } = userData;
      const set = sets.get(key)?.find((q) => q.tent === tent);
      if (set) set.all.push(m); else sets.set(key, [...(sets.get(key) ?? []), { tent, all: [m] }]);
    }
    for (const { tent, all } of [...sets.values()].flat()) if (all.length > 1) {
      let last = 0, from = 0; const seats = [], few = [], thin = all.every((o) => o.userData.few);
      for (const { geometry: { attributes: { part, position } }, userData } of all) {
        const now = new Map(); for (let i = 0; i < part.count; i++) { const was = part.getX(i); if (!now.has(was)) now.set(was, ++last); part.setX(i, now.get(was)); }
        for (const q of userData.seats ?? []) seats.push({ ...q, from: from + q.from, to: from + q.to });      // which of its points are a thing by themselves, or cut to him already
        if (thin) for (const i of userData.few) few.push(from + i);
        from += position.count;
      }
      const m = new THREE.SkinnedMesh(mergeGeometries(all.map((o) => o.geometry)), all[0].material);
      Object.assign(m.userData, { light: all[0].userData.light, ...(seats.length && { seats }), ...(tent && { tent }), ...(thin && { few }) });
      for (const o of all) o.removeFromParent();
      rig.add(m); m.bind(all[0].skeleton, one.identity());
    }
  }

  /* makes him thicker without making him any taller: the flesh of each bone,
     and the plates on it, scaled about its joint. by is how much, for each */
  thicken(by) {
    const wide = new THREE.Matrix4(), seen = new Set();
    this.rig.traverse((o) => { if (o.isSkinnedMesh) seen.add(o.skeleton); });
    for (const { bones, boneInverses } of seen) bones.forEach((b, i) => {
      const w = bones.length === 2 ? by.neck : by[part(b)];      // the neck is made with a skeleton of its own, of two bones
      if (w) boneInverses[i].premultiply(wide.makeScale(w, 1, w));
    });
  }

  /* puts a weapon in his fist. The fingers close round a line that comes out
     past the thumb, along the hand bone's z, so the weapon runs that way and
     not on from the forearm. The knuckles are toward y, and the edge goes with
     them: the clips were made to lead with the knuckles. lean tips the head of
     it forward, the way a hilt lies across the palm; edge is which side of the
     model is the sharp one; at is where on the grip he holds it.

     A sword stays like that whatever he does: edge on the side of his
     knuckles, away from him, and the curve sweeping back over his hand. It
     never rolls in his grip, so where the edge should look elsewhere it is
     the arm that has to move. turns is for a round haft, which may; see
     whet(). A bow goes in the other fist: hand is "l". */
  arm(weapon, { lean = 0.4, edge = 1, at = 0, turns = false, hand = "r" }) {
    this.weapon = weapon;
    this.edge = edge;
    this.turns = turns;
    this.blade = weapon.getObjectByName("blade");
    const along = new THREE.Vector3(0, Math.sin(lean), Math.cos(lean)), sharp = new THREE.Vector3(0, Math.cos(lean), -Math.sin(lean)).multiplyScalar(edge);
    weapon.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(along, sharp), along, sharp));
    weapon.position.set(hand === "r" ? -0.031 : 0.031, 0.088, -0.004).addScaledVector(along, -at);
    this.along = along;
    this.bones[`hand_${hand}`].add(weapon);
  }

  /* a shield, held by a grip behind it, so that it goes wherever his left
     fist goes: its face the way the back of his hand looks, its top the way
     his thumb does. It is made facing +z with its top at +y */
  strap(shield, { off = 0.05, along = 0.02 } = {}) {
    this.shield = shield;
    shield.quaternion.setFromRotationMatrix(shape.makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
    shield.position.set(-off, along, 0);
    this.bones.hand_l.add(shield);
  }

  /* The stock swings lead with the knuckles at the moment they land, but wind
     up and follow through with them turned back on the swordsman. An axe has
     a round haft, so it can turn in the hand. This works out, for each
     sixtieth of a second of a clip, how far, so that the edge faces the
     enemy, or during the cut itself, faces where it is going. Runs once,
     before the figure is placed, when the enemy is at +z. */
  whet(name) {
    const clip = this.clips[name], act = this.mixer.clipAction(clip), n = Math.ceil(clip.duration * 60) + 1, frames = [];
    act.play();
    for (let i = 0; i < n; i++) {
      act.time = Math.min(i / 60, clip.duration - 1e-4);
      this.mixer.update(0);
      this.root.updateMatrixWorld(true);
      const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
      this.weapon.matrixWorld.extractBasis(x, y, z);
      frames.push({ x: x.normalize(), y: y.normalize(), z: z.normalize(), at: new THREE.Vector3(0, 0.7, 0).applyMatrix4(this.weapon.matrixWorld) });
    }
    act.stop();
    const want = frames.map(({ x, y, z }, i) => {
      const a = frames[Math.max(0, i - 1)], b = frames[Math.min(n - 1, i + 1)], go = b.at.clone().sub(a.at).multiplyScalar(30);
      const fast = THREE.MathUtils.smoothstep(go.length(), 18, 32);
      const to = new THREE.Vector3(0, 0, 1 - fast).addScaledVector(go.normalize(), fast);
      to.addScaledVector(y, -to.dot(y));   // what is left is short when the blade points straight at the mark, and counts for less
      const l = to.length();
      return [to.dot(x) * l * this.edge, to.dot(z) * l * this.edge + 0.12];   // and then the edge stays under the knuckles
    });
    let last = 0;
    return want.map((_, i) => {
      let s = 0, c = 0;
      for (let k = -6; k <= 6; k++) { const q = want[Math.min(n - 1, Math.max(0, i + k))], w = Math.exp(-k * k / 6); s += q[0] * w; c += q[1] * w; }
      return (last = near(Math.atan2(s, c), last));
    });
  }

  /* The stock swings stop dead within a frame or two of landing, and one of
     them ends there. So once a blow has landed the rest of its clip is drawn
     out, slower and slower, and as that runs out his back and his sword arm go
     on round the way the weapon was going, until the next move has taken him
     over. He is never quite still, however long he holds it.
     loose: how far his elbow and wrist go with it, for a swing that ends with them bent. */
  follow({ loose = 0, jars = 0 } = {}) { if (jars) this.now.time = jars; this.run = { act: this.now, loose, jars, time: 0, on: 0, round: jars ? this.round.clone() : null }; }
  carry(dt) {
    const { run } = this, w = run?.act.getEffectiveWeight();
    if (!run) return;
    if (w < 0.001) { this.run = null; return; }
    run.time += dt;
    run.act.timeScale = run.jars ? -0.34 * Math.exp(-run.time / 0.07) : 0.3 + 0.7 * Math.exp(-run.time / 0.035);
    if (!run.round) { if (this.fast > FAST) return; run.round = this.round.clone(); }
    run.on += dt;
    const by = (run.jars ? -0.5 : 1) * w * TURNS.reduce((a, [far, soon]) => a + far * (1 - Math.exp(-run.on / soon)), 0);
    for (const [n, share] of BONES) this.bend(this.bones[n], run.round, by * share);
    if (run.loose) for (const [n, share] of WRIST) this.bend(this.bones[n], run.round, by * share * run.loose);
  }
  /* turns a bone, and all that hangs from it, about a line in the figure's own space */
  bend(b, axis, by) {
    this.held.push([b, b.quaternion.clone()]);
    b.parent.updateWorldMatrix(true, false);
    qp.setFromRotationMatrix(shape.copy(this.rig.matrixWorld).invert().multiply(b.parent.matrixWorld));
    b.quaternion.premultiply(qp).premultiply(turn.setFromAxisAngle(axis, by)).premultiply(qp.invert());
  }
  /* bends each of these bones, from the hips outward, as far as flex says: how far forward, how far round to his left and how
     far over onto his right side, in radians. For what a blow does to him, see struck.js */
  sway(bones) {
    if (this.flex) for (const n of bones) {
      const by = this.flex[n], l = by ? Math.hypot(...by) : 0;
      if (l > 1e-4) this.bend(this.bones[n], line.set(...by).divideScalar(l), l);
    }
  }
  /* how fast the point of the weapon goes, and what it swings about, for as long as it is fast enough to say */
  swing(dt) {
    this.blade.updateWorldMatrix(true, false);
    const at = this.root.worldToLocal(this.blade.localToWorld(aim.set(...this.reach[1]))), go = face.subVectors(at, this.tip);
    this.fast = go.length() / Math.max(dt, 1e-3);
    if (go.lengthSq() > 1e-8) this.way.copy(go).normalize();
    if (this.fast > FAST) this.round.crossVectors(spot.copy(at).sub(this.root.worldToLocal(this.point("spine_03", size))), go).normalize();
    this.tip.copy(at);
  }

  play(name, { fade = 0.12, speed = 1, loop = false, from = 0 } = {}) {
    const clip = this.clips[name];
    const next = this.mixer.clipAction(clip);
    if (this.run?.act === next) this.run = null;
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
    if (this.hair) this.hair.gustTo = 0;
    this.twistWas = this.twist;
    this.twistTo = this.twists[name];
    return ((clip.duration - from) / speed) * 1000;
  }
  /* puts on one of the faces in face.js. A unit in a helmet has none, only a light behind the eye slits */
  mood(name) {
    this.wears = name;
    for (const o of this.faces) o.visible = o.userData.mood === name;
    this.coal?.color.setRGB(...(name === "fierce" ? [7, 1.2, 0.28] : [0.01, 0.005, 0.005]));
  }
  /* the moment before a critical blow: eyes down, the weapon coming up, and
     then, RISE seconds on, the look he gives the enemy over it. All that went before is stopped here: a fade of no length leaves it to rounding
     which of the two he is in until the next step, and closeUp() in moves.js measures where his head is before that */
  gather() { this.mixer.stopAllAction(); this.now = this.run = null; this.play("Brace", { fade: 0 }); this.mood("lowered"); if (this.hair) this.hair.gustTo = 0.25; this.lift = 1; this.bow = this.bowTo = 0.3; }
  glare() { this.mood("fierce"); if (this.hair) this.hair.gustTo = 1; this.bowTo = 0.06; }
  idle(fade = 0.3) { this.mood("calm"); this.bowTo = 0; this.play(this.restless, { fade, loop: true, speed: 0.8 }); }

  /* what look() finds when he is in one moment of a clip. He himself stays as he is */
  during(name, at, look) {
    this.feet.undo();
    const { root } = this, bones = Object.values(this.bones), was = bones.map((b) => [b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
    const mixer = new THREE.AnimationMixer(this.mixer.getRoot()), act = mixer.clipAction(this.clips[name]);
    act.play(); act.time = at; mixer.update(0);
    root.updateMatrixWorld(true);
    const found = look();
    mixer.stopAllAction(); mixer.uncacheRoot(mixer.getRoot());
    bones.forEach((b, i) => { b.position.copy(was[i][0]); b.quaternion.copy(was[i][1]); b.scale.copy(was[i][2]); });
    root.updateMatrixWorld(true);
    return found;
  }
  /* where the balls of his feet are at that moment, left then right, and his hips, from his root */
  footing(name, at) { return this.during(name, at, () => ["ball_l", "ball_r", "pelvis"].map((b) => this.root.worldToLocal(this.point(b)))); }
  /* and where his feet and his hips are in the world when he has taken his stance here, turned that way. See stands() in feet.js */
  stance(yaw) {
    const { rotation } = this.root, was = rotation.y;
    rotation.y = yaw;
    const found = this.during("Stance", 0, () => this.feet.stands());
    rotation.y = was; this.root.updateMatrixWorld(true);
    return found;
  }

  flash(r, g, b) { for (const m of this.mats) m.userData.flash.value.setRGB(r, g, b); }

  /* all that hangs on him at rest at once. soon: in the middle of a fight, in a fraction of the time */
  settle(soon = false) { this.poise(); for (const c of this.cloths) { this.windward(c); c.floor = this.root.position.y; if (soon && c.drop) c.drop(); else c.settle(); } }

  step(dt) {
    this.heft?.feel(dt);
    this.feet.undo(); const { Walk, Limp, Stance, Ready, Worn, Death01 } = this.clips, plays = this.now.getClip(); this.feet.walks = plays === Walk || plays === Limp; this.feet.calm = this.feet.walks || [Stance, Ready, Worn].includes(plays); this.feet.fallen = plays === Death01 && this.now.time > Death01.duration - 0.05;
    for (const [b, was] of this.held.splice(0).reverse()) b.quaternion.copy(was);      // a bone may have been turned twice
    this.mixer.update(dt);
    const to = this.twistTo?.[Math.min(this.twistTo.length - 1, Math.round(this.now.time * 60))] ?? 0;
    this.twist = THREE.MathUtils.lerp(near(this.twistWas, to), to, this.now.getEffectiveWeight());
    this.blade.rotation.y = this.twist;
    const facing = this.now.getClip() === this.clips[this.restless] || this.now.getClip() === this.clips.Brace;
    this.lift += ((facing ? 1 : 0) - this.lift) * Math.min(1, dt * 7);
    this.bow += (this.bowTo - this.bow) * Math.min(1, dt * 26);
    const worn = this.droop ? this.wilts(dt) : 0;
    this.gaze();
    this.carry(dt);
    if (this.pitch) for (const n of ["spine_01", "spine_03"]) this.bend(this.bones[n], AHEAD, this.pitch / 2);
    this.sway(TRUNK);
    if (this.regard) this.lookTo();
    this.hold(dt);
    this.prop?.step(dt, worn);
    this.sway(LIMBS);
    if (this.heft?.swings) this.heft.lay({ r: 1 - (this.pose.r?.grip ?? 0) * this.pose.on });
    if (this.open) for (const [n, to] of Object.entries(this.open.to)) { const b = this.bones[n]; this.held.push([b, b.quaternion.clone()]); b.quaternion.slerp(qh.fromArray(to), this.open.on); }
    if (this.second || this.braced || this.pose.l?.haft) this.clasp();
    this.poise(dt);
    if (this.now.getClip() !== this.clips[this.restless]) this.swing(dt);
    for (const c of this.cloths) { this.windward(c); c.floor = this.root.position.y; c.step(dt); }
  }
  /* breeze: how hard the wind blows where he stands, 0 to 1, or null for the still air of the hall and of a portrait */
  windward(c) {
    c.calmer = this.breeze === null ? 1 : 0.45; c.air.copy(WAY).multiplyScalar(this.breeze ?? 0);
    c.blow.set(-Math.sin(this.root.rotation.y), 0, -Math.cos(this.root.rotation.y)).applyAxisAngle(UP, 0.35 * Math.sign(this.root.rotation.y));
  }

  /* the rig is stretched taller and thinner than it was made. A head must
     not be: it would shear whenever it nods. So its place in the world is
     worked out here, at one size all round. */
  poise(dt) {
    const h = this.bones.Head;
    this.feet.plant(dt);
    const [{ turned, slid }] = this.feet.holds;
    if ((turned || slid) && (this.second || this.braced || this.pose.l?.haft)) { this.clasp(); this.bones.upperarm_l.updateMatrixWorld(true); }      // his other hand goes with it
    h.matrixWorld.multiplyMatrices(h.parent.matrixWorld, h.matrix.compose(h.position, h.quaternion, ONE));
    h.matrixWorld.compose(spot.setFromMatrixPosition(h.matrixWorld), bearing(h, qh), size.setScalar(this.head));
    this.facing.set(0, 0, 1).applyQuaternion(qh);
    for (const c of h.children) c.updateMatrixWorld(true);
  }

  /* worn out, his head hangs, with his eyes shut, and comes up now and then, with his teeth clenched. Gives back how much of him that is by now */
  wilts(dt) {
    this.heed += THREE.MathUtils.clamp(this.heeds - this.heed, -dt / HEEDS, dt / HEEDS);
    const act = this.mixer.existingAction(this.clips.Worn), much = act?.isRunning() ? act.getEffectiveWeight() : 0, far = much ? this.droop(act.time) * (1 - this.heed) : 0, face = far > 0.5 ? "lowered" : "fierce";
    this.sag = far * much; this.feet.leans = much > 0 && this.now === act && !!this.prop;
    if (much > 0.5 && this.now === act && this.wears !== face) this.mood(face);
    return much;
  }

  /* the stock guard stance looks at the floor. While standing, bring the
     head up to look at whoever is opposite. */
  gaze() {
    if (this.lift < 0.01) return;
    const h = this.bones.Head;
    h.parent.updateWorldMatrix(true, false);
    bearing(h.parent, qp);
    qh.copy(qp).multiply(h.quaternion);
    face.set(0, 0, 1).applyQuaternion(qh);
    if (this.look !== null) aim.set(Math.sin(this.look), this.chin, Math.cos(this.look)).normalize();
    else aim.set(Math.sin(this.root.rotation.y), this.chin * (1 - this.sag) - this.bow - HANGS * this.sag, Math.cos(this.root.rotation.y) + 0.22 + (this.now.getClip() === this.clips.Brace ? this.aside : 0)).normalize();
    if (this.peers) aim.applyAxisAngle(UP, this.peers);
    turn.setFromUnitVectors(face, aim).slerp(still, 1 - this.lift * 0.85);
    h.quaternion.copy(qp.invert().multiply(turn.multiply(qh)));
  }

  /* turns his head to one way for good, whatever his back does: how far down he looks, which way round in the world, and how far
     his head leans over to his right, radians. See closeups.js */
  lookTo() {
    const h = this.bones.Head, [down, round, over] = this.regard;
    this.held.push([h, h.quaternion.clone()]);
    h.parent.updateWorldMatrix(true, false);
    h.quaternion.copy(bearing(h.parent, qp).invert().multiply(qh.setFromEuler(tilted.set(down + this.bow, round, over, "YXZ"))));
  }

  /* puts his arms into a pose of their own, as far as pose.on says, from 0 to
     1. For each arm the pose has the ways its upper arm and its forearm point,
     and for the empty hand the way its thumb does, for the other the way the
     blade does and its edge. All of them are [out to that side, up, ahead].
     twist is how far his shoulders turn to his left, radians. An archer's
     right hand may have a hook, how far it has gone to the string of the bow
     instead, from 0 to 1, and draw, how far back it has that, in metres; and
     the pose an arrow, from 0 in the quiver to 1 on the bow. See archery.js.
     The right hand may also have a fist, the place in the world where it is
     to hold what it holds, elbow, which way that points then, and grip, from
     0 to 1, how much of the arm is worked out from there. swift is how fast
     that elbow may go round, radians a second. round is about how far round the
     hand is from the elbow when a steady one begins, for someone whose arm is
     so far from there that it could be taken for the other way. See lunge.js */
  hold(dt = 0) {
    const { on } = this.pose;
    if (!on || on > 0.999) this.went.clear();
    if (!on || !this.pose.steady) this.rolled = {};
    if (!on || !this.pose.r?.swift) this.led = null;
    if (!on) return;
    const { rig } = this, off = squared;
    for (const [n, by] of [["spine_02", this.pose.twist], ["neck_01", -this.pose.twist]]) this.bend(this.bones[n], UP, by * on);   // his face stays on the enemy
    for (const s of ["l", "r"]) {
      const p = this.pose[s];
      const way = ([out, up, ahead]) => new THREE.Vector3(s === "l" ? out : -out, up, ahead).divide(rig.scale).normalize();   // as the rig has it before it is stretched
      const upper = way(p.upper), fore = way(p.fore);
      if (p.hook) { const to = this.archery.reach({ upper, thumb: way(p.thumb), draw: p.draw }); upper.lerp(to[0], p.hook).normalize(); fore.lerp(to[1], p.hook).normalize(); }
      if (this.archery && s === "r") this.archery.clear(upper, fore);
      let hinge = upper.clone().cross(fore).normalize();   // an elbow only bends the one way
      let hand;
      if (p.blade) {   // arm() has how it lies in the fist
        const along = way(p.blade), sharp = off(way(p.edge), along), lean = Math.atan2(this.along.y, this.along.z);
        const y = along.clone().multiplyScalar(Math.sin(lean)).addScaledVector(sharp, Math.cos(lean)), z = along.multiplyScalar(Math.cos(lean)).addScaledVector(sharp, -Math.sin(lean));
        hand = basis(y.clone().cross(z), y);
      } else hand = basis(fore.clone().cross(off(way(p.thumb), fore)), fore);
      if (p.fist && p.grip) { this.grasp(p, hand, way(p.elbow), upper, fore, dt); hinge = upper.clone().cross(fore).normalize(); }
      if (this.pose.steady) this.rolled[s] ??= p.round;
      this.lay(s, hinge, upper, fore, hand, on, this.went, this.pose.steady && this.rolled);
    }
  }

  /* turns one arm the way hold() or clasp() has worked it out, in the rig's own space, as far as on says. went: which way round each of its bones has set out.
     rolled: how far round the hand was from the elbow the last time, for a pose that is steady. Past half a turn the shorter way is the other way about, and the forearm would flip over in one frame */
  lay(s, hinge, upper, fore, hand, on, went, rolled) {
    // the forearm goes half the way round with the hand
    const round = squared(new THREE.Vector3(1, 0, 0).applyQuaternion(hand), fore); let far = Math.atan2(hinge.clone().cross(round).dot(fore), hinge.dot(round));
    if (rolled) rolled[s] = far = near(far, rolled[s] ?? far);
    const to = [basis(hinge, upper), basis(hinge.clone().applyAxisAngle(fore, far / 2), fore), hand];
    ["upperarm", "lowerarm", "hand"].forEach((n, i) => {
      const b = this.bones[`${n}_${s}`];
      this.held.push([b, b.quaternion.clone()]);
      b.parent.updateWorldMatrix(true, false);
      qp.setFromRotationMatrix(shape.copy(this.rig.matrixWorld).invert().multiply(b.parent.matrixWorld));
      // the turn from where the clip has it. Which way round is shorter can change on the way there, and then the arm would jump, so it goes on the way it set out
      const go = b.quaternion.clone().invert().multiply(qp.invert()).multiply(to[i]), was = went.get(b);
      if (was ? was.dot(go) < 0 : go.w < 0) go.set(-go.x, -go.y, -go.z, -go.w);
      went.set(b, go);
      const l = Math.hypot(go.x, go.y, go.z);
      if (l > 1e-6) b.quaternion.multiply(turn.setFromAxisAngle(face.set(go.x, go.y, go.z).divideScalar(l), 2 * Math.atan2(l, go.w) * on));
    });
  }

  /* his left hand on the haft as well, for a weapon that takes two. It is
     fitted to it as it is drawn, so it stays on it in any build. Where on
     the haft, in metres from his other hand, is what second(time) says while
     he stands, time being how far he is into his stance, and pose.l.haft while
     he is in a pose, with pose.l.clasp for how much he has hold of it there. Its thumb points to the head, as his other one does, and
     the forearm comes in the way it can */
  clasp() {
    const { pose, second, rig, clung, bones: { upperarm_l, upperarm_r, lowerarm_l, hand_l, spine_01, neck_01 }, weapon: { position: { x, y, z } } } = this;
    // what he is in, how much of it, and where that has his hand
    const much = (clip) => { const a = clip && this.mixer.existingAction(clip); return a?.isRunning() ? a.getEffectiveWeight() * (1 - pose.on) : 0; };
    const holds = [[pose.l?.haft ? pose.on * (pose.l.clasp ?? 1) : 0, () => pose.l.haft], [second ? much(this.clips.Stance) : 0, () => second(this.mixer.existingAction(this.clips.Stance).time)], [this.braced ? much(this.clips.Brace) : 0, () => this.braced]];
    const on = Math.min(1, holds.reduce((sum, [w]) => sum + w, 0));
    if (on > 0.999 || on < 0.001) clung.clear();
    if (on < 0.001) return;
    let far = 0, all = 0;
    for (const [w, at] of holds) if (w) { far = (far * all + at() * w) / (all + w); all += w; }
    this.blade.updateWorldMatrix(true, false); hand_l.updateWorldMatrix(true, false);
    const into = new THREE.Matrix4().copy(rig.matrixWorld).invert(), at = (bone) => new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld).applyMatrix4(into);
    const mark = this.blade.localToWorld(new THREE.Vector3(0, far, 0)).applyMatrix4(into), along = this.blade.localToWorld(new THREE.Vector3(0, far + 0.1, 0)).applyMatrix4(into).sub(mark).normalize();
    const s = at(upperarm_l), e = at(lowerarm_l), up = s.distanceTo(e), low = e.distanceTo(at(hand_l)), lean = Math.atan2(this.along.y, this.along.z), fist = new THREE.Vector3(-x, y, z);
    const fore = mark.clone().sub(s).normalize(), upper = new THREE.Vector3(), hinge = new THREE.Vector3(), to = new THREE.Vector3();
    const left = s.clone().sub(at(upperarm_r)).normalize(), ahead = left.clone().cross(at(neck_01).sub(at(spine_01))).normalize(), pole = left.clone().multiplyScalar(ELBOW.x).addScaledVector(ahead.clone().cross(left), ELBOW.y).addScaledVector(ahead, ELBOW.z);
    let hand;
    for (let i = 0; i < 4; i++) {      // which way his hand is turned goes by his forearm, and that by where the wrist has to be
      const over = squared(fore, along), knuckles = along.clone().multiplyScalar(Math.sin(lean)).addScaledVector(over, Math.cos(lean));
      hand = basis(over.clone().cross(along), knuckles);
      to.copy(mark).sub(fist.clone().applyQuaternion(hand)).sub(s);
      const l = to.length(), d = Math.min(l, (up + low) * 0.995), elbow = (up * up + d * d - low * low) / (2 * d);
      this.apart = l - d;                // how much too far off the haft is for his arm, for the checks
      to.divideScalar(l);
      upper.copy(to).multiplyScalar(elbow).addScaledVector(squared(pole, to), Math.sqrt(Math.max(0, up * up - elbow * elbow)));
      fore.copy(to).multiplyScalar(d).sub(upper).normalize(); upper.normalize();
    }
    this.lay("l", hinge.crossVectors(upper, fore).normalize(), upper, fore, hand, on, clung);
  }

  /* how his right arm has to lie for his fist to be at p.fist, once his feet have put his hips where push has them. hand: how that is
     turned, pole: which way his elbow points. All in the rig's own space, before anything is stretched, and counted from his hips */
  grasp({ fist, grip, swift }, hand, pole, upper, fore, dt) {
    const { rig, bones: { pelvis, upperarm_r, lowerarm_r, hand_r } } = this, { push } = this.feet;
    hand_r.updateWorldMatrix(true, false);
    const into = shape.copy(rig.matrixWorld).invert(), at = (b) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(into), hip = at(pelvis), s = at(upperarm_r), e = at(lowerarm_r), h = at(hand_r);
    const a = s.distanceTo(e), b = e.distanceTo(h), to = push ? fist.clone().sub(push.hip).applyQuaternion(this.root.quaternion.clone().invert()).divide(rig.scale).applyAxisAngle(AHEAD, -push.lean).add(hip) : fist.clone().applyMatrix4(into);
    to.sub(this.weapon.position.clone().applyQuaternion(hand)).sub(s);
    const l = to.length(), far = Math.min(l, (a + b) * 0.995); to.divideScalar(l);
    this.short = l - far;                // how much too far off it is for his arm, for the checks
    const on = (a * a + far * far - b * b) / (2 * far), out = Math.sqrt(Math.max(0, a * a - on * on));
    pole.addScaledVector(to, -pole.dot(to)).normalize();
    if (swift) this.follows(pole, to, swift, dt);
    const elbow = to.clone().multiplyScalar(on).addScaledVector(pole, out);
    upper.lerp(elbow.clone().normalize(), grip).normalize();
    fore.lerp(to.multiplyScalar(far).sub(elbow).normalize(), grip).normalize();
  }

  /* where his elbow points when it has to get there from where it was: along with the arm as that turns, and round it no faster than an arm goes.
     Whichever way it should point, that can come close to the way of the arm itself, and then it is on the other side from one frame to the next */
  follows(pole, to, swift, dt) {
    const was = this.led;
    if (was) {
      const at = was.pole.applyQuaternion(turn.setFromUnitVectors(was.to, to)), far = Math.atan2(face.crossVectors(at, pole).dot(to), at.dot(pole));
      pole.copy(at).applyAxisAngle(to, THREE.MathUtils.clamp(far * (1 - Math.exp(-dt * 24)), -swift * dt, swift * dt)).addScaledVector(to, -pole.dot(to)).normalize();
    }
    this.led = { pole: pole.clone(), to: to.clone() };
  }

  point(bone, out = new THREE.Vector3()) { return out.setFromMatrixPosition(this.bones[bone].matrixWorld); }
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const limbs = (b, s = 1) => [
  [b.pelvis, b.spine_03, 0.15 * s], [b.spine_03, b.neck_01, 0.13 * s],
  [b.thigh_l, b.calf_l, 0.118 * s], [b.thigh_r, b.calf_r, 0.118 * s],
  [b.calf_l, b.foot_l, 0.078 * s], [b.calf_r, b.foot_r, 0.078 * s],
];

/* what holds the top edge of a cape: his collarbones at the ends, his spine in
   the middle, and between those both, so that it is not torn apart when he
   lifts an arm */
export const shoulderLine = (b, cols) => Array.from({ length: cols }, (_, c) => {
  const u = 1 - (c / (cols - 1)) * 2, k = THREE.MathUtils.smoothstep(Math.abs(u), 0.1, 1);
  return [[u > 0 ? b.clavicle_l : b.clavicle_r, k], [b.spine_03, 1 - k]];
});
/* his back, for a cape to lie on: how far off his hips, his waist and so on up to his neck */
export const spine = (b, gaps) => ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01"].map((k, i) => [b[k], gaps[i]]);

/* a cape's rest shape: a fan from the shoulder line, wider at the hem */
export function capeRest({ cols, rows, half, top, len, flare, z = -0.15, curve = 0.06 }) {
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
export function skirtRest({ cols, rows, y, rx, rz, len, flare, gap }) {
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

export const WARDROBE = {
  kaelen: {
    skin: 0xcb9f79, skinShade: 0x6b3f48, gloves: 0x2c2a3c,
    dye: { cloth: 0x1a2a5c, leather: 0x2a3050, metal: 0x7d9cd0 },
    build: [0.93, 1.1, 0.94], head: 1,
    // at his ease: upright, the point lowered, his fist a hand's breadth out from the hip plate, which sways toward it
    stance: { from: "Idle_Loop", turn: -0.5, arm: { upperarm_r: [0.3192, -0.6689, 0.6413, 0.2374], lowerarm_r: [0.2151, 0.1896, 0.1212, 0.9464], hand_r: [-0.2744, 0.0393, 0.122, 0.9473] } },
    // the blade upright past his cheek, edge to the enemy
    brace: { arm: { upperarm_r: [0.0621, -0.0689, 0.8651, 0.5377], lowerarm_r: [-0.5994, 0.1607, -0.2237, -0.7358], hand_r: [0.2239, 0.029, 0.1184, -0.956] }, twist: 0.55 },
    chin: -0.33,   // he looks out from under his brows
    dress(f, { ink, body, legs, parts, bones }) {
      const part = (end) => Object.entries(parts).find(([n]) => n.endsWith(end))[1];
      for (const n of ["_Belt_1", "_Belt_2", "_Bracer", "_Boots"]) part(n).visible = false;
      cut(body, (v) => v.y < 1.535);   // the shirt's own collar stood up inside the armour's
      const steel = (o = {}) => ink({ kind: "metal", lit: true, color: 0x6c819f, gilt: 0xe0b04a, gloss: 1.1, ...o });
      const gold = ink({ kind: "metal", matter: "brass", lit: true, color: 0xc4933c });
      const plain = steel();

      /* where the gold is laid into the steel: a tulip among scrolls. A
         plate's drawing is stretched over it, so each is squeezed to suit,
         and turned to stand upright once it is on. */
      const spray = (x, cx, cy, s, tall, turn = 0) => {
        x.save(); x.translate(cx, cy); x.scale(1, tall); x.rotate(turn);
        crest(x, 0, 0, s);
        for (const d of [1, -1]) {
          const a = (t) => (d > 0 ? t : Math.PI - t);
          scroll(x, d * s * 0.25, s * 0.5, a(-0.5), s * 0.8, -d, 1);
          scroll(x, d * s * 0.2, -s * 0.5, a(-0.9), s * 0.55, d, 1);
        }
        x.restore();
      };
      const m = {
        steel: plain, gold, edge: steel({ color: 0xa3b4cc }), dark: steel({ color: 0x3f4f70 }),
        belt: ink({ kind: "metal", matter: "brass", lit: true, color: 0xb98a35, gild: gilding((x, w, h) => { x.lineWidth = 6; for (let i = 0; i < 24; i++) x.strokeRect(i * w / 24, 60, w / 24 - 8, h - 120); }), gilt: 0x5a3d14 }),
        breast: steel({ gild: gilding((x, w, h) => spray(x, w / 2, h * 0.44, w * 0.11, 1.7), 1024) }),
        wing: steel({ color: 0x4c689a, gild: gilding((x, w, h) => { for (const u of [0.17, 0.83]) spray(x, w * u, h * 0.46, w * 0.07, 2.5, u < 0.5 ? Math.PI / 2 : -Math.PI / 2);
          // and large scrolls over the top of the shoulder
          x.save(); x.scale(1, 2.4); for (let i = 0; i < 6; i++) scroll(x, w * (0.27 + i * 0.085), h * (i % 2 ? 0.3 : 0.14), i % 2 ? -0.7 : 0.7, w * 0.05, i % 2 ? 1 : -1, 1); x.restore();
        }, 1024) }),
        elbow: steel({ gild: gilding((x, w, h) => spray(x, w * 0.5, h * 0.5, w * 0.06, 2.4)) }),
        leather: ink({ kind: "cloth", matter: "leather", color: 0x4a2c1c }),
        collar: steel({ color: 0x4c689a, gild: gilding((x, w, h) => { for (let i = 0; i < 9; i++) scroll(x, (i + 0.2) * w / 9, h * (i % 2 ? 0.35 : 0.65), i % 2 ? 0.6 : -0.6, 34, i % 2 ? 1 : -1, 1); }) }),
        knee: steel({ gild: gilding((x, w, h) => { x.fillRect(0, 0, w, h * 0.3); x.globalCompositeOperation = "destination-out"; x.lineWidth = 7; for (let i = 0; i < 7; i++) scroll(x, (i + 0.3) * w / 7, h * 0.15, 0, 26, i % 2 ? 1 : -1, 0); x.globalCompositeOperation = "destination-over"; x.fillStyle = "#000"; x.fillRect(0, 0, w, h); }) }),
        greave: steel({ gild: gilding((x, w, h) => {
          x.save(); x.beginPath(); x.moveTo(w * 0.24, 0); x.lineTo(w * 0.5, h * 0.52); x.lineTo(w * 0.76, 0); x.closePath(); x.clip();
          for (let i = 0; i < 9; i++) for (const d of [1, -1]) scroll(x, w / 2 + d * 5, h * (0.02 + i * 0.055), d > 0 ? -0.5 : Math.PI + 0.5, 46 - i * 3.4, d, 1);
          x.restore(); x.lineWidth = 7; x.beginPath(); x.moveTo(w * 0.24, 0); x.quadraticCurveTo(w * 0.42, h * 0.16, w * 0.5, h * 0.52); x.quadraticCurveTo(w * 0.58, h * 0.16, w * 0.76, 0); x.stroke();
        }) }),
      };
      for (const [bone, piece] of fullPlate(m, { body, legs }, bones)) f.bolt(bone, piece, ...piece.position.toArray());
      cut(body, (v) => v.z > -0.05 || v.y < 1.42);   // and his shoulder blades came up through the shoulder plates
      const at = bones.Head.getWorldPosition(V(0, 0, 0)), pale = (o) => ink({ kind: "skin", drawn: true, facing: f.facing, ...o });
      const { head, face } = carve({ at, skin: "#cb9f79", ink: "#1a0f0d", make: (map, crease) => pale({ map, crease }) });
      f.rig.add(neck({ bones: [bones.neck_01, bones.Head], foot: bones.neck_01.getWorldPosition(V(0, 0, 0)), at, make: (map) => pale({ map }), skin: "#c89a73" }));
      f.bolt("Head", head);
      const dark = ink({ kind: "hair", loose: true, color: 0x282226, shade: 0x352f48 });
      f.bolt("Head", cap(dark));
      f.cloths.push(f.hair = new Hair({ bone: bones.Head, neck: bones.neck_01, collar: COLLAR, face, material: dark }));
      f.bolt("Head", circlet(face, { gold: ink({ kind: "metal", matter: "brass", lit: true, color: 0xb59a4e, gild: gilding((x, w, h) => {
        for (let i = -15; i <= 15; i++) for (const r of [1, 0.35]) { x.beginPath(); x.ellipse(w / 2 + i * w * 0.03, h * 0.5, w * 0.0155 * r, h * 0.36 * r, 0, 0, 7); x.stroke(); }
      }, 1024), gilt: 0x4a3a18 }) }));

      const lining = 0x8a1626, blue = { field: "#2b4279", field2: "#1f3160", band: "rgba(14,24,70,0.45)", sprigs: false };
      const shoulders = 15;
      f.cloths.push(new Cloth({
        rest: capeRest({ cols: shoulders, rows: 19, half: 0.205, top: 1.455, len: 1.3, flare: 0.95, z: -0.165 }),
        bones: shoulderLine(bones, shoulders), capsules: limbs(bones, 1.1), back: spine(bones, [0.18, 0.165, 0.17, 0.175, 0.16]), quick: true, wind: 1.5, scale: 1.03,
        material: ink({ kind: "cloth", matter: "velvet", thread: true, map: brocade({ ...blue, seed: 11, deep: 30 }), lining }),
      }));
      // the skirt under the hip plates, open in front, and the tabard that hangs in the gap
      f.cloths.push(new Cloth({
        rest: skirtRest({ cols: 25, rows: 8, y: 1.0, rx: 0.16, rz: 0.118, len: 0.33, flare: 0.36, gap: 1.05 }),
        bones: Array(25).fill(bones.pelvis), capsules: limbs(bones, 0.93), wind: 0.3, scale: 1.03,
        material: ink({ kind: "cloth", matter: "velvet", thread: true, map: brocade({ ...blue, h: 384, seed: 5 }), lining: 0x141d3d }),
      }));
      const panel = ink({ kind: "cloth", matter: "velvet", thread: true, map: brocade({ ...blue, w: 256, h: 512, seed: 9, deep: 7 }), lining: 0x141d3d });
      f.cloths.push(new Cloth({
        rest: Array.from({ length: 11 }, (_, r) => Array.from({ length: 7 }, (_, c) => V((c / 6 - 0.5) * 0.165, 1.035 - r * 0.036, 0.152 + r * 0.002 - Math.pow(c / 3 - 1, 2) * 0.018))),
        bones: Array(7).fill(bones.pelvis), capsules: limbs(bones, 1.25), low: true, wind: 0.05, scale: 1.03, material: panel,
      }));
      // the same panel again behind, seen when the cape lifts
      f.cloths.push(new Cloth({
        rest: Array.from({ length: 11 }, (_, r) => Array.from({ length: 7 }, (_, c) => V((0.5 - c / 6) * 0.19, 1.04 - r * 0.036, -0.155 - r * 0.001 + Math.pow(c / 3 - 1, 2) * 0.018))),
        bones: Array(7).fill(bones.pelvis), capsules: limbs(bones, 1.02), wind: 0, scale: 1.03, material: panel,
      }));
      const bright = ink({ kind: "metal", matter: "blade", color: 0xdfe8f5, gloss: 1.4 });
      f.arm(shamshir({ steel: bright, trim: gold, grip: ink({ kind: "cloth", matter: "leather", color: 0x2a2024 }) }), {});
      f.reach = [[0, 0.2, 0], [0, 0.98, -0.155]];
    },
  },

  garrick, bram, nessa, ilya, mira, doran,
  mercenary, brigand, brigand2, soldier, sniper,
};
