/* The moment before a critical blow, as a picture: how each of them holds himself, and where the camera is. There are two of every one, because
   nobody is the same from both sides: whoever strikes from the left of the picture has his right arm towards us, and whoever strikes from the
   right has his left.

   The camera is close, with a wide lens, so that what he holds out to us is large and the rest of him falls away behind it. From further off, with
   a long one, it would all lie flat on the picture.

   lens: how far round him to our side it is, in radians, from where the enemy stands, how far off and how far over his eyes, in metres. sweep: how much
     further round it is while the weapon comes up. fov, roll as ever, roll being to the side of the enemy. aim: what it looks at, from the middle of his head: so far to the side of the enemy, and up,
     and the first of these again for a tall window, if it has to be another one there
   chest: how far his chest is turned to us from the enemy, how far he bends forward, how far over to his right, radians. Without it he keeps the one he has
   head: the same for his face: how far it is turned to us, how far it is bowed, and how far it leans over to the enemy's side
   l, r: his arms, as in Fighter.hold(), but every direction is as the picture has it: [to the side the enemy is on, up, towards us].
     fingers is for the empty hand, where they point if that is not on from his forearm. choke: how much further up he has hold of his weapon, in
     metres: a spear is so long that its head would be out of the picture. Whoever draws a bow meanwhile has no arms here
   from: where his arms come from, the same way, if they are not to come from where they were: a long weapon would go through him on its way
   open: which hand is empty and how its fingers lie, as in fingers() in robes.js, if not as his stance has them
   glint: where on his weapon the light catches it, clear of his face: how far up it, and how far out to the edge, metres */
import * as THREE from "three";
import { inkShared } from "../../remake/ink.js";
import { fingers } from "../../remake/robes.js";

const UP = new THREE.Vector3(0, 1, 0), { lerp } = THREE.MathUtils;
const MOON = inkShared.uMoonCol.value.clone(), BOLT = new THREE.Color();
/* how bright the lightning is, so many seconds after it has struck: it flares up three times. The same as in fx.js, where it is drawn */
const flares = (t) => Math.max(...[[0, 9], [0.2, 11], [0.4, 7]].map(([from, fades]) => (t < from ? 0 : Math.exp(-(t - from) * fades))));

export const CLOSE = {
  // left: his blade comes up past us at the enemy. right: it is drawn back over his left shoulder, and he looks out over his arm
  kaelen: {
    left: {
      lens: [0.72, 0.88, -0.1], fov: 38, roll: 0.1, aim: [0.07, -0.05], chest: [0.75, 0.12, 0], head: [0.28, 0.02, 0.06], glint: [0.53, 0],
      r: { upper: [-0.7, 0, 0.6], fore: [0.7, 0.1, 0.5], blade: [0.65, 0.42, 0.55], edge: [0.5, -0.6, 0.6] },
      l: { upper: [0.4, -0.9, 0], fore: [0.3, -0.3, 0.9], thumb: [0, 1, 0] },
    },
    right: {
      lens: [0.72, 0.88, -0.08], fov: 38, roll: 0.1, aim: [-0.12, -0.06], chest: [0.75, 0.12, 0], head: [0.25, 0.03, 0.08], glint: [0.36, 0],
      r: { upper: [0.1, -0.25, 0.95], fore: [-0.85, 0.55, 0.25], blade: [-0.5, 0.8, 0.05], edge: [-0.8, -0.5, 0.2] },
      l: { upper: [-0.4, -0.9, 0], fore: [0.3, -0.3, 0.9], thumb: [0, 1, 0] },
    },
  },
  // left: he looks at us past the blade of his axe, which is by the lens. right: he has it up over his horns, and reaches out for the enemy with the other hand
  garrick: {
    left: {
      lens: [0.72, 1.12, -0.2], fov: 40, roll: 0.1, aim: [0.1, -0.02], chest: [0.75, 0.1, 0], head: [0.35, 0.05, 0.05], glint: [0.7, 0.15],
      r: { upper: [-0.75, -0.35, 0.35], fore: [0.3, 0, 0.8], blade: [0.86, -0.1, 0.4], edge: [-0.1, 0.95, 0.12], choke: -0.04 },
      l: { upper: [0.8, -0.6, 0], fore: [0.3, -0.6, 0.7], thumb: [0, 0.6, 0.8] },
    },
    right: {
      lens: [0.72, 1.05, -0.28], fov: 44, roll: 0.1, aim: [0.04, 0.07], chest: [0.6, 0.1, 0], head: [0.35, 0.05, 0.05], glint: [0.7, -0.22], open: ["l", [-0.05, 0.55, 0.55], [-0.05, 0.12, 0.28], 0.36],
      r: { upper: [0.6, 0.34, 0.48], fore: [-0.3, 0.8, 0.08], blade: [-0.85, 0, -0.32], edge: [0.1, 0.9, 0.1] },
      l: { upper: [0.3, -0.5, 0.78], fore: [0.58, 0.35, 0.72], thumb: [0.25, 0.9, -0.15], fingers: [0.42, 0.82, 0.35] },
      from: { r: { upper: [0.7, 0.25, 0.5], blade: [-0.75, 0.4, 0.05], edge: [0.3, 0.8, 0.1] }, l: { upper: [-0.2, -0.95, 0.3], fore: [0.3, -0.4, 0.8] } },
    },
  },
  // left: his lance level under his chin, and the head of it by the lens. right: up behind his shield, with the lance drawn back to his ear
  bram: {
    left: {
      lens: [0.72, 1.2, -0.15], fov: 38, roll: 0.1, aim: [0.1, -0.03], chest: [0.7, 0.1, 0], head: [0.3, 0.03, 0.05], glint: [0.97, 0],
      r: { upper: [-0.75, -0.6, -0.45], fore: [0.3, 0.1, 0.75], blade: [0.58, 0.26, 0.74], edge: [-0.3, -0.5, 0.6], choke: 0.22 },
      l: { upper: [0.6, -0.8, 0.2], fore: [0.7, -0.1, 0.5], thumb: [0.1, 0.85, 0.5] },
    },
    right: {
      lens: [0.6, 1.3, -0.14], fov: 38, roll: 0.1, aim: [0.2, -0.02], chest: [0.6, 0.1, 0], head: [0.3, 0.03, 0.05], glint: [0.95, 0],
      r: { upper: [0.5, 0, -0.4], fore: [-0.2, 0.7, 0.6], blade: [0.7, -0.25, 0.6], edge: [-0.59, 0.21, 0.78], choke: 0.72 },
      l: { upper: [-0.5, -0.9, 0.3], fore: [0.5, -0.5, 0.6], thumb: [0.55, 0.75, 0] },
      from: { r: { upper: [0.9, -0.2, 0.2], fore: [0.2, 0.55, 0.75], blade: [0.75, -0.05, 0.6] }, l: { upper: [-0.4, -0.95, 0.1], fore: [0.5, -0.8, 0.5] } },
    },
  },
  // left: both hands on the haft and the head of it to us. right: wound up over his left shoulder
  doran: {
    left: {
      lens: [0.72, 0.95, -0.1], fov: 40, roll: 0.1, aim: [0.15, -0.04], chest: [0.7, 0.1, 0], head: [0.3, 0.03, 0.05], glint: [0.46, 0.17],
      r: { upper: [-0.6, -0.7, 0.3], fore: [0.5, 0.15, 0.7], blade: [0.66, 0.42, 0.62], edge: [0.5, -0.6, 0.4] },
      l: { upper: [0.5, -0.7, 0.4], fore: [-0.3, 0.2, 0.8], thumb: [0, 1, 0], haft: 0.22 },
    },
    right: {
      lens: [0.72, 0.95, -0.1], fov: 40, roll: 0.1, aim: [-0.17, -0.03], chest: [0.7, 0.1, 0], head: [0.28, 0.03, 0.06], glint: [0.46, 0.17],
      r: { upper: [0.25, -0.4, 0.8], fore: [-0.75, 0.5, 0.3], blade: [-0.7, 0.45, 0.05], edge: [-0.5, -0.8, 0.3] },
      l: { upper: [-0.4, -0.8, 0.4], fore: [0.5, 0, 0.8], thumb: [0, 1, 0], haft: -0.2 },
    },
  },
  // left: the length of his sword across the picture, from the hilt down. right: drawn back to his ear for a thrust, and his other hand held out under it
  mercenary: {
    left: {
      lens: [0.72, 0.95, -0.1], fov: 40, roll: 0.1, aim: [-0.08, -0.03], chest: [0.6, 0.1, 0], head: [0.3, 0, 0.05], glint: [0.35, 0],
      r: { upper: [-0.75, -0.3, 0.3], fore: [0.5, 0.35, 0.6], blade: [0.82, -0.22, 0.5], edge: [-0.12, 0.82, 0.55] },
      l: { upper: [0.5, -0.7, 0.2], fore: [0.4, 0, 0.8], thumb: [0, 1, 0] },
    },
    right: {
      lens: [0.72, 0.95, -0.1], fov: 40, roll: 0.1, aim: [0.2, -0.05], chest: [0.6, 0.1, 0], head: [0.3, 0, 0.05], glint: [0.22, 0], open: ["l", [0.12, 0.22, 0.15], [0.1, 0.1, 0.1], 0.13],
      r: { upper: [0.6, -0.1, -0.4], fore: [-0.2, 0.8, 0.5], blade: [0.72, -0.12, 0.62], edge: [0.2, 0.9, 0.3] },
      l: { upper: [0.7, -0.4, 0.55], fore: [0.7, 0.2, 0.6], thumb: [-0.4, 0.8, 0.4] },
    },
  },
  // left: his spear goes by us, and he shouts after it. right: over the rim of his shield
  soldier: {
    left: {
      lens: [0.72, 1.15, -0.2], fov: 39, roll: 0.1, aim: [0.12, 0], chest: [0.7, 0.1, 0], head: [0.3, -0.02, 0.05], glint: [0.95, 0],
      r: { upper: [-0.8, -0.4, -0.4], fore: [0.1, 0, 0.9], blade: [0.66, 0.2, 0.68], edge: [-0.3, -0.3, 0.8], choke: 0.25 },
      l: { upper: [0.6, -0.8, 0.1], fore: [0.7, 0, 0.4], thumb: [0.1, 0.9, 0.35] },
    },
    right: {
      lens: [0.6, 1.2, -0.14], fov: 39, roll: 0.1, aim: [0.18, -0.02], chest: [0.6, 0.12, 0], head: [0.3, 0, 0.05], glint: [0.95, 0],
      r: { upper: [0.5, 0, -0.4], fore: [-0.2, 0.7, 0.6], blade: [0.7, -0.25, 0.6], edge: [-0.59, 0.21, 0.78], choke: 0.6 },
      l: { upper: [-0.2, -0.9, 0.4], fore: [0.8, -0.1, 0.5], thumb: [0.2, 0.95, -0.1] },
      from: { r: { upper: [0.9, -0.2, 0.2], fore: [0.2, 0.55, 0.75], blade: [0.75, -0.05, 0.6] }, l: { upper: [-0.2, -0.95, 0.2], fore: [0.8, -0.5, 0.4] } },
    },
  },
  // left: his axe over his bald head, and a hand out to get hold of someone. right: the axe beside his face, coming at us, and that hand like a claw
  brigand: {
    left: {
      lens: [0.72, 1.05, -0.2], fov: 42, roll: 0.12, aim: [0.04, 0.07], chest: [0.7, 0.25, 0], head: [0.4, 0, 0.08], glint: [0.45, 0.14],
      r: { upper: [-0.7, 0.1, 0.4], fore: [0.3, 0.85, 0.1], blade: [0.8, 0.1, -0.1], edge: [-0.2, 0.9, -0.3] },
      l: { upper: [0.5, -0.4, 0.75], fore: [0.15, 0.25, 1], thumb: [-0.5, 0.8, 0] },
    },
    right: {
      lens: [0.72, 1.03, -0.18], fov: 42, roll: 0.12, aim: [0.16, 0], chest: [0.7, 0.25, 0], head: [0.4, 0, 0.08], glint: [0.45, 0.14], open: ["l", [0.05, 0.6, 0.5], [0, 0.2, 0.3], 0.2],
      r: { upper: [0.2, -0.9, 0], fore: [0.25, 0.7, 0.6], blade: [0.12, 0.85, 0.45], edge: [0.97, -0.15, -0.1], choke: 0.2 },
      l: { upper: [0, -0.7, 0.7], fore: [0.4, 0.05, 0.9], thumb: [0.2, 0.95, 0] },
    },
  },
  // from over him, for he goes at them bent low and looks up through his hair. left: his axe is between him and us. right: his other hand is
  brigand2: {
    left: {
      lens: [0.72, 0.95, 0.32], fov: 44, roll: 0.12, aim: [0.06, -0.14], chest: [0.7, 0.4, 0], head: [0.4, -0.22, 0.08], glint: [0.56, 0.1],
      r: { upper: [-0.5, -0.7, 0.3], fore: [0.5, 0.3, 0.7], blade: [0.75, 0.45, 0.35], edge: [0.5, -0.7, 0.4] },
      l: { upper: [0.7, -0.6, 0.1], fore: [0.4, -0.2, 0.8], thumb: [-0.5, 0.8, 0] },
    },
    right: {
      lens: [0.72, 1.05, 0.3], fov: 42, roll: 0.12, aim: [0.17, 0], chest: [0.7, 0.4, 0], head: [0.4, -0.22, 0.08], glint: [0.56, 0.1],
      r: { upper: [0.3, -0.8, 0.3], fore: [0.1, 0.3, 0.85], blade: [-0.15, 0.94, 0.15], edge: [0.87, 0.05, 0.4] },
      l: { upper: [-0.2, -0.5, 0.8], fore: [0.3, 0.5, 0.8], thumb: [0.5, 0.6, 0] },
    },
  },
  // she has the arrow on us, or nearly, with the point of it by the lens
  nessa: {
    left: { lens: [0.29, 0.92, 0.06], fov: 38, roll: 0.14, aim: [0.07, -0.03], head: [0.28, 0, -0.08] },
    right: { lens: [0.28, 1.1, 0.12], sweep: 0.55, fov: 36, roll: 0.1, aim: [0.08, -0.03], head: [0.02, 0.02, 0.05] },
  },
  // left: nothing but his eyes over the hand on the string. right: down the whole length of his arm
  sniper: {
    left: { lens: [0.8, 0.72, 0], fov: 34, roll: 0.1, aim: [0.03, 0], head: [0.02, 0.02, 0.05] },
    right: { lens: [0.36, 1, 0.14], sweep: 0.5, fov: 40, roll: 0.1, aim: [0.12, -0.02], head: [0.02, 0.02, 0.05] },
  },
  // the fire in her right hand and the branch in her left. It is behind her on the one side, and before her on the other
  ilya: {
    left: {
      lens: [0.72, 0.95, -0.12], fov: 38, roll: 0.12, aim: [0.04, -0.03, -0.11], chest: [0.6, 0.1, 0], head: [0.32, 0.02, 0.06], glint: [0.62, 0],
      r: { upper: [-0.2, -0.5, 0.8], fore: [0.1, 0.4, 0.9], thumb: [-0.8, 0.5, 0], fingers: [0.1, 0.9, 0.4] },
      l: { upper: [0.7, -0.3, 0.4], fore: [0.2, 0.8, 0.5], blade: [0.35, 0.9, 0.2], edge: [0, -0.1, 0.95], choke: 0.3 },
    },
    right: {
      lens: [0.72, 0.95, -0.12], fov: 38, roll: 0.12, aim: [-0.05, -0.02, 0.1], chest: [0.6, 0.1, 0], head: [0.32, 0.02, 0.06], glint: [0.62, 0],
      r: { upper: [0.3, -0.6, 0.6], fore: [0.2, 0.3, 0.9], thumb: [0.8, 0.4, 0], fingers: [0.1, 0.8, 0.5] },
      l: { upper: [-0.6, -0.5, 0.5], fore: [-0.2, 0.8, 0.5], blade: [0.3, 0.9, 0.2], edge: [0, -0.1, 0.95], choke: 0.35 },
    },
  },
};

/* for someone who has not been given any */
const PLAIN = { lens: [0.72, 0.95, -0.1], fov: 38, roll: 0.1, aim: [0.06, -0.03], head: [0.3, 0.02, 0.05] };

export class Closeup {
  /* line: the way from him to the enemy. right: whether that is to the right of the picture, 1, or to the left of it, -1 */
  constructor(line, A, cam, right) {
    Object.assign(this, { line, cam, right, f: A.fighter, L: CLOSE[A.key]?.[right > 0 ? "left" : "right"] ?? PLAIN, head: new THREE.Vector3(), up: 0, more: 0, mine: null });
    const { f, L } = this, at = (n) => f.point(n, new THREE.Vector3()), across = at("upperarm_l").sub(at("upperarm_r"));
    this.stood = Math.atan2(-across.z, across.x);      // the way his chest faces by itself
    this.held = f.weapon.position.clone();
    if (L.open) { const rest = {}; f.kit.ranger_m.scene.traverse((o) => { if (o.isBone) rest[o.name] = o; }); this.open = fingers(rest, ...L.open); }
    f.weapon.position.addScaledVector(f.along, -(L.r?.choke ?? L.l?.choke ?? 0));
    f.posing = this;
    this.pose();
    this.still();
    f.point("Head", this.head);
  }
  /* he is all at once somewhere else, and what hangs on him with him */
  still() { this.f.step(0); this.f.settle(true); }
  /* a direction as the picture has it, in the world. round: from how much further round to our side */
  way([a, u, b], round = 0) { const { line: { x }, cam: { toward }, L: { lens: [turn] } } = this, s = Math.sin(turn + round), c = Math.cos(turn + round); return new THREE.Vector3().addScaledVector(x, a * s + b * c).addScaledVector(toward, b * s - a * c).addScaledVector(UP, u); }
  /* so far round from the enemy to us */
  yaw(turn) { const { x } = this.line, t = this.cam.toward; return Math.atan2(x.x * Math.cos(turn) + t.x * Math.sin(turn), x.z * Math.cos(turn) + t.z * Math.sin(turn)); }
  /* up: how far he has got with his arms. more: how far he has leaned into it since then. Without either, as he was last, for a move of his that is under way
     has him in poses of its own every frame, and this has to come after that */
  pose(up = this.up, more = this.more) {
    const { f, L } = this, [look, bowed, tilt] = L.head, on = L.from ? 1 : 0.2 + 0.8 * up;      // some of the way there already, for this begins with a cut
    this.up = up; this.more = more;
    f.regard = [bowed, this.yaw(look), -tilt * this.right];
    if (L.chest) {
      const [turn, lean, side] = L.chest, by = Math.atan2(Math.sin(this.yaw(turn) - this.stood), Math.cos(this.yaw(turn) - this.stood)), ahead = lean + 0.07 * more;
      f.flex = { pelvis: [0, by / 2, 0], spine_01: [ahead / 2, 0, side / 2], spine_02: [0, by / 2, 0], spine_03: [ahead / 2, 0, side / 2] };
    }
    if (this.open) f.open = { to: this.open, on };
    if (!L.r) return;
    if (f.pose !== this.mine) this.theirs = f.pose;
    f.pose = this.mine = { on, twist: 0, l: this.arm("l", up), r: this.arm("r", up) };
    for (const s of ["l", "r"]) if (L[s].fingers) f.flex[`hand_${s}`] = this.bent(L[s].fore, L[s].fingers, on);
  }
  /* an arm as hold() wants it: out to that side, up, ahead */
  arm(s, up) {
    const { line, L } = this, from = L.from?.[s];
    return Object.fromEntries(Object.entries(L[s]).map(([n, v]) => {
      if (!Array.isArray(v)) return [n, v];
      const w = this.way(from?.[n] ? v.map((x, i) => from[n][i] + (x - from[n][i]) * up) : v);
      return [n, [w.dot(line.z) * (s === "r" ? 1 : -1), w.y, w.dot(line.x)]];
    }));
  }
  /* what it takes to bend a hand from one way to another, for Fighter.flex */
  bent(from, to, on) {
    const { line } = this, a = this.way(from).normalize(), b = this.way(to).normalize(), axis = a.clone().cross(b), by = Math.atan2(axis.length(), a.dot(b)) * on;
    axis.normalize().multiplyScalar(by);
    return [-axis.dot(line.z), axis.y, axis.dot(line.x)];
  }
  /* out, up, wide, roll, round: how much further off it is than the picture is meant to be, higher, wider, rolled and round to our side. down: how much lower it is aimed.
     nears: how far it has closed in on his face by then, from 0 to 1, for in the end that is what this is about, and not what he holds.
     In a tall window, where there is so much less to either side of him, it takes in more, with his head in the middle of it and further up */
  shot({ out = 0, up = 0, down = 0, wide = 0, roll = 0, round = 0, nears = 0 } = {}) {
    const { L, head, cam: { narrow = 0 } } = this, [, far, high] = L.lens, [ax, ay, slim = 0.75 * ax] = L.aim, off = lerp(1, 0.8, nears);
    return { pos: head.clone().add(this.way([0, high + up, far + out], round)), at: head.clone().add(this.way([lerp(ax, slim, narrow) * off, ay * off - down - 0.1 * narrow, 0], round)), fov: L.fov * lerp(1, 1.45, narrow) * lerp(1, 0.9, nears) + wide, roll: (L.roll + roll) * this.right };
  }
  /* where the light catches his weapon, and which way that runs there */
  glint() { const { f, L: { glint: [up, out] } } = this; return [0, 0.3].map((far) => f.blade.localToWorld(new THREE.Vector3(0, up + far, out))); }
  /* the lightning is behind him, and runs along his edges as the moon does otherwise */
  lit(color, t) { inkShared.uMoonCol.value.copy(MOON).add(BOLT.set(color).multiplyScalar(1 + 5 * flares(t))); }
  /* and he is let go of again */
  release() {
    const { f, L } = this;
    f.posing = f.regard = f.open = null;
    if (L.chest) f.flex = null;
    if (L.r) f.pose = this.theirs;
    f.weapon.position.copy(this.held);
    this.still();
    inkShared.uMoonCol.value.copy(MOON);
  }
}
