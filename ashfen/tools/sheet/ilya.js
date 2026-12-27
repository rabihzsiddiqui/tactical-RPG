/* Ilya's reference sheet: which pictures, and where each goes on the page.
   She herself is in src/remake/ilya.js */

import { COLLARED } from "../../src/remake/ilya.js";

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = 0.5;
/* her body is turned and her arms are told where to go from the way she faces, so to hang alike they are told differently */
const arms = ([out, up, ahead]) => { const arm = (s) => ({ upper: [0.34, -1, 0.17 * s], fore: [0.2 - 0.09 * s, -1, 0.17 + 0.1 * s], thumb: [out, up, ahead + 0.3 * s * -out] }); return { twist: 0, l: arm(1), r: arm(-1) }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const whole = { span: 2.2, at: [0, 1.0, 0], steps: 150, pose: PALMS_IN, weapon: false };
const head = { bone: "Head", at: [0, 0.0, 0], span: 0.7, weapon: false, pose: PALMS_IN,
  only: ["Head", "neck_01", "spine_03", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r"], keep: ({ bone, color }) => bone === "Head" || COLLARED.includes(color) };
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { pose: PALMS_BACK, weapon: false, ...o }];

export const SHOTS = [
  [20, 30, 640, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [665, 30, 620, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.04, 1.0, 0], from: -1 }],
  [1285, 30, 620, 1340, { ...whole, yaw: TURNED + PI, shade: false }],
  [1900, 40, 430, 620, { ...head, yaw: TURNED + 0.6 }],
  [2325, 40, 440, 620, { ...head, yaw: TURNED }],
  [2760, 40, 430, 620, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [2200, 700, 360, 1070, { gear: "branch", turn: [0, PI / 2 - 0.5, 0], at: [0, 0.135, 0], span: 1.2 }],
  [2580, 700, 590, 560, { gear: "branch", turn: [0, PI / 2 - 0.3, 0], at: [0, 0.54, 0], span: 0.36 }],
  [2580, 1290, 590, 470, { gear: "circlet", turn: [0.25, -0.5, 0], at: [0.0, 0.1, 0.0], span: 0.24 }],

  swatch(0, { at: [0.0, 1.27, 0], span: 0.32 }),                           // where her coat crosses
  swatch(1, { at: [0.06, 0.62, 0], span: 0.36 }),                          // its petals
  swatch(2, { at: [0.0, 0.17, 0], span: 0.34 }),                           // the hem of the robe
  swatch(3, { bone: "lowerarm_l", at: [0.03, -0.12, 0], span: 0.27, yaw: TURNED - 0.9 }),     // the guard on her forearm
  swatch(4, { gear: "branch", turn: [0, PI / 2 - 0.3, 0], at: [0, 0.3, 0.03], span: 0.16 }),   // what hangs from the branch
  swatch(5, { bone: "Head", at: [0, -0.15, 0], span: 0.24, yaw: TURNED + PI }),        // her hair
];
