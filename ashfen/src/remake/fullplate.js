/* Kaelen's harness, head to foot, after his character sheet: blue steel
   with thick gold edges, a keeled breastplate over a pointed waist plate,
   winged shoulders, and plates down both arms and legs.

   Built in the figure's own space in its bind pose, like everything in
   armour.js. Only the left side is modelled. The right is its reflection. */

import * as THREE from "three";
import { moulded, plate, collar } from "./armour.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mid = (u) => Math.abs(u * 2 - 1);                         // 0 at the middle of a plate, 1 at its sides
const bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/* a plate round an upright axis, from a radius instead of from the body.
   x and z may be functions of v, for a limb that leans */
const turned = ({ x = 0, z = 0, from, to, top, bottom, r, squash = 1 }) => (u, v) => {
  const th = from + (to - from) * u, R = r(u, v, th), y = mix(top(u), bottom(u), v);
  return V((x.call ? x(v) : x) + Math.sin(th) * R, y, (z.call ? z(v) : z) + Math.cos(th) * R * squash);
};

/* the arm sticks straight out sideways in the bind pose. This stands it up,
   shoulder at the origin and hand below, with +z the side that faces out
   when the arm hangs and +x the side the elbow points to. */
const armFrame = new THREE.Matrix4().makeBasis(V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0)).setPosition(0.192, 1.455, -0.068);
export const COLLAR = { y: 1.478, z: -0.006, h: 0.118 };   // where the collar stands, and how high
const ELBOW = -0.251, WRIST = -0.491;

/* the winged shoulder: a saddle over the joint whose front hangs down over
   the chest, with its outer edge drawn up and out into a point */
const wing = (u, v) => {
  const th = (u - 0.5) * 2.9, front = th < 0, point = Math.pow(Math.max(0, Math.cos(th)), 5);
  const hang = Math.sin(Math.min(1, 0.18 + v * 0.95) * Math.PI);
  const x = 0.07 + 0.012 * Math.abs(th) + v * (0.15 + 0.135 * point);
  const over = 1.568 - 0.03 * v + 0.044 * point * Math.pow(v, 4);
  const drop = (0.115 + 0.105 * hang) * (front ? 1.12 : 0.92) + 0.006 * Math.sin(v * 17) * Math.pow(Math.abs(th) / 1.45, 6);
  const deep = front ? 0.128 + 0.082 * hang : 0.095 + 0.05 * hang;
  return V(x, over - drop * (1 - Math.cos(th * 0.86)) * 1.2, -0.052 - Math.sin(th) * deep);
};

/* the foot: one surface from the heel to the toe, stepped into lames. a
   and b are how far along it a piece runs, so the toe can bend. */
const sabaton = (a, b) => (u, v) => {
  const t = mix(a, b, v), th = (u - 0.5) * Math.PI * 1.04, z = mix(-0.142, 0.205, t);
  const heel = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 1 - t / 0.16), 2)));
  const wide = 0.053 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.6) / 0.4), 2.2))) * heel;
  const shut = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.9) / 0.1), 3)));      // closed at the toe, or one could look in there
  const high = mix(0.118, 0.045, ease(0.22, 0.8, t)) * mix(1, 0.4, ease(0.78, 1, t)) * mix(0.7, 1, heel) * shut;
  const step = 0.006 * ((t * 9) % 1) * ease(0.25, 0.4, t);
  return V(0.091 + Math.sin(th) * (wide + step), Math.max(0.002 + 0.05 * Math.min(u, 1 - u) * ease(0.86, 0.94, t) * shut, Math.cos(th) * (high + step)), z);
};

/* the gauntlet: three lames over the back of the hand, and one plate to
   each joint of each finger. The palm stays leather. */
function gauntlet(p, m, bones) {
  const at = (n) => bones[n].getWorldPosition(new THREE.Vector3());
  // slim: how much narrower it is at the far end of the joint
  const finger = (bone, a, b, r, up, slim = 0.16) => {
    const d = b.clone().sub(a), side = d.clone().normalize().cross(up).normalize(), top = side.clone().cross(d).normalize();
    p(bone.slice(0, -1), (u, v) => {
      const th = (0.5 - u) * 3.5, R = r * (1.12 - slim * v);
      return a.clone().addScaledVector(d, mix(-0.12, 1, v)).addScaledVector(top, Math.cos(th) * R).addScaledVector(side, Math.sin(th) * R);
    }, m.steel, m.edge, { edge: "none", nu: 8, nv: 3, thick: 0.002 });
  };
  for (const [name, r] of [["index", 0.0125], ["middle", 0.0128], ["ring", 0.0122], ["pinky", 0.011], ["thumb", 0.0145]]) {
    const j = ["01", "02", "03", "04_leaf"].map((k) => at(`${name}_${k}_l`)), up = name === "thumb" ? V(0.3, 1, 0.5) : V(0, 1, 0);
    for (let k = 0; k < 3; k++) if (name === "thumb" && !k) finger("thumb_01_l", j[0], j[1], 0.0255, up, 0.3);      // the ball of the thumb is that much thicker
    else finger(`${name}_0${k + 1}_l`, j[k], j[k + 1], r - k * 0.0008, up);
  }
  const wrist = at("hand_l"), first = at("index_01_l"), last = at("pinky_01_l");
  p("hand_", (u, v) => {
    // out and up on the side of the thumb, or the ball of that comes through when he makes a fist
    const thumb = Math.pow(1 - u, 4) * bump(v - 0.3, 0.32), over = Math.cos((u - 0.5) * 2.9), z = mix(first.z + 0.016, last.z - 0.014, u), step = 0.004 * ((v * 2.999) % 1);
    return V(mix(wrist.x - 0.012, mix(first.x, last.x, u) + 0.006, v), wrist.y - 0.008 + (0.03 + step) * Math.sqrt(Math.max(0, over)) + 0.011 * thumb + 0.003 * (1 - v), mix(mix(wrist.z, z, 0.72), z, v) + 0.012 * thumb);
  }, m.steel, m.edge, { edge: "foot", bead: 0.0026, nu: 18, nv: 18, thick: 0.003 });
}

/* what is made once and goes on both sides of him, as [bone, piece] */
const mirrored = (both) => both.flatMap(([bone, g]) => {
  const r = new THREE.Group();
  r.scale.x = -1;
  r.add(g.clone());
  return [[bone + "l", g], [bone + "r", r]];
});

/* only his hands, for a harness that is made elsewhere */
export function gauntlets(m, bones) {
  const both = [];
  gauntlet((bone, f, mat, trim, o) => both.push([bone, plate(f, { mat, trim, ...o })]), m, bones);
  return mirrored(both);
}

/* m: { steel, dark, breast, wing, elbow, knee, greave, collar } metals and
      { gold, edge } for the rims, { leather } for the sword belt
   src: { body, legs } the meshes the plates are beaten to fit
   bones: the skeleton in its bind pose, for the fingers
   Gives back [bone, piece] pairs. A bone without its _l gets both sides. */
export function fullPlate(m, src, bones) {
  const out = [], both = [];
  const p = (bone, f, mat, trim, o = {}) => { const g = plate(f, { mat, trim, ...o }); (/_$/.test(bone) ? both : out).push([bone, g]); return g; };
  const arm = (bone, f, mat, trim, o) => { const g = plate(f, { mat, trim, ...o }); g.applyMatrix4(armFrame); const w = new THREE.Group(); w.add(g); both.push([bone, w]); };

  /* the trunk */
  p("spine_03", moulded(src.body, {
    from: -1.3, to: 1.3, z: -0.01,
    top: (u) => 1.468 + 0.012 * mid(u) - 0.17 * Math.pow(Math.max(0, mid(u) - 0.48) / 0.52, 1.5),
    bottom: (u) => 1.222 + 0.075 * bump(mid(u), 0.3) + 0.03 * ease(0.55, 1, mid(u)), smooth: 16,
    lift: (u, v) => 0.016 + 0.012 * (1 - mid(u)) * ease(0, 0.5, v) + 0.006 * bump(mid(u), 0.06) + 0.012 * v,
  }), m.breast, m.edge, { bead: 0.0042, nu: 34, nv: 18 });
  p("spine_03", moulded(src.body, {
    from: Math.PI - 1.25, to: Math.PI + 1.25, z: -0.01,
    top: (u) => 1.45 - 0.1 * Math.pow(Math.max(0, mid(u) - 0.5) / 0.5, 1.6), bottom: (u) => 1.2 + 0.03 * mid(u) - 0.05 * bump(mid(u), 0.35), smooth: 10,
    lift: (u) => 0.007 + 0.007 * bump(mid(u), 0.07) + 0.005 * bump(mid(u) - 0.5, 0.2),
  }), m.steel, m.edge, { bead: 0.0036 });
  p("spine_02", moulded(src.body, {
    from: -0.78, to: 0.78, z: -0.01, top: () => 1.32, bottom: (u) => 1.03 + 0.2 * Math.pow(mid(u), 1.1), smooth: 16,
    lift: (u) => 0.016 + 0.03 * (1 - mid(u)),
  }), m.steel, m.edge, { bead: 0.004 });
  p("spine_01", moulded(src.body, {
    from: -Math.PI, to: Math.PI, z: -0.01, top: () => 1.285, bottom: () => 1.05, nu: 34,
    lift: (u, v) => 0.006 + 0.008 * ((v * 4.999) % 1),
  }), m.dark, m.edge, { bead: 0.002, nu: 44, nv: 30 });
  // the belt, dipping to a point in front where the tabard hangs
  p("pelvis", moulded(src.body, {
    from: -Math.PI, to: Math.PI, z: -0.01, nu: 40,
    top: (u) => 1.082 - 0.05 * bump(mid(u), 0.17), bottom: (u) => 1.046 - 0.066 * bump(mid(u), 0.17), lift: (u) => 0.021 + 0.012 * bump(mid(u), 0.12),
  }), m.belt, m.gold, { bead: 0.0036, nu: 60, nv: 6 });

  // three lames closing the throat and the slope of the shoulders
  p("spine_03", turned({
    z: (v) => -0.034 + 0.016 * v, from: -Math.PI, to: Math.PI, top: () => 1.588, bottom: (u) => 1.452 + 0.02 * mid(u),
    r: (u, v, th) => 0.077 + 0.063 * Math.pow(v, 1.7) + 0.055 * v * Math.pow(Math.sin(th), 2) + 0.026 * Math.sin(v * Math.PI) * Math.max(0, -Math.cos(th)) + 0.007 * ((v * 3.999) % 1),
  }), m.dark, m.gold, { edge: "foot", bead: 0.004, nu: 40, nv: 24 });
  // the sword belt, slung low on the left hip
  const slung = (u) => bump((u - 0.5) * Math.PI * 2 - 1.5, 1.1);
  p("pelvis", moulded(src.body, {
    from: -Math.PI, to: Math.PI, z: -0.01, nu: 40, smooth: 10,
    top: (u) => 1.112 - 0.062 * slung(u), bottom: (u) => 1.084 - 0.062 * slung(u), lift: (u) => 0.03 + 0.02 * slung(u),
  }), m.leather, m.leather, { edge: "none", nu: 60, nv: 3, thick: 0.004 });
  const neck = collar({ mat: m.collar, trim: m.gold, h: COLLAR.h, open: 0.62 });
  neck.position.set(0, COLLAR.y, COLLAR.z);
  out.push(["neck_01", neck]);

  /* the arms */
  p("clavicle_", wing, m.wing, m.gold, { bead: 0.0068, nu: 34, nv: 18, thick: 0.009 });
  arm("upperarm_", turned({ from: -Math.PI, to: Math.PI, top: () => 0.068, bottom: () => -0.03, r: (u, v) => 0.08 * Math.sqrt(Math.max(0.01, 1 - Math.pow(1 - v, 2.4))) }), m.dark, m.edge, { edge: "foot", bead: 0.003, nu: 26, nv: 12 });
  for (let k = 0; k < 3; k++) arm("upperarm_", turned({
    from: -2.25, to: 2.1, top: () => 0.005 - k * 0.046, bottom: (u) => -0.07 - k * 0.046 - 0.014 * bump(mid(u), 0.5) - 0.012 * bump(mid(u), 0.14),
    r: (u, v, th) => 0.079 - k * 0.0035 + 0.011 * v + 0.02 * v * v * bump(th, 0.6),   // the outer edge stands off, like tiles on a roof
  }), m.steel, m.gold, { edge: "foot", bead: 0.0046, nu: 30, nv: 8 });
  arm("upperarm_", turned({ from: -Math.PI, to: Math.PI, top: () => -0.15, bottom: () => -0.226, r: (u, v) => 0.066 + 0.004 * ((v * 1.999) % 1) }), m.dark, m.edge, { edge: "foot", bead: 0.003, nu: 26, nv: 10 });
  arm("lowerarm_", turned({
    from: -1.35, to: 2.65, top: (u) => ELBOW + 0.052 + 0.012 * bump(mid(u), 0.4), bottom: (u) => ELBOW - 0.05 - 0.012 * bump(mid(u), 0.4),
    r: (u, v, th) => 0.064 + 0.017 * Math.sin(v * Math.PI) + 0.036 * bump(th - 0.75, 0.42) * Math.pow(Math.sin(v * Math.PI), 1.6),
  }), m.elbow, m.gold, { bead: 0.0042, nu: 36, nv: 14 });
  arm("lowerarm_", turned({ from: -2.4, to: 2.9, top: () => ELBOW - 0.03, bottom: (u) => ELBOW - 0.078 - 0.012 * bump(mid(u), 0.5), r: (u, v) => 0.064 + 0.009 * v }), m.steel, m.edge, { edge: "foot", bead: 0.0036, nu: 28, nv: 8 });
  arm("lowerarm_", turned({
    from: -Math.PI, to: Math.PI, top: () => ELBOW - 0.055, bottom: () => WRIST + 0.012,
    r: (u, v, th) => mix(0.064, 0.045, ease(0, 0.85, v)) + 0.012 * ease(0.85, 1, v) + 0.008 * bump(th, 0.22) * (1 - v * 0.6),
  }), m.steel, m.edge, { edge: "foot", bead: 0.0034, nu: 32, nv: 20 });
  arm("lowerarm_", turned({ from: -1.5, to: 1.5, top: () => WRIST + 0.045, bottom: (u) => WRIST - 0.052 * bump(mid(u), 0.75), r: (u, v) => 0.05 + 0.012 * v }), m.dark, m.gold, { edge: "foot", bead: 0.003, nu: 24, nv: 8 });

  gauntlet(p, m, bones);

  /* the hips and legs */
  p("thigh_", turned({
    x: 0.082, z: -0.03, from: -0.42, to: 2.3, squash: 1.08,
    top: () => 1.062, bottom: (u) => mix(0.9, 0.79, ease(0, 0.42, u)) + 0.075 * ease(0.5, 1, u) + 0.01 * Math.sin(u * 19),
    r: (u, v) => 0.12 + 0.022 * ease(0, 0.3, v) + 0.014 * v + 0.004 * Math.min(1, ((v * 2.999) % 1) * 3) * (v < 0.67 ? 1 : 0),
  }), m.steel, m.gold, { bead: 0.0062, nu: 32, nv: 24, thick: 0.008 });
  p("thigh_", moulded(src.legs, {
    x: 0.093, z: -0.02, from: -1.5, to: 1.7, top: () => 0.87, bottom: (u) => 0.6 + 0.02 * mid(u), reach: 0.13, nu: 18, nv: 10,
    lift: (u, v) => 0.012 + 0.012 * bump(mid(u), 0.16) + 0.005 * Math.sin(v * Math.PI),
  }), m.steel, m.edge, { bead: 0.0036, nu: 26, nv: 14 });
  p("calf_", turned({
    x: 0.091, z: -0.03, from: -1.55, to: 1.55, top: (u) => 0.602 + 0.045 * bump(mid(u), 0.42), bottom: (u) => 0.498 - 0.012 * bump(mid(u), 0.4),
    r: (u, v, th) => 0.082 + 0.02 * Math.sin(v * Math.PI) * Math.cos(th * 0.8) + 0.012 * bump(th, 0.16) * Math.sin(v * Math.PI),
  }), m.knee, m.gold, { bead: 0.0044, nu: 34, nv: 16 });
  for (let k = 0; k < 2; k++) p("calf_", turned({
    x: 0.091, z: -0.034, from: -1.5, to: 1.5, top: () => 0.52 - k * 0.03, bottom: (u) => 0.474 - k * 0.034 - 0.02 * bump(mid(u), 0.35),
    r: (u, v, th) => 0.081 - k * 0.002 + 0.008 * v + 0.006 * bump(th, 0.18),
  }), m.steel, m.gold, { edge: "foot", bead: 0.0044, nu: 28, nv: 6 });
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 10), m.gold);
  boss.scale.set(0.45, 1, 1); boss.position.set(0.18, 0.548, -0.03);
  both.push(["calf_", boss]);
  // no boot under the greave, so it can follow the leg: full at the calf, narrow at the ankle
  p("calf_", turned({
    x: 0.091, z: (v) => mix(-0.04, -0.08, v), from: -Math.PI, to: Math.PI,
    top: (u) => 0.47 + 0.02 * mid(u), bottom: (u) => 0.072 + 0.04 * bump(mid(u), 0.35),
    r: (u, v, th) => mix(0.073, 0.05, ease(0.1, 0.86, v)) + 0.01 * ease(0.88, 1, v) + 0.012 * Math.sin(Math.min(1, v * 1.7) * Math.PI) * Math.max(0, -Math.cos(th)) + 0.009 * bump(th, 0.2) * (1 - 0.5 * v),
  }), m.greave, m.edge, { bead: 0.0036, nu: 40, nv: 20 });
  p("foot_", sabaton(0, 0.6), m.steel, m.edge, { edge: "none", nu: 22, nv: 30 });
  p("ball_", sabaton(0.56, 1), m.steel, m.edge, { edge: "none", nu: 22, nv: 20 });

  out.push(...mirrored(both));
  return out;
}

/* the circlet: a broad band of gold wire across the brow, coming to a point
   between the eyes. The hair covers the ends. */
export function circlet(face, { gold }) {
  const point = (u) => Math.max(0, 1 - Math.abs((u - 0.5) * 2.8) / 0.24);
  const band = moulded(face, {
    from: -1.4, to: 1.4, z: -0.01, reach: 0.15, nu: 60, nv: 3, smooth: 2,
    top: (u) => 1.755 + 0.002 * bump(u - 0.5, 0.05), bottom: (u) => 1.742 - 0.013 * point(u), lift: () => 0.0025,
  });
  return plate(band, { mat: gold, trim: gold, nu: 90, nv: 4, thick: 0.002, bead: 0.0011 });
}
