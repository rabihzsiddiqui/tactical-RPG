/* Garrick, who holds the keep. He is the largest man on the field and nobody
   has seen his face: a closed helm with a prow to it and a pair of horns, black
   steel from the neck to the feet with brass along every edge and thorns
   laid into it, a wolf's pelt on his shoulders, and what is left of a crimson
   cape. The harness is cut from the same pattern as Kaelen's, in fullplate.js, but the
   shoulders, the helm and the throat are his own. fighter.js has him in its
   WARDROBE. */

import * as THREE from "three";
import { cut, greatAxe, horn, plate, sheet } from "./armour.js";
import { Cloth } from "./cloth.js";
import { fallen, hanging } from "./drapery.js";
import { through } from "./face.js";
import { capeRest, limbs, shoulderLine, skirtRest, spine } from "./fighter.js";
import { fullPlate } from "./fullplate.js";
import { tailor } from "./nessa.js";
import { briar, brocade, chasing, crest, gilding, scroll } from "./ornament.js";
import { pelt } from "./rough.js";

const { PI, abs, cos, max, min, pow, sin } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, bump = (x, w) => Math.exp(-(x / w) * (x / w));
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const IRON = 0x3d3b47, DEEP = 0x2b2a35, EDGE = 0x77747f, BRASS = 0xa87634, BONE = 0x9a8768, PELT = 0x5b4c48;

/* ------------------------------------------------------------------ helm */

/* the skull of it by height, in metres from the middle of his head: half its width, and how far it goes forward and back */
const WIDE = through([[-0.13, 0.092], [-0.08, 0.086], [-0.03, 0.088], [0.03, 0.095], [0.085, 0.099], [0.13, 0.093], [0.165, 0.076], [0.19, 0.052], [0.206, 0.024], [0.211, 0.001]]);
const FORE = through([[-0.13, 0.09], [-0.08, 0.108], [-0.03, 0.124], [0.02, 0.13], [0.06, 0.125], [0.1, 0.116], [0.14, 0.098], [0.175, 0.068], [0.2, 0.034], [0.211, 0.001]]);
const REAR = through([[-0.13, 0.126], [-0.08, 0.108], [-0.03, 0.104], [0.03, 0.112], [0.085, 0.117], [0.13, 0.107], [0.165, 0.086], [0.19, 0.057], [0.206, 0.027], [0.211, 0.001]]);
/* a place on it, th round from the front. It comes to a prow down the middle of the face, and a ridge runs over the top */
const helmet = (th, y, off = 0) => {
  const s = sin(th), c = cos(th), n = c > 0 ? 1.72 : 2.1, r = pow(pow(abs(s) / WIDE(y), n) + pow(abs(c) / (c > 0 ? FORE : REAR)(y), n), -1 / n) + off + 0.009 * bump(s, 0.09) * ease(0.02, 0.12, y);
  return V(s * r, y, c * r + 0.008);
};
/* the lower edge of the brow, which comes down over his nose, and the slit under it that he looks out of */
const brow = (a) => 0.064 + 0.028 * min(1, a / 0.95) - 0.012 * bump(a, 0.12), slit = (a) => 0.03 * pow(max(0, 1 - pow(a / 1.02, 4)), 0.6);

export function helm({ steel, bright, brass, bone, glow }) {
  const g = new THREE.Group(), add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  const tube = (pts, r, mat, closed = false) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, "centripetal"), pts.length * 3, r, 6, closed), mat);
  const run = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), round = (u) => (u - 0.5) * 2 * PI, dark = new THREE.MeshBasicMaterial({ color: 0x030203 });
  // what is behind the slit
  add(sheet((u, v) => helmet((u - 0.5) * 2.4, mix(0.03, 0.12, v), -0.006), 24, 6, 0.0002), dark);
  // the bowl: down to the brow in front, and to the nape everywhere else
  const low = (th) => { const a = abs(th); return mix(brow(a), -0.066, ease(1.12, 1.5, a)); };
  add(sheet((u, v) => { const th = round(u); return helmet(th, mix(low(th), 0.2109, v), 0.003 * bump(v, 0.1)); }, 72, 30, 0.004), steel);
  tube(run(30, (t) => { const th = mix(-1.2, 1.2, t); return helmet(th, brow(abs(th)) + 0.001, 0.006); }), 0.0062, brass);
  // and the visor, that stands off it and is hinged at the temples: from under the slit to the throat, with a point at the chin
  const top = (th) => brow(abs(th)) - slit(abs(th)), foot = (th) => -0.088 - 0.024 * bump(th, 0.5) + 0.034 * ease(0.9, 1.6, abs(th));
  const visor = (u, v) => { const th = (u - 0.5) * 3.3; return helmet(th, mix(foot(th), top(th), v), 0.0075 + 0.007 * bump(v - 0.62, 0.16) * cos(th * 0.9) + 0.005 * bump(v, 0.12)); };
  add(sheet(visor, 60, 26, 0.004), bright);
  tube([...run(26, (t) => visor(t, 1)), ...run(12, (t) => visor(1, 1 - t)).slice(1), ...run(26, (t) => visor(1 - t, 0)).slice(1), ...run(12, (t) => visor(0, t)).slice(1, -1)], 0.0052, brass, true);
  tube(run(14, (t) => visor(0.5, t * 0.97).add(V(0, 0, 0.002))), 0.0048, brass);
  for (const s of [1, -1]) {
    // a coal in the slit, that only burns when he is roused
    tube(run(8, (t) => { const a = mix(0.2, 0.62, t); return helmet(s * a, brow(a) - slit(a) * 0.5, -0.001); }), 0.0044, glow);
    // the holes he breathes through, in two rows
    for (let k = 0; k < 6; k++) for (const r of [0, 1]) { const u = 0.5 + s * (0.075 + k * 0.034 + r * 0.017), v = 0.2 + r * 0.16 + k * 0.008; tube([0, 0.5, 1].map((t) => visor(u, v + t * 0.115).add(visor(u, v).sub(V(0, visor(u, v).y, 0)).normalize().multiplyScalar(0.0016))), 0.0027, dark); }
    const pin = add(new THREE.SphereGeometry(0.0145, 14, 9), brass); pin.position.copy(helmet(s * 1.5, 0.052, 0.012)); pin.scale.x = 0.55;
    // the horns, ringed at the root, out and up and in again
    add(horn([[0.078, 0.108, 0.02], [0.142, 0.118, 0.016], [0.212, 0.168, -0.014], [0.24, 0.262, -0.03], [0.206, 0.366, -0.004], [0.146, 0.438, 0.045]].map(([x, y, z]) => V(s * x, y, z)), 0.036, 0.002, 40, 60), bone);
    for (const [x, y, r] of [[0.092, 0.109, 0.0385], [0.112, 0.111, 0.0365]]) { const cuff = add(new THREE.TorusGeometry(r, 0.0062, 7, 24), brass); cuff.position.set(s * x, y, 0.02); cuff.rotation.set(0, PI / 2, 0); }
  }
  tube(run(20, (t) => { const a = mix(0.0, PI, t), y = t < 0.5 ? mix(0.075, 0.2108, pow(t * 2, 0.8)) : mix(0.2108, -0.02, pow(t * 2 - 1, 1.3)); return helmet(a < PI / 2 ? 0 : PI, y, 0.003); }), 0.0058, brass);
  // lames down the back of his neck, each standing off the last
  for (let k = 2; k >= 0; k--) {
    const lame = (u, v) => { const th = PI + (u - 0.5) * 2 * 1.72, y = -0.045 - k * 0.026 - v * 0.036; return helmet(th, max(-0.13, y), 0.004 + k * 0.007 + v * 0.013 + 0.012 * v * bump(th - PI, 0.8)).setY(y); };
    g.add(plate(lame, { mat: steel, trim: brass, edge: "foot", nu: 34, nv: 5, bead: 0.0044, thick: 0.004 }));
  }
  return g;
}

/* ------------------------------------------------------------- shoulders */

/* three plates over the joint, the lowest next to the arm, each with its outer edge drawn out into a point. s: 1 for his left */
const shoulder = (s, { size, from, to, point }) => {
  const LEAN = 0.52, c = cos(LEAN), n = sin(LEAN);
  return (u, v) => {
    const a = u * 2 * PI - PI, ph = mix(from, to, v), beak = pow(max(0, cos(a)), 6) * pow(v, 2) * point, inner = max(0, -cos(a)), flute = 0.0035 * abs(sin(a * 5)) * ease(0.2, 0.9, v);
    const x = (sin(ph) * cos(a) * (0.128 + flute) * (1 - 0.24 * inner) + beak) * size, y = (cos(ph) * 0.108 + beak * 0.85 + 0.012 * inner * v) * size, z = -s * sin(ph) * sin(a) * (0.142 + flute) * size;
    return V(s * (0.18 + x * c + y * n), 1.456 + y * c - x * n, -0.054 + z);
  };
};

/* -------------------------------------------------------------- dressing */

export const garrick = {
  masked: true, gloves: 0x241a1a,
  dye: { cloth: 0x3c1418, leather: 0x1c1514, metal: 0x8a7a66 },
  build: [1.2, 1.18, 1.2], head: 1.13,
  thick: { upperarm: 1.06, lowerarm: 1.08, thigh: 1.06, calf: 1.08 },
  // crouched, axe upright before him, the big bit toward the enemy
  stance: { from: "Sword_Idle", arm: { upperarm_r: [0.2979, -0.5118, 0.7303, 0.3382], lowerarm_r: [0.6913, 0.2407, 0.1364, 0.6675], hand_r: [0.0396, -0.0077, -0.035, 0.9986] } },
  // the axe up beside his helm
  brace: { arm: { upperarm_r: [0.2567, -0.5025, 0.7536, 0.3346], lowerarm_r: [0.5037, 0.2749, 0.3007, 0.7618], hand_r: [0.4156, 0.0104, -0.0161, 0.9087] }, lean: -0.12, turn: 0.45 },
  dress(f, { ink, body, legs, parts, bones }) {
    for (const end of ["_Belt_1", "_Belt_2", "_Bracer", "_Boots"]) Object.entries(parts).find(([n]) => n.endsWith(end))[1].visible = false;
    const { wear, cord, bind } = tailor(f, bones), cloth = (color, o = {}) => ink({ kind: "cloth", color, ...o });
    const iron = (o = {}) => ink({ kind: "metal", matter: "iron", lit: true, color: IRON, gilt: BRASS, gloss: 1.1, sheen: 0.55, wash: 0.03, ...o }), brass = iron({ matter: "brass", color: BRASS, sheen: 0.9 });
    // two lines of brass inside the foot of a plate, and thorns between them where there is room
    const lined = iron({ gild: gilding((x, w, h) => { x.fillRect(0, h * 0.8, w, h * 0.022); }) });
    const thorns = (at, wide, n = 1) => gilding((x, w, h) => { for (let i = 0; i < n; i++) briar(x, w * (i + 0.03) / n, h * at, 0, w * 0.94 / n, wide, i % 2 ? -1 : 1); x.fillRect(0, h * (at - 0.17), w, h * 0.014); }, 1024);
    const m = {
      steel: lined, gold: brass, edge: iron({ color: EDGE, sheen: 0.8 }), dark: iron({ color: DEEP }), belt: cloth(0x2a1a14, { matter: "leather" }), leather: cloth(0x2a1a14, { matter: "leather" }), collar: iron(), wing: iron(),
      breast: iron({ gild: gilding((x, w, h) => { crest(x, w / 2, h * 0.52, w * 0.13); for (const d of [1, -1]) { briar(x, w * (0.5 + d * 0.12), h * 0.6, d > 0 ? -0.5 : PI + 0.5, w * 0.34, 74, d); scroll(x, w * (0.5 + d * 0.09), h * 0.76, d > 0 ? 0.4 : PI - 0.4, w * 0.08, d, 1); } x.fillRect(0, h * 0.045, w, 7); }, 1024) }),
      elbow: iron({ gild: thorns(0.72, 70) }), knee: iron({ gild: thorns(0.74, 76) }),
      greave: iron({ gild: gilding((x, w, h) => { briar(x, w * 0.5, h * 0.86, -PI / 2, h * 0.76, 92); for (const k of [0.4, 0.6]) x.fillRect(w * k - 3, h * 0.05, 6, h * 0.84); }, 1024) }),
    };
    /* Kaelen's harness in black, without the winged shoulders and the high collar */
    const drop = new Set([m.wing, m.collar]), metal = (g) => { let k; g.traverse((o) => { k ??= o.material; }); return k; };
    for (const [bone, piece] of fullPlate(m, { body, legs }, bones)) if (!drop.has(metal(piece))) f.bolt(bone, piece, ...piece.position.toArray());
    cut(body, (v) => v.z > -0.05 || v.y < 1.42);
    legs.material = cloth(0x241d22, { normalMap: legs.material.normalMap, normalScale: 1.25 });

    /* mail for his throat, from under the helm down into the pelt */
    const mail = (u, v) => { const th = (u - 0.5) * 2 * PI, r = mix(0.094, 0.14, pow(v, 1.6)) + 0.003 * sin(v * PI * 9); return V(sin(th) * r, mix(1.615, 1.475, v), -0.024 - 0.008 * v + cos(th) * r * 0.98); };
    wear(mail, (u, v) => { const k = ease(0.25, 0.9, v), h = 0.55 * (1 - ease(0, 0.55, v)); return [["Head", h], ["neck_01", (1 - k) * (1 - h)], ["spine_03", k]]; }, iron({ color: DEEP, sheen: 0.4 }), { nu: 48, nv: 36, thick: 0.004, round: true });

    const thorned = iron({ gild: thorns(0.66, 88, 2) });
    for (const s of [1, -1]) {
      const S = s > 0 ? "l" : "r", on = (o, mat, k) => { f.bolt(`clavicle_${S}`, plate(shoulder(s, o), { mat, trim: brass, edge: "foot", nu: 66, nv: k, bead: 0.0072, thick: 0.009 })); return shoulder(s, o); };
      on({ size: 1.02, from: 1.42, to: 2.02, point: 0.03 }, lined, 8); on({ size: 1.1, from: 1.1, to: 1.72, point: 0.05 }, lined, 9);
      const cap = on({ size: 1.19, from: 0.03, to: 1.42, point: 0.082 }, thorned, 22);
      // three spikes along the crown of it, the outermost the longest
      for (const [v, long] of [[0.2, 0.06], [0.44, 0.078], [0.68, 0.1]]) { const p = cap(0.5, v), out = p.clone().sub(V(s * 0.15, 1.4, -0.054)).normalize(); f.bolt(`clavicle_${S}`, new THREE.Mesh(horn([p.clone().addScaledVector(out, -0.012), p.clone().addScaledVector(out, long * 0.5), p.clone().addScaledVector(out, long).add(V(-s * 0.012, 0.014, 0))], 0.0165, 0.0012, 10, 0), brass)); }
      for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, p = cap(u, 0.9), out = p.clone().sub(cap(u, 0.5).lerp(V(s * 0.18, 1.42, -0.054), 0.9)).normalize(), stud = new THREE.Mesh(new THREE.SphereGeometry(0.0074, 8, 6), brass); f.bolt(`clavicle_${S}`, stud, ...p.addScaledVector(out, 0.004).toArray()); }
    }

    /* a wolf's pelt round his neck and over his shoulders, its hair all falling outward */
    const neck = (u, v) => { const th = (u - 0.5) * 2 * PI + PI, s = sin(th), c = cos(th), r = mix(0.088, 0.18, v) * (1 + 0.36 * v * s * s); return V(s * r, mix(1.568, 1.474, pow(v, 1.5)) + 0.012 * max(0, -c) * (1 - v), -0.03 + c * r * mix(1, 0.86, v)); }, rides = (u, v) => [["spine_03", mix(0.6, 1, ease(0, 0.4, v))], ["neck_01", 0.4 * (1 - ease(0, 0.4, v))]];
    wear(neck, rides, cloth(0x2c2426), { nu: 60, nv: 12, thick: 0.004, round: true });
    pelt({ bind }, ink({ kind: "hair", loose: true, color: PELT, shade: 0x3a3038 }), { on: neck, by: rides, rows: 11, n: 74, long: 0.072, wide: 0.008, seed: 5, lift: 0.42, lie: (u) => { const th = (u - 0.5) * 2 * PI + PI; return V(sin(th) * 0.9, -1, cos(th) * 0.9); } });
    // held shut with a brass clasp and a chain
    for (const s of [1, -1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.021, 16, 10), brass); o.scale.z = 0.55; f.bolt("spine_03", o, s * 0.082, 1.424, 0.136); }
    for (const [sag, r] of [[0.03, 0.0052], [0.055, 0.0042]]) { const pts = Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return V(t * 0.08, 1.424 - sag * (1 - t * t), 0.15 + 0.014 * (1 - t * t)); }); cord(pts, pts.map(() => [["spine_03", 1]]), r, brass, { n: 40 }); }

    f.coal = new THREE.MeshBasicMaterial();
    f.bolt("Head", helm({ steel: iron(), bright: iron({ color: 0x474551, gild: gilding((x, w, h) => { for (const d of [1, -1]) briar(x, w * (0.5 + d * 0.2), h * 0.86, d > 0 ? -0.95 : PI + 0.95, h * 0.66, 56, d); }, 1024) }), brass, bone: cloth(BONE, { matter: "bone" }), glow: f.coal }), 0, 1.632, 0.0);

    /* the cape, and the skirt of the same cloth under his tassets, both torn */
    const shoulders = 13;
    f.cloths.push(new Cloth({
      rest: capeRest({ cols: shoulders, rows: 17, half: 0.18, top: 1.44, len: 1.22, flare: 1.1, z: -0.17 }),
      bones: shoulderLine(bones, shoulders), capsules: limbs(bones, 1.15), back: spine(bones, [0.17, 0.17, 0.17, 0.17, 0.16]), wind: 1.3, scale: 1.14,
      material: cloth(0xffffff, { matter: "velvet", thread: true, map: brocade({ field: "#5a0f17", field2: "#22060a", torn: 13, sides: false, seed: 23, folds: (x, w, h) => fallen(x, w, h, { n: 8, seed: 5 }) }), alphaTest: 0.5, lining: 0x1d0a0c }),
    }));
    f.cloths.push(new Cloth({
      rest: skirtRest({ cols: 23, rows: 9, y: 1.0, rx: 0.178, rz: 0.15, len: 0.46, flare: 0.6, gap: 0.3 }),
      bones: Array(23).fill(bones.pelvis), capsules: limbs(bones, 1.15), wind: 0.6, scale: 1.14,
      material: cloth(0xffffff, { matter: "velvet", thread: true, map: brocade({ field: "#4a0d14", field2: "#1a0508", h: 512, torn: 8, sides: false, sprigs: false, seed: 31, folds: (x, w, h) => hanging(x, w, h, { n: 9, seed: 7 }) }), alphaTest: 0.5, lining: 0x140708 }),
    }));

    f.arm(greatAxe({ steel: iron({ matter: "blade", color: 0x9c98a0, sheen: 1 }), trim: brass, haft: cloth(0x2a1a14, { matter: "wood" }), gildMat: iron({ matter: "blade", color: 0x827e88, sheen: 1, gild: chasing({ big: 0.2, rim: 4 }), gilt: 0x7a4e24 }) }), { edge: -1, turns: true });
    f.reach = [[0, 0.45, 0], [0, 0.95, 0]];
    f.gear = () => ({ axe: f.weapon.clone() });
  },
};
