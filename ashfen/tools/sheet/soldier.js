/* The Soldier's reference sheet: which pictures, and where each goes on the
   page. He himself is in src/remake/soldier.js */

import * as THREE from "three";
import { BRIM, HAT, MAILED } from "../../src/remake/soldier.js";

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = -0.25;     // he idles with his body turned this far to his left
const arms = (thumb) => { const arm = { upper: [0.42, -1, -0.02], fore: [0.24, -1, 0.2], thumb }; return { twist: 0, l: arm, r: arm }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const hex = (c) => new THREE.Color(c).getHexString(), iron = [HAT, BRIM].map(hex), mail = hex(MAILED);
const whole = { turned: TURNED, span: 2.12, at: [0, 0.965, 0], steps: 90, pose: PALMS_IN, weapon: false };
const head = { turned: TURNED, bone: "Head", at: [0, -0.03, 0], span: 0.6, weapon: false, only: ["Head", "neck_01", "spine_03"], keep: ({ bone, color }) => bone !== "spine_03" || color === mail };
const bare = { ...head, keep: (o) => head.keep(o) && !iron.includes(o.color) };
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { turned: TURNED, pose: PALMS_BACK, weapon: false, ...o }];

export const SHOTS = [
  [20, 30, 640, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [665, 30, 620, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.02, 0.965, 0], from: -1 }],
  [1285, 30, 620, 1340, { ...whole, yaw: TURNED + PI, at: [0.04, 0.965, 0], shade: false }],
  [1900, 40, 430, 560, { ...head, yaw: TURNED + 0.6 }],
  [2330, 40, 430, 560, { ...bare, yaw: TURNED }],
  [2760, 40, 430, 560, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [1930, 650, 600, 740, { gear: "shield", turn: [-0.18, -0.4, 0.05], at: [0, 0, 0.02], span: 0.7 }],
  [2560, 700, 620, 620, { gear: "hat", turn: [0.16, -0.6, 0], at: [0, 0.17, 0], span: 0.42 }],
  [2190, 1440, 1000, 330, { gear: "spear", turn: [-0.35, 0, 1.52, "ZYX"], at: [-0.13, 0, 0], span: 0.67 }],

  swatch(0, { at: [-0.02, 1.36, 0], span: 0.26 }),                     // the iron on his chest
  swatch(1, { at: [0.03, 0.8, 0], span: 0.26 }),                     // the quilting
  swatch(2, { at: [0.285, 1.2, 0], span: 0.2 }),                     // the mail
  swatch(3, { at: [-0.02, 1.1, 0], span: 0.2 }),                     // his belt
  swatch(4, { gear: "shield", turn: [-0.18, -0.4, 0.05], at: [0.12, 0.13, 0], span: 0.2 }),      // the paint on the shield, and the wood
  swatch(5, { bone: "Head", at: [0.045, 0.12, 0], span: 0.11, yaw: TURNED - 0.9, only: bare.only, keep: bare.keep }),      // his hair
];
