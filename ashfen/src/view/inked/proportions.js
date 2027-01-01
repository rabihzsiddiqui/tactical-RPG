/* one body, two builds. On the map a unit is a chibi: a big head on a short
   thick body. In the 1 to 1 scene it has its real proportions. There is only
   ever one model, and to() sets how far it is from the one build to the
   other, so the change can be stopped anywhere and never swaps anything.

   What changes, each blended between its two ends:
     the rig's stretch   how tall and how wide the whole body is. Everything
                         in Fighter is already made to be stretched
     bulk                each bone's flesh, scaled about its own joint and not
                         handed down to the next, by way of the bind matrices.
                         Plates ride one bone each, so they swell with it
     the head            its size, which Fighter keeps apart from the body's
     the features        eyes opened up and the jaw drawn in, by moving points
                         of the face the way a caricature would
     cloth               cut to the body by Cloth.tailor()
     how he stands       a way of his own for each build; see idle.js
     the feet            how high he has to stand for his soles to touch */

import * as THREE from "three";
import { bearing } from "../../remake/bearing.js";
import { part } from "../../remake/fighter.js";
import { LEAN } from "../../remake/lean.js";
import { Idle } from "./idle.js";

/* the chibi of each unit. The real build is whatever fighter.js made.
   scale: the rig's stretch. head: its size. Allow for the hair: Kaelen's adds so much
   that at Bram's size his head looks a third bigger. neck: how far the head sits off
   the shoulders, against the real neck. bulk: per bone, [across, along].
   weapon: how thick and how long. shield: how wide and how tall. chin: how high he looks while he faces
   whoever is looking down at the board; see regard(). cloth: thickness of the body under the cape.
   flare: how far the cape is held off what is worn below the hips */
const CHIBI = {
  kaelen: {
    scale: [1.6, 0.9, 1.6], head: 2.5, neck: 1.45, weapon: [2.4, 0.95], chin: 0.4, cloth: 1.55, flare: 0.1,
    bulk: { upperarm: [1.2, 1.05], lowerarm: [1.3, 1.05], hand: [1.6, 1.5], thigh: [1.2, 1], calf: [1.2, 1], foot: [0.84, 0.8], ball: [0.84, 0.8] },
    eyes: 1,
  },
  garrick: {
    scale: [1.86, 0.99, 1.86], head: 2.55, neck: 1.45, weapon: [1.75, 0.98], chin: 0.4, cloth: 1.75, flare: 0.45,
    bulk: { upperarm: [1.2, 1.05], lowerarm: [1.3, 1.05], hand: [1.5, 1.4], thigh: [1.2, 1], calf: [1.2, 1], foot: [0.84, 0.8], ball: [0.84, 0.8] },
    eyes: 0,
  },
  mercenary: {
    scale: [1.68, 0.92, 1.68], head: 2.72, neck: 1.45, weapon: [1.9, 0.95], chin: 0.4, cloth: 1.8, flare: 0.1,
    bulk: { upperarm: [1.2, 1.05], lowerarm: [1.3, 1.05], hand: [1.6, 1.5], thigh: [1.2, 1], calf: [1.2, 1], foot: [0.84, 0.8], ball: [0.84, 0.8] },
    eyes: 1,
  },
  doran: {
    scale: [1.78, 0.94, 1.78], head: 2.75, neck: 1.45, weapon: [1.6, 1], chin: 0.45, cloth: 1.85, flare: 0,
    bulk: { upperarm: [1.15, 1.05], lowerarm: [1.2, 1.05], hand: [1.5, 1.4], thigh: [1.2, 1], calf: [1.2, 1], foot: [0.84, 0.8], ball: [0.84, 0.8] },
    eyes: 1,
  },
  brigand: {
    scale: [1.86, 0.86, 1.86], head: 2.75, neck: 1.45, weapon: [1.6, 1], chin: 0.45, cloth: 2.1, flare: 0,
    bulk: { upperarm: [1.15, 1.05], lowerarm: [1.2, 1.05], hand: [1.5, 1.4], thigh: [1.2, 1], calf: [1.2, 1], foot: [0.84, 0.8], ball: [0.84, 0.8] },
    eyes: 1,
  },
  brigand2: {
    scale: [1.5, 0.98, 1.5], head: 2.6, neck: 1.45, weapon: [1.6, 1], chin: 0.45, cloth: 2, flare: 0,
    bulk: { upperarm: [1.15, 1.05], lowerarm: [1.2, 1.05], hand: [1.5, 1.4], thigh: [1.2, 1], calf: [1.2, 1], foot: [0.84, 0.8], ball: [0.84, 0.8] },
    eyes: 1,
  },
  bram: {
    scale: [1.8, 0.98, 1.8], head: 2.85, neck: 1.45, weapon: [1.35, 1.12], shield: [0.66, 0.86], chin: 0.55, cloth: 1.5, flare: 0,
    bulk: { upperarm: [1.2, 1.05], lowerarm: [1.3, 1.05], hand: [1.5, 1.4], thigh: [1.2, 1], calf: [1.2, 1], foot: [0.84, 0.8], ball: [0.84, 0.8] },
    eyes: 1,
  },
  nessa: {
    scale: [1.52, 0.88, 1.52], head: 2.3, neck: 1.4, weapon: [1.2, 1.12], chin: 0.4, cloth: 1.5, flare: 0,
    bulk: { upperarm: [1.15, 1.05], lowerarm: [1.2, 1.05], hand: [1.6, 1.5], thigh: [1.15, 1], calf: [1.15, 1], foot: [0.86, 0.82], ball: [0.86, 0.82] },
    eyes: 1,
  },
  ilya: {
    scale: [1.52, 0.9, 1.52], head: 2.2, neck: 1.4, weapon: [1.5, 1.2], chin: 0.5, cloth: 1.5, flare: 0.3,
    bulk: { upperarm: [1.15, 1.05], lowerarm: [1.2, 1.05], hand: [1.5, 1.4], thigh: [1.15, 1], calf: [1.15, 1], foot: [0.86, 0.82], ball: [0.86, 0.82] },
    eyes: 1,
  },
  mira: {
    scale: [1.52, 0.86, 1.52], head: 2.3, neck: 1.4, weapon: [1.4, 1.0], chin: 0.4, cloth: 1.5, flare: 0.3,
    bulk: { upperarm: [1.15, 1.05], lowerarm: [1.2, 1.05], hand: [1.5, 1.4], thigh: [1.15, 1], calf: [1.15, 1], foot: [0.86, 0.82], ball: [0.86, 0.82] },
    eyes: 1,
  },
  soldier: {
    scale: [1.66, 0.9, 1.66], head: 2.6, neck: 1.45, weapon: [1.35, 1.08], shield: [0.72, 0.72], chin: 0.55, cloth: 1.5, flare: 0,
    bulk: { upperarm: [1.2, 1.05], lowerarm: [1.3, 1.05], hand: [1.5, 1.4], thigh: [1.2, 1], calf: [1.2, 1], foot: [0.84, 0.8], ball: [0.84, 0.8] },
    eyes: 1,
  },
  sniper: {
    scale: [1.5, 0.92, 1.5], head: 2.45, neck: 1.4, weapon: [1.2, 0.95], chin: 0.4, cloth: 1.75, flare: 0,
    bulk: { upperarm: [1.15, 1.05], lowerarm: [1.2, 1.05], hand: [1.6, 1.5], thigh: [1.15, 1], calf: [1.15, 1], foot: [0.86, 0.82], ball: [0.86, 0.82] },
    eyes: 1,
  },
};

const { lerp, smoothstep } = THREE.MathUtils;
const ONE = [1, 1];
/* the row of a bone in a unit's bulk table */
const bulkOf = (C, b) => C.bulk[part(b)];
const STOPS = [0, 0.2, 0.4, 0.6, 0.8, 1]; // builds at which the feet are measured
const FORMS = 1 / 12;                     // how much further he has to be from one to the other before a phone changes his face
const m4 = new THREE.Matrix4(), along = new THREE.Vector3(), hips = new THREE.Vector3(), p = new THREE.Vector3(), arm = new THREE.Quaternion(), flat = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);

/* where a point of the face goes in the chibi, in millimetres from the head
   bone, the measure face.js is written in: x to his left, y up, z forward */
function caricature(p) {
  const [x, y, z] = p, a = Math.abs(x), out = [x, y, z];
  if (z > 30) {
    const r = Math.hypot((a - 41) / 37, (y - 97) / 27);
    if (r < 1) {
      const k = (1 - r * r) ** 2;
      out[0] = Math.sign(x) * (41 + (a - 41) * (1 + 0.16 * k));
      out[1] = 97 + (y - 97) * (1 + 1.25 * k) - 3 * k;
    }
  }
  if (y < 64) out[1] += (64 - y) * 0.24;                       // a short jaw
  out[0] *= 1 + 0.07 * Math.exp(-(((y - 40) / 42) ** 2));      // and full cheeks
  return out;
}

export class Proportions {
  constructor(fighter) {
    const C = (this.chibi = CHIBI[fighter.key]);
    this.f = fighter;
    this.real = { scale: fighter.rig.scale.toArray(), head: fighter.head, chin: fighter.chin };
    const { bones, feet, weapon, shield } = fighter;

    // every skeleton on the rig, with the bind matrices it was made with
    const skeletons = new Set();
    fighter.rig.traverse((o) => { if (o.isSkinnedMesh) skeletons.add(o.skeleton); });
    this.binds = [...skeletons].flatMap((s) => s.bones.map((b, i) => ({
      to: s.boneInverses[i], from: s.boneInverses[i].clone(), bulk: bulkOf(C, b),
    }))).filter((b) => b.bulk);
    const [{ bones: all, boneInverses }] = skeletons;
    this.binds.head = boneInverses[all.indexOf(bones.Head)];
    // and what hangs from a joint moves out as the flesh above it grows
    this.joints = Object.values(bones).filter((b) => bulkOf(C, b.parent)).map((b) => ({ b, at: b.position.clone(), bulk: bulkOf(C, b.parent) }));

    this.neck = { bone: bones.Head, at: bones.Head.position.clone() };
    this.weapon = { at: weapon.position.clone(), size: weapon.scale.x };
    if (shield) {
      this.shield = { at: shield.position.clone(), size: shield.scale.x, turn: shield.quaternion.clone(), edge: [] };
      for (const { geometry: { attributes: { position: P } } } of shield.children) for (let i = 0; i < P.count; i += 40) this.shield.edge.push(new THREE.Vector3().fromBufferAttribute(P, i));
    }
    // what he wears that has another place on the map: a bone of its own, and where that is then
    if (fighter.hung) { const { bone, at, turn } = fighter.hung; this.hung = { bone, at: [at, bone.position.clone()], turn: [turn, bone.quaternion.clone()] }; }
    this.soles = feet.legs.map((l) => ({ heel: l.heel.map((p) => p.clone()), toes: l.toes.map((p) => p.clone()) }));
    this.features = C.eyes ? this.warp() : [];
    this.k = this.formed = 1;
    this.tilt = 0;                 // how much higher than usual he looks in a fight, at someone who stands above him
    this.idle = new Idle(fighter);
    fighter.mixer.stopAllAction(); fighter.now = null; fighter.idle(0); fighter.mixer.update(0.4);
    this.stops = STOPS.map((k) => this.measure(k));
    // that says how high he stands, and what he leans on when he is worn out has to reach the ground from there
    this.idle.tires([[C.scale, C.weapon[1], 0], [this.real.scale, this.weapon.size, 1]].map(([scale, long, k]) => ({ scale, long, stand: this.stops[k ? STOPS.length - 1 : 0].stand, bulk: (b) => (k ? ONE : bulkOf(C, b) ?? ONE) })));
    this.to(1);
  }

  /* both sets of points for everything that rides the head alone. Of the hair only what grows on his face, see crop() in hair.js.
     What is on his head and not of it, a hat, says by its material how it goes: userData.chibi, a function like caricature(),
     from the head bone as the mesh itself was made with it */
  warp() {
    const head = this.f.bones.Head, out = [], middle = new THREE.Vector3().setFromMatrixPosition(this.binds.head.clone().invert());
    const both = (mesh, { position }, bend = caricature, centre = middle) => {
      const from = position.array.slice(), to = from.slice(), p = new THREE.Vector3();
      for (let i = 0; i < position.count; i++) {
        p.fromArray(from, i * 3).sub(centre).multiplyScalar(1000);
        p.fromArray(bend(p.toArray())).multiplyScalar(0.001).add(centre).toArray(to, i * 3);
      }
      out.push({ mesh, attr: position, from: to, to: from });
    };
    this.f.rig.traverse((o) => {
      const { grown, far } = o.userData;
      if (!o.isMesh || (o.material.userData.loose && !grown)) return;
      if (!o.isSkinnedMesh) { if (grown) for (const g of [o.geometry, far]) both(o, g.attributes); return; }
      const { skinIndex, skinWeight } = o.geometry.attributes, at = o.skeleton.bones.indexOf(head);
      for (let i = 0; i < skinIndex.count; i += 97) if (skinIndex.getX(i) !== at || skinWeight.getX(i) < 0.99) return;
      const { chibi } = o.material.userData;
      if (chibi) both(o, o.geometry.attributes, chibi, new THREE.Vector3().setFromMatrixPosition(o.skeleton.boneInverses[at].clone().invert())); else both(o, o.geometry.attributes);
    });
    return out;
  }

  /* how he stands on the floor at one build: his soles, his hips and the
     places of his feet. Feet.level() finds them from the pose he is in */
  measure(k) {
    const { f } = this, { feet } = f;
    this.shape(k);
    feet.undo();
    f.mixer.update(0);
    feet.level();
    f.poise();
    return { k, stand: feet.stand, stood: feet.stood.clone(), own: feet.legs.map(({ own }) => ({ ball: own.ball.clone(), ankle: own.ankle.clone() })) };
  }

  /* 0 is the chibi, 1 the real build */
  to(k) {
    this.shape(k);
    const { feet } = this.f, i = Math.min(this.stops.length - 2, Math.max(0, this.stops.findIndex((s) => s.k >= k) - 1)), a = this.stops[i], b = this.stops[i + 1], t = (k - a.k) / (b.k - a.k);
    feet.stand = lerp(a.stand, b.stand, t);
    feet.stood.lerpVectors(a.stood, b.stood, t);
    feet.legs.forEach((l, n) => { l.own.ball.lerpVectors(a.own[n].ball, b.own[n].ball, t); l.own.ankle.lerpVectors(a.own[n].ankle, b.own[n].ankle, t); });
  }

  /* on the map he looks up at us when he is turned to us, and straight ahead
     when he is not, or he would look over the head of whoever is beside him */
  regard(yaw) {
    this.f.chin = lerp(this.chibi.chin * smoothstep(Math.cos(yaw), 0.4, 0.95), this.real.chin + this.tilt, this.k);
  }

  /* once he has fallen. The rig is stretched the way he stands, so on his back
     a chibi would come out long and flat, like a tall man. Here the stretch
     goes down with his spine, and he lies there as short and as stout as he
     stood. The nearer he is to his real build the less there is to put right */
  lie() {
    const { f: { rig, bones }, k, chibi: { scale: C }, real: { scale: R } } = this;
    along.setFromMatrixPosition(bones.neck_01.matrixWorld).sub(hips.setFromMatrixPosition(bones.pelvis.matrixWorld)).transformDirection(m4.copy(rig.matrixWorld).invert());
    const [wide, tall, deep] = C.map((s, i) => lerp(s, R[i], k)), turned = (a, stood) => lerp(lerp(deep, tall, a * a), stood, k);
    rig.scale.set(turned(along.x, wide), turned(along.y, tall), turned(along.z, deep));
    if (this.shield) this.drop();
  }

  /* his shield is under his arm by then, and would be in the ground. It comes
     to lie flat on its face there, with the arm in the hollow of it */
  drop() {
    const { f: { shield, root }, shield: { turn, edge } } = this, hand = shield.parent, under = bearing(hand, arm).clone().invert();
    this.hold();
    p.set(0, 0, 1).applyQuaternion(arm.multiply(turn));
    flat.identity().slerp(new THREE.Quaternion().setFromUnitVectors(p, DOWN), smoothstep(-p.y, 0.3, 0.9));
    shield.quaternion.copy(under).multiply(flat).multiply(arm);
    shield.updateMatrix();
    const low = Math.min(...edge.map((e) => p.copy(e).applyMatrix4(shield.matrix).applyMatrix4(hand.matrixWorld).y)) - root.position.y;
    if (low < 0) { m4.copy(hand.matrixWorld).setPosition(0, 0, 0).invert(); shield.position.add(p.set(0, -low, 0).applyMatrix4(m4)); }
  }

  /* his shield on his arm, as large as this build has it */
  hold() {
    const { f: { shield }, k, chibi: C } = this, [w, l] = (C.bulk.hand ?? ONE).map((s) => lerp(s, 1, k));
    shield.position.copy(this.shield.at).multiply({ x: w, y: l, z: w });
    shield.quaternion.copy(this.shield.turn);
    shield.scale.set(lerp(C.shield[0], this.shield.size, k), lerp(C.shield[1], this.shield.size, k), this.shield.size);
  }

  shape(k) {
    const { f, chibi: C, real: R } = this;
    this.k = k;
    this.idle.to(k);
    f.rig.scale.set(...C.scale.map((s, i) => lerp(s, R.scale[i], k)));
    f.head = lerp(C.head, R.head, k);
    this.neck.bone.position.copy(this.neck.at).multiplyScalar(lerp(C.neck, 1, k));
    for (const b of this.binds) {
      const w = lerp(b.bulk[0], 1, k), l = lerp(b.bulk[1], 1, k);
      b.to.multiplyMatrices(m4.makeScale(w, l, w), b.from);
    }
    for (const { b, at, bulk } of this.joints) {
      const w = lerp(bulk[0], 1, k), l = lerp(bulk[1], 1, k);
      b.position.set(at.x * w, at.y * l, at.z * w);
    }
    // the fist grows about the wrist, so what is in it moves out with it
    const [w, l] = (C.bulk.hand ?? ONE).map((s) => lerp(s, 1, k));
    f.weapon.position.copy(this.weapon.at).multiply({ x: w, y: l, z: w });
    const { size } = this.weapon, thick = lerp(C.weapon[0], size, k);
    f.weapon.scale.set(thick, lerp(C.weapon[1], size, k), thick);
    if (f.shield) this.hold();
    if (this.hung) { this.hung.bone.position.lerpVectors(...this.hung.at, k); this.hung.bone.quaternion.slerpQuaternions(...this.hung.turn, k); }
    f.feet.legs.forEach((leg, n) => {
      for (const [part, bone] of [["heel", "foot"], ["toes", "ball"]]) {
        const [fw, fl] = (C.bulk[bone] ?? ONE).map((s) => lerp(s, 1, k));
        leg[part].forEach((p, i) => p.copy(this.soles[n][part][i]).multiply({ x: fw, y: fl, z: fw }));
      }
    });
    const [sx, sy] = [f.rig.scale.x / R.scale[0], f.rig.scale.y / R.scale[1]];
    for (const c of f.cloths) { c.tailor?.(sx, sy, lerp(C.cloth, 1, k)); c.flare = lerp(C.flare, c.held ?? 0, k); }
    // only the face he is wearing, until he is done changing. On a phone it does so in a dozen steps, which nobody can tell while the camera falls
    const done = k <= 0 || k >= 1;
    if (LEAN && !done && Math.abs(k - this.formed) < FORMS) return;
    this.formed = k;
    for (const { mesh, attr, from, to } of this.features) {
      if (!done && !mesh.visible) continue;
      const a = attr.array;
      for (let i = 0; i < a.length; i++) a[i] = from[i] + (to[i] - from[i]) * k;
      attr.needsUpdate = true;
    }
  }
}
