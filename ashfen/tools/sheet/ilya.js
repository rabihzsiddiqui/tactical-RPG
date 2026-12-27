/* Ilya's reference sheet: which pictures, and where each goes on the page. He
   himself is in src/remake/ilya.js */

import { COLLARED } from "../../src/remake/ilya.js";

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = 0.5;
/* his body is turned and his arms are told where to go from the way he faces, so to hang alike they are told differently */
const arms = ([out, up, ahead]) => { const arm = (s) => ({ upper: [0.3, -1, 0.17 * s], fore: [0.16 - 0.09 * s, -1, 0.17 + 0.1 * s], thumb: [out, up, ahead + 0.3 * s * -out] }); return { twist: 0, l: arm(1), r: arm(-1) }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const whole = { span: 2.4, at: [0, 1.1, 0], steps: 150, pose: PALMS_IN, weapon: false };
const head = { bone: "Head", at: [0, 0.05, 0], span: 0.72, weapon: false, pose: PALMS_IN,
  only: ["Head", "neck_01", "spine_03", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r"], keep: ({ bone, color }) => bone === "Head" || COLLARED.includes(color) };
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { pose: PALMS_BACK, weapon: false, ...o }];

export const SHOTS = [
  [20, 30, 560, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [590, 30, 500, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.06, 1.1, 0], from: -1 }],
  [1090, 30, 540, 1340, { ...whole, yaw: TURNED + PI, at: [0.01, 1.1, 0], shade: false }],
  [1630, 30, 570, 1340, { ...whole, yaw: TURNED + PI, at: [0.01, 1.1, 0], shade: false, cape: false }],
  [2170, 30, 510, 660, { ...head, yaw: TURNED + 0.6 }],
  [2670, 30, 530, 660, { ...head, yaw: TURNED, hat: false }],
  [2190, 720, 500, 660, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [2690, 790, 510, 520, { gear: "hat", turn: [0.1, -0.6, 0], at: [0.012, 0.27, -0.05], span: 0.6 }],
  [2220, 1430, 400, 340, { gear: "book", turn: [-0.1, -1.2, 0], at: [0, 0, 0], span: 0.32 }],
  [2640, 1430, 530, 340, { gear: "open", turn: [0, -PI / 2, 0], at: [0, 0, 0], span: 0.32 }],

  swatch(0, { at: [0.03, 1.32, 0], span: 0.26 }),                          // the robe, and the band up the front of it
  swatch(1, { at: [-0.1, 0.17, 0], span: 0.34 }),                          // its hem
  swatch(2, { at: [0.05, 0.36, 0], span: 0.5, yaw: TURNED + PI }),         // the cape
  swatch(3, { at: [0, 0.9, 0], span: 0.18, capeOnly: true, power: 120 }),  // and its lining
  swatch(4, { gear: "book", turn: [0, -PI / 2, 0], at: [0, 0.01, 0], span: 0.15 }),      // the leather of the book
  swatch(5, { bone: "Head", at: [0.0, 0.1, 0], span: 0.14, yaw: TURNED - PI / 2, hat: false }),      // his hair
];
