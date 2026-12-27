/* The Sniper's reference sheet: which pictures, and where each goes on the
   page. He himself is in src/remake/sniper.js */

import * as THREE from "three";
import { HOOD, MANTLE, SCARF, VEIL } from "../../src/remake/sniper.js";

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = 0.5;
const arms = (thumb) => { const arm = { upper: [0.4, -1, -0.02], fore: [0.22, -1, 0.2], thumb }; return { twist: 0, l: arm, r: arm }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const hex = (c) => new THREE.Color(c).getHexString(), cloths = [HOOD, VEIL].map(hex), round = [SCARF, MANTLE].map(hex);
const whole = { turned: TURNED, span: 2.24, at: [0, 1.03, 0], steps: 90, pose: PALMS_IN, weapon: false };
const head = { turned: TURNED, bone: "Head", at: [0.01, -0.12, 0], span: 0.88, weapon: false, only: ["Head", "neck_01", "spine_03", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r"], keep: ({ bone, color }) => bone === "Head" || bone === "clavicle_l" || round.includes(color), pose: PALMS_IN };
const bare = { ...head, at: [0, 0, 0], span: 0.5, keep: ({ bone, color }) => (bone === "Head" && !cloths.includes(color)) || color === round[0] };
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { turned: TURNED, pose: PALMS_BACK, weapon: false, ...o }];

export const SHOTS = [
  [20, 30, 640, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [665, 30, 620, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.02, 1.03, 0], from: -1 }],
  [1285, 30, 620, 1340, { ...whole, yaw: TURNED + PI, at: [0.04, 1.03, 0], shade: false }],
  [1900, 40, 430, 560, { ...head, yaw: TURNED + 0.6 }],
  [2330, 40, 430, 560, { ...bare, yaw: TURNED }],
  [2760, 40, 430, 560, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [1905, 640, 420, 780, { gear: "bow", turn: [0, -1.25, 0.05], at: [-0.06, 0, 0], span: 1.86 }],
  [2350, 640, 380, 780, { gear: "quiver", turn: [0, -0.35, 0.12], at: [-0.04, 0.36, 0], span: 0.9 }],
  [2740, 660, 440, 400, { gear: "shoulder", turn: [0.25, -0.75, 0], at: [-0.01, -0.01, 0], span: 0.42 }],
  [2760, 1060, 400, 380, { gear: "guard", turn: [0, -0.55, 0], at: [0, 0.01, 0], span: 0.27 }],
  [2200, 1460, 980, 300, { gear: "arrow", turn: [0.35, 0, PI / 2 - 0.06, "ZYX"], at: [-0.375, 0.02, 0], span: 0.27 }],

  swatch(0, { at: [-0.05, 1.56, 0], span: 0.26 }),                          // the wool of his mantle
  swatch(1, { at: [0.0, 1.2, 0], span: 0.26 }),                         // the leather, and the buckles on it
  swatch(2, { gear: "shoulder", turn: [0.25, -0.75, 0], at: [-0.03, -0.0, 0], span: 0.13 }),      // the thorns cut into the iron
  swatch(3, { at: [0.0, 0.62, 0], span: 0.24, yaw: TURNED + PI }),                          // and pressed into the leather
  swatch(4, { gear: "bow", turn: [0, -1.25, 0.05], at: [0.15, 0.7, 0], span: 0.24 }),      // the wood of his bow, and its iron
  swatch(5, { bone: "Head", at: [0.03, 0.02, 0], span: 0.13, yaw: TURNED + 0.3 }),      // the cloth over his mouth
];
