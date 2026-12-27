/* Nessa's reference sheet: which pictures, and where each goes on the page.
   She herself is in src/remake/nessa.js */

import { COLLARED } from "../../src/remake/nessa.js";

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = 0.5;
/* her body is turned and her arms are told where to go from the way she faces, so to hang alike they are told differently */
const arms = ([out, up, ahead]) => { const arm = (s) => ({ upper: [0.38, -1, 0.2 * s], fore: [0.21 - 0.1 * s, -1, 0.17 + 0.12 * s], thumb: [out, up, ahead + 0.3 * s * -out] }); return { twist: 0, l: arm(1), r: arm(-1) }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const whole = { span: 2.18, at: [0, 0.985, 0], steps: 90, pose: PALMS_IN, weapon: false };
const head = { bone: "Head", at: [0, -0.055, 0], span: 0.655, weapon: false, only: ["Head", "neck_01", "spine_03", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r"], keep: ({ bone, color }) => bone === "Head" || COLLARED.includes(color), pose: PALMS_IN };
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { pose: PALMS_BACK, weapon: false, ...o }];

export const SHOTS = [
  [10, 30, 570, 1340, { ...whole, yaw: TURNED + 0.3 }],
  [580, 30, 560, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.03, 0.985, 0], from: -1 }],
  [1140, 30, 560, 1340, { ...whole, yaw: TURNED + PI, at: [0.02, 0.985, 0], shade: false }],
  [1700, 20, 500, 720, { ...head, yaw: TURNED + 0.65 }],
  [2200, 20, 500, 720, { ...head, yaw: TURNED }],
  [2700, 20, 500, 720, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [1790, 760, 400, 650, { gear: "bow", turn: [0, -1.25, 0.05], at: [-0.05, 0, 0], span: 1.56 }],
  [2270, 760, 380, 650, { gear: "quiver", turn: [0, -0.35, 0.12], at: [-0.03, 0.31, 0], span: 0.78 }],
  [2740, 830, 400, 500, { gear: "guard", turn: [0, -0.55, 0], at: [0, 0.01, 0], span: 0.33 }],
  [2200, 1440, 980, 320, { gear: "arrow", turn: [0.35, 0, PI / 2 - 0.06, "ZYX"], at: [-0.375, 0.02, 0], span: 0.285 }],

  swatch(0, { at: [0.02, 1.4, 0], span: 0.32, yaw: TURNED + 0.1 }),       // her breastplate
  swatch(1, { at: [0.0, 1.13, 0], span: 0.27, yaw: TURNED - 0.1 }),       // the laced leather at her waist
  swatch(2, { at: [0.0, 0.45, 0], span: 0.3, yaw: TURNED - 0.1 }),        // the border of her coat
  swatch(3, { gear: "bow", turn: [0, -1.3, 0.3], at: [-0.004, 0.3, 0], span: 0.096 }),      // the vines on her bow
  swatch(4, { bone: "Head", at: [0, 0.07, 0], span: 0.16, yaw: TURNED - 0.25 }),      // her face
  swatch(5, { gear: "quiver", turn: [0, -0.35, 0.12], at: [-0.07, 0.57, 0], span: 0.16 }),      // feathers
];
