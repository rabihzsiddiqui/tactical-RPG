/* Mira's reference sheet: which pictures, and where each goes on the page.
   She herself is in src/remake/mira.js */

import { VEILED } from "../../src/remake/mira.js";

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = 0.5;
/* her body is turned and her arms are told where to go from the way she faces, so to hang alike they are told differently */
const arms = ([out, up, ahead]) => { const arm = (s) => ({ upper: [0.3, -1, 0.17 * s], fore: [0.16 - 0.09 * s, -1, 0.17 + 0.1 * s], thumb: [out, up, ahead + 0.3 * s * -out] }); return { twist: 0, l: arm(1), r: arm(-1) }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const whole = { span: 2.12, at: [0, 0.965, 0], steps: 150, pose: PALMS_IN, weapon: false };
const head = { bone: "Head", at: [0, 0.02, 0], span: 0.72, weapon: false, pose: PALMS_IN,
  only: ["Head", "neck_01", "spine_03", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r"], keep: ({ bone, color }) => bone === "Head" || VEILED.includes(color) };
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { pose: PALMS_BACK, weapon: false, ...o }];

export const SHOTS = [
  [20, 30, 640, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [665, 30, 620, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.06, 0.965, 0], from: -1 }],
  [1285, 30, 620, 1340, { ...whole, yaw: TURNED + PI, at: [0.0, 0.965, 0], shade: false }],
  [1900, 40, 430, 560, { ...head, yaw: TURNED + 0.6 }],
  [2325, 40, 440, 560, { ...head, yaw: TURNED }],
  [2760, 40, 430, 560, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [2200, 640, 260, 1130, { gear: "staff", turn: [0, 0.55, 0.0], at: [0, -0.13, 0], span: 1.95 }],
  [2490, 650, 680, 580, { gear: "staff", turn: [0, 0.55, 0.0], at: [0, 0.655, 0], span: 0.42 }],
  [2490, 1250, 680, 520, { gear: "satchel", turn: [0.08, -0.35, 0], at: [0.004, 0.03, 0], span: 0.34 }],

  swatch(0, { at: [0.02, 1.13, 0], span: 0.32 }),                       // the vials on their strap, and her sash
  swatch(1, { at: [0.12, 0.5, 0], span: 0.32 }),                        // the hem of the coat, and of the tunic under it
  swatch(2, { bone: "Head", at: [0.085, 0.125, 0.105], span: 0.2, yaw: TURNED - 0.75, weapon: false }),      // the pin, and the lavender
  swatch(3, { bone: "lowerarm_l", at: [0.03, -0.1, 0], span: 0.3, yaw: TURNED - 0.9 }),      // a sleeve, and the linen on her forearm
  swatch(4, { gear: "satchel", turn: [0, 0, 0], at: [0.0, -0.01, 0], span: 0.13 }),  // the leather of her satchel, tooled
  swatch(5, { gear: "staff", turn: [0, 0.55, 0], at: [0, 0.645, 0], span: 0.14 }),       // the stone
];
