/* keeps a figure's feet on the floor and out of it, and his weapon as well.

   The stock clips were made for a body with thinner soles than these boots
   and greaves have, and a stretched rig reaches lower still. So the figure is
   stood as high as its own soles need, and then, wherever a clip or a blend
   between two of them would still push a foot through the floor, the toes
   bend and the knee gives until it only touches. A blade or a shield that
   would cut into the ground is lifted at the wrist, and a pole goes up through
   his fist, see carries(). In the air none of this does anything.

   A foot can also be held on the print it stood in while the body goes away
   from it, so that whoever springs off the floor is seen to push; see mark().
   And someone whose clip carries him off a long way comes down on whatever
   ground there is by then; see roam(). */

import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const FLEX = 1.1;   // the furthest toes bend up, radians
const HINGE = 0.02;   // how much of the toes, from their joint on, is still part of the foot where it treads, metres
const CLEAR = 0.012;   // how far off the floor a weapon is kept, metres
const LEANS = [0.62, 0.86];   // a pole that leans over further than that is turned at the wrist like anything else, and one that leans less goes up through his fist. As the cosine
const STEP = [-0.08, 0.14];      // the furthest one of his feet stands below or above where he does, metres. Up is one step of a stair. Past that he takes a shorter stance
const RAMP = 0.14;     // and the same for one who is on the move
const NEAR = 0.3;      // and how much shorter at the most
const EASY = 0.94, DEEP = 0.12, YIELD = 0.07;      // how far a leg that bears weight is stretched at the most, as a part of its length, how much lower his hips may go for that, metres, and how quickly they give, seconds
const AHEAD = [0.06, 0.11, 0.17];      // how far ahead he looks as he walks, to have what he holds up in time where the ground rises, seconds
const SINKS = 0.14, DROPS = 0.05, STANDS = 0.2, TURNS = 7;      // how quickly it comes down again after that, in the middle of a blow, and for somebody who sets it up to lean on it, seconds, and how quickly somebody who walks turns, the share of the way a second. See scene.js
const ROUNDS = 9, WIDE = 0.04;      // how often he tries, and how far to either side he looks for which way the ground there falls, in the rig's space
const TWIST = 0.06;      // how far his forearm would rather come up than have his wrist turned by a whole radian, metres
const CLIMBS = 2;      // how fast a foot that slides along gets over the edge of a step, metres a second
const JOINTS = ["thigh", "calf", "foot", "ball"];

/* the ways a foot can come down on something: flat, on an edge, on its heel or on its toes */
const WAYS = [V(0, -1, 0), ...[0.5, 1.1].flatMap((up) => Array.from({ length: 8 }, (_, i) => V(Math.sin(i * Math.PI / 4) * Math.sin(up), -Math.cos(up), Math.cos(i * Math.PI / 4) * Math.sin(up))))];

/* the few points of a boot that can be the first to touch, for each of the
   bones named, in that bone's space. Runs in the bind pose, over what is worn */
function soles(rig, names) {
  const best = names.map(() => WAYS.map(() => ({ far: -Infinity, at: V(0, 0, 0) }))), p = V(0, 0, 0);
  rig.traverse((o) => {
    if (!o.isSkinnedMesh || !o.visible) return;
    const { skinIndex: I, skinWeight: W } = o.geometry.attributes, of = o.skeleton.bones.map((b) => names.indexOf(b.name.replace("_leaf", "")));
    for (let i = 0; i < I.count; i++) {
      let k = 0;
      for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, k)) k = j;
      const n = of[I.getComponent(i, k)];
      if (n < 0) continue;
      o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld);
      WAYS.forEach((d, w) => { const far = p.dot(d), b = best[n][w]; if (far > b.far) { b.far = far; b.at.copy(p); } });
    }
  });
  return best.map((ways) => ways.filter((b) => b.far > -Infinity).map((b) => b.at));
}

/* and the points of a weapon that say whether it is in the ground, in the space of of, leaving out whatever hangs from but. few: those that stick
   out furthest, which will do where that is level. And all: some for every SPAN of it, for the edge of a step can come up between those */
const ROUND = [...WAYS, ...WAYS.map((d) => d.clone().negate()), V(1, 0, 0), V(-1, 0, 0), V(0, 0, 1), V(0, 0, -1)];
const SPAN = 0.1, EDGE = 0.04, FEW = 0.05;      // and how far off the ground the few have to be for nothing in between to be in it, metres
function ends(of, but, span = SPAN) {
  const best = ROUND.map(() => ({ far: -Infinity, at: V(0, 0, 0) })), into = of.matrixWorld.clone().invert(), found = [], cells = new Map();
  const look = (o) => {
    if (o === but) return;
    if (o.isMesh) {
      const { index: I, attributes: { position: P } } = o.geometry, to = into.clone().multiply(o.matrixWorld), own = Array.from({ length: P.count }, (_, i) => V(0, 0, 0).fromBufferAttribute(P, i).applyMatrix4(to));
      for (const p of own) { found.push(p); ROUND.forEach((d, w) => { const far = p.dot(d); if (far > best[w].far) { best[w].far = far; best[w].at.copy(p); } }); }
      // a shaft is only drawn at its two ends, so the long edges count as well
      for (let i = 0, n = I ? I.count : P.count; i < n; i++) {
        const a = own[I ? I.getX(i) : i], j = i % 3 === 2 ? i - 2 : i + 1, b = own[I ? I.getX(j) : j], n = Math.ceil(a.distanceTo(b) / span);
        for (let k = 1; k < n; k++) found.push(a.clone().lerp(b, k / n));
      }
    }
    o.children.forEach(look);
  };
  look(of);
  const few = best.filter((b) => b.far > -Infinity).map((b) => b.at);
  for (const p of found) {      // of what is near together, the furthest out to each side
    const key = `${Math.round(p.x / span)},${Math.round(p.y / span)},${Math.round(p.z / span)}`, c = cells.get(key) ?? cells.set(key, [p, p, p, p, p, p]).get(key);
    if (p.x > c[0].x) c[0] = p; if (p.x < c[1].x) c[1] = p; if (p.y > c[2].y) c[2] = p; if (p.y < c[3].y) c[3] = p; if (p.z > c[4].z) c[4] = p; if (p.z < c[5].z) c[5] = p;
  }
  return [few, [...new Set([...few, ...[...cells.values()].flat()])]];
}

const toRig = new THREE.Matrix4(), m = new THREE.Matrix4(), t = V(0, 0, 0), to = V(0, 0, 0), dir = V(0, 0, 0), pole = V(0, 0, 0), knee = V(0, 0, 0), side = V(0, 0, 0), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), here = V(0, 0, 0), drift = V(0, 0, 0), ankle = V(0, 0, 0), tread = V(0, 0, 0);
const hips = Q(), turn = Q(), NONE = Q();

/* a place for a foot: where its ball goes, how the ankle stands over that, and how foot and toes are turned */
const spot = () => ({ ball: V(0, 0, 0), ankle: V(0, 0, 0), foot: Q(), toe: Q() });

export class Feet {
  /* Runs in the bind pose, before the figure is stretched. pole: his weapon is one, that he can have hold of anywhere */
  constructor(rig, bones, { weapon, blade, shield, pole }) {
    this.rig = rig;
    this.pelvis = bones.pelvis;
    this.leant = false; this.upright = Q();
    this.push = null;   // see mark()
    this.roams = null;   // for a clip that carries him off from his root over ground that is not level: how far he has gone into his knees for it by now, and how far each foot is above the slope, or below it, for the step it is on. See roam()
    this.rest = V(0, 0, 0);   // where the clip alone would have his hips
    this.stood = V(0, 0, 0);   // and where they are in his stance, from his root
    const holds = (of, pole, parts) => ({ of, pole, parts, hand: of.parent, turned: false, was: Q(), arm: of.parent.parent, bent: false, had: Q(), slid: 0, along: V(0, 0, 0), up: Q(), high: 0, lift: 0, went: V(0, 0, 0), swung: Q(), at: V(0, 0, 0), held: Q() });      // up, high, lift: how far he has it raised for that, see carries(). went, swung: how his hand goes by itself, a second and a picture. at, held: where it was the last time
    this.holds = [holds(weapon, pole, [[weapon, ...ends(weapon, blade)], [blade, ...ends(blade)]])];   // the hilt, or the haft, and then the blade, for that may turn in his fist
    if (shield) this.holds.push(holds(shield, false, [[shield, ...ends(shield, null, 2 * SPAN)]]));
    this.under = null;   // how high the ground lies at (x, z), for a figure on uneven ground. Null where it is level with his root
    this.slope = null;   // and the same without its steps, as a ramp
    this.about = null;   // and how it lies as far as what he holds can reach, which is further: { steps, cloth, top }, the second from edge to edge of the steps, and the last a height that neither is above anywhere near there. Null where that is all level
    this.calm = true;      // he is not in the middle of a blow, or of being struck
    this.walks = false; this.pace = V(0, 0, 0); this.faced = this.veers = 0;   // he is walking. How fast and which way, metres a second, which way he looked the last time, and how fast he turns
    this.leans = false;   // he leans on what he holds, so that has to end on the ground, however high or low it is there
    this.raised = 0;   // how much higher the ground had him stand the last time it was up to the clip, or would have if it had been, see aims()
    this.goal = V(0, 0, 0);   // where the rig is to be once he is let go, see aims()
    this.large = this.was = 1;   // how large the land under him is drawn, now and the last time. While it grows for a fight, or shrinks again after it, it moves under his feet
    this.still = 1; this.came = V(0, 0, 0);   // 1 once he has come to a stand, and where he was the last time
    this.stand = null;   // how far the clips have to be raised for this figure to stand on the floor. Until level() finds out, plant() leaves him as he was made
    this.legs = ["l", "r"].map((s) => {
      const joints = JOINTS.map((n) => bones[`${n}_${s}`]), [, , foot, ball] = joints;
      const [heel, tips] = soles(rig, [foot.name, ball.name]), by = ball.getWorldPosition(t).z + HINGE, toes = tips.filter((p) => p.z > by);
      for (const p of tips) if (p.z <= by) heel.push(p);      // no bending of the toes lifts what is right under their joint or behind it. It comes up with the foot
      for (const p of heel) foot.worldToLocal(p);
      for (const p of toes) ball.worldToLocal(p);
      return {
        joints, heel, toes, bent: false, print: spot(), own: spot(), on: V(0, 0, 0), to: V(0, 0, 0), from: V(0, 0, 0), sole: [], off: 0, part: 1, firm: 1, edge: 0, sinks: 0, was: joints.map(Q), goal: joints.map(Q), turns: joints.map(Q), at: joints.map(() => V(0, 0, 0)),
        across: V(-1, 0, 0).applyQuaternion(ball.getWorldQuaternion(Q()).invert()),   // the line the toes bend about
      };
    });
  }

  /* the floor is wherever his root stands, so he can be put on a hill */
  get floor() { return this.rig.parent.position.y; }
  /* the height of the lowest of some points on a bone, off the floor */
  low(bone, points) { let y = Infinity; for (const p of points) y = Math.min(y, t.copy(p).applyMatrix4(bone.matrixWorld).y); return y - this.floor; }
  /* and of a boot's, off whatever is under each of them */
  clear(bone, points) { if (!this.under) return this.low(bone, points); let y = Infinity; for (const p of points) { t.copy(p).applyMatrix4(bone.matrixWorld); y = Math.min(y, t.y - this.under(t.x, t.z)); } return y; }
  lowest() { return Math.min(...this.legs.map(({ joints, heel, toes }) => Math.min(this.clear(joints[2], heel), this.clear(joints[3], toes)))); }

  /* takes the pose he is in, his stance, as standing on the floor */
  level() {
    const { rig } = this;
    rig.position.y = 0; rig.parent.updateMatrixWorld(true);
    rig.position.y = this.stand = -this.lowest(); rig.parent.updateMatrixWorld(true);
    for (const l of this.legs) rig.parent.worldToLocal(this.note(l, l.own));
    rig.parent.worldToLocal(this.stood.setFromMatrixPosition(this.pelvis.matrixWorld));
  }

  /* writes down where a foot is now */
  note(l, spot) {
    this.read(l);
    spot.ankle.subVectors(l.at[2], l.at[3]); spot.foot.copy(l.turns[2]); spot.toe.copy(l.turns[3]);
    return spot.ball.setFromMatrixPosition(l.joints[3].matrixWorld);
  }

  /* Notes where his feet stand and gives them back, left then right. From
     then until push is set to null the clip has no say in his legs. hip is
     where his hips are, and lean how far his body tips forward from there.
     hold is how firmly each foot keeps to its print, from 0 to 1. A leg that
     cannot reach its print any more stays stretched out toward it, and one
     that lets go of it comes round to where it belongs in his stance, lift
     metres above the floor. aloft carries that place along under his hips.
     tip is how far each foot is up on its toes, radians.

     What is given back are the prints themselves, and a foot goes along with
     its print when that is moved, so a whole step can be drawn with them. like
     says how far each foot is turned the way it is in his stance by then, and
     knee, from 0 up, how much his knees point ahead of him whatever the clip
     does with them, as they have to once a leg swings high. over is for
     someone who is moved by hand altogether: his knees go out over his toes as
     they bend, whatever way the clip has them. free is for someone whose legs
     alone are, and hip and lean are the clip's then. bears says for each foot
     how much of his weight is on it, for someone whose hips come down as far
     as his legs need, or a foot far out would hang over the ground. sunk is
     how far they have by now, or null to have them there at once. own and
     stood are for someone on his way to ground that is not level: how his feet
     and his hips will be there, instead of in his stance on a floor, see
     lands(). on goes down to 0 to hand him back to the clip little by little. */
  mark() {
    this.roams = null;
    this.push = { hip: V(0, 0, 0).setFromMatrixPosition(this.pelvis.matrixWorld), lean: 0, aloft: true, hold: [1, 1], lift: [0, 0], tip: [0, 0], like: null, knee: 0, over: false, free: false, bears: null, sunk: 0, own: null, stood: null, on: 1 };
    return this.legs.map((l) => this.note(l, l.print));
  }

  /* where his feet would be if he stood like this, on whatever ground there is under them, left then right, and his hips. by: how far that ground moves his hips from where the clip has them. Nothing of it stays */
  stands() {
    const { push, still } = this, came = this.came.clone();
    this.push = null; this.plant();
    const found = { spots: this.legs.map((l) => { const s = spot(); this.note(l, s); return s; }), hip: V(0, 0, 0).setFromMatrixPosition(this.pelvis.matrixWorld) };
    found.by = found.hip.clone().sub(this.rest);
    this.undo();
    this.push = push; this.still = still; this.came.copy(came);
    return found;
  }

  /* tells whoever is on the way there how he will stand in the end. That comes from stands(), with his root at that place and turned that way. As he breathes his hips go up and down, so only what the ground does to them is taken from there */
  lands({ spots, by }, place, yaw) {
    const turned = (v) => v.applyAxisAngle(Y, -yaw);
    this.push.own = spots.map((s) => ({ ...s, ball: turned(s.ball.clone().sub(place)) })); this.push.stood = turned(by.clone()).add(this.stood);
  }

  /* gives the legs back as the clip had them. The mixer leaves alone what has
     not changed since its last frame, so this has to come before it runs */
  undo() {
    for (const l of this.legs) l.sinks = 0;
    for (const l of this.legs) if (l.bent) { l.joints.forEach((b, i) => b.quaternion.copy(l.was[i])); l.bent = false; }
    if (this.leant) { this.pelvis.quaternion.copy(this.upright); this.leant = false; }
    for (const h of this.holds) {
      if (h.turned) { h.hand.quaternion.copy(h.was); h.turned = false; }
      if (h.bent) { h.arm.quaternion.copy(h.had); h.bent = false; }
      if (h.slid) { h.of.position.addScaledVector(h.along, -h.slid); h.slid = 0; }
    }
  }

  /* dt: how long since the last time, or 0 to have him stand at once. Leaves every matrix up to date */
  plant(dt = 0) {
    const { rig, came } = this, { position } = rig.parent, goes = this.large !== this.was || came.distanceTo(position) > 0.3 * dt;
    this.undo();
    this.still = dt ? clamp(this.still + (goes ? -dt / 0.1 : dt / 0.2), 0, 1) : 1;
    if (dt) { this.pace.subVectors(position, came).divideScalar(dt).clampLength(0, 9); this.veers = Math.atan2(Math.sin(rig.parent.rotation.y - this.faced), Math.cos(rig.parent.rotation.y - this.faced)) / dt; }
    came.copy(position); this.was = this.large; this.faced = rig.parent.rotation.y;
    rig.position.set(0, this.stand ?? 0, 0);
    rig.parent.updateMatrixWorld(true);
    if (this.stand === null) return;
    this.rest.setFromMatrixPosition(this.pelvis.matrixWorld);
    if (!this.push) { if (this.roams && this.under) this.roam(dt); else this.alone(); }
    else { if (this.push.on < 1 && !this.push.free) this.aims(); this.reach(dt); }
    // all but his hand and his legs is where it belongs by now, and stays there
    for (const h of this.holds) this.carries(h, dt);
    for (const l of this.legs) if (this.bend(l)) l.joints[0].updateMatrixWorld(true);
  }

  /* on whatever ground there is, as the clip has him */
  alone() { if (this.under && this.uneven()) this.straddle(); else this.settle(this.lowest()); this.raised = this.rig.position.y - this.stand; }

  /* notes how he would stand if he were let go now, for reach() to bring him there. On a slope or on steps that is not where the clip alone has his legs, and he would drop or rise to it all at once */
  aims() {
    const { rig, legs } = this;
    this.alone();
    for (const l of legs) this.bend(l);
    this.goal.copy(rig.position);
    for (const l of legs) l.joints.forEach((b, i) => { l.goal[i].copy(b.quaternion); if (l.bent) b.quaternion.copy(l.was[i]); });
    for (const l of legs) l.bent = false;
    rig.position.set(0, this.stand, 0); rig.parent.updateMatrixWorld(true);
  }

  /* lowest: how far his soles are off the ground */
  settle(lowest) {
    const { rig } = this;
    // some clips hold him a few fingers' breadth up. Let him down, unless he is really leaving the ground, or has fallen on it
    const over = Math.max(0, lowest), hip = this.legs[0].joints[0].matrixWorld.elements[13] - this.floor;
    const down = Math.min(this.stand, over * (1 - smoothstep(over, 0.07, 0.2)) * smoothstep(hip, 0.25, 0.5));
    if (down > 0) { rig.position.y -= down; rig.parent.updateMatrixWorld(true); }
  }

  /* whether the ground under either of his feet is higher or lower than where he stands */
  uneven() {
    const { x, z } = this.rig.parent.position, own = this.slope(x, z), other = (ground) => Math.abs(ground - own) > 0.005;
    for (const { joints, heel, toes } of this.legs) {
      const { elements: e } = joints[3].matrixWorld;
      if (other(this.slope(e[12], e[14]))) return true;
      for (const [bone, points] of [[joints[3], toes], [joints[2], heel]]) for (const p of points) { t.copy(p).applyMatrix4(bone.matrixWorld); if (other(this.under(t.x, t.z))) return true; }
    }
    return false;
  }

  /* The clips know only level ground. Here each foot goes as much higher or lower as the ground under it is. The hips come down as far as the
     lower one needs, or go up with the higher one as far as the leg of the lower one lets them. bend() then sees to what is left. Without this
     both legs were folded up under him wherever the ground rose, and hung in the air wherever it fell.
     A foot that stands goes by the steps of a stair. One in the air, or of someone on the move, goes by the slope they lie on, so that it does
     not leap at the edge of each */
  straddle() {
    const { rig, legs, slope } = this, { x, y, z } = rig.parent.position, ground = slope(x, z), tall = rig.scale.y, was = rig.position.y;
    const much = (1 - smoothstep(y - ground, 0.05, 0.3)) * smoothstep(legs[0].joints[0].matrixWorld.elements[13] - y, 0.25, 0.5);      // nothing of this for one who leaps, or lies there
    if (!much) { this.settle(this.lowest()); return; }
    for (const l of legs) { l.off = Math.min(this.low(l.joints[2], l.heel), this.low(l.joints[3], l.toes)); l.on.setFromMatrixPosition(l.joints[3].matrixWorld).sub(rig.parent.position); }
    const low = Math.min(legs[0].off, legs[1].off), ramp = ({ on }, part) => slope(x + on.x * part, z + on.z * part) - ground;
    this.settle(low);
    for (const l of legs) {
      const { sole, joints, heel, toes } = l, own = l.off - was + rig.position.y;
      l.firm = this.still * (1 - smoothstep(l.off - low, 0.02, 0.1));
      const rises = l.firm < 1 ? ramp(l, 1) : 0;
      l.part = Math.max(NEAR, RAMP / Math.max(RAMP, Math.abs(rises)));
      if (!l.firm) continue;
      sole.length = 0;      // the points of his boot that would touch level ground
      for (const [bone, points] of [[joints[2], heel], [joints[3], toes]]) for (const p of points) { t.copy(p).applyMatrix4(bone.matrixWorld); if (t.y - y - own < 0.05) sole.push(t.x, t.z, t.y - own - y + ground); }
      l.part = lerp(l.part, this.stride(l), l.firm);
    }
    const [one, two] = legs.map((l) => l.part);
    let down = 0, up = 0, spare = Infinity;
    legs.forEach((l, i) => {
      const { on, firm, to: ankle } = l, air = l.off - low, part = lerp(1, Math.min(l.part, (1 + (i ? one : two)) / 2), much);      // when one foot has to come in, the other comes half as much
      let by = lerp(firm < 1 ? clamp(ramp(l, part), -RAMP, RAMP) : 0, firm ? clamp(this.lies(l, part), ...STEP) : 0, firm);
      by *= by < 0 ? much * (1 - smoothstep(air, 0.3, 0.6)) : much;      // a foot that is high up does not reach down for the ground
      this.read(l);
      const [h, k, a] = l.at, whole = h.distanceTo(k) + k.distanceTo(a);
      ankle.setFromMatrixPosition(l.joints[2].matrixWorld); ankle.x += on.x * (part - 1); ankle.y += by; ankle.z += on.z * (part - 1);
      to.copy(ankle).applyMatrix4(toRig).sub(h);
      const higher = (stretch) => (to.y + Math.sqrt(Math.max(0, whole * whole * stretch * stretch - to.x * to.x - to.z * to.z))) * tall;      // how much higher his hips can go before that leg is stretched so far
      down = Math.max(down, -higher(0.985)); spare = Math.min(spare, higher(0.97));
      up = Math.max(up, by * 0.8 * (1 - smoothstep(air, 0.02, 0.15)));
    });
    up = Math.min(up, spare);
    if (down > 0 || up > 0) { rig.position.y += Math.max(0, up) - Math.min(down, 0.16); rig.parent.updateMatrixWorld(true); }
    for (const l of legs) { this.read(l); to.copy(l.to).applyMatrix4(toRig); this.fold(l); }
    rig.parent.updateMatrixWorld(true);
  }

  /* A clip with a leap in it leaves his root behind and comes down in a lunge a step or two ahead of that, so what counts is the ground there. His hips go
     as much higher or lower as it is under them, and each foot as it is where that one comes down. Nobody takes a shorter lunge for the ground's sake, as he
     does with his stance. Only a foot that his leg cannot reach from there is dragged in after him, once he has gone as far into his knees as he will.
     In the middle of a leap nobody sees a foot in the edge of a step, but they would see it jump. So it takes a moment to get over one */
  roam(dt) {
    const { rig, legs, slope, roams } = this, { y } = rig.parent.position, tall = rig.scale.y, was = rig.position.y;
    for (const l of legs) l.off = Math.min(this.low(l.joints[2], l.heel), this.low(l.joints[3], l.toes));
    this.settle(Math.min(legs[0].off, legs[1].off));
    const { elements: e } = this.pelvis.matrixWorld, x = e[12], z = e[14], up = slope(x, z) - y;
    const goes = (l, i, part) => {      // where his ankle is with a step that part as long
      const { on, firm, from } = l, ramp = slope(x + on.x * part, z + on.z * part) - y, step = firm && firm * (this.lies(l, part) - ramp), most = CLIMBS * dt;
      l.edge = dt ? clamp(step, roams.edges[i] - most, roams.edges[i] + most) : step; l.sinks = Math.max(0, step - l.edge);
      return l.to.set(on.x * (part - 1), ramp + l.edge, on.z * (part - 1)).add(from);
    };
    let down = 0;
    for (const [i, l] of legs.entries()) {
      const { on, sole, joints, heel, toes } = l, own = l.off - was + rig.position.y;
      on.setFromMatrixPosition(joints[3].matrixWorld); on.x -= x; on.z -= z; l.from.setFromMatrixPosition(joints[2].matrixWorld);
      l.firm = 1 - smoothstep(own, 0.02, 0.1); sole.length = 0;
      for (const [bone, points] of [[joints[2], heel], [joints[3], toes]]) for (const p of points) { t.copy(p).applyMatrix4(bone.matrixWorld); sole.push(t.x, t.z, t.y - own); }
      this.read(l);
      const [h, k, a] = l.at, whole = h.distanceTo(k) + k.distanceTo(a);
      l.most = Math.max(0.985 * whole, h.distanceTo(a));
      to.copy(goes(l, i, 1)).applyMatrix4(toRig).sub(h);
      down = Math.max(down, l.firm * (up - (to.y + Math.sqrt(Math.max(0, l.most * l.most - to.x * to.x - to.z * to.z))) * tall));
    }
    down = Math.min(down, DEEP); roams.sunk = dt ? lerp(roams.sunk, down, 1 - Math.exp(-dt / YIELD)) : down;
    rig.position.y += up - roams.sunk; rig.parent.updateMatrixWorld(true);
    for (const [i, l] of legs.entries()) {
      this.read(l);
      const [h] = l.at, reaches = (part) => to.copy(goes(l, i, part)).applyMatrix4(toRig).distanceTo(h) <= l.most;
      if (!reaches(1)) {
        let part = NEAR;
        for (let most = 1, k = 0; k < 7; k++) { const half = (part + most) / 2; if (reaches(half)) part = half; else most = half; }
        reaches(part);
      }
      roams.edges[i] = l.edge;
      this.fold(l);
    }
    rig.parent.updateMatrixWorld(true);
  }

  /* how long the step of that foot can be, as a part of what it is, before the ground there is further up or down than he would go. The one for
     a foot that stands, which looks for the last place on the stairs that will do */
  stride(l) {
    const far = (part) => { const by = this.lies(l, part); return by < STEP[0] || by > STEP[1]; };
    if (!far(1)) return 1;
    let part = NEAR;
    for (let most = 1, k = 0; k < 6; k++) { const half = (part + most) / 2; if (far(half)) most = half; else part = half; }
    return Math.max(NEAR, part - 0.02);      // not with his toecap right on the edge
  }

  /* how much higher the ground under that boot is than where he stands, if his step were that part as long */
  lies({ on, sole }, part) {
    let most = -Infinity;
    for (let i = 0; i < sole.length; i += 3) most = Math.max(most, this.under(sole[i] + on.x * (part - 1), sole[i + 1] + on.z * (part - 1)) - sole[i + 2]);
    return most;
  }

  /* puts his hips and his feet where push has them */
  reach(dt = 0) {
    const { rig, push } = this, root = rig.parent;
    this.upright.copy(this.pelvis.quaternion); this.leant = true;
    hips.setFromRotationMatrix(m.multiplyMatrices(toRig.copy(rig.matrixWorld).invert(), this.pelvis.parent.matrixWorld));
    this.pelvis.quaternion.premultiply(hips).premultiply(turn.setFromAxisAngle(X, push.lean)).premultiply(hips.invert());
    if (push.free) this.settle(this.lowest());
    else { root.worldToLocal(to.copy(push.hip)); root.worldToLocal(t.copy(this.rest)); rig.position.add(to.sub(t)); }
    root.updateMatrixWorld(true);
    if (push.bears) {
      let down = 0;
      for (const [i, l] of this.legs.entries()) {
        this.read(l);
        const [h, k, a] = l.at, most = (h.distanceTo(k) + k.distanceTo(a)) * EASY;
        t.copy(l.print.ball).applyMatrix4(toRig).add(l.print.ankle).sub(h);
        down = Math.max(down, push.bears[i] * (-t.y - Math.sqrt(Math.max(0, most * most - t.x * t.x - t.z * t.z))));
      }
      down = Math.min(DEEP, down * rig.scale.y);
      push.sunk = push.sunk === null ? down : lerp(push.sunk, down, 1 - Math.exp(-dt / YIELD));
      if (push.sunk > 1e-4) { rig.position.y -= push.sunk; root.updateMatrixWorld(true); }
    }
    root.localToWorld(drift.copy(push.stood ?? this.stood)).sub(push.hip).multiplyScalar(push.aloft ? -1 : 0).setY(0);
    this.legs.forEach((l, i) => {
      const { print, at: [h, k, a], turns } = l, own = push.own?.[i] ?? l.own, hold = push.hold[i], still = push.like ? 1 - push.like[i] : hold;
      this.read(l);
      ankle.lerpVectors(own.ankle, print.ankle, push.like ? still : 1);
      side.copy(X).applyQuaternion(turn.slerpQuaternions(own.foot, print.foot, still)).setY(0).normalize(); tread.set(-side.z, 0, side.x);      // across his foot, and which way his toes point
      turn.setFromAxisAngle(side, push.tip[i]);      // it goes up on them the way it is turned, or one that is turned out would roll over onto its edge
      const over = (stands) => to.applyMatrix4(toRig).add(t.copy(stands).applyQuaternion(turn));   // the ankle, for a ball that is at to
      root.localToWorld(to.copy(own.ball)).add(drift).y += push.lift[i];
      here.copy(over(own.ankle));
      to.copy(print.ball);
      over(ankle).sub(h);
      const whole = h.distanceTo(k) + k.distanceTo(a), far = to.length() / whole;
      // a knee that comes out straight all at once is seen to snap, so the last of the way is given out slowly
      if (push.like && far > 0.92) to.setLength(whole * (0.995 - 0.075 * Math.exp((0.92 - far) / 0.075)));
      to.clampLength(0, whole * 0.995).add(h);
      to.lerpVectors(here, to, hold);
      turns[2].slerpQuaternions(own.foot, print.foot, still).premultiply(turn);
      turns[3].slerpQuaternions(own.toe, print.toe, still).premultiply(turn);
      if (tread.x * (i ? -1 : 1) < 0) tread.x *= 0.5;      // a foot that is turned in does not have to take the knee all the way in with it
      this.fold(l, push.knee, push.over ? tread : null);
      if (push.on < 1) l.joints.forEach((b, i) => b.quaternion.slerp(l.goal[i], 1 - push.on));
    });
    if (push.on < 1 && !push.free) { rig.position.lerp(this.goal, 1 - push.on); this.pelvis.quaternion.slerp(this.upright, 1 - push.on); }
    root.updateMatrixWorld(true);
  }

  /* The next two work in the rig's own space, where nothing is stretched.
     read() finds where a leg's joints are and how they are turned */
  read(l) {
    toRig.copy(this.rig.matrixWorld).invert();
    l.joints.forEach((b, i) => { m.multiplyMatrices(toRig, b.matrixWorld); l.at[i].setFromMatrixPosition(m); l.turns[i].setFromRotationMatrix(m); if (!l.bent) l.was[i].copy(b.quaternion); });
    l.bent = true;
  }

  /* and fold() bends it so that the ankle comes to to. The hip stays where it
     is, so the knee can only be in one place that is still in front. further
     turns it more to the front than the clip has it. toes: which way his foot
     points. With that, the knee goes out over it by as much as the leg is bent
     more than the clip has it, and never in toward the other one */
  fold({ joints, turns, at: [h, k, a] }, further = 0, toes = null) {
    const thigh = h.distanceTo(k), shin = k.distanceTo(a);
    hips.setFromRotationMatrix(m.multiplyMatrices(toRig, joints[0].parent.matrixWorld));
    dir.subVectors(to, h);
    const far = Math.min(thigh + shin - 1e-4, Math.max(Math.abs(thigh - shin) + 1e-4, dir.length()));
    dir.normalize();
    const on = (thigh * thigh + far * far - shin * shin) / (2 * far), out = Math.sqrt(Math.max(0, thigh * thigh - on * on));
    pole.subVectors(k, h);
    if (toes) {
      const was = t.subVectors(a, h).normalize();
      pole.addScaledVector(was, -pole.dot(was)).applyQuaternion(turn.setFromUnitVectors(was, dir));      // his knee as he had it, gone round with the leg
      pole.addScaledVector(toes.addScaledVector(dir, -toes.dot(dir)).normalize(), Math.max(0, out - pole.length()));
    } else pole.addScaledVector(Z, further);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    knee.copy(h).addScaledVector(dir, on).addScaledVector(pole, out);
    turns[0].premultiply(turn.setFromUnitVectors(k.clone().sub(h).normalize(), t.subVectors(knee, h).normalize()));
    turns[1].premultiply(turn.setFromUnitVectors(a.clone().sub(k).normalize(), t.subVectors(to, knee).normalize()));
    joints.forEach((b, i) => b.quaternion.copy(i ? turns[i - 1] : hips).invert().multiply(turns[i]));
  }

  /* lifts a foot out of the floor */
  bend(l) {
    const { joints, heel, toes, turns, at } = l, [, , foot, ball] = joints, { rig } = this;
    let lift = Math.max(0, -this.clear(foot, heel) - l.sinks), flex = 0;
    if (!lift && this.clear(ball, toes) >= -l.sinks) return false;

    this.read(l);

    // the toes first, as far as they go, and the leg takes up what is left
    const tall = rig.scale.y, ground = this.under ? Math.max(...toes.map((p) => { t.copy(p).applyMatrix4(ball.matrixWorld); return this.under(t.x, t.z); })) - l.sinks : this.floor, floor = (ground - rig.matrixWorld.elements[13] - lift) / tall;
    side.copy(l.across).applyQuaternion(turns[3]);
    const clear = (by) => { turn.setFromAxisAngle(side, by).multiply(turns[3]); let y = Infinity; for (const p of toes) y = Math.min(y, t.copy(p).applyQuaternion(turn).y); return y + at[3].y - floor; };
    if (clear(0) < 0) {
      let lo = 0; flex = FLEX;
      if (clear(FLEX) > 0) for (let i = 0; i < 12; i++) { const half = (lo + flex) / 2; if (clear(half) < 0) lo = half; else flex = half; }
      else lift -= clear(FLEX) * tall;
    }

    to.copy(at[2]); to.y += lift / tall;
    turns[3].premultiply(turn.setFromAxisAngle(side, flex));
    this.fold(l);
    return true;
  }

  /* Keeps what one of his hands holds out of the ground, wherever that is higher than where he stands. Whatever he did for it a moment ago he still does,
     and lets go of at his ease, for if he began anew in every picture a weapon would be flung over to his other side as soon as that is the shorter way.
     And unless he is in the middle of a blow he sees a little ahead, and has it up by the time he gets there instead of snatching it up */
  carries(held, dt) {
    const { up, hand } = held, { fallen } = this, slides = this.walks || fallen, rises = dt && this.leans && up.w < 0.9998 && this.erect(held), ahead = dt && !rises && (this.calm || fallen) && this.about;
    here.setFromMatrixPosition(hand.matrixWorld); turn.setFromRotationMatrix(m.extractRotation(hand.matrixWorld));
    if (dt) { held.went.subVectors(here, held.at).divideScalar(dt); held.swung.copy(held.held).invert().premultiply(turn); }
    held.at.copy(here); held.held.copy(turn);
    if (up.w < 1 || held.high || held.lift) {
      const less = dt ? Math.exp(-dt / (rises ? STANDS : this.calm || fallen ? SINKS : DROPS)) : 0, { high, lift } = held, rests = !rises && (fallen || this.calm && !this.walks && this.still === 1), had = dt && rests && up.clone();
      up.slerp(NONE, 1 - less); held.high *= less; held.lift *= less;
      if (up.w > 1 - 1e-6) up.identity(); if (held.high < 1e-3) held.high = 0; if (held.lift < 1e-3) held.lift = 0;
      this.raise(held, up, held.high); if (held.lift) this.elbow(held, held.lift);
      if (had && this.needs(held, CLEAR - 0.001)) {      // someone who stands or lies there can't let go of any of it yet, and stays as he is. Looking for a new way in every picture takes long, and had the shield of a beaten one tremble
        this.raise(held, up.invert().premultiply(had), high - held.high); if (lift > held.lift) this.elbow(held, lift - held.lift);
        up.copy(had); held.high = high; held.lift = lift;
      }
    }
    const does = ({ turn, slide, left }, part = 1) => {
      const by = part < 1 ? Q().slerp(turn, part) : turn;
      this.raise(held, by, slide * part); up.premultiply(by); held.high += slide * part;
      if (left > 0.002) { this.elbow(held, left * part); held.lift += left * part; }
    };
    if (rises) { const need = this.needs(held, CLEAR, this.now(), null, true); if (need) does(need); }
    if (ahead) {
      let most = 0, soon = 0, what = null;
      for (const s of AHEAD) {
        const need = slides ? this.needs(held, CLEAR, this.later(s)) : this.needs(held, CLEAR, this.now(), this.swings(held, s, dt)); if (!need) continue;
        const pace = (2 * Math.acos(Math.min(1, Math.abs(need.turn.w))) + need.slide + need.left * 5) / s;
        if (pace > most) { most = pace; soon = s; what = need; }
      }
      if (what) does(what, Math.min(1, dt / soon));
    }
    for (let k = 0; k < 4; k++) {      // a stretched arm turns his hand a little otherwise than it was told to, so look again
      const need = this.needs(held, k ? CLEAR - 0.001 : CLEAR);
      if (!need) break;
      does(need);
    }
  }

  /* the lowest point of his weapon, in the world */
  end() {
    const low = V(0, Infinity, 0);
    for (const [o, few] of this.holds[0].parts) for (const p of few) { t.copy(p).applyMatrix4(o.matrixWorld); if (t.y < low.y) low.copy(t); }
    return low;
  }

  /* where what he holds will have got to in so many seconds, if his hand goes on as it does, as a way for all of it */
  swings({ went, swung, at }, s, dt) {
    const { x, y, z, w } = swung, sine = Math.hypot(x, y, z), angle = clamp(2 * Math.atan2(sine, Math.abs(w)) / dt * s, 0, 0.8), by = V(0, 0, 0).copy(went).multiplyScalar(s).clampLength(0, 0.3).add(at);
    turn.setFromAxisAngle(side.set(x, y, z).multiplyScalar(Math.sign(w) / Math.max(1e-9, sine)), sine > 1e-6 ? angle : 0);
    return new THREE.Matrix4().makeRotationFromQuaternion(turn).setPosition(by).multiply(m.makeTranslation(-at.x, -at.y, -at.z));
  }

  /* the ground as he will have it in so many seconds, if he goes on like this: where it is seen from him by then, and how high above him */
  later(s) {
    const { about, floor, pace } = this, { x, z } = this.rig.parent.position, by = this.veers / TURNS * (1 - Math.exp(-TURNS * s)), c = Math.cos(by), n = Math.sin(by), X = x + pace.x * s, Z = z + pace.z * s, up = this.slope(X, Z) - floor;
    return (a, b, pole, high) => { const e = X + (a - x) * c + (b - z) * n, f = Z + (b - z) * c - (a - x) * n; return high > floor && high + up > about.top(e, f) ? floor : Math.max(floor, about.cloth(e, f) - up); };
  }

  /* and as it is. high: how high above it the point is that this is about. If that is higher than any of the ground there, it is no matter how high that is */
  now() {
    const { about, floor, leans, still } = this;
    if (!about) return () => floor;
    const steps = (x, z) => Math.max(about.steps(x, z), about.steps(x + EDGE, z + EDGE), about.steps(x - EDGE, z - EDGE), about.steps(x + EDGE, z - EDGE), about.steps(x - EDGE, z + EDGE));      // the edge of a step can come up between two of the points that are looked at
    if (leans) return (x, z, pole, high) => (high > about.top(x, z) ? high - 1 : steps(x, z));
    /* What swings to and fro goes by the edges of a stair's steps, or it would leap at each of them. A pole that stands there goes by the step it is on */
    return (x, z, pole, high) => (high > floor && high > about.top(x, z) ? floor : Math.max(floor, !pole || !still ? about.cloth(x, z) : still === 1 ? steps(x, z) : lerp(about.cloth(x, z), steps(x, z), still)));
  }

  /* What he would have to do for all of what he holds to be so far clear of the ground, or null if it is. A pole that he has upright goes up through his
     fist, slide metres. Anything else, and what is left of that, is lifted at the wrist: turn, in the rig's space. way: how it goes until then, see swings() */
  needs({ hand, parts, of, pole, up: has }, least, ground = this.now(), way = null, slips = false) {
    const { rig, about } = this, find = { turn: Q(), slide: 0, left: 0 };
    let short = -Infinity;      // how much too low the worst of its points is
    const look = (which) => { for (const part of parts) for (const p of part[which]) { t.copy(p).applyMatrix4(part[0].matrixWorld); if (way) t.applyMatrix4(way); short = Math.max(short, ground(t.x, t.z, pole, t.y - least) + least - t.y); } };
    if (!about) { look(1); if (short <= -FEW) return null; }
    look(2);
    if (short <= 0) return null;
    short += CLEAR - least;

    let rises = 0;
    if (pole) {
      const { elements: e } = of.matrixWorld, up = e[5] / Math.hypot(e[4], e[5], e[6]), share = slips ? 1 : smoothstep(up, ...LEANS);
      if (share) {
        const { elements: f } = hand.matrixWorld, { x, y, z } = to.copy(Y).applyQuaternion(of.quaternion);
        rises = short * share; find.slide = rises / (f[1] * x + f[5] * y + f[9] * z);
        if (share === 1) return find;
      }
    }

    const points = [], [h] = this.legs[0].at, high = (y) => (CLEAR + y - rises - rig.matrixWorld.elements[13]) / rig.scale.y;
    toRig.copy(rig.matrixWorld).invert(); if (way) toRig.multiply(way);
    h.setFromMatrixPosition(m.multiplyMatrices(toRig, hand.matrixWorld));
    for (const [o, , all] of parts) { m.multiplyMatrices(toRig, o.matrixWorld); for (const p of all) points.push(p.clone().applyMatrix4(m).sub(h)); }
    /* By the shortest way: straight up where that is level, and away from it where it is a slope. Lifting one point can put another lowest, so go round
       again. If the ground is as high at either end of a long haft there is no end to that, and the best of it will have to do */
    const wants = (x, z, y) => { t.set(h.x + x, h.y + (y ?? 0), h.z + z).applyMatrix4(rig.matrixWorld); return high(ground(t.x, t.z, pole, y === undefined ? undefined : t.y - rises - CLEAR)) - h.y; }, whole = Q();
    let deep = Infinity;
    for (let k = 0; k < ROUNDS; k++) {
      let p = null, most = -Infinity;
      for (const q of points) { const w = wants(q.x, q.z, q.y) - q.y; if (w > most) { p = q; most = w; } }
      const left = Math.max(0, most * rig.scale.y), cost = left + TWIST * 2 * Math.acos(Math.min(1, Math.abs(turn.multiplyQuaternions(whole, has).w)));
      if (cost < deep) { deep = cost; find.turn.copy(whole); find.left = left; }
      if (most < 1e-4 || k === ROUNDS - 1) break;
      dir.set(wants(p.x - WIDE, p.z) - wants(p.x + WIDE, p.z), 2 * WIDE, wants(p.x, p.z - WIDE) - wants(p.x, p.z + WIDE));
      const steep = 2 * WIDE / dir.length(), l = p.length(), is = p.dot(dir.normalize());
      turn.setFromAxisAngle(side.crossVectors(p, dir).normalize(), Math.asin(clamp((is + most * steep) / l, -1, 1)) - Math.asin(clamp(is / l, -1, 1)));
      for (const q of points) q.applyQuaternion(turn);
      whole.premultiply(turn);
    }
    return find;
  }

  /* and does it */
  raise(held, by, slide) {
    const { hand, of } = held;
    if (slide) { if (!held.slid) held.along.copy(Y).applyQuaternion(of.quaternion); of.position.addScaledVector(held.along, slide); held.slid += slide; }
    if (by.w < 1) {
      const arm = Q().setFromRotationMatrix(m.multiplyMatrices(toRig.copy(this.rig.matrixWorld).invert(), hand.parent.matrixWorld));
      if (!held.turned) held.was.copy(hand.quaternion);
      held.turned = true;
      hand.quaternion.premultiply(arm.clone().invert().multiply(by).multiply(arm));
    }
    hand.updateMatrixWorld(true);
  }

  /* whether what he leans on would stand upright, if it were not turned to keep it out of the ground on its way there. Then he sets it up again, and it goes through his fist as far as it has to */
  erect({ of, pole }) { const { elements: e } = of.matrixWorld; return pole && e[5] > LEANS[1] * Math.hypot(e[4], e[5], e[6]); }

  /* If no turn of his wrist will do, as for a shield under someone who lies there, or a haft with high ground at either end, his forearm comes up as well, so
     many metres at the wrist. His hand stays turned the way it is */
  elbow(held, by) {
    const { hand, arm } = held;
    toRig.copy(this.rig.matrixWorld).invert();
    const upper = Q().setFromRotationMatrix(m.multiplyMatrices(toRig, arm.parent.matrixWorld)), fore = Q().setFromRotationMatrix(m.multiplyMatrices(toRig, arm.matrixWorld));
    t.setFromMatrixPosition(m); to.setFromMatrixPosition(m.multiplyMatrices(toRig, hand.matrixWorld)).sub(t);
    const l = to.length(), now = Q().setFromRotationMatrix(m);
    side.set(-to.z, 0, to.x).normalize(); turn.setFromAxisAngle(side, Math.asin(clamp((to.y + by / this.rig.scale.y) / l, -1, 1)) - Math.asin(clamp(to.y / l, -1, 1)));
    if (!held.turned) held.was.copy(hand.quaternion); if (!held.bent) held.had.copy(arm.quaternion);
    held.turned = held.bent = true;
    fore.premultiply(turn); arm.quaternion.copy(upper.invert().multiply(fore)); hand.quaternion.copy(fore.invert().multiply(now));
    arm.updateMatrixWorld(true);
  }
}
