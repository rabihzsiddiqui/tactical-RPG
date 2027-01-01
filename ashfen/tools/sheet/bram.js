/* Bram's reference sheet: which pictures, and where each goes on the page. He
   himself is in src/remake/bram.js */

import * as THREE from "three";
import { GORGET } from "../../src/remake/bram.js";

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = 0.5;
const arms = (thumb) => { const arm = { upper: [0.42, -1, -0.02], fore: [0.24, -1, 0.2], thumb }; return { twist: 0, l: arm, r: arm }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const gorget = new THREE.Color(GORGET).getHexString(), lip = new THREE.Color(0x9f9b90).getHexString();
const whole = { span: 2.12, at: [0, 0.965, 0], steps: 60, pose: PALMS_IN, weapon: false };
const head = { bone: "Head", at: [0, -0.06, 0], span: 0.665, weapon: false, only: ["Head", "neck_01", "spine_03"], keep: ({ bone, color }) => bone !== "spine_03" || color === gorget || color === lip };
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { pose: PALMS_BACK, weapon: false, ...o }];

export const SHOTS = [
  [20, 30, 640, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [665, 30, 620, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.02, 0.965, 0], from: -1 }],
  [1285, 30, 620, 1340, { ...whole, yaw: TURNED + PI, at: [0.04, 0.965, 0], shade: false }],
  [1900, 40, 430, 560, { ...head, yaw: TURNED + 0.6 }],
  [2330, 40, 430, 560, { ...head, yaw: TURNED }],
  [2760, 40, 430, 560, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [1930, 650, 600, 740, { gear: "shield", turn: [-0.22, -0.32, 0.05], at: [0, -0.01, 0.03], span: 0.94 }],
  [2560, 620, 620, 770, { gear: "helmet", turn: [0.1, -0.75, 0], at: [0.03, 0.075, 0], span: 0.66 }],
  [2190, 1440, 1000, 330, { gear: "lance", turn: [-0.35, 0, 1.52, "ZYX"], at: [-0.13, 0, 0], span: 0.67 }],

  swatch(0, { at: [-0.06, 1.3, 0], span: 0.26 }),                     // the breastplate, beaten in
  swatch(1, { at: [0.19, 1.52, 0], span: 0.26 }),                     // a shoulder and its edge
  swatch(2, { at: [-0.005, 0.85, 0], span: 0.24, yaw: TURNED + 0.35 }),                      // the tulip on the plate at his belt
  swatch(3, { gear: "helmet", turn: [0, -1.57, 0], at: [0.2, 0.2, 0], span: 0.15 }),      // the feather
  swatch(4, { at: [-0.1, 0.68, 0], span: 0.26, yaw: TURNED + PI }),       // the padding
  swatch(5, { bone: "Head", at: [0.045, 0.135, 0], span: 0.11, yaw: TURNED - 0.9 }),      // his hair
];
