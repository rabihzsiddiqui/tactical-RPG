/* Nessa's reference sheet: which pictures, and where each goes on the page.
   She herself is in src/remake/nessa.js */

import { HOODED } from "../../src/remake/nessa.js";

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = 0.5;
/* her body is turned and her arms are told where to go from the way she faces, so to hang alike they are told differently */
const arms = ([out, up, ahead]) => { const arm = (s) => ({ upper: [0.38, -1, 0.2 * s], fore: [0.21 - 0.1 * s, -1, 0.17 + 0.12 * s], thumb: [out, up, ahead + 0.3 * s * -out] }); return { twist: 0, l: arm(1), r: arm(-1) }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const whole = { span: 2.12, at: [0, 0.965, 0], steps: 90, pose: PALMS_IN, weapon: false };
const head = { bone: "Head", at: [0, -0.075, 0], span: 0.73, weapon: false, only: ["Head", "neck_01", "spine_03", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r"], keep: ({ bone, color }) => bone === "Head" || HOODED.includes(color), pose: PALMS_IN };
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { pose: PALMS_BACK, weapon: false, ...o }];

export const SHOTS = [
  [20, 30, 640, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [665, 30, 620, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.02, 0.965, 0], from: -1 }],
  [1285, 30, 620, 1340, { ...whole, yaw: TURNED + PI, at: [0.04, 0.965, 0], shade: false }],
  [1900, 40, 430, 560, { ...head, yaw: TURNED + 0.6 }],
  [2330, 40, 430, 560, { ...head, yaw: TURNED }],
  [2760, 40, 430, 560, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [1905, 640, 420, 780, { gear: "bow", turn: [0, -1.25, 0.05], at: [-0.05, 0, 0], span: 1.56 }],
  [2350, 640, 380, 780, { gear: "quiver", turn: [0, -0.35, 0.12], at: [-0.03, 0.31, 0], span: 0.78 }],
  [2750, 740, 420, 580, { gear: "guard", turn: [0, -0.55, 0], at: [0, 0.01, 0], span: 0.33 }],
  [2200, 1440, 980, 320, { gear: "arrow", turn: [0.35, 0, PI / 2 - 0.06, "ZYX"], at: [-0.375, 0.02, 0], span: 0.285 }],

  swatch(0, { at: [0.1, 1.45, 0], span: 0.26 }),                          // the green of her mantle
  swatch(1, { at: [0.0, 0.62, 0], span: 0.2, yaw: TURNED + PI }),         // the border of her tunic
  swatch(2, { at: [0.02, 1.0, 0], span: 0.24, yaw: TURNED + PI }),        // the jerkin, tooled
  swatch(3, { gear: "bow", turn: [0, -1.3, 0.3], at: [-0.004, 0.3, 0], span: 0.096 }),      // the vines on her bow
  swatch(4, { bone: "Head", at: [0.05, 0.115, 0], span: 0.11, yaw: TURNED + 0.35 }),      // the scarf inside the hood
  swatch(5, { gear: "quiver", turn: [0, -0.35, 0.12], at: [-0.07, 0.57, 0], span: 0.16 }),      // feathers
];
